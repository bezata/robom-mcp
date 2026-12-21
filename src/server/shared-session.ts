import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer, request } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dataDir, type Profile } from "../config/env.ts";
import { requiresDecision } from "../domain/approvals.ts";
import { Failure, plan } from "../domain/plan.ts";
import { type Result, RobomClient } from "../lib/robom-api-client.ts";
import {
  currentSession,
  forgetSession,
  generation,
  newSession,
  recordWrite,
  registerSession,
  type SharedSession,
  sessionSchema,
  validSession,
} from "../lib/session-store.ts";
import { registry } from "./registry.ts";

// The helper never accepts a URL, arbitrary HTTP request or an invoice decision.

function channel(s: SharedSession) {
  const name = `rb-${createHash("sha256").update(s.id).digest("hex").slice(0, 24)}`;
  if (process.platform === "win32") return `\\\\.\\pipe\\${name}`;
  const path = join(dataDir(), name);
  return Buffer.byteLength(path) < 100 ? path : join("/tmp", name);
}
const unavailable = "Ortak oturum bağlantısı kesildi. İşlemi yinelemeden önce kaydı kontrol et.";
export async function sharedRequest(
  s: SharedSession,
  name?: string,
  args?: unknown,
  signal?: AbortSignal,
  pdfId?: string,
): Promise<Result> {
  if (name && (requiresDecision(name) || !registry.has(name)))
    throw new Failure("Bu işlem ayrı onay gerektirir.");
  if (currentSession()?.id !== s.id) throw new Failure("Ortak oturum sona erdi.");
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Failure(unavailable));
    const req = request(
      {
        socketPath: channel(s),
        agent: false,
        method: "POST",
        path: "/",
        signal,
        headers: { authorization: `Bearer ${s.id}`, "content-type": "application/json" },
      },
      (res) => {
        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
          if (raw.length > 16 * 1024 * 1024) res.destroy();
        });
        res.on("error", fail);
        res.on("end", () => {
          try {
            const body = JSON.parse(raw);
            if (res.statusCode === 200 && body.success === true) resolve(body);
            else reject(new Failure(typeof body.error === "string" ? body.error : unavailable));
          } catch {
            fail();
          }
        });
      },
    );
    req.on("error", fail);
    req.setTimeout(name ? 65000 : 2000, () => req.destroy());
    req.end(JSON.stringify({ name, args, pdfId }));
  });
}
export async function sessionStatus() {
  const session = currentSession();
  if (!session) return;
  try {
    await sharedRequest(session);
    return session;
  } catch {
    forgetSession(session.id);
    return;
  }
}
// The detached worker owns the OAuth client. Secrets travel once through an
// anonymous pipe, never as command arguments, environment or SQLite values.
export async function openShared(profile: Profile, hours: number, signal: AbortSignal) {
  const session = newSession(profile, hours);
  const compiled = import.meta.url.includes("/$bunfs/") || import.meta.url.includes("/~BUN/");
  const entry = fileURLToPath(import.meta.url);
  const script = entry.endsWith(".ts") ? fileURLToPath(new URL("../cli.ts", import.meta.url)) : entry;
  const child = spawn(process.execPath, compiled ? ["session-worker"] : [script, "session-worker"], {
    detached: true,
    windowsHide: true,
    stdio: ["pipe", "pipe", "ignore"],
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const failed = () => reject(new Failure("Ortak oturum başlatılamadı."));
      const timer = setTimeout(failed, 8000);
      timer.unref();
      child.once("error", failed);
      child.once("exit", failed);
      child.stdin.on("error", failed);
      child.stdout.once("data", (b) => {
        clearTimeout(timer);
        if (b.toString().trim() === "ready") resolve();
        else failed();
      });
      child.stdin.end(JSON.stringify({ profile, session }));
    });
    signal.throwIfAborted();
    registerSession(session);
    child.stdout.destroy();
    child.unref();
    return session;
  } catch {
    child.kill();
    throw new Failure("Ortak oturum açılamadı. Etkin oturumu ve klasör izinlerini kontrol et.");
  }
}

export async function sessionWorker() {
  if (process.stdin.isTTY) throw new Failure("Oturumu MCP üzerinden başlatın.");
  let raw = "";
  for await (const data of process.stdin) {
    raw += data;
    if (raw.length > 16384) throw new Failure("Geçersiz oturum.");
  }
  const { profile, session: state } = JSON.parse(raw);
  raw = "";
  const s = sessionSchema.parse(state);
  if (!validSession(s) || profile.environment !== s.environment || profile.advanced !== s.advanced)
    throw new Failure("Geçersiz oturum.");
  let api: RobomClient | undefined;
  let manual: unknown;
  const abort = new AbortController();
  const alive = () => !abort.signal.aborted && validSession(s) && currentSession()?.id === s.id;
  let busy = false;
  const server = createServer(async (req, res) => {
    const fail = (error: string) => res.writeHead(403).end(JSON.stringify({ error }));
    let executing = false;
    try {
      if (
        req.method !== "POST" ||
        req.url !== "/" ||
        req.headers.origin !== undefined ||
        req.headers.authorization !== `Bearer ${s.id}`
      )
        return void fail("İzin verilmedi.");
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2 * 1024 * 1024) throw new Failure("İstek çok büyük.");
      }
      const { name, args, pdfId } = JSON.parse(body);
      if (!alive()) return void fail("Oturum sona erdi.");
      if (name === undefined) return void res.end('{"success":true}');
      if (typeof name !== "string" || requiresDecision(name) || !registry.has(name))
        return void fail("Ayrı onay gerekiyor.");
      if (busy) throw new Failure("Ortak oturumda başka bir işlem sürüyor.");
      busy = executing = true;
      const p = plan(name, args, profile, pdfId);
      const current = generation()?.manual;
      if (!api || current !== manual) {
        api = new RobomClient(profile, (url, options) => {
          // Revocation during OAuth must also stop the following API request.
          if (!alive()) throw new Failure("Ortak oturum sona erdi.");
          return fetch(url, options);
        });
        manual = current;
      }
      if (p.operation === "write") recordWrite(s.id);
      const result = await api.execute(p, abort.signal);
      if (!alive()) throw new Failure(unavailable);
      res.end(JSON.stringify(result));
    } catch (e) {
      fail(e instanceof Failure ? e.message : unavailable);
    } finally {
      if (executing) busy = false;
    }
  });
  const stop = () => {
    if (abort.signal.aborted) return;
    abort.abort();
    server.close();
    server.closeAllConnections();
    try {
      forgetSession(s.id);
    } catch {}
    setTimeout(() => process.exit(0), 100).unref();
  };
  server.on("error", stop);
  server.listen(channel(s), () => {
    process.stdout.write("ready\n");
    const timer = setInterval(() => {
      try {
        if (!alive()) stop();
      } catch {
        stop();
      }
    }, 1000);
    timer.unref();
    setTimeout(stop, Math.max(1, s.until - Date.now())).unref();
  });
}

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { isDeepStrictEqual } from "node:util";
import type { Profile } from "../config/env.ts";
import { Gate, TTL } from "../domain/approvals.ts";
import { Failure } from "../domain/plan.ts";
import { type Result, RobomClient } from "../lib/robom-api-client.ts";
import { unlock, vaultPath } from "../lib/vault.ts";
import { page, reviewForm, unlockForm } from "./approval-ui.ts";
import { registry } from "./registry.ts";

type Pending = {
  id: string;
  url: string;
  name: string;
  args: unknown;
  cancel: () => void;
  until: number;
  completion?: Promise<void>;
  outcome?: Result | Failure;
};
export type ReviewLink = { reviewId: string; url: string };

// One pending review per local MCP process. Only a password-authenticated
// browser POST can resolve the private decision promise.
export class Reviews {
  private pending?: Pending;
  private revision?: Buffer;
  private current?: { profile: Profile; gate: Gate };
  private display?: (html: string) => void;
  private decide?: (yes: boolean) => void;
  private nonce?: string;
  constructor(
    private client: (p: Profile) => Pick<RobomClient, "execute"> = (p) => new RobomClient(p),
  ) {}
  // A new encrypted file invalidates approvals, cached tokens and draft previews,
  // even when the replacement account uses the same passphrase.
  private refresh() {
    let revision: Buffer;
    try {
      revision = readFileSync(vaultPath());
    } catch {
      this.close();
      return false;
    }
    if (!this.revision?.equals(revision)) {
      this.close();
      this.revision = revision;
    }
    if (this.pending && Date.now() >= this.pending.until) this.pending.cancel();
    return true;
  }
  private gateFor(profile: Profile) {
    if (this.current && isDeepStrictEqual(this.current.profile, profile)) return this.current.gate;
    const api = this.client(profile);
    const gate = new Gate(
      profile,
      (plan, detail, signal) =>
        new Promise<boolean>((resolve) => {
          this.nonce = randomUUID();
          this.decide = resolve;
          signal.addEventListener("abort", () => resolve(false), { once: true });
          this.display?.(reviewForm(plan, profile, detail, this.nonce));
        }),
      (p, s) => api.execute(p, s),
    );
    this.current = { profile, gate };
    return gate;
  }
  cancel(id: string) {
    if (this.pending?.id === id) this.pending.cancel();
  }
  close() {
    this.pending?.cancel();
    this.current = undefined;
    this.revision = undefined;
  }
  async call(name: string, args: unknown, ticket?: string): Promise<Result | ReviewLink> {
    if (!this.refresh())
      throw new Failure(
        "Robom Destek üzerinden API erişimi isteyin. Ardından robom-mcp setup ile kurulumu tamamlayın. Anahtarları sohbette paylaşmayın.",
      );
    const active = this.pending;
    if (ticket !== undefined) {
      if (!active || active.id !== ticket)
        throw new Failure("Onay bağlantısı geçersiz veya süresi dolmuş.");
      if (active.name !== name || !isDeepStrictEqual(active.args, args)) {
        if (!active.completion && !active.outcome) active.cancel();
        throw new Failure("İşlem veya parametreler değişti. Aynı onay kullanılamaz.");
      }
      // Once the human has decided, concurrent retries must join the same
      // execution. Recheck identity after awaiting, so only one consumes it.
      if (active.completion) {
        await active.completion;
        if (!this.refresh() || this.pending !== active)
          throw new Failure("Onay bağlantısı geçersiz veya süresi dolmuş.");
      }
      if (!active.outcome) return { url: active.url, reviewId: active.id };
      const outcome = active.outcome;
      active.cancel();
      if (outcome instanceof Failure) throw outcome;
      return outcome;
    }
    if (active)
      throw new Failure(
        "Bekleyen bir işlem var. Aynı işlemi reviewId ile sürdürün veya sürenin dolmasını bekleyin.",
      );
    if (!registry.get(name)?.schema.safeParse(args).success) throw new Failure("Geçersiz işlem.");
    const id = randomUUID(),
      path = `/review/${randomUUID()}`,
      abort = new AbortController();
    let phase: "login" | "waiting" | "executing" | "done" = "login";
    let attempts = 0;
    let execution: Promise<void> | undefined;
    const item: Pending = {
      id,
      name,
      args: structuredClone(args),
      url: "",
      until: Date.now() + TTL,
      cancel: () => {},
    };
    this.pending = item;
    const expire = () => item.cancel();
    const valid = () => this.pending === item && this.refresh() && !abort.signal.aborted;
    let timer = setTimeout(expire, TTL);
    timer.unref();
    const respond = (res: ServerResponse, status: number, html: string) => {
      res
        .writeHead(status, {
          "content-type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          // A stricter no-referrer policy also strips Origin from browser
          // form POSTs. Keep it locally, without sending the review URL off-site.
          "Referrer-Policy": "same-origin",
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'; font-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
        })
        .end(html);
    };
    const server = createServer(async (req, res) => {
      const origin = `http://127.0.0.1:${req.socket.localPort}`;
      if (
        this.pending !== item ||
        req.url !== path ||
        req.headers.host !== `127.0.0.1:${req.socket.localPort}`
      )
        return respond(res, 404, "");
      if (!valid()) return respond(res, 410, page("<h1>Onay bağlantısı artık geçerli değil.</h1>"));
      if (req.method === "GET" && phase === "login") return respond(res, 200, unlockForm());
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded"
      )
        return respond(res, 403, "");
      try {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 4096) throw new Error();
        }
        if (!valid()) return respond(res, 410, page("<h1>Onay bağlantısı artık geçerli değil.</h1>"));
        const form = new URLSearchParams(body);
        if (phase === "login" && form.has("pass")) {
          if (++attempts > 4) {
            item.cancel();
            return respond(
              res,
              429,
              page("<h1>Deneme sınırına ulaştın</h1><p>Sohbetten yeni bir onay bağlantısı iste.</p>"),
            );
          }
          let profile: Profile;
          try {
            profile = unlock(form.get("pass") ?? "");
          } catch {
            return respond(res, 403, unlockForm(true));
          }
          if (!valid()) return respond(res, 410, page("<h1>Onay bağlantısı artık geçerli değil.</h1>"));
          phase = "waiting";
          this.display = (html) => respond(res, 200, html);
          execution = this.gateFor(profile)
            .run(name, item.args, abort.signal)
            .then(
              (result) => {
                item.outcome = result;
              },
              (err) => {
                item.outcome = err instanceof Failure ? err : new Failure("İşlem başarısız oldu.");
              },
            )
            .finally(() => {
              if (this.pending !== item) return;
              if (!res.writableEnded)
                respond(
                  res,
                  400,
                  page("<h1>İşlem başlatılamadı</h1><p>Ayrıntıları sohbetten kontrol et.</p>"),
                );
              phase = "done";
              clearTimeout(timer);
              item.until = Date.now() + TTL;
              timer = setTimeout(expire, TTL);
              timer.unref();
              server.close();
            });
          return;
        }
        if (phase === "waiting" && this.nonce && form.get("nonce") === this.nonce && this.decide) {
          phase = "executing";
          clearTimeout(timer);
          item.until = Infinity;
          item.completion = execution;
          const yes =
            form.get("decision") === "allow" &&
            form.getAll("decision").length === 1 &&
            form.getAll("nonce").length === 1;
          this.nonce = undefined;
          this.decide(yes);
          this.decide = undefined;
          return respond(
            res,
            200,
            page(
              yes
                ? "<h1>Onayın alındı</h1><p>İşlemin sonucunu sohbetten kontrol et.</p>"
                : "<h1>İşlemi reddettin</h1><p>Robom’a istek gönderilmedi.</p>",
            ),
          );
        }
        return respond(res, 403, "");
      } catch {
        return respond(res, 400, "");
      }
    });
    item.cancel = () => {
      if (this.pending !== item) return;
      clearTimeout(timer);
      abort.abort();
      this.decide?.(false);
      this.decide = undefined;
      this.display = undefined;
      this.nonce = undefined;
      this.pending = undefined;
      server.close();
    };
    try {
      await new Promise<void>((ok, fail) => {
        server.once("error", fail);
        server.listen(0, "127.0.0.1", ok);
      });
      server.unref();
      const a = server.address();
      if (!a || typeof a === "string") throw new Error();
      item.url = `http://127.0.0.1:${a.port}${path}`;
      return { reviewId: id, url: item.url };
    } catch {
      item.cancel();
      throw new Failure("Yerel onay sayfası açılamadı.");
    }
  }
}

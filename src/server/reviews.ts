import { randomUUID } from "node:crypto";
import { readFileSync, watch } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { isDeepStrictEqual } from "node:util";
import type { Profile } from "../config/env.ts";
import { type Execute, Gate, requiresDecision, TTL } from "../domain/approvals.ts";
import { Failure } from "../domain/plan.ts";
import { type Result, RobomClient } from "../lib/robom-api-client.ts";
import {
  currentSession,
  forgetSession,
  generation,
  recordWrite,
  type SharedSession,
  sessionHours,
  summary,
} from "../lib/session-store.ts";
import { unlock, vaultPath } from "../lib/vault.ts";
import {
  dangerousForm,
  dangerousStarted,
  page,
  reviewForm,
  sharedForm,
  sharedStarted,
  unlockForm,
} from "./approval-ui.ts";
import { registry } from "./registry.ts";
import {
  closeName,
  openName,
  openSchema,
  startName,
  startSchema,
  statusName,
  stopName,
  stopSchema,
} from "./session-tools.ts";
import { openShared, sessionStatus, sharedRequest } from "./shared-session.ts";

type DangerousSession = {
  profile: Profile;
  until: number;
  timer: ReturnType<typeof setTimeout>;
  abort: AbortController;
};

type AgentGrant = {
  environment: Profile["environment"];
  maxMinutes: number;
  expiresAt: string;
};

type Pending = {
  id: string;
  url: string;
  name: string;
  args: unknown;
  cancel: () => void;
  until: number;
  completion?: Promise<void>;
  outcome?: Result | Failure;
  offerShared: boolean;
  shared?: SharedSession;
  agentGrant?: AgentGrant;
  delegationRevoked?: boolean;
};
export type ReviewLink = { reviewId: string; url: string; offerShared?: boolean };
function link(item: Pending): ReviewLink {
  return { reviewId: item.id, url: item.url, ...(item.offerShared && { offerShared: true }) };
}

// One pending review per local MCP process. Only a password-authenticated
// browser POST can resolve the private decision promise.
export class Reviews {
  private pending?: Pending;
  private dangerous?: DangerousSession;
  private agentGrant?: AgentGrant;
  private autoInFlight = false;
  private revision?: Buffer;
  private current?: { profile?: Profile; api?: Pick<RobomClient, "execute">; gate: Gate };
  private display?: (html: string) => void;
  private decide?: (yes: boolean) => void;
  private nonce?: string;
  constructor(
    private client: (p: Profile) => Pick<RobomClient, "execute"> = (p) => new RobomClient(p),
    private transport: "stdio" | "http" = "stdio",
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
    if (this.dangerous && (Date.now() >= this.dangerous.until || currentSession())) this.stopDangerous();
    if (this.agentGrant && Date.now() >= Date.parse(this.agentGrant.expiresAt))
      this.agentGrant = undefined;
    if (this.pending && Date.now() >= this.pending.until) this.pending.cancel();
    return true;
  }
  dangerousStatus() {
    if (!this.refresh() || !this.dangerous) return undefined;
    const { profile, until } = this.dangerous;
    return { environment: profile.environment, expiresAt: new Date(until).toISOString() };
  }
  private stopDangerous() {
    this.agentGrant = undefined;
    if (this.pending) this.pending.delegationRevoked = true;
    if (this.pending?.name === startName) this.pending.cancel();
    const session = this.dangerous;
    this.dangerous = undefined;
    if (session) {
      clearTimeout(session.timer);
      session.abort.abort();
    }
  }
  private activate(profile: Profile, minutes: number, startedBy: "browser" | "agent" = "browser") {
    const until = Date.now() + minutes * 60_000;
    const abort = new AbortController();
    // Interrupt an in-flight API call as soon as the profile is rotated.
    // Independent checks in refresh() also protect against missed file events.
    watch(vaultPath(), { persistent: false, signal: abort.signal }, () => {
      if (!abort.signal.aborted) this.refresh();
    }).on("error", () => {
      if (this.dangerous?.abort === abort) this.stopDangerous();
    });
    const timer = setTimeout(() => {
      if (this.dangerous?.timer === timer) this.stopDangerous();
    }, minutes * 60_000);
    timer.unref();
    this.dangerous = { profile, until, timer, abort };
    return {
      dangerousMode: true,
      startedBy,
      environment: profile.environment,
      expiresAt: new Date(until).toISOString(),
    };
  }
  private sharedExecution(shared: SharedSession, input: unknown): Execute {
    return async (p, signal) => {
      if (!this.refresh() || signal.aborted || requiresDecision(p.name))
        throw new Failure("Ortak oturum geçersiz.");
      // Keep the exact UUID shown to the user, even when the caller omitted it.
      const params = p.uuid ? { ...(input as object), uuid: p.uuid } : input;
      const result = await sharedRequest(shared, p.name, params, signal, p.pdfId);
      if (currentSession()?.id !== shared.id)
        throw new Failure("Oturum sona erdi. Tekrar denemeden önce kaydı kontrol edin.");
      return {
        ...result,
        automaticApproval: {
          mode: "shared",
          environment: shared.environment,
          expiresAt: summary(shared).expiresAt,
        },
      };
    };
  }
  private gateFor(access: Profile | SharedSession) {
    // One snapshot cache per encrypted profile, including reads by the shared
    // worker followed by a password-confirmed issue in this MCP process.
    const manual = "clientId" in access ? access : undefined;
    if (this.current) {
      if (manual && !this.current.profile) {
        this.current.profile = manual;
        this.current.api = this.client(manual);
      }
      return this.current.gate;
    }
    const gate = new Gate(
      { advanced: access.advanced },
      (plan, detail, signal) => {
        // An authenticated, time-limited session replaces only the per-call
        // prompt. The same Gate enforces plans and one-use draft snapshots.
        if (this.dangerous) return Promise.resolve(!!this.dangerousStatus());
        const profile = this.current?.profile;
        if (!profile) throw new Failure("Yerel parola gerekiyor.");
        return new Promise<boolean>((resolve) => {
          this.nonce = randomUUID();
          this.decide = resolve;
          signal.addEventListener("abort", () => resolve(false), { once: true });
          this.display?.(
            reviewForm(
              plan,
              profile,
              detail,
              this.nonce,
              this.transport === "stdio" && !currentSession(),
              this.pending?.offerShared,
            ),
          );
        });
      },
      (p, s) => {
        if (!this.refresh() || s.aborted) throw new Failure("Onay artık geçerli değil.");
        const item = this.pending;
        if (item?.shared && item.name === p.name)
          return this.sharedExecution(item.shared, item.args)(p, s);
        if (!this.current?.api) throw new Failure("Oturum geçersiz.");
        const active = this.transport === "stdio" ? currentSession() : undefined;
        if (active && this.current.profile && p.operation === "write") {
          recordWrite(active.id, true);
          this.current.api = this.client(this.current.profile);
        }
        return this.current.api.execute(p, s);
      },
      undefined,
      this.transport === "stdio" ? () => generation()?.stamp : undefined,
    );
    this.current = { profile: manual, api: manual ? this.client(manual) : undefined, gate };
    return gate;
  }
  cancel(id: string) {
    if (this.pending?.id !== id) return;
    if (this.pending.name === startName) this.stopDangerous();
    else this.pending.cancel();
  }
  close() {
    this.stopDangerous();
    this.pending?.cancel();
    this.current = undefined;
    this.revision = undefined;
  }
  async call(name: string, args: unknown, ticket?: string): Promise<Result | ReviewLink> {
    if (this.transport === "http" && name.startsWith("session."))
      throw new Failure("HTTP bağlantısında Dangerous Mode veya ortak oturum kullanılamaz.");
    if (name === closeName || name === statusName) {
      this.agentGrant = undefined;
      if (ticket !== undefined || !stopSchema.safeParse(args).success)
        throw new Failure("Parametre göndermeyin.");
      if (name === closeName) {
        if (
          this.pending?.name === openName ||
          (this.pending?.offerShared && !this.pending.shared && !this.pending.outcome)
        )
          this.pending.cancel();
        forgetSession();
        return { success: true, data: { active: false } };
      }
      const live = await sessionStatus();
      return { success: true, data: live ? summary(live) : { active: false } };
    }
    if (name === stopName) {
      if (ticket !== undefined || !stopSchema.safeParse(args).success)
        throw new Failure("Oturumu kapatmak için parametre göndermeyin.");
      this.stopDangerous();
      return { success: true, data: { dangerousMode: false } };
    }
    if (!this.refresh())
      throw new Failure(
        "Robom Destek üzerinden API erişimi isteyin. Ardından yerel terminalde npx robom-mcp@latest setup ile kurulumu tamamlayın. Anahtarları sohbette paylaşmayın.",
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
      if (!active.outcome) return link(active);
      const outcome = active.outcome;
      active.cancel();
      if (outcome instanceof Failure) throw outcome;
      // A grant only becomes usable after a successful, collected browser decision.
      const grant = active.agentGrant;
      if (
        grant &&
        !active.delegationRevoked &&
        outcome.success === true &&
        Date.now() < Date.parse(grant.expiresAt)
      ) {
        this.agentGrant = grant;
        return { ...outcome, agentGrant: { ...grant } };
      }
      return outcome;
    }
    const session = this.dangerous;
    if (session && name === startName)
      throw new Failure("Dangerous Mode zaten açık. Süreyi uzatmak için önce oturumu kapatın.");
    if (this.autoInFlight) throw new Failure("Önceki işlem henüz tamamlanmadı.");
    if (active && !(session && active.name === startName && active.outcome))
      throw new Failure(
        "Bekleyen bir işlem var. Aynı işlemi reviewId ile sürdürün veya sürenin dolmasını bekleyin.",
      );
    let shared = this.transport === "stdio" ? currentSession() : undefined;
    if (shared && !requiresDecision(name)) {
      // A reboot can leave SQLite metadata without a worker. Check before
      // dispatch, never replay an API request after an uncertain result.
      this.autoInFlight = true;
      try {
        shared = await sessionStatus();
        if (!this.refresh()) throw new Failure("Profil değişti. Yeniden deneyin.");
      } finally {
        this.autoInFlight = false;
      }
    }
    const opening = name === openName ? openSchema.safeParse(args).data : undefined;
    if ((opening || name === startName) && shared)
      throw new Failure("Ortak oturum zaten açık. Önce session.stop ile kapatın.");
    if (opening && session) throw new Failure("Önce Dangerous Mode’u kapatın.");
    const start = name === startName ? startSchema.safeParse(args).data : undefined;
    if (
      !opening &&
      !start &&
      (name === startName || !registry.get(name)?.schema.safeParse(args).success)
    )
      throw new Failure("Geçersiz işlem.");
    if (start?.activation === "agent" && !start.task)
      throw new Failure("Ajanın başlatması için kullanıcının açıkça istediği görev (task) gerekli.");
    // Consume before any asynchronous work. No ticket, model argument or
    // previous session can mint or renew a grant.
    const grant = this.agentGrant;
    this.agentGrant = undefined;
    if (grant && start?.activation === "agent") {
      const profile = this.current?.profile;
      if (
        !profile ||
        profile.environment !== grant.environment ||
        start.environment !== grant.environment
      )
        throw new Failure("İstenen ortam tek kullanımlık ajan izniyle eşleşmiyor.");
      if (start.minutes > grant.maxMinutes)
        throw new Failure("İstenen süre tek kullanımlık ajan iznini aşıyor.");
      return { success: true, data: this.activate(profile, start.minutes, "agent") };
    }
    if (shared && !requiresDecision(name)) {
      this.autoInFlight = true;
      try {
        const input = structuredClone(args);
        return await this.gateFor(shared).run(
          name,
          input,
          AbortSignal.timeout(65000),
          this.sharedExecution(shared, input),
        );
      } finally {
        this.autoInFlight = false;
      }
    }
    if (session) {
      this.autoInFlight = true;
      try {
        const result = await this.gateFor(session.profile).run(name, args, session.abort.signal);
        if (!this.refresh() || this.dangerous !== session)
          throw new Failure("Oturum sona erdi. Tekrar denemeden önce kaydı kontrol edin.");
        return result;
      } finally {
        this.autoInFlight = false;
      }
    }
    const id = randomUUID(),
      path = `/review/${randomUUID()}`,
      abort = new AbortController();
    let phase: "login" | "waiting" | "executing" | "done" = "login";
    let startProfile: Profile | undefined;
    let attempts = 0;
    let execution: Promise<void> | undefined;
    const item: Pending = {
      id,
      name,
      args: structuredClone(args),
      offerShared:
        this.transport === "stdio" && !shared && !opening && !start && !requiresDecision(name),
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
    const finish = () => {
      phase = "done";
      clearTimeout(timer);
      item.until = Date.now() + TTL;
      timer = setTimeout(expire, TTL);
      timer.unref();
      server.close();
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
      if (req.method === "GET" && phase === "login")
        return respond(res, 200, unlockForm(false, item.offerShared));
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
            return respond(res, 403, unlockForm(true, item.offerShared));
          }
          if (!valid()) return respond(res, 410, page("<h1>Onay bağlantısı artık geçerli değil.</h1>"));
          phase = "waiting";
          if (start || opening) {
            const environment = start?.environment ?? opening?.environment;
            if (environment && profile.environment !== environment) {
              item.outcome = new Failure("Seçilen ortam kayıtlı Robom profiliyle eşleşmiyor.");
              finish();
              return respond(res, 403, page("<h1>Ortam eşleşmiyor</h1><p>Oturum açılmadı.</p>"));
            }
            startProfile = profile;
            this.nonce = randomUUID();
            return respond(
              res,
              200,
              start
                ? dangerousForm(profile, start.minutes, this.nonce, start.task)
                : sharedForm(profile, opening?.hours ?? sessionHours, this.nonce),
            );
          }
          if (item.offerShared && currentSession()) item.offerShared = false;
          if (item.offerShared) startProfile = profile;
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
              finish();
            });
          return;
        }
        if (phase === "waiting" && this.nonce && form.get("nonce") === this.nonce) {
          const unique = form.getAll("decision").length === 1 && form.getAll("nonce").length === 1;
          const yes = unique && form.get("decision") === "allow";
          const inline =
            unique && form.get("decision") === "shared" && item.offerShared && !form.has("delegate");
          this.nonce = undefined;
          if (opening || inline) {
            const decide = this.decide;
            if (
              (opening ? !yes : !decide) ||
              !startProfile ||
              form.get("risk") !== "accepted" ||
              form.getAll("risk").length !== 1 ||
              this.dangerous ||
              currentSession()
            ) {
              if (inline) decide?.(false);
              else {
                item.outcome = new Failure("Ortak oturum için onay verilmedi.");
                finish();
              }
              return respond(res, 200, page("<h1>Ortak oturum açılmadı</h1>"));
            }
            phase = "executing";
            if (inline) item.completion = execution;
            try {
              const session = await openShared(
                startProfile,
                opening?.hours ?? sessionHours,
                abort.signal,
              );
              if (!valid()) {
                forgetSession(session.id);
                return respond(res, 410, page("<h1>Oturum geçersiz.</h1>"));
              }
              const state = summary(session);
              if (inline) {
                // Complete the original Gate once. A retry with reviewId only
                // collects its result, even while the worker is starting.
                item.shared = session;
                clearTimeout(timer);
                item.until = Infinity;
                this.decide = undefined;
                decide?.(true);
              } else {
                item.outcome = { success: true, data: state };
                finish();
              }
              return respond(res, 200, sharedStarted(startProfile, state.expiresAt, inline));
            } catch {
              if (inline) decide?.(false);
              else if (this.pending === item) {
                item.outcome = new Failure(
                  "Ortak oturum açılamadı. Durumu session.status ile kontrol edin.",
                );
                finish();
              }
              return respond(res, 500, page("<h1>Ortak oturum açılamadı</h1>"));
            }
          }
          if (start) {
            if (
              currentSession() ||
              !yes ||
              !startProfile ||
              form.get("risk") !== "accepted" ||
              form.getAll("risk").length !== 1 ||
              this.dangerous
            ) {
              item.outcome = new Failure("Dangerous Mode için onay verilmedi.");
              finish();
              return respond(
                res,
                200,
                page("<h1>Dangerous Mode açılmadı</h1><p>Her işlem için ayrı onay gerekiyor.</p>"),
              );
            }
            const status = this.activate(startProfile, start.minutes);
            item.outcome = { success: true, data: status };
            finish();
            return respond(res, 200, dangerousStarted(startProfile, status.expiresAt));
          }
          if (!this.decide) return respond(res, 403, "");
          item.offerShared = false;
          const max = form.get("maxMinutes") ?? "";
          if (
            yes &&
            this.transport === "stdio" &&
            !item.delegationRevoked &&
            this.current?.profile &&
            !currentSession() &&
            form.getAll("delegate").length === 1 &&
            form.get("delegate") === "once" &&
            form.getAll("maxMinutes").length === 1 &&
            /^(?:[1-9]|1[0-5])$/.test(max)
          ) {
            item.agentGrant = {
              environment: this.current.profile.environment,
              maxMinutes: Number(max),
              expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
            };
          }
          phase = "executing";
          clearTimeout(timer);
          item.until = Infinity;
          item.completion = execution;
          this.decide(yes);
          this.decide = undefined;
          return respond(
            res,
            200,
            page(
              yes
                ? `<h1>Onayın alındı</h1><p>İşlemin sonucunu sohbetten kontrol et.</p>${item.agentGrant ? `<p>İşlem başarılı olursa ajan bir sonraki çağrıda en fazla ${item.agentGrant.maxMinutes} dakikalık Dangerous Mode başlatabilir. İzin 15 dakika içinde kullanılmazsa silinir. İptal etmek için “Dangerous Mode’u kapat” yaz.</p>` : ""}`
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
      return link(item);
    } catch {
      item.cancel();
      throw new Failure("Yerel onay sayfası açılamadı.");
    }
  }
}

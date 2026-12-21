import { randomUUID } from "node:crypto";
import type { Profile } from "../config/env.ts";
import type { Result } from "../lib/robom-api-client.ts";
import { reviewableDraft } from "../schema/sales.ts";
import { Failure, type Plan, plan } from "./plan.ts";
export type Prompt = (p: Plan, preview: string | undefined, signal: AbortSignal) => Promise<boolean>;
export type Execute = (p: Plan, signal: AbortSignal) => Promise<Result>;
export const TTL = 120000;
export const requiresDecision = (name: string) => name === "sales.issue" || name === "incoming.confirm";

// Each MCP process serializes review decisions. A decision has no
// representation on the MCP wire. The only continuation is this invocation.
export class Gate {
  private active = false;
  private snapshots = new Map<
    string,
    { ticket: string; details: string; until: number; stamp?: string }
  >();
  constructor(
    private profile: Pick<Profile, "advanced">,
    private prompt: Prompt,
    private execute: Execute,
    private now = () => Date.now(),
    private generation: () => string | undefined = () => undefined,
  ) {}
  async run(name: string, input: unknown, signal: AbortSignal, shared?: Execute): Promise<Result> {
    if (this.active) throw new Failure("Başka bir işlem onay bekliyor.");
    this.active = true;
    let p: Plan | undefined;
    try {
      signal.throwIfAborted();
      p = plan(name, input, this.profile);
      for (const [id, entry] of this.snapshots) if (entry.until <= this.now()) this.snapshots.delete(id);
      const prior = this.snapshots.get(p.id);
      let stamp = name === "sales.issue" ? this.generation() : undefined;
      if (p.name === "sales.issue" && (!prior || prior.ticket !== p.snapshot || prior.stamp !== stamp))
        throw new Failure("Önce sales.get ile güncel taslağı görüntülemeyi onaylayın.");
      const deadline = Math.min(
        this.now() + TTL,
        p.name === "sales.issue" && prior ? prior.until : Infinity,
      );
      const timeout = AbortSignal.timeout(Math.max(1, deadline - this.now()));
      const review = AbortSignal.any([signal, timeout]);
      if (shared && requiresDecision(name)) throw new Failure("Fatura kararı için ayrı onay gerekiyor.");
      const yes = shared
        ? true
        : await this.prompt(p, p.name === "sales.issue" ? prior?.details : undefined, review);
      if (!yes || review.aborted || this.now() >= deadline)
        throw new Failure("Onay verilmedi veya süre doldu.");
      if (name === "sales.issue" && stamp !== this.generation())
        throw new Failure("Başka bir işlem yapıldı. sales.get ile taslağı yeniden inceleyin.");
      if (p.operation === "write") this.snapshots.clear();
      if (name === "sales.get") {
        // The review may have just created the first shared session.
        stamp = this.generation();
        this.snapshots.delete(p.id);
      }
      const result = await (shared ?? this.execute)(p, signal);
      signal.throwIfAborted();
      if (name === "sales.get") {
        if (stamp !== this.generation())
          throw new Failure("Taslak okuma sırasında değişmiş olabilir. Yeniden inceleyin.");
        const draft = reviewableDraft.safeParse(result.data);
        if (result.success === true && draft.success && String(draft.data.id) === p.id) {
          const ticket = randomUUID();
          this.snapshots.set(p.id, {
            ticket,
            stamp,
            details: JSON.stringify(result.data, null, 2),
            until: this.now() + TTL,
          });
          return { ...result, snapshot: ticket };
        }
      }
      return result;
    } catch (e) {
      const message =
        e instanceof Failure
          ? e.message
          : "İstek kesildi. Sonuç bilinmiyor. Tekrar denemeden önce kaydı kontrol edin.";
      throw new Failure(message + (p?.uuid ? ` · UUID ${p.uuid}` : ""));
    } finally {
      this.active = false;
    }
  }
}

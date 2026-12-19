import { randomUUID } from "node:crypto";
import type { Profile } from "../config/env.ts";
import type { Result } from "../lib/robom-api-client.ts";
import { Failure, type Plan, plan } from "./plan.ts";
export type Prompt = (p: Plan, preview: string | undefined, signal: AbortSignal) => Promise<boolean>;
export type Execute = (p: Plan, signal: AbortSignal) => Promise<Result>;
export const TTL = 120000;

// Each MCP process serializes review decisions. A decision has no
// representation on the MCP wire. The only continuation is this invocation.
export class Gate {
  private active = false;
  private snapshots = new Map<string, { ticket: string; details: string; until: number }>();
  constructor(
    private profile: Profile,
    private prompt: Prompt,
    private execute: Execute,
    private now = Date.now,
  ) {}
  async run(name: string, input: unknown, signal: AbortSignal): Promise<Result> {
    if (this.active) throw new Failure("Başka bir işlem onay bekliyor.");
    this.active = true;
    let p: Plan | undefined;
    try {
      signal.throwIfAborted();
      p = plan(name, input, this.profile);
      for (const [id, entry] of this.snapshots) if (entry.until <= this.now()) this.snapshots.delete(id);
      const prior = this.snapshots.get(p.id);
      if (p.name === "sales.issue" && (!prior || prior.ticket !== p.snapshot))
        throw new Failure("Önce sales.get ile güncel taslağı görüntülemeyi onaylayın.");
      const deadline = Math.min(
        this.now() + TTL,
        p.name === "sales.issue" && prior ? prior.until : Infinity,
      );
      const timeout = AbortSignal.timeout(Math.max(1, deadline - this.now()));
      const review = AbortSignal.any([signal, timeout]);
      const yes = await this.prompt(p, p.name === "sales.issue" ? prior?.details : undefined, review);
      if (!yes || review.aborted || this.now() >= deadline)
        throw new Failure("Onay verilmedi veya süre doldu.");
      if (p.operation === "write") this.snapshots.clear();
      if (name === "sales.get") this.snapshots.delete(p.id);
      const result = await this.execute(p, signal);
      if (name === "sales.get") {
        const d = result.data as Record<string, unknown>;
        if (
          result.success === true &&
          d?.status === "not_formalized" &&
          String(d.id) === p.id &&
          d.customer &&
          d.totals &&
          Array.isArray(d.lines) &&
          d.lines.length
        ) {
          const ticket = randomUUID();
          this.snapshots.set(p.id, {
            ticket,
            details: JSON.stringify(d, null, 2),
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

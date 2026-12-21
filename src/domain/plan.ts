import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";
import type { Profile } from "../config/env.ts";
import { dataDir } from "../config/env.ts";
import { safeIdBody } from "../lib/json.ts";
import { registry } from "../server/registry.ts";
export class Failure extends Error {}
export function plan(
  name: string,
  raw: unknown,
  profile: Pick<Profile, "advanced">,
  reviewedPdfId?: string,
) {
  const tool = registry.get(name);
  if (!tool) throw new Failure("Bilinmeyen işlem.");
  const parsed = tool.schema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues
      .map((e) => e.path.join("."))
      .filter(Boolean)
      .join(", ");
    throw new Failure(fields ? `Geçersiz parametreler (${fields}).` : "Geçersiz parametreler.");
  }
  if (tool.advancedOnly && !profile.advanced)
    throw new Failure("Bu işlem için gelişmiş modül gerekiyor.");
  const args = { ...parsed.data } as Record<string, unknown>;
  const id = String(args.id ?? "");
  const path = tool.path.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = String(args[key]);
    delete args[key];
    if (!/^[1-9]\d{0,17}$/.test(value)) throw new Failure("Kayıt numarası geçersiz.");
    return value;
  });
  const invoiceId = args.uuid;
  const snapshot = args.snapshot;
  let body = args.body as Record<string, unknown> | undefined;
  delete args.uuid;
  delete args.snapshot;
  delete args.body;
  if (name === "sales.createDraft") body = { ...body, mode: "draft", uuid: invoiceId ?? randomUUID() };
  if (body && (name === "sales.createDraft" || name === "sales.updateDraft")) {
    if (profile.advanced && !body.payment)
      throw new Failure("Gelişmiş modülde payment.due_date alanına vade tarihini girin.");
    if (!profile.advanced && body.payment)
      throw new Failure("Ödeme bilgisi girmek için gelişmiş modül gerekiyor.");
    if (!profile.advanced) delete body.payment;
  }
  if (tool.method !== "GET" && Object.keys(args).length > 0)
    throw new Failure("İşlem için desteklenmeyen parametreler gönderildi.");
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(args))
    if (value !== undefined) query.set(key, String(value));
  const target = path + (query.size ? `?${query.toString()}` : "");
  // The worker reconstructs the reviewed filename locally. Never take a path from IPC.
  const pdfId = path.endsWith("/pdf")
    ? reviewedPdfId === undefined
      ? randomUUID()
      : z.uuidv4().parse(reviewedPdfId)
    : undefined;
  const pdf = pdfId ? join(dataDir(), "pdf", `${name}-${id}-${pdfId}.pdf`) : undefined;
  return Object.freeze({
    name,
    id,
    method: tool.method,
    target,
    params: JSON.stringify(args, null, 2),
    body: body ? safeIdBody(body) : undefined,
    pdf,
    pdfId,
    uuid: body?.uuid,
    snapshot,
    description: tool.description,
    title: tool.title,
    operation: tool.operation,
  });
}
export type Plan = ReturnType<typeof plan>;

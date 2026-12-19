import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import type { Profile } from "../config/env.ts";
import { Failure, type Plan } from "../domain/plan.ts";
import { parseJson } from "./json.ts";

export type Result = Record<string, unknown>;
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;
const token = z.object({
  success: z.literal(true),
  data: z.object({ access_token: z.string().min(1), expires_in: z.number().positive() }),
});
const response = z.object({
  success: z.literal(true),
  data: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]),
  pages: z.record(z.string(), z.unknown()).optional(),
  created: z.record(z.string(), z.unknown()).optional(),
});
// Do not expose snippets of malformed upstream JSON in parser errors.
function decode(raw: string) {
  try {
    return parseJson(raw);
  } catch {
    return undefined;
  }
}
async function bounded(res: Response, limit: number) {
  const chunks: Uint8Array[] = [];
  const reader = res.body?.getReader();
  if (!reader) throw new Failure("Robom yanıtı boş.");
  let count = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    count += value.byteLength;
    if (count > limit) {
      await reader.cancel();
      throw new Failure("Robom yanıtı izin verilen boyutu aşıyor.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export class RobomClient {
  private current?: { value: string; expires: number };
  private blockedUntil = 0;
  constructor(
    private profile: Profile,
    private send: Fetcher = fetch,
  ) {}
  private async request(path: string, options: RequestInit, signal: AbortSignal) {
    const res = await this.send(this.profile.base + path, {
      ...options,
      signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
      redirect: "error",
    });
    if (res.status === 429) {
      const seconds = Math.max(1, Number(res.headers.get("Retry-After")) || 60);
      this.blockedUntil = Date.now() + seconds * 1000;
      throw new Failure(
        `İstek sınırına ulaşıldı. ${seconds} saniye sonra yeni bir onayla tekrar deneyin.`,
      );
    }
    return res;
  }
  private async authorize(signal: AbortSignal) {
    if (this.current && this.current.expires > Date.now() + 60_000) return this.current.value;
    const res = await this.request(
      "/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          grant_type: "client_credentials",
          client_id: this.profile.clientId,
          client_secret: this.profile.secret,
        }),
      },
      signal,
    );
    if (!res.ok) throw new Failure(`Robom erişim belirteci alınamadı. HTTP ${res.status}`);
    const parsed = token.safeParse(decode((await bounded(res, 32000)).toString()));
    if (!parsed.success) throw new Failure("Robom geçersiz bir erişim belirteci yanıtı döndürdü.");
    const { access_token, expires_in } = parsed.data.data;
    this.current = { value: access_token, expires: Date.now() + expires_in * 1000 };
    return access_token;
  }
  async execute(plan: Plan, signal: AbortSignal): Promise<Result> {
    if (Date.now() < this.blockedUntil)
      throw new Failure("İstek sınırı için bekleme süresi henüz dolmadı.");
    const bearer = await this.authorize(signal);
    signal.throwIfAborted();
    const res = await this.request(
      plan.target,
      {
        method: plan.method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${bearer}`,
          ...(plan.body ? { "Content-Type": "application/json" } : {}),
        },
        body: plan.body,
      },
      signal,
    );
    if (res.status === 401) this.current = undefined;
    if (res.status === 204 && plan.method === "DELETE") return { success: true, status: 204 };
    if (!res.ok) {
      const err = z
        .object({
          error: z.object({ code: z.number(), request_id: z.uuid().optional() }),
          data: z.object({ id: z.union([z.int(), z.string().regex(/^\d{1,18}$/)]) }).optional(),
        })
        .safeParse(res.body ? decode((await bounded(res, 262144)).toString()) : undefined);
      const info = err.success ? err.data : undefined;
      const fields = [`Robom HTTP ${res.status}`];
      if (info) fields.push(`hata kodu ${info.error.code}`);
      if (info?.data) fields.push(`kayıt ${info.data.id}`);
      if (info?.error.request_id) fields.push(`istek ${info.error.request_id}`);
      if (res.status >= 500) fields.push("Sonuç bilinmiyor. Tekrar denemeden önce kaydı kontrol edin.");
      throw new Failure(fields.join(" · "));
    }
    const type = res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (plan.pdf) {
      if (type !== "application/pdf") throw new Failure("Robom bir PDF dosyası döndürmedi.");
      const bytes = await bounded(res, 20 * 1024 * 1024);
      if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Failure("PDF dosyası geçersiz.");
      await mkdir(dirname(plan.pdf), { recursive: true, mode: 0o700 });
      await writeFile(plan.pdf, bytes, { flag: "wx", mode: 0o600 });
      return { success: true, file: plan.pdf, bytes: bytes.length };
    }
    if (type !== "application/json") throw new Failure("Robom beklenmeyen biçimde bir yanıt döndürdü.");
    const raw = (await bounded(res, 8 * 1024 * 1024)).toString();
    if (raw.includes(bearer) || raw.includes(this.profile.secret))
      throw new Failure("Hassas bilgi içeren yanıt engellendi.");
    const parsed = response.safeParse(decode(raw));
    if (!parsed.success)
      throw new Failure("Robom yanıtı geçersiz. Tekrar denemeden önce kaydı kontrol edin.");
    // Compare the serialized payload that MCP will receive, including JSON escapes.
    const payload = JSON.stringify(parsed.data);
    if (
      [bearer, this.profile.secret].some((value) => payload.includes(JSON.stringify(value).slice(1, -1)))
    )
      throw new Failure("Hassas bilgi içeren yanıt engellendi.");
    return parsed.data;
  }
}

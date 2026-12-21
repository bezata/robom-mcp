import { homedir } from "node:os";
import { resolve } from "node:path";
import { z } from "zod";
export const dataDir = () => resolve(homedir(), ".robom-mcp");
// Use only the exact endpoint paired with the key. Never retry at another host.
const productionEndpoints = new Set(["https://api-live.robom.com/v1", "https://api.robom.com/v1"]);
const profile = z.object({
  ROBOM_CLIENT_ID: z.uuid(),
  ROBOM_CLIENT_SECRET: z.string().min(12).max(100),
  ROBOM_COMPANY: z.string().min(1).max(100),
  ROBOM_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  ROBOM_PRODUCTION_URL: z.string().optional(),
  ROBOM_MODULE: z.enum(["basic", "advanced"]).default("basic"),
});
export function readProfile(env: Record<string, string | undefined>) {
  const parsed = profile.safeParse(env);
  if (!parsed.success)
    throw new Error(
      `${parsed.error.issues.map((x) => x.path.join(".")).join(", ")} profil ayarlarını kontrol edin.`,
    );
  const v = parsed.data;
  const base = v.ROBOM_ENV === "sandbox" ? "https://api-sandbox.robom.com/v1" : v.ROBOM_PRODUCTION_URL;
  if (!base || (v.ROBOM_ENV === "production" && !productionEndpoints.has(base)))
    throw new Error("Canlı ortam için API adresi geçersiz. Adresi Robom panelinden kontrol edin.");
  return {
    clientId: v.ROBOM_CLIENT_ID,
    secret: v.ROBOM_CLIENT_SECRET,
    company: v.ROBOM_COMPANY,
    environment: v.ROBOM_ENV,
    advanced: v.ROBOM_MODULE === "advanced",
    base,
  };
}
export type Profile = ReturnType<typeof readProfile>;

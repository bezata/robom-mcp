import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dataDir, type Profile, readProfile } from "../config/env.ts";

export const vaultPath = () => join(dataDir(), "profile.enc");
function key(pass: string, salt: Buffer) {
  if (pass.length < 12 || pass.length > 256)
    throw new Error("12 ile 256 karakter arasında bir parola belirleyin.");
  return scryptSync(pass, salt, 32, { N: 65536, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });
}
export function saveProfile(profile: Profile, pass: string) {
  const salt = randomBytes(16),
    iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(pass, salt), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(profile)), cipher.final()]);
  const dest = vaultPath(),
    tmp = `${dest}.${randomBytes(8).toString("hex")}`;
  mkdirSync(dataDir(), { mode: 0o700, recursive: true });
  writeFileSync(tmp, Buffer.concat([salt, iv, cipher.getAuthTag(), encrypted]), {
    flag: "wx",
    mode: 0o600,
  });
  renameSync(tmp, dest);
}
export function unlock(pass: string) {
  const b = readFileSync(vaultPath());
  const cipher = createDecipheriv("aes-256-gcm", key(pass, b.subarray(0, 16)), b.subarray(16, 28));
  cipher.setAuthTag(b.subarray(28, 44));
  const p = JSON.parse(
    Buffer.concat([cipher.update(b.subarray(44)), cipher.final()]).toString(),
  ) as Profile;
  return readProfile({
    ROBOM_CLIENT_ID: p.clientId,
    ROBOM_CLIENT_SECRET: p.secret,
    ROBOM_COMPANY: p.company,
    ROBOM_ENV: p.environment,
    ROBOM_PRODUCTION_URL: p.base,
    ROBOM_MODULE: p.advanced ? "advanced" : "basic",
  });
}

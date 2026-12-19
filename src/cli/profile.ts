import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { readProfile } from "../config/env.ts";
import { saveProfile } from "../lib/vault.ts";

async function ask(label: string, hidden = false) {
  const output = hidden
    ? new Writable({
        write(_chunk, _encoding, done) {
          done();
        },
      })
    : process.stdout;
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  reader.once("SIGINT", () => process.exit(130));
  try {
    process.stdout.write(`  ${label}  › `);
    return (await reader.question("")).trim();
  } finally {
    reader.close();
    if (hidden) console.log();
  }
}
export async function setupProfile() {
  const env = { ...process.env };
  console.log(
    env.ROBOM_ENV === "production"
      ? "  !  Canlı ortam · Onaylanan işlemler gerçek kayıtları etkiler."
      : "  Test ortamı · Sandbox",
  );
  if (
    !process.stdin.isTTY &&
    !(env.ROBOM_COMPANY && env.ROBOM_CLIENT_ID && env.ROBOM_CLIENT_SECRET && env.ROBOM_APPROVAL_PASSWORD)
  )
    throw new Error(
      "Kurulumu terminalde başlat. Profili daha sonra oluşturmak için --clients-only kullan.",
    );
  env.ROBOM_COMPANY ||= await ask("Firma etiketi");
  env.ROBOM_CLIENT_ID ||= await ask("Client ID");
  env.ROBOM_CLIENT_SECRET ||= await ask("Client Secret (gizli)", true);
  env.ROBOM_MODULE ||= process.stdin.isTTY
    ? (await ask("Modül [basic / advanced]")) || "basic"
    : "basic";
  const profile = readProfile(env);
  const pass =
    env.ROBOM_APPROVAL_PASSWORD || (await ask("Yeni onay parolası (12–256 karakter, gizli)", true));
  if (!env.ROBOM_APPROVAL_PASSWORD && pass !== (await ask("Parolayı tekrarla", true)))
    throw new Error("Parolalar eşleşmedi.");
  saveProfile(profile, pass);
  console.log(`  ✓  Profil şifreli kaydedildi · ${profile.environment}`);
}

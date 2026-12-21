import { createInterface } from "node:readline/promises";
import { VERSION } from "../config/package-version.ts";
import { tools } from "../server/registry.ts";
import { sessionTools } from "../server/session-tools.ts";

const paint = (n: number, value: string) =>
  process.stdout.isTTY && !("NO_COLOR" in process.env) ? `\x1b[${n}m${value}\x1b[0m` : value;
export const teal = (s: string) => paint(36, s);
export const dim = (s: string) => paint(2, s);
export const bold = (s: string) => paint(1, s);
export function banner() {
  console.log(`
  ${teal("╭──╮")}   ${bold("Robom")} ${dim(` /  MCP    v${VERSION}`)}
  ${teal("├─╮│")}   ${tools.length} API aracı  ·  ${sessionTools.length} oturum aracı
  ${teal("╵ ╰╯")}   ${dim("Varsayılan olarak her işlem ayrı onay ister.")}
`);
}
export function help() {
  banner();
  console.log(`  ${bold("Kurulum")}
    setup       Profilini oluştur ve yüklü istemcileri bağla
    doctor      Yerel kurulumu kontrol et

  ${bold("MCP istemcileri için")}
    stdio       Yerel istemcinin başlattığı MCP sunucusu
    http        Yerel HTTP bağlantısı (ROBOM_HTTP_TOKEN gerekir)

  ${bold("Örnekler")}
    robom-mcp setup
    robom-mcp setup --dry-run
    robom-mcp setup --clients codex,claude,gemini,agy
    robom-mcp setup --clients-only --yes

  ${dim("--yes yalnızca kurulumu onaylar. Ajanın başlatması için tek kullanımlık izin gerekir.")}
`);
}
export async function confirm() {
  if (!process.stdin.isTTY)
    throw new Error("Etkileşimli bir terminal kullan veya kurulum için --yes ekle.");
  const term = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^(?:e(?:vet)?|y(?:es)?)$/i.test(
      (
        await term.question(
          "  Robom MCP kurulsun veya güncellensin ve + işaretli istemciler bağlansın mı? [e/H] ",
        )
      ).trim(),
    );
  } finally {
    term.close();
  }
}

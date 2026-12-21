import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { dataDir } from "../config/env.ts";
import { vaultPath } from "../lib/vault.ts";
import { banner, bold, confirm, dim, teal } from "./design.ts";
import { setupProfile } from "./profile.ts";

export const clients = ["codex", "claude", "gemini", "agy"] as const;
export type Client = (typeof clients)[number];
const labels = { codex: "Codex", claude: "Claude Code", gemini: "Gemini CLI", agy: "Antigravity" };
export function addArgs(id: Client, command: string[]) {
  switch (id) {
    case "codex":
      return ["mcp", "add", "robom", "--", ...command];
    case "claude":
      return ["mcp", "add", "--scope", "user", "robom", "--", ...command];
    case "gemini":
      return ["mcp", "add", "--scope", "user", "robom", ...command];
    case "agy":
      return ["mcp", "add", "robom", ...command];
  }
}
function run(id: Client, args: string[]) {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("ROBOM_")) delete env[k];
  return spawnSync(id, args, {
    cwd: homedir(),
    encoding: "utf8",
    timeout: 30000,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
}
function registration(id: Client) {
  const home = homedir();
  if (id === "codex") {
    if (process.env.CODEX_HOME && !existsSync(process.env.CODEX_HOME)) return "available";
    const check = run(id, ["mcp", "get", "robom", "--json"]);
    if (check.status === 0) return "registered";
    if (/no (?:mcp )?server named/i.test(check.stderr ?? "")) return "available";
    return "check config";
  }
  const file =
    id === "claude"
      ? join(process.env.CLAUDE_CONFIG_DIR ?? home, ".claude.json")
      : id === "gemini"
        ? join(home, ".gemini", "settings.json")
        : join(home, ".gemini", "config", "mcp_config.json");
  if (!existsSync(file)) return "available";
  try {
    const settings = JSON.parse(readFileSync(file, "utf8"));
    return Object.hasOwn(settings.mcpServers ?? {}, "robom") ? "registered" : "available";
  } catch {
    return "check config";
  }
}
const compiled = import.meta.url.includes("/$bunfs/") || import.meta.url.includes("/~BUN/");
function launcherPath() {
  return resolve(
    dataDir(),
    "bin",
    compiled ? (process.platform === "win32" ? "robom.exe" : "robom") : "robom.mjs",
  );
}
function installLauncher() {
  const source = compiled ? process.execPath : fileURLToPath(import.meta.url);
  if (!compiled && !/\.m?js$/.test(source))
    throw new Error("Önce bun run build, ardından node dist/cli.js setup çalıştır.");
  const dir = join(dataDir(), "bin");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const dest = launcherPath();
  if (resolve(source) === dest) return compiled ? [dest, "stdio"] : [process.execPath, dest, "stdio"];
  const temp = `${dest}.${process.pid}`;
  copyFileSync(source, temp);
  chmodSync(temp, 0o700);
  renameSync(temp, dest);
  return compiled ? [dest, "stdio"] : [process.execPath, dest, "stdio"];
}
export async function setup(args: string[], doctor = false) {
  const { values } = parseArgs({
    args,
    options: {
      "clients-only": { type: "boolean" },
      "replace-profile": { type: "boolean" },
      clients: { type: "string" },
      "dry-run": { type: "boolean" },
      yes: { type: "boolean" },
    },
  });
  if (values["clients-only"] && values["replace-profile"])
    throw new Error("--clients-only ile --replace-profile birlikte kullanılamaz.");
  const filter = values.clients?.split(",") ?? [...clients];
  if (!filter.every((k) => clients.some((id) => k === id)))
    throw new Error("Desteklenen istemciler codex, claude, gemini ve agy.");
  banner();
  const dry = doctor || values["dry-run"];
  console.log(
    "  " +
      bold(doctor ? "Kurulum durumu" : dry ? "Kurulum önizlemesi" : "Yerel kurulum") +
      "   " +
      dim("kullanıcı düzeyi · stdio") +
      "\n",
  );
  console.log("  Önce Robom Destek’ten API erişimi iste.");
  console.log("  Destek & Yardım → Yeni Talep Oluştur");
  console.log(`  Profil · ${existsSync(vaultPath()) ? "hazır" : "kurulmamış"}\n`);
  const pending: Client[] = [];
  let failed = false;
  let registered = false;
  for (const id of clients.filter((id) => filter.includes(id))) {
    const probe = run(id, ["mcp", "add", "--help"]);
    const status =
      (probe.error as NodeJS.ErrnoException | undefined)?.code === "ENOENT"
        ? "not installed"
        : probe.status === 0
          ? registration(id)
          : "check CLI";
    if (status === "available") pending.push(id);
    if (status === "registered") registered = true;
    if (status.startsWith("check") || (values.clients && status === "not installed")) failed = true;
    console.log(
      "  " +
        (status === "registered" ? teal("✓") : status === "available" ? teal("＋") : "·") +
        "  " +
        labels[id].padEnd(17) +
        (
          {
            "not installed": "yüklü değil",
            registered: "zaten bağlı",
            available: "bağlanabilir",
            "check config": "ayarları kontrol et",
            "check CLI": "komut satırı aracını kontrol et",
          } as const
        )[status],
    );
  }
  console.log();
  if (!dry && !values["clients-only"] && (!existsSync(vaultPath()) || values["replace-profile"]))
    await setupProfile();
  const refresh = registered && existsSync(launcherPath());
  if (!dry && (pending.length || refresh) && (values.yes || (await confirm()))) {
    const command = installLauncher();
    if (refresh) console.log("  ✓  Yerel Robom MCP güncellendi. Mevcut istemci kayıtları korundu.");
    for (const id of pending) {
      if (registration(id) !== "available") {
        failed = true;
        console.warn(`  ${id} ayarları değişti. Kurulum atlandı.`);
        continue;
      }
      if (id === "codex" && process.env.CODEX_HOME)
        mkdirSync(process.env.CODEX_HOME, { recursive: true, mode: 0o700 });
      const result = run(id, addArgs(id, command));
      if (result.status === 0 && registration(id) === "registered")
        console.log(`${teal("  ✓  ") + labels[id]} bağlandı.`);
      else {
        failed = true;
        console.error(`  ×  ${labels[id]} bağlanamadı. ${id} mcp add --help ile ayarları kontrol et.`);
      }
    }
    console.log(
      `\n  ${bold("Sıradaki adım")}   ${existsSync(vaultPath()) ? "İstemcini yeniden başlat ve “Robom’da firma bilgilerimi göster” yaz." : "API erişimi aldıktan sonra profili tamamlamak için setup çalıştır."}\n`,
    );
  } else if (!pending.length || dry) console.log(`  ${dim("İstemci ayarları değişmedi.")}\n`);
  if (failed) process.exitCode = 1;
}

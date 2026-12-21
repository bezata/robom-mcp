import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { discover } from "../../scripts/smoke.ts";
import { registry, tools } from "./registry.ts";
import { sessionTools } from "./session-tools.ts";

const check = process.argv.includes("--check");
function emit(path: string, text: string) {
  if (check) {
    if (readFileSync(path, "utf8") !== text) throw new Error(`Run bun run inventory to refresh ${path}`);
  } else writeFileSync(path, text);
}

// Preserve the existing machine-readable HTTP/API inventory. Count the complete
// stdio surface from the compiled, profile-free server just as an MCP client does.
const { tools: registered, prompts, resources } = await discover();
assert.deepEqual(
  registered.map((t) => t.name).sort(),
  [...tools, ...sessionTools].map((t) => t.name).sort(),
);
const api = tools.map(({ schema: _schema, ...meta }) => meta);
emit("docs/tool-inventory.json", `${JSON.stringify(api, null, 2)}\n`);

const lines = [
  "# Robom MCP · Araç başvurusu",
  "",
  "Bu sayfayı `bun run inventory` yerel sunucunun MCP yanıtlarından üretir. [Kurulum](../README.md#kurulum) · [Girdi örnekleri](tr/README.md#fatura-bul-ve-indir) · [API yolları](tool-inventory.json)",
  "",
  `Yerel stdio bağlantısında ${registered.length} araç, ${resources.length} kaynak ve ${prompts.length} istem şablonu var. HTTP yalnızca ${api.length} API aracını sunar.`,
  "",
  "## Araçlar",
  "",
  "Normal modda her Robom isteğini ayrı onayla. İlk çağrıda `reviewId` gönderme. Onay bağlantısını yalnızca kullanıcı açar. Karardan sonra aynı aracı aynı parametrelerle ve dönen `reviewId` ile çağır. Sonuç belirsizse tekrar göndermeden önce Robom panelini kontrol et.",
  "",
  "Ortak oturumda yalnızca `sales.issue` ve `incoming.confirm` ayrıca onay ister. Dangerous Mode tüm API işlemlerini otomatik onaylar. [Riskler ve süreler](../README.md#ortak-oturum--24-saat)",
  "",
  "Yıldızlı alanlar zorunlu. Gelişmiş modül gereken araçlar ayrıca işaretlidir.",
  "",
  "| Araç | Girdi | Kullanım |",
  "| --- | --- | --- |",
];
for (const tool of registered) {
  const definition = registry.get(tool.name);
  const fields = Object.keys(tool.inputSchema.properties ?? {})
    .filter((name) => name !== "reviewId")
    .map((name) => `\`${name}${tool.inputSchema.required?.includes(name) ? "*" : ""}\``);
  const detail = definition?.description ?? tool.description;
  const level = definition?.advancedOnly ? " **Gelişmiş**" : "";
  lines.push(`| \`${tool.name}\`${level} | ${fields.join(", ") || "Yok"} | ${detail} |`);
}
lines.push("", "## Kaynaklar", "");
if (!resources.length)
  lines.push("Sunucu MCP kaynağı sunmaz. Fatura ve PDF erişimi araçlar üzerinden gerçekleşir.");
for (const resource of resources) lines.push(`- \`${resource.uri}\` · ${resource.name}`);
lines.push("", "## MCP istemleri", "");
for (const prompt of prompts) lines.push(`- \`${prompt.name}\` · ${prompt.description}`);
emit("docs/tools.md", `${lines.join("\n")}\n`);

const badges = [
  ["tools", registered.length, "araçlar"],
  ["resources", resources.length, "kaynaklar"],
  ["prompts", prompts.length, "mcp-istemleri"],
].map(
  ([label, count, anchor]) =>
    `[![MCP ${label}](https://img.shields.io/badge/MCP_${label}-${count}-175cd3?labelColor=181d27)](docs/tools.md#${anchor})`,
);
const readme = readFileSync("README.md", "utf8");
const section = /<!-- inventory -->[\s\S]*?<!-- \/inventory -->/;
assert.match(readme, section);
emit(
  "README.md",
  readme.replace(section, `<!-- inventory -->\n${badges.join("\n")}\n<!-- /inventory -->`),
);

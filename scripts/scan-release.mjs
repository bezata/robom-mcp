import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { badge, payloads, reportTable, sha256, virusTotal } from "./virustotal.mjs";

const scan = virusTotal(process.env.VT_API_KEY);
delete process.env.VT_API_KEY;
const { version, name } = JSON.parse(readFileSync("package.json", "utf8"));
const archive = `${name}-${version}.tgz`;
const readme = readFileSync("README.md", "utf8");
const marker = "<!-- verified-reports -->";
if (!readme.includes(marker)) throw Error("Missing VirusTotal report section");
const reports = await scan(payloads);
const status = badge(version, reports);
const bundledStatus = "docs/virustotal.json";
const publicBadge = `https://img.shields.io/static/v1?label=VirusTotal&message=${encodeURIComponent(status.message)}&color=${status.color}&labelColor=${status.labelColor}&logo=virustotal&logoColor=white`;
const packageReadme = readme
  .replace(marker, reportTable(reports))
  .replace(/https:\/\/img\.shields\.io\/endpoint\?url=[^)\s]+/, publicBadge)
  .replace("(https://www.npmjs.com/package/robom-mcp#virustotal)", "(#virustotal)")
  .replace(
    /(\.\.\/)?(docs\/(?:images|diagrams|tr|de|architecture|tool-inventory|release)[\w/.-]*|skills\/robom\/SKILL\.md|LICENSE\.md|CHANGELOG\.md|THIRD_PARTY_NOTICES\.txt)(?=[#")])/g,
    (_match, _up, path) => `https://cdn.jsdelivr.net/npm/${name}@${version}/${path}`,
  );
writeFileSync(bundledStatus, `${JSON.stringify(status, null, 2)}\n`, { flag: "wx" });
writeFileSync("README.md", packageReadme);
try {
  execFileSync(process.execPath, ["scripts/release-pack.mjs"], { stdio: "inherit" });
} finally {
  writeFileSync("README.md", readme);
  unlinkSync(bundledStatus);
}
const archivePath = `release/${archive}`;
const packed = execFileSync("tar", ["-xOzf", archivePath, "package/dist/cli.js"], {
  maxBuffer: 16 * 1024 * 1024,
});
if (
  !packed.equals(readFileSync("dist/cli.js")) ||
  (await sha256("dist/cli.js")) !== reports.find((r) => r.file === "cli.js").sha256
)
  throw Error("The npm CLI bytes differ from the scanned file");
const [final] = await scan([archivePath]);
if ((await sha256(archivePath)) !== final.sha256) throw Error("npm archive changed after the scan");
const all = [final, ...reports];
const table = `## VirusTotal · v${version}\n\n${reportTable(all)}\n`;
mkdirSync("verified", { recursive: true });
copyFileSync(archivePath, `verified/${archive}`);
writeFileSync("verified/virustotal.json", `${JSON.stringify({ version, reports: all }, null, 2)}\n`);
writeFileSync("verified/virustotal.md", table);
writeFileSync("verified/npm.sha256", `${final.sha256}  ${archive}\n`);
if (process.env.GITHUB_STEP_SUMMARY)
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, table, { flag: "a" });

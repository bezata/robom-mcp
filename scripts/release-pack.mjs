import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) throw new Error("Expected a stable version");
if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== `v${pkg.version}`) {
  throw new Error("Release tag must match the package version");
}

mkdirSync("release", { recursive: true });
const [pack] = JSON.parse(
  execFileSync("npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", "release"], {
    encoding: "utf8",
  }),
);
const required = new Set([
  "dist/cli.js",
  "package.json",
  "skills/robom/SKILL.md",
  "LICENSE.md",
  "THIRD_PARTY_NOTICES.txt",
  "README.md",
  "docs/tool-inventory.json",
  "docs/README.md",
  "docs/tools.md",
  "docs/architecture.md",
  "docs/release.md",
  "skills/robom/agents/openai.yaml",
  "docs/tr/README.md",
  "docs/de/README.md",
  "docs/diagrams/architecture.html",
  "docs/diagrams/approval.html",
  "docs/diagrams/flows.css",
  ...[
    "index",
    "setup",
    "dangerous",
    "session",
    "draft",
    "issue",
    "retrieval",
    "incoming",
    "collections",
    "release",
  ].map((file) => `docs/diagrams/${file}.html`),
]);
for (const { path } of pack.files) {
  if (required.delete(path) || path === "CHANGELOG.md") continue;
  if (path !== "docs/virustotal.json" && !/^docs\/images\/[\w-]+\.png$/.test(path)) {
    throw new Error(`Unexpected npm file: ${path}`);
  }
}
if (required.size) throw new Error(`Missing npm files: ${[...required].join(", ")}`);

const tmp = mkdtempSync(join(tmpdir(), "robom-pack-"));
try {
  execFileSync("tar", ["-xzf", join("release", pack.filename), "-C", tmp]);
  const cli = join(tmp, "package/dist/cli.js");
  const version = execFileSync(process.execPath, [cli, "--version"], { encoding: "utf8", cwd: tmp });
  if (version.trim() !== pkg.version) throw new Error("Unexpected packaged version");
  console.log(`Verified ${pack.filename} (${pack.files.length} files)`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

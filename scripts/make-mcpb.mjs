import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const host = `${process.platform === "win32" ? "windows" : process.platform}-${process.arch}`;
const platform = process.argv[2] ?? host;
if (!/^(?:(darwin|linux)-(arm64|x64)|windows-x64)$/.test(platform)) {
  throw new Error(`Unsupported build target: ${platform}`);
}
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const windows = platform === "windows-x64";
const ext = windows ? ".exe" : "";
const stem = `${pkg.name}-${platform}`;
const dist = join(root, "release");
const archive = join(dist, `${stem}.mcpb`);
const tmp = mkdtempSync(join(tmpdir(), "robom-bundle-"));

try {
  mkdirSync(dist, { recursive: true });
  mkdirSync(join(tmp, "dist"));
  const notices = ["LICENSE.md", "THIRD_PARTY_NOTICES.txt"];
  for (const file of notices) copyFileSync(join(root, file), join(tmp, file));
  manifest.version = pkg.version;
  manifest.compatibility.platforms = [windows ? "win32" : platform.split("-")[0]];
  const entry = `dist/robom-mcp${ext}`;
  manifest.server.entry_point = entry;
  manifest.server.mcp_config.command = `\${__dirname}/${entry}`;
  writeFileSync(join(tmp, "manifest.json"), JSON.stringify(manifest, null, 2));
  const binary = join(tmp, entry);
  execFileSync(
    "bun",
    ["build", "--compile", `--target=bun-${platform}`, join(root, "src/cli.ts"), "--outfile", binary],
    { cwd: tmp, stdio: "inherit" },
  );
  chmodSync(binary, 0o755);
  if (
    platform === host &&
    execFileSync(binary, ["--version"], { encoding: "utf8" }).trim() !== pkg.version
  ) {
    throw new Error("The compiled executable reports an unexpected version.");
  }
  copyFileSync(binary, join(dist, stem + ext));
  // Never update an existing zip in place. Stale entries could include local files.
  rmSync(archive, { force: true });
  execFileSync("zip", ["-X", "-q", archive, "manifest.json", ...notices, entry], {
    cwd: tmp,
    stdio: "inherit",
  });
  execFileSync("unzip", ["-tq", archive], { stdio: "inherit" });
  console.log(`Built ${stem}${ext} and ${stem}.mcpb`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

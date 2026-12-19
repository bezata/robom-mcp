import { chmodSync } from "node:fs";

const result = await Bun.build({
  entrypoints: ["src/cli.ts"],
  outdir: "dist",
  target: "node",
  format: "esm",
  banner: "#!/usr/bin/env node",
  minify: false,
});
if (!result.success) throw new AggregateError(result.logs, "Build failed");
chmodSync("dist/cli.js", 0o755);

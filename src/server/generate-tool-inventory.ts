import { readFileSync, writeFileSync } from "node:fs";
import { tools } from "./registry.ts";

const output = `${JSON.stringify(
  tools.map(({ schema: _schema, description: _description, ...meta }) => meta),
  null,
  2,
)}\n`;
const path = "docs/tool-inventory.json";
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== output) throw new Error("Run bun run inventory");
} else writeFileSync(path, output);

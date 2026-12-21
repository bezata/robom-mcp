import { help } from "./cli/design.ts";
import { setup } from "./cli/setup.ts";
import { VERSION } from "./config/package-version.ts";

import { startHttp } from "./server/http.ts";
import { sessionWorker } from "./server/shared-session.ts";
import { startStdio } from "./server/stdio.ts";

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === "setup" || command === "doctor") return setup(args, command === "doctor");
  if (args.length) throw new Error("Beklenmeyen parametreler.");
  switch (command) {
    case undefined:
      // Bare invocation by an MCP host must keep stdout exclusively for JSON-RPC.
      if (process.stdin.isTTY) return help();
      return startStdio();
    case "help":
    case "-h":
    case "--help":
      return help();
    case "-v":
    case "--version":
      return console.log(VERSION);

    case "session-worker":
      return sessionWorker().catch(() => {
        throw new Error("Ortak oturum başlatılamadı.");
      });
    case "stdio":
      return startStdio();
    case "http":
      return startHttp();
    default:
      throw new Error("Bilinmeyen komut. Yardım için robom-mcp --help kullan.");
  }
}
main().catch((e) => {
  console.error(`robom-mcp · ${e.message}`);
  process.exitCode = 1;
});

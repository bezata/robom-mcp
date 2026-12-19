import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./create-server.ts";
import { Reviews } from "./reviews.ts";
export function startStdio() {
  const reviews = new Reviews();
  process.stdin.once("end", () => reviews.close());
  return serveStdio(() => createServer(reviews));
}

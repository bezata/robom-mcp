import { createServer as http } from "node:http";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "./create-server.ts";
import { Reviews } from "./reviews.ts";

export function httpServer(bearer: string) {
  if (!/^[\w.-]{32,256}$/.test(bearer))
    throw new Error("ROBOM_HTTP_TOKEN için en az 32 rastgele karakter belirleyin.");
  const reviews = new Reviews(undefined, "http");
  const handle = toNodeHandler(
    createMcpHandler(() => createServer(reviews, "http")),
    { maxRequestBodySize: 524288 },
  );
  const server = http((req, res) => {
    if (
      req.headers.host !== `127.0.0.1:${req.socket.localPort}` ||
      req.headers.origin !== undefined ||
      req.url !== "/mcp"
    ) {
      res.writeHead(403).end();
      return;
    }
    if (req.headers.authorization !== `Bearer ${bearer}`) {
      res.writeHead(401).end();
      return;
    }
    void handle(req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  server.once("close", () => reviews.close());
  return server;
}
export function startHttp() {
  const srv = httpServer(process.env.ROBOM_HTTP_TOKEN ?? "");
  srv.listen(3789, "127.0.0.1", () => console.error("Robom MCP · http://127.0.0.1:3789/mcp"));
}

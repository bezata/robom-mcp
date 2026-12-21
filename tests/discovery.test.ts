import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { expect, it } from "vitest";
import ownership from "../glama.json";
import manifest from "../manifest.json";
import pkg from "../package.json";
import registry from "../server.json";

it("keeps directory identities and local stdio launchers aligned", () => {
  expect(ownership.maintainers).toContain("bezata");
  expect(pkg.mcpName).toBe(`io.github.bezata/${pkg.name}`);
  expect(registry).toMatchObject({
    name: pkg.mcpName,
    version: pkg.version,
    packages: [
      {
        identifier: pkg.name,
        registryType: "npm",
        version: pkg.version,
        transport: { type: "stdio" },
        packageArguments: [{ type: "positional", value: "stdio" }],
      },
    ],
  });
  expect(manifest).toMatchObject({
    name: pkg.name,
    version: pkg.version,
    server: { type: "binary", mcp_config: { args: ["stdio"] } },
  });
  expect(readFileSync("smithery.yaml", "utf8")).toContain(
    `['-y', '${pkg.name}@${pkg.version}', 'stdio']`,
  );
});

function checkFields(schema: unknown, path: string) {
  if (!schema || typeof schema !== "object") return;
  if ("properties" in schema && schema.properties && typeof schema.properties === "object") {
    for (const [name, child] of Object.entries(schema.properties)) {
      const field = `${path}.${name}`;
      expect(child, field).toMatchObject({ description: expect.stringMatching(/\S/) });
      checkFields(child, field);
    }
  }
  if ("anyOf" in schema && Array.isArray(schema.anyOf)) {
    for (const child of schema.anyOf) checkFields(child, path);
  }
  if ("items" in schema) checkFields(schema.items, path);
}

it("discovers all tools without a profile and refuses API access until setup", async () => {
  const home = mkdtempSync(join(tmpdir(), "robom-empty-"));
  const client = new Client(
    { name: "discovery", version: "1.0.0" },
    {
      versionNegotiation: { mode: { pin: "2026-07-28" } },
    },
  );
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [resolve("dist/cli.js")],
        env: { HOME: home, USERPROFILE: home },
        cwd: home,
      }),
    );
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(61);
    expect(client.getServerCapabilities()?.resources).toBeUndefined();
    expect((await client.listPrompts()).prompts).toHaveLength(1);
    for (const tool of tools) {
      checkFields(tool.inputSchema, tool.name);
      expect(tool.inputSchema.additionalProperties).toBe(false);
      expect(tool.annotations).toMatchObject({
        readOnlyHint: expect.any(Boolean),
        destructiveHint: expect.any(Boolean),
        idempotentHint: expect.any(Boolean),
        openWorldHint: !tool.name.startsWith("session."),
      });
      const supportsReview = !["session.stop", "session.status", "session.stopDangerous"].includes(
        tool.name,
      );
      expect(Object.hasOwn(tool.inputSchema.properties ?? {}, "reviewId")).toBe(supportsReview);
      if (tool.name.endsWith(".pdf")) {
        expect(tool.annotations).toMatchObject({ readOnlyHint: false, idempotentHint: false });
      }
    }
    const missing = await client.callTool({ name: "company.get", arguments: {} });
    expect(missing.isError).toBe(true);
    expect(missing.structuredContent).toBeUndefined();
    expect(JSON.stringify(missing.content)).toContain("npx robom-mcp@latest setup");
    expect(readdirSync(home)).toEqual([]);
  } finally {
    await client.close();
    rmSync(home, { force: true, recursive: true });
  }
}, 15000);

import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import pkg from "../package.json" with { type: "json" };

export async function discover(docker = false) {
  const home = mkdtempSync(join(tmpdir(), "robom-discovery-"));
  const client = new Client(
    { name: "robom-discovery", version: pkg.version },
    {
      versionNegotiation: { mode: "legacy" },
    },
  );
  try {
    const transport = new StdioClientTransport(
      docker
        ? {
            command: "docker",
            args: ["run", "--rm", "--read-only", "--network", "none", "-i", "robom-mcp:discovery"],
          }
        : {
            command: process.execPath,
            args: [resolve("dist/cli.js")],
            env: { HOME: home, USERPROFILE: home },
            cwd: home,
          },
    );
    await client.connect(transport);
    assert.equal(client.getServerVersion()?.version, pkg.version);
    const capabilities = client.getServerCapabilities();
    const { tools } = await client.listTools();
    const prompts = capabilities?.prompts ? (await client.listPrompts()).prompts : [];
    const resources = capabilities?.resources ? (await client.listResources()).resources : [];
    assert.ok(tools.some((tool) => tool.name === "sales.list"));
    assert.ok(tools.some((tool) => tool.name === "session.status"));
    assert.ok(prompts.some((prompt) => prompt.name === "robom-dangerous-mode"));
    assert.deepEqual(readdirSync(home), []);
    return { tools, prompts, resources };
  } finally {
    await client.close();
    rmSync(home, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const { tools, prompts, resources } = await discover(process.argv.includes("--docker"));
  console.log(
    `robom-mcp ${pkg.version} · ${tools.length} tools, ${resources.length} resources, ${prompts.length} prompts`,
  );
}

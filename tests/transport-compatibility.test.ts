import { mkdtempSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { expect, it, vi } from "vitest";
import { addArgs, clients } from "../src/cli/setup.ts";
import { saveProfile, vaultPath } from "../src/lib/vault.ts";

import { httpServer } from "../src/server/http.ts";
import type { ReviewLink } from "../src/server/reviews.ts";
import { profile } from "./helpers.ts";

async function listen(s: Server) {
  await new Promise<void>((done) => s.listen(0, "127.0.0.1", done));
  const addr = s.address();
  if (!addr || typeof addr === "string") throw new Error("No address");
  return addr.port;
}

it.each([
  { kind: "stdio", modern: false },
  { kind: "http", modern: false },
  { kind: "stdio", modern: true },
  { kind: "http", modern: true },
])(
  "uses the reviewId fallback without URL support over $kind (modern=$modern)",
  async ({ kind, modern }) => {
    const home = mkdtempSync(join(tmpdir(), "robom test "));
    vi.stubEnv("HOME", home);
    vi.stubEnv("USERPROFILE", home);
    const bearer = "b".repeat(64);
    const http = httpServer(bearer);
    const client = new Client(
      { name: "smoke", version: "0.1.0" },
      {
        versionNegotiation: { mode: modern ? { pin: "2026-07-28" } : "legacy" },
        capabilities: { elicitation: { form: {} } },
      },
    );
    try {
      expect(vaultPath().startsWith(home)).toBe(true);
      saveProfile({ ...profile, clientId: crypto.randomUUID() }, "example-password");
      if (kind === "stdio") {
        await client.connect(
          new StdioClientTransport({
            command: process.execPath,
            args: [resolve("dist/cli.js"), "stdio"],
            env: { HOME: home, USERPROFILE: home },
          }),
        );
      } else {
        const url = new URL(`http://127.0.0.1:${await listen(http)}/mcp`);
        expect((await fetch(url)).status).toBe(401);
        expect(
          (
            await fetch(url, {
              headers: { Origin: "https://example.org", Authorization: `Bearer ${bearer}` },
            })
          ).status,
        ).toBe(403);
        await client.connect(
          new StreamableHTTPClientTransport(url, {
            requestInit: { headers: { Authorization: `Bearer ${bearer}` } },
          }),
        );
      }
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(kind === "stdio" ? 61 : 56);
      if (kind === "stdio") {
        expect(
          tools
            .filter((t) => !t.name.startsWith("session."))
            .every((t) => t.description?.includes("Dangerous Mode")),
        ).toBe(true);
        expect((await client.listPrompts()).prompts.map((p) => p.name)).toContain(
          "robom-dangerous-mode",
        );
        const template = await client.getPrompt({
          name: "robom-dangerous-mode",
          arguments: { environment: "sandbox", minutes: "2", task: "Faturalarımı listele" },
        });
        expect(JSON.stringify(template.messages)).toContain("session.stopDangerous");
        const agentTemplate = await client.getPrompt({
          name: "robom-dangerous-mode",
          arguments: { environment: "production", minutes: "3", activation: "agent", task: "Listele" },
        });
        expect(JSON.stringify(agentTemplate.messages)).toContain("activation=agent");
        expect(JSON.stringify(template.messages)).not.toContain("activation=agent");
        const stop = await client.callTool({ name: "session.stopDangerous", arguments: {} });
        expect(stop.structuredContent).toMatchObject({ success: true, data: { dangerousMode: false } });
      } else expect(tools.some((t) => t.name.startsWith("session."))).toBe(false);
      expect(
        tools.every((t) => t.inputSchema.type === "object" && t.outputSchema?.type === "object"),
      ).toBe(true);
      const request = { name: "company.get", arguments: {} };
      const proposed = await client.callTool(request);
      expect(proposed.structuredContent).toMatchObject({ success: false, status: "approval_required" });
      const { url, reviewId } = proposed.structuredContent as { url: string; reviewId: string };
      expect((await fetch(url)).status).toBe(200);
      const post = (body: Record<string, string>) =>
        fetch(url, {
          method: "POST",
          headers: { Origin: new URL(url).origin },
          body: new URLSearchParams(body),
        });
      const wrong = await post({ pass: "not-the-password" });
      expect(wrong.status).toBe(403);
      expect(await wrong.text()).toContain("Parola doğrulanamadı");
      const form = await (await post({ pass: "example-password" })).text();
      expect(form).toContain("company.get");
      expect(form.includes('name="delegate"')).toBe(kind === "stdio");
      expect(form.includes('value="shared"')).toBe(kind === "stdio");
      const nonce = form.match(/name="nonce" value="([^"]+)"/)?.[1];
      expect(nonce).toBeTruthy();
      expect((await post({ nonce: nonce ?? "", decision: "deny" })).status).toBe(200);
      const answer = await client.callTool({ ...request, arguments: { reviewId } });
      expect(answer.isError).toBe(true);
      expect(JSON.stringify(answer)).toContain("Onay verilmedi");
    } finally {
      await client.close();

      http.close();
      vi.unstubAllEnvs();
      rmSync(home, { recursive: true, force: true });
    }
  },
  15000,
);

it.each(clients)("installs %s without trust overrides, API keys or shell parsing", (id) => {
  const command = ["/path to/node", "/path to/file.mjs", "stdio"];
  const argv = addArgs(id, command);
  expect(argv.slice(-3)).toEqual(command);
  expect(argv).not.toContain("--trust");
  expect(argv).not.toContain("--env");
  expect(argv).toContain("robom");
});

it.each([
  { kind: "stdio", native: false },
  { kind: "http", native: false },
  { kind: "stdio", native: true },
  { kind: "http", native: true },
])(
  "keeps browser decisions independent of URL elicitation over $kind (native=$native)",
  async ({ kind, native }) => {
    const home = mkdtempSync(join(tmpdir(), "robom-native-"));
    vi.stubEnv("HOME", home);
    vi.stubEnv("USERPROFILE", home);
    vi.stubEnv("ROBOM_APPROVAL_DELIVERY", native ? "native" : undefined);
    const bearer = "x".repeat(64);
    const http = httpServer(bearer);
    const client = new Client(
      { name: "native", version: "1" },
      {
        capabilities: { elicitation: { url: {} } },
        versionNegotiation: { mode: { pin: "2026-07-28" } },
      },
    );
    const urls: string[] = [];
    client.setRequestHandler("elicitation/create", async (request) => {
      if (request.params.mode !== "url") throw new Error("Expected URL elicitation");
      urls.push(request.params.url);
      // Some clients advertise URL prompts but decline them before showing the URL.
      if (urls.length === 1) return { action: "decline" as const };
      if (urls.length === 2) return { action: "cancel" as const };
      return { action: "accept" as const };
    });
    try {
      expect(vaultPath().startsWith(home)).toBe(true);
      saveProfile({ ...profile, clientId: crypto.randomUUID() }, "example-password");
      if (kind === "http") {
        const url = new URL(`http://127.0.0.1:${await listen(http)}/mcp`);
        await client.connect(
          new StreamableHTTPClientTransport(url, {
            requestInit: { headers: { Authorization: `Bearer ${bearer}` } },
          }),
        );
      } else {
        await client.connect(
          new StdioClientTransport({
            command: process.execPath,
            args: [resolve("dist/cli.js"), "stdio"],
            env: {
              HOME: home,
              USERPROFILE: home,
              ...(native ? { ROBOM_APPROVAL_DELIVERY: "native" } : {}),
            },
          }),
        );
      }
      if (native) {
        for (const message of ["reddetti", "iptal"]) {
          const refused = await client.callTool({ name: "sales.list", arguments: { limit: 10 } });
          expect(refused.isError).toBe(true);
          expect(JSON.stringify(refused)).toContain(message);
          expect(refused.structuredContent).toBeUndefined();
          const url = urls.at(-1);
          if (!url) throw new Error("Expected a native URL request");
          await expect(fetch(url)).rejects.toThrow();
        }
      }
      for (const name of ["sales.list", "incoming.list"]) {
        const args = { limit: 10 };
        const first = await client.callTool({ name, arguments: args });
        expect(first.structuredContent).toMatchObject({
          success: false,
          status: "approval_required",
          reviewId: expect.any(String),
          url: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/review\//),
        });
        const { url, reviewId } = first.structuredContent as ReviewLink;
        if (native) expect(url).toBe(urls.at(-1));
        const text = first.content.find((c) => c.type === "text")?.text;
        expect(text).toContain(url);
        expect(text).toContain(reviewId);
        const retry = () => client.callTool({ name, arguments: { ...args, reviewId } });
        expect((await retry()).structuredContent).toEqual(first.structuredContent);
        const post = (fields: Record<string, string>) =>
          fetch(url, {
            method: "POST",
            headers: { Origin: new URL(url).origin },
            body: new URLSearchParams(fields),
          });
        const page = await (await post({ pass: "example-password" })).text();
        expect(page).toContain(name);
        const nonce = page.match(/name="nonce" value="([^"]+)"/)?.[1] ?? "";
        expect(nonce).toBeTruthy();
        expect((await post({ nonce, decision: "deny" })).status).toBe(200);
        const rejected = await retry();
        expect(rejected.isError).toBe(true);
        expect(JSON.stringify(rejected)).toContain("Onay verilmedi");
        expect((await retry()).isError).toBe(true);
      }
      expect(urls).toHaveLength(native ? 4 : 0);
    } finally {
      await client.close();
      http.close();
      vi.unstubAllEnvs();
      rmSync(home, { recursive: true, force: true });
    }
  },
  30000,
);

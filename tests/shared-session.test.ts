import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { requiresDecision } from "../src/domain/approvals.ts";
import {
  currentSession,
  forgetSession,
  newSession,
  registerSession,
  sessionPath,
} from "../src/lib/session-store.ts";
import { saveProfile, vaultPath } from "../src/lib/vault.ts";
import { tools } from "../src/server/registry.ts";
import { Reviews } from "../src/server/reviews.ts";
import { sessionStatus } from "../src/server/shared-session.ts";
import { details, profile, sample } from "./helpers.ts";

let home: string;
const pass = "temporary offline password";
const account = { ...profile, clientId: crypto.randomUUID() };
const clients: Client[] = [];
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "robom shared "));
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  expect(vaultPath().startsWith(home)).toBe(true);
  saveProfile(account, pass);
});
afterEach(async () => {
  forgetSession();
  for (const c of clients.splice(0)) await c.close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});
async function connect() {
  const fixture = join(home, "offline.mjs");
  // Both the stdio process and its independent session helper are offline.
  writeFileSync(
    fixture,
    `
 import {appendFileSync} from "node:fs";
 globalThis.fetch=async (url,init)=>{
   const path=new URL(url).pathname;
   appendFileSync(${JSON.stringify(join(home, "calls"))},path+"\\n");
   if(path.endsWith("/oauth/token"))return Response.json({success:true,data:{access_token:"offline-token",expires_in:3600}});
   if(path.endsWith("/sales-invoices") && init.method==="POST"){
     appendFileSync(${JSON.stringify(join(home, "writes"))},JSON.parse(init.body).uuid+"\\n");
   }
   if(path.endsWith("/pdf")) return new Response("%PDF-1.4",{headers:{"Content-Type":"application/pdf"}});
   return Response.json(${JSON.stringify(details)});
 };
 `,
  );
  const c = new Client(
    { name: "offline", version: "1" },
    { capabilities: { elicitation: { url: {} } }, versionNegotiation: { mode: { pin: "2026-07-28" } } },
  );
  c.setRequestHandler("elicitation/create", async () => ({ action: "decline" }));
  await c.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [resolve("dist/cli.js"), "stdio"],
      env: { HOME: home, USERPROFILE: home, NODE_OPTIONS: `--import=${pathToFileURL(fixture).href}` },
    }),
  );
  clients.push(c);
  return c;
}
async function review(c: Client, name: string, args: Record<string, unknown> = {}) {
  const req = { name, arguments: args };
  const first = await c.callTool(req);
  expect(first.structuredContent, JSON.stringify(first)).toMatchObject({ status: "approval_required" });
  const { url, reviewId } = first.structuredContent as { url: string; reviewId: string };
  const post = (fields: Record<string, string>) =>
    fetch(url, {
      method: "POST",
      headers: { Origin: new URL(url).origin },
      body: new URLSearchParams(fields),
    });
  const html = await (await post({ pass })).text();
  const nonce = html.match(/name="nonce" value="([^"]+)"/)?.[1];
  expect(nonce, html.slice(-350)).toBeTruthy();
  return {
    html,
    decide: (decision: string, risk = "") => post({ decision, risk, nonce: nonce ?? "" }),
    collect: () => c.callTool({ name, arguments: { ...args, reviewId } }),
  };
}
it("offers 24 hours on the first read, reuses its draft and offers again after stop", async () => {
  const a = await connect();
  const b = await connect();
  registerSession(newSession(account, 1)); // stale row left by a stopped worker
  const first = await review(a, "sales.get", { id: "42" });
  expect(first.html).toContain('value="shared"');
  expect(first.html).toContain("24 saatlik ortak oturum");
  expect(currentSession()).toBeUndefined();
  const result = await first.decide("shared", "accepted");
  expect(await result.text()).toContain("Ortak oturum açık");
  const grant = currentSession();
  expect((grant?.until ?? 0) - (grant?.started ?? 0)).toBe(86400000);
  const read = await first.collect();
  expect(read.structuredContent).toMatchObject({
    success: true,
    snapshot: expect.any(String),
    automaticApproval: { mode: "shared", environment: "sandbox" },
  });
  expect((await first.collect()).isError).toBe(true);
  expect(readFileSync(join(home, "calls"), "utf8").trim().split("\n")).toHaveLength(2);
  const snapshot = (read.structuredContent as { snapshot: string }).snapshot;
  const issue = await review(a, "sales.issue", { id: "42", snapshot });
  expect(issue.html).not.toContain('value="shared"');
  await issue.decide("shared", "accepted");
  expect((await issue.collect()).isError).toBe(true);
  expect((await b.callTool({ name: "sales.list", arguments: {} })).structuredContent).toMatchObject({
    success: true,
    automaticApproval: { mode: "shared" },
  });
  expect(currentSession()?.until).toBe(grant?.until);
  await b.callTool({ name: "session.stop", arguments: {} });
  const again = await review(a, "sales.list");
  expect(again.html).toContain('value="shared"');
  await again.decide("deny");
  expect((await again.collect()).isError).toBe(true);
  expect(currentSession()).toBeUndefined();
}, 30000);

it("uses the reviewed UUID exactly once when the first request is a write", async () => {
  const c = await connect();
  const first = await review(c, "sales.createDraft", sample("sales.createDraft", "/sales-invoices"));
  const uuid = first.html.match(/&quot;uuid&quot;:\s*&quot;([a-f0-9-]+)&quot;/)?.[1];
  expect(uuid).toBeTruthy();
  expect((await first.decide("shared", "accepted")).status).toBe(200);
  const replies = await Promise.all([first.collect(), first.collect()]);
  expect(replies.filter((r) => r.isError)).toHaveLength(1);
  expect(replies.find((r) => !r.isError)?.structuredContent).toMatchObject({
    success: true,
    automaticApproval: { mode: "shared" },
  });
  expect(readFileSync(join(home, "writes"), "utf8").trim().split("\n")).toEqual([uuid]);
}, 20000);

it("saves the first PDF to the exact path shown during login", async () => {
  const c = await connect();
  const first = await review(c, "sales.pdf", { id: "42" });
  await first.decide("shared", "accepted");
  const result = await first.collect();
  const { file } = result.structuredContent as { file: string };
  expect(file).toBeTruthy();
  expect(first.html).toContain(file);
  expect(readFileSync(file, "utf8")).toBe("%PDF-1.4");
}, 20000);

it("requires the separate risk choice and keeps one-time decisions and invoice decisions scoped", async () => {
  const c = await connect();
  const missing = await review(c, "company.get");
  await missing.decide("shared");
  expect((await missing.collect()).isError).toBe(true);
  expect(currentSession()).toBeUndefined();
  const incoming = await review(c, "incoming.confirm", { id: "42", body: { action: "accepted" } });
  expect(incoming.html).not.toContain('value="shared"');
  await incoming.decide("shared", "accepted");
  expect((await incoming.collect()).isError).toBe(true);
  expect(currentSession()).toBeUndefined();
  const once = await review(c, "company.get");
  await once.decide("allow", "accepted");
  expect((await once.collect()).structuredContent).toMatchObject({ success: true });
  expect(currentSession()).toBeUndefined();
  expect(readFileSync(join(home, "calls"), "utf8").trim().split("\n")).toHaveLength(2);
}, 20000);

it("shares the default 24h grant across restarts, runs 54 tools and still requires both invoice decisions", async () => {
  const a = await connect();
  const start = await review(a, "session.start");
  expect(start.html).toContain("24 saat");
  expect(currentSession()).toBeUndefined();
  const result = await start.decide("allow", "accepted");
  expect(result.status, (await result.text()).slice(-250)).toBe(200);
  expect((await start.collect()).structuredContent).toMatchObject({
    data: { active: true, environment: "sandbox" },
  });
  const granted = currentSession();
  expect(granted).toBeTruthy();
  expect((granted?.until ?? 0) - (granted?.started ?? 0)).toBe(86400000);
  const bytes = readFileSync(sessionPath());
  expect(bytes.subarray(0, 15).toString()).toBe("SQLite format 3");
  for (const value of [pass, account.clientId, account.secret, account.company, "offline-token"])
    expect(bytes.includes(value)).toBe(false);
  if (process.platform !== "win32") expect(statSync(sessionPath()).mode & 0o777).toBe(0o600);
  await a.close();
  clients.pop();
  const b = await connect();
  const call = (name: string, args: Record<string, unknown> = {}) =>
    b.callTool({ name, arguments: args });
  const state = await call("session.status");
  expect(state.structuredContent).toMatchObject({ data: { active: true } });
  expect(JSON.stringify(state)).not.toContain(granted?.id);
  expect((await call("session.start")).isError).toBe(true);
  expect((await call("session.startDangerous", { environment: "sandbox", minutes: 1 })).isError).toBe(
    true,
  );
  const remote = new Reviews(undefined, "http");
  await expect(remote.call("session.status", {})).rejects.toThrow("HTTP");
  expect(await remote.call("sales.list", {})).toHaveProperty("reviewId");
  remote.close();
  expect(tools.filter((t) => requiresDecision(t.name)).map((t) => t.name)).toEqual([
    "sales.issue",
    "incoming.confirm",
  ]);
  for (const tool of tools.filter((t) => !requiresDecision(t.name))) {
    const result = await call(tool.name, sample(tool.name, tool.path));
    expect(
      result.structuredContent,
      tool.name + JSON.stringify(result.content).slice(0, 250),
    ).toMatchObject({ success: true, automaticApproval: { mode: "shared" } });
  }
  const draft = await call("sales.get", { id: "42" });
  const snapshot = (draft.structuredContent as { snapshot: string }).snapshot;
  expect(snapshot).toBeTruthy();
  const issue = await review(b, "sales.issue", { id: "42", snapshot });
  expect(issue.html).toContain("Örnek Alıcı");
  expect(issue.html).not.toContain('name="delegate"');
  await issue.decide("deny");
  expect((await issue.collect()).isError).toBe(true);
  for (const action of ["accepted", "rejected"]) {
    const incoming = await review(b, "incoming.confirm", { id: "42", body: { action } });
    await incoming.decide("deny");
    expect((await incoming.collect()).isError).toBe(true);
  }
  const c = await connect();
  const changed = await review(b, "sales.issue", { id: "42", snapshot });
  const update = await c.callTool({
    name: "sales.updateDraft",
    arguments: sample("sales.updateDraft", "/sales-invoices/{id}"),
  });
  expect(update.structuredContent).toMatchObject({ success: true });
  await changed.decide("allow");
  const refused = await changed.collect();
  expect(refused.isError).toBe(true);
  expect(JSON.stringify(refused)).toContain("yeniden inceleyin");
  const paths = readFileSync(join(home, "calls"), "utf8");
  expect(paths).not.toMatch(/\/(issue|confirm)\n/);
  const fresh = await call("sales.get", { id: "42" });
  const approved = await review(b, "sales.issue", {
    id: "42",
    snapshot: (fresh.structuredContent as { snapshot: string }).snapshot,
  });
  await approved.decide("allow");
  expect((await approved.collect()).structuredContent).toMatchObject({ success: true });
  expect(readFileSync(join(home, "calls"), "utf8").split("/issue\n")).toHaveLength(2);
  expect((await call("sales.list")).structuredContent).toMatchObject({
    success: true,
    automaticApproval: { mode: "shared" },
  });
  expect(currentSession()?.until).toBe(granted?.until);
  expect((await c.callTool({ name: "session.stop", arguments: {} })).structuredContent).toMatchObject({
    data: { active: false },
  });
  expect((await call("company.get")).structuredContent).toMatchObject({ status: "approval_required" });
}, 45000);
it("cannot turn a rejected, unconfirmed or mismatched request into a session", async () => {
  const c = await connect();
  for (const [decision, risk] of [
    ["deny", "accepted"],
    ["allow", ""],
  ] as const) {
    const r = await review(c, "session.start", { hours: 2 });
    await r.decide(decision, risk);
    expect((await r.collect()).isError).toBe(true);
    expect(currentSession()).toBeUndefined();
  }
  for (const hours of [0, 25, 1.5]) {
    expect((await c.callTool({ name: "session.start", arguments: { hours } })).isError).toBe(true);
  }
  const denied = await c.callTool({ name: "session.start", arguments: { environment: "production" } });
  const url = String((denied.structuredContent as { url: string }).url);
  expect(
    (
      await fetch(url, {
        method: "POST",
        headers: { Origin: new URL(url).origin },
        body: new URLSearchParams({ pass }),
      })
    ).status,
  ).toBe(403);
  expect(currentSession()).toBeUndefined();
}, 20000);
it("expires at the deadline, rejects stale workers and revokes on profile rotation", async () => {
  const s = newSession(account, 2);
  registerSession(s);
  expect(currentSession()?.id).toEqual(s.id);
  vi.spyOn(Date, "now").mockReturnValue(s.until);
  expect(currentSession()).toBeUndefined();
  vi.restoreAllMocks();
  registerSession(newSession(account, 1));
  expect(await sessionStatus()).toBeUndefined();
  expect(currentSession()).toBeUndefined();
  registerSession(newSession(account, 1));
  saveProfile({ ...account, company: "New account" }, pass);
  expect(currentSession()).toBeUndefined();
});

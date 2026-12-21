import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Profile } from "../src/config/env.ts";
import { TTL } from "../src/domain/approvals.ts";
import type { Plan } from "../src/domain/plan.ts";
import { saveProfile, vaultPath } from "../src/lib/vault.ts";
import { tools } from "../src/server/registry.ts";
import { type ReviewLink, Reviews } from "../src/server/reviews.ts";
import { startName, stopName } from "../src/server/session-tools.ts";
import { details, profile, sample } from "./helpers.ts";

const pass = "synthetic test passphrase";
const execute = vi.fn(async (_plan: Plan, _signal: AbortSignal) => details);
let home: string;
let reviews: Reviews;
let account: Profile;
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "robom-dangerous-"));
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  expect(vaultPath().startsWith(home)).toBe(true);
  execute.mockReset();
  reviews = new Reviews(() => ({ execute }));
  account = { ...profile, clientId: crypto.randomUUID() };
});
afterEach(() => {
  reviews.close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

async function start(environment: Profile["environment"] = "sandbox", minutes = 5) {
  saveProfile(account, pass);
  const args = { environment, minutes };
  const { url, reviewId } = (await reviews.call(startName, args)) as ReviewLink;
  const post = (body: URLSearchParams) =>
    fetch(url, {
      method: "POST",
      headers: { Origin: new URL(url).origin },
      body,
    });
  const login = () => post(new URLSearchParams({ pass }));
  const collect = () => reviews.call(startName, args, reviewId);
  return { login, post, collect, reviewId, args };
}
async function unlock(environment: Profile["environment"] = "sandbox", minutes = 5) {
  const request = await start(environment, minutes);
  const page = await request.login();
  expect(page.status).toBe(200);
  const html = await page.text();
  const nonce = html.match(/name="nonce" value="([^"]+)"/)?.[1] ?? "";
  expect(nonce).toBeTruthy();
  expect(html).toContain('name="risk"');
  expect(html).not.toContain(account.secret);
  const form = new URLSearchParams({ decision: "allow", risk: "accepted", nonce });
  expect(reviews.dangerousStatus()).toBeUndefined();
  return { ...request, form };
}
async function draftSnapshot() {
  const result = await reviews.call("sales.get", { id: "42" });
  if (!("snapshot" in result)) throw new Error("No draft snapshot");
  return result.snapshot;
}
async function activate(minutes = 5) {
  const request = await unlock(account.environment, minutes);
  expect((await request.post(request.form)).status).toBe(200);
  const state = reviews.dangerousStatus();
  expect(state?.environment).toBe(account.environment);
  expect(await request.collect()).toEqual({
    success: true,
    data: { dangerousMode: true, startedBy: "browser", ...state },
  });
  await expect(request.collect()).rejects.toThrow();
  expect(execute).not.toHaveBeenCalled();
  return state;
}

it.each(["sandbox", "production"] as const)(
  "requires browser consent and handles all operations in %s",
  async (environment) => {
    account = {
      ...account,
      environment,
      base: environment === "production" ? "https://api-live.robom.com/v1" : profile.base,
    };
    const state = await activate(15);
    await expect(reviews.call(startName, { environment, minutes: 15 })).rejects.toThrow("zaten açık");
    expect(reviews.dangerousStatus()).toEqual(state);
    await expect(reviews.call("company.get", { confirmed: true })).rejects.toThrow();
    await expect(
      reviews.call("sales.issue", { id: "42", snapshot: crypto.randomUUID() }),
    ).rejects.toThrow("güncel");
    expect(execute).not.toHaveBeenCalled();
    for (const tool of tools) {
      const args = sample(tool.name, tool.path);
      if (tool.name === "sales.issue") {
        args.snapshot = await draftSnapshot();
      }
      expect(await reviews.call(tool.name, args)).toMatchObject({ success: true });
      if (tool.name === "sales.issue")
        await expect(reviews.call(tool.name, args)).rejects.toThrow("güncel");
    }
    expect(execute).toHaveBeenCalledTimes(tools.length + 1);
    const other = new Reviews(() => ({ execute }));
    expect(other.dangerousStatus()).toBeUndefined();
    other.close();
    for (let i = 0; i < 2; i++)
      expect(await reviews.call(stopName, {})).toEqual({
        success: true,
        data: { dangerousMode: false },
      });
    expect(reviews.dangerousStatus()).toBeUndefined();
    expect(await reviews.call("company.get", {})).toHaveProperty("reviewId");
    expect(execute).toHaveBeenCalledTimes(tools.length + 1);
  },
  // Each environment exercises all 56 tools and rechecks the vault on disk.
  45_000,
);

it("rejects malformed starts, mismatched environments and stop tickets", async () => {
  const request = await start("production");
  expect((await request.login()).status).toBe(403);
  await expect(request.collect()).rejects.toThrow("eşleşmiyor");
  for (const minutes of [0, 16, 1.5, "1", undefined]) {
    await expect(reviews.call(startName, { environment: "sandbox", minutes })).rejects.toThrow();
  }
  await expect(
    reviews.call(startName, { environment: "sandbox", minutes: 1, confirmed: true }),
  ).rejects.toThrow();
  await expect(reviews.call(stopName, {}, request.reviewId)).rejects.toThrow();
  expect(reviews.dangerousStatus()).toBeUndefined();
  expect(execute).not.toHaveBeenCalled();
});

it.each([
  "deny",
  "missing risk",
  "duplicate risk",
  "duplicate nonce",
  "changed arguments",
  "cancel",
  "stop",
  "expired",
  "profile changed",
])("fails closed on %s", async (scenario) => {
  const { form, post, collect, reviewId, args } = await unlock();
  if (scenario === "deny") form.set("decision", "deny");
  if (scenario === "missing risk") form.delete("risk");
  if (scenario === "duplicate risk") form.append("risk", "accepted");
  if (scenario === "duplicate nonce") form.append("nonce", form.get("nonce") ?? "");
  if (scenario === "changed arguments")
    await expect(reviews.call(startName, { ...args, minutes: 6 }, reviewId)).rejects.toThrow();
  else if (scenario === "cancel") reviews.cancel(reviewId);
  else if (scenario === "stop") await reviews.call(stopName, {});
  else {
    if (scenario === "expired") vi.spyOn(Date, "now").mockReturnValue(Date.now() + TTL);
    if (scenario === "profile changed") saveProfile({ ...account, company: "Changed" }, pass);
    await post(form);
  }
  await expect(collect()).rejects.toThrow();
  expect(reviews.dangerousStatus()).toBeUndefined();
  expect(execute).not.toHaveBeenCalled();
});

it.each(["stop", "expiry", "profile", "close"])(
  "blocks overlap and aborts outstanding work on %s",
  async (scenario) => {
    const state = await activate(1);
    const upstream = Promise.withResolvers<typeof details>();
    execute.mockImplementationOnce(() => upstream.promise);
    const first = reviews.call("company.get", {});
    await expect(reviews.call("company.get", {})).rejects.toThrow("henüz");
    const signal = execute.mock.calls[0]?.[1];
    expect(signal?.aborted).toBe(false);
    if (scenario === "stop") await reviews.call(stopName, {});
    if (scenario === "expiry") vi.spyOn(Date, "now").mockReturnValue(Date.parse(state?.expiresAt ?? ""));
    if (scenario === "profile") {
      saveProfile({ ...account, company: "Different" }, pass);
      await vi.waitFor(() => expect(signal?.aborted).toBe(true));
    }
    if (scenario === "close") reviews.close();
    expect(reviews.dangerousStatus()).toBeUndefined();
    expect(signal?.aborted).toBe(true);
    upstream.resolve(details);
    await expect(first).rejects.toThrow();
    expect(execute).toHaveBeenCalledOnce();
  },
);
it("retains the independent 120 second draft deadline", async () => {
  await activate(15);
  const snapshot = await draftSnapshot();
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + TTL);
  await expect(reviews.call("sales.issue", { id: "42", snapshot })).rejects.toThrow("güncel");
  expect(reviews.dangerousStatus()).toBeDefined();
  expect(execute).toHaveBeenCalledOnce();
});

const delegatedStart = () => ({
  activation: "agent",
  task: "Seçtiğim satış faturalarını listele.",
  environment: account.environment,
  minutes: 3,
});

async function companyReview() {
  saveProfile(account, pass);
  const { url, reviewId } = (await reviews.call("company.get", {})) as ReviewLink;
  const post = (body: URLSearchParams) =>
    fetch(url, {
      method: "POST",
      headers: { Origin: new URL(url).origin },
      body,
    });
  const login = await post(new URLSearchParams({ pass }));
  expect(login.status).toBe(200);
  const html = await login.text();
  const nonce = html.match(/name="nonce" value="([^"]+)"/)?.[1] ?? "";
  expect(nonce).toBeTruthy();
  const form = new URLSearchParams({ nonce, decision: "allow", delegate: "once", maxMinutes: "3" });
  const collect = () => reviews.call("company.get", {}, reviewId);
  return { form, post, collect, reviewId };
}

async function grantOnce() {
  const request = await companyReview();
  const approvedAt = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(approvedAt);
  expect((await request.post(request.form)).status).toBe(200);
  clock.mockReturnValue(approvedAt + 3000);
  const grant = {
    environment: account.environment,
    maxMinutes: 3,
    expiresAt: new Date(approvedAt + 15 * 60_000).toISOString(),
  };
  expect(await request.collect()).toMatchObject({ success: true, agentGrant: grant });
  expect(execute).toHaveBeenCalledOnce();
  expect(reviews.dangerousStatus()).toBeUndefined();
  return { clock, approvedAt };
}

async function expectManualStart(instance = reviews) {
  const result = await instance.call(startName, delegatedStart());
  expect(result).toMatchObject({
    reviewId: expect.any(String),
    url: expect.stringMatching(/^http:\/\/127\.0\.0\.1:/),
  });
  expect(instance.dangerousStatus()).toBeUndefined();
  instance.cancel(String(result.reviewId));
}

it.each(["sandbox", "production"] as const)(
  "lets the agent use a single explicit grant in %s, without activating it at grant time",
  async (environment) => {
    account = {
      ...account,
      environment,
      base: environment === "production" ? "https://api.robom.com/v1" : profile.base,
    };
    const { clock, approvedAt } = await grantOnce();
    const startedAt = approvedAt + 5 * 60_000;
    clock.mockReturnValue(startedAt);
    const started = await reviews.call(startName, delegatedStart());
    expect(started).toMatchObject({
      success: true,
      data: { dangerousMode: true, startedBy: "agent", environment },
    });
    expect(started).not.toHaveProperty("reviewId");
    expect(reviews.dangerousStatus()).toEqual({
      environment,
      expiresAt: new Date(startedAt + 3 * 60_000).toISOString(),
    });
    expect(execute).toHaveBeenCalledOnce();
    await expect(reviews.call(startName, delegatedStart())).rejects.toThrow();
    expect(await reviews.call("sales.list", {})).toMatchObject({ success: true });
    expect(execute).toHaveBeenCalledTimes(2);
    clock.mockReturnValue(startedAt + 3 * 60_000);
    await expectManualStart();
  },
);

it.each(["no grant", "expired grant", "stop", "intervening call", "other instance", "profile rotation"])(
  "requires a browser for an agent start after %s",
  async (scenario) => {
    if (scenario === "no grant") saveProfile(account, pass);
    else {
      const { clock, approvedAt } = await grantOnce();
      if (scenario === "expired grant") clock.mockReturnValue(approvedAt + 15 * 60_000);
      if (scenario === "stop") await reviews.call(stopName, {});
      if (scenario === "intervening call") {
        const pending = await reviews.call("company.get", {});
        expect(pending).toHaveProperty("reviewId");
        reviews.cancel(String(pending.reviewId));
      }
      if (scenario === "profile rotation")
        saveProfile({ ...account, clientId: crypto.randomUUID() }, pass);
      if (scenario === "other instance") {
        const second = new Reviews(() => ({ execute }));
        try {
          await expectManualStart(second);
        } finally {
          second.close();
        }
        return;
      }
    }
    await expectManualStart();
  },
);

it.each([{ environment: "production" }, { minutes: 4 }])(
  "refuses and consumes a grant outside its limits (%o)",
  async (invalid) => {
    await grantOnce();
    await expect(reviews.call(startName, { ...delegatedStart(), ...invalid })).rejects.toThrow();
    await expectManualStart();
    expect(execute).toHaveBeenCalledOnce();
  },
);

it("requires an explicit nonblank task for agent activation", async () => {
  saveProfile(account, pass);
  const args = { environment: account.environment, minutes: 3, activation: "agent" };
  await expect(reviews.call(startName, args)).rejects.toThrow();
  await expect(reviews.call(startName, { ...args, task: "  \t  " })).rejects.toThrow();
  expect(reviews.dangerousStatus()).toBeUndefined();
  expect(execute).not.toHaveBeenCalled();
});

it.each([
  "unchecked",
  "duplicate consent",
  "duplicate duration",
  "invalid duration",
  "deny",
  "error",
  "stop before decision",
  "stop before result",
])("never grants delegated access on %s", async (scenario) => {
  const { form, post, collect } = await companyReview();
  if (scenario === "unchecked") form.delete("delegate");
  if (scenario === "duplicate consent") form.append("delegate", "once");
  if (scenario === "duplicate duration") form.append("maxMinutes", "3");
  if (scenario === "invalid duration") form.set("maxMinutes", "16");
  if (scenario === "deny") form.set("decision", "deny");
  if (scenario === "error") execute.mockRejectedValueOnce(new Error("synthetic failure"));
  const pending = Promise.withResolvers<typeof details>();
  if (scenario === "stop before result") execute.mockImplementationOnce(() => pending.promise);
  if (scenario === "stop before decision") await reviews.call(stopName, {});
  expect((await post(form)).status).toBe(200);
  if (scenario === "stop before result") {
    expect(execute).toHaveBeenCalledOnce();
    await reviews.call(stopName, {});
    pending.resolve(details);
  }
  if (scenario === "deny" || scenario === "error") await expect(collect()).rejects.toThrow();
  else expect(await collect()).toEqual(details);
  expect(execute).toHaveBeenCalledTimes(scenario === "deny" ? 0 : 1);
  await expectManualStart();
});

it("ignores injected delegation fields on an HTTP approval and rejects all session controls", async () => {
  reviews.close();
  reviews = new Reviews(() => ({ execute }), "http");
  const { form, post, collect } = await companyReview();
  expect((await post(form)).status).toBe(200);
  expect(await collect()).toEqual(details);
  await expect(reviews.call(startName, delegatedStart())).rejects.toThrow("HTTP");
  await expect(reviews.call(stopName, {})).rejects.toThrow("HTTP");
  expect(reviews.dangerousStatus()).toBeUndefined();
  expect(execute).toHaveBeenCalledOnce();
});

import { describe, expect, it, vi } from "vitest";
import { readProfile } from "../src/config/env.ts";
import { Gate, TTL } from "../src/domain/approvals.ts";
import { plan } from "../src/domain/plan.ts";
import { clean } from "../src/server/approval-ui.ts";
import { tools } from "../src/server/registry.ts";
import draft from "./fixtures/robom/draft.json";
import { details, profile, sample, signal } from "./helpers.ts";

describe("mandatory human review", () => {
  it("covers 56 unique fixed operations", () => {
    expect(tools).toHaveLength(56);
    expect(new Set(tools.map((t) => [t.method, t.path].join(" "))).size).toBe(56);
    expect(tools.filter((t) => t.operation === "read")).toHaveLength(37);
    expect(tools.filter((t) => t.advancedOnly)).toHaveLength(14);
    expect(tools.some((t) => t.path.includes("oauth"))).toBe(false);
  });
  it.each(tools)("rejects $name before network even with valid parameters", async (t) => {
    const prompt = vi.fn(async () => false),
      send = vi.fn(async () => details);
    const gate = new Gate(profile, prompt, send);
    const args = sample(t.name, t.path);
    if (t.name === "sales.issue") {
      prompt.mockResolvedValueOnce(true);
      args.snapshot = (await gate.run("sales.get", { id: 42 }, signal)).snapshot;
      send.mockClear();
      prompt.mockClear();
    }
    await expect(gate.run(t.name, args, signal)).rejects.toThrow(/Onay verilmedi/);
    expect(prompt).toHaveBeenCalledOnce();
    expect(send).not.toHaveBeenCalled();
    await expect(gate.run(t.name, { ...args, confirmed: true }, signal)).rejects.toThrow(
      /Geçersiz parametreler/,
    );
    expect(prompt).toHaveBeenCalledOnce();
  });
  it("forces draft mode and preserves integer IDs including nested fields", () => {
    const basic = { ...profile, advanced: false };
    const p = plan("sales.createDraft", { body: draft }, basic);
    expect(p.body).toContain('"mode": "draft"');
    expect(p.body).toContain('"customer_id": 123456789012345678');
    expect(p.body).toContain('"product_id": 456');
    expect(() => plan("sales.createDraft", { body: { ...draft, mode: "issue" } }, basic)).toThrow();
    expect(() => plan("sales.createDraft", { body: draft }, profile)).toThrow("vade tarihini");
    expect(() => plan("payments.list", { id: 1 }, basic)).toThrow("gelişmiş modül");
  });
  it("binds issue to an approved and single-use snapshot of the selected draft", async () => {
    const ask = vi.fn(async () => true),
      send = vi.fn(async () => details);
    const gate = new Gate(profile, ask, send);
    const { snapshot } = await gate.run("sales.get", { id: 42 }, signal);
    await expect(gate.run("sales.issue", { id: 40, snapshot }, signal)).rejects.toThrow(
      /güncel taslağı/,
    );
    await gate.run("sales.issue", { id: 42, snapshot }, signal);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(ask).toHaveBeenLastCalledWith(
      expect.objectContaining({ target: "/sales-invoices/42/issue", body: undefined }),
      expect.stringContaining("120.00"),
      expect.anything(),
    );
    await expect(gate.run("sales.issue", { id: 42, snapshot }, signal)).rejects.toThrow(
      /güncel taslağı/,
    );
    expect(send).toHaveBeenCalledTimes(2);
  });
  it.each([
    { customer: {} },
    { customer: { name: " " } },
    { totals: {} },
    { totals: { ...details.data.totals, total: "?" } },
    { lines: [{}] },
    { id: 43 },
    { status: "formalized" },
    { currency: null },
    { issue_date: null },
  ])("does not enable issuing an incomplete or mismatched record (%j)", async (changed) => {
    const gate = new Gate(
      profile,
      async () => true,
      async () => ({
        success: true,
        data: { ...details.data, ...changed },
      }),
    );
    const result = await gate.run("sales.get", { id: 42 }, signal);
    expect(result.success).toBe(true);
    expect(result).not.toHaveProperty("snapshot");
  });
  it("stops expired approvals and ignores aborted answers", async () => {
    let now = 0;
    const send = vi.fn(async () => details);
    const gate = new Gate(
      profile,
      async () => {
        now += TTL;
        return true;
      },
      send,
      () => now,
    );
    await expect(gate.run("sales.list", {}, signal)).rejects.toThrow(/süre doldu/);
    await expect(gate.run("sales.list", {}, AbortSignal.abort())).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });
  it("rejects a concurrent request and asks again for a new request", async () => {
    const prompt = vi.fn(async () => true),
      send = vi.fn(async () => details);
    const gate = new Gate(profile, prompt, send);
    const first = gate.run("sales.list", {}, signal);
    await expect(gate.run("sales.list", {}, signal)).rejects.toThrow(/onay bekliyor/);
    await first;
    await gate.run("sales.list", {}, signal);
    expect(prompt).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenCalledTimes(2);
  });
  it("preserves exact live endpoints, rejects lookalikes and keeps sandbox isolated", () => {
    const env = {
      ROBOM_COMPANY: "Example",
      ROBOM_CLIENT_ID: crypto.randomUUID(),
      ROBOM_CLIENT_SECRET: "EXAMPLE-000000",
      ROBOM_ENV: "production",
    };
    const live = "https://api-live.robom.com/v1";
    const sandbox = "https://api-sandbox.robom.com/v1";
    const read = (url?: string) => readProfile({ ...env, ROBOM_PRODUCTION_URL: url });
    for (const url of [live, "https://api.robom.com/v1"]) {
      expect(read(url)).toMatchObject({ environment: "production", base: url });
    }
    for (const url of [
      undefined,
      sandbox,
      "http://api-live.robom.com/v1",
      "https://api-live.robom.com.example.org/v1",
      "https://api-live.robom.com@example.org/v1",
      `${live}?x`,
      `${live}\n`,
      `${live}/`,
    ])
      expect(() => read(url)).toThrow("Canlı ortam");
    expect(readProfile({ ...env, ROBOM_ENV: "sandbox", ROBOM_PRODUCTION_URL: live }).base).toBe(sandbox);
  });
  it("rejects path, origin, filter and display injection", () => {
    expect(() => plan("sales.get", { id: "../contacts" }, profile)).toThrow();
    expect(() => plan("sales.list", { baseURL: "https://example.org" }, profile)).toThrow();
    expect(() => plan("sales.list", { limit: 101 }, profile)).toThrow();
    expect(plan("sales.list", { updated_since: "2026-12-12T00:00:00+03:00" }, profile).target).toContain(
      "%2B03",
    );
    expect(clean("\u001b[2J\u202e")).not.toContain("\u001b");
    const env = {
      ROBOM_COMPANY: "A",
      ROBOM_CLIENT_ID: crypto.randomUUID(),
      ROBOM_CLIENT_SECRET: "EXAMPLE-000000",
    };
    expect(readProfile(env).environment).toBe("sandbox");
    expect(() => readProfile({ ...env, ROBOM_CLIENT_ID: "invalid" })).toThrow("profil ayarlarını");
    expect(() =>
      readProfile({ ...env, ROBOM_ENV: "production", ROBOM_PRODUCTION_URL: "https://example.org" }),
    ).toThrow("Canlı ortam");
  });
});

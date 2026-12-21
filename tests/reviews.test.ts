import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { TTL } from "../src/domain/approvals.ts";
import { saveProfile, unlock, vaultPath } from "../src/lib/vault.ts";
import { type ReviewLink, Reviews } from "../src/server/reviews.ts";
import { details, profile } from "./helpers.ts";

it("only an authenticated local browser can execute the exact request once", async () => {
  const home = mkdtempSync(join(tmpdir(), "robom-review-"));
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  const upstream = Promise.withResolvers<typeof details>();
  const execute = vi.fn(() => upstream.promise);
  const reviews = new Reviews(() => ({ execute }));
  try {
    expect(vaultPath().startsWith(home)).toBe(true);
    await expect(reviews.call("company.get", {})).rejects.toThrow("Robom Destek");
    const pass = "local testing only";
    saveProfile({ ...profile, clientId: crypto.randomUUID() }, pass);
    expect(readFileSync(vaultPath()).includes(profile.secret)).toBe(false);
    expect(() => unlock("incorrect password")).toThrow();
    const input = { id: "42" };
    const { url, reviewId } = (await reviews.call("sales.get", input)) as {
      url: string;
      reviewId: string;
    };
    const origin = new URL(url).origin;
    const login = await fetch(url);
    expect(login.headers.get("referrer-policy")).toBe("same-origin");
    expect(await login.text()).toContain('rel="noopener noreferrer"');
    const post = (fields: Record<string, string>, source = origin) =>
      fetch(url, { method: "POST", headers: { Origin: source }, body: new URLSearchParams(fields) });
    expect((await post({ pass }, "https://example.org")).status).toBe(403);
    expect((await post({ pass }, "null")).status).toBe(403);
    expect((await post({ decision: "allow" })).status).toBe(403);
    expect(await reviews.call("sales.get", input, reviewId)).toEqual({
      url,
      reviewId,
      offerShared: true,
    });
    const html = await (await post({ pass })).text();
    expect(html).toContain("/sales-invoices/42");
    expect(html).not.toContain(profile.secret);
    expect(execute).not.toHaveBeenCalled();
    const nonce = html.match(/name="nonce" value="([^"]+)"/)?.[1] ?? "";
    expect((await post({ nonce: "fake", decision: "allow" })).status).toBe(403);
    expect(execute).not.toHaveBeenCalled();
    expect((await post({ nonce, decision: "allow" })).status).toBe(200);
    expect(execute).toHaveBeenCalledTimes(1);
    const first = reviews.call("sales.get", input, reviewId);
    const duplicate = reviews.call("sales.get", input, reviewId);
    upstream.resolve(details);
    const results = await Promise.allSettled([first, duplicate]);
    expect(results[0]).toMatchObject({ status: "fulfilled", value: details });
    expect(results[1].status).toBe("rejected");
    await expect(reviews.call("sales.get", input, reviewId)).rejects.toThrow("süresi dolmuş");
    expect(execute).toHaveBeenCalledTimes(1);
  } finally {
    reviews.close();
    vi.unstubAllEnvs();
    rmSync(home, { recursive: true, force: true });
  }
});

it.each(["changed arguments", "changed tool", "replaced profile", "cancelled", "expired"])(
  "invalidates an unlocked page when the request is no longer valid (%s)",
  async (scenario) => {
    const home = mkdtempSync(join(tmpdir(), "robom-invalidate-"));
    vi.stubEnv("HOME", home);
    vi.stubEnv("USERPROFILE", home);
    const execute = vi.fn(async () => details);
    const reviews = new Reviews(() => ({ execute }));
    try {
      expect(vaultPath().startsWith(home)).toBe(true);
      const pass = "example-password";
      const account = { ...profile, clientId: crypto.randomUUID() };
      saveProfile(account, pass);
      const args = { id: "42" };
      const { url, reviewId } = (await reviews.call("sales.get", args)) as ReviewLink;
      const post = (body: Record<string, string>) =>
        fetch(url, {
          method: "POST",
          headers: { Origin: new URL(url).origin },
          body: new URLSearchParams(body),
        });
      const page = await post({ pass });
      expect(page.headers.get("content-security-policy")).toContain("font-src data:");
      const nonce = (await page.text()).match(/name="nonce" value="([^"]+)"/)?.[1];
      expect(nonce).toBeTruthy();
      if (scenario === "changed arguments") {
        await expect(reviews.call("sales.get", { id: "43" }, reviewId)).rejects.toThrow("değişti");
      } else if (scenario === "changed tool") {
        await expect(reviews.call("company.get", {}, reviewId)).rejects.toThrow("değişti");
      } else if (scenario === "replaced profile") {
        saveProfile({ ...account, company: "Other" }, pass);
      } else if (scenario === "cancelled") {
        reviews.cancel(reviewId);
      } else {
        vi.spyOn(Date, "now").mockReturnValue(Date.now() + TTL);
      }
      if (scenario === "expired" || scenario === "replaced profile") {
        expect((await post({ nonce: nonce ?? "", decision: "allow" })).status).toBe(410);
      }
      await expect(reviews.call("sales.get", args, reviewId)).rejects.toThrow("süresi dolmuş");
      expect(execute).not.toHaveBeenCalled();
      const fresh = await reviews.call("sales.get", args);
      expect(fresh.reviewId).not.toEqual(reviewId);
    } finally {
      reviews.close();
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
      rmSync(home, { recursive: true, force: true });
    }
  },
);

it.each(["expired", "replaced profile"])("discards an uncollected result after %s", async (scenario) => {
  const home = mkdtempSync(join(tmpdir(), "robom-result-"));
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  const execute = vi.fn(async () => details);
  const reviews = new Reviews(() => ({ execute }));
  try {
    expect(vaultPath().startsWith(home)).toBe(true);
    const pass = "example-password";
    const account = { ...profile, clientId: crypto.randomUUID() };
    saveProfile(account, pass);
    const args = { id: "42" };
    const { url, reviewId } = (await reviews.call("sales.get", args)) as ReviewLink;
    const post = (fields: Record<string, string>) =>
      fetch(url, {
        method: "POST",
        headers: { Origin: new URL(url).origin },
        body: new URLSearchParams(fields),
      });
    const html = await (await post({ pass })).text();
    const nonce = html.match(/name="nonce" value="([^"]+)"/)?.[1] ?? "";
    expect((await post({ nonce, decision: "allow" })).status).toBe(200);
    if (scenario === "expired") vi.spyOn(Date, "now").mockReturnValue(Date.now() + TTL);
    else saveProfile(account, pass);
    await expect(reviews.call("sales.get", args, reviewId)).rejects.toThrow("süresi dolmuş");
    expect(execute).toHaveBeenCalledOnce();
  } finally {
    reviews.close();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(home, { recursive: true, force: true });
  }
});

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, chromium } from "playwright-core";
import { expect, it, vi } from "vitest";
import { saveProfile, vaultPath } from "../src/lib/vault.ts";
import { type ReviewLink, Reviews } from "../src/server/reviews.ts";
import { details, profile } from "./helpers.ts";

// A hand-crafted HTTP client cannot verify what Origin a browser will actually send.
const chrome = process.env.ROBOM_TEST_CHROME;
it.runIf(chrome)(
  "sends local browser forms and handles a fresh decision for each call",
  async () => {
    const home = mkdtempSync(join(tmpdir(), "robom-browser-"));
    const pass = crypto.randomUUID();
    const calls: string[] = [];
    let browser: Browser | undefined;
    const reviews = new Reviews(() => ({
      execute: async (p) => {
        calls.push(p.name);
        if (p.name === "sales.get") return details;
        return { success: true, data: { id: 42, status: "formalizing" } };
      },
    }));
    vi.stubEnv("HOME", home);
    vi.stubEnv("USERPROFILE", home);
    try {
      expect(vaultPath().startsWith(home)).toBe(true);
      saveProfile({ ...profile, clientId: crypto.randomUUID() }, pass);
      browser = await chromium.launch({ executablePath: chrome, headless: true, timeout: 45000 });
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(10000);
      const visit = async (link: ReviewLink) => {
        await page.goto(link.url);
        await page.locator("input[name=pass]").fill(pass);
        await page.getByText("Devam et").click();
        await page.locator("button[value=allow]").waitFor();
        expect(await page.locator("footer a").getAttribute("href")).toBe("https://github.com/bezata");
      };
      const id = "42";
      const read = (await reviews.call("sales.get", { id })) as ReviewLink;
      await visit(read);
      expect(await page.locator("input[name=delegate]").isChecked()).toBe(false);
      const consent = page.locator(".session input[name=risk]");
      expect(await consent.isChecked()).toBe(false);
      await page.locator("button[value=shared]").click();
      expect(await consent.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(
        true,
      );
      for (const width of [320, 390, 1024]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      }
      expect(calls).toEqual([]);
      await page.locator("button[value=allow]").click();
      const { snapshot } = (await reviews.call("sales.get", { id }, read.reviewId)) as {
        snapshot: string;
      };
      expect(snapshot).toBeTruthy();
      const issue = (await reviews.call("sales.issue", { id, snapshot })) as ReviewLink;
      await visit(issue);
      expect(await page.locator(".total").innerText()).toContain("120,00");
      expect(await page.locator(".receiver").innerText()).toContain("Örnek Alıcı");
      await page.locator("summary").first().click();
      for (const width of [320, 390, 1024]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      }
      expect(calls).toEqual(["sales.get"]);
      await page.locator("button[value=allow]").click();
      const result = await reviews.call("sales.issue", { id, snapshot }, issue.reviewId);
      expect(result).toMatchObject({ success: true, data: { status: "formalizing" } });
      const denial = (await reviews.call("company.get", {})) as ReviewLink;
      await visit(denial);
      await page.locator("button[value=deny]").click();
      await expect(reviews.call("company.get", {}, denial.reviewId)).rejects.toThrow(/Onay verilmedi/);
      expect(calls).toEqual(["sales.get", "sales.issue"]);
      const args = { environment: "sandbox", minutes: 3 };
      const start = (await reviews.call("session.startDangerous", args)) as ReviewLink;
      await visit(start);
      await page.locator("button[value=allow]").click();
      expect(reviews.dangerousStatus()).toBeUndefined();
      expect(await page.locator("input[name=risk]").isChecked()).toBe(false);
      await page.locator("input[name=risk]").check();
      await page.locator("button[value=allow]").click();
      await page.getByText("Dangerous Mode başladı").waitFor();
      expect(await reviews.call("session.startDangerous", args, start.reviewId)).toMatchObject({
        data: { dangerousMode: true },
      });
      await reviews.call("company.get", {});
      expect(calls).toEqual(["sales.get", "sales.issue", "company.get"]);
      await reviews.call("session.stopDangerous", {});
      const grant = (await reviews.call("company.get", {})) as ReviewLink;
      await visit(grant);
      await page.locator(".delegate summary").click();
      await page.locator("select[name=maxMinutes]").selectOption("4");
      await page.locator("input[name=delegate]").check();
      for (const width of [320, 390, 1024]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      }
      await page.getByText("Onayla ve izin ver").click();
      expect(await reviews.call("company.get", {}, grant.reviewId)).toMatchObject({
        agentGrant: { environment: "sandbox", maxMinutes: 4 },
      });
      expect(reviews.dangerousStatus()).toBeUndefined();
      const delegated = { ...args, activation: "agent", task: "Listele" };
      expect(await reviews.call("session.startDangerous", delegated)).toMatchObject({
        data: { dangerousMode: true, startedBy: "agent" },
      });
      await reviews.call("session.stopDangerous", {});
      expect(await reviews.call("session.startDangerous", delegated)).toHaveProperty("reviewId");
    } finally {
      reviews.close();
      await browser?.close();
      vi.unstubAllEnvs();
      rmSync(home, { recursive: true, force: true });
    }
  },
  90000,
);

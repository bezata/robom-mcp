import { basename } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { badge, checkResult, payloads, sha256, virusTotal } from "../scripts/virustotal.mjs";

// Keep simulated analysis results out of the real release logs.
beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});
const stats = { malicious: 0, suspicious: 0, undetected: 61, harmless: 1 };
const hash = "a".repeat(64);
const result = (sha, overrides = {}) => ({
  meta: { file_info: { sha256: sha } },
  data: { attributes: { stats: { ...stats, ...overrides }, status: "completed" } },
});
it("requires eleven complete results for the versioned npm badge", () => {
  const reports = payloads.map((path) => checkResult(basename(path), hash, result(hash)));
  expect(badge("0.1.0", reports)).toMatchObject({
    label: "VirusTotal",
    message: "0 tespit · 11/11 · v0.1.0",
  });
  expect(() => badge("0.1.0", reports.slice(1))).toThrow();
  expect(() =>
    badge(
      "0.1.0",
      reports.map(() => reports[0]),
    ),
  ).toThrow();
});
it.each([{ malicious: 1 }, { suspicious: 2 }, { harmless: 0, undetected: 0 }, { malicious: undefined }])(
  "blocks invalid or flagged results (%j)",
  (change) => {
    expect(() => checkResult("file", hash, result(hash, change))).toThrow();
  },
);
it("blocks a verdict for another file", () => {
  expect(() => checkResult("file", hash, result("b".repeat(64)))).toThrow(/hash mismatch/);
});
it("does not send files without a key", () => {
  const send = vi.fn();
  expect(() => virusTotal("", send)).toThrow(/VT_API_KEY/);
  expect(send).not.toHaveBeenCalled();
});
it("waits for completed analysis and checks the exact uploaded file", async () => {
  const file = "tests/fixtures/robom/draft.json";
  const expected = await sha256(file);
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ data: { id: "example" } }))
    .mockResolvedValueOnce(Response.json({ data: { attributes: { status: "in-progress", stats } } }))
    .mockResolvedValueOnce(Response.json(result(expected)));
  const reports = await virusTotal("test", send, 0)([file]);
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[0][1].body.get("file").name).toBe("draft.json");
  expect(send.mock.calls[0][1].redirect).toBe("error");
  expect(reports[0].sha256).toBe(expected);
});
it("requires fresh analysis on duplicate uploads", async () => {
  const file = "tests/fixtures/robom/draft.json";
  const expected = await sha256(file);
  const send = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ data: { id: "rescan" } }))
    .mockResolvedValueOnce(Response.json(result(expected)));
  expect((await virusTotal("test", send, 0)([file]))[0].sha256).toBe(expected);
  expect(send.mock.calls[1][0].pathname).toBe(`/api/v3/files/${expected}/analyse`);
});
it("rejects pending analyses even when partial statistics are present", () => {
  const partial = result(hash);
  partial.data.attributes.status = "in-progress";
  expect(() => checkResult("file", hash, partial)).toThrow(/incomplete/);
});

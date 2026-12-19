import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { plan } from "../src/domain/plan.ts";
import { RobomClient } from "../src/lib/robom-api-client.ts";
import { profile, sample, signal } from "./helpers.ts";

const auth = () =>
  Response.json({ success: true, data: { access_token: "fake-bearer", expires_in: 3600 } });
it("fetches one token and never loses 18-digit IDs", async () => {
  const send = vi.fn(async (url: string, _opts: RequestInit) =>
    url.endsWith("/oauth/token")
      ? auth()
      : new Response('{"success":true,"data":{"id":123456789012345678}}', {
          headers: { "Content-Type": "application/json" },
        }),
  );
  const api = new RobomClient(profile, send);
  const p = plan("company.get", {}, profile);
  expect((await api.execute(p, signal)).data).toEqual({ id: "123456789012345678" });
  await api.execute(p, signal);
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[1]?.[1]).toMatchObject({
    redirect: "error",
    headers: { Authorization: "Bearer fake-bearer" },
  });
});
it("does not repeat failed writes and preserves error code and record ID", async () => {
  const send = vi.fn(async (url: string) =>
    url.endsWith("/oauth/token")
      ? auth()
      : Response.json({ success: false, error: { code: 4016 }, data: { id: 42 } }, { status: 400 }),
  );
  const api = new RobomClient(profile, send);
  await expect(api.execute(plan("sales.cancel", { id: 42 }, profile), signal)).rejects.toThrow(
    /4016 · kayıt 42/,
  );
  expect(send).toHaveBeenCalledTimes(2);
});
it("honors Retry-After without automatic retry", async () => {
  const send = vi.fn(async () => new Response(null, { status: 429, headers: { "Retry-After": "30" } }));
  const api = new RobomClient(profile, send);
  const p = plan("company.get", {}, profile);
  await expect(api.execute(p, signal)).rejects.toThrow(/30 saniye/);
  await expect(api.execute(p, signal)).rejects.toThrow(/bekleme süresi/);
  expect(send).toHaveBeenCalledOnce();
});
it("saves PDF only to the selected new file and rejects non-PDF content", async () => {
  const dir = mkdtempSync(join(tmpdir(), "robom-files-"));
  try {
    const send = vi.fn(async (url: string) =>
      url.endsWith("/oauth/token")
        ? auth()
        : new Response("%PDF-test", {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": "filename=../../danger",
            },
          }),
    );
    const api = new RobomClient(profile, send);
    const pdf = join(dir, "result.pdf"),
      p = { ...plan("sales.pdf", { id: 42 }, profile), pdf };
    expect(await api.execute(p, signal)).toEqual({ success: true, file: pdf, bytes: 9 });
    expect(readFileSync(pdf, "utf8")).toBe("%PDF-test");
    await expect(api.execute(p, signal)).rejects.toThrow();
    send.mockResolvedValueOnce(Response.json({ success: true, data: {} }));
    await expect(api.execute(p, signal)).rejects.toThrow(/PDF/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

it("preserves pagination and nested creation details, and only accepts empty DELETE responses", async () => {
  const page = { success: true, data: [{ id: 42 }], pages: { next_cursor: "next" } };
  const draft = {
    success: true,
    data: { id: 42, status: "not_formalized", created: { products: [{ id: 23 }] } },
  };
  const send = vi
    .fn()
    .mockResolvedValueOnce(auth())
    .mockResolvedValueOnce(Response.json(page))
    .mockResolvedValueOnce(Response.json(draft))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  const api = new RobomClient(profile, send);
  expect(await api.execute(plan("sales.list", {}, profile), signal)).toEqual(page);
  expect(
    await api.execute(
      plan("sales.createDraft", sample("sales.createDraft", "/sales-invoices"), profile),
      signal,
    ),
  ).toEqual(draft);
  expect(await api.execute(plan("sales.deleteDraft", { id: 42 }, profile), signal)).toEqual({
    success: true,
    status: 204,
  });
  await expect(api.execute(plan("sales.get", { id: 42 }, profile), signal)).rejects.toThrow(
    "beklenmeyen biçimde",
  );
});

it("reports malformed authentication and API responses in Turkish without exposing the original body", async () => {
  const malformed = (status: number) =>
    new Response('{"key":"do-not-expose-response-body', {
      status,
      headers: { "Content-Type": "application/json" },
    });
  const send = vi
    .fn()
    .mockResolvedValueOnce(malformed(200))
    .mockResolvedValueOnce(auth())
    .mockResolvedValueOnce(malformed(200))
    .mockResolvedValueOnce(malformed(502));
  const api = new RobomClient(profile, send);
  const p = plan("company.get", {}, profile);
  await expect(api.execute(p, signal)).rejects.toThrow(
    /^Robom geçersiz bir erişim belirteci yanıtı döndürdü\.$/,
  );
  await expect(api.execute(p, signal)).rejects.toThrow(
    /^Robom yanıtı geçersiz\. Tekrar denemeden önce kaydı kontrol edin\.$/,
  );
  await expect(api.execute(p, signal)).rejects.toThrow(
    /^Robom HTTP 502 · Sonuç bilinmiyor\. Tekrar denemeden önce kaydı kontrol edin\.$/,
  );
});

it("blocks echoed credentials even if the response uses JSON escape sequences", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(auth())
    .mockResolvedValueOnce(Response.json({ success: true, data: { note: profile.secret } }))
    .mockResolvedValueOnce(
      new Response('{"success":true,"data":{"note":"fake\\u002dbearer"}}', {
        headers: { "Content-Type": "application/json" },
      }),
    );
  const api = new RobomClient(profile, send);
  const p = plan("company.get", {}, profile);
  await expect(api.execute(p, signal)).rejects.toThrow("Hassas bilgi");
  await expect(api.execute(p, signal)).rejects.toThrow("Hassas bilgi");
});

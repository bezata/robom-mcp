// Robom IDs can be longer than JavaScript's safe integer range.
export function parseJson(text: string): unknown {
  return JSON.parse(text, (_k: string, v: unknown, ctx?: { source?: string }) => {
    if (typeof v === "number" && Number.isInteger(v) && !Number.isSafeInteger(v)) {
      if (!ctx?.source) throw new Error("Uzun kimlikler için Node.js 24 veya üzeri gerekir");
      return ctx.source;
    }
    return v;
  });
}
export function safeIdBody(body: Record<string, unknown>) {
  const json = JSON as typeof JSON & { rawJSON: (n: string) => unknown };
  return JSON.stringify(
    body,
    (k, v) =>
      typeof v === "string" && k.endsWith("_id") && /^[1-9]\d{0,17}$/.test(v) ? json.rawJSON(v) : v,
    2,
  );
}

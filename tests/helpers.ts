import type { Profile } from "../src/config/env.ts";
import draft from "./fixtures/robom/draft.json";
export const profile: Profile = {
  environment: "sandbox",
  base: "https://example.invalid/v1",
  advanced: true,
  secret: "TEST-ONLY-not-a-credential",
  company: "Example",
  clientId: "test",
};
export const signal = new AbortController().signal;
export const sample = (name: string, path: string) => {
  const args: Record<string, unknown> = Object.fromEntries(
    [...path.matchAll(/\{(\w+)\}/g)].map((m) => [m[1], "42"]),
  );
  const invoice = { ...draft, payment: { due_date: "2026-02-01" } };
  const product = {
    name: "Test product",
    stock_type: "service",
    unit: "C62",
    currency: "TRY",
    unit_price: "10.00",
    vat_rate: 20,
  };
  const contact = {
    name: "Test Company",
    type: "corporate",
    tax_number: "0000000000",
    is_customer: true,
    is_supplier: false,
    country_id: 1,
    address: "Test address",
  };
  const payment = { bank_account_id: 22, amount: "25.00" };
  const bodies: Record<string, unknown> = {
    "sales.createDraft": invoice,
    "sales.updateDraft": invoice,
    "incoming.confirm": { action: "accepted" },
    "payments.add": payment,
    "collections.add": payment,
    "taxpayers.lookup": { tax_number: "0000000000" },
    "products.create": product,
    "products.update": product,
    "contacts.create": contact,
    "contacts.update": contact,
  };
  if (bodies[name]) args.body = bodies[name];
  if (name === "reference.exchangeRates") args.date = "2026-01-17";
  return args;
};
export const details = {
  success: true,
  data: {
    id: 42,
    status: "not_formalized",
    currency: draft.currency,
    type: draft.type,
    issue_date: draft.issue_date,
    lines: draft.lines.map((line) => ({ ...line, name: "Danışmanlık" })),
    customer: { id: "42", name: "Örnek Alıcı" },
    totals: { gross_total: "100.00", vat: "20.00", total: "120.00" },
  },
};

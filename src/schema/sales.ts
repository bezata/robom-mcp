import { z } from "zod";
import {
  currency,
  customer,
  day,
  exchange,
  id,
  money,
  name,
  obj,
  positive,
  stock,
  tax_number,
} from "./primitives.ts";

export const invoiceType = z.enum([
  "e_invoice_basic",
  "e_invoice_commercial",
  "e_archive",
  "e_archive_internet",
  "e_smm",
]);
// Keep the complete upstream response for review. This schema only decides
// whether the user has enough information to consider issuing a draft.
const amount = z.union([z.string().regex(/^\d{1,18}(?:\.\d{1,6})?$/), z.number().nonnegative()]);
export const reviewableDraft = z.object({
  id,
  status: z.literal("not_formalized"),
  type: invoiceType,
  issue_date: day,
  currency,
  customer: z.object({ name: z.string().trim().min(1) }),
  totals: z.object({ total: amount, gross_total: amount, vat: amount }),
  lines: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        quantity: amount.refine((v) => Number(v) > 0),
        unit_price: amount,
      }),
    )
    .min(1),
});
const discount = obj({ rate: z.number().min(0).max(99).optional(), amount: money.optional() }).refine(
  (x) => (x.rate != null) !== (x.amount != null),
);
const line = obj({
  product_id: id.nullish(),
  product: obj({ name, stock_type: stock }).nullish(),
  quantity: positive(4),
  unit: z.string().min(1),
  unit_price: positive(6),
  vat_rate: z.int().min(0).max(100),
  discount: discount.nullish(),
  reverse_charge: obj({ code: z.string(), rate: z.int() }).nullish(),
  stock_type: stock.nullish(),
  warehouse_id: id.nullish(),
}).refine(
  (x) => (x.product_id != null) !== (x.product != null),
  "product_id veya product alanlarından birini girin",
);
const internetSale = obj({
  website: z.string(),
  payment_method: z.enum(["card", "transfer", "door", "other"]),
  payment_platform: z.string(),
  paid_at: day,
  delivery: obj({
    method: z.enum(["none", "courier", "cargo"]),
    carrier_tax_number: tax_number,
    carrier_name: z.string().nullish(),
    recipient_first_name: z.string().nullish(),
    recipient_last_name: z.string().nullish(),
    delivered_at: day.nullish(),
  }),
});
export const invoice = obj({
  customer_id: id.nullish(),
  customer: customer.nullish(),
  type: invoiceType,
  issue_date: day,
  currency,
  name: z.string().min(3).max(255).nullish(),
  note: z.string().min(3).max(2000).nullish(),
  payment: obj({ due_date: day, bank_account_id: id.nullish() }).nullish(),
  exchange: exchange.nullish(),
  discount: discount.nullish(),
  wht_rate: z.int().nullish(),
  lines: z.array(line).min(1).max(200),
  vat_exemption: obj({ code: z.string(), reason: z.string().nullish() }).nullish(),
  e_invoice: obj({ alias: z.string().min(1) }).nullish(),
  internet_sale: internetSale.nullish(),
  refund: obj({ expense_invoice_id: id })
    .or(obj({ invoice_number: z.string().regex(/^[A-Za-z0-9]{16}$/), issue_date: day }))
    .nullish(),
})
  .refine(
    (x) => (x.customer_id != null) !== (x.customer != null),
    "customer_id veya customer alanlarından birini girin",
  )
  .refine(
    (x) => x.type.startsWith("e_invoice_") === (x.e_invoice != null),
    "e-Fatura posta kutusunu kontrol edin",
  )
  .refine(
    (x) => (x.type === "e_archive_internet") === (x.internet_sale != null),
    "İnternet satışı bilgilerini kontrol edin",
  )
  .refine(
    (x) =>
      (x.currency === "TRY") === (x.exchange == null) &&
      (x.exchange?.type !== "custom" || !!x.exchange.rate),
    "Döviz kurunu kontrol edin",
  )
  .refine((x) => x.type !== "e_smm" || x.lines.length === 1, "e-SMM için tek hizmet girin")
  .refine(
    (x) => x.lines.some((l) => l.vat_rate === 0) === (x.vat_exemption != null),
    "KDV istisnasını kontrol edin",
  );

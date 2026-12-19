import { z } from "zod";
export const obj = z.strictObject;
export const id = z.union([z.string().regex(/^[1-9]\d{0,17}$/), z.int().positive()]);
export const byId = { id };
export const page = {
  limit: z.int().min(1).max(100).optional(),
  cursor: z.string().min(1).max(4096).optional(),
};
export const day = z.iso.date();
export const dates = {
  issue_date_from: day.optional(),
  issue_date_to: day.optional(),
  updated_since: z.iso.datetime({ offset: true }).optional(),
};
export const tax_number = z.string().regex(/^\d{10,11}$/);
export const currency = z.string().regex(/^[A-Z]{3}$/);
export const name = z.string().min(2).max(100);
export const stock = z.enum(["service", "stocked", "unstocked"]);
export const positive = (digits: number) =>
  z.union([
    z
      .string()
      .regex(new RegExp(`^\\d{1,14}(?:\\.\\d{1,${digits}})?$`))
      .refine((v) => Number(v) > 0),
    z
      .number()
      .positive()
      .max(Number.MAX_SAFE_INTEGER)
      .refine((v) => !String(v).includes("e") && (String(v).split(".")[1]?.length ?? 0) <= digits),
  ]);
export const money = positive(2);
export const exchange = obj({ type: z.enum(["custom", "buy", "sell"]), rate: positive(4).optional() });
export const payment = obj({
  bank_account_id: id,
  amount: money,
  booked_at: day.nullish(),
  note: z.string().min(1).max(255).nullish(),
  exchange: obj({ type: z.enum(["custom", "invoice", "buy", "sell"]), rate: positive(4) }).nullish(),
});
export const customer = obj({
  name: name.min(3),
  type: z.enum(["corporate", "individual"]),
  tax_number,
  country_id: id,
  province_id: id.nullish(),
  district_id: id.nullish(),
  tax_office_id: id.nullish(),
  address: z.string().min(2).max(200),
  email: z.email().nullish(),
  phone: z.string().max(24).nullish(),
});
export const contact = customer
  .partial()
  .extend({
    name: name.min(3),
    tax_number,
    is_supplier: z.boolean(),
    is_customer: z.boolean(),
    type: customer.shape.type.nullish(),
    country_id: id.nullish(),
    address: customer.shape.address.nullish(),
  })
  .refine((v) => v.is_customer || v.is_supplier);
export const product = obj({
  name,
  stock_type: stock,
  unit: z.string().min(1),
  currency,
  unit_price: money,
  vat_rate: z.int().min(0).max(100),
});

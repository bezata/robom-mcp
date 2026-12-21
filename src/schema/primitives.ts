import { z } from "zod";
export const obj = z.strictObject;
export const id = z.union([z.string().regex(/^[1-9]\d{0,17}$/), z.int().positive()]);
export const byId = {
  id: id.describe("Kaydın Robom kimliği. Uzun kimlikleri rakamlardan oluşan metin olarak gönder."),
};
export const page = {
  limit: z
    .int()
    .min(1)
    .max(100)
    .optional()
    .meta({ description: "Bir sayfada istenen kayıt sayısı (1–100).", examples: [10] }),
  cursor: z
    .string()
    .min(1)
    .max(4096)
    .optional()
    .describe("İlk sayfada atla. Devam için önceki yanıttaki imleci aynı filtrelerle kullan."),
};
export const day = z.iso.date();
export const dates = {
  issue_date_from: day.optional().describe("Düzenleme tarihi başlangıcı (YYYY-AA-GG)."),
  issue_date_to: day.optional().describe("Düzenleme tarihi sonu (YYYY-AA-GG)."),
  updated_since: z.iso
    .datetime({ offset: true })
    .optional()
    .meta({
      description: "Bu andan itibaren güncellenen kayıtlar için saat dilimli zaman damgası.",
      examples: ["2026-01-01T00:00:00+03:00"],
    }),
};
export const tax_number = z
  .string()
  .regex(/^\d{10,11}$/)
  .describe("Sadece rakamlardan oluşan VKN (10 hane) veya TCKN (11 hane).");
export const currency = z
  .string()
  .regex(/^[A-Z]{3}$/)
  .meta({ description: "Üç harfli para birimi kodu.", examples: ["TRY"] });
export const name = z.string().min(2).max(100).describe("Ürün veya hizmet adı.");
export const stock = z
  .enum(["service", "stocked", "unstocked"])
  .describe("Hizmet, stok takibi yapılan veya yapılmayan ürün.");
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
export const money = positive(2).describe(
  "Pozitif tutar, en fazla iki ondalık basamak. Ondalık ayırıcı nokta.",
);
export const exchange = obj({
  type: z.enum(["custom", "buy", "sell"]).describe("Özel kur, alış veya satış kuru."),
  rate: positive(4).optional().describe("Özel kurda zorunlu. En fazla dört ondalık basamak."),
});
export const payment = obj({
  bank_account_id: id.describe("accounts.list sonucundaki banka hesabı kimliği."),
  amount: money,
  booked_at: day.nullish().describe("İşlem tarihi (YYYY-AA-GG)."),
  note: z.string().min(1).max(255).nullish().describe("Kayda eklenecek kısa açıklama."),
  exchange: obj({
    type: z
      .enum(["custom", "invoice", "buy", "sell"])
      .describe("Kur kaynağı. invoice, faturadaki kuru seçer."),
    rate: positive(4).describe("Uygulanan pozitif kur, en fazla dört ondalık basamak."),
  })
    .nullish()
    .describe("Dövizli hareketin kur bilgisi."),
});
export const customer = obj({
  name: name.min(3).describe("Cari unvanı veya ad ve soyad."),
  type: z.enum(["corporate", "individual"]).describe("Carinin tüzel veya gerçek kişi oluşu."),
  tax_number,
  country_id: id.describe("reference.countries sonucundaki ülke kimliği."),
  province_id: id.nullish().describe("reference.provinces sonucundaki il kimliği."),
  district_id: id.nullish().describe("İle bağlı ilçenin reference.districts kimliği."),
  tax_office_id: id.nullish().describe("reference.taxOffices sonucundaki vergi dairesi kimliği."),
  address: z.string().min(2).max(200).describe("Faturada kullanılacak açık adres."),
  email: z.email().nullish().describe("Carinin e-posta adresi."),
  phone: z.string().max(24).nullish().describe("Carinin telefon numarası."),
});
export const contact = customer
  .partial()
  .extend({
    name: name.min(3).describe("Cari unvanı veya ad ve soyad."),
    tax_number,
    is_supplier: z.boolean().describe("Tedarikçiyse true. En az bir rol seç."),
    is_customer: z.boolean().describe("Müşteriyse true. En az bir rol seç."),
    type: customer.shape.type.nullish().describe("Carinin tüzel veya gerçek kişi oluşu."),
    country_id: id.nullish().describe("reference.countries sonucundaki ülke kimliği."),
    address: customer.shape.address.nullish().describe("Carinin açık adresi."),
  })
  .refine((v) => v.is_customer || v.is_supplier);
export const product = obj({
  name,
  stock_type: stock,
  unit: z.string().min(1).describe("reference.units listesindeki ölçü birimi."),
  currency,
  unit_price: money.describe("Seçilen para biriminde birim fiyat, en fazla iki ondalık basamak."),
  vat_rate: z.int().min(0).max(100).describe("reference.vatRates listesindeki KDV yüzdesi."),
});

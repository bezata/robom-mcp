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
const discount = obj({
  rate: z.number().min(0).max(99).optional().describe("İndirim yüzdesi. Tutarla birlikte gönderme."),
  amount: money.optional().describe("Sabit indirim tutarı. Oranla birlikte gönderme."),
}).refine((x) => (x.rate != null) !== (x.amount != null));
const line = obj({
  product_id: id.nullish().describe("Mevcut ürün kimliği. product ile birlikte gönderme."),
  product: obj({ name, stock_type: stock })
    .nullish()
    .describe("Ürün kimliği yoksa ad ve stok türü. Yeni kayıt oluşturabilir."),
  quantity: positive(4).describe("Pozitif miktar, en fazla dört ondalık basamak."),
  unit: z.string().min(1).describe("reference.units listesindeki ölçü birimi."),
  unit_price: positive(6).describe("Pozitif birim fiyat, en fazla altı ondalık basamak."),
  vat_rate: z.int().min(0).max(100).describe("KDV yüzdesi. Sıfırsa faturada vat_exemption gerekir."),
  discount: discount.nullish().describe("Satıra uygulanacak oran veya sabit indirim."),
  reverse_charge: obj({
    code: z.string().describe("reference.reverseChargeCodes listesindeki kod."),
    rate: z.int().describe("reference.reverseChargeRates listesindeki oran."),
  })
    .nullish()
    .describe("Satıra uygulanacak tevkifat."),
  stock_type: stock.nullish().describe("Satırdaki hizmet veya ürünün stok takip türü."),
  warehouse_id: id.nullish().describe("warehouses.list sonucundaki depo kimliği."),
}).refine(
  (x) => (x.product_id != null) !== (x.product != null),
  "product_id veya product alanlarından birini girin",
);
const internetSale = obj({
  website: z.string().describe("Satışın yapıldığı sitenin adresi."),
  payment_method: z
    .enum(["card", "transfer", "door", "other"])
    .describe("Kart, havale, kapıda ödeme veya diğer yöntem."),
  payment_platform: z.string().describe("Ödemenin alındığı platform."),
  paid_at: day.describe("Ödeme tarihi (YYYY-AA-GG)."),
  delivery: obj({
    method: z.enum(["none", "courier", "cargo"]).describe("Teslimat yok, kurye veya kargo."),
    carrier_tax_number: tax_number.describe("Taşıyıcının VKN veya TCKN bilgisi."),
    carrier_name: z.string().nullish().describe("Taşıyıcının adı."),
    recipient_first_name: z.string().nullish().describe("Teslim alan kişinin adı."),
    recipient_last_name: z.string().nullish().describe("Teslim alan kişinin soyadı."),
    delivered_at: day.nullish().describe("Teslim tarihi (YYYY-AA-GG)."),
  }).describe("Teslimat yöntemi ve taşıyıcı bilgileri."),
});
export const invoice = obj({
  customer_id: id.nullish().describe("Mevcut alıcının cari kimliği. customer ile birlikte gönderme."),
  customer: customer.nullish().describe("Cari kimliği yoksa alıcı bilgileri. Yeni kayıt oluşturabilir."),
  type: invoiceType.describe("Belge türü. e-SMM yalnızca tek satır kabul eder."),
  issue_date: day.describe("Düzenleme tarihi (YYYY-AA-GG)."),
  currency,
  name: z.string().min(3).max(255).nullish().describe("Faturanın kısa adı."),
  note: z.string().min(3).max(2000).nullish().describe("Faturaya eklenecek not."),
  payment: obj({
    due_date: day.describe("Vade tarihi (YYYY-AA-GG)."),
    bank_account_id: id.nullish().describe("accounts.list sonucundaki hesap kimliği."),
  })
    .nullish()
    .describe("Gelişmiş modülde zorunlu. Temel modülde gönderme."),
  exchange: exchange.nullish().describe("TRY dışında zorunlu. TRY ise gönderme."),
  discount: discount.nullish().describe("Fatura geneline uygulanacak oran veya sabit indirim."),
  wht_rate: z.int().nullish().describe("reference.whtRates listesindeki stopaj oranı."),
  lines: z
    .array(line)
    .min(1)
    .max(200)
    .describe("Faturadaki tüm satırlar (1–200). Güncellemede eksik satırlar silinir."),
  vat_exemption: obj({
    code: z.string().describe("reference.vatExemptionCodes listesindeki kod."),
    reason: z.string().nullish().describe("İstisna gerekçesi."),
  })
    .nullish()
    .describe("Yalnızca KDV oranı sıfır olan bir satır varsa zorunlu."),
  e_invoice: obj({ alias: z.string().min(1).describe("Alıcının doğrulanmış posta kutusu etiketi.") })
    .nullish()
    .describe("Sadece temel veya ticari e-fatura için zorunlu."),
  internet_sale: internetSale
    .nullish()
    .describe("Yalnızca e_archive_internet türünde zorunlu satış bilgileri."),
  refund: obj({ expense_invoice_id: id.describe("İade edilen alışın gider kimliği.") })
    .or(
      obj({
        invoice_number: z
          .string()
          .regex(/^[A-Za-z0-9]{16}$/)
          .describe("İade edilen faturanın 16 karakterlik numarası."),
        issue_date: day.describe("Asıl fatura tarihi (YYYY-AA-GG)."),
      }),
    )
    .nullish()
    .describe("İadede gider kimliği veya asıl faturanın numarası ve tarihi."),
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

import { z } from "zod";
import { byId, dates, id, obj, page } from "../../schema/primitives.ts";
import { invoice, invoiceType } from "../../schema/sales.ts";
import type { Tool } from "../tool-definition.ts";
export const salesTools: Tool[] = [
  {
    name: "sales.list",
    title: "Satış faturası listesi",
    method: "GET",
    path: "/sales-invoices",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#5931a41a-ad17-4a13-ac50-8a867b595c59",
    schema: obj({
      ...page,
      ...dates,
      customer_id: id.optional().describe("contacts.list sonucundaki alıcı kimliği."),
      status: z
        .enum([
          "not_formalized",
          "formalizing",
          "formalized",
          "unreported",
          "pending_approval",
          "approved",
          "rejected",
          "failed",
          "canceled",
        ])
        .optional()
        .describe("İşlem durumu. Taslaklar için not_formalized kullan."),
      type: invoiceType.optional().describe("E-fatura, e-Arşiv veya e-SMM türü."),
      category: z
        .enum(["sales", "refund", "cancel", "withholding"])
        .optional()
        .describe("Satış, iade, iptal veya tevkifat filtresi."),
    }),
    description:
      "Satış faturalarını tarihe, müşteriye veya duruma göre ara. Normal modda her sayfa ayrı onay ister.",
  },
  {
    name: "sales.get",
    title: "Satış faturası detayı",
    method: "GET",
    path: "/sales-invoices/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#3e1e5218-3c59-4dd1-9fc8-30156c380f6a",
    schema: obj(byId),
    description:
      "Satış faturasının satırlarını, toplamlarını ve durumunu getir. Uygun taslakta sales.issue için iki dakika geçerli tek kullanımlık snapshot verir.",
  },
  {
    name: "sales.pdf",
    title: "Satış faturası PDF",
    method: "GET",
    path: "/sales-invoices/{id}/pdf",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#6a389100-07b3-4ae7-adbe-8ad4a7dcdc4f",
    schema: obj(byId),
    description:
      "Satış faturasını şifrelenmemiş PDF olarak yerel diske kaydeder. Her çağrı yeni bir dosya oluşturur ve yolunu döndürür.",
  },
  {
    name: "sales.createDraft",
    title: "Satış faturası taslağı oluştur",
    method: "POST",
    path: "/sales-invoices",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    fixedBodyFields: { mode: "draft" },
    source: "https://dev.robom.com/#b7b499d2-33df-4289-bc14-39be8fdb0c02",
    schema: obj({
      body: invoice.describe("Tüm taslak bilgileri. mode alanını gönderme."),
      uuid: z.uuidv4().optional().describe("Sonuç belirsizse aynı UUID’yi koru"),
    }),
    description:
      "Yalnızca taslak kaydeder. Cari ve ürün kayıtlarını oluşturabilir veya güncelleyebilir, stok ayırabilir ve tahsilat ekleyebilir.",
  },
  {
    name: "sales.updateDraft",
    title: "Taslak satış faturasını güncelle",
    method: "PUT",
    path: "/sales-invoices/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#a81d7377-04c3-4030-b1bd-f631c7b746cc",
    schema: obj({
      id: id.describe("Güncellenecek taslak kimliği."),
      body: invoice.describe("Tüm taslak bilgileri. mode alanını gönderme."),
    }),
    description: "Taslağı tüm satırlarıyla değiştirir. Eksik satırlar silinir.",
  },
  {
    name: "sales.issue",
    title: "Satış faturasını resmileştir",
    method: "POST",
    path: "/sales-invoices/{id}/issue",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    requiresApprovedSnapshot: true,
    source: "https://dev.robom.com/#4d31084d-baf0-4b2c-bfaa-634e9525c8b8",
    schema: obj({
      id: id.describe("Önizlenen taslağın kimliği."),
      snapshot: z.uuidv4().describe("Aynı taslak için onaylanan sales.get çağrısının önizleme kimliği"),
    }),
    description:
      "Aynı taslağın güncel sales.get önizlemesiyle faturayı resmileştirir. Canlı ortamda kontör harcanır ve GİB’e bildirim yapılır. Sonuç belirsizse tekrar gönderme.",
  },
  {
    name: "sales.deleteDraft",
    title: "Taslak satış faturasını sil",
    method: "DELETE",
    path: "/sales-invoices/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#110b2563-602e-47f2-9b98-05102047a0d3",
    schema: obj(byId),
    description:
      "Taslak satış faturasını siler. Önce sales.get ile taslağı doğrula. Resmî belge iptali için sales.cancel koşullarını incele.",
  },
  {
    name: "sales.cancel",
    title: "Satış faturasını iptal et",
    method: "POST",
    path: "/sales-invoices/{id}/cancel",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#c5a5a4aa-4211-4572-94d2-38a318941b63",
    schema: obj(byId),
    description: "Resmileşmiş e-Arşiv veya e-SMM belgesini geri alınamayacak şekilde iptal eder.",
  },
];

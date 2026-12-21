import { z } from "zod";
import { byId, dates, id, obj, page } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const incomingTools: Tool[] = [
  {
    name: "incoming.list",
    title: "Gelen e-fatura listesi",
    method: "GET",
    path: "/incoming-e-invoices",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#e7014077-9bf3-454f-9698-ebc7a6a43667",
    schema: obj({
      ...page,
      ...dates,
      status: z
        .enum(["pending", "accepted"])
        .optional()
        .describe("Bekleyen veya kabul edilmiş e-faturalar."),
      is_archived: z
        .boolean()
        .optional()
        .describe("Arşivlenmiş belgeler için true, arşiv dışı için false."),
    }),
    description:
      "Gelen e-faturaları tarih, durum ve arşiv bilgisine göre sayfalar. Kabul veya ret kararı vermeden bekleyen belgeleri bul.",
  },
  {
    name: "incoming.get",
    title: "Gelen e-fatura detayı",
    method: "GET",
    path: "/incoming-e-invoices/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#886542c0-32e9-4f82-b005-5670e45d2b50",
    schema: obj(byId),
    description:
      "Gelen e-faturayı kimliğiyle getir. Yanıt vermeden önce göndereni ve tutarı kontrol et. Belgenin durumunu değiştirmez.",
  },
  {
    name: "incoming.pdf",
    title: "Gelen e-fatura PDF",
    method: "GET",
    path: "/incoming-e-invoices/{id}/pdf",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#b827845e-9a55-4f4e-9fbe-cdb28bba679a",
    schema: obj(byId),
    description:
      "Gelen e-faturayı şifrelenmemiş PDF olarak yerel diske kaydeder. Her çağrı yeni bir dosya oluşturur ve yolunu döndürür.",
  },
  {
    name: "incoming.confirm",
    title: "Ticari e-faturayı kabul et / reddet",
    method: "POST",
    path: "/incoming-e-invoices/{id}/confirm",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#b5661a2b-5db7-4545-937e-dd10db216769",
    schema: obj({
      id: id.describe("Karar verilecek gelen ticari e-fatura kimliği."),
      body: obj({
        action: z
          .enum(["accepted", "rejected"])
          .describe("Kullanıcının açıkça belirttiği kabul veya ret kararı."),
        description: z.string().max(255).nullish().describe("Kararla birlikte iletilecek açıklama."),
      }).describe("Geri alınamaz yanıt ve açıklaması."),
    }),
    description:
      "Ticari e-faturayı kabul eder veya reddeder. Karar geri alınamaz. Önce incoming.get ile belgeyi kontrol et, kullanıcı adına karar verme.",
  },
  {
    name: "incoming.archive",
    title: "Gelen e-faturayı arşivle",
    method: "POST",
    path: "/incoming-e-invoices/{id}/archive",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#8e6f6aae-e4bb-4aed-8a24-240837915147",
    schema: obj(byId),
    description:
      "Gelen e-faturayı arşive taşır. Kabul veya ret kararı için kullanılmaz. Geri almak için incoming.unarchive kullan.",
  },
  {
    name: "incoming.unarchive",
    title: "Gelen e-faturayı arşivden çıkar",
    method: "POST",
    path: "/incoming-e-invoices/{id}/unarchive",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#9d60bfca-0acf-440a-b243-f5e4200a5f8a",
    schema: obj(byId),
    description:
      "Arşivdeki gelen e-faturayı yeniden etkin listeye taşır. Belgeyi incoming.list ile is_archived=true kullanarak bul.",
  },
  {
    name: "incoming.moveToExpenses",
    title: "Giderlere taşı",
    method: "POST",
    path: "/incoming-e-invoices/{id}/move",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#214cf58c-4c25-44f4-bbab-61f86d4ef853",
    schema: obj(byId),
    description:
      "Gelen e-faturayı giderlere taşır. Stok ve bakiye değişebilir. Sonuç belirsizse tekrar göndermeden önce giderleri kontrol et.",
  },
];

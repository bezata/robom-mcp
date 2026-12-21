import { z } from "zod";
import { byId, obj, page } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const expensesTools: Tool[] = [
  {
    name: "expenses.list",
    title: "Gider listesi",
    method: "GET",
    path: "/expense-invoices",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#ba069444-c681-41fd-9822-b32924763fb8",
    schema: obj({
      ...page,
      category: z
        .enum(["receipt", "invoice", "purchase_invoice", "einvoice"])
        .optional()
        .describe("Fiş, fatura, alış faturası veya e-fatura filtresi."),
    }),
    description:
      "Giderleri belge türüne göre sayfalar. Ödeme kaydı veya gider PDF’i için buradaki gider kimliğini kullan.",
  },
  {
    name: "expenses.get",
    title: "Gider detayı",
    method: "GET",
    path: "/expense-invoices/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#890b8ffc-0cc4-40be-9105-561810f8c542",
    schema: obj(byId),
    description:
      "expenses.list sonucundaki giderin ayrıntılarını getir. Ödeme geçmişi için payments.list kullan.",
  },
  {
    name: "expenses.pdf",
    title: "Gider PDF",
    method: "GET",
    path: "/expense-invoices/{id}/pdf",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#f8f962d1-97c0-46ef-aa29-13aa021c2afc",
    schema: obj(byId),
    description:
      "Gider belgesini şifrelenmemiş PDF olarak yerel diske kaydeder. Dosya yolu ve bayt sayısını döndürür. Her çağrı yeni dosya oluşturur.",
  },
];

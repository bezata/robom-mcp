import { id, obj, page, payment } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const paymentsTools: Tool[] = [
  {
    name: "payments.list",
    title: "Ödeme listesi",
    method: "GET",
    path: "/expense-invoices/{id}/payments",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#90363325-1b39-4d45-97cf-7f1c87bd974b",
    schema: obj({ id: id.describe("Gider faturası kimliği."), ...page }),
    description:
      "Gider faturasına kaydedilen ödemeleri sayfalar. Yeni ödeme eklemeden önce aynı kaydı kontrol et.",
  },
  {
    name: "payments.add",
    title: "Ödeme ekle",
    method: "POST",
    path: "/expense-invoices/{id}/payments",
    operation: "write",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#6d47793e-8064-427c-a314-5c8faa177fc3",
    schema: obj({
      id: id.describe("Ödemenin ait olduğu gider faturası kimliği."),
      body: payment.describe("Banka hesabı, tutar ve varsa tarih ile kur bilgisi."),
    }),
    description:
      "Gider faturasına ödeme kaydı ekler. Hesabı ve tutarı doğrula. Belirsiz sonuçta payments.list ile kontrol et, tekrar gönderme.",
  },
  {
    name: "payments.delete",
    title: "Ödeme sil",
    method: "DELETE",
    path: "/expense-invoices/{id}/payments/{payment_id}",
    operation: "write",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#25d4add0-6ed0-41fd-a268-d707c7707553",
    schema: obj({
      id: id.describe("Ödemenin ait olduğu gider faturası kimliği."),
      payment_id: id.describe("payments.list sonucundaki ödeme kimliği."),
    }),
    description:
      "Gider ve ödeme kimlikleriyle ödeme kaydını siler. Diğer giderlere ayrılan paylar da silinir. Önce payments.list ile doğrula.",
  },
];

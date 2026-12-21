import { byId, obj, page } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const accountsTools: Tool[] = [
  {
    name: "accounts.list",
    title: "Banka hesapları listesi",
    method: "GET",
    path: "/bank-accounts",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#45366658-acb0-41f8-aabe-aaf456b2a1ef",
    schema: obj({ ...page }),
    description:
      "Tahsilat veya ödeme kaydı için kullanılacak banka hesabının kimliğini bul. Hesapları sayfa sayfa döndürür.",
  },
  {
    name: "accounts.get",
    title: "Banka hesabı detayı",
    method: "GET",
    path: "/bank-accounts/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#8124cb44-c4d2-493d-82c3-7f5babc63dc5",
    schema: obj(byId),
    description:
      "accounts.list ile bulunan banka hesabının ayrıntılarını doğrula. Ödeme veya tahsilat kaydetmez.",
  },
];

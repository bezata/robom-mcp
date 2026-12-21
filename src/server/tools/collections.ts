import { id, obj, page, payment } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const collectionsTools: Tool[] = [
  {
    name: "collections.list",
    title: "Tahsilat listesi",
    method: "GET",
    path: "/sales-invoices/{id}/collections",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#5173b33e-62db-419d-a437-f57e0eb6db52",
    schema: obj({ id: id.describe("Satış faturası kimliği."), ...page }),
    description:
      "Bir satış faturasının tahsilatlarını sayfa sayfa getir. Yeni tahsilat eklemeden önce aynı kaydı kontrol et.",
  },
  {
    name: "collections.add",
    title: "Tahsilat ekle",
    method: "POST",
    path: "/sales-invoices/{id}/collections",
    operation: "write",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#ef3a350a-3cbc-45f4-bf11-0bbecdca8431",
    schema: obj({
      id: id.describe("Tahsilatın ait olduğu satış faturası kimliği."),
      body: payment.describe("Banka hesabı, tutar ve varsa tarih ile kur bilgisi."),
    }),
    description:
      "Satış faturasına bir tahsilat kaydeder. Tutarı ve banka hesabını doğrula. Belirsiz sonuçta collections.list ile kontrol et, tekrar gönderme.",
  },
  {
    name: "collections.delete",
    title: "Tahsilat sil",
    method: "DELETE",
    path: "/sales-invoices/{id}/collections/{collection_id}",
    operation: "write",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#e26e7c56-45c3-43ac-ad43-b760a86ffa56",
    schema: obj({
      id: id.describe("Tahsilatın ait olduğu satış faturası kimliği."),
      collection_id: id.describe("collections.list sonucundaki tahsilat kimliği."),
    }),
    description:
      "Satış faturası ve tahsilat kimlikleriyle kaydı siler. Diğer faturalara ayrılan paylar da silinir. Önce collections.list ile kontrol et.",
  },
];

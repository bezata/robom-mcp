import { z } from "zod";
import { byId, contact, day, id, obj, page, tax_number } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const contactsTools: Tool[] = [
  {
    name: "contacts.list",
    title: "Cari listesi",
    method: "GET",
    path: "/contacts",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#d8229ead-8369-4b8f-a921-65cd4dffd2cc",
    schema: obj({
      ...page,
      role: z
        .enum(["supplier", "customer"])
        .optional()
        .describe("Tedarikçi veya müşteri kayıtlarıyla sınırla."),
      name: z.string().optional().describe("Aranacak cari unvanı veya kişi adı."),
      tax_number: tax_number.optional().describe("Aranacak VKN (10 hane) veya TCKN (11 hane)."),
    }),
    description:
      "Müşteri veya tedarikçileri ad, rol ya da vergi numarasına göre ara. Fatura için cari kimliğini buradan al.",
  },
  {
    name: "contacts.get",
    title: "Cari detayı",
    method: "GET",
    path: "/contacts/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#2b55c497-f3d6-408a-ae99-9085d0ec7800",
    schema: obj(byId),
    description:
      "Bir carinin bilgilerini kimliğiyle getir. Faturanın alıcısını doğrulamak için kullan. Bakiye için contacts.balance kullan.",
  },
  {
    name: "contacts.create",
    title: "Cari oluştur",
    method: "POST",
    path: "/contacts",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#75a37e4a-d3ee-479d-b521-e252232c7554",
    schema: obj({ body: contact.describe("Cari bilgileri ve seçilen roller.") }),
    description:
      "Müşteri veya tedarikçi kaydı oluşturur. Eşleşen cari kaydının üzerine yazılabilir. Önce contacts.list ile kontrol et.",
  },
  {
    name: "contacts.update",
    title: "Cari güncelle",
    method: "PUT",
    path: "/contacts/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#0fed48e1-ae1c-408a-9ce1-9ce62378ef79",
    schema: obj({
      id: id.describe("Güncellenecek cari kimliği."),
      body: contact.describe("Cari bilgileri ve seçilen roller."),
    }),
    description:
      "Mevcut carinin bilgilerini ve rollerini değiştirir. Müşteri veya tedarikçi rollerinden en az birini seç.",
  },
  {
    name: "contacts.delete",
    title: "Cari sil",
    method: "DELETE",
    path: "/contacts/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#f2cb8a62-5396-4da6-ae66-cf6bcecb670e",
    schema: obj(byId),
    description:
      "Müşteri veya tedarikçi kaydını siler. Önce contacts.get ile hedefi ve kullanıcının silme isteğini doğrula.",
  },
  {
    name: "contacts.statement",
    title: "Cari ekstresi",
    method: "GET",
    path: "/contacts/{id}/statement",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#a8fbbdfb-feed-43dc-be13-e7f797e46695",
    schema: obj({
      id: id.describe("Cari kimliği."),
      ...page,
      date_from: day.optional().describe("Ekstre başlangıcı (YYYY-AA-GG)."),
      date_to: day.optional().describe("Ekstre sonu (YYYY-AA-GG)."),
    }),
    description:
      "Carinin hareketlerini tarih aralığına göre sayfalar. Yalnızca güncel bakiye gerekiyorsa contacts.balance kullan.",
  },
  {
    name: "contacts.balance",
    title: "Cari bakiyesi",
    method: "GET",
    path: "/contacts/{id}/balance",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#9ae0fbf2-dc81-4537-97e1-db137420861b",
    schema: obj(byId),
    description:
      "Kimliği bilinen müşterinin veya tedarikçinin bakiyesini getir. Tek tek hareketler için contacts.statement kullan.",
  },
];

import { z } from "zod";
import { byId, id, obj, page, product, stock } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const productsTools: Tool[] = [
  {
    name: "products.list",
    title: "Ürün listesi",
    method: "GET",
    path: "/products",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#b14fee13-b70e-4511-8549-ec5aeac7dc51",
    schema: obj({
      ...page,
      stock_type: stock.optional().describe("Ürün veya hizmetin stok takip türü."),
      name: z.string().optional().describe("Aranacak ürün veya hizmet adı."),
    }),
    description:
      "Ad ve stok türüne göre ürün veya hizmet ara. Satış faturası satırında kullanılacak product_id değerini buradan al.",
  },
  {
    name: "products.get",
    title: "Ürün detayı",
    method: "GET",
    path: "/products/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#3e297761-5702-4932-8b71-516ebbb51f1c",
    schema: obj(byId),
    description:
      "products.list ile bulunan ürün veya hizmetin ayrıntılarını getir. Stok geçmişi için products.movements kullan.",
  },
  {
    name: "products.movements",
    title: "Stok hareketleri",
    method: "GET",
    path: "/products/{id}/stock-movements",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#3d2a6d9c-d7b9-4880-ba53-716f0e30fe34",
    schema: obj({
      id: id.describe("Ürün kimliği."),
      ...page,
      warehouse_id: id.optional().describe("Hareketleri tek depoyla sınırlayan Robom kimliği."),
      type: z.string().optional().describe("Robom’daki stok hareket türü. Tümü için atla."),
    }),
    description:
      "Bir ürünün stok hareketlerini depo veya hareket türüne göre sayfalar. Tüm depo için warehouses.movements kullan.",
  },
  {
    name: "products.create",
    title: "Ürün oluştur",
    method: "POST",
    path: "/products",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#57f7df66-0f69-42a3-8bf6-9f0c1720666c",
    schema: obj({ body: product.describe("Ürün veya hizmetin kart bilgileri.") }),
    description:
      "Fiyat, para birimi, birim, stok türü ve KDV bilgisiyle ürün veya hizmet oluşturur. Önce products.list ile mevcut kaydı ara.",
  },
  {
    name: "products.update",
    title: "Ürün güncelle",
    method: "PUT",
    path: "/products/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#9858002f-b210-43ac-b6e3-54dac2234f9e",
    schema: obj({
      id: id.describe("Güncellenecek ürün kimliği."),
      body: product.describe("Ürün veya hizmetin kart bilgileri."),
    }),
    description:
      "Ürün veya hizmetin kart bilgilerini değiştirir. Yazmadan önce products.get ile kimlik ve güncel fiyatı doğrula.",
  },
  {
    name: "products.delete",
    title: "Ürün sil",
    method: "DELETE",
    path: "/products/{id}",
    operation: "write",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#d6d55f47-46ef-470f-a2bf-7aa38e0977e9",
    schema: obj(byId),
    description:
      "Ürün veya hizmet kartını siler. Fatura satırı silmek için kullanılmaz. Önce products.get ile kaydı doğrula.",
  },
];

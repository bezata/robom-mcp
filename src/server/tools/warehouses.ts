import { z } from "zod";
import { byId, id, obj, page } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const warehousesTools: Tool[] = [
  {
    name: "warehouses.list",
    title: "Depo listesi",
    method: "GET",
    path: "/warehouses",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#094a7d27-8b5f-46fd-97bd-dc5777a312f5",
    schema: obj({ ...page }),
    description:
      "Depoları sayfa sayfa getir. Fatura satırı veya stok hareketi sorgusu için depo kimliğini buradan al.",
  },
  {
    name: "warehouses.get",
    title: "Depo detayı",
    method: "GET",
    path: "/warehouses/{id}",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#306718ae-bb55-486e-932d-5529c749d49a",
    schema: obj(byId),
    description:
      "warehouses.list sonucundaki deponun ayrıntılarını getir. Stok geçmişi için warehouses.movements kullan.",
  },
  {
    name: "warehouses.movements",
    title: "Depo hareketleri",
    method: "GET",
    path: "/warehouses/{id}/stock-movements",
    operation: "read",
    approval: "always",
    advancedOnly: true,
    source: "https://dev.robom.com/#e7b9d11b-3043-43e9-ab00-d0682b32198b",
    schema: obj({
      id: id.describe("Depo kimliği."),
      ...page,
      type: z.string().optional().describe("Robom’daki stok hareket türü. Tümü için atla."),
    }),
    description:
      "Belirli bir deponun stok hareketlerini türe göre sayfalar. Bir ürünün hareketleri için products.movements kullan.",
  },
];

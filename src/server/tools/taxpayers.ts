import { obj, tax_number } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const taxpayersTools: Tool[] = [
  {
    name: "taxpayers.lookup",
    title: "E-fatura mükellefi sorgula",
    method: "POST",
    path: "/e-invoice-users",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#accf969f-1520-4662-81a2-56132aab7d93",
    schema: obj({ body: obj({ tax_number }) }),
    description: "E-fatura mükellefi sorgula",
  },
];

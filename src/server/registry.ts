import { accountsTools } from "./tools/accounts.ts";
import { collectionsTools } from "./tools/collections.ts";
import { companyTools } from "./tools/company.ts";
import { contactsTools } from "./tools/contacts.ts";
import { expensesTools } from "./tools/expenses.ts";
import { incomingTools } from "./tools/incoming.ts";
import { paymentsTools } from "./tools/payments.ts";
import { productsTools } from "./tools/products.ts";
import { referenceTools } from "./tools/reference.ts";
import { salesTools } from "./tools/sales.ts";
import { taxpayersTools } from "./tools/taxpayers.ts";
import { warehousesTools } from "./tools/warehouses.ts";
export const tools = [
  ...salesTools,
  ...collectionsTools,
  ...incomingTools,
  ...expensesTools,
  ...paymentsTools,
  ...companyTools,
  ...taxpayersTools,
  ...contactsTools,
  ...productsTools,
  ...accountsTools,
  ...warehousesTools,
  ...referenceTools,
];
export const registry = new Map(tools.map((t) => [t.name, t]));
if (registry.size !== tools.length) throw new Error("Duplicate tool");

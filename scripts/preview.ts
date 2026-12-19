import { mkdirSync, writeFileSync } from "node:fs";
import { plan } from "../src/domain/plan.ts";
import { dangerousForm, reviewForm, unlockForm } from "../src/server/approval-ui.ts";
import { profile } from "../tests/helpers.ts";

const dir = process.argv[2] ?? "dist/preview";
mkdirSync(dir, { recursive: true });
const preview = JSON.stringify(
  {
    id: 42,
    type: "e_archive",
    customer: { name: "Ada Mimarlık Ltd. Şti." },
    issue_date: "2026-12-19",
    currency: "TRY",
    lines: [{ name: "Tasarım danışmanlığı", quantity: "2.00", unit_price: "5000.00" }],
    totals: { gross_total: "10000.00", vat: "2000.00", total: "12000.00" },
  },
  null,
  2,
);
const sample = plan("sales.issue", { id: "42", snapshot: crypto.randomUUID() }, profile);
writeFileSync(
  `${dir}/approval.html`,
  reviewForm(sample, { ...profile, company: "Kuzey Tasarım Atölyesi" }, preview, "demo"),
);
writeFileSync(`${dir}/unlock.html`, unlockForm());
writeFileSync(
  `${dir}/dangerous.html`,
  dangerousForm({ ...profile, company: "Kuzey Tasarım Atölyesi", environment: "production" }, 5, "demo"),
);

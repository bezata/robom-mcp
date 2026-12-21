import { obj } from "../../schema/primitives.ts";
import type { Tool } from "../tool-definition.ts";
export const companyTools: Tool[] = [
  {
    name: "company.get",
    title: "Şirket bilgisi",
    method: "GET",
    path: "/company",
    operation: "read",
    approval: "always",
    advancedOnly: false,
    source: "https://dev.robom.com/#aed05f5d-c54f-4bc8-80e3-ff13ef3fbee3",
    schema: obj({}),
    description:
      "Etkin profildeki firmanın Robom bilgilerini getir. İlk kurulumda hesabı doğrulamak için kullan. Parametre gerekmez.",
  },
];

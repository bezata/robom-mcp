import type { z } from "zod";
export type Tool = {
  name: string;
  title: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  operation: "read" | "write";
  approval: "always";
  advancedOnly: boolean;
  source: string;
  fixedBodyFields?: { mode: "draft" };
  requiresApprovedSnapshot?: boolean;
  schema: z.ZodObject;
  description: string;
};

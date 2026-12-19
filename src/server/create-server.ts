import {
  CLIENT_CAPABILITIES_META_KEY,
  type ClientCapabilities,
  inputRequired,
  McpServer,
} from "@modelcontextprotocol/server";
import { z } from "zod";
import guidance from "../../skills/robom/SKILL.md" with { type: "text" };
import { VERSION } from "../config/package-version.ts";
import { Failure } from "../domain/plan.ts";
import { tools } from "./registry.ts";
import { Reviews } from "./reviews.ts";
import {
  dangerWarning,
  registerDangerousPrompt,
  sessionTools,
  startName,
  stopName,
} from "./session-tools.ts";

const output = z.strictObject({
  success: z.boolean(),
  status: z.union([z.int(), z.literal("approval_required")]).optional(),
  reviewId: z.uuid().optional(),
  url: z.string().optional(),
  file: z.string().optional(),
  bytes: z.int().optional(),
  snapshot: z.string().optional(),
  agentGrant: z
    .object({
      environment: z.enum(["sandbox", "production"]),
      maxMinutes: z.int().min(1).max(15),
      expiresAt: z.string(),
    })
    .optional(),
  automaticApproval: z
    .object({ environment: z.enum(["sandbox", "production"]), expiresAt: z.string() })
    .optional(),
  data: z.unknown().optional(),
  pages: z.unknown().optional(),
  created: z.unknown().optional(),
});
export function createServer(reviews = new Reviews(), transport: "stdio" | "http" = "stdio") {
  const sessions = transport === "stdio";
  const server = new McpServer(
    { name: "robom-mcp", version: VERSION },
    {
      capabilities: sessions ? { tools: {}, prompts: {} } : { tools: {} },
      instructions: sessions
        ? guidance
        : `${guidance.split("## Dangerous Mode")[0]}\nHTTP bağlantısında Dangerous Mode kullanılamaz. Her çağrı ayrı onay gerektirir.`,
      logger: {},
    },
  );
  if (sessions) registerDangerousPrompt(server);
  for (const t of sessions ? [...tools, ...sessionTools] : tools) {
    const local = !("operation" in t);
    const read = !local && t.operation === "read";
    const defaultWarning =
      "Normal modda her işlem için ayrı onay gerekir. Yerel bağlantıyı kullanıcıya gösterin ve kendiniz açmayın.";
    server.registerTool(
      t.name,
      {
        title: t.title,
        description: local
          ? t.description
          : [
              t.description,
              "advancedOnly" in t && t.advancedOnly ? "Gelişmiş modül gerektirir." : "",
              defaultWarning,
              sessions ? dangerWarning : "",
            ]
              .filter(Boolean)
              .join(" "),
        inputSchema: t.schema.extend({
          reviewId: z
            .uuid()
            .optional()
            .describe("Yalnızca kullanıcı onayı sonrasında aynı işlemi sürdürmek için"),
        }),
        outputSchema: output,
        annotations: {
          readOnlyHint: read && !t.name.endsWith(".pdf"),
          destructiveHint: !read,
          idempotentHint: t.name === stopName || (read && !t.name.endsWith(".pdf")),
          openWorldHint: !local,
        },
      },
      async ({ reviewId, ...args }, ctx) => {
        try {
          const req = ctx.mcpReq;
          const state = req.requestState<unknown>();
          if (
            state !== undefined &&
            (typeof state !== "string" || (reviewId !== undefined && state !== reviewId))
          )
            throw new Failure("Geçersiz onay kimliği.");
          const ticket = z
            .uuid()
            .optional()
            .parse(state ?? reviewId);
          if (req.inputResponses || req.droppedInputResponseKeys?.length) {
            if (!ticket || !state) throw new Failure("Geçersiz onay yanıtı.");
            const action = (req.inputResponses?.approval as { action?: string } | undefined)?.action;
            if (action !== "accept" || req.droppedInputResponseKeys?.length) {
              reviews.cancel(ticket);
              throw new Failure("Onay isteği iptal edildi.");
            }
          }
          req.signal.throwIfAborted();
          const automaticApproval =
            sessions && !local && !ticket ? reviews.dangerousStatus() : undefined;
          const result = await reviews.call(t.name, args, ticket);
          if (
            "reviewId" in result &&
            typeof result.reviewId === "string" &&
            typeof result.url === "string"
          ) {
            if (req.signal.aborted) {
              reviews.cancel(result.reviewId);
              throw new Failure("Onay isteği iptal edildi.");
            }
            const message =
              t.name === startName
                ? `Dangerous Mode · ${dangerWarning} Etkinleştirmek için tarayıcıda inceleyin.`
                : "İşlemi tarayıcıda inceleyin";
            const link = { url: result.url, message };
            const envelope = req.envelope as Record<string, ClientCapabilities> | undefined;
            if (!ticket && envelope?.[CLIENT_CAPABILITIES_META_KEY]?.elicitation?.url) {
              return inputRequired({
                requestState: result.reviewId,
                inputRequests: { approval: inputRequired.elicitUrl(link) },
              });
            }
            const waiting = output.parse({
              status: "approval_required",
              success: false,
              reviewId: result.reviewId,
              url: result.url,
            });
            return {
              structuredContent: waiting,
              content: [
                {
                  type: "text" as const,
                  text: `${message} · ${result.url}\nBu bağlantıyı yalnızca kullanıcı açmalıdır. Kararından sonra aynı aracı aynı parametrelerle çağırın. Ek parametre olarak reviewId=${result.reviewId} kullanın.`,
                },
              ],
            };
          }
          const data = output.parse(automaticApproval ? { ...result, automaticApproval } : result);
          const warning = data.agentGrant
            ? "Tek kullanımlık ajan izni var. Dangerous Mode kapalı. Yalnızca kullanıcı açıkça isterse başlat.\n"
            : t.name === startName && data.success
              ? `Dangerous Mode başladı. ${dangerWarning}\n`
              : automaticApproval
                ? `Dangerous Mode · Otomatik onay · ${automaticApproval.environment} · Bitiş ${automaticApproval.expiresAt}\n`
                : "";
          return {
            content: [{ type: "text" as const, text: warning + JSON.stringify(data) }],
            structuredContent: data,
          };
        } catch (e) {
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: e instanceof Failure ? e.message : "Sonuç geçersiz veya istek kesildi.",
              },
            ],
          };
        }
      },
    );
  }
  return server;
}

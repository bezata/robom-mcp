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
  closeName,
  dangerWarning,
  openName,
  registerDangerousPrompt,
  sessionTools,
  sharedWarning,
  startName,
  statusName,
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
    .object({
      mode: z.literal("shared").optional(),
      environment: z.enum(["sandbox", "production"]),
      expiresAt: z.string(),
    })
    .optional(),
  data: z.unknown().optional(),
  pages: z.unknown().optional(),
  created: z.unknown().optional(),
});
export function createServer(reviews = new Reviews(), transport: "stdio" | "http" = "stdio") {
  const sessions = transport === "stdio";
  // Some clients advertise URL elicitation but decline it without displaying the link.
  // Only the delivery method is configurable. The browser still decides each request.
  const nativeDelivery = process.env.ROBOM_APPROVAL_DELIVERY === "native";
  const server = new McpServer(
    { name: "robom-mcp", version: VERSION },
    {
      capabilities: sessions ? { tools: {}, prompts: {} } : { tools: {} },
      instructions: sessions
        ? guidance
        : `${guidance.split("## Shared session")[0]}\nHTTP bağlantısında Dangerous Mode kullanılamaz. Her çağrı ayrı onay gerektirir.`,
      logger: {},
    },
  );
  if (sessions) registerDangerousPrompt(server);
  for (const t of sessions ? [...tools, ...sessionTools] : tools) {
    const local = !("operation" in t);
    const read = local ? t.name === statusName : t.operation === "read";
    const defaultWarning =
      "Normal modda işlemleri sırayla yapın. Her işlem için dönen onay bağlantısını hemen kullanıcıya gösterin ve kendiniz açmayın.";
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
              sessions ? sharedWarning : "",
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
          idempotentHint:
            t.name === closeName || t.name === stopName || (read && !t.name.endsWith(".pdf")),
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
              if (req.droppedInputResponseKeys?.length)
                throw new Failure("İstemcinin onay yanıtı geçersiz. İstek iptal edildi.");
              if (action === "decline") throw new Failure("İstemci onay bağlantısı isteğini reddetti.");
              throw new Failure("İstemcideki onay isteği iptal edildi.");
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
                : t.name === openName
                  ? sharedWarning
                  : result.offerShared
                    ? "Tarayıcıda bir kez onaylayabilir veya bu işlemle birlikte 24 saatlik ortak oturum açabilirsiniz. " +
                      sharedWarning
                    : "İşlemi tarayıcıda inceleyin";
            const link = { url: result.url, message };
            const envelope = req.envelope as Record<string, ClientCapabilities> | undefined;
            if (
              nativeDelivery &&
              !ticket &&
              envelope?.[CLIENT_CAPABILITIES_META_KEY]?.elicitation?.url
            ) {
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
                  text: `${message} · ${t.title}\n${result.url}\nBağlantıyı hemen kullanıcıya iletin. Yalnızca kullanıcı aynı bilgisayarda açmalıdır. Karar süresi en fazla 2 dakika. Karardan sonra aynı aracı aynı parametrelerle ve ek olarak reviewId=${result.reviewId} ile çağırın. Sonuç gelmeden başka işlem başlatmayın.`,
                },
              ],
            };
          }
          const data = output.parse(automaticApproval ? { ...result, automaticApproval } : result);
          const warning = data.agentGrant
            ? "Tek kullanımlık ajan izni var. Dangerous Mode kapalı. Yalnızca kullanıcı açıkça isterse başlat.\n"
            : t.name === startName && data.success
              ? `Dangerous Mode başladı. ${dangerWarning}\n`
              : data.automaticApproval?.mode === "shared"
                ? `Ortak oturum · Otomatik onay · ${data.automaticApproval.environment} · Bitiş ${data.automaticApproval.expiresAt}\n`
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

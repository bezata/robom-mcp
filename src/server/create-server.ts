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
  success: z.boolean().describe("İşlem başarıyla tamamlandıysa true. Onay beklerken false."),
  status: z.union([z.int(), z.literal("approval_required")]).optional(),
  reviewId: z
    .uuid()
    .optional()
    .describe("Karardan sonra aynı çağrıyı sürdürmek için tek kullanımlık kimlik."),
  url: z.string().optional().describe("Yalnızca kullanıcının açacağı yerel onay bağlantısı."),
  file: z.string().optional().describe("Kaydedilen PDF dosyasının yerel yolu."),
  bytes: z.int().optional(),
  snapshot: z
    .string()
    .optional()
    .describe("sales.issue için iki dakika geçerli taslak önizleme kimliği."),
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
    const noReview = t.name === statusName || t.name === stopName || t.name === closeName;
    // Status consumes any single-use agent grant. A PDF download creates a new file.
    const read = !local && t.operation === "read";
    const readOnly = read && !t.name.endsWith(".pdf");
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
        inputSchema: noReview
          ? t.schema
          : t.schema.extend({
              reviewId: z
                .uuid()
                .optional()
                .describe(
                  "İlk çağrıda gönderme. Kullanıcının kararından sonra aynı parametrelere dönen reviewId değerini ekle.",
                ),
            }),
        outputSchema: output,
        annotations: {
          readOnlyHint: readOnly,
          destructiveHint: !read,
          idempotentHint: noReview || readOnly,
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
                text:
                  e instanceof Failure
                    ? e.message
                    : "Sonuç doğrulanamadı. İsteği yinelemeden önce Robom panelinde kaydı kontrol edin.",
              },
            ],
          };
        }
      },
    );
  }
  return server;
}

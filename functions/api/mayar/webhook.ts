import {
  constantTimeEqual,
  getMayarPlan,
  inspectMayarWebhookEvent,
  recordMayarWebhookPayload,
  resolvePlanFromAmountAndHint,
  resolveSupabaseApiKey,
  updateSupabaseUserStatusOnPurchase,
  type SupabaseActivationEnv,
} from "../../../shared/mayar";
import {
  handleFamilyMasterPurchaseOrActivation,
  type AdminEnv,
} from "../../../shared/admin";
import { clearFamilyRevocationMarker } from "../../../shared/familyPack";

interface WebhookEnv extends SupabaseActivationEnv {
  MAYAR_WEBHOOK_TOKEN?: string;
}

interface WebhookContext {
  request: Request;
  env: WebhookEnv;
  waitUntil?: (promise: Promise<unknown>) => void;
}

const WEBHOOK_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Mayar-Token, X-Callback-Token, X-Mayar-Signature, X-Webhook-Token",
};

function jsonRes(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...WEBHOOK_CORS_HEADERS,
    },
  });
}

function extractIncomingToken(request: Request): string {
  const reqUrl = new URL(request.url);
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";

  return (
    request.headers.get("x-mayar-token")?.trim() ||
    request.headers.get("x-callback-token")?.trim() ||
    request.headers.get("x-mayar-signature")?.trim() ||
    request.headers.get("x-webhook-token")?.trim() ||
    bearer ||
    reqUrl.searchParams.get("token")?.trim() ||
    ""
  );
}

async function parseSafeWebhookPayload(
  request: Request
): Promise<{ ok: true; payload: unknown; isEmpty: boolean } | { ok: false; error: string }> {
  let rawText = "";
  try {
    rawText = await request.text();
  } catch (err) {
    console.error("[Mayar Webhook] Failed to read request body:", err);
    return { ok: false, error: "Failed to read request body." };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: true, payload: {}, isEmpty: true };
  }

  const contentType = (request.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(trimmed);
    const formObj: Record<string, string> = {};
    params.forEach((value, key) => {
      formObj[key] = value;
    });
    return { ok: true, payload: formObj, isEmpty: false };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    return { ok: true, payload: parsed, isEmpty: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Malformed JSON";
    console.error("[Mayar Webhook] Invalid JSON payload:", msg);
    return { ok: false, error: "Invalid JSON webhook payload." };
  }
}

export async function onRequest(context: WebhookContext): Promise<Response> {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: WEBHOOK_CORS_HEADERS,
    });
  }

  if (method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...WEBHOOK_CORS_HEADERS,
      },
    });
  }

  if (method === "GET") {
    return jsonRes(200, {
      ok: true,
      received: true,
      status: "ready",
      message: "Mayar webhook endpoint is active",
      path: "/api/mayar/webhook",
      timestamp: new Date().toISOString(),
    });
  }

  if (method !== "POST") {
    return jsonRes(200, {
      ok: true,
      received: true,
      message: "webhook received",
      method,
    });
  }

  const parsedResult = await parseSafeWebhookPayload(request);
  if (!parsedResult.ok) {
    return jsonRes(400, {
      ok: false,
      error: parsedResult.error,
    });
  }

  const payload = parsedResult.payload;
  const inspection = inspectMayarWebhookEvent(payload);

  // 1. Verifikasi Webhook Token Mayar (MAYAR_WEBHOOK_TOKEN)
  const configuredToken = (env.MAYAR_WEBHOOK_TOKEN || "").trim();
  const incomingToken = extractIncomingToken(request);
  const tokenMatches = configuredToken
    ? Boolean(incomingToken && constantTimeEqual(incomingToken, configuredToken))
    : true;

  // Izinkan test ping awal dari Mayar meski belum membawa data transaksi penuh,
  // namun tolak transaksi live jika token tidak cocok saat MAYAR_WEBHOOK_TOKEN aktif.
  if (configuredToken && !tokenMatches && !inspection.isTestEvent && inspection.hasTransactionData) {
    console.warn("[Mayar Webhook] Rejected unauthenticated live transaction payload.");
    return jsonRes(401, {
      ok: false,
      error: "Unauthorized webhook token.",
    });
  }

  const isVerifiedTransaction = tokenMatches && !inspection.isTestEvent;
  const recorded = isVerifiedTransaction ? recordMayarWebhookPayload(payload) : null;
  const shouldActivatePurchase = isVerifiedTransaction && inspection.isPurchaseSuccess;

  if (shouldActivatePurchase) {
    const resolvedPlanId =
      recorded?.planId ||
      resolvePlanFromAmountAndHint(inspection.amount, inspection.productHint);
    const resolvedPlan = getMayarPlan(resolvedPlanId);
    const paidCustomerEmail = (recorded?.customerEmail || inspection.customerEmail || "")
      .trim()
      .toLowerCase();

    const automationTasks = Promise.allSettled([
      updateSupabaseUserStatusOnPurchase({
        env,
        inspection,
        recordedPayment: recorded,
      }).catch((err) => {
        console.error("[Mayar Webhook] Supabase activation error:", err);
      }),
      (async () => {
        if (!paidCustomerEmail) return;
        try {
          if (resolvedPlan.id === "family_30_days") {
            const nowMs = Date.now();
            const paidAtMs =
              recorded?.paidAt && recorded.paidAt <= nowMs ? recorded.paidAt : nowMs;
            const expiresAtMs =
              recorded?.expiresAt && recorded.expiresAt > nowMs
                ? recorded.expiresAt
                : paidAtMs + resolvedPlan.durationDays * 24 * 60 * 60 * 1000;
            await handleFamilyMasterPurchaseOrActivation({
              env: env as AdminEnv,
              email: paidCustomerEmail,
              name: recorded?.customerName || inspection.customerName || undefined,
              activatedAtMs: paidAtMs,
              expiresAtMs,
              resetReplacementQuota: true,
            });
          } else {
            await clearFamilyRevocationMarker({ env, email: paidCustomerEmail });
          }
        } catch (famErr) {
          console.error("[Mayar Webhook] Family Pack activation error:", famErr);
        }
      })(),
    ]);

    if (typeof context.waitUntil === "function") {
      context.waitUntil(automationTasks);
    }
  }

  return jsonRes(200, {
    ok: true,
    received: true,
    message: "webhook received",
    mode: inspection.isTestEvent || parsedResult.isEmpty ? "test" : "event",
    event: inspection.eventType,
    purchaseSuccess: shouldActivatePurchase,
    tokenVerified: tokenMatches,
    recorded: Boolean(recorded),
    planId: recorded?.planId || null,
    integrationsConfigured: {
      supabase: Boolean(env.SUPABASE_URL && resolveSupabaseApiKey(env)),
    },
  });
}

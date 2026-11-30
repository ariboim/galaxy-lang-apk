import {
  constantTimeEqual,
  forwardMayarWebhookEvent,
  inspectMayarWebhookEvent,
  recordMayarWebhookPayload,
  sendFonnteWhatsAppConfirmation,
  updateSupabaseUserStatusOnPurchase,
  type DownstreamWebhookEnv,
  type FonnteWebhookEnv,
  type SupabaseActivationEnv,
} from "../../../shared/mayar";

interface WebhookEnv
  extends DownstreamWebhookEnv,
    SupabaseActivationEnv,
    FonnteWebhookEnv {
  MAYAR_WEBHOOK_TOKEN?: string;
  MAYAR_WEBHOOK_SECRET?: string;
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

  // 1. Verifikasi Webhook Token Mayar dari Cloudflare Environment Variable: MAYAR_WEBHOOK_TOKEN
  const configuredToken = (
    env.MAYAR_WEBHOOK_TOKEN ||
    env.MAYAR_WEBHOOK_SECRET ||
    ""
  ).trim();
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

  const backgroundTasks: Promise<unknown>[] = [
    forwardMayarWebhookEvent({
      env,
      inspection,
      recordedPayment: recorded,
      tokenVerified: tokenMatches,
      rawPayload: payload,
    }),
  ];

  if (shouldActivatePurchase) {
    // 2. Update status user di database Supabase menjadi 'active' / 'premium'
    //    Menggunakan env.SUPABASE_URL dan env.SUPABASE_SERVICE_ROLE_KEY
    backgroundTasks.push(
      updateSupabaseUserStatusOnPurchase({
        env,
        inspection,
        recordedPayment: recorded,
      })
    );

    // 3. Kirim pesan WhatsApp ucapan terima kasih & konfirmasi akses via API Fonnte
    //    Menggunakan env.FONNTE_TOKEN
    backgroundTasks.push(
      sendFonnteWhatsAppConfirmation({
        env,
        inspection,
        recordedPayment: recorded,
      })
    );
  }

  const combinedTask = Promise.allSettled(backgroundTasks).catch((err) => {
    console.error("[Mayar Webhook] Background automation error:", err);
  });

  if (typeof context.waitUntil === "function") {
    context.waitUntil(combinedTask);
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
      supabase: Boolean(env.SUPABASE_URL && (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_API_KEY)),
      fonnte: Boolean(env.FONNTE_TOKEN || env.FONNTE_API_KEY),
    },
  });
}

import firebaseConfig from "../../../firebase-applet-config.json";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "../../../shared/edgeAuthEmail";
import {
  findRecordedWebhookPayment,
  getMayarPlan,
  queryMayarApiForPaidTransaction,
  type MayarPlanId,
} from "../../../shared/mayar";

interface VerifyEnv {
  MAYAR_API_KEY?: string;
  MAYAR_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
}

interface VerifyContext {
  request: Request;
  env: VerifyEnv;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  request: Request
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...buildCorsHeaders(request),
    },
  });
}

export async function onRequest(context: VerifyContext): Promise<Response> {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed. Use POST." }, request);
  }

  const authHeader = request.headers.get("authorization") || "";
  const idToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!idToken) {
    return jsonResponse(401, { error: "Sesi login diperlukan untuk memverifikasi pembayaran." }, request);
  }

  const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
  let verifiedUser;
  try {
    verifiedUser = await verifyFirebaseIdTokenEdge(idToken, projectId);
  } catch (err) {
    return jsonResponse(
      401,
      {
        error:
          err instanceof Error
            ? `Token sesi tidak valid: ${err.message}`
            : "Token sesi tidak valid.",
      },
      request
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse(400, { error: "Body JSON tidak valid." }, request);
  }

  const languageCode =
    typeof body.languageCode === "string" && body.languageCode.trim()
      ? body.languageCode.trim().slice(0, 12)
      : "es";
  const languageName =
    typeof body.languageName === "string" && body.languageName.trim()
      ? body.languageName.trim().slice(0, 60)
      : "Spanish";
  const requestedPlan = getMayarPlan(
    typeof body.planId === "string" ? body.planId : "30_days"
  );
  const startedAt =
    typeof body.startedAt === "number" && Number.isFinite(body.startedAt)
      ? body.startedAt
      : undefined;
  const transactionId =
    typeof body.transactionId === "string" ? body.transactionId.trim().slice(0, 128) : undefined;
  const orderRef =
    typeof body.orderRef === "string" && body.orderRef.trim()
      ? body.orderRef.trim().slice(0, 100)
      : `SLG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  const webhookMatch = findRecordedWebhookPayment({
    email: verifiedUser.email,
    planId: requestedPlan.id as MayarPlanId,
    startedAt,
    transactionId,
  });

  const apiKey = (env.MAYAR_API_KEY || env.MAYAR_KEY || "").trim();
  const apiMatch =
    !webhookMatch && apiKey
      ? await queryMayarApiForPaidTransaction({
          apiKey,
          email: verifiedUser.email,
          planId: requestedPlan.id as MayarPlanId,
          startedAt,
          transactionId,
        })
      : null;

  const verifiedPayment = webhookMatch || apiMatch;
  if (!verifiedPayment) {
    return jsonResponse(
      200,
      {
        status: "pending",
        apiConfigured: Boolean(apiKey),
        message: apiKey
          ? "Pembayaran belum tercatat lunas di Mayar. Jika baru saja membayar, tunggu beberapa detik hingga sistem selesai memverifikasi."
          : "Menunggu konfirmasi otomatis dari Mayar (webhook / API key Mayar). Pastikan pembayaran selesai menggunakan email akun Superlingo Anda.",
      },
      request
    );
  }

  const activatedPlan = getMayarPlan(verifiedPayment.planId);
  const now = Date.now();
  const expiresAt = now + activatedPlan.durationDays * 24 * 60 * 60 * 1000;

  return jsonResponse(
    200,
    {
      status: "paid",
      verifiedVia: verifiedPayment.source,
      planId: activatedPlan.id,
      plan: activatedPlan.label,
      durationDays: activatedPlan.durationDays,
      priceIdr: activatedPlan.priceIdr,
      languageCode,
      languageName,
      paymentMethod: "Mayar",
      activatedAt: now,
      expiresAt,
      orderRef,
      mayarTransactionId: verifiedPayment.transactionId,
      mayarCustomerId: verifiedPayment.customerId,
    },
    request
  );
}

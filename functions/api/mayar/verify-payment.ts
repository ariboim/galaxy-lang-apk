import firebaseConfig from "../../../firebase-applet-config.json";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "../../../shared/edgeAuthEmail";
import {
  getMayarPlan,
  verifyMayarPaymentFast,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "../../../shared/mayar";

interface VerifyEnv extends SupabaseActivationEnv {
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

async function readSafeJsonBody(
  request: Request
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: string }> {
  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, error: "Gagal membaca isi permintaan." };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: true, data: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: "Payload JSON harus berupa objek." };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, error: "Body JSON tidak valid." };
  }
}

function sanitizeEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const clean = raw.trim().toLowerCase().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return "";
  return clean;
}

export async function onRequest(context: VerifyContext): Promise<Response> {
  const { request, env } = context;

  try {
    const method = request.method.toUpperCase();

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
    }

    if (method === "GET" || method === "HEAD") {
      const payload = {
        ok: true,
        status: "ready",
        message: "Mayar verify-payment endpoint is active. Gunakan POST untuk verifikasi transaksi.",
        path: "/api/mayar/verify-payment",
      };
      return method === "HEAD"
        ? new Response(null, {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
              ...buildCorsHeaders(request),
            },
          })
        : jsonResponse(200, payload, request);
    }

    if (method !== "POST") {
      return jsonResponse(
        405,
        { ok: false, status: "error", error: "Method not allowed. Gunakan POST." },
        request
      );
    }

    const parsedBody = await readSafeJsonBody(request);
    if (!parsedBody.ok) {
      return jsonResponse(
        400,
        { ok: false, status: "error", error: parsedBody.error },
        request
      );
    }

    const body = parsedBody.data;
    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";

    let verifiedAuthEmail = "";
    if (idToken) {
      const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
      try {
        const verifiedUser = await verifyFirebaseIdTokenEdge(idToken, projectId);
        verifiedAuthEmail = verifiedUser.email.trim().toLowerCase();
      } catch (err) {
        console.warn("[Mayar Verify Edge] Bearer token skipped:", err);
      }
    }

    const bodyEmail = sanitizeEmail(body.email);
    const targetEmail = verifiedAuthEmail || bodyEmail;

    const languageCode =
      typeof body.languageCode === "string" && body.languageCode.trim()
        ? body.languageCode.trim().slice(0, 12)
        : "es";
    const languageName =
      typeof body.languageName === "string" && body.languageName.trim()
        ? body.languageName.trim().slice(0, 60)
        : "Spanish";

    const rawPlanId =
      typeof body.planId === "string" && body.planId.trim() ? body.planId.trim() : undefined;
    const requestedPlanId = rawPlanId
      ? (getMayarPlan(rawPlanId).id as MayarPlanId)
      : undefined;

    const startedAt =
      typeof body.startedAt === "number" && Number.isFinite(body.startedAt)
        ? body.startedAt
        : undefined;
    const transactionId =
      typeof body.transactionId === "string" && body.transactionId.trim()
        ? body.transactionId.trim().slice(0, 128)
        : undefined;
    const orderRef =
      typeof body.orderRef === "string" && body.orderRef.trim()
        ? body.orderRef.trim().slice(0, 100)
        : `SLG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    if (!targetEmail && !transactionId) {
      return jsonResponse(
        200,
        {
          ok: true,
          status: "pending",
          needsEmail: true,
          message:
            "Masukkan email yang Anda gunakan saat membayar di Mayar atau ID transaksi untuk mengecek aktivasi paket.",
        },
        request
      );
    }

    const apiKey = (env.MAYAR_API_KEY || env.MAYAR_KEY || "").trim();
    const verifiedPayment = await verifyMayarPaymentFast({
      apiKey,
      env,
      email: targetEmail || undefined,
      planId: requestedPlanId,
      startedAt,
      transactionId,
      timeoutMs: 3800,
    });

    if (!verifiedPayment) {
      return jsonResponse(
        200,
        {
          ok: true,
          status: "pending",
          needsEmail: false,
          apiConfigured: Boolean(apiKey),
          supabaseConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
          message:
            apiKey || (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)
              ? "Pembayaran belum tercatat lunas di Mayar. Jika baru saja menyelesaikan pembayaran, tunggu beberapa detik lalu klik Periksa Lagi."
              : "Menunggu konfirmasi otomatis dari Mayar (MAYAR_API_KEY / webhook). Pastikan pembayaran dilakukan menggunakan email yang sama.",
        },
        request
      );
    }

    const activatedPlan = getMayarPlan(verifiedPayment.planId);
    const now = Date.now();
    const paidAt = verifiedPayment.paidAt && verifiedPayment.paidAt <= now ? verifiedPayment.paidAt : now;
    const expiresAt = paidAt + activatedPlan.durationDays * 24 * 60 * 60 * 1000;

    return jsonResponse(
      200,
      {
        ok: true,
        status: "paid",
        verifiedVia: verifiedPayment.source,
        customerEmail: verifiedPayment.customerEmail || targetEmail,
        customerName: verifiedPayment.customerName || "",
        planId: activatedPlan.id,
        plan: activatedPlan.label,
        durationDays: activatedPlan.durationDays,
        priceIdr: activatedPlan.priceIdr,
        languageCode,
        languageName,
        paymentMethod: "Mayar",
        activatedAt: paidAt,
        expiresAt,
        orderRef,
        mayarTransactionId: verifiedPayment.transactionId,
        mayarCustomerId: verifiedPayment.customerId,
      },
      request
    );
  } catch (err) {
    console.error("[Mayar Verify Edge] Unexpected error:", err);
    return jsonResponse(
      500,
      {
        ok: false,
        status: "error",
        error:
          err instanceof Error
            ? `Terjadi gangguan di server verifikasi: ${err.message}`
            : "Terjadi gangguan internal saat memverifikasi pembayaran Mayar.",
      },
      request
    );
  }
}

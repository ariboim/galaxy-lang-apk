import firebaseConfig from "../../../firebase-applet-config.json";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "../../../shared/edgeAuthEmail";
import {
  getFamilyPackStatusForUser,
  handleFamilyMasterPurchaseOrActivation,
  isUserBlockedInStore,
  type AdminEnv,
} from "../../../shared/admin";
import { clearFamilyRevocationMarker } from "../../../shared/familyPack";
import {
  activateVerifiedPaymentInSupabase,
  getMayarPlan,
  resolveSupabaseApiKey,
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
  waitUntil?: (promise: Promise<unknown>) => void;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  request: Request,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...buildCorsHeaders(request),
      ...extraHeaders,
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

    if (method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...buildCorsHeaders(request),
        },
      });
    }

    if (method !== "POST" && method !== "GET") {
      return jsonResponse(
        405,
        { ok: false, status: "error", error: `Method ${method} tidak diizinkan. Gunakan POST atau GET.` },
        request,
        { Allow: "GET, POST, HEAD, OPTIONS" }
      );
    }

    let body: Record<string, unknown> = {};
    const url = new URL(request.url);

    if (method === "POST") {
      const parsedBody = await readSafeJsonBody(request);
      if (!parsedBody.ok) {
        return jsonResponse(
          400,
          { ok: false, status: "error", error: parsedBody.error },
          request
        );
      }
      body = parsedBody.data;
    } else {
      const qEmail =
        url.searchParams.get("email") ||
        url.searchParams.get("customer_email") ||
        "";
      const qTxId =
        url.searchParams.get("transactionId") ||
        url.searchParams.get("transaction_id") ||
        url.searchParams.get("tx_id") ||
        url.searchParams.get("invoice_id") ||
        url.searchParams.get("payment_id") ||
        url.searchParams.get("id") ||
        "";
      const qOrderRef =
        url.searchParams.get("orderRef") ||
        url.searchParams.get("order_ref") ||
        url.searchParams.get("order_id") ||
        url.searchParams.get("ref") ||
        "";
      const qPlanId =
        url.searchParams.get("planId") ||
        url.searchParams.get("plan_id") ||
        url.searchParams.get("plan") ||
        "";
      const qLangCode =
        url.searchParams.get("languageCode") ||
        url.searchParams.get("language_code") ||
        "";
      const qLangName =
        url.searchParams.get("languageName") ||
        url.searchParams.get("language_name") ||
        "";
      const qStartedAt = Number(
        url.searchParams.get("startedAt") || url.searchParams.get("started_at") || 0
      );

      if (!qEmail.trim() && !qTxId.trim()) {
        return jsonResponse(
          200,
          {
            ok: true,
            status: "ready",
            message:
              "Mayar verify-payment endpoint is active. Gunakan POST JSON atau GET ?email=... untuk verifikasi transaksi.",
            path: "/api/mayar/verify-payment",
          },
          request
        );
      }

      body = {
        email: qEmail,
        transactionId: qTxId,
        orderRef: qOrderRef,
        planId: qPlanId,
        languageCode: qLangCode,
        languageName: qLangName,
        startedAt: Number.isFinite(qStartedAt) && qStartedAt > 0 ? qStartedAt : undefined,
      };
    }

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
    const targetEmail = bodyEmail || verifiedAuthEmail;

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

    if (targetEmail && (await isUserBlockedInStore(targetEmail, env as AdminEnv))) {
      return jsonResponse(
        403,
        {
          ok: false,
          status: "error",
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator",
        },
        request
      );
    }

    const apiKey = (env.MAYAR_API_KEY || env.MAYAR_KEY || "").trim();
    const hasSupabaseKey = Boolean(env.SUPABASE_URL && resolveSupabaseApiKey(env));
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
          supabaseConfigured: hasSupabaseKey,
          message:
            apiKey || hasSupabaseKey
              ? "Pembayaran belum tercatat lunas untuk email tersebut. Jika baru saja menyelesaikan pembayaran, tunggu beberapa detik lalu klik Periksa & Aktifkan Paket lagi."
              : "Konfigurasi MAYAR_API_KEY atau SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY belum aktif di Cloudflare.",
        },
        request
      );
    }

    let supabaseSynced = verifiedPayment.source === "supabase_db";
    if (!supabaseSynced && hasSupabaseKey) {
      const syncResult = await activateVerifiedPaymentInSupabase({
        env,
        verifiedPayment,
        fallbackEmail: targetEmail,
      });
      supabaseSynced = syncResult.ok;
    }

    const activatedPlan = getMayarPlan(verifiedPayment.planId);
    const now = Date.now();
    const paidAt = verifiedPayment.paidAt && verifiedPayment.paidAt <= now ? verifiedPayment.paidAt : now;
    const resolvedDurationDays = verifiedPayment.durationDays || activatedPlan.durationDays;
    const expiresAt =
      typeof verifiedPayment.expiresAt === "number" && verifiedPayment.expiresAt > now
        ? verifiedPayment.expiresAt
        : paidAt + resolvedDurationDays * 24 * 60 * 60 * 1000;

    const paidCustomerEmail = (verifiedPayment.customerEmail || targetEmail || "").trim().toLowerCase();
    let familyRole: "family_master" | "family_member" | undefined;
    let familyMasterEmail: string | undefined;
    let planLabel =
      verifiedPayment.source === "admin_manual"
        ? `Superlingo Premium (${resolvedDurationDays} Hari)`
        : activatedPlan.label;

    if (paidCustomerEmail) {
      try {
        if (activatedPlan.id === "family_30_days") {
          let isExistingMember = false;
          if (verifiedPayment.source === "supabase_db") {
            const currentFamily = await getFamilyPackStatusForUser({
              env: env as AdminEnv,
              email: paidCustomerEmail,
            });
            if (currentFamily.role === "family_member") {
              isExistingMember = true;
              familyRole = "family_member";
              familyMasterEmail = currentFamily.masterEmail;
              planLabel = "Family Pack (Family Member)";
            }
          }
          if (!isExistingMember) {
            await handleFamilyMasterPurchaseOrActivation({
              env: env as AdminEnv,
              email: paidCustomerEmail,
              name: verifiedPayment.customerName || undefined,
              activatedAtMs: paidAt,
              expiresAtMs: expiresAt,
              resetReplacementQuota: true,
            });
            familyRole = "family_master";
            planLabel = "Family Pack (Family Master · 30 Hari)";
          }
        } else {
          await clearFamilyRevocationMarker({ env, email: paidCustomerEmail });
        }
      } catch (famErr) {
        console.warn("[Mayar Verify Edge] Family Pack sync skipped:", famErr);
      }
    }

    return jsonResponse(
      200,
      {
        ok: true,
        status: "paid",
        verifiedVia: verifiedPayment.source,
        supabaseSynced,
        customerEmail: paidCustomerEmail,
        customerName: verifiedPayment.customerName || "",
        planId: activatedPlan.id,
        plan: planLabel,
        ...(familyRole ? { familyRole } : {}),
        ...(familyMasterEmail ? { familyMasterEmail } : {}),
        durationDays: resolvedDurationDays,
        priceIdr: activatedPlan.priceIdr,
        languageCode,
        languageName,
        paymentMethod: verifiedPayment.source === "admin_manual" ? "Admin / Mayar" : "Mayar",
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

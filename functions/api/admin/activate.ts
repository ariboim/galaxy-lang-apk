import {
  activateUserPremiumByAdmin,
  isValidAdminDuration,
  verifyAdminSessionToken,
  type AdminEnv,
} from "../../../shared/admin";
import {
  approveAffiliateCommissionForAdminActivation,
  type AdminActivationCommissionResult,
  type AffiliateEnv,
} from "../../../shared/affiliate";
import { buildCorsHeaders } from "../../../shared/edgeAuthEmail";

interface AdminActivateContext {
  request: Request;
  env: AdminEnv & AffiliateEnv;
}

function jsonRes(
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

export async function onRequest(context: AdminActivateContext): Promise<Response> {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }

  if (method !== "POST") {
    return jsonRes(
      405,
      { ok: false, error: `Method ${method} tidak diizinkan. Gunakan POST.` },
      request
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonRes(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const rawText = await request.text();
    const body = rawText.trim()
      ? (JSON.parse(rawText) as { email?: unknown; durationDays?: unknown; name?: unknown })
      : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const durationDays = Number(body.durationDays);
    const name = typeof body.name === "string" ? body.name.trim() : undefined;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonRes(400, { ok: false, error: "Format email pengguna tidak valid." }, request);
    }
    if (!isValidAdminDuration(durationDays)) {
      return jsonRes(
        400,
        { ok: false, error: "Durasi aktivasi harus 30, 60, 180, atau 365 hari." },
        request
      );
    }

    const activated = await activateUserPremiumByAdmin({
      env,
      email,
      durationDays,
      name,
    });

    let affiliateCommission: AdminActivationCommissionResult | null = null;
    try {
      affiliateCommission = await approveAffiliateCommissionForAdminActivation({
        env,
        buyerEmail: email,
        buyerName: activated.user.name || name,
        durationDays,
      });
    } catch (affErr) {
      console.warn("[AdminActivate] Non-blocking affiliate commission skipped:", affErr);
    }

    const expiryLabel = activated.user.expiresAt
      ? new Date(activated.user.expiresAt).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "-";

    return jsonRes(
      200,
      {
        ok: true,
        user: activated.user,
        extendedFromExisting: activated.extendedFromExisting,
        previousExpiresAt: activated.previousExpiresAt,
        storageMode: activated.storageMode,
        warning: activated.error,
        affiliateCommission: affiliateCommission
          ? {
              credited: affiliateCommission.credited,
              duplicatePrevented: affiliateCommission.duplicatePrevented,
              partnerCode: affiliateCommission.partnerCode,
              partnerName: affiliateCommission.partnerName,
              planId: affiliateCommission.planId,
              planLabel: affiliateCommission.planLabel,
              planPriceIdr: affiliateCommission.planPriceIdr,
              commissionRate: affiliateCommission.commissionRate,
              commissionIdr: affiliateCommission.commissionIdr,
            }
          : null,
        message: activated.extendedFromExisting
          ? `Masa aktif ${email} diperpanjang +${durationDays} hari dari tanggal kedaluwarsa sebelumnya (aktif hingga ${expiryLabel}).`
          : `Akun ${email} berhasil diaktifkan sebagai Premium Active selama ${durationDays} hari (hingga ${expiryLabel}).`,
      },
      request
    );
  } catch (err) {
    return jsonRes(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengaktifkan paket premium.",
      },
      request
    );
  }
}

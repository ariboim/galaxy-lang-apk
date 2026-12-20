import {
  activateUserPremiumByAdmin,
  isValidAdminDuration,
  resolveAdminActivationEmailByIdentifier,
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
      ? (JSON.parse(rawText) as {
          email?: unknown;
          whatsapp?: unknown;
          durationDays?: unknown;
          name?: unknown;
          planId?: unknown;
          promoCode?: unknown;
        })
      : {};
    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const rawWhatsapp = typeof body.whatsapp === "string" ? body.whatsapp.trim() : "";
    const resolvedTarget = await resolveAdminActivationEmailByIdentifier({
      env,
      email: rawEmail,
      whatsapp: rawWhatsapp,
    });
    const email = resolvedTarget?.email || "";
    const durationDays = Number(body.durationDays);
    const name =
      (typeof body.name === "string" ? body.name.trim() : "") ||
      resolvedTarget?.matchedUser?.name ||
      undefined;
    const planId = body.planId === "family_30_days" ? "family_30_days" : undefined;
    const promoCode =
      typeof body.promoCode === "string" && body.promoCode.trim()
        ? body.promoCode.trim()
        : undefined;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonRes(
        400,
        { ok: false, error: "Nomor WhatsApp (awalan 628) atau format email pengguna tidak valid." },
        request
      );
    }
    if (!isValidAdminDuration(durationDays)) {
      return jsonRes(
        400,
        { ok: false, error: "Durasi aktivasi harus 30, 60, 90, 180, atau 365 hari." },
        request
      );
    }

    const activated = await activateUserPremiumByAdmin({
      env,
      email,
      durationDays,
      name,
      planId,
    });

    let affiliateCommission: AdminActivationCommissionResult | null = null;
    try {
      affiliateCommission = await approveAffiliateCommissionForAdminActivation({
        env,
        buyerEmail: email,
        buyerName: activated.user.name || name,
        durationDays,
        planId,
        promoCode,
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

    const isFamilyMaster = planId === "family_30_days";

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
              partnerMemberNumber: affiliateCommission.partnerMemberNumber,
              partnerLayer: affiliateCommission.partnerLayer,
              planId: affiliateCommission.planId,
              planLabel: affiliateCommission.planLabel,
              planPriceIdr: affiliateCommission.planPriceIdr,
              commissionRate: affiliateCommission.commissionRate,
              commissionIdr: affiliateCommission.commissionIdr,
              ppValue: affiliateCommission.ppValue,
              isPromoBlast2027: affiliateCommission.isPromoBlast2027,
              ppDuplicateToUpline: affiliateCommission.ppDuplicateToUpline,
              uplineCommissionEligible: affiliateCommission.uplineCommissionEligible,
            }
          : null,
        message: isFamilyMaster
          ? activated.extendedFromExisting
            ? `Family Pack Master ${email} diperpanjang +${durationDays} hari (hingga ${expiryLabel}). Anggota aktif ikut diperpanjang.`
            : `Akun ${email} berhasil diaktifkan sebagai Family Master (6 Slot Akun) selama ${durationDays} hari (hingga ${expiryLabel}).`
          : activated.extendedFromExisting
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

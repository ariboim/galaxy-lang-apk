import firebaseConfig from "../firebase-applet-config.json";
import { verifyAdminSessionToken, type AdminEnv } from "./admin.ts";
import {
  confirmTeamLeaderBonusByAdmin,
  getAffiliateRecapForAdmin,
  getOwnAffiliateClosingsForPartner,
  markMonthlyPayrollPaidByAdmin,
  recordBuyerAffiliateAttributionInStore,
  registerAffiliatePartnerInStore,
  requestAffiliateWithdrawalInStore,
  resolveAffiliatePartnerPublicInfo,
  saveAffiliatePayoutSettingInStore,
  updateAffiliateWithdrawalStatusByAdmin,
  type AffiliateEnv,
  type AffiliatePayoutType,
  type AffiliateWithdrawalStatus,
  type TeamTierId,
} from "./affiliate.ts";
import { normalizeWithdrawalStatusInput } from "./teamLeader.ts";
import { extractWhatsAppFromInternalEmail, isValidWhatsApp628 } from "./whatsapp.ts";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "./edgeAuthEmail.ts";

export interface EdgeAffiliateContext {
  request: Request;
  env: AdminEnv & AffiliateEnv;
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
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
      ...buildCorsHeaders(request),
    },
  });
}

function handlePreflightOrMethod(
  request: Request,
  allowedMethods: string[]
): Response | null {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }
  if (!allowedMethods.includes(method)) {
    return jsonResponse(
      405,
      {
        ok: false,
        error: `Method ${method} tidak diizinkan. Gunakan ${allowedMethods.join(" atau ")}.`,
      },
      request
    );
  }
  return null;
}

async function parseJsonBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

async function resolveFirebaseCaller(
  request: Request,
  env: EdgeAffiliateContext["env"]
): Promise<{ uid: string; email: string; name?: string } | null> {
  const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !projectId) return null;
  try {
    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    if (!decoded.uid || !decoded.email) return null;
    return {
      uid: decoded.uid,
      email: decoded.email.trim().toLowerCase(),
      name: decoded.name,
    };
  } catch {
    return null;
  }
}

export async function handleAffiliateRegisterPartner(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const partnerCode = typeof body.partnerCode === "string" ? body.partnerCode : "";
    const partnerName =
      typeof body.partnerName === "string" && body.partnerName.trim()
        ? body.partnerName
        : caller.name;

    const referredByCode =
      typeof body.referredByCode === "string" ? body.referredByCode : undefined;
    const rawWa = typeof body.partnerWhatsapp === "string" ? body.partnerWhatsapp.trim() : "";
    const partnerWhatsapp = isValidWhatsApp628(rawWa)
      ? rawWa
      : extractWhatsAppFromInternalEmail(caller.email) || undefined;

    const result = await registerAffiliatePartnerInStore({
      env,
      partnerCode,
      partnerUid: caller.uid,
      partnerEmail: caller.email,
      partnerWhatsapp,
      partnerName,
      referredByCode,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        partner: result.partner,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mendaftarkan kode mitra.",
      },
      request
    );
  }
}

export async function handleAffiliateAttribute(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const partnerCode = typeof body.partnerCode === "string" ? body.partnerCode : "";
    const buyerName =
      typeof body.buyerName === "string" && body.buyerName.trim()
        ? body.buyerName
        : caller.name;

    const rawWa = typeof body.buyerWhatsapp === "string" ? body.buyerWhatsapp.trim() : "";
    const buyerWhatsapp = isValidWhatsApp628(rawWa)
      ? rawWa
      : extractWhatsAppFromInternalEmail(caller.email) || undefined;

    const result = await recordBuyerAffiliateAttributionInStore({
      env,
      buyerEmail: caller.email,
      buyerUid: caller.uid,
      buyerName,
      buyerWhatsapp,
      partnerCode,
      pendingPlanId: typeof body.pendingPlanId === "string" ? body.pendingPlanId : undefined,
      pendingOrderRef:
        typeof body.pendingOrderRef === "string" ? body.pendingOrderRef : undefined,
    });

    return jsonResponse(
      200,
      {
        ok: true,
        recorded: result.recorded,
        reason: result.reason,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mencatat atribusi afiliasi.",
      },
      request
    );
  }
}

export async function handleAffiliatePartnerInfo(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  try {
    const url = new URL(request.url);
    const codeParam = url.searchParams.get("code") || "";
    const caller = await resolveFirebaseCaller(request, env);
    const info = await resolveAffiliatePartnerPublicInfo({
      env,
      partnerCode: codeParam,
      buyerEmail: caller?.email || null,
    });

    return jsonResponse(
      200,
      {
        ok: true,
        found: Boolean(info?.found),
        partnerCode: info?.partnerCode || "",
        partnerName: info?.partnerName || "",
      },
      request
    );
  } catch {
    return jsonResponse(
      200,
      {
        ok: true,
        found: false,
        partnerCode: "",
        partnerName: "",
      },
      request
    );
  }
}

export async function handleAffiliateMyRecap(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const result = await getOwnAffiliateClosingsForPartner({
      env,
      uid: caller.uid,
      email: caller.email,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        partnerCode: result.partnerCode,
        partnerSequence: result.partnerSequence,
        partnerMemberNumber: result.partnerMemberNumber,
        partnerLayer: result.partnerLayer,
        layerLabel: result.layerLabel,
        referredByCode: result.referredByCode,
        rootLeaderId: result.rootLeaderId,
        rootLeaderCode: result.rootLeaderCode,
        rootLeaderName: result.rootLeaderName,
        partnerName: result.partnerName,
        partnerRegisteredAtMs: result.partnerRegisteredAtMs,
        activePeriod: result.activePeriod,
        closings: result.closings,
        activePeriodClosings: result.activePeriodClosings,
        lifetimeEffectiveCommissionIdr: result.lifetimeEffectiveCommissionIdr,
        payoutSetting: result.payoutSetting,
        withdrawals: result.withdrawals,
        teamLeader: result.teamLeader,
        monthlyHistory: result.monthlyHistory,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap komisi mitra.",
      },
      request
    );
  }
}

export async function handleAffiliatePayoutSettings(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const payoutType: AffiliatePayoutType = body.payoutType === "ewallet" ? "ewallet" : "bank";
    const result = await saveAffiliatePayoutSettingInStore({
      env,
      uid: caller.uid,
      email: caller.email,
      partnerCode: typeof body.partnerCode === "string" ? body.partnerCode : undefined,
      payoutType,
      providerName: typeof body.providerName === "string" ? body.providerName : "",
      accountNumber: typeof body.accountNumber === "string" ? body.accountNumber : "",
      accountHolderName: typeof body.accountHolderName === "string" ? body.accountHolderName : "",
    });
    return jsonResponse(
      200,
      {
        ok: true,
        payoutSetting: result.payoutSetting,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan data rekening / e-wallet mitra.",
      },
      request
    );
  }
}

export async function handleAffiliateWithdrawals(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const result = await requestAffiliateWithdrawalInStore({
      env,
      uid: caller.uid,
      email: caller.email,
      partnerName:
        typeof body.partnerName === "string" && body.partnerName.trim()
          ? body.partnerName
          : caller.name,
      partnerCode: typeof body.partnerCode === "string" ? body.partnerCode : undefined,
      amountIdr: typeof body.amountIdr === "number" ? body.amountIdr : Number(body.amountIdr),
      withdrawalId: typeof body.withdrawalId === "string" ? body.withdrawalId : undefined,
      note: typeof body.note === "string" ? body.note : undefined,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        withdrawal: result.withdrawal,
        availableBalanceIdr: result.availableBalanceIdr,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengajukan penarikan komisi.",
      },
      request
    );
  }
}

export async function handleAdminAffiliateWithdrawalStatus(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const body = await parseJsonBody(request);
    const status: AffiliateWithdrawalStatus = normalizeWithdrawalStatusInput(body.status);
    const result = await updateAffiliateWithdrawalStatusByAdmin({
      env,
      withdrawalId: typeof body.withdrawalId === "string" ? body.withdrawalId : "",
      status,
      adminNote: typeof body.adminNote === "string" ? body.adminNote : undefined,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        withdrawal: result.withdrawal,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status penarikan komisi.",
      },
      request
    );
  }
}

export async function handleAdminAffiliateRecap(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const recap = await getAffiliateRecapForAdmin(env);
    return jsonResponse(
      200,
      {
        ok: true,
        ...recap,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap afiliasi mitra.",
      },
      request
    );
  }
}

export async function handleAdminAffiliateTeamBonusConfirm(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const body = await parseJsonBody(request);
    const result = await confirmTeamLeaderBonusByAdmin({
      env,
      leaderPartnerCode: typeof body.leaderPartnerCode === "string" ? body.leaderPartnerCode : "",
      tierId: body.tierId as TeamTierId,
      periodKey: typeof body.periodKey === "string" ? body.periodKey : undefined,
      confirmedBy: adminSession.username || "Admin",
      note: typeof body.note === "string" ? body.note : undefined,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        confirmation: result.confirmation,
        teamLeader: result.teamLeader,
        periodKey: result.periodKey,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengonfirmasi bonus target tim.",
      },
      request
    );
  }
}

export async function handleAdminAffiliatePayrollStatus(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const body = await parseJsonBody(request);
    const result = await markMonthlyPayrollPaidByAdmin({
      env,
      periodKey: typeof body.periodKey === "string" ? body.periodKey : "",
      partnerCode: typeof body.partnerCode === "string" ? body.partnerCode : "",
      paid: Boolean(body.paid),
      paidBy: adminSession.username || "Admin",
      note: typeof body.note === "string" ? body.note : undefined,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        mark: result.mark,
        record: result.record,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status penggajian bulanan.",
      },
      request
    );
  }
}

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getMayarPlan, type MayarPlanId } from "../../shared/mayar";
import type {
  AffiliatePayoutSettingRecord,
  AffiliateWithdrawalRecord,
  MonthlyPerformancePeriodInfo,
  OwnPartnerClosingPublicItem,
  PartnerMonthlyHistoryItem,
  TeamLeaderSummaryPayload,
} from "../../shared/affiliate";
import { getWibMonthKey, isTimestampInWibMonth } from "../../shared/teamLeader";
import { extractWhatsAppFromInternalEmail } from "../../shared/whatsapp";
import { buildApiUrl } from "../lib/api";
import { auth, db, handleFirestoreError, OperationType } from "../lib/firebase";
import type {
  AffiliateCodeEntryDoc,
  AffiliateCommissionSummary,
  AffiliateDashboardData,
  AffiliatePayoutSettingDoc,
  AffiliatePayoutType,
  AffiliateProfileDoc,
  AffiliateReferralDoc,
  AffiliateWithdrawalDoc,
} from "../types/affiliate";
import {
  AFFILIATE_COMMISSION_RATE,
  buildPartnerCodeBase,
  captureReferralFromUrl,
  formatBuyerMaskedLabel,
  formatPartnerFallbackName,
  isValidPartnerCodeSlug,
  readCapturedReferral,
  readCapturedReferralInfo,
  sanitizePartnerCodeCandidate,
  saveCapturedReferral,
  saveCapturedReferralName,
} from "../utils/affiliateReferral";

const ALLOWED_PLAN_PRICES = new Set<number>([
  1000, 150000, 280000, 300000, 350000, 600000, 1500000,
]);

function resolveAffiliatePlanPricing(params: {
  planId?: string | null;
  durationDays?: number;
}): {
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionIdr: number;
} {
  let resolvedPlanId: MayarPlanId = "30_days";
  if (
    params.planId === "30_days" ||
    params.planId === "60_days" ||
    params.planId === "90_days" ||
    params.planId === "180_days" ||
    params.planId === "365_days" ||
    params.planId === "family_30_days" ||
    params.planId === "test_1_day"
  ) {
    resolvedPlanId = params.planId;
  } else if (typeof params.durationDays === "number" && Number.isFinite(params.durationDays)) {
    const days = Math.round(params.durationDays);
    if (days >= 365) resolvedPlanId = "365_days";
    else if (days >= 180) resolvedPlanId = "180_days";
    else if (days >= 90) resolvedPlanId = "90_days";
    else if (days >= 60) resolvedPlanId = "60_days";
    else if (days === 1) resolvedPlanId = "test_1_day";
    else resolvedPlanId = "30_days";
  }

  const plan = getMayarPlan(resolvedPlanId);
  const planPriceIdr = ALLOWED_PLAN_PRICES.has(plan.priceIdr) ? plan.priceIdr : 150000;
  const commissionIdr = Math.round((planPriceIdr * AFFILIATE_COMMISSION_RATE) / 100);

  return {
    planId: plan.id,
    planLabel: plan.label.slice(0, 80),
    planPriceIdr,
    commissionIdr,
  };
}

function getReferralSortTimestamp(item: AffiliateReferralDoc): number {
  if (typeof item.approvedAtMs === "number" && item.approvedAtMs > 0) {
    return item.approvedAtMs;
  }
  const ts = item.updatedAt as { toMillis?: () => number; seconds?: number } | undefined;
  if (ts && typeof ts.toMillis === "function") {
    return ts.toMillis();
  }
  if (ts && typeof ts.seconds === "number") {
    return ts.seconds * 1000;
  }
  return 0;
}

export function summarizeAffiliateReferrals(
  referrals: AffiliateReferralDoc[] | null | undefined,
  withdrawals: AffiliateWithdrawalDoc[] | null | undefined = [],
  options?: {
    lifetimeEffectiveCommissionIdr?: number;
    omsetAllTeamIdr?: number;
    personalPp?: number;
    duplicatedPp?: number;
    totalPp?: number;
  }
): AffiliateCommissionSummary {
  const emptySummary: AffiliateCommissionSummary = {
    totalClosings: 0,
    approvedClosings: 0,
    pendingClosings: 0,
    totalApprovedCommissionIdr: 0,
    totalPendingCommissionIdr: 0,
    totalVolumeIdr: 0,
    omsetAllTeamIdr: 0,
    effectiveCommissionIdr: 0,
    personalPp: 0,
    duplicatedPp: 0,
    totalPp: 0,
    totalWithdrawnOrPendingIdr: 0,
    availableCommissionIdr: 0,
  };

  try {
    const safeReferrals = Array.isArray(referrals) ? referrals : [];
    const safeWithdrawals = Array.isArray(withdrawals) ? withdrawals : [];

    let approvedClosings = 0;
    let pendingClosings = 0;
    let totalApprovedCommissionIdr = 0;
    let totalPendingCommissionIdr = 0;
    let totalVolumeIdr = 0;
    let personalPp = 0;

    for (const item of safeReferrals) {
      if (!item || typeof item !== "object") continue;
      const rawPrice = Number(item.planPriceIdr);
      const price = Number.isFinite(rawPrice) ? Math.max(0, Math.round(rawPrice)) : 0;
      const rawComm = Number(item.commissionIdr);
      const fallbackComm = Math.round((price * AFFILIATE_COMMISSION_RATE) / 100);
      const commission = Number.isFinite(rawComm) && rawComm >= 0 ? Math.round(rawComm) : fallbackComm;
      const ppVal =
        typeof item.ppValue === "number" && Number.isFinite(item.ppValue) && item.ppValue > 0
          ? item.ppValue
          : 1;
      if (item.status === "approved") {
        approvedClosings += 1;
        totalApprovedCommissionIdr += commission;
        totalVolumeIdr += price;
        personalPp += ppVal;
      } else if (item.status === "pending") {
        pendingClosings += 1;
        totalPendingCommissionIdr += commission;
      }
    }

    let totalWithdrawnOrPendingIdr = 0;
    for (const wd of safeWithdrawals) {
      if (!wd || typeof wd !== "object") continue;
      if (wd.status !== "rejected") {
        const amt = Number(wd.amountIdr);
        totalWithdrawnOrPendingIdr += Number.isFinite(amt) ? Math.max(0, Math.round(amt)) : 0;
      }
    }

    const effectiveLifetimeComm =
      typeof options?.lifetimeEffectiveCommissionIdr === "number" &&
      Number.isFinite(options.lifetimeEffectiveCommissionIdr)
        ? Math.max(0, Math.round(options.lifetimeEffectiveCommissionIdr))
        : totalApprovedCommissionIdr;

    const availableCommissionIdr = Math.max(
      0,
      effectiveLifetimeComm - totalWithdrawnOrPendingIdr
    );

    const roundedPersonalPp =
      typeof options?.personalPp === "number"
        ? Math.round(options.personalPp * 100) / 100
        : Math.round(personalPp * 100) / 100;
    const roundedDupPp =
      typeof options?.duplicatedPp === "number"
        ? Math.round(options.duplicatedPp * 100) / 100
        : 0;
    const roundedTotalPp =
      typeof options?.totalPp === "number"
        ? Math.round(options.totalPp * 100) / 100
        : Math.round((roundedPersonalPp + roundedDupPp) * 100) / 100;

    return {
      totalClosings: approvedClosings + pendingClosings,
      approvedClosings,
      pendingClosings,
      totalApprovedCommissionIdr: effectiveLifetimeComm,
      totalPendingCommissionIdr,
      totalVolumeIdr,
      omsetAllTeamIdr:
        typeof options?.omsetAllTeamIdr === "number"
          ? Math.max(0, Math.round(options.omsetAllTeamIdr))
          : totalVolumeIdr,
      effectiveCommissionIdr: effectiveLifetimeComm,
      personalPp: roundedPersonalPp,
      duplicatedPp: roundedDupPp,
      totalPp: roundedTotalPp,
      totalWithdrawnOrPendingIdr,
      availableCommissionIdr,
    };
  } catch {
    return emptySummary;
  }
}

export function filterAffiliateReferralsByPeriod(
  referrals: AffiliateReferralDoc[] | null | undefined,
  periodKey?: string
): AffiliateReferralDoc[] {
  try {
    const safeReferrals = Array.isArray(referrals) ? referrals : [];
    const targetKey = periodKey || getWibMonthKey(Date.now());
    return safeReferrals.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const ts = getReferralSortTimestamp(item);
      return ts > 0 && isTimestampInWibMonth(ts, targetKey);
    });
  } catch {
    return [];
  }
}

export async function fetchOwnAffiliateProfile(
  uid: string
): Promise<AffiliateProfileDoc | null> {
  if (!uid) return null;
  const path = `affiliates/${uid}`;
  try {
    const snap = await getDoc(doc(db, "affiliates", uid));
    if (!snap.exists()) return null;
    return snap.data() as AffiliateProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncPartnerToBackend(params: {
  partnerCode: string;
  displayName?: string | null;
}): Promise<{
  partnerSequence?: number | null;
  partnerMemberNumber?: string | null;
  partnerLayer?: 1 | 2 | 3 | null;
  referredByCode?: string | null;
  rootLeaderId?: string | null;
  rootLeaderCode?: string | null;
  rootLeaderName?: string | null;
  createdAtMs?: number | null;
} | null> {
  try {
    const user = auth.currentUser;
    if (!user || !params.partnerCode) return null;
    const idToken = await user.getIdToken();
    if (!idToken) return null;
    const referredByCode = sanitizePartnerCodeCandidate(readCapturedReferral() || "");
    const partnerWhatsapp = extractWhatsAppFromInternalEmail(user.email || "");
    const res = await fetch(buildApiUrl("/api/affiliate/register-partner"), {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        partnerCode: params.partnerCode,
        partnerName: params.displayName || user.displayName || undefined,
        ...(partnerWhatsapp ? { partnerWhatsapp } : {}),
        ...(isValidPartnerCodeSlug(referredByCode) && referredByCode !== params.partnerCode
          ? { referredByCode }
          : {}),
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      partner?: {
        partnerSequence?: number;
        partnerMemberNumber?: string;
        partnerLayer?: 1 | 2 | 3;
        referredByCode?: string;
        rootLeaderId?: string;
        rootLeaderCode?: string;
        rootLeaderName?: string;
        createdAtMs?: number;
      };
    } | null;
    if (!json?.ok || !json.partner) return null;
    return {
      partnerSequence: json.partner.partnerSequence ?? null,
      partnerMemberNumber: json.partner.partnerMemberNumber ?? null,
      partnerLayer: json.partner.partnerLayer ?? null,
      referredByCode: json.partner.referredByCode ?? null,
      rootLeaderId: json.partner.rootLeaderId ?? null,
      rootLeaderCode: json.partner.rootLeaderCode ?? null,
      rootLeaderName: json.partner.rootLeaderName ?? null,
      createdAtMs: json.partner.createdAtMs ?? null,
    };
  } catch {
    return null;
  }
}

export async function syncReferralAttributionToBackend(params: {
  partnerCode?: string | null;
  buyerName?: string | null;
  pendingPlanId?: string | null;
  pendingOrderRef?: string | null;
}): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const cleanCode = sanitizePartnerCodeCandidate(
      params.partnerCode || readCapturedReferral() || ""
    );
    if (!isValidPartnerCodeSlug(cleanCode)) return;
    const idToken = await user.getIdToken();
    if (!idToken) return;
    const buyerWhatsapp = extractWhatsAppFromInternalEmail(user.email || "");
    await fetch(buildApiUrl("/api/affiliate/attribute"), {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        partnerCode: cleanCode,
        buyerName: params.buyerName || user.displayName || undefined,
        ...(buyerWhatsapp ? { buyerWhatsapp } : {}),
        pendingPlanId: params.pendingPlanId || undefined,
        pendingOrderRef: params.pendingOrderRef || undefined,
      }),
    });
  } catch {
    // non-blocking background attribution sync
  }
}

export async function resolveAffiliatePartnerDisplayName(
  explicitCode?: string | null
): Promise<{
  partnerCode: string;
  partnerName: string;
  isRegisteredName: boolean;
} | null> {
  try {
    const capturedFromUrlOrStorage = captureReferralFromUrl() || readCapturedReferral() || "";
    const cleanCode = sanitizePartnerCodeCandidate(explicitCode || capturedFromUrlOrStorage);
    const cachedInfo = readCapturedReferralInfo();
    const cachedName =
      cachedInfo && cachedInfo.code === cleanCode ? (cachedInfo.partnerName || "").trim() : "";

    let idToken = "";
    try {
      const user = auth.currentUser;
      if (user) {
        idToken = (await user.getIdToken()) || "";
      }
    } catch {
      idToken = "";
    }

    if (!cleanCode && !idToken) {
      return null;
    }

    try {
      const queryUrl = cleanCode
        ? `/api/affiliate/partner-info?code=${encodeURIComponent(cleanCode)}`
        : "/api/affiliate/partner-info";
      const res = await fetch(buildApiUrl(queryUrl), {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
      });
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          found?: boolean;
          partnerCode?: string;
          partnerName?: string;
        } | null;

        const resolvedCode = sanitizePartnerCodeCandidate(json?.partnerCode || cleanCode);
        const serverName = typeof json?.partnerName === "string" ? json.partnerName.trim() : "";
        if (json?.ok && isValidPartnerCodeSlug(resolvedCode)) {
          if (json.found && serverName) {
            saveCapturedReferral(resolvedCode, serverName);
            saveCapturedReferralName(resolvedCode, serverName);
            return {
              partnerCode: resolvedCode,
              partnerName: serverName,
              isRegisteredName: true,
            };
          }

          const fallbackName =
            (cachedInfo && cachedInfo.code === resolvedCode ? cachedInfo.partnerName : "") ||
            formatPartnerFallbackName(resolvedCode);
          return {
            partnerCode: resolvedCode,
            partnerName: fallbackName,
            isRegisteredName: false,
          };
        }
      }
    } catch {
      // ignore network lookup failures and fall back safely to local data
    }

    if (isValidPartnerCodeSlug(cleanCode)) {
      return {
        partnerCode: cleanCode,
        partnerName: cachedName || formatPartnerFallbackName(cleanCode),
        isRegisteredName: Boolean(cachedName),
      };
    }

    return null;
  } catch {
    return null;
  }
}

interface BackendPartnerRecapResponse {
  partnerCode: string | null;
  partnerName: string | null;
  partnerSequence: number | null;
  partnerMemberNumber: string | null;
  partnerLayer: 1 | 2 | 3 | null;
  layerLabel: string | null;
  referredByCode: string | null;
  rootLeaderId: string | null;
  rootLeaderCode: string | null;
  rootLeaderName: string | null;
  partnerRegisteredAtMs: number | null;
  activePeriod?: MonthlyPerformancePeriodInfo;
  closings: OwnPartnerClosingPublicItem[];
  lifetimeEffectiveCommissionIdr?: number;
  payoutSetting: AffiliatePayoutSettingRecord | null;
  withdrawals: AffiliateWithdrawalRecord[];
  teamLeader?: TeamLeaderSummaryPayload;
  monthlyHistory?: PartnerMonthlyHistoryItem[];
}

export async function fetchOwnBackendAffiliateRecap(): Promise<BackendPartnerRecapResponse> {
  const empty: BackendPartnerRecapResponse = {
    partnerCode: null,
    partnerName: null,
    partnerSequence: null,
    partnerMemberNumber: null,
    partnerLayer: null,
    layerLabel: null,
    referredByCode: null,
    rootLeaderId: null,
    rootLeaderCode: null,
    rootLeaderName: null,
    partnerRegisteredAtMs: null,
    closings: [],
    payoutSetting: null,
    withdrawals: [],
  };
  try {
    const user = auth.currentUser;
    if (!user) return empty;
    const idToken = await user.getIdToken();
    if (!idToken) return empty;
    const res = await fetch(buildApiUrl(`/api/affiliate/my-recap?_t=${Date.now()}`), {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return empty;
    const data = (await res.json().catch(() => null)) as
      | {
          ok?: boolean;
          partnerCode?: string | null;
          partnerName?: string | null;
          partnerSequence?: number | null;
          partnerMemberNumber?: string | null;
          partnerLayer?: 1 | 2 | 3 | null;
          layerLabel?: string | null;
          referredByCode?: string | null;
          rootLeaderId?: string | null;
          rootLeaderCode?: string | null;
          rootLeaderName?: string | null;
          partnerRegisteredAtMs?: number | null;
          activePeriod?: MonthlyPerformancePeriodInfo;
          closings?: OwnPartnerClosingPublicItem[];
          lifetimeEffectiveCommissionIdr?: number;
          payoutSetting?: AffiliatePayoutSettingRecord | null;
          withdrawals?: AffiliateWithdrawalRecord[];
          teamLeader?: TeamLeaderSummaryPayload;
          monthlyHistory?: PartnerMonthlyHistoryItem[];
        }
      | null;
    if (!data?.ok) return empty;
    return {
      partnerCode:
        typeof data.partnerCode === "string" && data.partnerCode.trim()
          ? data.partnerCode.trim()
          : null,
      partnerName:
        typeof data.partnerName === "string" && data.partnerName.trim()
          ? data.partnerName.trim()
          : null,
      partnerSequence:
        typeof data.partnerSequence === "number" ? data.partnerSequence : null,
      partnerMemberNumber:
        typeof data.partnerMemberNumber === "string" && data.partnerMemberNumber.trim()
          ? data.partnerMemberNumber.trim()
          : null,
      partnerLayer:
        data.partnerLayer === 1 || data.partnerLayer === 2 || data.partnerLayer === 3
          ? data.partnerLayer
          : null,
      layerLabel:
        typeof data.layerLabel === "string" && data.layerLabel.trim()
          ? data.layerLabel.trim()
          : null,
      referredByCode:
        typeof data.referredByCode === "string" && data.referredByCode.trim()
          ? data.referredByCode.trim()
          : null,
      rootLeaderId:
        typeof data.rootLeaderId === "string" && data.rootLeaderId.trim()
          ? data.rootLeaderId.trim()
          : null,
      rootLeaderCode:
        typeof data.rootLeaderCode === "string" && data.rootLeaderCode.trim()
          ? data.rootLeaderCode.trim()
          : null,
      rootLeaderName:
        typeof data.rootLeaderName === "string" && data.rootLeaderName.trim()
          ? data.rootLeaderName.trim()
          : null,
      partnerRegisteredAtMs:
        typeof data.partnerRegisteredAtMs === "number" ? data.partnerRegisteredAtMs : null,
      activePeriod:
        data.activePeriod && typeof data.activePeriod === "object" ? data.activePeriod : undefined,
      closings: Array.isArray(data.closings) ? data.closings : [],
      lifetimeEffectiveCommissionIdr:
        typeof data.lifetimeEffectiveCommissionIdr === "number"
          ? data.lifetimeEffectiveCommissionIdr
          : undefined,
      payoutSetting:
        data.payoutSetting && typeof data.payoutSetting === "object" ? data.payoutSetting : null,
      withdrawals: Array.isArray(data.withdrawals) ? data.withdrawals : [],
      teamLeader:
        data.teamLeader && typeof data.teamLeader === "object" ? data.teamLeader : undefined,
      monthlyHistory: Array.isArray(data.monthlyHistory) ? data.monthlyHistory : undefined,
    };
  } catch {
    return empty;
  }
}

export async function fetchOwnAffiliatePayoutSetting(
  uid: string
): Promise<AffiliatePayoutSettingDoc | null> {
  if (!uid) return null;
  const path = `affiliatePayouts/${uid}`;
  try {
    const snap = await getDoc(doc(db, "affiliatePayouts", uid));
    if (!snap.exists()) return null;
    return snap.data() as AffiliatePayoutSettingDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function syncPayoutSettingToBackend(params: {
  partnerCode?: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = auth.currentUser;
    if (!user) return { ok: false, error: "Sesi login tidak ditemukan." };
    const idToken = await user.getIdToken();
    if (!idToken) return { ok: false, error: "Token sesi tidak valid." };
    const res = await fetch(buildApiUrl("/api/affiliate/payout-settings"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const json = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || "Gagal menyimpan data rekening di server." };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Koneksi server gagal.",
    };
  }
}

export async function saveAffiliatePayoutSetting(params: {
  uid: string;
  partnerCode?: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
}): Promise<AffiliatePayoutSettingDoc> {
  const { uid } = params;
  const cleanType: AffiliatePayoutType = params.payoutType === "ewallet" ? "ewallet" : "bank";
  const providerName = params.providerName.trim().slice(0, 40);
  const accountNumber = params.accountNumber.trim().slice(0, 40);
  const accountHolderName = params.accountHolderName.trim().slice(0, 100);

  if (providerName.length < 2) {
    throw new Error("Pilih atau isi nama Bank / E-Wallet minimal 2 karakter.");
  }
  if (!/^[a-zA-Z0-9\s\-+]{5,40}$/.test(accountNumber)) {
    throw new Error(
      "Nomor rekening / nomor HP E-Wallet harus terdiri dari 5-40 karakter (angka/huruf/spasi/-/+)."
    );
  }
  if (accountHolderName.length < 2) {
    throw new Error("Nama pemilik rekening / akun minimal 2 karakter.");
  }

  const refPath = `affiliatePayouts/${uid}`;
  const docRef = doc(db, "affiliatePayouts", uid);
  let exists = false;
  try {
    const existingSnap = await getDoc(docRef);
    exists = existingSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, refPath);
  }

  try {
    if (exists) {
      await updateDoc(docRef, {
        payoutType: cleanType,
        providerName,
        accountNumber,
        accountHolderName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid,
        payoutType: cleanType,
        providerName,
        accountNumber,
        accountHolderName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, refPath);
  }

  const serverSync = await syncPayoutSettingToBackend({
    partnerCode: params.partnerCode,
    payoutType: cleanType,
    providerName,
    accountNumber,
    accountHolderName,
  });
  if (!serverSync.ok) {
    console.warn("[Affiliate] Backend payout setting sync warning:", serverSync.error);
  }

  return {
    uid,
    payoutType: cleanType,
    providerName,
    accountNumber,
    accountHolderName,
  };
}

export async function requestAffiliateWithdrawal(params: {
  uid: string;
  partnerCode: string;
  partnerName?: string | null;
  payoutSetting: AffiliatePayoutSettingDoc;
  amountIdr: number;
  availableCommissionIdr: number;
  note?: string;
}): Promise<AffiliateWithdrawalDoc> {
  const cleanAmount = Math.round(Number(params.amountIdr) || 0);
  const cleanNote = (params.note || "").trim().slice(0, 200);

  if (!Number.isFinite(cleanAmount) || cleanAmount < 10_000) {
    throw new Error("Minimal penarikan komisi adalah Rp 10.000.");
  }
  if (cleanAmount > 100_000_000) {
    throw new Error("Nominal penarikan melebihi batas per pengajuan.");
  }
  if (cleanAmount > params.availableCommissionIdr) {
    throw new Error("Nominal melebihi saldo komisi yang tersedia untuk ditarik.");
  }
  if (!params.partnerCode) {
    throw new Error("Kode mitra belum aktif.");
  }

  const nowMs = Date.now();
  const safeUidPart = sanitizePartnerCodeCandidate(params.uid).slice(0, 12) || "partner";
  const withdrawalId = `wd_${safeUidPart}_${nowMs.toString(36)}`;

  // Ensure server ledger has the partner's payout setting first
  await syncPayoutSettingToBackend({
    partnerCode: params.partnerCode,
    payoutType: params.payoutSetting.payoutType,
    providerName: params.payoutSetting.providerName,
    accountNumber: params.payoutSetting.accountNumber,
    accountHolderName: params.payoutSetting.accountHolderName,
  });

  const withdrawalPath = `affiliateWithdrawals/${withdrawalId}`;
  const docPayload: AffiliateWithdrawalDoc = {
    id: withdrawalId,
    partnerUid: params.uid,
    partnerCode: params.partnerCode,
    payoutType: params.payoutSetting.payoutType,
    providerName: params.payoutSetting.providerName,
    accountNumber: params.payoutSetting.accountNumber,
    accountHolderName: params.payoutSetting.accountHolderName,
    amountIdr: cleanAmount,
    status: "pending_admin",
    createdAtMs: nowMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...(cleanNote ? { note: cleanNote } : {}),
  };

  try {
    await setDoc(doc(db, "affiliateWithdrawals", withdrawalId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, withdrawalPath);
  }

  try {
    const user = auth.currentUser;
    if (user) {
      const idToken = await user.getIdToken();
      await fetch(buildApiUrl("/api/affiliate/withdrawals"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          withdrawalId,
          partnerCode: params.partnerCode,
          partnerName: params.partnerName || user.displayName || undefined,
          amountIdr: cleanAmount,
          note: cleanNote || undefined,
        }),
      });
    }
  } catch {
    // Non-blocking fallback since Firestore withdrawal doc is already recorded
  }

  return docPayload;
}

export async function fetchOwnAffiliateDashboard(
  uid: string
): Promise<AffiliateDashboardData> {
  let profile: AffiliateProfileDoc | null = null;
  try {
    profile = await fetchOwnAffiliateProfile(uid);
  } catch (err) {
    console.warn("[Affiliate] Gagal membaca profil mitra Firestore, memakai fallback aman:", err);
    profile = null;
  }

  let syncedPartnerMeta: {
    partnerSequence?: number | null;
    partnerMemberNumber?: string | null;
    partnerLayer?: 1 | 2 | 3 | null;
    referredByCode?: string | null;
    rootLeaderId?: string | null;
    rootLeaderCode?: string | null;
    rootLeaderName?: string | null;
    createdAtMs?: number | null;
  } | null = null;
  if (profile && typeof profile.partnerCode === "string" && profile.partnerCode.trim()) {
    try {
      syncedPartnerMeta = await syncPartnerToBackend({
        partnerCode: profile.partnerCode,
        displayName: profile.displayName,
      });
    } catch {
      syncedPartnerMeta = null;
    }
  }

  let firestoreReferrals: AffiliateReferralDoc[] = [];
  try {
    const q = query(
      collection(db, "affiliateReferrals"),
      where("partnerUid", "==", uid),
      limit(50)
    );
    const snap = await getDocs(q);
    firestoreReferrals = snap.docs
      .map((d) => d.data() as AffiliateReferralDoc)
      .filter((item) => Boolean(item && typeof item === "object"));
  } catch (err) {
    console.warn("[Affiliate] Gagal membaca referral Firestore, memakai fallback aman:", err);
    firestoreReferrals = [];
  }

  let firestorePayoutSetting: AffiliatePayoutSettingDoc | null = null;
  try {
    const rawSetting = await fetchOwnAffiliatePayoutSetting(uid);
    if (rawSetting && typeof rawSetting === "object" && rawSetting.accountNumber) {
      firestorePayoutSetting = rawSetting;
    }
  } catch {
    firestorePayoutSetting = null;
  }

  let firestoreWithdrawals: AffiliateWithdrawalDoc[] = [];
  try {
    const wq = query(
      collection(db, "affiliateWithdrawals"),
      where("partnerUid", "==", uid),
      limit(50)
    );
    const wsnap = await getDocs(wq);
    firestoreWithdrawals = wsnap.docs
      .map((d) => d.data() as AffiliateWithdrawalDoc)
      .filter((item) => Boolean(item && typeof item === "object"));
  } catch (err) {
    console.warn("[Affiliate] Gagal membaca penarikan Firestore, memakai fallback aman:", err);
    firestoreWithdrawals = [];
  }

  const backend = await fetchOwnBackendAffiliateRecap();
  const backendClosings = Array.isArray(backend.closings) ? backend.closings : [];

  // Fallback profile for legacy/backend-registered partners if Firestore profile doc is missing or unreadable
  if (!profile && backend.partnerCode) {
    profile = {
      uid,
      partnerCode: backend.partnerCode,
      displayName: backend.partnerName || auth.currentUser?.displayName || "Mitra Superlingo",
      commissionRate: AFFILIATE_COMMISSION_RATE,
      active: true,
    };
  }

  // Deduplicate Firestore + backend closings safely (preferring Admin-approved backend records)
  const mergedByKey = new Map<string, AffiliateReferralDoc>();
  const orderRefToKey = new Map<string, string>();

  try {
    for (const item of firestoreReferrals) {
      if (!item || typeof item !== "object") continue;
      const key = String(item.buyerUid || item.orderRef || "").trim();
      if (!key) continue;
      mergedByKey.set(key, item);
      if (typeof item.orderRef === "string" && item.orderRef.trim()) {
        orderRefToKey.set(item.orderRef.trim().toUpperCase(), key);
      }
    }

    for (const srv of backendClosings) {
      if (!srv || typeof srv !== "object") continue;
      const uidKey = String(srv.buyerUid || "").trim();
      const orderRefStr = typeof srv.orderRef === "string" ? srv.orderRef.trim() : "";
      const orderKey = orderRefStr ? orderRefToKey.get(orderRefStr.toUpperCase()) : undefined;
      const matchedKey =
        (uidKey && mergedByKey.has(uidKey) ? uidKey : undefined) ||
        orderKey ||
        uidKey ||
        String(srv.id || "").trim();
      if (!matchedKey) continue;

      const existing = mergedByKey.get(matchedKey);
      const srvAsReferral: AffiliateReferralDoc = {
        buyerUid: existing?.buyerUid || srv.buyerUid || srv.id || matchedKey,
        buyerLabel: existing?.buyerLabel || srv.buyerLabel || "Member Superlingo",
        partnerUid: existing?.partnerUid || srv.partnerUid || uid,
        partnerCode: existing?.partnerCode || srv.partnerCode || profile?.partnerCode || "",
        partnerLayer: srv.partnerLayer,
        planId: srv.planId || "30_days",
        planLabel: srv.planLabel || "Paket Premium",
        planPriceIdr: Number.isFinite(Number(srv.planPriceIdr)) ? Number(srv.planPriceIdr) : 0,
        commissionRate:
          typeof srv.commissionRate === "number"
            ? srv.commissionRate
            : AFFILIATE_COMMISSION_RATE,
        commissionIdr: Number.isFinite(Number(srv.commissionIdr)) ? Number(srv.commissionIdr) : 0,
        ppValue: typeof srv.ppValue === "number" ? srv.ppValue : 1,
        ...(srv.promoCode ? { promoCode: srv.promoCode } : {}),
        isPromoBlast2027: Boolean(srv.isPromoBlast2027),
        commissionEligible: srv.commissionEligible !== false,
        uplineCommissionEligible: srv.uplineCommissionEligible !== false,
        ppDuplicateToUpline: Boolean(srv.ppDuplicateToUpline),
        orderRef: orderRefStr || existing?.orderRef || "ADM-ACTIVATE",
        status: "approved",
        approvedAtMs: srv.approvedAtMs || existing?.approvedAtMs || Date.now(),
        createdAt: existing?.createdAt,
        updatedAt: existing?.updatedAt,
      };

      if (!existing || existing.status !== "approved") {
        mergedByKey.set(matchedKey, srvAsReferral);
      } else {
        mergedByKey.set(matchedKey, {
          ...existing,
          partnerLayer: srv.partnerLayer ?? existing.partnerLayer,
          ppValue: srv.ppValue ?? existing.ppValue,
          promoCode: srv.promoCode ?? existing.promoCode,
          isPromoBlast2027: srv.isPromoBlast2027 ?? existing.isPromoBlast2027,
          commissionEligible: srv.commissionEligible ?? existing.commissionEligible,
          uplineCommissionEligible: srv.uplineCommissionEligible ?? existing.uplineCommissionEligible,
          ppDuplicateToUpline: srv.ppDuplicateToUpline ?? existing.ppDuplicateToUpline,
        });
      }
    }
  } catch (err) {
    console.warn("[Affiliate] Gagal menggabungkan daftar closing mitra:", err);
  }

  let referrals: AffiliateReferralDoc[] = [];
  try {
    referrals = Array.from(mergedByKey.values()).sort(
      (a, b) => getReferralSortTimestamp(b) - getReferralSortTimestamp(a)
    );
  } catch {
    referrals = [];
  }

  // Merge payout settings (prefer Firestore if present, fallback to backend)
  const resolvedPayoutSetting: AffiliatePayoutSettingDoc | null =
    firestorePayoutSetting ||
    (backend.payoutSetting && typeof backend.payoutSetting === "object"
      ? {
          uid,
          payoutType: backend.payoutSetting.payoutType === "ewallet" ? "ewallet" : "bank",
          providerName: backend.payoutSetting.providerName || "",
          accountNumber: backend.payoutSetting.accountNumber || "",
          accountHolderName: backend.payoutSetting.accountHolderName || "",
        }
      : null);

  if (firestorePayoutSetting && !backend.payoutSetting && profile?.partnerCode) {
    void syncPayoutSettingToBackend({
      partnerCode: profile.partnerCode,
      payoutType: firestorePayoutSetting.payoutType,
      providerName: firestorePayoutSetting.providerName,
      accountNumber: firestorePayoutSetting.accountNumber,
      accountHolderName: firestorePayoutSetting.accountHolderName,
    });
  }

  // Merge Firestore + Backend withdrawals by ID, preferring authoritative server statuses
  const withdrawalMap = new Map<string, AffiliateWithdrawalDoc>();
  try {
    for (const fw of firestoreWithdrawals) {
      if (!fw || typeof fw !== "object" || !fw.id) continue;
      withdrawalMap.set(fw.id, fw);
    }
    for (const bw of Array.isArray(backend.withdrawals) ? backend.withdrawals : []) {
      if (!bw || typeof bw !== "object" || !bw.id) continue;
      const existing = withdrawalMap.get(bw.id);
      if (!existing) {
        withdrawalMap.set(bw.id, {
          id: bw.id,
          partnerUid: bw.partnerUid || uid,
          partnerCode: bw.partnerCode || profile?.partnerCode || "",
          payoutType: bw.payoutType === "ewallet" ? "ewallet" : "bank",
          providerName: bw.providerName || "",
          accountNumber: bw.accountNumber || "",
          accountHolderName: bw.accountHolderName || "",
          amountIdr: Number.isFinite(Number(bw.amountIdr)) ? Number(bw.amountIdr) : 0,
          status: bw.status || "pending_admin",
          note: bw.partnerNote,
          adminNote: bw.adminNote,
          createdAtMs: Number.isFinite(Number(bw.createdAtMs)) ? Number(bw.createdAtMs) : 0,
          updatedAtMs: Number.isFinite(Number(bw.updatedAtMs)) ? Number(bw.updatedAtMs) : 0,
          processedAtMs: bw.processedAtMs,
        });
      } else {
        withdrawalMap.set(bw.id, {
          ...existing,
          status: bw.status || existing.status,
          adminNote: bw.adminNote || existing.adminNote,
          updatedAtMs: bw.updatedAtMs || existing.updatedAtMs,
          processedAtMs: bw.processedAtMs || existing.processedAtMs,
        });
      }
    }
  } catch (err) {
    console.warn("[Affiliate] Gagal menggabungkan data penarikan:", err);
  }

  let withdrawals: AffiliateWithdrawalDoc[] = [];
  try {
    withdrawals = Array.from(withdrawalMap.values()).sort(
      (a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0)
    );
  } catch {
    withdrawals = [];
  }

  const resolvedSequence =
    backend.partnerSequence ?? syncedPartnerMeta?.partnerSequence ?? null;
  const resolvedMemberNumber =
    backend.partnerMemberNumber ?? syncedPartnerMeta?.partnerMemberNumber ?? null;
  const resolvedLayer =
    backend.partnerLayer ?? syncedPartnerMeta?.partnerLayer ?? backend.teamLeader?.partnerLayer ?? null;
  const resolvedLayerLabel =
    backend.layerLabel ?? backend.teamLeader?.layerLabel ?? null;
  const resolvedReferredByCode =
    backend.referredByCode ?? syncedPartnerMeta?.referredByCode ?? backend.teamLeader?.referredByCode ?? null;
  const resolvedRootLeaderId =
    backend.rootLeaderId ?? syncedPartnerMeta?.rootLeaderId ?? backend.teamLeader?.rootLeaderId ?? null;
  const resolvedRootLeaderCode =
    backend.rootLeaderCode ?? syncedPartnerMeta?.rootLeaderCode ?? backend.teamLeader?.rootLeaderCode ?? null;
  const resolvedRootLeaderName =
    backend.rootLeaderName ?? syncedPartnerMeta?.rootLeaderName ?? backend.teamLeader?.rootLeaderName ?? null;
  const resolvedRegisteredAtMs =
    backend.partnerRegisteredAtMs ?? syncedPartnerMeta?.createdAtMs ?? null;

  const enrichedProfile: AffiliateProfileDoc | null = profile
    ? {
        ...profile,
        displayName:
          (typeof profile.displayName === "string" && profile.displayName.trim()) ||
          backend.partnerName ||
          "Mitra Superlingo",
        partnerCode:
          (typeof profile.partnerCode === "string" && profile.partnerCode.trim()) ||
          backend.partnerCode ||
          "",
        partnerSequence: resolvedSequence,
        partnerMemberNumber: resolvedMemberNumber,
        partnerLayer: resolvedLayer,
        layerLabel: resolvedLayerLabel,
        referredByCode: resolvedReferredByCode,
        rootLeaderId: resolvedRootLeaderId,
        rootLeaderCode: resolvedRootLeaderCode,
        rootLeaderName: resolvedRootLeaderName,
        partnerRegisteredAtMs: resolvedRegisteredAtMs,
        commissionRate:
          backend.teamLeader?.commissionRate ??
          (resolvedLayer === 1 ? 60 : resolvedLayer === 2 ? 20 : resolvedLayer === 3 ? 0 : profile.commissionRate),
      }
    : null;

  return {
    profile: enrichedProfile,
    partnerSequence: resolvedSequence,
    partnerMemberNumber: resolvedMemberNumber,
    partnerLayer: resolvedLayer,
    layerLabel: resolvedLayerLabel,
    referredByCode: resolvedReferredByCode,
    rootLeaderId: resolvedRootLeaderId,
    rootLeaderCode: resolvedRootLeaderCode,
    rootLeaderName: resolvedRootLeaderName,
    partnerRegisteredAtMs: resolvedRegisteredAtMs,
    activePeriod: backend.activePeriod,
    referrals,
    payoutSetting: resolvedPayoutSetting,
    withdrawals,
    summary: summarizeAffiliateReferrals(referrals, withdrawals, {
      lifetimeEffectiveCommissionIdr: backend.lifetimeEffectiveCommissionIdr,
      omsetAllTeamIdr: backend.teamLeader?.omsetAllTeamIdr,
      personalPp: backend.teamLeader?.personalPp,
      duplicatedPp: backend.teamLeader?.duplicatedPp,
      totalPp: backend.teamLeader?.totalPp,
    }),
    teamLeader: backend.teamLeader,
    monthlyHistory: Array.isArray(backend.monthlyHistory) ? backend.monthlyHistory : [],
  };
}

export async function activatePartnerAccount(params: {
  uid: string;
  fullName?: string | null;
  email?: string | null;
}): Promise<AffiliateProfileDoc> {
  const { uid, fullName, email } = params;
  const existingProfile = await fetchOwnAffiliateProfile(uid);
  if (existingProfile) {
    return existingProfile;
  }

  const baseCode = buildPartnerCodeBase(fullName, email, uid);
  const cleanDisplayName =
    (fullName || "").trim().slice(0, 100) ||
    (email || "").split("@")[0]?.trim().slice(0, 100) ||
    "Mitra Superlingo";
  const safeDisplayName =
    cleanDisplayName.length >= 2 ? cleanDisplayName : "Mitra Superlingo";

  let chosenCode: string | null = null;
  for (let suffix = 1; suffix <= 30; suffix += 1) {
    const candidate =
      suffix === 1
        ? baseCode
        : `${baseCode.slice(0, 32)}${suffix}`.slice(0, 40);
    if (!isValidPartnerCodeSlug(candidate)) continue;

    const codePath = `affiliateCodes/${candidate}`;
    try {
      const snap = await getDoc(doc(db, "affiliateCodes", candidate));
      if (!snap.exists()) {
        chosenCode = candidate;
        break;
      }
      const existingEntry = snap.data() as AffiliateCodeEntryDoc;
      if (existingEntry.ownerUid === uid) {
        chosenCode = candidate;
        break;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, codePath);
    }
  }

  if (!chosenCode) {
    const uidPart = sanitizePartnerCodeCandidate(uid).slice(0, 8) || "mitra";
    chosenCode = `${baseCode.slice(0, 24)}${uidPart}`.slice(0, 40);
  }

  const batch = writeBatch(db);
  const codeRef = doc(db, "affiliateCodes", chosenCode);
  const partnerRef = doc(db, "affiliates", uid);

  batch.set(codeRef, {
    code: chosenCode,
    ownerUid: uid,
    active: true,
    createdAt: serverTimestamp(),
  });

  const profilePayload: AffiliateProfileDoc = {
    uid,
    partnerCode: chosenCode,
    displayName: safeDisplayName,
    commissionRate: AFFILIATE_COMMISSION_RATE,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(partnerRef, profilePayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `affiliates/${uid}`);
  }

  try {
    const synced = await syncPartnerToBackend({
      partnerCode: profilePayload.partnerCode,
      displayName: profilePayload.displayName,
    });
    if (synced) {
      return {
        ...profilePayload,
        partnerSequence: synced.partnerSequence ?? null,
        partnerMemberNumber: synced.partnerMemberNumber ?? null,
        partnerLayer: synced.partnerLayer ?? null,
        referredByCode: synced.referredByCode ?? null,
        rootLeaderId: synced.rootLeaderId ?? null,
        rootLeaderCode: synced.rootLeaderCode ?? null,
        rootLeaderName: synced.rootLeaderName ?? null,
        partnerRegisteredAtMs: synced.createdAtMs ?? null,
      };
    }
  } catch {
    // non-blocking sync fallback
  }

  return profilePayload;
}

export async function resolvePartnerByCode(
  partnerCode: string
): Promise<AffiliateCodeEntryDoc | null> {
  const cleanCode = sanitizePartnerCodeCandidate(partnerCode);
  if (!isValidPartnerCodeSlug(cleanCode)) return null;
  try {
    const snap = await getDoc(doc(db, "affiliateCodes", cleanCode));
    if (!snap.exists()) return null;
    const entry = snap.data() as AffiliateCodeEntryDoc;
    if (!entry.active || !entry.ownerUid) return null;
    return entry;
  } catch {
    return null;
  }
}

export async function recordAffiliateClosing(params: {
  buyerUid: string;
  buyerName?: string | null;
  buyerEmail?: string | null;
  partnerCode?: string | null;
  planId?: string | null;
  durationDays?: number;
  orderRef?: string | null;
  markApproved: boolean;
}): Promise<void> {
  try {
    const { buyerUid, markApproved } = params;
    if (!buyerUid) return;

    void syncReferralAttributionToBackend({
      partnerCode: params.partnerCode,
      buyerName: params.buyerName,
      pendingPlanId: params.planId,
      pendingOrderRef: params.orderRef,
    });

    const referralRef = doc(db, "affiliateReferrals", buyerUid);
    let existingDoc: AffiliateReferralDoc | null = null;
    try {
      const existingSnap = await getDoc(referralRef);
      if (existingSnap.exists()) {
        existingDoc = existingSnap.data() as AffiliateReferralDoc;
      }
    } catch {
      existingDoc = null;
    }

    if (existingDoc && existingDoc.status !== "pending") {
      return;
    }

    const pricing = resolveAffiliatePlanPricing({
      planId: params.planId || existingDoc?.planId,
      durationDays: params.durationDays,
    });
    const safeOrderRef =
      (params.orderRef || existingDoc?.orderRef || `SLG-${Date.now().toString(36).toUpperCase()}`)
        .trim()
        .slice(0, 100) || "SLG-ORDER";

    if (existingDoc) {
      if (markApproved) {
        await updateDoc(referralRef, {
          planId: pricing.planId,
          planLabel: pricing.planLabel,
          planPriceIdr: pricing.planPriceIdr,
          commissionIdr: pricing.commissionIdr,
          orderRef: safeOrderRef,
          status: "approved",
          approvedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(referralRef, {
          planId: pricing.planId,
          planLabel: pricing.planLabel,
          planPriceIdr: pricing.planPriceIdr,
          commissionIdr: pricing.commissionIdr,
          orderRef: safeOrderRef,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    const capturedCode = sanitizePartnerCodeCandidate(
      params.partnerCode || readCapturedReferral() || ""
    );
    if (!isValidPartnerCodeSlug(capturedCode)) {
      return;
    }

    const partnerEntry = await resolvePartnerByCode(capturedCode);
    if (!partnerEntry || partnerEntry.ownerUid === buyerUid) {
      return;
    }

    const approvedAtMs = markApproved ? Date.now() : 0;
    const payload: AffiliateReferralDoc = {
      buyerUid,
      buyerLabel: formatBuyerMaskedLabel(params.buyerName, params.buyerEmail),
      partnerUid: partnerEntry.ownerUid,
      partnerCode: partnerEntry.code,
      planId: pricing.planId,
      planLabel: pricing.planLabel,
      planPriceIdr: pricing.planPriceIdr,
      commissionRate: AFFILIATE_COMMISSION_RATE,
      commissionIdr: pricing.commissionIdr,
      orderRef: safeOrderRef,
      status: markApproved ? "approved" : "pending",
      approvedAtMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(referralRef, payload);
  } catch (err) {
    console.warn("[Affiliate] Non-blocking referral sync skipped:", err);
  }
}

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
import type { OwnPartnerClosingPublicItem } from "../../shared/affiliate";
import { buildApiUrl } from "../lib/api";
import { auth, db, handleFirestoreError, OperationType } from "../lib/firebase";
import type {
  AffiliateCodeEntryDoc,
  AffiliateCommissionSummary,
  AffiliateDashboardData,
  AffiliateProfileDoc,
  AffiliateReferralDoc,
} from "../types/affiliate";
import {
  AFFILIATE_COMMISSION_RATE,
  buildPartnerCodeBase,
  formatBuyerMaskedLabel,
  isValidPartnerCodeSlug,
  readCapturedReferral,
  sanitizePartnerCodeCandidate,
} from "../utils/affiliateReferral";

const ALLOWED_PLAN_PRICES = new Set<number>([
  1000, 150000, 280000, 350000, 600000, 1500000,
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
  referrals: AffiliateReferralDoc[]
): AffiliateCommissionSummary {
  let approvedClosings = 0;
  let pendingClosings = 0;
  let totalApprovedCommissionIdr = 0;
  let totalPendingCommissionIdr = 0;
  let totalVolumeIdr = 0;

  for (const item of referrals) {
    const price = Math.max(0, Math.round(Number(item.planPriceIdr) || 0));
    const commission = Math.max(
      0,
      Math.round(Number(item.commissionIdr) || (price * AFFILIATE_COMMISSION_RATE) / 100)
    );
    if (item.status === "approved") {
      approvedClosings += 1;
      totalApprovedCommissionIdr += commission;
      totalVolumeIdr += price;
    } else if (item.status === "pending") {
      pendingClosings += 1;
      totalPendingCommissionIdr += commission;
    }
  }

  return {
    totalClosings: approvedClosings + pendingClosings,
    approvedClosings,
    pendingClosings,
    totalApprovedCommissionIdr,
    totalPendingCommissionIdr,
    totalVolumeIdr,
  };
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
}): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user || !params.partnerCode) return;
    const idToken = await user.getIdToken();
    if (!idToken) return;
    await fetch(buildApiUrl("/api/affiliate/register-partner"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        partnerCode: params.partnerCode,
        partnerName: params.displayName || user.displayName || undefined,
      }),
    });
  } catch {
    // non-blocking background sync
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
    await fetch(buildApiUrl("/api/affiliate/attribute"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        partnerCode: cleanCode,
        buyerName: params.buyerName || user.displayName || undefined,
        pendingPlanId: params.pendingPlanId || undefined,
        pendingOrderRef: params.pendingOrderRef || undefined,
      }),
    });
  } catch {
    // non-blocking background attribution sync
  }
}

export async function fetchOwnBackendAffiliateClosings(): Promise<
  OwnPartnerClosingPublicItem[]
> {
  try {
    const user = auth.currentUser;
    if (!user) return [];
    const idToken = await user.getIdToken();
    if (!idToken) return [];
    const res = await fetch(buildApiUrl(`/api/affiliate/my-recap?_t=${Date.now()}`), {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; closings?: OwnPartnerClosingPublicItem[] }
      | null;
    if (!data?.ok || !Array.isArray(data.closings)) return [];
    return data.closings;
  } catch {
    return [];
  }
}

export async function fetchOwnAffiliateDashboard(
  uid: string
): Promise<AffiliateDashboardData> {
  const profile = await fetchOwnAffiliateProfile(uid);
  const referralsPath = "affiliateReferrals";

  if (profile) {
    void syncPartnerToBackend({
      partnerCode: profile.partnerCode,
      displayName: profile.displayName,
    });
  }

  let firestoreReferrals: AffiliateReferralDoc[] = [];
  try {
    const q = query(
      collection(db, "affiliateReferrals"),
      where("partnerUid", "==", uid),
      limit(50)
    );
    const snap = await getDocs(q);
    firestoreReferrals = snap.docs.map((d) => d.data() as AffiliateReferralDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, referralsPath);
  }

  const backendClosings = await fetchOwnBackendAffiliateClosings();

  // Deduplicate Firestore + backend closings safely (preferring Admin-approved backend records)
  const mergedByKey = new Map<string, AffiliateReferralDoc>();
  const orderRefToKey = new Map<string, string>();

  for (const item of firestoreReferrals) {
    const key = (item.buyerUid || item.orderRef || "").trim();
    if (!key) continue;
    mergedByKey.set(key, item);
    if (item.orderRef) {
      orderRefToKey.set(item.orderRef.trim().toUpperCase(), key);
    }
  }

  for (const srv of backendClosings) {
    const uidKey = (srv.buyerUid || "").trim();
    const orderKey = srv.orderRef ? orderRefToKey.get(srv.orderRef.trim().toUpperCase()) : undefined;
    const matchedKey =
      (uidKey && mergedByKey.has(uidKey) ? uidKey : undefined) ||
      orderKey ||
      uidKey ||
      srv.id;

    const existing = mergedByKey.get(matchedKey);
    const srvAsReferral: AffiliateReferralDoc = {
      buyerUid: existing?.buyerUid || srv.buyerUid || srv.id,
      buyerLabel: existing?.buyerLabel || srv.buyerLabel,
      partnerUid: existing?.partnerUid || srv.partnerUid || uid,
      partnerCode: existing?.partnerCode || srv.partnerCode,
      planId: srv.planId,
      planLabel: srv.planLabel,
      planPriceIdr: srv.planPriceIdr,
      commissionRate: AFFILIATE_COMMISSION_RATE,
      commissionIdr: srv.commissionIdr,
      orderRef: srv.orderRef || existing?.orderRef || "ADM-ACTIVATE",
      status: "approved",
      approvedAtMs: srv.approvedAtMs || existing?.approvedAtMs || Date.now(),
      createdAt: existing?.createdAt,
      updatedAt: existing?.updatedAt,
    };

    if (!existing || existing.status !== "approved") {
      mergedByKey.set(matchedKey, srvAsReferral);
    }
  }

  const referrals = Array.from(mergedByKey.values()).sort(
    (a, b) => getReferralSortTimestamp(b) - getReferralSortTimestamp(a)
  );

  return {
    profile,
    referrals,
    summary: summarizeAffiliateReferrals(referrals),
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

  void syncPartnerToBackend({
    partnerCode: profilePayload.partnerCode,
    displayName: profilePayload.displayName,
  });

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

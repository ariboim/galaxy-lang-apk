import {
  getMayarPlan,
  isSafeOutboundWebhookUrl,
  resolveSupabaseApiKey,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "./mayar.ts";

export const AFFILIATE_LEDGER_MARKER_EMAIL = "__superlingo_affiliate_ledger__@internal.local";
export const AFFILIATE_DEFAULT_COMMISSION_RATE = 20;

export interface AffiliatePartnerRecord {
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  commissionRate: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateAttributionRecord {
  buyerEmail: string;
  buyerUid: string;
  buyerName: string;
  partnerCode: string;
  pendingPlanId?: MayarPlanId;
  pendingOrderRef?: string;
  capturedAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateServerClosingRecord {
  id: string;
  buyerEmail: string;
  buyerUid: string;
  buyerLabel: string;
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionRate: number;
  commissionIdr: number;
  status: "approved";
  source: "admin_activate";
  orderRef: string;
  createdAtMs: number;
  approvedAtMs: number;
}

export type AffiliatePayoutType = "bank" | "ewallet";

export type AffiliateWithdrawalStatus =
  | "pending_admin"
  | "processing"
  | "completed"
  | "rejected";

export interface AffiliatePayoutSettingRecord {
  partnerUid: string;
  partnerEmail: string;
  partnerCode: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateWithdrawalRecord {
  id: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  partnerCode: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  amountIdr: number;
  status: AffiliateWithdrawalStatus;
  partnerNote?: string;
  adminNote?: string;
  createdAtMs: number;
  updatedAtMs: number;
  processedAtMs?: number;
}

export interface AffiliateLedgerStore {
  version: 1;
  partners: Record<string, AffiliatePartnerRecord>;
  attributions: Record<string, AffiliateAttributionRecord>;
  closings: Record<string, AffiliateServerClosingRecord>;
  payoutSettings: Record<string, AffiliatePayoutSettingRecord>;
  withdrawals: Record<string, AffiliateWithdrawalRecord>;
  updatedAtMs: number;
}

export interface AffiliatePartnerSummaryItem {
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  commissionRate: number;
  closingCount: number;
  referredUserCount: number;
  totalVolumeIdr: number;
  totalCommissionIdr: number;
  lastClosingAtMs: number | null;
  closings: AffiliateServerClosingRecord[];
}

export interface AdminAffiliateRecapPayload {
  storageMode: "supabase" | "memory";
  totals: {
    totalPartners: number;
    partnersWithClosings: number;
    totalClosings: number;
    totalVolumeIdr: number;
    totalCommissionIdr: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsIdr: number;
  };
  partners: AffiliatePartnerSummaryItem[];
  recentClosings: AffiliateServerClosingRecord[];
  withdrawals: AffiliateWithdrawalRecord[];
  fetchedAt: string;
}

export interface OwnPartnerClosingPublicItem {
  id: string;
  buyerUid: string;
  buyerLabel: string;
  partnerCode: string;
  partnerUid: string;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionRate: number;
  commissionIdr: number;
  status: "approved";
  orderRef: string;
  approvedAtMs: number;
}

export interface AdminActivationCommissionResult {
  credited: boolean;
  duplicatePrevented: boolean;
  partnerCode?: string;
  partnerName?: string;
  partnerEmail?: string;
  planId?: MayarPlanId;
  planLabel?: string;
  planPriceIdr?: number;
  commissionRate: number;
  commissionIdr?: number;
  closing?: AffiliateServerClosingRecord;
  storageMode: "supabase" | "memory";
}

let memoryLedger: AffiliateLedgerStore = {
  version: 1,
  partners: {},
  attributions: {},
  closings: {},
  payoutSettings: {},
  withdrawals: {},
  updatedAtMs: 0,
};

function sanitizePartnerCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 40);
}

function isValidPartnerCode(code: string): boolean {
  return /^[a-z0-9]{2,40}$/.test(code);
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function maskBuyerLabel(rawName?: string, rawEmail?: string): string {
  const cleanName = (rawName || "").trim();
  if (cleanName.length >= 2) {
    const first = cleanName.split(/\s+/)[0] || cleanName;
    if (first.length <= 2) return `${first[0]}***`;
    return `${first.slice(0, 2)}***${first.slice(-1)}`;
  }
  const emailUser = (rawEmail || "").split("@")[0]?.trim() || "";
  if (emailUser.length >= 2) {
    return `${emailUser.slice(0, 2)}***`;
  }
  return "Member Premium";
}

function resolvePlanFromDurationOrId(params: {
  planId?: string | null;
  durationDays?: number;
}): {
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionIdr: number;
} {
  let planId: MayarPlanId = "30_days";
  if (
    params.planId === "30_days" ||
    params.planId === "60_days" ||
    params.planId === "90_days" ||
    params.planId === "180_days" ||
    params.planId === "365_days" ||
    params.planId === "test_1_day"
  ) {
    planId = params.planId;
  } else if (typeof params.durationDays === "number" && Number.isFinite(params.durationDays)) {
    const days = Math.round(params.durationDays);
    if (days >= 365) planId = "365_days";
    else if (days >= 180) planId = "180_days";
    else if (days >= 90) planId = "90_days";
    else if (days >= 60) planId = "60_days";
    else if (days === 1) planId = "test_1_day";
    else planId = "30_days";
  }

  const plan = getMayarPlan(planId);
  const priceIdr = Math.max(0, Math.round(plan.priceIdr || 0));
  const commissionIdr = Math.round((priceIdr * AFFILIATE_DEFAULT_COMMISSION_RATE) / 100);
  return {
    planId: plan.id,
    planLabel: plan.label.slice(0, 80),
    planPriceIdr: priceIdr,
    commissionIdr,
  };
}

function getSupabaseConfig(env: SupabaseActivationEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  usersTable: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  const usersTable = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(
    (env.SUPABASE_USERS_TABLE || "").trim()
  )
    ? (env.SUPABASE_USERS_TABLE || "").trim()
    : "users";
  const emailCol = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(
    (env.SUPABASE_EMAIL_COLUMN || "").trim()
  )
    ? (env.SUPABASE_EMAIL_COLUMN || "").trim()
    : "email";

  return {
    configured: Boolean(safeUrl && serviceKey),
    baseUrl: safeUrl ? safeUrl.replace(/\/+$/, "") : "",
    serviceKey,
    usersTable,
    emailCol,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 3800
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeLedgerPayload(raw: unknown): AffiliateLedgerStore {
  const base: AffiliateLedgerStore = {
    version: 1,
    partners: {},
    attributions: {},
    closings: {},
    payoutSettings: {},
    withdrawals: {},
    updatedAtMs: 0,
  };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  if (obj.partners && typeof obj.partners === "object") {
    for (const [key, val] of Object.entries(obj.partners as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliatePartnerRecord>;
      const code = sanitizePartnerCode(rec.partnerCode || key);
      if (!isValidPartnerCode(code)) continue;
      base.partners[code] = {
        partnerCode: code,
        partnerUid: typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "",
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : code,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : 0,
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : 0,
      };
    }
  }

  if (obj.attributions && typeof obj.attributions === "object") {
    for (const [key, val] of Object.entries(obj.attributions as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateAttributionRecord>;
      const buyerEmail = normalizeEmail(rec.buyerEmail || key);
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) continue;
      base.attributions[buyerEmail] = {
        buyerEmail,
        buyerUid: typeof rec.buyerUid === "string" ? rec.buyerUid.trim().slice(0, 128) : "",
        buyerName:
          typeof rec.buyerName === "string" ? rec.buyerName.trim().slice(0, 100) : "",
        partnerCode,
        pendingPlanId: rec.pendingPlanId,
        pendingOrderRef:
          typeof rec.pendingOrderRef === "string"
            ? rec.pendingOrderRef.trim().slice(0, 100)
            : undefined,
        capturedAtMs: typeof rec.capturedAtMs === "number" ? rec.capturedAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
      };
    }
  }

  if (obj.closings && typeof obj.closings === "object") {
    for (const [key, val] of Object.entries(obj.closings as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateServerClosingRecord>;
      const buyerEmail = normalizeEmail(rec.buyerEmail || key);
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) continue;
      const pricing = resolvePlanFromDurationOrId({ planId: rec.planId });
      const priceIdr =
        typeof rec.planPriceIdr === "number" && rec.planPriceIdr > 0
          ? Math.round(rec.planPriceIdr)
          : pricing.planPriceIdr;
      const commissionIdr =
        typeof rec.commissionIdr === "number" && rec.commissionIdr >= 0
          ? Math.round(rec.commissionIdr)
          : Math.round((priceIdr * AFFILIATE_DEFAULT_COMMISSION_RATE) / 100);

      base.closings[buyerEmail] = {
        id:
          typeof rec.id === "string" && rec.id.trim()
            ? rec.id.trim().slice(0, 80)
            : `aff_${buyerEmail}`,
        buyerEmail,
        buyerUid: typeof rec.buyerUid === "string" ? rec.buyerUid.trim().slice(0, 128) : "",
        buyerLabel:
          typeof rec.buyerLabel === "string" && rec.buyerLabel.trim()
            ? rec.buyerLabel.trim().slice(0, 60)
            : maskBuyerLabel(undefined, buyerEmail),
        partnerCode,
        partnerUid: typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "",
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : partnerCode,
        planId: pricing.planId,
        planLabel:
          typeof rec.planLabel === "string" && rec.planLabel.trim()
            ? rec.planLabel.trim().slice(0, 80)
            : pricing.planLabel,
        planPriceIdr: priceIdr,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        commissionIdr,
        status: "approved",
        source: "admin_activate",
        orderRef:
          typeof rec.orderRef === "string" && rec.orderRef.trim()
            ? rec.orderRef.trim().slice(0, 100)
            : "ADM-ACTIVATE",
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now(),
        approvedAtMs: typeof rec.approvedAtMs === "number" ? rec.approvedAtMs : Date.now(),
      };
    }
  }

  if (obj.payoutSettings && typeof obj.payoutSettings === "object") {
    for (const [key, val] of Object.entries(obj.payoutSettings as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliatePayoutSettingRecord>;
      const uid =
        typeof rec.partnerUid === "string" && rec.partnerUid.trim()
          ? rec.partnerUid.trim().slice(0, 128)
          : key.trim().slice(0, 128);
      if (!uid) continue;
      const payoutType: AffiliatePayoutType = rec.payoutType === "ewallet" ? "ewallet" : "bank";
      const providerName =
        typeof rec.providerName === "string" ? rec.providerName.trim().slice(0, 40) : "";
      const accountNumber =
        typeof rec.accountNumber === "string" ? rec.accountNumber.trim().slice(0, 40) : "";
      const accountHolderName =
        typeof rec.accountHolderName === "string"
          ? rec.accountHolderName.trim().slice(0, 100)
          : "";
      if (providerName.length < 2 || accountNumber.length < 5 || accountHolderName.length < 2) {
        continue;
      }
      base.payoutSettings[uid] = {
        partnerUid: uid,
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerCode: sanitizePartnerCode(rec.partnerCode),
        payoutType,
        providerName,
        accountNumber,
        accountHolderName,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
      };
    }
  }

  if (obj.withdrawals && typeof obj.withdrawals === "object") {
    for (const [key, val] of Object.entries(obj.withdrawals as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateWithdrawalRecord>;
      const id =
        typeof rec.id === "string" && rec.id.trim()
          ? rec.id.trim().slice(0, 80)
          : key.trim().slice(0, 80);
      const partnerUid =
        typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "";
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      const amountIdr =
        typeof rec.amountIdr === "number" && Number.isFinite(rec.amountIdr)
          ? Math.round(rec.amountIdr)
          : 0;
      if (!id || !partnerUid || amountIdr < 10000) continue;
      const status: AffiliateWithdrawalStatus =
        rec.status === "processing" ||
        rec.status === "completed" ||
        rec.status === "rejected"
          ? rec.status
          : "pending_admin";
      base.withdrawals[id] = {
        id,
        partnerUid,
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : partnerCode || "Mitra Superlingo",
        partnerCode,
        payoutType: rec.payoutType === "ewallet" ? "ewallet" : "bank",
        providerName:
          typeof rec.providerName === "string" ? rec.providerName.trim().slice(0, 40) : "",
        accountNumber:
          typeof rec.accountNumber === "string" ? rec.accountNumber.trim().slice(0, 40) : "",
        accountHolderName:
          typeof rec.accountHolderName === "string"
            ? rec.accountHolderName.trim().slice(0, 100)
            : "",
        amountIdr,
        status,
        partnerNote:
          typeof rec.partnerNote === "string" && rec.partnerNote.trim()
            ? rec.partnerNote.trim().slice(0, 200)
            : undefined,
        adminNote:
          typeof rec.adminNote === "string" && rec.adminNote.trim()
            ? rec.adminNote.trim().slice(0, 200)
            : undefined,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
        processedAtMs:
          typeof rec.processedAtMs === "number" && rec.processedAtMs > 0
            ? rec.processedAtMs
            : undefined,
      };
    }
  }

  base.updatedAtMs = typeof obj.updatedAtMs === "number" ? obj.updatedAtMs : Date.now();
  return base;
}

function mergeLedgers(
  remote: AffiliateLedgerStore,
  local: AffiliateLedgerStore
): AffiliateLedgerStore {
  const merged: AffiliateLedgerStore = {
    version: 1,
    partners: { ...remote.partners },
    attributions: { ...remote.attributions },
    closings: { ...remote.closings },
    payoutSettings: { ...remote.payoutSettings },
    withdrawals: { ...remote.withdrawals },
    updatedAtMs: Math.max(remote.updatedAtMs, local.updatedAtMs, Date.now()),
  };

  for (const [code, rec] of Object.entries(local.partners)) {
    const existing = merged.partners[code];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.partners[code] = rec;
    }
  }

  for (const [email, rec] of Object.entries(local.attributions)) {
    const existing = merged.attributions[email];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.attributions[email] = rec;
    }
  }

  for (const [email, rec] of Object.entries(local.closings)) {
    const existing = merged.closings[email];
    if (!existing) {
      merged.closings[email] = rec;
    } else if (existing.approvedAtMs > 0) {
      // Preserve earliest canonical approved closing to guarantee idempotency
      merged.closings[email] = existing;
    }
  }

  for (const [uid, rec] of Object.entries(local.payoutSettings)) {
    const existing = merged.payoutSettings[uid];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.payoutSettings[uid] = rec;
    }
  }

  for (const [id, rec] of Object.entries(local.withdrawals)) {
    const existing = merged.withdrawals[id];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.withdrawals[id] = rec;
    }
  }

  return merged;
}

async function readAffiliateLedger(
  env: SupabaseActivationEnv
): Promise<{ ledger: AffiliateLedgerStore; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return { ledger: memoryLedger, storageMode: "memory" };
  }

  try {
    const url = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=eq.${encodeURIComponent(
      AFFILIATE_LEDGER_MARKER_EMAIL
    )}&limit=1`;
    const res = await fetchWithTimeout(url, {
      method: "GET",
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      return { ledger: memoryLedger, storageMode: "memory" };
    }
    const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || !rows[0]) {
      return { ledger: memoryLedger, storageMode: "supabase" };
    }
    for (const candidate of [rows[0].plan_name, rows[0].name]) {
      if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
        try {
          const parsed = sanitizeLedgerPayload(JSON.parse(candidate));
          const merged = mergeLedgers(parsed, memoryLedger);
          memoryLedger = merged;
          return { ledger: merged, storageMode: "supabase" };
        } catch {
          // try next column
        }
      }
    }
    return { ledger: memoryLedger, storageMode: "supabase" };
  } catch {
    return { ledger: memoryLedger, storageMode: "memory" };
  }
}

async function writeAffiliateLedger(
  env: SupabaseActivationEnv,
  ledger: AffiliateLedgerStore
): Promise<"supabase" | "memory"> {
  ledger.updatedAtMs = Date.now();
  memoryLedger = ledger;

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return "memory";
  }

  const encoded = JSON.stringify(ledger);
  const nowIso = new Date().toISOString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const tryWrite = async (
    url: string,
    method: "PATCH" | "POST",
    body: Record<string, unknown>
  ): Promise<Response> => {
    const cur = { ...body };
    for (let i = 0; i < 5; i += 1) {
      const res = await fetchWithTimeout(url, {
        method,
        headers:
          method === "POST" && url.includes("on_conflict=")
            ? { ...headers, Prefer: "resolution=merge-duplicates,return=representation" }
            : headers,
        body: JSON.stringify(cur),
      });
      if (res.ok) return res;
      const errText = await res.clone().text().catch(() => "");
      if (res.status !== 400 && res.status !== 404) return res;
      let removed = false;
      for (const key of Object.keys(cur)) {
        if (key === sb.emailCol || key === "plan_name") continue;
        if (errText.includes(key)) {
          delete cur[key];
          removed = true;
        }
      }
      if (!removed) return res;
    }
    return fetchWithTimeout(url, { method, headers, body: JSON.stringify(cur) });
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=eq.${encodeURIComponent(
      AFFILIATE_LEDGER_MARKER_EMAIL
    )}`;
    const patchRes = await tryWrite(patchUrl, "PATCH", {
      plan_name: encoded,
      name: encoded,
      updated_at: nowIso,
    });
    if (patchRes.ok) {
      const rows = (await patchRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(rows) && rows.length > 0) {
        return "supabase";
      }
    }

    const upsertRes = await tryWrite(
      `${sb.baseUrl}/rest/v1/${sb.usersTable}?on_conflict=${sb.emailCol}`,
      "POST",
      {
        [sb.emailCol]: AFFILIATE_LEDGER_MARKER_EMAIL,
        status: "system_internal",
        subscription_status: "system_internal",
        is_premium: false,
        plan_name: encoded,
        name: encoded,
        created_at: nowIso,
        updated_at: nowIso,
      }
    );
    return upsertRes.ok ? "supabase" : "memory";
  } catch {
    return "memory";
  }
}

export async function registerAffiliatePartnerInStore(params: {
  env: SupabaseActivationEnv;
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName?: string;
}): Promise<{
  partner: AffiliatePartnerRecord;
  storageMode: "supabase" | "memory";
}> {
  const code = sanitizePartnerCode(params.partnerCode);
  if (!isValidPartnerCode(code)) {
    throw new Error("Kode mitra tidak valid.");
  }
  const cleanEmail = normalizeEmail(params.partnerEmail);
  const cleanUid = (params.partnerUid || "").trim().slice(0, 128);
  const cleanName =
    (params.partnerName || "").trim().slice(0, 100) ||
    cleanEmail.split("@")[0] ||
    code;

  const { ledger } = await readAffiliateLedger(params.env);
  const nowMs = Date.now();
  const existing = ledger.partners[code];

  // Prevent hijacking an existing code owned by a different user
  if (
    existing &&
    existing.partnerUid &&
    cleanUid &&
    existing.partnerUid !== cleanUid &&
    existing.partnerEmail &&
    cleanEmail &&
    existing.partnerEmail !== cleanEmail
  ) {
    return {
      partner: existing,
      storageMode: "memory",
    };
  }

  const nextRecord: AffiliatePartnerRecord = {
    partnerCode: code,
    partnerUid: cleanUid || existing?.partnerUid || "",
    partnerEmail: cleanEmail || existing?.partnerEmail || "",
    partnerName: cleanName || existing?.partnerName || code,
    commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
    createdAtMs: existing?.createdAtMs || nowMs,
    updatedAtMs: nowMs,
  };
  ledger.partners[code] = nextRecord;

  // Backfill partner info onto existing closings/recap items if they only had partnerCode earlier
  for (const closing of Object.values(ledger.closings)) {
    if (closing.partnerCode === code) {
      if (!closing.partnerUid && nextRecord.partnerUid) {
        closing.partnerUid = nextRecord.partnerUid;
      }
      if (!closing.partnerEmail && nextRecord.partnerEmail) {
        closing.partnerEmail = nextRecord.partnerEmail;
      }
      if (
        (!closing.partnerName || closing.partnerName === code) &&
        nextRecord.partnerName
      ) {
        closing.partnerName = nextRecord.partnerName;
      }
    }
  }

  const storageMode = await writeAffiliateLedger(params.env, ledger);
  return { partner: nextRecord, storageMode };
}

export async function recordBuyerAffiliateAttributionInStore(params: {
  env: SupabaseActivationEnv;
  buyerEmail: string;
  buyerUid?: string;
  buyerName?: string;
  partnerCode: string;
  pendingPlanId?: string | null;
  pendingOrderRef?: string | null;
}): Promise<{
  recorded: boolean;
  reason?: string;
  attribution?: AffiliateAttributionRecord;
  storageMode: "supabase" | "memory";
}> {
  const buyerEmail = normalizeEmail(params.buyerEmail);
  const partnerCode = sanitizePartnerCode(params.partnerCode);
  const buyerUid = (params.buyerUid || "").trim().slice(0, 128);
  const buyerName = (params.buyerName || "").trim().slice(0, 100);

  if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) {
    return { recorded: false, reason: "invalid_params", storageMode: "memory" };
  }

  const { ledger, storageMode: readMode } = await readAffiliateLedger(params.env);
  const partner = ledger.partners[partnerCode];

  // Prevent self-referral
  if (
    partner &&
    ((partner.partnerUid && buyerUid && partner.partnerUid === buyerUid) ||
      (partner.partnerEmail && partner.partnerEmail === buyerEmail))
  ) {
    return { recorded: false, reason: "self_referral", storageMode: readMode };
  }

  const existingAttribution = ledger.attributions[buyerEmail];
  const nowMs = Date.now();

  let safePendingPlanId: MayarPlanId | undefined = existingAttribution?.pendingPlanId;
  if (
    params.pendingPlanId === "30_days" ||
    params.pendingPlanId === "60_days" ||
    params.pendingPlanId === "90_days" ||
    params.pendingPlanId === "180_days" ||
    params.pendingPlanId === "365_days" ||
    params.pendingPlanId === "test_1_day"
  ) {
    safePendingPlanId = params.pendingPlanId;
  }

  // First-touch attribution wins for partnerCode so attribution cannot be overwritten later
  const resolvedPartnerCode = existingAttribution?.partnerCode || partnerCode;
  const nextAttr: AffiliateAttributionRecord = {
    buyerEmail,
    buyerUid: buyerUid || existingAttribution?.buyerUid || "",
    buyerName: buyerName || existingAttribution?.buyerName || "",
    partnerCode: resolvedPartnerCode,
    pendingPlanId: safePendingPlanId,
    pendingOrderRef:
      (params.pendingOrderRef || "").trim().slice(0, 100) ||
      existingAttribution?.pendingOrderRef,
    capturedAtMs: existingAttribution?.capturedAtMs || nowMs,
    updatedAtMs: nowMs,
  };

  ledger.attributions[buyerEmail] = nextAttr;
  const writeMode = await writeAffiliateLedger(params.env, ledger);
  return {
    recorded: true,
    attribution: nextAttr,
    storageMode: writeMode,
  };
}

export async function approveAffiliateCommissionForAdminActivation(params: {
  env: SupabaseActivationEnv;
  buyerEmail: string;
  buyerName?: string;
  durationDays: number;
  planId?: string | null;
}): Promise<AdminActivationCommissionResult> {
  const cleanEmail = normalizeEmail(params.buyerEmail);
  if (!isValidEmail(cleanEmail)) {
    return {
      credited: false,
      duplicatePrevented: false,
      commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
      storageMode: "memory",
    };
  }

  const { ledger, storageMode: readMode } = await readAffiliateLedger(params.env);

  // Strict anti-duplication: if an approved closing already exists for this buyer, return immediately without adding commission
  const existingClosing = ledger.closings[cleanEmail];
  if (existingClosing && existingClosing.status === "approved") {
    return {
      credited: false,
      duplicatePrevented: true,
      partnerCode: existingClosing.partnerCode,
      partnerName: existingClosing.partnerName,
      partnerEmail: existingClosing.partnerEmail,
      planId: existingClosing.planId,
      planLabel: existingClosing.planLabel,
      planPriceIdr: existingClosing.planPriceIdr,
      commissionRate: existingClosing.commissionRate,
      commissionIdr: existingClosing.commissionIdr,
      closing: existingClosing,
      storageMode: readMode,
    };
  }

  const attribution = ledger.attributions[cleanEmail];
  if (!attribution || !isValidPartnerCode(attribution.partnerCode)) {
    return {
      credited: false,
      duplicatePrevented: false,
      commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
      storageMode: readMode,
    };
  }

  const partner = ledger.partners[attribution.partnerCode];
  if (
    partner &&
    ((partner.partnerEmail && partner.partnerEmail === cleanEmail) ||
      (partner.partnerUid && attribution.buyerUid && partner.partnerUid === attribution.buyerUid))
  ) {
    return {
      credited: false,
      duplicatePrevented: false,
      commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
      storageMode: readMode,
    };
  }

  const pricing = resolvePlanFromDurationOrId({
    planId: params.planId,
    durationDays: params.durationDays,
  });

  const nowMs = Date.now();
  const safeOrderRef =
    attribution.pendingOrderRef ||
    `ADM-${Math.round(params.durationDays)}D-${nowMs.toString(36).slice(-5).toUpperCase()}`;

  const closingRecord: AffiliateServerClosingRecord = {
    id: `aff_${cleanEmail}_${nowMs.toString(36)}`,
    buyerEmail: cleanEmail,
    buyerUid: attribution.buyerUid || "",
    buyerLabel: maskBuyerLabel(
      params.buyerName || attribution.buyerName,
      cleanEmail
    ),
    partnerCode: attribution.partnerCode,
    partnerUid: partner?.partnerUid || "",
    partnerEmail: partner?.partnerEmail || "",
    partnerName: partner?.partnerName || attribution.partnerCode,
    planId: pricing.planId,
    planLabel: pricing.planLabel,
    planPriceIdr: pricing.planPriceIdr,
    commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
    commissionIdr: pricing.commissionIdr,
    status: "approved",
    source: "admin_activate",
    orderRef: safeOrderRef,
    createdAtMs: attribution.capturedAtMs || nowMs,
    approvedAtMs: nowMs,
  };

  ledger.closings[cleanEmail] = closingRecord;
  const writeMode = await writeAffiliateLedger(params.env, ledger);

  return {
    credited: true,
    duplicatePrevented: false,
    partnerCode: closingRecord.partnerCode,
    partnerName: closingRecord.partnerName,
    partnerEmail: closingRecord.partnerEmail,
    planId: closingRecord.planId,
    planLabel: closingRecord.planLabel,
    planPriceIdr: closingRecord.planPriceIdr,
    commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
    commissionIdr: closingRecord.commissionIdr,
    closing: closingRecord,
    storageMode: writeMode,
  };
}

export async function getAffiliateRecapForAdmin(
  env: SupabaseActivationEnv
): Promise<AdminAffiliateRecapPayload> {
  const { ledger, storageMode } = await readAffiliateLedger(env);

  const referralCountByPartner = new Map<string, Set<string>>();
  for (const attr of Object.values(ledger.attributions)) {
    const set = referralCountByPartner.get(attr.partnerCode) || new Set<string>();
    set.add(attr.buyerEmail);
    referralCountByPartner.set(attr.partnerCode, set);
  }

  const closingsByPartner = new Map<string, AffiliateServerClosingRecord[]>();
  const allClosings: AffiliateServerClosingRecord[] = [];
  for (const closing of Object.values(ledger.closings)) {
    const partnerMeta = ledger.partners[closing.partnerCode];
    const enriched: AffiliateServerClosingRecord = partnerMeta
      ? {
          ...closing,
          partnerUid: closing.partnerUid || partnerMeta.partnerUid,
          partnerEmail: closing.partnerEmail || partnerMeta.partnerEmail,
          partnerName:
            closing.partnerName && closing.partnerName !== closing.partnerCode
              ? closing.partnerName
              : partnerMeta.partnerName,
        }
      : closing;
    allClosings.push(enriched);

    const list = closingsByPartner.get(enriched.partnerCode) || [];
    list.push(enriched);
    closingsByPartner.set(enriched.partnerCode, list);

    const refSet = referralCountByPartner.get(enriched.partnerCode) || new Set<string>();
    refSet.add(enriched.buyerEmail);
    referralCountByPartner.set(enriched.partnerCode, refSet);
  }

  allClosings.sort((a, b) => b.approvedAtMs - a.approvedAtMs);

  const allPartnerCodes = new Set<string>([
    ...Object.keys(ledger.partners),
    ...Array.from(closingsByPartner.keys()),
    ...Array.from(referralCountByPartner.keys()),
  ]);

  const partners: AffiliatePartnerSummaryItem[] = [];
  let totalVolumeIdr = 0;
  let totalCommissionIdr = 0;
  let partnersWithClosings = 0;

  for (const code of allPartnerCodes) {
    const meta = ledger.partners[code];
    const partnerClosings = (closingsByPartner.get(code) || []).sort(
      (a, b) => b.approvedAtMs - a.approvedAtMs
    );
    const partnerVolume = partnerClosings.reduce(
      (sum, item) => sum + (item.planPriceIdr || 0),
      0
    );
    const partnerCommission = partnerClosings.reduce(
      (sum, item) => sum + (item.commissionIdr || 0),
      0
    );

    if (partnerClosings.length > 0) {
      partnersWithClosings += 1;
    }
    totalVolumeIdr += partnerVolume;
    totalCommissionIdr += partnerCommission;

    partners.push({
      partnerCode: code,
      partnerUid: meta?.partnerUid || partnerClosings[0]?.partnerUid || "",
      partnerEmail: meta?.partnerEmail || partnerClosings[0]?.partnerEmail || "",
      partnerName: meta?.partnerName || partnerClosings[0]?.partnerName || code,
      commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
      closingCount: partnerClosings.length,
      referredUserCount: referralCountByPartner.get(code)?.size || partnerClosings.length,
      totalVolumeIdr: partnerVolume,
      totalCommissionIdr: partnerCommission,
      lastClosingAtMs: partnerClosings[0]?.approvedAtMs || null,
      closings: partnerClosings,
    });
  }

  partners.sort((a, b) => {
    if (b.totalCommissionIdr !== a.totalCommissionIdr) {
      return b.totalCommissionIdr - a.totalCommissionIdr;
    }
    if (b.closingCount !== a.closingCount) {
      return b.closingCount - a.closingCount;
    }
    return (b.lastClosingAtMs || 0) - (a.lastClosingAtMs || 0);
  });

  const withdrawals = Object.values(ledger.withdrawals).sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );
  let pendingWithdrawalsCount = 0;
  let pendingWithdrawalsIdr = 0;
  for (const w of withdrawals) {
    if (w.status === "pending_admin" || w.status === "processing") {
      pendingWithdrawalsCount += 1;
      pendingWithdrawalsIdr += w.amountIdr || 0;
    }
  }

  return {
    storageMode,
    totals: {
      totalPartners: partners.length,
      partnersWithClosings,
      totalClosings: allClosings.length,
      totalVolumeIdr,
      totalCommissionIdr,
      pendingWithdrawalsCount,
      pendingWithdrawalsIdr,
    },
    partners,
    recentClosings: allClosings.slice(0, 50),
    withdrawals,
    fetchedAt: new Date().toISOString(),
  };
}

function findPartnerMatchesForIdentity(
  ledger: AffiliateLedgerStore,
  cleanUid: string,
  cleanEmail: string
): {
  matchedPartnerCodes: Set<string>;
  matchedPartnerName: string;
} {
  const matchedPartnerCodes = new Set<string>();
  let matchedPartnerName = "";
  for (const partner of Object.values(ledger.partners)) {
    if (
      (cleanUid && partner.partnerUid && partner.partnerUid === cleanUid) ||
      (cleanEmail && partner.partnerEmail && partner.partnerEmail === cleanEmail)
    ) {
      matchedPartnerCodes.add(partner.partnerCode);
      if (!matchedPartnerName && partner.partnerName) {
        matchedPartnerName = partner.partnerName;
      }
    }
  }
  return { matchedPartnerCodes, matchedPartnerName };
}

export async function saveAffiliatePayoutSettingInStore(params: {
  env: SupabaseActivationEnv;
  uid: string;
  email: string;
  partnerCode?: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
}): Promise<{
  payoutSetting: AffiliatePayoutSettingRecord;
  storageMode: "supabase" | "memory";
}> {
  const cleanUid = (params.uid || "").trim().slice(0, 128);
  const cleanEmail = normalizeEmail(params.email);
  const payoutType: AffiliatePayoutType = params.payoutType === "ewallet" ? "ewallet" : "bank";
  const providerName = (params.providerName || "").trim().slice(0, 40);
  const accountNumber = (params.accountNumber || "").trim().slice(0, 40);
  const accountHolderName = (params.accountHolderName || "").trim().slice(0, 100);

  if (!cleanUid) {
    throw new Error("Sesi mitra tidak valid.");
  }
  if (providerName.length < 2) {
    throw new Error("Nama Bank / E-Wallet minimal 2 karakter.");
  }
  if (!/^[a-zA-Z0-9\s\-+]{5,40}$/.test(accountNumber)) {
    throw new Error("Nomor rekening atau nomor HP E-Wallet harus 5-40 karakter valid.");
  }
  if (accountHolderName.length < 2) {
    throw new Error("Nama pemilik rekening / akun wajib diisi.");
  }

  const { ledger } = await readAffiliateLedger(params.env);
  const { matchedPartnerCodes } = findPartnerMatchesForIdentity(ledger, cleanUid, cleanEmail);
  const resolvedCode =
    sanitizePartnerCode(params.partnerCode) || Array.from(matchedPartnerCodes)[0] || "";

  const existing = ledger.payoutSettings[cleanUid];
  const nowMs = Date.now();
  const nextSetting: AffiliatePayoutSettingRecord = {
    partnerUid: cleanUid,
    partnerEmail: cleanEmail || existing?.partnerEmail || "",
    partnerCode: resolvedCode || existing?.partnerCode || "",
    payoutType,
    providerName,
    accountNumber,
    accountHolderName,
    createdAtMs: existing?.createdAtMs || nowMs,
    updatedAtMs: nowMs,
  };

  ledger.payoutSettings[cleanUid] = nextSetting;
  const storageMode = await writeAffiliateLedger(params.env, ledger);
  return { payoutSetting: nextSetting, storageMode };
}

export async function requestAffiliateWithdrawalInStore(params: {
  env: SupabaseActivationEnv;
  uid: string;
  email: string;
  partnerName?: string;
  partnerCode?: string;
  amountIdr: number;
  withdrawalId?: string;
  note?: string;
}): Promise<{
  withdrawal: AffiliateWithdrawalRecord;
  availableBalanceIdr: number;
  storageMode: "supabase" | "memory";
}> {
  const cleanUid = (params.uid || "").trim().slice(0, 128);
  const cleanEmail = normalizeEmail(params.email);
  const requestedAmount = Math.round(Number(params.amountIdr) || 0);
  const cleanNote = typeof params.note === "string" ? params.note.trim().slice(0, 200) : "";

  if (!cleanUid) {
    throw new Error("Sesi mitra tidak valid.");
  }
  if (!Number.isFinite(requestedAmount) || requestedAmount < 10000) {
    throw new Error("Minimal pengajuan penarikan komisi adalah Rp 10.000.");
  }
  if (requestedAmount > 100_000_000) {
    throw new Error("Nominal penarikan melebihi batas per transaksi.");
  }

  const { ledger } = await readAffiliateLedger(params.env);
  const payoutSetting =
    ledger.payoutSettings[cleanUid] ||
    Object.values(ledger.payoutSettings).find(
      (item) => cleanEmail && item.partnerEmail === cleanEmail
    );

  if (!payoutSetting) {
    throw new Error("Simpan data Rekening Bank atau E-Wallet terlebih dahulu sebelum menarik komisi.");
  }

  const { matchedPartnerCodes, matchedPartnerName } = findPartnerMatchesForIdentity(
    ledger,
    cleanUid,
    cleanEmail
  );
  const requestedCode = sanitizePartnerCode(params.partnerCode);
  if (requestedCode) {
    matchedPartnerCodes.add(requestedCode);
  }

  let approvedTotalIdr = 0;
  for (const item of Object.values(ledger.closings)) {
    const matchesOwner =
      (cleanUid && item.partnerUid && item.partnerUid === cleanUid) ||
      (cleanEmail && item.partnerEmail && item.partnerEmail === cleanEmail) ||
      matchedPartnerCodes.has(item.partnerCode);
    if (matchesOwner && item.status === "approved") {
      approvedTotalIdr += item.commissionIdr || 0;
    }
  }

  let committedWithdrawalsIdr = 0;
  for (const wd of Object.values(ledger.withdrawals)) {
    const matchesOwner =
      (cleanUid && wd.partnerUid === cleanUid) ||
      (cleanEmail && wd.partnerEmail === cleanEmail);
    if (matchesOwner && wd.status !== "rejected") {
      committedWithdrawalsIdr += wd.amountIdr || 0;
    }
  }

  const availableBeforeIdr = Math.max(0, approvedTotalIdr - committedWithdrawalsIdr);
  if (requestedAmount > availableBeforeIdr) {
    throw new Error(
      `Saldo komisi tersedia (${availableBeforeIdr.toLocaleString("id-ID")}) tidak mencukupi untuk penarikan ini.`
    );
  }

  const resolvedCode =
    requestedCode || payoutSetting.partnerCode || Array.from(matchedPartnerCodes)[0] || "mitra";
  const resolvedPartnerName =
    (params.partnerName || "").trim().slice(0, 100) ||
    matchedPartnerName ||
    payoutSetting.accountHolderName ||
    cleanEmail.split("@")[0] ||
    resolvedCode;

  const nowMs = Date.now();
  const safeId =
    typeof params.withdrawalId === "string" && /^[a-zA-Z0-9_-]{6,80}$/.test(params.withdrawalId.trim())
      ? params.withdrawalId.trim()
      : `wd_${cleanUid.slice(0, 10)}_${nowMs.toString(36)}`;

  if (ledger.withdrawals[safeId]) {
    return {
      withdrawal: ledger.withdrawals[safeId],
      availableBalanceIdr: availableBeforeIdr,
      storageMode: "memory",
    };
  }

  const withdrawal: AffiliateWithdrawalRecord = {
    id: safeId,
    partnerUid: cleanUid,
    partnerEmail: cleanEmail || payoutSetting.partnerEmail,
    partnerName: resolvedPartnerName,
    partnerCode: resolvedCode,
    payoutType: payoutSetting.payoutType,
    providerName: payoutSetting.providerName,
    accountNumber: payoutSetting.accountNumber,
    accountHolderName: payoutSetting.accountHolderName,
    amountIdr: requestedAmount,
    status: "pending_admin",
    ...(cleanNote ? { partnerNote: cleanNote } : {}),
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };

  ledger.withdrawals[safeId] = withdrawal;
  const storageMode = await writeAffiliateLedger(params.env, ledger);
  return {
    withdrawal,
    availableBalanceIdr: Math.max(0, availableBeforeIdr - requestedAmount),
    storageMode,
  };
}

export async function updateAffiliateWithdrawalStatusByAdmin(params: {
  env: SupabaseActivationEnv;
  withdrawalId: string;
  status: AffiliateWithdrawalStatus;
  adminNote?: string;
}): Promise<{
  withdrawal: AffiliateWithdrawalRecord;
  storageMode: "supabase" | "memory";
}> {
  const cleanId = (params.withdrawalId || "").trim().slice(0, 80);
  if (!cleanId) {
    throw new Error("ID pengajuan penarikan tidak valid.");
  }
  const nextStatus: AffiliateWithdrawalStatus =
    params.status === "processing" ||
    params.status === "completed" ||
    params.status === "rejected"
      ? params.status
      : "pending_admin";

  const { ledger } = await readAffiliateLedger(params.env);
  const existing = ledger.withdrawals[cleanId];
  if (!existing) {
    throw new Error("Data pengajuan penarikan komisi tidak ditemukan.");
  }

  const nowMs = Date.now();
  const cleanAdminNote =
    typeof params.adminNote === "string" ? params.adminNote.trim().slice(0, 200) : "";

  const updated: AffiliateWithdrawalRecord = {
    ...existing,
    status: nextStatus,
    adminNote: cleanAdminNote || existing.adminNote,
    updatedAtMs: nowMs,
    processedAtMs:
      nextStatus === "completed" || nextStatus === "rejected" || nextStatus === "processing"
        ? nowMs
        : existing.processedAtMs,
  };

  ledger.withdrawals[cleanId] = updated;
  const storageMode = await writeAffiliateLedger(params.env, ledger);
  return { withdrawal: updated, storageMode };
}

export async function getOwnAffiliateClosingsForPartner(params: {
  env: SupabaseActivationEnv;
  uid: string;
  email: string;
}): Promise<{
  partnerCode: string | null;
  closings: OwnPartnerClosingPublicItem[];
  payoutSetting: AffiliatePayoutSettingRecord | null;
  withdrawals: AffiliateWithdrawalRecord[];
  storageMode: "supabase" | "memory";
}> {
  const cleanUid = (params.uid || "").trim();
  const cleanEmail = normalizeEmail(params.email);
  const { ledger, storageMode } = await readAffiliateLedger(params.env);

  const { matchedPartnerCodes } = findPartnerMatchesForIdentity(ledger, cleanUid, cleanEmail);

  const closings: OwnPartnerClosingPublicItem[] = [];
  for (const item of Object.values(ledger.closings)) {
    const matchesOwner =
      (cleanUid && item.partnerUid && item.partnerUid === cleanUid) ||
      (cleanEmail && item.partnerEmail && item.partnerEmail === cleanEmail) ||
      matchedPartnerCodes.has(item.partnerCode);

    if (!matchesOwner) continue;
    matchedPartnerCodes.add(item.partnerCode);

    closings.push({
      id: item.id,
      buyerUid: item.buyerUid || item.id,
      buyerLabel: item.buyerLabel,
      partnerCode: item.partnerCode,
      partnerUid: cleanUid || item.partnerUid,
      planId: item.planId,
      planLabel: item.planLabel,
      planPriceIdr: item.planPriceIdr,
      commissionRate: item.commissionRate,
      commissionIdr: item.commissionIdr,
      status: "approved",
      orderRef: item.orderRef,
      approvedAtMs: item.approvedAtMs,
    });
  }

  closings.sort((a, b) => b.approvedAtMs - a.approvedAtMs);
  const firstCode = Array.from(matchedPartnerCodes)[0] || null;

  const payoutSetting =
    (cleanUid ? ledger.payoutSettings[cleanUid] : undefined) ||
    Object.values(ledger.payoutSettings).find(
      (item) => cleanEmail && item.partnerEmail === cleanEmail
    ) ||
    null;

  const withdrawals = Object.values(ledger.withdrawals)
    .filter(
      (item) =>
        (cleanUid && item.partnerUid === cleanUid) ||
        (cleanEmail && item.partnerEmail === cleanEmail) ||
        matchedPartnerCodes.has(item.partnerCode)
    )
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  return {
    partnerCode: firstCode,
    closings,
    payoutSetting,
    withdrawals,
    storageMode,
  };
}

export async function resolveAffiliatePartnerPublicInfo(params: {
  env: SupabaseActivationEnv;
  partnerCode?: string | null;
  buyerEmail?: string | null;
}): Promise<{
  found: boolean;
  partnerCode: string;
  partnerName: string;
} | null> {
  try {
    const requestedCode = sanitizePartnerCode(params.partnerCode);
    const buyerEmail = normalizeEmail(params.buyerEmail);
    if (!isValidPartnerCode(requestedCode) && !isValidEmail(buyerEmail)) {
      return null;
    }

    const { ledger } = await readAffiliateLedger(params.env);

    let resolvedCode = isValidPartnerCode(requestedCode) ? requestedCode : "";
    if (!resolvedCode && isValidEmail(buyerEmail)) {
      const attr = ledger.attributions[buyerEmail];
      const closing = ledger.closings[buyerEmail];
      const attributedCode = sanitizePartnerCode(attr?.partnerCode || closing?.partnerCode);
      if (isValidPartnerCode(attributedCode)) {
        resolvedCode = attributedCode;
      }
    }

    if (!isValidPartnerCode(resolvedCode)) {
      return null;
    }

    const partner = ledger.partners[resolvedCode];
    if (partner?.partnerName && partner.partnerName.trim()) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: partner.partnerName.trim().slice(0, 100),
      };
    }

    const closingWithPartner = Object.values(ledger.closings).find(
      (item) =>
        item.partnerCode === resolvedCode &&
        typeof item.partnerName === "string" &&
        item.partnerName.trim().length > 0 &&
        item.partnerName.trim().toLowerCase() !== resolvedCode
    );
    if (closingWithPartner?.partnerName) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: closingWithPartner.partnerName.trim().slice(0, 100),
      };
    }

    const withdrawalWithPartner = Object.values(ledger.withdrawals).find(
      (item) =>
        item.partnerCode === resolvedCode &&
        typeof item.partnerName === "string" &&
        item.partnerName.trim().length > 0 &&
        item.partnerName.trim().toLowerCase() !== resolvedCode
    );
    if (withdrawalWithPartner?.partnerName) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: withdrawalWithPartner.partnerName.trim().slice(0, 100),
      };
    }

    return {
      found: false,
      partnerCode: resolvedCode,
      partnerName: "",
    };
  } catch {
    return null;
  }
}

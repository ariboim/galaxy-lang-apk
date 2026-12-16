export type MayarPlanId =
  | "test_1_day"
  | "30_days"
  | "60_days"
  | "90_days"
  | "180_days"
  | "365_days"
  | "family_30_days";

export interface MayarSubscriptionPlan {
  id: MayarPlanId;
  label: string;
  shortLabel: string;
  durationDays: number;
  priceIdr: number;
  priceLabel: string;
  detail: string;
  paymentUrl: string;
}

export const MAYAR_PAYMENT_LINKS: Record<MayarPlanId, string> = {
  test_1_day: "https://indo-digital.myr.id/plink/mode-test-1000",
  "30_days": "https://indo-digital.myr.id/plink/link-pembayaran-langganan-30-hari",
  "60_days": "https://indo-digital.myr.id/plink/link-pembayaran-langganan-30-hari",
  "90_days": "https://indo-digital.myr.id/plink/link-pembayaran-superlingo-90-hari",
  "180_days": "https://indo-digital.myr.id/plink/link-pembayaran-superlingo-180-hari",
  "365_days": "https://indo-digital.myr.id/plink/link-pembayaran-superlingo-365-hari",
  family_30_days: "https://indo-digital.myr.id/pl/link-pembayaran-family-pack",
};

export const MAYAR_SUBSCRIPTION_PLANS: MayarSubscriptionPlan[] = [
  {
    id: "30_days",
    label: "Berlangganan 30 Hari",
    shortLabel: "30 Hari",
    durationDays: 30,
    priceIdr: 150000,
    priceLabel: "Rp 150.000",
    detail: "Akses penuh 30 hari",
    paymentUrl: MAYAR_PAYMENT_LINKS["30_days"],
  },
  {
    id: "90_days",
    label: "Berlangganan 90 Hari",
    shortLabel: "90 Hari",
    durationDays: 90,
    priceIdr: 350000,
    priceLabel: "Rp 350.000",
    detail: "Lebih hemat · Akses penuh 90 hari",
    paymentUrl: MAYAR_PAYMENT_LINKS["90_days"],
  },
  {
    id: "180_days",
    label: "Berlangganan 6 Bulan (180 Hari)",
    shortLabel: "180 Hari",
    durationDays: 180,
    priceIdr: 600000,
    priceLabel: "Rp 600.000",
    detail: "Paket favorit · Akses penuh 180 hari",
    paymentUrl: MAYAR_PAYMENT_LINKS["180_days"],
  },
  {
    id: "365_days",
    label: "Berlangganan 1 Tahun (365 Hari)",
    shortLabel: "365 Hari",
    durationDays: 365,
    priceIdr: 1500000,
    priceLabel: "Rp 1.500.000",
    detail: "Akses tahunan · Penuh 365 hari",
    paymentUrl: MAYAR_PAYMENT_LINKS["365_days"],
  },
  {
    id: "family_30_days",
    label: "Family Pack — Rp 300.000 / bulan",
    shortLabel: "30 Hari · 6 Akun",
    durationDays: 30,
    priceIdr: 300000,
    priceLabel: "Rp 300.000",
    detail:
      "Paket Rombongan / Grup hingga 6 Akun (Hemat! Hanya Rp 50.000/orang) • Bebas invite anggota via email",
    paymentUrl: MAYAR_PAYMENT_LINKS["family_30_days"],
  },
];

export const MAYAR_TEST_PLAN: MayarSubscriptionPlan = {
  id: "test_1_day",
  label: "Paket Testing Rp 1.000 (1 Hari)",
  shortLabel: "1 Hari",
  durationDays: 1,
  priceIdr: 1000,
  priceLabel: "Rp 1.000",
  detail: "Mode test admin · Uji webhook & aktivasi otomatis 1 hari",
  paymentUrl: MAYAR_PAYMENT_LINKS["test_1_day"],
};

export const MAYAR_ADMIN_60_PLAN: MayarSubscriptionPlan = {
  id: "60_days",
  label: "Superlingo Premium (60 Hari)",
  shortLabel: "60 Hari",
  durationDays: 60,
  priceIdr: 280000,
  priceLabel: "Rp 280.000",
  detail: "Aktivasi Premium 60 hari",
  paymentUrl: MAYAR_PAYMENT_LINKS["30_days"],
};

export function getMayarPlan(planId: string | undefined | null): MayarSubscriptionPlan {
  const clean = typeof planId === "string" ? planId.trim().toLowerCase() : "";
  if (clean === "test_1_day") {
    return MAYAR_TEST_PLAN;
  }
  if (clean === "60_days") {
    return MAYAR_ADMIN_60_PLAN;
  }
  if (
    clean === "family_30_days" ||
    clean === "family" ||
    clean === "family_pack" ||
    clean === "family-pack" ||
    clean.includes("family")
  ) {
    return (
      MAYAR_SUBSCRIPTION_PLANS.find((plan) => plan.id === "family_30_days") ||
      MAYAR_SUBSCRIPTION_PLANS[0]
    );
  }
  const match = MAYAR_SUBSCRIPTION_PLANS.find((plan) => plan.id === clean);
  return match || MAYAR_SUBSCRIPTION_PLANS[0];
}

export function buildMayarCheckoutUrl(
  planId: MayarPlanId | string,
  customer?: { email?: string; name?: string }
): string {
  const plan = getMayarPlan(planId);
  const targetUrl =
    plan.id === "family_30_days"
      ? MAYAR_PAYMENT_LINKS.family_30_days
      : plan.paymentUrl;
  const url = new URL(targetUrl);
  const cleanEmail = customer?.email?.trim();
  const cleanName = customer?.name?.trim();
  if (cleanEmail) {
    url.searchParams.set("email", cleanEmail);
  }
  if (cleanName) {
    url.searchParams.set("name", cleanName.slice(0, 100));
  }
  return url.toString();
}

export interface VerifiedMayarPayment {
  transactionId: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  amount: number;
  planId: MayarPlanId;
  paidAt: number;
  expiresAt?: number;
  durationDays?: number;
  source: "mayar_webhook" | "mayar_api" | "supabase_db" | "admin_manual";
}

const verifiedPaymentsByEmail = new Map<string, VerifiedMayarPayment[]>();
const verifiedPaymentsByTxId = new Map<string, VerifiedMayarPayment>();
const accountResetCutoffByEmail = new Map<string, number>();

export const ACCOUNT_RESET_MARKER_PREFIX = "__superlingo_reset__:";

export function toAccountResetMarkerEmail(email: string): string {
  return `${ACCOUNT_RESET_MARKER_PREFIX}${email.trim().toLowerCase()}@internal.local`;
}

export function setAccountResetCutoffMs(email: string, resetAtMs: number): void {
  const clean = email.trim().toLowerCase();
  if (!clean || !Number.isFinite(resetAtMs) || resetAtMs <= 0) return;
  const prev = accountResetCutoffByEmail.get(clean) || 0;
  if (resetAtMs > prev) {
    accountResetCutoffByEmail.set(clean, resetAtMs);
  }
}

export function getAccountResetCutoffMsFromMemory(email: string): number {
  const clean = email.trim().toLowerCase();
  if (!clean) return 0;
  return accountResetCutoffByEmail.get(clean) || 0;
}

export function recordAdminActivatedPayment(params: {
  email: string;
  name?: string;
  planId: MayarPlanId;
  durationDays: number;
  activatedAt: number;
  expiresAt: number;
}): VerifiedMayarPayment {
  const email = params.email.trim().toLowerCase();
  const plan = getMayarPlan(params.planId);
  const cutoff = getAccountResetCutoffMsFromMemory(email);
  const safePaidAt = Math.max(params.activatedAt, cutoff > 0 ? cutoff + 1 : 0);
  const record: VerifiedMayarPayment = {
    transactionId: `ADM-${Date.now()}`,
    customerId: "",
    customerEmail: email,
    customerName: (params.name || "").trim().slice(0, 100),
    amount: plan.priceIdr,
    planId: plan.id,
    paidAt: safePaidAt,
    expiresAt: params.expiresAt,
    durationDays: params.durationDays,
    source: "admin_manual",
  };
  const existing = verifiedPaymentsByEmail.get(email) || [];
  verifiedPaymentsByEmail.set(email, [record, ...existing].slice(0, 20));
  return record;
}

export function getLatestVerifiedPaymentForEmail(
  email: string,
  nowMs = Date.now(),
  resetCutoffMs?: number
): VerifiedMayarPayment | null {
  const clean = email.trim().toLowerCase();
  if (!clean) return null;
  const effectiveCutoff = Math.max(resetCutoffMs ?? 0, getAccountResetCutoffMsFromMemory(clean));
  const list = verifiedPaymentsByEmail.get(clean);
  if (!list || list.length === 0) return null;
  for (const item of list) {
    if (effectiveCutoff > 0 && item.paidAt <= effectiveCutoff) {
      continue;
    }
    if (!item.expiresAt || item.expiresAt > nowMs) {
      return item;
    }
  }
  return null;
}

export function clearVerifiedPaymentForEmail(email: string): void {
  const clean = email.trim().toLowerCase();
  if (!clean) return;
  const existing = verifiedPaymentsByEmail.get(clean);
  if (existing) {
    for (const item of existing) {
      if (item.transactionId) {
        verifiedPaymentsByTxId.delete(item.transactionId);
      }
    }
    verifiedPaymentsByEmail.delete(clean);
  }
  for (const [txId, payment] of verifiedPaymentsByTxId.entries()) {
    if (payment.customerEmail.trim().toLowerCase() === clean) {
      verifiedPaymentsByTxId.delete(txId);
    }
  }
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isMayarPaidStatus(rawStatus: unknown): boolean {
  if (rawStatus === true) return true;
  if (typeof rawStatus !== "string") return false;
  const normalized = rawStatus.trim().toLowerCase();
  return (
    normalized === "paid" ||
    normalized === "success" ||
    normalized === "settled" ||
    normalized === "settlement" ||
    normalized === "completed" ||
    normalized === "capture"
  );
}

export function resolvePlanFromAmountAndHint(
  amount: number,
  hintText = ""
): MayarPlanId {
  const lower = hintText.toLowerCase();
  if (
    lower.includes("mode-test-1000") ||
    lower.includes("test-1000") ||
    lower.includes("test 1000") ||
    (amount > 0 && amount < 10000)
  ) {
    return "test_1_day";
  }
  if (
    lower.includes("family") ||
    lower.includes("rombongan") ||
    lower.includes("grup") ||
    (amount >= 295000 && amount < 340000)
  ) {
    return "family_30_days";
  }
  if (lower.includes("365") || amount >= 1500000) return "365_days";
  if (lower.includes("180") || amount >= 600000) return "180_days";
  if (lower.includes("90") || amount >= 350000) return "90_days";
  return "30_days";
}

function normalizeTimestampMs(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === "string" && raw.trim()) {
    const asNum = Number(raw);
    if (Number.isFinite(asNum)) {
      return asNum < 1e12 ? asNum * 1000 : asNum;
    }
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

function extractAmount(record: Record<string, unknown>): number {
  const candidates = [
    record.amount,
    record.nominal,
    record.totalAmount,
    record.grossAmount,
    record.nettAmount,
    record.netAmount,
  ];
  for (const c of candidates) {
    const num = typeof c === "number" ? c : typeof c === "string" ? Number(c) : NaN;
    if (Number.isFinite(num) && num > 0) {
      return Math.round(num);
    }
  }
  return 0;
}

function extractCustomerEmail(record: Record<string, unknown>): string {
  const customerObj =
    typeof record.customer === "object" && record.customer !== null
      ? (record.customer as Record<string, unknown>)
      : null;
  const candidates = [
    record.customerEmail,
    record.customer_email,
    record.email,
    customerObj?.email,
    customerObj?.customerEmail,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.includes("@")) {
      return c.trim().toLowerCase();
    }
  }
  return "";
}

function extractCustomerId(record: Record<string, unknown>): string {
  const customerObj =
    typeof record.customer === "object" && record.customer !== null
      ? (record.customer as Record<string, unknown>)
      : null;
  const candidates = [
    record.customerId,
    record.customer_id,
    customerObj?.id,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return c.trim().slice(0, 128);
    }
  }
  return "";
}

function extractTransactionId(record: Record<string, unknown>): string {
  const candidates = [
    record.transactionId,
    record.transaction_id,
    record.paymentId,
    record.id,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return c.trim().slice(0, 128);
    }
  }
  return `MYR-${Date.now()}`;
}

export function recordMayarWebhookPayload(payload: unknown): VerifiedMayarPayment | null {
  if (typeof payload !== "object" || payload === null) return null;
  const root = payload as Record<string, unknown>;
  const eventName = typeof root.event === "string" ? root.event.toLowerCase() : "";
  const data =
    typeof root.data === "object" && root.data !== null
      ? (root.data as Record<string, unknown>)
      : root;

  const statusVal =
    data.status ??
    data.paymentStatus ??
    root.status ??
    (eventName.includes("purchase") ||
    eventName.includes("received") ||
    eventName.includes("paid") ||
    eventName.includes("success")
      ? "paid"
      : "");
  if (!isMayarPaidStatus(statusVal)) {
    return null;
  }

  const email = extractCustomerEmail(data) || extractCustomerEmail(root);
  if (!email) {
    return null;
  }

  const amount = extractAmount(data) || extractAmount(root);
  const productHint = `${String(data.productName || "")} ${String(data.productTitle || "")} ${String(data.paymentLink || "")} ${String(data.link || "")}`;
  const planId = resolvePlanFromAmountAndHint(amount, productHint);

  const record: VerifiedMayarPayment = {
    transactionId: extractTransactionId(data),
    customerId: extractCustomerId(data),
    customerEmail: email,
    customerName:
      typeof data.customerName === "string"
        ? data.customerName.trim().slice(0, 100)
        : "",
    amount: amount || getMayarPlan(planId).priceIdr,
    planId,
    paidAt: normalizeTimestampMs(data.paidAt ?? data.updatedAt ?? data.createdAt),
    source: "mayar_webhook",
  };

  const existing = verifiedPaymentsByEmail.get(email) || [];
  const filtered = existing.filter((p) => p.transactionId !== record.transactionId);
  filtered.unshift(record);
  verifiedPaymentsByEmail.set(email, filtered.slice(0, 20));
  if (record.transactionId) {
    verifiedPaymentsByTxId.set(record.transactionId, record);
  }
  return record;
}

export function findRecordedWebhookPayment(params: {
  email?: string;
  planId?: MayarPlanId;
  startedAt?: number;
  transactionId?: string;
  resetCutoffMs?: number;
}): VerifiedMayarPayment | null {
  const email = (params.email || "").trim().toLowerCase();
  const txId = (params.transactionId || "").trim();
  const requestedPlan = params.planId ? getMayarPlan(params.planId) : null;
  const now = Date.now();
  const effectiveCutoff = Math.max(
    params.resetCutoffMs ?? 0,
    email ? getAccountResetCutoffMsFromMemory(email) : 0
  );

  const isWithinActiveWindow = (p: VerifiedMayarPayment): boolean => {
    if (effectiveCutoff > 0 && p.paidAt <= effectiveCutoff) {
      return false;
    }
    const plan = getMayarPlan(p.planId);
    const expiresAt = p.expiresAt ?? p.paidAt + plan.durationDays * 24 * 60 * 60 * 1000;
    return expiresAt > now;
  };

  if (txId) {
    const byTx = verifiedPaymentsByTxId.get(txId);
    if (byTx) {
      const txCutoff = Math.max(
        effectiveCutoff,
        byTx.customerEmail ? getAccountResetCutoffMsFromMemory(byTx.customerEmail) : 0
      );
      if (
        (!txCutoff || byTx.paidAt > txCutoff) &&
        (!requestedPlan || byTx.amount >= requestedPlan.priceIdr)
      ) {
        return byTx;
      }
    }
  }

  if (!email) return null;

  const list = verifiedPaymentsByEmail.get(email) || [];
  return (
    list.find((p) => {
      if (effectiveCutoff > 0 && p.paidAt <= effectiveCutoff) {
        return false;
      }
      if (txId && p.transactionId === txId) {
        return !requestedPlan || p.amount >= requestedPlan.priceIdr;
      }
      return (!requestedPlan || p.amount >= requestedPlan.priceIdr) && isWithinActiveWindow(p);
    }) || null
  );
}

export async function queryMayarApiForPaidTransaction(params: {
  apiKey: string;
  email?: string;
  planId?: MayarPlanId;
  startedAt?: number;
  transactionId?: string;
  resetCutoffMs?: number;
}): Promise<VerifiedMayarPayment | null> {
  const cleanKey = params.apiKey.trim();
  const targetEmail = (params.email || "").trim().toLowerCase();
  const targetTxId = (params.transactionId || "").trim();
  if (!cleanKey || (!targetEmail && !targetTxId)) return null;

  const requestedPlan = params.planId ? getMayarPlan(params.planId) : null;
  const effectiveCutoff = Math.max(
    params.resetCutoffMs ?? 0,
    targetEmail ? getAccountResetCutoffMsFromMemory(targetEmail) : 0
  );
  const minTime =
    typeof params.startedAt === "number" && Number.isFinite(params.startedAt) && params.startedAt > 0
      ? Math.max(params.startedAt - 15 * 60 * 1000, effectiveCutoff)
      : Math.max(Date.now() - 24 * 60 * 60 * 1000, effectiveCutoff);

  const endpoints = [
    ...(targetTxId
      ? [
          `https://api.mayar.id/hl/v1/transactions/${encodeURIComponent(targetTxId)}`,
          `https://api.mayar.id/hl/v1/payment/${encodeURIComponent(targetTxId)}`,
        ]
      : []),
    "https://api.mayar.id/hl/v1/transactions?page=1&pageSize=30",
    "https://api.mayar.id/hl/v1/payment/list?page=1&pageSize=30",
    "https://api.mayar.id/hl/v1/payment?page=1&pageSize=30",
  ];

  const fetchEndpointMatch = async (endpoint: string): Promise<VerifiedMayarPayment | null> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      if (!res.ok) return null;

      const rawText = await res.text();
      if (!rawText.trim()) return null;
      let json: { data?: unknown; transactions?: unknown[] };
      try {
        json = JSON.parse(rawText) as { data?: unknown; transactions?: unknown[] };
      } catch {
        return null;
      }
      const items: unknown[] = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.transactions)
          ? json.transactions
          : json.data && typeof json.data === "object"
            ? [json.data]
            : [];

      for (const rawItem of items) {
        if (typeof rawItem !== "object" || rawItem === null) continue;
        const item = rawItem as Record<string, unknown>;
        const txStatus =
          item.status ?? item.paymentStatus ?? item.payment_status ?? item.isPaid ?? item.paid;
        if (!isMayarPaidStatus(txStatus)) continue;

        const txEmail = extractCustomerEmail(item);
        const txId = extractTransactionId(item);

        if (targetEmail && targetTxId) {
          if (txEmail !== targetEmail && txId !== targetTxId) continue;
        } else if (targetEmail) {
          if (!txEmail || txEmail !== targetEmail) continue;
        } else if (targetTxId) {
          if (txId !== targetTxId) continue;
        }

        const txAmount = extractAmount(item);
        if (requestedPlan && txAmount < requestedPlan.priceIdr) continue;

        const hint = `${String(item.productName || "")} ${String(item.productTitle || "")} ${String(item.paymentLink || "")} ${String(item.link || "")}`;
        const resolvedPlanId =
          requestedPlan?.id || resolvePlanFromAmountAndHint(txAmount, hint);
        const resolvedPlan = getMayarPlan(resolvedPlanId);
        const txPaidAt = normalizeTimestampMs(item.paidAt ?? item.updatedAt ?? item.createdAt);
        const itemCutoff = Math.max(
          effectiveCutoff,
          txEmail ? getAccountResetCutoffMsFromMemory(txEmail) : 0
        );
        if (itemCutoff > 0 && txPaidAt <= itemCutoff) {
          continue;
        }
        const txExpiresAt = txPaidAt + resolvedPlan.durationDays * 24 * 60 * 60 * 1000;

        if (
          (targetTxId && txId === targetTxId) ||
          txExpiresAt > Date.now() ||
          txPaidAt >= minTime
        ) {
          const customerObj =
            typeof item.customer === "object" && item.customer !== null
              ? (item.customer as Record<string, unknown>)
              : null;
          const resolvedName =
            typeof item.customerName === "string" && item.customerName.trim()
              ? item.customerName.trim().slice(0, 100)
              : typeof customerObj?.name === "string"
                ? customerObj.name.trim().slice(0, 100)
                : "";
          return {
            transactionId: txId,
            customerId: extractCustomerId(item),
            customerEmail: txEmail || targetEmail,
            customerName: resolvedName,
            amount: txAmount || resolvedPlan.priceIdr,
            planId: resolvedPlanId,
            paidAt: txPaidAt,
            source: "mayar_api",
          };
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const results = await Promise.allSettled(endpoints.map((ep) => fetchEndpointMatch(ep)));
  for (const r of results) {
    if (r.status === "fulfilled" && r.value) {
      return r.value;
    }
  }
  return null;
}

function extractCustomerPhone(record: Record<string, unknown>): string {
  const customerObj =
    typeof record.customer === "object" && record.customer !== null
      ? (record.customer as Record<string, unknown>)
      : null;
  const candidates = [
    record.customerMobile,
    record.customer_mobile,
    record.customerPhone,
    record.customer_phone,
    record.mobile,
    record.phone,
    record.phoneNumber,
    record.phone_number,
    record.whatsapp,
    customerObj?.mobile,
    customerObj?.phone,
    customerObj?.phoneNumber,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return c.trim().slice(0, 32);
    }
  }
  return "";
}

export function normalizeFonntePhone(rawPhone: string | undefined | null): string {
  if (!rawPhone) return "";
  let digits = rawPhone.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  }
  if (digits.length < 8 || digits.length > 15) {
    return "";
  }
  return digits;
}

export interface MayarWebhookInspection {
  eventType: string;
  status: string;
  transactionId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  productName: string;
  productHint: string;
  hasTransactionData: boolean;
  isTestEvent: boolean;
  isPurchaseSuccess: boolean;
}

export function inspectMayarWebhookEvent(payload: unknown): MayarWebhookInspection {
  if (typeof payload !== "object" || payload === null) {
    return {
      eventType: "unknown",
      status: "",
      transactionId: "",
      customerEmail: "",
      customerName: "",
      customerPhone: "",
      amount: 0,
      productName: "",
      productHint: "",
      hasTransactionData: false,
      isTestEvent: true,
      isPurchaseSuccess: false,
    };
  }

  const root = payload as Record<string, unknown>;
  const data =
    typeof root.data === "object" && root.data !== null
      ? (root.data as Record<string, unknown>)
      : root;

  const rawEvent =
    typeof root.event === "string"
      ? root.event
      : typeof root.type === "string"
        ? root.type
        : typeof root.eventName === "string"
          ? root.eventName
          : typeof data.event === "string"
            ? data.event
            : "";

  const eventType = rawEvent.trim() || "mayar.event";
  const lowerEvent = eventType.toLowerCase();

  const rawStatus = data.status ?? data.paymentStatus ?? root.status ?? "";
  const status = typeof rawStatus === "string" ? rawStatus.trim() : String(rawStatus || "");
  const lowerStatus = status.toLowerCase();

  const customerEmail = extractCustomerEmail(data) || extractCustomerEmail(root);
  const customerPhone = normalizeFonntePhone(
    extractCustomerPhone(data) || extractCustomerPhone(root)
  );
  const amount = extractAmount(data) || extractAmount(root);
  const rawTxId =
    typeof data.transactionId === "string"
      ? data.transactionId.trim()
      : typeof data.transaction_id === "string"
        ? data.transaction_id.trim()
        : typeof data.paymentId === "string"
          ? data.paymentId.trim()
          : typeof data.id === "string"
            ? data.id.trim()
            : "";

  const customerName =
    typeof data.customerName === "string"
      ? data.customerName.trim().slice(0, 100)
      : typeof root.customerName === "string"
        ? root.customerName.trim().slice(0, 100)
        : "";

  const productName = String(
    data.productName || data.productTitle || root.productName || ""
  )
    .trim()
    .slice(0, 140);

  const productHint = `${productName} ${String(data.paymentLink || "")} ${String(data.link || "")}`.trim();

  const hasTransactionData = Boolean(
    customerEmail && (amount > 0 || isMayarPaidStatus(rawStatus) || lowerEvent.includes("purchase"))
  );

  const isExplicitTest =
    lowerEvent.includes("test") ||
    lowerEvent.includes("ping") ||
    lowerEvent.includes("verify") ||
    root.testing === true ||
    root.isTest === true;

  const isTestEvent = isExplicitTest || !hasTransactionData;

  const hasNegativeStatus =
    lowerStatus === "pending" ||
    lowerStatus === "unpaid" ||
    lowerStatus === "expired" ||
    lowerStatus === "failed" ||
    lowerStatus === "canceled" ||
    lowerStatus === "cancelled";

  const isPurchaseOrPaidEvent =
    lowerEvent === "purchase" ||
    lowerEvent.includes("purchase") ||
    lowerEvent.includes("payment.received") ||
    lowerEvent.includes("paid") ||
    lowerEvent.includes("success");

  const isPurchaseSuccess =
    !isTestEvent &&
    !hasNegativeStatus &&
    (isMayarPaidStatus(rawStatus) || isPurchaseOrPaidEvent);

  return {
    eventType,
    status,
    transactionId: rawTxId,
    customerEmail,
    customerName,
    customerPhone,
    amount,
    productName,
    productHint,
    hasTransactionData,
    isTestEvent,
    isPurchaseSuccess,
  };
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1"
  ) {
    return true;
  }

  // Block private IPv4 ranges & cloud metadata IPs
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  // Block link-local / unique-local IPv6
  if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
    return true;
  }

  return false;
}

export function isSafeOutboundWebhookUrl(rawUrl: string | undefined | null): string | null {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface SupabaseActivationEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_USERS_TABLE?: string;
  SUPABASE_EMAIL_COLUMN?: string;
  SUPABASE_ACTIVE_STATUS?: string;
}

export function resolveSupabaseApiKey(env: SupabaseActivationEnv): string {
  return (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY || "").trim();
}

export interface SupabaseActivationResult {
  ok: boolean;
  skipped?: boolean;
  action?: "updated" | "upserted";
  status?: number;
  error?: string;
}

function sanitizeSqlIdentifier(raw: string | undefined, fallback: string): string {
  const candidate = (raw || "").trim();
  if (/^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(candidate)) {
    return candidate;
  }
  return fallback;
}

function escapePostgrestIlikeExact(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export async function updateSupabaseUserStatusOnPurchase(params: {
  env: SupabaseActivationEnv;
  inspection: MayarWebhookInspection;
  recordedPayment: VerifiedMayarPayment | null;
}): Promise<SupabaseActivationResult> {
  const { env, inspection, recordedPayment } = params;
  const safeSupabaseUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);

  if (!safeSupabaseUrl || !serviceKey) {
    return {
      ok: false,
      skipped: true,
      error: "SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.",
    };
  }

  const email = (recordedPayment?.customerEmail || inspection.customerEmail || "")
    .trim()
    .toLowerCase();
  if (!email) {
    return {
      ok: false,
      skipped: true,
      error: "Email pembeli tidak ditemukan pada payload Mayar.",
    };
  }

  const baseUrl = safeSupabaseUrl.replace(/\/+$/, "");
  const tableName = sanitizeSqlIdentifier(env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(env.SUPABASE_EMAIL_COLUMN, "email");
  const activeStatus = (env.SUPABASE_ACTIVE_STATUS || "active").trim() || "active";

  const planId =
    recordedPayment?.planId ||
    resolvePlanFromAmountAndHint(inspection.amount, inspection.productHint);
  const plan = getMayarPlan(planId);
  const nowIso = new Date().toISOString();
  const expiresAtIso = new Date(
    Date.now() + plan.durationDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const fullUpdateBody: Record<string, unknown> = {
    status: activeStatus,
    subscription_status: "premium",
    is_premium: true,
    plan_id: plan.id,
    plan_name: plan.label,
    mayar_transaction_id:
      recordedPayment?.transactionId || inspection.transactionId || `MYR-${Date.now()}`,
    activated_at: nowIso,
    expires_at: expiresAtIso,
    updated_at: nowIso,
  };

  const minimalUpdateBody: Record<string, unknown> = {
    status: activeStatus,
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Prefer: "return=representation",
  };

  const patchUrl = `${baseUrl}/rest/v1/${tableName}?${emailCol}=ilike.${encodeURIComponent(
    escapePostgrestIlikeExact(email)
  )}`;

  const fetchWithTimeout = async (url: string, init: RequestInit): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let patchRes = await fetchWithTimeout(patchUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify(fullUpdateBody),
    });

    let usedMinimalSchema: Record<string, unknown> | null = null;
    if (patchRes.status === 400 || patchRes.status === 404) {
      const errText = await patchRes.text().catch(() => "");
      if (errText.includes("PGRST204") || errText.toLowerCase().includes("column")) {
        const fallbackCandidates: Record<string, unknown>[] = [
          minimalUpdateBody,
          { subscription_status: activeStatus },
          { is_premium: true },
        ];
        for (const candidate of fallbackCandidates) {
          patchRes = await fetchWithTimeout(patchUrl, {
            method: "PATCH",
            headers,
            body: JSON.stringify(candidate),
          });
          if (patchRes.ok) {
            usedMinimalSchema = candidate;
            break;
          }
          const retryErr = await patchRes.text().catch(() => "");
          if (!(retryErr.includes("PGRST204") || retryErr.toLowerCase().includes("column"))) {
            console.error(`[Mayar Webhook] Supabase PATCH fallback failed (${patchRes.status}):`, retryErr.slice(0, 300));
            return { ok: false, status: patchRes.status, error: `HTTP ${patchRes.status}` };
          }
        }
        if (!patchRes.ok) {
          return { ok: false, status: patchRes.status, error: `HTTP ${patchRes.status}` };
        }
      } else {
        console.error(`[Mayar Webhook] Supabase PATCH failed (${patchRes.status}):`, errText.slice(0, 300));
        return { ok: false, status: patchRes.status, error: `HTTP ${patchRes.status}` };
      }
    }

    if (!patchRes.ok) {
      const errText = await patchRes.text().catch(() => "");
      console.error(`[Mayar Webhook] Supabase PATCH error (${patchRes.status}):`, errText.slice(0, 300));
      return { ok: false, status: patchRes.status, error: `HTTP ${patchRes.status}` };
    }

    const updatedRows = (await patchRes.json().catch(() => [])) as unknown[];
    if (Array.isArray(updatedRows) && updatedRows.length > 0) {
      console.log(`[Mayar Webhook] Supabase user status updated to '${activeStatus}' for ${email}`);
      return { ok: true, action: "updated", status: patchRes.status };
    }

    // Row did not exist yet -> Upsert user record (with plain INSERT fallback if email has no unique index)
    const upsertUrl = `${baseUrl}/rest/v1/${tableName}?on_conflict=${emailCol}`;
    const upsertBody = usedMinimalSchema
      ? { [emailCol]: email, ...usedMinimalSchema }
      : {
          [emailCol]: email,
          name: inspection.customerName || email.split("@")[0] || "Superlingo User",
          ...fullUpdateBody,
        };

    let upsertRes = await fetchWithTimeout(upsertUrl, {
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(upsertBody),
    });

    if (!upsertRes.ok && upsertRes.status === 400) {
      const errText = await upsertRes.text().catch(() => "");
      if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
        upsertRes = await fetchWithTimeout(`${baseUrl}/rest/v1/${tableName}`, {
          method: "POST",
          headers,
          body: JSON.stringify(upsertBody),
        });
      } else {
        console.error(`[Mayar Webhook] Supabase UPSERT error (${upsertRes.status}):`, errText.slice(0, 300));
        return { ok: false, status: upsertRes.status, error: `HTTP ${upsertRes.status}` };
      }
    }

    if (!upsertRes.ok) {
      const errText = await upsertRes.text().catch(() => "");
      console.error(`[Mayar Webhook] Supabase INSERT/UPSERT error (${upsertRes.status}):`, errText.slice(0, 300));
      return { ok: false, status: upsertRes.status, error: `HTTP ${upsertRes.status}` };
    }

    console.log(`[Mayar Webhook] Supabase user upserted with '${activeStatus}' for ${email}`);
    return { ok: true, action: "upserted", status: upsertRes.status };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[Mayar Webhook] Supabase request exception:", msg);
    return { ok: false, error: msg };
  }
}

export async function activateVerifiedPaymentInSupabase(params: {
  env: SupabaseActivationEnv;
  verifiedPayment: VerifiedMayarPayment;
  fallbackEmail?: string;
}): Promise<SupabaseActivationResult> {
  const email = (params.verifiedPayment.customerEmail || params.fallbackEmail || "")
    .trim()
    .toLowerCase();
  if (!email) {
    return {
      ok: false,
      skipped: true,
      error: "Email pembeli tidak tersedia untuk sinkronisasi Supabase.",
    };
  }

  const plan = getMayarPlan(params.verifiedPayment.planId);
  const syntheticInspection: MayarWebhookInspection = {
    eventType: "payment.verified",
    status: "paid",
    transactionId: params.verifiedPayment.transactionId,
    customerEmail: email,
    customerName: params.verifiedPayment.customerName,
    customerPhone: "",
    amount: params.verifiedPayment.amount || plan.priceIdr,
    productName: plan.label,
    productHint: plan.id,
    hasTransactionData: true,
    isTestEvent: false,
    isPurchaseSuccess: true,
  };

  return updateSupabaseUserStatusOnPurchase({
    env: params.env,
    inspection: syntheticInspection,
    recordedPayment: {
      ...params.verifiedPayment,
      customerEmail: email,
    },
  });
}

export async function getAccountResetCutoffMs(
  email: string,
  env: SupabaseActivationEnv
): Promise<number> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return 0;

  let cutoff = getAccountResetCutoffMsFromMemory(cleanEmail);
  const safeSupabaseUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  if (!safeSupabaseUrl || !serviceKey) {
    return cutoff;
  }

  const baseUrl = safeSupabaseUrl.replace(/\/+$/, "");
  const tableName = sanitizeSqlIdentifier(env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(env.SUPABASE_EMAIL_COLUMN, "email");
  const markerEmail = toAccountResetMarkerEmail(cleanEmail);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2200);
  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/${tableName}?${emailCol}=eq.${encodeURIComponent(markerEmail)}&limit=1`,
      {
        method: "GET",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: "application/json",
        },
        signal: controller.signal,
      }
    );
    if (res.ok) {
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows) && rows[0]) {
        const candidates = [rows[0].plan_name, rows[0].name, rows[0].updated_at];
        for (const c of candidates) {
          const parsed = typeof c === "number" || typeof c === "string" ? Number(c) : NaN;
          if (Number.isFinite(parsed) && parsed > cutoff) {
            cutoff = parsed;
          } else if (typeof c === "string" && c.includes("T")) {
            const isoMs = Date.parse(c);
            if (Number.isFinite(isoMs) && isoMs > cutoff) {
              cutoff = isoMs;
            }
          }
        }
        if (cutoff > 0) {
          setAccountResetCutoffMs(cleanEmail, cutoff);
        }
      }
    }
  } catch {
    // ignore transient lookup failure and use in-memory cutoff
  } finally {
    clearTimeout(timeoutId);
  }
  return cutoff;
}

export async function recordAccountResetCutoffInStore(
  email: string,
  resetAtMs: number,
  env: SupabaseActivationEnv
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return;
  setAccountResetCutoffMs(cleanEmail, resetAtMs);

  const safeSupabaseUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  if (!safeSupabaseUrl || !serviceKey) return;

  const baseUrl = safeSupabaseUrl.replace(/\/+$/, "");
  const tableName = sanitizeSqlIdentifier(env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(env.SUPABASE_EMAIL_COLUMN, "email");
  const markerEmail = toAccountResetMarkerEmail(cleanEmail);
  const nowIso = new Date(resetAtMs).toISOString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const variants: Array<Record<string, unknown>> = [
    {
      [emailCol]: markerEmail,
      name: String(resetAtMs),
      status: "system_internal",
      subscription_status: "system_internal",
      is_premium: false,
      plan_name: String(resetAtMs),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      [emailCol]: markerEmail,
      name: String(resetAtMs),
      status: "free",
      is_premium: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      [emailCol]: markerEmail,
      name: String(resetAtMs),
    },
  ];

  const fetchWithTimeout = async (url: string, init: RequestInit): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  for (const variant of variants) {
    try {
      const patchRes = await fetchWithTimeout(
        `${baseUrl}/rest/v1/${tableName}?${emailCol}=eq.${encodeURIComponent(markerEmail)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify(variant),
        }
      );
      if (patchRes.ok) {
        const updated = (await patchRes.json().catch(() => [])) as unknown[];
        if (Array.isArray(updated) && updated.length > 0) {
          return;
        }
      }

      let upsertRes = await fetchWithTimeout(
        `${baseUrl}/rest/v1/${tableName}?on_conflict=${emailCol}`,
        {
          method: "POST",
          headers: {
            ...headers,
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: JSON.stringify(variant),
        }
      );
      if (!upsertRes.ok && upsertRes.status === 400) {
        const errText = await upsertRes.clone().text().catch(() => "");
        if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
          upsertRes = await fetchWithTimeout(`${baseUrl}/rest/v1/${tableName}`, {
            method: "POST",
            headers,
            body: JSON.stringify(variant),
          });
        }
      }
      if (upsertRes.ok) {
        return;
      }
    } catch {
      // try next schema variant
    }
  }
}

export async function querySupabaseForActiveSubscription(params: {
  env: SupabaseActivationEnv;
  email?: string;
  planId?: MayarPlanId;
  startedAt?: number;
  transactionId?: string;
  resetCutoffMs?: number;
}): Promise<VerifiedMayarPayment | null> {
  const safeSupabaseUrl = isSafeOutboundWebhookUrl(params.env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(params.env);
  const targetEmail = (params.email || "").trim().toLowerCase();
  const targetTxId = (params.transactionId || "").trim();
  if (!safeSupabaseUrl || !serviceKey || (!targetEmail && !targetTxId)) {
    return null;
  }

  const baseUrl = safeSupabaseUrl.replace(/\/+$/, "");
  const tableName = sanitizeSqlIdentifier(params.env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(params.env.SUPABASE_EMAIL_COLUMN, "email");
  const activeStatus = (params.env.SUPABASE_ACTIVE_STATUS || "active").trim().toLowerCase();

  const queryFilter = targetEmail
    ? `${emailCol}=ilike.${encodeURIComponent(escapePostgrestIlikeExact(targetEmail))}`
    : `mayar_transaction_id=eq.${encodeURIComponent(targetTxId)}`;
  const queryUrl = `${baseUrl}/rest/v1/${tableName}?${queryFilter}&limit=1`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(queryUrl, {
      method: "GET",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const rawText = await res.text();
    if (!rawText.trim()) return null;
    const rows = JSON.parse(rawText) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const row = rows[0];
    const rowStatus = typeof row.status === "string" ? row.status.trim().toLowerCase() : "";
    const rowSubStatus =
      typeof row.subscription_status === "string"
        ? row.subscription_status.trim().toLowerCase()
        : "";
    if (
      row.is_blocked === true ||
      row.isBlocked === true ||
      row.blocked === true ||
      rowStatus === "blocked" ||
      rowStatus === "deleted" ||
      rowStatus === "diblokir" ||
      rowStatus === "banned" ||
      rowStatus === "suspended" ||
      rowSubStatus === "blocked" ||
      rowSubStatus === "deleted" ||
      rowSubStatus === "diblokir" ||
      rowSubStatus === "banned" ||
      rowSubStatus === "suspended"
    ) {
      return null;
    }
    const isRowActive =
      rowStatus === activeStatus ||
      rowStatus === "active" ||
      rowStatus === "premium" ||
      rowStatus === "premium active" ||
      rowStatus.includes("premium") ||
      rowSubStatus === activeStatus ||
      rowSubStatus === "active" ||
      rowSubStatus === "premium" ||
      rowSubStatus === "premium active" ||
      rowSubStatus.includes("premium") ||
      row.is_premium === true;

    if (!isRowActive) return null;

    const rawExpiry = row.premium_until ?? row.expires_at;
    const hasExplicitExpiry =
      (typeof rawExpiry === "string" && rawExpiry.trim() !== "") ||
      (typeof rawExpiry === "number" && Number.isFinite(rawExpiry) && rawExpiry > 0);
    const explicitExpiryMs = hasExplicitExpiry ? normalizeTimestampMs(rawExpiry) : undefined;
    const hasFutureExpiry = explicitExpiryMs ? explicitExpiryMs > Date.now() : true;
    if (!hasFutureExpiry) return null;

    const rowTxId =
      typeof row.mayar_transaction_id === "string" ? row.mayar_transaction_id.trim() : "";
    const rowActivatedAt = normalizeTimestampMs(row.activated_at ?? row.updated_at);
    const rowEmail =
      typeof row[emailCol] === "string" ? (row[emailCol] as string).trim().toLowerCase() : "";
    const effectiveCutoff = Math.max(
      params.resetCutoffMs ?? 0,
      getAccountResetCutoffMsFromMemory(rowEmail || targetEmail)
    );
    if (effectiveCutoff > 0 && rowActivatedAt <= effectiveCutoff) {
      return null;
    }

    if (targetTxId && rowTxId && rowTxId !== targetTxId) {
      return null;
    }

    const requestedPlan = params.planId ? getMayarPlan(params.planId) : null;
    const resolvedPlanId =
      typeof row.plan_id === "string" && row.plan_id.trim()
        ? getMayarPlan(row.plan_id.trim()).id
        : requestedPlan?.id || "30_days";
    const resolvedPlan = getMayarPlan(resolvedPlanId);

    if (requestedPlan && resolvedPlan.priceIdr < requestedPlan.priceIdr) {
      return null;
    }

    const computedDurationDays =
      explicitExpiryMs && explicitExpiryMs > rowActivatedAt
        ? Math.max(1, Math.round((explicitExpiryMs - rowActivatedAt) / (24 * 60 * 60 * 1000)))
        : resolvedPlan.durationDays;

    return {
      transactionId: rowTxId || targetTxId || `SB-${Date.now()}`,
      customerId: "",
      customerEmail: rowEmail || targetEmail,
      customerName:
        typeof row.name === "string" ? row.name.trim().slice(0, 100) : "",
      amount: resolvedPlan.priceIdr,
      planId: resolvedPlan.id,
      paidAt: rowActivatedAt,
      expiresAt: explicitExpiryMs,
      durationDays: computedDurationDays,
      source: "supabase_db",
    };
  } catch (err) {
    console.error("[Mayar Verify] Supabase fallback lookup error:", err);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function verifyMayarPaymentFast(params: {
  apiKey?: string;
  env: SupabaseActivationEnv;
  email?: string;
  planId?: MayarPlanId;
  startedAt?: number;
  transactionId?: string;
  timeoutMs?: number;
  resetCutoffMs?: number;
}): Promise<VerifiedMayarPayment | null> {
  const targetEmail = (params.email || "").trim().toLowerCase();
  const persistedCutoff = targetEmail
    ? await getAccountResetCutoffMs(targetEmail, params.env)
    : 0;
  const effectiveResetCutoffMs = Math.max(params.resetCutoffMs ?? 0, persistedCutoff);

  const webhookMatch = findRecordedWebhookPayment({
    email: targetEmail || undefined,
    planId: params.planId,
    startedAt: params.startedAt,
    transactionId: params.transactionId,
    resetCutoffMs: effectiveResetCutoffMs,
  });
  if (webhookMatch) {
    return webhookMatch;
  }

  const cleanApiKey = (params.apiKey || "").trim();
  const hasSupabase = Boolean(
    isSafeOutboundWebhookUrl(params.env.SUPABASE_URL) &&
      resolveSupabaseApiKey(params.env)
  );
  if (!cleanApiKey && !hasSupabase) {
    return null;
  }

  const deadlineMs = Math.max(1500, Math.min(6000, params.timeoutMs ?? 3800));
  const lookupPromise = (async (): Promise<VerifiedMayarPayment | null> => {
    const [apiResult, supabaseResult] = await Promise.allSettled([
      cleanApiKey
        ? queryMayarApiForPaidTransaction({
            apiKey: cleanApiKey,
            email: targetEmail || undefined,
            planId: params.planId,
            startedAt: params.startedAt,
            transactionId: params.transactionId,
            resetCutoffMs: effectiveResetCutoffMs,
          })
        : Promise.resolve(null),
      hasSupabase
        ? querySupabaseForActiveSubscription({
            env: params.env,
            email: targetEmail || undefined,
            planId: params.planId,
            startedAt: params.startedAt,
            transactionId: params.transactionId,
            resetCutoffMs: effectiveResetCutoffMs,
          })
        : Promise.resolve(null),
    ]);

    if (apiResult.status === "fulfilled" && apiResult.value) {
      return apiResult.value;
    }
    if (supabaseResult.status === "fulfilled" && supabaseResult.value) {
      return supabaseResult.value;
    }
    return null;
  })();

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), deadlineMs);
  });

  try {
    return await Promise.race([lookupPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}




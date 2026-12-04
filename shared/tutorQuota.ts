import {
  isUserBlockedInStore,
  readOwnFirestoreSubscriptionStatus,
  readSupabaseAuthPremiumByEmail,
  type AdminEnv,
} from "./admin.ts";
import {
  getAccountResetCutoffMs,
  getLatestVerifiedPaymentForEmail,
  isSafeOutboundWebhookUrl,
  resolveSupabaseApiKey,
} from "./mayar.ts";

export const TUTOR_TRIAL_LIMIT_SECONDS = 600; // 10 minutes cumulative free trial
const TUTOR_QUOTA_MARKER_PREFIX = "__superlingo_tutor_quota__:";

export interface TutorQuotaStatus {
  blocked: boolean;
  isPremium: boolean;
  unlimited: boolean;
  usedSeconds: number;
  remainingSeconds: number;
  limitSeconds: number;
  isExpired: boolean;
  updatedAtMs: number;
  storageMode: "supabase" | "memory";
}

interface QuotaRecord {
  email: string;
  usedSeconds: number;
  updatedAtMs: number;
}

const memoryTutorQuotaMap = new Map<string, QuotaRecord>();

function toTutorQuotaMarkerEmail(email: string): string {
  return `${TUTOR_QUOTA_MARKER_PREFIX}${email.trim().toLowerCase()}@internal.local`;
}

function clampTrialSeconds(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(TUTOR_TRIAL_LIMIT_SECONDS, Math.round(num));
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

function getSupabaseConfig(env: AdminEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  tableName: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  const tableName = sanitizeSqlIdentifier(env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(env.SUPABASE_EMAIL_COLUMN, "email");
  return {
    configured: Boolean(safeUrl && serviceKey),
    baseUrl: safeUrl ? safeUrl.replace(/\/+$/, "") : "",
    serviceKey,
    tableName,
    emailCol,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 3500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function stripMissingColumnFromBody(
  body: Record<string, unknown>,
  errorText: string
): Record<string, unknown> | null {
  const next = { ...body };
  let removed = false;
  for (const key of Object.keys(next)) {
    if (
      errorText.includes(`'${key}'`) ||
      errorText.includes(`"${key}"`) ||
      new RegExp(`\\b${key}\\b`, "i").test(errorText)
    ) {
      delete next[key];
      removed = true;
    }
  }
  return removed ? next : null;
}

async function resilientSupabaseWrite(params: {
  url: string;
  method: "PATCH" | "POST";
  headers: Record<string, string>;
  body: Record<string, unknown>;
  requiredKeys?: string[];
}): Promise<Response> {
  let payload = { ...params.body };
  const maxAttempts = Math.min(8, Object.keys(payload).length + 1);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await fetchWithTimeout(params.url, {
      method: params.method,
      headers: params.headers,
      body: JSON.stringify(payload),
    });

    if (res.ok || (res.status !== 400 && res.status !== 404)) {
      return res;
    }

    const errText = await res.clone().text().catch(() => "");
    if (!errText.includes("PGRST204") && !errText.toLowerCase().includes("column")) {
      return res;
    }

    const stripped = stripMissingColumnFromBody(payload, errText);
    if (!stripped) return res;

    for (const reqKey of params.requiredKeys || []) {
      if (!(reqKey in stripped)) return res;
    }

    if (Object.keys(stripped).length === 0) return res;
    payload = stripped;
  }

  return fetchWithTimeout(params.url, {
    method: params.method,
    headers: params.headers,
    body: JSON.stringify(payload),
  });
}

function parseTimestampMs(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === "string" && raw.trim()) {
    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) {
      return num < 1e12 ? num * 1000 : num;
    }
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function extractQuotaRecordFromRow(
  row: Record<string, unknown>,
  cleanEmail: string
): QuotaRecord | null {
  const candidates = [row.plan_name, row.name];
  for (const raw of candidates) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    try {
      const parsed = JSON.parse(raw) as {
        e?: unknown;
        s?: unknown;
        u?: unknown;
      };
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        typeof parsed.s === "number" &&
        (typeof parsed.e !== "string" || parsed.e.trim().toLowerCase() === cleanEmail)
      ) {
        return {
          email: cleanEmail,
          usedSeconds: clampTrialSeconds(parsed.s),
          updatedAtMs:
            typeof parsed.u === "number" && Number.isFinite(parsed.u)
              ? parsed.u
              : parseTimestampMs(row.updated_at) || Date.now(),
        };
      }
    } catch {
      // ignore non-JSON strings
    }
  }
  return null;
}

function isSupabaseUserRowPremiumActive(
  row: Record<string, unknown>,
  nowMs: number
): boolean {
  const statusCandidates = [
    row.status,
    row.subscription_status,
    row.subscriptionStatus,
    row.subscription_tier,
    row.subscriptionTier,
    row.tier,
    row.account_status,
    row.accountStatus,
    row.payment_status,
    row.paymentStatus,
    row.plan,
  ]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());

  if (
    row.is_blocked === true ||
    row.isBlocked === true ||
    row.blocked === true ||
    statusCandidates.some(
      (s) =>
        s === "blocked" ||
        s === "diblokir" ||
        s === "banned" ||
        s === "suspended" ||
        s === "deleted"
    )
  ) {
    return false;
  }

  const rawExpiry =
    row.premium_until ??
    row.expires_at ??
    row.subscriptionExpiresAt ??
    row.subscription_expires_at;
  const expiresAtMs = parseTimestampMs(rawExpiry);

  const explicitlyRevokedOrExpired = statusCandidates.some(
    (s) =>
      s === "expired" || s === "cancelled" || s === "canceled" || s === "revoked"
  );

  const hasPremiumText = statusCandidates.some(
    (s) =>
      s === "premium active" ||
      s === "active" ||
      s === "premium" ||
      s === "active_paid" ||
      s === "paid" ||
      s === "pro" ||
      s === "lunas" ||
      s === "success" ||
      s.includes("premium") ||
      s.includes("active_paid")
  );

  const hasPremiumBool =
    row.is_premium === true || row.isPremium === true || row.premium === true;

  const hasFutureExpiry = Boolean(
    expiresAtMs && expiresAtMs > nowMs && !explicitlyRevokedOrExpired
  );

  const hasPremiumFlag = hasPremiumText || hasPremiumBool || hasFutureExpiry;
  const isExpired = Boolean(
    explicitlyRevokedOrExpired || (expiresAtMs && expiresAtMs <= nowMs)
  );
  return hasPremiumFlag && !isExpired;
}

async function checkUserPremiumStatus(params: {
  env: AdminEnv;
  cleanEmail: string;
  uid?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
  resetCutoffMs: number;
}): Promise<boolean> {
  const nowMs = Date.now();

  const memPayment = getLatestVerifiedPaymentForEmail(
    params.cleanEmail,
    nowMs,
    params.resetCutoffMs
  );
  if (
    memPayment &&
    (!memPayment.expiresAt || memPayment.expiresAt > nowMs)
  ) {
    return true;
  }

  const sb = getSupabaseConfig(params.env);
  if (sb.configured) {
    try {
      const lookupUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(params.cleanEmail)
      )}&limit=1`;
      const res = await fetchWithTimeout(lookupUrl, {
        method: "GET",
        headers: {
          apikey: sb.serviceKey,
          Authorization: `Bearer ${sb.serviceKey}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const rows = (await res.json().catch(() => [])) as Array<
          Record<string, unknown>
        >;
        if (Array.isArray(rows) && rows[0]) {
          if (isSupabaseUserRowPremiumActive(rows[0], nowMs)) {
            return true;
          }
        }
      } else {
        const authUser = await readSupabaseAuthPremiumByEmail(
          params.env,
          params.cleanEmail
        );
        if (authUser && !authUser.isBlocked && authUser.isPremiumActive) {
          return true;
        }
      }
    } catch {
      // Fallback to Firestore check if Supabase lookup fails transiently
    }
  }

  if (params.projectId && params.uid && params.idToken) {
    const fsStatus = await readOwnFirestoreSubscriptionStatus({
      projectId: params.projectId,
      databaseId: params.databaseId,
      uid: params.uid,
      idToken: params.idToken,
    }).catch(() => null);

    if (fsStatus?.isPremiumActive) {
      const stalePreReset = Boolean(
        params.resetCutoffMs > 0 &&
          (!fsStatus.updatedAtMs || fsStatus.updatedAtMs <= params.resetCutoffMs)
      );
      if (
        !stalePreReset &&
        (!fsStatus.expiresAtMs || fsStatus.expiresAtMs > nowMs)
      ) {
        return true;
      }
    }
  }

  return false;
}

async function loadQuotaRecordFromStore(
  cleanEmail: string,
  env: AdminEnv
): Promise<{ record: QuotaRecord | null; storageMode: "supabase" | "memory" }> {
  const mem = memoryTutorQuotaMap.get(cleanEmail) || null;
  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return { record: mem, storageMode: "memory" };
  }

  try {
    const markerEmail = toTutorQuotaMarkerEmail(cleanEmail);
    const lookupUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(
      markerEmail
    )}&limit=1`;
    const res = await fetchWithTimeout(lookupUrl, {
      method: "GET",
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      },
    });
    if (res.ok) {
      const rows = (await res.json().catch(() => [])) as Array<
        Record<string, unknown>
      >;
      if (Array.isArray(rows) && rows[0]) {
        const dbRec = extractQuotaRecordFromRow(rows[0], cleanEmail);
        if (dbRec) {
          const best =
            mem && mem.updatedAtMs >= dbRec.updatedAtMs && mem.usedSeconds > dbRec.usedSeconds
              ? mem
              : dbRec;
          memoryTutorQuotaMap.set(cleanEmail, best);
          return { record: best, storageMode: "supabase" };
        }
      }
      return { record: mem, storageMode: "supabase" };
    }
  } catch {
    // Fallback cleanly to memory
  }

  return { record: mem, storageMode: "memory" };
}

async function saveQuotaRecordToStore(
  record: QuotaRecord,
  env: AdminEnv
): Promise<"supabase" | "memory"> {
  memoryTutorQuotaMap.set(record.email, record);
  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return "memory";
  }

  const markerEmail = toTutorQuotaMarkerEmail(record.email);
  const nowIso = new Date(record.updatedAtMs).toISOString();
  const encoded = JSON.stringify({
    e: record.email,
    s: record.usedSeconds,
    u: record.updatedAtMs,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const updateBody: Record<string, unknown> = {
    name: encoded,
    plan_name: encoded,
    updated_at: nowIso,
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(
      markerEmail
    )}`;
    const patchRes = await resilientSupabaseWrite({
      url: patchUrl,
      method: "PATCH",
      headers,
      body: updateBody,
    });

    if (patchRes.ok) {
      const updatedRows = (await patchRes.json().catch(() => [])) as Array<
        Record<string, unknown>
      >;
      if (Array.isArray(updatedRows) && updatedRows.length > 0) {
        return "supabase";
      }
    }

    const insertPayload: Record<string, unknown> = {
      [sb.emailCol]: markerEmail,
      status: "system_internal",
      subscription_status: "system_internal",
      is_premium: false,
      created_at: nowIso,
      ...updateBody,
    };

    let upsertRes = await resilientSupabaseWrite({
      url: `${sb.baseUrl}/rest/v1/${sb.tableName}?on_conflict=${sb.emailCol}`,
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: insertPayload,
      requiredKeys: [sb.emailCol],
    });

    if (!upsertRes.ok && upsertRes.status === 400) {
      const errText = await upsertRes.clone().text().catch(() => "");
      if (
        errText.includes("42P10") ||
        errText.toLowerCase().includes("no unique")
      ) {
        upsertRes = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${sb.tableName}`,
          method: "POST",
          headers,
          body: insertPayload,
          requiredKeys: [sb.emailCol],
        });
      }
    }

    return upsertRes.ok ? "supabase" : "memory";
  } catch {
    return "memory";
  }
}

export function buildQuotaKey(params: {
  email?: string;
  uid?: string;
  fallbackIp?: string;
}): string {
  const cleanEmail = (params.email || "").trim().toLowerCase();
  if (cleanEmail) return cleanEmail;
  const cleanUid = (params.uid || "").trim();
  if (cleanUid) return `uid:${cleanUid}`;
  const cleanIp = (params.fallbackIp || "guest").trim();
  return `guest:${cleanIp}`;
}

interface ResolvedQuotaState {
  earlyStatus?: TutorQuotaStatus;
  quotaKey: string;
  serverUsed: number;
  safeClientUsed: number;
  existingUpdatedAtMs: number;
  storageMode: "supabase" | "memory";
}

async function resolveQuotaState(params: {
  env: AdminEnv;
  email?: string;
  uid?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
  clientUsedSeconds?: number;
  clientUpdatedAtMs?: number;
  fallbackKey?: string;
}): Promise<ResolvedQuotaState> {
  const cleanEmail = (params.email || "").trim().toLowerCase();
  const quotaKey = buildQuotaKey({
    email: cleanEmail,
    uid: params.uid,
    fallbackIp: params.fallbackKey,
  });

  if (cleanEmail && (await isUserBlockedInStore(cleanEmail, params.env))) {
    return {
      quotaKey,
      serverUsed: TUTOR_TRIAL_LIMIT_SECONDS,
      safeClientUsed: TUTOR_TRIAL_LIMIT_SECONDS,
      existingUpdatedAtMs: Date.now(),
      storageMode: "supabase",
      earlyStatus: {
        blocked: true,
        isPremium: false,
        unlimited: false,
        usedSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
        remainingSeconds: 0,
        limitSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
        isExpired: true,
        updatedAtMs: Date.now(),
        storageMode: "supabase",
      },
    };
  }

  const resetCutoffMs = cleanEmail
    ? await getAccountResetCutoffMs(cleanEmail, params.env)
    : 0;

  if (cleanEmail) {
    const isPremium = await checkUserPremiumStatus({
      env: params.env,
      cleanEmail,
      uid: params.uid,
      idToken: params.idToken,
      projectId: params.projectId,
      databaseId: params.databaseId,
      resetCutoffMs,
    });
    if (isPremium) {
      return {
        quotaKey,
        serverUsed: 0,
        safeClientUsed: 0,
        existingUpdatedAtMs: Date.now(),
        storageMode: "supabase",
        earlyStatus: {
          blocked: false,
          isPremium: true,
          unlimited: true,
          usedSeconds: 0,
          remainingSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
          limitSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
          isExpired: false,
          updatedAtMs: Date.now(),
          storageMode: "supabase",
        },
      };
    }
  }

  const { record, storageMode } = await loadQuotaRecordFromStore(
    quotaKey,
    params.env
  );

  const serverWasReset = Boolean(
    record && resetCutoffMs > 0 && record.updatedAtMs <= resetCutoffMs
  );
  const serverUsed = serverWasReset ? 0 : record?.usedSeconds || 0;

  const clientAllowed =
    typeof params.clientUsedSeconds === "number" &&
    (!resetCutoffMs ||
      (typeof params.clientUpdatedAtMs === "number" &&
        params.clientUpdatedAtMs > resetCutoffMs));
  const safeClientUsed = clientAllowed
    ? clampTrialSeconds(params.clientUsedSeconds)
    : 0;

  return {
    quotaKey,
    serverUsed,
    safeClientUsed,
    existingUpdatedAtMs: record?.updatedAtMs || 0,
    storageMode,
  };
}

export async function getTutorQuotaStatus(params: {
  env: AdminEnv;
  email?: string;
  uid?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
  clientUsedSeconds?: number;
  clientUpdatedAtMs?: number;
  fallbackKey?: string;
}): Promise<TutorQuotaStatus> {
  const state = await resolveQuotaState(params);
  if (state.earlyStatus) {
    return state.earlyStatus;
  }

  const mergedUsed = Math.min(
    TUTOR_TRIAL_LIMIT_SECONDS,
    Math.max(state.serverUsed, state.safeClientUsed)
  );
  const nowMs = Date.now();
  let storageMode = state.storageMode;

  if (mergedUsed > state.serverUsed) {
    storageMode = await saveQuotaRecordToStore(
      { email: state.quotaKey, usedSeconds: mergedUsed, updatedAtMs: nowMs },
      params.env
    );
  }

  return {
    blocked: false,
    isPremium: false,
    unlimited: false,
    usedSeconds: mergedUsed,
    remainingSeconds: Math.max(0, TUTOR_TRIAL_LIMIT_SECONDS - mergedUsed),
    limitSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
    isExpired: mergedUsed >= TUTOR_TRIAL_LIMIT_SECONDS,
    updatedAtMs: Math.max(state.existingUpdatedAtMs, nowMs),
    storageMode,
  };
}

export async function recordTutorQuotaUsage(params: {
  env: AdminEnv;
  email?: string;
  uid?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
  deltaSeconds?: number;
  clientUsedSeconds?: number;
  clientUpdatedAtMs?: number;
  fallbackKey?: string;
}): Promise<TutorQuotaStatus> {
  const state = await resolveQuotaState(params);
  if (state.earlyStatus) {
    return state.earlyStatus;
  }

  const rawDelta =
    typeof params.deltaSeconds === "number" && Number.isFinite(params.deltaSeconds)
      ? Math.max(0, Math.min(180, Math.round(params.deltaSeconds)))
      : 0;

  const nextUsed = Math.min(
    TUTOR_TRIAL_LIMIT_SECONDS,
    Math.max(state.serverUsed + rawDelta, state.safeClientUsed)
  );
  const nowMs = Date.now();

  let storageMode = state.storageMode;
  if (nextUsed > state.serverUsed) {
    storageMode = await saveQuotaRecordToStore(
      {
        email: state.quotaKey,
        usedSeconds: nextUsed,
        updatedAtMs: nowMs,
      },
      params.env
    );
  }

  return {
    blocked: false,
    isPremium: false,
    unlimited: false,
    usedSeconds: nextUsed,
    remainingSeconds: Math.max(0, TUTOR_TRIAL_LIMIT_SECONDS - nextUsed),
    limitSeconds: TUTOR_TRIAL_LIMIT_SECONDS,
    isExpired: nextUsed >= TUTOR_TRIAL_LIMIT_SECONDS,
    updatedAtMs: Math.max(state.existingUpdatedAtMs, nowMs),
    storageMode,
  };
}

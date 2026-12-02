import {
  clearVerifiedPaymentForEmail,
  constantTimeEqual,
  getLatestVerifiedPaymentForEmail,
  getMayarPlan,
  isSafeOutboundWebhookUrl,
  recordAdminActivatedPayment,
  resolveSupabaseApiKey,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "./mayar.ts";

export type AdminDurationDays = 30 | 60 | 180 | 365;

export interface AdminManagedUser {
  id: string;
  email: string;
  name: string;
  status: "Premium Active" | "Free / Trial" | "Expired";
  rawStatus: string;
  isPremiumActive: boolean;
  planLabel: string;
  activatedAt: string | null;
  expiresAt: string | null;
  expiresAtMs: number | null;
  remainingDays: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AdminEnv extends SupabaseActivationEnv {
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_SESSION_SECRET?: string;
  MAYAR_API_KEY?: string;
}

const ADMIN_CREDENTIAL_SALT = "superlingo-admin-v1:";
const DEFAULT_ADMIN_PASSWORD_HASH =
  "80bd8cf7cc1c8c7e40242f22108319a6251273252092dae1d98d90adcce2446e";
const ADMIN_CREDENTIAL_RECORD_EMAIL = "__superlingo_admin_auth__@internal.local";
const BLOCKED_TOMBSTONE_PREFIX = "__superlingo_blocked__:";
const DAY_MS = 24 * 60 * 60 * 1000;

const fallbackAdminUsersMap = new Map<string, AdminManagedUser>();
const fallbackAdminPasswordHashes = new Map<string, string>();
const fallbackBlockedEmails = new Set<string>();

function isReservedInternalEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return clean === ADMIN_CREDENTIAL_RECORD_EMAIL || clean.endsWith("@internal.local");
}

function toBlockedTombstoneEmail(email: string): string {
  return `${BLOCKED_TOMBSTONE_PREFIX}${email.trim().toLowerCase()}@internal.local`;
}

function extractBlockedEmailFromTombstone(rawEmail: unknown): string | null {
  if (typeof rawEmail !== "string") return null;
  const clean = rawEmail.trim().toLowerCase();
  if (
    clean.startsWith(BLOCKED_TOMBSTONE_PREFIX) &&
    clean.endsWith("@internal.local")
  ) {
    const inner = clean.slice(BLOCKED_TOMBSTONE_PREFIX.length, -"@internal.local".length).trim();
    return inner || null;
  }
  return null;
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

function toIsoOrNull(ms: number | null): string | null {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return null;
  try {
    return new Date(ms).toISOString();
  } catch {
    return null;
  }
}

export function isValidAdminDuration(days: unknown): days is AdminDurationDays {
  return days === 30 || days === 60 || days === 180 || days === 365;
}

export function durationToPlanId(durationDays: AdminDurationDays): MayarPlanId {
  if (durationDays === 30) return "30_days";
  if (durationDays === 60) return "60_days";
  if (durationDays === 180) return "180_days";
  return "365_days";
}

export function calculateNextPremiumExpiry(params: {
  isCurrentlyActive: boolean;
  existingExpiresAtMs: number | null;
  durationDays: AdminDurationDays;
  nowMs?: number;
}): {
  newExpiresAtMs: number;
  baseTimeMs: number;
  extendedFromExisting: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  const canExtend =
    params.isCurrentlyActive &&
    typeof params.existingExpiresAtMs === "number" &&
    Number.isFinite(params.existingExpiresAtMs) &&
    params.existingExpiresAtMs > nowMs;

  const baseTimeMs = canExtend ? (params.existingExpiresAtMs as number) : nowMs;
  const newExpiresAtMs = baseTimeMs + params.durationDays * DAY_MS;

  return {
    newExpiresAtMs,
    baseTimeMs,
    extendedFromExisting: canExtend,
  };
}

function normalizeSupabaseRow(
  row: Record<string, unknown>,
  emailCol: string,
  nowMs = Date.now()
): AdminManagedUser | null {
  const rawEmail =
    typeof row[emailCol] === "string"
      ? (row[emailCol] as string)
      : typeof row.email === "string"
        ? row.email
        : "";
  const email = rawEmail.trim().toLowerCase();
  if (!email || isReservedInternalEmail(email)) return null;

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
    .map((v) => v.trim());

  const rawStatus =
    statusCandidates[0] ||
    (row.is_premium === true || row.isPremium === true || row.premium === true
      ? "Premium Active"
      : "Free / Trial");

  const lowerValues = statusCandidates.map((s) => s.toLowerCase());
  if (
    lowerValues.some(
      (s) =>
        s === "blocked" ||
        s === "diblokir" ||
        s === "deleted" ||
        s === "banned" ||
        s === "suspended"
    )
  ) {
    fallbackBlockedEmails.add(email);
    fallbackAdminUsersMap.delete(email);
    return null;
  }

  const rawExpiry =
    row.premium_until ??
    row.expires_at ??
    row.subscriptionExpiresAt ??
    row.subscription_expires_at;
  const expiresAtMs = parseTimestampMs(rawExpiry);
  const activatedAtMs = parseTimestampMs(row.activated_at);
  const createdAtMs = parseTimestampMs(row.created_at ?? row.inserted_at);
  const updatedAtMs = parseTimestampMs(row.updated_at);

  const explicitlyRevokedOrExpired = lowerValues.some(
    (s) => s === "expired" || s === "cancelled" || s === "canceled" || s === "revoked"
  );

  const hasPremiumText = lowerValues.some(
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
  const isPremiumActive = hasPremiumFlag && !isExpired;

  const status: AdminManagedUser["status"] = isPremiumActive
    ? "Premium Active"
    : hasPremiumFlag && isExpired
      ? "Expired"
      : "Free / Trial";

  const remainingDays =
    isPremiumActive && expiresAtMs
      ? Math.max(1, Math.ceil((expiresAtMs - nowMs) / DAY_MS))
      : 0;

  const rawName =
    typeof row.name === "string" && row.name.trim()
      ? row.name.trim()
      : typeof row.full_name === "string" && row.full_name.trim()
        ? row.full_name.trim()
        : email.split("@")[0] || "Pengguna Superlingo";

  const planLabel =
    typeof row.plan_name === "string" && row.plan_name.trim()
      ? row.plan_name.trim()
      : typeof row.planName === "string" && row.planName.trim()
        ? row.planName.trim()
        : isPremiumActive
          ? "Superlingo Premium"
          : "Free / Trial";

  return {
    id:
      typeof row.id === "string" || typeof row.id === "number"
        ? String(row.id)
        : `usr-${email}`,
    email,
    name: rawName.slice(0, 100),
    status,
    rawStatus,
    isPremiumActive,
    planLabel,
    activatedAt: toIsoOrNull(activatedAtMs),
    expiresAt: toIsoOrNull(expiresAtMs),
    expiresAtMs,
    remainingDays,
    createdAt: toIsoOrNull(createdAtMs),
    updatedAt: toIsoOrNull(updatedAtMs),
  };
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    return null;
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function hashAdminPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations,
      hash: "SHA-256",
    },
    key,
    256
  );
  return `pbkdf2_sha256$${iterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPbkdf2PasswordHash(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.trim().split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") {
    return false;
  }
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 500000) {
    return false;
  }
  const saltBytes = hexToBytes(parts[2]);
  const expectedHex = parts[3].trim().toLowerCase();
  if (!saltBytes || saltBytes.length < 8 || !/^[0-9a-f]{64}$/.test(expectedHex)) {
    return false;
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: "SHA-256",
    },
    key,
    256
  );
  const actualHex = bytesToHex(new Uint8Array(derived));
  return constantTimeEqual(actualHex, expectedHex);
}

function extractStoredHashForUser(
  rawValue: unknown,
  cleanUserLower: string
): string | null {
  if (typeof rawValue !== "string" || !rawValue.trim()) return null;
  const trimmed = rawValue.trim();
  if (trimmed.startsWith("pbkdf2_sha256$")) {
    return trimmed;
  }
  try {
    const parsed = JSON.parse(trimmed) as { u?: unknown; h?: unknown };
    if (
      typeof parsed.h === "string" &&
      parsed.h.startsWith("pbkdf2_sha256$") &&
      (typeof parsed.u !== "string" || parsed.u.trim().toLowerCase() === cleanUserLower)
    ) {
      return parsed.h;
    }
  } catch {
    return null;
  }
  return null;
}

async function loadPersistedAdminPasswordHash(
  username: string,
  env: AdminEnv
): Promise<string | null> {
  const cleanUserLower = username.trim().toLowerCase();
  const sb = getSupabaseConfig(env);
  if (sb.configured) {
    try {
      const lookupUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(
        ADMIN_CREDENTIAL_RECORD_EMAIL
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
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows[0]) {
          const fromPlan = extractStoredHashForUser(rows[0].plan_name, cleanUserLower);
          const fromName = extractStoredHashForUser(rows[0].name, cleanUserLower);
          const foundHash = fromPlan || fromName;
          if (foundHash) {
            fallbackAdminPasswordHashes.set(cleanUserLower, foundHash);
            return foundHash;
          }
        }
      }
    } catch {
      // Fallback to in-memory cache if Supabase lookup transiently fails
    }
  }
  return fallbackAdminPasswordHashes.get(cleanUserLower) || null;
}

async function savePersistedAdminPasswordHash(
  username: string,
  passwordHash: string,
  env: AdminEnv
): Promise<{ storageMode: "supabase" | "memory"; warning?: string }> {
  const cleanUserLower = username.trim().toLowerCase();
  fallbackAdminPasswordHashes.set(cleanUserLower, passwordHash);

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return { storageMode: "memory" };
  }

  const nowIso = new Date().toISOString();
  const encodedRecord = JSON.stringify({
    u: cleanUserLower,
    h: passwordHash,
    updatedAt: nowIso,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const updateBody: Record<string, unknown> = {
    name: encodedRecord,
    plan_name: encodedRecord,
    updated_at: nowIso,
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(
      ADMIN_CREDENTIAL_RECORD_EMAIL
    )}`;
    const patchRes = await resilientSupabaseWrite({
      url: patchUrl,
      method: "PATCH",
      headers,
      body: updateBody,
    });

    if (patchRes.ok) {
      const updatedRows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(updatedRows) && updatedRows.length > 0) {
        const persisted =
          extractStoredHashForUser(updatedRows[0].plan_name, cleanUserLower) ||
          extractStoredHashForUser(updatedRows[0].name, cleanUserLower);
        if (persisted) {
          return { storageMode: "supabase" };
        }
      }
    }

    const insertPayload: Record<string, unknown> = {
      [sb.emailCol]: ADMIN_CREDENTIAL_RECORD_EMAIL,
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
      if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
        upsertRes = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${sb.tableName}`,
          method: "POST",
          headers,
          body: insertPayload,
          requiredKeys: [sb.emailCol],
        });
      }
    }

    if (upsertRes.ok) {
      const insertedRows = (await upsertRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      const first = Array.isArray(insertedRows) ? insertedRows[0] : undefined;
      const persisted =
        first &&
        (extractStoredHashForUser(first.plan_name, cleanUserLower) ||
          extractStoredHashForUser(first.name, cleanUserLower));
      if (persisted) {
        return { storageMode: "supabase" };
      }
      return {
        storageMode: "memory",
        warning:
          "Password tersimpan pada sesi server aktif, namun kolom penyimpanan di tabel Supabase belum mendukung field hash admin.",
      };
    }

    const errMsg = await upsertRes.text().catch(() => `HTTP ${upsertRes.status}`);
    return {
      storageMode: "memory",
      warning: `Password tersimpan pada sesi server aktif, namun sinkronisasi Supabase mengembalikan ${upsertRes.status}: ${errMsg.slice(0, 120)}`,
    };
  } catch (err) {
    return {
      storageMode: "memory",
      warning: err instanceof Error ? err.message : String(err),
    };
  }
}

function getSessionSecret(env: AdminEnv): string {
  const explicit = (env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const derived = (
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.MAYAR_API_KEY ||
    env.ADMIN_PASSWORD ||
    DEFAULT_ADMIN_PASSWORD_HASH
  ).trim();
  return `superlingo-admin-session:${derived}`;
}

function base64UrlEncode(data: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < data.length; i += 1) {
    binary += String.fromCharCode(data[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
  env: AdminEnv
): Promise<boolean> {
  const expectedUsername = (env.ADMIN_USERNAME || "admin").trim();
  const cleanUser = username.trim();
  if (!cleanUser || !constantTimeEqual(cleanUser, expectedUsername)) {
    return false;
  }

  const persistedHash = await loadPersistedAdminPasswordHash(cleanUser, env);
  if (persistedHash) {
    return verifyPbkdf2PasswordHash(password, persistedHash);
  }

  const configuredPassword = (env.ADMIN_PASSWORD || "").trim();
  if (configuredPassword) {
    return constantTimeEqual(password, configuredPassword);
  }

  const expectedHash = (env.ADMIN_PASSWORD_HASH || DEFAULT_ADMIN_PASSWORD_HASH).trim().toLowerCase();
  if (expectedHash.startsWith("pbkdf2_sha256$")) {
    return verifyPbkdf2PasswordHash(password, expectedHash);
  }
  const actualHash = await sha256Hex(`${ADMIN_CREDENTIAL_SALT}${password}`);
  return constantTimeEqual(actualHash, expectedHash);
}

export async function changeAdminPassword(params: {
  env: AdminEnv;
  username: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{
  ok: boolean;
  storageMode?: "supabase" | "memory";
  warning?: string;
  error?: string;
}> {
  const cleanUser = params.username.trim();
  if (!cleanUser) {
    return { ok: false, error: "Username admin tidak valid." };
  }
  if (!params.currentPassword) {
    return { ok: false, error: "Password saat ini wajib diisi." };
  }
  if (typeof params.newPassword !== "string" || params.newPassword.length < 8) {
    return { ok: false, error: "Password baru minimal 8 karakter." };
  }
  if (params.newPassword.length > 128) {
    return { ok: false, error: "Password baru maksimal 128 karakter." };
  }
  if (params.newPassword === params.currentPassword) {
    return { ok: false, error: "Password baru harus berbeda dari password saat ini." };
  }

  const validCurrent = await verifyAdminCredentials(
    cleanUser,
    params.currentPassword,
    params.env
  );
  if (!validCurrent) {
    return { ok: false, error: "Password saat ini tidak sesuai." };
  }

  const newHash = await hashAdminPassword(params.newPassword);
  const saved = await savePersistedAdminPasswordHash(cleanUser, newHash, params.env);
  return {
    ok: true,
    storageMode: saved.storageMode,
    warning: saved.warning,
  };
}

export async function issueAdminSessionToken(
  username: string,
  env: AdminEnv
): Promise<{ token: string; expiresAt: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + 12 * 60 * 60;
  const payloadJson = JSON.stringify({
    sub: username,
    role: "admin",
    iat: nowSec,
    exp: expSec,
  });
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(payloadJson));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSessionSecret(env)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64)
  );
  const sigB64 = base64UrlEncode(new Uint8Array(sigBuf));
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: expSec * 1000,
  };
}

export async function verifyAdminSessionToken(
  token: string,
  env: AdminEnv
): Promise<{ username: string } | null> {
  const parts = token.trim().split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(getSessionSecret(env)),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = base64UrlDecode(sigB64);
    const validSig = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(payloadB64)
    );
    if (!validSig) return null;

    const payloadBytes = base64UrlDecode(payloadB64);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (payload.role !== "admin" || !payload.sub || typeof payload.exp !== "number") {
      return null;
    }
    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { username: payload.sub };
  } catch {
    return null;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 4500): Promise<Response> {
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
    const singleQuoteMatch = errorText.includes(`'${key}'`);
    const doubleQuoteMatch = errorText.includes(`"${key}"`);
    const plainMatch = new RegExp(`\\b${key}\\b`, "i").test(errorText);
    if (singleQuoteMatch || doubleQuoteMatch || plainMatch) {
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

    if (res.ok) {
      return res;
    }

    if (res.status !== 400 && res.status !== 404) {
      return res;
    }

    const errText = await res.clone().text().catch(() => "");
    if (!errText.includes("PGRST204") && !errText.toLowerCase().includes("column")) {
      return res;
    }

    const stripped = stripMissingColumnFromBody(payload, errText);
    if (!stripped) {
      return res;
    }

    const required = params.requiredKeys || [];
    for (const reqKey of required) {
      if (!(reqKey in stripped)) {
        return res;
      }
    }

    if (Object.keys(stripped).length === 0) {
      return res;
    }

    payload = stripped;
  }

  return fetchWithTimeout(params.url, {
    method: params.method,
    headers: params.headers,
    body: JSON.stringify(payload),
  });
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

function readFirestoreFieldString(
  fields: Record<string, unknown>,
  key: string
): string {
  const entry = fields[key] as { stringValue?: unknown } | undefined;
  return typeof entry?.stringValue === "string" ? entry.stringValue.trim() : "";
}

function readFirestoreFieldNumber(
  fields: Record<string, unknown>,
  key: string
): number | null {
  const entry = fields[key] as { integerValue?: unknown; doubleValue?: unknown } | undefined;
  if (!entry) return null;
  const raw = entry.integerValue ?? entry.doubleValue;
  const num = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  return Number.isFinite(num) ? num : null;
}

export async function readOwnFirestoreSubscriptionStatus(params: {
  projectId: string;
  databaseId?: string;
  uid: string;
  idToken: string;
}): Promise<{
  isPremiumActive: boolean;
  planLabel: string;
  expiresAtMs: number | null;
} | null> {
  const cleanProject = params.projectId.trim();
  const cleanDb = (params.databaseId || "(default)").trim() || "(default)";
  const cleanUid = params.uid.trim();
  if (!cleanProject || !cleanUid || !params.idToken) return null;

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      cleanProject
    )}/databases/${encodeURIComponent(cleanDb)}/documents/users/${encodeURIComponent(cleanUid)}`;
    const res = await fetchWithTimeout(
      url,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${params.idToken}`,
        },
      },
      2200
    );
    if (!res.ok) return null;
    const docData = (await res.json().catch(() => null)) as {
      fields?: Record<string, unknown>;
    } | null;
    const fields = docData?.fields;
    if (!fields) return null;

    const tier = readFirestoreFieldString(fields, "subscriptionTier").toLowerCase();
    const accountStatus = readFirestoreFieldString(fields, "accountStatus").toLowerCase();
    const subStatus = readFirestoreFieldString(fields, "subscriptionStatus").toLowerCase();
    const paymentStatus = readFirestoreFieldString(fields, "paymentStatus").toLowerCase();
    const expiresAtRaw = readFirestoreFieldNumber(fields, "subscriptionExpiresAt");
    const expiresAtMs =
      expiresAtRaw && expiresAtRaw > 0
        ? expiresAtRaw < 1e12
          ? expiresAtRaw * 1000
          : expiresAtRaw
        : null;

    const hasPremiumFlag =
      tier === "premium" ||
      tier === "pro" ||
      accountStatus === "active_paid" ||
      subStatus === "active" ||
      paymentStatus === "paid";

    if (!hasPremiumFlag) return null;
    if (expiresAtMs && expiresAtMs <= Date.now()) return null;

    const planLabel =
      readFirestoreFieldString(fields, "subscriptionPlanLabel") || "Superlingo PREMIUM";
    return {
      isPremiumActive: true,
      planLabel,
      expiresAtMs,
    };
  } catch {
    return null;
  }
}

async function writeSupabasePremiumWithFallback(params: {
  sb: ReturnType<typeof getSupabaseConfig>;
  env: AdminEnv;
  cleanEmail: string;
  resolvedName: string;
  planId: MayarPlanId;
  planLabel: string;
  activatedAtIso: string;
  expiresAtIso: string;
  nowIso: string;
  nowMs: number;
  insertIfMissing: boolean;
}): Promise<{
  ok: boolean;
  user?: AdminManagedUser;
  error?: string;
}> {
  const { sb, cleanEmail, resolvedName, planId, planLabel, activatedAtIso, expiresAtIso, nowIso, nowMs } =
    params;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const activeStatusEnv = (params.env.SUPABASE_ACTIVE_STATUS || "").trim();
  const payloadVariants: Array<Record<string, unknown>> = [
    {
      status: "Premium Active",
      subscription_status: "Premium Active",
      is_premium: true,
      plan_id: planId,
      plan_name: planLabel,
      activated_at: activatedAtIso,
      expires_at: expiresAtIso,
      premium_until: expiresAtIso,
      updated_at: nowIso,
    },
    {
      status: activeStatusEnv || "active",
      subscription_status: "premium",
      is_premium: true,
      plan_id: planId,
      plan_name: planLabel,
      activated_at: activatedAtIso,
      expires_at: expiresAtIso,
      premium_until: expiresAtIso,
      updated_at: nowIso,
    },
    {
      status: "premium",
      subscription_status: "active",
      is_premium: true,
      plan_name: planLabel,
      expires_at: expiresAtIso,
      premium_until: expiresAtIso,
      updated_at: nowIso,
    },
    {
      status: "active",
      is_premium: true,
      expires_at: expiresAtIso,
      updated_at: nowIso,
    },
    {
      is_premium: true,
      expires_at: expiresAtIso,
      updated_at: nowIso,
    },
  ];

  const patchUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
    escapePostgrestIlikeExact(cleanEmail)
  )}`;

  let lastError = "";
  let rowMissing = false;

  for (const variant of payloadVariants) {
    const patchRes = await resilientSupabaseWrite({
      url: patchUrl,
      method: "PATCH",
      headers,
      body: variant,
    });

    if (patchRes.ok) {
      const updatedRows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(updatedRows) && updatedRows.length > 0) {
        const normalized = normalizeSupabaseRow(updatedRows[0], sb.emailCol, nowMs);
        if (normalized && normalized.isPremiumActive) {
          return { ok: true, user: normalized };
        }
        lastError = "Kolom status/premium belum ter-update pada baris Supabase.";
        continue;
      }
      rowMissing = true;
      break;
    }

    const errText = await patchRes.text().catch(() => `HTTP ${patchRes.status}`);
    lastError = `HTTP ${patchRes.status}: ${errText.slice(0, 140)}`;
  }

  if (rowMissing || params.insertIfMissing) {
    const upsertUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?on_conflict=${sb.emailCol}`;
    for (const variant of payloadVariants) {
      const insertPayload: Record<string, unknown> = {
        [sb.emailCol]: cleanEmail,
        name: resolvedName,
        created_at: nowIso,
        ...variant,
      };

      let upsertRes = await resilientSupabaseWrite({
        url: upsertUrl,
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
        if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
          upsertRes = await resilientSupabaseWrite({
            url: `${sb.baseUrl}/rest/v1/${sb.tableName}`,
            method: "POST",
            headers,
            body: insertPayload,
            requiredKeys: [sb.emailCol],
          });
        }
      }

      if (upsertRes.ok) {
        const insertedRows = (await upsertRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        const normalized =
          Array.isArray(insertedRows) && insertedRows[0]
            ? normalizeSupabaseRow(insertedRows[0], sb.emailCol, nowMs)
            : null;
        if (!normalized || normalized.isPremiumActive) {
          return { ok: true, user: normalized || undefined };
        }
      } else {
        const errText = await upsertRes.text().catch(() => `HTTP ${upsertRes.status}`);
        lastError = `HTTP ${upsertRes.status}: ${errText.slice(0, 140)}`;
      }
    }
  }

  return { ok: false, error: lastError || "Gagal menulis status Premium ke Supabase." };
}

export type UserSyncIntent = "login" | "register" | "session" | "check";

function isRowMarkedBlocked(row: Record<string, unknown>): boolean {
  const candidates = [row.status, row.subscription_status, row.account_status]
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().toLowerCase());
  return candidates.some(
    (s) => s === "blocked" || s === "diblokir" || s === "deleted" || s === "banned"
  );
}

export async function isUserBlockedInStore(
  email: string,
  env: AdminEnv
): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || isReservedInternalEmail(cleanEmail)) return false;

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return fallbackBlockedEmails.has(cleanEmail);
  }

  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  try {
    const tombstoneUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(
      tombstoneEmail
    )}&select=${sb.emailCol}&limit=1`;
    const tombRes = await fetchWithTimeout(tombstoneUrl, { method: "GET", headers });
    if (tombRes.ok) {
      const tombRows = (await tombRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(tombRows) && tombRows.length > 0) {
        fallbackBlockedEmails.add(cleanEmail);
        return true;
      }

      const userUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(cleanEmail)
      )}&limit=1`;
      const userRes = await fetchWithTimeout(userUrl, { method: "GET", headers });
      if (userRes.ok) {
        const userRows = (await userRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(userRows) && userRows[0] && isRowMarkedBlocked(userRows[0])) {
          fallbackBlockedEmails.add(cleanEmail);
          return true;
        }
        fallbackBlockedEmails.delete(cleanEmail);
        return false;
      }

      fallbackBlockedEmails.delete(cleanEmail);
      return false;
    }
  } catch {
    // fallback to memory set on transient network error
  }

  return fallbackBlockedEmails.has(cleanEmail);
}

async function clearUserBlockedInStore(cleanEmail: string, env: AdminEnv): Promise<void> {
  fallbackBlockedEmails.delete(cleanEmail);
  fallbackAdminUsersMap.delete(cleanEmail);
  clearVerifiedPaymentForEmail(cleanEmail);

  const sb = getSupabaseConfig(env);
  if (!sb.configured) return;

  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  await fetchWithTimeout(
    `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=eq.${encodeURIComponent(tombstoneEmail)}`,
    { method: "DELETE", headers }
  ).catch(() => null);
}

export async function blockOrDeleteUserByAdmin(params: {
  env: AdminEnv;
  email: string;
}): Promise<{
  ok: boolean;
  email: string;
  storageMode: "supabase" | "memory";
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Format email pengguna tidak valid.");
  }
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat diblokir atau dihapus.");
  }

  fallbackBlockedEmails.add(cleanEmail);
  fallbackAdminUsersMap.delete(cleanEmail);
  clearVerifiedPaymentForEmail(cleanEmail);

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured) {
    return {
      ok: true,
      email: cleanEmail,
      storageMode: "memory",
    };
  }

  const nowIso = new Date().toISOString();
  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  let rowRemovedOrNeutralized = false;
  let lastError = "";

  try {
    const deleteUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}`;
    const deleteRes = await fetchWithTimeout(deleteUrl, { method: "DELETE", headers });
    if (deleteRes.ok) {
      rowRemovedOrNeutralized = true;
    } else {
      const neutralVariants: Array<Record<string, unknown>> = [
        {
          status: "blocked",
          subscription_status: "blocked",
          is_premium: false,
          plan_id: null,
          plan_name: "Diblokir",
          activated_at: null,
          expires_at: null,
          premium_until: null,
          updated_at: nowIso,
        },
        {
          status: "free",
          is_premium: false,
          expires_at: null,
          updated_at: nowIso,
        },
        {
          is_premium: false,
          updated_at: nowIso,
        },
      ];
      for (const variant of neutralVariants) {
        const patchRes = await resilientSupabaseWrite({
          url: deleteUrl,
          method: "PATCH",
          headers,
          body: variant,
        });
        if (patchRes.ok) {
          rowRemovedOrNeutralized = true;
          break;
        }
      }
      if (!rowRemovedOrNeutralized) {
        lastError = await deleteRes.text().catch(() => `HTTP ${deleteRes.status}`);
      }
    }

    const tombstoneVariants: Array<Record<string, unknown>> = [
      {
        [sb.emailCol]: tombstoneEmail,
        name: cleanEmail,
        status: "system_internal",
        subscription_status: "system_internal",
        is_premium: false,
        plan_name: "blocked",
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        [sb.emailCol]: tombstoneEmail,
        name: cleanEmail,
        status: "free",
        is_premium: false,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        [sb.emailCol]: tombstoneEmail,
        name: cleanEmail,
      },
    ];

    let tombstoneSaved = false;
    for (const variant of tombstoneVariants) {
      let upsertRes = await resilientSupabaseWrite({
        url: `${sb.baseUrl}/rest/v1/${sb.tableName}?on_conflict=${sb.emailCol}`,
        method: "POST",
        headers: {
          ...headers,
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: variant,
        requiredKeys: [sb.emailCol],
      });

      if (!upsertRes.ok && upsertRes.status === 400) {
        const errText = await upsertRes.clone().text().catch(() => "");
        if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
          upsertRes = await resilientSupabaseWrite({
            url: `${sb.baseUrl}/rest/v1/${sb.tableName}`,
            method: "POST",
            headers,
            body: variant,
            requiredKeys: [sb.emailCol],
          });
        }
      }

      if (upsertRes.ok) {
        tombstoneSaved = true;
        break;
      }
      lastError = await upsertRes.text().catch(() => `HTTP ${upsertRes.status}`);
    }

    if (tombstoneSaved) {
      return {
        ok: true,
        email: cleanEmail,
        storageMode: "supabase",
      };
    }

    return {
      ok: true,
      email: cleanEmail,
      storageMode: "memory",
      error: lastError
        ? `Status blokir aktif di sesi server, namun penyimpanan tombstone Supabase gagal: ${lastError.slice(0, 140)}`
        : "Status blokir aktif di sesi server, namun Supabase gagal menulis catatan blokir.",
    };
  } catch (err) {
    return {
      ok: true,
      email: cleanEmail,
      storageMode: "memory",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function syncRegisteredUserAccount(params: {
  env: AdminEnv;
  email: string;
  name?: string;
  uid?: string;
  intent?: UserSyncIntent;
  firestoreAuth?: {
    projectId: string;
    databaseId?: string;
    idToken: string;
  };
}): Promise<{
  ok: boolean;
  blocked?: boolean;
  error?: string;
  action: "existing" | "created" | "re_registered" | "blocked";
  storageMode: "supabase" | "memory";
  user?: AdminManagedUser;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat disinkronkan.");
  }
  const intent: UserSyncIntent = params.intent || "session";
  const currentlyBlocked = await isUserBlockedInStore(cleanEmail, params.env);

  if (currentlyBlocked && intent !== "register") {
    fallbackAdminUsersMap.delete(cleanEmail);
    clearVerifiedPaymentForEmail(cleanEmail);
    return {
      ok: false,
      blocked: true,
      action: "blocked",
      storageMode: getSupabaseConfig(params.env).configured ? "supabase" : "memory",
      error:
        "Akun Anda telah diblokir atau dihapus oleh Admin. Anda tidak dapat masuk dan harus mendaftar ulang melalui tab Daftar Akun untuk status Free Trial baru.",
    };
  }

  const emailPrefix = cleanEmail.split("@")[0] || "Pengguna Superlingo";
  const providedName = (params.name || "").trim().slice(0, 100);
  const cleanName = providedName.length >= 2 ? providedName : emailPrefix.slice(0, 100);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (currentlyBlocked && intent === "register") {
    await clearUserBlockedInStore(cleanEmail, params.env);

    const freshFreeUser: AdminManagedUser = {
      id: params.uid || `usr-${cleanEmail}`,
      email: cleanEmail,
      name: cleanName,
      status: "Free / Trial",
      rawStatus: "Free / Trial",
      isPremiumActive: false,
      planLabel: "Free / Trial",
      activatedAt: null,
      expiresAt: null,
      expiresAtMs: null,
      remainingDays: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    fallbackAdminUsersMap.set(cleanEmail, freshFreeUser);

    const sbReset = getSupabaseConfig(params.env);
    if (!sbReset.configured) {
      return {
        ok: true,
        blocked: false,
        action: "re_registered",
        storageMode: "memory",
        user: freshFreeUser,
      };
    }

    const resetHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: sbReset.serviceKey,
      Authorization: `Bearer ${sbReset.serviceKey}`,
      Accept: "application/json",
      Prefer: "return=representation",
    };

    try {
      await fetchWithTimeout(
        `${sbReset.baseUrl}/rest/v1/${sbReset.tableName}?${sbReset.emailCol}=ilike.${encodeURIComponent(
          escapePostgrestIlikeExact(cleanEmail)
        )}`,
        { method: "DELETE", headers: resetHeaders }
      ).catch(() => null);

      const reInsertVariants: Array<Record<string, unknown>> = [
        {
          [sbReset.emailCol]: cleanEmail,
          name: cleanName,
          status: "Free / Trial",
          subscription_status: "free_trial",
          is_premium: false,
          plan_id: null,
          plan_name: "Free / Trial",
          activated_at: null,
          expires_at: null,
          premium_until: null,
          created_at: nowIso,
          updated_at: nowIso,
        },
        {
          [sbReset.emailCol]: cleanEmail,
          name: cleanName,
          status: "free_trial",
          subscription_status: "free",
          is_premium: false,
          created_at: nowIso,
          updated_at: nowIso,
        },
        {
          [sbReset.emailCol]: cleanEmail,
          name: cleanName,
          status: "free",
          is_premium: false,
          created_at: nowIso,
          updated_at: nowIso,
        },
        {
          [sbReset.emailCol]: cleanEmail,
          name: cleanName,
        },
      ];

      for (const variant of reInsertVariants) {
        let upsertRes = await resilientSupabaseWrite({
          url: `${sbReset.baseUrl}/rest/v1/${sbReset.tableName}?on_conflict=${sbReset.emailCol}`,
          method: "POST",
          headers: {
            ...resetHeaders,
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: variant,
          requiredKeys: [sbReset.emailCol],
        });
        if (!upsertRes.ok && upsertRes.status === 400) {
          const errText = await upsertRes.clone().text().catch(() => "");
          if (errText.includes("42P10") || errText.toLowerCase().includes("no unique")) {
            upsertRes = await resilientSupabaseWrite({
              url: `${sbReset.baseUrl}/rest/v1/${sbReset.tableName}`,
              method: "POST",
              headers: resetHeaders,
              body: variant,
              requiredKeys: [sbReset.emailCol],
            });
          }
        }
        if (upsertRes.ok) {
          const createdRows = (await upsertRes.json().catch(() => [])) as Array<
            Record<string, unknown>
          >;
          const normalized =
            Array.isArray(createdRows) && createdRows[0]
              ? normalizeSupabaseRow(createdRows[0], sbReset.emailCol, nowMs) || freshFreeUser
              : freshFreeUser;
          fallbackAdminUsersMap.set(cleanEmail, normalized);
          return {
            ok: true,
            blocked: false,
            action: "re_registered",
            storageMode: "supabase",
            user: normalized,
          };
        }
      }
    } catch (err) {
      console.warn("[AdminSync] Supabase re-registration reset warning:", err);
    }

    return {
      ok: true,
      blocked: false,
      action: "re_registered",
      storageMode: "memory",
      user: freshFreeUser,
    };
  }

  const [firestorePremium, memoryPayment] = await Promise.all([
    params.firestoreAuth && params.uid
      ? readOwnFirestoreSubscriptionStatus({
          projectId: params.firestoreAuth.projectId,
          databaseId: params.firestoreAuth.databaseId,
          uid: params.uid,
          idToken: params.firestoreAuth.idToken,
        })
      : Promise.resolve(null),
    Promise.resolve(getLatestVerifiedPaymentForEmail(cleanEmail, nowMs)),
  ]);

  const externalPremiumExpiresMs =
    firestorePremium?.isPremiumActive
      ? firestorePremium.expiresAtMs ?? nowMs + 30 * DAY_MS
      : memoryPayment
        ? memoryPayment.expiresAt ?? nowMs + (memoryPayment.durationDays || 30) * DAY_MS
        : null;
  const externalPremiumLabel =
    firestorePremium?.planLabel ||
    (memoryPayment ? getMayarPlan(memoryPayment.planId).label : "Superlingo PREMIUM");

  const existingMemory = fallbackAdminUsersMap.get(cleanEmail);
  const existingStillActive = Boolean(
    (existingMemory?.isPremiumActive &&
      (!existingMemory.expiresAtMs || existingMemory.expiresAtMs > nowMs)) ||
      (externalPremiumExpiresMs && externalPremiumExpiresMs > nowMs)
  );
  const effectiveExpiresMs =
    existingMemory?.expiresAtMs && externalPremiumExpiresMs
      ? Math.max(existingMemory.expiresAtMs, externalPremiumExpiresMs)
      : existingMemory?.expiresAtMs ?? externalPremiumExpiresMs;

  const existingExpired = Boolean(
    !existingStillActive &&
      existingMemory?.isPremiumActive &&
      existingMemory.expiresAtMs &&
      existingMemory.expiresAtMs <= nowMs
  );

  const resolvedMemoryName =
    providedName.length >= 2 &&
    (!existingMemory?.name || existingMemory.name.toLowerCase() === emailPrefix.toLowerCase())
      ? providedName
      : existingMemory?.name || cleanName;

  const defaultMemoryUser: AdminManagedUser = existingMemory
    ? {
        ...existingMemory,
        name: resolvedMemoryName,
        status: existingStillActive
          ? "Premium Active"
          : existingExpired
            ? "Expired"
            : existingMemory.status,
        rawStatus: existingStillActive ? "Premium Active" : existingMemory.rawStatus,
        isPremiumActive: existingStillActive,
        planLabel: existingStillActive
          ? existingMemory.isPremiumActive
            ? existingMemory.planLabel
            : externalPremiumLabel
          : existingMemory.planLabel,
        activatedAt: existingStillActive
          ? existingMemory.activatedAt || nowIso
          : existingMemory.activatedAt,
        expiresAt: existingStillActive ? toIsoOrNull(effectiveExpiresMs) : existingMemory.expiresAt,
        expiresAtMs: existingStillActive ? effectiveExpiresMs : existingMemory.expiresAtMs,
        remainingDays:
          existingStillActive && effectiveExpiresMs
            ? Math.max(1, Math.ceil((effectiveExpiresMs - nowMs) / DAY_MS))
            : existingStillActive
              ? Math.max(1, existingMemory.remainingDays || 30)
              : 0,
        updatedAt: existingStillActive && !existingMemory.isPremiumActive ? nowIso : existingMemory.updatedAt || nowIso,
      }
    : {
        id: params.uid || `usr-${cleanEmail}`,
        email: cleanEmail,
        name: cleanName,
        status: existingStillActive ? "Premium Active" : "Free / Trial",
        rawStatus: existingStillActive ? "Premium Active" : "Free / Trial",
        isPremiumActive: existingStillActive,
        planLabel: existingStillActive ? externalPremiumLabel : "Free / Trial",
        activatedAt: existingStillActive ? nowIso : null,
        expiresAt: existingStillActive ? toIsoOrNull(effectiveExpiresMs) : null,
        expiresAtMs: existingStillActive ? effectiveExpiresMs : null,
        remainingDays:
          existingStillActive && effectiveExpiresMs
            ? Math.max(1, Math.ceil((effectiveExpiresMs - nowMs) / DAY_MS))
            : 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
  fallbackAdminUsersMap.set(cleanEmail, defaultMemoryUser);

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured) {
    return {
      ok: true,
      action: existingMemory ? "existing" : "created",
      storageMode: "memory",
      user: defaultMemoryUser,
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  try {
    const lookupUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}&limit=1`;
    const lookupRes = await fetchWithTimeout(lookupUrl, { method: "GET", headers });
    if (lookupRes.ok) {
      const rows = (await lookupRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows) && rows.length > 0) {
        let normalized = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs) || defaultMemoryUser;

        if (!normalized.isPremiumActive && defaultMemoryUser.isPremiumActive) {
          const promotedExpiresIso =
            defaultMemoryUser.expiresAt || new Date(nowMs + 30 * DAY_MS).toISOString();
          const promoted = await writeSupabasePremiumWithFallback({
            sb,
            env: params.env,
            cleanEmail,
            resolvedName: resolvedMemoryName,
            planId: "30_days",
            planLabel: defaultMemoryUser.planLabel || externalPremiumLabel,
            activatedAtIso: defaultMemoryUser.activatedAt || nowIso,
            expiresAtIso: promotedExpiresIso,
            nowIso,
            nowMs,
            insertIfMissing: false,
          });
          normalized = promoted.user || defaultMemoryUser;
        } else if (
          providedName.length >= 2 &&
          normalized.name.toLowerCase() === emailPrefix.toLowerCase() &&
          providedName !== normalized.name
        ) {
          await resilientSupabaseWrite({
            url: `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
              escapePostgrestIlikeExact(cleanEmail)
            )}`,
            method: "PATCH",
            headers,
            body: { name: providedName, updated_at: nowIso },
          }).catch(() => null);
          normalized = { ...normalized, name: providedName };
        }

        fallbackAdminUsersMap.set(cleanEmail, normalized);
        return {
          ok: true,
          action: "existing",
          storageMode: "supabase",
          user: normalized,
        };
      }
    }

    if (defaultMemoryUser.isPremiumActive) {
      const promotedExpiresIso =
        defaultMemoryUser.expiresAt || new Date(nowMs + 30 * DAY_MS).toISOString();
      const promoted = await writeSupabasePremiumWithFallback({
        sb,
        env: params.env,
        cleanEmail,
        resolvedName: cleanName,
        planId: "30_days",
        planLabel: defaultMemoryUser.planLabel || externalPremiumLabel,
        activatedAtIso: nowIso,
        expiresAtIso: promotedExpiresIso,
        nowIso,
        nowMs,
        insertIfMissing: true,
      });
      const finalUser = promoted.user || defaultMemoryUser;
      fallbackAdminUsersMap.set(cleanEmail, finalUser);
      return {
        ok: true,
        action: "created",
        storageMode: promoted.ok ? "supabase" : "memory",
        user: finalUser,
      };
    }

    const freeInsertVariants: Array<Record<string, unknown>> = [
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        status: "Free / Trial",
        subscription_status: "free_trial",
        is_premium: false,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        status: "free_trial",
        subscription_status: "free",
        is_premium: false,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        status: "free",
        is_premium: false,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
      },
    ];

    for (const insertBody of freeInsertVariants) {
      const insertRes = await resilientSupabaseWrite({
        url: `${sb.baseUrl}/rest/v1/${sb.tableName}`,
        method: "POST",
        headers,
        body: insertBody,
        requiredKeys: [sb.emailCol],
      });

      if (insertRes.ok) {
        const createdRows = (await insertRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        const normalized =
          Array.isArray(createdRows) && createdRows[0]
            ? normalizeSupabaseRow(createdRows[0], sb.emailCol, nowMs) || defaultMemoryUser
            : defaultMemoryUser;
        fallbackAdminUsersMap.set(cleanEmail, normalized);
        return {
          ok: true,
          action: "created",
          storageMode: "supabase",
          user: normalized,
        };
      }
    }
  } catch (err) {
    console.warn("[AdminSync] Supabase register sync warning:", err);
  }

  return {
    ok: true,
    action: existingMemory ? "existing" : "created",
    storageMode: "memory",
    user: defaultMemoryUser,
  };
}

export async function listAdminManagedUsers(env: AdminEnv): Promise<{
  users: AdminManagedUser[];
  storageMode: "supabase" | "memory";
  supabaseError?: string;
}> {
  const nowMs = Date.now();
  const byEmail = new Map<string, AdminManagedUser>();

  for (const [email, user] of fallbackAdminUsersMap.entries()) {
    const refreshedStatus: AdminManagedUser["status"] =
      user.isPremiumActive && user.expiresAtMs && user.expiresAtMs <= nowMs
        ? "Expired"
        : user.isPremiumActive
          ? "Premium Active"
          : user.status;
    byEmail.set(email, {
      ...user,
      status: refreshedStatus,
      isPremiumActive: refreshedStatus === "Premium Active",
      remainingDays:
        refreshedStatus === "Premium Active" && user.expiresAtMs
          ? Math.max(1, Math.ceil((user.expiresAtMs - nowMs) / DAY_MS))
          : 0,
    });
  }

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    const users = Array.from(byEmail.values()).sort((a, b) => {
      const ta = Math.max(Date.parse(a.updatedAt || "") || 0, Date.parse(a.createdAt || "") || 0);
      const tb = Math.max(Date.parse(b.updatedAt || "") || 0, Date.parse(b.createdAt || "") || 0);
      return tb - ta;
    });
    return { users, storageMode: "memory" };
  }

  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  const queryCandidates = [
    `${sb.baseUrl}/rest/v1/${sb.tableName}?select=*&order=updated_at.desc.nullslast&limit=200`,
    `${sb.baseUrl}/rest/v1/${sb.tableName}?select=*&order=created_at.desc.nullslast&limit=200`,
    `${sb.baseUrl}/rest/v1/${sb.tableName}?select=*&limit=200`,
  ];

  let supabaseError: string | undefined;
  let fetchedSuccess = false;

  const tombstoneSet = new Set<string>(fallbackBlockedEmails);
  if (sb.configured) {
    try {
      const tombRes = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=like.${encodeURIComponent(
          `${BLOCKED_TOMBSTONE_PREFIX}*`
        )}&select=${sb.emailCol}&limit=500`,
        { method: "GET", headers }
      );
      if (tombRes.ok) {
        const tombRows = (await tombRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(tombRows)) {
          const dbTombstones = new Set<string>();
          for (const row of tombRows) {
            const blockedEmail = extractBlockedEmailFromTombstone(row[sb.emailCol] ?? row.email);
            if (blockedEmail) {
              dbTombstones.add(blockedEmail);
              tombstoneSet.add(blockedEmail);
              fallbackBlockedEmails.add(blockedEmail);
            }
          }
          for (const cachedEmail of Array.from(fallbackBlockedEmails)) {
            if (!dbTombstones.has(cachedEmail)) {
              fallbackBlockedEmails.delete(cachedEmail);
              tombstoneSet.delete(cachedEmail);
            }
          }
        }
      }
    } catch {
      // ignore tombstone query error and use local cache
    }
  }

  for (const blockedEmail of tombstoneSet) {
    byEmail.delete(blockedEmail);
    fallbackAdminUsersMap.delete(blockedEmail);
  }

  for (const candidateUrl of queryCandidates) {
    try {
      const res = await fetchWithTimeout(candidateUrl, { method: "GET", headers });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        supabaseError = `HTTP ${res.status}: ${errText.slice(0, 140)}`;
        continue;
      }
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const maybeTombstone = extractBlockedEmailFromTombstone(row[sb.emailCol] ?? row.email);
          if (maybeTombstone) {
            tombstoneSet.add(maybeTombstone);
            byEmail.delete(maybeTombstone);
            fallbackAdminUsersMap.delete(maybeTombstone);
            continue;
          }
          const normalized = normalizeSupabaseRow(row, sb.emailCol, nowMs);
          if (!normalized || tombstoneSet.has(normalized.email)) {
            if (normalized?.email) {
              byEmail.delete(normalized.email);
              fallbackAdminUsersMap.delete(normalized.email);
            }
            continue;
          }

          const existingMem = byEmail.get(normalized.email);
          const memUpdatedMs = existingMem ? Date.parse(existingMem.updatedAt || "") || 0 : 0;
          const dbUpdatedMs = Date.parse(normalized.updatedAt || "") || 0;

          if (
            existingMem &&
            existingMem.isPremiumActive &&
            !normalized.isPremiumActive &&
            memUpdatedMs > dbUpdatedMs
          ) {
            byEmail.set(normalized.email, existingMem);
            continue;
          }

          const paymentMem = getLatestVerifiedPaymentForEmail(normalized.email, nowMs);
          if (!normalized.isPremiumActive && paymentMem) {
            const payExpiresMs =
              paymentMem.expiresAt ?? nowMs + (paymentMem.durationDays || 30) * DAY_MS;
            const promoted: AdminManagedUser = {
              ...normalized,
              status: "Premium Active",
              rawStatus: "Premium Active",
              isPremiumActive: true,
              planLabel: getMayarPlan(paymentMem.planId).label,
              activatedAt: toIsoOrNull(paymentMem.paidAt) || normalized.activatedAt,
              expiresAt: toIsoOrNull(payExpiresMs),
              expiresAtMs: payExpiresMs,
              remainingDays: Math.max(1, Math.ceil((payExpiresMs - nowMs) / DAY_MS)),
            };
            byEmail.set(normalized.email, promoted);
            fallbackAdminUsersMap.set(normalized.email, promoted);
            continue;
          }

          byEmail.set(normalized.email, normalized);
          fallbackAdminUsersMap.set(normalized.email, normalized);
        }
        fetchedSuccess = true;
        supabaseError = undefined;
        break;
      }
    } catch (err) {
      supabaseError = err instanceof Error ? err.message : String(err);
    }
  }

  for (const blockedEmail of tombstoneSet) {
    byEmail.delete(blockedEmail);
    fallbackAdminUsersMap.delete(blockedEmail);
  }

  const users = Array.from(byEmail.values()).sort((a, b) => {
    const ta = Math.max(Date.parse(a.updatedAt || "") || 0, Date.parse(a.createdAt || "") || 0);
    const tb = Math.max(Date.parse(b.updatedAt || "") || 0, Date.parse(b.createdAt || "") || 0);
    return tb - ta;
  });

  return {
    users,
    storageMode: fetchedSuccess ? "supabase" : "memory",
    supabaseError,
  };
}

export async function activateUserPremiumByAdmin(params: {
  env: AdminEnv;
  email: string;
  durationDays: AdminDurationDays;
  name?: string;
}): Promise<{
  ok: boolean;
  user: AdminManagedUser;
  extendedFromExisting: boolean;
  previousExpiresAt: string | null;
  storageMode: "supabase" | "memory";
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat diaktifkan.");
  }
  if (await isUserBlockedInStore(cleanEmail, params.env)) {
    throw new Error(
      "Pengguna ini telah diblokir/dihapus. Minta pengguna untuk mendaftar ulang terlebih dahulu."
    );
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const planId = durationToPlanId(params.durationDays);
  const plan = getMayarPlan(planId);
  const planLabel = `Superlingo Premium (${params.durationDays} Hari)`;

  const sb = getSupabaseConfig(params.env);
  let existingUser: AdminManagedUser | null = fallbackAdminUsersMap.get(cleanEmail) || null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  if (sb.configured) {
    try {
      const lookupUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(cleanEmail)
      )}&limit=1`;
      const lookupRes = await fetchWithTimeout(lookupUrl, { method: "GET", headers });
      if (lookupRes.ok) {
        const rows = (await lookupRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          existingUser = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs) || existingUser;
        }
      }
    } catch {
      // ignore lookup warning and use fallback
    }
  }

  const calc = calculateNextPremiumExpiry({
    isCurrentlyActive: Boolean(existingUser?.isPremiumActive),
    existingExpiresAtMs: existingUser?.expiresAtMs ?? null,
    durationDays: params.durationDays,
    nowMs,
  });

  const newExpiresIso = new Date(calc.newExpiresAtMs).toISOString();
  const totalDurationDays = Math.max(
    params.durationDays,
    Math.ceil((calc.newExpiresAtMs - nowMs) / DAY_MS)
  );
  const resolvedName =
    (params.name || "").trim().slice(0, 100) ||
    existingUser?.name ||
    cleanEmail.split("@")[0] ||
    "Pengguna Superlingo";

  const updatedMemoryUser: AdminManagedUser = {
    id: existingUser?.id || `usr-${cleanEmail}`,
    email: cleanEmail,
    name: resolvedName,
    status: "Premium Active",
    rawStatus: "Premium Active",
    isPremiumActive: true,
    planLabel,
    activatedAt: existingUser?.isPremiumActive && existingUser.activatedAt ? existingUser.activatedAt : nowIso,
    expiresAt: newExpiresIso,
    expiresAtMs: calc.newExpiresAtMs,
    remainingDays: totalDurationDays,
    createdAt: existingUser?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  fallbackAdminUsersMap.set(cleanEmail, updatedMemoryUser);
  recordAdminActivatedPayment({
    email: cleanEmail,
    name: resolvedName,
    planId: plan.id,
    durationDays: totalDurationDays,
    activatedAt: nowMs,
    expiresAt: calc.newExpiresAtMs,
  });

  if (!sb.configured) {
    return {
      ok: true,
      user: updatedMemoryUser,
      extendedFromExisting: calc.extendedFromExisting,
      previousExpiresAt: existingUser?.expiresAt || null,
      storageMode: "memory",
    };
  }

  try {
    const written = await writeSupabasePremiumWithFallback({
      sb,
      env: params.env,
      cleanEmail,
      resolvedName,
      planId: plan.id,
      planLabel,
      activatedAtIso: updatedMemoryUser.activatedAt || nowIso,
      expiresAtIso: newExpiresIso,
      nowIso,
      nowMs,
      insertIfMissing: true,
    });

    if (written.ok) {
      const persistedUser = written.user || updatedMemoryUser;
      fallbackAdminUsersMap.set(cleanEmail, persistedUser);
      return {
        ok: true,
        user: persistedUser,
        extendedFromExisting: calc.extendedFromExisting,
        previousExpiresAt: existingUser?.expiresAt || null,
        storageMode: "supabase",
      };
    }

    return {
      ok: true,
      user: updatedMemoryUser,
      extendedFromExisting: calc.extendedFromExisting,
      previousExpiresAt: existingUser?.expiresAt || null,
      storageMode: "memory",
      error: `Aktivasi disimpan di sesi server, namun sinkronisasi Supabase gagal: ${written.error || "periksa skema kolom tabel users."}`,
    };
  } catch (err) {
    return {
      ok: true,
      user: updatedMemoryUser,
      extendedFromExisting: calc.extendedFromExisting,
      previousExpiresAt: existingUser?.expiresAt || null,
      storageMode: "memory",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

import {
  constantTimeEqual,
  getMayarPlan,
  isSafeOutboundWebhookUrl,
  recordAdminActivatedPayment,
  resolveSupabaseApiKey,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "./mayar";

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
const DAY_MS = 24 * 60 * 60 * 1000;

const fallbackAdminUsersMap = new Map<string, AdminManagedUser>();
const fallbackAdminPasswordHashes = new Map<string, string>();

function isReservedInternalEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return clean === ADMIN_CREDENTIAL_RECORD_EMAIL || clean.endsWith("@internal.local");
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

  const rawStatus =
    typeof row.status === "string" && row.status.trim()
      ? row.status.trim()
      : typeof row.subscription_status === "string" && row.subscription_status.trim()
        ? row.subscription_status.trim()
        : row.is_premium === true
          ? "Premium Active"
          : "Free / Trial";
  const lowerStatus = rawStatus.toLowerCase();
  const lowerSub =
    typeof row.subscription_status === "string" ? row.subscription_status.trim().toLowerCase() : "";

  const rawExpiry = row.premium_until ?? row.expires_at;
  const expiresAtMs = parseTimestampMs(rawExpiry);
  const activatedAtMs = parseTimestampMs(row.activated_at);
  const createdAtMs = parseTimestampMs(row.created_at ?? row.inserted_at);
  const updatedAtMs = parseTimestampMs(row.updated_at);

  const hasPremiumFlag =
    lowerStatus === "premium active" ||
    lowerStatus === "active" ||
    lowerStatus === "premium" ||
    lowerStatus.includes("premium") ||
    lowerSub === "premium active" ||
    lowerSub === "active" ||
    lowerSub === "premium" ||
    lowerSub.includes("premium") ||
    row.is_premium === true;

  const isExpired = Boolean(expiresAtMs && expiresAtMs <= nowMs);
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

export async function syncRegisteredUserAccount(params: {
  env: AdminEnv;
  email: string;
  name?: string;
  uid?: string;
}): Promise<{
  ok: boolean;
  action: "existing" | "created";
  storageMode: "supabase" | "memory";
  user: AdminManagedUser;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat disinkronkan.");
  }
  const cleanName = (params.name || cleanEmail.split("@")[0] || "Pengguna Superlingo")
    .trim()
    .slice(0, 100);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const existingMemory = fallbackAdminUsersMap.get(cleanEmail);
  const existingStillActive = Boolean(
    existingMemory?.isPremiumActive &&
      (!existingMemory.expiresAtMs || existingMemory.expiresAtMs > nowMs)
  );
  const existingExpired = Boolean(
    existingMemory?.isPremiumActive &&
      existingMemory.expiresAtMs &&
      existingMemory.expiresAtMs <= nowMs
  );
  const defaultMemoryUser: AdminManagedUser = existingMemory
    ? {
        ...existingMemory,
        name: existingMemory.name || cleanName,
        status: existingStillActive
          ? "Premium Active"
          : existingExpired
            ? "Expired"
            : existingMemory.status,
        isPremiumActive: existingStillActive,
        remainingDays:
          existingStillActive && existingMemory.expiresAtMs
            ? Math.max(1, Math.ceil((existingMemory.expiresAtMs - nowMs) / DAY_MS))
            : existingStillActive
              ? Math.max(1, existingMemory.remainingDays || 30)
              : 0,
        updatedAt: existingMemory.updatedAt || nowIso,
      }
    : {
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
        const normalized = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs) || defaultMemoryUser;
        const mergedUser =
          !normalized.isPremiumActive && defaultMemoryUser.isPremiumActive
            ? defaultMemoryUser
            : normalized;
        fallbackAdminUsersMap.set(cleanEmail, mergedUser);
        return {
          ok: true,
          action: "existing",
          storageMode: "supabase",
          user: mergedUser,
        };
      }
    }

    const insertBody: Record<string, unknown> = {
      [sb.emailCol]: cleanEmail,
      name: cleanName,
      status: "Free / Trial",
      subscription_status: "free_trial",
      is_premium: false,
      created_at: nowIso,
      updated_at: nowIso,
    };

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
      const ta = Date.parse(a.updatedAt || a.createdAt || "") || 0;
      const tb = Date.parse(b.updatedAt || b.createdAt || "") || 0;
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
          const normalized = normalizeSupabaseRow(row, sb.emailCol, nowMs);
          if (normalized) {
            byEmail.set(normalized.email, normalized);
            fallbackAdminUsersMap.set(normalized.email, normalized);
          }
        }
        fetchedSuccess = true;
        supabaseError = undefined;
        break;
      }
    } catch (err) {
      supabaseError = err instanceof Error ? err.message : String(err);
    }
  }

  const users = Array.from(byEmail.values()).sort((a, b) => {
    const ta = Date.parse(a.createdAt || a.updatedAt || "") || 0;
    const tb = Date.parse(b.createdAt || b.updatedAt || "") || 0;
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

  const updateBody: Record<string, unknown> = {
    status: "Premium Active",
    subscription_status: "Premium Active",
    is_premium: true,
    plan_id: plan.id,
    plan_name: planLabel,
    activated_at: updatedMemoryUser.activatedAt || nowIso,
    expires_at: newExpiresIso,
    premium_until: newExpiresIso,
    updated_at: nowIso,
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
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
        const normalized = normalizeSupabaseRow(updatedRows[0], sb.emailCol, nowMs) || updatedMemoryUser;
        fallbackAdminUsersMap.set(cleanEmail, normalized);
        return {
          ok: true,
          user: normalized,
          extendedFromExisting: calc.extendedFromExisting,
          previousExpiresAt: existingUser?.expiresAt || null,
          storageMode: "supabase",
        };
      }
    }

    // User row doesn't exist yet in Supabase -> Insert / Upsert
    const upsertUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?on_conflict=${sb.emailCol}`;
    const insertPayload: Record<string, unknown> = {
      [sb.emailCol]: cleanEmail,
      name: resolvedName,
      created_at: nowIso,
      ...updateBody,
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
          ? normalizeSupabaseRow(insertedRows[0], sb.emailCol, nowMs) || updatedMemoryUser
          : updatedMemoryUser;
      fallbackAdminUsersMap.set(cleanEmail, normalized);
      return {
        ok: true,
        user: normalized,
        extendedFromExisting: calc.extendedFromExisting,
        previousExpiresAt: existingUser?.expiresAt || null,
        storageMode: "supabase",
      };
    }

    const errMsg = await upsertRes.text().catch(() => `HTTP ${upsertRes.status}`);
    return {
      ok: true,
      user: updatedMemoryUser,
      extendedFromExisting: calc.extendedFromExisting,
      previousExpiresAt: existingUser?.expiresAt || null,
      storageMode: "memory",
      error: `Aktivasi disimpan di sesi server, namun sinkronisasi Supabase mengembalikan ${upsertRes.status}: ${errMsg.slice(0, 140)}`,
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

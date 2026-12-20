import {
  ACCOUNT_RESET_MARKER_PREFIX,
  clearVerifiedPaymentForEmail,
  constantTimeEqual,
  getAccountResetCutoffMs,
  getAccountResetCutoffMsFromMemory,
  getLatestVerifiedPaymentForEmail,
  getMayarPlan,
  isSafeOutboundWebhookUrl,
  recordAccountResetCutoffInStore,
  recordAdminActivatedPayment,
  resolveSupabaseApiKey,
  setAccountResetCutoffMs,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "./mayar.ts";
import {
  extractWhatsAppFromInternalEmail,
  isValidWhatsApp628,
  whatsappToInternalEmail,
} from "./whatsapp.ts";

import {
  clearFamilyRevocationMarker,
  deactivateFamilyMasterGroup,
  FAMILY_PACK_LEDGER_MARKER_EMAIL,
  getFamilyPackDashboardStatus,
  inviteFamilyMember,
  removeFamilyMember,
  resolveEffectiveFamilyMembershipForEmail,
  upsertFamilyMasterActivation,
} from "./familyPack.ts";
import type { FamilyPackStatusPayload, FamilyRole } from "../src/types.ts";

export type AdminDurationDays = 30 | 60 | 90 | 180 | 365;

export interface AdminManagedUser {
  id: string;
  email: string;
  whatsapp?: string;
  name: string;
  status: "Premium Active" | "Free / Trial" | "Expired" | "Diblokir";
  rawStatus: string;
  isPremiumActive: boolean;
  isBlocked: boolean;
  planLabel: string;
  planId?: MayarPlanId;
  familyRole?: FamilyRole;
  familyMasterEmail?: string;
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
export const BLOCKED_OR_DELETED_ACCOUNT_MESSAGE =
  "Maaf, akun Anda saat ini terblokir / terhapus. Silakan hubungi Admin.";

const fallbackAdminUsersMap = new Map<string, AdminManagedUser>();
const fallbackAdminPasswordHashes = new Map<string, string>();
const fallbackBlockedEmails = new Set<string>();
const fallbackMemoryOnlyBlockedEmails = new Set<string>();
const supabasePersistedEmails = new Set<string>();

function isReservedInternalEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return (
    clean === ADMIN_CREDENTIAL_RECORD_EMAIL ||
    clean === FAMILY_PACK_LEDGER_MARKER_EMAIL ||
    clean.startsWith(BLOCKED_TOMBSTONE_PREFIX) ||
    clean.startsWith(ACCOUNT_RESET_MARKER_PREFIX) ||
    clean.endsWith("@internal.local")
  );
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

function extractResetMarkerFromRow(
  rawEmail: unknown,
  row: Record<string, unknown>
): { email: string; resetAtMs: number } | null {
  if (typeof rawEmail !== "string") return null;
  const clean = rawEmail.trim().toLowerCase();
  if (
    clean.startsWith(ACCOUNT_RESET_MARKER_PREFIX) &&
    clean.endsWith("@internal.local")
  ) {
    const email = clean
      .slice(ACCOUNT_RESET_MARKER_PREFIX.length, -"@internal.local".length)
      .trim();
    if (!email) return null;
    const candidates = [row.plan_name, row.name, row.updated_at];
    let resetAtMs = 0;
    for (const c of candidates) {
      const parsed = typeof c === "number" || typeof c === "string" ? Number(c) : NaN;
      if (Number.isFinite(parsed) && parsed > resetAtMs) {
        resetAtMs = parsed;
      } else if (typeof c === "string" && c.includes("T")) {
        const isoMs = Date.parse(c);
        if (Number.isFinite(isoMs) && isoMs > resetAtMs) {
          resetAtMs = isoMs;
        }
      }
    }
    return { email, resetAtMs };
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
  return days === 30 || days === 60 || days === 90 || days === 180 || days === 365;
}

export function durationToPlanId(
  durationDays: AdminDurationDays,
  requestedPlanId?: string | null
): MayarPlanId {
  if (requestedPlanId === "family_30_days") return "family_30_days";
  if (durationDays === 30) return "30_days";
  if (durationDays === 60) return "60_days";
  if (durationDays === 90) return "90_days";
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
  const emailCandidates = [
    row[emailCol],
    row.email,
    row.user_email,
    row.email_address,
    row.customer_email,
    row.userEmail,
    row.emailAddress,
  ];
  let rawEmail = "";
  for (const candidate of emailCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      rawEmail = candidate;
      break;
    }
  }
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
    row.package,
    row.paket,
  ]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim());

  const rawStatus =
    statusCandidates[0] ||
    (row.is_premium === true || row.isPremium === true || row.premium === true
      ? "Premium Active"
      : "Free / Trial");

  const lowerValues = statusCandidates.map((s) => s.toLowerCase());
  const isDeletedRow =
    row.is_deleted === true ||
    row.isDeleted === true ||
    row.deleted === true ||
    lowerValues.some((s) => s === "deleted" || s === "dihapus");
  if (isDeletedRow) {
    fallbackAdminUsersMap.delete(email);
    return null;
  }

  const boolBlocked =
    row.is_blocked === true || row.isBlocked === true || row.blocked === true;
  const statusBlocked = lowerValues.some(
    (s) =>
      s === "blocked" ||
      s === "diblokir" ||
      s === "banned" ||
      s === "suspended"
  );
  const isBlocked = boolBlocked || statusBlocked;
  if (isBlocked) {
    fallbackBlockedEmails.add(email);
  }

  const rawExpiry =
    row.premium_until ??
    row.expires_at ??
    row.expired_at ??
    row.subscriptionExpiresAt ??
    row.subscription_expires_at;
  const expiresAtMs = parseTimestampMs(rawExpiry);
  const activatedAtMs = parseTimestampMs(row.activated_at ?? row.premium_started_at);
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
  const isPremiumActive = !isBlocked && hasPremiumFlag && !isExpired;

  const status: AdminManagedUser["status"] = isBlocked
    ? "Diblokir"
    : isPremiumActive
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
        : typeof row.fullName === "string" && row.fullName.trim()
          ? row.fullName.trim()
          : typeof row.display_name === "string" && row.display_name.trim()
            ? row.display_name.trim()
            : typeof row.nama === "string" && row.nama.trim()
              ? row.nama.trim()
              : typeof row.customer_name === "string" && row.customer_name.trim()
                ? row.customer_name.trim()
                : typeof row.username === "string" && row.username.trim()
                  ? row.username.trim()
                  : typeof row.user_name === "string" && row.user_name.trim()
                    ? row.user_name.trim()
                    : email.split("@")[0] || "Pengguna Superlingo";

  const planLabel = isBlocked
    ? "Diblokir"
    : typeof row.plan_name === "string" && row.plan_name.trim()
      ? row.plan_name.trim()
      : typeof row.planName === "string" && row.planName.trim()
        ? row.planName.trim()
        : isPremiumActive
          ? "Superlingo Premium"
          : "Free / Trial";

  const lowerPlanLabel = planLabel.toLowerCase();
  const rawPlanId = typeof row.plan_id === "string" ? row.plan_id.trim() : "";
  const resolvedPlanId: MayarPlanId | undefined =
    rawPlanId === "family_30_days" ||
    rawPlanId === "30_days" ||
    rawPlanId === "60_days" ||
    rawPlanId === "90_days" ||
    rawPlanId === "180_days" ||
    rawPlanId === "365_days" ||
    rawPlanId === "test_1_day"
      ? rawPlanId
      : lowerPlanLabel.includes("family")
        ? "family_30_days"
        : undefined;

  const familyRole: FamilyRole =
    lowerPlanLabel.includes("family member")
      ? "family_member"
      : resolvedPlanId === "family_30_days" ||
          lowerPlanLabel.includes("family master") ||
          lowerPlanLabel.includes("family pack")
        ? "family_master"
        : "none";

  const rowWhatsapp = [row.whatsapp, row.phone, row.phone_number, row.no_wa]
    .find((v): v is string => typeof v === "string" && isValidWhatsApp628(v.trim()))
    ?.trim();
  const resolvedWhatsapp = rowWhatsapp || extractWhatsAppFromInternalEmail(email) || undefined;

  return {
    id:
      typeof row.id === "string" || typeof row.id === "number"
        ? String(row.id)
        : `usr-${email}`,
    email,
    ...(resolvedWhatsapp ? { whatsapp: resolvedWhatsapp } : {}),
    name: rawName.slice(0, 100),
    status,
    rawStatus,
    isPremiumActive,
    isBlocked,
    planLabel,
    ...(resolvedPlanId ? { planId: resolvedPlanId } : {}),
    ...(familyRole !== "none" ? { familyRole } : {}),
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
  const normalizedError = errorText.replace(/\\"/g, '"');
  const next = { ...body };
  let removed = false;
  for (const key of Object.keys(next)) {
    const singleQuoteMatch = normalizedError.includes(`'${key}'`);
    const doubleQuoteMatch = normalizedError.includes(`"${key}"`);
    const dotMatch = normalizedError.includes(`.${key}`);
    const plainMatch = new RegExp(`\\b${key}\\b`, "i").test(normalizedError);
    if (singleQuoteMatch || doubleQuoteMatch || dotMatch || plainMatch) {
      delete next[key];
      removed = true;
    }
  }
  return removed ? next : null;
}

function applyNotNullFallbackToBody(
  body: Record<string, unknown>,
  errorText: string
): Record<string, unknown> | null {
  const normalizedError = errorText.replace(/\\"/g, '"');
  const lower = normalizedError.toLowerCase();
  if (!lower.includes("23502") && !lower.includes("null value in column") && !lower.includes("not-null")) {
    return null;
  }
  const next = { ...body };
  let updated = false;
  if (
    (lower.includes('"id"') ||
      lower.includes("'id'") ||
      /\bcolumn\s+"?id"?\b/i.test(normalizedError)) &&
    !next.id
  ) {
    next.id = crypto.randomUUID();
    updated = true;
  }
  if (
    (lower.includes('"full_name"') ||
      lower.includes("'full_name'") ||
      /\bcolumn\s+"?full_name"?\b/i.test(normalizedError)) &&
    !next.full_name
  ) {
    next.full_name = typeof next.name === "string" && next.name ? next.name : "Pengguna Superlingo";
    updated = true;
  }
  if (
    (lower.includes('"name"') ||
      lower.includes("'name'") ||
      /\bcolumn\s+"?name"?\b/i.test(normalizedError)) &&
    !next.name
  ) {
    next.name = typeof next.full_name === "string" && next.full_name ? next.full_name : "Pengguna Superlingo";
    updated = true;
  }
  if (
    (lower.includes('"role"') ||
      lower.includes("'role'") ||
      /\bcolumn\s+"?role"?\b/i.test(normalizedError)) &&
    !next.role
  ) {
    next.role = "user";
    updated = true;
  }
  if (
    (lower.includes('"updated_at"') ||
      lower.includes("'updated_at'") ||
      /\bcolumn\s+"?updated_at"?\b/i.test(normalizedError)) &&
    !next.updated_at
  ) {
    next.updated_at = new Date().toISOString();
    updated = true;
  }
  if (
    (lower.includes('"created_at"') ||
      lower.includes("'created_at'") ||
      /\bcolumn\s+"?created_at"?\b/i.test(normalizedError)) &&
    !next.created_at
  ) {
    next.created_at = new Date().toISOString();
    updated = true;
  }
  return updated ? next : null;
}

function isMissingTableResponse(status: number, errText: string): boolean {
  const lower = errText.toLowerCase();
  return (
    status === 404 ||
    errText.includes("PGRST205") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache")
  );
}

const resolvedWritableTableCache = new Map<
  string,
  { tableName: string | null; checkedAtMs: number }
>();
const RESOLVED_TABLE_CACHE_TTL_MS = 2 * 60 * 1000;

async function resolveAvailableSupabaseUsersTable(
  sb: ReturnType<typeof getSupabaseConfig>,
  excludePrimary = false
): Promise<string | null> {
  if (!sb.configured) return null;
  const cacheKey = `${sb.baseUrl}::${sb.tableName}`;
  const cached = resolvedWritableTableCache.get(cacheKey);
  if (
    cached &&
    Date.now() - cached.checkedAtMs < RESOLVED_TABLE_CACHE_TTL_MS &&
    (!excludePrimary || cached.tableName !== sb.tableName)
  ) {
    return cached.tableName;
  }

  const candidates = Array.from(
    new Set([sb.tableName, "users", "profiles", "subscribers"])
  ).filter((tbl) => !excludePrimary || tbl !== sb.tableName);

  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  for (const candidate of candidates) {
    try {
      const res = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${candidate}?select=${sb.emailCol}&limit=1`,
        { method: "GET", headers },
        2500
      );
      if (res.ok) {
        resolvedWritableTableCache.set(cacheKey, {
          tableName: candidate,
          checkedAtMs: Date.now(),
        });
        return candidate;
      }
      const errText = await res.text().catch(() => "");
      if (!isMissingTableResponse(res.status, errText)) {
        // Table exists (or RLS error), don't mask with another table
        return candidate;
      }
    } catch {
      // try next candidate
    }
  }

  resolvedWritableTableCache.set(cacheKey, {
    tableName: null,
    checkedAtMs: Date.now(),
  });
  return null;
}

interface SupabaseAuthUserRecord {
  id: string;
  email: string;
  created_at?: string;
  updated_at?: string;
  user_metadata: Record<string, unknown>;
}

interface SupabaseAuthPremiumMeta {
  is_premium?: boolean;
  is_blocked?: boolean;
  is_deleted?: boolean;
  status?: string;
  plan_id?: string;
  plan_label?: string;
  activated_at?: string | null;
  expires_at?: string | null;
  updated_at?: string | null;
}

function extractAuthPremiumMeta(
  userMetadata: Record<string, unknown> | undefined
): SupabaseAuthPremiumMeta | null {
  if (!userMetadata || typeof userMetadata !== "object") return null;
  const raw = userMetadata.superlingo_premium;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as SupabaseAuthPremiumMeta;
}

function parseAuthUserToManagedUser(
  authUser: {
    id?: string;
    email?: string;
    created_at?: string;
    updated_at?: string;
    user_metadata?: Record<string, unknown>;
  },
  isBlockedFromTombstone: boolean,
  nowMs = Date.now()
): AdminManagedUser | null {
  const authEmail =
    typeof authUser.email === "string" ? authUser.email.trim().toLowerCase() : "";
  if (!authEmail || isReservedInternalEmail(authEmail)) return null;

  const meta = authUser.user_metadata || {};
  const metaName =
    typeof meta.full_name === "string" && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === "string" && meta.name.trim()
        ? meta.name.trim()
        : authEmail.split("@")[0] || "Pengguna Superlingo";

  const createdMs = parseTimestampMs(authUser.created_at) || 0;
  const authUpdatedMs = parseTimestampMs(authUser.updated_at) || createdMs;
  const premiumMeta = extractAuthPremiumMeta(meta);
  const metaUpdatedMs = parseTimestampMs(premiumMeta?.updated_at) || authUpdatedMs;
  const metaStatusLower =
    typeof premiumMeta?.status === "string" ? premiumMeta.status.trim().toLowerCase() : "";
  const isDeleted =
    premiumMeta?.is_deleted === true ||
    meta.is_deleted === true ||
    metaStatusLower === "deleted" ||
    metaStatusLower === "dihapus";
  if (isDeleted) {
    return null;
  }
  const isBlocked =
    isBlockedFromTombstone ||
    premiumMeta?.is_blocked === true ||
    meta.is_blocked === true ||
    metaStatusLower === "blocked" ||
    metaStatusLower === "diblokir" ||
    metaStatusLower === "banned" ||
    metaStatusLower === "suspended";

  if (isBlocked) {
    return {
      id: authUser.id || `usr-${authEmail}`,
      email: authEmail,
      name: metaName.slice(0, 100),
      status: "Diblokir",
      rawStatus: "blocked",
      isPremiumActive: false,
      isBlocked: true,
      planLabel: "Diblokir",
      activatedAt: toIsoOrNull(parseTimestampMs(premiumMeta?.activated_at)),
      expiresAt: toIsoOrNull(parseTimestampMs(premiumMeta?.expires_at)),
      expiresAtMs: parseTimestampMs(premiumMeta?.expires_at),
      remainingDays: 0,
      createdAt: toIsoOrNull(createdMs),
      updatedAt: toIsoOrNull(metaUpdatedMs),
    };
  }

  const expiresAtMs = parseTimestampMs(premiumMeta?.expires_at);
  const activatedAtMs = parseTimestampMs(premiumMeta?.activated_at);
  const hasFutureExpiry = Boolean(expiresAtMs && expiresAtMs > nowMs);
  const hasPastExpiry = Boolean(expiresAtMs && expiresAtMs <= nowMs);
  const hasPremiumFlag = Boolean(
    premiumMeta?.is_premium === true ||
      (typeof premiumMeta?.status === "string" &&
        premiumMeta.status.toLowerCase().includes("premium")) ||
      hasFutureExpiry
  );

  const isPremiumActive = hasPremiumFlag && !hasPastExpiry;
  const isExpired = hasPremiumFlag && hasPastExpiry;
  const status: AdminManagedUser["status"] = isPremiumActive
    ? "Premium Active"
    : isExpired
      ? "Expired"
      : "Free / Trial";
  const planLabel = isPremiumActive
    ? (typeof premiumMeta?.plan_label === "string" && premiumMeta.plan_label.trim()) ||
      "Superlingo Premium"
    : isExpired
      ? (typeof premiumMeta?.plan_label === "string" && premiumMeta.plan_label.trim()) ||
        "Superlingo Premium"
      : "Free / Trial";

  return {
    id: authUser.id || `usr-${authEmail}`,
    email: authEmail,
    name: metaName.slice(0, 100),
    status,
    rawStatus: status,
    isPremiumActive,
    isBlocked: false,
    planLabel,
    activatedAt: toIsoOrNull(activatedAtMs),
    expiresAt: toIsoOrNull(expiresAtMs),
    expiresAtMs,
    remainingDays:
      isPremiumActive && expiresAtMs
        ? Math.max(1, Math.ceil((expiresAtMs - nowMs) / DAY_MS))
        : 0,
    createdAt: toIsoOrNull(createdMs),
    updatedAt: toIsoOrNull(metaUpdatedMs),
  };
}

async function readSupabaseAuthUserByEmail(
  sb: ReturnType<typeof getSupabaseConfig>,
  cleanEmail: string
): Promise<SupabaseAuthUserRecord | null> {
  if (!sb.configured || sb.keyRole === "anon") return null;
  const authHeaders: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };
  try {
    const listUrl = `${sb.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(
      cleanEmail
    )}&page=1&per_page=20`;
    const listRes = await fetchWithTimeout(listUrl, { method: "GET", headers: authHeaders }, 3000);
    if (!listRes.ok) return null;
    const data = (await listRes.json().catch(() => null)) as {
      users?: Array<{
        id?: string;
        email?: string;
        created_at?: string;
        updated_at?: string;
        user_metadata?: Record<string, unknown>;
      }>;
    } | null;
    const match = (data?.users || []).find(
      (u) => typeof u.email === "string" && u.email.trim().toLowerCase() === cleanEmail && u.id
    );
    if (!match?.id || !match.email) return null;
    return {
      id: match.id,
      email: match.email.trim().toLowerCase(),
      created_at: match.created_at,
      updated_at: match.updated_at,
      user_metadata:
        match.user_metadata && typeof match.user_metadata === "object"
          ? match.user_metadata
          : {},
    };
  } catch {
    return null;
  }
}

export async function readSupabaseAuthPremiumByEmail(
  env: AdminEnv,
  cleanEmail: string
): Promise<AdminManagedUser | null> {
  const normalizedEmail = cleanEmail.trim().toLowerCase();
  if (!normalizedEmail || isReservedInternalEmail(normalizedEmail)) return null;
  const sb = getSupabaseConfig(env);
  if (!sb.configured || sb.keyRole === "anon") return null;
  const authUser = await readSupabaseAuthUserByEmail(sb, normalizedEmail);
  if (!authUser) return null;
  return parseAuthUserToManagedUser(
    authUser,
    fallbackBlockedEmails.has(normalizedEmail),
    Date.now()
  );
}

async function writeSupabaseAuthPremiumState(params: {
  sb: ReturnType<typeof getSupabaseConfig>;
  cleanEmail: string;
  resolvedName?: string;
  state: SupabaseAuthPremiumMeta;
}): Promise<{ ok: boolean; authUserId?: string }> {
  const { sb, cleanEmail, resolvedName, state } = params;
  if (!sb.configured || sb.keyRole === "anon") {
    return { ok: false };
  }

  const authHeaders: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  try {
    const existing = await readSupabaseAuthUserByEmail(sb, cleanEmail);
    const existingMeta = existing?.user_metadata || {};
    const nextMeta: Record<string, unknown> = {
      ...existingMeta,
      ...(resolvedName ? { full_name: resolvedName, name: resolvedName } : {}),
      superlingo_premium: state,
    };

    if (existing?.id) {
      const updateRes = await fetchWithTimeout(
        `${sb.baseUrl}/auth/v1/admin/users/${encodeURIComponent(existing.id)}`,
        {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify({ user_metadata: nextMeta }),
        },
        3500
      );
      return { ok: updateRes.ok, authUserId: existing.id };
    }

    const createRes = await fetchWithTimeout(
      `${sb.baseUrl}/auth/v1/admin/users`,
      {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          email: cleanEmail,
          email_confirm: true,
          user_metadata: nextMeta,
        }),
      },
      3500
    );
    if (createRes.ok) {
      const created = (await createRes.json().catch(() => null)) as {
        id?: string;
        user?: { id?: string };
      } | null;
      return { ok: true, authUserId: created?.id || created?.user?.id };
    }
  } catch {
    // ignore auth metadata error
  }
  return { ok: false };
}

async function ensureSupabaseAuthUserId(params: {
  baseUrl: string;
  serviceKey: string;
  email: string;
  name?: string;
}): Promise<string | null> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return null;

  const authHeaders: Record<string, string> = {
    apikey: params.serviceKey,
    Authorization: `Bearer ${params.serviceKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  try {
    const listUrl = `${params.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(
      cleanEmail
    )}&page=1&per_page=20`;
    const listRes = await fetchWithTimeout(listUrl, { method: "GET", headers: authHeaders });
    if (listRes.ok) {
      const data = (await listRes.json().catch(() => null)) as {
        users?: Array<{ id?: string; email?: string }>;
      } | null;
      const match = (data?.users || []).find(
        (u) => typeof u.email === "string" && u.email.trim().toLowerCase() === cleanEmail && u.id
      );
      if (match?.id) return match.id;
    }

    const createRes = await fetchWithTimeout(`${params.baseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        email: cleanEmail,
        email_confirm: true,
        user_metadata: params.name ? { full_name: params.name, name: params.name } : undefined,
      }),
    });
    if (createRes.ok) {
      const created = (await createRes.json().catch(() => null)) as {
        id?: string;
        user?: { id?: string };
      } | null;
      return created?.id || created?.user?.id || null;
    }
  } catch {
    // ignore Auth lookup/create error
  }
  return null;
}

async function resilientSupabaseWrite(params: {
  url: string;
  method: "PATCH" | "POST";
  headers: Record<string, string>;
  body: Record<string, unknown>;
  requiredKeys?: string[];
  fkContext?: {
    baseUrl: string;
    serviceKey: string;
    email: string;
    name?: string;
  };
}): Promise<Response> {
  let payload = { ...params.body };
  const maxAttempts = Object.keys(payload).length + 8;
  let resolvedFkAuthId = false;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await fetchWithTimeout(params.url, {
      method: params.method,
      headers: params.headers,
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      return res;
    }

    if (res.status !== 400 && res.status !== 404 && res.status !== 409 && res.status !== 422) {
      return res;
    }

    const errText = await res.clone().text().catch(() => "");
    const lowerErr = errText.toLowerCase();

    if (
      !resolvedFkAuthId &&
      params.fkContext &&
      (errText.includes("23503") || lowerErr.includes("foreign key constraint"))
    ) {
      resolvedFkAuthId = true;
      const authUid = await ensureSupabaseAuthUserId(params.fkContext);
      if (authUid) {
        payload = { ...payload, id: authUid };
        continue;
      }
    }

    if (res.status === 409) {
      return res;
    }

    const notNullFixed = applyNotNullFallbackToBody(payload, errText);
    if (notNullFixed) {
      payload = notNullFixed;
      continue;
    }

    if (
      !errText.includes("PGRST204") &&
      !errText.includes("42703") &&
      !lowerErr.includes("column") &&
      !lowerErr.includes("schema cache")
    ) {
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

function inspectSupabaseKeyRole(key: string): "service_role" | "anon" | "unknown" {
  const parts = key.split(".");
  if (parts.length !== 3 || !parts[1]) return "unknown";
  try {
    const payloadBytes = base64UrlDecode(parts[1]);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as { role?: unknown };
    if (payload.role === "service_role") return "service_role";
    if (payload.role === "anon") return "anon";
  } catch {
    return "unknown";
  }
  return "unknown";
}

function getSupabaseConfig(env: AdminEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  keyRole: "service_role" | "anon" | "unknown";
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
    keyRole: serviceKey ? inspectSupabaseKeyRole(serviceKey) : "unknown",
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
  updatedAtMs: number | null;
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
      updateTime?: string;
      fields?: Record<string, unknown>;
    } | null;
    const fields = docData?.fields;
    if (!fields) return null;

    const updatedAtEntry = fields.updatedAt as { timestampValue?: string } | undefined;
    const updatedAtMs =
      parseTimestampMs(updatedAtEntry?.timestampValue) ??
      parseTimestampMs(docData?.updateTime) ??
      null;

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
      updatedAtMs,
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
  tableNameOverride?: string;
}): Promise<{
  ok: boolean;
  tableMissing?: boolean;
  user?: AdminManagedUser;
  error?: string;
}> {
  const { sb, cleanEmail, resolvedName, planId, planLabel, activatedAtIso, expiresAtIso, nowIso, nowMs } =
    params;
  const targetTable = params.tableNameOverride || sb.tableName;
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
      is_blocked: false,
      plan_id: planId,
      plan_name: planLabel,
      activated_at: activatedAtIso,
      expires_at: expiresAtIso,
      premium_until: expiresAtIso,
      updated_at: nowIso,
    },
    {
      status: activeStatusEnv || "active",
      subscription_status: "active",
      is_premium: true,
      is_blocked: false,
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
      is_blocked: false,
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
    {
      status: "active",
      expires_at: expiresAtIso,
    },
  ];

  const patchUrl = `${sb.baseUrl}/rest/v1/${targetTable}?${sb.emailCol}=ilike.${encodeURIComponent(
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
          supabasePersistedEmails.add(cleanEmail);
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
    if (isMissingTableResponse(patchRes.status, errText)) {
      return {
        ok: false,
        tableMissing: true,
        error: lastError,
      };
    }
  }

  if (rowMissing || params.insertIfMissing) {
    const upsertUrl = `${sb.baseUrl}/rest/v1/${targetTable}?on_conflict=${sb.emailCol}`;
    for (const variant of payloadVariants) {
      const insertPayload: Record<string, unknown> = {
        [sb.emailCol]: cleanEmail,
        name: resolvedName,
        full_name: resolvedName,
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
        fkContext: {
          baseUrl: sb.baseUrl,
          serviceKey: sb.serviceKey,
          email: cleanEmail,
          name: resolvedName,
        },
      });

      if (!upsertRes.ok && (upsertRes.status === 400 || upsertRes.status === 409)) {
        const errText = await upsertRes.clone().text().catch(() => "");
        const lowerErr = errText.toLowerCase();
        if (
          errText.includes("42P10") ||
          lowerErr.includes("no unique") ||
          lowerErr.includes("on conflict")
        ) {
          upsertRes = await resilientSupabaseWrite({
            url: `${sb.baseUrl}/rest/v1/${targetTable}`,
            method: "POST",
            headers,
            body: insertPayload,
            requiredKeys: [sb.emailCol],
            fkContext: {
              baseUrl: sb.baseUrl,
              serviceKey: sb.serviceKey,
              email: cleanEmail,
              name: resolvedName,
            },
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
          supabasePersistedEmails.add(cleanEmail);
          return { ok: true, user: normalized || undefined };
        }
      } else {
        const errText = await upsertRes.text().catch(() => `HTTP ${upsertRes.status}`);
        lastError = `HTTP ${upsertRes.status}: ${errText.slice(0, 140)}`;
        if (isMissingTableResponse(upsertRes.status, errText)) {
          return {
            ok: false,
            tableMissing: true,
            error: lastError,
          };
        }
      }
    }
  }

  const anonHint =
    sb.keyRole === "anon"
      ? " (Catatan: kunci aktif ber-role 'anon', gunakan SUPABASE_SERVICE_ROLE_KEY agar tidak terblokir RLS)"
      : "";
  return {
    ok: false,
    error: `${lastError || "Gagal menulis status Premium ke Supabase."}${anonHint}`,
  };
}

export type UserSyncIntent = "login" | "register" | "session" | "check";

function isRowMarkedDeleted(row: Record<string, unknown>): boolean {
  if (row.is_deleted === true || row.isDeleted === true || row.deleted === true) {
    return true;
  }
  const candidates = [
    row.status,
    row.subscription_status,
    row.subscriptionStatus,
    row.account_status,
    row.accountStatus,
  ]
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().toLowerCase());
  return candidates.some((s) => s === "deleted" || s === "dihapus");
}

function isRowMarkedBlocked(row: Record<string, unknown>): boolean {
  if (row.is_blocked === true || row.isBlocked === true || row.blocked === true) {
    return true;
  }
  const candidates = [
    row.status,
    row.subscription_status,
    row.subscriptionStatus,
    row.account_status,
    row.accountStatus,
  ]
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().toLowerCase());
  return candidates.some(
    (s) => s === "blocked" || s === "diblokir" || s === "banned" || s === "suspended"
  );
}

export async function getUserAccessRestrictionInStore(
  email: string,
  env: AdminEnv
): Promise<{ restricted: boolean; blocked: boolean; deleted: boolean }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || isReservedInternalEmail(cleanEmail)) {
    return { restricted: false, blocked: false, deleted: false };
  }

  if (fallbackMemoryOnlyBlockedEmails.has(cleanEmail)) {
    return { restricted: true, blocked: true, deleted: false };
  }

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    const blocked = fallbackBlockedEmails.has(cleanEmail);
    return { restricted: blocked, blocked, deleted: false };
  }

  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  let dbCheckedCleanly = false;
  let dbFoundActiveUnblockedRow = false;
  let authBlocked = false;
  let authDeleted = false;

  try {
    const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
    const tombstoneUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=eq.${encodeURIComponent(
      tombstoneEmail
    )}&select=${sb.emailCol}&limit=1`;
    const userUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}&limit=20`;

    const [tombRes, userRes, rawAuthUser] = await Promise.all([
      fetchWithTimeout(tombstoneUrl, { method: "GET", headers }).catch(() => null),
      fetchWithTimeout(userUrl, { method: "GET", headers }).catch(() => null),
      sb.keyRole !== "anon"
        ? readSupabaseAuthUserByEmail(sb, cleanEmail).catch(() => null)
        : Promise.resolve(null),
    ]);

    if (rawAuthUser) {
      const authMeta = rawAuthUser.user_metadata || {};
      const premiumMeta = extractAuthPremiumMeta(authMeta);
      const authStatusLower =
        typeof premiumMeta?.status === "string" ? premiumMeta.status.trim().toLowerCase() : "";
      authDeleted = Boolean(
        premiumMeta?.is_deleted === true ||
          authMeta.is_deleted === true ||
          authStatusLower === "deleted" ||
          authStatusLower === "dihapus"
      );
      authBlocked = Boolean(
        premiumMeta?.is_blocked === true ||
          authMeta.is_blocked === true ||
          authStatusLower === "blocked" ||
          authStatusLower === "diblokir" ||
          authStatusLower === "banned" ||
          authStatusLower === "suspended"
      );
      if (authBlocked || authDeleted) {
        if (authBlocked) fallbackBlockedEmails.add(cleanEmail);
        return { restricted: true, blocked: authBlocked, deleted: authDeleted };
      }
    }

    if (tombRes && tombRes.ok) {
      const tombRows = (await tombRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(tombRows) && tombRows.length > 0) {
        fallbackBlockedEmails.add(cleanEmail);
        return { restricted: true, blocked: true, deleted: false };
      }
      dbCheckedCleanly = true;
    }

    if (userRes && userRes.ok) {
      const userRows = (await userRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(userRows) && userRows.length > 0) {
        if (userRows.some((r) => isRowMarkedBlocked(r))) {
          fallbackBlockedEmails.add(cleanEmail);
          return { restricted: true, blocked: true, deleted: false };
        }
        if (userRows.some((r) => isRowMarkedDeleted(r))) {
          return { restricted: true, blocked: false, deleted: true };
        }
        dbFoundActiveUnblockedRow = true;
      }
    }

    if (
      dbCheckedCleanly &&
      dbFoundActiveUnblockedRow &&
      !authBlocked &&
      !authDeleted &&
      !fallbackMemoryOnlyBlockedEmails.has(cleanEmail)
    ) {
      fallbackBlockedEmails.delete(cleanEmail);
      return { restricted: false, blocked: false, deleted: false };
    }
  } catch {
    // fallback to memory set on transient network error
  }

  const memBlocked = fallbackBlockedEmails.has(cleanEmail);
  return { restricted: memBlocked, blocked: memBlocked, deleted: false };
}

export async function isUserBlockedInStore(
  email: string,
  env: AdminEnv
): Promise<boolean> {
  const status = await getUserAccessRestrictionInStore(email, env);
  return status.restricted;
}

async function clearBlockedTombstoneInStore(cleanEmail: string, env: AdminEnv): Promise<void> {
  fallbackBlockedEmails.delete(cleanEmail);
  fallbackMemoryOnlyBlockedEmails.delete(cleanEmail);
  const sb = getSupabaseConfig(env);
  if (!sb.configured) return;

  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
  const targets = Array.from(new Set([activeTable, sb.tableName]));
  await Promise.all(
    targets.map((tbl) =>
      fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${tbl}?${sb.emailCol}=eq.${encodeURIComponent(tombstoneEmail)}`,
        { method: "DELETE", headers }
      ).catch(() => null)
    )
  );
}

async function upsertSupabaseBlockedTombstone(
  sb: ReturnType<typeof getSupabaseConfig>,
  cleanEmail: string,
  nowIso: string
): Promise<boolean> {
  const tombstoneEmail = toBlockedTombstoneEmail(cleanEmail);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const tombstoneVariants: Array<Record<string, unknown>> = [
    {
      [sb.emailCol]: tombstoneEmail,
      name: cleanEmail,
      status: "system_internal",
      subscription_status: "system_internal",
      is_premium: false,
      is_blocked: false,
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
      fkContext: {
        baseUrl: sb.baseUrl,
        serviceKey: sb.serviceKey,
        email: tombstoneEmail,
        name: cleanEmail,
      },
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
          fkContext: {
            baseUrl: sb.baseUrl,
            serviceKey: sb.serviceKey,
            email: tombstoneEmail,
            name: cleanEmail,
          },
        });
      }
    }

    if (upsertRes.ok) {
      return true;
    }
  }
  return false;
}

export async function blockUserByAdmin(params: {
  env: AdminEnv;
  email: string;
}): Promise<{
  ok: boolean;
  email: string;
  user: AdminManagedUser;
  storageMode: "supabase" | "memory";
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Format email pengguna tidak valid.");
  }
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat diblokir.");
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  fallbackBlockedEmails.add(cleanEmail);

  const prevMem = fallbackAdminUsersMap.get(cleanEmail);
  const blockedMemUser: AdminManagedUser = {
    id: prevMem?.id || `usr-${cleanEmail}`,
    email: cleanEmail,
    name: prevMem?.name || cleanEmail.split("@")[0] || "Pengguna Superlingo",
    status: "Diblokir",
    rawStatus: "blocked",
    isPremiumActive: false,
    isBlocked: true,
    planLabel: "Diblokir",
    ...(prevMem?.planId ? { planId: prevMem.planId } : {}),
    ...(prevMem?.familyRole ? { familyRole: prevMem.familyRole } : {}),
    ...(prevMem?.familyMasterEmail ? { familyMasterEmail: prevMem.familyMasterEmail } : {}),
    activatedAt: prevMem?.activatedAt || null,
    expiresAt: prevMem?.expiresAt || null,
    expiresAtMs: prevMem?.expiresAtMs ?? null,
    remainingDays: 0,
    createdAt: prevMem?.createdAt || nowIso,
    updatedAt: nowIso,
  };
  fallbackAdminUsersMap.set(cleanEmail, blockedMemUser);

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured) {
    fallbackMemoryOnlyBlockedEmails.add(cleanEmail);
    return {
      ok: true,
      email: cleanEmail,
      user: blockedMemUser,
      storageMode: "memory",
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  let rowUpdated = false;
  let returnedUser: AdminManagedUser | null = null;
  let lastError = "";
  let restTableMissing = false;

  try {
    const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
    const userFilterUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}`;

    const blockPatchVariants: Array<Record<string, unknown>> = [
      {
        is_blocked: true,
        status: "blocked",
        subscription_status: "blocked",
        updated_at: nowIso,
      },
      {
        is_blocked: true,
        status: "blocked",
        updated_at: nowIso,
      },
      {
        is_blocked: true,
        updated_at: nowIso,
      },
      {
        status: "blocked",
        subscription_status: "blocked",
        updated_at: nowIso,
      },
      {
        status: "blocked",
        updated_at: nowIso,
      },
    ];

    for (const variant of blockPatchVariants) {
      const patchRes = await resilientSupabaseWrite({
        url: userFilterUrl,
        method: "PATCH",
        headers,
        body: variant,
      });
      if (patchRes.ok) {
        const rows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          rowUpdated = true;
          returnedUser = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs) || blockedMemUser;
          break;
        }
        // Row doesn't exist yet in users table
        break;
      }
      const errText = await patchRes.text().catch(() => `HTTP ${patchRes.status}`);
      lastError = errText;
      if (isMissingTableResponse(patchRes.status, errText)) {
        restTableMissing = true;
        break;
      }
    }

    if (!rowUpdated && !restTableMissing) {
      const insertVariants: Array<Record<string, unknown>> = [
        {
          [sb.emailCol]: cleanEmail,
          name: blockedMemUser.name,
          is_blocked: true,
          is_premium: false,
          status: "blocked",
          subscription_status: "blocked",
          created_at: nowIso,
          updated_at: nowIso,
        },
        {
          [sb.emailCol]: cleanEmail,
          name: blockedMemUser.name,
          status: "blocked",
          is_premium: false,
          created_at: nowIso,
          updated_at: nowIso,
        },
      ];
      for (const variant of insertVariants) {
        const insRes = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${activeTable}`,
          method: "POST",
          headers,
          body: variant,
          requiredKeys: [sb.emailCol],
          fkContext: {
            baseUrl: sb.baseUrl,
            serviceKey: sb.serviceKey,
            email: cleanEmail,
            name: blockedMemUser.name,
          },
        });
        if (insRes.ok) {
          const rows = (await insRes.json().catch(() => [])) as Array<Record<string, unknown>>;
          rowUpdated = true;
          returnedUser =
            Array.isArray(rows) && rows[0]
              ? normalizeSupabaseRow(rows[0], sb.emailCol, nowMs) || blockedMemUser
              : blockedMemUser;
          break;
        }
        const errText = await insRes.text().catch(() => "");
        if (isMissingTableResponse(insRes.status, errText)) {
          restTableMissing = true;
          break;
        }
      }
    }

    // Also maintain tombstone as resilient fallback when schema lacks is_blocked
    const tombstoneSaved = restTableMissing
      ? false
      : await upsertSupabaseBlockedTombstone(
          { ...sb, tableName: activeTable },
          cleanEmail,
          nowIso
        ).catch(() => false);

    // Always mirror block flag in Supabase Auth user_metadata when service_role is available,
    // while preserving existing premium/expiry metadata so Unblock can restore it cleanly.
    let authBlockedSaved = false;
    if (sb.keyRole !== "anon") {
      const existingAuthUser = await readSupabaseAuthUserByEmail(sb, cleanEmail).catch(() => null);
      const existingAuthMeta = extractAuthPremiumMeta(existingAuthUser?.user_metadata);
      authBlockedSaved = (
        await writeSupabaseAuthPremiumState({
          sb,
          cleanEmail,
          resolvedName: returnedUser?.name || blockedMemUser.name,
          state: {
            ...(existingAuthMeta || {}),
            is_premium: existingAuthMeta?.is_premium ?? prevMem?.isPremiumActive ?? false,
            is_blocked: true,
            status: "blocked",
            plan_id: existingAuthMeta?.plan_id ?? prevMem?.planId,
            plan_label: existingAuthMeta?.plan_label ?? prevMem?.planLabel ?? "Diblokir",
            activated_at: existingAuthMeta?.activated_at ?? prevMem?.activatedAt ?? null,
            expires_at: existingAuthMeta?.expires_at ?? prevMem?.expiresAt ?? null,
            updated_at: nowIso,
          },
        })
      ).ok;
    }

    const finalUser: AdminManagedUser = {
      ...(returnedUser || blockedMemUser),
      status: "Diblokir",
      isBlocked: true,
      isPremiumActive: false,
      remainingDays: 0,
      planLabel: "Diblokir",
    };
    fallbackAdminUsersMap.set(cleanEmail, finalUser);

    if (rowUpdated || tombstoneSaved || authBlockedSaved) {
      fallbackMemoryOnlyBlockedEmails.delete(cleanEmail);
      return {
        ok: true,
        email: cleanEmail,
        user: finalUser,
        storageMode: "supabase",
      };
    }

    fallbackMemoryOnlyBlockedEmails.add(cleanEmail);
    return {
      ok: true,
      email: cleanEmail,
      user: finalUser,
      storageMode: "memory",
      error: lastError
        ? `Status blokir aktif di sesi server, namun update Supabase gagal: ${lastError.slice(0, 140)}`
        : "Status blokir aktif di sesi server, namun Supabase gagal memperbarui data blokir.",
    };
  } catch (err) {
    fallbackMemoryOnlyBlockedEmails.add(cleanEmail);
    return {
      ok: true,
      email: cleanEmail,
      user: blockedMemUser,
      storageMode: "memory",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function unblockUserByAdmin(params: {
  env: AdminEnv;
  email: string;
}): Promise<{
  ok: boolean;
  email: string;
  user: AdminManagedUser;
  storageMode: "supabase" | "memory";
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Format email pengguna tidak valid.");
  }
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat dibuka blokirnya.");
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  await clearBlockedTombstoneInStore(cleanEmail, params.env);

  const prevMem = fallbackAdminUsersMap.get(cleanEmail);
  const sb = getSupabaseConfig(params.env);

  if (!sb.configured) {
    const hasValidExpiry = Boolean(prevMem?.expiresAtMs && prevMem.expiresAtMs > nowMs);
    const hasExpiredExpiry = Boolean(prevMem?.expiresAtMs && prevMem.expiresAtMs <= nowMs);
    const restored: AdminManagedUser = {
      id: prevMem?.id || `usr-${cleanEmail}`,
      email: cleanEmail,
      name: prevMem?.name || cleanEmail.split("@")[0] || "Pengguna Superlingo",
      status: hasValidExpiry ? "Premium Active" : hasExpiredExpiry ? "Expired" : "Free / Trial",
      rawStatus: hasValidExpiry ? "Premium Active" : hasExpiredExpiry ? "Expired" : "Free / Trial",
      isPremiumActive: hasValidExpiry,
      isBlocked: false,
      planLabel: hasValidExpiry ? prevMem?.planLabel || "Superlingo Premium" : "Free / Trial",
      activatedAt: prevMem?.activatedAt || null,
      expiresAt: prevMem?.expiresAt || null,
      expiresAtMs: prevMem?.expiresAtMs ?? null,
      remainingDays:
        hasValidExpiry && prevMem?.expiresAtMs
          ? Math.max(1, Math.ceil((prevMem.expiresAtMs - nowMs) / DAY_MS))
          : 0,
      createdAt: prevMem?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    fallbackAdminUsersMap.set(cleanEmail, restored);
    return {
      ok: true,
      email: cleanEmail,
      user: restored,
      storageMode: "memory",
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
    const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
    const userFilterUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}`;
    const lookupRes = await fetchWithTimeout(`${userFilterUrl}&limit=1`, {
      method: "GET",
      headers,
    });

    let existingRow: Record<string, unknown> | null = null;
    let restTableMissing = false;
    if (lookupRes.ok) {
      const rows = (await lookupRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows) && rows[0]) {
        existingRow = rows[0];
      }
    } else {
      const lookupErr = await lookupRes.text().catch(() => "");
      if (isMissingTableResponse(lookupRes.status, lookupErr)) {
        restTableMissing = true;
      }
    }

    const authExisting = restTableMissing
      ? await readSupabaseAuthPremiumByEmail(params.env, cleanEmail)
      : null;

    const rawExpiry = existingRow
      ? existingRow.premium_until ?? existingRow.expires_at ?? existingRow.subscriptionExpiresAt
      : authExisting?.expiresAtMs ?? prevMem?.expiresAtMs;
    const expiresAtMs = parseTimestampMs(rawExpiry);
    const hasFutureExpiry = Boolean(expiresAtMs && expiresAtMs > nowMs);
    const hasPastExpiry = Boolean(expiresAtMs && expiresAtMs <= nowMs);
    const wasPremium = Boolean(
      existingRow?.is_premium === true ||
        existingRow?.isPremium === true ||
        authExisting?.isPremiumActive ||
        hasFutureExpiry ||
        (typeof existingRow?.plan_id === "string" && existingRow.plan_id.trim().length > 0)
    );
    const shouldRestorePremium = wasPremium && hasFutureExpiry;
    const shouldRestoreExpired = wasPremium && hasPastExpiry;

    const restoredStatus = shouldRestorePremium
      ? "Premium Active"
      : shouldRestoreExpired
        ? "Expired"
        : "Free / Trial";
    const restoredSubStatus = shouldRestorePremium
      ? "active"
      : shouldRestoreExpired
        ? "expired"
        : "free_trial";

    const unblockVariants: Array<Record<string, unknown>> = [
      {
        is_blocked: false,
        status: restoredStatus,
        subscription_status: restoredSubStatus,
        is_premium: shouldRestorePremium,
        updated_at: nowIso,
      },
      {
        is_blocked: false,
        status: shouldRestorePremium ? "active" : shouldRestoreExpired ? "expired" : "free",
        is_premium: shouldRestorePremium,
        updated_at: nowIso,
      },
      {
        is_blocked: false,
        updated_at: nowIso,
      },
      {
        status: shouldRestorePremium ? "active" : "free",
        updated_at: nowIso,
      },
    ];

    let restoredUser: AdminManagedUser | null = null;
    if (!restTableMissing) {
      for (const variant of unblockVariants) {
        const patchRes = await resilientSupabaseWrite({
          url: userFilterUrl,
          method: "PATCH",
          headers,
          body: variant,
        });
        if (patchRes.ok) {
          const rows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
          if (Array.isArray(rows) && rows[0]) {
            restoredUser = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs);
            break;
          }
        } else {
          const errText = await patchRes.text().catch(() => "");
          if (isMissingTableResponse(patchRes.status, errText)) {
            restTableMissing = true;
            break;
          }
        }
      }
    }

    if (sb.keyRole !== "anon") {
      const existingAuthUser = await readSupabaseAuthUserByEmail(sb, cleanEmail).catch(() => null);
      const existingAuthMeta = extractAuthPremiumMeta(existingAuthUser?.user_metadata);
      await writeSupabaseAuthPremiumState({
        sb,
        cleanEmail,
        resolvedName: authExisting?.name || prevMem?.name,
        state: {
          ...(existingAuthMeta || {}),
          is_premium: shouldRestorePremium,
          is_blocked: false,
          is_deleted: false,
          status: restoredStatus,
          plan_label: shouldRestorePremium
            ? authExisting?.planLabel || prevMem?.planLabel || "Superlingo Premium"
            : "Free / Trial",
          activated_at: authExisting?.activatedAt || prevMem?.activatedAt || null,
          expires_at: toIsoOrNull(expiresAtMs),
          updated_at: nowIso,
        },
      }).catch(() => null);
    }

    const fallbackRestored: AdminManagedUser = restoredUser
      ? { ...restoredUser, isBlocked: false }
      : {
          id:
            existingRow && (typeof existingRow.id === "string" || typeof existingRow.id === "number")
              ? String(existingRow.id)
              : authExisting?.id || prevMem?.id || `usr-${cleanEmail}`,
          email: cleanEmail,
          name:
            (existingRow && typeof existingRow.name === "string" && existingRow.name.trim()) ||
            authExisting?.name ||
            prevMem?.name ||
            cleanEmail.split("@")[0] ||
            "Pengguna Superlingo",
          status: restoredStatus,
          rawStatus: restoredStatus,
          isPremiumActive: shouldRestorePremium,
          isBlocked: false,
          planLabel: shouldRestorePremium
            ? authExisting?.planLabel || prevMem?.planLabel || "Superlingo Premium"
            : "Free / Trial",
          activatedAt: parseTimestampMs(existingRow?.activated_at)
            ? new Date(parseTimestampMs(existingRow?.activated_at) as number).toISOString()
            : authExisting?.activatedAt || prevMem?.activatedAt || null,
          expiresAt: toIsoOrNull(expiresAtMs),
          expiresAtMs,
          remainingDays:
            shouldRestorePremium && expiresAtMs
              ? Math.max(1, Math.ceil((expiresAtMs - nowMs) / DAY_MS))
              : 0,
          createdAt: authExisting?.createdAt || prevMem?.createdAt || nowIso,
          updatedAt: nowIso,
        };

    fallbackAdminUsersMap.set(cleanEmail, fallbackRestored);
    return {
      ok: true,
      email: cleanEmail,
      user: fallbackRestored,
      storageMode: "supabase",
    };
  } catch (err) {
    const fallbackRestored: AdminManagedUser = {
      id: prevMem?.id || `usr-${cleanEmail}`,
      email: cleanEmail,
      name: prevMem?.name || cleanEmail.split("@")[0] || "Pengguna Superlingo",
      status: "Free / Trial",
      rawStatus: "Free / Trial",
      isPremiumActive: false,
      isBlocked: false,
      planLabel: "Free / Trial",
      activatedAt: null,
      expiresAt: null,
      expiresAtMs: null,
      remainingDays: 0,
      createdAt: prevMem?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    fallbackAdminUsersMap.set(cleanEmail, fallbackRestored);
    return {
      ok: true,
      email: cleanEmail,
      user: fallbackRestored,
      storageMode: "memory",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function deleteSupabaseAuthUsersByEmail(
  sb: ReturnType<typeof getSupabaseConfig>,
  cleanEmail: string
): Promise<{ deletedCount: number; matchedUserIds: string[] }> {
  const matchedUserIds: string[] = [];
  let deletedCount = 0;
  const authHeaders: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  try {
    const listUrl = `${sb.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(
      cleanEmail
    )}&page=1&per_page=50`;
    const listRes = await fetchWithTimeout(listUrl, { method: "GET", headers: authHeaders });
    if (!listRes.ok) {
      return { deletedCount, matchedUserIds };
    }
    const data = (await listRes.json().catch(() => null)) as {
      users?: Array<{ id?: string; email?: string }>;
    } | null;
    const users = Array.isArray(data?.users) ? data.users : [];
    for (const u of users) {
      if (
        typeof u?.id === "string" &&
        u.id.trim() &&
        typeof u?.email === "string" &&
        u.email.trim().toLowerCase() === cleanEmail
      ) {
        const uid = u.id.trim();
        matchedUserIds.push(uid);
        const delRes = await fetchWithTimeout(
          `${sb.baseUrl}/auth/v1/admin/users/${encodeURIComponent(uid)}`,
          { method: "DELETE", headers: authHeaders }
        ).catch(() => null);
        if (delRes && delRes.ok) {
          deletedCount += 1;
        }
      }
    }
  } catch {
    // Non-fatal if Supabase Auth is unused (e.g. Firebase Auth primary)
  }

  return { deletedCount, matchedUserIds };
}

async function resetOrDeleteSupabaseSubscriptionsTable(
  sb: ReturnType<typeof getSupabaseConfig>,
  cleanEmail: string,
  userIds: string[],
  nowIso: string
): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  const subscriptionTables = ["subscriptions", "user_subscriptions"];
  for (const subTable of subscriptionTables) {
    if (subTable === sb.tableName) continue;
    const filters: string[] = [
      `email=ilike.${encodeURIComponent(escapePostgrestIlikeExact(cleanEmail))}`,
      ...userIds.map((uid) => `user_id=eq.${encodeURIComponent(uid)}`),
    ];

    for (const filter of filters) {
      const targetUrl = `${sb.baseUrl}/rest/v1/${subTable}?${filter}`;
      try {
        const delRes = await fetchWithTimeout(targetUrl, { method: "DELETE", headers });
        if (delRes.status === 404) {
          break;
        }
        const errText = delRes.ok ? "" : await delRes.clone().text().catch(() => "");
        if (errText.includes("PGRST205") || errText.toLowerCase().includes("could not find the table")) {
          break;
        }
        if (!delRes.ok) {
          await resilientSupabaseWrite({
            url: targetUrl,
            method: "PATCH",
            headers,
            body: {
              is_premium: false,
              status: "free",
              subscription_status: "free",
              plan_type: null,
              plan_id: null,
              plan_name: null,
              expires_at: null,
              mayar_transaction_id: null,
              updated_at: nowIso,
            },
          }).catch(() => null);
        }
      } catch {
        // Ignore optional table errors
      }
    }
  }
}

export async function deleteUserByAdmin(params: {
  env: AdminEnv;
  email: string;
}): Promise<{
  ok: boolean;
  email: string;
  authDeletedCount: number;
  storageMode: "supabase" | "memory";
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Format email pengguna tidak valid.");
  }
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat dihapus.");
  }

  const resetAtMs = Date.now();
  const nowIso = new Date(resetAtMs).toISOString();

  // Clear all in-memory user/block/payment caches and record reset cutoff timestamp
  fallbackBlockedEmails.delete(cleanEmail);
  fallbackMemoryOnlyBlockedEmails.delete(cleanEmail);
  fallbackAdminUsersMap.delete(cleanEmail);
  supabasePersistedEmails.delete(cleanEmail);
  clearVerifiedPaymentForEmail(cleanEmail);
  setAccountResetCutoffMs(cleanEmail, resetAtMs);
  await deactivateFamilyMasterGroup({
    env: params.env,
    masterEmail: cleanEmail,
    onMembersRevoked: async (emails) => {
      await Promise.all(emails.map((em) => revokeFamilyMemberInUserStore(em, params.env)));
    },
  }).catch(() => null);

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured) {
    return {
      ok: true,
      email: cleanEmail,
      authDeletedCount: 0,
      storageMode: "memory",
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  let authDeletedCount = 0;
  let lastError = "";

  try {
    // 1. Collect any DB user IDs first for relational cleanup
    const userFilterUrl = `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}`;
    const collectedUserIds = new Set<string>();
    const existingRes = await fetchWithTimeout(`${userFilterUrl}&limit=10`, {
      method: "GET",
      headers,
    }).catch(() => null);
    if (existingRes && existingRes.ok) {
      const rows = (await existingRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      for (const row of rows) {
        if (typeof row.id === "string" && row.id.trim()) collectedUserIds.add(row.id.trim());
        if (typeof row.user_id === "string" && row.user_id.trim()) {
          collectedUserIds.add(row.user_id.trim());
        }
      }
    }

    // 2. Delete matching user(s) from Supabase Auth Admin API
    const authRes = await deleteSupabaseAuthUsersByEmail(sb, cleanEmail);
    authDeletedCount = authRes.deletedCount;
    for (const uid of authRes.matchedUserIds) {
      collectedUserIds.add(uid);
    }

    // 3. Delete or fully reset any rows in optional subscriptions tables
    await resetOrDeleteSupabaseSubscriptionsTable(
      sb,
      cleanEmail,
      Array.from(collectedUserIds),
      nowIso
    );

    // 4. Delete blocked tombstone if present
    await clearBlockedTombstoneInStore(cleanEmail, params.env);

    // 5. Delete row from active user table; if deletion is blocked by constraint, full-reset all columns
    const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
    const activeFilterUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=ilike.${encodeURIComponent(
      escapePostgrestIlikeExact(cleanEmail)
    )}`;
    const deleteRes = await fetchWithTimeout(activeFilterUrl, { method: "DELETE", headers });
    let rowCleared = deleteRes.ok;

    if (!rowCleared) {
      const deleteErrText = await deleteRes.clone().text().catch(() => `HTTP ${deleteRes.status}`);
      if (isMissingTableResponse(deleteRes.status, deleteErrText)) {
        rowCleared = true;
      } else {
        const fullResetVariants: Array<Record<string, unknown>> = [
          {
            is_blocked: false,
            is_premium: false,
            status: "free",
            subscription_status: "free",
            account_status: "free_trial",
            plan_type: null,
            plan_id: null,
            plan_name: "Free / Trial",
            activated_at: null,
            expires_at: null,
            premium_until: null,
            mayar_transaction_id: null,
            mayar_order_ref: null,
            mayar_customer_id: null,
            trial_used: false,
            updated_at: nowIso,
          },
          {
            is_blocked: false,
            is_premium: false,
            status: "free",
            subscription_status: "free",
            plan_id: null,
            plan_name: "Free / Trial",
            activated_at: null,
            expires_at: null,
            premium_until: null,
            mayar_transaction_id: null,
            updated_at: nowIso,
          },
          {
            is_premium: false,
            status: "free",
            expires_at: null,
            updated_at: nowIso,
          },
        ];
        for (const variant of fullResetVariants) {
          const patchRes = await resilientSupabaseWrite({
            url: activeFilterUrl,
            method: "PATCH",
            headers,
            body: variant,
          });
          if (patchRes.ok) {
            rowCleared = true;
            break;
          }
        }
        if (!rowCleared) {
          lastError = deleteErrText;
        }
      }
    }

    // 6. Persist reset cutoff timestamp in Supabase so old Mayar/Firestore records never resurrect Premium
    await recordAccountResetCutoffInStore(cleanEmail, resetAtMs, params.env).catch(() => null);

    return {
      ok: true,
      email: cleanEmail,
      authDeletedCount,
      storageMode: "supabase",
      error: lastError ? `Peringatan penghapusan Supabase: ${lastError.slice(0, 140)}` : undefined,
    };
  } catch (err) {
    await recordAccountResetCutoffInStore(cleanEmail, resetAtMs, params.env).catch(() => null);
    return {
      ok: true,
      email: cleanEmail,
      authDeletedCount,
      storageMode: "memory",
      error: err instanceof Error ? err.message : String(err),
    };
  }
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
  const res = await blockUserByAdmin(params);
  return {
    ok: res.ok,
    email: res.email,
    storageMode: res.storageMode,
    error: res.error,
  };
}

export async function syncRegisteredUserAccount(params: {
  env: AdminEnv;
  email: string;
  name?: string;
  uid?: string;
  whatsapp?: string;
  intent?: UserSyncIntent;
  firestoreAuth?: {
    projectId: string;
    databaseId?: string;
    idToken: string;
  };
}): Promise<{
  ok: boolean;
  blocked?: boolean;
  deleted?: boolean;
  canReRegister?: boolean;
  error?: string;
  action: "existing" | "created" | "re_registered" | "blocked" | "deleted" | "can_reregister";
  storageMode: "supabase" | "memory";
  user?: AdminManagedUser;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (isReservedInternalEmail(cleanEmail)) {
    throw new Error("Email internal sistem tidak dapat disinkronkan.");
  }
  const cleanWhatsapp =
    params.whatsapp && isValidWhatsApp628(params.whatsapp)
      ? params.whatsapp.trim()
      : extractWhatsAppFromInternalEmail(cleanEmail) || undefined;
  const intent: UserSyncIntent = params.intent || "session";
  const sb = getSupabaseConfig(params.env);
  const accessRestriction = await getUserAccessRestrictionInStore(cleanEmail, params.env);

  if (accessRestriction.restricted) {
    const prevMem = fallbackAdminUsersMap.get(cleanEmail);
    if (prevMem && accessRestriction.blocked) {
      fallbackAdminUsersMap.set(cleanEmail, {
        ...prevMem,
        isBlocked: true,
        status: "Diblokir",
        isPremiumActive: false,
      });
    }
    return {
      ok: false,
      blocked: true,
      deleted: accessRestriction.deleted,
      action: accessRestriction.deleted ? "deleted" : "blocked",
      storageMode: sb.configured ? "supabase" : "memory",
      error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
    };
  }

  const emailPrefix = cleanEmail.split("@")[0] || "Pengguna Superlingo";
  const providedName = (params.name || "").trim().slice(0, 100);
  const cleanName = providedName.length >= 2 ? providedName : emailPrefix.slice(0, 100);
  const nowMs = Date.now();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const resetCutoffMs = await getAccountResetCutoffMs(cleanEmail, params.env);

  let existingSupabaseRow: Record<string, unknown> | null = null;
  let existingSupabaseNormalized: AdminManagedUser | null = null;
  let syncRestTableName = sb.tableName;
  let syncRestTableMissing = false;
  if (sb.configured) {
    try {
      syncRestTableName = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
      const lookupUrl = `${sb.baseUrl}/rest/v1/${syncRestTableName}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(cleanEmail)
      )}&limit=1`;
      const lookupRes = await fetchWithTimeout(lookupUrl, { method: "GET", headers });
      if (lookupRes.ok) {
        const rows = (await lookupRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          existingSupabaseRow = rows[0];
          if (isRowMarkedBlocked(rows[0])) {
            fallbackBlockedEmails.add(cleanEmail);
            return {
              ok: false,
              blocked: true,
              deleted: false,
              action: "blocked",
              storageMode: "supabase",
              error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
            };
          }
          if (isRowMarkedDeleted(rows[0])) {
            return {
              ok: false,
              blocked: true,
              deleted: true,
              action: "deleted",
              storageMode: "supabase",
              error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
            };
          }
          existingSupabaseNormalized = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs);
        }
      } else {
        const errText = await lookupRes.text().catch(() => "");
        if (isMissingTableResponse(lookupRes.status, errText)) {
          syncRestTableMissing = true;
        }
      }
    } catch {
      // ignore transient Supabase lookup failure
    }
    if (!existingSupabaseNormalized && sb.keyRole !== "anon") {
      existingSupabaseNormalized = await readSupabaseAuthPremiumByEmail(params.env, cleanEmail);
    }
  }

  if (existingSupabaseNormalized?.isBlocked) {
    fallbackBlockedEmails.add(cleanEmail);
    return {
      ok: false,
      blocked: true,
      deleted: false,
      action: "blocked",
      storageMode: sb.configured ? "supabase" : "memory",
      error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
    };
  }

  const existingMemory = fallbackAdminUsersMap.get(cleanEmail);
  const existingRowCreatedMs =
    parseTimestampMs(existingSupabaseRow?.created_at ?? existingSupabaseRow?.inserted_at) ??
    parseTimestampMs(existingSupabaseNormalized?.createdAt) ??
    parseTimestampMs(existingMemory?.createdAt) ??
    0;
  const existingUser = existingSupabaseNormalized || existingMemory || null;

  const isDeletedAwaitingReregister =
    resetCutoffMs > 0 &&
    (!existingUser ||
      (existingRowCreatedMs > 0 &&
        existingRowCreatedMs <= resetCutoffMs &&
        !existingUser.isPremiumActive));

  if (intent === "check") {
    const canReRegister = !existingUser || isDeletedAwaitingReregister;
    return {
      ok: true,
      blocked: false,
      canReRegister,
      action: canReRegister ? "can_reregister" : "existing",
      storageMode: sb.configured ? "supabase" : "memory",
      user: existingUser || undefined,
    };
  }

  if (isDeletedAwaitingReregister && (intent === "login" || intent === "session")) {
    return {
      ok: false,
      blocked: true,
      deleted: true,
      action: "deleted",
      storageMode: sb.configured ? "supabase" : "memory",
      error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
    };
  }

  const shouldForceFreshFreeRegistration =
    intent === "register" && (isDeletedAwaitingReregister || !existingUser);

  const effectiveStampMs = Math.max(nowMs, resetCutoffMs > 0 ? resetCutoffMs + 1 : 0);
  const effectiveStampIso = new Date(effectiveStampMs).toISOString();

  if (shouldForceFreshFreeRegistration) {
    clearVerifiedPaymentForEmail(cleanEmail);
    const freshFreeUser: AdminManagedUser = {
      id: params.uid || `usr-${cleanEmail}`,
      email: cleanEmail,
      ...(cleanWhatsapp ? { whatsapp: cleanWhatsapp } : {}),
      name: cleanName,
      status: "Free / Trial",
      rawStatus: "Free / Trial",
      isPremiumActive: false,
      isBlocked: false,
      planLabel: "Free / Trial",
      familyRole: "none",
      activatedAt: null,
      expiresAt: null,
      expiresAtMs: null,
      remainingDays: 0,
      createdAt: effectiveStampIso,
      updatedAt: effectiveStampIso,
    };

    const pendingFamilyInvite = await resolveEffectiveFamilyMembershipForEmail({
      env: params.env,
      email: cleanEmail,
      uid: params.uid,
      name: cleanName,
      nowMs,
      isEmailBlocked: (em) => isUserBlockedInStore(em, params.env),
    });

    if (
      pendingFamilyInvite.role === "family_member" &&
      pendingFamilyInvite.isActive &&
      pendingFamilyInvite.expiresAtMs
    ) {
      const invitedMemberUser = await activateFamilyMemberInUserStore({
        env: params.env,
        memberEmail: cleanEmail,
        memberName: cleanName,
        masterEmail: pendingFamilyInvite.masterEmail,
        masterName: pendingFamilyInvite.masterName,
        expiresAtMs: pendingFamilyInvite.expiresAtMs,
        uid: params.uid,
      });
      return {
        ok: true,
        blocked: false,
        action: resetCutoffMs > 0 ? "re_registered" : "created",
        storageMode: sb.configured ? "supabase" : "memory",
        user: invitedMemberUser,
      };
    }

    fallbackAdminUsersMap.set(cleanEmail, freshFreeUser);

    if (!sb.configured) {
      return {
        ok: true,
        blocked: false,
        action: resetCutoffMs > 0 ? "re_registered" : "created",
        storageMode: "memory",
        user: freshFreeUser,
      };
    }

    try {
      await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${sb.tableName}?${sb.emailCol}=ilike.${encodeURIComponent(
          escapePostgrestIlikeExact(cleanEmail)
        )}`,
        { method: "DELETE", headers }
      ).catch(() => null);

      const reInsertVariants: Array<Record<string, unknown>> = [
        {
          [sb.emailCol]: cleanEmail,
          ...(cleanWhatsapp ? { whatsapp: cleanWhatsapp } : {}),
          name: cleanName,
          full_name: cleanName,
          status: "Free / Trial",
          subscription_status: "free_trial",
          account_status: "free_trial",
          is_premium: false,
          is_blocked: false,
          plan_type: null,
          plan_id: null,
          plan_name: "Free / Trial",
          activated_at: null,
          expires_at: null,
          premium_until: null,
          mayar_transaction_id: null,
          created_at: effectiveStampIso,
          updated_at: effectiveStampIso,
        },
        {
          [sb.emailCol]: cleanEmail,
          ...(cleanWhatsapp ? { whatsapp: cleanWhatsapp } : {}),
          name: cleanName,
          full_name: cleanName,
          status: "free_trial",
          subscription_status: "free",
          is_premium: false,
          is_blocked: false,
          plan_id: null,
          expires_at: null,
          mayar_transaction_id: null,
          created_at: effectiveStampIso,
          updated_at: effectiveStampIso,
        },
        {
          [sb.emailCol]: cleanEmail,
          name: cleanName,
          status: "free",
          is_premium: false,
          created_at: effectiveStampIso,
          updated_at: effectiveStampIso,
        },
        {
          [sb.emailCol]: cleanEmail,
          name: cleanName,
        },
        {
          [sb.emailCol]: cleanEmail,
        },
      ];

      for (const variant of reInsertVariants) {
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
        if (!upsertRes.ok && (upsertRes.status === 400 || upsertRes.status === 409)) {
          const errText = await upsertRes.clone().text().catch(() => "");
          const lowerErr = errText.toLowerCase();
          if (
            errText.includes("42P10") ||
            lowerErr.includes("no unique") ||
            lowerErr.includes("on conflict")
          ) {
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
          const createdRows = (await upsertRes.json().catch(() => [])) as Array<
            Record<string, unknown>
          >;
          const normalized =
            Array.isArray(createdRows) && createdRows[0]
              ? normalizeSupabaseRow(createdRows[0], sb.emailCol, nowMs) || freshFreeUser
              : freshFreeUser;
          const sanitizedUser: AdminManagedUser = {
            ...normalized,
            isPremiumActive: false,
            isBlocked: false,
            status: "Free / Trial",
            planLabel: "Free / Trial",
            expiresAt: null,
            expiresAtMs: null,
            remainingDays: 0,
            createdAt: normalized.createdAt || effectiveStampIso,
          };
          fallbackAdminUsersMap.set(cleanEmail, sanitizedUser);
          supabasePersistedEmails.add(cleanEmail);
          return {
            ok: true,
            blocked: false,
            action: resetCutoffMs > 0 ? "re_registered" : "created",
            storageMode: "supabase",
            user: sanitizedUser,
          };
        }
      }
    } catch (err) {
      console.warn("[AdminSync] Supabase registration reset warning:", err);
    }

    return {
      ok: true,
      blocked: false,
      action: resetCutoffMs > 0 ? "re_registered" : "created",
      storageMode: "memory",
      user: freshFreeUser,
    };
  }

  // Existing user or login/session sync: never trust Firestore/payment records older than resetCutoffMs
  const [firestorePremiumRaw, memoryPayment] = await Promise.all([
    params.firestoreAuth && params.uid
      ? readOwnFirestoreSubscriptionStatus({
          projectId: params.firestoreAuth.projectId,
          databaseId: params.firestoreAuth.databaseId,
          uid: params.uid,
          idToken: params.firestoreAuth.idToken,
        })
      : Promise.resolve(null),
    Promise.resolve(getLatestVerifiedPaymentForEmail(cleanEmail, nowMs, resetCutoffMs)),
  ]);

  const firestoreIsStalePreReset = Boolean(
    firestorePremiumRaw &&
      resetCutoffMs > 0 &&
      (!firestorePremiumRaw.updatedAtMs || firestorePremiumRaw.updatedAtMs <= resetCutoffMs)
  );
  const firestorePremium = firestoreIsStalePreReset ? null : firestorePremiumRaw;

  const externalPremiumExpiresMs =
    firestorePremium?.isPremiumActive
      ? firestorePremium.expiresAtMs ?? nowMs + 30 * DAY_MS
      : memoryPayment
        ? memoryPayment.expiresAt ?? nowMs + (memoryPayment.durationDays || 30) * DAY_MS
        : null;
  const externalPremiumLabel =
    firestorePremium?.planLabel ||
    (memoryPayment ? getMayarPlan(memoryPayment.planId).label : "Superlingo PREMIUM");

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
        ...(cleanWhatsapp && !existingMemory.whatsapp ? { whatsapp: cleanWhatsapp } : {}),
        name: resolvedMemoryName,
        isBlocked: false,
        status: existingStillActive
          ? "Premium Active"
          : existingExpired
            ? "Expired"
            : existingMemory.status === "Diblokir"
              ? "Free / Trial"
              : existingMemory.status,
        rawStatus: existingStillActive ? "Premium Active" : existingMemory.rawStatus,
        isPremiumActive: existingStillActive,
        planLabel: existingStillActive
          ? existingMemory.isPremiumActive
            ? existingMemory.planLabel
            : externalPremiumLabel
          : existingMemory.planLabel,
        activatedAt: existingStillActive
          ? existingMemory.activatedAt || effectiveStampIso
          : existingMemory.activatedAt,
        expiresAt: existingStillActive ? toIsoOrNull(effectiveExpiresMs) : existingMemory.expiresAt,
        expiresAtMs: existingStillActive ? effectiveExpiresMs : existingMemory.expiresAtMs,
        remainingDays:
          existingStillActive && effectiveExpiresMs
            ? Math.max(1, Math.ceil((effectiveExpiresMs - nowMs) / DAY_MS))
            : existingStillActive
              ? Math.max(1, existingMemory.remainingDays || 30)
              : 0,
        updatedAt:
          existingStillActive && !existingMemory.isPremiumActive
            ? effectiveStampIso
            : existingMemory.updatedAt || effectiveStampIso,
      }
    : {
        id: params.uid || `usr-${cleanEmail}`,
        email: cleanEmail,
        ...(cleanWhatsapp ? { whatsapp: cleanWhatsapp } : {}),
        name: cleanName,
        status: existingStillActive ? "Premium Active" : "Free / Trial",
        rawStatus: existingStillActive ? "Premium Active" : "Free / Trial",
        isPremiumActive: existingStillActive,
        isBlocked: false,
        planLabel: existingStillActive ? externalPremiumLabel : "Free / Trial",
        activatedAt: existingStillActive ? effectiveStampIso : null,
        expiresAt: existingStillActive ? toIsoOrNull(effectiveExpiresMs) : null,
        expiresAtMs: existingStillActive ? effectiveExpiresMs : null,
        remainingDays:
          existingStillActive && effectiveExpiresMs
            ? Math.max(1, Math.ceil((effectiveExpiresMs - nowMs) / DAY_MS))
            : 0,
        createdAt: effectiveStampIso,
        updatedAt: effectiveStampIso,
      };
  fallbackAdminUsersMap.set(cleanEmail, defaultMemoryUser);

  const finishWithFamilyResolution = async (
    baseResult: {
      ok: boolean;
      blocked?: boolean;
      deleted?: boolean;
      canReRegister?: boolean;
      error?: string;
      action: "existing" | "created" | "re_registered" | "blocked" | "deleted" | "can_reregister";
      storageMode: "supabase" | "memory";
      user?: AdminManagedUser;
    }
  ) => {
    try {
      const candidateUser = baseResult.user;
      if (!candidateUser) return baseResult;

      const labelLower = (candidateUser.planLabel || "").toLowerCase();
      const isExplicitFamilyMember =
        candidateUser.familyRole === "family_member" ||
        labelLower.includes("family member");
      const isMarkedFamilyMaster =
        candidateUser.isPremiumActive &&
        !isExplicitFamilyMember &&
        (candidateUser.familyRole === "family_master" ||
          labelLower.includes("family master") ||
          candidateUser.planId === "family_30_days" ||
          labelLower.includes("family pack"));

      if (isMarkedFamilyMaster && candidateUser.expiresAtMs && candidateUser.expiresAtMs > nowMs) {
        await upsertFamilyMasterActivation({
          env: params.env,
          email: cleanEmail,
          uid: params.uid || candidateUser.id,
          name: candidateUser.name,
          activatedAtMs:
            parseTimestampMs(candidateUser.activatedAt) ?? nowMs,
          expiresAtMs: candidateUser.expiresAtMs,
          onMembersSynced: (emails, extMs) =>
            syncFamilyMasterMembersInUserStore({
              env: params.env,
              memberEmails: emails,
              masterEmail: cleanEmail,
              masterName: candidateUser.name,
              newExpiresAtMs: extMs,
            }),
        }).catch(() => null);
        return {
          ...baseResult,
          user: {
            ...candidateUser,
            planId: "family_30_days" as MayarPlanId,
            familyRole: "family_master" as FamilyRole,
          },
        };
      }

      const membership = await resolveEffectiveFamilyMembershipForEmail({
        env: params.env,
        email: cleanEmail,
        uid: params.uid || candidateUser.id,
        name: candidateUser.name,
        nowMs,
        isEmailBlocked: (em) => isUserBlockedInStore(em, params.env),
      });

      if (membership.role === "family_master" && membership.isActive && membership.expiresAtMs) {
        const masterUser: AdminManagedUser = {
          ...candidateUser,
          status: "Premium Active",
          rawStatus: "Premium Active",
          isPremiumActive: true,
          isBlocked: false,
          planId: "family_30_days",
          planLabel: "Family Pack (Family Master · 30 Hari)",
          familyRole: "family_master",
          expiresAt: toIsoOrNull(membership.expiresAtMs),
          expiresAtMs: membership.expiresAtMs,
          remainingDays: membership.remainingDays,
        };
        fallbackAdminUsersMap.set(cleanEmail, masterUser);
        return { ...baseResult, user: masterUser };
      }

      if (membership.role === "family_member" && membership.isActive && membership.expiresAtMs) {
        const hasLongerPersonalPlan =
          candidateUser.isPremiumActive &&
          candidateUser.familyRole !== "family_member" &&
          !labelLower.includes("family member") &&
          Boolean(candidateUser.expiresAtMs && candidateUser.expiresAtMs > membership.expiresAtMs);

        if (!hasLongerPersonalPlan) {
          const syncedMember = await activateFamilyMemberInUserStore({
            env: params.env,
            memberEmail: cleanEmail,
            memberName: candidateUser.name,
            masterEmail: membership.masterEmail,
            masterName: membership.masterName,
            expiresAtMs: membership.expiresAtMs,
            uid: params.uid || candidateUser.id,
          });
          return { ...baseResult, user: syncedMember };
        }
        return baseResult;
      }

      const wasFamilyMemberPlan =
        candidateUser.familyRole === "family_member" ||
        labelLower.includes("family member") ||
        (memoryPayment?.planId === "family_30_days" && membership.wasRevokedOrExpired);

      if (wasFamilyMemberPlan && !membership.isActive) {
        const reverted = await revokeFamilyMemberInUserStore(cleanEmail, params.env);
        return { ...baseResult, user: reverted };
      }

      return baseResult;
    } catch {
      return baseResult;
    }
  };

  if (!sb.configured) {
    return finishWithFamilyResolution({
      ok: true,
      action: firestoreIsStalePreReset
        ? "re_registered"
        : existingMemory
          ? "existing"
          : "created",
      storageMode: "memory",
      user: defaultMemoryUser,
    });
  }

  try {
    if (existingSupabaseNormalized) {
      supabasePersistedEmails.add(cleanEmail);
      let normalized = existingSupabaseNormalized;

      const memUpdatedMs = Date.parse(defaultMemoryUser.updatedAt || "") || 0;
      const dbUpdatedMs = Date.parse(normalized.updatedAt || "") || 0;
      const shouldPromoteMemoryPremium =
        defaultMemoryUser.isPremiumActive &&
        (!normalized.isPremiumActive ||
          (Boolean(defaultMemoryUser.expiresAtMs) &&
            (!normalized.expiresAtMs ||
              defaultMemoryUser.expiresAtMs! > normalized.expiresAtMs) &&
            memUpdatedMs > dbUpdatedMs));

      if (shouldPromoteMemoryPremium) {
        const promotedExpiresIso =
          defaultMemoryUser.expiresAt || new Date(nowMs + 30 * DAY_MS).toISOString();
        const promotedPlanId =
          defaultMemoryUser.planId ||
          memoryPayment?.planId ||
          (defaultMemoryUser.planLabel?.toLowerCase().includes("family") ? "family_30_days" : "30_days");
        const promoted = await writeSupabasePremiumWithFallback({
          sb,
          env: params.env,
          cleanEmail,
          resolvedName: resolvedMemoryName,
          planId: promotedPlanId,
          planLabel: defaultMemoryUser.planLabel || externalPremiumLabel,
          activatedAtIso: defaultMemoryUser.activatedAt || effectiveStampIso,
          expiresAtIso: promotedExpiresIso,
          nowIso: effectiveStampIso,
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
          body: { name: providedName, full_name: providedName, updated_at: effectiveStampIso },
        }).catch(() => null);
        normalized = { ...normalized, name: providedName };
      }

      fallbackAdminUsersMap.set(cleanEmail, normalized);
      return finishWithFamilyResolution({
        ok: true,
        action: firestoreIsStalePreReset && !normalized.isPremiumActive ? "re_registered" : "existing",
        storageMode: "supabase",
        user: normalized,
      });
    }

    if (defaultMemoryUser.isPremiumActive) {
      const promotedExpiresIso =
        defaultMemoryUser.expiresAt || new Date(nowMs + 30 * DAY_MS).toISOString();
      const promotedPlanId =
        defaultMemoryUser.planId ||
        memoryPayment?.planId ||
        (defaultMemoryUser.planLabel?.toLowerCase().includes("family") ? "family_30_days" : "30_days");
      const promoted = await writeSupabasePremiumWithFallback({
        sb,
        env: params.env,
        cleanEmail,
        resolvedName: cleanName,
        planId: promotedPlanId,
        planLabel: defaultMemoryUser.planLabel || externalPremiumLabel,
        activatedAtIso: effectiveStampIso,
        expiresAtIso: promotedExpiresIso,
        nowIso: effectiveStampIso,
        nowMs,
        insertIfMissing: true,
      });
      const finalUser = promoted.user || defaultMemoryUser;
      fallbackAdminUsersMap.set(cleanEmail, finalUser);
      if (promoted.ok) {
        supabasePersistedEmails.add(cleanEmail);
      }
      return finishWithFamilyResolution({
        ok: true,
        action: "created",
        storageMode: promoted.ok ? "supabase" : "memory",
        user: finalUser,
      });
    }

    const freeInsertVariants: Array<Record<string, unknown>> = [
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        full_name: cleanName,
        status: "Free / Trial",
        subscription_status: "free_trial",
        account_status: "free_trial",
        is_premium: false,
        is_blocked: false,
        created_at: effectiveStampIso,
        updated_at: effectiveStampIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        full_name: cleanName,
        status: "free_trial",
        subscription_status: "free",
        is_premium: false,
        created_at: effectiveStampIso,
        updated_at: effectiveStampIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
        status: "free",
        is_premium: false,
        created_at: effectiveStampIso,
        updated_at: effectiveStampIso,
      },
      {
        [sb.emailCol]: cleanEmail,
        name: cleanName,
      },
      {
        [sb.emailCol]: cleanEmail,
      },
    ];

    if (!syncRestTableMissing) {
      for (const insertBody of freeInsertVariants) {
        let insertRes = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${syncRestTableName}?on_conflict=${sb.emailCol}`,
          method: "POST",
          headers: {
            ...headers,
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: insertBody,
          requiredKeys: [sb.emailCol],
          fkContext: {
            baseUrl: sb.baseUrl,
            serviceKey: sb.serviceKey,
            email: cleanEmail,
            name: cleanName,
          },
        });

        if (!insertRes.ok && (insertRes.status === 400 || insertRes.status === 409)) {
          const errText = await insertRes.clone().text().catch(() => "");
          const lowerErr = errText.toLowerCase();
          if (
            errText.includes("42P10") ||
            lowerErr.includes("no unique") ||
            lowerErr.includes("on conflict")
          ) {
            insertRes = await resilientSupabaseWrite({
              url: `${sb.baseUrl}/rest/v1/${syncRestTableName}`,
              method: "POST",
              headers,
              body: insertBody,
              requiredKeys: [sb.emailCol],
              fkContext: {
                baseUrl: sb.baseUrl,
                serviceKey: sb.serviceKey,
                email: cleanEmail,
                name: cleanName,
              },
            });
          }
        }

        if (insertRes.ok) {
          const createdRows = (await insertRes.json().catch(() => [])) as Array<Record<string, unknown>>;
          const normalized =
            Array.isArray(createdRows) && createdRows[0]
              ? normalizeSupabaseRow(createdRows[0], sb.emailCol, nowMs) || defaultMemoryUser
              : defaultMemoryUser;
          fallbackAdminUsersMap.set(cleanEmail, normalized);
          supabasePersistedEmails.add(cleanEmail);
          return finishWithFamilyResolution({
            ok: true,
            action: "created",
            storageMode: "supabase",
            user: normalized,
          });
        }

        const insErrText = await insertRes.clone().text().catch(() => "");
        if (isMissingTableResponse(insertRes.status, insErrText)) {
          syncRestTableMissing = true;
          break;
        }
      }
    }

    if (syncRestTableMissing && sb.keyRole !== "anon") {
      const authUid = await ensureSupabaseAuthUserId({
        baseUrl: sb.baseUrl,
        serviceKey: sb.serviceKey,
        email: cleanEmail,
        name: cleanName,
      });
      if (authUid) {
        const syncedAuthUser: AdminManagedUser = {
          ...defaultMemoryUser,
          id: authUid,
        };
        fallbackAdminUsersMap.set(cleanEmail, syncedAuthUser);
        return finishWithFamilyResolution({
          ok: true,
          action: "created",
          storageMode: "supabase",
          user: syncedAuthUser,
        });
      }
    }
  } catch (err) {
    console.warn("[AdminSync] Supabase register sync warning:", err);
  }

  return finishWithFamilyResolution({
    ok: true,
    action: firestoreIsStalePreReset ? "re_registered" : existingMemory ? "existing" : "created",
    storageMode: "memory",
    user: defaultMemoryUser,
  });
}

export async function listAdminManagedUsers(env: AdminEnv): Promise<{
  users: AdminManagedUser[];
  storageMode: "supabase" | "memory";
  supabaseError?: string;
}> {
  const nowMs = Date.now();
  const byEmail = new Map<string, AdminManagedUser>();

  for (const [email, user] of fallbackAdminUsersMap.entries()) {
    const isBlocked = user.isBlocked || fallbackBlockedEmails.has(email);
    const refreshedStatus: AdminManagedUser["status"] = isBlocked
      ? "Diblokir"
      : user.isPremiumActive && user.expiresAtMs && user.expiresAtMs <= nowMs
        ? "Expired"
        : user.isPremiumActive
          ? "Premium Active"
          : user.status === "Diblokir"
            ? "Free / Trial"
            : user.status;
    byEmail.set(email, {
      ...user,
      status: refreshedStatus,
      isBlocked,
      isPremiumActive: !isBlocked && refreshedStatus === "Premium Active",
      remainingDays:
        !isBlocked && refreshedStatus === "Premium Active" && user.expiresAtMs
          ? Math.max(1, Math.ceil((user.expiresAtMs - nowMs) / DAY_MS))
          : 0,
    });
  }

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    for (const blockedEmail of fallbackBlockedEmails) {
      if (!byEmail.has(blockedEmail)) {
        byEmail.set(blockedEmail, {
          id: `blk-${blockedEmail}`,
          email: blockedEmail,
          name: blockedEmail.split("@")[0] || "Pengguna Superlingo",
          status: "Diblokir",
          rawStatus: "blocked",
          isPremiumActive: false,
          isBlocked: true,
          planLabel: "Diblokir",
          activatedAt: null,
          expiresAt: null,
          expiresAtMs: null,
          remainingDays: 0,
          createdAt: null,
          updatedAt: null,
        });
      }
    }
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

  const tableCandidates = Array.from(
    new Set([sb.tableName, "users", "profiles", "subscribers"])
  );

  let supabaseError: string | undefined;
  let primaryTableError: string | undefined;
  let fetchedSuccess = false;
  let authAdminSucceeded = false;
  let activeTableName = sb.tableName;

  const tombstoneSet = new Set<string>(fallbackBlockedEmails);
  try {
    const tombstoneTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
    const tombRes = await fetchWithTimeout(
      `${sb.baseUrl}/rest/v1/${tombstoneTable}?${sb.emailCol}=like.${encodeURIComponent(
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
          if (!dbTombstones.has(cachedEmail) && !fallbackMemoryOnlyBlockedEmails.has(cachedEmail)) {
            fallbackBlockedEmails.delete(cachedEmail);
            tombstoneSet.delete(cachedEmail);
          }
        }
      }
    }
  } catch {
    // ignore tombstone query error and use local cache
  }

  const dbPresentEmails = new Set<string>();

  for (const candidateTable of tableCandidates) {
    const queryCandidates = [
      `${sb.baseUrl}/rest/v1/${candidateTable}?select=*&order=updated_at.desc.nullslast&limit=1000`,
      `${sb.baseUrl}/rest/v1/${candidateTable}?select=*&order=created_at.desc.nullslast&limit=1000`,
      `${sb.baseUrl}/rest/v1/${candidateTable}?select=*&limit=1000`,
    ];

    let tableMissing = false;
    let candidateSucceeded = false;

    for (const candidateUrl of queryCandidates) {
      try {
        const res = await fetchWithTimeout(candidateUrl, { method: "GET", headers });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          const isMissing = isMissingTableResponse(res.status, errText);
          if (candidateTable === sb.tableName && !fetchedSuccess) {
            primaryTableError = `HTTP ${res.status}: ${errText.slice(0, 140)}`;
          }
          if (isMissing) {
            tableMissing = true;
            break;
          }
          continue;
        }
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows)) {
          candidateSucceeded = true;
          if (!fetchedSuccess || rows.length > 0) {
            activeTableName = candidateTable;
          }
          for (const row of rows) {
            const rawEmailVal = row[sb.emailCol] ?? row.email ?? row.user_email ?? row.email_address;
            const maybeTombstone = extractBlockedEmailFromTombstone(rawEmailVal);
            if (maybeTombstone) {
              tombstoneSet.add(maybeTombstone);
              fallbackBlockedEmails.add(maybeTombstone);
              continue;
            }
            const maybeReset = extractResetMarkerFromRow(rawEmailVal, row);
            if (maybeReset) {
              if (maybeReset.resetAtMs > 0) {
                setAccountResetCutoffMs(maybeReset.email, maybeReset.resetAtMs);
              }
              continue;
            }

            const normalized = normalizeSupabaseRow(row, sb.emailCol, nowMs);
            if (!normalized) {
              continue;
            }

            dbPresentEmails.add(normalized.email);
            supabasePersistedEmails.add(normalized.email);
            const isBlocked = normalized.isBlocked || tombstoneSet.has(normalized.email);

            if (isBlocked) {
              const blockedEntry: AdminManagedUser = {
                ...normalized,
                status: "Diblokir",
                rawStatus: "blocked",
                isBlocked: true,
                isPremiumActive: false,
                remainingDays: 0,
                planLabel: "Diblokir",
              };
              byEmail.set(normalized.email, blockedEntry);
              fallbackAdminUsersMap.set(normalized.email, blockedEntry);
              fallbackBlockedEmails.add(normalized.email);
              continue;
            }

            const existingMem = byEmail.get(normalized.email);
            const memUpdatedMs = existingMem ? Date.parse(existingMem.updatedAt || "") || 0 : 0;
            const dbUpdatedMs = Date.parse(normalized.updatedAt || "") || 0;

            if (
              existingMem &&
              !existingMem.isBlocked &&
              existingMem.isPremiumActive &&
              !normalized.isPremiumActive &&
              memUpdatedMs > dbUpdatedMs
            ) {
              byEmail.set(normalized.email, existingMem);
              continue;
            }

            const cutoffMs = getAccountResetCutoffMsFromMemory(normalized.email);
            const paymentMem = getLatestVerifiedPaymentForEmail(normalized.email, nowMs, cutoffMs);
            if (!normalized.isPremiumActive && paymentMem) {
              const payExpiresMs =
                paymentMem.expiresAt ?? nowMs + (paymentMem.durationDays || 30) * DAY_MS;
              const promoted: AdminManagedUser = {
                ...normalized,
                status: "Premium Active",
                rawStatus: "Premium Active",
                isPremiumActive: true,
                isBlocked: false,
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
          primaryTableError = undefined;
          supabaseError = undefined;
          break;
        }
      } catch (err) {
        if (candidateTable === sb.tableName && !fetchedSuccess) {
          primaryTableError = err instanceof Error ? err.message : String(err);
        }
      }
    }

    // Stop when we found actual user rows; if the configured table exists with 0 rows,
    // silently check alternative table names (profiles/subscribers) without surfacing 404 errors.
    if (fetchedSuccess && dbPresentEmails.size > 0) {
      break;
    }
    if (!tableMissing && !candidateSucceeded && candidateTable === sb.tableName) {
      // Configured table failed with auth/network error; don't probe other table names needlessly
      break;
    }
  }

  // Fallback discovery from Supabase Auth Admin API when service_role key is active
  if (sb.keyRole !== "anon") {
    try {
      const authRes = await fetchWithTimeout(
        `${sb.baseUrl}/auth/v1/admin/users?page=1&per_page=500`,
        { method: "GET", headers }
      );
      if (authRes.ok) {
        authAdminSucceeded = true;
        const authData = (await authRes.json().catch(() => null)) as {
          users?: Array<{
            id?: string;
            email?: string;
            created_at?: string;
            updated_at?: string;
            user_metadata?: Record<string, unknown>;
          }>;
        } | null;
        for (const authUser of authData?.users || []) {
          const authEmail =
            typeof authUser.email === "string" ? authUser.email.trim().toLowerCase() : "";
          if (!authEmail || isReservedInternalEmail(authEmail)) continue;
          const cutoffMs = getAccountResetCutoffMsFromMemory(authEmail);
          const createdMs = parseTimestampMs(authUser.created_at) || 0;
          if (cutoffMs > 0 && (!createdMs || createdMs <= cutoffMs)) {
            continue;
          }

          const authEntry = parseAuthUserToManagedUser(
            authUser,
            tombstoneSet.has(authEmail),
            nowMs
          );
          if (!authEntry) continue;

          const existingEntry = byEmail.get(authEmail);
          if (!existingEntry) {
            byEmail.set(authEmail, authEntry);
            dbPresentEmails.add(authEmail);
          } else if (
            !existingEntry.isBlocked &&
            !existingEntry.isPremiumActive &&
            authEntry.isPremiumActive
          ) {
            byEmail.set(authEmail, authEntry);
            fallbackAdminUsersMap.set(authEmail, authEntry);
            dbPresentEmails.add(authEmail);
          } else if (authEntry.isBlocked && !existingEntry.isBlocked) {
            byEmail.set(authEmail, authEntry);
            fallbackBlockedEmails.add(authEmail);
          }
        }
      }
    } catch {
      // ignore Supabase Auth fallback error if auth admin endpoint is disabled
    }
  }

  // Only prune entries that were previously confirmed in Supabase (or explicitly deleted via resetCutoffMs),
  // NEVER wipe newly created/activated memory entries that failed/pending persistence to Supabase.
  if (fetchedSuccess && activeTableName === sb.tableName) {
    for (const memEmail of Array.from(byEmail.keys())) {
      const wasDeleted = getAccountResetCutoffMsFromMemory(memEmail) > 0;
      const wasPreviouslyInDb = supabasePersistedEmails.has(memEmail);
      if (!dbPresentEmails.has(memEmail) && !tombstoneSet.has(memEmail) && (wasPreviouslyInDb || wasDeleted)) {
        byEmail.delete(memEmail);
        fallbackAdminUsersMap.delete(memEmail);
        supabasePersistedEmails.delete(memEmail);
      }
    }
  }

  if (fetchedSuccess || authAdminSucceeded) {
    supabaseError = undefined;
  } else if (primaryTableError) {
    supabaseError = primaryTableError;
  }

  if (fetchedSuccess && dbPresentEmails.size === 0 && !authAdminSucceeded && sb.keyRole === "anon") {
    supabaseError =
      "Kunci Supabase saat ini ber-role 'anon'. Pastikan SUPABASE_SERVICE_ROLE_KEY (service_role) dikonfigurasi di server/Worker agar daftar pengguna tidak terblokir RLS.";
  }

  // Ensure any blocked user from tombstone is visible even if their main row was deleted previously
  for (const blockedEmail of tombstoneSet) {
    const existing = byEmail.get(blockedEmail);
    if (existing) {
      byEmail.set(blockedEmail, {
        ...existing,
        status: "Diblokir",
        rawStatus: "blocked",
        isBlocked: true,
        isPremiumActive: false,
        remainingDays: 0,
        planLabel: "Diblokir",
      });
    } else {
      byEmail.set(blockedEmail, {
        id: `blk-${blockedEmail}`,
        email: blockedEmail,
        name: blockedEmail.split("@")[0] || "Pengguna Superlingo",
        status: "Diblokir",
        rawStatus: "blocked",
        isPremiumActive: false,
        isBlocked: true,
        planLabel: "Diblokir",
        activatedAt: null,
        expiresAt: null,
        expiresAtMs: null,
        remainingDays: 0,
        createdAt: null,
        updatedAt: null,
      });
    }
  }

  const users = Array.from(byEmail.values()).sort((a, b) => {
    const ta = Math.max(Date.parse(a.updatedAt || "") || 0, Date.parse(a.createdAt || "") || 0);
    const tb = Math.max(Date.parse(b.updatedAt || "") || 0, Date.parse(b.createdAt || "") || 0);
    return tb - ta;
  });

  return {
    users,
    storageMode: fetchedSuccess || authAdminSucceeded ? "supabase" : "memory",
    supabaseError,
  };
}

export async function resolveAdminActivationEmailByIdentifier(params: {
  env: AdminEnv;
  email?: string;
  whatsapp?: string;
}): Promise<{
  email: string;
  whatsapp?: string;
  matchedUser?: AdminManagedUser;
} | null> {
  const rawEmail = (params.email || "").trim().toLowerCase();
  const rawWa = (params.whatsapp || "").trim().replace(/[\s-]+/g, "");

  if (rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    const waFromEmail = extractWhatsAppFromInternalEmail(rawEmail);
    return {
      email: rawEmail,
      ...(waFromEmail ? { whatsapp: waFromEmail } : isValidWhatsApp628(rawWa) ? { whatsapp: rawWa } : {}),
    };
  }

  if (!isValidWhatsApp628(rawWa)) {
    return null;
  }

  const aliasEmail = whatsappToInternalEmail(rawWa);
  // 1. Check in-memory user map first (match explicit whatsapp field OR internal alias)
  for (const user of fallbackAdminUsersMap.values()) {
    const uEmail = user.email.trim().toLowerCase();
    const uWa = (user.whatsapp || "").trim() || extractWhatsAppFromInternalEmail(uEmail);
    if (uWa === rawWa || uEmail === aliasEmail) {
      return { email: uEmail, whatsapp: rawWa, matchedUser: user };
    }
  }

  // 2. Check Supabase rows by whatsapp column or internal alias email
  const sb = getSupabaseConfig(params.env);
  if (sb.configured) {
    const headers: Record<string, string> = {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      Accept: "application/json",
    };
    try {
      const table = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
      for (const queryUrl of [
        `${sb.baseUrl}/rest/v1/${table}?whatsapp=eq.${encodeURIComponent(rawWa)}&limit=1`,
        `${sb.baseUrl}/rest/v1/${table}?${sb.emailCol}=ilike.${encodeURIComponent(escapePostgrestIlikeExact(aliasEmail))}&limit=1`,
      ]) {
        const res = await fetchWithTimeout(queryUrl, { method: "GET", headers });
        if (!res.ok) continue;
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          const matched = normalizeSupabaseRow(rows[0], sb.emailCol, Date.now());
          if (matched) {
            return { email: matched.email, whatsapp: rawWa, matchedUser: matched };
          }
        }
      }
    } catch {
      // Fall back cleanly to synthetic internal auth email alias
    }
  }

  return {
    email: aliasEmail,
    whatsapp: rawWa,
  };
}

export async function activateUserPremiumByAdmin(params: {
  env: AdminEnv;
  email: string;
  durationDays: AdminDurationDays;
  planId?: MayarPlanId;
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
      "Pengguna ini sedang diblokir. Klik tombol 'Buka Blokir' terlebih dahulu sebelum mengaktifkan paket Premium."
    );
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const planId = durationToPlanId(params.durationDays, params.planId);
  const plan = getMayarPlan(planId);
  const isFamilyMasterPlan = planId === "family_30_days";
  const planLabel = isFamilyMasterPlan
    ? "Family Pack (Family Master · 30 Hari)"
    : `Superlingo Premium (${params.durationDays} Hari)`;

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
      const activeLookupTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
      const lookupUrl = `${sb.baseUrl}/rest/v1/${activeLookupTable}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(cleanEmail)
      )}&limit=1`;
      const lookupRes = await fetchWithTimeout(lookupUrl, { method: "GET", headers });
      if (lookupRes.ok) {
        const rows = (await lookupRes.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          const dbUser = normalizeSupabaseRow(rows[0], sb.emailCol, nowMs);
          if (dbUser) {
            const memUpdatedMs = existingUser ? Date.parse(existingUser.updatedAt || "") || 0 : 0;
            const dbUpdatedMs = Date.parse(dbUser.updatedAt || "") || 0;
            if (
              !(
                existingUser &&
                existingUser.isPremiumActive &&
                !dbUser.isPremiumActive &&
                memUpdatedMs > dbUpdatedMs
              )
            ) {
              existingUser = dbUser;
            }
          }
        }
      } else if (sb.keyRole !== "anon") {
        const authExisting = await readSupabaseAuthPremiumByEmail(params.env, cleanEmail);
        if (authExisting) {
          const memUpdatedMs = existingUser ? Date.parse(existingUser.updatedAt || "") || 0 : 0;
          const authUpdatedMs = Date.parse(authExisting.updatedAt || "") || 0;
          if (
            !(
              existingUser &&
              existingUser.isPremiumActive &&
              !authExisting.isPremiumActive &&
              memUpdatedMs > authUpdatedMs
            )
          ) {
            existingUser = authExisting;
          }
        }
      }
    } catch {
      // ignore lookup warning and use fallback
    }
  }

  const calc = calculateNextPremiumExpiry({
    isCurrentlyActive: Boolean(existingUser?.isPremiumActive),
    existingExpiresAtMs: existingUser?.expiresAtMs ?? null,
    durationDays: isFamilyMasterPlan ? 30 : params.durationDays,
    nowMs,
  });

  const newExpiresIso = new Date(calc.newExpiresAtMs).toISOString();
  const totalDurationDays = Math.max(
    isFamilyMasterPlan ? 30 : params.durationDays,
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
    isBlocked: false,
    planLabel,
    planId: plan.id,
    familyRole: isFamilyMasterPlan ? "family_master" : "none",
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

  if (isFamilyMasterPlan) {
    await handleFamilyMasterPurchaseOrActivation({
      env: params.env,
      email: cleanEmail,
      uid: updatedMemoryUser.id,
      name: resolvedName,
      activatedAtMs: nowMs,
      expiresAtMs: calc.newExpiresAtMs,
      resetReplacementQuota: true,
    });
  } else {
    await clearFamilyRevocationMarker({ env: params.env, email: cleanEmail });
  }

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
    let written = await writeSupabasePremiumWithFallback({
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

    if (!written.ok && written.tableMissing) {
      const alternateTable = await resolveAvailableSupabaseUsersTable(sb, true);
      if (alternateTable) {
        written = await writeSupabasePremiumWithFallback({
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
          tableNameOverride: alternateTable,
        });
      }
    }

    if (written.ok) {
      const persistedUser: AdminManagedUser = written.user
        ? {
            ...written.user,
            isBlocked: false,
            planId: plan.id,
            familyRole: isFamilyMasterPlan ? "family_master" : "none",
          }
        : updatedMemoryUser;
      fallbackAdminUsersMap.set(cleanEmail, persistedUser);
      return {
        ok: true,
        user: persistedUser,
        extendedFromExisting: calc.extendedFromExisting,
        previousExpiresAt: existingUser?.expiresAt || null,
        storageMode: "supabase",
      };
    }

    if (written.tableMissing && sb.keyRole !== "anon") {
      const authPersisted = await writeSupabaseAuthPremiumState({
        sb,
        cleanEmail,
        resolvedName,
        state: {
          is_premium: true,
          is_blocked: false,
          status: "Premium Active",
          plan_id: plan.id,
          plan_label: planLabel,
          activated_at: updatedMemoryUser.activatedAt || nowIso,
          expires_at: newExpiresIso,
          updated_at: nowIso,
        },
      });
      if (authPersisted.ok) {
        const authSyncedUser: AdminManagedUser = {
          ...updatedMemoryUser,
          id: authPersisted.authUserId || updatedMemoryUser.id,
        };
        fallbackAdminUsersMap.set(cleanEmail, authSyncedUser);
        return {
          ok: true,
          user: authSyncedUser,
          extendedFromExisting: calc.extendedFromExisting,
          previousExpiresAt: existingUser?.expiresAt || null,
          storageMode: "supabase",
        };
      }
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

export async function lookupRegisteredUserForFamily(
  email: string,
  env: AdminEnv
): Promise<{ registered: boolean; blocked: boolean; name?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || isReservedInternalEmail(cleanEmail)) {
    return { registered: false, blocked: false };
  }
  const blocked = await isUserBlockedInStore(cleanEmail, env).catch(() => false);
  if (blocked) {
    return { registered: true, blocked: true };
  }

  const mem = fallbackAdminUsersMap.get(cleanEmail);
  const resetCutoffMs = await getAccountResetCutoffMs(cleanEmail, env).catch(() => 0);

  const sb = getSupabaseConfig(env);
  if (sb.configured) {
    const headers: Record<string, string> = {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      Accept: "application/json",
    };
    try {
      const table = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
      const res = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${table}?${sb.emailCol}=ilike.${encodeURIComponent(
          escapePostgrestIlikeExact(cleanEmail)
        )}&limit=1`,
        { method: "GET", headers },
        2800
      );
      if (res.ok) {
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows[0]) {
          const normalized = normalizeSupabaseRow(rows[0], sb.emailCol, Date.now());
          const createdMs = parseTimestampMs(rows[0].created_at ?? rows[0].inserted_at) ?? 0;
          if (
            normalized &&
            !(resetCutoffMs > 0 && createdMs > 0 && createdMs <= resetCutoffMs && !normalized.isPremiumActive)
          ) {
            return {
              registered: true,
              blocked: normalized.isBlocked,
              name: normalized.name,
            };
          }
        }
      }
    } catch {
      // fall through to auth / memory check
    }

    if (sb.keyRole !== "anon") {
      const authUser = await readSupabaseAuthPremiumByEmail(env, cleanEmail);
      if (authUser) {
        return {
          registered: true,
          blocked: authUser.isBlocked,
          name: authUser.name,
        };
      }
    }
  }

  if (mem) {
    const memCreatedMs = parseTimestampMs(mem.createdAt) ?? 0;
    if (!(resetCutoffMs > 0 && memCreatedMs > 0 && memCreatedMs <= resetCutoffMs)) {
      return {
        registered: true,
        blocked: mem.isBlocked,
        name: mem.name,
      };
    }
  }

  return { registered: false, blocked: false };
}

export async function activateFamilyMemberInUserStore(params: {
  env: AdminEnv;
  memberEmail: string;
  memberName?: string;
  masterEmail: string;
  masterName?: string;
  expiresAtMs: number;
  uid?: string;
}): Promise<AdminManagedUser> {
  const cleanEmail = params.memberEmail.trim().toLowerCase();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAtIso = new Date(params.expiresAtMs).toISOString();
  const prev = fallbackAdminUsersMap.get(cleanEmail);
  const resolvedName =
    (params.memberName || "").trim().slice(0, 100) ||
    prev?.name ||
    cleanEmail.split("@")[0] ||
    "Pengguna Superlingo";

  const remainingDays = Math.max(1, Math.ceil((params.expiresAtMs - nowMs) / DAY_MS));
  const planLabel = "Family Pack (Family Member)";
  const memberUser: AdminManagedUser = {
    id: params.uid || prev?.id || `usr-${cleanEmail}`,
    email: cleanEmail,
    name: resolvedName,
    status: "Premium Active",
    rawStatus: "Premium Active",
    isPremiumActive: true,
    isBlocked: false,
    planLabel,
    planId: "family_30_days",
    familyRole: "family_member",
    familyMasterEmail: params.masterEmail.trim().toLowerCase(),
    activatedAt: prev?.activatedAt || nowIso,
    expiresAt: expiresAtIso,
    expiresAtMs: params.expiresAtMs,
    remainingDays,
    createdAt: prev?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  fallbackAdminUsersMap.set(cleanEmail, memberUser);

  const sb = getSupabaseConfig(params.env);
  if (sb.configured) {
    try {
      const written = await writeSupabasePremiumWithFallback({
        sb,
        env: params.env,
        cleanEmail,
        resolvedName,
        planId: "family_30_days",
        planLabel,
        activatedAtIso: memberUser.activatedAt || nowIso,
        expiresAtIso,
        nowIso,
        nowMs,
        insertIfMissing: true,
      });
      if (written.ok && written.user) {
        const persisted: AdminManagedUser = {
          ...written.user,
          isBlocked: false,
          planId: "family_30_days",
          familyRole: "family_member",
          familyMasterEmail: params.masterEmail.trim().toLowerCase(),
        };
        fallbackAdminUsersMap.set(cleanEmail, persisted);
        return persisted;
      }
      if (written.tableMissing && sb.keyRole !== "anon") {
        await writeSupabaseAuthPremiumState({
          sb,
          cleanEmail,
          resolvedName,
          state: {
            is_premium: true,
            is_blocked: false,
            status: "Premium Active",
            plan_id: "family_30_days",
            plan_label: planLabel,
            activated_at: memberUser.activatedAt || nowIso,
            expires_at: expiresAtIso,
            updated_at: nowIso,
          },
        });
      }
    } catch {
      // keep fallback memory user
    }
  }

  return memberUser;
}

export async function revokeFamilyMemberInUserStore(
  memberEmail: string,
  env: AdminEnv
): Promise<AdminManagedUser> {
  const cleanEmail = memberEmail.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const prev = fallbackAdminUsersMap.get(cleanEmail);
  clearVerifiedPaymentForEmail(cleanEmail);

  const freeUser: AdminManagedUser = {
    id: prev?.id || `usr-${cleanEmail}`,
    email: cleanEmail,
    name: prev?.name || cleanEmail.split("@")[0] || "Pengguna Superlingo",
    status: "Free / Trial",
    rawStatus: "Free / Trial",
    isPremiumActive: false,
    isBlocked: false,
    planLabel: "Free / Trial",
    familyRole: "none",
    activatedAt: null,
    expiresAt: null,
    expiresAtMs: null,
    remainingDays: 0,
    createdAt: prev?.createdAt || nowIso,
    updatedAt: nowIso,
  };
  fallbackAdminUsersMap.set(cleanEmail, freeUser);

  const sb = getSupabaseConfig(env);
  if (sb.configured) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      Accept: "application/json",
      Prefer: "return=representation",
    };
    try {
      const table = (await resolveAvailableSupabaseUsersTable(sb)) || sb.tableName;
      const patchUrl = `${sb.baseUrl}/rest/v1/${table}?${sb.emailCol}=ilike.${encodeURIComponent(
        escapePostgrestIlikeExact(cleanEmail)
      )}`;
      const variants: Array<Record<string, unknown>> = [
        {
          is_premium: false,
          status: "Free / Trial",
          subscription_status: "free_trial",
          account_status: "free_trial",
          plan_id: null,
          plan_name: "Free / Trial",
          activated_at: null,
          expires_at: null,
          premium_until: null,
          updated_at: nowIso,
        },
        {
          is_premium: false,
          status: "free",
          plan_id: null,
          expires_at: null,
          updated_at: nowIso,
        },
        {
          is_premium: false,
          status: "free",
          updated_at: nowIso,
        },
      ];
      for (const variant of variants) {
        const res = await resilientSupabaseWrite({
          url: patchUrl,
          method: "PATCH",
          headers,
          body: variant,
        });
        if (res.ok) break;
      }

      if (sb.keyRole !== "anon") {
        const authUser = await readSupabaseAuthPremiumByEmail(env, cleanEmail);
        if (authUser && (authUser.familyRole === "family_member" || authUser.planLabel.toLowerCase().includes("family member"))) {
          await writeSupabaseAuthPremiumState({
            sb,
            cleanEmail,
            resolvedName: authUser.name,
            state: {
              is_premium: false,
              is_blocked: false,
              status: "Free / Trial",
              plan_id: "",
              plan_label: "Free / Trial",
              activated_at: null,
              expires_at: null,
              updated_at: nowIso,
            },
          });
        }
      }
    } catch {
      // ignore transient Supabase downgrade error
    }
  }

  return freeUser;
}

export async function syncFamilyMasterMembersInUserStore(params: {
  env: AdminEnv;
  memberEmails: string[];
  masterEmail: string;
  masterName?: string;
  newExpiresAtMs: number;
}): Promise<void> {
  try {
    await Promise.all(
      params.memberEmails.map((memberEmail) =>
        activateFamilyMemberInUserStore({
          env: params.env,
          memberEmail,
          masterEmail: params.masterEmail,
          masterName: params.masterName,
          expiresAtMs: params.newExpiresAtMs,
        })
      )
    );
  } catch {
    // ignore background member sync error
  }
}

export async function handleFamilyMasterPurchaseOrActivation(params: {
  env: AdminEnv;
  email: string;
  uid?: string;
  name?: string;
  activatedAtMs?: number;
  expiresAtMs: number;
  resetReplacementQuota?: boolean;
}): Promise<void> {
  await upsertFamilyMasterActivation({
    env: params.env,
    email: params.email,
    uid: params.uid,
    name: params.name,
    activatedAtMs: params.activatedAtMs,
    expiresAtMs: params.expiresAtMs,
    resetReplacementQuota: params.resetReplacementQuota,
    onMembersSynced: (memberEmails, newExpiresAtMs) =>
      syncFamilyMasterMembersInUserStore({
        env: params.env,
        memberEmails,
        masterEmail: params.email,
        masterName: params.name,
        newExpiresAtMs,
      }),
  });
}

export async function getFamilyPackStatusForUser(params: {
  env: AdminEnv;
  email: string;
  uid?: string;
  name?: string;
}): Promise<FamilyPackStatusPayload> {
  return getFamilyPackDashboardStatus({
    env: params.env,
    email: params.email,
    uid: params.uid,
    name: params.name,
    isEmailBlocked: (em) => isUserBlockedInStore(em, params.env),
  });
}

export async function inviteFamilyPackMemberForUser(params: {
  env: AdminEnv;
  masterEmail: string;
  masterUid?: string;
  masterName?: string;
  memberEmail: string;
}): Promise<{
  ok: boolean;
  error?: string;
  invitedStatus?: "active" | "pending";
  status?: FamilyPackStatusPayload;
}> {
  return inviteFamilyMember({
    env: params.env,
    masterEmail: params.masterEmail,
    masterUid: params.masterUid,
    masterName: params.masterName,
    memberEmail: params.memberEmail,
    lookupMemberAccount: (em) => lookupRegisteredUserForFamily(em, params.env),
    onActivateRegisteredMember: async (args) => {
      await activateFamilyMemberInUserStore({
        env: params.env,
        memberEmail: args.memberEmail,
        memberName: args.memberName,
        masterEmail: args.masterEmail,
        masterName: args.masterName,
        expiresAtMs: args.expiresAtMs,
      });
    },
  });
}

export async function removeFamilyPackMemberForUser(params: {
  env: AdminEnv;
  masterEmail: string;
  masterUid?: string;
  masterName?: string;
  memberEmail: string;
}): Promise<{
  ok: boolean;
  error?: string;
  status?: FamilyPackStatusPayload;
}> {
  return removeFamilyMember({
    env: params.env,
    masterEmail: params.masterEmail,
    masterUid: params.masterUid,
    masterName: params.masterName,
    memberEmail: params.memberEmail,
    onMemberRevoked: async (memberEmail) => {
      await revokeFamilyMemberInUserStore(memberEmail, params.env);
    },
  });
}


import {
  isSafeOutboundWebhookUrl,
  resolveSupabaseApiKey,
  type SupabaseActivationEnv,
} from "./mayar.ts";
import type {
  FamilyMemberSlot,
  FamilyPackStatusPayload,
  FamilyRole,
} from "../src/types.ts";

export const FAMILY_PACK_LEDGER_MARKER_EMAIL =
  "__superlingo_family_pack_ledger__@internal.local";
export const FAMILY_PACK_MAX_TOTAL_SLOTS = 6;
export const FAMILY_PACK_MAX_MEMBER_SLOTS = 5;
export const FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface FamilyMemberRecord {
  email: string;
  name?: string;
  status: "active" | "pending";
  invitedAtMs: number;
  activatedAtMs: number | null;
}

export interface FamilyPackGroupRecord {
  masterEmail: string;
  masterUid: string;
  masterName: string;
  cycleNumber: number;
  activatedAtMs: number;
  expiresAtMs: number;
  replacementsUsed: number;
  members: FamilyMemberRecord[];
  updatedAtMs: number;
}

export interface FamilyRevokedRecord {
  email: string;
  masterEmail: string;
  revokedAtMs: number;
}

export interface FamilyPackLedgerStore {
  version: 1;
  groups: Record<string, FamilyPackGroupRecord>;
  memberToMaster: Record<string, string>;
  revokedMembers: Record<string, FamilyRevokedRecord>;
  updatedAtMs: number;
}

export interface EffectiveFamilyMembershipResult {
  role: FamilyRole;
  isActive: boolean;
  masterEmail: string;
  masterName: string;
  activatedAtMs: number | null;
  expiresAtMs: number | null;
  remainingDays: number;
  justActivatedFromInvite: boolean;
  wasRevokedOrExpired: boolean;
  storageMode: "supabase" | "memory";
}

let memoryFamilyLedger: FamilyPackLedgerStore = {
  version: 1,
  groups: {},
  memberToMaster: {},
  revokedMembers: {},
  updatedAtMs: 0,
};

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeSqlIdentifier(raw: string | undefined, fallback: string): string {
  const candidate = (raw || "").trim();
  if (/^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(candidate)) {
    return candidate;
  }
  return fallback;
}

function isMissingTableResponse(status: number, errText: string): boolean {
  const lower = errText.toLowerCase();
  return (
    status === 404 ||
    errText.includes("PGRST205") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache") ||
    lower.includes("does not exist")
  );
}

function decodeJwtRole(jwt: string): string {
  try {
    const parts = jwt.trim().split(".");
    if (parts.length !== 3) return "";
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof parsed.role === "string" ? parsed.role.trim().toLowerCase() : "";
  } catch {
    return "";
  }
}

function getSupabaseConfig(env: SupabaseActivationEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  keyRole: string;
  usersTable: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  const usersTable = sanitizeSqlIdentifier(env.SUPABASE_USERS_TABLE, "users");
  const emailCol = sanitizeSqlIdentifier(env.SUPABASE_EMAIL_COLUMN, "email");
  return {
    configured: Boolean(safeUrl && serviceKey),
    baseUrl: safeUrl ? safeUrl.replace(/\/+$/, "") : "",
    serviceKey,
    keyRole: serviceKey ? decodeJwtRole(serviceKey) : "",
    usersTable,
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

const resolvedFamilyTableCache = new Map<
  string,
  { tableName: string | null; checkedAtMs: number }
>();

async function resolveAvailableSupabaseUsersTable(
  sb: ReturnType<typeof getSupabaseConfig>
): Promise<string | null> {
  if (!sb.configured) return null;
  const cacheKey = `${sb.baseUrl}::${sb.usersTable}`;
  const cached = resolvedFamilyTableCache.get(cacheKey);
  if (cached && cached.tableName && Date.now() - cached.checkedAtMs < 60_000) {
    return cached.tableName;
  }

  const candidates = Array.from(
    new Set([sb.usersTable, "users", "profiles", "subscribers"])
  );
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
        2200
      );
      if (res.ok) {
        resolvedFamilyTableCache.set(cacheKey, {
          tableName: candidate,
          checkedAtMs: Date.now(),
        });
        return candidate;
      }
      const errText = await res.text().catch(() => "");
      if (!isMissingTableResponse(res.status, errText)) {
        return candidate;
      }
    } catch {
      // try next table
    }
  }
  return null;
}

function stripMissingColumnFromBody(
  body: Record<string, unknown>,
  errorText: string,
  requiredKeys: string[]
): Record<string, unknown> | null {
  const normalizedError = errorText.replace(/\\"/g, '"');
  const next = { ...body };
  let removed = false;
  for (const key of Object.keys(next)) {
    if (requiredKeys.includes(key)) continue;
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
  if (
    !lower.includes("23502") &&
    !lower.includes("null value in column") &&
    !lower.includes("not-null")
  ) {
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
    next.full_name =
      typeof next.name === "string" && next.name ? next.name : "Family Pack Ledger";
    updated = true;
  }
  if (
    (lower.includes('"name"') ||
      lower.includes("'name'") ||
      /\bcolumn\s+"?name"?\b/i.test(normalizedError)) &&
    !next.name
  ) {
    next.name =
      typeof next.full_name === "string" && next.full_name
        ? next.full_name
        : "Family Pack Ledger";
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

async function resilientSupabaseWrite(params: {
  url: string;
  method: "PATCH" | "POST";
  headers: Record<string, string>;
  body: Record<string, unknown>;
  requiredKeys?: string[];
}): Promise<Response> {
  let payload = { ...params.body };
  const requiredKeys = params.requiredKeys || [];
  const maxAttempts = Object.keys(payload).length + 6;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await fetchWithTimeout(params.url, {
      method: params.method,
      headers: params.headers,
      body: JSON.stringify(payload),
    });
    if (res.ok) return res;
    if (res.status !== 400 && res.status !== 404 && res.status !== 409 && res.status !== 422) {
      return res;
    }

    const errText = await res.clone().text().catch(() => "");
    const lowerErr = errText.toLowerCase();
    if (res.status === 409) return res;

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

    const stripped = stripMissingColumnFromBody(payload, errText, requiredKeys);
    if (!stripped || Object.keys(stripped).length === 0) {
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

function sanitizeLedgerPayload(raw: unknown): FamilyPackLedgerStore {
  const base: FamilyPackLedgerStore = {
    version: 1,
    groups: {},
    memberToMaster: {},
    revokedMembers: {},
    updatedAtMs: 0,
  };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  if (obj.groups && typeof obj.groups === "object") {
    for (const [key, val] of Object.entries(obj.groups as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<FamilyPackGroupRecord>;
      const masterEmail = normalizeEmail(rec.masterEmail || key);
      if (!isValidEmail(masterEmail)) continue;

      const membersRaw = Array.isArray(rec.members) ? rec.members : [];
      const seenEmails = new Set<string>();
      const cleanMembers: FamilyMemberRecord[] = [];
      for (const rawMem of membersRaw) {
        if (!rawMem || typeof rawMem !== "object") continue;
        const m = rawMem as Partial<FamilyMemberRecord>;
        const mEmail = normalizeEmail(m.email);
        if (!isValidEmail(mEmail) || mEmail === masterEmail || seenEmails.has(mEmail)) {
          continue;
        }
        seenEmails.add(mEmail);
        cleanMembers.push({
          email: mEmail,
          name:
            typeof m.name === "string" && m.name.trim()
              ? m.name.trim().slice(0, 100)
              : undefined,
          status: m.status === "pending" ? "pending" : "active",
          invitedAtMs:
            typeof m.invitedAtMs === "number" && Number.isFinite(m.invitedAtMs)
              ? m.invitedAtMs
              : Date.now(),
          activatedAtMs:
            typeof m.activatedAtMs === "number" && Number.isFinite(m.activatedAtMs)
              ? m.activatedAtMs
              : null,
        });
        if (cleanMembers.length >= FAMILY_PACK_MAX_MEMBER_SLOTS) break;
      }

      const cycleNumber =
        typeof rec.cycleNumber === "number" && Number.isFinite(rec.cycleNumber) && rec.cycleNumber >= 1
          ? Math.floor(rec.cycleNumber)
          : 1;
      const replacementsUsed =
        typeof rec.replacementsUsed === "number" &&
        Number.isFinite(rec.replacementsUsed) &&
        rec.replacementsUsed >= 0
          ? Math.min(FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE, Math.floor(rec.replacementsUsed))
          : 0;

      base.groups[masterEmail] = {
        masterEmail,
        masterUid:
          typeof rec.masterUid === "string" ? rec.masterUid.trim().slice(0, 128) : "",
        masterName:
          typeof rec.masterName === "string" && rec.masterName.trim()
            ? rec.masterName.trim().slice(0, 100)
            : masterEmail.split("@")[0] || "Family Master",
        cycleNumber,
        activatedAtMs:
          typeof rec.activatedAtMs === "number" && Number.isFinite(rec.activatedAtMs)
            ? rec.activatedAtMs
            : Date.now(),
        expiresAtMs:
          typeof rec.expiresAtMs === "number" && Number.isFinite(rec.expiresAtMs)
            ? rec.expiresAtMs
            : Date.now(),
        replacementsUsed,
        members: cleanMembers,
        updatedAtMs:
          typeof rec.updatedAtMs === "number" && Number.isFinite(rec.updatedAtMs)
            ? rec.updatedAtMs
            : 0,
      };

      for (const mem of cleanMembers) {
        base.memberToMaster[mem.email] = masterEmail;
      }
    }
  }

  if (obj.revokedMembers && typeof obj.revokedMembers === "object") {
    for (const [key, val] of Object.entries(
      obj.revokedMembers as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<FamilyRevokedRecord>;
      const email = normalizeEmail(rec.email || key);
      const masterEmail = normalizeEmail(rec.masterEmail);
      if (!isValidEmail(email) || base.memberToMaster[email]) continue;
      base.revokedMembers[email] = {
        email,
        masterEmail,
        revokedAtMs:
          typeof rec.revokedAtMs === "number" && Number.isFinite(rec.revokedAtMs)
            ? rec.revokedAtMs
            : Date.now(),
      };
    }
  }

  base.updatedAtMs = typeof obj.updatedAtMs === "number" ? obj.updatedAtMs : Date.now();
  return base;
}

function mergeLedgers(
  remote: FamilyPackLedgerStore,
  local: FamilyPackLedgerStore
): FamilyPackLedgerStore {
  const merged: FamilyPackLedgerStore = {
    version: 1,
    groups: { ...remote.groups },
    memberToMaster: {},
    revokedMembers: { ...remote.revokedMembers },
    updatedAtMs: Math.max(remote.updatedAtMs, local.updatedAtMs, Date.now()),
  };

  for (const [masterEmail, localGroup] of Object.entries(local.groups)) {
    const remoteGroup = merged.groups[masterEmail];
    if (!remoteGroup || localGroup.updatedAtMs >= remoteGroup.updatedAtMs) {
      merged.groups[masterEmail] = localGroup;
    }
  }

  for (const group of Object.values(merged.groups)) {
    for (const member of group.members) {
      merged.memberToMaster[member.email] = group.masterEmail;
      delete merged.revokedMembers[member.email];
    }
  }

  for (const [email, rec] of Object.entries(local.revokedMembers)) {
    if (merged.memberToMaster[email]) continue;
    const prev = merged.revokedMembers[email];
    if (!prev || rec.revokedAtMs >= prev.revokedAtMs) {
      merged.revokedMembers[email] = rec;
    }
  }

  return merged;
}

async function readFamilyLedger(
  env: SupabaseActivationEnv
): Promise<{ ledger: FamilyPackLedgerStore; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return { ledger: memoryFamilyLedger, storageMode: "memory" };
  }

  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  const activeTable = await resolveAvailableSupabaseUsersTable(sb);
  const candidateTables = Array.from(
    new Set(
      [activeTable, sb.usersTable, "users", "profiles", "subscribers"].filter(
        (t): t is string => Boolean(t)
      )
    )
  );

  for (const tbl of candidateTables) {
    try {
      const url = `${sb.baseUrl}/rest/v1/${tbl}?${sb.emailCol}=eq.${encodeURIComponent(
        FAMILY_PACK_LEDGER_MARKER_EMAIL
      )}&limit=1`;
      const res = await fetchWithTimeout(url, { method: "GET", headers }, 3000);
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) continue;
        return { ledger: memoryFamilyLedger, storageMode: "memory" };
      }
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (!Array.isArray(rows) || !rows[0]) continue;
      for (const candidate of [
        rows[0].plan_name,
        rows[0].name,
        rows[0].full_name,
        rows[0].notes,
      ]) {
        if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
          try {
            const parsed = sanitizeLedgerPayload(JSON.parse(candidate));
            const merged = mergeLedgers(parsed, memoryFamilyLedger);
            memoryFamilyLedger = merged;
            return { ledger: merged, storageMode: "supabase" };
          } catch {
            // try next column
          }
        }
      }
      return { ledger: memoryFamilyLedger, storageMode: "supabase" };
    } catch {
      // try next table
    }
  }

  return {
    ledger: memoryFamilyLedger,
    storageMode: activeTable ? "supabase" : "memory",
  };
}

async function writeFamilyLedger(
  env: SupabaseActivationEnv,
  ledger: FamilyPackLedgerStore
): Promise<"supabase" | "memory"> {
  ledger.updatedAtMs = Date.now();
  memoryFamilyLedger = ledger;

  const sb = getSupabaseConfig(env);
  if (!sb.configured) return "memory";

  const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.usersTable;
  const encoded = JSON.stringify(ledger);
  const nowIso = new Date().toISOString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=eq.${encodeURIComponent(
      FAMILY_PACK_LEDGER_MARKER_EMAIL
    )}`;
    const patchRes = await resilientSupabaseWrite({
      url: patchUrl,
      method: "PATCH",
      headers,
      body: {
        plan_name: encoded,
        name: encoded,
        updated_at: nowIso,
      },
    });
    if (patchRes.ok) {
      const rows = (await patchRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(rows) && rows.length > 0) {
        return "supabase";
      }
    }

    const upsertPayload: Record<string, unknown> = {
      [sb.emailCol]: FAMILY_PACK_LEDGER_MARKER_EMAIL,
      status: "system_internal",
      subscription_status: "system_internal",
      is_premium: false,
      plan_name: encoded,
      name: encoded,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let upsertRes = await resilientSupabaseWrite({
      url: `${sb.baseUrl}/rest/v1/${activeTable}?on_conflict=${sb.emailCol}`,
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: upsertPayload,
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
          url: `${sb.baseUrl}/rest/v1/${activeTable}`,
          method: "POST",
          headers,
          body: upsertPayload,
          requiredKeys: [sb.emailCol],
        });
      }
    }

    return upsertRes.ok ? "supabase" : "memory";
  } catch {
    return "memory";
  }
}

export function resetFamilyPackMemoryStoreForTest(): void {
  memoryFamilyLedger = {
    version: 1,
    groups: {},
    memberToMaster: {},
    revokedMembers: {},
    updatedAtMs: 0,
  };
}

export async function upsertFamilyMasterActivation(params: {
  env: SupabaseActivationEnv;
  email: string;
  uid?: string;
  name?: string;
  activatedAtMs?: number;
  expiresAtMs: number;
  resetReplacementQuota?: boolean;
  onMembersSynced?: (activeMemberEmails: string[], newExpiresAtMs: number) => Promise<void>;
}): Promise<{
  ok: boolean;
  group?: FamilyPackGroupRecord;
  storageMode: "supabase" | "memory";
}> {
  try {
    const masterEmail = normalizeEmail(params.email);
    if (!isValidEmail(masterEmail)) {
      return { ok: false, storageMode: "memory" };
    }

    const nowMs = Date.now();
    const { ledger } = await readFamilyLedger(params.env);
    const existing = ledger.groups[masterEmail];
    const cleanName = (params.name || "").trim().slice(0, 100);
    const nextExpiresAtMs = Math.max(nowMs + DAY_MS, params.expiresAtMs);

    // If Master was listed under another group's memberToMaster, detach cleanly
    const oldMasterRef = ledger.memberToMaster[masterEmail];
    if (oldMasterRef && oldMasterRef !== masterEmail && ledger.groups[oldMasterRef]) {
      ledger.groups[oldMasterRef].members = ledger.groups[oldMasterRef].members.filter(
        (m) => m.email !== masterEmail
      );
      ledger.groups[oldMasterRef].updatedAtMs = nowMs;
    }
    delete ledger.memberToMaster[masterEmail];
    delete ledger.revokedMembers[masterEmail];

    let group: FamilyPackGroupRecord;
    if (!existing) {
      group = {
        masterEmail,
        masterUid: (params.uid || "").trim().slice(0, 128),
        masterName: cleanName || masterEmail.split("@")[0] || "Family Master",
        cycleNumber: 1,
        activatedAtMs: params.activatedAtMs || nowMs,
        expiresAtMs: nextExpiresAtMs,
        replacementsUsed: 0,
        members: [],
        updatedAtMs: nowMs,
      };
    } else {
      const wasExpired = existing.expiresAtMs <= nowMs;
      const extendedSignificantly = nextExpiresAtMs > existing.expiresAtMs + 60_000;
      const isNewCycle = Boolean(
        params.resetReplacementQuota || wasExpired || extendedSignificantly
      );

      group = {
        ...existing,
        masterUid: (params.uid || existing.masterUid || "").trim().slice(0, 128),
        masterName:
          cleanName || existing.masterName || masterEmail.split("@")[0] || "Family Master",
        cycleNumber: isNewCycle ? existing.cycleNumber + 1 : existing.cycleNumber,
        activatedAtMs: isNewCycle
          ? params.activatedAtMs || nowMs
          : existing.activatedAtMs || params.activatedAtMs || nowMs,
        expiresAtMs: Math.max(existing.expiresAtMs, nextExpiresAtMs),
        replacementsUsed: isNewCycle ? 0 : existing.replacementsUsed,
        updatedAtMs: nowMs,
      };
    }

    ledger.groups[masterEmail] = group;
    for (const member of group.members) {
      ledger.memberToMaster[member.email] = masterEmail;
      delete ledger.revokedMembers[member.email];
    }

    const storageMode = await writeFamilyLedger(params.env, ledger);

    if (params.onMembersSynced && group.members.length > 0) {
      const activeEmails = group.members
        .filter((m) => m.status === "active")
        .map((m) => m.email);
      if (activeEmails.length > 0) {
        await params.onMembersSynced(activeEmails, group.expiresAtMs).catch(() => null);
      }
    }

    return { ok: true, group, storageMode };
  } catch (err) {
    console.warn("[FamilyPack] upsertFamilyMasterActivation error:", err);
    return { ok: false, storageMode: "memory" };
  }
}

export async function deactivateFamilyMasterGroup(params: {
  env: SupabaseActivationEnv;
  masterEmail: string;
  onMembersRevoked?: (memberEmails: string[]) => Promise<void>;
}): Promise<{ ok: boolean; revokedMembers: string[] }> {
  try {
    const masterEmail = normalizeEmail(params.masterEmail);
    if (!isValidEmail(masterEmail)) {
      return { ok: false, revokedMembers: [] };
    }
    const { ledger } = await readFamilyLedger(params.env);
    const group = ledger.groups[masterEmail];
    if (!group) {
      return { ok: true, revokedMembers: [] };
    }

    const nowMs = Date.now();
    const affectedEmails = group.members.map((m) => m.email);
    for (const email of affectedEmails) {
      delete ledger.memberToMaster[email];
      ledger.revokedMembers[email] = {
        email,
        masterEmail,
        revokedAtMs: nowMs,
      };
    }
    delete ledger.groups[masterEmail];
    await writeFamilyLedger(params.env, ledger);

    if (params.onMembersRevoked && affectedEmails.length > 0) {
      await params.onMembersRevoked(affectedEmails).catch(() => null);
    }

    return { ok: true, revokedMembers: affectedEmails };
  } catch (err) {
    console.warn("[FamilyPack] deactivateFamilyMasterGroup error:", err);
    return { ok: false, revokedMembers: [] };
  }
}

export async function resolveEffectiveFamilyMembershipForEmail(params: {
  env: SupabaseActivationEnv;
  email: string;
  uid?: string;
  name?: string;
  nowMs?: number;
  isEmailBlocked?: (email: string) => Promise<boolean>;
}): Promise<EffectiveFamilyMembershipResult> {
  const emptyResult = (
    storageMode: "supabase" | "memory" = "memory",
    wasRevokedOrExpired = false
  ): EffectiveFamilyMembershipResult => ({
    role: "none",
    isActive: false,
    masterEmail: "",
    masterName: "",
    activatedAtMs: null,
    expiresAtMs: null,
    remainingDays: 0,
    justActivatedFromInvite: false,
    wasRevokedOrExpired,
    storageMode,
  });

  try {
    const cleanEmail = normalizeEmail(params.email);
    if (!isValidEmail(cleanEmail)) {
      return emptyResult();
    }

    const nowMs = params.nowMs ?? Date.now();
    const { ledger, storageMode } = await readFamilyLedger(params.env);

    // 1. Check if this email is an active Family Master
    const masterGroup = ledger.groups[cleanEmail];
    if (masterGroup) {
      const masterActive = masterGroup.expiresAtMs > nowMs;
      if (masterActive) {
        let dirty = false;
        const cleanName = (params.name || "").trim().slice(0, 100);
        if (cleanName && masterGroup.masterName !== cleanName) {
          masterGroup.masterName = cleanName;
          dirty = true;
        }
        if (params.uid && !masterGroup.masterUid) {
          masterGroup.masterUid = params.uid.trim().slice(0, 128);
          dirty = true;
        }
        if (dirty) {
          masterGroup.updatedAtMs = nowMs;
          await writeFamilyLedger(params.env, ledger);
        }
        return {
          role: "family_master",
          isActive: true,
          masterEmail: masterGroup.masterEmail,
          masterName: masterGroup.masterName,
          activatedAtMs: masterGroup.activatedAtMs,
          expiresAtMs: masterGroup.expiresAtMs,
          remainingDays: Math.max(1, Math.ceil((masterGroup.expiresAtMs - nowMs) / DAY_MS)),
          justActivatedFromInvite: false,
          wasRevokedOrExpired: false,
          storageMode,
        };
      }
    }

    // 2. Check if this email is invited / active under a Family Master
    const mappedMasterEmail = ledger.memberToMaster[cleanEmail];
    if (mappedMasterEmail) {
      const parentGroup = ledger.groups[mappedMasterEmail];
      const slot = parentGroup?.members.find((m) => m.email === cleanEmail);
      if (!parentGroup || !slot) {
        delete ledger.memberToMaster[cleanEmail];
        await writeFamilyLedger(params.env, ledger);
        return emptyResult(storageMode, Boolean(ledger.revokedMembers[cleanEmail]));
      }

      const masterBlocked = params.isEmailBlocked
        ? await params.isEmailBlocked(parentGroup.masterEmail).catch(() => false)
        : false;
      const parentActive = !masterBlocked && parentGroup.expiresAtMs > nowMs;

      if (!parentActive) {
        return {
          role: "none",
          isActive: false,
          masterEmail: parentGroup.masterEmail,
          masterName: parentGroup.masterName,
          activatedAtMs: slot.activatedAtMs,
          expiresAtMs: parentGroup.expiresAtMs,
          remainingDays: 0,
          justActivatedFromInvite: false,
          wasRevokedOrExpired: true,
          storageMode,
        };
      }

      let justActivatedFromInvite = false;
      let dirty = false;
      if (slot.status === "pending") {
        slot.status = "active";
        slot.activatedAtMs = nowMs;
        justActivatedFromInvite = true;
        dirty = true;
      }
      const cleanName = (params.name || "").trim().slice(0, 100);
      if (cleanName && (!slot.name || slot.name === cleanEmail.split("@")[0])) {
        slot.name = cleanName;
        dirty = true;
      }
      if (ledger.revokedMembers[cleanEmail]) {
        delete ledger.revokedMembers[cleanEmail];
        dirty = true;
      }
      if (dirty) {
        parentGroup.updatedAtMs = nowMs;
        await writeFamilyLedger(params.env, ledger);
      }

      return {
        role: "family_member",
        isActive: true,
        masterEmail: parentGroup.masterEmail,
        masterName: parentGroup.masterName,
        activatedAtMs: slot.activatedAtMs || parentGroup.activatedAtMs,
        expiresAtMs: parentGroup.expiresAtMs,
        remainingDays: Math.max(1, Math.ceil((parentGroup.expiresAtMs - nowMs) / DAY_MS)),
        justActivatedFromInvite,
        wasRevokedOrExpired: false,
        storageMode,
      };
    }

    // 3. Check if previously revoked / Master expired
    const revoked = ledger.revokedMembers[cleanEmail];
    return emptyResult(storageMode, Boolean(revoked));
  } catch (err) {
    console.warn("[FamilyPack] resolveEffectiveFamilyMembershipForEmail error:", err);
    return emptyResult();
  }
}

export async function clearFamilyRevocationMarker(params: {
  env: SupabaseActivationEnv;
  email: string;
}): Promise<void> {
  try {
    const cleanEmail = normalizeEmail(params.email);
    if (!cleanEmail) return;
    const { ledger } = await readFamilyLedger(params.env);
    if (ledger.revokedMembers[cleanEmail]) {
      delete ledger.revokedMembers[cleanEmail];
      await writeFamilyLedger(params.env, ledger);
    }
  } catch {
    // ignore cleanup errors
  }
}

export async function getFamilyPackDashboardStatus(params: {
  env: SupabaseActivationEnv;
  email: string;
  uid?: string;
  name?: string;
  nowMs?: number;
  isEmailBlocked?: (email: string) => Promise<boolean>;
}): Promise<FamilyPackStatusPayload> {
  const emptyStatus = (storageMode: "supabase" | "memory" = "memory"): FamilyPackStatusPayload => ({
    role: "none",
    isActive: false,
    masterEmail: "",
    masterName: "",
    activatedAtMs: null,
    expiresAtMs: null,
    remainingDays: 0,
    maxSlots: FAMILY_PACK_MAX_TOTAL_SLOTS,
    usedSlots: 0,
    maxMemberSlots: FAMILY_PACK_MAX_MEMBER_SLOTS,
    replacementsUsed: 0,
    maxReplacementsPerCycle: FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE,
    replacementsRemaining: FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE,
    members: [],
    storageMode,
  });

  try {
    const cleanEmail = normalizeEmail(params.email);
    if (!isValidEmail(cleanEmail)) return emptyStatus();

    const nowMs = params.nowMs ?? Date.now();
    const membership = await resolveEffectiveFamilyMembershipForEmail(params);
    const { ledger, storageMode } = await readFamilyLedger(params.env);

    if (membership.role === "family_master") {
      const group = ledger.groups[cleanEmail];
      if (!group) return emptyStatus(storageMode);
      const members: FamilyMemberSlot[] = group.members.map((m) => ({
        email: m.email,
        name: m.name,
        status: m.status,
        invitedAtMs: m.invitedAtMs,
        activatedAtMs: m.activatedAtMs,
      }));
      const replacementsUsed = Math.min(
        FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE,
        Math.max(0, group.replacementsUsed || 0)
      );
      return {
        role: "family_master",
        isActive: group.expiresAtMs > nowMs,
        masterEmail: group.masterEmail,
        masterName: group.masterName,
        activatedAtMs: group.activatedAtMs,
        expiresAtMs: group.expiresAtMs,
        remainingDays:
          group.expiresAtMs > nowMs
            ? Math.max(1, Math.ceil((group.expiresAtMs - nowMs) / DAY_MS))
            : 0,
        maxSlots: FAMILY_PACK_MAX_TOTAL_SLOTS,
        usedSlots: Math.min(FAMILY_PACK_MAX_TOTAL_SLOTS, 1 + members.length),
        maxMemberSlots: FAMILY_PACK_MAX_MEMBER_SLOTS,
        replacementsUsed,
        maxReplacementsPerCycle: FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE,
        replacementsRemaining: Math.max(
          0,
          FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE - replacementsUsed
        ),
        members,
        storageMode,
      };
    }

    if (membership.role === "family_member" && membership.isActive) {
      return {
        role: "family_member",
        isActive: true,
        masterEmail: membership.masterEmail,
        masterName: membership.masterName,
        activatedAtMs: membership.activatedAtMs,
        expiresAtMs: membership.expiresAtMs,
        remainingDays: membership.remainingDays,
        maxSlots: FAMILY_PACK_MAX_TOTAL_SLOTS,
        usedSlots: 0,
        maxMemberSlots: FAMILY_PACK_MAX_MEMBER_SLOTS,
        replacementsUsed: 0,
        maxReplacementsPerCycle: FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE,
        replacementsRemaining: 0,
        members: [],
        storageMode,
      };
    }

    return emptyStatus(storageMode);
  } catch (err) {
    console.warn("[FamilyPack] getFamilyPackDashboardStatus error:", err);
    return emptyStatus();
  }
}

export async function inviteFamilyMember(params: {
  env: SupabaseActivationEnv;
  masterEmail: string;
  masterUid?: string;
  masterName?: string;
  memberEmail: string;
  nowMs?: number;
  lookupMemberAccount: (email: string) => Promise<{
    registered: boolean;
    blocked: boolean;
    name?: string;
  }>;
  onActivateRegisteredMember: (args: {
    memberEmail: string;
    memberName?: string;
    masterEmail: string;
    masterName: string;
    expiresAtMs: number;
  }) => Promise<void>;
}): Promise<{
  ok: boolean;
  error?: string;
  invitedStatus?: "active" | "pending";
  status?: FamilyPackStatusPayload;
}> {
  try {
    const masterEmail = normalizeEmail(params.masterEmail);
    const memberEmail = normalizeEmail(params.memberEmail);
    const nowMs = params.nowMs ?? Date.now();

    if (!isValidEmail(masterEmail)) {
      return { ok: false, error: "Sesi akun Family Master tidak valid." };
    }
    if (!isValidEmail(memberEmail) || memberEmail.endsWith("@internal.local")) {
      return { ok: false, error: "Format email anggota tidak valid." };
    }
    if (memberEmail === masterEmail) {
      return {
        ok: false,
        error: "Anda sudah tercatat sebagai Family Master. Masukkan email anggota lain.",
      };
    }

    const { ledger } = await readFamilyLedger(params.env);
    const group = ledger.groups[masterEmail];
    if (!group || group.expiresAtMs <= nowMs) {
      return {
        ok: false,
        error: "Paket Family Pack Anda belum aktif atau sudah berakhir.",
      };
    }

    if (group.members.some((m) => m.email === memberEmail)) {
      return {
        ok: false,
        error: "Email tersebut sudah terdaftar di dalam daftar anggota Family Pack Anda.",
      };
    }

    if (group.members.length >= FAMILY_PACK_MAX_MEMBER_SLOTS) {
      return {
        ok: false,
        error: `Slot penuh (${FAMILY_PACK_MAX_TOTAL_SLOTS}/${FAMILY_PACK_MAX_TOTAL_SLOTS} akun termasuk Master). Keluarkan salah satu anggota terlebih dahulu.`,
      };
    }

    // Check if memberEmail is already an active Master or active in another Family Pack
    const targetOwnGroup = ledger.groups[memberEmail];
    if (targetOwnGroup && targetOwnGroup.expiresAtMs > nowMs) {
      return {
        ok: false,
        error: "Email tersebut sedang aktif sebagai Family Master di grup lain.",
      };
    }
    const existingOtherMaster = ledger.memberToMaster[memberEmail];
    if (existingOtherMaster && existingOtherMaster !== masterEmail) {
      const otherGroup = ledger.groups[existingOtherMaster];
      if (otherGroup && otherGroup.expiresAtMs > nowMs) {
        return {
          ok: false,
          error: "Email tersebut sudah bergabung di grup Family Pack lain yang masih aktif.",
        };
      }
      // Clean stale expired group reference
      if (otherGroup) {
        otherGroup.members = otherGroup.members.filter((m) => m.email !== memberEmail);
        otherGroup.updatedAtMs = nowMs;
      }
      delete ledger.memberToMaster[memberEmail];
    }

    const accountInfo: { registered: boolean; blocked: boolean; name?: string } =
      await params
        .lookupMemberAccount(memberEmail)
        .catch(() => ({ registered: false, blocked: false }));

    if (accountInfo.blocked) {
      return {
        ok: false,
        error: "Email tersebut sedang diblokir oleh Administrator sehingga tidak dapat diundang.",
      };
    }

    const invitedStatus: "active" | "pending" = accountInfo.registered ? "active" : "pending";
    const newSlot: FamilyMemberRecord = {
      email: memberEmail,
      name: accountInfo.name?.trim().slice(0, 100) || memberEmail.split("@")[0],
      status: invitedStatus,
      invitedAtMs: nowMs,
      activatedAtMs: invitedStatus === "active" ? nowMs : null,
    };

    group.members.push(newSlot);
    group.updatedAtMs = nowMs;
    ledger.memberToMaster[memberEmail] = masterEmail;
    delete ledger.revokedMembers[memberEmail];

    await writeFamilyLedger(params.env, ledger);

    if (invitedStatus === "active") {
      await params
        .onActivateRegisteredMember({
          memberEmail,
          memberName: newSlot.name,
          masterEmail,
          masterName: group.masterName,
          expiresAtMs: group.expiresAtMs,
        })
        .catch(() => null);
    }

    const status = await getFamilyPackDashboardStatus({
      env: params.env,
      email: masterEmail,
      uid: params.masterUid,
      name: params.masterName,
      nowMs,
    });

    return { ok: true, invitedStatus, status };
  } catch (err) {
    console.warn("[FamilyPack] inviteFamilyMember error:", err);
    return {
      ok: false,
      error: "Terjadi kendala saat mengundang anggota. Silakan coba lagi.",
    };
  }
}

export async function removeFamilyMember(params: {
  env: SupabaseActivationEnv;
  masterEmail: string;
  masterUid?: string;
  masterName?: string;
  memberEmail: string;
  nowMs?: number;
  onMemberRevoked: (memberEmail: string) => Promise<void>;
}): Promise<{
  ok: boolean;
  error?: string;
  status?: FamilyPackStatusPayload;
}> {
  try {
    const masterEmail = normalizeEmail(params.masterEmail);
    const memberEmail = normalizeEmail(params.memberEmail);
    const nowMs = params.nowMs ?? Date.now();

    if (!isValidEmail(masterEmail) || !isValidEmail(memberEmail)) {
      return { ok: false, error: "Data email tidak valid." };
    }

    const { ledger } = await readFamilyLedger(params.env);
    const group = ledger.groups[masterEmail];
    if (!group || group.expiresAtMs <= nowMs) {
      return {
        ok: false,
        error: "Paket Family Pack Anda tidak aktif atau sudah berakhir.",
      };
    }

    const memberIdx = group.members.findIndex((m) => m.email === memberEmail);
    if (memberIdx === -1) {
      return {
        ok: false,
        error: "Email anggota tersebut tidak ditemukan di daftar Family Pack Anda.",
      };
    }

    const usedReplacements = Math.max(0, group.replacementsUsed || 0);
    if (usedReplacements >= FAMILY_PACK_MAX_REPLACEMENTS_PER_CYCLE) {
      return {
        ok: false,
        error:
          "Batas maksimal 2x ganti/keluarkan anggota dalam 1 siklus bulan sudah tercapai. Kuota akan direset otomatis saat Master memperpanjang paket.",
      };
    }

    group.members.splice(memberIdx, 1);
    group.replacementsUsed = usedReplacements + 1;
    group.updatedAtMs = nowMs;

    if (ledger.memberToMaster[memberEmail] === masterEmail) {
      delete ledger.memberToMaster[memberEmail];
    }
    ledger.revokedMembers[memberEmail] = {
      email: memberEmail,
      masterEmail,
      revokedAtMs: nowMs,
    };

    await writeFamilyLedger(params.env, ledger);

    await params.onMemberRevoked(memberEmail).catch(() => null);

    const status = await getFamilyPackDashboardStatus({
      env: params.env,
      email: masterEmail,
      uid: params.masterUid,
      name: params.masterName,
      nowMs,
    });

    return { ok: true, status };
  } catch (err) {
    console.warn("[FamilyPack] removeFamilyMember error:", err);
    return {
      ok: false,
      error: "Terjadi kendala saat mengeluarkan anggota. Silakan coba lagi.",
    };
  }
}

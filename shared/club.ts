import {
  callGroqChatCompletions,
  extractJsonObject,
  resolveGroqApiKey,
  type GroqTutorEnv,
} from "./groqTutor.ts";
import { type AdminEnv } from "./admin.ts";
import { isSafeOutboundWebhookUrl, resolveSupabaseApiKey } from "./mayar.ts";
import { dispatchClubMessageNotificationsNow, type NotificationEnv } from "./notifications.ts";
import { getTutorQuotaStatus } from "./tutorQuota.ts";
import type {
  ClubBlockedPeer,
  ClubBootstrapResponse,
  ClubChannelType,
  ClubDailyTopic,
  ClubDirectThreadSummary,
  ClubMessage,
  ClubOnlineMember,
  ClubSentenceCheckResult,
  ClubTranslationResult,
} from "../src/types.ts";

export interface ClubEnv extends AdminEnv, GroqTutorEnv, NotificationEnv {
  FIREBASE_PROJECT_ID?: string;
  [key: string]: unknown;
}

export interface ClubCallerIdentity {
  uid: string;
  email: string;
  name?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
}

export const CLUB_MAX_MESSAGE_LENGTH = 500;
export const CLUB_PRESENCE_TTL_MS = 90_000;
export const CLUB_DEFAULT_PAGE_SIZE = 25;
export const CLUB_MAX_PAGE_SIZE = 40;
export const CLUB_RATE_LIMIT_MS = 2_500;

const CLUB_MESSAGES_MARKER_EMAIL = "__superlingo_club_messages__@internal.local";
const CLUB_PRESENCE_MARKER_EMAIL = "__superlingo_club_presence__@internal.local";
const CLUB_MODERATION_MARKER_EMAIL = "__superlingo_club_moderation__@internal.local";
const CLUB_KIDS_MODE_MARKER_EMAIL = "__superlingo_club_kids_mode__@internal.local";
const CLUB_AVATAR_MARKER_PREFIX = "__superlingo_avatar__";
const MAX_AVATAR_DATA_URL_LENGTH = 80_000;

const MAX_FALLBACK_GROUP_MESSAGES = 140;
const MAX_FALLBACK_DM_MESSAGES = 160;
const MAX_FALLBACK_REPORTS = 100;
const MAX_TRANSLATION_CACHE = 600;
const MAX_SENTENCE_CHECK_CACHE = 400;

interface ClubBlockRecord {
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
  createdAtMs: number;
}

interface ClubReportRecord {
  id: string;
  reporterUid: string;
  reporterEmail: string;
  targetUid: string;
  targetName: string;
  messageId?: string;
  reason: string;
  details?: string;
  createdAtMs: number;
}

interface ClubFallbackMessagesSnapshot {
  group: ClubMessage[];
  dm: ClubMessage[];
}

interface ClubFallbackModerationSnapshot {
  blocks: ClubBlockRecord[];
  reports: ClubReportRecord[];
}

interface StoredUserAvatar {
  dataUrl: string;
  updatedAtMs: number;
}

const memoryMessages: ClubFallbackMessagesSnapshot = {
  group: [],
  dm: [],
};
const memoryPresence = new Map<string, ClubOnlineMember>();
const memoryModeration: ClubFallbackModerationSnapshot = {
  blocks: [],
  reports: [],
};
const memoryAvatars = new Map<string, StoredUserAvatar>();
const memoryKidsRegistry = new Map<string, boolean>();
let kidsRegistryHydratedFromMarker = false;
const lastSendByUid = new Map<string, { atMs: number; text: string }>();

const sentenceCheckCache = new Map<string, ClubSentenceCheckResult>();
const translationCache = new Map<string, ClubTranslationResult>();

let dedicatedTablesProbeStatus: "unknown" | "available" | "missing" = "unknown";
let dedicatedTablesMissingUntilMs = 0;

const CLUB_LANGUAGE_META: Record<string, { flag: string; name: string; tag: string }> = {
  es: { flag: "🇪🇸", name: "Spanish", tag: "ES" },
  ja: { flag: "🇯🇵", name: "Japanese", tag: "JP" },
  ko: { flag: "🇰🇷", name: "Korean", tag: "KR" },
  fr: { flag: "🇫🇷", name: "French", tag: "FR" },
  de: { flag: "🇩🇪", name: "German", tag: "DE" },
  it: { flag: "🇮🇹", name: "Italian", tag: "IT" },
  zh: { flag: "🇨🇳", name: "Mandarin Chinese", tag: "CN" },
  ar: { flag: "🇸🇦", name: "Arabic", tag: "AR" },
  pt: { flag: "🇧🇷", name: "Portuguese", tag: "PT" },
  ru: { flag: "🇷🇺", name: "Russian", tag: "RU" },
  nl: { flag: "🇳🇱", name: "Dutch", tag: "NL" },
  th: { flag: "🇹🇭", name: "Thai", tag: "TH" },
  vi: { flag: "🇻🇳", name: "Vietnamese", tag: "VI" },
  tr: { flag: "🇹🇷", name: "Turkish", tag: "TR" },
  hi: { flag: "🇮🇳", name: "Hindi", tag: "HI" },
  en: { flag: "🇺🇸", name: "English", tag: "EN" },
  id: { flag: "🇮🇩", name: "Indonesian", tag: "ID" },
  sv: { flag: "🇸🇪", name: "Swedish", tag: "SV" },
  no: { flag: "🇳🇴", name: "Norwegian", tag: "NO" },
  da: { flag: "🇩🇰", name: "Danish", tag: "DA" },
  fi: { flag: "🇫🇮", name: "Finnish", tag: "FI" },
  pl: { flag: "🇵🇱", name: "Polish", tag: "PL" },
  cs: { flag: "🇨🇿", name: "Czech", tag: "CS" },
  el: { flag: "🇬🇷", name: "Greek", tag: "EL" },
  he: { flag: "🇮🇱", name: "Hebrew", tag: "HE" },
  uk: { flag: "🇺🇦", name: "Ukrainian", tag: "UK" },
  ro: { flag: "🇷🇴", name: "Romanian", tag: "RO" },
  hu: { flag: "🇭🇺", name: "Hungarian", tag: "HU" },
  ms: { flag: "🇲🇾", name: "Malay", tag: "MS" },
  tl: { flag: "🇵🇭", name: "Tagalog", tag: "TL" },
  sw: { flag: "🇰🇪", name: "Swahili", tag: "SW" },
  bn: { flag: "🇧🇩", name: "Bengali", tag: "BN" },
  ta: { flag: "🇮🇳", name: "Tamil", tag: "TA" },
  ur: { flag: "🇵🇰", name: "Urdu", tag: "UR" },
  fa: { flag: "🇮🇷", name: "Persian", tag: "FA" },
  ca: { flag: "🇪🇸", name: "Catalan", tag: "CA" },
  hr: { flag: "🇭🇷", name: "Croatian", tag: "HR" },
  sk: { flag: "🇸🇰", name: "Slovak", tag: "SK" },
  bg: { flag: "🇧🇬", name: "Bulgarian", tag: "BG" },
  sr: { flag: "🇷🇸", name: "Serbian", tag: "SR" },
  lt: { flag: "🇱🇹", name: "Lithuanian", tag: "LT" },
  lv: { flag: "🇱🇻", name: "Latvian", tag: "LV" },
  et: { flag: "🇪🇪", name: "Estonian", tag: "ET" },
  is: { flag: "🇮🇸", name: "Icelandic", tag: "IS" },
};

const DAILY_TOPICS: Array<Omit<ClubDailyTopic, "dateKey">> = [
  {
    titleId: "Perkenalan & Target Bahasa Minggu Ini",
    promptId: "Sapa member lain dan ceritakan 1 kalimat target bahasa yang ingin kamu kuasai minggu ini!",
    sampleTarget: "Hi everyone! This week I want to practice ordering food naturally.",
    sampleLangCode: "en",
  },
  {
    titleId: "Minuman atau Makanan Favoritmu Hari Ini",
    promptId: "Ceritakan kopi, teh, atau makanan yang paling sering kamu pesan dalam bahasa targetmu.",
    sampleTarget: "私は毎日ブラックコーヒーを飲みます。あなたは？",
    sampleLangCode: "ja",
  },
  {
    titleId: "Rekomendasi Film, Musik, atau Drama",
    promptId: "Bagikan 1 judul tontonan atau lagu favorit yang membantu kamu belajar bahasa baru!",
    sampleTarget: "요즘 한국 드라마를 보면서 단어를 외우고 있어요!",
    sampleLangCode: "ko",
  },
  {
    titleId: "Cerita Singkat Aktivitas Akhir Pekan",
    promptId: "Tulis 1-2 kalimat santai tentang rencana atau kegiatanmu di akhir pekan dalam bahasa pilihanmu.",
    sampleTarget: "Ce week-end, je vais lire un livre au café avec des amis.",
    sampleLangCode: "fr",
  },
  {
    titleId: "Kota atau Negara Impian untuk Traveling",
    promptId: "Jika bisa liburan besok, ke mana kamu ingin pergi dan apa kalimat pertama yang ingin kamu ucapkan?",
    sampleTarget: "¡Hola! Me gustaría viajar a Madrid y probar tapas locales.",
    sampleLangCode: "es",
  },
  {
    titleId: "Ungkapan Sapaan Favorit di Bahasa Target",
    promptId: "Bagikan satu sapaan gaul atau sopan yang baru kamu pelajari agar member lain ikut tahu!",
    sampleTarget: "最近怎么样？今天一起加油练习吧！",
    sampleLangCode: "zh",
  },
  {
    titleId: "Tanya Jawab Santai & Koreksi Bersama",
    promptId: "Coba tulis kalimat pendek dalam bahasa targetmu — member lain & AI siap bantu menyempurnakannya!",
    sampleTarget: "Guten Tag! Wie läuft dein Sprachtraining heute?",
    sampleLangCode: "de",
  },
];

export function getClubLanguageInfo(rawCode?: string): {
  code: string;
  flag: string;
  name: string;
  tag: string;
} {
  const code = (rawCode || "en").trim().toLowerCase().slice(0, 8);
  const found = CLUB_LANGUAGE_META[code];
  if (found) {
    return { code, ...found };
  }
  return {
    code: code || "en",
    flag: "🌐",
    name: code.toUpperCase() || "English",
    tag: (code || "EN").toUpperCase().slice(0, 3),
  };
}

export function getDailyClubTopic(nowMs = Date.now()): ClubDailyTopic {
  // Rotate daily at midnight Asia/Jakarta (UTC+7)
  const jakartaDate = new Date(nowMs + 7 * 60 * 60 * 1000);
  const dateKey = jakartaDate.toISOString().slice(0, 10);
  const dayNumber = Math.floor(jakartaDate.getTime() / (24 * 60 * 60 * 1000));
  const picked = DAILY_TOPICS[((dayNumber % DAILY_TOPICS.length) + DAILY_TOPICS.length) % DAILY_TOPICS.length];
  return {
    dateKey,
    ...picked,
  };
}

export function buildDmRoomId(uidA: string, uidB: string): string {
  const cleanA = uidA.trim();
  const cleanB = uidB.trim();
  return cleanA < cleanB ? `${cleanA}__${cleanB}` : `${cleanB}__${cleanA}`;
}

export function sanitizeClubText(raw: unknown, maxLen = CLUB_MAX_MESSAGE_LENGTH): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeClubDisplayName(rawName?: unknown, email?: string): string {
  if (typeof rawName === "string") {
    const cleaned = rawName
      .replace(/[\r\n\t<>`{}[\]@]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 48);
    if (cleaned.length >= 2 && cleaned.toLowerCase() !== "akun") {
      return cleaned;
    }
  }
  if (email && email.includes("@")) {
    return email.split("@")[0].slice(0, 32) || "Member";
  }
  return "Member";
}

const DEFAULT_CLUB_ADMIN_EMAILS = ["bca.ccpl@gmail.com"];

function isClubAdminEmail(rawEmail: unknown, env?: ClubEnv): boolean {
  try {
    if (typeof rawEmail !== "string") return false;
    const normalized = rawEmail.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) return false;

    const allowList = new Set<string>(DEFAULT_CLUB_ADMIN_EMAILS);
    const envCandidates = [
      env?.ADMIN_EMAIL,
      env?.SUPERLINGO_ADMIN_EMAIL,
      env?.CLUB_ADMIN_EMAILS,
    ];
    for (const candidate of envCandidates) {
      if (typeof candidate === "string" && candidate.trim()) {
        for (const item of candidate.split(",")) {
          const clean = item.trim().toLowerCase();
          if (clean) allowList.add(clean);
        }
      }
    }
    return allowList.has(normalized);
  } catch {
    return false;
  }
}

export function extractMentions(content: string): string[] {
  const found = new Set<string>();
  const regex = /(?:^|\s)@([A-Za-z0-9_À-ž.-]{2,32})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match[1]) {
      found.add(match[1]);
    }
    if (found.size >= 8) break;
  }
  return Array.from(found);
}

function getSupabaseConfig(env: ClubEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  usersTable: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  const usersTable = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test((env.SUPABASE_USERS_TABLE || "").trim())
    ? (env.SUPABASE_USERS_TABLE || "").trim()
    : "users";
  const emailCol = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test((env.SUPABASE_EMAIL_COLUMN || "").trim())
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

function isMissingTableResponse(status: number, bodyText: string): boolean {
  const lower = bodyText.toLowerCase();
  return (
    status === 404 ||
    bodyText.includes("PGRST205") ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  );
}

function shouldTryDedicatedTables(sb: ReturnType<typeof getSupabaseConfig>): boolean {
  if (!sb.configured) return false;
  if (dedicatedTablesProbeStatus === "missing" && Date.now() < dedicatedTablesMissingUntilMs) {
    return false;
  }
  return true;
}

function markDedicatedTablesMissing(): void {
  dedicatedTablesProbeStatus = "missing";
  dedicatedTablesMissingUntilMs = Date.now() + 5 * 60 * 1000;
}

async function readInternalMarkerJson<T>(
  sb: ReturnType<typeof getSupabaseConfig>,
  markerEmail: string
): Promise<{ found: boolean; data: T | null; storageMode: "supabase" | "memory" }> {
  if (!sb.configured) {
    return { found: false, data: null, storageMode: "memory" };
  }
  try {
    const url = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=eq.${encodeURIComponent(
      markerEmail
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
      return { found: false, data: null, storageMode: "memory" };
    }
    const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || !rows[0]) {
      return { found: false, data: null, storageMode: "supabase" };
    }
    for (const candidate of [rows[0].plan_name, rows[0].name]) {
      if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
        try {
          return {
            found: true,
            data: JSON.parse(candidate) as T,
            storageMode: "supabase",
          };
        } catch {
          // try next column
        }
      }
    }
    return { found: true, data: null, storageMode: "supabase" };
  } catch {
    return { found: false, data: null, storageMode: "memory" };
  }
}

async function writeInternalMarkerJson(
  sb: ReturnType<typeof getSupabaseConfig>,
  markerEmail: string,
  payload: unknown
): Promise<"supabase" | "memory"> {
  if (!sb.configured) return "memory";
  const encoded = JSON.stringify(payload);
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
    let cur = { ...body };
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
      markerEmail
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
        [sb.emailCol]: markerEmail,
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

function isValidAvatarUid(uid: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(uid);
}

function toAvatarMarkerEmail(uid: string): string {
  return `${CLUB_AVATAR_MARKER_PREFIX}${uid}@internal.local`;
}

function extractUidFromAvatarMarkerEmail(rawEmail: unknown): string | null {
  if (typeof rawEmail !== "string") return null;
  const clean = rawEmail.trim();
  if (!clean.startsWith(CLUB_AVATAR_MARKER_PREFIX) || !clean.endsWith("@internal.local")) {
    return null;
  }
  const uid = clean.slice(CLUB_AVATAR_MARKER_PREFIX.length, -"@internal.local".length);
  return isValidAvatarUid(uid) ? uid : null;
}

export function sanitizeAvatarDataUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length > MAX_AVATAR_DATA_URL_LENGTH) {
    return null;
  }
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

async function upsertAvatarInStore(params: {
  env: ClubEnv;
  uid: string;
  dataUrl: string;
}): Promise<{ updatedAtMs: number; storageMode: "supabase" | "memory" }> {
  const cleanUid = params.uid.trim();
  const nowMs = Date.now();
  memoryAvatars.set(cleanUid, { dataUrl: params.dataUrl, updatedAtMs: nowMs });

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured || !isValidAvatarUid(cleanUid)) {
    return { updatedAtMs: nowMs, storageMode: "memory" };
  }

  const storageMode = await writeInternalMarkerJson(sb, toAvatarMarkerEmail(cleanUid), {
    uid: cleanUid,
    dataUrl: params.dataUrl,
    updatedAtMs: nowMs,
  });
  return { updatedAtMs: nowMs, storageMode };
}

async function loadAvatarsMapFromStore(params: {
  env: ClubEnv;
  uids: string[];
}): Promise<Record<string, StoredUserAvatar>> {
  const uniqueUids = Array.from(
    new Set(
      params.uids
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => isValidAvatarUid(u))
    )
  ).slice(0, 100);

  const out: Record<string, StoredUserAvatar> = {};
  for (const uid of uniqueUids) {
    const mem = memoryAvatars.get(uid);
    if (mem) {
      out[uid] = { ...mem };
    }
  }

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured || uniqueUids.length === 0) {
    return out;
  }

  try {
    const markerEmails = uniqueUids.map((uid) => `"${toAvatarMarkerEmail(uid)}"`).join(",");
    const url = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=in.(${encodeURIComponent(
      markerEmails
    )})&select=${sb.emailCol},plan_name,name`;
    const res = await fetchWithTimeout(url, {
      method: "GET",
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      },
    });
    if (res.ok) {
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const uid = extractUidFromAvatarMarkerEmail(row[sb.emailCol]);
          if (!uid) continue;
          for (const candidate of [row.plan_name, row.name]) {
            if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
              try {
                const parsed = JSON.parse(candidate) as {
                  dataUrl?: unknown;
                  updatedAtMs?: unknown;
                };
                const safeDataUrl = sanitizeAvatarDataUrl(parsed.dataUrl);
                if (safeDataUrl !== null) {
                  const updatedAtMs =
                    typeof parsed.updatedAtMs === "number" && parsed.updatedAtMs > 0
                      ? parsed.updatedAtMs
                      : Date.now();
                  const existing = out[uid];
                  if (!existing || updatedAtMs >= existing.updatedAtMs) {
                    const entry = { dataUrl: safeDataUrl, updatedAtMs };
                    out[uid] = entry;
                    memoryAvatars.set(uid, entry);
                  }
                }
                break;
              } catch {
                // try next candidate
              }
            }
          }
        }
      }
    }
  } catch {
    // keep memory entries
  }

  return out;
}

async function loadAvatarVersionsFromStore(params: {
  env: ClubEnv;
  uids: string[];
}): Promise<Record<string, number>> {
  const uniqueUids = Array.from(
    new Set(
      params.uids
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => isValidAvatarUid(u))
    )
  ).slice(0, 100);

  const versions: Record<string, number> = {};
  for (const uid of uniqueUids) {
    const mem = memoryAvatars.get(uid);
    if (mem && mem.dataUrl) {
      versions[uid] = mem.updatedAtMs;
    }
  }

  const sb = getSupabaseConfig(params.env);
  if (!sb.configured || uniqueUids.length === 0) {
    return versions;
  }

  try {
    const markerEmails = uniqueUids.map((uid) => `"${toAvatarMarkerEmail(uid)}"`).join(",");
    const url = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=in.(${encodeURIComponent(
      markerEmails
    )})&select=${sb.emailCol},updated_at`;
    const res = await fetchWithTimeout(url, {
      method: "GET",
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      },
    });
    if (res.ok) {
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const uid = extractUidFromAvatarMarkerEmail(row[sb.emailCol]);
          if (!uid) continue;
          const parsedMs =
            typeof row.updated_at === "string" ? Date.parse(row.updated_at) || 0 : 0;
          if (parsedMs > (versions[uid] || 0)) {
            versions[uid] = parsedMs;
          }
        }
      }
    }
  } catch {
    // ignore transient query errors
  }

  return versions;
}

export async function verifyClubMemberAccess(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
}): Promise<
  | { ok: true; uid: string; email: string; displayName: string }
  | { ok: false; status: number; blocked?: boolean; premiumRequired?: boolean; error: string }
> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      ok: false,
      status: 401,
      error: "Silakan masuk ke akun Anda terlebih dahulu untuk mengakses Superlingo Club.",
    };
  }

  const quota = await getTutorQuotaStatus({
    env: params.env,
    email: params.caller.email,
    uid: params.caller.uid,
    idToken: params.caller.idToken,
    projectId: params.caller.projectId,
    databaseId: params.caller.databaseId,
  });

  if (quota.blocked) {
    return {
      ok: false,
      status: 403,
      blocked: true,
      error: "Akun Anda telah diblokir oleh Administrator.",
    };
  }

  if (!quota.isPremium) {
    return {
      ok: false,
      status: 403,
      premiumRequired: true,
      error: "Superlingo Club khusus untuk member Premium aktif.",
    };
  }

  return {
    ok: true,
    uid: params.caller.uid.trim(),
    email: params.caller.email.trim().toLowerCase(),
    displayName: sanitizeClubDisplayName(params.caller.name, params.caller.email),
  };
}

async function loadKidsModeRegistry(env: ClubEnv): Promise<Map<string, boolean>> {
  try {
    const sb = getSupabaseConfig(env);
    if (sb.configured && !kidsRegistryHydratedFromMarker) {
      kidsRegistryHydratedFromMarker = true;
      const stored = await readInternalMarkerJson<{ flags?: Record<string, boolean> }>(
        sb,
        CLUB_KIDS_MODE_MARKER_EMAIL
      );
      if (stored.data?.flags && typeof stored.data.flags === "object") {
        for (const [uid, val] of Object.entries(stored.data.flags)) {
          if (uid && typeof val === "boolean" && !memoryKidsRegistry.has(uid)) {
            memoryKidsRegistry.set(uid, val);
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return memoryKidsRegistry;
}

async function syncCallerKidsModeStatus(
  env: ClubEnv,
  uid: string,
  explicitIsKids?: boolean
): Promise<boolean> {
  const registry = await loadKidsModeRegistry(env);
  if (typeof explicitIsKids === "boolean") {
    const prev = registry.get(uid);
    registry.set(uid, explicitIsKids);
    if (prev !== explicitIsKids) {
      try {
        const sb = getSupabaseConfig(env);
        if (sb.configured) {
          const flagsObj: Record<string, boolean> = {};
          for (const [k, v] of Array.from(registry.entries()).slice(-300)) {
            flagsObj[k] = Boolean(v);
          }
          await writeInternalMarkerJson(sb, CLUB_KIDS_MODE_MARKER_EMAIL, {
            flags: flagsObj,
            updatedAtMs: Date.now(),
          });
        }
      } catch {
        // ignore marker write errors
      }
    }
    return explicitIsKids;
  }
  return Boolean(registry.get(uid) ?? memoryPresence.get(uid)?.isKidsMode ?? false);
}

function pruneOnlineMembersMap(
  entries: ClubOnlineMember[],
  nowMs: number,
  selfUid?: string
): ClubOnlineMember[] {
  const cutoff = nowMs - CLUB_PRESENCE_TTL_MS;
  const deduped = new Map<string, ClubOnlineMember>();
  for (const member of entries) {
    if (!member || !member.uid || member.lastSeenAtMs < cutoff) continue;
    const prev = deduped.get(member.uid);
    if (!prev || member.lastSeenAtMs >= prev.lastSeenAtMs) {
      deduped.set(member.uid, {
        ...member,
        isSelf: selfUid ? member.uid === selfUid : false,
      });
    }
  }
  return Array.from(deduped.values()).sort((a, b) => {
    if (a.isSelf && !b.isSelf) return -1;
    if (!a.isSelf && b.isSelf) return 1;
    return b.lastSeenAtMs - a.lastSeenAtMs;
  });
}

async function upsertAndListPresence(params: {
  env: ClubEnv;
  member?: Omit<ClubOnlineMember, "isSelf">;
  selfUid?: string;
}): Promise<{ members: ClubOnlineMember[]; storageMode: "supabase" | "memory" }> {
  const nowMs = Date.now();
  const sb = getSupabaseConfig(params.env);

  if (params.member) {
    memoryPresence.set(params.member.uid, { ...params.member, lastSeenAtMs: nowMs });
  }
  for (const [k, v] of memoryPresence.entries()) {
    if (v.lastSeenAtMs < nowMs - CLUB_PRESENCE_TTL_MS) {
      memoryPresence.delete(k);
    }
  }

  if (shouldTryDedicatedTables(sb)) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      };
      if (params.member) {
        const presenceRow: Record<string, unknown> = {
          uid: params.member.uid,
          email: params.member.email,
          display_name: params.member.displayName,
          lang_code: params.member.langCode,
          is_premium: true,
          is_kids_mode: Boolean(params.member.isKidsMode),
          active_channel_type: params.member.activeChannelType || "group",
          active_peer_uid: params.member.activePeerUid || null,
          last_seen_at_ms: nowMs,
          updated_at: new Date(nowMs).toISOString(),
        };
        let upRes = await fetchWithTimeout(
          `${sb.baseUrl}/rest/v1/club_presence?on_conflict=uid`,
          {
            method: "POST",
            headers,
            body: JSON.stringify(presenceRow),
          }
        );
        if (!upRes.ok) {
          const errText = await upRes.text().catch(() => "");
          if (isMissingTableResponse(upRes.status, errText)) {
            markDedicatedTablesMissing();
          } else if (
            upRes.status === 400 &&
            (errText.includes("active_channel_type") ||
              errText.includes("active_peer_uid") ||
              errText.includes("is_kids_mode"))
          ) {
            delete presenceRow.active_channel_type;
            delete presenceRow.active_peer_uid;
            delete presenceRow.is_kids_mode;
            upRes = await fetchWithTimeout(
              `${sb.baseUrl}/rest/v1/club_presence?on_conflict=uid`,
              {
                method: "POST",
                headers,
                body: JSON.stringify(presenceRow),
              }
            );
          }
        }
      }

      if (dedicatedTablesProbeStatus !== "missing") {
        const cutoff = nowMs - CLUB_PRESENCE_TTL_MS;
        const listRes = await fetchWithTimeout(
          `${sb.baseUrl}/rest/v1/club_presence?last_seen_at_ms=gte.${cutoff}&order=last_seen_at_ms.desc&limit=100`,
          {
            method: "GET",
            headers: {
              apikey: sb.serviceKey,
              Authorization: `Bearer ${sb.serviceKey}`,
              Accept: "application/json",
            },
          }
        );
        if (listRes.ok) {
          dedicatedTablesProbeStatus = "available";
          const rows = (await listRes.json().catch(() => [])) as Array<Record<string, unknown>>;
          const mapped: ClubOnlineMember[] = rows
            .filter((r) => typeof r.uid === "string" && r.uid)
            .map((r) => {
              const lang = getClubLanguageInfo(String(r.lang_code || "en"));
              const uid = String(r.uid);
              const memFallback = memoryPresence.get(uid);
              const activeChannelType: ClubChannelType | undefined =
                r.active_channel_type === "dm" || r.active_channel_type === "group"
                  ? r.active_channel_type
                  : memFallback?.activeChannelType;
              const activePeerUid =
                typeof r.active_peer_uid === "string" && r.active_peer_uid
                  ? r.active_peer_uid
                  : memFallback?.activePeerUid;
              return {
                uid,
                email: String(r.email || ""),
                displayName: sanitizeClubDisplayName(r.display_name, String(r.email || "")),
                langCode: lang.code,
                langFlag: lang.flag,
                langName: lang.name,
                isPremium: true,
                isAdmin: isClubAdminEmail(r.email, params.env),
                isKidsMode:
                  typeof r.is_kids_mode === "boolean"
                    ? r.is_kids_mode
                    : Boolean(memFallback?.isKidsMode ?? memoryKidsRegistry.get(uid) ?? false),
                lastSeenAtMs: Number(r.last_seen_at_ms) || nowMs,
                activeChannelType,
                activePeerUid,
              };
            });
          return {
            members: pruneOnlineMembersMap(mapped, nowMs, params.selfUid),
            storageMode: "supabase",
          };
        } else {
          const errText = await listRes.text().catch(() => "");
          if (isMissingTableResponse(listRes.status, errText)) {
            markDedicatedTablesMissing();
          }
        }
      }
    } catch {
      // fall through cleanly to internal marker fallback
    }
  }

  if (sb.configured) {
    const stored = await readInternalMarkerJson<{ members?: ClubOnlineMember[] }>(
      sb,
      CLUB_PRESENCE_MARKER_EMAIL
    );
    const mergedMap = new Map<string, ClubOnlineMember>();
    for (const item of stored.data?.members || []) {
      if (item?.uid && item.lastSeenAtMs >= nowMs - CLUB_PRESENCE_TTL_MS) {
        mergedMap.set(item.uid, item);
      }
    }
    for (const [uid, item] of memoryPresence.entries()) {
      const existing = mergedMap.get(uid);
      if (!existing || item.lastSeenAtMs >= existing.lastSeenAtMs) {
        mergedMap.set(uid, item);
      }
    }
    const activeList = pruneOnlineMembersMap(Array.from(mergedMap.values()), nowMs, params.selfUid);
    if (params.member) {
      const persistedMode = await writeInternalMarkerJson(sb, CLUB_PRESENCE_MARKER_EMAIL, {
        members: activeList.map(({ isSelf: _ignored, ...rest }) => rest).slice(0, 120),
        updatedAtMs: nowMs,
      });
      return { members: activeList, storageMode: persistedMode };
    }
    return { members: activeList, storageMode: stored.storageMode };
  }

  return {
    members: pruneOnlineMembersMap(Array.from(memoryPresence.values()), nowMs, params.selfUid),
    storageMode: "memory",
  };
}

async function loadModerationSnapshot(
  env: ClubEnv
): Promise<{ snapshot: ClubFallbackModerationSnapshot; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(env);
  if (shouldTryDedicatedTables(sb)) {
    try {
      const res = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/club_moderation?order=created_at_ms.desc&limit=400`,
        {
          method: "GET",
          headers: {
            apikey: sb.serviceKey,
            Authorization: `Bearer ${sb.serviceKey}`,
            Accept: "application/json",
          },
        }
      );
      if (res.ok) {
        dedicatedTablesProbeStatus = "available";
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        const blocks: ClubBlockRecord[] = [];
        const reports: ClubReportRecord[] = [];
        for (const r of rows) {
          if (r.kind === "block" && typeof r.actor_uid === "string" && typeof r.target_uid === "string") {
            blocks.push({
              blockerUid: r.actor_uid,
              blockedUid: r.target_uid,
              blockedName: String(r.target_name || "Member"),
              createdAtMs: Number(r.created_at_ms) || Date.now(),
            });
          } else if (r.kind === "report" && typeof r.actor_uid === "string" && typeof r.target_uid === "string") {
            reports.push({
              id: String(r.id || `rep-${Date.now()}`),
              reporterUid: r.actor_uid,
              reporterEmail: "",
              targetUid: r.target_uid,
              targetName: String(r.target_name || "Member"),
              messageId: typeof r.message_id === "string" ? r.message_id : undefined,
              reason: String(r.reason || "spam"),
              createdAtMs: Number(r.created_at_ms) || Date.now(),
            });
          }
        }
        return { snapshot: { blocks, reports }, storageMode: "supabase" };
      } else {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) {
          markDedicatedTablesMissing();
        }
      }
    } catch {
      // fallback below
    }
  }

  if (sb.configured) {
    const stored = await readInternalMarkerJson<Partial<ClubFallbackModerationSnapshot>>(
      sb,
      CLUB_MODERATION_MARKER_EMAIL
    );
    if (stored.data) {
      memoryModeration.blocks = Array.isArray(stored.data.blocks)
        ? stored.data.blocks
        : memoryModeration.blocks;
      memoryModeration.reports = Array.isArray(stored.data.reports)
        ? stored.data.reports
        : memoryModeration.reports;
    }
    return {
      snapshot: {
        blocks: [...memoryModeration.blocks],
        reports: [...memoryModeration.reports],
      },
      storageMode: stored.storageMode,
    };
  }

  return {
    snapshot: {
      blocks: [...memoryModeration.blocks],
      reports: [...memoryModeration.reports],
    },
    storageMode: "memory",
  };
}

function getMutualBlockedSet(blocks: ClubBlockRecord[], viewerUid: string): Set<string> {
  const blocked = new Set<string>();
  for (const b of blocks) {
    if (b.blockerUid === viewerUid) {
      blocked.add(b.blockedUid);
    } else if (b.blockedUid === viewerUid) {
      blocked.add(b.blockerUid);
    }
  }
  return blocked;
}

function getViewerBlockedPeers(blocks: ClubBlockRecord[], viewerUid: string): ClubBlockedPeer[] {
  const out: ClubBlockedPeer[] = [];
  const seen = new Set<string>();
  for (const b of blocks) {
    if (b.blockerUid === viewerUid && !seen.has(b.blockedUid)) {
      seen.add(b.blockedUid);
      out.push({
        uid: b.blockedUid,
        name: b.blockedName || "Member",
        blockedAtMs: b.createdAtMs,
      });
    }
  }
  return out;
}

function mapSupabaseMessageRow(
  r: Record<string, unknown>,
  env?: ClubEnv
): ClubMessage | null {
  const id = typeof r.id === "string" || typeof r.id === "number" ? String(r.id) : "";
  const content = typeof r.content === "string" ? r.content : "";
  const senderUid = typeof r.sender_uid === "string" ? r.sender_uid : "";
  if (!id || !content || !senderUid) return null;
  const createdAtMs =
    typeof r.created_at_ms === "number"
      ? r.created_at_ms
      : Date.parse(String(r.created_at || "")) || Date.now();
  const senderIsAdmin =
    Boolean(r.sender_is_admin) || isClubAdminEmail(r.sender_email, env);
  return {
    id,
    channelType: r.channel_type === "dm" ? "dm" : "group",
    roomId: typeof r.room_id === "string" && r.room_id ? r.room_id : "global",
    senderUid,
    senderName: sanitizeClubDisplayName(r.sender_name, String(r.sender_email || "")),
    senderIsAdmin,
    senderLangCode: getClubLanguageInfo(String(r.lang_code || "en")).code,
    isPremium: true,
    content,
    mentions: Array.isArray(r.mentions)
      ? r.mentions.filter((m): m is string => typeof m === "string")
      : extractMentions(content),
    recipientUid: typeof r.recipient_uid === "string" ? r.recipient_uid : undefined,
    recipientName: typeof r.recipient_name === "string" ? r.recipient_name : undefined,
    createdAtMs,
    createdAtIso: new Date(createdAtMs).toISOString(),
  };
}

async function loadMessagesFromStore(params: {
  env: ClubEnv;
  channelType: ClubChannelType;
  roomId: string;
  beforeMs?: number;
  afterMs?: number;
  limit: number;
}): Promise<{ messages: ClubMessage[]; hasMore: boolean; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(params.env);
  const safeLimit = Math.max(1, Math.min(CLUB_MAX_PAGE_SIZE, params.limit));

  if (shouldTryDedicatedTables(sb)) {
    try {
      const filters = [
        `channel_type=eq.${encodeURIComponent(params.channelType)}`,
        `room_id=eq.${encodeURIComponent(params.roomId)}`,
      ];
      if (typeof params.beforeMs === "number" && params.beforeMs > 0) {
        filters.push(`created_at_ms=lt.${Math.floor(params.beforeMs)}`);
      }
      if (typeof params.afterMs === "number" && params.afterMs > 0) {
        filters.push(`created_at_ms=gt.${Math.floor(params.afterMs)}`);
      }
      const queryUrl = `${sb.baseUrl}/rest/v1/club_messages?${filters.join(
        "&"
      )}&order=created_at_ms.desc&limit=${safeLimit + 1}`;
      const res = await fetchWithTimeout(queryUrl, {
        method: "GET",
        headers: {
          apikey: sb.serviceKey,
          Authorization: `Bearer ${sb.serviceKey}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        dedicatedTablesProbeStatus = "available";
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        const parsed = rows
          .map((r) => mapSupabaseMessageRow(r, params.env))
          .filter((m): m is ClubMessage => Boolean(m));
        const hasMore = parsed.length > safeLimit;
        const sliced = parsed.slice(0, safeLimit).reverse();
        return { messages: sliced, hasMore, storageMode: "supabase" };
      } else {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) {
          markDedicatedTablesMissing();
        }
      }
    } catch {
      // fall through cleanly
    }
  }

  if (sb.configured) {
    const stored = await readInternalMarkerJson<Partial<ClubFallbackMessagesSnapshot>>(
      sb,
      CLUB_MESSAGES_MARKER_EMAIL
    );
    if (stored.data) {
      if (Array.isArray(stored.data.group)) memoryMessages.group = stored.data.group;
      if (Array.isArray(stored.data.dm)) memoryMessages.dm = stored.data.dm;
    }
  }

  const bucket = params.channelType === "dm" ? memoryMessages.dm : memoryMessages.group;
  let filtered = bucket.filter(
    (m) => m.channelType === params.channelType && m.roomId === params.roomId
  );
  if (typeof params.beforeMs === "number" && params.beforeMs > 0) {
    filtered = filtered.filter((m) => m.createdAtMs < params.beforeMs!);
  }
  if (typeof params.afterMs === "number" && params.afterMs > 0) {
    filtered = filtered.filter((m) => m.createdAtMs > params.afterMs!);
  }
  filtered.sort((a, b) => a.createdAtMs - b.createdAtMs);
  const hasMore = filtered.length > safeLimit;
  const sliced = filtered.slice(Math.max(0, filtered.length - safeLimit)).map((m) => ({
    ...m,
    senderIsAdmin: Boolean(m.senderIsAdmin || isClubAdminEmail(m.senderEmail, params.env)),
  }));
  return {
    messages: sliced,
    hasMore,
    storageMode: sb.configured ? "supabase" : "memory",
  };
}

async function listUserDmThreads(params: {
  env: ClubEnv;
  viewerUid: string;
  blockedSet: Set<string>;
  onlineMembers: ClubOnlineMember[];
  kidsRegistry?: Map<string, boolean>;
  callerIsKidsMode?: boolean;
}): Promise<ClubDirectThreadSummary[]> {
  const sb = getSupabaseConfig(params.env);
  let dmMessages: ClubMessage[] = [];

  if (shouldTryDedicatedTables(sb)) {
    try {
      const url = `${sb.baseUrl}/rest/v1/club_messages?channel_type=eq.dm&or=(sender_uid.eq.${encodeURIComponent(
        params.viewerUid
      )},recipient_uid.eq.${encodeURIComponent(
        params.viewerUid
      )})&order=created_at_ms.desc&limit=120`;
      const res = await fetchWithTimeout(url, {
        method: "GET",
        headers: {
          apikey: sb.serviceKey,
          Authorization: `Bearer ${sb.serviceKey}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        dedicatedTablesProbeStatus = "available";
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        dmMessages = rows
          .map((r) => mapSupabaseMessageRow(r, params.env))
          .filter((m): m is ClubMessage => Boolean(m));
      } else {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) {
          markDedicatedTablesMissing();
        }
      }
    } catch {
      // fallback below
    }
  }

  if (dmMessages.length === 0) {
    if (sb.configured && memoryMessages.dm.length === 0) {
      const stored = await readInternalMarkerJson<Partial<ClubFallbackMessagesSnapshot>>(
        sb,
        CLUB_MESSAGES_MARKER_EMAIL
      );
      if (stored.data?.dm && Array.isArray(stored.data.dm)) {
        memoryMessages.dm = stored.data.dm;
      }
    }
    dmMessages = memoryMessages.dm.filter(
      (m) => m.senderUid === params.viewerUid || m.recipientUid === params.viewerUid
    );
  }

  const onlineMap = new Map(params.onlineMembers.map((m) => [m.uid, m]));
  const threadsMap = new Map<string, ClubDirectThreadSummary>();

  for (const msg of dmMessages) {
    const peerUid = msg.senderUid === params.viewerUid ? msg.recipientUid || "" : msg.senderUid;
    if (!peerUid || peerUid === params.viewerUid || params.blockedSet.has(peerUid)) {
      continue;
    }
    const onlinePeer = onlineMap.get(peerUid);
    const knownPeerKids =
      onlinePeer?.isKidsMode ??
      params.kidsRegistry?.get(peerUid) ??
      memoryKidsRegistry.get(peerUid);
    if (
      typeof params.callerIsKidsMode === "boolean" &&
      Boolean(knownPeerKids) !== params.callerIsKidsMode
    ) {
      continue;
    }
    const peerName =
      msg.senderUid === params.viewerUid
        ? msg.recipientName || onlinePeer?.displayName || "Member"
        : msg.senderName || onlinePeer?.displayName || "Member";
    const peerLangCode =
      onlinePeer?.langCode ||
      (msg.senderUid === params.viewerUid ? "en" : msg.senderLangCode);
    const prev = threadsMap.get(msg.roomId);
    if (!prev || msg.createdAtMs >= prev.lastMessageAtMs) {
      threadsMap.set(msg.roomId, {
        roomId: msg.roomId,
        peerUid,
        peerName,
        peerLangCode,
        lastMessage: msg.content,
        lastMessageAtMs: msg.createdAtMs,
        isPeerOnline: Boolean(onlinePeer),
        isPeerKidsMode: Boolean(knownPeerKids),
      });
    }
  }

  return Array.from(threadsMap.values()).sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
}

export async function getClubSummary(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  isKidsMode?: boolean;
}): Promise<{
  ok: boolean;
  premiumRequired: boolean;
  onlineCount: number;
  dailyTopic: ClubDailyTopic;
}> {
  const dailyTopic = getDailyClubTopic();
  const access = await verifyClubMemberAccess(params);
  if (!access.ok) {
    return {
      ok: true,
      premiumRequired: true,
      onlineCount: 0,
      dailyTopic,
    };
  }
  const [presence, kidsRegistry] = await Promise.all([
    upsertAndListPresence({
      env: params.env,
      selfUid: access.uid,
    }),
    loadKidsModeRegistry(params.env),
  ]);
  const callerIsKids = Boolean(params.isKidsMode);
  const matchingOnlineCount = presence.members.filter((m) => {
    if (m.uid === access.uid) return true;
    const peerIsKids = Boolean(m.isKidsMode ?? kidsRegistry.get(m.uid) ?? false);
    return peerIsKids === callerIsKids;
  }).length;
  return {
    ok: true,
    premiumRequired: false,
    onlineCount: matchingOnlineCount,
    dailyTopic,
  };
}

export async function getClubBootstrap(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  langCode?: string;
  limit?: number;
  isKidsMode?: boolean;
  kidsDmOnly?: boolean;
}): Promise<{ status: number; body: ClubBootstrapResponse | { ok: false; error: string; blocked?: boolean; premiumRequired?: boolean; kidsRestricted?: boolean } }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const callerIsKidsMode = await syncCallerKidsModeStatus(
    params.env,
    access.uid,
    params.isKidsMode
  );
  if (callerIsKidsMode && !params.kidsDmOnly) {
    return {
      status: 403,
      body: {
        ok: false,
        kidsRestricted: true,
        error: "Superlingo Club (Room Rame-Rame) tidak tersedia dalam mode For Kids.",
      },
    };
  }

  const kidsRegistry = await loadKidsModeRegistry(params.env);
  const lang = getClubLanguageInfo(params.langCode);
  const [presenceRes, modRes, messagesRes] = await Promise.all([
    upsertAndListPresence({
      env: params.env,
      selfUid: access.uid,
      member: {
        uid: access.uid,
        email: access.email,
        displayName: access.displayName,
        langCode: lang.code,
        langFlag: lang.flag,
        langName: lang.name,
        isPremium: true,
        isAdmin: isClubAdminEmail(access.email, params.env),
        isKidsMode: callerIsKidsMode,
        lastSeenAtMs: Date.now(),
        activeChannelType: callerIsKidsMode ? "dm" : "group",
        activePeerUid: undefined,
      },
    }),
    loadModerationSnapshot(params.env),
    callerIsKidsMode
      ? Promise.resolve({
          messages: [] as ClubMessage[],
          hasMore: false,
          storageMode: "memory" as const,
        })
      : loadMessagesFromStore({
          env: params.env,
          channelType: "group",
          roomId: "global",
          limit: params.limit || CLUB_DEFAULT_PAGE_SIZE,
        }),
  ]);

  const mutualBlocked = getMutualBlockedSet(modRes.snapshot.blocks, access.uid);
  const visibleMessagesBase = messagesRes.messages.filter(
    (m) => !mutualBlocked.has(m.senderUid)
  );
  const visibleOnlineBase = presenceRes.members
    .filter((m) => {
      if (m.uid === access.uid) return true;
      if (mutualBlocked.has(m.uid)) return false;
      const peerIsKids = Boolean(m.isKidsMode ?? kidsRegistry.get(m.uid) ?? false);
      return peerIsKids === callerIsKidsMode;
    })
    .map((m) => ({
      ...m,
      isAdmin: Boolean(m.isAdmin || isClubAdminEmail(m.email, params.env)),
      isKidsMode:
        m.uid === access.uid
          ? callerIsKidsMode
          : Boolean(m.isKidsMode ?? kidsRegistry.get(m.uid) ?? false),
      email: m.isSelf ? m.email : "",
    }));
  const dmThreads = await listUserDmThreads({
    env: params.env,
    viewerUid: access.uid,
    blockedSet: mutualBlocked,
    onlineMembers: visibleOnlineBase,
    kidsRegistry,
    callerIsKidsMode,
  });

  const avatarUids = Array.from(
    new Set([
      access.uid,
      ...visibleOnlineBase.map((m) => m.uid),
      ...visibleMessagesBase.map((m) => m.senderUid),
      ...dmThreads.map((t) => t.peerUid),
    ])
  );
  const loadedAvatars = await loadAvatarsMapFromStore({
    env: params.env,
    uids: avatarUids,
  });
  const avatarsByUid: Record<string, string> = {};
  for (const [uid, entry] of Object.entries(loadedAvatars)) {
    if (entry.dataUrl) {
      avatarsByUid[uid] = entry.dataUrl;
    }
  }
  const visibleOnline = visibleOnlineBase.map((m) => ({
    ...m,
    avatarVersion: loadedAvatars[m.uid]?.dataUrl ? loadedAvatars[m.uid].updatedAtMs : 0,
  }));
  const visibleMessages = visibleMessagesBase.map((m) => ({
    ...m,
    senderAvatarVersion: loadedAvatars[m.senderUid]?.dataUrl
      ? loadedAvatars[m.senderUid].updatedAtMs
      : 0,
  }));

  return {
    status: 200,
    body: {
      ok: true,
      selfUid: access.uid,
      selfName: access.displayName,
      dailyTopic: getDailyClubTopic(),
      onlineMembers: visibleOnline,
      onlineCount: visibleOnline.length,
      messages: visibleMessages,
      hasMore: messagesRes.hasMore,
      nextCursorMs: visibleMessages[0]?.createdAtMs ?? null,
      dmThreads,
      blockedUids: Array.from(mutualBlocked),
      blockedPeers: getViewerBlockedPeers(modRes.snapshot.blocks, access.uid),
      avatarsByUid,
      storageMode:
        messagesRes.storageMode === "supabase" || presenceRes.storageMode === "supabase"
          ? "supabase"
          : "memory",
    },
  };
}

export async function postClubHeartbeat(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  langCode?: string;
  channelType?: ClubChannelType;
  peerUid?: string;
  afterMs?: number;
  isKidsMode?: boolean;
}): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const callerIsKidsMode = await syncCallerKidsModeStatus(
    params.env,
    access.uid,
    params.isKidsMode
  );
  const kidsRegistry = await loadKidsModeRegistry(params.env);
  const lang = getClubLanguageInfo(params.langCode);
  const channelType: ClubChannelType = params.channelType === "dm" ? "dm" : "group";
  if (callerIsKidsMode && channelType === "group") {
    return {
      status: 403,
      body: {
        ok: false,
        kidsRestricted: true,
        error: "Superlingo Club (Room Rame-Rame) tidak tersedia dalam mode For Kids.",
      },
    };
  }

  const cleanPeerUid = params.peerUid ? params.peerUid.trim() : "";
  if (channelType === "dm" && cleanPeerUid) {
    const peerIsKids = Boolean(
      memoryPresence.get(cleanPeerUid)?.isKidsMode ?? kidsRegistry.get(cleanPeerUid) ?? false
    );
    if (peerIsKids !== callerIsKidsMode) {
      return {
        status: 403,
        body: {
          ok: false,
          kidsRestricted: true,
          error: callerIsKidsMode
            ? "Chat privat 1-on-1 dalam mode For Kids hanya diizinkan sesama pengguna mode For Kids."
            : "Pengguna tujuan sedang berada dalam mode For Kids dan tidak dapat menerima chat dari mode reguler.",
        },
      };
    }
  }

  const roomId =
    channelType === "dm" && cleanPeerUid
      ? buildDmRoomId(access.uid, cleanPeerUid)
      : "global";

  const [presenceRes, modRes, deltaRes] = await Promise.all([
    upsertAndListPresence({
      env: params.env,
      selfUid: access.uid,
      member: {
        uid: access.uid,
        email: access.email,
        displayName: access.displayName,
        langCode: lang.code,
        langFlag: lang.flag,
        langName: lang.name,
        isPremium: true,
        isAdmin: isClubAdminEmail(access.email, params.env),
        isKidsMode: callerIsKidsMode,
        lastSeenAtMs: Date.now(),
        activeChannelType: channelType,
        activePeerUid: channelType === "dm" && cleanPeerUid ? cleanPeerUid : undefined,
      },
    }),
    loadModerationSnapshot(params.env),
    typeof params.afterMs === "number" && params.afterMs > 0
      ? loadMessagesFromStore({
          env: params.env,
          channelType,
          roomId,
          afterMs: params.afterMs,
          limit: CLUB_MAX_PAGE_SIZE,
        })
      : Promise.resolve({ messages: [], hasMore: false, storageMode: "memory" as const }),
  ]);

  const mutualBlocked = getMutualBlockedSet(modRes.snapshot.blocks, access.uid);
  const visibleOnlineBase = presenceRes.members
    .filter((m) => {
      if (m.uid === access.uid) return true;
      if (mutualBlocked.has(m.uid)) return false;
      const peerIsKids = Boolean(m.isKidsMode ?? kidsRegistry.get(m.uid) ?? false);
      return peerIsKids === callerIsKidsMode;
    })
    .map((m) => ({
      ...m,
      isAdmin: Boolean(m.isAdmin || isClubAdminEmail(m.email, params.env)),
      isKidsMode:
        m.uid === access.uid
          ? callerIsKidsMode
          : Boolean(m.isKidsMode ?? kidsRegistry.get(m.uid) ?? false),
      email: m.isSelf ? m.email : "",
    }));
  const newMessagesBase = deltaRes.messages.filter((m) => !mutualBlocked.has(m.senderUid));
  const avatarVersionUids = Array.from(
    new Set([
      ...visibleOnlineBase.map((m) => m.uid),
      ...newMessagesBase.map((m) => m.senderUid),
    ])
  );
  const avatarVersions = await loadAvatarVersionsFromStore({
    env: params.env,
    uids: avatarVersionUids,
  });
  const visibleOnline = visibleOnlineBase.map((m) => ({
    ...m,
    avatarVersion: avatarVersions[m.uid] || 0,
  }));
  const newMessages = newMessagesBase.map((m) => ({
    ...m,
    senderAvatarVersion: avatarVersions[m.senderUid] || 0,
  }));
  const dmThreads = await listUserDmThreads({
    env: params.env,
    viewerUid: access.uid,
    blockedSet: mutualBlocked,
    onlineMembers: visibleOnline,
    kidsRegistry,
    callerIsKidsMode,
  });

  return {
    status: 200,
    body: {
      ok: true,
      onlineMembers: visibleOnline,
      onlineCount: visibleOnline.length,
      newMessages,
      dmThreads,
      blockedUids: Array.from(mutualBlocked),
    },
  };
}

export async function getClubMessages(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  channelType?: ClubChannelType;
  peerUid?: string;
  beforeMs?: number;
  afterMs?: number;
  limit?: number;
  isKidsMode?: boolean;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const callerIsKidsMode = await syncCallerKidsModeStatus(
    params.env,
    access.uid,
    params.isKidsMode
  );
  const channelType: ClubChannelType = params.channelType === "dm" ? "dm" : "group";
  if (callerIsKidsMode && channelType === "group") {
    return {
      status: 403,
      body: {
        ok: false,
        kidsRestricted: true,
        error: "Superlingo Club (Room Rame-Rame) tidak tersedia dalam mode For Kids.",
      },
    };
  }

  const peerUid = (params.peerUid || "").trim();
  if (channelType === "dm" && (!peerUid || peerUid === access.uid)) {
    return {
      status: 400,
      body: { ok: false, error: "ID member tujuan chat privat tidak valid." },
    };
  }

  const kidsRegistry = await loadKidsModeRegistry(params.env);
  if (channelType === "dm") {
    const peerIsKids = Boolean(
      memoryPresence.get(peerUid)?.isKidsMode ?? kidsRegistry.get(peerUid) ?? false
    );
    if (peerIsKids !== callerIsKidsMode) {
      return {
        status: 403,
        body: {
          ok: false,
          kidsRestricted: true,
          error: callerIsKidsMode
            ? "Chat privat 1-on-1 dalam mode For Kids hanya diizinkan sesama pengguna mode For Kids."
            : "Pengguna tujuan sedang berada dalam mode For Kids dan tidak dapat menerima chat dari mode reguler.",
        },
      };
    }
  }

  const modRes = await loadModerationSnapshot(params.env);
  const mutualBlocked = getMutualBlockedSet(modRes.snapshot.blocks, access.uid);
  if (channelType === "dm" && mutualBlocked.has(peerUid)) {
    return {
      status: 403,
      body: {
        ok: false,
        error: "Percakapan tidak tersedia karena salah satu pihak diblokir.",
      },
    };
  }

  const roomId = channelType === "dm" ? buildDmRoomId(access.uid, peerUid) : "global";
  const shouldMarkActiveDm = channelType === "dm" && !params.beforeMs;
  const existingMem = memoryPresence.get(access.uid);
  const lang = getClubLanguageInfo(existingMem?.langCode || "en");

  const [res] = await Promise.all([
    loadMessagesFromStore({
      env: params.env,
      channelType,
      roomId,
      beforeMs: params.beforeMs,
      afterMs: params.afterMs,
      limit: params.limit || CLUB_DEFAULT_PAGE_SIZE,
    }),
    shouldMarkActiveDm
      ? upsertAndListPresence({
          env: params.env,
          selfUid: access.uid,
          member: {
            uid: access.uid,
            email: access.email,
            displayName: access.displayName,
            langCode: lang.code,
            langFlag: lang.flag,
            langName: lang.name,
            isPremium: true,
            isKidsMode: callerIsKidsMode,
            lastSeenAtMs: Date.now(),
            activeChannelType: "dm",
            activePeerUid: peerUid,
          },
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const visibleMessagesBase = res.messages.filter((m) => !mutualBlocked.has(m.senderUid));
  const avatarVersions = await loadAvatarVersionsFromStore({
    env: params.env,
    uids: visibleMessagesBase.map((m) => m.senderUid),
  });
  const visibleMessages = visibleMessagesBase.map((m) => ({
    ...m,
    senderAvatarVersion: avatarVersions[m.senderUid] || 0,
  }));
  return {
    status: 200,
    body: {
      ok: true,
      channelType,
      roomId,
      messages: visibleMessages,
      hasMore: res.hasMore,
      nextCursorMs: visibleMessages[0]?.createdAtMs ?? null,
      storageMode: res.storageMode,
    },
  };
}

export async function postClubMessage(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  channelType?: ClubChannelType;
  recipientUid?: string;
  recipientName?: string;
  langCode?: string;
  content: unknown;
  isKidsMode?: boolean;
  waitUntil?: (promise: Promise<unknown>) => void;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const callerIsKidsMode = await syncCallerKidsModeStatus(
    params.env,
    access.uid,
    params.isKidsMode
  );
  const channelType: ClubChannelType = params.channelType === "dm" ? "dm" : "group";
  if (callerIsKidsMode && channelType === "group") {
    return {
      status: 403,
      body: {
        ok: false,
        kidsRestricted: true,
        error: "Superlingo Club (Room Rame-Rame) tidak tersedia dalam mode For Kids.",
      },
    };
  }

  const content = sanitizeClubText(params.content, CLUB_MAX_MESSAGE_LENGTH);
  if (!content) {
    return {
      status: 400,
      body: { ok: false, error: "Pesan tidak boleh kosong." },
    };
  }

  const nowMs = Date.now();
  const prevSend = lastSendByUid.get(access.uid);
  if (prevSend) {
    if (nowMs - prevSend.atMs < CLUB_RATE_LIMIT_MS) {
      return {
        status: 429,
        body: {
          ok: false,
          error: "Tunggu sebentar sebelum mengirim pesan berikutnya (anti-spam).",
        },
      };
    }
    if (prevSend.text === content && nowMs - prevSend.atMs < 8_000) {
      return {
        status: 429,
        body: {
          ok: false,
          error: "Pesan yang sama baru saja dikirim.",
        },
      };
    }
  }

  const recipientUid = (params.recipientUid || "").trim();
  const kidsRegistry = await loadKidsModeRegistry(params.env);
  let moderationSnapshot: ClubFallbackModerationSnapshot | null = null;
  if (channelType === "dm") {
    if (!recipientUid || recipientUid === access.uid) {
      return {
        status: 400,
        body: { ok: false, error: "Penerima chat privat tidak valid." },
      };
    }
    const peerIsKids = Boolean(
      memoryPresence.get(recipientUid)?.isKidsMode ?? kidsRegistry.get(recipientUid) ?? false
    );
    if (peerIsKids !== callerIsKidsMode) {
      return {
        status: 403,
        body: {
          ok: false,
          kidsRestricted: true,
          error: callerIsKidsMode
            ? "Chat privat 1-on-1 dalam mode For Kids hanya diizinkan sesama pengguna mode For Kids."
            : "Pengguna tujuan sedang berada dalam mode For Kids dan tidak dapat menerima chat dari mode reguler.",
        },
      };
    }
    const modRes = await loadModerationSnapshot(params.env);
    moderationSnapshot = modRes.snapshot;
    const mutualBlocked = getMutualBlockedSet(modRes.snapshot.blocks, access.uid);
    if (mutualBlocked.has(recipientUid)) {
      return {
        status: 403,
        body: {
          ok: false,
          error: "Tidak dapat mengirim pesan privat karena pengguna dalam daftar blokir.",
        },
      };
    }
  }

  const lang = getClubLanguageInfo(params.langCode);
  const roomId = channelType === "dm" ? buildDmRoomId(access.uid, recipientUid) : "global";
  const senderIsAdmin = isClubAdminEmail(access.email, params.env);
  const msg: ClubMessage = {
    id: `cm_${nowMs}_${crypto.randomUUID().slice(0, 8)}`,
    channelType,
    roomId,
    senderUid: access.uid,
    senderName: access.displayName,
    senderIsAdmin,
    senderLangCode: lang.code,
    isPremium: true,
    content,
    mentions: extractMentions(content),
    recipientUid: channelType === "dm" ? recipientUid : undefined,
    recipientName:
      channelType === "dm"
        ? sanitizeClubDisplayName(params.recipientName, recipientUid)
        : undefined,
    createdAtMs: nowMs,
    createdAtIso: new Date(nowMs).toISOString(),
  };

  lastSendByUid.set(access.uid, { atMs: nowMs, text: content });

  if (channelType === "dm") {
    memoryMessages.dm.push(msg);
    if (memoryMessages.dm.length > MAX_FALLBACK_DM_MESSAGES) {
      memoryMessages.dm = memoryMessages.dm.slice(-MAX_FALLBACK_DM_MESSAGES);
    }
  } else {
    memoryMessages.group.push(msg);
    if (memoryMessages.group.length > MAX_FALLBACK_GROUP_MESSAGES) {
      memoryMessages.group = memoryMessages.group.slice(-MAX_FALLBACK_GROUP_MESSAGES);
    }
  }

  const sb = getSupabaseConfig(params.env);
  let storageMode: "supabase" | "memory" = "memory";

  if (shouldTryDedicatedTables(sb)) {
    try {
      const insertRes = await fetchWithTimeout(`${sb.baseUrl}/rest/v1/club_messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: sb.serviceKey,
          Authorization: `Bearer ${sb.serviceKey}`,
          Accept: "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          id: msg.id,
          channel_type: msg.channelType,
          room_id: msg.roomId,
          sender_uid: msg.senderUid,
          sender_email: access.email,
          sender_name: msg.senderName,
          lang_code: msg.senderLangCode,
          content: msg.content,
          mentions: msg.mentions,
          recipient_uid: msg.recipientUid || null,
          recipient_name: msg.recipientName || null,
          created_at_ms: msg.createdAtMs,
          created_at: msg.createdAtIso,
        }),
      });
      if (insertRes.ok) {
        dedicatedTablesProbeStatus = "available";
        storageMode = "supabase";
      } else {
        const errText = await insertRes.text().catch(() => "");
        if (isMissingTableResponse(insertRes.status, errText)) {
          markDedicatedTablesMissing();
        }
      }
    } catch {
      // fallback below
    }
  }

  if (storageMode === "memory" && sb.configured) {
    const existing = await readInternalMarkerJson<Partial<ClubFallbackMessagesSnapshot>>(
      sb,
      CLUB_MESSAGES_MARKER_EMAIL
    );
    const mergedGroup = [
      ...(Array.isArray(existing.data?.group) ? existing.data.group : []),
      ...memoryMessages.group,
    ];
    const mergedDm = [
      ...(Array.isArray(existing.data?.dm) ? existing.data.dm : []),
      ...memoryMessages.dm,
    ];
    const dedupe = (list: ClubMessage[], maxCount: number) => {
      const map = new Map<string, ClubMessage>();
      for (const item of list) {
        if (item?.id) map.set(item.id, item);
      }
      return Array.from(map.values())
        .sort((a, b) => a.createdAtMs - b.createdAtMs)
        .slice(-maxCount);
    };
    memoryMessages.group = dedupe(mergedGroup, MAX_FALLBACK_GROUP_MESSAGES);
    memoryMessages.dm = dedupe(mergedDm, MAX_FALLBACK_DM_MESSAGES);
    storageMode = await writeInternalMarkerJson(sb, CLUB_MESSAGES_MARKER_EMAIL, {
      group: memoryMessages.group,
      dm: memoryMessages.dm,
    });
  }

  // Dispatch push notifications asynchronously so message sending stays fast & free-tier safe
  const dispatchNotifyTask = async () => {
    const [modSnap, presenceSnap] = await Promise.all([
      moderationSnapshot
        ? Promise.resolve({ snapshot: moderationSnapshot })
        : loadModerationSnapshot(params.env),
      channelType === "dm"
        ? upsertAndListPresence({ env: params.env, selfUid: access.uid })
        : Promise.resolve({ members: Array.from(memoryPresence.values()) }),
    ]);
    await dispatchClubMessageNotificationsNow({
      env: params.env,
      message: msg,
      onlineMembers: presenceSnap.members,
      blocks: modSnap.snapshot.blocks,
    });
  };
  if (typeof params.waitUntil === "function") {
    params.waitUntil(dispatchNotifyTask().catch(() => {}));
  } else {
    void dispatchNotifyTask().catch(() => {});
  }

  return {
    status: 200,
    body: {
      ok: true,
      message: msg,
      storageMode,
    },
  };
}

export async function deleteClubMessage(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  messageId: unknown;
  channelType?: ClubChannelType;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const cleanMessageId =
    typeof params.messageId === "string" ? params.messageId.trim() : "";
  if (!cleanMessageId || !/^[a-zA-Z0-9_-]{3,128}$/.test(cleanMessageId)) {
    return {
      status: 400,
      body: { ok: false, error: "ID pesan tidak valid." },
    };
  }

  const sb = getSupabaseConfig(params.env);
  let deletedFromDedicatedTable = false;
  let resolvedChannelType: ClubChannelType =
    params.channelType === "dm" ? "dm" : "group";

  if (shouldTryDedicatedTables(sb)) {
    try {
      const lookupRes = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/club_messages?id=eq.${encodeURIComponent(
          cleanMessageId
        )}&select=id,channel_type,sender_uid&limit=1`,
        {
          method: "GET",
          headers: {
            apikey: sb.serviceKey,
            Authorization: `Bearer ${sb.serviceKey}`,
            Accept: "application/json",
          },
        }
      );

      if (lookupRes.ok) {
        dedicatedTablesProbeStatus = "available";
        const rows = (await lookupRes.json().catch(() => [])) as Array<
          Record<string, unknown>
        >;
        if (Array.isArray(rows) && rows[0]) {
          const row = rows[0];
          const ownerUid =
            typeof row.sender_uid === "string" ? row.sender_uid.trim() : "";
          if (!ownerUid || ownerUid !== access.uid) {
            return {
              status: 403,
              body: {
                ok: false,
                error: "Anda hanya dapat menghapus pesan milik Anda sendiri.",
              },
            };
          }
          resolvedChannelType = row.channel_type === "dm" ? "dm" : "group";

          const delRes = await fetchWithTimeout(
            `${sb.baseUrl}/rest/v1/club_messages?id=eq.${encodeURIComponent(
              cleanMessageId
            )}&sender_uid=eq.${encodeURIComponent(access.uid)}`,
            {
              method: "DELETE",
              headers: {
                apikey: sb.serviceKey,
                Authorization: `Bearer ${sb.serviceKey}`,
                Accept: "application/json",
                Prefer: "return=representation",
              },
            }
          );
          if (!delRes.ok) {
            const errText = await delRes.text().catch(() => "");
            if (isMissingTableResponse(delRes.status, errText)) {
              markDedicatedTablesMissing();
            } else {
              return {
                status: 500,
                body: {
                  ok: false,
                  error: "Gagal menghapus pesan dari database.",
                },
              };
            }
          } else {
            deletedFromDedicatedTable = true;
          }
        }
      } else {
        const errText = await lookupRes.text().catch(() => "");
        if (isMissingTableResponse(lookupRes.status, errText)) {
          markDedicatedTablesMissing();
        }
      }
    } catch {
      // fall through cleanly to fallback store check
    }
  }

  if (sb.configured) {
    const existing = await readInternalMarkerJson<Partial<ClubFallbackMessagesSnapshot>>(
      sb,
      CLUB_MESSAGES_MARKER_EMAIL
    );
    if (existing.data) {
      if (Array.isArray(existing.data.group)) {
        memoryMessages.group = existing.data.group;
      }
      if (Array.isArray(existing.data.dm)) {
        memoryMessages.dm = existing.data.dm;
      }
    }
  }

  const groupMatch = memoryMessages.group.find((m) => m.id === cleanMessageId);
  const dmMatch = memoryMessages.dm.find((m) => m.id === cleanMessageId);
  const memoryMatch = groupMatch || dmMatch;

  if (memoryMatch && memoryMatch.senderUid !== access.uid) {
    return {
      status: 403,
      body: {
        ok: false,
        error: "Anda hanya dapat menghapus pesan milik Anda sendiri.",
      },
    };
  }

  let deletedFromMemoryOrMarker = false;
  let storageMode: "supabase" | "memory" = deletedFromDedicatedTable
    ? "supabase"
    : "memory";

  if (memoryMatch) {
    resolvedChannelType = memoryMatch.channelType;
    memoryMessages.group = memoryMessages.group.filter(
      (m) => m.id !== cleanMessageId
    );
    memoryMessages.dm = memoryMessages.dm.filter((m) => m.id !== cleanMessageId);
    deletedFromMemoryOrMarker = true;

    if (sb.configured) {
      const markerMode = await writeInternalMarkerJson(
        sb,
        CLUB_MESSAGES_MARKER_EMAIL,
        {
          group: memoryMessages.group,
          dm: memoryMessages.dm,
        }
      );
      if (markerMode === "supabase") {
        storageMode = "supabase";
      }
    }
  }

  if (!deletedFromDedicatedTable && !deletedFromMemoryOrMarker) {
    return {
      status: 404,
      body: {
        ok: false,
        error: "Pesan tidak ditemukan atau sudah dihapus.",
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      messageId: cleanMessageId,
      channelType: resolvedChannelType,
      storageMode,
    },
  };
}

export async function moderateClubPeer(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  action: "block" | "unblock" | "report";
  targetUid: string;
  targetName?: string;
  messageId?: string;
  reason?: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const targetUid = (params.targetUid || "").trim();
  if (!targetUid || targetUid === access.uid) {
    return {
      status: 400,
      body: { ok: false, error: "Pengguna target tidak valid." },
    };
  }

  const targetName = sanitizeClubDisplayName(params.targetName, "Member");
  const nowMs = Date.now();
  const modRes = await loadModerationSnapshot(params.env);
  const blocks = [...modRes.snapshot.blocks];
  const reports = [...modRes.snapshot.reports];

  if (params.action === "block") {
    const already = blocks.some(
      (b) => b.blockerUid === access.uid && b.blockedUid === targetUid
    );
    if (!already) {
      blocks.push({
        blockerUid: access.uid,
        blockedUid: targetUid,
        blockedName: targetName,
        createdAtMs: nowMs,
      });
    }
  } else if (params.action === "unblock") {
    for (let i = blocks.length - 1; i >= 0; i -= 1) {
      if (blocks[i].blockerUid === access.uid && blocks[i].blockedUid === targetUid) {
        blocks.splice(i, 1);
      }
    }
  } else if (params.action === "report") {
    const cleanReason = sanitizeClubText(params.reason || "spam", 120) || "spam";
    reports.push({
      id: `rep_${nowMs}_${crypto.randomUUID().slice(0, 6)}`,
      reporterUid: access.uid,
      reporterEmail: access.email,
      targetUid,
      targetName,
      messageId: params.messageId ? sanitizeClubText(params.messageId, 80) : undefined,
      reason: cleanReason,
      createdAtMs: nowMs,
    });
  } else {
    return { status: 400, body: { ok: false, error: "Aksi moderasi tidak dikenali." } };
  }

  memoryModeration.blocks = blocks;
  memoryModeration.reports = reports.slice(-MAX_FALLBACK_REPORTS);

  const sb = getSupabaseConfig(params.env);
  let storageMode: "supabase" | "memory" = "memory";

  if (shouldTryDedicatedTables(sb)) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      };
      if (params.action === "unblock") {
        const delRes = await fetchWithTimeout(
          `${sb.baseUrl}/rest/v1/club_moderation?kind=eq.block&actor_uid=eq.${encodeURIComponent(
            access.uid
          )}&target_uid=eq.${encodeURIComponent(targetUid)}`,
          { method: "DELETE", headers }
        );
        if (delRes.ok) storageMode = "supabase";
      } else {
        const insRes = await fetchWithTimeout(`${sb.baseUrl}/rest/v1/club_moderation`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            id: `mod_${nowMs}_${crypto.randomUUID().slice(0, 6)}`,
            kind: params.action,
            actor_uid: access.uid,
            target_uid: targetUid,
            target_name: targetName,
            message_id: params.messageId || null,
            reason: params.reason ? sanitizeClubText(params.reason, 120) : null,
            created_at_ms: nowMs,
            created_at: new Date(nowMs).toISOString(),
          }),
        });
        if (insRes.ok) {
          storageMode = "supabase";
        } else {
          const errText = await insRes.text().catch(() => "");
          if (isMissingTableResponse(insRes.status, errText)) {
            markDedicatedTablesMissing();
          }
        }
      }
    } catch {
      // fallback below
    }
  }

  if (storageMode === "memory" && sb.configured) {
    storageMode = await writeInternalMarkerJson(sb, CLUB_MODERATION_MARKER_EMAIL, {
      blocks: memoryModeration.blocks,
      reports: memoryModeration.reports,
    });
  }

  const mutualBlocked = getMutualBlockedSet(memoryModeration.blocks, access.uid);
  return {
    status: 200,
    body: {
      ok: true,
      action: params.action,
      blockedUids: Array.from(mutualBlocked),
      blockedPeers: getViewerBlockedPeers(memoryModeration.blocks, access.uid),
      storageMode,
    },
  };
}

function isTrivialShortGreeting(text: string): boolean {
  const withoutMentions = text.replace(/@[A-Za-z0-9_À-ž.-]+/g, "").trim();
  if (!withoutMentions) return true;
  if (withoutMentions.length <= 3) return true;
  const normalized = withoutMentions.toLowerCase().replace(/[!?.~,]+/g, "").trim();
  if (!normalized || normalized.length <= 3) return true;
  const trivialSet = new Set([
    "hi",
    "hey",
    "halo",
    "hello",
    "oke",
    "okay",
    "ok",
    "yes",
    "no",
    "ya",
    "tidak",
    "makasih",
    "terima kasih",
    "thanks",
    "thank you",
    "good morning",
    "good night",
    "pagi",
    "siang",
    "malam",
    "haha",
    "wkwk",
    "lol",
    "안녕",
    "안녕하세요",
    "こんにちは",
    "你好",
  ]);
  return trivialSet.has(normalized);
}

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T, maxEntries: number): void {
  if (cache.size >= maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

export async function checkClubSentenceWithCache(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  text: string;
  langCode?: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const cleanText = sanitizeClubText(params.text, CLUB_MAX_MESSAGE_LENGTH);
  const lang = getClubLanguageInfo(params.langCode);

  if (!cleanText || isTrivialShortGreeting(cleanText)) {
    const result: ClubSentenceCheckResult = {
      checkedText: cleanText,
      langCode: lang.code,
      hasIssue: false,
      isNatural: true,
      correctedText: cleanText,
      explanationId: "",
      skippedShort: true,
      cached: true,
    };
    return { status: 200, body: { ok: true, result } };
  }

  const cacheKey = `${lang.code}::${cleanText.toLowerCase()}`;
  const cached = sentenceCheckCache.get(cacheKey);
  if (cached) {
    return { status: 200, body: { ok: true, result: { ...cached, cached: true } } };
  }

  const groqKey = await resolveGroqApiKey(params.env);
  if (!groqKey) {
    const fallbackResult: ClubSentenceCheckResult = {
      checkedText: cleanText,
      langCode: lang.code,
      hasIssue: false,
      isNatural: true,
      correctedText: cleanText,
      explanationId: "",
    };
    return { status: 200, body: { ok: true, result: fallbackResult } };
  }

  try {
    const systemPrompt = [
      `You are a supportive grammar & naturalness checker for Superlingo Club community chat.`,
      `The member is practicing ${lang.name} (code: ${lang.code}). They may write in ${lang.name}, Indonesian, or mixed.`,
      `Keep any @mentions intact. Ignore minor missing accents/punctuation unless it changes meaning.`,
      `Only flag real grammar errors, wrong word choice, or clearly unnatural phrasing.`,
      `If the user wrote in ${lang.name} and it's already natural/understandable, set "hasIssue": false, "isNatural": true, "correctedText": original text, "explanationId": "".`,
      `If there is an error or better phrasing in ${lang.name}, set "hasIssue": true, "isNatural": false, provide "correctedText" in ${lang.name} (preserving @mentions), and a concise 1-sentence friendly explanation in Indonesian in "explanationId".`,
      `Respond ONLY with valid JSON: { "hasIssue": boolean, "isNatural": boolean, "correctedText": string, "explanationId": string }`,
    ].join("\n");

    const { rawContent } = await callGroqChatCompletions({
      env: params.env,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: cleanText },
      ],
      temperature: 0.2,
      maxTokens: 320,
    });

    const parsed = extractJsonObject(rawContent);
    const corrected =
      parsed && typeof parsed.correctedText === "string" && parsed.correctedText.trim()
        ? sanitizeClubText(parsed.correctedText, CLUB_MAX_MESSAGE_LENGTH)
        : cleanText;
    const explanationId =
      parsed && typeof parsed.explanationId === "string" ? parsed.explanationId.trim().slice(0, 260) : "";
    const hasIssue = Boolean(
      parsed?.hasIssue === true && corrected && corrected !== cleanText && explanationId
    );

    const result: ClubSentenceCheckResult = {
      checkedText: cleanText,
      langCode: lang.code,
      hasIssue,
      isNatural: !hasIssue,
      correctedText: hasIssue ? corrected : cleanText,
      explanationId: hasIssue ? explanationId : "",
      cached: false,
    };
    setBoundedCache(sentenceCheckCache, cacheKey, result, MAX_SENTENCE_CHECK_CACHE);
    return { status: 200, body: { ok: true, result } };
  } catch {
    const fallbackResult: ClubSentenceCheckResult = {
      checkedText: cleanText,
      langCode: lang.code,
      hasIssue: false,
      isNatural: true,
      correctedText: cleanText,
      explanationId: "",
    };
    return { status: 200, body: { ok: true, result: fallbackResult } };
  }
}

const INDONESIAN_COMMON_WORDS = new Set([
  "halo",
  "hai",
  "semua",
  "semuanya",
  "ayo",
  "yuk",
  "mari",
  "praktik",
  "latihan",
  "bareng",
  "bersama",
  "hari",
  "ini",
  "besok",
  "kemarin",
  "sekarang",
  "saya",
  "aku",
  "kamu",
  "anda",
  "kita",
  "kami",
  "mereka",
  "yang",
  "dan",
  "atau",
  "dengan",
  "untuk",
  "dari",
  "ke",
  "di",
  "pada",
  "tidak",
  "nggak",
  "gak",
  "enggak",
  "bisa",
  "mau",
  "ingin",
  "sudah",
  "udah",
  "belum",
  "sedang",
  "lagi",
  "belajar",
  "bahasa",
  "terima",
  "kasih",
  "makasih",
  "sama",
  "apa",
  "kabar",
  "baik",
  "bagus",
  "keren",
  "mantap",
  "tolong",
  "maaf",
  "permisi",
  "selamat",
  "pagi",
  "siang",
  "sore",
  "malam",
  "banget",
  "sekali",
  "dong",
  "deh",
  "nih",
  "sih",
  "kok",
  "kalau",
  "karena",
  "tapi",
  "jadi",
  "juga",
  "ya",
]);

function hasNonLatinScript(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff\u0e00-\u0e7f\u0900-\u097f\u0370-\u03ff\u0590-\u05ff]/.test(
    text
  );
}

export function isLikelySameLanguageText(
  text: string,
  sourceLangCode?: string,
  targetLangCode = "id"
): boolean {
  const cleanSource = (sourceLangCode || "").trim().toLowerCase();
  const cleanTarget = (targetLangCode || "id").trim().toLowerCase();
  if (cleanSource && cleanSource === cleanTarget) {
    return true;
  }
  if (cleanTarget === "id") {
    const withoutMentions = text.replace(/@[A-Za-z0-9_À-ž.-]+/g, "").trim();
    if (!withoutMentions || hasNonLatinScript(withoutMentions)) {
      return false;
    }
    const tokens = withoutMentions
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return true;
    let idMatches = 0;
    for (const tok of tokens) {
      if (INDONESIAN_COMMON_WORDS.has(tok)) {
        idMatches += 1;
      }
    }
    if (tokens.length <= 2 && idMatches >= 1) return true;
    if (idMatches >= 2 && idMatches / tokens.length >= 0.35) return true;
  }
  return false;
}

export async function translateClubMessageWithCache(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  text: string;
  sourceLangCode?: string;
  targetLangCode?: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const cleanText = sanitizeClubText(params.text, CLUB_MAX_MESSAGE_LENGTH);
  const targetLang = getClubLanguageInfo(params.targetLangCode || "id");
  const sourceLang = getClubLanguageInfo(params.sourceLangCode || "en");

  if (
    !cleanText ||
    isTrivialShortGreeting(cleanText) ||
    isLikelySameLanguageText(cleanText, params.sourceLangCode, targetLang.code)
  ) {
    const result: ClubTranslationResult = {
      sourceText: cleanText,
      targetLangCode: targetLang.code,
      translatedText: cleanText,
      detectedLangCode: targetLang.code,
      sameLanguage: true,
      cached: true,
    };
    return { status: 200, body: { ok: true, result } };
  }

  const cacheKey = `${targetLang.code}::${cleanText.toLowerCase()}`;
  const cached = translationCache.get(cacheKey);
  if (cached) {
    return { status: 200, body: { ok: true, result: { ...cached, cached: true } } };
  }

  const groqKey = await resolveGroqApiKey(params.env);
  if (!groqKey) {
    return {
      status: 503,
      body: {
        ok: false,
        error: "Layanan terjemahan belum tersedia di server. Silakan coba lagi nanti.",
      },
    };
  }

  const TRANSLATE_TIMEOUT_MS = 8_500;
  try {
    const systemPrompt = [
      `Translate the chat message concisely and naturally into ${targetLang.name} (code: ${targetLang.code}).`,
      `Keep @mentions as-is. If the message is already written in ${targetLang.name}, set "sameLanguage": true and return the original text.`,
      `Respond ONLY with valid JSON: { "translatedText": string, "detectedLangCode": string, "sameLanguage": boolean }`,
    ].join("\n");

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timeoutHandle = setTimeout(() => {
        reject(new Error("TRANSLATION_TIMEOUT"));
      }, TRANSLATE_TIMEOUT_MS);
    });

    const completionPromise = callGroqChatCompletions({
      env: params.env,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: cleanText },
      ],
      temperature: 0.15,
      maxTokens: 280,
    });

    const { rawContent } = await Promise.race([
      completionPromise,
      timeoutPromise,
    ]).finally(() => {
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    });

    const parsed = extractJsonObject(rawContent);
    const translatedText =
      parsed && typeof parsed.translatedText === "string" && parsed.translatedText.trim()
        ? sanitizeClubText(parsed.translatedText, CLUB_MAX_MESSAGE_LENGTH)
        : "";
    if (!translatedText) {
      return {
        status: 502,
        body: {
          ok: false,
          error: "Hasil terjemahan kosong. Silakan coba lagi.",
        },
      };
    }
    const detectedLangCode =
      parsed && typeof parsed.detectedLangCode === "string"
        ? parsed.detectedLangCode.trim().toLowerCase().slice(0, 8)
        : sourceLang.code;
    const sameLanguage = Boolean(
      parsed?.sameLanguage === true ||
        detectedLangCode === targetLang.code ||
        translatedText.toLowerCase() === cleanText.toLowerCase()
    );

    const result: ClubTranslationResult = {
      sourceText: cleanText,
      targetLangCode: targetLang.code,
      translatedText,
      detectedLangCode,
      sameLanguage,
      cached: false,
    };
    setBoundedCache(translationCache, cacheKey, result, MAX_TRANSLATION_CACHE);
    return { status: 200, body: { ok: true, result } };
  } catch (err) {
    const isTimeout = err instanceof Error && err.message === "TRANSLATION_TIMEOUT";
    return {
      status: isTimeout ? 504 : 502,
      body: {
        ok: false,
        timeout: isTimeout,
        error: isTimeout
          ? "Waktu terjemahan habis (timeout). Silakan coba lagi."
          : "Gagal menerjemahkan pesan. Silakan coba lagi.",
      },
    };
  }
}

export async function getOwnProfileAvatar(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: { ok: false, error: "Silakan login terlebih dahulu untuk mengakses foto profil." },
    };
  }
  const map = await loadAvatarsMapFromStore({
    env: params.env,
    uids: [params.caller.uid],
  });
  const entry = map[params.caller.uid];
  return {
    status: 200,
    body: {
      ok: true,
      photoDataUrl: entry?.dataUrl || "",
      updatedAtMs: entry?.updatedAtMs || 0,
    },
  };
}

export async function saveOwnProfileAvatar(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  photoDataUrl: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: { ok: false, error: "Silakan login terlebih dahulu untuk mengunggah foto profil." },
    };
  }
  if (!isValidAvatarUid(params.caller.uid.trim())) {
    return { status: 400, body: { ok: false, error: "ID pengguna tidak valid." } };
  }
  const cleanDataUrl = sanitizeAvatarDataUrl(params.photoDataUrl);
  if (cleanDataUrl === null || cleanDataUrl === "") {
    return {
      status: 400,
      body: {
        ok: false,
        error: "Format foto profil harus JPG, PNG, atau WEBP dengan ukuran maksimal ~60KB setelah dikompres.",
      },
    };
  }
  const saved = await upsertAvatarInStore({
    env: params.env,
    uid: params.caller.uid,
    dataUrl: cleanDataUrl,
  });
  return {
    status: 200,
    body: {
      ok: true,
      photoDataUrl: cleanDataUrl,
      updatedAtMs: saved.updatedAtMs,
      storageMode: saved.storageMode,
    },
  };
}

export async function removeOwnProfileAvatar(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: { ok: false, error: "Silakan login terlebih dahulu untuk menghapus foto profil." },
    };
  }
  const saved = await upsertAvatarInStore({
    env: params.env,
    uid: params.caller.uid,
    dataUrl: "",
  });
  return {
    status: 200,
    body: {
      ok: true,
      photoDataUrl: "",
      updatedAtMs: saved.updatedAtMs,
      storageMode: saved.storageMode,
    },
  };
}

export async function getClubAvatarsForMember(params: {
  env: ClubEnv;
  caller: ClubCallerIdentity | null;
  uids: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const access = await verifyClubMemberAccess({ env: params.env, caller: params.caller });
  if (!access.ok) {
    return {
      status: access.status,
      body: {
        ok: false,
        blocked: access.blocked,
        premiumRequired: access.premiumRequired,
        error: access.error,
      },
    };
  }

  const requestedUids = Array.isArray(params.uids)
    ? params.uids
        .filter((u): u is string => typeof u === "string")
        .map((u) => u.trim())
        .filter((u) => isValidAvatarUid(u))
        .slice(0, 60)
    : [];

  if (requestedUids.length === 0) {
    return { status: 200, body: { ok: true, avatars: {} } };
  }

  const modRes = await loadModerationSnapshot(params.env);
  const mutualBlocked = getMutualBlockedSet(modRes.snapshot.blocks, access.uid);
  const allowedUids = requestedUids.filter(
    (uid) => uid === access.uid || !mutualBlocked.has(uid)
  );
  const loaded = await loadAvatarsMapFromStore({ env: params.env, uids: allowedUids });
  const avatars: Record<string, { dataUrl: string; version: number }> = {};
  for (const uid of allowedUids) {
    const entry = loaded[uid];
    if (entry) {
      avatars[uid] = {
        dataUrl: entry.dataUrl,
        version: entry.updatedAtMs,
      };
    }
  }

  return {
    status: 200,
    body: {
      ok: true,
      avatars,
    },
  };
}

export function clearClubMemoryStoresForTest(): void {
  memoryMessages.group = [];
  memoryMessages.dm = [];
  memoryPresence.clear();
  memoryModeration.blocks = [];
  memoryModeration.reports = [];
  memoryAvatars.clear();
  lastSendByUid.clear();
  sentenceCheckCache.clear();
  translationCache.clear();
  dedicatedTablesProbeStatus = "unknown";
  dedicatedTablesMissingUntilMs = 0;
}

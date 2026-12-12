import { buildApiUrl } from "../lib/api";
import { auth } from "../lib/firebase";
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
} from "../types";

const MAX_CLIENT_CACHE_ENTRIES = 200;
const SENTENCE_CHECK_STORAGE_KEY = "superlingo_club_sentence_cache_v1";
const TRANSLATION_STORAGE_KEY = "superlingo_club_translation_cache_v2";
const TRANSLATE_REQUEST_TIMEOUT_MS = 10_000;

const memorySentenceCache = new Map<string, ClubSentenceCheckResult>();
const memoryTranslationCache = new Map<string, ClubTranslationResult>();
const inFlightSentenceChecks = new Map<string, Promise<ClubSentenceCheckResult>>();
const inFlightTranslations = new Map<string, Promise<ClubTranslationResult>>();

const INDONESIAN_MARKERS = new Set([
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

let storageHydrated = false;

function readStorageItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key) || sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function hydrateClientCaches(): void {
  if (storageHydrated || typeof window === "undefined") return;
  storageHydrated = true;
  try {
    const rawSentence = readStorageItem(SENTENCE_CHECK_STORAGE_KEY);
    if (rawSentence) {
      const parsed = JSON.parse(rawSentence) as Array<[string, ClubSentenceCheckResult]>;
      if (Array.isArray(parsed)) {
        for (const [k, v] of parsed.slice(-MAX_CLIENT_CACHE_ENTRIES)) {
          if (typeof k === "string" && v && typeof v === "object") {
            memorySentenceCache.set(k, v);
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  try {
    const rawTrans = readStorageItem(TRANSLATION_STORAGE_KEY);
    if (rawTrans) {
      const parsed = JSON.parse(rawTrans) as Array<[string, ClubTranslationResult]>;
      if (Array.isArray(parsed)) {
        for (const [k, v] of parsed.slice(-MAX_CLIENT_CACHE_ENTRIES)) {
          if (typeof k === "string" && v && typeof v === "object") {
            memoryTranslationCache.set(k, v);
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistBoundedCache<T>(
  cache: Map<string, T>,
  storageKey: string,
  key: string,
  value: T,
  useLocalStorage = false
): void {
  if (cache.size >= MAX_CLIENT_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(
      Array.from(cache.entries()).slice(-MAX_CLIENT_CACHE_ENTRIES)
    );
    if (useLocalStorage) {
      localStorage.setItem(storageKey, serialized);
    } else {
      sessionStorage.setItem(storageKey, serialized);
    }
  } catch {
    // ignore quota errors
  }
}

export function isClubMessageSameLanguage(params: {
  text: string;
  senderLangCode?: string;
  targetLangCode?: string;
  forumOrSelectedLangCode?: string;
}): boolean {
  const target = (params.targetLangCode || "id").trim().toLowerCase();
  const sender = (params.senderLangCode || "").trim().toLowerCase();
  const selected = (params.forumOrSelectedLangCode || "").trim().toLowerCase();

  if (sender && (sender === target || (selected && target === selected && sender === selected))) {
    return true;
  }

  const withoutMentions = (params.text || "").replace(/@[A-Za-z0-9_À-ž.-]+/g, "").trim();
  if (!withoutMentions) return true;

  if (target === "id") {
    const hasNonLatin = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff\u0e00-\u0e7f\u0900-\u097f\u0370-\u03ff\u0590-\u05ff]/.test(
      withoutMentions
    );
    if (hasNonLatin) return false;

    const tokens = withoutMentions
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return true;
    let matches = 0;
    for (const tok of tokens) {
      if (INDONESIAN_MARKERS.has(tok)) matches += 1;
    }
    if (tokens.length <= 2 && matches >= 1) return true;
    if (matches >= 2 && matches / tokens.length >= 0.35) return true;
  }

  return false;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // let endpoint reject cleanly if token unavailable
    }
  }
  return headers;
}

export interface ClubSummaryResponse {
  ok: boolean;
  premiumRequired: boolean;
  onlineCount: number;
  dailyTopic: ClubDailyTopic;
}

export async function fetchClubSummary(params?: {
  isKidsMode?: boolean;
}): Promise<ClubSummaryResponse | null> {
  try {
    const headers = await getBearerHeaders();
    const qs = new URLSearchParams();
    if (typeof params?.isKidsMode === "boolean") {
      qs.set("kidsMode", params.isKidsMode ? "true" : "false");
    }
    const url = buildApiUrl(`/api/club/summary${qs.toString() ? `?${qs.toString()}` : ""}`);
    const res = await fetch(url, {
      method: "GET",
      headers,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as ClubSummaryResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchClubBootstrap(params?: {
  langCode?: string;
  limit?: number;
  isKidsMode?: boolean;
  kidsDmOnly?: boolean;
}): Promise<ClubBootstrapResponse> {
  const headers = await getBearerHeaders();
  const qs = new URLSearchParams();
  if (params?.langCode) qs.set("langCode", params.langCode);
  if (params?.limit) qs.set("limit", String(params.limit));
  if (typeof params?.isKidsMode === "boolean") {
    qs.set("kidsMode", params.isKidsMode ? "true" : "false");
  }
  if (params?.kidsDmOnly) {
    qs.set("kidsDmOnly", "true");
  }
  const url = buildApiUrl(`/api/club/bootstrap${qs.toString() ? `?${qs.toString()}` : ""}`);
  const res = await fetch(url, { method: "GET", headers });
  const data = (await res.json().catch(() => ({}))) as ClubBootstrapResponse & {
    error?: string;
    kidsRestricted?: boolean;
  };
  if (!res.ok || !data.ok) {
    const err = new Error(data.error || "Gagal memuat Superlingo Club.") as Error & {
      kidsRestricted?: boolean;
    };
    if (data.kidsRestricted) err.kidsRestricted = true;
    throw err;
  }
  return data;
}

export interface ClubHeartbeatResponse {
  ok: boolean;
  onlineMembers: ClubOnlineMember[];
  onlineCount: number;
  newMessages: ClubMessage[];
  dmThreads: ClubDirectThreadSummary[];
  blockedUids: string[];
}

export async function sendClubHeartbeat(params: {
  langCode?: string;
  channelType?: ClubChannelType;
  peerUid?: string;
  afterMs?: number;
  isKidsMode?: boolean;
}): Promise<ClubHeartbeatResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch(buildApiUrl("/api/club/heartbeat"), {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as ClubHeartbeatResponse & {
    error?: string;
    kidsRestricted?: boolean;
  };
  if (!res.ok || !data.ok) {
    const err = new Error(data.error || "Gagal menyinkronkan status online Club.") as Error & {
      kidsRestricted?: boolean;
    };
    if (data.kidsRestricted) err.kidsRestricted = true;
    throw err;
  }
  return data;
}

export interface ClubMessagesResponse {
  ok: boolean;
  channelType: ClubChannelType;
  roomId: string;
  messages: ClubMessage[];
  hasMore: boolean;
  nextCursorMs: number | null;
}

export async function fetchClubMessages(params: {
  channelType: ClubChannelType;
  peerUid?: string;
  beforeMs?: number;
  afterMs?: number;
  limit?: number;
  isKidsMode?: boolean;
}): Promise<ClubMessagesResponse> {
  const headers = await getBearerHeaders();
  const qs = new URLSearchParams();
  qs.set("channelType", params.channelType);
  if (params.peerUid) qs.set("peerUid", params.peerUid);
  if (typeof params.beforeMs === "number" && params.beforeMs > 0) {
    qs.set("beforeMs", String(params.beforeMs));
  }
  if (typeof params.afterMs === "number" && params.afterMs > 0) {
    qs.set("afterMs", String(params.afterMs));
  }
  if (typeof params.limit === "number" && params.limit > 0) {
    qs.set("limit", String(params.limit));
  }
  if (typeof params.isKidsMode === "boolean") {
    qs.set("kidsMode", params.isKidsMode ? "true" : "false");
  }
  const res = await fetch(buildApiUrl(`/api/club/messages?${qs.toString()}`), {
    method: "GET",
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as ClubMessagesResponse & {
    error?: string;
    kidsRestricted?: boolean;
  };
  if (!res.ok || !data.ok) {
    const err = new Error(data.error || "Gagal memuat pesan Club.") as Error & {
      kidsRestricted?: boolean;
    };
    if (data.kidsRestricted) err.kidsRestricted = true;
    throw err;
  }
  return data;
}

export async function sendClubMessage(params: {
  channelType: ClubChannelType;
  recipientUid?: string;
  recipientName?: string;
  langCode: string;
  content: string;
  isKidsMode?: boolean;
}): Promise<ClubMessage> {
  const headers = await getBearerHeaders();
  const res = await fetch(buildApiUrl("/api/club/messages"), {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: ClubMessage;
    error?: string;
    kidsRestricted?: boolean;
  };
  if (!res.ok || !data.ok || !data.message) {
    const err = new Error(data.error || "Gagal mengirim pesan.") as Error & {
      kidsRestricted?: boolean;
    };
    if (data.kidsRestricted) err.kidsRestricted = true;
    throw err;
  }
  return data.message;
}

export async function deleteClubMessage(params: {
  messageId: string;
  channelType?: ClubChannelType;
}): Promise<{ ok: true; messageId: string; channelType: ClubChannelType }> {
  const cleanId = params.messageId.trim();
  const channelType: ClubChannelType = params.channelType === "dm" ? "dm" : "group";
  if (!cleanId) {
    throw new Error("ID pesan tidak valid.");
  }
  const headers = await getBearerHeaders();
  const qs = new URLSearchParams({
    messageId: cleanId,
    channelType,
  });
  const res = await fetch(buildApiUrl(`/api/club/messages?${qs.toString()}`), {
    method: "DELETE",
    headers,
    body: JSON.stringify({
      messageId: cleanId,
      channelType,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    messageId?: string;
    channelType?: ClubChannelType;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus pesan.");
  }
  return {
    ok: true,
    messageId: data.messageId || cleanId,
    channelType: data.channelType === "dm" ? "dm" : channelType,
  };
}

export async function moderateClubUser(params: {
  action: "block" | "unblock" | "report";
  targetUid: string;
  targetName?: string;
  messageId?: string;
  reason?: string;
}): Promise<{
  ok: boolean;
  action: "block" | "unblock" | "report";
  blockedUids: string[];
  blockedPeers: ClubBlockedPeer[];
}> {
  const headers = await getBearerHeaders();
  const res = await fetch(buildApiUrl("/api/club/moderate"), {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    action?: "block" | "unblock" | "report";
    blockedUids?: string[];
    blockedPeers?: ClubBlockedPeer[];
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memproses aksi moderasi.");
  }
  return {
    ok: true,
    action: data.action || params.action,
    blockedUids: Array.isArray(data.blockedUids) ? data.blockedUids : [],
    blockedPeers: Array.isArray(data.blockedPeers) ? data.blockedPeers : [],
  };
}

export async function checkClubSentence(
  text: string,
  langCode: string
): Promise<ClubSentenceCheckResult> {
  hydrateClientCaches();
  const cleanText = text.trim();
  const cleanLang = (langCode || "en").trim().toLowerCase();
  const cacheKey = `${cleanLang}::${cleanText.toLowerCase()}`;

  const cached = memorySentenceCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const pending = inFlightSentenceChecks.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const headers = await getBearerHeaders();
      const res = await fetch(buildApiUrl("/api/club/check-sentence"), {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({ text: cleanText, langCode: cleanLang }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: ClubSentenceCheckResult;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.result) {
        throw new Error(data.error || "Gagal memeriksa kalimat.");
      }
      persistBoundedCache(
        memorySentenceCache,
        SENTENCE_CHECK_STORAGE_KEY,
        cacheKey,
        data.result,
        false
      );
      return data.result;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error("Pemeriksaan kalimat melebihi batas waktu.");
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  })();

  inFlightSentenceChecks.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightSentenceChecks.delete(cacheKey);
  }
}

export async function translateClubMessage(
  text: string,
  sourceLangCode: string,
  targetLangCode = "id"
): Promise<ClubTranslationResult> {
  hydrateClientCaches();
  const cleanText = text.trim();
  const sourceLang = (sourceLangCode || "en").trim().toLowerCase();
  const targetLang = (targetLangCode || "id").trim().toLowerCase();

  if (
    !cleanText ||
    isClubMessageSameLanguage({
      text: cleanText,
      senderLangCode: sourceLang,
      targetLangCode: targetLang,
    })
  ) {
    return {
      sourceText: cleanText,
      targetLangCode: targetLang,
      translatedText: cleanText,
      detectedLangCode: targetLang,
      sameLanguage: true,
      cached: true,
    };
  }

  const cacheKey = `${targetLang}::${cleanText.toLowerCase()}`;
  const cached = memoryTranslationCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const pending = inFlightTranslations.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      TRANSLATE_REQUEST_TIMEOUT_MS
    );
    try {
      const headers = await getBearerHeaders();
      const res = await fetch(buildApiUrl("/api/club/translate"), {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          text: cleanText,
          sourceLangCode: sourceLang,
          targetLangCode: targetLang,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: ClubTranslationResult;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.result) {
        throw new Error(data.error || "Gagal menerjemahkan pesan.");
      }
      persistBoundedCache(
        memoryTranslationCache,
        TRANSLATION_STORAGE_KEY,
        cacheKey,
        data.result,
        true
      );
      return data.result;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error("Waktu terjemahan habis. Ketuk Coba Lagi.");
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  })();

  inFlightTranslations.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightTranslations.delete(cacheKey);
  }
}

export async function fetchClubAvatars(
  uids: string[]
): Promise<Record<string, { dataUrl: string; version: number }>> {
  const cleanUids = Array.from(
    new Set(uids.map((u) => (u || "").trim()).filter(Boolean))
  ).slice(0, 60);
  if (cleanUids.length === 0) return {};

  try {
    const headers = await getBearerHeaders();
    const res = await fetch(buildApiUrl("/api/club/avatars"), {
      method: "POST",
      headers,
      body: JSON.stringify({ uids: cleanUids }),
    });
    if (!res.ok) return {};
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      avatars?: Record<string, { dataUrl?: unknown; version?: unknown }>;
    };
    if (!data.ok || !data.avatars || typeof data.avatars !== "object") {
      return {};
    }
    const result: Record<string, { dataUrl: string; version: number }> = {};
    for (const [uid, item] of Object.entries(data.avatars)) {
      if (
        item &&
        typeof item.dataUrl === "string" &&
        typeof item.version === "number"
      ) {
        result[uid] = {
          dataUrl: item.dataUrl,
          version: item.version,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

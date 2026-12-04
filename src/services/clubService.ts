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
const TRANSLATION_STORAGE_KEY = "superlingo_club_translation_cache_v1";

const memorySentenceCache = new Map<string, ClubSentenceCheckResult>();
const memoryTranslationCache = new Map<string, ClubTranslationResult>();
const inFlightSentenceChecks = new Map<string, Promise<ClubSentenceCheckResult>>();
const inFlightTranslations = new Map<string, Promise<ClubTranslationResult>>();

let storageHydrated = false;

function hydrateClientCaches(): void {
  if (storageHydrated || typeof window === "undefined") return;
  storageHydrated = true;
  try {
    const rawSentence = sessionStorage.getItem(SENTENCE_CHECK_STORAGE_KEY);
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
    const rawTrans = sessionStorage.getItem(TRANSLATION_STORAGE_KEY);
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
  value: T
): void {
  if (cache.size >= MAX_CLIENT_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
  if (typeof window === "undefined") return;
  try {
    const entries = Array.from(cache.entries()).slice(-MAX_CLIENT_CACHE_ENTRIES);
    sessionStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    // ignore quota errors
  }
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

export async function fetchClubSummary(): Promise<ClubSummaryResponse | null> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch(buildApiUrl("/api/club/summary"), {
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
}): Promise<ClubBootstrapResponse> {
  const headers = await getBearerHeaders();
  const qs = new URLSearchParams();
  if (params?.langCode) qs.set("langCode", params.langCode);
  if (params?.limit) qs.set("limit", String(params.limit));
  const url = buildApiUrl(`/api/club/bootstrap${qs.toString() ? `?${qs.toString()}` : ""}`);
  const res = await fetch(url, { method: "GET", headers });
  const data = (await res.json().catch(() => ({}))) as ClubBootstrapResponse & {
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat Superlingo Club.");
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
}): Promise<ClubHeartbeatResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch(buildApiUrl("/api/club/heartbeat"), {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as ClubHeartbeatResponse & {
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyinkronkan status online Club.");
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
  const res = await fetch(buildApiUrl(`/api/club/messages?${qs.toString()}`), {
    method: "GET",
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as ClubMessagesResponse & {
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat pesan Club.");
  }
  return data;
}

export async function sendClubMessage(params: {
  channelType: ClubChannelType;
  recipientUid?: string;
  recipientName?: string;
  langCode: string;
  content: string;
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
  };
  if (!res.ok || !data.ok || !data.message) {
    throw new Error(data.error || "Gagal mengirim pesan.");
  }
  return data.message;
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
    const headers = await getBearerHeaders();
    const res = await fetch(buildApiUrl("/api/club/check-sentence"), {
      method: "POST",
      headers,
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
      data.result
    );
    return data.result;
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
  const targetLang = (targetLangCode || "id").trim().toLowerCase();
  const cacheKey = `${targetLang}::${cleanText}`;

  const cached = memoryTranslationCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const pending = inFlightTranslations.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const headers = await getBearerHeaders();
    const res = await fetch(buildApiUrl("/api/club/translate"), {
      method: "POST",
      headers,
      body: JSON.stringify({
        text: cleanText,
        sourceLangCode,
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
      data.result
    );
    return data.result;
  })();

  inFlightTranslations.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightTranslations.delete(cacheKey);
  }
}

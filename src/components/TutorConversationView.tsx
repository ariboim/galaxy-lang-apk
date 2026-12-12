import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  Clock,
  Crown,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import { getVirtualKeyboardConfig } from "../data/virtualKeyboards";
import { buildApiUrl } from "../lib/api";
import { auth } from "../lib/firebase";
import type {
  ChatSuggestion,
  DifficultyLevel,
  LanguageItem,
  TutorMessage,
} from "../types";
import {
  getSpeechRecognitionCtor,
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
  type SpeechRecognitionInstance,
} from "../utils/speech";
import {
  applyVirtualBackspace,
  applyVirtualKeyInsertion,
  TutorVirtualKeyboard,
} from "./TutorVirtualKeyboard";

const TUTOR_TRIAL_LIMIT_SECONDS = 600; // 10 minutes cumulative free trial

interface QuotaSnapshot {
  usedSeconds: number;
  remainingSeconds: number;
  limitSeconds: number;
  isPremium: boolean;
  isExpired: boolean;
  blocked?: boolean;
}

interface TutorConversationViewProps {
  language: LanguageItem;
  level: DifficultyLevel;
  initialScenario?: { title: string; context: string } | null;
  userName?: string;
  userEmail?: string;
  userId?: string;
  isTrialAvailable?: boolean;
  isPaywalled?: boolean;
  requiresRegistration: boolean;
  hasActivePass: boolean;
  onConsumeTrial?: () => void;
  onAwardXp: (xp: number) => void;
  onOpenPaywall: () => void;
  onRequireRegistration: () => void;
  onTrialExhausted?: () => void;
}

const SCENARIOS = [
  {
    id: "free",
    title: "Obrolan Bebas",
    context:
      "Free-flowing casual chat (ngobrol ngalor-ngidul, curhat, cerita harian) in warm native style.",
  },
  {
    id: "cafe",
    title: "Neighborhood Café",
    context: "Ordering coffee and chatting casually with a friendly barista.",
  },
  {
    id: "friends",
    title: "Making Local Friends",
    context:
      "Meeting a friendly local at a weekend hangout and talking about hobbies.",
  },
  {
    id: "market",
    title: "Street Food Stall",
    context: "Asking what's fresh today and ordering local street food.",
  },
  {
    id: "transit",
    title: "Train Station",
    context: "Asking a local commuter if this platform goes downtown.",
  },
];

function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function readLocalQuotaCache(storageKey: string): {
  usedSeconds: number;
  updatedAtMs: number;
} {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { usedSeconds: 0, updatedAtMs: 0 };
    const parsed = JSON.parse(raw) as {
      usedSeconds?: unknown;
      updatedAtMs?: unknown;
    };
    const used =
      typeof parsed.usedSeconds === "number" && Number.isFinite(parsed.usedSeconds)
        ? Math.max(0, Math.min(TUTOR_TRIAL_LIMIT_SECONDS, Math.round(parsed.usedSeconds)))
        : 0;
    const updatedAt =
      typeof parsed.updatedAtMs === "number" && Number.isFinite(parsed.updatedAtMs)
        ? parsed.updatedAtMs
        : 0;
    return { usedSeconds: used, updatedAtMs: updatedAt };
  } catch {
    return { usedSeconds: 0, updatedAtMs: 0 };
  }
}

function writeLocalQuotaCache(
  storageKey: string,
  usedSeconds: number,
  updatedAtMs = Date.now()
): void {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        usedSeconds: Math.max(
          0,
          Math.min(TUTOR_TRIAL_LIMIT_SECONDS, Math.round(usedSeconds))
        ),
        updatedAtMs,
      })
    );
  } catch {
    // ignore storage errors
  }
}

async function getOptionalAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // continue without token
  }
  return headers;
}

export function TutorConversationView({
  language,
  level,
  initialScenario,
  userName,
  userEmail,
  userId,
  requiresRegistration,
  hasActivePass,
  onAwardXp,
  onOpenPaywall,
  onRequireRegistration,
  onTrialExhausted,
}: TutorConversationViewProps) {
  const [selectedScenario, setSelectedScenario] = useState(
    () => initialScenario || SCENARIOS[0]
  );
  const [tutorName, setTutorName] = useState("Elena");
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [loadingStart, setLoadingStart] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [inputText, setInputText] = useState("");
  const [showHints, setShowHints] = useState(true);
  const [expandedMistakes, setExpandedMistakes] = useState<Record<string, boolean>>({});
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const quotaStorageKey = useMemo(() => {
    const cleanEmail = (userEmail || "").trim().toLowerCase();
    if (cleanEmail) return `superlingo_tutor_quota_v1:${cleanEmail}`;
    if (userId) return `superlingo_tutor_quota_v1:${userId}`;
    return "superlingo_tutor_quota_v1:guest";
  }, [userEmail, userId]);

  const [quotaUsedSeconds, setQuotaUsedSeconds] = useState<number>(
    () => readLocalQuotaCache(quotaStorageKey).usedSeconds
  );
  const [quotaHydrated, setQuotaHydrated] = useState<boolean>(hasActivePass);
  const [serverIsPremium, setServerIsPremium] = useState<boolean>(false);

  const unsyncedDeltaRef = useRef<number>(0);
  const latestQuotaUsedRef = useRef<number>(quotaUsedSeconds);
  latestQuotaUsedRef.current = quotaUsedSeconds;
  const cachedAuthTokenRef = useRef<string>("");

  const effectiveIsPremium = hasActivePass || serverIsPremium;
  const remainingTrialSeconds = Math.max(
    0,
    TUTOR_TRIAL_LIMIT_SECONDS - quotaUsedSeconds
  );
  const isTrialExpired =
    !effectiveIsPremium && !requiresRegistration && remainingTrialSeconds <= 0;

  const onTrialExhaustedRef = useRef(onTrialExhausted);
  onTrialExhaustedRef.current = onTrialExhausted;
  const trialExhaustedReportedRef = useRef(false);

  useEffect(() => {
    if (!quotaHydrated) return;
    if (isTrialExpired) {
      if (!trialExhaustedReportedRef.current) {
        trialExhaustedReportedRef.current = true;
        onTrialExhaustedRef.current?.();
      }
    } else {
      trialExhaustedReportedRef.current = false;
    }
  }, [isTrialExpired, quotaHydrated]);

  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatFeedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const startRequestSeqRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const forceScrollNextRef = useRef(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const virtualKeyboard = useMemo(
    () => getVirtualKeyboardConfig(language.code),
    [language.code]
  );

  const resolvedUserName = useMemo(() => {
    const clean = (userName || "").trim();
    if (clean) return clean;
    const emailPrefix = (userEmail || "").split("@")[0]?.trim();
    return emailPrefix || "Sobat";
  }, [userName, userEmail]);

  useEffect(() => {
    setKeyboardOpen(false);
  }, [language.code]);

  useEffect(() => {
    if (initialScenario) {
      setSelectedScenario(initialScenario);
    }
  }, [initialScenario]);

  const applyServerQuota = useCallback(
    (quota?: Partial<QuotaSnapshot> | null) => {
      if (!quota) return;
      if (quota.isPremium) {
        setServerIsPremium(true);
        setQuotaHydrated(true);
        return;
      }
      if (typeof quota.usedSeconds === "number" && Number.isFinite(quota.usedSeconds)) {
        const clamped = Math.max(
          0,
          Math.min(TUTOR_TRIAL_LIMIT_SECONDS, Math.round(quota.usedSeconds))
        );
        setQuotaUsedSeconds((prev) => {
          const merged = Math.max(prev, clamped);
          writeLocalQuotaCache(quotaStorageKey, merged, Date.now());
          return merged;
        });
      }
      setQuotaHydrated(true);
    },
    [quotaStorageKey]
  );

  // Hydrate persistent cumulative quota on mount / user switch
  useEffect(() => {
    let active = true;
    const localCached = readLocalQuotaCache(quotaStorageKey);
    setQuotaUsedSeconds(localCached.usedSeconds);
    unsyncedDeltaRef.current = 0;

    if (requiresRegistration) {
      setQuotaHydrated(true);
      return;
    }

    if (hasActivePass) {
      setServerIsPremium(true);
      setQuotaHydrated(true);
      return;
    }

    const hydrateQuota = async () => {
      try {
        const headers = await getOptionalAuthHeaders();
        if (headers.Authorization) {
          cachedAuthTokenRef.current = headers.Authorization;
        }
        const res = await fetch(
          buildApiUrl(
            `/api/tutor/quota?clientUsedSeconds=${encodeURIComponent(
              localCached.usedSeconds
            )}&clientUpdatedAtMs=${encodeURIComponent(localCached.updatedAtMs)}`
          ),
          {
            method: "GET",
            headers,
          }
        );
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          quota?: QuotaSnapshot;
        };
        if (!active) return;
        if (data?.quota) {
          if (data.quota.isPremium) {
            setServerIsPremium(true);
          } else {
            const serverUsed = Math.max(
              0,
              Math.min(TUTOR_TRIAL_LIMIT_SECONDS, Math.round(data.quota.usedSeconds || 0))
            );
            setQuotaUsedSeconds(serverUsed);
            writeLocalQuotaCache(quotaStorageKey, serverUsed, Date.now());
          }
        }
      } catch {
        // Keep local cache when offline
      } finally {
        if (active) {
          setQuotaHydrated(true);
        }
      }
    };

    void hydrateQuota();
    return () => {
      active = false;
    };
  }, [hasActivePass, quotaStorageKey, requiresRegistration]);

  const flushQuotaDelta = useCallback(
    async (keepalive = false) => {
      const delta = unsyncedDeltaRef.current;
      if (delta <= 0 || effectiveIsPremium || requiresRegistration) {
        return;
      }
      unsyncedDeltaRef.current = 0;

      const payload = JSON.stringify({
        deltaSeconds: delta,
        clientUsedSeconds: latestQuotaUsedRef.current,
        clientUpdatedAtMs: Date.now(),
      });

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (cachedAuthTokenRef.current) {
        headers.Authorization = cachedAuthTokenRef.current;
      } else if (!keepalive) {
        try {
          const fresh = await auth.currentUser?.getIdToken();
          if (fresh) {
            cachedAuthTokenRef.current = `Bearer ${fresh}`;
            headers.Authorization = cachedAuthTokenRef.current;
          }
        } catch {
          // ignore
        }
      }

      try {
        const res = await fetch(buildApiUrl("/api/tutor/quota"), {
          method: "POST",
          headers,
          body: payload,
          keepalive,
        });
        if (!keepalive) {
          const data = (await res.json().catch(() => ({}))) as {
            quota?: QuotaSnapshot;
          };
          if (data?.quota) {
            applyServerQuota(data.quota);
          }
        }
      } catch {
        unsyncedDeltaRef.current += delta;
      }
    },
    [applyServerQuota, effectiveIsPremium, requiresRegistration]
  );

  // Active cumulative 1-second timer (only ticks while visible, active, and Free trial not expired)
  useEffect(() => {
    if (
      !quotaHydrated ||
      requiresRegistration ||
      effectiveIsPremium ||
      isTrialExpired ||
      loadingStart
    ) {
      return;
    }

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      if (latestQuotaUsedRef.current >= TUTOR_TRIAL_LIMIT_SECONDS) return;

      const nextUsed = Math.min(
        TUTOR_TRIAL_LIMIT_SECONDS,
        latestQuotaUsedRef.current + 1
      );
      latestQuotaUsedRef.current = nextUsed;
      setQuotaUsedSeconds(nextUsed);
      writeLocalQuotaCache(quotaStorageKey, nextUsed, Date.now());
      unsyncedDeltaRef.current += 1;

      if (
        unsyncedDeltaRef.current >= 10 ||
        nextUsed >= TUTOR_TRIAL_LIMIT_SECONDS
      ) {
        void flushQuotaDelta(false);
      }
    };

    const intervalId = window.setInterval(tick, 1000);
    const handleVisibilityOrHide = () => {
      if (document.visibilityState === "hidden") {
        void flushQuotaDelta(true);
      }
    };
    const handlePageHide = () => {
      void flushQuotaDelta(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
      window.removeEventListener("pagehide", handlePageHide);
      void flushQuotaDelta(true);
    };
  }, [
    effectiveIsPremium,
    flushQuotaDelta,
    isTrialExpired,
    loadingStart,
    quotaHydrated,
    quotaStorageKey,
    requiresRegistration,
  ]);

  const startConversation = useCallback(async () => {
    if (requiresRegistration || !quotaHydrated) return;
    if (
      !effectiveIsPremium &&
      latestQuotaUsedRef.current >= TUTOR_TRIAL_LIMIT_SECONDS
    ) {
      return;
    }

    const reqSeq = startRequestSeqRef.current + 1;
    startRequestSeqRef.current = reqSeq;

    stopSpeaking();
    setAudioStatus("idle");
    setAudioKey(null);
    setSending(false);
    setError(null);
    setInputText("");
    setExpandedMistakes({});
    setMessages([]);
    isNearBottomRef.current = true;
    forceScrollNextRef.current = true;
    setShowScrollToBottom(false);
    setLoadingStart(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22_000);

    try {
      const headers = await getOptionalAuthHeaders();
      if (headers.Authorization) {
        cachedAuthTokenRef.current = headers.Authorization;
      }
      const localCached = readLocalQuotaCache(quotaStorageKey);
      const res = await fetch(buildApiUrl("/api/tutor/scenario-start"), {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          languageCode: language.code,
          languageName: language.name,
          nativeName: language.nativeName,
          level,
          userName: resolvedUserName,
          scenarioTitle: selectedScenario.title,
          scenarioContext: selectedScenario.context,
          includeSuggestions: true,
          clientUsedSeconds: Math.max(
            latestQuotaUsedRef.current,
            localCached.usedSeconds
          ),
          clientUpdatedAtMs: localCached.updatedAtMs || Date.now(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        tutorName?: string;
        reply?: string;
        translationId?: string;
        suggestions?: ChatSuggestion[];
        quota?: QuotaSnapshot;
        code?: string;
        error?: string;
      };

      if (reqSeq !== startRequestSeqRef.current) return;

      if (data.quota) {
        applyServerQuota(data.quota);
      }

      if (!res.ok) {
        if (data.code === "TRIAL_EXPIRED") {
          setQuotaUsedSeconds(TUTOR_TRIAL_LIMIT_SECONDS);
          writeLocalQuotaCache(
            quotaStorageKey,
            TUTOR_TRIAL_LIMIT_SECONDS,
            Date.now()
          );
          return;
        }
        throw new Error(data.error || `Gagal memulai sesi AI Tutor (HTTP ${res.status}).`);
      }

      const nextTutorName = data.tutorName || "Elena";
      const openerText = typeof data.reply === "string" ? data.reply.trim() : "";
      if (!openerText) {
        throw new Error(
          "Balasan pembuka AI Tutor dari server kosong. Silakan tap Retry."
        );
      }
      const openerTranslation =
        typeof data.translationId === "string" ? data.translationId.trim() : "";
      const openerSuggestions = Array.isArray(data.suggestions)
        ? data.suggestions
        : [];

      setTutorName(nextTutorName);
      const opener: TutorMessage = {
        id: `tutor-${Date.now()}`,
        role: "tutor",
        text: openerText,
        translationId: openerTranslation,
        suggestions: openerSuggestions,
        timestamp: Date.now(),
      };
      setMessages([opener]);

      prefetchNativeAudio(
        [
          { text: opener.text, speechLang: language.speechLang },
          ...openerSuggestions.map((s) => ({
            text: s.target,
            speechLang: language.speechLang,
          })),
        ],
        4
      );
    } catch (err) {
      if (reqSeq !== startRequestSeqRef.current) return;
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setError(
        isAbort
          ? "Koneksi ke AI Tutor melebihi batas waktu. Silakan tap Retry."
          : err instanceof Error
            ? err.message
            : "Gagal terhubung ke AI Tutor. Silakan tap Retry."
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (reqSeq === startRequestSeqRef.current) {
        setLoadingStart(false);
      }
    }
  }, [
    applyServerQuota,
    effectiveIsPremium,
    language.code,
    language.greeting,
    language.greetingId,
    language.name,
    language.nativeName,
    language.speechLang,
    level,
    quotaHydrated,
    quotaStorageKey,
    requiresRegistration,
    resolvedUserName,
    selectedScenario.context,
    selectedScenario.title,
  ]);

  useEffect(() => {
    void startConversation();
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, [startConversation]);

  const scrollChatToBottom = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const container = chatFeedRef.current;
      if (!container) return;
      window.requestAnimationFrame(() => {
        const el = chatFeedRef.current;
        if (!el) return;
        el.scrollTo({
          top: el.scrollHeight,
          behavior,
        });
        isNearBottomRef.current = true;
        setShowScrollToBottom(false);
      });
    },
    []
  );

  const handleChatScroll = useCallback(() => {
    const el = chatFeedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom <= 88;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom(!nearBottom && messages.length > 1);
  }, [messages.length]);

  useEffect(() => {
    const container = chatFeedRef.current;
    if (!container) return;

    const shouldAutoScroll =
      forceScrollNextRef.current || isNearBottomRef.current;

    if (!shouldAutoScroll) {
      handleChatScroll();
      return;
    }

    const behavior: ScrollBehavior = messages.length <= 1 ? "auto" : "smooth";
    scrollChatToBottom(behavior);

    // Re-check after layout/Ideas bar/mistake cards finish settling
    const settleTimer = window.setTimeout(() => {
      if (forceScrollNextRef.current || isNearBottomRef.current) {
        scrollChatToBottom(behavior);
      }
      forceScrollNextRef.current = false;
    }, 90);

    return () => window.clearTimeout(settleTimer);
  }, [
    messages,
    sending,
    loadingStart,
    error,
    expandedMistakes,
    handleChatScroll,
    scrollChatToBottom,
  ]);

  useEffect(() => {
    const container = chatFeedRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (isNearBottomRef.current) {
        container.scrollTop = container.scrollHeight;
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [requiresRegistration]);

  const handleListen = useCallback(
    (key: string, textToSpeak: string, toggleIfActive = true) => {
      if (
        toggleIfActive &&
        audioKey === key &&
        (audioStatus === "playing" || audioStatus === "loading")
      ) {
        stopSpeaking();
        setAudioStatus("idle");
        setAudioKey(null);
        return;
      }

      setAudioKey(key);
      speakNativeText(
        textToSpeak,
        language.speechLang,
        () => {
          setAudioKey(key);
          setAudioStatus("playing");
        },
        () => {
          setAudioStatus("idle");
          setAudioKey(null);
        },
        {
          onLoading: () => {
            setAudioKey(key);
            setAudioStatus("loading");
          },
          onError: () => {
            setAudioStatus("idle");
            setAudioKey(null);
          },
        }
      );
    },
    [audioKey, audioStatus, language.speechLang]
  );

  const sendMessage = async (
    textOverride?: string,
    options?: { retryUserMsgId?: string }
  ) => {
    const text = (textOverride ?? inputText).trim();
    if (!text || sending || loadingStart) return;

    unlockSpeechAudio();

    if (requiresRegistration) {
      onRequireRegistration();
      return;
    }

    if (isTrialExpired) {
      onOpenPaywall();
      return;
    }

    const baseMessages = options?.retryUserMsgId
      ? messages.filter((m) => m.id !== options.retryUserMsgId)
      : messages;

    const now = Date.now();
    const userMsg: TutorMessage = {
      id: `user-${now}`,
      role: "user",
      text,
      timestamp: now,
    };

    const nextHistory = [...baseMessages, userMsg];
    const recentHistoryPayload = nextHistory
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    forceScrollNextRef.current = true;
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    setMessages(nextHistory);
    setInputText("");
    setError(null);
    setSending(true);

    const deltaToSync = unsyncedDeltaRef.current;
    unsyncedDeltaRef.current = 0;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22_000);
    let receivedHttpResponse = false;

    try {
      const headers = await getOptionalAuthHeaders();
      if (headers.Authorization) {
        cachedAuthTokenRef.current = headers.Authorization;
      }
      const localCached = readLocalQuotaCache(quotaStorageKey);
      const res = await fetch(buildApiUrl("/api/tutor/chat"), {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          languageCode: language.code,
          languageName: language.name,
          nativeName: language.nativeName,
          level,
          userName: resolvedUserName,
          scenarioTitle: selectedScenario.title,
          scenarioContext: selectedScenario.context,
          history: recentHistoryPayload,
          userMessage: text,
          includeSuggestions: true,
          deltaSeconds: deltaToSync,
          clientUsedSeconds: Math.max(
            latestQuotaUsedRef.current,
            localCached.usedSeconds
          ),
          clientUpdatedAtMs: localCached.updatedAtMs || Date.now(),
        }),
      });
      receivedHttpResponse = true;

      const result = (await res.json().catch(() => ({}))) as {
        tutorName?: string;
        reply?: string;
        translationId?: string;
        hasMistake?: boolean;
        mistakeExplanation?: string;
        nativeSuggestion?: string;
        xpEarned?: number;
        suggestions?: ChatSuggestion[];
        quota?: QuotaSnapshot;
        code?: string;
        error?: string;
      };

      if (result.quota) {
        applyServerQuota(result.quota);
      }

      if (!res.ok) {
        if (result.code === "TRIAL_EXPIRED") {
          setQuotaUsedSeconds(TUTOR_TRIAL_LIMIT_SECONDS);
          writeLocalQuotaCache(
            quotaStorageKey,
            TUTOR_TRIAL_LIMIT_SECONDS,
            Date.now()
          );
          return;
        }
        throw new Error(
          result.error || `Gagal mendapatkan balasan AI Tutor (HTTP ${res.status}).`
        );
      }

      const replyId = `tutor-${Date.now()}`;
      const replyText = typeof result.reply === "string" ? result.reply.trim() : "";
      if (!replyText) {
        throw new Error(
          "Balasan AI Tutor dari server kosong atau tidak valid. Silakan tap Retry."
        );
      }

      const suggestions = Array.isArray(result.suggestions)
        ? result.suggestions
        : [];
      const tutorReply: TutorMessage = {
        id: replyId,
        role: "tutor",
        text: replyText,
        translationId:
          typeof result.translationId === "string" ? result.translationId.trim() : "",
        hasMistake: Boolean(result.hasMistake),
        mistakeExplanation: result.mistakeExplanation || "",
        nativeSuggestion: result.nativeSuggestion || "",
        suggestions,
        timestamp: Date.now(),
      };

      if (result.tutorName) {
        setTutorName(result.tutorName);
      }

      if (isNearBottomRef.current) {
        forceScrollNextRef.current = true;
      }
      setMessages((prev) => [...prev, tutorReply]);
      if (tutorReply.hasMistake) {
        setExpandedMistakes((prev) => ({ ...prev, [tutorReply.id]: true }));
      }

      onAwardXp(
        typeof result.xpEarned === "number" && result.xpEarned > 0
          ? result.xpEarned
          : 15
      );

      // Prefetch audio silently in background so the bubble stays cleanly ready ("Tap to Listen")
      // instead of blocking or showing "Memuat..." after async chat fetch.
      const audioQueue = [
        { text: replyText, speechLang: language.speechLang },
        ...(tutorReply.nativeSuggestion
          ? [{ text: tutorReply.nativeSuggestion, speechLang: language.speechLang }]
          : []),
        ...suggestions.map((s) => ({
          text: s.target,
          speechLang: language.speechLang,
        })),
      ];
      prefetchNativeAudio(audioQueue, 5);
    } catch (err) {
      if (!receivedHttpResponse && deltaToSync > 0) {
        unsyncedDeltaRef.current += deltaToSync;
      }
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setError(
        isAbort
          ? "Respons AI Tutor melebihi batas waktu. Silakan tap Retry."
          : err instanceof Error
            ? err.message
            : "Gagal terhubung ke AI Tutor. Silakan tap Retry."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
    }
  };

  const handleToggleSpeech = () => {
    if (isTrialExpired) {
      onOpenPaywall();
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError(
        "Speech recognition isn't supported in this browser — ketik pesanmu di bawah."
      );
      return;
    }

    setSpeechError(null);
    const recognition = new Ctor();
    recognition.lang = language.speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInputText(transcript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setSpeechError(
        event.error === "not-allowed"
          ? "Akses mikrofon diblokir. Anda tetap dapat mengetik balasan di bawah."
          : "Suara kurang jelas — silakan tap lagi atau ketik pesan."
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleVirtualKeyInsert = (key: string) => {
    if (isTrialExpired || sending) return;
    const inputEl = inputRef.current;
    const { nextText, nextCursorPos } = applyVirtualKeyInsertion({
      currentText: inputText,
      key,
      isHangulComposer: virtualKeyboard?.isHangulComposer,
      selectionStart: inputEl?.selectionStart ?? null,
      selectionEnd: inputEl?.selectionEnd ?? null,
    });
    setInputText(nextText);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        if (!virtualKeyboard?.isHangulComposer) {
          inputRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
        }
      }
    });
  };

  const handleVirtualSpace = () => {
    if (isTrialExpired || sending) return;
    const inputEl = inputRef.current;
    const { nextText, nextCursorPos } = applyVirtualKeyInsertion({
      currentText: inputText,
      key: " ",
      isHangulComposer: false,
      selectionStart: inputEl?.selectionStart ?? null,
      selectionEnd: inputEl?.selectionEnd ?? null,
    });
    setInputText(nextText);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    });
  };

  const handleVirtualBackspace = () => {
    if (isTrialExpired || sending) return;
    const inputEl = inputRef.current;
    const { nextText, nextCursorPos } = applyVirtualBackspace({
      currentText: inputText,
      isHangulComposer: virtualKeyboard?.isHangulComposer,
      selectionStart: inputEl?.selectionStart ?? null,
      selectionEnd: inputEl?.selectionEnd ?? null,
    });
    setInputText(nextText);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        if (!virtualKeyboard?.isHangulComposer) {
          inputRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
        }
      }
    });
  };

  const latestTutorMsg = [...messages].reverse().find((m) => m.role === "tutor");

  return (
    <section className="w-full min-w-0 max-w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 flex flex-col h-[calc(100dvh-9rem)] sm:h-[calc(100dvh-10.5rem)] lg:h-[calc(100dvh-7.5rem)] min-h-[480px] lg:max-h-[820px] overflow-hidden">
      {/* Compact Header */}
      <div className="shrink-0 px-3 py-2 sm:px-5 sm:py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl overflow-hidden bg-sky-100 border border-sky-200 shrink-0 flex items-center justify-center">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/superlingo_tutor_avatar.jpg"
                alt="Superlingo Native AI Tutor"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display font-bold text-sky-700 text-base sm:text-lg">
                {tutorName[0]}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate leading-tight">
              {tutorName} · {language.flag} {language.name} Native Tutor
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 mt-0.5">
              <span className="truncate">
                {selectedScenario.title} ·{" "}
                {level === "kids"
                  ? "For Kids"
                  : level.charAt(0).toUpperCase() + level.slice(1)}
              </span>
              {!requiresRegistration && (
                <span
                  className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                    effectiveIsPremium
                      ? "text-emerald-700"
                      : isTrialExpired
                        ? "text-rose-600"
                        : remainingTrialSeconds <= 120
                          ? "text-amber-600"
                          : "text-sky-700"
                  }`}
                >
                  {effectiveIsPremium ? (
                    <>
                      <Crown className="w-3 h-3 shrink-0" />
                      <span>Unlimited · PREMIUM</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        {isTrialExpired
                          ? "Trial Habis (00:00)"
                          : `Sisa Trial: ${formatMmSs(remainingTrialSeconds)}`}
                      </span>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {showHints ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>{showHints ? "Hide Hints" : "Show Hints"}</span>
          </button>

          <button
            type="button"
            onClick={() => void startConversation()}
            disabled={loadingStart || isTrialExpired || requiresRegistration}
            className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingStart ? "animate-spin" : ""}`}
            />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Topic / Conversation Mode Switcher */}
      <div className="w-full min-w-0 max-w-full shrink-0 px-2.5 sm:px-5 py-1.5 sm:py-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1.5 overflow-x-auto">
        {SCENARIOS.map((sc) => {
          const active = selectedScenario.title === sc.title;
          return (
            <button
              key={sc.id}
              type="button"
              disabled={isTrialExpired}
              onClick={() => setSelectedScenario(sc)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                active
                  ? "bg-sky-500 text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
              }`}
            >
              {sc.title}
            </button>
          );
        })}
      </div>

      {/* Registration Gate or Chat Feed */}
      {requiresRegistration ? (
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-900">
              Daftar Akun untuk Free Trial AI Tutor
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Masuk atau daftar akun Superlingo untuk membuka kuota Free Trial AI
              Tutor 10 menit dalam bahasa {language.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireRegistration}
            className="px-7 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
          >
            Daftar / Masuk Sekarang
          </button>
        </div>
      ) : (
        <>
          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              ref={chatFeedRef}
              onScroll={handleChatScroll}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 sm:p-5 space-y-3 sm:space-y-4"
            >
            {loadingStart ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="w-7 h-7 text-sky-500 animate-spin mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  {tutorName} sedang menyapa {resolvedUserName}...
                </p>
              </div>
            ) : messages.length === 0 && isTrialExpired ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-3xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Kuota Free Trial 10 Menit Telah Habis
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Halo {resolvedUserName}, kuota waktu percakapan Free Trial Anda
                  (10 menit kumulatif) sudah habis. Upgrade ke Superlingo PREMIUM
                  untuk chat sepuasnya tanpa batas waktu.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isTutor = msg.role === "tutor";
                const mistakeOpen = Boolean(expandedMistakes[msg.id]);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isTutor ? "items-start" : "items-end"
                    } space-y-2`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed ${
                        isTutor
                          ? "bg-sky-50 border border-sky-200 text-slate-900 rounded-tl-sm"
                          : "bg-sky-500 text-white rounded-tr-sm"
                      }`}
                    >
                      <p className="font-medium whitespace-pre-wrap">{msg.text}</p>

                      {isTutor && showHints && msg.translationId && (
                        <p className="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-200/70">
                          {msg.translationId}
                        </p>
                      )}

                      {isTutor && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {(() => {
                            const isMsgLoading =
                              audioKey === msg.id && audioStatus === "loading";
                            const isMsgPlaying =
                              audioKey === msg.id && audioStatus === "playing";
                            return (
                              <button
                                type="button"
                                onClick={() => handleListen(msg.id, msg.text)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                  isMsgPlaying
                                    ? "bg-sky-600 text-white border-sky-700"
                                    : isMsgLoading
                                      ? "bg-sky-100 text-sky-800 border-sky-300"
                                      : "bg-white text-sky-700 border-sky-200 hover:bg-sky-100"
                                }`}
                              >
                                {isMsgLoading ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Volume2
                                    className={`w-3.5 h-3.5 ${
                                      isMsgPlaying ? "animate-pulse" : ""
                                    }`}
                                  />
                                )}
                                <span>
                                  {isMsgLoading
                                    ? "Memuat..."
                                    : isMsgPlaying
                                      ? "Memutar · Stop"
                                      : "Tap to Listen"}
                                </span>
                              </button>
                            );
                          })()}

                          {msg.hasMistake && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMistakes((prev) => ({
                                  ...prev,
                                  [msg.id]: !prev[msg.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-bold cursor-pointer"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                              <span>
                                {mistakeOpen ? "Hide Tip" : "Explain My Mistake"}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isTutor && msg.hasMistake && mistakeOpen && (
                      <div className="max-w-[92%] sm:max-w-[82%] p-3 sm:p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-slate-700 space-y-1.5">
                        <p className="font-extrabold text-amber-900">
                          Tips Biar Makin Natural
                        </p>
                        {msg.mistakeExplanation && (
                          <p className="leading-relaxed">{msg.mistakeExplanation}</p>
                        )}
                        {msg.nativeSuggestion && (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <p className="font-bold text-sky-800">
                              Native phrasing: &quot;{msg.nativeSuggestion}&quot;
                            </p>
                            {(() => {
                              const sugKey = `suggestion-${msg.id}`;
                              const isSugPlaying =
                                audioKey === sugKey && audioStatus === "playing";
                              const isSugLoading =
                                audioKey === sugKey && audioStatus === "loading";
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleListen(sugKey, msg.nativeSuggestion!)
                                  }
                                  aria-label="Listen to native suggestion"
                                  className={`p-1.5 rounded-lg border shrink-0 transition-colors cursor-pointer ${
                                    isSugPlaying
                                      ? "bg-sky-600 border-sky-700 text-white"
                                      : "bg-white border-amber-200 text-sky-700 hover:bg-sky-50"
                                  }`}
                                >
                                  {isSugLoading ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
                <span>{tutorName} sedang mengetik balasan...</span>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="leading-relaxed">{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (messages.length === 0) {
                      void startConversation();
                    } else {
                      const lastUser = [...messages]
                        .reverse()
                        .find((m) => m.role === "user");
                      if (lastUser) {
                        void sendMessage(lastUser.text, {
                          retryUserMsgId: lastUser.id,
                        });
                      } else {
                        void startConversation();
                      }
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}
            </div>

            {showScrollToBottom && !loadingStart && (
              <button
                type="button"
                onClick={() => scrollChatToBottom("smooth")}
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-900 text-white text-[11px] font-bold shadow-md backdrop-blur-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                <span>Ke pesan terbaru</span>
              </button>
            )}
          </div>

          {/* Upgrade Paywall Lock Banner when 10-minute Cumulative Free Trial is Exhausted */}
          {isTrialExpired && (
            <div className="shrink-0 mx-3 sm:mx-4 mb-2 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-sky-50 to-emerald-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Waktu Free Trial AI Tutor (10 Menit) Habis</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-600">
                  Upgrade ke paket PREMIUM Superlingo agar bisa lanjut ngobrol tanpa batas dengan AI Tutor.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPaywall}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold border-b-2 border-emerald-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Upgrade PREMIUM</span>
              </button>
            </div>
          )}

          {/* Quick Reply Ideas */}
          {!sending &&
            !loadingStart &&
            !isTrialExpired &&
            latestTutorMsg?.suggestions &&
            latestTutorMsg.suggestions.length > 0 && (
              <div className="w-full min-w-0 max-w-full shrink-0 px-2.5 sm:px-5 py-1.5 sm:py-2 border-t border-slate-100 bg-slate-50/50 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-400 shrink-0">
                  Ideas:
                </span>
                {latestTutorMsg.suggestions.map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void sendMessage(sug.target)}
                    className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:bg-sky-50 text-left shrink-0 flex flex-col justify-center transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-800 whitespace-nowrap">
                      {sug.target}
                    </p>
                    {showHints && sug.indonesian && (
                      <p className="text-[11px] text-slate-500 whitespace-nowrap">
                        {sug.indonesian}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}

          {/* Adaptive Virtual Keyboard (only rendered when target language uses non-ASCII / diacritics / non-Latin scripts) */}
          {virtualKeyboard && !isTrialExpired && (
            <TutorVirtualKeyboard
              languageName={language.name}
              config={virtualKeyboard}
              isOpen={keyboardOpen}
              disabled={sending || loadingStart || isTrialExpired}
              onToggleOpen={() => setKeyboardOpen((v) => !v)}
              onInsertKey={handleVirtualKeyInsert}
              onInsertSpace={handleVirtualSpace}
              onBackspace={handleVirtualBackspace}
            />
          )}

          {/* Input & Tap to Speak Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="shrink-0 px-2.5 py-2 sm:p-3.5 border-t border-slate-200 bg-white space-y-1.5"
          >
            {speechError && (
              <p className="text-xs text-amber-700 font-medium px-1">
                {speechError}
              </p>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={isTrialExpired || loadingStart}
                onClick={handleToggleSpeech}
                title={speechSupported ? "Tap to Speak" : "Voice fallback"}
                className={`h-10 sm:h-11 px-3 sm:px-3.5 rounded-xl sm:rounded-2xl font-bold text-xs inline-flex items-center gap-1.5 border-b-4 transition-all shrink-0 cursor-pointer disabled:opacity-50 ${
                  isListening
                    ? "bg-rose-500 border-rose-700 text-white"
                    : "bg-sky-100 border-sky-300 text-sky-800 hover:bg-sky-200"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {isListening ? "Stop" : "Tap to Speak"}
                </span>
              </button>

              <input
                ref={inputRef}
                type="text"
                dir={virtualKeyboard?.dir || "ltr"}
                disabled={isTrialExpired || loadingStart}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  isTrialExpired
                    ? "Trial habis — Upgrade PREMIUM"
                    : `Tulis pesan (${language.name})...`
                }
                className="flex-1 min-w-0 h-10 sm:h-11 px-3 sm:px-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 disabled:bg-slate-100 disabled:text-slate-400"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || sending || isTrialExpired || loadingStart}
                aria-label="Send reply"
                className="h-10 w-10 sm:h-11 sm:w-auto sm:min-w-[46px] sm:px-4 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white border-b-4 border-sky-700 flex items-center justify-center transition-all shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}

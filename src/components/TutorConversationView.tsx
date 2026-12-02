import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Volume2,
} from "lucide-react";
import { buildApiUrl } from "../lib/api";
import type {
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

interface TutorConversationViewProps {
  language: LanguageItem;
  level: DifficultyLevel;
  initialScenario?: { title: string; context: string } | null;
  isTrialAvailable: boolean;
  isPaywalled: boolean;
  requiresRegistration: boolean;
  hasActivePass: boolean;
  onConsumeTrial: () => void;
  onAwardXp: (xp: number) => void;
  onOpenPaywall: () => void;
  onRequireRegistration: () => void;
}

const SCENARIOS = [
  {
    id: "cafe",
    title: "Neighborhood Café",
    context: "Ordering coffee and chatting casually with a friendly barista.",
  },
  {
    id: "friends",
    title: "Making Local Friends",
    context: "Meeting a friendly local at a weekend hangout and talking about hobbies.",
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

export function TutorConversationView({
  language,
  level,
  initialScenario,
  isTrialAvailable,
  isPaywalled,
  requiresRegistration,
  hasActivePass,
  onConsumeTrial,
  onAwardXp,
  onOpenPaywall,
  onRequireRegistration,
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
  const [trialTurnsUsed, setTrialTurnsUsed] = useState(0);

  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [ideasLoading, setIdeasLoading] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const requestGenRef = useRef(0);
  const activeFetchAbortRef = useRef<AbortController | null>(null);
  const ideasAbortRef = useRef<AbortController | null>(null);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    if (initialScenario) {
      setSelectedScenario(initialScenario);
    }
  }, [initialScenario]);

  const fetchIdeasForMessage = useCallback(
    async (
      messageId: string,
      lastTutorMessage: string,
      historySnapshot: Array<{ role: "tutor" | "user"; text: string }>,
      gen: number
    ) => {
      ideasAbortRef.current?.abort();
      const controller = new AbortController();
      ideasAbortRef.current = controller;
      const timerId = window.setTimeout(() => controller.abort(), 10_000);
      setIdeasLoading(true);

      try {
        const res = await fetch(buildApiUrl("/api/tutor/ideas"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            languageName: language.name,
            level,
            scenarioTitle: selectedScenario.title,
            lastTutorMessage,
            history: historySnapshot.slice(-4),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          suggestions?: Array<{ target: string; indonesian: string }>;
        };
        if (requestGenRef.current !== gen || controller.signal.aborted) return;

        const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];
        if (suggestions.length > 0) {
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, suggestions } : m))
          );
          prefetchNativeAudio(
            suggestions.map((s) => ({
              text: s.target,
              speechLang: language.speechLang,
            })),
            3
          );
        }
      } catch {
        // Ideas load silently in background; never block or error out main chat
      } finally {
        window.clearTimeout(timerId);
        if (ideasAbortRef.current === controller) {
          ideasAbortRef.current = null;
          if (requestGenRef.current === gen) {
            setIdeasLoading(false);
          }
        }
      }
    },
    [language.name, language.speechLang, level, selectedScenario.title]
  );

  const startConversation = useCallback(async () => {
    if (isPaywalled || requiresRegistration) return;

    requestGenRef.current += 1;
    const gen = requestGenRef.current;
    activeFetchAbortRef.current?.abort();
    ideasAbortRef.current?.abort();

    const controller = new AbortController();
    activeFetchAbortRef.current = controller;
    const timerId = window.setTimeout(() => controller.abort(), 16_000);

    setLoadingStart(true);
    setSending(false);
    setIdeasLoading(false);
    setError(null);
    setMessages([]);
    setExpandedMistakes({});

    try {
      const res = await fetch(buildApiUrl("/api/tutor/scenario-start"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          languageName: language.name,
          nativeName: language.nativeName,
          speechLang: language.speechLang,
          level,
          scenarioTitle: selectedScenario.title,
          scenarioContext: selectedScenario.context,
          includeSuggestions: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start AI tutor.");
      }
      if (requestGenRef.current !== gen) return;

      if (data.tutorName) setTutorName(data.tutorName);
      const openerId = `tutor-${Date.now()}`;
      const openerText = data.reply || language.greeting;
      const opener: TutorMessage = {
        id: openerId,
        role: "tutor",
        text: openerText,
        translationId: data.translationId || language.greetingId,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        timestamp: Date.now(),
      };
      setMessages([opener]);
      setLoadingStart(false);

      prefetchNativeAudio(
        [{ text: opener.text, speechLang: language.speechLang }],
        1
      );

      if (!opener.suggestions || opener.suggestions.length === 0) {
        void fetchIdeasForMessage(
          openerId,
          openerText,
          [{ role: "tutor", text: openerText }],
          gen
        );
      }
    } catch (err) {
      if (requestGenRef.current !== gen) return;
      const isTimeout = err instanceof Error && err.name === "AbortError";
      setError(
        isTimeout
          ? "Koneksi ke AI Tutor melebihi batas waktu. Silakan tap Retry."
          : err instanceof Error
            ? err.message
            : "Failed to reach Superlingo AI tutor."
      );
    } finally {
      window.clearTimeout(timerId);
      if (activeFetchAbortRef.current === controller) {
        activeFetchAbortRef.current = null;
      }
      if (requestGenRef.current === gen) {
        setLoadingStart(false);
      }
    }
  }, [
    fetchIdeasForMessage,
    isPaywalled,
    requiresRegistration,
    language.greeting,
    language.greetingId,
    language.name,
    language.nativeName,
    language.speechLang,
    level,
    selectedScenario,
  ]);

  useEffect(() => {
    startConversation();
    return () => {
      requestGenRef.current += 1;
      activeFetchAbortRef.current?.abort();
      ideasAbortRef.current?.abort();
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, [startConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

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

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? inputText).trim();
    if (!text || sending) return;

    unlockSpeechAudio();

    if (requiresRegistration) {
      onRequireRegistration();
      return;
    }

    if (isPaywalled) {
      onOpenPaywall();
      return;
    }

    const userMsg: TutorMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    const recentHistoryPayload = nextHistory
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    requestGenRef.current += 1;
    const gen = requestGenRef.current;
    activeFetchAbortRef.current?.abort();
    ideasAbortRef.current?.abort();
    setIdeasLoading(false);

    const controller = new AbortController();
    activeFetchAbortRef.current = controller;
    const timerId = window.setTimeout(() => controller.abort(), 16_000);

    setMessages(nextHistory);
    setInputText("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch(buildApiUrl("/api/tutor/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          languageName: language.name,
          nativeName: language.nativeName,
          speechLang: language.speechLang,
          level,
          scenarioTitle: selectedScenario.title,
          scenarioContext: selectedScenario.context,
          history: recentHistoryPayload,
          userMessage: text,
          includeSuggestions: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Tutor reply failed.");
      }
      if (requestGenRef.current !== gen) return;

      const replyId = `tutor-${Date.now()}`;
      const tutorReply: TutorMessage = {
        id: replyId,
        role: "tutor",
        text: data.reply,
        translationId: data.translationId,
        hasMistake: Boolean(data.hasMistake),
        mistakeExplanation: data.mistakeExplanation || "",
        nativeSuggestion: data.nativeSuggestion || "",
        pronunciationTip: data.pronunciationTip || "",
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, tutorReply]);
      setSending(false);
      if (data.hasMistake) {
        setExpandedMistakes((prev) => ({ ...prev, [tutorReply.id]: true }));
      }
      onAwardXp(typeof data.xpEarned === "number" ? data.xpEarned : 20);

      // Speak tutor reply aloud immediately; prefetch correction if present
      handleListen(tutorReply.id, data.reply, false);
      if (tutorReply.nativeSuggestion) {
        prefetchNativeAudio(
          [{ text: tutorReply.nativeSuggestion, speechLang: language.speechLang }],
          1
        );
      }

      if (!tutorReply.suggestions || tutorReply.suggestions.length === 0) {
        void fetchIdeasForMessage(
          replyId,
          data.reply,
          [...recentHistoryPayload, { role: "tutor", text: data.reply }],
          gen
        );
      }

      if (isTrialAvailable && !hasActivePass) {
        const nextTurns = trialTurnsUsed + 1;
        setTrialTurnsUsed(nextTurns);
        if (nextTurns >= 3) {
          onConsumeTrial();
        }
      }
    } catch (err) {
      if (requestGenRef.current !== gen) return;
      const isTimeout = err instanceof Error && err.name === "AbortError";
      setError(
        isTimeout
          ? "Balasan AI Tutor melebihi batas waktu. Silakan tap Retry."
          : err instanceof Error
            ? err.message
            : "Failed to send message."
      );
    } finally {
      window.clearTimeout(timerId);
      if (activeFetchAbortRef.current === controller) {
        activeFetchAbortRef.current = null;
      }
      if (requestGenRef.current === gen) {
        setSending(false);
      }
    }
  };

  const handleToggleSpeech = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError("Speech recognition isn't supported in this browser — type your message below.");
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
          ? "Microphone access was blocked. You can still type your reply below."
          : "Didn't catch that clearly — tap again or type."
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const latestTutorMsg = [...messages].reverse().find((m) => m.role === "tutor");

  return (
    <section className="bg-white rounded-3xl border border-slate-200 flex flex-col h-[calc(100dvh-14.5rem)] lg:h-[calc(100dvh-7.5rem)] min-h-[420px] overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl overflow-hidden bg-sky-100 border border-sky-200 shrink-0 flex items-center justify-center">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/superlingo_tutor_avatar.jpg"
                alt="Superlingo Native AI Tutor"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display font-bold text-sky-700 text-lg">
                {tutorName[0]}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              {tutorName} · {language.flag} {language.name} Native Tutor
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {selectedScenario.title} · {level.charAt(0).toUpperCase() + level.slice(1)}
              {isTrialAvailable && !hasActivePass
                ? ` · Trial: ${Math.max(0, 3 - trialTurnsUsed)} turns left`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {showHints ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showHints ? "Hide Hints" : "Show Hints"}</span>
          </button>

          <button
            type="button"
            onClick={startConversation}
            disabled={loadingStart || isPaywalled || requiresRegistration}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStart ? "animate-spin" : ""}`} />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Scenario Switcher */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1.5 overflow-x-auto">
        {SCENARIOS.map((sc) => {
          const active = selectedScenario.title === sc.title;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedScenario(sc)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

      {/* Registration Gate, Paywall Lock, or Chat Feed */}
      {requiresRegistration ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-900">
              Daftar Akun untuk Free Trial AI Tutor
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pengguna wajib mendaftar dan memverifikasi akun terlebih dahulu sebelum memulai 1x Free Trial latihan bicara AI Tutor {language.name} di Superlingo.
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
      ) : isPaywalled ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-900">
              Your Free Trial Has Ended
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Dapatkan akses penuh latihan bicara AI, koreksi natural, dan semua unit{" "}
              {language.name} dengan paket berlangganan Superlingo Pass.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPaywall}
            className="px-7 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
          >
            Berlangganan Superlingo Pass · Mulai Rp 150.000
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {loadingStart ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="w-7 h-7 text-sky-500 animate-spin mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  {tutorName} is joining the chat...
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isTutor = msg.role === "tutor";
                const mistakeOpen = Boolean(expandedMistakes[msg.id]);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isTutor ? "items-start" : "items-end"} space-y-2`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isTutor
                          ? "bg-sky-50 border border-sky-200 text-slate-900 rounded-tl-sm"
                          : "bg-sky-500 text-white rounded-tr-sm"
                      }`}
                    >
                      <p className="font-medium">{msg.text}</p>

                      {isTutor && showHints && msg.translationId && (
                        <p className="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-200/70">
                          {msg.translationId}
                        </p>
                      )}

                      {isTutor && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {(() => {
                            const isMsgLoading = audioKey === msg.id && audioStatus === "loading";
                            const isMsgPlaying = audioKey === msg.id && audioStatus === "playing";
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
                                    className={`w-3.5 h-3.5 ${isMsgPlaying ? "animate-pulse" : ""}`}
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
                              <span>{mistakeOpen ? "Hide Tip" : "Explain My Mistake"}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isTutor && msg.hasMistake && mistakeOpen && (
                      <div className="max-w-[88%] sm:max-w-[78%] p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-slate-700 space-y-1.5">
                        <p className="font-extrabold text-amber-900">
                          Tips Biar Makin Natural
                        </p>
                        <p className="leading-relaxed">{msg.mistakeExplanation}</p>
                        {msg.nativeSuggestion && (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <p className="font-bold text-sky-800">
                              Native phrasing: "{msg.nativeSuggestion}"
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
                                  onClick={() => handleListen(sugKey, msg.nativeSuggestion!)}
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
                <span>{tutorName} is replying...</span>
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
                      startConversation();
                    } else {
                      const lastUser = [...messages].reverse().find((m) => m.role === "user");
                      if (lastUser) {
                        setMessages((prev) => prev.filter((m) => m.id !== lastUser.id));
                        sendMessage(lastUser.text);
                      } else {
                        startConversation();
                      }
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick Reply Ideas */}
          {!sending &&
            !loadingStart &&
            ((latestTutorMsg?.suggestions && latestTutorMsg.suggestions.length > 0) ||
              ideasLoading) && (
              <div className="px-4 sm:px-5 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center gap-2 overflow-x-auto">
                <span className="text-xs font-semibold text-slate-400 shrink-0">Ideas:</span>
                {latestTutorMsg?.suggestions && latestTutorMsg.suggestions.length > 0 ? (
                  latestTutorMsg.suggestions.map((sug, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(sug.target)}
                      className="px-3 py-1.5 rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:bg-sky-50 text-left shrink-0 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-bold text-slate-800 whitespace-nowrap">
                        {sug.target}
                      </p>
                      {showHints && (
                        <p className="text-[11px] text-slate-500 whitespace-nowrap">
                          {sug.indonesian}
                        </p>
                      )}
                    </button>
                  ))
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 py-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Menyiapkan ide balasan...</span>
                  </span>
                )}
              </div>
            )}

          {/* Input & Tap to Speak Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 sm:p-4 border-t border-slate-200 bg-white space-y-2"
          >
            {speechError && (
              <p className="text-xs text-amber-700 font-medium px-1">{speechError}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSpeech}
                title={speechSupported ? "Tap to Speak" : "Voice fallback"}
                className={`min-h-[46px] px-3.5 rounded-2xl font-bold text-xs inline-flex items-center gap-1.5 border-b-4 transition-all shrink-0 cursor-pointer ${
                  isListening
                    ? "bg-rose-500 border-rose-700 text-white"
                    : "bg-sky-100 border-sky-300 text-sky-800 hover:bg-sky-200"
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span className="hidden sm:inline">
                  {isListening ? "Stop" : "Tap to Speak"}
                </span>
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Reply in ${language.name} (or tap mic)...`}
                className="flex-1 h-11 px-4 rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-500"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || sending}
                aria-label="Send reply"
                className="min-h-[46px] min-w-[46px] px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white border-b-4 border-sky-700 flex items-center justify-center transition-all shrink-0 cursor-pointer"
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

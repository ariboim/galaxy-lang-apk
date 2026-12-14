import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  buildFallbackLevelExercises,
  getCuratedExercisesForLevel,
} from "../data/levelLessons";
import { buildApiUrl } from "../lib/api";
import type {
  DifficultyLevel,
  ExerciseItem,
  JourneyNode,
  LanguageItem,
  MistakeExplanation,
} from "../types";
import {
  getSpeechRecognitionCtor,
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
  type SpeechRecognitionInstance,
} from "../utils/speech";

interface LessonPracticeModalProps {
  node: JourneyNode;
  language: LanguageItem;
  level: DifficultyLevel;
  isTrialSession: boolean;
  onClose: () => void;
  onComplete: (
    nodeId: string,
    xpEarned: number,
    practiceMinutes?: number,
    score?: number
  ) => void;
}

function shuffleWords(words: string[]): string[] {
  const arr = [...words];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeSentence(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,!?¿¡'"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function LessonPracticeModal({
  node,
  language,
  level,
  isTrialSession,
  onClose,
  onComplete,
}: LessonPracticeModalProps) {
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loadingPack, setLoadingPack] = useState(true);
  const [packError, setPackError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Word bank state
  const [selectedTokens, setSelectedTokens] = useState<{ idx: number; word: string }[]>([]);
  // Multiple choice state (For Kids)
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState<number | null>(null);
  // Speaking state
  const [spokenInput, setSpokenInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Evaluation & Mistake explanation state
  const [checkResult, setCheckResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [explanation, setExplanation] = useState<MistakeExplanation | null>(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const startedAtRef = useRef(Date.now());

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    let cancelled = false;
    async function loadExercises() {
      setLoadingPack(true);
      setPackError(null);

      try {
        const curated = getCuratedExercisesForLevel(language.code, node.id, level);
        if (curated && curated.length > 0) {
          setExercises(curated);
          setLoadingPack(false);
          return;
        }
        if (level === "kids") {
          setExercises(buildFallbackLevelExercises(language, node, level));
          setLoadingPack(false);
          return;
        }
      } catch {
        if (level === "kids") {
          setExercises(buildFallbackLevelExercises(language, node, level));
          setLoadingPack(false);
          return;
        }
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(buildApiUrl("/api/tutor/lesson-pack"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            languageName: language.name,
            nativeName: language.nativeName,
            unitTitle: `${node.title} (${node.scenarioTitle})`,
            level,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not load lesson exercises.");
        }
        if (!cancelled && Array.isArray(data.exercises) && data.exercises.length > 0) {
          const formatted: ExerciseItem[] = data.exercises.map(
            (ex: Omit<ExerciseItem, "id">, i: number) => ({
              id: `${language.code}-${level}-${node.id}-${i}`,
              type: ex.type === "speak" ? "speak" : "word-bank",
              indonesianPrompt: ex.indonesianPrompt,
              targetSentence: ex.targetSentence,
              romanization: ex.romanization || "",
              words: Array.isArray(ex.words) ? ex.words : ex.targetSentence.split(" "),
              distractors: Array.isArray(ex.distractors) ? ex.distractors : [],
              nativeNote: ex.nativeNote || "",
              wordBreakdown: Array.isArray(ex.wordBreakdown) ? ex.wordBreakdown : undefined,
            })
          );
          setExercises(formatted);
        } else if (!cancelled) {
          setExercises(buildFallbackLevelExercises(language, node, level));
        }
      } catch {
        if (!cancelled) {
          setExercises(buildFallbackLevelExercises(language, node, level));
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (!cancelled) setLoadingPack(false);
      }
    }

    loadExercises();
    return () => {
      cancelled = true;
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, [language.code, language.name, language.nativeName, level, node.id, node.scenarioTitle, node.title, retryCount]);

  const currentExercise = exercises[currentIndex];

  useEffect(() => {
    if (exercises.length === 0) return;
    const upcoming = exercises.slice(currentIndex, currentIndex + 3);
    const items: Array<{ text: string; speechLang: string }> = [];
    for (const ex of upcoming) {
      items.push({ text: ex.targetSentence, speechLang: language.speechLang });
    }
    prefetchNativeAudio(items, 3);
  }, [exercises, currentIndex, language.speechLang]);

  const wordPool = useMemo(() => {
    if (!currentExercise) return [];
    return shuffleWords([...currentExercise.words, ...currentExercise.distractors]);
  }, [currentExercise]);

  const resetQuestionState = () => {
    stopSpeaking();
    setAudioStatus("idle");
    setSelectedTokens([]);
    setSelectedChoiceIndex(null);
    setSpokenInput("");
    setCheckResult("idle");
    setExplanation(null);
    setExplainError(null);
    setSpeechError(null);
    setShowBreakdown(false);
  };

  const userBuiltAnswer = useMemo(() => {
    if (!currentExercise) return "";
    if (currentExercise.type === "multiple-choice") {
      return selectedChoiceIndex !== null
        ? currentExercise.choices?.[selectedChoiceIndex]?.text || ""
        : "";
    }
    if (currentExercise.type === "speak") return spokenInput.trim();
    return selectedTokens.map((t) => t.word).join(" ").trim();
  }, [currentExercise, selectedChoiceIndex, selectedTokens, spokenInput]);

  const handleCheck = () => {
    try {
      unlockSpeechAudio();
      if (!currentExercise || !userBuiltAnswer) return;

      if (currentExercise.type === "multiple-choice") {
        const expectedIdx = currentExercise.correctChoiceIndex ?? 0;
        if (selectedChoiceIndex === expectedIdx) {
          setCheckResult("correct");
          speakNativeText(currentExercise.targetSentence, language.speechLang);
        } else {
          setCheckResult("wrong");
          setMistakeCount((c) => c + 1);
        }
        return;
      }

      const expectedNorm = normalizeSentence(currentExercise.targetSentence);
      const actualNorm = normalizeSentence(userBuiltAnswer);

      if (expectedNorm === actualNorm) {
        setCheckResult("correct");
        speakNativeText(currentExercise.targetSentence, language.speechLang);
      } else {
        setCheckResult("wrong");
        setMistakeCount((c) => c + 1);
      }
    } catch {
      setCheckResult("wrong");
    }
  };

  const handleExplainMistake = async () => {
    if (!currentExercise) return;
    setLoadingExplain(true);
    setExplainError(null);
    try {
      const res = await fetch(buildApiUrl("/api/tutor/explain-mistake"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageName: language.name,
          nativeName: language.nativeName,
          indonesianPrompt: currentExercise.indonesianPrompt,
          expectedAnswer: currentExercise.targetSentence,
          userAnswer: userBuiltAnswer || "(no answer entered)",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not explain mistake.");
      }
      setExplanation(data as MistakeExplanation);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "Failed to reach AI coach.");
    } finally {
      setLoadingExplain(false);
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
      setSpeechError("Browser speech recognition unavailable — type your response below.");
      return;
    }

    setSpeechError(null);
    const recognition = new Ctor();
    recognition.lang = language.speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setSpokenInput(transcript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setSpeechError(
        event.error === "not-allowed"
          ? "Microphone permission denied. You can type your answer below instead."
          : "Could not catch your voice clearly — try tapping again or typing."
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleContinue = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((i) => i + 1);
      resetQuestionState();
    } else {
      setFinished(true);
    }
  };

  const progressPercent = finished
    ? 100
    : exercises.length > 0
      ? Math.round(((currentIndex + (checkResult === "correct" ? 1 : 0)) / exercises.length) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={node.title}
    >
      {/* Top Progress Header */}
      <header className="max-w-3xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit lesson"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <span className="text-xs font-bold text-slate-500 whitespace-nowrap tabular-nums">
          {language.flag} {isTrialSession ? "Free Trial" : `+${node.xpReward} XP`}
        </span>
      </header>

      {/* Main Stage */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
        <div className="max-w-2xl mx-auto h-full flex flex-col justify-center">
          {loadingPack ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-sky-500 animate-spin mx-auto" />
              <p className="text-base font-bold text-slate-900">
                Preparing authentic {language.name} lesson...
              </p>
              <p className="text-sm text-slate-500">
                Crafting everyday phrases used by real native speakers
              </p>
            </div>
          ) : packError ? (
            <div className="p-6 rounded-3xl border border-rose-200 bg-rose-50 text-center space-y-4">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">Unable to Load Lesson</h3>
                <p className="text-sm text-rose-700 mt-1">{packError}</p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold border-b-4 border-sky-700 cursor-pointer"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-2xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
                >
                  Back to Path
                </button>
              </div>
            </div>
          ) : finished ? (
            <div className="py-8 text-center space-y-6">
              <div className="w-24 h-24 rounded-3xl bg-sky-50 border border-sky-200 mx-auto flex items-center justify-center">
                <Sparkles className="w-12 h-12 text-sky-500" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-extrabold text-slate-900">
                  {node.title} Complete!
                </h2>
                <p className="text-base text-slate-600">
                  You earned <span className="font-bold text-sky-600">+{node.xpReward} XP</span> in{" "}
                  {language.name} and kept your daily streak alive.
                </p>
                {isTrialSession && (
                  <p className="text-sm text-amber-700 font-semibold pt-1">
                    You just completed your 1x Free Trial session. Upgrade to Superlingo Pass to continue!
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const elapsedMinutes = Math.max(
                    2,
                    Math.round((Date.now() - startedAtRef.current) / 60000)
                  );
                  const computedScore = Math.max(60, 100 - mistakeCount * 10);
                  onComplete(node.id, node.xpReward, elapsedMinutes, computedScore);
                }}
                className="w-full max-w-xs mx-auto h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
              >
                Claim +{node.xpReward} XP
              </button>
            </div>
          ) : currentExercise ? (
            <div className="space-y-6 py-2">
              <div className="space-y-2">
                <p className="text-xs font-bold text-sky-600">
                  {currentExercise.type === "multiple-choice"
                    ? "Pilih Jawaban yang Tepat"
                    : currentExercise.type === "speak"
                      ? "Learn to Say It Out Loud"
                      : "Sentence Translation Builder"}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                  "{currentExercise.indonesianPrompt}"
                </h2>
              </div>

              {/* Native Audio Hint */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      unlockSpeechAudio();
                      if (audioStatus === "playing" || audioStatus === "loading") {
                        stopSpeaking();
                        setAudioStatus("idle");
                        return;
                      }
                      speakNativeText(
                        currentExercise.targetSentence,
                        language.speechLang,
                        () => setAudioStatus("playing"),
                        () => setAudioStatus("idle"),
                        {
                          onLoading: () => setAudioStatus("loading"),
                          onError: () => setAudioStatus("idle"),
                        }
                      );
                    } catch {
                      setAudioStatus("idle");
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-sm border transition-colors cursor-pointer ${
                    audioStatus === "playing"
                      ? "bg-sky-600 text-white border-sky-700"
                      : audioStatus === "loading"
                        ? "bg-sky-100 text-sky-800 border-sky-300"
                        : "bg-sky-50 hover:bg-sky-100 text-sky-700 border-sky-200"
                  }`}
                >
                  {audioStatus === "loading" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className={`w-4 h-4 ${audioStatus === "playing" ? "animate-pulse" : ""}`} />
                  )}
                  <span>
                    {audioStatus === "loading"
                      ? "Memuat..."
                      : audioStatus === "playing"
                        ? "Memutar · Stop"
                        : "Tap to Listen"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>{showBreakdown ? "Tutup Arti Per Kata" : "Arti Per Kata & Cara Baca"}</span>
                </button>

                {currentExercise.type === "speak" && (
                  <span className="text-sm font-semibold text-slate-700">
                    Target: {currentExercise.targetSentence}
                    {currentExercise.romanization ? ` (${currentExercise.romanization})` : ""}
                  </span>
                )}
              </div>

              {showBreakdown && (
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-indigo-900">
                      Arti Per Kalimat: "{currentExercise.indonesianPrompt}"
                    </p>
                    {currentExercise.romanization && (
                      <p className="text-xs font-semibold text-indigo-700">
                        Cara baca: {currentExercise.romanization}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(currentExercise.wordBreakdown && currentExercise.wordBreakdown.length > 0
                      ? currentExercise.wordBreakdown
                      : currentExercise.words.map((w) => ({
                          token: w,
                          reading: "",
                          meaningId: "ketuk untuk dengar",
                        }))
                    ).map((wb, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          try {
                            unlockSpeechAudio();
                            speakNativeText(wb.token, language.speechLang);
                          } catch {
                            // ignore audio playback error
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-white border border-indigo-200 hover:border-sky-400 text-left cursor-pointer"
                      >
                        <p className="text-xs font-extrabold text-slate-900">{wb.token}</p>
                        {wb.reading && (
                          <p className="text-[11px] font-semibold text-indigo-600">{wb.reading}</p>
                        )}
                        <p className="text-[11px] text-slate-600">{wb.meaningId}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {currentExercise.type === "word-bank" ? (
                <div className="space-y-6">
                  {/* Answer tray */}
                  <div className="min-h-[84px] p-4 rounded-2xl border-2 border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-2">
                    {selectedTokens.length === 0 ? (
                      <span className="text-sm text-slate-400">
                        Tap words below to build the natural {language.name} sentence...
                      </span>
                    ) : (
                      selectedTokens.map((tok, pos) => (
                        <button
                          key={`${tok.idx}-${pos}`}
                          type="button"
                          disabled={checkResult === "correct"}
                          onClick={() => {
                            setCheckResult("idle");
                            setExplanation(null);
                            setSelectedTokens((prev) => prev.filter((_, i) => i !== pos));
                          }}
                          className="px-3.5 py-2 rounded-2xl bg-white border-2 border-sky-400 border-b-4 text-slate-900 font-bold text-sm hover:bg-sky-50 cursor-pointer"
                        >
                          {tok.word}
                        </button>
                      ))
                    )}
                  </div>

                  {/* Word bank options */}
                  <div className="flex flex-wrap gap-2.5 justify-center">
                    {wordPool.map((word, idx) => {
                      const alreadyUsed = selectedTokens.some((t) => t.idx === idx);
                      return (
                        <button
                          key={`${word}-${idx}`}
                          type="button"
                          disabled={alreadyUsed || checkResult === "correct"}
                          onClick={() => {
                            setCheckResult("idle");
                            setExplanation(null);
                            setSelectedTokens((prev) => [...prev, { idx, word }]);
                          }}
                          className={`px-4 py-2.5 rounded-2xl font-bold text-sm border-2 border-b-4 transition-all cursor-pointer ${
                            alreadyUsed
                              ? "bg-slate-100 border-slate-200 text-transparent select-none"
                              : "bg-white border-slate-200 text-slate-800 hover:border-sky-300 hover:bg-sky-50/50 active:translate-y-0.5"
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : currentExercise.type === "multiple-choice" &&
                currentExercise.choices &&
                currentExercise.choices.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentExercise.choices.map((choice, idx) => {
                    const isSelected = selectedChoiceIndex === idx;
                    const isCorrectChoice =
                      checkResult !== "idle" &&
                      idx === (currentExercise.correctChoiceIndex ?? 0);
                    const isWrongSelected =
                      checkResult === "wrong" &&
                      isSelected &&
                      idx !== (currentExercise.correctChoiceIndex ?? 0);

                    return (
                      <div
                        key={`${choice.text}-${idx}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (checkResult === "correct") return;
                          setCheckResult("idle");
                          setExplanation(null);
                          setSelectedChoiceIndex(idx);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (checkResult === "correct") return;
                            setCheckResult("idle");
                            setExplanation(null);
                            setSelectedChoiceIndex(idx);
                          }
                        }}
                        className={`p-4 rounded-2xl border-2 border-b-4 flex items-center justify-between gap-3 transition-all cursor-pointer select-none ${
                          isCorrectChoice
                            ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                            : isWrongSelected
                              ? "border-rose-400 bg-rose-50 text-rose-950"
                              : isSelected
                                ? "border-amber-500 bg-amber-50/80 text-slate-900 shadow-xs"
                                : "border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {choice.emoji && (
                            <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                              {choice.emoji}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="text-base font-extrabold break-words leading-snug">
                              {choice.text}
                            </p>
                            {choice.reading && (
                              <p className="text-xs font-semibold text-amber-700 mt-0.5 break-words">
                                {choice.reading}
                              </p>
                            )}
                            {choice.meaningId && (
                              <p className="text-xs text-slate-500 mt-0.5 break-words">
                                {choice.meaningId}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            try {
                              unlockSpeechAudio();
                              speakNativeText(choice.text, language.speechLang);
                            } catch {
                              // ignore audio playback error
                            }
                          }}
                          aria-label={`Dengar ${choice.text}`}
                          className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-5 rounded-3xl border-2 border-slate-200 bg-slate-50/60 flex flex-col items-center gap-4 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSpeech}
                      className={`w-20 h-20 rounded-full flex items-center justify-center border-b-4 transition-all cursor-pointer ${
                        isListening
                          ? "bg-rose-500 border-rose-700 text-white scale-105"
                          : "bg-sky-500 border-sky-700 text-white hover:bg-sky-600"
                      }`}
                      aria-label={isListening ? "Stop speaking" : "Tap to speak"}
                    >
                      {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                    </button>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {isListening
                          ? `Listening in ${language.name}...`
                          : speechSupported
                            ? "Tap to Speak"
                            : "Type Your Spoken Response"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Speak aloud or type your {language.name} sentence below
                      </p>
                    </div>

                    <input
                      type="text"
                      value={spokenInput}
                      onChange={(e) => {
                        setCheckResult("idle");
                        setExplanation(null);
                        setSpokenInput(e.target.value);
                      }}
                      placeholder={`Type or speak in ${language.name}...`}
                      className="w-full h-11 px-4 rounded-2xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-sky-500"
                    />

                    {speechError && (
                      <p className="text-xs text-amber-700 font-medium">{speechError}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Feedback & Explain My Mistake Drawer */}
              {checkResult === "correct" && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-emerald-900">
                      Natural & Spot-on!
                    </p>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      {currentExercise.nativeNote}
                    </p>
                  </div>
                </div>
              )}

              {checkResult === "wrong" && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-extrabold text-rose-900">
                          Not quite how locals say it
                        </p>
                        <p className="text-xs text-rose-800 mt-0.5">
                          Natural answer:{" "}
                          <span className="font-bold">{currentExercise.targetSentence}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loadingExplain}
                      onClick={handleExplainMistake}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {loadingExplain ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <HelpCircle className="w-3.5 h-3.5" />
                      )}
                      <span>Explain My Mistake</span>
                    </button>
                  </div>

                  {explainError && (
                    <p className="text-xs text-rose-700 font-medium">{explainError}</p>
                  )}

                  {explanation && (
                    <div className="p-3.5 rounded-xl bg-white border border-rose-200 space-y-2 text-xs text-slate-700">
                      <p className="font-bold text-slate-900">Kenapa terasa kurang natural:</p>
                      <p className="leading-relaxed">{explanation.whyUnnatural}</p>
                      <p className="font-bold text-sky-700">
                        Cara native speaker ngomong: "{explanation.nativeWay}"
                      </p>
                      <p className="text-slate-600">{explanation.breakdown}</p>
                      <p className="font-semibold text-emerald-700">{explanation.encouragement}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>

      {/* Bottom Action Footer */}
      {!loadingPack && !packError && !finished && currentExercise && (
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-4">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetQuestionState}
              className="min-h-[44px] px-4 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear</span>
            </button>

            {checkResult === "correct" ? (
              <button
                type="button"
                onClick={handleContinue}
                className="min-h-[48px] px-7 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm border-b-4 border-emerald-700 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {checkResult === "wrong" && (
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="min-h-[48px] px-4 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-sm cursor-pointer"
                  >
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  disabled={!userBuiltAnswer}
                  onClick={handleCheck}
                  className="min-h-[48px] px-7 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white font-bold text-sm border-b-4 border-sky-700 cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

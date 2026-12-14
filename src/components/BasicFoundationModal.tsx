import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Languages,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { CURATED_BASIC_FOUNDATIONS } from "../data/basicFoundations";
import { KANJI_FOUNDATIONS } from "../data/kanjiFoundations";
import { buildApiUrl } from "../lib/api";
import type {
  BasicFoundationPack,
  JourneyNode,
  LanguageItem,
  MistakeExplanation,
} from "../types";
import {
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
} from "../utils/speech";
import { KanjiWritingStudio } from "./KanjiWritingStudio";

interface BasicFoundationModalProps {
  node: JourneyNode;
  language: LanguageItem;
  isTrialSession: boolean;
  onClose: () => void;
  onComplete: (
    nodeId: string,
    xpEarned: number,
    practiceMinutes?: number,
    score?: number
  ) => void;
}

type Stage = "letters" | "words" | "kanji" | "sentences";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,!?¿¡'"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeSpeakTarget(raw: string | undefined, fallbackSymbol?: string): string {
  const candidate = String(raw || "").trim();
  if (candidate) {
    // Strip trailing parenthetical romanization/notes if AI included e.g. "مرحبا (marhaba)"
    const strippedParen = candidate.replace(/\s*\([^)]*\)\s*$/g, "").trim();
    return strippedParen || candidate;
  }
  const sym = String(fallbackSymbol || "").trim();
  if (!sym) return "";
  if (sym.includes("/")) {
    return sym.split("/")[0].replace(/^-+/, "").trim() || sym;
  }
  return sym.replace(/^-+/, "").trim();
}

function normalizeBasicPack(
  raw: Partial<BasicFoundationPack> | null | undefined,
  languageName: string
): BasicFoundationPack {
  return {
    scriptOverviewId:
      typeof raw?.scriptOverviewId === "string" && raw.scriptOverviewId
        ? raw.scriptOverviewId
        : `Mari kenali huruf, bunyi dasar, dan cara baca bahasa ${languageName} langkah demi langkah.`,
    letters: Array.isArray(raw?.letters) ? raw.letters : [],
    words: Array.isArray(raw?.words) ? raw.words : [],
    sentences: Array.isArray(raw?.sentences)
      ? raw.sentences.map((s) => ({
          targetSentence: s?.targetSentence || "",
          readingGuide: s?.readingGuide || "",
          sentenceMeaningId: s?.sentenceMeaningId || "",
          wordBreakdown: Array.isArray(s?.wordBreakdown)
            ? s.wordBreakdown
            : (s?.targetSentence || "")
                .split(" ")
                .filter(Boolean)
                .map((tok) => ({ token: tok, reading: "", meaningId: "" })),
          distractors: Array.isArray(s?.distractors) ? s.distractors : [],
          nativeNoteId: s?.nativeNoteId || "",
        }))
      : [],
  };
}

export function BasicFoundationModal({
  node,
  language,
  isTrialSession,
  onClose,
  onComplete,
}: BasicFoundationModalProps) {
  const kanjiItems = KANJI_FOUNDATIONS[language.code] || [];
  const hasKanjiStage = kanjiItems.length > 0;

  const initialStage: Stage =
    node.kind === "basics-words"
      ? "words"
      : node.kind === "basics-kanji" && hasKanjiStage
        ? "kanji"
        : node.kind === "basics-sentences"
          ? "sentences"
          : "letters";

  const [stage, setStage] = useState<Stage>(initialStage);
  const startedAtRef = useRef(Date.now());
  const [pack, setPack] = useState<BasicFoundationPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Mini quiz states for letters & words
  const [selectedLetterOption, setSelectedLetterOption] = useState<number | null>(null);
  const [selectedWordOption, setSelectedWordOption] = useState<number | null>(null);

  // Sentence builder state
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [selectedTokens, setSelectedTokens] = useState<{ idx: number; word: string }[]>([]);
  const [checkResult, setCheckResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [explanation, setExplanation] = useState<MistakeExplanation | null>(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  // Audio pronunciation state
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!pack) return;
    try {
      if (stage === "letters" && pack.letters.length > 0) {
        prefetchNativeAudio(
          pack.letters
            .map((l) => ({
              text: sanitizeSpeakTarget(l.exampleWord, l.symbol),
              speechLang: language.speechLang,
            }))
            .filter((item) => Boolean(item.text)),
          3
        );
      } else if (stage === "words" && pack.words.length > 0) {
        prefetchNativeAudio(
          pack.words
            .map((w) => ({
              text: sanitizeSpeakTarget(w.word),
              speechLang: language.speechLang,
            }))
            .filter((item) => Boolean(item.text)),
          3
        );
      } else if (stage === "sentences" && pack.sentences.length > 0) {
        prefetchNativeAudio(
          pack.sentences
            .map((s) => ({
              text: String(s.targetSentence || "").trim(),
              speechLang: language.speechLang,
            }))
            .filter((item) => Boolean(item.text)),
          2
        );
      }
    } catch {
      // ignore prefetch errors
    }
  }, [pack, stage, language.speechLang]);

  const handleStageChange = (nextStage: Stage) => {
    try {
      stopSpeaking();
    } catch {
      // ignore
    }
    setAudioStatus("idle");
    setAudioKey(null);
    setAudioError(null);
    setStage(nextStage);
  };

  const handlePronounce = (key: string, textToSpeak: string) => {
    try {
      unlockSpeechAudio();

      if (audioKey === key && (audioStatus === "playing" || audioStatus === "loading")) {
        stopSpeaking();
        setAudioStatus("idle");
        setAudioKey(null);
        return;
      }

      const cleanTarget = sanitizeSpeakTarget(textToSpeak);
      if (!cleanTarget) {
        setAudioError("Teks pelafalan belum tersedia untuk item ini.");
        setAudioStatus("idle");
        setAudioKey(null);
        return;
      }

      setAudioError(null);
      setAudioKey(key);
      speakNativeText(
        cleanTarget,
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
          onError: (msg) => {
            setAudioError(msg);
            setAudioStatus("idle");
            setAudioKey(null);
          },
        }
      );
    } catch {
      setAudioError("Audio pelafalan sedang mengalami kendala. Silakan coba lagi.");
      setAudioStatus("idle");
      setAudioKey(null);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadPack() {
      setLoading(true);
      setError(null);

      const curated = CURATED_BASIC_FOUNDATIONS[language.code];
      if (curated) {
        setPack(curated);
        setLoading(false);
        return;
      }

      const cacheKey = `superlingo_basic_pack_${language.code}`;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsedCache = JSON.parse(cached) as Partial<BasicFoundationPack>;
          const normalizedCache = normalizeBasicPack(parsedCache, language.name);
          if (
            normalizedCache.letters.length &&
            normalizedCache.words.length &&
            normalizedCache.sentences.length
          ) {
            setPack(normalizedCache);
            setLoading(false);
            return;
          }
        }
      } catch {
        // ignore cache errors
      }

      try {
        const res = await fetch(buildApiUrl("/api/tutor/basic-lesson"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            languageName: language.name,
            nativeName: language.nativeName,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not load basic foundation lesson.");
        }
        if (!cancelled) {
          const normalized = normalizeBasicPack(
            data as Partial<BasicFoundationPack> | null,
            language.name
          );

          if (
            normalized.letters.length === 0 &&
            normalized.words.length === 0 &&
            normalized.sentences.length === 0
          ) {
            throw new Error("Materi dasar belum lengkap. Silakan tekan Try Again.");
          }

          setPack(normalized);
          try {
            localStorage.setItem(cacheKey, JSON.stringify(normalized));
          } catch {
            // ignore storage quota errors
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to prepare basic lesson."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPack();
    return () => {
      cancelled = true;
    };
  }, [language.code, language.name, language.nativeName, retryCount]);

  const currentSentence = pack?.sentences?.[sentenceIdx];

  const sentenceWordPool = useMemo(() => {
    if (!currentSentence) return [];
    const breakdown = Array.isArray(currentSentence.wordBreakdown)
      ? currentSentence.wordBreakdown
      : [];
    const tokens = breakdown.map((w) => w.token).filter(Boolean);
    const fallbackTokens =
      tokens.length > 0
        ? tokens
        : (currentSentence.targetSentence || "").split(" ").filter(Boolean);
    const distractors = Array.isArray(currentSentence.distractors)
      ? currentSentence.distractors
      : [];
    return shuffleArray([...fallbackTokens, ...distractors]);
  }, [currentSentence]);

  const letterQuiz = useMemo(() => {
    const letters = pack?.letters;
    if (!Array.isArray(letters) || letters.length < 3) return null;
    const target = letters[0];
    const options = shuffleArray([
      { label: target.readingGuide, isCorrect: true },
      { label: letters[1].readingGuide, isCorrect: false },
      { label: letters[2].readingGuide, isCorrect: false },
    ]);
    return { target, options };
  }, [pack]);

  const wordQuiz = useMemo(() => {
    const words = pack?.words;
    if (!Array.isArray(words) || words.length < 3) return null;
    const target = words[1] || words[0];
    const distractors = words.filter((w) => w.word !== target.word).slice(0, 2);
    const options = shuffleArray([
      { label: target.meaningId, isCorrect: true },
      ...distractors.map((d) => ({ label: d.meaningId, isCorrect: false })),
    ]);
    return { target, options };
  }, [pack]);

  const userSentenceAnswer = selectedTokens.map((t) => t.word).join(" ").trim();

  const resetSentenceAttempt = () => {
    setSelectedTokens([]);
    setCheckResult("idle");
    setExplanation(null);
    setExplainError(null);
  };

  const handleCheckSentence = () => {
    try {
      unlockSpeechAudio();
      if (!currentSentence || !userSentenceAnswer) return;
      if (normalizeText(userSentenceAnswer) === normalizeText(currentSentence.targetSentence)) {
        setCheckResult("correct");
        speakNativeText(currentSentence.targetSentence, language.speechLang);
      } else {
        setCheckResult("wrong");
      }
    } catch {
      setCheckResult("wrong");
    }
  };

  const handleExplainMistake = async () => {
    if (!currentSentence) return;
    setLoadingExplain(true);
    setExplainError(null);
    try {
      const res = await fetch(buildApiUrl("/api/tutor/explain-mistake"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageName: language.name,
          nativeName: language.nativeName,
          indonesianPrompt: currentSentence.sentenceMeaningId,
          expectedAnswer: currentSentence.targetSentence,
          userAnswer: userSentenceAnswer || "(kosong)",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to explain mistake.");
      }
      setExplanation(data as MistakeExplanation);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "Could not reach AI coach.");
    } finally {
      setLoadingExplain(false);
    }
  };

  const handleNextSentence = () => {
    if (!pack) return;
    if (sentenceIdx + 1 < pack.sentences.length) {
      setSentenceIdx((i) => i + 1);
      resetSentenceAttempt();
    } else {
      setFinished(true);
    }
  };

  const stageProgress = finished
    ? 100
    : stage === "letters"
      ? 25
      : stage === "words"
        ? 50
        : stage === "kanji"
          ? 75
          : 94;

  return (
    <div
      className="fixed inset-0 z-50 bg-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={node.title}
    >
      {/* Header */}
      <header className="max-w-3xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit basic lesson"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 rounded-full transition-all duration-300"
            style={{ width: `${stageProgress}%` }}
          />
        </div>

        <span className="text-xs font-bold text-slate-500 whitespace-nowrap tabular-nums">
          {language.flag} {isTrialSession ? "Free Trial" : `+${node.xpReward} XP`}
        </span>
      </header>

      {/* Stage Tabs */}
      {!loading && !error && !finished && pack && (
        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 pb-3">
          <div
            className={`grid gap-1.5 p-1 bg-slate-100 rounded-2xl ${
              hasKanjiStage ? "grid-cols-4" : "grid-cols-3"
            }`}
          >
            <button
              type="button"
              onClick={() => handleStageChange("letters")}
              className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors truncate cursor-pointer ${
                stage === "letters"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              1. Huruf & Baca
            </button>
            <button
              type="button"
              onClick={() => handleStageChange("words")}
              className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors truncate cursor-pointer ${
                stage === "words"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              2. Kata Dasar
            </button>
            {hasKanjiStage && (
              <button
                type="button"
                onClick={() => handleStageChange("kanji")}
                className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors truncate cursor-pointer ${
                  stage === "kanji"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {language.code === "ja"
                  ? "3. Kanji"
                  : language.code === "zh"
                    ? "3. Hanzi"
                    : "3. Hanja"}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleStageChange("sentences")}
              className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors truncate cursor-pointer ${
                stage === "sentences"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {hasKanjiStage ? "4. Kalimat + Arti" : "3. Kalimat + Arti"}
            </button>
          </div>
        </div>
      )}

      {/* Body */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
              <p className="text-base font-bold text-slate-900">
                Menyiapkan materi dasar {language.name} dari nol...
              </p>
              <p className="text-sm text-slate-500">
                Pengenalan huruf, cara baca, kata dasar, dan terjemahan per kata
              </p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-3xl border border-rose-200 bg-rose-50 text-center space-y-4">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">Gagal Memuat Materi Dasar</h3>
                <p className="text-sm text-rose-700 mt-1">{error}</p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="px-5 py-2.5 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-bold border-b-4 border-indigo-700 cursor-pointer"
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
            <div className="py-10 text-center space-y-6">
              <div className="w-24 h-24 rounded-3xl bg-indigo-50 border border-indigo-200 mx-auto flex items-center justify-center">
                <Sparkles className="w-12 h-12 text-indigo-500" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="text-3xl font-extrabold text-slate-900">
                  Pondasi Dasar {language.name} Selesai!
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Kamu sudah mengenal huruf, cara baca, kata dasar, hingga arti per kata & kalimat.
                  Siap lanjut ke level percakapan!
                </p>
                {isTrialSession && (
                  <p className="text-sm text-amber-700 font-semibold pt-1">
                    Sesi 1x Free Trial kamu baru saja selesai. Upgrade ke Superlingo Pass untuk melanjutkan semua unit!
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
                  onComplete(node.id, node.xpReward, elapsedMinutes, 100);
                }}
                className="w-full max-w-xs mx-auto h-12 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm border-b-4 border-indigo-700 cursor-pointer"
              >
                Claim +{node.xpReward} XP
              </button>
            </div>
          ) : pack && stage === "letters" ? (
            <div className="space-y-6 pb-6">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
                <div className="flex items-center gap-2 text-indigo-800 text-xs font-extrabold">
                  <Languages className="w-4 h-4 shrink-0" />
                  <span>Pengenalan Huruf & Cara Baca · {language.name}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {pack.scriptOverviewId}
                </p>
              </div>

              {audioError && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                  {audioError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pack.letters.map((item, i) => {
                  const btnKey = `letter-${i}`;
                  const isLoading = audioKey === btnKey && audioStatus === "loading";
                  const isPlaying = audioKey === btnKey && audioStatus === "playing";
                  const speakTarget = item.exampleWord || item.symbol;

                  return (
                    <div
                      key={i}
                      className="p-4 rounded-2xl border-2 border-slate-200 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-2xl font-extrabold text-indigo-700 shrink-0">
                          {item.symbol}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-extrabold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {item.readingGuide}
                          </p>
                          <p className="text-xs text-indigo-700 font-semibold">
                            Contoh: {item.exampleWord} ({item.exampleReading}) = {item.exampleMeaningId}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePronounce(btnKey, speakTarget)}
                        aria-label={`Cara pengucapan ${speakTarget}`}
                        className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isPlaying
                            ? "bg-sky-500 border-sky-600 text-white"
                            : isLoading
                              ? "bg-sky-100 border-sky-300 text-sky-800"
                              : "bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-700"
                        }`}
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Volume2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {isLoading
                            ? "Memuat suara..."
                            : isPlaying
                              ? "Memutar pelafalan..."
                              : `Cara Pengucapan (${item.exampleWord})`}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {letterQuiz && (
                <div className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900">
                      Cek Pemahaman: Bagaimana cara membaca huruf "{letterQuiz.target.symbol}"?
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handlePronounce(
                          "letter-quiz",
                          letterQuiz.target.exampleWord || letterQuiz.target.symbol
                        )
                      }
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                        audioKey === "letter-quiz" && audioStatus === "playing"
                          ? "bg-sky-500 border-sky-600 text-white"
                          : "bg-white hover:bg-sky-50 border-sky-200 text-sky-700"
                      }`}
                    >
                      {audioKey === "letter-quiz" && audioStatus === "loading" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {audioKey === "letter-quiz" && audioStatus === "loading"
                          ? "Memuat..."
                          : audioKey === "letter-quiz" && audioStatus === "playing"
                            ? "Memutar..."
                            : "Cara Pengucapan"}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {letterQuiz.options.map((opt, idx) => {
                      const picked = selectedLetterOption === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedLetterOption(idx)}
                          className={`p-3 rounded-2xl border-2 text-left text-xs font-semibold transition-all cursor-pointer ${
                            picked
                              ? opt.isCorrect
                                ? "bg-emerald-50 border-emerald-500 text-emerald-900"
                                : "bg-rose-50 border-rose-400 text-rose-900"
                              : "bg-white border-slate-200 text-slate-800 hover:border-indigo-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : pack && stage === "words" ? (
            <div className="space-y-6 pb-6">
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-1">
                <div className="flex items-center gap-2 text-sky-800 text-xs font-extrabold">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Pengenalan Kata Dasar + Cara Baca</span>
                </div>
                <p className="text-sm text-slate-700">
                  Ketuk tombol &quot;Cara Pengucapan&quot; di setiap kata untuk mendengar pelafalan aslinya, lalu hafalkan artinya sebelum menyusun kalimat.
                </p>
              </div>

              {audioError && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                  {audioError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pack.words.map((w, i) => {
                  const btnKey = `word-${i}`;
                  const isLoading = audioKey === btnKey && audioStatus === "loading";
                  const isPlaying = audioKey === btnKey && audioStatus === "playing";

                  return (
                    <div
                      key={i}
                      className="p-4 rounded-2xl border-2 border-slate-200 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-lg font-extrabold text-slate-900">{w.word}</p>
                        <p className="text-xs font-bold text-indigo-600">
                          Cara baca: {w.readingGuide}
                        </p>
                        <p className="text-sm font-bold text-emerald-700">
                          Arti: {w.meaningId}
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">{w.usageTipId}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePronounce(btnKey, w.word)}
                        aria-label={`Cara pengucapan ${w.word}`}
                        className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isPlaying
                            ? "bg-sky-500 border-sky-600 text-white"
                            : isLoading
                              ? "bg-sky-100 border-sky-300 text-sky-800"
                              : "bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-700"
                        }`}
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Volume2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {isLoading
                            ? "Memuat suara..."
                            : isPlaying
                              ? "Memutar pelafalan..."
                              : "Cara Pengucapan"}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {wordQuiz && (
                <div className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900">
                      Cek Cepat: Apa arti kata "{wordQuiz.target.word}" ({wordQuiz.target.readingGuide})?
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePronounce("word-quiz", wordQuiz.target.word)}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                        audioKey === "word-quiz" && audioStatus === "playing"
                          ? "bg-sky-500 border-sky-600 text-white"
                          : "bg-white hover:bg-sky-50 border-sky-200 text-sky-700"
                      }`}
                    >
                      {audioKey === "word-quiz" && audioStatus === "loading" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {audioKey === "word-quiz" && audioStatus === "loading"
                          ? "Memuat..."
                          : audioKey === "word-quiz" && audioStatus === "playing"
                            ? "Memutar..."
                            : "Cara Pengucapan"}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {wordQuiz.options.map((opt, idx) => {
                      const picked = selectedWordOption === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedWordOption(idx)}
                          className={`p-3 rounded-2xl border-2 text-center text-xs font-bold transition-all cursor-pointer ${
                            picked
                              ? opt.isCorrect
                                ? "bg-emerald-50 border-emerald-500 text-emerald-900"
                                : "bg-rose-50 border-rose-400 text-rose-900"
                              : "bg-white border-slate-200 text-slate-800 hover:border-indigo-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : pack && stage === "sentences" && currentSentence ? (
            <div className="space-y-5 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-indigo-600">
                  Latihan Kalimat {sentenceIdx + 1} dari {pack.sentences.length}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handlePronounce(`sentence-${sentenceIdx}`, currentSentence.targetSentence)
                  }
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl border text-xs font-bold cursor-pointer transition-colors ${
                    audioKey === `sentence-${sentenceIdx}` && audioStatus === "playing"
                      ? "bg-sky-500 border-sky-600 text-white"
                      : "bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-700"
                  }`}
                >
                  {audioKey === `sentence-${sentenceIdx}` && audioStatus === "loading" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>
                    {audioKey === `sentence-${sentenceIdx}` && audioStatus === "loading"
                      ? "Memuat suara..."
                      : audioKey === `sentence-${sentenceIdx}` && audioStatus === "playing"
                        ? "Memutar kalimat..."
                        : "Cara Pengucapan Kalimat"}
                  </span>
                </button>
              </div>

              {audioError && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                  {audioError}
                </div>
              )}

              {/* Arti Per Kalimat */}
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
                <p className="text-xs font-bold text-indigo-700">Translate Per Kalimat</p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  "{currentSentence.sentenceMeaningId}"
                </h2>
                <p className="text-xs font-semibold text-slate-600">
                  Cara baca: {currentSentence.readingGuide}
                </p>
              </div>

              {/* Translate Per Kata */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-600">
                  Translate Per Kata (ketuk kata untuk cara pengucapan):
                </p>
                <div className="flex flex-wrap gap-2">
                  {currentSentence.wordBreakdown
                    .filter((wb) => wb.meaningId)
                    .map((wb, i) => {
                      const chipKey = `token-${sentenceIdx}-${i}`;
                      const isChipPlaying = audioKey === chipKey && audioStatus === "playing";
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handlePronounce(chipKey, wb.token)}
                          className={`px-3.5 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                            isChipPlaying
                              ? "border-sky-500 bg-sky-50"
                              : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-extrabold text-slate-900">{wb.token}</p>
                            <Volume2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          </div>
                          {wb.reading && (
                            <p className="text-[11px] font-semibold text-indigo-600">
                              {wb.reading}
                            </p>
                          )}
                          <p className="text-xs text-slate-600 mt-0.5">{wb.meaningId}</p>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Susun Kalimat Word Bank */}
              <div className="space-y-3 pt-1">
                <p className="text-xs font-bold text-slate-700">
                  Sekarang susun kembali kalimatnya dalam {language.name}:
                </p>
                <div className="min-h-[76px] p-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-2">
                  {selectedTokens.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      Ketuk potongan kata di bawah sesuai urutan kalimat...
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
                        className="px-3.5 py-2 rounded-2xl bg-white border-2 border-indigo-400 border-b-4 text-slate-900 font-bold text-sm cursor-pointer"
                      >
                        {tok.word}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-2 justify-center">
                  {sentenceWordPool.map((word, idx) => {
                    const used = selectedTokens.some((t) => t.idx === idx);
                    return (
                      <button
                        key={`${word}-${idx}`}
                        type="button"
                        disabled={used || checkResult === "correct"}
                        onClick={() => {
                          setCheckResult("idle");
                          setExplanation(null);
                          setSelectedTokens((prev) => [...prev, { idx, word }]);
                        }}
                        className={`px-4 py-2 rounded-2xl font-bold text-sm border-2 border-b-4 transition-all cursor-pointer ${
                          used
                            ? "bg-slate-100 border-slate-200 text-transparent select-none"
                            : "bg-white border-slate-200 text-slate-800 hover:border-indigo-300"
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>

              {checkResult === "correct" && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-emerald-900">
                      Benar! {currentSentence.targetSentence}
                    </p>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      {currentSentence.nativeNoteId}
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
                          Susunannya belum tepat
                        </p>
                        <p className="text-xs text-rose-800 mt-0.5">
                          Urutan tepat: <span className="font-bold">{currentSentence.targetSentence}</span>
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
                    <div className="p-3.5 rounded-xl bg-white border border-rose-200 space-y-1.5 text-xs text-slate-700">
                      <p className="font-bold text-slate-900">Penjelasan:</p>
                      <p>{explanation.whyUnnatural}</p>
                      <p className="font-bold text-sky-700">
                        Cara alami: "{explanation.nativeWay}"
                      </p>
                      <p className="text-slate-600">{explanation.breakdown}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : pack && stage === "kanji" && hasKanjiStage ? (
            <KanjiWritingStudio items={kanjiItems} language={language} />
          ) : null}
        </div>
      </main>

      {/* Footer Navigation */}
      {!loading && !error && !finished && pack && (
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            {stage === "letters" ? (
              <>
                <span className="text-xs text-slate-500">Langkah 1 · Huruf & Cara Baca</span>
                <button
                  type="button"
                  onClick={() => handleStageChange("words")}
                  className="min-h-[48px] px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm border-b-4 border-indigo-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Lanjut: Kata Dasar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : stage === "words" ? (
              <>
                <button
                  type="button"
                  onClick={() => handleStageChange("letters")}
                  className="min-h-[44px] px-4 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-sm cursor-pointer"
                >
                  Kembali ke Huruf
                </button>
                <button
                  type="button"
                  onClick={() => handleStageChange(hasKanjiStage ? "kanji" : "sentences")}
                  className="min-h-[48px] px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm border-b-4 border-indigo-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>
                    {hasKanjiStage
                      ? language.code === "ja"
                        ? "Lanjut: Kanji Dasar"
                        : language.code === "zh"
                          ? "Lanjut: Hanzi Dasar"
                          : "Lanjut: Hanja Dasar"
                      : "Lanjut: Susun Kalimat"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : stage === "kanji" ? (
              <>
                <button
                  type="button"
                  onClick={() => handleStageChange("words")}
                  className="min-h-[44px] px-4 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-sm cursor-pointer"
                >
                  Kembali ke Kata
                </button>
                <button
                  type="button"
                  onClick={() => handleStageChange("sentences")}
                  className="min-h-[48px] px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm border-b-4 border-indigo-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Lanjut: Susun Kalimat</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={resetSentenceAttempt}
                  className="min-h-[44px] px-4 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>

                {checkResult === "correct" ? (
                  <button
                    type="button"
                    onClick={handleNextSentence}
                    className="min-h-[48px] px-7 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm border-b-4 border-emerald-700 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {sentenceIdx + 1 < pack.sentences.length ? "Kalimat Berikutnya" : "Selesaikan Unit 0"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    {checkResult === "wrong" && (
                      <button
                        type="button"
                        onClick={handleNextSentence}
                        className="min-h-[48px] px-4 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-sm cursor-pointer"
                      >
                        Lewati
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!userSentenceAnswer}
                      onClick={handleCheckSentence}
                      className="min-h-[48px] px-7 rounded-2xl bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white font-bold text-sm border-b-4 border-indigo-700 cursor-pointer"
                    >
                      Cek Kalimat
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

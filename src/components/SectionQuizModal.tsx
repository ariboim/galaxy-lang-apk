import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import {
  getSectionQuizQuestions,
  SECTION_QUIZ_PASS_PERCENT,
  SECTION_QUIZ_XP_BONUS,
  type SectionQuizQuestion,
} from "../data/sectionQuizzes";
import type { DifficultyLevel, LanguageItem } from "../types";
import { playNewYearCelebrationSound, playQuizRetrySound } from "../utils/celebrationSound";
import {
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
} from "../utils/speech";

interface SectionQuizModalProps {
  language: LanguageItem;
  level?: DifficultyLevel;
  sectionNumber: number;
  sectionTitle: string;
  nextSectionNumber: number | null;
  nextSectionTitle: string | null;
  alreadyPassed: boolean;
  startImmediately?: boolean;
  onClose: () => void;
  onPassQuiz: (params: {
    sectionNumber: number;
    scorePercent: number;
    xpBonus: number;
  }) => void;
  onContinueNextSection: (nextSectionNumber: number | null) => void;
  onRepeatSection: (sectionNumber: number) => void;
}

interface ShuffledQuizQuestion extends SectionQuizQuestion {
  shuffledOptions: string[];
  shuffledCorrectIndex: number;
}

function prepareQuestions(questions: SectionQuizQuestion[]): ShuffledQuizQuestion[] {
  return questions.map((q) => {
    const indexed = q.options.map((text, origIdx) => ({
      text,
      isCorrect: origIdx === q.correctIndex,
    }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    return {
      ...q,
      shuffledOptions: indexed.map((item) => item.text),
      shuffledCorrectIndex: Math.max(
        0,
        indexed.findIndex((item) => item.isCorrect)
      ),
    };
  });
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
}

function CelebrationFireworksCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const palette = ["#FACC15", "#38BDF8", "#34D399", "#F472B6", "#FB923C", "#FFFFFF"];
    const particles: FireworkParticle[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(300, Math.floor(rect.width));
      canvas.height = Math.max(300, Math.floor(rect.height));
    };
    resize();

    const spawnBurst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 1.8 + Math.random() * 4.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: 2.2 + Math.random() * 2.5,
          gravity: 0.055,
        });
      }
    };

    // Launch multiple Happy New Year style bursts across 3 seconds
    const w = canvas.width;
    const h = canvas.height;
    spawnBurst(w * 0.28, h * 0.28, 36);
    spawnBurst(w * 0.72, h * 0.26, 36);

    const timers = [
      window.setTimeout(() => spawnBurst(w * 0.5, h * 0.2, 46), 380),
      window.setTimeout(() => spawnBurst(w * 0.22, h * 0.45, 34), 880),
      window.setTimeout(() => spawnBurst(w * 0.78, h * 0.42, 34), 1350),
      window.setTimeout(() => spawnBurst(w * 0.48, h * 0.28, 42), 1950),
      window.setTimeout(() => spawnBurst(w * 0.35, h * 0.35, 30), 2450),
    ];

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none rounded-3xl"
    />
  );
}

function CryingMascotIllustration() {
  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
      <svg
        viewBox="0 0 140 140"
        className="w-32 h-32 animate-gentle-sob drop-shadow-xs"
        role="img"
        aria-label="Animasi sedih mencoba lagi"
      >
        {/* Soft background halo */}
        <circle cx="70" cy="70" r="62" fill="#FEF2F2" stroke="#FECACA" strokeWidth="3" />
        {/* Cute owl/bird head */}
        <circle cx="70" cy="74" r="40" fill="#7DD3FC" stroke="#0284C7" strokeWidth="3" />
        {/* Tuft */}
        <path d="M58 35 Q70 22 82 35" fill="#38BDF8" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
        {/* Cheeks / face patch */}
        <ellipse cx="53" cy="72" rx="14" ry="15" fill="#FFFFFF" />
        <ellipse cx="87" cy="72" rx="14" ry="15" fill="#FFFFFF" />
        {/* Sad squinted eyes */}
        <path d="M46 72 Q53 66 60 72" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 72 Q87 66 94 72" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        {/* Sad eyebrows */}
        <path d="M44 60 L58 64" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" />
        <path d="M96 60 L82 64" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" />
        {/* Beak */}
        <polygon points="65,78 75,78 70,86" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
        {/* Wavy sad mouth */}
        <path d="M60 94 Q65 89 70 93 Q75 97 80 92" fill="none" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" />
        {/* Animated Teardrop Left */}
        <g className="animate-tear-left">
          <path
            d="M47 77 C43 84, 42 89, 47 91 C52 89, 51 84, 47 77 Z"
            fill="#0EA5E9"
            stroke="#0284C7"
            strokeWidth="1.2"
          />
        </g>
        {/* Animated Teardrop Right */}
        <g className="animate-tear-right">
          <path
            d="M93 77 C89 84, 88 89, 93 91 C98 89, 97 84, 93 77 Z"
            fill="#0EA5E9"
            stroke="#0284C7"
            strokeWidth="1.2"
          />
        </g>
      </svg>
    </div>
  );
}

export function SectionQuizModal({
  language,
  level = "beginner",
  sectionNumber,
  sectionTitle,
  nextSectionNumber,
  nextSectionTitle,
  alreadyPassed,
  startImmediately = false,
  onClose,
  onPassQuiz,
  onContinueNextSection,
  onRepeatSection,
}: SectionQuizModalProps) {
  const baseQuestions = useMemo(
    () => getSectionQuizQuestions(language, sectionNumber, level),
    [language, sectionNumber, level]
  );

  const [quizSeed, setQuizSeed] = useState(0);
  const questions = useMemo(
    () => prepareQuestions(baseQuestions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseQuestions, quizSeed]
  );

  const [phase, setPhase] = useState<"intro" | "active" | "result">(
    startImmediately ? "active" : "intro"
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submittedAnswer, setSubmittedAnswer] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [awardedXpThisAttempt, setAwardedXpThisAttempt] = useState(0);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");

  const soundStopRef = useRef<(() => void) | null>(null);
  const recordedPassRef = useRef(false);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const scorePercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const isPassed = scorePercent >= SECTION_QUIZ_PASS_PERCENT;

  useEffect(() => {
    const items = questions
      .filter((q) => Boolean(q.targetPhrase))
      .map((q) => ({ text: q.targetPhrase as string, speechLang: language.speechLang }));
    if (items.length > 0) {
      prefetchNativeAudio(items, 3);
    }
    return () => {
      stopSpeaking();
      if (soundStopRef.current) {
        soundStopRef.current();
        soundStopRef.current = null;
      }
    };
  }, [language.speechLang, questions]);

  const handlePlayPhrase = useCallback(
    (phrase: string) => {
      try {
        unlockSpeechAudio();
        if (audioStatus === "playing" || audioStatus === "loading") {
          stopSpeaking();
          setAudioStatus("idle");
          return;
        }
        speakNativeText(
          phrase,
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
    },
    [audioStatus, language.speechLang]
  );

  const handleCheckAnswer = () => {
    try {
      unlockSpeechAudio();
      if (selectedOption === null || submittedAnswer || !currentQuestion) return;
      setSubmittedAnswer(true);
      if (selectedOption === currentQuestion.shuffledCorrectIndex) {
        setCorrectCount((c) => c + 1);
      }
      if (currentQuestion.targetPhrase) {
        speakNativeText(currentQuestion.targetPhrase, language.speechLang);
      }
    } catch {
      // ignore audio error on check
    }
  };

  const handleNextOrFinish = () => {
    stopSpeaking();
    setAudioStatus("idle");

    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setSubmittedAnswer(false);
      return;
    }

    const finalPercent =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passedNow = finalPercent >= SECTION_QUIZ_PASS_PERCENT;

    if (soundStopRef.current) {
      soundStopRef.current();
      soundStopRef.current = null;
    }

    if (passedNow) {
      const xpBonus = alreadyPassed || recordedPassRef.current ? 0 : SECTION_QUIZ_XP_BONUS;
      recordedPassRef.current = true;
      setAwardedXpThisAttempt(xpBonus);
      soundStopRef.current = playNewYearCelebrationSound();
      onPassQuiz({
        sectionNumber,
        scorePercent: finalPercent,
        xpBonus,
      });
    } else {
      setAwardedXpThisAttempt(0);
      soundStopRef.current = playQuizRetrySound();
    }

    setPhase("result");
  };

  const handleRetryQuiz = () => {
    if (soundStopRef.current) {
      soundStopRef.current();
      soundStopRef.current = null;
    }
    stopSpeaking();
    setAudioStatus("idle");
    setQuizSeed((s) => s + 1);
    setCurrentIndex(0);
    setSelectedOption(null);
    setSubmittedAnswer(false);
    setCorrectCount(0);
    setAwardedXpThisAttempt(0);
    setPhase("active");
  };

  const progressPercent =
    phase === "result"
      ? 100
      : phase === "intro"
        ? 0
        : Math.round(((currentIndex + (submittedAnswer ? 1 : 0)) / Math.max(1, totalQuestions)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Quiz Section ${sectionNumber}`}
    >
      <div className="w-full max-w-xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Top Header Bar */}
        <header className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl leading-none shrink-0">{language.flag}</span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-sky-700 truncate">
                Quiz Evaluasi Section {sectionNumber}
                {nextSectionNumber ? ` → Section ${nextSectionNumber}` : ""}
              </p>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                {language.name} · {level === "kids" ? "For Kids" : level === "advanced" ? "Advanced" : level === "intermediate" ? "Intermediate" : "Beginner"} · Syarat Lulus ≥ {SECTION_QUIZ_PASS_PERCENT}% · Bonus +{SECTION_QUIZ_XP_BONUS} XP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup quiz"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Progress Bar */}
        {phase !== "intro" && (
          <div className="h-2 bg-slate-100 w-full">
            <div
              className={`h-full transition-all duration-300 ${
                phase === "result"
                  ? isPassed
                    ? "bg-emerald-500"
                    : "bg-rose-500"
                  : "bg-sky-500"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Stage 1: Intro */}
        {phase === "intro" && (
          <div className="p-6 sm:p-8 text-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-sky-50 border border-sky-200 mx-auto flex items-center justify-center">
              <Award className="w-10 h-10 text-sky-600" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
                {nextSectionNumber
                  ? `Uji Kemampuan Menuju Section ${nextSectionNumber}`
                  : `Evaluasi Akhir Section ${sectionNumber}`}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                Materi yang diuji: <span className="font-bold text-slate-800">{sectionTitle}</span>.
                Jawab minimal <span className="font-bold text-emerald-700">80% benar (4 dari 5 soal)</span>{" "}
                untuk mendapatkan bonus <span className="font-bold text-sky-600">+{SECTION_QUIZ_XP_BONUS} XP</span>{" "}
                {nextSectionNumber
                  ? `dan membuka akses ke Section ${nextSectionNumber}.`
                  : "dan menuntaskan level ini!"}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-lg font-extrabold text-slate-900 tabular-nums">{totalQuestions} Soal</p>
                <p className="text-[11px] font-semibold text-slate-500">Pilihan Ganda</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="text-lg font-extrabold text-emerald-700 tabular-nums">≥ 80%</p>
                <p className="text-[11px] font-semibold text-emerald-700">Batas Lulus</p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3">
                <p className="text-lg font-extrabold text-sky-600 tabular-nums">
                  {alreadyPassed ? "Selesai" : `+${SECTION_QUIZ_XP_BONUS} XP`}
                </p>
                <p className="text-[11px] font-semibold text-sky-700">Hadiah Lulus</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Kembali ke Materi
              </button>
              <button
                type="button"
                onClick={() => setPhase("active")}
                className="flex-[1.5] min-h-[46px] px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-extrabold border-b-4 border-sky-700 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Mulai Quiz Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Stage 2: Active Quiz Question */}
        {phase === "active" && currentQuestion && (
          <div className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500 tabular-nums">
              <span>
                Pertanyaan {currentIndex + 1} dari {totalQuestions}
              </span>
              <span>Skor saat ini: {correctCount}/{currentIndex + (submittedAnswer ? 1 : 0)} benar</span>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {currentQuestion.promptId}
              </h3>

              {currentQuestion.targetPhrase && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePlayPhrase(currentQuestion.targetPhrase!)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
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
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {audioStatus === "playing" ? "Stop Audio" : "Dengarkan Pelafalan"}
                    </span>
                  </button>
                  {currentQuestion.romanization && (
                    <span className="text-xs font-semibold text-slate-500">
                      Cara baca: {currentQuestion.romanization}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Multiple-Choice Options */}
            <div className="space-y-2.5">
              {currentQuestion.shuffledOptions.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrectOption = idx === currentQuestion.shuffledCorrectIndex;
                const letter = ["A", "B", "C", "D"][idx] || String(idx + 1);

                let optionStyle =
                  "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 text-slate-800";
                if (submittedAnswer) {
                  if (isCorrectOption) {
                    optionStyle = "border-emerald-500 bg-emerald-50 text-emerald-950";
                  } else if (isSelected && !isCorrectOption) {
                    optionStyle = "border-rose-400 bg-rose-50 text-rose-950";
                  } else {
                    optionStyle = "border-slate-200 bg-slate-50 text-slate-400";
                  }
                } else if (isSelected) {
                  optionStyle = "border-sky-500 bg-sky-50 text-sky-950 ring-2 ring-sky-500/20";
                }

                return (
                  <button
                    key={`${currentQuestion.id}-opt-${idx}`}
                    type="button"
                    disabled={submittedAnswer}
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full min-h-[48px] px-4 py-3 rounded-2xl border-2 text-left text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer disabled:cursor-default ${optionStyle}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                        submittedAnswer && isCorrectOption
                          ? "bg-emerald-600 text-white"
                          : submittedAnswer && isSelected && !isCorrectOption
                            ? "bg-rose-600 text-white"
                            : isSelected
                              ? "bg-sky-600 text-white"
                              : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 leading-snug">{option}</span>
                  </button>
                );
              })}
            </div>

            {/* Instant Answer Feedback */}
            {submittedAnswer && (
              <div
                className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs ${
                  selectedOption === currentQuestion.shuffledCorrectIndex
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                {selectedOption === currentQuestion.shuffledCorrectIndex ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5 leading-relaxed">
                  <p className="font-extrabold">
                    {selectedOption === currentQuestion.shuffledCorrectIndex
                      ? "Benar! Jawaban kamu tepat."
                      : `Kurang tepat. Jawaban benar: "${currentQuestion.shuffledOptions[currentQuestion.shuffledCorrectIndex]}"`}
                  </p>
                  <p>{currentQuestion.explanationId}</p>
                </div>
              </div>
            )}

            {/* Footer Action */}
            <div className="pt-1 flex justify-end">
              {!submittedAnswer ? (
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleCheckAnswer}
                  className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white text-sm font-extrabold border-b-4 border-sky-700 cursor-pointer whitespace-nowrap"
                >
                  Periksa Jawaban
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-extrabold border-b-4 border-emerald-700 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {currentIndex + 1 < totalQuestions ? "Pertanyaan Berikutnya" : "Lihat Hasil Quiz"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Stage 3A: PASS Celebration Card (Happy New Year style fireworks + 3s sound + +50 XP) */}
        {phase === "result" && isPassed && (
          <div className="relative bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 text-center space-y-6 overflow-hidden">
            <CelebrationFireworksCanvas />

            <div className="relative z-10 space-y-4 animate-celebration-pop">
              <div className="w-24 h-24 rounded-3xl bg-amber-400/20 border-2 border-amber-300/60 mx-auto flex items-center justify-center shadow-lg">
                <PartyPopper className="w-12 h-12 text-amber-300" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase">
                  Selamat · Lulus Evaluasi Section {sectionNumber}!
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                  {nextSectionNumber
                    ? `Hore! Section ${nextSectionNumber} Resmi Terbuka!`
                    : `Luar Biasa! Section ${sectionNumber} Tuntas!`}
                </h2>
                <p className="text-sm text-slate-200 max-w-md mx-auto leading-relaxed">
                  Kamu berhasil menjawab{" "}
                  <span className="font-extrabold text-emerald-300 tabular-nums">
                    {correctCount}/{totalQuestions} soal ({scorePercent}%)
                  </span>{" "}
                  dengan benar dan melampaui syarat kelulusan 80%.
                </p>
              </div>

              {/* Score & +50 XP Highlight */}
              <div className="max-w-sm mx-auto rounded-2xl border border-amber-300/40 bg-white/10 backdrop-blur-xs p-4 flex items-center justify-around gap-4">
                <div>
                  <p className="text-2xl font-extrabold text-emerald-300 tabular-nums">
                    {scorePercent}%
                  </p>
                  <p className="text-[11px] font-semibold text-slate-300">Skor Akhir</p>
                </div>
                <div className="h-10 w-px bg-white/20" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-extrabold text-amber-300 tabular-nums inline-flex items-center gap-1">
                    <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
                    <span>
                      {awardedXpThisAttempt > 0 ? `+${awardedXpThisAttempt} XP` : "+50 XP"}
                    </span>
                  </p>
                  <p className="text-[11px] font-semibold text-slate-300">
                    {awardedXpThisAttempt > 0 ? "Bonus Ditambahkan" : "Bonus Sudah Diraih"}
                  </p>
                </div>
              </div>

              {nextSectionTitle && (
                <p className="text-xs font-medium text-sky-200 flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>Berikutnya: {nextSectionTitle}</span>
                </p>
              )}

              <div className="pt-1 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => onContinueNextSection(nextSectionNumber)}
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm border-b-4 border-emerald-700 inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {nextSectionNumber
                      ? `Lanjutkan ke Section ${nextSectionNumber}`
                      : "Kembali ke Learning Path"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage 3B: FAIL Crying Card (< 80%) */}
        {phase === "result" && !isPassed && (
          <div className="p-6 sm:p-8 text-center space-y-5 bg-gradient-to-b from-rose-50/70 via-white to-white">
            <CryingMascotIllustration />

            <div className="space-y-2">
              <p className="text-xs font-extrabold tracking-wide text-rose-600 uppercase">
                Skor Belum Mencapai 80%
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
                Yah, Belum Lulus Kali Ini...
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                Kamu menjawab{" "}
                <span className="font-extrabold text-rose-700 tabular-nums">
                  {correctCount}/{totalQuestions} benar ({scorePercent}%)
                </span>
                . Dibutuhkan minimal{" "}
                <span className="font-bold text-slate-900">80% (4/5 benar)</span>{" "}
                untuk membuka{" "}
                {nextSectionNumber ? `Section ${nextSectionNumber}` : "kelulusan section ini"}.
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs font-semibold text-rose-900 max-w-md mx-auto">
              Jangan berkecil hati! Ulangi kembali lesson pada Section {sectionNumber} agar kosakata dan kalimatnya makin melekat, lalu coba quiz lagi.
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => onRepeatSection(sectionNumber)}
                className="flex-[1.3] min-h-[48px] px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-extrabold border-b-4 border-sky-700 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Ulangi Lesson Section {sectionNumber}</span>
              </button>
              <button
                type="button"
                onClick={handleRetryQuiz}
                className="flex-1 min-h-[48px] px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Coba Quiz Lagi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

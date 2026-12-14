import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  buildExamPracticeSession,
  calculateExamScoreSimulation,
  EXAM_XP_REWARD,
  getExamProfileForLanguage,
  getRecommendedAudioRate,
  resolveDefaultExamTrack,
  type ExamTrackMode,
} from "../data/examPracticeData";
import type { DifficultyLevel, LanguageItem } from "../types";
import { speakNativeText, stopSpeaking, unlockSpeechAudio } from "../utils/speech";

interface ExamPracticeViewProps {
  language: LanguageItem;
  activeLevel: DifficultyLevel;
  onAwardExamXp: (sessionKey: string, earnedXp: number) => void;
  onBack: () => void;
}

const TRACK_OPTIONS: Array<{ id: ExamTrackMode; label: string }> = [
  { id: "standard", label: "Campuran Tes" },
  { id: "beginner", label: "Dasar" },
  { id: "intermediate", label: "Menengah" },
  { id: "advanced", label: "Lanjut" },
  { id: "kids", label: "For Kids" },
];

export function ExamPracticeView({
  language,
  activeLevel,
  onAwardExamXp,
  onBack,
}: ExamPracticeViewProps) {
  const [track, setTrack] = useState<ExamTrackMode>(() =>
    resolveDefaultExamTrack(activeLevel)
  );
  const [sessionSeed, setSessionSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<"stimulus" | "passage" | null>(
    null
  );
  const [bannerFailed, setBannerFailed] = useState(false);
  const [xpClaimedThisSession, setXpClaimedThisSession] = useState(false);
  const [xpNoticeError, setXpNoticeError] = useState<string | null>(null);

  const claimedSessionKeysRef = useRef<Set<string>>(new Set());
  const transitionTimerRef = useRef<number | null>(null);
  const prevActiveLevelRef = useRef<DifficultyLevel>(activeLevel);

  const profile = useMemo(() => getExamProfileForLanguage(language), [language]);

  const questions = useMemo(() => {
    try {
      return buildExamPracticeSession(language, track, sessionSeed);
    } catch {
      return buildExamPracticeSession(null, "standard", 0);
    }
  }, [language, track, sessionSeed]);

  const sessionKey = `${language.code}::${track}::${sessionSeed}`;
  const activeTrackLabel = useMemo(
    () => TRACK_OPTIONS.find((opt) => opt.id === track)?.label || "Campuran Tes",
    [track]
  );

  // Sync automatically if user changes global level selector externally
  useEffect(() => {
    if (prevActiveLevelRef.current !== activeLevel) {
      prevActiveLevelRef.current = activeLevel;
      try {
        stopSpeaking();
        setSpeakingTarget(null);
        setTrack(resolveDefaultExamTrack(activeLevel));
        setCurrentIndex(0);
        setAnswers([]);
        setIsFinished(false);
        setXpClaimedThisSession(false);
        setXpNoticeError(null);
      } catch {
        // ignore external sync error
      }
    }
  }, [activeLevel]);

  // Reset session safely whenever active language changes
  useEffect(() => {
    setCurrentIndex(0);
    setAnswers([]);
    setIsFinished(false);
    setXpClaimedThisSession(false);
    setXpNoticeError(null);
    setSpeakingTarget(null);
    try {
      stopSpeaking();
    } catch {
      // ignore audio stop errors
    }
  }, [language.code]);

  // Cleanup audio and transition timer on unmount
  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      try {
        stopSpeaking();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const currentQuestion = questions[currentIndex] || questions[0];
  const selectedOption =
    typeof answers[currentIndex] === "number" ? answers[currentIndex] : null;
  const hasAnsweredCurrent = selectedOption !== null;

  const simulationResult = useMemo(() => {
    if (!isFinished) return null;
    try {
      return calculateExamScoreSimulation({
        language,
        questions,
        answers,
        track,
      });
    } catch {
      return calculateExamScoreSimulation({
        language: null,
        questions: [],
        answers: [],
        track,
      });
    }
  }, [answers, isFinished, language, questions, track]);

  const handlePlayAudio = useCallback(
    (text: string | undefined, target: "stimulus" | "passage") => {
      if (!text) return;
      try {
        unlockSpeechAudio();
        if (speakingTarget === target) {
          stopSpeaking();
          setSpeakingTarget(null);
          return;
        }
        const rate = currentQuestion?.recommendedRate || getRecommendedAudioRate(track);
        speakNativeText(
          text,
          language.speechLang,
          () => setSpeakingTarget(target),
          () => setSpeakingTarget(null),
          {
            rate,
            onError: () => setSpeakingTarget(null),
          }
        );
      } catch {
        setSpeakingTarget(null);
      }
    },
    [currentQuestion?.recommendedRate, language.speechLang, speakingTarget, track]
  );

  const handleSelectTrack = (nextTrack: ExamTrackMode) => {
    try {
      stopSpeaking();
      setSpeakingTarget(null);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      setIsTransitioning(true);
      setTrack(nextTrack);
      setCurrentIndex(0);
      setAnswers([]);
      setIsFinished(false);
      setXpClaimedThisSession(false);
      setXpNoticeError(null);
      transitionTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        transitionTimerRef.current = null;
      }, 170);
    } catch {
      setIsTransitioning(false);
    }
  };

  const handleSelectAnswer = (optionIdx: number) => {
    if (hasAnsweredCurrent) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optionIdx;
      return next;
    });
  };

  const handleAdvanceOrFinish = () => {
    try {
      stopSpeaking();
      setSpeakingTarget(null);
    } catch {
      // ignore
    }

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((idx) => idx + 1);
      return;
    }

    setIsFinished(true);
    try {
      if (!claimedSessionKeysRef.current.has(sessionKey)) {
        claimedSessionKeysRef.current.add(sessionKey);
        onAwardExamXp(sessionKey, EXAM_XP_REWARD);
        setXpClaimedThisSession(true);
      }
    } catch {
      setXpNoticeError(
        "Simulasi skor tetap tampil normal, namun sinkronisasi +3 XP mengalami kendala sementara."
      );
    }
  };

  const handleStartNewSession = () => {
    try {
      stopSpeaking();
      setSpeakingTarget(null);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      setIsTransitioning(true);
      setSessionSeed((s) => s + 1);
      setCurrentIndex(0);
      setAnswers([]);
      setIsFinished(false);
      setXpClaimedThisSession(false);
      setXpNoticeError(null);
      transitionTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        transitionTimerRef.current = null;
      }, 170);
    } catch {
      setIsTransitioning(false);
    }
  };

  const progressPct = Math.round(
    ((isFinished ? questions.length : currentIndex + (hasAnsweredCurrent ? 1 : 0)) /
      Math.max(1, questions.length)) *
      100
  );

  const isKidsPresentation = track === "kids" || Boolean(currentQuestion?.emojiCue);
  const currentRate = currentQuestion?.recommendedRate || getRecommendedAudioRate(track);
  const audioTempoNote =
    currentRate <= 0.87 ? "Tempo lambat & jelas" : currentRate < 0.98 ? "Tempo percakapan" : "Tempo alami ujian";

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">
      {/* Header & Track Selector */}
      <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold">
            <span className="text-slate-900 font-extrabold">
              {language.flag} {language.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{profile.tierLabels[track]}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-extrabold tabular-nums">
              +{EXAM_XP_REWARD} XP / Sesi
            </span>
          </div>
        </div>

        {/* Compact Banner Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch bg-gradient-to-br from-slate-900 via-sky-950 to-teal-900 text-white">
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-center space-y-2.5">
            <p className="text-xs font-bold text-sky-200 tracking-wide">
              Exam &amp; Proficiency Practice · {language.name} ({language.nativeName})
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance">
              {profile.examName}
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
              {profile.descriptionId}
            </p>

            {/* Interactive Track Selector */}
            <div className="pt-2">
              <div
                role="tablist"
                aria-label="Pilih fokus tingkat latihan ujian"
                className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-950/35 border border-white/15 rounded-xl"
              >
                {TRACK_OPTIONS.map((opt) => {
                  const active = track === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectTrack(opt.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-white text-slate-900 shadow-sm"
                          : "bg-white/10 text-sky-100/85 hover:bg-white/20"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="md:col-span-5 bg-slate-900/40 flex items-center justify-center overflow-hidden">
            {!bannerFailed ? (
              <img
                src="/assets/aistudio/1797055871185_599cbb8b.jpg"
                alt="Exam and Proficiency Practice — Simulasi Estimasi Skor"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full max-h-[210px] md:max-h-full object-cover select-none"
              />
            ) : (
              <div className="p-6 flex flex-col items-center justify-center text-center space-y-2">
                <ClipboardCheck className="w-10 h-10 text-amber-300" />
                <p className="text-xs font-bold text-sky-100">
                  {profile.examShortName} · Simulasi Skor
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Micro-Loading Skeleton on Level Switch */}
      {isTransitioning ? (
        <section
          aria-live="polite"
          aria-label="Memuat soal sesuai tingkat kesulitan"
          className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Menyiapkan paket soal {activeTrackLabel}...</span>
            <span className="tabular-nums">{profile.tierLabels[track]}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 animate-pulse" />
          <div className="h-24 w-full rounded-2xl bg-slate-100 animate-pulse" />
          <div className="space-y-2.5">
            <div className="h-12 w-full rounded-2xl bg-slate-100 animate-pulse" />
            <div className="h-12 w-full rounded-2xl bg-slate-100 animate-pulse" />
            <div className="h-12 w-full rounded-2xl bg-slate-100 animate-pulse" />
          </div>
        </section>
      ) : !isFinished && currentQuestion ? (
        <section
          aria-label="Sesi Latihan Exam dan Profisiensi"
          className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs"
        >
          {/* Progress Header */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-500 font-semibold">
                <span className="font-extrabold text-sky-700">
                  {currentQuestion.skillLabelId}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-700 font-bold">
                  {currentQuestion.tierTagId}
                </span>
                {currentQuestion.contextBannerId &&
                  currentQuestion.contextBannerId !== currentQuestion.tierTagId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{currentQuestion.contextBannerId}</span>
                    </>
                  )}
              </div>
              <span className="font-extrabold text-slate-800 tabular-nums shrink-0">
                Soal {currentIndex + 1} / {questions.length}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Reading Passage Box (Menengah 2–3 lines / Lanjut 4–6 lines) */}
          {currentQuestion.readingPassage && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                  <BookOpen className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>Teks Bacaan</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="font-semibold text-slate-500">{audioTempoNote}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayAudio(currentQuestion.readingPassage, "passage")}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    speakingTarget === "passage"
                      ? "bg-sky-600 border-sky-700 text-white"
                      : "bg-white border-slate-200 text-sky-700 hover:bg-sky-50"
                  }`}
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>Dengar Bacaan</span>
                </button>
              </div>

              <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed whitespace-pre-line break-words">
                {currentQuestion.readingPassage}
              </p>
            </div>
          )}

          {/* Stimulus Box (with Kids Emoji Cue & Rate-Calibrated Native Audio) */}
          {currentQuestion.targetStimulus && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isKidsPresentation
                  ? "border-amber-200 bg-amber-50/60"
                  : "border-sky-100 bg-sky-50/60"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {currentQuestion.emojiCue && (
                  <span
                    aria-hidden="true"
                    className="text-3xl sm:text-4xl leading-none select-none shrink-0 mt-0.5"
                  >
                    {currentQuestion.emojiCue}
                  </span>
                )}
                <div className="space-y-1 min-w-0">
                  <p
                    className={`${
                      isKidsPresentation
                        ? "text-xl sm:text-2xl font-extrabold"
                        : "text-base sm:text-lg font-extrabold"
                    } text-slate-900 break-words leading-snug`}
                  >
                    {currentQuestion.targetStimulus}
                  </p>
                  {currentQuestion.romanization && (
                    <p
                      className={`${
                        isKidsPresentation
                          ? "text-xs sm:text-sm font-bold text-slate-600"
                          : "text-xs font-medium text-slate-500"
                      }`}
                    >
                      Cara baca: {currentQuestion.romanization}
                    </p>
                  )}
                  <p className="text-[11px] font-semibold text-slate-400">
                    {audioTempoNote}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handlePlayAudio(currentQuestion.targetStimulus, "stimulus")}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap ${
                  speakingTarget === "stimulus"
                    ? "bg-sky-600 border-sky-700 text-white"
                    : "bg-white border-sky-200 text-sky-700 hover:bg-sky-100"
                }`}
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>Dengar Audio</span>
              </button>
            </div>
          )}

          {/* Question Prompt */}
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug text-balance">
            {currentQuestion.promptId}
          </h2>

          {/* 4 Options */}
          <div className="grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentQuestion.correctIndex;

              let btnStyle =
                "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 text-slate-800";
              if (hasAnsweredCurrent) {
                if (isCorrectOption) {
                  btnStyle =
                    "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold";
                } else if (isSelected) {
                  btnStyle = "border-rose-400 bg-rose-50 text-rose-950";
                } else {
                  btnStyle = "border-slate-200 bg-slate-50/60 text-slate-400";
                }
              }

              const optionLetter = String.fromCharCode(65 + idx);

              return (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={hasAnsweredCurrent}
                  onClick={() => handleSelectAnswer(idx)}
                  className={`min-h-[48px] w-full text-left px-4 py-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                        hasAnsweredCurrent && isCorrectOption
                          ? "bg-emerald-600 text-white"
                          : hasAnsweredCurrent && isSelected
                            ? "bg-rose-600 text-white"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {optionLetter}
                    </span>
                    <span className="text-sm leading-snug break-words">{opt}</span>
                  </div>

                  {hasAnsweredCurrent && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Benar</span>
                    </span>
                  )}
                  {hasAnsweredCurrent && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-700 shrink-0 whitespace-nowrap">
                      <XCircle className="w-4 h-4" />
                      <span>Kurang Tepat</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback & Next Button */}
          {hasAnsweredCurrent && (
            <div className="pt-2 space-y-4">
              <div
                className={`rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${
                  selectedOption === currentQuestion.correctIndex
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                    : "border-amber-200 bg-amber-50/70 text-slate-800"
                }`}
              >
                <p className="font-extrabold mb-1">
                  {selectedOption === currentQuestion.correctIndex
                    ? "Jawaban Tepat!"
                    : "Pembahasan Singkat"}
                </p>
                <p>{currentQuestion.explanationId}</p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvanceOrFinish}
                  className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-sky-800 active:translate-y-0.5 transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {currentIndex + 1 < questions.length
                      ? "Soal Berikutnya"
                      : "Lihat Estimasi Skor"}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        simulationResult && (
          <section
            aria-label="Hasil Simulasi Estimasi Skor Latihan"
            className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6 shadow-xs"
          >
            {/* Score Simulation Headline */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-sky-700">
                  Simulasi Selesai · {language.flag} {language.name} ·{" "}
                  {simulationResult.trackLabelId}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {simulationResult.scaleLabel}
                </h2>
                <p className="text-xs text-slate-500 font-semibold">
                  {simulationResult.readinessLabelId}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-teal-50/70 px-5 py-3.5 text-left sm:text-right shrink-0">
                <p className="text-[11px] font-bold text-slate-500">
                  Estimasi Skor Simulasi
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                  {simulationResult.estimatedScoreFormatted}
                </p>
              </div>
            </div>

            {/* Mandatory Clear Simulation Disclaimer */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="font-semibold leading-relaxed">
                {simulationResult.simulationNoticeId}
              </p>
            </div>

            {/* Key Session Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-bold text-slate-500">Jawaban Benar</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {simulationResult.correctCount} / {simulationResult.totalQuestions}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-bold text-slate-500">Akurasi Sesi</p>
                <p className="text-lg sm:text-xl font-extrabold text-sky-700 tabular-nums mt-0.5">
                  {simulationResult.accuracyPercent}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-bold text-slate-500">Estimasi Level</p>
                <p className="text-lg sm:text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5">
                  CEFR {simulationResult.cefrEstimate}
                </p>
              </div>
            </div>

            {/* Per-Skill Breakdown */}
            {simulationResult.skillBreakdown.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-slate-700 tracking-wide">
                  Rincian Kemampuan Sesi
                </h3>
                <div className="space-y-2.5">
                  {simulationResult.skillBreakdown.map((item) => (
                    <div key={item.skill} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>{item.labelId}</span>
                        <span className="tabular-nums text-slate-900">
                          {item.correct}/{item.total} ({item.percent}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-full transition-all duration-300"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Evaluation & Next Level Advice */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900">
                {simulationResult.evaluationSummaryId}
              </p>
              <p className="text-slate-600">{simulationResult.nextLevelAdviceId}</p>
            </div>

            {/* +3 XP Claim Confirmation */}
            {xpClaimedThisSession && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 flex items-center gap-2 text-xs font-extrabold text-emerald-800">
                <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Selamat! +{EXAM_XP_REWARD} XP sesi selesai telah ditambahkan ke progres
                  belajarmu.
                </span>
              </div>
            )}
            {xpNoticeError && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
                {xpNoticeError}
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Kembali ke Halaman Utama</span>
              </button>

              <button
                type="button"
                onClick={handleStartNewSession}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-sky-800 active:translate-y-0.5 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Latihan Sesi Baru (+{EXAM_XP_REWARD} XP)</span>
              </button>
            </div>
          </section>
        )
      )}
    </div>
  );
}

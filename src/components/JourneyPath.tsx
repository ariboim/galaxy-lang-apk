import { useEffect, useState } from "react";
import {
  AlignLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  Crown,
  Gamepad2,
  Info,
  Languages,
  Lock,
  MessageSquareHeart,
  Mic,
  PenTool,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Type,
  Volume2,
  X,
} from "lucide-react";
import { getLevelMetaForFunGame } from "../data/funGameData";
import { getJourneyUnitsForLevel } from "../data/languages";
import type { DifficultyLevel, JourneyNode, LanguageItem, StudySchedule } from "../types";
import type {
  AdvanceCertificateRecord,
  AdvanceProgressSummary,
} from "../utils/advanceCertificate";
import { registerBackOverlay } from "../utils/backNavigation";
import { formatStudyDaysSummary } from "../utils/alarm";
import { prefetchNativeAudio, speakNativeText, unlockSpeechAudio } from "../utils/speech";

interface JourneyPathProps {
  language: LanguageItem;
  level: DifficultyLevel;
  onChangeLevel: (level: DifficultyLevel) => void;
  completedNodeIds: string[];
  passedSectionQuizzes: number[];
  sectionQuizScores: Record<number, number>;
  repeatNoticeSection: number | null;
  onDismissRepeatNotice: () => void;
  onStartSectionQuiz: (sectionNumber: number) => void;
  isTrialAvailable: boolean;
  isPaywalled: boolean;
  requiresRegistration: boolean;
  hasActivePass: boolean;
  onSelectNode: (node: JourneyNode) => void;
  onOpenPaywall: () => void;
  onRequireRegistration: () => void;
  onOpenLanguagePicker: () => void;
  schedule: StudySchedule;
  hasSavedSchedule: boolean;
  onOpenSchedule: () => void;
  onOpenFunGame?: () => void;
  onOpenVideoLessons?: () => void;
  onOpenClub?: () => void;
  onOpenExamPractice?: () => void;
  advanceCertificate?: AdvanceCertificateRecord | null;
  advanceProgress?: AdvanceProgressSummary | null;
  onOpenAdvanceCertificate?: () => void;
}

const LEVELS: {
  id: DifficultyLevel;
  label: string;
  tagline: string;
  activeClass: string;
}[] = [
  {
    id: "kids",
    label: "For Kids",
    tagline: "Materi ceria anak: sapaan, angka 1–20, warna, hewan, keluarga & kalimat pendek",
    activeClass: "bg-amber-600 text-white shadow-sm",
  },
  {
    id: "beginner",
    label: "Beginner",
    tagline: "Dasar aksara, kosakata inti & kalimat sederhana",
    activeClass: "bg-sky-600 text-white shadow-sm",
  },
  {
    id: "intermediate",
    label: "Intermediate",
    tagline: "Percakapan harian, alasan & struktur kalimat menengah",
    activeClass: "bg-indigo-600 text-white shadow-sm",
  },
  {
    id: "advanced",
    label: "Advanced",
    tagline: "Ungkapan idiomatik, nuansa formal-santai & diskusi kompleks",
    activeClass: "bg-emerald-600 text-white shadow-sm",
  },
];

export function JourneyPath({
  language,
  level,
  onChangeLevel,
  completedNodeIds,
  passedSectionQuizzes,
  sectionQuizScores,
  repeatNoticeSection,
  onDismissRepeatNotice,
  onStartSectionQuiz,
  isTrialAvailable,
  isPaywalled,
  requiresRegistration,
  hasActivePass,
  onSelectNode,
  onOpenPaywall,
  onRequireRegistration,
  onOpenLanguagePicker,
  schedule,
  hasSavedSchedule,
  onOpenSchedule,
  onOpenFunGame,
  onOpenVideoLessons,
  onOpenClub,
  onOpenExamPractice,
  advanceCertificate,
  advanceProgress,
  onOpenAdvanceCertificate,
}: JourneyPathProps) {
  const [mascotFailed, setMascotFailed] = useState(false);
  const [kidsBannerFailed, setKidsBannerFailed] = useState(false);
  const [examBannerFailed, setExamBannerFailed] = useState(false);
  const [certBannerThumbFailed, setCertBannerThumbFailed] = useState(false);
  const [certInfoOpen, setCertInfoOpen] = useState(false);
  const [chestFailed, setChestFailed] = useState(false);
  const [speakingGreeting, setSpeakingGreeting] = useState(false);

  useEffect(() => {
    prefetchNativeAudio([{ text: language.greeting, speechLang: language.speechLang }], 1);
  }, [language.greeting, language.speechLang]);

  useEffect(() => {
    if (!certInfoOpen) return;
    try {
      return registerBackOverlay("journey-cert-info", () => {
        setCertInfoOpen(false);
      }, 110);
    } catch {
      return undefined;
    }
  }, [certInfoOpen]);

  const handlePlayGreeting = () => {
    try {
      unlockSpeechAudio();
      speakNativeText(
        language.greeting,
        language.speechLang,
        () => setSpeakingGreeting(true),
        () => setSpeakingGreeting(false),
        {
          onError: () => setSpeakingGreeting(false),
        }
      );
    } catch {
      setSpeakingGreeting(false);
    }
  };

  const handleOpenForKidsBanner = () => {
    try {
      if (level !== "kids") {
        onChangeLevel("kids");
      }
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          try {
            const firstKidsSection = document.getElementById("journey-section-1");
            if (firstKidsSection) {
              firstKidsSection.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          } catch {
            // Safe fallback if smooth scroll is unsupported
          }
        }, 80);
      }
    } catch {
      onChangeLevel("kids");
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0 max-w-full">
      {/* Hero Greeting & Level Bar */}
      <section className="w-full min-w-0 max-w-full rounded-2xl sm:rounded-3xl border border-slate-200 bg-gradient-to-br from-sky-50/90 via-white to-white p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white border border-sky-100 p-1.5 overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
              {!mascotFailed ? (
                <img
                  src="/assets/aistudio/1796017701864_ec9fc373.jpg"
                  alt="Superlingo — AI Language Tutor"
                  onError={() => setMascotFailed(true)}
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <div className="w-full h-full bg-sky-500 text-white flex items-center justify-center font-display font-extrabold text-2xl rounded-2xl">
                  S
                </div>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <button
                  type="button"
                  onClick={onOpenLanguagePicker}
                  className="text-sky-700 hover:underline font-bold cursor-pointer"
                >
                  {language.flag} {language.name} ({language.nativeName})
                </button>
                <span aria-hidden="true">·</span>
                {hasActivePass ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold">
                    <Crown className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                    <span>PREMIUM</span>
                  </span>
                ) : (
                  <span>
                    {requiresRegistration
                      ? "Daftar Akun untuk Free Trial"
                      : isTrialAvailable
                        ? "1 Free Trial Ready"
                        : "Trial Completed"}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
                Follow Your Learning Journey
              </h1>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePlayGreeting}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    speakingGreeting
                      ? "bg-sky-500 text-white border-sky-600"
                      : "bg-white text-slate-800 border-slate-200 hover:border-sky-300 hover:bg-sky-50"
                  }`}
                >
                  <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="truncate max-w-[210px] sm:max-w-xs">{language.greeting}</span>
                </button>
                <span className="text-xs text-slate-500">{language.greetingId}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 min-w-0">
          <div className="space-y-1.5 min-w-0 max-w-full">
            <div
              role="tablist"
              aria-label="Pilih level pembelajaran"
              className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-2xl max-w-full"
            >
              {LEVELS.map((lvl) => {
                const active = level === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeLevel(lvl.id)}
                    className={`min-w-0 px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all whitespace-nowrap text-center truncate cursor-pointer ${
                      active
                        ? lvl.activeClass
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              <span className="font-extrabold text-slate-800">
                {(LEVELS.find((l) => l.id === level) || LEVELS[0]).label}:
              </span>{" "}
              {(LEVELS.find((l) => l.id === level) || LEVELS[0]).tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSchedule}
              className={`px-3.5 py-2 rounded-2xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                schedule.calendarSyncedAt
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                  : hasSavedSchedule
                    ? "bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100"
                    : "bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50"
              }`}
            >
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>
                {hasSavedSchedule
                  ? `${formatStudyDaysSummary(schedule.days)} · ${schedule.time}`
                  : "Atur Jadwal & Alarm"}
              </span>
              {schedule.calendarSyncedAt && (
                <span className="text-[10px] font-extrabold text-emerald-700">· GCal</span>
              )}
            </button>

            {requiresRegistration ? (
              <button
                type="button"
                onClick={onRequireRegistration}
                className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold border-b-2 border-sky-700 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Daftar Akun · Gratis 1x Trial
              </button>
            ) : (
              isPaywalled && (
                <button
                  type="button"
                  onClick={onOpenPaywall}
                  className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold border-b-2 border-sky-700 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Unlock {language.name} · Mulai Rp 150.000
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Banner Utama: Superlingo For Kids & Exam Proficiency Practice */}
      <section
        aria-label="Banner Program Utama Superlingo"
        className="w-full min-w-0 max-w-full grid grid-cols-1 md:grid-cols-2 gap-3"
      >
        <button
          type="button"
          onClick={handleOpenForKidsBanner}
          aria-label="Buka Lesson For Kids — Fun & Safe Language Lessons for Kids"
          className="group w-full block rounded-2xl sm:rounded-3xl overflow-hidden border border-amber-200/90 bg-gradient-to-r from-sky-100 via-sky-50 to-amber-50 shadow-xs hover:shadow-md hover:border-amber-300 active:scale-[0.995] transition-all cursor-pointer text-left"
        >
          {!kidsBannerFailed ? (
            <img
              src="/assets/aistudio/1797052821219_03b6a233.jpg"
              alt="Superlingo For Kids — Fun & Safe Language Lessons for Kids"
              onError={() => setKidsBannerFailed(true)}
              className="w-full h-auto block object-cover select-none transition-transform duration-300 group-hover:scale-[1.01]"
            />
          ) : (
            <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-base sm:text-lg font-extrabold text-slate-900">
                  SUPERLINGO FOR KIDS
                </p>
                <p className="text-xs font-semibold text-slate-600">
                  Fun &amp; Safe Language Lessons for Kids — ketuk untuk mulai belajar!
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-amber-700 shrink-0" />
            </div>
          )}
        </button>

        {onOpenExamPractice && (
          <button
            type="button"
            onClick={() => {
              try {
                onOpenExamPractice();
              } catch {
                // fallback no-op
              }
            }}
            aria-label="Buka Exam & Proficiency Practice — Simulasi Estimasi Skor TOEFL, JLPT & Lainnya"
            className="group w-full block rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-200/90 bg-gradient-to-r from-slate-900 via-sky-900 to-teal-800 shadow-xs hover:shadow-md hover:border-sky-300 active:scale-[0.995] transition-all cursor-pointer text-left"
          >
            {!examBannerFailed ? (
              <img
                src="/assets/aistudio/1797055871185_599cbb8b.jpg"
                alt="Exam & Proficiency Practice — TOEFL, JLPT & More — Estimated Practice Score"
                onError={() => setExamBannerFailed(true)}
                className="w-full h-auto block object-cover select-none transition-transform duration-300 group-hover:scale-[1.01]"
              />
            ) : (
              <div className="p-5 sm:p-6 flex items-center justify-between gap-4 text-white">
                <div className="space-y-1 min-w-0">
                  <p className="text-base sm:text-lg font-extrabold">
                    EXAM &amp; PROFICIENCY PRACTICE
                  </p>
                  <p className="text-xs font-semibold text-sky-100">
                    Simulasi TOEFL, JLPT, TOPIK &amp; CEFR — ketuk untuk mulai!
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-amber-300 shrink-0" />
              </div>
            )}
          </button>
        )}
      </section>

      {/* Banner E-Certificate Halaman Utama */}
      <section aria-label="Banner Informasi E-Certificate">
        <button
          type="button"
          onClick={() => {
            try {
              setCertInfoOpen(true);
            } catch {
              // ignore click error
            }
          }}
          aria-label="Informasi E-Certificate Superlingo — Ketuk untuk melihat syarat unduh sertifikat"
          className="group w-full rounded-2xl sm:rounded-3xl border border-amber-300/60 bg-gradient-to-r from-[#0f2d4c] via-[#123960] to-teal-900 p-4 sm:p-5 text-white shadow-xs hover:shadow-md hover:border-amber-300 active:scale-[0.997] transition-all cursor-pointer text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-20 sm:w-24 aspect-[4/3] rounded-xl overflow-hidden border border-amber-300/70 bg-[#fbf7ec] shrink-0 shadow-sm flex items-center justify-center">
              {!certBannerThumbFailed ? (
                <img
                  src="/assets/aistudio/1797071361925_bad1a894.jpg"
                  alt="Contoh E-Certificate Resmi Superlingo"
                  onError={() => setCertBannerThumbFailed(true)}
                  className="w-full h-full object-cover select-none transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <Award className="w-7 h-7 text-amber-600" />
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <p className="text-[11px] sm:text-xs font-extrabold text-amber-300 tracking-wide">
                E-CERTIFICATE RESMI · LEVEL ADVANCE
              </p>
              <h2 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                {advanceCertificate
                  ? `E-Certificate Advance Siap Diunduh (${advanceCertificate.certificateNumber})`
                  : "Dapatkan E-Certificate Kelulusan Superlingo"}
              </h2>
              <p className="text-xs text-sky-100/90 leading-relaxed">
                Ketuk banner ini untuk melihat syarat unduh E-Certificate level Advance &amp; Final Exam.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 group-hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 self-start sm:self-center transition-colors">
            <Info className="w-4 h-4 shrink-0" />
            <span>{advanceCertificate ? "Lihat & Info Sertifikat" : "Info E-Certificate"}</span>
            <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      </section>

      {onOpenFunGame && (() => {
        const gameMeta = getLevelMetaForFunGame(level);
        return (
          <section
            aria-label="Superlingo Fun Game"
            className="w-full min-w-0 max-w-full rounded-2xl sm:rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-50 via-indigo-50/70 to-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Gamepad2 className="w-6 h-6" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm sm:text-base font-extrabold text-slate-900">
                    Superlingo Fun Game
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold border ${gameMeta.badgeClass}`}
                  >
                    {level.toUpperCase()} · {gameMeta.modeTitle}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {language.flag} {language.name} — {gameMeta.modeSubtitle}{" "}
                  <span className="font-bold text-sky-700">({gameMeta.xpRange})</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFunGame}
              className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-indigo-800 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Mainkan Fun Game</span>
            </button>
          </section>
        );
      })()}

      {(onOpenVideoLessons || onOpenClub) && (
        <section
          aria-label="Pintasan Video Lessons dan Superlingo Club"
          className="w-full min-w-0 max-w-full grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {onOpenVideoLessons && (
            <button
              type="button"
              onClick={onOpenVideoLessons}
              className="group w-full min-h-[44px] text-left rounded-2xl sm:rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-white hover:border-sky-300 hover:shadow-sm p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-sky-700 transition-colors">
                      Video Lessons
                    </span>
                    <span className="text-[11px] font-extrabold text-sky-700">
                      {hasActivePass ? "+3 XP / Video" : "Trial 1/Level"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {level === "kids"
                      ? hasActivePass
                        ? "Klip ceria For Kids + 18 video lengkap di 4 level: For Kids, Beginner, Intermediate & Advanced."
                        : "Gratis 1 video per level (For Kids, Beginner, Intermediate & Advanced). Upgrade untuk buka semua video."
                      : hasActivePass
                        ? "Klip lengkap 4 level: For Kids, Beginner, Intermediate & Advanced."
                        : "Gratis 1 video per level (For Kids, Beginner, Intermediate & Advanced). Upgrade untuk buka semua video."}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-sky-100 text-xs font-extrabold text-sky-700">
                <span>
                  {hasActivePass
                    ? "Buka Video Lessons"
                    : "Buka Video Trial · 1/Level"}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          )}

          {onOpenClub && (
            <button
              type="button"
              onClick={onOpenClub}
              className={`group w-full min-h-[44px] text-left rounded-2xl sm:rounded-3xl border p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                level === "kids"
                  ? "border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-white hover:border-amber-300"
                  : "border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-white hover:border-emerald-300 hover:shadow-sm"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-xs ${
                    level === "kids" ? "bg-amber-600" : "bg-emerald-600"
                  }`}
                >
                  <MessageSquareHeart className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      Superlingo Club
                    </span>
                    <span
                      className={`text-[11px] font-extrabold ${
                        level === "kids"
                          ? "text-amber-700"
                          : hasActivePass
                            ? "text-emerald-700"
                            : "text-amber-700"
                      }`}
                    >
                      {level === "kids"
                        ? "Mode For Kids · Room Komunitas Dinonaktifkan"
                        : hasActivePass
                          ? "PREMIUM"
                          : "Khusus PREMIUM"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {level === "kids"
                      ? "Chat komunitas (Room Rame-Rame) tidak tersedia di mode For Kids demi keamanan anak. Ketuk untuk info & chat 1-on-1 sesama For Kids."
                      : hasActivePass
                        ? "Room Rame-Rame, Chat Privat 1-on-1, terjemahan otomatis & Cek Kalimat AI."
                        : "Khusus akun PREMIUM — Room Rame-Rame, Chat Privat 1-on-1, terjemahan otomatis & Cek Kalimat AI."}
                  </p>
                </div>
              </div>

              <div
                className={`flex items-center justify-between pt-2 border-t text-xs font-extrabold ${
                  level === "kids"
                    ? "border-amber-100 text-amber-800"
                    : "border-emerald-100 text-emerald-700"
                }`}
              >
                <span>
                  {level === "kids"
                    ? "Info Mode For Kids"
                    : hasActivePass
                      ? "Masuk ke Superlingo Club"
                      : "Lihat Aturan & Upgrade"}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          )}
        </section>
      )}

      {/* Units & Sinuous Node Path */}
      <div className="space-y-8">
        {(() => {
          const levelUnits = getJourneyUnitsForLevel(level);
          return levelUnits.map((unit, unitIndex) => {
          const sectionNumber = unitIndex + 1;
          const nextSectionNumber =
            unitIndex + 1 < levelUnits.length ? sectionNumber + 1 : null;
          const lockedBySectionQuiz =
            hasActivePass && unitIndex > 0 && !passedSectionQuizzes.includes(unitIndex);
          const sectionPassed = passedSectionQuizzes.includes(sectionNumber);
          const sectionBestScore = sectionQuizScores[sectionNumber];

          const isCjk = language.code === "ja" || language.code === "zh" || language.code === "ko";
          const visibleNodes = unit.nodes
            .filter((n) => n.kind !== "basics-kanji" || isCjk)
            .map((n) => {
              if (n.kind !== "basics-kanji") return n;
              if (language.code === "ja") {
                return { ...n, title: "Kanji Dasar (漢字)", subtitle: "Cara baca, arti & cara penulisan goresan" };
              }
              if (language.code === "zh") {
                return { ...n, title: "Hanzi Dasar (汉字)", subtitle: "Pinyin, arti & cara penulisan goresan" };
              }
              return { ...n, title: "Hanja Dasar (漢字)", subtitle: "Bunyi Hangul, arti & cara penulisan goresan" };
            });

          const sectionCompletedCount = visibleNodes.filter((n) =>
            completedNodeIds.includes(n.id)
          ).length;
          const allSectionLessonsDone = sectionCompletedCount >= visibleNodes.length;

          return (
          <section
            key={unit.id}
            id={`journey-section-${sectionNumber}`}
            className="space-y-6 scroll-mt-24 w-full min-w-0 max-w-full"
          >
            <div
              className={`${
                lockedBySectionQuiz ? "bg-slate-600 border-slate-700" : `${unit.accentBg} ${unit.accentBorder}`
              } text-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border-b-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors w-full min-w-0 max-w-full`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-white/85">
                  Section {sectionNumber} · Unit {unit.number}
                  {lockedBySectionQuiz
                    ? ` · Terkunci (Lulus Quiz Section ${unitIndex} ≥ 80%)`
                    : ""}
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mt-0.5 break-words">{unit.title}</h2>
                <p className="text-xs sm:text-sm text-white/90 mt-1 leading-relaxed">{unit.description}</p>
              </div>
              <span className="text-xs font-bold bg-white/20 px-3.5 py-2 rounded-2xl whitespace-nowrap self-start sm:self-center tabular-nums shrink-0">
                {sectionCompletedCount}/{visibleNodes.length} Completed
              </span>
            </div>

            {repeatNoticeSection === sectionNumber && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-950 w-full min-w-0 max-w-full">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <RotateCcw className="w-4 h-4 text-sky-600 shrink-0 mt-0.5 sm:mt-0" />
                  <p className="font-semibold leading-relaxed">
                    Silakan ulangi lesson di Section {sectionNumber} di bawah ini untuk memantapkan materi sebelum mencoba Quiz Section {sectionNumber} lagi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDismissRepeatNotice}
                  className="text-xs font-bold text-sky-700 hover:text-sky-900 self-end sm:self-center cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tutup
                </button>
              </div>
            )}

            <div className="flex flex-col items-center gap-6 py-2 w-full min-w-0 overflow-x-clip">
              {visibleNodes.map((node, idx) => {
                const isCompleted = completedNodeIds.includes(node.id);
                const lockedByRegistration = requiresRegistration;
                const lockedByPaywall = isPaywalled && !isCompleted;
                const isLocked =
                  lockedByRegistration || lockedByPaywall || lockedBySectionQuiz;
                const handleNodeClick = () => {
                  if (lockedByRegistration) {
                    onRequireRegistration();
                    return;
                  }
                  if (lockedByPaywall) {
                    onOpenPaywall();
                    return;
                  }
                  if (lockedBySectionQuiz) {
                    onStartSectionQuiz(unitIndex);
                    return;
                  }
                  onSelectNode(node);
                };
                const offsetClass =
                  node.offset === "left"
                    ? "-translate-x-6 sm:-translate-x-12"
                    : node.offset === "right"
                      ? "translate-x-6 sm:translate-x-12"
                      : "translate-x-0";

                const isCurrentNext =
                  !isCompleted &&
                  !lockedByPaywall &&
                  !lockedBySectionQuiz &&
                  (idx === 0 || completedNodeIds.includes(visibleNodes[idx - 1]?.id));

                return (
                  <div
                    key={node.id}
                    className={`flex flex-col items-center text-center transition-transform ${offsetClass}`}
                  >
                    {isCurrentNext && (
                      <div className="mb-2 px-3 py-1 rounded-full bg-white border-2 border-sky-400 text-sky-700 text-xs font-extrabold shadow-xs">
                        {requiresRegistration
                          ? "Daftar untuk Free Trial"
                          : isTrialAvailable
                            ? "Start Free Trial"
                            : "Start Here"}
                      </div>
                    )}

                    {node.kind === "chest" ? (
                      <button
                        type="button"
                        onClick={handleNodeClick}
                        className={`group relative w-24 h-24 rounded-3xl border-2 flex items-center justify-center transition-all cursor-pointer ${
                          isLocked
                            ? "bg-slate-100 border-slate-300 opacity-75"
                            : isCompleted
                              ? "bg-amber-50 border-amber-400"
                              : "bg-white border-amber-400 hover:scale-105 shadow-md"
                        }`}
                        aria-label={node.title}
                      >
                        {!chestFailed ? (
                          <img
                            src="/src/assets/images/superlingo_reward_chest.jpg"
                            alt="Milestone reward chest"
                            referrerPolicy="no-referrer"
                            onError={() => setChestFailed(true)}
                            className="w-16 h-16 object-contain rounded-xl"
                          />
                        ) : (
                          <Sparkles className="w-8 h-8 text-amber-500" />
                        )}
                        {isLocked && (
                          <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNodeClick}
                        className={`relative w-20 h-20 rounded-full flex items-center justify-center border-b-4 transition-all active:translate-y-0.5 cursor-pointer ${
                          isLocked
                            ? "bg-slate-200 border-slate-300 text-slate-500 hover:bg-slate-300"
                            : isCompleted
                              ? "bg-emerald-500 border-emerald-700 text-white hover:bg-emerald-600"
                              : node.kind.startsWith("basics-")
                                ? "bg-indigo-500 border-indigo-700 text-white hover:bg-indigo-600 shadow-md shadow-indigo-200"
                                : "bg-sky-500 border-sky-700 text-white hover:bg-sky-600 shadow-md shadow-sky-200"
                        }`}
                        aria-label={node.title}
                      >
                        {isLocked ? (
                          <Lock className="w-7 h-7" />
                        ) : isCompleted ? (
                          <Check className="w-8 h-8 stroke-[3]" />
                        ) : node.kind === "basics-letters" ? (
                          <Languages className="w-8 h-8" />
                        ) : node.kind === "basics-words" ? (
                          <Type className="w-8 h-8" />
                        ) : node.kind === "basics-kanji" ? (
                          <PenTool className="w-8 h-8" />
                        ) : node.kind === "basics-sentences" ? (
                          <AlignLeft className="w-8 h-8" />
                        ) : node.kind === "speak" ? (
                          <Mic className="w-8 h-8" />
                        ) : node.kind === "review" ? (
                          <Sparkles className="w-8 h-8" />
                        ) : idx === 0 ? (
                          <Play className="w-8 h-8 fill-current ml-0.5" />
                        ) : (
                          <BookOpen className="w-7 h-7" />
                        )}
                      </button>
                    )}

                    <div className="mt-2.5 max-w-[190px]">
                      <p className="text-sm font-bold text-slate-900 leading-snug">
                        {node.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {node.subtitle} · +{node.xpReward} XP
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Premium Section Transition Quiz Gate */}
            {hasActivePass && !lockedBySectionQuiz && (
              <div
                className={`rounded-2xl sm:rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full min-w-0 max-w-full ${
                  sectionPassed
                    ? "border-emerald-200 bg-emerald-50/50"
                    : allSectionLessonsDone
                      ? "border-sky-300 bg-sky-50/80"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      sectionPassed
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-bold text-slate-500">
                      {sectionPassed
                        ? `Lulus · Skor ${sectionBestScore ?? 80}% · +50 XP`
                        : "Quiz Evaluasi Premium · 5 Soal · Minimal 80% · +50 XP"}
                    </p>
                    <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                      {nextSectionNumber
                        ? `Quiz Kenaikan: Section ${sectionNumber} → Section ${nextSectionNumber}`
                        : `Quiz Evaluasi Akhir: Section ${sectionNumber}`}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {sectionPassed
                        ? nextSectionNumber
                          ? `Section ${nextSectionNumber} sudah terbuka. Kamu bisa mengulang quiz ini kapan saja untuk latihan.`
                          : "Selamat! Kamu telah menuntaskan seluruh Section pada level ini."
                        : nextSectionNumber
                          ? `Jawab minimal 80% benar untuk membuka Section ${nextSectionNumber} dan meraih bonus +50 XP.`
                          : `Jawab minimal 80% benar untuk menyelesaikan Section ${sectionNumber} dan meraih bonus +50 XP.`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartSectionQuiz(sectionNumber)}
                  className={`min-h-[44px] w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer sm:whitespace-nowrap text-center shrink-0 ${
                    sectionPassed
                      ? "border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800"
                      : "bg-sky-500 hover:bg-sky-600 text-white border-b-4 border-sky-700 active:translate-y-0.5"
                  }`}
                >
                  {sectionPassed
                    ? "Ulangi Quiz"
                    : nextSectionNumber
                      ? `Mulai Quiz Section ${sectionNumber} → ${nextSectionNumber}`
                      : `Mulai Quiz Section ${sectionNumber}`}
                </button>
              </div>
            )}
          </section>
          );
        });
        })()}
      </div>

      {/* Advance Level Auto-Generated E-Certificate Card (Isolated to level === "advanced") */}
      {level === "advanced" && (
        <section
          aria-label="E-Certificate Level Advance"
          className={`rounded-2xl sm:rounded-3xl border p-5 sm:p-6 transition-colors ${
            advanceCertificate
              ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-amber-50/40 shadow-xs"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  advanceCertificate
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-500 border border-slate-200"
                }`}
              >
                <Award className="w-6 h-6" />
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-xs font-extrabold text-emerald-700">
                  {advanceCertificate
                    ? `E-Certificate Advance Terbuka · ${advanceCertificate.certificateNumber}`
                    : `Target Kelulusan Advance · ${language.flag} ${language.name}`}
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {advanceCertificate
                    ? "E-Certificate Advance Siap Diunduh!"
                    : "E-Certificate Resmi Level Advance"}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {advanceCertificate
                    ? `Selamat, seluruh section level Advance (${language.name}) telah 100% tuntas pada ${advanceCertificate.completedAtFormatted}.`
                    : `Selesaikan seluruh section level Advance (${advanceProgress?.completedSectionsCount ?? 0}/${advanceProgress?.totalSections ?? 3} section · ${advanceProgress?.progressPercent ?? 0}%) untuk membuka E-Certificate otomatis.`}
                </p>
              </div>
            </div>

            {advanceCertificate && onOpenAdvanceCertificate ? (
              <button
                type="button"
                onClick={onOpenAdvanceCertificate}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-800 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>Lihat &amp; Cetak E-Certificate</span>
              </button>
            ) : (
              <div className="shrink-0 text-left sm:text-right space-y-1.5 min-w-[140px]">
                <p className="text-xs font-extrabold text-slate-700 tabular-nums">
                  {advanceProgress?.completedNodesCount ?? 0}/{advanceProgress?.totalNodes ?? 7}{" "}
                  modul ({advanceProgress?.progressPercent ?? 0}%)
                </p>
                <div className="h-2 w-full sm:w-36 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, advanceProgress?.progressPercent ?? 0))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Papan Informasi E-Certificate Modal */}
      {certInfoOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ecert-info-board-title"
          onClick={() => setCertInfoOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#0f2d4c] text-amber-300 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-extrabold text-amber-700">
                    Papan Informasi E-Certificate
                  </p>
                  <h2
                    id="ecert-info-board-title"
                    className="text-lg font-extrabold text-slate-900 leading-snug"
                  >
                    Syarat Unduh E-Certificate Superlingo
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCertInfoOpen(false)}
                aria-label="Tutup papan informasi E-Certificate"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/75 p-4 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
              <p className="font-extrabold text-slate-900">
                Ketentuan Kelulusan &amp; Unduh Sertifikat
              </p>
              <p>
                <strong>E-Certificate</strong> resmi Superlingo ({language.flag} {language.name}) dapat diunduh dan dicetak dalam format PDF/PNG{" "}
                <strong>
                  setelah menyelesaikan semua section di level Advance dan lulus Final Exam
                </strong>
                .
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">
                    1. Selesaikan Semua Section Level Advance
                  </p>
                  <p className="text-xs text-slate-600">
                    Tuntaskan seluruh materi pada Unit 1, Unit 2, dan Unit 3 di level Advance.
                  </p>
                </div>
                <span className="text-xs font-extrabold text-sky-700 tabular-nums shrink-0 whitespace-nowrap">
                  {advanceProgress?.completedSectionsCount ?? 0}/{advanceProgress?.totalSections ?? 3}{" "}
                  Section
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">
                    2. Lulus Final Exam
                  </p>
                  <p className="text-xs text-slate-600">
                    Selesaikan Quiz Evaluasi Akhir Section 3 level Advance &amp; uji kesiapan di Final Exam.
                  </p>
                </div>
                <span
                  className={`text-xs font-extrabold shrink-0 whitespace-nowrap ${
                    advanceCertificate || (level === "advanced" && passedSectionQuizzes.includes(3))
                      ? "text-emerald-700"
                      : "text-slate-500"
                  }`}
                >
                  {advanceCertificate || (level === "advanced" && passedSectionQuizzes.includes(3))
                    ? "Lulus"
                    : "Belum Lulus"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCertInfoOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Tutup
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {advanceCertificate && onOpenAdvanceCertificate ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCertInfoOpen(false);
                      onOpenAdvanceCertificate();
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Award className="w-4 h-4 shrink-0" />
                    <span>Buka &amp; Unduh E-Certificate</span>
                  </button>
                ) : (
                  <>
                    {onOpenExamPractice && (
                      <button
                        type="button"
                        onClick={() => {
                          setCertInfoOpen(false);
                          onOpenExamPractice();
                        }}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        Buka Exam Practice
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCertInfoOpen(false);
                        if (level !== "advanced") {
                          onChangeLevel("advanced");
                        }
                        if (typeof window !== "undefined") {
                          window.setTimeout(() => {
                            try {
                              document
                                .getElementById("journey-section-1")
                                ?.scrollIntoView({ behavior: "smooth", block: "start" });
                            } catch {
                              // ignore scroll fallback
                            }
                          }, 80);
                        }
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0f2d4c] hover:bg-[#143d66] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Mulai Level Advance</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

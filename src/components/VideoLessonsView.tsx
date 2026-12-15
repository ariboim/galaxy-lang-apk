import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Coffee,
  Crown,
  Film,
  Globe,
  Lock,
  Mail,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  X,
} from "lucide-react";
import {
  getVideoLessonsForLanguage,
  isVideoLessonUnlocked,
  VIDEO_CATEGORIES,
  VIDEO_CATEGORY_META,
  VIDEO_LESSONS_CATALOG,
  VIDEO_LEVELS,
  type LanguageVideoCatalogResult,
  type VideoCategory,
  type VideoLessonItem,
  type VideoLevel,
} from "../data/videoLessons";
import type { DifficultyLevel, LanguageItem } from "../types";
import { registerBackOverlay } from "../utils/backNavigation";
import {
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
} from "../utils/speech";

interface VideoLessonsViewProps {
  userId?: string | null;
  language?: LanguageItem | null;
  activeLevel?: DifficultyLevel;
  hasActivePass?: boolean;
  onUpgrade?: () => void;
  onAwardVideoXp: (videoId: string, earnedXp: number) => void;
  onBack: () => void;
}

type CatalogTab = "all" | "recommended" | "saved";
type LevelFilter = "all" | VideoLevel;
type AudioStatus = "idle" | "loading" | "playing" | "error";

const VIDEO_XP_REWARD = 3;

function buildStorageKey(prefix: string, userId?: string | null): string {
  try {
    const cleanId = (userId || "guest").trim().replace(/[^a-zA-Z0-9_-]/g, "_");
    return `${prefix}_${cleanId || "guest"}`;
  } catch {
    return `${prefix}_guest`;
  }
}

function readStoredIdList(key: string): string[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return [];
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

function writeStoredIdList(key: string, ids: string[]): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function formatTimerClock(seconds: number): string {
  try {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  } catch {
    return "00:00";
  }
}

function VideoSceneFallback({
  lesson,
}: {
  lesson: VideoLessonItem;
}) {
  const variant = lesson.sceneVariant;
  if (variant === "office-pitch") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Briefcase className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Team Briefing
        </span>
      </div>
    );
  }
  if (variant === "desk-email") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-700 via-sky-700 to-cyan-600 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Mail className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Client Follow-Up
        </span>
      </div>
    );
  }
  if (variant === "podcast-mic") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Mic className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Media Studio
        </span>
      </div>
    );
  }
  if (variant === "film-review") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Music className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Score &amp; Review
        </span>
      </div>
    );
  }
  if (variant === "street-chat") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-600 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Users className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Social Meetup
        </span>
      </div>
    );
  }
  if (variant === "lounge-chat") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
          <Coffee className="w-6 h-6" />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
          Weekend Hangout
        </span>
      </div>
    );
  }
  if (variant === "kids-greetings") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 flex flex-col items-center justify-center p-4 text-white">
        <span className="text-3xl mb-1.5 select-none" aria-hidden="true">👋🌞</span>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
          For Kids · Sapaan
        </span>
      </div>
    );
  }
  if (variant === "kids-colors") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-400 via-indigo-400 to-violet-500 flex flex-col items-center justify-center p-4 text-white">
        <span className="text-3xl mb-1.5 select-none" aria-hidden="true">🌈🔢</span>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
          For Kids · Angka &amp; Warna
        </span>
      </div>
    );
  }
  if (variant === "kids-animals") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 flex flex-col items-center justify-center p-4 text-white">
        <span className="text-3xl mb-1.5 select-none" aria-hidden="true">🐘🌸</span>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
          For Kids · Hewan &amp; Alam
        </span>
      </div>
    );
  }
  if (variant === "kids-family") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-rose-400 via-pink-500 to-amber-400 flex flex-col items-center justify-center p-4 text-white">
        <span className="text-3xl mb-1.5 select-none" aria-hidden="true">👨‍👩‍👧🍎</span>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
          For Kids · Keluarga &amp; Buah
        </span>
      </div>
    );
  }
  return (
    <div className="w-full h-full bg-gradient-to-br from-sky-600 via-indigo-600 to-slate-800 flex flex-col items-center justify-center p-4 text-white">
      <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-2">
        <Film className="w-6 h-6" />
      </div>
      <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
        {lesson.category} Lesson
      </span>
    </div>
  );
}

function VideoLessonThumbnail({
  lesson,
  failed,
  onImageError,
}: {
  lesson: VideoLessonItem;
  failed: boolean;
  onImageError: (id: string) => void;
}) {
  if (!lesson.thumbnailSrc || failed) {
    return <VideoSceneFallback lesson={lesson} />;
  }

  return (
    <img
      src={lesson.thumbnailSrc}
      alt={lesson.title}
      loading="lazy"
      decoding="async"
      onError={() => onImageError(lesson.id)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function VideoLessonsView({
  userId,
  language,
  activeLevel,
  hasActivePass = false,
  onUpgrade,
  onAwardVideoXp,
  onBack,
}: VideoLessonsViewProps) {
  const catalogResult: LanguageVideoCatalogResult = useMemo(() => {
    try {
      return getVideoLessonsForLanguage(language);
    } catch {
      return {
        lessons: VIDEO_LESSONS_CATALOG,
        mode: "fallback_english",
        nativeCount: 0,
        languageCode: language?.code || "en",
        languageName: language?.name || "English",
        languageFlag: language?.flag || "🇺🇸",
      };
    }
  }, [language]);

  const activeLessons = catalogResult.lessons;
  const claimedStorageKey = useMemo(
    () => buildStorageKey("superlingo_video_xp_claimed_v1", userId),
    [userId]
  );
  const savedStorageKey = useMemo(
    () => buildStorageKey("superlingo_video_saved_v1", userId),
    [userId]
  );

  const [claimedIds, setClaimedIds] = useState<string[]>(() =>
    readStoredIdList(claimedStorageKey)
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStoredIdList(savedStorageKey)
  );
  const [activeTab, setActiveTab] = useState<CatalogTab>("all");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>(() =>
    activeLevel === "kids" ? "For Kids" : "all"
  );
  const [expandedCategories, setExpandedCategories] = useState<
    Partial<Record<VideoCategory, boolean>>
  >({});

  useEffect(() => {
    try {
      if (activeLevel === "kids") {
        setLevelFilter("For Kids");
      } else if (levelFilter === "For Kids") {
        setLevelFilter("all");
      }
    } catch {
      // ignore level filter sync error
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLevel]);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [xpToast, setXpToast] = useState<{ key: number; title: string } | null>(null);
  const [lockedPromptVideo, setLockedPromptVideo] = useState<VideoLessonItem | null>(null);

  // Lightweight Modal Player State (never autoplays)
  const [selectedVideo, setSelectedVideo] = useState<VideoLessonItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 0.85>(1);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>("idle");
  const [modalErrorNotice, setModalErrorNotice] = useState<string | null>(null);

  const claimingRef = useRef<Set<string>>(new Set());
  const sequenceRunIdRef = useRef<number>(0);
  const advanceTimerRef = useRef<number | null>(null);
  const xpToastTimerRef = useRef<number | null>(null);
  const playbackSpeedRef = useRef<1 | 0.85>(1);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    setClaimedIds(readStoredIdList(claimedStorageKey));
  }, [claimedStorageKey]);

  useEffect(() => {
    setSavedIds(readStoredIdList(savedStorageKey));
  }, [savedStorageKey]);

  useEffect(() => {
    if (hasActivePass) {
      setLockedPromptVideo(null);
    }
  }, [hasActivePass]);

  const clearAdvanceTimer = useCallback(() => {
    try {
      if (advanceTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    } catch {
      // ignore timer cleanup error
    }
  }, []);

  // Safely reset active video player state when user switches target language
  useEffect(() => {
    try {
      sequenceRunIdRef.current += 1;
      clearAdvanceTimer();
      stopSpeaking();
      setSelectedVideo(null);
      setLockedPromptVideo(null);
      setIsPlaying(false);
      setElapsedSec(0);
      setAudioStatus("idle");
      setModalErrorNotice(null);
    } catch {
      // ignore language switch cleanup error
    }
  }, [catalogResult.languageCode, clearAdvanceTimer]);

  useEffect(() => {
    return () => {
      try {
        sequenceRunIdRef.current += 1;
        clearAdvanceTimer();
        stopSpeaking();
        if (xpToastTimerRef.current !== null && typeof window !== "undefined") {
          window.clearTimeout(xpToastTimerRef.current);
        }
      } catch {
        // ignore cleanup error
      }
    };
  }, [clearAdvanceTimer]);

  // Preload captions in background when modal opens so playback is instant with zero lag
  useEffect(() => {
    if (!selectedVideo) return;
    try {
      const items = selectedVideo.captions.map((cap) => ({
        text: cap.text,
        speechLang: selectedVideo.speechLang,
      }));
      prefetchNativeAudio(items, items.length);
    } catch {
      // ignore prefetch errors
    }
  }, [selectedVideo]);

  const showXpSuccessToast = useCallback((videoTitle: string) => {
    try {
      if (xpToastTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(xpToastTimerRef.current);
      }
      setXpToast({ key: Date.now(), title: videoTitle });
      if (typeof window !== "undefined") {
        xpToastTimerRef.current = window.setTimeout(() => {
          setXpToast(null);
        }, 3600);
      }
    } catch {
      // ignore toast errors
    }
  }, []);

  const claimVideoReward = useCallback(
    (lesson: VideoLessonItem) => {
      try {
        if (!lesson?.id) return false;
        if (!isVideoLessonUnlocked(lesson, hasActivePass)) return false;
        if (claimedIds.includes(lesson.id) || claimingRef.current.has(lesson.id)) {
          return false;
        }
        claimingRef.current.add(lesson.id);
        const nextClaimed = [...claimedIds, lesson.id];
        setClaimedIds(nextClaimed);
        writeStoredIdList(claimedStorageKey, nextClaimed);
        onAwardVideoXp(lesson.id, VIDEO_XP_REWARD);
        showXpSuccessToast(lesson.title);
        return true;
      } catch {
        return false;
      }
    },
    [claimedIds, claimedStorageKey, hasActivePass, onAwardVideoXp, showXpSuccessToast]
  );

  const handleToggleSaved = useCallback(
    (videoId: string) => {
      try {
        setSavedIds((prev) => {
          const exists = prev.includes(videoId);
          const next = exists
            ? prev.filter((id) => id !== videoId)
            : [...prev, videoId];
          writeStoredIdList(savedStorageKey, next);
          return next;
        });
      } catch {
        // ignore bookmark toggle error
      }
    },
    [savedStorageKey]
  );

  const handleImageError = useCallback((videoId: string) => {
    setFailedThumbIds((prev) => (prev[videoId] ? prev : { ...prev, [videoId]: true }));
  }, []);

  const handleOpenVideoModal = useCallback(
    (lesson: VideoLessonItem) => {
      try {
        if (!isVideoLessonUnlocked(lesson, hasActivePass)) {
          setLockedPromptVideo(lesson);
          return;
        }
        sequenceRunIdRef.current += 1;
        clearAdvanceTimer();
        stopSpeaking();
        setModalErrorNotice(null);
        setAudioStatus("idle");
        setIsPlaying(false); // Strict no autoplay
        setElapsedSec(0);
        setSelectedVideo(lesson);
      } catch {
        setModalErrorNotice("Gagal membuka video lesson saat ini.");
      }
    },
    [clearAdvanceTimer, hasActivePass]
  );

  const handleCloseVideoModal = useCallback(() => {
    try {
      sequenceRunIdRef.current += 1;
      clearAdvanceTimer();
      stopSpeaking();
    } catch {
      // ignore
    }
    setAudioStatus("idle");
    setIsPlaying(false);
    setElapsedSec(0);
    setModalErrorNotice(null);
    setSelectedVideo(null);
  }, [clearAdvanceTimer]);

  useEffect(() => {
    if (!selectedVideo) return;
    try {
      return registerBackOverlay("video-lesson-player", () => {
        handleCloseVideoModal();
      }, 120);
    } catch {
      return undefined;
    }
  }, [handleCloseVideoModal, selectedVideo]);

  useEffect(() => {
    if (!lockedPromptVideo) return;
    try {
      return registerBackOverlay("video-upgrade-prompt", () => {
        setLockedPromptVideo(null);
      }, 125);
    } catch {
      return undefined;
    }
  }, [lockedPromptVideo]);

  const activeCaptionIndex = useMemo(() => {
    if (!selectedVideo) return 0;
    const idx = selectedVideo.captions.findIndex(
      (cap) => elapsedSec >= cap.startSec && elapsedSec < cap.endSec
    );
    if (idx >= 0) return idx;
    return Math.max(0, selectedVideo.captions.length - 1);
  }, [elapsedSec, selectedVideo]);

  const speakCaptionWithSync = useCallback(
    (
      lesson: VideoLessonItem,
      captionIndex: number,
      continueSequence: boolean,
      runId: number
    ) => {
      try {
        const caption = lesson.captions[captionIndex];
        if (!caption) {
          setAudioStatus("idle");
          setIsPlaying(false);
          return;
        }

        clearAdvanceTimer();
        setModalErrorNotice(null);
        setElapsedSec(caption.startSec);
        setAudioStatus("loading");

        speakNativeText(
          caption.text,
          lesson.speechLang,
          () => {
            if (sequenceRunIdRef.current !== runId) return;
            setAudioStatus("playing");
          },
          () => {
            if (sequenceRunIdRef.current !== runId) return;
            if (!continueSequence) {
              setAudioStatus("idle");
              return;
            }
            const nextIndex = captionIndex + 1;
            if (nextIndex < lesson.captions.length) {
              setAudioStatus("loading");
              if (typeof window !== "undefined") {
                advanceTimerRef.current = window.setTimeout(() => {
                  if (sequenceRunIdRef.current !== runId) return;
                  speakCaptionWithSync(lesson, nextIndex, true, runId);
                }, 260);
              }
            } else {
              setAudioStatus("idle");
              setIsPlaying(false);
              setElapsedSec(lesson.durationSeconds);
              claimVideoReward(lesson);
            }
          },
          {
            rate: playbackSpeedRef.current === 0.85 ? 0.85 : 0.96,
            onLoading: () => {
              if (sequenceRunIdRef.current !== runId) return;
              setAudioStatus("loading");
            },
            onError: (msg) => {
              if (sequenceRunIdRef.current !== runId) return;
              setAudioStatus("error");
              setModalErrorNotice(msg);
            },
          }
        );
      } catch {
        setAudioStatus("error");
        setModalErrorNotice("Audio pelafalan sedang mengalami kendala.");
      }
    },
    [claimVideoReward, clearAdvanceTimer]
  );

  // Smooth visual timeline movement ONLY inside the active caption window while playing (never jumps ahead to kill active audio)
  useEffect(() => {
    if (!selectedVideo || !isPlaying || audioStatus !== "playing") return;

    const currentCap = selectedVideo.captions[activeCaptionIndex];
    if (!currentCap) return;

    const tickMs = playbackSpeed === 0.85 ? 300 : 250;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const capCeiling = Math.max(currentCap.startSec, currentCap.endSec - 0.15);
        if (prev >= capCeiling) return prev;
        return Math.min(capCeiling, prev + 0.25);
      });
    }, tickMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [activeCaptionIndex, audioStatus, isPlaying, playbackSpeed, selectedVideo]);

  const handleTogglePlay = () => {
    try {
      if (!selectedVideo) return;
      unlockSpeechAudio();

      if (isPlaying) {
        sequenceRunIdRef.current += 1;
        clearAdvanceTimer();
        stopSpeaking();
        setIsPlaying(false);
        setAudioStatus("idle");
        return;
      }

      const startAtBeginning = elapsedSec >= selectedVideo.durationSeconds - 0.1;
      const startIndex = startAtBeginning ? 0 : activeCaptionIndex;
      const nextRunId = sequenceRunIdRef.current + 1;
      sequenceRunIdRef.current = nextRunId;

      setIsPlaying(true);
      speakCaptionWithSync(selectedVideo, startIndex, true, nextRunId);
    } catch {
      setIsPlaying(false);
      setAudioStatus("error");
      setModalErrorNotice("Pemutar audio sedang mengalami kendala.");
    }
  };

  const handleReplayVideo = () => {
    try {
      if (!selectedVideo) return;
      unlockSpeechAudio();
      const nextRunId = sequenceRunIdRef.current + 1;
      sequenceRunIdRef.current = nextRunId;
      clearAdvanceTimer();
      stopSpeaking();
      setElapsedSec(0);
      setIsPlaying(true);
      speakCaptionWithSync(selectedVideo, 0, true, nextRunId);
    } catch {
      setIsPlaying(false);
      setAudioStatus("error");
      setModalErrorNotice("Gagal memutar ulang video.");
    }
  };

  const handleSelectCaptionLine = (index: number) => {
    try {
      if (!selectedVideo) return;
      unlockSpeechAudio();
      const cap = selectedVideo.captions[index];
      if (!cap) return;
      const nextRunId = sequenceRunIdRef.current + 1;
      sequenceRunIdRef.current = nextRunId;
      clearAdvanceTimer();
      stopSpeaking();
      speakCaptionWithSync(selectedVideo, index, isPlaying, nextRunId);
    } catch {
      setAudioStatus("error");
      setModalErrorNotice("Gagal memutar baris dialog ini.");
    }
  };

  const handleMarkCompleteClick = () => {
    if (!selectedVideo) return;
    try {
      sequenceRunIdRef.current += 1;
      clearAdvanceTimer();
      setIsPlaying(false);
      setAudioStatus("idle");
      stopSpeaking();
      setElapsedSec(selectedVideo.durationSeconds);
      claimVideoReward(selectedVideo);
    } catch {
      setModalErrorNotice("Gagal memproses klaim XP. Silakan coba lagi.");
    }
  };

  const filteredVideos = useMemo(() => {
    try {
      return activeLessons.filter((lesson) => {
        if (activeTab === "recommended" && !lesson.isRecommended) return false;
        if (activeTab === "saved" && !savedIds.includes(lesson.id)) return false;
        if (levelFilter !== "all" && lesson.level !== levelFilter) return false;
        return true;
      });
    } catch {
      return activeLessons;
    }
  }, [activeLessons, activeTab, levelFilter, savedIds]);

  const groupedByCategory = useMemo(() => {
    try {
      return VIDEO_CATEGORIES.map((category) => ({
        category,
        meta: VIDEO_CATEGORY_META[category],
        items: filteredVideos.filter((item) => item.category === category),
      })).filter((group) => group.items.length > 0);
    } catch {
      return [];
    }
  }, [filteredVideos]);

  const completedCount = useMemo(() => {
    try {
      return claimedIds.filter((id) =>
        activeLessons.some((item) => item.id === id)
      ).length;
    } catch {
      return 0;
    }
  }, [activeLessons, claimedIds]);

  return (
    <div className="space-y-5">
      {/* Real-time +3 XP Toast Notification */}
      {xpToast && (
        <div
          key={xpToast.key}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-88 z-50 rounded-2xl border border-emerald-200 bg-emerald-600 text-white px-4 py-3 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold">
                +3 XP Berhasil Didapat!
              </p>
              <p className="text-[11px] text-emerald-100 truncate">
                {xpToast.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setXpToast(null)}
            aria-label="Tutup notifikasi XP"
            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Navigation & Progress Summary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-3.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                Video Lessons · {catalogResult.languageFlag} {catalogResult.languageName}
              </h1>
              <p className="text-xs text-slate-500">
                Tonton klip singkat bahasa {catalogResult.languageName} &amp; raih +{VIDEO_XP_REWARD} XP per video
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-xs font-extrabold text-sky-700 tabular-nums">
              {completedCount}/{activeLessons.length} Selesai
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              +{completedCount * VIDEO_XP_REWARD} XP terkumpul
            </p>
          </div>
        </div>

        {/* Category View Tabs & Level Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl">
            {[
              { id: "all" as const, label: "Semua Video" },
              { id: "recommended" as const, label: "Rekomendasi" },
              { id: "saved" as const, label: `Tersimpan (${savedIds.length})` },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-white text-sky-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", ...VIDEO_LEVELS] as const).map((lvl) => {
              const active = levelFilter === lvl;
              const levelCount =
                lvl === "all"
                  ? activeLessons.length
                  : activeLessons.filter((item) => item.level === lvl).length;
              const activeStyles =
                lvl === "For Kids"
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : lvl === "Advanced"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : lvl === "Intermediate"
                      ? "border-indigo-500 bg-indigo-50 text-indigo-800"
                      : "border-sky-500 bg-sky-50 text-sky-700";

              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? activeStyles
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {lvl === "all"
                    ? `Semua Level (${levelCount})`
                    : `${lvl} (${levelCount})`}
                </button>
              );
            })}
          </div>
        </div>

        {catalogResult.mode !== "native_full" && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/75 px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-700">
            <Globe className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {catalogResult.mode === "native_partial_with_fallback"
                ? `Menampilkan ${catalogResult.nativeCount} video native bahasa ${catalogResult.languageName} ditambah video global (English) sebagai pelengkap agar seluruh kategori & level tetap terisi lengkap.`
                : `Katalog video khusus bahasa ${catalogResult.languageName} sedang disiapkan. Sementara ini ditampilkan ${activeLessons.length} video pembelajaran global (English) agar Anda tetap bisa belajar dan meraih +${VIDEO_XP_REWARD} XP.`}
            </p>
          </div>
        )}

        {!hasActivePass && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/85 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                <Crown className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">
                  Versi Trial: Gratis 1 video per level
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Anda dapat menonton 1 video For Kids, 1 Beginner, 1 Intermediate, dan 1 Advanced. Upgrade ke PREMIUM untuk membuka semua {activeLessons.length} video.
                </p>
              </div>
            </div>
            {onUpgrade && (
              <button
                type="button"
                onClick={onUpgrade}
                className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Upgrade Sekarang</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Grouped Category Sections */}
      {groupedByCategory.length === 0 ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <p className="text-sm font-extrabold text-slate-900">
            Belum ada video di filter ini
          </p>
          <p className="text-xs text-slate-500">
            {activeTab === "saved"
              ? "Ketuk ikon simpan pada kartu video untuk menambahkannya ke daftar tersimpan."
              : "Coba ubah tab atau filter level di atas."}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab("all");
              setLevelFilter("all");
            }}
            className="mt-2 min-h-[42px] px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
          >
            Tampilkan Semua Video
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          {groupedByCategory.map(({ category, meta, items }) => {
            const isExpanded = Boolean(expandedCategories[category]);
            return (
              <section key={category} className="space-y-3">
                <div className="flex items-end justify-between gap-3 px-0.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {meta.label}
                      </h2>
                      <span className="text-xs font-bold text-slate-500 tabular-nums">
                        · {items.length} video
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{meta.subtitleId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCategories((prev) => ({
                        ...prev,
                        [category]: !prev[category],
                      }))
                    }
                    className="min-h-[40px] px-2.5 text-xs font-extrabold uppercase tracking-wide text-sky-700 hover:text-sky-800 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {isExpanded ? "Tutup Grid" : "Lihat Semua"}
                  </button>
                </div>

                {/* Horizontal carousel by default (lightweight mobile pattern), or full grid when expanded */}
                <div
                  className={
                    isExpanded
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                      : "flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible sm:pb-0"
                  }
                >
                  {items.map((lesson) => {
                    const isClaimed = claimedIds.includes(lesson.id);
                    const isSaved = savedIds.includes(lesson.id);
                    const isUnlocked = isVideoLessonUnlocked(lesson, hasActivePass);

                    return (
                      <article
                        key={lesson.id}
                        className={`group rounded-2xl border bg-white overflow-hidden flex flex-col transition-colors ${
                          isUnlocked
                            ? "border-slate-200 hover:border-sky-300"
                            : "border-slate-200/90 hover:border-amber-300"
                        } ${
                          isExpanded
                            ? "w-full"
                            : "w-[238px] sm:w-full shrink-0 snap-start"
                        }`}
                      >
                        <div className="relative aspect-video bg-slate-100 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => handleOpenVideoModal(lesson)}
                            aria-label={
                              isUnlocked
                                ? `Tonton video ${lesson.title}`
                                : `${lesson.title} khusus akun Premium`
                            }
                            className="w-full h-full block text-left cursor-pointer"
                          >
                            <VideoLessonThumbnail
                              lesson={lesson}
                              failed={Boolean(failedThumbIds[lesson.id])}
                              onImageError={handleImageError}
                            />
                            {!hasActivePass && (
                              <span
                                className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide inline-flex items-center gap-1 ${
                                  isUnlocked
                                    ? "bg-emerald-600/90 text-white"
                                    : "bg-slate-900/85 text-amber-300"
                                }`}
                              >
                                {!isUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                                <span>{isUnlocked ? "Gratis Trial" : "Premium"}</span>
                              </span>
                            )}
                            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[11px] font-bold tabular-nums">
                              {lesson.duration}
                            </span>
                            {isUnlocked ? (
                              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/15 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="w-11 h-11 rounded-full bg-white/95 text-sky-600 flex items-center justify-center shadow-md">
                                  <Play className="w-5 h-5 fill-sky-600 ml-0.5" />
                                </span>
                              </span>
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 group-hover:bg-slate-950/45 transition-colors">
                                <span className="w-11 h-11 rounded-full bg-slate-900/90 text-amber-300 flex items-center justify-center shadow-md border border-white/15">
                                  <Lock className="w-4 h-4" />
                                </span>
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSaved(lesson.id);
                            }}
                            aria-label={
                              isSaved
                                ? `Hapus ${lesson.title} dari tersimpan`
                                : `Simpan ${lesson.title}`
                            }
                            className="absolute top-2 right-2 min-h-[36px] min-w-[36px] rounded-full bg-slate-900/55 hover:bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Bookmark
                              className={`w-4 h-4 ${
                                isSaved ? "fill-amber-300 text-amber-300" : ""
                              }`}
                            />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenVideoModal(lesson)}
                          className="p-3.5 flex-1 flex flex-col justify-between text-left gap-3 cursor-pointer"
                        >
                          <div className="space-y-1">
                            <h3
                              className={`text-sm font-extrabold leading-snug line-clamp-2 transition-colors ${
                                isUnlocked
                                  ? "text-slate-900 group-hover:text-sky-700"
                                  : "text-slate-800 group-hover:text-amber-700"
                              }`}
                            >
                              {lesson.title}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {lesson.subCategory}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                              <span
                                className={`w-5 h-5 rounded-full text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 ${
                                  lesson.level === "Advanced"
                                    ? "bg-emerald-600"
                                    : lesson.level === "Intermediate"
                                      ? "bg-indigo-600"
                                      : "bg-sky-600"
                                }`}
                              >
                                {lesson.levelBadgeNumber}
                              </span>
                              <span>{lesson.level}</span>
                            </span>

                            {isClaimed ? (
                              <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Selesai</span>
                              </span>
                            ) : !isUnlocked ? (
                              <span className="inline-flex items-center gap-1 font-extrabold text-amber-700">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>Upgrade</span>
                              </span>
                            ) : (
                              <span className="font-extrabold text-sky-700">
                                +{VIDEO_XP_REWARD} XP
                              </span>
                            )}
                          </div>
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Lightweight On-Demand Modal Video Player (No Autoplay) */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={handleCloseVideoModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-lesson-modal-title"
            className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-700">
                  {selectedVideo.subCategory} · {selectedVideo.level}
                </p>
                <h2
                  id="video-lesson-modal-title"
                  className="text-sm sm:text-base font-extrabold text-slate-900 truncate"
                >
                  {selectedVideo.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseVideoModal}
                aria-label="Tutup pemutar video"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {modalErrorNotice && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                  {modalErrorNotice}
                </div>
              )}

              {/* Lightweight 16:9 Interactive Video Stage (Zero Autoplay) */}
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900">
                <VideoLessonThumbnail
                  lesson={selectedVideo}
                  failed={Boolean(failedThumbIds[selectedVideo.id])}
                  onImageError={handleImageError}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />

                {/* Top Status Bar inside Player */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/70 font-bold tabular-nums">
                    {formatTimerClock(elapsedSec)} /{" "}
                    {formatTimerClock(selectedVideo.durationSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPlaybackSpeed((prev) => (prev === 1 ? 0.85 : 1))
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-950 font-bold cursor-pointer"
                  >
                    {playbackSpeed === 1 ? "1x Normal" : "0.85x Lambat"}
                  </button>
                </div>

                {/* Center Play/Pause Trigger */}
                {!isPlaying && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="min-h-[52px] px-5 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-white" />
                      <span>
                        {elapsedSec > 0 && elapsedSec < selectedVideo.durationSeconds
                          ? "Lanjutkan Video"
                          : "Putar Video Lesson"}
                      </span>
                    </button>
                  </div>
                )}

                {/* Active Synchronized Subtitle Bar */}
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-slate-950/85 px-3.5 py-2.5 text-white space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-sky-300">
                    <span>
                      {selectedVideo.captions[activeCaptionIndex]?.speaker || "Speaker"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-200">
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {audioStatus === "loading"
                          ? "Memuat suara..."
                          : audioStatus === "playing"
                            ? "Sedang memutar..."
                            : "Audio Native"}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold leading-snug">
                    {selectedVideo.captions[activeCaptionIndex]?.text}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {selectedVideo.captions[activeCaptionIndex]?.translationId}
                  </p>
                </div>
              </div>

              {/* Scrubber & Controls */}
              <div className="space-y-2">
                <input
                  type="range"
                  aria-label="Progres waktu video lesson"
                  min={0}
                  max={selectedVideo.durationSeconds}
                  step={0.5}
                  value={elapsedSec}
                  onChange={(e) => {
                    try {
                      unlockSpeechAudio();
                      const nextSec = Number(e.target.value);
                      sequenceRunIdRef.current += 1;
                      clearAdvanceTimer();
                      stopSpeaking();
                      setElapsedSec(nextSec);

                      if (nextSec >= selectedVideo.durationSeconds) {
                        setIsPlaying(false);
                        setAudioStatus("idle");
                        claimVideoReward(selectedVideo);
                        return;
                      }

                      if (isPlaying) {
                        const targetIdx = selectedVideo.captions.findIndex(
                          (cap) => nextSec >= cap.startSec && nextSec < cap.endSec
                        );
                        const resolvedIdx = targetIdx >= 0 ? targetIdx : 0;
                        const nextRunId = sequenceRunIdRef.current;
                        speakCaptionWithSync(selectedVideo, resolvedIdx, true, nextRunId);
                      } else {
                        setAudioStatus("idle");
                      }
                    } catch {
                      // ignore seek error
                    }
                  }}
                  className="w-full h-2 accent-sky-500 cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-4 h-4" />
                          <span>Jeda</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          <span>Putar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleReplayVideo}
                      className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Ulang</span>
                    </button>
                  </div>

                  {claimedIds.includes(selectedVideo.id) ? (
                    <div className="min-h-[42px] px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Sudah Selesai · +{VIDEO_XP_REWARD} XP Diklaim</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleMarkCompleteClick}
                      className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Selesai Nonton (+{VIDEO_XP_REWARD} XP)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive Transcript (Click any line to hear pronunciation) */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800">
                  Transkrip Dialog (ketuk baris untuk dengar pelafalan)
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {selectedVideo.captions.map((cap, idx) => {
                    const active = idx === activeCaptionIndex;
                    return (
                      <button
                        key={`${selectedVideo.id}-cap-${idx}`}
                        type="button"
                        onClick={() => handleSelectCaptionLine(idx)}
                        className={`w-full text-left rounded-xl px-3 py-2 border transition-colors cursor-pointer ${
                          active
                            ? "border-sky-300 bg-sky-50/80"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Volume2
                              className={`w-3.5 h-3.5 ${
                                active && audioStatus === "playing"
                                  ? "text-sky-600"
                                  : "text-slate-400"
                              }`}
                            />
                            <span>{cap.speaker}</span>
                          </span>
                          <span className="tabular-nums">
                            {active && audioStatus === "loading"
                              ? "Memuat..."
                              : active && audioStatus === "playing"
                                ? "Memutar"
                                : formatTimerClock(cap.startSec)}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 mt-0.5">
                          {cap.text}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {cap.translationId}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Key Vocabulary Summary */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <p className="text-xs font-extrabold text-slate-900">
                  Ringkasan &amp; Ungkapan Inti
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedVideo.summaryId}
                </p>
                <ul className="space-y-1.5 pt-1">
                  {selectedVideo.keyPhrases.map((item) => (
                    <li
                      key={item.phrase}
                      className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2"
                    >
                      <p className="font-bold text-slate-900">{item.phrase}</p>
                      <p className="text-slate-500 mt-0.5">{item.meaningId}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade Prompt Modal for Locked Videos in Trial Mode */}
      {lockedPromptVideo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setLockedPromptVideo(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-upgrade-modal-title"
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                    Khusus Akun Premium
                  </p>
                  <h2
                    id="video-upgrade-modal-title"
                    className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5"
                  >
                    Buka Semua Video Lessons
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLockedPromptVideo(null)}
                aria-label="Tutup dialog upgrade video"
                className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <p className="font-extrabold text-slate-900 truncate">
                {lockedPromptVideo.title}
              </p>
              <p className="text-slate-500 mt-0.5">
                {lockedPromptVideo.subCategory} · Level {lockedPromptVideo.level}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Versi Trial hanya membuka <span className="font-bold text-slate-900">1 video per level</span> (For Kids, Beginner, Intermediate, &amp; Advanced). Silakan upgrade ke PREMIUM untuk menonton seluruh {activeLessons.length} video lesson dan klaim semua XP-nya.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {onUpgrade && (
                <button
                  type="button"
                  onClick={() => {
                    setLockedPromptVideo(null);
                    onUpgrade();
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
                  <span>Upgrade Sekarang</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setLockedPromptVideo(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Nanti Saja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

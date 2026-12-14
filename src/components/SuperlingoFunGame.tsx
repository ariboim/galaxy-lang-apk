import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Gamepad2,
  Loader2,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import {
  buildAdvancedGameQuestions,
  buildBeginnerGameQuestions,
  buildIntermediateGameQuestions,
  buildKidsFunGameQuestions,
  getLevelMetaForFunGame,
  type AdvancedChallengeQuestion,
  type BeginnerMatchQuestion,
  type FunGameItemId,
  type IntermediateBuilderQuestion,
  type KidsGameQuestion,
} from "../data/funGameData";
import type { DifficultyLevel, LanguageItem } from "../types";
import {
  prefetchNativeAudio,
  speakNativeText,
  stopSpeaking,
  unlockSpeechAudio,
} from "../utils/speech";

interface SuperlingoFunGameProps {
  isOpen: boolean;
  language: LanguageItem;
  level: DifficultyLevel;
  onChangeLevel?: (level: DifficultyLevel) => void;
  onClose: () => void;
  onAwardXp: (
    xpEarned: number,
    practiceMinutes?: number,
    accuracyScore?: number
  ) => void;
}

const TOTAL_ROUNDS = 5;
const INTERMEDIATE_SPEED_BONUS_SECONDS = 25;

const GAME_LEVEL_TABS: { id: DifficultyLevel; label: string; shortDesc: string }[] = [
  { id: "kids", label: "For Kids", shortDesc: "Tebak Kata Ceria" },
  { id: "beginner", label: "Beginner", shortDesc: "Word & Picture" },
  { id: "intermediate", label: "Intermediate", shortDesc: "Sentence Builder" },
  { id: "advanced", label: "Advanced", shortDesc: "Idiom & Context" },
];

function shuffleWithIds(
  tokens: string[],
  distractors: string[]
): { uid: string; text: string }[] {
  const combined = [...tokens, ...distractors].map((text, idx) => ({
    uid: `${idx}-${text}-${Math.random().toString(36).slice(2, 6)}`,
    text,
  }));
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined;
}

function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,!?¿¡。、！？'"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function playGameSfx(kind: "correct" | "wrong" | "victory", muted: boolean): void {
  if (muted || typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      kind === "victory"
        ? [
            { freq: 523.25, start: 0, dur: 0.12, vol: 0.14 },
            { freq: 659.25, start: 0.1, dur: 0.12, vol: 0.15 },
            { freq: 783.99, start: 0.2, dur: 0.15, vol: 0.16 },
            { freq: 1046.5, start: 0.34, dur: 0.35, vol: 0.18 },
          ]
        : kind === "correct"
          ? [
              { freq: 587.33, start: 0, dur: 0.1, vol: 0.13 },
              { freq: 880, start: 0.09, dur: 0.18, vol: 0.15 },
            ]
          : [
              { freq: 311.13, start: 0, dur: 0.12, vol: 0.11 },
              { freq: 246.94, start: 0.11, dur: 0.2, vol: 0.11 },
            ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "wrong" ? "sine" : "triangle";
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(note.vol, now + note.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }

    window.setTimeout(() => {
      if (ctx.state !== "closed") {
        void ctx.close().catch(() => {});
      }
    }, 900);
  } catch {
    // ignore Web Audio restrictions
  }
}

function FunGameIllustration({ itemId }: { itemId: FunGameItemId }) {
  switch (itemId) {
    case "tea":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <ellipse cx="48" cy="76" rx="30" ry="6" fill="#CBD5E1" />
          <path d="M22 36h44v21c0 11-9.8 19-22 19s-22-8-22-19V36z" fill="#E2E8F0" />
          <path d="M25 36h38v5H25z" fill="#FACC15" />
          <path d="M66 41h7c4.5 0 8 3.5 8 8s-3.5 8-8 8h-7" fill="none" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />
          <line x1="46" y1="36" x2="46" y2="50" stroke="#94A3B8" strokeWidth="2.5" />
          <rect x="40" y="48" width="12" height="14" rx="2.5" fill="#F59E0B" />
          <path d="M35 23c0-4 3-5 3-9M48 21c0-4 3-5 3-9M60 23c0-4 3-5 3-9" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "milk":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <rect x="20" y="28" width="32" height="50" rx="5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M20 28l10-12h12l10 12H20z" fill="#0284C7" />
          <rect x="27" y="12" width="18" height="5" rx="2" fill="#38BDF8" />
          <rect x="23" y="42" width="26" height="20" rx="3" fill="#0284C7" />
          <circle cx="36" cy="52" r="5" fill="#FFFFFF" />
          <path d="M58 46h20l-3 32H61l-3-32z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M60 56h16l-2 20H62l-2-20z" fill="#FFFFFF" />
        </svg>
      );
    case "cheese":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <path d="M16 42L72 24l8 16v32H16V42z" fill="#FDE047" stroke="#EAB308" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 42h64v30H16z" fill="#FACC15" />
          <circle cx="34" cy="58" r="7" fill="#CA8A04" opacity="0.55" />
          <circle cx="56" cy="52" r="5" fill="#CA8A04" opacity="0.55" />
          <circle cx="67" cy="64" r="4" fill="#CA8A04" opacity="0.55" />
          <circle cx="48" cy="36" r="3.5" fill="#EAB308" opacity="0.65" />
        </svg>
      );
    case "juice":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <circle cx="36" cy="32" r="13" fill="#FB923C" stroke="#EA580C" strokeWidth="2.5" />
          <circle cx="36" cy="32" r="9" fill="#FDBA74" />
          <path d="M60 14l-4 18" stroke="#EF4444" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M60 14l12-3" stroke="#EF4444" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M32 32h34l-4 46H36L32 32z" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M35 46h28l-3 30H38l-3-30z" fill="#F97316" />
          <path d="M36 46h26v6H36z" fill="#FACC15" />
        </svg>
      );
    case "coffee":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <ellipse cx="46" cy="76" rx="28" ry="6" fill="#CBD5E1" />
          <path d="M24 38h42v18c0 11-9.4 20-21 20s-21-9-21-20V38z" fill="#78350F" />
          <ellipse cx="45" cy="38" rx="21" ry="6" fill="#D97706" />
          <path d="M66 42h6c4.5 0 8 3.5 8 8s-3.5 8-8 8h-6" fill="none" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          <path d="M38 25c0-4 3-5 3-9M50 23c0-4 3-5 3-9" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "water":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <path d="M48 16C48 16 26 42 26 57c0 12.2 9.8 22 22 22s22-9.8 22-22C70 42 48 16 48 16z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M39 54c0-7 7-16 9-19 0 8 4 14 4 20 0 5-3.5 9-7 9s-6-4-6-10z" fill="#BAE6FD" opacity="0.75" />
        </svg>
      );
    case "bread":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <path d="M18 52c0-15 13-26 30-26s30 11 30 26v18c0 4-3 7-7 7H25c-4 0-7-3-7-7V52z" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
          <path d="M23 53c0-11 11-20 25-20s25 9 25 20v15H23V53z" fill="#FBBF24" />
          <path d="M36 39l6 10M48 37l6 10M60 39l5 9" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "apple":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <path d="M48 26c0-7 4-12 8-14" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M49 21c7-7 17-7 20 0-6 6-14 6-20 0z" fill="#22C55E" />
          <path d="M48 28c-12-5-26 4-26 21 0 16 11 29 21 29 3 0 5-1.5 5-1.5s2 1.5 5 1.5c10 0 21-13 21-29 0-17-14-26-26-21z" fill="#EF4444" stroke="#B91C1C" strokeWidth="2.5" />
          <path d="M32 42c1-6 5-9 9-10" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
}

export function SuperlingoFunGame({
  isOpen,
  language,
  level,
  onChangeLevel,
  onClose,
  onAwardXp,
}: SuperlingoFunGameProps) {
  const [gameLevel, setGameLevel] = useState<DifficultyLevel>(level);
  const [roundSeed, setRoundSeed] = useState(0);
  const [roundIndex, setRoundIndex] = useState(0);
  const [mutedSfx, setMutedSfx] = useState(false);

  // Per-round question state
  const [selectedKidsIdx, setSelectedKidsIdx] = useState<number | null>(null);
  const [selectedBeginnerItem, setSelectedBeginnerItem] =
    useState<FunGameItemId | null>(null);
  const [selectedTokens, setSelectedTokens] = useState<
    { uid: string; text: string }[]
  >([]);
  const [selectedAdvancedIdx, setSelectedAdvancedIdx] = useState<number | null>(
    null
  );

  // Speed timer for Intermediate Speed Sentence Builder
  const [speedSecondsLeft, setSpeedSecondsLeft] = useState(
    INTERMEDIATE_SPEED_BONUS_SECONDS
  );

  // Check & progress state
  const [checkStatus, setCheckStatus] = useState<"idle" | "correct" | "wrong">(
    "idle"
  );
  const [earnedXpTotal, setEarnedXpTotal] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [finished, setFinished] = useState(false);

  // Audio playback state
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">(
    "idle"
  );
  const [audioError, setAudioError] = useState<string | null>(null);

  const startedAtRef = useRef(Date.now());
  const xpAwardedRef = useRef(false);

  // Sync initial level whenever modal opens or parent changes language/level
  useEffect(() => {
    if (isOpen) {
      setGameLevel(level);
      setRoundSeed((s) => s + 1);
      setRoundIndex(0);
      setSelectedKidsIdx(null);
      setSelectedBeginnerItem(null);
      setSelectedTokens([]);
      setSelectedAdvancedIdx(null);
      setSpeedSecondsLeft(INTERMEDIATE_SPEED_BONUS_SECONDS);
      setCheckStatus("idle");
      setEarnedXpTotal(0);
      setCorrectCount(0);
      setComboStreak(0);
      setBestCombo(0);
      setFinished(false);
      setAudioError(null);
      startedAtRef.current = Date.now();
      xpAwardedRef.current = false;
    } else {
      stopSpeaking();
      setAudioStatus("idle");
    }
  }, [isOpen, language.code, level]);

  // Dynamic Question Generation based on current language & gameLevel
  const kidsQuestions = useMemo<KidsGameQuestion[]>(() => {
    if (!isOpen || gameLevel !== "kids") return [];
    try {
      return buildKidsFunGameQuestions(language, TOTAL_ROUNDS);
    } catch {
      return [];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gameLevel, language.code, roundSeed]);

  const beginnerQuestions = useMemo<BeginnerMatchQuestion[]>(() => {
    if (!isOpen || gameLevel !== "beginner") return [];
    return buildBeginnerGameQuestions(language, TOTAL_ROUNDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gameLevel, language.code, roundSeed]);

  const intermediateQuestions = useMemo<IntermediateBuilderQuestion[]>(() => {
    if (!isOpen || gameLevel !== "intermediate") return [];
    return buildIntermediateGameQuestions(language, TOTAL_ROUNDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gameLevel, language.code, roundSeed]);

  const advancedQuestions = useMemo<AdvancedChallengeQuestion[]>(() => {
    if (!isOpen || gameLevel !== "advanced") return [];
    return buildAdvancedGameQuestions(language, TOTAL_ROUNDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gameLevel, language.code, roundSeed]);

  const currentKids =
    gameLevel === "kids" ? kidsQuestions[roundIndex] || null : null;
  const currentBeginner =
    gameLevel === "beginner" ? beginnerQuestions[roundIndex] || null : null;
  const currentIntermediate =
    gameLevel === "intermediate"
      ? intermediateQuestions[roundIndex] || null
      : null;
  const currentAdvanced =
    gameLevel === "advanced" ? advancedQuestions[roundIndex] || null : null;

  const bankTokens = useMemo(() => {
    if (!currentIntermediate) return [];
    return shuffleWithIds(
      currentIntermediate.tokens,
      currentIntermediate.distractors
    );
  }, [currentIntermediate]);

  // Prefetch audio for active and upcoming rounds
  useEffect(() => {
    if (!isOpen) return;
    const phrases: { text: string; speechLang: string }[] = [];
    if (gameLevel === "kids") {
      for (const q of kidsQuestions.slice(roundIndex, roundIndex + 3)) {
        phrases.push({ text: q.targetWord, speechLang: language.speechLang });
      }
    } else if (gameLevel === "beginner") {
      for (const q of beginnerQuestions.slice(roundIndex, roundIndex + 3)) {
        phrases.push({ text: q.targetWord, speechLang: language.speechLang });
      }
    } else if (gameLevel === "intermediate") {
      for (const q of intermediateQuestions.slice(roundIndex, roundIndex + 2)) {
        phrases.push({ text: q.targetSentence, speechLang: language.speechLang });
      }
    } else {
      for (const q of advancedQuestions.slice(roundIndex, roundIndex + 2)) {
        phrases.push({ text: q.fullSentence, speechLang: language.speechLang });
      }
    }
    if (phrases.length > 0) {
      prefetchNativeAudio(phrases, 3);
    }
  }, [
    advancedQuestions,
    beginnerQuestions,
    gameLevel,
    intermediateQuestions,
    isOpen,
    kidsQuestions,
    language.speechLang,
    roundIndex,
  ]);

  // Speed countdown for Intermediate level
  useEffect(() => {
    if (
      !isOpen ||
      finished ||
      gameLevel !== "intermediate" ||
      checkStatus !== "idle"
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSpeedSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [checkStatus, finished, gameLevel, isOpen, roundIndex]);

  const handlePlayAudio = useCallback(
    (textToSpeak?: string) => {
      try {
        unlockSpeechAudio();
        const phrase =
          textToSpeak ||
          (gameLevel === "kids"
            ? currentKids?.targetWord
            : gameLevel === "beginner"
              ? currentBeginner?.targetWord
              : gameLevel === "intermediate"
                ? currentIntermediate?.targetSentence
                : currentAdvanced?.fullSentence) ||
          "";
        if (!phrase) return;

        if (audioStatus === "playing" || audioStatus === "loading") {
          stopSpeaking();
          setAudioStatus("idle");
          return;
        }

        setAudioError(null);
        speakNativeText(
          phrase,
          language.speechLang,
          () => setAudioStatus("playing"),
          () => setAudioStatus("idle"),
          {
            onLoading: () => setAudioStatus("loading"),
            onError: (msg) => {
              setAudioStatus("idle");
              setAudioError(msg);
            },
          }
        );
      } catch {
        setAudioStatus("idle");
        setAudioError("Audio pelafalan sedang mengalami kendala.");
      }
    },
    [
      audioStatus,
      currentAdvanced?.fullSentence,
      currentBeginner?.targetWord,
      currentIntermediate?.targetSentence,
      currentKids?.targetWord,
      gameLevel,
      language.speechLang,
    ]
  );

  // Auto-play audio cue on Kids / Beginner round start (gentle fail-safe)
  useEffect(() => {
    if (!isOpen || finished || checkStatus !== "idle") return;
    const autoPhrase =
      gameLevel === "kids"
        ? currentKids?.targetWord
        : gameLevel === "beginner"
          ? currentBeginner?.targetWord
          : "";
    if (autoPhrase) {
      const t = window.setTimeout(() => {
        speakNativeText(
          autoPhrase,
          language.speechLang,
          () => setAudioStatus("playing"),
          () => setAudioStatus("idle")
        );
      }, 220);
      return () => window.clearTimeout(t);
    }
  }, [
    checkStatus,
    currentBeginner,
    currentKids,
    finished,
    gameLevel,
    isOpen,
    language.speechLang,
    roundIndex,
  ]);

  const resetRoundInputs = useCallback(() => {
    setSelectedKidsIdx(null);
    setSelectedBeginnerItem(null);
    setSelectedTokens([]);
    setSelectedAdvancedIdx(null);
    setSpeedSecondsLeft(INTERMEDIATE_SPEED_BONUS_SECONDS);
    setCheckStatus("idle");
    setAudioError(null);
  }, []);

  const handleSwitchLevel = (nextLevel: DifficultyLevel) => {
    stopSpeaking();
    setAudioStatus("idle");
    setGameLevel(nextLevel);
    onChangeLevel?.(nextLevel);
    setRoundSeed((s) => s + 1);
    setRoundIndex(0);
    setEarnedXpTotal(0);
    setCorrectCount(0);
    setComboStreak(0);
    setBestCombo(0);
    setFinished(false);
    xpAwardedRef.current = false;
    startedAtRef.current = Date.now();
    resetRoundInputs();
  };

  const handlePlayAgain = () => {
    stopSpeaking();
    setAudioStatus("idle");
    setRoundSeed((s) => s + 1);
    setRoundIndex(0);
    setEarnedXpTotal(0);
    setCorrectCount(0);
    setComboStreak(0);
    setBestCombo(0);
    setFinished(false);
    xpAwardedRef.current = false;
    startedAtRef.current = Date.now();
    resetRoundInputs();
  };

  const handleSelectBeginnerChoice = (itemId: FunGameItemId) => {
    if (checkStatus !== "idle") return;
    setSelectedBeginnerItem(itemId);
  };

  const handleTapBankToken = (tokenObj: { uid: string; text: string }) => {
    if (checkStatus !== "idle") return;
    if (selectedTokens.some((t) => t.uid === tokenObj.uid)) return;
    setSelectedTokens((prev) => [...prev, tokenObj]);
  };

  const handleTapSelectedToken = (uid: string) => {
    if (checkStatus !== "idle") return;
    setSelectedTokens((prev) => prev.filter((t) => t.uid !== uid));
  };

  const handleSelectAdvancedOption = (idx: number) => {
    if (checkStatus !== "idle") return;
    setSelectedAdvancedIdx(idx);
  };

  const canCheck =
    checkStatus === "idle" &&
    ((gameLevel === "kids" && selectedKidsIdx !== null) ||
      (gameLevel === "beginner" && selectedBeginnerItem !== null) ||
      (gameLevel === "intermediate" && selectedTokens.length > 0) ||
      (gameLevel === "advanced" && selectedAdvancedIdx !== null));

  const handleCheckAnswer = () => {
    if (!canCheck) return;

    let isCorrect = false;
    try {
      if (gameLevel === "kids" && currentKids) {
        isCorrect = selectedKidsIdx === currentKids.correctIndex;
      } else if (gameLevel === "beginner" && currentBeginner) {
        isCorrect = selectedBeginnerItem === currentBeginner.correctItemId;
      } else if (gameLevel === "intermediate" && currentIntermediate) {
        const joined = selectedTokens.map((t) => t.text).join(" ");
        const joinedTight = selectedTokens.map((t) => t.text).join("");
        const expected = normalizeAnswer(currentIntermediate.targetSentence);
        isCorrect =
          normalizeAnswer(joined) === expected ||
          normalizeAnswer(joinedTight) === expected;
      } else if (gameLevel === "advanced" && currentAdvanced) {
        isCorrect = selectedAdvancedIdx === currentAdvanced.correctIndex;
      }
    } catch {
      isCorrect = false;
    }

    if (isCorrect) {
      const nextCombo = comboStreak + 1;
      const baseXp =
        gameLevel === "advanced" ? 12 : gameLevel === "intermediate" ? 10 : 8;
      const comboBonus = nextCombo >= 2 ? 2 : 0;
      const speedBonus =
        gameLevel === "intermediate" && speedSecondsLeft > 0 ? 3 : 0;
      const roundXp = baseXp + comboBonus + speedBonus;

      setCheckStatus("correct");
      setCorrectCount((c) => c + 1);
      setComboStreak(nextCombo);
      setBestCombo((prev) => Math.max(prev, nextCombo));
      setEarnedXpTotal((xp) => xp + roundXp);
      playGameSfx("correct", mutedSfx);
    } else {
      setCheckStatus("wrong");
      setComboStreak(0);
      setEarnedXpTotal((xp) => xp + 2);
      playGameSfx("wrong", mutedSfx);
    }
  };

  const handleNextRound = () => {
    stopSpeaking();
    setAudioStatus("idle");

    if (roundIndex + 1 < TOTAL_ROUNDS) {
      setRoundIndex((i) => i + 1);
      resetRoundInputs();
      return;
    }

    setFinished(true);
    playGameSfx("victory", mutedSfx);

    if (!xpAwardedRef.current) {
      xpAwardedRef.current = true;
      const accuracyPercent = Math.round((correctCount / TOTAL_ROUNDS) * 100);
      const elapsedMinutes = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 60000)
      );
      const completionBonus = 10;
      const finalXp = Math.max(15, earnedXpTotal + completionBonus);
      setEarnedXpTotal(finalXp);
      onAwardXp(finalXp, elapsedMinutes, accuracyPercent);
    }
  };

  if (!isOpen) return null;

  const levelMeta = getLevelMetaForFunGame(gameLevel);
  const progressPercent = finished
    ? 100
    : Math.round(
        ((roundIndex + (checkStatus !== "idle" ? 1 : 0.2)) / TOTAL_ROUNDS) * 100
      );

  const nextLevelSuggestion: DifficultyLevel | null =
    gameLevel === "kids"
      ? "beginner"
      : gameLevel === "beginner"
        ? "intermediate"
        : gameLevel === "intermediate"
          ? "advanced"
          : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Superlingo Fun Game"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-2xl bg-white sm:rounded-3xl border-0 sm:border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Brand & Progress Header */}
        <header className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-100 bg-gradient-to-r from-sky-50/80 via-white to-emerald-50/70 shrink-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  Superlingo Fun Game
                </h2>
                <p className="text-[11px] font-bold text-slate-500 truncate">
                  {language.flag} {language.name} · {levelMeta.modeTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {comboStreak >= 2 && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-extrabold tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>{comboStreak}x</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-100 border border-sky-200 text-sky-800 text-xs font-extrabold tabular-nums">
                <Zap className="w-3.5 h-3.5 text-sky-600 fill-sky-500" />
                <span>+{earnedXpTotal} XP</span>
              </span>

              <button
                type="button"
                onClick={() => setMutedSfx((m) => !m)}
                aria-label={mutedSfx ? "Aktifkan efek suara" : "Bisukan efek suara"}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                {mutedSfx ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                }}
                aria-label="Tutup Superlingo Fun Game"
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Level Navigator + Green Progress Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Pilih level Superlingo Fun Game"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0"
            >
              {GAME_LEVEL_TABS.map((tab) => {
                const active = gameLevel === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSwitchLevel(tab.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? tab.id === "kids"
                          ? "bg-amber-600 text-white shadow-xs"
                          : tab.id === "beginner"
                            ? "bg-sky-600 text-white shadow-xs"
                            : tab.id === "intermediate"
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="flex-1 h-3.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-300"
                />
              </div>
              <span className="text-xs font-extrabold text-slate-600 tabular-nums shrink-0">
                {finished ? `${TOTAL_ROUNDS}/${TOTAL_ROUNDS}` : `${roundIndex + 1}/${TOTAL_ROUNDS}`}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Game Stage */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
          {finished ? (
            <div className="py-4 sm:py-6 flex flex-col items-center text-center space-y-5">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg">
                <Award className="w-10 h-10" />
              </div>

              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${levelMeta.badgeClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {gameLevel.toUpperCase()} · {levelMeta.modeTitle}
                  </span>
                </span>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  Hebat! Ronde {language.name} Selesai!
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Poin XP dari <strong>Superlingo Fun Game</strong> telah ditambahkan ke progres belajarmu.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
                <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-3">
                  <p className="text-[11px] font-bold text-sky-700">Total XP</p>
                  <p className="text-xl font-extrabold text-sky-900 tabular-nums">
                    +{earnedXpTotal}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3">
                  <p className="text-[11px] font-bold text-emerald-700">Akurasi</p>
                  <p className="text-xl font-extrabold text-emerald-900 tabular-nums">
                    {Math.round((correctCount / TOTAL_ROUNDS) * 100)}%
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3">
                  <p className="text-[11px] font-bold text-amber-700">Best Combo</p>
                  <p className="text-xl font-extrabold text-amber-900 tabular-nums">
                    {bestCombo}x
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-md pt-2">
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Main Lagi</span>
                </button>

                {nextLevelSuggestion ? (
                  <button
                    type="button"
                    onClick={() => handleSwitchLevel(nextLevelSuggestion)}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-extrabold border-b-4 border-sky-700 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      Lanjut{" "}
                      {nextLevelSuggestion === "beginner"
                        ? "Beginner"
                        : nextLevelSuggestion === "intermediate"
                          ? "Intermediate"
                          : "Advanced"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold border-b-4 border-emerald-800 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Kembali ke Belajar</span>
                  </button>
                )}
              </div>
            </div>
          ) : gameLevel === "kids" && currentKids ? (
            /* FOR KIDS: Cheerful Emoji & Word Match */
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                  For Kids · {currentKids.categoryLabel}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Pilih arti kata yang tepat!
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
                <button
                  type="button"
                  onClick={() => handlePlayAudio(currentKids.targetWord)}
                  aria-label="Putar audio kosakata anak"
                  className="w-12 h-12 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white border-b-4 border-amber-700 flex items-center justify-center shrink-0 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  {audioStatus === "loading" ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-6 h-6" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
                    {currentKids.targetWord}
                  </p>
                  {currentKids.reading && (
                    <p className="text-xs font-bold text-amber-800 mt-0.5">
                      Cara baca: {currentKids.reading}
                    </p>
                  )}
                </div>
              </div>

              {audioError && (
                <p className="text-xs font-semibold text-amber-700">{audioError}</p>
              )}

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {currentKids.choices.map((choice, idx) => {
                  const isSelected = selectedKidsIdx === idx;
                  const isRightCard =
                    checkStatus !== "idle" && idx === currentKids.correctIndex;
                  const isWrongSelected =
                    checkStatus === "wrong" &&
                    isSelected &&
                    idx !== currentKids.correctIndex;

                  return (
                    <button
                      key={`${choice.id}-${idx}`}
                      type="button"
                      disabled={checkStatus !== "idle"}
                      onClick={() => setSelectedKidsIdx(idx)}
                      className={`group rounded-2xl border-2 border-b-4 p-4 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        isRightCard
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                          : isWrongSelected
                            ? "border-rose-400 bg-rose-50 text-rose-900"
                            : isSelected
                              ? "border-amber-500 bg-amber-50 text-amber-950 shadow-sm"
                              : "border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40 text-slate-800"
                      }`}
                    >
                      <span className="text-4xl leading-none" aria-hidden="true">
                        {choice.emoji}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-center leading-snug">
                        {choice.labelId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : gameLevel === "beginner" && currentBeginner ? (
            /* BEGINNER: Word & Picture Match (Duolingo Bite-Sized Visual Quiz) */
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-extrabold">
                  Beginner · Tebak Gambar &amp; Kata
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Pilih gambar yang sesuai
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <button
                  type="button"
                  onClick={() => handlePlayAudio(currentBeginner.targetWord)}
                  aria-label="Putar audio kosakata"
                  className="w-12 h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white border-b-4 border-sky-700 flex items-center justify-center shrink-0 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  {audioStatus === "loading" ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-6 h-6" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
                    {currentBeginner.targetWord}
                  </p>
                  {currentBeginner.reading && (
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      Cara baca: {currentBeginner.reading}
                    </p>
                  )}
                </div>
              </div>

              {audioError && (
                <p className="text-xs font-semibold text-amber-700">{audioError}</p>
              )}

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {currentBeginner.choices.map((choice) => {
                  const isSelected = selectedBeginnerItem === choice.itemId;
                  const isRightCard =
                    checkStatus !== "idle" &&
                    choice.itemId === currentBeginner.correctItemId;
                  const isWrongSelected =
                    checkStatus === "wrong" &&
                    isSelected &&
                    choice.itemId !== currentBeginner.correctItemId;

                  return (
                    <button
                      key={choice.itemId}
                      type="button"
                      disabled={checkStatus !== "idle"}
                      onClick={() => handleSelectBeginnerChoice(choice.itemId)}
                      className={`group rounded-2xl border-2 border-b-4 p-3 sm:p-4 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        isRightCard
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                          : isWrongSelected
                            ? "border-rose-400 bg-rose-50 text-rose-900"
                            : isSelected
                              ? "border-sky-400 bg-sky-50 text-sky-900 shadow-sm"
                              : "border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <FunGameIllustration itemId={choice.itemId} />
                      <span className="text-sm sm:text-base font-extrabold capitalize">
                        {choice.labelId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : gameLevel === "intermediate" && currentIntermediate ? (
            /* INTERMEDIATE: Speed Sentence Builder */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-extrabold">
                  Intermediate · Speed Sentence Builder
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums border ${
                    speedSecondsLeft > 5
                      ? "bg-amber-50 border-amber-200 text-amber-800"
                      : "bg-slate-100 border-slate-200 text-slate-600"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>
                    {speedSecondsLeft > 0
                      ? `Bonus Cepat: ${speedSecondsLeft}d (+3 XP)`
                      : "Mode Santai"}
                  </span>
                </span>
              </div>

              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-2.5">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(currentIntermediate.targetSentence)}
                    aria-label="Dengar contoh kalimat"
                    className="w-11 h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white border-b-4 border-indigo-800 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {audioStatus === "loading" ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-indigo-700 uppercase tracking-wide">
                      Susun kalimat dalam bahasa {language.name}:
                    </p>
                    <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug mt-0.5">
                      &ldquo;{currentIntermediate.indonesianPrompt}&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* Answer Construction Tray */}
              <div className="min-h-[76px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-3 flex flex-wrap items-center gap-2">
                {selectedTokens.length === 0 ? (
                  <p className="text-xs font-semibold text-slate-400">
                    Ketuk kata-kata di bawah secara berurutan untuk menyusun kalimat...
                  </p>
                ) : (
                  selectedTokens.map((tok) => (
                    <button
                      key={tok.uid}
                      type="button"
                      disabled={checkStatus !== "idle"}
                      onClick={() => handleTapSelectedToken(tok.uid)}
                      className="px-3 py-2 rounded-xl bg-white border-2 border-indigo-300 border-b-4 text-sm font-bold text-indigo-900 shadow-xs hover:bg-indigo-50 cursor-pointer"
                    >
                      {tok.text}
                    </button>
                  ))
                )}
              </div>

              {/* Word Bank Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {bankTokens.map((tok) => {
                  const used = selectedTokens.some((s) => s.uid === tok.uid);
                  return (
                    <button
                      key={tok.uid}
                      type="button"
                      disabled={used || checkStatus !== "idle"}
                      onClick={() => handleTapBankToken(tok)}
                      className={`px-3.5 py-2 rounded-xl border-2 border-b-4 text-sm font-bold transition-all ${
                        used
                          ? "bg-slate-100 border-slate-200 text-transparent select-none cursor-default"
                          : "bg-white border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-800 cursor-pointer active:translate-y-0.5"
                      }`}
                    >
                      {tok.text}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : gameLevel === "advanced" && currentAdvanced ? (
            /* ADVANCED: Idiom, Fast Listening & Cultural Context Challenge */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                  Advanced ·{" "}
                  {currentAdvanced.challengeType === "idiom"
                    ? "Idiom & Nuansa Budaya"
                    : "Lengkapi Kalimat Kompleks"}
                </span>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                  {currentAdvanced.promptId}
                </p>

                <div className="flex items-start gap-3 rounded-xl bg-white border border-emerald-100 p-3">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(currentAdvanced.fullSentence)}
                    aria-label="Putar audio konteks native"
                    className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border-b-2 border-emerald-800 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {audioStatus === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {currentAdvanced.sentenceWithBlank || currentAdvanced.fullSentence}
                    </p>
                    {currentAdvanced.reading && (
                      <p className="text-xs font-semibold text-slate-500 mt-1">
                        {currentAdvanced.reading}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {currentAdvanced.options.map((opt, idx) => {
                  const isSelected = selectedAdvancedIdx === idx;
                  const isCorrectOpt =
                    checkStatus !== "idle" && idx === currentAdvanced.correctIndex;
                  const isWrongOpt =
                    checkStatus === "wrong" &&
                    isSelected &&
                    idx !== currentAdvanced.correctIndex;

                  return (
                    <button
                      key={`${currentAdvanced.id}-opt-${idx}`}
                      type="button"
                      disabled={checkStatus !== "idle"}
                      onClick={() => handleSelectAdvancedOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 border-b-4 text-sm font-bold flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isCorrectOpt
                          ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                          : isWrongOpt
                            ? "border-rose-400 bg-rose-50 text-rose-950"
                            : isSelected
                              ? "border-emerald-500 bg-emerald-50/70 text-emerald-950"
                              : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <span className="leading-snug">{opt}</span>
                      <span className="w-6 h-6 rounded-full border border-current/25 text-xs font-extrabold flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom Check & Feedback Bar */}
        {!finished && (
          <footer
            className={`px-4 sm:px-6 py-3.5 border-t shrink-0 transition-colors ${
              checkStatus === "correct"
                ? "bg-emerald-50 border-emerald-200"
                : checkStatus === "wrong"
                  ? "bg-rose-50 border-rose-200"
                  : "bg-white border-slate-200"
            }`}
          >
            {checkStatus !== "idle" && (
              <div className="mb-3 flex items-start gap-2.5">
                {checkStatus === "correct" ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 text-xs sm:text-sm">
                  <p
                    className={`font-extrabold ${
                      checkStatus === "correct" ? "text-emerald-900" : "text-rose-900"
                    }`}
                  >
                    {checkStatus === "correct"
                      ? "Tepat sekali! Keren!"
                      : gameLevel === "kids" && currentKids
                        ? `Jawaban yang benar: "${currentKids.meaningId}" (${currentKids.targetWord})`
                        : gameLevel === "beginner" && currentBeginner
                          ? `Jawaban yang benar: "${currentBeginner.meaningId}" (${currentBeginner.targetWord})`
                          : gameLevel === "intermediate" && currentIntermediate
                            ? `Susunan tepat: "${currentIntermediate.targetSentence}"`
                            : currentAdvanced
                              ? `Jawaban tepat: "${currentAdvanced.options[currentAdvanced.correctIndex]}"`
                              : "Yuk pelajari jawabannya:"}
                  </p>
                  <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                    {gameLevel === "kids"
                      ? currentKids?.tipId
                      : gameLevel === "beginner"
                        ? currentBeginner?.tipId
                        : gameLevel === "intermediate"
                          ? currentIntermediate?.grammarTipId
                          : currentAdvanced?.culturalNoteId}
                  </p>
                </div>
              </div>
            )}

            {checkStatus === "idle" ? (
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheckAnswer}
                className={`w-full min-h-[46px] rounded-2xl text-sm sm:text-base font-extrabold tracking-wide transition-all ${
                  canCheck
                    ? "bg-emerald-500 hover:bg-emerald-600 text-white border-b-4 border-emerald-700 active:translate-y-0.5 cursor-pointer"
                    : "bg-slate-200 text-slate-400 border-b-4 border-slate-300 cursor-not-allowed"
                }`}
              >
                PERIKSA JAWABAN
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className={`w-full min-h-[46px] rounded-2xl text-sm sm:text-base font-extrabold tracking-wide text-white border-b-4 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                  checkStatus === "correct"
                    ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-800"
                    : "bg-rose-600 hover:bg-rose-700 border-rose-800"
                }`}
              >
                <span>
                  {roundIndex + 1 < TOTAL_ROUNDS
                    ? "LANJUT RONDE BERIKUTNYA"
                    : "LIHAT HASIL & KLAIM XP"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { LANGUAGES } from "../data/languages";
import type {
  DemoModeState,
  DifficultyLevel,
  GalaxyPass,
  LanguageItem,
  StudySchedule,
} from "../types";
import { createDefaultSchedule } from "../utils/alarm";

const STORAGE_KEYS = {
  TRIAL_USED: "trialUsed",
  PASS: "galaxy_pass",
  XP: "galaxy_xp",
  STREAK: "galaxy_streak",
  WEEK_STREAK: "galaxy_week_streak",
  COMPLETED_NODES: "galaxy_completed_nodes",
  LANGUAGE_CODE: "galaxy_language_code",
  LEVEL: "galaxy_level",
  STUDY_SCHEDULES: "galaxy_study_schedules",
  PRACTICE_MINUTES: "galaxy_practice_minutes",
  LAST_SCORES: "galaxy_last_scores",
};

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "true";
  } catch {
    return fallback;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useGalaxyState() {
  const [selectedLangCode, setSelectedLangCode] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.LANGUAGE_CODE) || "es";
    } catch {
      return "es";
    }
  });

  const [level, setLevel] = useState<DifficultyLevel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LEVEL) as DifficultyLevel | null;
      return saved || "beginner";
    } catch {
      return "beginner";
    }
  });

  const [trialUsed, setTrialUsed] = useState<boolean>(() => readBool(STORAGE_KEYS.TRIAL_USED, false));

  const [galaxyPass, setGalaxyPass] = useState<GalaxyPass | null>(() =>
    readJson<GalaxyPass | null>(STORAGE_KEYS.PASS, null)
  );

  const [xp, setXp] = useState<number>(() => {
    const saved = readJson<number>(STORAGE_KEYS.XP, 120);
    return typeof saved === "number" ? saved : 120;
  });

  const [streak, setStreak] = useState<number>(() => {
    const saved = readJson<number>(STORAGE_KEYS.STREAK, 4);
    return typeof saved === "number" ? saved : 4;
  });

  const [weekStreak, setWeekStreak] = useState<boolean[]>(() => {
    const todayIdx = new Date().getDay();
    const defaultWeek = [false, false, false, false, false, false, false].map((_, i) => {
      if (i <= todayIdx && i >= Math.max(0, todayIdx - 3)) return true;
      return false;
    });
    return readJson<boolean[]>(STORAGE_KEYS.WEEK_STREAK, defaultWeek);
  });

  const [completedNodes, setCompletedNodes] = useState<Record<string, string[]>>(() =>
    readJson<Record<string, string[]>>(STORAGE_KEYS.COMPLETED_NODES, {})
  );

  const [studySchedules, setStudySchedules] = useState<Record<string, StudySchedule>>(() =>
    readJson<Record<string, StudySchedule>>(STORAGE_KEYS.STUDY_SCHEDULES, {})
  );

  const [practiceMinutesByLang, setPracticeMinutesByLang] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(STORAGE_KEYS.PRACTICE_MINUTES, {})
  );

  const [lastScoreByLang, setLastScoreByLang] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(STORAGE_KEYS.LAST_SCORES, {})
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE_CODE, selectedLangCode);
    } catch {
      // ignore storage errors
    }
  }, [selectedLangCode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LEVEL, level);
    } catch {
      // ignore storage errors
    }
  }, [level]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRIAL_USED, trialUsed ? "true" : "false");
    } catch {
      // ignore storage errors
    }
  }, [trialUsed]);

  useEffect(() => {
    try {
      if (galaxyPass) {
        localStorage.setItem(STORAGE_KEYS.PASS, JSON.stringify(galaxyPass));
      } else {
        localStorage.removeItem(STORAGE_KEYS.PASS);
      }
    } catch {
      // ignore storage errors
    }
  }, [galaxyPass]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.XP, JSON.stringify(xp));
    } catch {
      // ignore storage errors
    }
  }, [xp]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streak));
    } catch {
      // ignore storage errors
    }
  }, [streak]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WEEK_STREAK, JSON.stringify(weekStreak));
    } catch {
      // ignore storage errors
    }
  }, [weekStreak]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COMPLETED_NODES, JSON.stringify(completedNodes));
    } catch {
      // ignore storage errors
    }
  }, [completedNodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STUDY_SCHEDULES, JSON.stringify(studySchedules));
    } catch {
      // ignore storage errors
    }
  }, [studySchedules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRACTICE_MINUTES, JSON.stringify(practiceMinutesByLang));
    } catch {
      // ignore storage errors
    }
  }, [practiceMinutesByLang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_SCORES, JSON.stringify(lastScoreByLang));
    } catch {
      // ignore storage errors
    }
  }, [lastScoreByLang]);

  const activeLanguage: LanguageItem = useMemo(
    () => LANGUAGES.find((l) => l.code === selectedLangCode) || LANGUAGES[0],
    [selectedLangCode]
  );

  const hasActivePass = useMemo(() => {
    if (!galaxyPass || !galaxyPass.active) return false;
    return galaxyPass.languageCode === activeLanguage.code && galaxyPass.expiresAt > Date.now();
  }, [galaxyPass, activeLanguage.code]);

  const isTrialAvailable = !trialUsed && !hasActivePass;
  const isPaywalled = trialUsed && !hasActivePass;

  const demoModeState: DemoModeState = useMemo(() => {
    if (hasActivePass) return "active_pass";
    if (!trialUsed) return "trial_available";
    return "trial_expired";
  }, [hasActivePass, trialUsed]);

  const completedForLanguage = useMemo(
    () => completedNodes[activeLanguage.code] || [],
    [completedNodes, activeLanguage.code]
  );

  const totalPracticeMinutes = useMemo(
    () => Object.values(practiceMinutesByLang).reduce((sum, mins) => sum + (mins || 0), 0),
    [practiceMinutesByLang]
  );

  const activeLangPracticeMinutes = useMemo(
    () => practiceMinutesByLang[activeLanguage.code] || 0,
    [practiceMinutesByLang, activeLanguage.code]
  );

  const lastScore = useMemo(
    () => lastScoreByLang[activeLanguage.code] || 0,
    [lastScoreByLang, activeLanguage.code]
  );

  const hasSavedSchedule = useMemo(
    () => Boolean(studySchedules[activeLanguage.code]),
    [studySchedules, activeLanguage.code]
  );

  const activeSchedule: StudySchedule = useMemo(
    () => studySchedules[activeLanguage.code] || createDefaultSchedule(activeLanguage.code),
    [studySchedules, activeLanguage.code]
  );

  const saveStudySchedule = useCallback((schedule: StudySchedule) => {
    setStudySchedules((prev) => ({
      ...prev,
      [schedule.languageCode]: {
        ...schedule,
        updatedAt: Date.now(),
      },
    }));
  }, []);

  const markTrialUsed = useCallback(() => {
    setTrialUsed(true);
  }, []);

  const addXpAndCompleteNode = useCallback(
    (
      nodeId: string | null,
      earnedXp: number,
      practiceMinutes = 2,
      score?: number
    ) => {
      setXp((prev) => prev + earnedXp);
      const todayIdx = new Date().getDay();
      setWeekStreak((prev) => {
        if (prev[todayIdx]) return prev;
        const next = [...prev];
        next[todayIdx] = true;
        setStreak((s) => s + 1);
        return next;
      });

      const safeMinutes = Math.max(1, Math.round(practiceMinutes));
      setPracticeMinutesByLang((prev) => ({
        ...prev,
        [activeLanguage.code]: (prev[activeLanguage.code] || 0) + safeMinutes,
      }));

      if (typeof score === "number") {
        const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
        setLastScoreByLang((prev) => ({
          ...prev,
          [activeLanguage.code]: clampedScore,
        }));
      }

      if (nodeId) {
        setCompletedNodes((prev) => {
          const current = prev[activeLanguage.code] || [];
          if (current.includes(nodeId)) return prev;
          return {
            ...prev,
            [activeLanguage.code]: [...current, nodeId],
          };
        });
      }
    },
    [activeLanguage.code]
  );

  const activatePass = useCallback((pass: GalaxyPass) => {
    setGalaxyPass(pass);
    setTrialUsed(true);
  }, []);

  const mergeCloudProgress = useCallback(
    (cloudData: {
      xp?: number;
      streak?: number;
      trialUsed?: boolean;
      completedByLang?: Record<string, string[]>;
      minutesByLang?: Record<string, number>;
      scoresByLang?: Record<string, number>;
    }) => {
      if (typeof cloudData.trialUsed === "boolean") {
        setTrialUsed(cloudData.trialUsed);
      }
      if (typeof cloudData.xp === "number" && cloudData.xp > xp) {
        setXp(cloudData.xp);
      }
      if (typeof cloudData.streak === "number" && cloudData.streak > streak) {
        setStreak(cloudData.streak);
      }
      if (cloudData.completedByLang) {
        setCompletedNodes((prev) => {
          const next = { ...prev };
          for (const [langCode, nodes] of Object.entries(cloudData.completedByLang || {})) {
            const existing = next[langCode] || [];
            next[langCode] = Array.from(new Set([...existing, ...nodes]));
          }
          return next;
        });
      }
      if (cloudData.minutesByLang) {
        setPracticeMinutesByLang((prev) => {
          const next = { ...prev };
          for (const [langCode, mins] of Object.entries(cloudData.minutesByLang || {})) {
            next[langCode] = Math.max(next[langCode] || 0, mins);
          }
          return next;
        });
      }
      if (cloudData.scoresByLang) {
        setLastScoreByLang((prev) => {
          const next = { ...prev };
          for (const [langCode, sc] of Object.entries(cloudData.scoresByLang || {})) {
            if (sc > 0 && !(next[langCode] > 0)) {
              next[langCode] = sc;
            }
          }
          return next;
        });
      }
    },
    [xp, streak]
  );

  const setDemoState = useCallback(
    (state: DemoModeState) => {
      if (state === "trial_available") {
        setTrialUsed(false);
        setGalaxyPass(null);
      } else if (state === "trial_expired") {
        setTrialUsed(true);
        setGalaxyPass(null);
      } else if (state === "active_pass") {
        const now = Date.now();
        setTrialUsed(true);
        setGalaxyPass({
          active: true,
          languageCode: activeLanguage.code,
          languageName: activeLanguage.name,
          activatedAt: now,
          expiresAt: now + 30 * 24 * 60 * 60 * 1000,
          orderRef: `GLX-DEMO-${activeLanguage.code.toUpperCase()}`,
          paymentMethod: "Mayar",
          planId: "30_days",
          planLabel: "Berlangganan 30 Hari",
          durationDays: 30,
          priceIdr: 150000,
        });
      }
    },
    [activeLanguage.code, activeLanguage.name]
  );

  return {
    activeLanguage,
    selectedLangCode,
    setSelectedLangCode,
    level,
    setLevel,
    trialUsed,
    hasActivePass,
    isTrialAvailable,
    isPaywalled,
    galaxyPass,
    xp,
    streak,
    weekStreak,
    completedNodes,
    completedForLanguage,
    practiceMinutesByLang,
    lastScoreByLang,
    totalPracticeMinutes,
    activeLangPracticeMinutes,
    lastScore,
    activeSchedule,
    hasSavedSchedule,
    saveStudySchedule,
    demoModeState,
    markTrialUsed,
    addXpAndCompleteNode,
    activatePass,
    mergeCloudProgress,
    setDemoState,
  };
}

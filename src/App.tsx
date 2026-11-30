import { useCallback, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Flame,
  Globe,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Trophy,
  User as UserIcon,
  Zap,
} from "lucide-react";
import { AuthSection } from "./components/AuthSection";
import { BasicFoundationModal } from "./components/BasicFoundationModal";
import { CheckoutModal, formatCountdown } from "./components/CheckoutModal";
import { DemoControls } from "./components/DemoControls";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { HeadsetTipCard } from "./components/HeadsetTipCard";
import { JourneyPath } from "./components/JourneyPath";
import { LanguagePicker } from "./components/LanguagePickerModal";
import { LessonPracticeModal } from "./components/LessonPracticeModal";
import { PersonalDashboard } from "./components/PersonalDashboard";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { StreakAndLeaderboard } from "./components/StreakAndLeaderboard";
import { StudyReminderBanner } from "./components/StudyReminderBanner";
import { StudyScheduleModal } from "./components/StudyScheduleModal";
import { TutorConversationView } from "./components/TutorConversationView";
import { LANGUAGES } from "./data/languages";
import { useGalaxyState } from "./hooks/useGalaxyState";
import { auth } from "./lib/firebase";
import {
  activateGoogleUserAccount,
  completeGoogleRedirectSignIn,
  ensureUserProfileDocument,
  extractFirebaseErrorDetails,
  logoutUserAccount,
  mapFirebaseAuthError,
  resendGoogleActivationEmail,
  subscribeToUserAccount,
  syncSubscriptionToFirestore,
  syncTrialUsedToFirestore,
  syncUserProgressToFirestore,
} from "./services/userAccountService";
import type {
  AppTab,
  DifficultyLevel,
  GalaxyPass,
  JourneyNode,
  LanguageItem,
  LanguageProgressDoc,
  UserProfileDoc,
  WelcomeEmailResult,
} from "./types";
import {
  formatNextSessionLabel,
  formatStudyDaysSummary,
  playStudyAlarmChime,
  sendStudyBrowserNotification,
} from "./utils/alarm";

export default function App() {
  const {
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
  } = useGalaxyState();

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (
        param === "journey" ||
        param === "speak" ||
        param === "leaderboard" ||
        param === "languages" ||
        param === "dashboard"
      ) {
        return param;
      }
    } catch {
      // ignore URL errors
    }
    return "journey";
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [emailVerifiedFlag, setEmailVerifiedFlag] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [languageProgressList, setLanguageProgressList] = useState<LanguageProgressDoc[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<Error | null>(null);
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(null);
  const [checkingRedirectAuth, setCheckingRedirectAuth] = useState(true);
  const [activationEmailStatus, setActivationEmailStatus] =
    useState<WelcomeEmailResult | null>(null);
  const [activatingAccount, setActivatingAccount] = useState(false);
  const [activationSuccessNotice, setActivationSuccessNotice] = useState<string | null>(null);
  const [pendingActivationLink, setPendingActivationLink] = useState<{
    token: string;
    uid: string | null;
  } | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get("activateToken")?.trim() || "";
      const urlUid = params.get("uid")?.trim() || null;
      if (urlToken) {
        sessionStorage.setItem(
          "superlingo_pending_activation",
          JSON.stringify({ token: urlToken, uid: urlUid })
        );
        return { token: urlToken, uid: urlUid };
      }
      const saved = sessionStorage.getItem("superlingo_pending_activation");
      if (saved) {
        return JSON.parse(saved) as { token: string; uid: string | null };
      }
    } catch {
      // ignore URL/storage parsing errors
    }
    return null;
  });
  const hydratedCloudUidRef = useRef<string | null>(null);
  const unsubFirestoreRef = useRef<(() => void) | null>(null);

  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [openedScheduleFromLangSwitch, setOpenedScheduleFromLangSwitch] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeLessonNode, setActiveLessonNode] = useState<JourneyNode | null>(null);
  const [tutorScenario, setTutorScenario] = useState<{
    title: string;
    context: string;
  } | null>(null);
  const [showHeadsetTip, setShowHeadsetTip] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("superlingo_headset_tip_dismissed") !== "true";
    } catch {
      return true;
    }
  });
  const [activeReminderTime, setActiveReminderTime] = useState<string | null>(null);
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null);
  const lastFiredKeyRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [logoFailed, setLogoFailed] = useState(false);

  const latestStateRef = useRef({
    activeLanguage,
    level,
    xp,
    streak,
    completedForLanguage,
    galaxyPass,
    totalPracticeMinutes,
    activeLangPracticeMinutes,
    lastScore,
  });
  latestStateRef.current = {
    activeLanguage,
    level,
    xp,
    streak,
    completedForLanguage,
    galaxyPass,
    totalPracticeMinutes,
    activeLangPracticeMinutes,
    lastScore,
  };

  // Subscribe to Firebase Auth and Firestore Personal Dashboard
  const setupVerifiedAccountSession = useCallback(
    async (user: User, setUnsub: (fn: () => void) => void): Promise<UserProfileDoc | null> => {
      setDashboardLoading(true);
      setDashboardError(null);
      try {
        const snap = latestStateRef.current;
        const { profile: ensuredProfile, activationEmail } = await ensureUserProfileDocument({
          user,
          activeLanguage: snap.activeLanguage,
          level: snap.level,
          xp: snap.xp,
          streak: snap.streak,
          completedNodeIds: snap.completedForLanguage,
          galaxyPass: snap.galaxyPass,
          totalPracticeMinutes: snap.totalPracticeMinutes,
          lastScore: snap.lastScore,
        });

        if (ensuredProfile) {
          setUserProfile(ensuredProfile);
        }
        if (activationEmail) {
          setActivationEmailStatus(activationEmail);
          if (!activationEmail.sent && (activationEmail.error || activationEmail.message)) {
            setAuthRedirectError(activationEmail.error || activationEmail.message);
          }
        }

        const unsub = subscribeToUserAccount(
          user.uid,
          (profile) => {
            setUserProfile(profile);
            if (profile) {
              mergeCloudProgress({
                trialUsed: typeof profile.trialUsed === "boolean" ? profile.trialUsed : undefined,
                xp: typeof profile.xp === "number" ? profile.xp : undefined,
                streak: typeof profile.streak === "number" ? profile.streak : undefined,
              });
            }
            setDashboardLoading(false);
          },
          (items) => {
            setLanguageProgressList(items);
            if (hydratedCloudUidRef.current !== user.uid && items.length > 0) {
              hydratedCloudUidRef.current = user.uid;
              const completedByLang: Record<string, string[]> = {};
              const minutesByLang: Record<string, number> = {};
              const scoresByLang: Record<string, number> = {};
              for (const item of items) {
                completedByLang[item.languageCode] = item.completedNodeIds || [];
                minutesByLang[item.languageCode] = item.practiceMinutes || 0;
                scoresByLang[item.languageCode] = item.lastScore || 0;
              }
              mergeCloudProgress({
                completedByLang,
                minutesByLang,
                scoresByLang,
              });
            }
          },
          (err) => {
            setDashboardError(err);
            setDashboardLoading(false);
          }
        );
        setUnsub(unsub);
        return ensuredProfile;
      } catch (err) {
        setDashboardError(err instanceof Error ? err : new Error(String(err)));
        setDashboardLoading(false);
        return null;
      }
    },
    [mergeCloudProgress]
  );

  useEffect(() => {
    let active = true;

    void completeGoogleRedirectSignIn()
      .then((redirectUser) => {
        if (!active) return;
        if (redirectUser) {
          setAuthRedirectError(null);
          setActiveTab("dashboard");
        }
      })
      .catch((err) => {
        if (!active) return;
        const { code, message } = extractFirebaseErrorDetails(err);
        console.error("[App] Google redirect sign-in failed:", { code, message, error: err });
        setAuthRedirectError(mapFirebaseAuthError(err));
        setActiveTab("dashboard");
      })
      .finally(() => {
        if (active) {
          setCheckingRedirectAuth(false);
        }
      });

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubFirestoreRef.current) {
        unsubFirestoreRef.current();
        unsubFirestoreRef.current = null;
      }
      if (!active) return;

      setAuthUser(user);
      setEmailVerifiedFlag(Boolean(user?.emailVerified));
      if (user && user.emailVerified) {
        void setupVerifiedAccountSession(user, (fn) => {
          if (active) {
            unsubFirestoreRef.current = fn;
          } else {
            fn();
          }
        });
      } else {
        hydratedCloudUidRef.current = null;
        setUserProfile(null);
        setLanguageProgressList([]);
        setActivationEmailStatus(null);
        setDashboardLoading(false);
      }
    });

    return () => {
      active = false;
      unsubAuth();
      if (unsubFirestoreRef.current) {
        unsubFirestoreRef.current();
        unsubFirestoreRef.current = null;
      }
    };
  }, [setupVerifiedAccountSession]);

  // Process ?activateToken=...&uid=... link when Google user has pending activation
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || !userProfile || !pendingActivationLink) {
      return;
    }

    const clearPendingLink = () => {
      setPendingActivationLink(null);
      try {
        sessionStorage.removeItem("superlingo_pending_activation");
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("activateToken");
        cleanUrl.searchParams.delete("uid");
        window.history.replaceState({}, "", cleanUrl.toString());
      } catch {
        // ignore URL cleanup errors
      }
    };

    if (userProfile.accountActivated !== false) {
      clearPendingLink();
      return;
    }

    if (pendingActivationLink.uid && pendingActivationLink.uid !== authUser.uid) {
      setAuthRedirectError(
        "Tautan aktivasi ini ditujukan untuk akun Google yang berbeda. Masuklah menggunakan email Google yang sesuai."
      );
      clearPendingLink();
      return;
    }

    let cancelled = false;
    setActivatingAccount(true);
    setAuthRedirectError(null);

    void activateGoogleUserAccount(
      authUser.uid,
      pendingActivationLink.token,
      userProfile.activationToken
    )
      .then(() => {
        if (cancelled) return;
        clearPendingLink();
        setActivationSuccessNotice(
          "Akun Google Anda berhasil diaktivasi! Selamat belajar bersama Superlingo."
        );
        setActiveTab("dashboard");
      })
      .catch((err) => {
        if (cancelled) return;
        const { code, message } = extractFirebaseErrorDetails(err);
        console.error("[App] Account activation failed:", { code, message, error: err });
        clearPendingLink();
        setAuthRedirectError(message || "Tautan aktivasi tidak valid atau sudah kedaluwarsa.");
      })
      .finally(() => {
        if (!cancelled) {
          setActivatingAccount(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authUser, userProfile, pendingActivationLink]);

  const handleVerificationRefreshed = async () => {
    const current = auth.currentUser;
    if (!current) return;
    setEmailVerifiedFlag(Boolean(current.emailVerified));
    if (current.emailVerified) {
      if (unsubFirestoreRef.current) {
        unsubFirestoreRef.current();
        unsubFirestoreRef.current = null;
      }
      await setupVerifiedAccountSession(current, (fn) => {
        unsubFirestoreRef.current = fn;
      });
    }
  };

  const handleRefreshGoogleActivation = async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    if (unsubFirestoreRef.current) {
      unsubFirestoreRef.current();
      unsubFirestoreRef.current = null;
    }
    const freshProfile = await setupVerifiedAccountSession(current, (fn) => {
      unsubFirestoreRef.current = fn;
    });
    return Boolean(freshProfile && freshProfile.accountActivated !== false);
  };

  const handleResendGoogleActivation = async (): Promise<WelcomeEmailResult | null> => {
    const current = auth.currentUser;
    if (!current) return null;
    const { result } = await resendGoogleActivationEmail(current, userProfile?.fullName);
    setActivationEmailStatus(result);
    if (!result.sent && (result.error || result.message)) {
      setAuthRedirectError(result.error || result.message);
    }
    return result;
  };

  const isProfileActivationChecking = Boolean(
    authUser && emailVerifiedFlag && !userProfile && dashboardLoading && !dashboardError
  );
  const isPendingEmailVerification = Boolean(authUser && !emailVerifiedFlag);
  const isPendingGoogleActivation = Boolean(
    authUser && emailVerifiedFlag && userProfile && userProfile.accountActivated === false
  );
  const isActivationGateActive = Boolean(
    authUser &&
      (isPendingEmailVerification || isPendingGoogleActivation || isProfileActivationChecking)
  );
  const isVerifiedAuthenticated = Boolean(
    authUser &&
      emailVerifiedFlag &&
      !isPendingGoogleActivation &&
      !isProfileActivationChecking &&
      (userProfile ? userProfile.accountActivated !== false : !dashboardLoading)
  );
  const isRegistered = isVerifiedAuthenticated;
  const effectiveTrialUsed = isRegistered
    ? typeof userProfile?.trialUsed === "boolean"
      ? userProfile.trialUsed
      : trialUsed
    : true;
  const requiresRegistration = !isRegistered && !hasActivePass;
  const effectiveIsTrialAvailable = isRegistered && !effectiveTrialUsed && !hasActivePass;
  const effectiveIsPaywalled = isRegistered && effectiveTrialUsed && !hasActivePass;

  const handleMarkTrialUsed = useCallback(() => {
    markTrialUsed();
    if (authUser && emailVerifiedFlag) {
      void syncTrialUsedToFirestore(authUser.uid, true).catch((err) => {
        console.error("Trial status cloud sync warning:", err);
      });
    }
  }, [authUser, emailVerifiedFlag, markTrialUsed]);

  const pushProgressToCloud = useCallback(
    (overrides?: {
      language?: LanguageItem;
      nextLevel?: DifficultyLevel;
      nextCompleted?: string[];
      addedMinutes?: number;
      nextScore?: number;
      addedXp?: number;
    }) => {
      if (!authUser || !authUser.emailVerified) return;

      const targetLang = overrides?.language || activeLanguage;
      const targetLevel = overrides?.nextLevel || level;
      const baseCompleted = completedNodes[targetLang.code] || [];
      const nextCompleted = overrides?.nextCompleted ?? baseCompleted;
      const addedMins = overrides?.addedMinutes ?? 0;
      const langMins = (practiceMinutesByLang[targetLang.code] || 0) + addedMins;
      const totalMins = totalPracticeMinutes + addedMins;
      const nextScore = overrides?.nextScore ?? lastScore;
      const nextXp = xp + (overrides?.addedXp ?? 0);

      void syncUserProgressToFirestore({
        uid: authUser.uid,
        activeLanguage: targetLang,
        level: targetLevel,
        completedNodeIds: nextCompleted,
        totalPracticeMinutes: totalMins,
        languagePracticeMinutes: langMins,
        lastScore: nextScore,
        xp: nextXp,
        streak,
      }).catch((err) => {
        console.error("Progress cloud sync warning:", err);
      });
    },
    [
      authUser,
      activeLanguage,
      level,
      completedNodes,
      practiceMinutesByLang,
      totalPracticeMinutes,
      lastScore,
      xp,
      streak,
    ]
  );

  const handleDismissHeadsetTip = () => {
    setShowHeadsetTip(false);
    try {
      sessionStorage.setItem("superlingo_headset_tip_dismissed", "true");
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectTargetLanguage = (lang: LanguageItem) => {
    setSelectedLangCode(lang.code);
    setActiveTab("journey");
    setOpenedScheduleFromLangSwitch(true);
    setScheduleModalOpen(true);
    pushProgressToCloud({ language: lang });
  };

  const handleSelectLanguageFromDashboard = (langCode: string) => {
    const found = LANGUAGES.find((l) => l.code === langCode);
    if (!found) return;
    setSelectedLangCode(found.code);
    setActiveTab("journey");
    pushProgressToCloud({ language: found });
  };

  const handleChangeLevel = (nextLevel: DifficultyLevel) => {
    setLevel(nextLevel);
    pushProgressToCloud({ nextLevel });
  };

  useEffect(() => {
    if (!hasActivePass) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActivePass]);

  // Background discipline alarm checker (checks scheduled days/time + snooze)
  useEffect(() => {
    if (!activeSchedule.browserAlarmEnabled || activeSchedule.days.length === 0) {
      return;
    }

    const checkAlarm = () => {
      const current = new Date();
      if (snoozedUntil && current.getTime() >= snoozedUntil) {
        setSnoozedUntil(null);
        const pad = (n: number) => String(n).padStart(2, "0");
        const label = `${pad(current.getHours())}:${pad(current.getMinutes())}`;
        playStudyAlarmChime();
        sendStudyBrowserNotification(
          `Waktunya Belajar ${activeLanguage.name} ${activeLanguage.flag}`,
          "Pengingat tunda selesai — yuk mulai latihan singkat hari ini!"
        );
        setActiveReminderTime(label);
        return;
      }

      if (!activeSchedule.days.includes(current.getDay())) return;

      const [schedH, schedM] = activeSchedule.time.split(":").map(Number);
      if (Number.isNaN(schedH) || Number.isNaN(schedM)) return;

      const targetDate = new Date(current);
      targetDate.setHours(schedH, schedM, 0, 0);
      const triggerDate = new Date(
        targetDate.getTime() - activeSchedule.reminderMinutesBefore * 60 * 1000
      );

      const matchesHour =
        current.getHours() === triggerDate.getHours() &&
        current.getMinutes() === triggerDate.getMinutes();

      if (!matchesHour) return;

      const fireKey = `${activeLanguage.code}-${current.toDateString()}-${triggerDate.getHours()}:${triggerDate.getMinutes()}`;
      if (lastFiredKeyRef.current === fireKey) return;

      lastFiredKeyRef.current = fireKey;
      playStudyAlarmChime();
      sendStudyBrowserNotification(
        `Waktunya Belajar ${activeLanguage.name} ${activeLanguage.flag}`,
        activeSchedule.reminderMinutesBefore > 0
          ? `${activeSchedule.reminderMinutesBefore} menit lagi jadwal belajarmu pukul ${activeSchedule.time}.`
          : `Jadwal belajarmu pukul ${activeSchedule.time} dimulai sekarang!`
      );
      setActiveReminderTime(activeSchedule.time);
    };

    checkAlarm();
    const id = window.setInterval(checkAlarm, 15000);
    return () => window.clearInterval(id);
  }, [
    activeLanguage.code,
    activeLanguage.flag,
    activeLanguage.name,
    activeSchedule.browserAlarmEnabled,
    activeSchedule.days,
    activeSchedule.reminderMinutesBefore,
    activeSchedule.time,
    snoozedUntil,
  ]);

  const handleSelectJourneyNode = (node: JourneyNode) => {
    if (requiresRegistration) {
      setActiveTab("dashboard");
      return;
    }

    if (effectiveIsPaywalled && !completedForLanguage.includes(node.id)) {
      setCheckoutOpen(true);
      return;
    }

    if (node.kind === "chest") {
      addXpAndCompleteNode(node.id, node.xpReward, 1, 100);
      if (effectiveIsTrialAvailable && !hasActivePass) {
        handleMarkTrialUsed();
      }
      const nextCompleted = completedForLanguage.includes(node.id)
        ? completedForLanguage
        : [...completedForLanguage, node.id];
      pushProgressToCloud({
        nextCompleted,
        addedMinutes: 1,
        nextScore: 100,
        addedXp: node.xpReward,
      });
      return;
    }

    if (node.kind === "speak") {
      setTutorScenario({
        title: node.scenarioTitle,
        context: node.scenarioContext,
      });
      setActiveTab("speak");
      return;
    }

    setActiveLessonNode(node);
  };

  const handleLessonComplete = (
    nodeId: string,
    earnedXp: number,
    practiceMinutes = 3,
    score = 100
  ) => {
    addXpAndCompleteNode(nodeId, earnedXp, practiceMinutes, score);
    if (effectiveIsTrialAvailable && !hasActivePass) {
      handleMarkTrialUsed();
    }
    const nextCompleted = completedForLanguage.includes(nodeId)
      ? completedForLanguage
      : [...completedForLanguage, nodeId];
    pushProgressToCloud({
      nextCompleted,
      addedMinutes: practiceMinutes,
      nextScore: score,
      addedXp: earnedXp,
    });
    setActiveLessonNode(null);
  };

  const handleTutorXpAwarded = (earned: number) => {
    addXpAndCompleteNode(null, earned, 2, 95);
    pushProgressToCloud({
      addedMinutes: 2,
      nextScore: 95,
      addedXp: earned,
    });
  };

  const handleActivatePass = (pass: GalaxyPass) => {
    activatePass(pass);
    if (authUser && authUser.emailVerified) {
      void syncSubscriptionToFirestore({
        uid: authUser.uid,
        pass,
        activeLangCode: activeLanguage.code,
      }).catch((err) => {
        console.error("Subscription cloud sync warning:", err);
      });
    }
  };

  const navItems: { id: AppTab; label: string; icon: typeof Compass }[] = [
    { id: "journey", label: "Learn", icon: Compass },
    { id: "speak", label: "AI Tutor", icon: MessageCircle },
    { id: "leaderboard", label: "Ranks", icon: Trophy },
    { id: "languages", label: "Languages", icon: Globe },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  ];

  const firstName =
    userProfile?.fullName?.split(/\s+/)[0] ||
    authUser?.displayName?.split(/\s+/)[0] ||
    "Akun";

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8FBFF] text-slate-900 pb-20 lg:pb-8">
        {/* Top Status Bar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto h-full px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-4">
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("journey")}
                aria-label="Superlingo — Kembali ke Beranda"
                className="group flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
              >
                {!logoFailed ? (
                  <span className="w-12 h-12 sm:w-14 sm:h-14 overflow-hidden flex items-center justify-center rounded-xl shrink-0">
                    <img
                      src="/assets/aistudio/1796017701864_ec9fc373.jpg"
                      alt="Superlingo — AI Language Tutor"
                      onError={() => setLogoFailed(true)}
                      className="w-[108%] h-[108%] max-w-none object-contain shrink-0 mix-blend-multiply select-none transition-transform duration-200 group-hover:scale-[1.04]"
                    />
                  </span>
                ) : (
                  <span className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-sky-600 whitespace-nowrap">
                    Superlingo
                  </span>
                )}
              </button>
            </div>

            {/* Active Language + Streak + XP + Trial/Pass + Account + Add to Home Screen */}
            <div className="flex items-center gap-1 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setLanguageModalOpen(true)}
                className="h-9 sm:h-10 px-2 sm:px-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-1 text-sm font-bold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Change active language"
              >
                <span className="text-base sm:text-lg leading-none">{activeLanguage.flag}</span>
                <span className="hidden sm:inline">{activeLanguage.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <div
                className="h-9 sm:h-10 px-1.5 sm:px-2 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-600 tabular-nums whitespace-nowrap shrink-0"
                title="Daily Streak"
              >
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>{streak}</span>
              </div>

              <div
                className="h-9 sm:h-10 px-1.5 sm:px-2 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-sky-600 tabular-nums whitespace-nowrap shrink-0"
                title="Total XP"
              >
                <Zap className="w-4 h-4 fill-sky-500 text-sky-500" />
                <span>{xp} XP</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  requiresRegistration ? setActiveTab("dashboard") : setCheckoutOpen(true)
                }
                className={`h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-2xl text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-all cursor-pointer ${
                  hasActivePass
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                    : requiresRegistration
                      ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                      : effectiveIsTrialAvailable
                        ? "bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                        : "bg-sky-500 text-white border-b-2 border-sky-700 hover:bg-sky-600"
                }`}
              >
                {hasActivePass ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">Superlingo Pass</span>
                    <span className="md:hidden">Active</span>
                  </>
                ) : requiresRegistration ? (
                  <>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Daftar · Free Trial</span>
                    <span className="sm:hidden">Daftar</span>
                  </>
                ) : effectiveIsTrialAvailable ? (
                  <>
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">1 Free Trial</span>
                    <span className="sm:hidden">Trial</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Upgrade</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("dashboard")}
                aria-label={isVerifiedAuthenticated ? "Buka Dashboard Personal" : "Masuk atau Daftar Akun"}
                className={`h-9 sm:h-10 px-2.5 sm:px-3 rounded-2xl border text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-slate-900 text-white border-slate-900"
                    : isVerifiedAuthenticated
                      ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <UserIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isVerifiedAuthenticated ? firstName : "Masuk"}
                </span>
              </button>

              <PWAInstallButton variant="header" />
            </div>
          </div>
        </header>

        {/* Main 3-Column Desktop / Responsive Layout */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Navigation Rail (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-2 sticky top-22">
            <nav className="bg-white rounded-3xl border border-slate-200 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActivationGateActive
                  ? item.id === "dashboard"
                  : activeTab === item.id;
                const lockedByActivation = isActivationGateActive && item.id !== "dashboard";
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={lockedByActivation}
                    onClick={() => {
                      if (!isActivationGateActive) {
                        setActiveTab(item.id);
                      }
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap ${
                      lockedByActivation
                        ? "text-slate-300 cursor-not-allowed border border-transparent"
                        : active
                          ? "bg-sky-50 text-sky-700 border border-sky-200 cursor-pointer"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent cursor-pointer"
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Subscription Status Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              {hasActivePass && galaxyPass ? (
                <>
                  <div className="flex items-center gap-2 text-emerald-700 text-xs font-extrabold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{galaxyPass.planLabel || "Superlingo Pass"} Aktif</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {formatCountdown(galaxyPass.expiresAt, now)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Unlocked for {activeLanguage.flag} {activeLanguage.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    View Pass Details
                  </button>
                </>
              ) : requiresRegistration ? (
                <>
                  <p className="text-xs font-bold text-amber-700">
                    Registrasi Diperlukan
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Daftar Akun untuk Free Trial
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Buat dan verifikasi akun Superlingo terlebih dahulu untuk membuka 1x Free Trial belajar {activeLanguage.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    Daftar / Masuk Sekarang
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold text-sky-700">
                    {effectiveIsTrialAvailable ? "1x Free Trial Available" : "Free Trial Completed"}
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Superlingo Pass
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Unlimited {activeLanguage.name} native AI voice roleplay &amp; mistake coaching mulai{" "}
                    <span className="font-bold text-slate-900">Rp 150.000</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    {effectiveIsTrialAvailable ? "Lihat Paket Berlangganan" : "Berlangganan · Mulai Rp 150.000"}
                  </button>
                </>
              )}
            </div>

            {/* Study Schedule & Discipline Card (Desktop) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-sky-700">
                  <CalendarClock className="w-4 h-4 shrink-0" />
                  <span>Jadwal Belajar</span>
                </div>
                {activeSchedule.calendarSyncedAt && (
                  <span className="text-[11px] font-bold text-emerald-700">GCal Aktif</span>
                )}
              </div>
              <p className="text-sm font-extrabold text-slate-900">
                {hasSavedSchedule
                  ? `${formatStudyDaysSummary(activeSchedule.days)} · ${activeSchedule.time}`
                  : "Belum diatur"}
              </p>
              <p className="text-xs text-slate-500">
                {hasSavedSchedule
                  ? `Berikutnya: ${formatNextSessionLabel(activeSchedule)}`
                  : "Atur hari & jam efektif plus alarm pengingat."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpenedScheduleFromLangSwitch(false);
                  setScheduleModalOpen(true);
                }}
                className="w-full py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors cursor-pointer"
              >
                {hasSavedSchedule ? "Ubah Jadwal & Alarm" : "Atur Jadwal & Alarm"}
              </button>
            </div>

            <PWAInstallButton variant="sidebar" />
          </aside>

          {/* Center Interactive Stage */}
          <main className="lg:col-span-6 space-y-4 sm:space-y-6 min-w-0">
            <PWAInstallButton variant="banner" />
            {activeReminderTime && (
              <StudyReminderBanner
                language={activeLanguage}
                scheduledTime={activeReminderTime}
                onStartNow={() => {
                  setActiveReminderTime(null);
                  setActiveTab("journey");
                }}
                onSnooze={() => {
                  setActiveReminderTime(null);
                  setSnoozedUntil(Date.now() + 10 * 60 * 1000);
                }}
                onDismiss={() => setActiveReminderTime(null)}
              />
            )}

            {showHeadsetTip && activeTab !== "dashboard" && !isActivationGateActive && (
              <HeadsetTipCard
                language={activeLanguage}
                onDismiss={handleDismissHeadsetTip}
              />
            )}

            {activationSuccessNotice && isVerifiedAuthenticated && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm font-semibold text-emerald-900 flex items-center justify-between gap-3">
                <span>{activationSuccessNotice}</span>
                <button
                  type="button"
                  onClick={() => setActivationSuccessNotice(null)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer shrink-0"
                >
                  Tutup
                </button>
              </div>
            )}

            {isActivationGateActive ? (
              <ErrorBoundary
                onReset={() => {
                  setDashboardError(null);
                  void handleVerificationRefreshed();
                }}
              >
                {dashboardError ? (
                  (() => {
                    throw dashboardError;
                  })()
                ) : isProfileActivationChecking ? (
                  <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
                    <div className="w-10 h-10 rounded-full border-4 border-sky-200 border-t-sky-500 animate-spin mx-auto" />
                    <p className="text-sm font-bold text-slate-800">
                      Memverifikasi status aktivasi akun Anda...
                    </p>
                    <p className="text-xs text-slate-500">
                      Mohon tunggu sebentar, sedang menyiapkan pengiriman email aktivasi.
                    </p>
                  </section>
                ) : (
                  <AuthSection
                    pendingVerificationUser={isPendingEmailVerification ? authUser : null}
                    pendingGoogleActivationUser={isPendingGoogleActivation ? authUser : null}
                    activationEmailResult={activationEmailStatus}
                    activationEmailSentFlag={Boolean(userProfile?.activationEmailSent)}
                    activatingAccount={activatingAccount}
                    externalError={authRedirectError}
                    onClearExternalError={() => setAuthRedirectError(null)}
                    checkingRedirect={checkingRedirectAuth}
                    onVerificationRefreshed={handleVerificationRefreshed}
                    onRefreshGoogleActivation={handleRefreshGoogleActivation}
                    onResendGoogleActivation={handleResendGoogleActivation}
                    onAuthSuccess={() => setActiveTab("dashboard")}
                  />
                )}
              </ErrorBoundary>
            ) : (
              <>
                {activeTab === "journey" && (
                  <JourneyPath
                    language={activeLanguage}
                    level={level}
                    onChangeLevel={handleChangeLevel}
                    completedNodeIds={completedForLanguage}
                    isTrialAvailable={effectiveIsTrialAvailable}
                    isPaywalled={effectiveIsPaywalled}
                    requiresRegistration={requiresRegistration}
                    hasActivePass={hasActivePass}
                    onSelectNode={handleSelectJourneyNode}
                    onOpenPaywall={() => setCheckoutOpen(true)}
                    onRequireRegistration={() => setActiveTab("dashboard")}
                    onOpenLanguagePicker={() => setLanguageModalOpen(true)}
                    schedule={activeSchedule}
                    hasSavedSchedule={hasSavedSchedule}
                    onOpenSchedule={() => {
                      setOpenedScheduleFromLangSwitch(false);
                      setScheduleModalOpen(true);
                    }}
                  />
                )}

                {activeTab === "speak" && (
                  <TutorConversationView
                    language={activeLanguage}
                    level={level}
                    initialScenario={tutorScenario}
                    isTrialAvailable={effectiveIsTrialAvailable}
                    isPaywalled={effectiveIsPaywalled}
                    requiresRegistration={requiresRegistration}
                    hasActivePass={hasActivePass}
                    onConsumeTrial={handleMarkTrialUsed}
                    onAwardXp={handleTutorXpAwarded}
                    onOpenPaywall={() => setCheckoutOpen(true)}
                    onRequireRegistration={() => setActiveTab("dashboard")}
                  />
                )}

                {activeTab === "leaderboard" && (
                  <StreakAndLeaderboard
                    streak={streak}
                    xp={xp}
                    weekStreak={weekStreak}
                    language={activeLanguage}
                  />
                )}

                {activeTab === "languages" && (
                  <LanguagePicker
                    selectedCode={selectedLangCode}
                    isModal={false}
                    onSelect={handleSelectTargetLanguage}
                  />
                )}

                {activeTab === "dashboard" && (
                  <ErrorBoundary
                    onReset={() => {
                      setDashboardError(null);
                      void handleVerificationRefreshed();
                    }}
                  >
                    {dashboardError ? (
                      (() => {
                        throw dashboardError;
                      })()
                    ) : isVerifiedAuthenticated ? (
                      <PersonalDashboard
                        profile={userProfile}
                        languageProgressList={languageProgressList}
                        activeLanguage={activeLanguage}
                        loading={dashboardLoading}
                        onSelectLanguage={handleSelectLanguageFromDashboard}
                        onStartLearning={() => setActiveTab("journey")}
                        onOpenSubscription={() => setCheckoutOpen(true)}
                        onSignOut={logoutUserAccount}
                      />
                    ) : (
                      <AuthSection
                        pendingVerificationUser={null}
                        externalError={authRedirectError}
                        onClearExternalError={() => setAuthRedirectError(null)}
                        checkingRedirect={checkingRedirectAuth}
                        onVerificationRefreshed={handleVerificationRefreshed}
                        onAuthSuccess={() => setActiveTab("dashboard")}
                      />
                    )}
                  </ErrorBoundary>
                )}
              </>
            )}
          </main>

          {/* Right Rail: Daily Streak & Leaderboard (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-22">
            <StreakAndLeaderboard
              streak={streak}
              xp={xp}
              weekStreak={weekStreak}
              language={activeLanguage}
              compact
            />
          </aside>
        </div>

        {/* Mobile Bottom Tab Bar (Thumb Zone) */}
        {!isActivationGateActive && (
          <nav
            className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 grid grid-cols-5 items-center"
            aria-label="Primary mobile navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`h-full flex flex-col items-center justify-center gap-1 text-[10px] font-bold cursor-pointer ${
                    active ? "text-sky-600" : "text-slate-500"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Modals */}
        {languageModalOpen && (
          <LanguagePicker
            selectedCode={selectedLangCode}
            onSelect={handleSelectTargetLanguage}
            onClose={() => setLanguageModalOpen(false)}
            isModal
          />
        )}

        <StudyScheduleModal
          isOpen={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          language={activeLanguage}
          initialSchedule={activeSchedule}
          openedFromLanguageSwitch={openedScheduleFromLangSwitch}
          onSaveSchedule={saveStudySchedule}
        />

        {!requiresRegistration && activeLessonNode && activeLessonNode.kind.startsWith("basics-") && (
          <BasicFoundationModal
            node={activeLessonNode}
            language={activeLanguage}
            isTrialSession={effectiveIsTrialAvailable && !hasActivePass}
            onClose={() => setActiveLessonNode(null)}
            onComplete={handleLessonComplete}
          />
        )}

        {!requiresRegistration && activeLessonNode && !activeLessonNode.kind.startsWith("basics-") && (
          <LessonPracticeModal
            node={activeLessonNode}
            language={activeLanguage}
            level={level}
            isTrialSession={effectiveIsTrialAvailable && !hasActivePass}
            onClose={() => setActiveLessonNode(null)}
            onComplete={handleLessonComplete}
          />
        )}

        <CheckoutModal
          isOpen={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          language={activeLanguage}
          activePass={galaxyPass}
          hasActivePass={hasActivePass}
          onActivatePass={handleActivatePass}
        />

        <DemoControls
          currentState={demoModeState}
          onSelectState={setDemoState}
          onOpenPaywall={() => setCheckoutOpen(true)}
        />
      </div>
    </ErrorBoundary>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Crown,
  Flame,
  Globe,
  LayoutDashboard,
  Lock,
  MessageCircle,
  PlayCircle,
  Trophy,
  User as UserIcon,
  X,
  Zap,
} from "lucide-react";
import { AdminDashboardPage } from "./components/AdminDashboardPage";
import { AdminNotifTestPage } from "./components/AdminNotifTestPage";
import { AdvanceCertificateModal } from "./components/AdvanceCertificateSheet";
import { AffiliateBannerModal } from "./components/AffiliateBannerModal";
import { AffiliateDashboardView } from "./components/AffiliateDashboardView";
import { AppFooter } from "./components/AppFooter";
import { AuthSection } from "./components/AuthSection";
import { BasicFoundationModal } from "./components/BasicFoundationModal";
import {
  CheckoutModal,
  clearPendingMayarCheckout,
  formatCountdown,
  readPendingMayarCheckout,
} from "./components/CheckoutModal";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ExamPracticeView } from "./components/ExamPracticeView";
import { ExitConfirmModal } from "./components/ExitConfirmModal";
import { HeadsetTipCard } from "./components/HeadsetTipCard";
import { JourneyPath } from "./components/JourneyPath";
import { LanguagePicker } from "./components/LanguagePickerModal";
import { LessonPracticeModal } from "./components/LessonPracticeModal";
import { PaymentConfirmationPage } from "./components/PaymentConfirmationPage";
import { PaymentSuccessPage } from "./components/PaymentSuccessPage";
import { PersonalDashboard } from "./components/PersonalDashboard";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { HeaderInstallPopup } from "./components/HeaderInstallPopup";
import { SectionQuizModal } from "./components/SectionQuizModal";
import { StreakAndLeaderboard } from "./components/StreakAndLeaderboard";
import { StudyReminderBanner } from "./components/StudyReminderBanner";
import { StudyScheduleModal } from "./components/StudyScheduleModal";
import { SuperlingoClubView } from "./components/SuperlingoClubView";
import { SuperlingoFunGame } from "./components/SuperlingoFunGame";
import { TutorConversationView } from "./components/TutorConversationView";
import { VideoLessonsView } from "./components/VideoLessonsView";
import {
  UpgradePromoModal,
  consumeNewVisitorTrigger,
  isUpgradeBannerClosedInSession,
  markUpgradeBannerClosedInSession,
  type UpgradeBannerReason,
} from "./components/UpgradePromoModal";
import {
  Regular3MonthsBenefitModal,
  Regular3MonthsPromoBanner,
  hasRegular3mPromoBeenSeen,
  markRegular3mPromoSeen,
} from "./components/Regular3MonthsPromo";
import { getMayarPlan } from "../shared/mayar";
import { getJourneyUnitsForLevel, LANGUAGES } from "./data/languages";
import { useGalaxyState } from "./hooks/useGalaxyState";
import { auth } from "./lib/firebase";
import {
  BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
  checkFirestoreUserBlockedOrDeleted,
  completeGoogleRedirectSignIn,
  consumePendingGoogleRedirectIntent,
  ensureUserProfileDocument,
  extractFirebaseErrorDetails,
  logoutUserAccount,
  mapFirebaseAuthError,
  resetUserProfileForFreshTrialInFirestore,
  subscribeToUserAccount,
  syncRegisteredUserToBackend,
  syncSubscriptionToFirestore,
  syncTrialUsedToFirestore,
  syncUserProgressToFirestore,
  verifyMayarPaymentWithServer,
  waitForPendingAuthOperation,
} from "./services/userAccountService";
import { fetchClubSummary } from "./services/clubService";
import { syncExistingPushSubscriptionSilently } from "./services/notificationService";
import type {
  AppTab,
  ClubDeepLinkTarget,
  DifficultyLevel,
  GalaxyPass,
  JourneyNode,
  LanguageItem,
  LanguageProgressDoc,
  UserProfileDoc,
} from "./types";
import {
  activatePartnerAccount,
  fetchOwnAffiliateProfile,
  recordAffiliateClosing,
  syncPartnerToBackend,
  syncReferralAttributionToBackend,
} from "./services/affiliateService";
import type { AffiliateProfileDoc } from "./types/affiliate";
import { captureReferralFromUrl, readCapturedReferral } from "./utils/affiliateReferral";
import {
  ensureAdvanceCertificate,
  evaluateAdvanceCompletion,
  getSavedAdvanceCertificatesForOwner,
  type AdvanceCertificateRecord,
} from "./utils/advanceCertificate";
import {
  formatNextSessionLabel,
  formatStudyDaysSummary,
  playStudyAlarmChime,
  sendStudyBrowserNotification,
} from "./utils/alarm";
import {
  attemptSafeAppExit,
  ensureHistoryBaseAndSentinel,
  evaluateBackPress,
  getTopRegisteredOverlay,
  isSuperlingoGuardState,
  pushHistorySentinel,
  pushViewSnapshot,
  ROOT_VIEW_SNAPSHOT,
  subscribeBackOverlayRegistry,
  type AppSpecialRoute,
  type AppSubView,
  type AppViewSnapshot,
} from "./utils/backNavigation";
import { stopSpeaking } from "./utils/speech";

function isUpgradeOrPricingLocation(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
    const pageParam = (
      new URLSearchParams(window.location.search).get("page") || ""
    ).toLowerCase();
    return (
      normalizedPath === "/upgrade" ||
      normalizedPath === "/pricing" ||
      pageParam === "upgrade" ||
      pageParam === "pricing"
    );
  } catch {
    return false;
  }
}

function parseClubDeepLinkFromLocation(): ClubDeepLinkTarget | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const clubParam = (params.get("club") || "").trim().toLowerCase();
    if (clubParam === "dm") {
      const peerUid = (params.get("peerUid") || "").trim();
      const peerName = (params.get("peerName") || "Member").trim();
      const peerLang = (params.get("peerLang") || "en").trim();
      return {
        channelType: "dm",
        peerUid: peerUid || undefined,
        peerName,
        peerLangCode: peerLang,
        nonce: Date.now(),
      };
    }
    if (clubParam === "group") {
      return {
        channelType: "group",
        nonce: Date.now(),
      };
    }
  } catch {
    // ignore URL parse error
  }
  return null;
}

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
    passedSectionsForLanguage,
    sectionScoresForLanguage,
    practiceMinutesByLang,
    totalPracticeMinutes,
    activeLangPracticeMinutes,
    lastScore,
    activeSchedule,
    hasSavedSchedule,
    saveStudySchedule,
    markTrialUsed,
    addXpAndCompleteNode,
    recordSectionQuizPass,
    activatePass,
    clearPass,
    mergeCloudProgress,
    resetForFreshTrial,
  } = useGalaxyState();

  const [isPaymentSuccessRoute, setIsPaymentSuccessRoute] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const pageParam = (new URLSearchParams(window.location.search).get("page") || "").toLowerCase();
      return normalizedPath === "/payment-success" || pageParam === "payment-success";
    } catch {
      return false;
    }
  });

  const [isPaymentConfirmationRoute, setIsPaymentConfirmationRoute] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const pageParam = (new URLSearchParams(window.location.search).get("page") || "").toLowerCase();
      return normalizedPath === "/konfirmasi-pembayaran" || pageParam === "konfirmasi-pembayaran";
    } catch {
      return false;
    }
  });

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const pageParam = (new URLSearchParams(window.location.search).get("page") || "").toLowerCase();
      return normalizedPath === "/admin" || pageParam === "admin";
    } catch {
      return false;
    }
  });

  const [isAdminNotifTestRoute, setIsAdminNotifTestRoute] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const pageParam = (new URLSearchParams(window.location.search).get("page") || "").toLowerCase();
      return normalizedPath === "/admin/notif-test" || pageParam === "admin-notif-test";
    } catch {
      return false;
    }
  });

  const [adminAuth, setAdminAuth] = useState<{
    token: string | null;
    username: string;
  }>({ token: null, username: "" });

  const handleAdminAuthChange = useCallback(
    (token: string | null, username: string) => {
      setAdminAuth({ token, username });
    },
    []
  );

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    try {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      if (normalizedPath === "/dashboard") {
        return "dashboard";
      }
      const params = new URLSearchParams(window.location.search);
      const param = params.get("tab");
      const clubParam = params.get("club");
      if (clubParam === "group" || clubParam === "dm") {
        return "dashboard";
      }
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

  const historySeqRef = useRef<number>(1);
  const guardsAheadRef = useRef<number>(0);

  const navigateAppRoute = useCallback((path: string, tab: AppTab) => {
    setIsPaymentSuccessRoute(false);
    setIsPaymentConfirmationRoute(false);
    setIsAdminRoute(false);
    setIsAdminNotifTestRoute(false);
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      try {
        historySeqRef.current += 1;
        window.history.pushState(
          { __superlingoGuard: true, seq: historySeqRef.current },
          "",
          path
        );
        guardsAheadRef.current += 1;
      } catch {
        // ignore history API errors
      }
    }
  }, []);

  const openSpecialRoute = useCallback(
    (
      route: "payment-success" | "konfirmasi-pembayaran" | "admin" | "admin/notif-test",
      query?: string
    ) => {
      setIsPaymentSuccessRoute(route === "payment-success");
      setIsPaymentConfirmationRoute(route === "konfirmasi-pembayaran");
      setIsAdminRoute(route === "admin");
      setIsAdminNotifTestRoute(route === "admin/notif-test");
      if (typeof window !== "undefined") {
        try {
          const targetPath = `/${route}${query ? (query.startsWith("?") ? query : `?${query}`) : ""}`;
          historySeqRef.current += 1;
          window.history.pushState(
            { __superlingoGuard: true, seq: historySeqRef.current },
            "",
            targetPath
          );
          guardsAheadRef.current += 1;
        } catch {
          // ignore history API errors
        }
      }
    },
    []
  );

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [verifiedAuthUid, setVerifiedAuthUid] = useState<string | null>(null);
  const [blockedAccountNotice, setBlockedAccountNotice] = useState<{
    message: string;
    email?: string;
  } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [languageProgressList, setLanguageProgressList] = useState<LanguageProgressDoc[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<Error | null>(null);
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(null);
  const [checkingRedirectAuth, setCheckingRedirectAuth] = useState(true);
  const hydratedCloudUidRef = useRef<string | null>(null);
  const unsubFirestoreRef = useRef<(() => void) | null>(null);

  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [openedScheduleFromLangSwitch, setOpenedScheduleFromLangSwitch] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(() =>
    isUpgradeOrPricingLocation()
  );
  const [promoBannerState, setPromoBannerState] = useState<{
    isOpen: boolean;
    reason: UpgradeBannerReason;
  }>({
    isOpen: false,
    reason: "new_visitor",
  });
  const [regular3mBannerOpen, setRegular3mBannerOpen] = useState(false);
  const [regular3mBenefitOpen, setRegular3mBenefitOpen] = useState(false);

  useEffect(() => {
    if (
      hasActivePass ||
      isAdminRoute ||
      isAdminNotifTestRoute ||
      isPaymentSuccessRoute ||
      isPaymentConfirmationRoute ||
      checkoutOpen
    ) {
      return;
    }
    if (!hasRegular3mPromoBeenSeen()) {
      setRegular3mBannerOpen(true);
      return;
    }
    if (consumeNewVisitorTrigger()) {
      setPromoBannerState({ isOpen: true, reason: "new_visitor" });
    }
  }, [
    checkoutOpen,
    hasActivePass,
    isAdminNotifTestRoute,
    isAdminRoute,
    isPaymentConfirmationRoute,
    isPaymentSuccessRoute,
  ]);

  const handleCloseRegular3mBanner = useCallback(() => {
    markRegular3mPromoSeen();
    setRegular3mBannerOpen(false);
  }, []);

  const handleTakeRegular3mPromo = useCallback(() => {
    markRegular3mPromoSeen();
    setRegular3mBannerOpen(false);
    setRegular3mBenefitOpen(true);
  }, []);

  const handleClosePromoBanner = useCallback(() => {
    markUpgradeBannerClosedInSession(promoBannerState.reason);
    setPromoBannerState((prev) => ({ ...prev, isOpen: false }));
  }, [promoBannerState.reason]);

  const handleCloseCheckout = useCallback(() => {
    setCheckoutOpen(false);
    if (typeof window !== "undefined" && isUpgradeOrPricingLocation()) {
      try {
        window.history.replaceState(
          window.history.state || {
            __superlingoGuard: true,
            seq: historySeqRef.current,
          },
          "",
          "/"
        );
      } catch {
        // ignore history API errors
      }
    }
  }, []);

  const handleUpgradeBannerClick = useCallback(() => {
    markUpgradeBannerClosedInSession(promoBannerState.reason);
    setPromoBannerState((prev) => ({ ...prev, isOpen: false }));
    if (typeof window !== "undefined") {
      try {
        historySeqRef.current += 1;
        window.history.pushState(
          { __superlingoGuard: true, seq: historySeqRef.current },
          "",
          "/upgrade"
        );
        guardsAheadRef.current += 1;
      } catch {
        // ignore history API errors
      }
    }
    setCheckoutOpen(true);
  }, [promoBannerState.reason]);

  const handleTutorTrialExhausted = useCallback(() => {
    if (
      hasActivePass ||
      checkoutOpen ||
      isUpgradeBannerClosedInSession("trial_exhausted")
    ) {
      return;
    }
    setPromoBannerState({ isOpen: true, reason: "trial_exhausted" });
  }, [checkoutOpen, hasActivePass]);
  const [activeLessonNode, setActiveLessonNode] = useState<JourneyNode | null>(null);
  const [funGameOpen, setFunGameOpen] = useState(false);
  const [clubDeepLink, setClubDeepLink] = useState<ClubDeepLinkTarget | null>(() =>
    parseClubDeepLinkFromLocation()
  );
  const [clubViewOpen, setClubViewOpen] = useState<boolean>(() => {
    const dl = parseClubDeepLinkFromLocation();
    if (!dl) return false;
    return level !== "kids" || dl.channelType === "dm";
  });
  const [clubPremiumRuleOpen, setClubPremiumRuleOpen] = useState(false);
  const [kidsClubNoticeOpen, setKidsClubNoticeOpen] = useState<boolean>(() => {
    const dl = parseClubDeepLinkFromLocation();
    return Boolean(dl && dl.channelType === "group" && level === "kids");
  });
  const [videoLessonsViewOpen, setVideoLessonsViewOpen] = useState(false);
  const [examViewOpen, setExamViewOpen] = useState(false);
  const [affiliateProfile, setAffiliateProfile] = useState<AffiliateProfileDoc | null>(null);
  const [affiliateBannerOpen, setAffiliateBannerOpen] = useState(false);
  const [affiliateViewOpen, setAffiliateViewOpen] = useState(false);
  const [dashboardRetryNonce, setDashboardRetryNonce] = useState(0);
  const [clubOnlineCount, setClubOnlineCount] = useState<number | null>(null);
  const [clubSummaryLoading, setClubSummaryLoading] = useState(false);
  const [activeSectionQuiz, setActiveSectionQuiz] = useState<number | null>(null);
  const [repeatNoticeSection, setRepeatNoticeSection] = useState<number | null>(null);
  const [certificateModalRecord, setCertificateModalRecord] =
    useState<AdvanceCertificateRecord | null>(null);
  const [certificateRevision, setCertificateRevision] = useState(0);

  const certOwnerKey =
    authUser?.uid || userProfile?.email || authUser?.email || "guest";
  const certRecipientName =
    userProfile?.fullName ||
    authUser?.displayName ||
    authUser?.email?.split("@")[0] ||
    "Peserta Superlingo";

  const advanceProgress = useMemo(() => {
    try {
      return evaluateAdvanceCompletion(
        completedForLanguage,
        level === "advanced" ? passedSectionsForLanguage : []
      );
    } catch {
      return null;
    }
  }, [completedForLanguage, level, passedSectionsForLanguage]);

  const activeAdvanceCertificate = useMemo(() => {
    try {
      void certificateRevision;
      return ensureAdvanceCertificate({
        ownerKey: certOwnerKey,
        recipientName: certRecipientName,
        language: activeLanguage,
        completedNodeIds: completedForLanguage,
        passedAdvancedSectionNumbers:
          level === "advanced" ? passedSectionsForLanguage : undefined,
      });
    } catch {
      return null;
    }
  }, [
    activeLanguage,
    certOwnerKey,
    certRecipientName,
    certificateRevision,
    completedForLanguage,
    level,
    passedSectionsForLanguage,
  ]);

  const earnedAdvanceCertificates = useMemo(() => {
    try {
      void certificateRevision;
      void activeAdvanceCertificate;
      return getSavedAdvanceCertificatesForOwner(certOwnerKey);
    } catch {
      return [];
    }
  }, [activeAdvanceCertificate, certOwnerKey, certificateRevision]);

  const checkAndAutoOpenAdvanceCert = useCallback(
    (nextCompleted: string[], nextPassedSections?: number[]) => {
      try {
        const hadBefore = Boolean(
          activeAdvanceCertificate &&
            activeAdvanceCertificate.languageCode === activeLanguage.code
        );
        const generated = ensureAdvanceCertificate({
          ownerKey: certOwnerKey,
          recipientName: certRecipientName,
          language: activeLanguage,
          completedNodeIds: nextCompleted,
          passedAdvancedSectionNumbers: nextPassedSections,
        });
        if (generated) {
          setCertificateRevision((v) => v + 1);
          if (!hadBefore) {
            setCertificateModalRecord(generated);
          }
        }
      } catch {
        // keep completion flow crash-free
      }
    },
    [activeAdvanceCertificate, activeLanguage, certOwnerKey, certRecipientName]
  );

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
  const [mayarActivationNotice, setMayarActivationNotice] = useState<string | null>(null);
  const autoVerifyInFlightRef = useRef(false);
  const lastAutoVerifyAtRef = useRef(0);
  const lastBackendSyncAtRef = useRef(0);
  const backendSyncInFlightRef = useRef(false);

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
        await waitForPendingAuthOperation();
        if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
          setDashboardLoading(false);
          return null;
        }

        const snap = latestStateRef.current;
        const redirectIntent = consumePendingGoogleRedirectIntent();
        let wasReRegistered = false;
        let wasBlocked = false;
        let wasFamilyRevoked = false;

        let syncSucceeded = false;

        const syncUserStatusFromBackend = async () => {
          if (backendSyncInFlightRef.current) return;
          backendSyncInFlightRef.current = true;
          lastBackendSyncAtRef.current = Date.now();
          try {
            let [synced, fsStatus] = await Promise.all([
              syncRegisteredUserToBackend(
                user,
                user.displayName || undefined,
                { intent: redirectIntent || "session" }
              ),
              checkFirestoreUserBlockedOrDeleted(user.uid),
            ]);
            if (
              !synced.ok &&
              !synced.blocked &&
              !synced.deleted &&
              !fsStatus.blocked &&
              !fsStatus.deleted &&
              synced.httpStatus !== 401 &&
              synced.httpStatus !== 403
            ) {
              await new Promise((r) => setTimeout(r, 800));
              [synced, fsStatus] = await Promise.all([
                syncRegisteredUserToBackend(
                  user,
                  user.displayName || undefined,
                  { intent: redirectIntent || "session" }
                ),
                checkFirestoreUserBlockedOrDeleted(user.uid),
              ]);
            }
            if (synced.blocked || synced.deleted || fsStatus.blocked || fsStatus.deleted) {
              wasBlocked = true;
              setVerifiedAuthUid(null);
              setAuthUser(null);
              setUserProfile(null);
              setLanguageProgressList([]);
              setAffiliateProfile(null);
              setAffiliateBannerOpen(false);
              setAffiliateViewOpen(false);
              setClubViewOpen(false);
              setVideoLessonsViewOpen(false);
              setBlockedAccountNotice({
                message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
                email: user.email || undefined,
              });
              setAuthRedirectError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
              setActiveTab("dashboard");
              await logoutUserAccount().catch(() => null);
              return;
            }
            if (!synced.ok) {
              if (synced.httpStatus === 401 || synced.httpStatus === 403) {
                wasBlocked = true;
                setVerifiedAuthUid(null);
                setAuthUser(null);
                setUserProfile(null);
                setLanguageProgressList([]);
                await logoutUserAccount().catch(() => null);
              }
              return;
            }
            syncSucceeded = true;
            setVerifiedAuthUid(user.uid);
            setBlockedAccountNotice(null);
            if (synced.action === "re_registered") {
              wasReRegistered = true;
              resetForFreshTrial();
              clearPendingMayarCheckout();
              setMayarActivationNotice(null);
              latestStateRef.current = {
                ...latestStateRef.current,
                galaxyPass: null,
                xp: 120,
                streak: 4,
                completedForLanguage: [],
                totalPracticeMinutes: 0,
                activeLangPracticeMinutes: 0,
                lastScore: 0,
              };
              await resetUserProfileForFreshTrialInFirestore({
                user,
                fullName: user.displayName || undefined,
              }).catch(() => null);
            }
            const backendUser = synced.user;
            if (
              synced.ok &&
              backendUser?.isPremiumActive &&
              (backendUser.expiresAtMs === null || backendUser.expiresAtMs > Date.now())
            ) {
              const resolvedExpiresAt =
                backendUser.expiresAtMs ??
                Date.now() + Math.max(1, backendUser.remainingDays || 30) * 24 * 60 * 60 * 1000;
              const currentPass = latestStateRef.current.galaxyPass;
              const wasAlreadyActive = Boolean(
                currentPass && currentPass.active && currentPass.expiresAt > Date.now()
              );
              const needsUpdate =
                !wasAlreadyActive ||
                (currentPass?.expiresAt ?? 0) < resolvedExpiresAt ||
                currentPass?.familyRole !== backendUser.familyRole ||
                currentPass?.planId !== backendUser.planId ||
                currentPass?.planLabel !== backendUser.planLabel;

              if (needsUpdate) {
                const activatedPass: GalaxyPass = {
                  active: true,
                  languageCode: latestStateRef.current.activeLanguage.code,
                  languageName: latestStateRef.current.activeLanguage.name,
                  activatedAt: Date.now(),
                  expiresAt: resolvedExpiresAt,
                  orderRef: `ADM-${backendUser.remainingDays || 30}D`,
                  paymentMethod: "Mayar / Admin",
                  customerEmail: backendUser.email,
                  planId: backendUser.planId,
                  planLabel: backendUser.planLabel || "Superlingo PREMIUM",
                  durationDays: backendUser.remainingDays || 30,
                  familyRole: backendUser.familyRole,
                  familyMasterEmail: backendUser.familyMasterEmail,
                };
                activatePass(activatedPass);
                if (!wasAlreadyActive) {
                  setMayarActivationNotice(
                    `Status akun PREMIUM Anda sudah aktif (${activatedPass.planLabel})!`
                  );
                }
                setUserProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        subscriptionTier: "Premium",
                        subscriptionPlanLabel: (
                          activatedPass.planLabel || "Superlingo PREMIUM"
                        ).slice(0, 80),
                        subscriptionExpiresAt: Math.max(0, Math.round(resolvedExpiresAt)),
                        accountStatus: "active_paid",
                        subscriptionStatus: "active",
                        paymentProvider: "mayar",
                        paymentStatus: "paid",
                        mayarOrderRef: activatedPass.orderRef,
                        trialUsed: true,
                      }
                    : prev
                );
                void syncSubscriptionToFirestore({
                  uid: user.uid,
                  pass: activatedPass,
                  activeLangCode: latestStateRef.current.activeLanguage.code,
                })
                  .then(() => syncTrialUsedToFirestore(user.uid, true, true))
                  .then(() =>
                    recordAffiliateClosing({
                      buyerUid: user.uid,
                      buyerName: user.displayName,
                      buyerEmail: user.email,
                      planId: activatedPass.planId,
                      durationDays: activatedPass.durationDays,
                      orderRef: activatedPass.orderRef,
                      markApproved: true,
                    })
                  )
                  .catch((syncErr) => {
                    console.error("Backend premium sync warning:", syncErr);
                  });
              }
            } else if (synced.ok && backendUser && !backendUser.isPremiumActive) {
              const currentPass = latestStateRef.current.galaxyPass;
              const isRevokedFamilyPass = Boolean(
                currentPass &&
                  (currentPass.familyRole === "family_member" ||
                    (currentPass.planLabel || "").toLowerCase().includes("family member"))
              );
              if (isRevokedFamilyPass) {
                wasFamilyRevoked = true;
                clearPass();
                latestStateRef.current = {
                  ...latestStateRef.current,
                  galaxyPass: null,
                };
                setMayarActivationNotice(null);
                setUserProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        subscriptionTier: "Free",
                        subscriptionPlanLabel: "Free Plan",
                        subscriptionExpiresAt: 0,
                        accountStatus: "expired",
                        subscriptionStatus: "expired",
                        paymentProvider: "none",
                        paymentStatus: "expired",
                      }
                    : prev
                );
                void syncSubscriptionToFirestore({
                  uid: user.uid,
                  pass: null,
                  activeLangCode: latestStateRef.current.activeLanguage.code,
                }).catch(() => null);
              }
            }
          } finally {
            backendSyncInFlightRef.current = false;
          }
        };

        await syncUserStatusFromBackend();
        if (wasBlocked || !syncSucceeded || !auth.currentUser || auth.currentUser.uid !== user.uid) {
          setDashboardLoading(false);
          return null;
        }

        const capturedRef = readCapturedReferral();
        if (capturedRef) {
          void syncReferralAttributionToBackend({
            partnerCode: capturedRef,
            buyerName: user.displayName,
          });
        }
        void fetchOwnAffiliateProfile(user.uid)
          .then((aff) => {
            if (auth.currentUser?.uid === user.uid) setAffiliateProfile(aff);
            if (aff) {
              void syncPartnerToBackend({
                partnerCode: aff.partnerCode,
                displayName: aff.displayName,
              });
            }
          })
          .catch(() => {
            setAffiliateProfile(null);
          });

        const { profile: ensuredProfile } = await ensureUserProfileDocument({
          user,
          activeLanguage: snap.activeLanguage,
          level: wasReRegistered ? "beginner" : snap.level,
          xp: wasReRegistered ? 120 : snap.xp,
          streak: wasReRegistered ? 4 : snap.streak,
          completedNodeIds: wasReRegistered ? [] : snap.completedForLanguage,
          galaxyPass:
            wasReRegistered || wasFamilyRevoked ? null : latestStateRef.current.galaxyPass,
          totalPracticeMinutes: wasReRegistered ? 0 : snap.totalPracticeMinutes,
          lastScore: wasReRegistered ? 0 : snap.lastScore,
        });

        if (ensuredProfile) {
          setUserProfile(ensuredProfile);
          if (
            !wasReRegistered &&
            !wasFamilyRevoked &&
            (ensuredProfile.subscriptionTier === "Premium" || ensuredProfile.paymentStatus === "paid")
          ) {
            void syncRegisteredUserToBackend(user, ensuredProfile.fullName || user.displayName || undefined);
          }
        }

        const unsub = subscribeToUserAccount(
          user.uid,
          (profile) => {
            if (profile) {
              const currentPass = latestStateRef.current.galaxyPass;
              const hasValidLocalPass = Boolean(
                !wasReRegistered &&
                  currentPass &&
                  currentPass.active &&
                  currentPass.expiresAt > Date.now()
              );
              const mergedProfile: UserProfileDoc =
                hasValidLocalPass &&
                currentPass &&
                (profile.subscriptionTier === "Free" ||
                  profile.paymentStatus !== "paid" ||
                  (profile.subscriptionExpiresAt || 0) < currentPass.expiresAt)
                  ? {
                      ...profile,
                      subscriptionTier: "Premium",
                      subscriptionPlanLabel: (
                        currentPass.planLabel || "Superlingo PREMIUM"
                      ).slice(0, 80),
                      subscriptionExpiresAt: Math.max(0, Math.round(currentPass.expiresAt)),
                      accountStatus: "active_paid",
                      subscriptionStatus: "active",
                      paymentProvider: "mayar",
                      paymentStatus: "paid",
                      mayarOrderRef: (currentPass.orderRef || profile.mayarOrderRef || "").slice(
                        0,
                        100
                      ),
                      trialUsed: true,
                    }
                  : profile;

              setUserProfile(mergedProfile);
              mergeCloudProgress({
                trialUsed:
                  typeof mergedProfile.trialUsed === "boolean"
                    ? mergedProfile.trialUsed
                    : undefined,
                xp: typeof mergedProfile.xp === "number" ? mergedProfile.xp : undefined,
                streak: typeof mergedProfile.streak === "number" ? mergedProfile.streak : undefined,
              });
              if (
                !wasReRegistered &&
                profile.paymentStatus === "paid" &&
                typeof profile.subscriptionExpiresAt === "number" &&
                profile.subscriptionExpiresAt > Date.now()
              ) {
                if (
                  !currentPass ||
                  !currentPass.active ||
                  currentPass.expiresAt < profile.subscriptionExpiresAt
                ) {
                  activatePass({
                    active: true,
                    languageCode: profile.activeLanguageCode || latestStateRef.current.activeLanguage.code,
                    languageName: profile.activeLanguageName || latestStateRef.current.activeLanguage.name,
                    activatedAt: Date.now(),
                    expiresAt: profile.subscriptionExpiresAt,
                    orderRef: profile.mayarOrderRef || "MAYAR",
                    paymentMethod: "Mayar",
                    customerEmail: profile.email?.trim().toLowerCase() || undefined,
                    planLabel: profile.subscriptionPlanLabel || "Superlingo PREMIUM",
                  });
                }
              }
              if (wasReRegistered && profile.paymentStatus !== "paid") {
                wasReRegistered = false;
              }
            } else {
              setUserProfile(null);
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
    [activatePass, mergeCloudProgress, resetForFreshTrial]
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
      if (user) {
        setVerifiedAuthUid((prev) => (prev === user.uid ? prev : null));
        const currentPassEmail = latestStateRef.current.galaxyPass?.customerEmail
          ?.trim()
          .toLowerCase();
        if (
          currentPassEmail &&
          user.email &&
          currentPassEmail !== user.email.trim().toLowerCase()
        ) {
          clearPass();
        }
        void setupVerifiedAccountSession(user, (fn) => {
          if (active) {
            unsubFirestoreRef.current = fn;
          } else {
            fn();
          }
        });
      } else {
        setVerifiedAuthUid(null);
        hydratedCloudUidRef.current = null;
        setUserProfile(null);
        setLanguageProgressList([]);
        setAffiliateProfile(null);
        setAffiliateBannerOpen(false);
        setAffiliateViewOpen(false);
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
  }, [clearPass, setupVerifiedAccountSession]);

  useEffect(() => {
    try {
      const captured = captureReferralFromUrl();
      if (captured && auth.currentUser) {
        void syncReferralAttributionToBackend({
          partnerCode: captured,
          buyerName: auth.currentUser.displayName,
        });
      }
    } catch {
      // ignore referral URL capture error
    }
  }, []);

  const handleRefreshAccountSession = async () => {
    const current = auth.currentUser;
    if (!current) return;
    if (unsubFirestoreRef.current) {
      unsubFirestoreRef.current();
      unsubFirestoreRef.current = null;
    }
    await setupVerifiedAccountSession(current, (fn) => {
      unsubFirestoreRef.current = fn;
    });
  };

  const handleSignOut = useCallback(async () => {
    clearPass();
    clearPendingMayarCheckout();
    setMayarActivationNotice(null);
    setAffiliateProfile(null);
    setAffiliateBannerOpen(false);
    setAffiliateViewOpen(false);
    await logoutUserAccount();
  }, [clearPass]);

  const isVerifiedAuthenticated = Boolean(authUser && verifiedAuthUid === authUser.uid);
  const isVerifyingAccountAccess = Boolean(authUser && verifiedAuthUid !== authUser.uid);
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
    if (authUser) {
      void syncTrialUsedToFirestore(authUser.uid, true, hasActivePass).catch((err) => {
        console.error("Trial status cloud sync warning:", err);
      });
    }
  }, [authUser, hasActivePass, markTrialUsed]);

  const pushProgressToCloud = useCallback(
    (overrides?: {
      language?: LanguageItem;
      nextLevel?: DifficultyLevel;
      nextCompleted?: string[];
      addedMinutes?: number;
      nextScore?: number;
      addedXp?: number;
    }) => {
      if (!authUser) return;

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

  const activeJourneyUnits = useMemo(
    () => getJourneyUnitsForLevel(level),
    [level]
  );

  const maybeOpenSectionTransitionQuiz = useCallback(
    (completedNodeId: string, updatedCompleted: string[]) => {
      if (!hasActivePass) return;
      const unitIndex = activeJourneyUnits.findIndex((u) =>
        u.nodes.some((n) => n.id === completedNodeId)
      );
      if (unitIndex < 0) return;
      const sectionNumber = unitIndex + 1;
      if (passedSectionsForLanguage.includes(sectionNumber)) return;

      const isCjk =
        activeLanguage.code === "ja" ||
        activeLanguage.code === "zh" ||
        activeLanguage.code === "ko";
      const visibleCheckNodes = activeJourneyUnits[unitIndex].nodes.filter(
        (n) => (n.kind !== "basics-kanji" || isCjk) && n.kind !== "speak"
      );
      const lastNodeId = visibleCheckNodes[visibleCheckNodes.length - 1]?.id;
      const allCompleted = visibleCheckNodes.every((n) =>
        updatedCompleted.includes(n.id)
      );

      if (completedNodeId === lastNodeId || allCompleted) {
        setActiveSectionQuiz(sectionNumber);
      }
    },
    [activeJourneyUnits, activeLanguage.code, hasActivePass, passedSectionsForLanguage]
  );

  const handleSelectJourneyNode = (node: JourneyNode) => {
    if (requiresRegistration) {
      setActiveTab("dashboard");
      return;
    }

    if (effectiveIsPaywalled && !completedForLanguage.includes(node.id)) {
      setCheckoutOpen(true);
      return;
    }

    if (hasActivePass) {
      const unitIndex = activeJourneyUnits.findIndex((u) =>
        u.nodes.some((n) => n.id === node.id)
      );
      if (unitIndex > 0 && !passedSectionsForLanguage.includes(unitIndex)) {
        setActiveSectionQuiz(unitIndex);
        return;
      }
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
      maybeOpenSectionTransitionQuiz(node.id, nextCompleted);
      if (level === "advanced") {
        checkAndAutoOpenAdvanceCert(nextCompleted, passedSectionsForLanguage);
      }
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
    maybeOpenSectionTransitionQuiz(nodeId, nextCompleted);
    if (level === "advanced") {
      checkAndAutoOpenAdvanceCert(nextCompleted, passedSectionsForLanguage);
    }
  };

  const handleTutorXpAwarded = (earned: number) => {
    addXpAndCompleteNode(null, earned, 2, 95);
    pushProgressToCloud({
      addedMinutes: 2,
      nextScore: 95,
      addedXp: earned,
    });
  };

  const handleFunGameXpAwarded = useCallback(
    (earned: number, practiceMinutes = 2, accuracyScore = 95) => {
      addXpAndCompleteNode(null, earned, practiceMinutes, accuracyScore);
      pushProgressToCloud({
        addedMinutes: practiceMinutes,
        nextScore: accuracyScore,
        addedXp: earned,
      });
    },
    [addXpAndCompleteNode, pushProgressToCloud]
  );

  const handleVideoLessonXpAwarded = useCallback(
    (_videoId: string, earnedXp: number) => {
      try {
        const safeXp = Math.max(0, Math.round(earnedXp));
        if (safeXp <= 0) return;
        addXpAndCompleteNode(null, safeXp, 1, 100);
        pushProgressToCloud({
          addedMinutes: 1,
          nextScore: 100,
          addedXp: safeXp,
        });
      } catch {
        // ignore video XP sync errors safely
      }
    },
    [addXpAndCompleteNode, pushProgressToCloud]
  );

  const handleExamXpAwarded = useCallback(
    (_sessionKey: string, earnedXp: number) => {
      try {
        const safeXp = Math.max(0, Math.round(earnedXp));
        if (safeXp <= 0) return;
        addXpAndCompleteNode(null, safeXp, 2, 100);
        pushProgressToCloud({
          addedMinutes: 2,
          nextScore: 100,
          addedXp: safeXp,
        });
      } catch {
        // ignore exam XP sync errors safely
      }
    },
    [addXpAndCompleteNode, pushProgressToCloud]
  );

  const handleActivatePass = useCallback(
    (
      pass: GalaxyPass,
      mayarMeta?: { mayarTransactionId?: string; mayarCustomerId?: string }
    ) => {
      const normalizedPass: GalaxyPass = {
        ...pass,
        customerEmail:
          pass.customerEmail ||
          authUser?.email?.trim().toLowerCase() ||
          undefined,
      };
      activatePass(normalizedPass);
      setMayarActivationNotice(
        `Status akun PREMIUM berhasil diaktifkan (${normalizedPass.planLabel || "Superlingo PREMIUM"} · ${normalizedPass.orderRef})!`
      );
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              subscriptionTier: "Premium",
              subscriptionPlanLabel: (
                normalizedPass.planLabel || "Superlingo PREMIUM"
              ).slice(0, 80),
              subscriptionExpiresAt: Math.max(0, Math.round(normalizedPass.expiresAt)),
              accountStatus: "active_paid",
              subscriptionStatus: "active",
              paymentProvider: "mayar",
              paymentStatus: "paid",
              mayarOrderRef: (normalizedPass.orderRef || "").slice(0, 100),
              mayarTransactionId: (
                mayarMeta?.mayarTransactionId ||
                prev.mayarTransactionId ||
                ""
              ).slice(0, 128),
              mayarCustomerId: (
                mayarMeta?.mayarCustomerId ||
                prev.mayarCustomerId ||
                ""
              ).slice(0, 128),
              trialUsed: true,
            }
          : prev
      );

      if (authUser) {
        void syncSubscriptionToFirestore({
          uid: authUser.uid,
          pass: normalizedPass,
          activeLangCode: normalizedPass.languageCode || activeLanguage.code,
          mayarTransactionId: mayarMeta?.mayarTransactionId,
          mayarCustomerId: mayarMeta?.mayarCustomerId,
        })
          .then(() => syncTrialUsedToFirestore(authUser.uid, true, true))
          .then(() =>
            recordAffiliateClosing({
              buyerUid: authUser.uid,
              buyerName: authUser.displayName,
              buyerEmail: authUser.email,
              planId: normalizedPass.planId,
              durationDays: normalizedPass.durationDays,
              orderRef: normalizedPass.orderRef,
              markApproved: true,
            })
          )
          .catch((err) => {
            console.error("Subscription cloud sync warning:", err);
          });
      }
    },
    [activatePass, activeLanguage.code, authUser]
  );

  const verifyPaymentForCurrentSession = useCallback(
    async (options: { manual?: boolean; fromFocusOrVisibility?: boolean } = {}) => {
      if (autoVerifyInFlightRef.current) return;
      if (hasActivePass && !options.manual) return;

      const urlParams = new URLSearchParams(window.location.search);
      const paymentParam = (urlParams.get("payment") || "").toLowerCase();
      const mayarStatusParam = (
        urlParams.get("mayar_status") ||
        urlParams.get("payment_status") ||
        urlParams.get("status") ||
        ""
      ).toLowerCase();
      const txIdParam =
        urlParams.get("transaction_id") ||
        urlParams.get("tx_id") ||
        urlParams.get("invoice_id") ||
        urlParams.get("payment_id") ||
        urlParams.get("id") ||
        undefined;
      const refParam =
        urlParams.get("ref") ||
        urlParams.get("order_ref") ||
        urlParams.get("order_id") ||
        undefined;
      const emailParam =
        (urlParams.get("email") || urlParams.get("customer_email") || "").trim().toLowerCase() ||
        undefined;
      const planParam = urlParams.get("plan") || urlParams.get("plan_id") || undefined;
      const isMayarReturn =
        paymentParam.includes("mayar") ||
        paymentParam === "success" ||
        mayarStatusParam === "paid" ||
        mayarStatusParam === "success" ||
        mayarStatusParam === "settled" ||
        Boolean(txIdParam) ||
        Boolean(refParam);

      const pending = readPendingMayarCheckout();
      const targetEmail =
        authUser?.email?.trim().toLowerCase() ||
        emailParam ||
        pending?.email?.trim().toLowerCase() ||
        "";

      if (!targetEmail && !txIdParam) {
        return;
      }

      const nowMs = Date.now();
      if (options.fromFocusOrVisibility && nowMs - lastAutoVerifyAtRef.current < 4000) {
        return;
      }

      autoVerifyInFlightRef.current = true;
      lastAutoVerifyAtRef.current = nowMs;

      const targetPlanId = planParam
        ? getMayarPlan(planParam).id
        : pending?.planId;
      const targetLangCode = pending?.languageCode || activeLanguage.code;
      const targetLangName = pending?.languageName || activeLanguage.name;
      const targetOrderRef = refParam || pending?.orderRef;
      const targetStartedAt = pending?.startedAt;

      try {
        console.info("[Mayar Verify] Checking payment status:", {
          email: targetEmail || null,
          transactionId: txIdParam || null,
          isMayarReturn,
          hasPending: Boolean(pending),
          manual: Boolean(options.manual),
        });

        const result = await verifyMayarPaymentWithServer({
          planId: targetPlanId,
          languageCode: targetLangCode,
          languageName: targetLangName,
          orderRef: targetOrderRef,
          startedAt: targetStartedAt,
          transactionId: txIdParam,
          email: targetEmail || undefined,
          timeoutMs: 8000,
        });

        if (result.status === "paid") {
          clearPendingMayarCheckout();
          const activatedPlan = getMayarPlan(result.planId || targetPlanId || "30_days");
          const nextExpiresAt =
            result.expiresAt ||
            Date.now() + activatedPlan.durationDays * 24 * 60 * 60 * 1000;
          const currentPass = latestStateRef.current.galaxyPass;
          const resolvedFamilyRole =
            result.familyRole ||
            (activatedPlan.id === "family_30_days" ? "family_master" : undefined);
          const shouldApplyPass =
            !currentPass ||
            !currentPass.active ||
            nextExpiresAt > currentPass.expiresAt ||
            currentPass.familyRole !== resolvedFamilyRole ||
            currentPass.planId !== activatedPlan.id ||
            options.manual;

          if (shouldApplyPass) {
            handleActivatePass(
              {
                active: true,
                languageCode: result.languageCode || targetLangCode,
                languageName: result.languageName || targetLangName,
                activatedAt: result.activatedAt || Date.now(),
                expiresAt: nextExpiresAt,
                orderRef: result.orderRef || targetOrderRef || "MAYAR",
                paymentMethod: result.paymentMethod || "Mayar",
                customerEmail: result.customerEmail || targetEmail || undefined,
                planId: activatedPlan.id,
                planLabel: result.plan || activatedPlan.label,
                durationDays: result.durationDays || activatedPlan.durationDays,
                priceIdr: result.priceIdr || activatedPlan.priceIdr,
                familyRole: resolvedFamilyRole,
                familyMasterEmail: result.familyMasterEmail,
              },
              {
                mayarTransactionId: result.mayarTransactionId,
                mayarCustomerId: result.mayarCustomerId,
              }
            );
          }

          if (isMayarReturn) {
            const cleanedParams = new URLSearchParams(window.location.search);
            [
              "payment",
              "mayar_status",
              "payment_status",
              "status",
              "transaction_id",
              "tx_id",
              "invoice_id",
              "payment_id",
              "id",
              "ref",
              "order_ref",
              "order_id",
              "plan",
              "plan_id",
              "email",
              "customer_email",
            ].forEach((key) => cleanedParams.delete(key));
            const remainingQuery = cleanedParams.toString();
            const cleanUrl = remainingQuery
              ? `${window.location.pathname}?${remainingQuery}`
              : window.location.pathname;
            window.history.replaceState({}, "", cleanUrl);
          }
          return;
        }

      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal memeriksa status pembayaran Mayar ke server.";
        console.warn("[Mayar Verify] Verification failed:", message);
      } finally {
        autoVerifyInFlightRef.current = false;
      }
    },
    [
      activeLanguage.code,
      activeLanguage.name,
      authUser?.email,
      handleActivatePass,
      hasActivePass,
    ]
  );

  // Sync Admin-activated Premium / extensions whenever the user logs in, reloads, focuses, or keeps tab open
  useEffect(() => {
    if (!authUser || isPaymentSuccessRoute || isPaymentConfirmationRoute || isAdminRoute) {
      return;
    }

    const runBackendSync = (force = false) => {
      if (document.visibilityState !== "visible") return;
      const nowMs = Date.now();
      if (backendSyncInFlightRef.current) return;
      if (!force && nowMs - lastBackendSyncAtRef.current < 8000) {
        return;
      }
      backendSyncInFlightRef.current = true;
      lastBackendSyncAtRef.current = nowMs;
      void Promise.all([
        syncRegisteredUserToBackend(
          authUser,
          userProfile?.fullName || authUser.displayName || undefined,
          { intent: "session" }
        ),
        checkFirestoreUserBlockedOrDeleted(authUser.uid),
      ])
        .then(([synced, fsStatus]) => {
          if (synced.blocked || synced.deleted || fsStatus.blocked || fsStatus.deleted) {
            setVerifiedAuthUid(null);
            setAuthUser(null);
            setUserProfile(null);
            setLanguageProgressList([]);
            setAffiliateProfile(null);
            setAffiliateBannerOpen(false);
            setAffiliateViewOpen(false);
            setClubViewOpen(false);
            setVideoLessonsViewOpen(false);
            setBlockedAccountNotice({
              message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
              email: authUser.email || undefined,
            });
            setAuthRedirectError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
            setActiveTab("dashboard");
            void logoutUserAccount().catch(() => null);
            return;
          }
          if (synced.action === "re_registered") {
            resetForFreshTrial();
            clearPendingMayarCheckout();
            setMayarActivationNotice(null);
            void resetUserProfileForFreshTrialInFirestore({
              user: authUser,
              fullName: authUser.displayName || undefined,
            }).catch(() => null);
            return;
          }
          const backendUser = synced.user;
          if (
            synced.ok &&
            backendUser?.isPremiumActive &&
            (backendUser.expiresAtMs === null || backendUser.expiresAtMs > Date.now())
          ) {
            const resolvedExpiresAt =
              backendUser.expiresAtMs ??
              Date.now() + Math.max(1, backendUser.remainingDays || 30) * 24 * 60 * 60 * 1000;
            const currentPass = latestStateRef.current.galaxyPass;
            if (
              !currentPass ||
              !currentPass.active ||
              currentPass.expiresAt < resolvedExpiresAt ||
              currentPass.familyRole !== backendUser.familyRole ||
              currentPass.planId !== backendUser.planId ||
              currentPass.planLabel !== backendUser.planLabel
            ) {
              handleActivatePass({
                active: true,
                languageCode: latestStateRef.current.activeLanguage.code,
                languageName: latestStateRef.current.activeLanguage.name,
                activatedAt: Date.now(),
                expiresAt: resolvedExpiresAt,
                orderRef: `ADM-${backendUser.remainingDays || 30}D`,
                paymentMethod: "Mayar / Admin",
                customerEmail: backendUser.email,
                planId: backendUser.planId,
                planLabel: backendUser.planLabel || "Superlingo PREMIUM",
                durationDays: backendUser.remainingDays || 30,
                familyRole: backendUser.familyRole,
                familyMasterEmail: backendUser.familyMasterEmail,
              });
            }
          } else if (synced.ok && backendUser && !backendUser.isPremiumActive) {
            const currentPass = latestStateRef.current.galaxyPass;
            const isRevokedFamilyPass = Boolean(
              (currentPass &&
                (currentPass.familyRole === "family_member" ||
                  (currentPass.planLabel || "").toLowerCase().includes("family member"))) ||
                (userProfile?.subscriptionPlanLabel || "")
                  .toLowerCase()
                  .includes("family member")
            );
            if (isRevokedFamilyPass) {
              clearPass();
              latestStateRef.current = {
                ...latestStateRef.current,
                galaxyPass: null,
              };
              setMayarActivationNotice(null);
              setUserProfile((prev) =>
                prev
                  ? {
                      ...prev,
                      subscriptionTier: "Free",
                      subscriptionPlanLabel: "Free Plan",
                      subscriptionExpiresAt: 0,
                      accountStatus: "expired",
                      subscriptionStatus: "expired",
                      paymentProvider: "none",
                      paymentStatus: "expired",
                    }
                  : prev
              );
              void syncSubscriptionToFirestore({
                uid: authUser.uid,
                pass: null,
                activeLangCode: latestStateRef.current.activeLanguage.code,
              }).catch(() => null);
            }
          }
        })
        .finally(() => {
          backendSyncInFlightRef.current = false;
        });
    };

    const syncOnFocus = () => runBackendSync(false);
    const intervalId = window.setInterval(() => {
      runBackendSync(false);
    }, 15000);

    window.addEventListener("focus", syncOnFocus);
    document.addEventListener("visibilitychange", syncOnFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", syncOnFocus);
      document.removeEventListener("visibilitychange", syncOnFocus);
    };
  }, [
    authUser,
    clearPass,
    handleActivatePass,
    isAdminRoute,
    isPaymentConfirmationRoute,
    isPaymentSuccessRoute,
    resetForFreshTrial,
    userProfile?.fullName,
    userProfile?.subscriptionPlanLabel,
  ]);

  // Auto-verify payment status on load, sign-in, reload, and tab focus
  useEffect(() => {
    if (isPaymentSuccessRoute || isPaymentConfirmationRoute || isAdminRoute || hasActivePass) {
      return;
    }

    void verifyPaymentForCurrentSession({ fromFocusOrVisibility: false });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void verifyPaymentForCurrentSession({ fromFocusOrVisibility: true });
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [
    hasActivePass,
    isAdminRoute,
    isPaymentConfirmationRoute,
    isPaymentSuccessRoute,
    verifyPaymentForCurrentSession,
  ]);

  useEffect(() => {
    if (hasActivePass) {
      setClubPremiumRuleOpen(false);
    }
  }, [hasActivePass]);

  const handleOpenUpgradePage = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        historySeqRef.current += 1;
        window.history.pushState(
          { __superlingoGuard: true, seq: historySeqRef.current },
          "",
          "/upgrade"
        );
        guardsAheadRef.current += 1;
      } catch {
        // ignore history API errors
      }
    }
    setCheckoutOpen(true);
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as
        | {
            type?: string;
            channelType?: string;
            peerUid?: string;
            peerName?: string;
            peerLang?: string;
          }
        | undefined;
      if (!data || data.type !== "SUPERLINGO_NAVIGATE_CLUB") return;

      setIsAdminRoute(false);
      setIsAdminNotifTestRoute(false);
      setIsPaymentSuccessRoute(false);
      setIsPaymentConfirmationRoute(false);
      setCheckoutOpen(false);
      setActiveTab("dashboard");
      setClubViewOpen(true);
      setClubDeepLink({
        channelType: data.channelType === "dm" ? "dm" : "group",
        peerUid: typeof data.peerUid === "string" ? data.peerUid : undefined,
        peerName: typeof data.peerName === "string" ? data.peerName : undefined,
        peerLangCode: typeof data.peerLang === "string" ? data.peerLang : undefined,
        nonce: Date.now(),
      });
    };
    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
    };
  }, []);

  useEffect(() => {
    if (level !== "kids") {
      setKidsClubNoticeOpen(false);
    }
  }, [level]);

  useEffect(() => {
    if (!clubDeepLink) return;
    if (level === "kids" && clubDeepLink.channelType !== "dm") {
      setClubViewOpen(false);
      setKidsClubNoticeOpen(true);
      setActiveTab("dashboard");
      setClubDeepLink(null);
      return;
    }
    if (hasActivePass && isVerifiedAuthenticated) {
      setActiveTab("dashboard");
      setClubViewOpen(true);
    }
  }, [clubDeepLink, hasActivePass, isVerifiedAuthenticated, level]);

  useEffect(() => {
    if (isVerifiedAuthenticated && hasActivePass) {
      void syncExistingPushSubscriptionSilently();
    }
  }, [hasActivePass, isVerifiedAuthenticated]);

  useEffect(() => {
    if (activeTab !== "dashboard" || !hasActivePass) {
      setClubViewOpen(false);
    }
  }, [activeTab, hasActivePass]);

  useEffect(() => {
    if (
      activeTab !== "dashboard" ||
      clubViewOpen ||
      !isVerifiedAuthenticated ||
      !hasActivePass
    ) {
      return;
    }
    let active = true;
    setClubSummaryLoading(true);
    void fetchClubSummary({ isKidsMode: level === "kids" })
      .then((res) => {
        if (active && res && !res.premiumRequired) {
          setClubOnlineCount(res.onlineCount);
        }
      })
      .finally(() => {
        if (active) setClubSummaryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, clubViewOpen, hasActivePass, isVerifiedAuthenticated, level]);

  const [exitConfirmState, setExitConfirmState] = useState<{
    isOpen: boolean;
    reason: "root" | "double_back";
  }>({ isOpen: false, reason: "root" });
  const [exitBlockedNotice, setExitBlockedNotice] = useState<string | null>(null);
  const viewStackRef = useRef<AppViewSnapshot[]>([ROOT_VIEW_SNAPSHOT]);
  const lastBackPressAtRef = useRef<number>(0);
  const allowingExitRef = useRef<boolean>(false);
  const skipNextStackPushRef = useRef<boolean>(false);
  const prevHasModalOrOverlayRef = useRef<boolean>(false);
  const exitFallbackTimerRef = useRef<number | null>(null);

  const currentSpecialRoute: AppSpecialRoute = isAdminNotifTestRoute
    ? "admin_notif_test"
    : isAdminRoute
      ? "admin"
      : isPaymentConfirmationRoute
        ? "payment_confirmation"
        : isPaymentSuccessRoute
          ? "payment_success"
          : checkoutOpen && isUpgradeOrPricingLocation()
            ? "upgrade"
            : "none";

  const currentSubView: AppSubView =
    activeTab === "dashboard"
      ? examViewOpen
        ? "exam"
        : videoLessonsViewOpen
          ? "video"
          : clubViewOpen && hasActivePass && isVerifiedAuthenticated
            ? "club"
            : affiliateViewOpen && isVerifiedAuthenticated
              ? "affiliate"
              : kidsClubNoticeOpen && level === "kids"
                ? "kids_club_notice"
                : clubPremiumRuleOpen && !hasActivePass
                  ? "club_rule"
                  : "none"
      : "none";

  const currentViewSnapshot = useMemo<AppViewSnapshot>(
    () => ({
      tab: activeTab,
      subView: currentSubView,
      specialRoute: currentSpecialRoute,
    }),
    [activeTab, currentSpecialRoute, currentSubView]
  );

  const hasAppModalOpen = Boolean(
    certificateModalRecord ||
      (affiliateBannerOpen && isVerifiedAuthenticated && authUser) ||
      funGameOpen ||
      (hasActivePass && activeSectionQuiz !== null) ||
      (!requiresRegistration && activeLessonNode !== null) ||
      checkoutOpen ||
      (promoBannerState.isOpen &&
        !hasActivePass &&
        !checkoutOpen &&
        !isAdminRoute &&
        !isAdminNotifTestRoute &&
        !isPaymentSuccessRoute &&
        !isPaymentConfirmationRoute) ||
      scheduleModalOpen ||
      languageModalOpen
  );

  const closeTopAppModal = useCallback((): boolean => {
    try {
      stopSpeaking();
    } catch {
      // ignore audio cleanup error
    }
    try {
      if (certificateModalRecord) {
        setCertificateModalRecord(null);
        return true;
      }
      if (affiliateBannerOpen && isVerifiedAuthenticated && authUser) {
        setAffiliateBannerOpen(false);
        return true;
      }
      if (funGameOpen) {
        setFunGameOpen(false);
        return true;
      }
      if (hasActivePass && activeSectionQuiz !== null) {
        setActiveSectionQuiz(null);
        return true;
      }
      if (!requiresRegistration && activeLessonNode !== null) {
        setActiveLessonNode(null);
        return true;
      }
      if (checkoutOpen) {
        handleCloseCheckout();
        return true;
      }
      if (promoBannerState.isOpen && !hasActivePass) {
        handleClosePromoBanner();
        return true;
      }
      if (scheduleModalOpen) {
        setScheduleModalOpen(false);
        return true;
      }
      if (languageModalOpen) {
        setLanguageModalOpen(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [
    activeLessonNode,
    activeSectionQuiz,
    affiliateBannerOpen,
    authUser,
    certificateModalRecord,
    checkoutOpen,
    funGameOpen,
    handleCloseCheckout,
    handleClosePromoBanner,
    hasActivePass,
    isVerifiedAuthenticated,
    languageModalOpen,
    promoBannerState.isOpen,
    requiresRegistration,
    scheduleModalOpen,
  ]);

  const applyViewSnapshot = useCallback((targetView: AppViewSnapshot) => {
    try {
      stopSpeaking();
    } catch {
      // ignore audio stop error
    }
    try {
      skipNextStackPushRef.current = true;
      setIsAdminNotifTestRoute(targetView.specialRoute === "admin_notif_test");
      setIsAdminRoute(targetView.specialRoute === "admin");
      setIsPaymentConfirmationRoute(targetView.specialRoute === "payment_confirmation");
      setIsPaymentSuccessRoute(targetView.specialRoute === "payment_success");

      if (targetView.specialRoute === "none" && typeof window !== "undefined") {
        try {
          const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
          if (
            normalizedPath === "/admin" ||
            normalizedPath === "/admin/notif-test" ||
            normalizedPath === "/konfirmasi-pembayaran" ||
            normalizedPath === "/payment-success" ||
            normalizedPath === "/upgrade" ||
            normalizedPath === "/pricing"
          ) {
            window.history.replaceState(
              { __superlingoGuard: true, seq: historySeqRef.current },
              "",
              targetView.tab === "dashboard" ? "/dashboard" : "/"
            );
          }
        } catch {
          // ignore URL restore error
        }
      }

      setExamViewOpen(targetView.subView === "exam");
      setVideoLessonsViewOpen(targetView.subView === "video");
      setClubViewOpen(targetView.subView === "club");
      if (targetView.subView !== "club") {
        setClubDeepLink(null);
      }
      setAffiliateViewOpen(targetView.subView === "affiliate");
      setKidsClubNoticeOpen(targetView.subView === "kids_club_notice");
      setClubPremiumRuleOpen(targetView.subView === "club_rule");
      setActiveTab(targetView.tab);
    } catch {
      setActiveTab("journey");
    }
  }, []);

  const ensureSentinelActive = useCallback((forcePush = false) => {
    if (typeof window === "undefined" || allowingExitRef.current) return;
    try {
      if (forcePush) {
        historySeqRef.current += 1;
        if (pushHistorySentinel(historySeqRef.current)) {
          guardsAheadRef.current = Math.min(8, guardsAheadRef.current + 1);
        }
        return;
      }
      if (!isSuperlingoGuardState(window.history.state)) {
        historySeqRef.current += 1;
        if (ensureHistoryBaseAndSentinel(historySeqRef.current)) {
          guardsAheadRef.current = Math.max(1, guardsAheadRef.current);
        }
      }
    } catch {
      // ignore sentinel error
    }
  }, []);

  const backNavLiveRef = useRef({
    exitConfirmOpen: exitConfirmState.isOpen,
    hasAppModalOpen,
    currentView: currentViewSnapshot,
    closeTopAppModal,
    applyViewSnapshot,
    ensureSentinelActive,
  });
  backNavLiveRef.current = {
    exitConfirmOpen: exitConfirmState.isOpen,
    hasAppModalOpen,
    currentView: currentViewSnapshot,
    closeTopAppModal,
    applyViewSnapshot,
    ensureSentinelActive,
  };

  // Keep view navigation stack & history sentinel synchronized when opening modals/tabs/sub-views
  useEffect(() => {
    try {
      if (skipNextStackPushRef.current) {
        skipNextStackPushRef.current = false;
      } else {
        viewStackRef.current = pushViewSnapshot(
          viewStackRef.current,
          currentViewSnapshot
        );
      }

      const hasTopOverlay = Boolean(hasAppModalOpen || getTopRegisteredOverlay());
      const justOpenedOverlay = hasTopOverlay && !prevHasModalOrOverlayRef.current;
      prevHasModalOrOverlayRef.current = hasTopOverlay;

      if (justOpenedOverlay) {
        ensureSentinelActive(true);
      } else {
        ensureSentinelActive(false);
      }
    } catch {
      // ignore navigation stack sync error
    }
  }, [currentViewSnapshot, ensureSentinelActive, hasAppModalOpen]);

  // Also ensure sentinel when child components open a registered overlay (e.g., Video Player / E-Certificate Info)
  useEffect(() => {
    return subscribeBackOverlayRegistry(() => {
      try {
        if (getTopRegisteredOverlay()) {
          backNavLiveRef.current.ensureSentinelActive(true);
        }
      } catch {
        // ignore registry sync error
      }
    });
  }, []);

  const handleUnifiedBackPress = useCallback((source: "popstate" | "apk_back") => {
    try {
      if (allowingExitRef.current) {
        return;
      }

      const live = backNavLiveRef.current;
      const topOverlay = getTopRegisteredOverlay();
      const nowMs = Date.now();

      const evaluated = evaluateBackPress({
        exitConfirmOpen: live.exitConfirmOpen,
        hasAppModalOpen: live.hasAppModalOpen,
        topRegisteredOverlayId: topOverlay?.id || null,
        currentView: live.currentView,
        viewStack: viewStackRef.current,
        lastBackPressAt: lastBackPressAtRef.current,
        now: nowMs,
      });

      viewStackRef.current = evaluated.nextViewStack;
      lastBackPressAtRef.current = evaluated.nextLastBackPressAt;

      switch (evaluated.resolution.action) {
        case "dismiss_exit_confirm": {
          setExitBlockedNotice(null);
          setExitConfirmState({ isOpen: false, reason: "root" });
          if (source === "popstate") {
            live.ensureSentinelActive(true);
          }
          break;
        }
        case "close_registered_overlay": {
          try {
            stopSpeaking();
          } catch {
            // ignore audio error
          }
          topOverlay?.close();
          if (source === "popstate") {
            live.ensureSentinelActive(true);
          }
          break;
        }
        case "close_app_modal": {
          live.closeTopAppModal();
          if (source === "popstate") {
            live.ensureSentinelActive(true);
          }
          break;
        }
        case "go_previous_view": {
          live.applyViewSnapshot(evaluated.resolution.targetView);
          if (source === "popstate") {
            live.ensureSentinelActive(false);
          }
          break;
        }
        case "show_exit_confirm": {
          setExitBlockedNotice(null);
          setExitConfirmState({
            isOpen: true,
            reason: evaluated.resolution.reason,
          });
          if (source === "popstate") {
            live.ensureSentinelActive(true);
          }
          break;
        }
      }
    } catch {
      try {
        setExitConfirmState({ isOpen: true, reason: "root" });
        if (source === "popstate") {
          backNavLiveRef.current.ensureSentinelActive(true);
        }
      } catch {
        // fail-safe silent guard
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      ensureSentinelActive(false);
    } catch {
      // ignore mount sentinel error
    }

    const onPopState = () => {
      try {
        guardsAheadRef.current = Math.max(0, guardsAheadRef.current - 1);
        handleUnifiedBackPress("popstate");
      } catch {
        // ignore popstate handler error
      }
    };

    const onHardwareBackButton = (event: Event) => {
      try {
        if (typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        handleUnifiedBackPress("apk_back");
      } catch {
        // ignore APK backbutton error
      }
    };

    const onUserInteraction = () => {
      try {
        if (!allowingExitRef.current && !isSuperlingoGuardState(window.history.state)) {
          ensureSentinelActive(false);
        }
      } catch {
        // ignore interaction sentinel error
      }
    };

    window.addEventListener("popstate", onPopState);
    document.addEventListener("backbutton", onHardwareBackButton);
    window.addEventListener("pointerdown", onUserInteraction, { passive: true });
    window.addEventListener("keydown", onUserInteraction, { passive: true });

    let capacitorRemove: (() => void) | null = null;
    try {
      const win = window as Window & {
        Capacitor?: {
          Plugins?: {
            App?: {
              addListener?: (
                eventName: string,
                cb: () => void
              ) => Promise<{ remove?: () => void }> | { remove?: () => void };
            };
          };
        };
      };
      const capApp = win.Capacitor?.Plugins?.App;
      if (capApp && typeof capApp.addListener === "function") {
        const handle = capApp.addListener("backButton", () => {
          handleUnifiedBackPress("apk_back");
        });
        if (handle && typeof (handle as Promise<{ remove?: () => void }>).then === "function") {
          void (handle as Promise<{ remove?: () => void }>)
            .then((listener) => {
              capacitorRemove = listener?.remove || null;
            })
            .catch(() => null);
        } else if (handle && typeof (handle as { remove?: () => void }).remove === "function") {
          capacitorRemove = (handle as { remove: () => void }).remove;
        }
      }
    } catch {
      // Capacitor bridge not present
    }

    return () => {
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("backbutton", onHardwareBackButton);
      window.removeEventListener("pointerdown", onUserInteraction);
      window.removeEventListener("keydown", onUserInteraction);
      try {
        capacitorRemove?.();
      } catch {
        // ignore listener cleanup error
      }
      if (exitFallbackTimerRef.current !== null) {
        window.clearTimeout(exitFallbackTimerRef.current);
        exitFallbackTimerRef.current = null;
      }
    };
  }, [ensureSentinelActive, handleUnifiedBackPress]);

  const handleContinueLearning = useCallback(() => {
    try {
      allowingExitRef.current = false;
      setExitBlockedNotice(null);
      setExitConfirmState({ isOpen: false, reason: "root" });
      ensureSentinelActive(false);
    } catch {
      setExitConfirmState({ isOpen: false, reason: "root" });
    }
  }, [ensureSentinelActive]);

  const handleConfirmExit = useCallback(() => {
    try {
      stopSpeaking();
    } catch {
      // ignore audio stop error
    }
    try {
      allowingExitRef.current = true;
      setExitBlockedNotice(null);
      const result = attemptSafeAppExit(guardsAheadRef.current);

      if (result === "browser_blocked") {
        allowingExitRef.current = false;
        ensureSentinelActive(false);
        setExitBlockedNotice(
          "Browser tidak mengizinkan penutupan tab otomatis. Silakan tutup tab ini secara manual, atau ketuk Lanjut Belajar."
        );
        return;
      }

      if (result === "history_back" && typeof window !== "undefined") {
        if (exitFallbackTimerRef.current !== null) {
          window.clearTimeout(exitFallbackTimerRef.current);
        }
        exitFallbackTimerRef.current = window.setTimeout(() => {
          allowingExitRef.current = false;
          ensureSentinelActive(true);
          setExitBlockedNotice(
            "Tidak ada halaman sebelumnya di tab ini. Silakan tutup tab browser atau ketuk Lanjut Belajar."
          );
        }, 450);
      }
    } catch {
      allowingExitRef.current = false;
      setExitBlockedNotice(
        "Silakan tutup tab atau aplikasi ini secara manual, atau ketuk Lanjut Belajar."
      );
    }
  }, [ensureSentinelActive]);

  const exitConfirmModalNode = (
    <ExitConfirmModal
      isOpen={exitConfirmState.isOpen}
      reason={exitConfirmState.reason}
      browserExitNotice={exitBlockedNotice}
      onContinueLearning={handleContinueLearning}
      onConfirmExit={handleConfirmExit}
    />
  );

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
    (hasActivePass ? "PREMIUM" : "Akun");

  if (isAdminNotifTestRoute) {
    return (
      <ErrorBoundary>
        <AdminNotifTestPage
          adminToken={adminAuth.token}
          adminUsername={adminAuth.username}
          onAuthChange={handleAdminAuthChange}
          onBackToAdmin={() => openSpecialRoute("admin")}
          onNavigateHome={() => navigateAppRoute("/", "journey")}
        />
        {exitConfirmModalNode}
      </ErrorBoundary>
    );
  }

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <AdminDashboardPage
          externalAdminToken={adminAuth.token}
          externalAdminUsername={adminAuth.username}
          onAdminAuthChange={handleAdminAuthChange}
          onOpenNotifTest={() => openSpecialRoute("admin/notif-test")}
          onNavigateHome={() => navigateAppRoute("/", "journey")}
        />
        {exitConfirmModalNode}
      </ErrorBoundary>
    );
  }

  if (isPaymentConfirmationRoute) {
    return (
      <ErrorBoundary>
        <PaymentConfirmationPage
          activeLanguage={activeLanguage}
          hasActivePass={hasActivePass}
          galaxyPass={galaxyPass}
          authUserEmail={authUser?.email}
          authUserName={userProfile?.fullName || authUser?.displayName || ""}
          authUserWhatsapp={userProfile?.whatsapp || ""}
          onActivatePass={handleActivatePass}
          onNavigateDashboard={() => navigateAppRoute("/dashboard", "dashboard")}
          onNavigateHome={() => navigateAppRoute("/", "journey")}
        />
        {exitConfirmModalNode}
      </ErrorBoundary>
    );
  }

  if (isPaymentSuccessRoute) {
    return (
      <ErrorBoundary>
        <PaymentSuccessPage
          activeLanguage={activeLanguage}
          hasActivePass={hasActivePass}
          galaxyPass={galaxyPass}
          authUserEmail={authUser?.email}
          isAuthenticated={isVerifiedAuthenticated}
          onActivatePass={handleActivatePass}
          onNavigateDashboard={() => navigateAppRoute("/dashboard", "dashboard")}
          onNavigateLearn={() => navigateAppRoute("/", "journey")}
          onOpenCheckout={() => setCheckoutOpen(true)}
          onOpenPaymentConfirmation={() => openSpecialRoute("konfirmasi-pembayaran")}
        />
        {exitConfirmModalNode}
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#F8FBFF] text-slate-900 pb-24 lg:pb-8 flex flex-col">
        {/* Top Status Bar */}
        <header className="sticky top-0 z-30 w-full max-w-full overflow-x-clip bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="w-full max-w-6xl xl:max-w-7xl mx-auto h-14 sm:h-16 px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("journey")}
                aria-label="Superlingo — Kembali ke Beranda"
                className="group flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
              >
                {!logoFailed ? (
                  <span className="w-10 h-10 sm:w-12 sm:h-12 overflow-hidden flex items-center justify-center rounded-xl shrink-0">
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
            <div className="flex items-center justify-end gap-1 sm:gap-2.5 md:gap-3 min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => setLanguageModalOpen(true)}
                className="h-8 sm:h-10 px-1.5 sm:px-3 rounded-xl sm:rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-0.5 sm:gap-1.5 text-xs sm:text-sm font-bold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Change active language"
              >
                <span className="text-sm sm:text-lg leading-none">{activeLanguage.flag}</span>
                <span className="hidden sm:inline">{activeLanguage.name}</span>
                <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
              </button>

              <div
                className="h-8 sm:h-10 px-1 sm:px-2 flex items-center gap-0.5 sm:gap-1 text-[11px] sm:text-sm font-extrabold text-amber-600 tabular-nums whitespace-nowrap shrink-0"
                title="Daily Streak"
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-500 text-amber-500 shrink-0" />
                <span>{streak}</span>
              </div>

              <div
                className="h-8 sm:h-10 px-1 sm:px-2 flex items-center gap-0.5 sm:gap-1 text-[11px] sm:text-sm font-extrabold text-sky-600 tabular-nums whitespace-nowrap shrink-0"
                title="Total XP"
              >
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-sky-500 text-sky-500 shrink-0" />
                <span>{xp} XP</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  requiresRegistration ? setActiveTab("dashboard") : setCheckoutOpen(true)
                }
                className={`h-8 sm:h-10 px-2 sm:px-3.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer ${
                  hasActivePass
                    ? "bg-emerald-600 text-white border border-emerald-700 hover:bg-emerald-700"
                    : requiresRegistration
                      ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                      : effectiveIsTrialAvailable
                        ? "bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                        : "bg-sky-500 text-white border-b-2 border-sky-700 hover:bg-sky-600"
                }`}
              >
                {hasActivePass ? (
                  <>
                    <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 fill-amber-300 shrink-0" />
                    <span>PREMIUM</span>
                  </>
                ) : requiresRegistration ? (
                  <>
                    <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Daftar · Free Trial</span>
                    <span className="sm:hidden">Daftar</span>
                  </>
                ) : effectiveIsTrialAvailable ? (
                  <>
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="hidden sm:inline">1 Free Trial</span>
                    <span className="sm:hidden">Trial</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span>Upgrade</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setClubPremiumRuleOpen(false);
                  setVideoLessonsViewOpen(false);
                  setExamViewOpen(false);
                  setClubViewOpen(false);
                  setAffiliateViewOpen(false);
                  setActiveTab("dashboard");
                }}
                aria-label={isVerifiedAuthenticated ? "Buka Dashboard Personal" : "Masuk atau Daftar Akun"}
                className={`h-8 w-8 sm:w-auto sm:h-10 sm:px-3 rounded-xl sm:rounded-2xl border text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-slate-900 text-white border-slate-900"
                    : isVerifiedAuthenticated
                      ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <UserIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isVerifiedAuthenticated ? firstName : hasActivePass ? "Aktif" : "Masuk"}
                </span>
              </button>

              <PWAInstallButton variant="header" />
            </div>
          </div>
          <HeaderInstallPopup />
        </header>

        {/* Main Responsive Layout (Mobile Full, Tablet Centered max-w-4xl, Desktop App Shell) */}
        <div
          className={`flex-1 w-full max-w-full md:max-w-4xl lg:max-w-6xl xl:max-w-7xl mx-auto ${
            activeTab === "speak" || (activeTab === "dashboard" && clubViewOpen)
              ? "px-2 sm:px-4 md:px-6 pt-2 sm:pt-5"
              : "px-4 md:px-6 pt-3 sm:pt-6"
          } grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0`}
        >
          {/* Left Navigation Rail (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-3 sticky top-20 min-w-0 max-w-full">
            <nav className="bg-white rounded-3xl border border-slate-200 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  activeTab === item.id &&
                  !(item.id === "dashboard" && (videoLessonsViewOpen || examViewOpen));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === "speak") {
                        setTutorScenario(null);
                      }
                      if (item.id === "dashboard") {
                        setClubViewOpen(false);
                        setAffiliateViewOpen(false);
                      }
                      setClubPremiumRuleOpen(false);
                      setVideoLessonsViewOpen(false);
                      setExamViewOpen(false);
                      setActiveTab(item.id);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-sky-50 text-sky-700 border border-sky-200"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setClubPremiumRuleOpen(false);
                  setClubViewOpen(false);
                  setAffiliateViewOpen(false);
                  setExamViewOpen(false);
                  setVideoLessonsViewOpen(true);
                  setActiveTab("dashboard");
                }}
                className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "dashboard" && videoLessonsViewOpen
                    ? "bg-sky-50 text-sky-700 border border-sky-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <PlayCircle className="w-5 h-5 shrink-0" />
                  <span>Video Lessons</span>
                </span>
                <span className="text-[11px] font-extrabold text-sky-600">
                  +3 XP
                </span>
              </button>
            </nav>

            {/* Subscription Status Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              {hasActivePass && galaxyPass ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
                      <Crown className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                      <span>PREMIUM</span>
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700">Aktif</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{galaxyPass.planLabel || "Superlingo PREMIUM"}</span>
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
          <main className="w-full min-w-0 max-w-full lg:col-span-9 xl:col-span-6 space-y-4 sm:space-y-6">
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

            {mayarActivationNotice && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm font-semibold text-emerald-900 flex items-center justify-between gap-3">
                <span>{mayarActivationNotice}</span>
                <button
                  type="button"
                  onClick={() => setMayarActivationNotice(null)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer shrink-0"
                >
                  Tutup
                </button>
              </div>
            )}

            {showHeadsetTip && activeTab !== "dashboard" && (
              <HeadsetTipCard
                language={activeLanguage}
                onDismiss={handleDismissHeadsetTip}
              />
            )}

            {activeTab === "journey" && (
              <JourneyPath
                language={activeLanguage}
                level={level}
                onChangeLevel={handleChangeLevel}
                completedNodeIds={completedForLanguage}
                passedSectionQuizzes={passedSectionsForLanguage}
                sectionQuizScores={sectionScoresForLanguage}
                repeatNoticeSection={repeatNoticeSection}
                onDismissRepeatNotice={() => setRepeatNoticeSection(null)}
                onStartSectionQuiz={(sectionNum) => setActiveSectionQuiz(sectionNum)}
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
                onOpenFunGame={() => setFunGameOpen(true)}
                onOpenVideoLessons={() => {
                  try {
                    setClubPremiumRuleOpen(false);
                    setClubViewOpen(false);
                    setAffiliateViewOpen(false);
                    setExamViewOpen(false);
                    setVideoLessonsViewOpen(true);
                    setActiveTab("dashboard");
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  } catch {
                    setActiveTab("dashboard");
                  }
                }}
                onOpenExamPractice={() => {
                  try {
                    setClubPremiumRuleOpen(false);
                    setKidsClubNoticeOpen(false);
                    setClubViewOpen(false);
                    setAffiliateViewOpen(false);
                    setVideoLessonsViewOpen(false);
                    setExamViewOpen(true);
                    setActiveTab("dashboard");
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  } catch {
                    setActiveTab("dashboard");
                  }
                }}
                onOpenClub={() => {
                  try {
                    setVideoLessonsViewOpen(false);
                    setExamViewOpen(false);
                    setAffiliateViewOpen(false);
                    if (level === "kids") {
                      setClubViewOpen(false);
                      setClubPremiumRuleOpen(false);
                      setKidsClubNoticeOpen(true);
                      setActiveTab("dashboard");
                      if (typeof window !== "undefined") {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                      return;
                    }
                    setKidsClubNoticeOpen(false);
                    if (hasActivePass && isVerifiedAuthenticated) {
                      setClubPremiumRuleOpen(false);
                      setClubViewOpen(true);
                    } else if (hasActivePass) {
                      setClubPremiumRuleOpen(false);
                      setClubViewOpen(false);
                    } else {
                      setClubViewOpen(false);
                      setClubPremiumRuleOpen(true);
                    }
                    setActiveTab("dashboard");
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  } catch {
                    setActiveTab("dashboard");
                  }
                }}
                advanceCertificate={activeAdvanceCertificate}
                advanceProgress={advanceProgress}
                onOpenAdvanceCertificate={() => {
                  if (activeAdvanceCertificate) {
                    setCertificateModalRecord(activeAdvanceCertificate);
                  }
                }}
              />
            )}

            {activeTab === "speak" && (
              <TutorConversationView
                language={activeLanguage}
                level={level}
                initialScenario={tutorScenario}
                userName={
                  userProfile?.fullName ||
                  authUser?.displayName ||
                  authUser?.email?.split("@")[0] ||
                  undefined
                }
                userEmail={authUser?.email || undefined}
                userId={authUser?.uid || undefined}
                isTrialAvailable={effectiveIsTrialAvailable}
                isPaywalled={effectiveIsPaywalled}
                requiresRegistration={requiresRegistration}
                hasActivePass={hasActivePass}
                onConsumeTrial={handleMarkTrialUsed}
                onAwardXp={handleTutorXpAwarded}
                onOpenPaywall={() => setCheckoutOpen(true)}
                onRequireRegistration={() => setActiveTab("dashboard")}
                onTrialExhausted={handleTutorTrialExhausted}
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
                  setDashboardRetryNonce((prev) => prev + 1);
                  void handleRefreshAccountSession();
                }}
              >
                {dashboardError ? (
                  (() => {
                    throw dashboardError;
                  })()
                ) : examViewOpen ? (
                  <ExamPracticeView
                    language={activeLanguage}
                    activeLevel={level}
                    onAwardExamXp={handleExamXpAwarded}
                    onBack={() => {
                      setExamViewOpen(false);
                      setActiveTab("journey");
                    }}
                  />
                ) : videoLessonsViewOpen ? (
                  <VideoLessonsView
                    userId={authUser?.uid}
                    language={activeLanguage}
                    activeLevel={level}
                    hasActivePass={hasActivePass}
                    onUpgrade={handleOpenUpgradePage}
                    onAwardVideoXp={handleVideoLessonXpAwarded}
                    onBack={() => setVideoLessonsViewOpen(false)}
                  />
                ) : (
                  <>
                    {kidsClubNoticeOpen && level === "kids" && (
                      <section
                        aria-label="Pemberitahuan Mode For Kids"
                        className="mb-4 rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-sky-50/40 p-5 sm:p-6 shadow-sm space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                              <Lock className="w-5 h-5" />
                            </div>
                            <div className="space-y-1.5 min-w-0">
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                                Pemberitahuan Mode For Kids
                              </p>
                              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                                Superlingo Club (Room Rame-Rame) Tidak Tersedia
                              </h2>
                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                Mode For Kids Aktif — Fitur komunitas Superlingo Club (Room Rame-Rame) tidak tersedia di mode For Kids agar anak tetap belajar di ruang yang aman.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setKidsClubNoticeOpen(false)}
                            aria-label="Tutup pemberitahuan mode For Kids"
                            className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setKidsClubNoticeOpen(false);
                              setClubViewOpen(false);
                              setActiveTab("journey");
                            }}
                            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                          >
                            <span>Kembali ke Belajar For Kids</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                          {hasActivePass && isVerifiedAuthenticated && (
                            <button
                              type="button"
                              onClick={() => {
                                setKidsClubNoticeOpen(false);
                                setClubDeepLink({
                                  channelType: "dm",
                                  nonce: Date.now(),
                                });
                                setClubViewOpen(true);
                              }}
                              className="min-h-[44px] px-4 py-2 rounded-2xl border border-amber-300 bg-white hover:bg-amber-50 text-xs font-extrabold text-amber-900 cursor-pointer"
                            >
                              Buka Chat Privat 1-on-1 (Khusus For Kids)
                            </button>
                          )}
                        </div>
                      </section>
                    )}

                    {clubPremiumRuleOpen && !hasActivePass && (
                      <section
                        aria-label="Aturan Akses Superlingo Club"
                        className="mb-4 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-emerald-50/40 p-5 sm:p-6 shadow-sm space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0 shadow-xs">
                              <Lock className="w-5 h-5" />
                            </div>
                            <div className="space-y-1 min-w-0">
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                                Aturan Akses Superlingo Club
                              </p>
                              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                                Superlingo Club Khusus Akun Premium
                              </h2>
                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                Superlingo Club (Room Rame-Rame, Chat Privat 1-on-1, terjemahan otomatis lintas bahasa, &amp; Cek Kalimat AI) hanya tersedia untuk akun{" "}
                                <span className="font-bold text-slate-900">PREMIUM</span>. Akun versi Trial belum dapat mengakses Club — silakan upgrade sekarang untuk membuka fitur ini.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setClubPremiumRuleOpen(false)}
                            aria-label="Tutup kartu aturan Superlingo Club"
                            className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={handleOpenUpgradePage}
                            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                          >
                            <Crown className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
                            <span>Upgrade Sekarang</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setClubPremiumRuleOpen(false)}
                            className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            Tutup
                          </button>
                        </div>
                      </section>
                    )}

                    {isVerifyingAccountAccess ? (
                      <section className="rounded-3xl border border-slate-200 bg-white p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <div className="w-8 h-8 rounded-full border-4 border-sky-200 border-t-sky-500 animate-spin" />
                        <p className="text-sm font-bold text-slate-700">
                          Memverifikasi status akun Anda...
                        </p>
                      </section>
                    ) : isVerifiedAuthenticated ? (
                  clubViewOpen && hasActivePass ? (
                    <SuperlingoClubView
                      activeLanguage={activeLanguage}
                      isKidsMode={level === "kids"}
                      userName={
                        userProfile?.fullName ||
                        authUser?.displayName ||
                        undefined
                      }
                      userEmail={
                        userProfile?.email || authUser?.email || undefined
                      }
                      userPhotoDataUrl={userProfile?.photoDataUrl}
                      initialDeepLink={clubDeepLink}
                      onDeepLinkConsumed={() => setClubDeepLink(null)}
                      onBack={() => {
                        setClubViewOpen(false);
                        setClubDeepLink(null);
                      }}
                    />
                  ) : affiliateViewOpen && authUser ? (
                    <ErrorBoundary
                      key={`affiliate-boundary-${authUser.uid}-${dashboardRetryNonce}`}
                      onReset={() => {
                        setDashboardRetryNonce((prev) => prev + 1);
                      }}
                    >
                      <AffiliateDashboardView
                        key={`affiliate-${authUser.uid}-${dashboardRetryNonce}`}
                        uid={authUser.uid}
                        fullName={userProfile?.fullName || authUser.displayName}
                        email={userProfile?.email || authUser.email}
                        photoDataUrl={userProfile?.photoDataUrl}
                        onBack={() => setAffiliateViewOpen(false)}
                      />
                    </ErrorBoundary>
                  ) : (
                    <PersonalDashboard
                      profile={userProfile}
                      languageProgressList={languageProgressList}
                      activeLanguage={activeLanguage}
                      activePass={galaxyPass}
                      hasActivePass={hasActivePass}
                      isKidsMode={level === "kids"}
                      loading={dashboardLoading}
                      clubOnlineCount={clubOnlineCount}
                      clubSummaryLoading={clubSummaryLoading}
                      onSelectLanguage={handleSelectLanguageFromDashboard}
                      onStartLearning={() => setActiveTab("journey")}
                      onOpenSubscription={() => setCheckoutOpen(true)}
                      onOpenUpgradePage={handleOpenUpgradePage}
                      onOpenClub={() => {
                        setVideoLessonsViewOpen(false);
                        setAffiliateViewOpen(false);
                        if (level === "kids") {
                          setClubViewOpen(false);
                          setKidsClubNoticeOpen(true);
                          return;
                        }
                        setKidsClubNoticeOpen(false);
                        setClubViewOpen(true);
                      }}
                      onOpenVideoLessons={() => {
                        setClubViewOpen(false);
                        setAffiliateViewOpen(false);
                        setVideoLessonsViewOpen(true);
                      }}
                      isAffiliatePartner={Boolean(affiliateProfile?.active)}
                      onOpenAffiliate={() => {
                        if (affiliateProfile?.active) {
                          setClubViewOpen(false);
                          setVideoLessonsViewOpen(false);
                          setAffiliateViewOpen(true);
                        } else {
                          setAffiliateBannerOpen(true);
                        }
                      }}
                      earnedCertificates={earnedAdvanceCertificates}
                      onOpenCertificate={(rec) => setCertificateModalRecord(rec)}
                      onSignOut={handleSignOut}
                    />
                  )
                ) : hasActivePass && galaxyPass ? (
                  <div className="space-y-5">
                    <section className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-7 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 uppercase tracking-wide">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Status Paket: Aktif</span>
                          </div>
                          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                            {galaxyPass.planLabel || "Superlingo Pass"} Sudah Aktif
                          </h1>
                          <p className="text-xs sm:text-sm text-slate-600">
                            Akses penuh terbuka hingga{" "}
                            <span className="font-bold text-slate-900">
                              {new Date(galaxyPass.expiresAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>{" "}
                            ({formatCountdown(galaxyPass.expiresAt, now)}) · Ref {galaxyPass.orderRef}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateAppRoute("/", "journey")}
                          className="h-11 px-5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Mulai Belajar Sekarang
                        </button>
                      </div>
                    </section>

                    <section className="rounded-3xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                          <PlayCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                            Video Lessons · +3 XP / Video
                          </h2>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Pelajari klip singkat Business, Media, &amp; Social lengkap dengan audio native.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVideoLessonsViewOpen(true)}
                        className="min-h-[42px] px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                      >
                        Buka Video Lessons
                      </button>
                    </section>

                    <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
                      <p className="text-xs sm:text-sm font-bold text-slate-800">
                        Opsional: Hubungkan atau masuk ke akun Google / Email Anda untuk sinkronisasi progres antar perangkat
                      </p>
                      <AuthSection
                        externalError={authRedirectError}
                        onClearExternalError={() => setAuthRedirectError(null)}
                        blockedNotice={blockedAccountNotice}
                        onDismissBlockedNotice={() => setBlockedAccountNotice(null)}
                        onBlockedAccount={(message, blockedEmail) => {
                          setBlockedAccountNotice({ message, email: blockedEmail });
                          setAuthRedirectError(message);
                        }}
                        checkingRedirect={checkingRedirectAuth}
                        onAuthSuccess={() => setActiveTab("dashboard")}
                        onReRegistered={resetForFreshTrial}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <AuthSection
                      externalError={authRedirectError}
                      onClearExternalError={() => setAuthRedirectError(null)}
                      blockedNotice={blockedAccountNotice}
                      onDismissBlockedNotice={() => setBlockedAccountNotice(null)}
                      onBlockedAccount={(message, blockedEmail) => {
                        setBlockedAccountNotice({ message, email: blockedEmail });
                        setAuthRedirectError(message);
                      }}
                      checkingRedirect={checkingRedirectAuth}
                      onAuthSuccess={() => setActiveTab("dashboard")}
                      onReRegistered={resetForFreshTrial}
                    />
                    <section className="rounded-2xl border border-sky-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                          <PlayCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                            Video Lessons · +3 XP / Video
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Tonton modul video singkat Business, Media, &amp; Social secara ringan dan raih +3 XP.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVideoLessonsViewOpen(true)}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
                      >
                        <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Buka Video Lessons</span>
                      </button>
                    </section>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-emerald-950 leading-relaxed">
                        Sudah menyelesaikan pembayaran via Mayar? Konfirmasikan ke Admin melalui WhatsApp agar paket Premium segera diaktifkan.
                      </p>
                      <button
                        type="button"
                        onClick={() => openSpecialRoute("konfirmasi-pembayaran")}
                        className="h-9 px-3.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Konfirmasi Pembayaran</span>
                      </button>
                    </div>
                  </div>
                    )}
                  </>
                )}
              </ErrorBoundary>
            )}
          </main>

          {/* Right Rail: Daily Streak & Leaderboard (Wide Desktop) */}
          <aside className="hidden xl:block xl:col-span-3 sticky top-20 min-w-0 max-w-full">
            <StreakAndLeaderboard
              streak={streak}
              xp={xp}
              weekStreak={weekStreak}
              language={activeLanguage}
              compact
            />
          </aside>
        </div>

        <AppFooter />

        {/* Mobile Bottom Tab Bar (Thumb Zone) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 w-full max-w-full bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 grid grid-cols-5 items-center"
          aria-label="Primary mobile navigation"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "speak") {
                    setTutorScenario(null);
                  }
                  if (item.id === "dashboard") {
                    setClubViewOpen(false);
                    setAffiliateViewOpen(false);
                  }
                  setClubPremiumRuleOpen(false);
                  setVideoLessonsViewOpen(false);
                  setExamViewOpen(false);
                  setActiveTab(item.id);
                }}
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

        {hasActivePass && activeSectionQuiz !== null && activeJourneyUnits[activeSectionQuiz - 1] && (
          <SectionQuizModal
            language={activeLanguage}
            level={level}
            sectionNumber={activeSectionQuiz}
            sectionTitle={activeJourneyUnits[activeSectionQuiz - 1].title}
            nextSectionNumber={
              activeSectionQuiz < activeJourneyUnits.length ? activeSectionQuiz + 1 : null
            }
            nextSectionTitle={
              activeSectionQuiz < activeJourneyUnits.length
                ? activeJourneyUnits[activeSectionQuiz].title
                : null
            }
            alreadyPassed={passedSectionsForLanguage.includes(activeSectionQuiz)}
            onClose={() => setActiveSectionQuiz(null)}
            onPassQuiz={({ sectionNumber, scorePercent, xpBonus }) => {
              recordSectionQuizPass(sectionNumber, scorePercent);
              if (xpBonus > 0) {
                addXpAndCompleteNode(null, xpBonus, 2, scorePercent);
                pushProgressToCloud({
                  addedMinutes: 2,
                  nextScore: scorePercent,
                  addedXp: xpBonus,
                });
              }
              if (repeatNoticeSection === sectionNumber) {
                setRepeatNoticeSection(null);
              }
              if (level === "advanced") {
                const nextPassed = Array.from(
                  new Set([...passedSectionsForLanguage, sectionNumber])
                );
                checkAndAutoOpenAdvanceCert(completedForLanguage, nextPassed);
              }
            }}
            onContinueNextSection={(nextSecNum) => {
              setActiveSectionQuiz(null);
              setActiveTab("journey");
              if (nextSecNum) {
                window.setTimeout(() => {
                  document
                    .getElementById(`journey-section-${nextSecNum}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }, 80);
              }
            }}
            onRepeatSection={(secNum) => {
              setActiveSectionQuiz(null);
              setRepeatNoticeSection(secNum);
              setActiveTab("journey");
              window.setTimeout(() => {
                document
                  .getElementById(`journey-section-${secNum}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 80);
            }}
          />
        )}

        <CheckoutModal
          isOpen={checkoutOpen}
          onClose={handleCloseCheckout}
          language={activeLanguage}
          activePass={galaxyPass}
          hasActivePass={hasActivePass}
          isAuthenticated={isVerifiedAuthenticated}
          userUid={authUser?.uid}
          userEmail={authUser?.email || ""}
          userName={userProfile?.fullName || authUser?.displayName || ""}
          userWhatsapp={userProfile?.whatsapp || ""}
          onRequireAuth={() => {
            handleCloseCheckout();
            setActiveTab("dashboard");
          }}
          onActivatePass={handleActivatePass}
          onOpenPaymentConfirmation={() => {
            setCheckoutOpen(false);
            openSpecialRoute("konfirmasi-pembayaran");
          }}
        />

        <SuperlingoFunGame
          isOpen={funGameOpen}
          language={activeLanguage}
          level={level}
          onChangeLevel={handleChangeLevel}
          onClose={() => setFunGameOpen(false)}
          onAwardXp={handleFunGameXpAwarded}
        />

        <Regular3MonthsPromoBanner
          isOpen={
            regular3mBannerOpen &&
            !hasActivePass &&
            !checkoutOpen &&
            !regular3mBenefitOpen &&
            !isAdminRoute &&
            !isAdminNotifTestRoute &&
            !isPaymentSuccessRoute &&
            !isPaymentConfirmationRoute
          }
          onClose={handleCloseRegular3mBanner}
          onTakePromo={handleTakeRegular3mPromo}
        />

        <Regular3MonthsBenefitModal
          isOpen={regular3mBenefitOpen}
          onClose={() => setRegular3mBenefitOpen(false)}
          userEmail={authUser?.email || ""}
          userName={userProfile?.fullName || authUser?.displayName || ""}
        />

        <UpgradePromoModal
          isOpen={
            promoBannerState.isOpen &&
            !regular3mBannerOpen &&
            !regular3mBenefitOpen &&
            !hasActivePass &&
            !checkoutOpen &&
            !isAdminRoute &&
            !isAdminNotifTestRoute &&
            !isPaymentSuccessRoute &&
            !isPaymentConfirmationRoute
          }
          reason={promoBannerState.reason}
          onClose={handleClosePromoBanner}
          onUpgradeClick={handleUpgradeBannerClick}
        />

        <AffiliateBannerModal
          isOpen={affiliateBannerOpen && Boolean(isVerifiedAuthenticated && authUser)}
          fullName={userProfile?.fullName || authUser?.displayName}
          email={userProfile?.email || authUser?.email}
          uid={authUser?.uid}
          onClose={() => setAffiliateBannerOpen(false)}
          onActivate={async () => {
            if (!authUser) return;
            const created = await activatePartnerAccount({
              uid: authUser.uid,
              fullName: userProfile?.fullName || authUser.displayName,
              email: userProfile?.email || authUser.email,
            });
            setAffiliateProfile(created);
            void syncPartnerToBackend({
              partnerCode: created.partnerCode,
              displayName: created.displayName,
            });
            setAffiliateBannerOpen(false);
            setClubViewOpen(false);
            setVideoLessonsViewOpen(false);
            setAffiliateViewOpen(true);
            setActiveTab("dashboard");
          }}
        />

        <AdvanceCertificateModal
          isOpen={Boolean(certificateModalRecord)}
          record={certificateModalRecord}
          onClose={() => setCertificateModalRecord(null)}
        />

        {exitConfirmModalNode}
      </div>
    </ErrorBoundary>
  );
}

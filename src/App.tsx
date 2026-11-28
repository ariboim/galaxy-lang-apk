import { useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Flame,
  Globe,
  Lock,
  MessageCircle,
  Trophy,
  Zap,
} from "lucide-react";
import { BasicFoundationModal } from "./components/BasicFoundationModal";
import { CheckoutModal, formatCountdown } from "./components/CheckoutModal";
import { DemoControls } from "./components/DemoControls";
import { HeadsetTipCard } from "./components/HeadsetTipCard";
import { JourneyPath } from "./components/JourneyPath";
import { LanguagePicker } from "./components/LanguagePickerModal";
import { LessonPracticeModal } from "./components/LessonPracticeModal";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { StreakAndLeaderboard } from "./components/StreakAndLeaderboard";
import { StudyReminderBanner } from "./components/StudyReminderBanner";
import { StudyScheduleModal } from "./components/StudyScheduleModal";
import { TutorConversationView } from "./components/TutorConversationView";
import { useGalaxyState } from "./hooks/useGalaxyState";
import type { AppTab, JourneyNode, LanguageItem } from "./types";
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
    hasActivePass,
    isTrialAvailable,
    isPaywalled,
    galaxyPass,
    xp,
    streak,
    weekStreak,
    completedForLanguage,
    activeSchedule,
    hasSavedSchedule,
    saveStudySchedule,
    demoModeState,
    markTrialUsed,
    addXpAndCompleteNode,
    activatePass,
    setDemoState,
  } = useGalaxyState();

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (param === "journey" || param === "speak" || param === "leaderboard" || param === "languages") {
        return param;
      }
    } catch {
      // ignore URL errors
    }
    return "journey";
  });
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
      return sessionStorage.getItem("galaxy_headset_tip_dismissed") !== "true";
    } catch {
      return true;
    }
  });
  const [activeReminderTime, setActiveReminderTime] = useState<string | null>(null);
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null);
  const lastFiredKeyRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const [logoFailed, setLogoFailed] = useState(false);

  const handleDismissHeadsetTip = () => {
    setShowHeadsetTip(false);
    try {
      sessionStorage.setItem("galaxy_headset_tip_dismissed", "true");
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectTargetLanguage = (lang: LanguageItem) => {
    setSelectedLangCode(lang.code);
    setActiveTab("journey");
    setOpenedScheduleFromLangSwitch(true);
    setScheduleModalOpen(true);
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
    if (isPaywalled && !completedForLanguage.includes(node.id)) {
      setCheckoutOpen(true);
      return;
    }

    if (node.kind === "chest") {
      addXpAndCompleteNode(node.id, node.xpReward);
      if (isTrialAvailable && !hasActivePass) {
        markTrialUsed();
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

  const handleLessonComplete = (nodeId: string, earnedXp: number) => {
    addXpAndCompleteNode(nodeId, earnedXp);
    if (isTrialAvailable && !hasActivePass) {
      markTrialUsed();
    }
    setActiveLessonNode(null);
  };

  const navItems: { id: AppTab; label: string; icon: typeof Compass }[] = [
    { id: "journey", label: "Learn", icon: Compass },
    { id: "speak", label: "AI Tutor", icon: MessageCircle },
    { id: "leaderboard", label: "Ranks", icon: Trophy },
    { id: "languages", label: "Languages", icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900 pb-20 lg:pb-8">
      {/* Top Status Bar */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-4">
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("journey")}
              aria-label="Galaxy — Kembali ke Beranda"
              className="group flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
            >
              {!logoFailed ? (
                <span className="w-12 h-12 sm:w-14 sm:h-14 overflow-hidden flex items-center justify-center rounded-xl shrink-0">
                  <img
                    src="/assets/aistudio/logogalaxy_d6c403e6"
                    alt="Galaxy — AI language tutor partner"
                    onError={() => setLogoFailed(true)}
                    className="w-[112%] h-[112%] max-w-none object-contain shrink-0 mix-blend-multiply select-none transition-transform duration-200 group-hover:scale-[1.04]"
                  />
                </span>
              ) : (
                <span className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-sky-600 whitespace-nowrap">
                  Galaxy
                </span>
              )}
            </button>
          </div>

          {/* Active Language + Streak + XP + Trial/Pass Status */}
          <div className="flex items-center gap-1 sm:gap-4 shrink-0">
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
              className="h-9 sm:h-10 px-1.5 sm:px-2.5 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-600 tabular-nums whitespace-nowrap shrink-0"
              title="Daily Streak"
            >
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>{streak}</span>
            </div>

            <div
              className="h-9 sm:h-10 px-1.5 sm:px-2.5 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-sky-600 tabular-nums whitespace-nowrap shrink-0"
              title="Total XP"
            >
              <Zap className="w-4 h-4 fill-sky-500 text-sky-500" />
              <span>{xp} XP</span>
            </div>

            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className={`h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-2xl text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-all cursor-pointer ${
                hasActivePass
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  : isTrialAvailable
                    ? "bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                    : "bg-sky-500 text-white border-b-2 border-sky-700 hover:bg-sky-600"
              }`}
            >
              {hasActivePass ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Galaxy Pass</span>
                  <span className="md:hidden">Active</span>
                </>
              ) : isTrialAvailable ? (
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
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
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
          </nav>

          {/* Subscription Status Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            {hasActivePass && galaxyPass ? (
              <>
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-extrabold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{galaxyPass.planLabel || "Galaxy Pass"} Aktif</span>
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
            ) : (
              <>
                <p className="text-xs font-bold text-sky-700">
                  {isTrialAvailable ? "1x Free Trial Available" : "Free Trial Completed"}
                </p>
                <h3 className="text-base font-extrabold text-slate-900">
                  Galaxy Pass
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
                  {isTrialAvailable ? "Lihat Paket Berlangganan" : "Berlangganan · Mulai Rp 150.000"}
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

          {showHeadsetTip && (
            <HeadsetTipCard
              language={activeLanguage}
              onDismiss={handleDismissHeadsetTip}
            />
          )}

          {activeTab === "journey" && (
            <JourneyPath
              language={activeLanguage}
              level={level}
              onChangeLevel={setLevel}
              completedNodeIds={completedForLanguage}
              isTrialAvailable={isTrialAvailable}
              isPaywalled={isPaywalled}
              hasActivePass={hasActivePass}
              onSelectNode={handleSelectJourneyNode}
              onOpenPaywall={() => setCheckoutOpen(true)}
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
              isTrialAvailable={isTrialAvailable}
              isPaywalled={isPaywalled}
              hasActivePass={hasActivePass}
              onConsumeTrial={markTrialUsed}
              onAwardXp={(earned) => addXpAndCompleteNode(null, earned)}
              onOpenPaywall={() => setCheckoutOpen(true)}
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
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 grid grid-cols-4 items-center"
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
              className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer ${
                active ? "text-sky-600" : "text-slate-500"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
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

      {activeLessonNode && activeLessonNode.kind.startsWith("basics-") && (
        <BasicFoundationModal
          node={activeLessonNode}
          language={activeLanguage}
          isTrialSession={isTrialAvailable && !hasActivePass}
          onClose={() => setActiveLessonNode(null)}
          onComplete={handleLessonComplete}
        />
      )}

      {activeLessonNode && !activeLessonNode.kind.startsWith("basics-") && (
        <LessonPracticeModal
          node={activeLessonNode}
          language={activeLanguage}
          level={level}
          isTrialSession={isTrialAvailable && !hasActivePass}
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
        onActivatePass={activatePass}
      />

      <DemoControls
        currentState={demoModeState}
        onSelectState={setDemoState}
        onOpenPaywall={() => setCheckoutOpen(true)}
      />
    </div>
  );
}

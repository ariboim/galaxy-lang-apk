import { useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  AlertTriangle,
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  LogOut,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  deleteStudyScheduleFromGoogleCalendar,
  getCalendarAccessToken,
  googleCalendarSignIn,
  initCalendarAuth,
  logoutCalendar,
  syncStudyScheduleToGoogleCalendar,
} from "../services/googleCalendar";
import type { LanguageItem, StudySchedule } from "../types";
import {
  formatNextSessionLabel,
  formatStudyDaysSummary,
  playStudyAlarmChime,
  requestStudyNotificationPermission,
  sendStudyBrowserNotification,
  STUDY_DAYS_ID,
} from "../utils/alarm";

interface StudyScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageItem;
  initialSchedule: StudySchedule;
  openedFromLanguageSwitch?: boolean;
  onSaveSchedule: (schedule: StudySchedule) => void;
}

const TIME_PRESETS = ["07:00", "12:30", "19:30", "21:00"];
const DURATION_OPTIONS = [15, 20, 30, 45];
const REMINDER_OPTIONS = [
  { minutes: 0, label: "Tepat waktu" },
  { minutes: 10, label: "10 mnt sebelum" },
  { minutes: 15, label: "15 mnt sebelum" },
  { minutes: 30, label: "30 mnt sebelum" },
];

type PendingCalendarAction = "create" | "update" | "delete" | null;

export function StudyScheduleModal({
  isOpen,
  onClose,
  language,
  initialSchedule,
  openedFromLanguageSwitch = false,
  onSaveSchedule,
}: StudyScheduleModalProps) {
  const [days, setDays] = useState<number[]>(initialSchedule.days);
  const [time, setTime] = useState<string>(initialSchedule.time);
  const [durationMinutes, setDurationMinutes] = useState<number>(initialSchedule.durationMinutes);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<number>(
    initialSchedule.reminderMinutesBefore
  );
  const [browserAlarmEnabled, setBrowserAlarmEnabled] = useState<boolean>(
    initialSchedule.browserAlarmEnabled
  );
  const [calendarEventId, setCalendarEventId] = useState<string | undefined>(
    initialSchedule.calendarEventId
  );
  const [calendarEventLink, setCalendarEventLink] = useState<string | undefined>(
    initialSchedule.calendarEventLink
  );
  const [calendarSyncedAt, setCalendarSyncedAt] = useState<number | undefined>(
    initialSchedule.calendarSyncedAt
  );

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getCalendarAccessToken()));
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingCalendarAction>(null);
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
    return Notification.permission;
  });
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  useEffect(() => {
    setDays(initialSchedule.days);
    setTime(initialSchedule.time);
    setDurationMinutes(initialSchedule.durationMinutes);
    setReminderMinutesBefore(initialSchedule.reminderMinutesBefore);
    setBrowserAlarmEnabled(initialSchedule.browserAlarmEnabled);
    setCalendarEventId(initialSchedule.calendarEventId);
    setCalendarEventLink(initialSchedule.calendarEventLink);
    setCalendarSyncedAt(initialSchedule.calendarSyncedAt);
    setPendingAction(null);
    setStatusMessage(null);
  }, [initialSchedule, language.code, isOpen]);

  useEffect(() => {
    const unsubscribe = initCalendarAuth(
      (user) => {
        setGoogleUser(user);
        setHasToken(true);
      },
      (user) => {
        setGoogleUser(user);
        setHasToken(Boolean(getCalendarAccessToken()));
      }
    );
    return () => unsubscribe();
  }, []);

  const draftSchedule: StudySchedule = useMemo(
    () => ({
      languageCode: language.code,
      days,
      time,
      durationMinutes,
      reminderMinutesBefore,
      browserAlarmEnabled,
      updatedAt: Date.now(),
      calendarEventId,
      calendarEventLink,
      calendarSyncedAt,
    }),
    [
      language.code,
      days,
      time,
      durationMinutes,
      reminderMinutesBefore,
      browserAlarmEnabled,
      calendarEventId,
      calendarEventLink,
      calendarSyncedAt,
    ]
  );

  if (!isOpen) return null;

  const toggleDay = (dayIdx: number) => {
    setDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx]
    );
  };

  const handleToggleBrowserAlarm = async () => {
    const nextValue = !browserAlarmEnabled;
    setBrowserAlarmEnabled(nextValue);
    if (nextValue) {
      const permission = await requestStudyNotificationPermission();
      setNotifStatus(permission);
      if (permission === "granted") {
        setStatusMessage({
          type: "success",
          text: "Alarm kedisiplinan & notifikasi browser aktif.",
        });
      } else {
        setStatusMessage({
          type: "info",
          text: "Alarm suara & pengingat di dalam aplikasi aktif (notifikasi sistem dibatasi browser).",
        });
      }
    }
  };

  const handleTestAlarm = async () => {
    playStudyAlarmChime();
    const permission = await requestStudyNotificationPermission();
    setNotifStatus(permission);
    sendStudyBrowserNotification(
      `Tes Alarm Belajar ${language.name} ${language.flag}`,
      `Waktunya latihan ${durationMinutes} menit di Superlingo!`
    );
    setStatusMessage({
      type: "success",
      text: `Alarm tes berbunyi! Jadwal aktif: ${formatStudyDaysSummary(days)} pukul ${time}.`,
    });
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setStatusMessage(null);
    try {
      const { user } = await googleCalendarSignIn();
      setGoogleUser(user);
      setHasToken(true);
      setStatusMessage({
        type: "success",
        text: `Terhubung sebagai ${user.email || user.displayName || "Akun Google"}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menghubungkan Google Calendar. Coba lagi.",
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogoutGoogle = async () => {
    await logoutCalendar();
    setGoogleUser(null);
    setHasToken(false);
    setPendingAction(null);
    setStatusMessage({
      type: "info",
      text: "Sesi Google Calendar diputus.",
    });
  };

  const handleSaveLocalOnly = () => {
    if (days.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Pilih minimal 1 hari belajar efektif terlebih dahulu.",
      });
      return;
    }
    onSaveSchedule(draftSchedule);
    onClose();
  };

  const handleRequestCalendarAction = (action: PendingCalendarAction) => {
    if (action !== "delete" && days.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Pilih minimal 1 hari belajar efektif sebelum menjadwalkan.",
      });
      return;
    }
    if (!hasToken) {
      setStatusMessage({
        type: "error",
        text: "Silakan masuk dengan Google terlebih dahulu untuk mengakses Google Calendar.",
      });
      return;
    }
    setPendingAction(action);
  };

  const handleConfirmCalendarAction = async () => {
    if (!pendingAction) return;
    setIsSyncingCalendar(true);
    setStatusMessage(null);

    try {
      if (pendingAction === "delete") {
        if (calendarEventId) {
          await deleteStudyScheduleFromGoogleCalendar(calendarEventId);
        }
        const cleared: StudySchedule = {
          ...draftSchedule,
          calendarEventId: undefined,
          calendarEventLink: undefined,
          calendarSyncedAt: undefined,
        };
        setCalendarEventId(undefined);
        setCalendarEventLink(undefined);
        setCalendarSyncedAt(undefined);
        onSaveSchedule(cleared);
        setPendingAction(null);
        setStatusMessage({
          type: "success",
          text: "Jadwal belajar berhasil dihapus dari Google Calendar.",
        });
      } else {
        const result = await syncStudyScheduleToGoogleCalendar(language, draftSchedule);
        const synced: StudySchedule = {
          ...draftSchedule,
          calendarEventId: result.id,
          calendarEventLink: result.htmlLink,
          calendarSyncedAt: Date.now(),
        };
        setCalendarEventId(result.id);
        setCalendarEventLink(result.htmlLink);
        setCalendarSyncedAt(synced.calendarSyncedAt);
        onSaveSchedule(synced);
        setPendingAction(null);
        setStatusMessage({
          type: "success",
          text:
            pendingAction === "update"
              ? "Jadwal & alarm Google Calendar berhasil diperbarui!"
              : "Jadwal belajar & alarm berhasil ditambahkan ke Google Calendar!",
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan sinkronisasi.";
      if (message === "AUTH_REQUIRED") {
        setHasToken(false);
        setPendingAction(null);
        setStatusMessage({
          type: "error",
          text: "Sesi Google Calendar berakhir. Klik Sign in with Google untuk menghubungkan ulang.",
        });
      } else {
        setStatusMessage({
          type: "error",
          text: message,
        });
      }
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Atur Jadwal Belajar dan Alarm"
    >
      <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-gradient-to-r from-sky-50/90 via-white to-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
              <span>{language.flag}</span>
              <span>Target Bahasa: {language.name}</span>
              {openedFromLanguageSwitch && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Langkah Disiplin Belajar</span>
                </>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
              Jadwal Belajar Efektif & Alarm
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih hari & jam belajar rutin agar progres {language.name} tetap konsisten.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan jadwal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 1. Hari Belajar Efektif */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                1. Pilih Hari Belajar Efektif
              </label>
              <span className="text-xs font-bold text-sky-700">
                {days.length} hari/minggu
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setDays([1, 3, 5])}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 transition-colors cursor-pointer"
              >
                3x Efektif (Sen, Rab, Jum)
              </button>
              <button
                type="button"
                onClick={() => setDays([1, 2, 3, 4, 5])}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 transition-colors cursor-pointer"
              >
                Hari Kerja (Sen–Jum)
              </button>
              <button
                type="button"
                onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 transition-colors cursor-pointer"
              >
                Setiap Hari
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {STUDY_DAYS_ID.map((day) => {
                const selected = days.includes(day.index);
                return (
                  <button
                    key={day.index}
                    type="button"
                    onClick={() => toggleDay(day.index)}
                    aria-pressed={selected}
                    className={`min-h-[48px] rounded-2xl border-2 flex flex-col items-center justify-center text-xs font-extrabold transition-all cursor-pointer ${
                      selected
                        ? "bg-sky-500 border-sky-600 text-white shadow-xs"
                        : "bg-white border-slate-200 text-slate-600 hover:border-sky-300"
                    }`}
                  >
                    <span>{day.short}</span>
                    {selected && <Check className="w-3.5 h-3.5 mt-0.5 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Jam & Durasi Belajar */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>2. Jam Belajar</span>
              </div>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value || "19:30")}
                aria-label="Jam belajar"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-base font-extrabold text-slate-900 tabular-nums focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
              <div className="flex flex-wrap gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTime(preset)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      time === preset
                        ? "bg-sky-500 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
                <Bell className="w-4 h-4 text-sky-600" />
                <span>Durasi & Alarm Pengingat</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {DURATION_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      durationMinutes === mins
                        ? "bg-sky-500 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>

              <select
                value={reminderMinutesBefore}
                onChange={(e) => setReminderMinutesBefore(Number(e.target.value))}
                aria-label="Waktu pengingat sebelum belajar"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option key={opt.minutes} value={opt.minutes}>
                    Alarm: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 3. Alarm Kedisiplinan Dalam Aplikasi & Browser */}
          <section className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <BellRing className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Alarm & Reminder Kedisiplinan
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Jadwal berikutnya:{" "}
                    <span className="font-bold text-slate-900">
                      {formatNextSessionLabel(draftSchedule)}
                    </span>{" "}
                    · Notifikasi:{" "}
                    <span className="font-semibold">
                      {notifStatus === "granted"
                        ? "Diizinkan"
                        : notifStatus === "denied"
                          ? "Diblokir browser (alarm dalam aplikasi tetap aktif)"
                          : "Siap diminta"}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={browserAlarmEnabled}
                onClick={handleToggleBrowserAlarm}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold shrink-0 cursor-pointer transition-colors ${
                  browserAlarmEnabled
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {browserAlarmEnabled ? "Alarm ON" : "Alarm OFF"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTestAlarm}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Tes Bunyi Alarm</span>
              </button>
              <span className="text-[11px] text-slate-500">
                Membunyikan nada pengingat & mengirim notifikasi percobaan.
              </span>
            </div>
          </section>

          {/* 4. Integrasi Google Calendar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Calendar className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Hubungkan ke Google Calendar
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Jadwal mingguan berulang + alarm pop-up otomatis masuk ke kalender HP/akun Google kamu.
                  </p>
                </div>
              </div>
              {calendarEventId && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tersinkron</span>
                </span>
              )}
            </div>

            {!hasToken ? (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="inline-flex items-center gap-3 h-11 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isSigningIn ? "Menghubungkan..." : "Sign in with Google"}</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Hanya meminta izin acara Google Calendar atas persetujuanmu.
                </span>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-200">
                  <span className="font-semibold text-slate-700 truncate">
                    Akun terhubung: {googleUser?.email || googleUser?.displayName || "Google User"}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogoutGoogle}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-bold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Putuskan</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestCalendarAction(calendarEventId ? "update" : "create")
                    }
                    disabled={isSyncingCalendar}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 cursor-pointer disabled:opacity-60"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>
                      {calendarEventId
                        ? "Perbarui Jadwal di Google Calendar"
                        : "Tambahkan ke Google Calendar"}
                    </span>
                  </button>

                  {calendarEventId && (
                    <button
                      type="button"
                      onClick={() => handleRequestCalendarAction("delete")}
                      disabled={isSyncingCalendar}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus dari Calendar</span>
                    </button>
                  )}

                  {calendarEventLink && (
                    <a
                      href={calendarEventLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <span>Lihat di Calendar</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Explicit Confirmation Dialog for Google Calendar Mutations */}
          {pendingAction && (
            <section
              role="alertdialog"
              aria-label="Konfirmasi Perubahan Google Calendar"
              className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs text-slate-800">
                  <p className="font-extrabold text-sm text-slate-900">
                    {pendingAction === "delete"
                      ? `Hapus jadwal belajar ${language.name} dari Google Calendar?`
                      : pendingAction === "update"
                        ? `Perbarui jadwal belajar ${language.name} di Google Calendar?`
                        : `Buat acara rutin baru di Google Calendar?`}
                  </p>
                  {pendingAction === "delete" ? (
                    <p>
                      Acara berulang <strong>Superlingo Belajar {language.name}</strong> akan dihapus
                      dari kalender utama Google milikmu. Jadwal lokal di Superlingo tetap tersimpan.
                    </p>
                  ) : (
                    <p>
                      Acara <strong>Superlingo Belajar {language.name} {language.flag}</strong> akan{" "}
                      {pendingAction === "update" ? "diperbarui" : "ditambahkan"} setiap{" "}
                      <strong>{formatStudyDaysSummary(days)}</strong> pukul{" "}
                      <strong>{time}</strong> ({durationMinutes} menit) dengan alarm pop-up{" "}
                      <strong>
                        {reminderMinutesBefore > 0
                          ? `${reminderMinutesBefore} menit sebelum & tepat waktu`
                          : "tepat waktu"}
                      </strong>
                      .
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  disabled={isSyncingCalendar}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCalendarAction}
                  disabled={isSyncingCalendar}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer disabled:opacity-60 ${
                    pendingAction === "delete"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-sky-600 hover:bg-sky-700"
                  }`}
                >
                  {isSyncingCalendar
                    ? "Memproses..."
                    : pendingAction === "delete"
                      ? "Ya, Hapus Acara"
                      : "Ya, Konfirmasi & Simpan"}
                </button>
              </div>
            </section>
          )}

          {statusMessage && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-semibold border ${
                statusMessage.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : statusMessage.type === "error"
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : "bg-sky-50 border-sky-200 text-sky-800"
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {openedFromLanguageSwitch ? "Nanti Saja" : "Tutup"}
          </button>

          <button
            type="button"
            onClick={handleSaveLocalOnly}
            className="px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
          >
            Simpan Jadwal & Alarm
          </button>
        </div>
      </div>
    </div>
  );
}

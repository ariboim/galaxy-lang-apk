import type { StudySchedule } from "../types";

export const STUDY_DAYS_ID = [
  { index: 1, short: "Sen", label: "Senin", rrule: "MO" },
  { index: 2, short: "Sel", label: "Selasa", rrule: "TU" },
  { index: 3, short: "Rab", label: "Rabu", rrule: "WE" },
  { index: 4, short: "Kam", label: "Kamis", rrule: "TH" },
  { index: 5, short: "Jum", label: "Jumat", rrule: "FR" },
  { index: 6, short: "Sab", label: "Sabtu", rrule: "SA" },
  { index: 0, short: "Min", label: "Minggu", rrule: "SU" },
] as const;

export function createDefaultSchedule(languageCode: string): StudySchedule {
  return {
    languageCode,
    days: [1, 3, 5], // Sen, Rab, Jum
    time: "19:30",
    durationMinutes: 20,
    reminderMinutesBefore: 10,
    browserAlarmEnabled: true,
    updatedAt: Date.now(),
  };
}

export function formatStudyDaysSummary(days: number[]): string {
  if (!days || days.length === 0) return "Belum dipilih";
  if (days.length === 7) return "Setiap Hari";
  const ordered = STUDY_DAYS_ID.filter((d) => days.includes(d.index));
  return ordered.map((d) => d.short).join(", ");
}

export function getNextSessionDate(days: number[], time: string, fromDate = new Date()): Date | null {
  if (!days || days.length === 0) return null;
  const [hourStr, minuteStr] = time.split(":");
  const hours = Number(hourStr);
  const minutes = Number(minuteStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(fromDate);
    candidate.setDate(fromDate.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (days.includes(candidate.getDay()) && candidate.getTime() > fromDate.getTime()) {
      return candidate;
    }
  }
  return null;
}

export function formatNextSessionLabel(schedule: StudySchedule): string {
  const next = getNextSessionDate(schedule.days, schedule.time);
  if (!next) return "Pilih minimal 1 hari belajar";
  const dayMeta = STUDY_DAYS_ID.find((d) => d.index === next.getDay());
  const now = new Date();
  const isToday =
    next.getFullYear() === now.getFullYear() &&
    next.getMonth() === now.getMonth() &&
    next.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    next.getFullYear() === tomorrow.getFullYear() &&
    next.getMonth() === tomorrow.getMonth() &&
    next.getDate() === tomorrow.getDate();

  const prefix = isToday ? "Hari ini" : isTomorrow ? "Besok" : dayMeta?.label ?? "";
  return `${prefix}, ${schedule.time}`;
}

export function playStudyAlarmChime(): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 bright chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.48);
    });
  } catch {
    // Audio playback may be blocked until user interaction
  }
}

export async function requestStudyNotificationPermission(): Promise<
  "granted" | "denied" | "default" | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") {
    return "granted";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendStudyBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      tag: "superlingo-study-alarm",
    });
    return true;
  } catch {
    return false;
  }
}

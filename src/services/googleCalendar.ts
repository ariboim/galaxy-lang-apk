import { getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";
import type { LanguageItem, StudySchedule } from "../types";
import { getNextSessionDate, STUDY_DAYS_ID } from "../utils/alarm";

export const SCOPES = ["https://www.googleapis.com/auth/calendar.events"];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface GoogleCalendarEventResult {
  id: string;
  htmlLink?: string;
  summary?: string;
}

export function initCalendarAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
}

export async function googleCalendarSignIn(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Token akses Google Calendar tidak diterima. Coba login ulang.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCalendarAccessToken(): string | null {
  return cachedAccessToken;
}

export async function logoutCalendar(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

function formatLocalDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:00`;
}

function buildCalendarEventPayload(language: LanguageItem, schedule: StudySchedule) {
  const startDate =
    getNextSessionDate(schedule.days, schedule.time) ?? new Date(Date.now() + 60 * 60 * 1000);
  const endDate = new Date(startDate.getTime() + schedule.durationMinutes * 60 * 1000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";

  const byDays = STUDY_DAYS_ID.filter((d) => schedule.days.includes(d.index)).map((d) => d.rrule);

  const overrides =
    schedule.reminderMinutesBefore > 0
      ? [
          { method: "popup", minutes: schedule.reminderMinutesBefore },
          { method: "popup", minutes: 0 },
        ]
      : [{ method: "popup", minutes: 0 }];

  return {
    summary: `Galaxy Belajar ${language.name} ${language.flag}`,
    description: `Sesi belajar disiplin bahasa ${language.name} (${language.nativeName}) selama ${schedule.durationMinutes} menit di Galaxy AI Tutor. Jaga streak harianmu!`,
    start: {
      dateTime: formatLocalDateTime(startDate),
      timeZone,
    },
    end: {
      dateTime: formatLocalDateTime(endDate),
      timeZone,
    },
    recurrence: byDays.length > 0 ? [`RRULE:FREQ=WEEKLY;BYDAY=${byDays.join(",")}`] : undefined,
    reminders: {
      useDefault: false,
      overrides,
    },
  };
}

export async function syncStudyScheduleToGoogleCalendar(
  language: LanguageItem,
  schedule: StudySchedule
): Promise<GoogleCalendarEventResult> {
  const token = getCalendarAccessToken();
  if (!token) {
    throw new Error("AUTH_REQUIRED");
  }

  const payload = buildCalendarEventPayload(language, schedule);
  const baseUrl = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

  if (schedule.calendarEventId) {
    const patchRes = await fetch(
      `${baseUrl}/${encodeURIComponent(schedule.calendarEventId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (patchRes.status === 401) {
      cachedAccessToken = null;
      throw new Error("AUTH_REQUIRED");
    }

    if (patchRes.ok) {
      return (await patchRes.json()) as GoogleCalendarEventResult;
    }

    // If old event was deleted by user externally, create a fresh one below
    if (patchRes.status !== 404 && patchRes.status !== 410) {
      const errBody = await patchRes.json().catch(() => ({}));
      throw new Error(errBody?.error?.message || "Gagal memperbarui jadwal di Google Calendar.");
    }
  }

  const createRes = await fetch(baseUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (createRes.status === 401) {
    cachedAccessToken = null;
    throw new Error("AUTH_REQUIRED");
  }

  if (!createRes.ok) {
    const errBody = await createRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || "Gagal membuat jadwal di Google Calendar.");
  }

  return (await createRes.json()) as GoogleCalendarEventResult;
}

export async function deleteStudyScheduleFromGoogleCalendar(eventId: string): Promise<void> {
  const token = getCalendarAccessToken();
  if (!token) {
    throw new Error("AUTH_REQUIRED");
  }

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error("AUTH_REQUIRED");
  }

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || "Gagal menghapus jadwal dari Google Calendar.");
  }
}

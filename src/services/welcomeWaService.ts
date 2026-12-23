import { isValidWhatsApp628 } from "../../shared/whatsapp";
import { buildApiUrl } from "../lib/api";
import { auth } from "../lib/firebase";

const WELCOME_WA_SENT_STORAGE_PREFIX = "superlingo_welcome_wa_sent_v1:";
const inFlightClientKeys = new Set<string>();

function readConfiguredWelcomeWaEndpoint(): string {
  const override = (
    (import.meta.env.VITE_WELCOME_WA_WORKER_URL as string | undefined) || ""
  ).trim();
  if (override) {
    try {
      const parsed = new URL(override);
      if (
        parsed.protocol === "https:" &&
        (parsed.hostname === "www.superlingo.my.id" ||
          parsed.hostname === "superlingo.my.id" ||
          parsed.hostname.endsWith(".workers.dev"))
      ) {
        return parsed.toString();
      }
    } catch {
      // Fall back to same-origin /api/welcome-wa
    }
  }
  return buildApiUrl("/api/welcome-wa");
}

function makeDedupStorageKey(uid: string, whatsapp: string): string {
  return `${WELCOME_WA_SENT_STORAGE_PREFIX}${uid}:${whatsapp}`;
}

function hasSentLocally(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function markSentLocally(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

export async function sendWelcomeWhatsAppNonBlocking(params: {
  uid: string;
  nama: string;
  whatsapp: string | null | undefined;
  referralCode?: string | null;
}): Promise<{ sent: boolean; duplicate?: boolean }> {
  try {
    const cleanUid = (params.uid || "").trim();
    const cleanWa = (params.whatsapp || "").trim();
    if (!cleanUid || !isValidWhatsApp628(cleanWa)) {
      return { sent: false };
    }

    const storageKey = makeDedupStorageKey(cleanUid, cleanWa);
    if (inFlightClientKeys.has(storageKey) || hasSentLocally(storageKey)) {
      return { sent: false, duplicate: true };
    }

    const user = auth.currentUser;
    if (!user || user.uid !== cleanUid) {
      return { sent: false };
    }

    const idToken = await user.getIdToken();
    if (!idToken) {
      return { sent: false };
    }

    const cleanName = (params.nama || "").trim().slice(0, 100) || "Kak";
    const cleanReferral = (params.referralCode || "")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 40);

    inFlightClientKeys.add(storageKey);
    try {
      const endpoint = readConfiguredWelcomeWaEndpoint();
      const res = await fetch(endpoint, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          nama: cleanName,
          whatsapp: cleanWa,
          ...(cleanReferral ? { referralCode: cleanReferral } : {}),
        }),
      });

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        sent?: boolean;
        duplicate?: boolean;
      } | null;

      if (res.ok && json?.ok && (json.sent || json.duplicate)) {
        markSentLocally(storageKey);
        return { sent: Boolean(json.sent), duplicate: Boolean(json.duplicate) };
      }
      return { sent: false };
    } finally {
      inFlightClientKeys.delete(storageKey);
    }
  } catch {
    // Non-blocking: never disrupt signup if Fonnte/network fails
    return { sent: false };
  }
}

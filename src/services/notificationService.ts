import { buildApiUrl } from "../lib/api";
import { auth, firebaseApp } from "../lib/firebase";
import type {
  ClubChannelType,
  NotificationConfigResponse,
  NotificationStatusResponse,
} from "../types";

export interface EnablePushResult {
  ok: boolean;
  permission: NotificationPermission | "unsupported";
  subscribedOnServer: boolean;
  localOnly?: boolean;
  deviceCount?: number;
  message: string;
}

export interface CapturedPushTarget {
  ok: boolean;
  permission: NotificationPermission | "unsupported";
  subscription: PushSubscriptionJSON | null;
  fcmToken: string;
  tokenDisplay: string;
  message: string;
}

export interface PushPreviewPayload {
  title: string;
  body: string;
  tag: string;
  url: string;
  channelType: ClubChannelType;
  messageId: string;
  senderUid?: string;
  senderName?: string;
  peerUid?: string;
  peerName?: string;
  peerLang?: string;
  isTest?: boolean;
}

let cachedPublicConfig: NotificationConfigResponse | null = null;
let cachedConfigAtMs = 0;

export function isPushSupportedInBrowser(): boolean {
  if (typeof window === "undefined") return false;
  return "Notification" in window && "serviceWorker" in navigator;
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | "unsupported" {
  if (!isPushSupportedInBrowser()) return "unsupported";
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getFirebaseIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) return "";
  try {
    return await user.getIdToken();
  } catch {
    return "";
  }
}

function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Browser";
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return "Android Web";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS Web";
  if (/Windows/i.test(ua)) return "Windows Browser";
  if (/Mac OS X/i.test(ua)) return "macOS Browser";
  return "Web Browser";
}

export async function fetchNotificationPublicConfig(
  force = false
): Promise<NotificationConfigResponse> {
  const nowMs = Date.now();
  if (!force && cachedPublicConfig && nowMs - cachedConfigAtMs < 120_000) {
    return cachedPublicConfig;
  }
  try {
    const res = await fetch(buildApiUrl("/api/notifications/config"), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as NotificationConfigResponse;
    cachedPublicConfig = data;
    cachedConfigAtMs = nowMs;
    return data;
  } catch {
    return {
      ok: false,
      vapidPublicKey: "",
      firebaseVapidKey: "",
      webPushConfigured: false,
      fcmConfigured: false,
    };
  }
}

export async function ensureServiceWorkerReady(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration("/");
    if (existing) {
      return await navigator.serviceWorker.ready;
    }
    const registered = await navigator.serviceWorker.register("/push-sw.js", {
      scope: "/",
    });
    await navigator.serviceWorker.ready;
    return registered;
  } catch {
    return null;
  }
}

async function obtainWebPushSubscription(
  registration: ServiceWorkerRegistration,
  vapidPublicKey: string
): Promise<PushSubscriptionJSON | null> {
  if (!vapidPublicKey || !("pushManager" in registration)) {
    return null;
  }
  try {
    const existing = await registration.pushManager.getSubscription();
    if (existing) {
      return existing.toJSON();
    }
    const appServerKey = urlBase64ToUint8Array(vapidPublicKey);
    const created = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey.buffer as ArrayBuffer,
    });
    return created.toJSON();
  } catch {
    return null;
  }
}

async function obtainFcmTokenIfConfigured(
  registration: ServiceWorkerRegistration,
  firebaseVapidKey: string
): Promise<string> {
  const envVapid =
    ((import.meta as unknown as { env?: Record<string, unknown> }).env
      ?.VITE_FIREBASE_VAPID_KEY as string | undefined) || "";
  const vapidKey = (firebaseVapidKey || envVapid || "").trim();
  if (!vapidKey) return "";

  try {
    const messagingMod = await import("firebase/messaging");
    const supported = await messagingMod.isSupported();
    if (!supported) return "";
    const messaging = messagingMod.getMessaging(firebaseApp);
    const token = await messagingMod.getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    return typeof token === "string" ? token.trim() : "";
  } catch {
    return "";
  }
}

export async function fetchUserNotificationStatus(): Promise<NotificationStatusResponse | null> {
  const idToken = await getFirebaseIdToken();
  if (!idToken) return null;
  try {
    const res = await fetch(buildApiUrl("/api/notifications/status"), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as NotificationStatusResponse;
    return data;
  } catch {
    return null;
  }
}

export async function enableUserPushNotifications(options?: {
  requestPermission?: boolean;
  deviceLabel?: string;
}): Promise<EnablePushResult> {
  if (!isPushSupportedInBrowser()) {
    return {
      ok: false,
      permission: "unsupported",
      subscribedOnServer: false,
      message: "Browser ini belum mendukung Web Notification.",
    };
  }

  let permission = Notification.permission;
  if (permission !== "granted" && options?.requestPermission !== false) {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    return {
      ok: false,
      permission,
      subscribedOnServer: false,
      message:
        permission === "denied"
          ? "Izin notifikasi diblokir browser. Aktifkan lewat ikon gembok di bilah alamat."
          : "Izin notifikasi belum diberikan.",
    };
  }

  const registration = await ensureServiceWorkerReady();
  if (!registration) {
    return {
      ok: false,
      permission,
      subscribedOnServer: false,
      message: "Service Worker belum siap di browser ini.",
    };
  }

  const config = await fetchNotificationPublicConfig();
  const [subscription, fcmToken, idToken] = await Promise.all([
    obtainWebPushSubscription(registration, config.vapidPublicKey),
    obtainFcmTokenIfConfigured(registration, config.firebaseVapidKey),
    getFirebaseIdToken(),
  ]);

  if (!idToken) {
    return {
      ok: true,
      permission,
      subscribedOnServer: false,
      localOnly: true,
      message: "Izin browser aktif. Masuk ke akun untuk menyinkronkan perangkat.",
    };
  }

  if (!subscription && !fcmToken) {
    return {
      ok: true,
      permission,
      subscribedOnServer: false,
      localOnly: true,
      message:
        "Izin notifikasi browser aktif. Konfigurasikan kunci VAPID atau FCM di server untuk push background.",
    };
  }

  try {
    const res = await fetch(buildApiUrl("/api/notifications/subscribe"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        subscription,
        fcmToken: fcmToken || undefined,
        deviceLabel: options?.deviceLabel || getDeviceLabel(),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      deviceCount?: number;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        permission,
        subscribedOnServer: false,
        message: data.error || `Gagal menyimpan perangkat notifikasi (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      permission,
      subscribedOnServer: true,
      deviceCount: data.deviceCount || 1,
      message: "Notifikasi Superlingo Club aktif di perangkat ini.",
    };
  } catch (err) {
    return {
      ok: false,
      permission,
      subscribedOnServer: false,
      message:
        err instanceof Error
          ? err.message
          : "Gagal menghubungi server pendaftaran notifikasi.",
    };
  }
}

export async function syncExistingPushSubscriptionSilently(): Promise<void> {
  if (!isPushSupportedInBrowser() || Notification.permission !== "granted") {
    return;
  }
  await enableUserPushNotifications({ requestPermission: false }).catch(() => null);
}

export async function disableUserPushNotifications(): Promise<boolean> {
  let endpoint = "";
  const registration = await navigator.serviceWorker
    ?.getRegistration("/")
    .catch(() => null);
  if (registration && "pushManager" in registration) {
    const sub = await registration.pushManager.getSubscription().catch(() => null);
    if (sub) {
      endpoint = sub.endpoint;
      await sub.unsubscribe().catch(() => false);
    }
  }

  const idToken = await getFirebaseIdToken();
  if (!idToken) return true;

  try {
    const res = await fetch(buildApiUrl("/api/notifications/unsubscribe"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        endpoint: endpoint || undefined,
        removeAll: !endpoint,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function captureCurrentBrowserPushTarget(): Promise<CapturedPushTarget> {
  if (!isPushSupportedInBrowser()) {
    return {
      ok: false,
      permission: "unsupported",
      subscription: null,
      fcmToken: "",
      tokenDisplay: "",
      message: "Browser tidak mendukung Notification / Service Worker.",
    };
  }

  let permission = Notification.permission;
  if (permission !== "granted") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    return {
      ok: false,
      permission,
      subscription: null,
      fcmToken: "",
      tokenDisplay: "",
      message:
        permission === "denied"
          ? "Izin notifikasi diblokir oleh browser."
          : "Izin notifikasi belum disetujui.",
    };
  }

  const registration = await ensureServiceWorkerReady();
  if (!registration) {
    return {
      ok: false,
      permission,
      subscription: null,
      fcmToken: "",
      tokenDisplay: "",
      message: "Service Worker gagal didaftarkan.",
    };
  }

  const config = await fetchNotificationPublicConfig(true);
  const [subscription, fcmToken] = await Promise.all([
    obtainWebPushSubscription(registration, config.vapidPublicKey),
    obtainFcmTokenIfConfigured(registration, config.firebaseVapidKey),
  ]);

  const tokenDisplay = fcmToken || (subscription ? JSON.stringify(subscription) : "");
  return {
    ok: Boolean(subscription || fcmToken),
    permission,
    subscription,
    fcmToken,
    tokenDisplay,
    message: tokenDisplay
      ? "Token perangkat browser ini berhasil diambil."
      : "Izin notifikasi aktif (mode pratinjau lokal Service Worker siap digunakan; tambahkan kunci VAPID/FCM untuk push server penuh).",
  };
}

export async function triggerLocalSwPreviewNotification(
  payload: PushPreviewPayload
): Promise<{ ok: boolean; detail: string }> {
  if (!isPushSupportedInBrowser()) {
    return { ok: false, detail: "Browser tidak mendukung Notification API." };
  }
  let permission = Notification.permission;
  if (permission !== "granted") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    return {
      ok: false,
      detail: "Izin notifikasi browser belum diberikan.",
    };
  }

  const registration = await ensureServiceWorkerReady();
  if (!registration) {
    return { ok: false, detail: "Service Worker tidak aktif." };
  }

  try {
    const options: NotificationOptions & { renotify?: boolean } = {
      body: payload.body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      tag: payload.tag,
      renotify: true,
      data: payload,
    };
    await registration.showNotification(payload.title, options);
    return {
      ok: true,
      detail:
        "Pratinjau notifikasi ditampilkan melalui Service Worker lokal browser admin (klik notifikasi untuk menguji deep-link).",
    };
  } catch (err) {
    return {
      ok: false,
      detail:
        err instanceof Error
          ? err.message
          : "Gagal memanggil registration.showNotification.",
    };
  }
}

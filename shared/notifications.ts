import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import {
  constantTimeEqual,
  isSafeOutboundWebhookUrl,
  resolveSupabaseApiKey,
} from "./mayar.ts";
import { getTutorQuotaStatus } from "./tutorQuota.ts";
import { type AdminEnv } from "./admin.ts";
import type {
  AdminNotifTestLogEntry,
  ClubChannelType,
  ClubMessage,
  ClubOnlineMember,
} from "../src/types.ts";

export interface NotificationEnv extends AdminEnv {
  FIREBASE_PROJECT_ID?: string;
  WEB_PUSH_VAPID_PUBLIC_KEY?: string;
  WEB_PUSH_VAPID_PRIVATE_KEY?: string;
  WEB_PUSH_SUBJECT?: string;
  VITE_FIREBASE_VAPID_KEY?: string;
  FCM_SERVER_KEY?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
  SUPABASE_WEBHOOK_SECRET?: string;
  APP_URL?: string;
  [key: string]: unknown;
}

export interface WebPushSubscriptionInput {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface StoredPushDevice {
  deviceId: string;
  subscription?: WebPushSubscriptionInput;
  fcmToken?: string;
  deviceLabel?: string;
  updatedAtMs: number;
}

export interface StoredPushSubscriber {
  uid: string;
  email: string;
  displayName: string;
  isPremium: boolean;
  devices: StoredPushDevice[];
  updatedAtMs: number;
}

export interface PushNotificationPayload {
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

export interface NotificationCallerIdentity {
  uid: string;
  email: string;
  name?: string;
  idToken?: string;
  projectId?: string;
  databaseId?: string;
}

export interface ClubModerationBlockLike {
  blockerUid: string;
  blockedUid: string;
}

const PUSH_SUBS_MARKER_EMAIL = "__superlingo_push_subs__@internal.local";
const MAX_DEVICES_PER_USER = 3;
const MAX_SUBSCRIBERS_SNAPSHOT = 400;
const MAX_DISPATCHED_IDS = 600;
const MAX_ADMIN_LOGS = 80;
const DM_ACTIVE_VIEW_WINDOW_MS = 35_000;

const memoryPushSubs = new Map<string, StoredPushSubscriber>();
const dispatchedMessageIds = new Set<string>();
const adminNotifTestLogs: AdminNotifTestLogEntry[] = [];

let pushSubTableProbeStatus: "unknown" | "available" | "missing" = "unknown";
let pushSubTableMissingUntilMs = 0;

let cachedGoogleOAuthToken: {
  token: string;
  clientEmail: string;
  expiresAtMs: number;
} | null = null;

function readEnvStr(env: NotificationEnv, key: string): string {
  const val = env[key];
  if (typeof val === "string") return val.trim();
  return "";
}

function getSupabaseConfig(env: NotificationEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  usersTable: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(readEnvStr(env, "SUPABASE_URL"));
  const serviceKey = resolveSupabaseApiKey(env);
  const rawUsers = readEnvStr(env, "SUPABASE_USERS_TABLE");
  const rawEmailCol = readEnvStr(env, "SUPABASE_EMAIL_COLUMN");
  const usersTable = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(rawUsers)
    ? rawUsers
    : "users";
  const emailCol = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(rawEmailCol)
    ? rawEmailCol
    : "email";
  return {
    configured: Boolean(safeUrl && serviceKey),
    baseUrl: safeUrl ? safeUrl.replace(/\/+$/, "") : "",
    serviceKey,
    usersTable,
    emailCol,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isMissingTableResponse(status: number, bodyText: string): boolean {
  const lower = bodyText.toLowerCase();
  return (
    status === 404 ||
    bodyText.includes("PGRST205") ||
    lower.includes("could not find the table") ||
    lower.includes("does not exist")
  );
}

function shouldTryPushSubsTable(
  sb: ReturnType<typeof getSupabaseConfig>
): boolean {
  if (!sb.configured) return false;
  if (
    pushSubTableProbeStatus === "missing" &&
    Date.now() < pushSubTableMissingUntilMs
  ) {
    return false;
  }
  return true;
}

function markPushSubsTableMissing(): void {
  pushSubTableProbeStatus = "missing";
  pushSubTableMissingUntilMs = Date.now() + 5 * 60 * 1000;
}

export function isSafePushEndpointUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return null;
  }

  // Block IPv4 loopback, private, and link-local literals
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const octets = host.split(".").map(Number);
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return null;
    }
  }

  // Block IPv6 loopback/ULA/link-local literals (only applies when host is an IPv6 literal)
  const unbracketed = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    unbracketed.includes(":") &&
    (unbracketed === "::1" ||
      unbracketed === "::" ||
      unbracketed.startsWith("fc") ||
      unbracketed.startsWith("fd") ||
      unbracketed.startsWith("fe80:") ||
      unbracketed.startsWith("::ffff:"))
  ) {
    return null;
  }

  return parsed.toString();
}

function sanitizeDisplayName(rawName: unknown, email?: string): string {
  if (typeof rawName === "string") {
    const cleaned = rawName
      .replace(/[\r\n\t<>`{}[\]@]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 48);
    if (cleaned.length >= 2 && cleaned.toLowerCase() !== "akun") {
      return cleaned;
    }
  }
  if (email && email.includes("@")) {
    return email.split("@")[0].slice(0, 32) || "Member";
  }
  return "Member";
}

function truncateExcerpt(raw: string, maxLen = 96): string {
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return "...";
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 3).trim()}...`;
}

function maskPushTarget(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "-";
  if (clean.length <= 18) return clean;
  return `${clean.slice(0, 10)}...${clean.slice(-8)}`;
}

function sanitizeWebPushSubscription(
  raw: unknown
): WebPushSubscriptionInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const endpoint = isSafePushEndpointUrl(obj.endpoint);
  if (!endpoint) return null;
  const keys =
    obj.keys && typeof obj.keys === "object" && !Array.isArray(obj.keys)
      ? (obj.keys as Record<string, unknown>)
      : null;
  if (!keys) return null;
  const p256dh = typeof keys.p256dh === "string" ? keys.p256dh.trim() : "";
  const auth = typeof keys.auth === "string" ? keys.auth.trim() : "";
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 128) {
    return null;
  }
  try {
    const p256dhBytes = base64UrlToBytes(p256dh);
    const authBytes = base64UrlToBytes(auth);
    if (p256dhBytes.length !== 65 || p256dhBytes[0] !== 0x04 || authBytes.length !== 16) {
      return null;
    }
  } catch {
    return null;
  }
  return {
    endpoint,
    expirationTime:
      typeof obj.expirationTime === "number" ? obj.expirationTime : null,
    keys: { p256dh, auth },
  };
}

function sanitizeFcmToken(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim();
  if (clean.length < 24 || clean.length > 4096) return null;
  if (/\s/.test(clean)) return null;
  return clean;
}

function base64UrlToBytes(input: string): Uint8Array {
  const clean = input.trim().replace(/\s+/g, "");
  const padded =
    clean.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer as ArrayBuffer;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, toArrayBuffer(data));
  return new Uint8Array(sig);
}

async function hkdfExpandSingleBlock(
  prk: Uint8Array,
  info: Uint8Array,
  length: number
): Promise<Uint8Array> {
  const input = concatBytes(info, Uint8Array.of(0x01));
  const block = await hmacSha256(prk, input);
  return block.slice(0, length);
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  const bytes = base64UrlToBytes(normalized);
  return toArrayBuffer(bytes);
}

async function importVapidPrivateSigningKey(
  vapidPublicKeyB64: string,
  vapidPrivateKeyRaw: string
): Promise<CryptoKey> {
  const cleanedPriv = vapidPrivateKeyRaw.trim();
  if (cleanedPriv.includes("BEGIN PRIVATE KEY")) {
    return crypto.subtle.importKey(
      "pkcs8",
      pemToArrayBuffer(cleanedPriv),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );
  }
  const pubBytes = base64UrlToBytes(vapidPublicKeyB64);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error("Format WEB_PUSH_VAPID_PUBLIC_KEY tidak valid (harus 65-byte uncompressed P-256).");
  }
  const privBytes = base64UrlToBytes(cleanedPriv);
  if (privBytes.length !== 32) {
    throw new Error("Format WEB_PUSH_VAPID_PRIVATE_KEY tidak valid (harus 32-byte P-256 scalar).");
  }
  return crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x: bytesToBase64Url(pubBytes.slice(1, 33)),
      y: bytesToBase64Url(pubBytes.slice(33, 65)),
      d: bytesToBase64Url(privBytes),
      ext: true,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
}

async function createVapidJwt(params: {
  endpoint: string;
  subject: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
}): Promise<string> {
  const parsedUrl = new URL(params.endpoint);
  const audience = `${parsedUrl.protocol}//${parsedUrl.host}`;
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const encoder = new TextEncoder();

  const headerB64 = bytesToBase64Url(
    encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))
  );
  const payloadB64 = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        aud: audience,
        exp,
        sub: params.subject || "mailto:noreply@superlingo.my.id",
      })
    )
  );
  const signingInput = `${headerB64}.${payloadB64}`;
  const signingKey = await importVapidPrivateSigningKey(
    params.vapidPublicKey,
    params.vapidPrivateKey
  );
  const sigBuf = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    signingKey,
    encoder.encode(signingInput)
  );
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${signingInput}.${sigB64}`;
}

async function encryptWebPushPayloadAes128Gcm(
  subscription: WebPushSubscriptionInput,
  plaintextBytes: Uint8Array
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const uaPublicBytes = base64UrlToBytes(subscription.keys.p256dh);
  const authSecretBytes = base64UrlToBytes(subscription.keys.auth);

  const asKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const asPublicRaw = new Uint8Array(
    await crypto.subtle.exportKey("raw", asKeyPair.publicKey)
  );
  const uaPublicKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(uaPublicBytes),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: uaPublicKey },
      asKeyPair.privateKey,
      256
    )
  );

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  // RFC 8291 Section 3.3
  const prkKey = await hmacSha256(authSecretBytes, ecdhSecret);
  const keyInfo = concatBytes(
    encoder.encode("WebPush: info\0"),
    uaPublicBytes,
    asPublicRaw
  );
  const ikm = await hkdfExpandSingleBlock(prkKey, keyInfo, 32);

  // RFC 8188 Section 2.2 & 2.3
  const prk = await hmacSha256(salt, ikm);
  const cek = await hkdfExpandSingleBlock(
    prk,
    encoder.encode("Content-Encoding: aes128gcm\0"),
    16
  );
  const nonce = await hkdfExpandSingleBlock(
    prk,
    encoder.encode("Content-Encoding: nonce\0"),
    12
  );

  const aesKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(cek),
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );
  const paddedRecord = concatBytes(plaintextBytes, Uint8Array.of(0x02));
  const encryptedBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(nonce) },
    aesKey,
    toArrayBuffer(paddedRecord)
  );
  const ciphertext = new Uint8Array(encryptedBuf);

  // Header: salt (16) || rs (4, 4096) || idlen (1, 65) || keyid (65)
  const rsBytes = new Uint8Array(4);
  new DataView(rsBytes.buffer).setUint32(0, 4096, false);
  const idLenBytes = Uint8Array.of(asPublicRaw.length);

  return concatBytes(salt, rsBytes, idLenBytes, asPublicRaw, ciphertext);
}

export async function sendWebPushNotification(params: {
  env: NotificationEnv;
  subscription: WebPushSubscriptionInput;
  payload: PushNotificationPayload;
}): Promise<{ ok: boolean; status: number; gone?: boolean; detail: string }> {
  const safeEndpoint = isSafePushEndpointUrl(params.subscription.endpoint);
  if (!safeEndpoint) {
    return {
      ok: false,
      status: 400,
      detail: "Endpoint Web Push tidak valid atau tidak aman.",
    };
  }

  const vapidPublicKey = readEnvStr(params.env, "WEB_PUSH_VAPID_PUBLIC_KEY");
  const vapidPrivateKey = readEnvStr(params.env, "WEB_PUSH_VAPID_PRIVATE_KEY");
  if (!vapidPublicKey || !vapidPrivateKey) {
    return {
      ok: false,
      status: 503,
      detail:
        "WEB_PUSH_VAPID_PUBLIC_KEY atau WEB_PUSH_VAPID_PRIVATE_KEY belum dikonfigurasi di server.",
    };
  }

  const subject =
    readEnvStr(params.env, "WEB_PUSH_SUBJECT") || "mailto:noreply@superlingo.my.id";

  try {
    const jwt = await createVapidJwt({
      endpoint: safeEndpoint,
      subject,
      vapidPublicKey,
      vapidPrivateKey,
    });
    const plaintext = new TextEncoder().encode(JSON.stringify(params.payload));
    const encryptedBody = await encryptWebPushPayloadAes128Gcm(
      params.subscription,
      plaintext
    );

    const res = await fetchWithTimeout(
      safeEndpoint,
      {
        method: "POST",
        headers: {
          Authorization: `vapid t=${jwt}, k=${vapidPublicKey}`,
          TTL: "86400",
          Urgency: "high",
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
        },
        body: toArrayBuffer(encryptedBody),
      },
      6000
    );

    if (res.status >= 200 && res.status < 300) {
      return {
        ok: true,
        status: res.status,
        detail: `Web Push terkirim (HTTP ${res.status}).`,
      };
    }

    const errText = (await res.text().catch(() => "")).slice(0, 180);
    const gone = res.status === 404 || res.status === 410;
    return {
      ok: false,
      status: res.status,
      gone,
      detail: `Push endpoint menolak payload (HTTP ${res.status})${errText ? `: ${errText}` : ""}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      detail:
        err instanceof Error
          ? `Gagal mengirim Web Push: ${err.message}`
          : "Gagal mengirim Web Push.",
    };
  }
}

async function getGoogleMessagingAccessToken(
  env: NotificationEnv
): Promise<string | null> {
  const clientEmail = readEnvStr(env, "FIREBASE_CLIENT_EMAIL");
  const privateKeyPem = readEnvStr(env, "FIREBASE_PRIVATE_KEY");
  if (!clientEmail || !privateKeyPem) return null;

  const nowMs = Date.now();
  if (
    cachedGoogleOAuthToken &&
    cachedGoogleOAuthToken.clientEmail === clientEmail &&
    cachedGoogleOAuthToken.expiresAtMs > nowMs + 60_000
  ) {
    return cachedGoogleOAuthToken.token;
  }

  const iat = Math.floor(nowMs / 1000);
  const exp = iat + 3600;
  const encoder = new TextEncoder();
  const headerB64 = bytesToBase64Url(
    encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  );
  const claimB64 = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        iss: clientEmail,
        scope: "https://www.googleapis.com/auth/firebase.messaging",
        aud: "https://oauth2.googleapis.com/token",
        iat,
        exp,
      })
    )
  );
  const signingInput = `${headerB64}.${claimB64}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKeyPem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    encoder.encode(signingInput)
  );
  const assertion = `${signingInput}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetchWithTimeout(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }).toString(),
    },
    5000
  );
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token error (HTTP ${tokenRes.status}).`);
  }
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!tokenData.access_token) {
    throw new Error("Google OAuth access_token kosong.");
  }
  cachedGoogleOAuthToken = {
    token: tokenData.access_token,
    clientEmail,
    expiresAtMs: nowMs + (Number(tokenData.expires_in) || 3500) * 1000,
  };
  return cachedGoogleOAuthToken.token;
}

export async function sendFcmNotification(params: {
  env: NotificationEnv;
  token: string;
  payload: PushNotificationPayload;
}): Promise<{ ok: boolean; status: number; gone?: boolean; detail: string }> {
  const cleanToken = sanitizeFcmToken(params.token);
  if (!cleanToken) {
    return { ok: false, status: 400, detail: "Token FCM tidak valid." };
  }

  const projectId =
    readEnvStr(params.env, "FIREBASE_PROJECT_ID") ||
    firebaseConfig.projectId ||
    "gen-lang-client-0567877745";
  const fcmClientEmail = readEnvStr(params.env, "FIREBASE_CLIENT_EMAIL");
  const fcmPrivateKey = readEnvStr(params.env, "FIREBASE_PRIVATE_KEY");
  const legacyServerKey = readEnvStr(params.env, "FCM_SERVER_KEY");

  if (fcmClientEmail && fcmPrivateKey) {
    try {
      const accessToken = await getGoogleMessagingAccessToken(params.env);
      if (!accessToken) {
        return {
          ok: false,
          status: 503,
          detail: "Gagal memperoleh OAuth token FCM HTTP v1.",
        };
      }
      const res = await fetchWithTimeout(
        `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/messages:send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            message: {
              token: cleanToken,
              notification: {
                title: params.payload.title,
                body: params.payload.body,
              },
              data: {
                url: params.payload.url,
                channelType: params.payload.channelType,
                messageId: params.payload.messageId,
                senderUid: params.payload.senderUid || "",
                senderName: params.payload.senderName || "",
                peerUid: params.payload.peerUid || "",
                peerName: params.payload.peerName || "",
                peerLang: params.payload.peerLang || "",
              },
              webpush: {
                headers: { Urgency: "high", TTL: "86400" },
                fcm_options: { link: params.payload.url },
              },
            },
          }),
        },
        6000
      );
      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          detail: "Notifikasi FCM HTTP v1 terkirim.",
        };
      }
      const errText = (await res.text().catch(() => "")).slice(0, 200);
      const gone =
        res.status === 404 ||
        errText.includes("UNREGISTERED") ||
        errText.includes("NOT_FOUND");
      return {
        ok: false,
        status: res.status,
        gone,
        detail: `FCM HTTP v1 gagal (HTTP ${res.status}): ${errText}`,
      };
    } catch (err) {
      return {
        ok: false,
        status: 500,
        detail: err instanceof Error ? err.message : "Gagal mengirim FCM HTTP v1.",
      };
    }
  }

  if (legacyServerKey) {
    try {
      const res = await fetchWithTimeout(
        "https://fcm.googleapis.com/fcm/send",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `key=${legacyServerKey}`,
          },
          body: JSON.stringify({
            to: cleanToken,
            notification: {
              title: params.payload.title,
              body: params.payload.body,
              click_action: params.payload.url,
            },
            data: {
              url: params.payload.url,
              channelType: params.payload.channelType,
              messageId: params.payload.messageId,
              peerUid: params.payload.peerUid || "",
              peerName: params.payload.peerName || "",
              peerLang: params.payload.peerLang || "",
            },
          }),
        },
        6000
      );
      const json = (await res.json().catch(() => ({}))) as {
        success?: number;
        failure?: number;
        results?: Array<{ error?: string }>;
      };
      if (res.ok && (json.success || 0) >= 1) {
        return {
          ok: true,
          status: 200,
          detail: "Notifikasi FCM terkirim.",
        };
      }
      const errCode = json.results?.[0]?.error || `HTTP ${res.status}`;
      const gone =
        errCode === "NotRegistered" || errCode === "InvalidRegistration";
      return {
        ok: false,
        status: res.status || 400,
        gone,
        detail: `FCM gagal: ${errCode}`,
      };
    } catch (err) {
      return {
        ok: false,
        status: 500,
        detail: err instanceof Error ? err.message : "Gagal mengirim FCM.",
      };
    }
  }

  return {
    ok: false,
    status: 503,
    detail:
      "Kredensial FCM (FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY atau FCM_SERVER_KEY) belum dikonfigurasi.",
  };
}

async function readInternalMarkerJson<T>(
  sb: ReturnType<typeof getSupabaseConfig>,
  markerEmail: string
): Promise<{ found: boolean; data: T | null; storageMode: "supabase" | "memory" }> {
  if (!sb.configured) {
    return { found: false, data: null, storageMode: "memory" };
  }
  try {
    const url = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=eq.${encodeURIComponent(
      markerEmail
    )}&limit=1`;
    const res = await fetchWithTimeout(url, {
      method: "GET",
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      return { found: false, data: null, storageMode: "memory" };
    }
    const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || !rows[0]) {
      return { found: false, data: null, storageMode: "supabase" };
    }
    for (const candidate of [rows[0].plan_name, rows[0].name]) {
      if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
        try {
          return {
            found: true,
            data: JSON.parse(candidate) as T,
            storageMode: "supabase",
          };
        } catch {
          // try next field
        }
      }
    }
    return { found: true, data: null, storageMode: "supabase" };
  } catch {
    return { found: false, data: null, storageMode: "memory" };
  }
}

async function writeInternalMarkerJson(
  sb: ReturnType<typeof getSupabaseConfig>,
  markerEmail: string,
  payload: unknown
): Promise<"supabase" | "memory"> {
  if (!sb.configured) return "memory";
  const encoded = JSON.stringify(payload);
  const nowIso = new Date().toISOString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  const tryWrite = async (
    url: string,
    method: "PATCH" | "POST",
    body: Record<string, unknown>
  ): Promise<Response> => {
    let cur = { ...body };
    for (let i = 0; i < 5; i += 1) {
      const res = await fetchWithTimeout(url, {
        method,
        headers:
          method === "POST" && url.includes("on_conflict=")
            ? { ...headers, Prefer: "resolution=merge-duplicates,return=representation" }
            : headers,
        body: JSON.stringify(cur),
      });
      if (res.ok) return res;
      const errText = await res.clone().text().catch(() => "");
      if (res.status !== 400 && res.status !== 404) return res;
      let removed = false;
      for (const key of Object.keys(cur)) {
        if (key === sb.emailCol || key === "plan_name") continue;
        if (errText.includes(key)) {
          delete cur[key];
          removed = true;
        }
      }
      if (!removed) return res;
    }
    return fetchWithTimeout(url, { method, headers, body: JSON.stringify(cur) });
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${sb.usersTable}?${sb.emailCol}=eq.${encodeURIComponent(
      markerEmail
    )}`;
    const patchRes = await tryWrite(patchUrl, "PATCH", {
      plan_name: encoded,
      name: encoded,
      updated_at: nowIso,
    });
    if (patchRes.ok) {
      const rows = (await patchRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(rows) && rows.length > 0) {
        return "supabase";
      }
    }

    const upsertRes = await tryWrite(
      `${sb.baseUrl}/rest/v1/${sb.usersTable}?on_conflict=${sb.emailCol}`,
      "POST",
      {
        [sb.emailCol]: markerEmail,
        status: "system_internal",
        subscription_status: "system_internal",
        is_premium: false,
        plan_name: encoded,
        name: encoded,
        created_at: nowIso,
        updated_at: nowIso,
      }
    );
    return upsertRes.ok ? "supabase" : "memory";
  } catch {
    return "memory";
  }
}

function normalizeStoredSubscriber(raw: unknown): StoredPushSubscriber | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const uid = typeof obj.uid === "string" ? obj.uid.trim() : "";
  if (!uid) return null;
  const email =
    typeof obj.email === "string" ? obj.email.trim().toLowerCase() : "";
  const displayName = sanitizeDisplayName(obj.displayName, email);
  const isPremium = Boolean(obj.isPremium);
  const devicesRaw = Array.isArray(obj.devices) ? obj.devices : [];
  const devices: StoredPushDevice[] = [];
  for (const item of devicesRaw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const d = item as Record<string, unknown>;
    const sub = sanitizeWebPushSubscription(d.subscription);
    const fcm = sanitizeFcmToken(d.fcmToken);
    if (!sub && !fcm) continue;
    const deviceId =
      typeof d.deviceId === "string" && d.deviceId.trim()
        ? d.deviceId.trim().slice(0, 128)
        : sub?.endpoint || fcm || `dev_${Date.now()}`;
    devices.push({
      deviceId,
      ...(sub ? { subscription: sub } : {}),
      ...(fcm ? { fcmToken: fcm } : {}),
      deviceLabel:
        typeof d.deviceLabel === "string"
          ? d.deviceLabel.trim().slice(0, 64)
          : undefined,
      updatedAtMs:
        typeof d.updatedAtMs === "number" && d.updatedAtMs > 0
          ? d.updatedAtMs
          : Date.now(),
    });
  }
  return {
    uid,
    email,
    displayName,
    isPremium,
    devices: devices
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .slice(0, MAX_DEVICES_PER_USER),
    updatedAtMs:
      typeof obj.updatedAtMs === "number" && obj.updatedAtMs > 0
        ? obj.updatedAtMs
        : Date.now(),
  };
}

function parseSubscriptionValue(raw: unknown): WebPushSubscriptionInput | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{")) return null;
    try {
      return sanitizeWebPushSubscription(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }
  return sanitizeWebPushSubscription(raw);
}

function mapSupabasePushRowToSubscriber(
  row: Record<string, unknown>
): StoredPushSubscriber | null {
  const email =
    typeof row.email === "string" ? row.email.trim().toLowerCase() : "";
  const uidRaw =
    typeof row.user_id === "string"
      ? row.user_id
      : typeof row.uid === "string"
        ? row.uid
        : email || (row.id !== undefined && row.id !== null ? String(row.id) : "");
  const uid = uidRaw.trim();
  if (!uid) return null;

  const displayName = sanitizeDisplayName(
    row.display_name ?? row.name,
    email
  );
  const isPremium =
    typeof row.is_premium === "boolean" ? row.is_premium : true;
  let devices: StoredPushDevice[] = [];
  if (Array.isArray(row.devices)) {
    const parsed = normalizeStoredSubscriber({
      uid,
      email,
      displayName,
      isPremium,
      devices: row.devices,
    });
    if (parsed) devices = parsed.devices;
  } else {
    let sub = parseSubscriptionValue(row.subscription ?? row.push_subscription);
    if (!sub && typeof row.endpoint === "string") {
      sub = sanitizeWebPushSubscription({
        endpoint: row.endpoint,
        keys:
          row.keys && typeof row.keys === "object"
            ? row.keys
            : {
                p256dh: row.p256dh,
                auth: row.auth,
              },
      });
    }
    const fcm = sanitizeFcmToken(row.fcm_token ?? row.token);
    if (sub || fcm) {
      const updatedMs =
        typeof row.updated_at_ms === "number" && row.updated_at_ms > 0
          ? row.updated_at_ms
          : typeof row.created_at === "string"
            ? Date.parse(row.created_at) || Date.now()
            : Date.now();
      devices = [
        {
          deviceId: sub?.endpoint || fcm || "default",
          ...(sub ? { subscription: sub } : {}),
          ...(fcm ? { fcmToken: fcm } : {}),
          updatedAtMs: updatedMs,
        },
      ];
    }
  }
  if (devices.length === 0) return null;
  return {
    uid,
    email,
    displayName,
    isPremium,
    devices,
    updatedAtMs:
      typeof row.updated_at_ms === "number" && row.updated_at_ms > 0
        ? row.updated_at_ms
        : Date.now(),
  };
}

async function loadAllPushSubscribers(
  env: NotificationEnv
): Promise<{ subscribers: StoredPushSubscriber[]; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(env);

  if (shouldTryPushSubsTable(sb)) {
    try {
      const res = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/push_subscriptions?limit=${MAX_SUBSCRIBERS_SNAPSHOT}`,
        {
          method: "GET",
          headers: {
            apikey: sb.serviceKey,
            Authorization: `Bearer ${sb.serviceKey}`,
            Accept: "application/json",
          },
        }
      );
      if (res.ok) {
        pushSubTableProbeStatus = "available";
        const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
        const merged = new Map<string, StoredPushSubscriber>();
        for (const r of rows) {
          const parsed = mapSupabasePushRowToSubscriber(r);
          if (parsed) {
            merged.set(parsed.uid, parsed);
            memoryPushSubs.set(parsed.uid, parsed);
          }
        }
        return {
          subscribers: Array.from(merged.values()),
          storageMode: "supabase",
        };
      } else {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) {
          markPushSubsTableMissing();
        }
      }
    } catch {
      // fall through cleanly to internal marker fallback
    }
  }

  if (sb.configured) {
    const stored = await readInternalMarkerJson<{
      subscribers?: unknown[];
    }>(sb, PUSH_SUBS_MARKER_EMAIL);
    const merged = new Map<string, StoredPushSubscriber>();
    for (const raw of stored.data?.subscribers || []) {
      const parsed = normalizeStoredSubscriber(raw);
      if (parsed && parsed.devices.length > 0) {
        merged.set(parsed.uid, parsed);
      }
    }
    for (const [uid, memSub] of memoryPushSubs.entries()) {
      const existing = merged.get(uid);
      if (!existing || memSub.updatedAtMs >= existing.updatedAtMs) {
        if (memSub.devices.length > 0) {
          merged.set(uid, memSub);
        }
      }
    }
    return {
      subscribers: Array.from(merged.values()),
      storageMode: stored.storageMode,
    };
  }

  return {
    subscribers: Array.from(memoryPushSubs.values()).filter((s) => s.devices.length > 0),
    storageMode: "memory",
  };
}

async function saveSubscriberToStore(
  env: NotificationEnv,
  subscriber: StoredPushSubscriber
): Promise<"supabase" | "memory"> {
  if (subscriber.devices.length === 0) {
    memoryPushSubs.delete(subscriber.uid);
  } else {
    memoryPushSubs.set(subscriber.uid, subscriber);
  }

  const sb = getSupabaseConfig(env);
  if (!sb.configured) return "memory";

  if (shouldTryPushSubsTable(sb)) {
    try {
      if (subscriber.devices.length === 0) {
        const delRes = await fetchWithTimeout(
          `${sb.baseUrl}/rest/v1/push_subscriptions?user_id=eq.${encodeURIComponent(
            subscriber.uid
          )}`,
          {
            method: "DELETE",
            headers: {
              apikey: sb.serviceKey,
              Authorization: `Bearer ${sb.serviceKey}`,
            },
          }
        );
        if (delRes.ok) {
          pushSubTableProbeStatus = "available";
          return "supabase";
        }
        const errText = await delRes.text().catch(() => "");
        if (isMissingTableResponse(delRes.status, errText)) {
          markPushSubsTableMissing();
        }
      } else {
        const latest = subscriber.devices[0];
        const basePayload: Record<string, unknown> = {
          user_id: subscriber.uid,
          email: subscriber.email,
          display_name: subscriber.displayName,
          is_premium: subscriber.isPremium,
          fcm_token: latest?.fcmToken || null,
          subscription: latest?.subscription || null,
          endpoint: latest?.subscription?.endpoint || null,
          devices: subscriber.devices,
          updated_at_ms: subscriber.updatedAtMs,
          updated_at: new Date(subscriber.updatedAtMs).toISOString(),
        };
        let curPayload = { ...basePayload };
        let upRes: Response | null = null;
        for (let attempt = 0; attempt < 6; attempt += 1) {
          upRes = await fetchWithTimeout(
            `${sb.baseUrl}/rest/v1/push_subscriptions?on_conflict=user_id`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                apikey: sb.serviceKey,
                Authorization: `Bearer ${sb.serviceKey}`,
                Accept: "application/json",
                Prefer: "resolution=merge-duplicates,return=representation",
              },
              body: JSON.stringify(curPayload),
            }
          );
          if (upRes.ok) {
            pushSubTableProbeStatus = "available";
            return "supabase";
          }
          const errText = await upRes.clone().text().catch(() => "");
          if (isMissingTableResponse(upRes.status, errText)) {
            markPushSubsTableMissing();
            break;
          }
          if (upRes.status !== 400) break;
          let removed = false;
          for (const key of Object.keys(curPayload)) {
            if (key === "user_id") continue;
            if (errText.includes(key)) {
              delete curPayload[key];
              removed = true;
            }
          }
          if (!removed) break;
        }
      }
    } catch {
      // fall through cleanly
    }
  }

  // Fallback marker JSON inside sb.usersTable
  const current = await loadAllPushSubscribers(env);
  const nextMap = new Map<string, StoredPushSubscriber>();
  for (const s of current.subscribers) {
    if (s.devices.length > 0) nextMap.set(s.uid, s);
  }
  if (subscriber.devices.length === 0) {
    nextMap.delete(subscriber.uid);
  } else {
    nextMap.set(subscriber.uid, subscriber);
  }
  const list = Array.from(nextMap.values())
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .slice(0, MAX_SUBSCRIBERS_SNAPSHOT);

  return writeInternalMarkerJson(sb, PUSH_SUBS_MARKER_EMAIL, {
    subscribers: list,
    updatedAtMs: Date.now(),
  });
}

async function pruneGoneDevices(params: {
  env: NotificationEnv;
  subscriber: StoredPushSubscriber;
  goneDeviceIds: Set<string>;
}): Promise<void> {
  if (params.goneDeviceIds.size === 0) return;
  const remaining = params.subscriber.devices.filter(
    (d) => !params.goneDeviceIds.has(d.deviceId)
  );
  await saveSubscriberToStore(params.env, {
    ...params.subscriber,
    devices: remaining,
    updatedAtMs: Date.now(),
  });
}

export function getPublicNotificationConfig(env: NotificationEnv): {
  ok: true;
  vapidPublicKey: string;
  firebaseVapidKey: string;
  webPushConfigured: boolean;
  fcmConfigured: boolean;
  webhookConfigured: boolean;
} {
  const vapidPublicKey = readEnvStr(env, "WEB_PUSH_VAPID_PUBLIC_KEY");
  const vapidPrivateKey = readEnvStr(env, "WEB_PUSH_VAPID_PRIVATE_KEY");
  const firebaseVapidKey = readEnvStr(env, "VITE_FIREBASE_VAPID_KEY");
  const fcmConfigured = Boolean(
    (readEnvStr(env, "FIREBASE_CLIENT_EMAIL") &&
      readEnvStr(env, "FIREBASE_PRIVATE_KEY")) ||
      readEnvStr(env, "FCM_SERVER_KEY")
  );
  const webhookConfigured = Boolean(readEnvStr(env, "SUPABASE_WEBHOOK_SECRET"));
  return {
    ok: true,
    vapidPublicKey,
    firebaseVapidKey,
    webPushConfigured: Boolean(vapidPublicKey && vapidPrivateKey),
    fcmConfigured,
    webhookConfigured,
  };
}

export async function getUserNotificationStatus(params: {
  env: NotificationEnv;
  caller: NotificationCallerIdentity | null;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: { ok: false, error: "Silakan login terlebih dahulu." },
    };
  }

  const loaded = await loadAllPushSubscribers(params.env);
  const sub = loaded.subscribers.find((s) => s.uid === params.caller!.uid.trim());
  const devices = sub?.devices || [];
  return {
    status: 200,
    body: {
      ok: true,
      subscribed: devices.length > 0,
      deviceCount: devices.length,
      hasWebPush: devices.some((d) => Boolean(d.subscription)),
      hasFcmToken: devices.some((d) => Boolean(d.fcmToken)),
      storageMode: loaded.storageMode,
    },
  };
}

export async function upsertUserNotificationSubscription(params: {
  env: NotificationEnv;
  caller: NotificationCallerIdentity | null;
  subscription?: unknown;
  fcmToken?: unknown;
  deviceLabel?: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: {
        ok: false,
        error: "Silakan masuk terlebih dahulu untuk mengaktifkan notifikasi.",
      },
    };
  }

  const cleanSub = sanitizeWebPushSubscription(params.subscription);
  const cleanFcm = sanitizeFcmToken(params.fcmToken);
  if (!cleanSub && !cleanFcm) {
    return {
      status: 400,
      body: {
        ok: false,
        error:
          "Subscription Web Push atau Token FCM tidak valid. Pastikan endpoint HTTPS valid.",
      },
    };
  }

  const uid = params.caller.uid.trim();
  const email = params.caller.email.trim().toLowerCase();
  const quota = await getTutorQuotaStatus({
    env: params.env,
    email,
    uid,
    idToken: params.caller.idToken,
    projectId: params.caller.projectId,
    databaseId: params.caller.databaseId,
  });
  if (quota.blocked) {
    return {
      status: 403,
      body: { ok: false, error: "Akun Anda diblokir oleh Administrator." },
    };
  }

  const nowMs = Date.now();
  const loaded = await loadAllPushSubscribers(params.env);
  const existing = loaded.subscribers.find((s) => s.uid === uid);

  const incomingDeviceId = cleanSub?.endpoint || cleanFcm || `dev_${nowMs}`;
  const existingDevices = existing?.devices || [];
  const filteredDevices = existingDevices.filter((d) => {
    if (d.deviceId === incomingDeviceId) return false;
    if (cleanSub && d.subscription?.endpoint === cleanSub.endpoint) return false;
    if (cleanFcm && d.fcmToken === cleanFcm) return false;
    return true;
  });

  const newDevice: StoredPushDevice = {
    deviceId: incomingDeviceId.slice(0, 240),
    ...(cleanSub ? { subscription: cleanSub } : {}),
    ...(cleanFcm ? { fcmToken: cleanFcm } : {}),
    deviceLabel:
      typeof params.deviceLabel === "string"
        ? params.deviceLabel.trim().slice(0, 64)
        : undefined,
    updatedAtMs: nowMs,
  };

  const nextSubscriber: StoredPushSubscriber = {
    uid,
    email,
    displayName: sanitizeDisplayName(params.caller.name, email),
    isPremium: Boolean(quota.isPremium),
    devices: [newDevice, ...filteredDevices].slice(0, MAX_DEVICES_PER_USER),
    updatedAtMs: nowMs,
  };

  const storageMode = await saveSubscriberToStore(params.env, nextSubscriber);

  return {
    status: 200,
    body: {
      ok: true,
      subscribed: true,
      isPremium: nextSubscriber.isPremium,
      deviceCount: nextSubscriber.devices.length,
      storageMode,
    },
  };
}

export async function removeUserNotificationSubscription(params: {
  env: NotificationEnv;
  caller: NotificationCallerIdentity | null;
  endpoint?: unknown;
  fcmToken?: unknown;
  removeAll?: boolean;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!params.caller || !params.caller.uid || !params.caller.email) {
    return {
      status: 401,
      body: { ok: false, error: "Silakan login terlebih dahulu." },
    };
  }

  const uid = params.caller.uid.trim();
  const loaded = await loadAllPushSubscribers(params.env);
  const existing = loaded.subscribers.find((s) => s.uid === uid);
  if (!existing) {
    return {
      status: 200,
      body: { ok: true, subscribed: false, deviceCount: 0 },
    };
  }

  const targetEndpoint =
    typeof params.endpoint === "string" ? params.endpoint.trim() : "";
  const targetFcm =
    typeof params.fcmToken === "string" ? params.fcmToken.trim() : "";

  const remaining = params.removeAll
    ? []
    : targetEndpoint || targetFcm
      ? existing.devices.filter((d) => {
          if (targetEndpoint && d.subscription?.endpoint === targetEndpoint) return false;
          if (targetFcm && d.fcmToken === targetFcm) return false;
          return true;
        })
      : [];

  const storageMode = await saveSubscriberToStore(params.env, {
    ...existing,
    devices: remaining,
    updatedAtMs: Date.now(),
  });

  return {
    status: 200,
    body: {
      ok: true,
      subscribed: remaining.length > 0,
      deviceCount: remaining.length,
      storageMode,
    },
  };
}

export function buildClubMessageNotificationPayload(
  message: ClubMessage,
  isTest = false
): PushNotificationPayload {
  const senderName = sanitizeDisplayName(message.senderName, message.senderEmail);
  const excerpt = truncateExcerpt(message.content, 92);

  if (message.channelType === "dm") {
    const params = new URLSearchParams({
      tab: "dashboard",
      club: "dm",
      peerUid: message.senderUid,
      peerName: senderName,
      peerLang: message.senderLangCode || "en",
    });
    return {
      title: `${senderName} (via Club)`,
      body: `Pesan baru dari ${senderName}: "${excerpt}"`,
      tag: `superlingo-dm-${message.roomId}`,
      url: `/?${params.toString()}`,
      channelType: "dm",
      messageId: message.id,
      senderUid: message.senderUid,
      senderName,
      peerUid: message.senderUid,
      peerName: senderName,
      peerLang: message.senderLangCode || "en",
      ...(isTest ? { isTest: true } : {}),
    };
  }

  return {
    title: "Superlingo Club",
    body: `Pesan dari ${senderName} di Club: "${excerpt}"`,
    tag: "superlingo-club-group",
    url: "/?tab=dashboard&club=group",
    channelType: "group",
    messageId: message.id,
    senderUid: message.senderUid,
    senderName,
    ...(isTest ? { isTest: true } : {}),
  };
}

function recordDispatchedMessageId(messageId: string): boolean {
  if (!messageId) return true;
  if (dispatchedMessageIds.has(messageId)) {
    return false;
  }
  dispatchedMessageIds.add(messageId);
  if (dispatchedMessageIds.size > MAX_DISPATCHED_IDS) {
    const oldest = dispatchedMessageIds.values().next().value;
    if (oldest) dispatchedMessageIds.delete(oldest);
  }
  return true;
}

function isMutuallyBlocked(
  uidA: string,
  uidB: string,
  blocks?: ClubModerationBlockLike[]
): boolean {
  if (!blocks || blocks.length === 0) return false;
  return blocks.some(
    (b) =>
      (b.blockerUid === uidA && b.blockedUid === uidB) ||
      (b.blockerUid === uidB && b.blockedUid === uidA)
  );
}

async function deliverPayloadToSubscriber(params: {
  env: NotificationEnv;
  subscriber: StoredPushSubscriber;
  payload: PushNotificationPayload;
}): Promise<{ delivered: number; attempted: number }> {
  let delivered = 0;
  let attempted = 0;
  const goneDeviceIds = new Set<string>();

  for (const device of params.subscriber.devices) {
    let deviceSucceeded = false;
    let deviceGone = false;

    if (device.subscription) {
      attempted += 1;
      const wpRes = await sendWebPushNotification({
        env: params.env,
        subscription: device.subscription,
        payload: params.payload,
      });
      if (wpRes.ok) {
        delivered += 1;
        deviceSucceeded = true;
      } else if (wpRes.gone) {
        deviceGone = true;
      }
    }

    if (!deviceSucceeded && device.fcmToken) {
      attempted += 1;
      const fcmRes = await sendFcmNotification({
        env: params.env,
        token: device.fcmToken,
        payload: params.payload,
      });
      if (fcmRes.ok) {
        delivered += 1;
        deviceSucceeded = true;
      } else if (fcmRes.gone) {
        deviceGone = true;
      }
    }

    if (!deviceSucceeded && deviceGone) {
      goneDeviceIds.add(device.deviceId);
    }
  }

  if (goneDeviceIds.size > 0) {
    await pruneGoneDevices({
      env: params.env,
      subscriber: params.subscriber,
      goneDeviceIds,
    }).catch(() => {});
  }

  return { delivered, attempted };
}

export async function dispatchClubMessageNotificationsNow(params: {
  env: NotificationEnv;
  message: ClubMessage;
  onlineMembers?: ClubOnlineMember[];
  blocks?: ClubModerationBlockLike[];
}): Promise<{
  skippedReason?: string;
  eligibleUsers: number;
  deliveredCount: number;
  attemptedCount: number;
}> {
  if (!recordDispatchedMessageId(params.message.id)) {
    return {
      skippedReason: "duplicate_message",
      eligibleUsers: 0,
      deliveredCount: 0,
      attemptedCount: 0,
    };
  }

  const config = getPublicNotificationConfig(params.env);
  if (!config.webPushConfigured && !config.fcmConfigured) {
    return {
      skippedReason: "push_not_configured",
      eligibleUsers: 0,
      deliveredCount: 0,
      attemptedCount: 0,
    };
  }

  const { subscribers } = await loadAllPushSubscribers(params.env);
  if (subscribers.length === 0) {
    return {
      skippedReason: "no_subscribers",
      eligibleUsers: 0,
      deliveredCount: 0,
      attemptedCount: 0,
    };
  }

  const nowMs = Date.now();
  let targetSubscribers: StoredPushSubscriber[] = [];

  if (params.message.channelType === "dm") {
    const recipientUid = (params.message.recipientUid || "").trim();
    if (!recipientUid || recipientUid === params.message.senderUid) {
      return {
        skippedReason: "invalid_recipient",
        eligibleUsers: 0,
        deliveredCount: 0,
        attemptedCount: 0,
      };
    }

    if (isMutuallyBlocked(params.message.senderUid, recipientUid, params.blocks)) {
      return {
        skippedReason: "blocked",
        eligibleUsers: 0,
        deliveredCount: 0,
        attemptedCount: 0,
      };
    }

    const activeRecipient = (params.onlineMembers || []).find(
      (m) => m.uid === recipientUid
    );
    if (
      activeRecipient &&
      activeRecipient.lastSeenAtMs >= nowMs - DM_ACTIVE_VIEW_WINDOW_MS &&
      activeRecipient.activeChannelType === "dm" &&
      activeRecipient.activePeerUid === params.message.senderUid
    ) {
      return {
        skippedReason: "recipient_actively_viewing_dm",
        eligibleUsers: 0,
        deliveredCount: 0,
        attemptedCount: 0,
      };
    }

    targetSubscribers = subscribers.filter(
      (s) => s.uid === recipientUid && s.isPremium && s.devices.length > 0
    );
  } else {
    targetSubscribers = subscribers.filter(
      (s) =>
        s.isPremium &&
        s.uid !== params.message.senderUid &&
        s.devices.length > 0 &&
        !isMutuallyBlocked(params.message.senderUid, s.uid, params.blocks)
    );
  }

  if (targetSubscribers.length === 0) {
    return {
      skippedReason: "no_eligible_recipients",
      eligibleUsers: 0,
      deliveredCount: 0,
      attemptedCount: 0,
    };
  }

  const payload = buildClubMessageNotificationPayload(params.message, false);
  const results = await Promise.allSettled(
    targetSubscribers.map((subscriber) =>
      deliverPayloadToSubscriber({
        env: params.env,
        subscriber,
        payload,
      })
    )
  );

  let deliveredCount = 0;
  let attemptedCount = 0;
  for (const res of results) {
    if (res.status === "fulfilled") {
      deliveredCount += res.value.delivered;
      attemptedCount += res.value.attempted;
    }
  }

  return {
    eligibleUsers: targetSubscribers.length,
    deliveredCount,
    attemptedCount,
  };
}

export function scheduleClubMessageNotifications(params: {
  env: NotificationEnv;
  message: ClubMessage;
  onlineMembers?: ClubOnlineMember[];
  blocks?: ClubModerationBlockLike[];
  waitUntil?: (promise: Promise<unknown>) => void;
}): void {
  const task = dispatchClubMessageNotificationsNow({
    env: params.env,
    message: params.message,
    onlineMembers: params.onlineMembers,
    blocks: params.blocks,
  }).catch(() => {});

  if (typeof params.waitUntil === "function") {
    params.waitUntil(task);
  }
}

export async function handleSupabaseNotificationWebhook(params: {
  env: NotificationEnv;
  secretHeader: string;
  body: Record<string, unknown>;
  waitUntil?: (promise: Promise<unknown>) => void;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const configuredSecret = readEnvStr(params.env, "SUPABASE_WEBHOOK_SECRET");
  if (!configuredSecret) {
    return {
      status: 503,
      body: {
        ok: false,
        error: "SUPABASE_WEBHOOK_SECRET belum dikonfigurasi di server.",
      },
    };
  }
  if (!params.secretHeader || !constantTimeEqual(params.secretHeader, configuredSecret)) {
    return {
      status: 401,
      body: { ok: false, error: "Webhook secret tidak valid." },
    };
  }

  const eventType = String(params.body.type || "INSERT").toUpperCase();
  if (eventType !== "INSERT") {
    return {
      status: 200,
      body: { ok: true, skipped: true, reason: `Ignored event ${eventType}` },
    };
  }

  const table = String(params.body.table || "").trim().toLowerCase();
  const record =
    params.body.record &&
    typeof params.body.record === "object" &&
    !Array.isArray(params.body.record)
      ? (params.body.record as Record<string, unknown>)
      : null;

  if (!record) {
    return {
      status: 400,
      body: { ok: false, error: "Payload webhook tidak menyertakan record." },
    };
  }

  const channelType: ClubChannelType =
    table === "private_messages" || record.channel_type === "dm" ? "dm" : "group";
  const senderUid = String(record.sender_uid || record.user_id || "").trim();
  const content = String(record.content || record.message || "").trim();
  if (!senderUid || !content) {
    return {
      status: 400,
      body: { ok: false, error: "Record pesan tidak memiliki sender_uid atau content." },
    };
  }

  const createdAtMs =
    typeof record.created_at_ms === "number"
      ? record.created_at_ms
      : Date.parse(String(record.created_at || "")) || Date.now();
  const recipientUid =
    typeof record.recipient_uid === "string" ? record.recipient_uid.trim() : undefined;

  const message: ClubMessage = {
    id: String(record.id || `wh_${createdAtMs}_${senderUid.slice(0, 6)}`),
    channelType,
    roomId:
      typeof record.room_id === "string" && record.room_id
        ? record.room_id
        : channelType === "dm" && recipientUid
          ? senderUid < recipientUid
            ? `${senderUid}__${recipientUid}`
            : `${recipientUid}__${senderUid}`
          : "global",
    senderUid,
    senderName: sanitizeDisplayName(
      record.sender_name,
      typeof record.sender_email === "string" ? record.sender_email : undefined
    ),
    senderLangCode: String(record.lang_code || "en"),
    isPremium: true,
    content,
    mentions: [],
    recipientUid,
    recipientName:
      typeof record.recipient_name === "string" ? record.recipient_name : undefined,
    createdAtMs,
    createdAtIso: new Date(createdAtMs).toISOString(),
  };

  if (typeof params.waitUntil === "function") {
    scheduleClubMessageNotifications({
      env: params.env,
      message,
      waitUntil: params.waitUntil,
    });
    return { status: 202, body: { ok: true, queued: true, messageId: message.id } };
  }

  const dispatchRes = await dispatchClubMessageNotificationsNow({
    env: params.env,
    message,
  });
  return {
    status: 200,
    body: { ok: true, messageId: message.id, ...dispatchRes },
  };
}

function appendAdminNotifLog(entry: AdminNotifTestLogEntry): void {
  adminNotifTestLogs.unshift(entry);
  if (adminNotifTestLogs.length > MAX_ADMIN_LOGS) {
    adminNotifTestLogs.length = MAX_ADMIN_LOGS;
  }
}

export async function getAdminNotificationTestStatus(
  env: NotificationEnv
): Promise<{
  ok: true;
  config: ReturnType<typeof getPublicNotificationConfig>;
  registeredUserCount: number;
  registeredDeviceCount: number;
  storageMode: "supabase" | "memory";
  subscribers: Array<{
    uid: string;
    email: string;
    displayName: string;
    isPremium: boolean;
    deviceCount: number;
  }>;
  logs: AdminNotifTestLogEntry[];
}> {
  const loaded = await loadAllPushSubscribers(env);
  const deviceCount = loaded.subscribers.reduce((sum, s) => sum + s.devices.length, 0);
  return {
    ok: true,
    config: getPublicNotificationConfig(env),
    registeredUserCount: loaded.subscribers.length,
    registeredDeviceCount: deviceCount,
    storageMode: loaded.storageMode,
    subscribers: loaded.subscribers.slice(0, 50).map((s) => ({
      uid: s.uid,
      email: s.email,
      displayName: s.displayName,
      isPremium: s.isPremium,
      deviceCount: s.devices.length,
    })),
    logs: [...adminNotifTestLogs],
  };
}

function withHardTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} melewati batas waktu (${Math.round(timeoutMs / 1000)} detik).`));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function translateSkippedReason(reason: unknown): string {
  switch (reason) {
    case "push_not_configured":
      return "Secret x-webhook-secret cocok, tetapi kredensial Web Push (WEB_PUSH_VAPID_PUBLIC_KEY & WEB_PUSH_VAPID_PRIVATE_KEY) atau FCM server key belum dikonfigurasi.";
    case "no_subscribers":
      return "Secret x-webhook-secret cocok, tetapi belum ada data subscription aktif di tabel push_subscriptions.";
    case "no_eligible_recipients":
      return "Secret x-webhook-secret cocok, tetapi belum ada subscriber Premium dengan perangkat aktif yang memenuhi syarat.";
    case "recipient_actively_viewing_dm":
      return "Penerima sedang aktif membuka room DM tersebut (anti-spam aktif).";
    default:
      return "Tidak ada perangkat aktif yang dapat dikirimi notifikasi.";
  }
}

export async function runAdminNotificationTest(params: {
  env: NotificationEnv;
  mode: ClubChannelType;
  targetScope?: "target" | "active_subscriptions" | "webhook_pipeline";
  targetUserId?: string;
  targetToken?: string;
  targetSubscription?: unknown;
  senderName?: string;
  messageContent?: string;
  allowLocalPreviewFallback?: boolean;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const cleanTargetUserId = (params.targetUserId || "").trim();
  const cleanTargetToken = (params.targetToken || "").trim();
  const directSub = sanitizeWebPushSubscription(params.targetSubscription);
  const scope =
    params.targetScope === "webhook_pipeline" ||
    params.targetScope === "active_subscriptions"
      ? params.targetScope
      : cleanTargetUserId || cleanTargetToken || directSub
        ? "target"
        : "active_subscriptions";

  let parsedTokenAsSub: WebPushSubscriptionInput | null = null;
  let parsedTokenAsFcm: string | null = null;
  if (cleanTargetToken) {
    if (cleanTargetToken.startsWith("{")) {
      try {
        parsedTokenAsSub = sanitizeWebPushSubscription(JSON.parse(cleanTargetToken));
      } catch {
        parsedTokenAsSub = null;
      }
    }
    if (!parsedTokenAsSub) {
      parsedTokenAsFcm = sanitizeFcmToken(cleanTargetToken);
    }
  }

  const nowMs = Date.now();
  const mode: ClubChannelType = params.mode === "dm" ? "dm" : "group";
  const senderName = sanitizeDisplayName(
    params.senderName || (mode === "dm" ? "Admin Test (DM)" : "Superlingo Admin")
  );
  const content =
    typeof params.messageContent === "string" && params.messageContent.trim()
      ? params.messageContent.trim().slice(0, 220)
      : mode === "dm"
        ? "Uji coba notifikasi Private Chat dari Dashboard Admin."
        : "Uji coba Push Notification dari Dashboard Admin Superlingo.";

  const mockMessage: ClubMessage = {
    id: `test_${nowMs}_${crypto.randomUUID().slice(0, 6)}`,
    channelType: mode,
    roomId: mode === "dm" ? "demo_peer__admin_test" : "global",
    senderUid: "demo_sender_superlingo",
    senderName,
    senderLangCode: "en",
    isPremium: true,
    content,
    mentions: [],
    recipientUid: cleanTargetUserId || "admin_test_target",
    recipientName: "Admin Tester",
    createdAtMs: nowMs,
    createdAtIso: new Date(nowMs).toISOString(),
  };

  const payload = buildClubMessageNotificationPayload(mockMessage, true);
  const config = getPublicNotificationConfig(params.env);
  const serverConfigured = config.webPushConfigured || config.fcmConfigured;

  // Path 1: End-to-end Webhook pipeline simulation using server SUPABASE_WEBHOOK_SECRET
  if (scope === "webhook_pipeline") {
    const webhookSecret = readEnvStr(params.env, "SUPABASE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      const failEntry: AdminNotifTestLogEntry = {
        id: mockMessage.id,
        timestampIso: new Date(nowMs).toISOString(),
        mode,
        target: "Webhook /api/notifications/webhook",
        transport: "none",
        status: "Gagal",
        detail:
          "SUPABASE_WEBHOOK_SECRET belum dikonfigurasi di environment server Cloudflare / .env.",
      };
      appendAdminNotifLog(failEntry);
      return {
        status: 200,
        body: {
          ok: false,
          dispatchedCount: 0,
          serverConfigured,
          webhookConfigured: false,
          canLocalPreview: Boolean(params.allowLocalPreviewFallback) && !serverConfigured,
          entry: failEntry,
          previewPayload: payload,
          logs: [...adminNotifTestLogs],
        },
      };
    }

    try {
      const loadedSubs = await loadAllPushSubscribers(params.env);
      const dmTargetSub =
        mode === "dm"
          ? loadedSubs.subscribers.find(
              (s) =>
                (cleanTargetUserId &&
                  (s.uid === cleanTargetUserId ||
                    s.email === cleanTargetUserId.toLowerCase())) ||
                (!cleanTargetUserId && s.devices.length > 0)
            )
          : undefined;

      const whRes = await withHardTimeout(
        handleSupabaseNotificationWebhook({
          env: params.env,
          secretHeader: webhookSecret,
          body: {
            type: "INSERT",
            table: mode === "dm" ? "private_messages" : "group_messages",
            record: {
              id: mockMessage.id,
              sender_uid: "__admin_webhook_test__",
              sender_name: senderName,
              content,
              channel_type: mode,
              ...(mode === "dm" && dmTargetSub ? { recipient_uid: dmTargetSub.uid } : {}),
              created_at_ms: nowMs,
              created_at: new Date(nowMs).toISOString(),
            },
          },
        }),
        9500,
        "Pengujian webhook notifikasi"
      );

      const whBody = whRes.body as Record<string, unknown>;
      const deliveredCount = Number(whBody.deliveredCount || 0);
      const attemptedCount = Number(whBody.attemptedCount || 0);
      const ok = whRes.status >= 200 && whRes.status < 300 && deliveredCount > 0;
      const detail = ok
        ? `Webhook /api/notifications/webhook terverifikasi (x-webhook-secret) & berhasil mengirim ke ${deliveredCount}/${attemptedCount} perangkat aktif.`
        : typeof whBody.error === "string"
          ? whBody.error
          : whBody.skippedReason
            ? translateSkippedReason(whBody.skippedReason)
            : `Webhook merespons HTTP ${whRes.status}, 0 dari ${attemptedCount} perangkat berhasil menerima push.`;

      const entry: AdminNotifTestLogEntry = {
        id: mockMessage.id,
        timestampIso: new Date(nowMs).toISOString(),
        mode,
        target: dmTargetSub
          ? `Webhook -> ${dmTargetSub.email || dmTargetSub.uid}`
          : "Webhook -> push_subscriptions",
        transport: config.webPushConfigured
          ? "webpush"
          : config.fcmConfigured
            ? "fcm"
            : "none",
        status: ok ? "Sukses" : "Gagal",
        detail,
      };
      appendAdminNotifLog(entry);

      return {
        status: 200,
        body: {
          ok,
          dispatchedCount: deliveredCount,
          attemptedCount,
          serverConfigured,
          webhookConfigured: true,
          canLocalPreview:
            !ok && Boolean(params.allowLocalPreviewFallback) && !serverConfigured,
          entry,
          previewPayload: payload,
          logs: [...adminNotifTestLogs],
        },
      };
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : "Pengujian jalur webhook gagal atau timeout.";
      const entry: AdminNotifTestLogEntry = {
        id: mockMessage.id,
        timestampIso: new Date(nowMs).toISOString(),
        mode,
        target: "Webhook /api/notifications/webhook",
        transport: "none",
        status: "Gagal",
        detail,
      };
      appendAdminNotifLog(entry);
      return {
        status: 200,
        body: {
          ok: false,
          dispatchedCount: 0,
          serverConfigured,
          webhookConfigured: true,
          entry,
          previewPayload: payload,
          logs: [...adminNotifTestLogs],
        },
      };
    }
  }

  // Path 2: Direct target (subscription / FCM token / user_id) OR all active push_subscriptions
  const targetDevices: StoredPushDevice[] = [];
  let targetLabel = "";

  if (directSub) {
    targetDevices.push({
      deviceId: directSub.endpoint,
      subscription: directSub,
      updatedAtMs: nowMs,
    });
    targetLabel = `Push Endpoint (${maskPushTarget(directSub.endpoint)})`;
  } else if (parsedTokenAsSub) {
    targetDevices.push({
      deviceId: parsedTokenAsSub.endpoint,
      subscription: parsedTokenAsSub,
      updatedAtMs: nowMs,
    });
    targetLabel = `Push Endpoint (${maskPushTarget(parsedTokenAsSub.endpoint)})`;
  } else if (parsedTokenAsFcm) {
    targetDevices.push({
      deviceId: parsedTokenAsFcm,
      fcmToken: parsedTokenAsFcm,
      updatedAtMs: nowMs,
    });
    targetLabel = `FCM Token (${maskPushTarget(parsedTokenAsFcm)})`;
  } else if (cleanTargetUserId) {
    const loaded = await loadAllPushSubscribers(params.env);
    const match = loaded.subscribers.find(
      (s) =>
        s.uid === cleanTargetUserId ||
        (cleanTargetUserId.includes("@") &&
          s.email === cleanTargetUserId.toLowerCase())
    );
    targetLabel = `user_id: ${cleanTargetUserId}`;
    if (!match || match.devices.length === 0) {
      const failEntry: AdminNotifTestLogEntry = {
        id: mockMessage.id,
        timestampIso: new Date(nowMs).toISOString(),
        mode,
        target: targetLabel,
        transport: "none",
        status: "Gagal",
        detail: `Tidak ditemukan token FCM atau Web Push Subscription tersimpan untuk ${cleanTargetUserId}. Aktifkan izin notifikasi di perangkat target terlebih dahulu atau kosongkan target untuk menguji semua perangkat aktif.`,
      };
      appendAdminNotifLog(failEntry);
      return {
        status: 404,
        body: {
          ok: false,
          error: failEntry.detail,
          serverConfigured,
          webhookConfigured: config.webhookConfigured,
          entry: failEntry,
          previewPayload: payload,
          logs: [...adminNotifTestLogs],
        },
      };
    }
    targetDevices.push(...match.devices);
  } else {
    // Active subscriptions from Supabase push_subscriptions (or internal fallback)
    const loaded = await loadAllPushSubscribers(params.env);
    const allDevices: StoredPushDevice[] = [];
    for (const sub of loaded.subscribers) {
      for (const dev of sub.devices) {
        allDevices.push(dev);
        if (allDevices.length >= 25) break;
      }
      if (allDevices.length >= 25) break;
    }
    targetLabel = `push_subscriptions (${loaded.subscribers.length} akun, ${allDevices.length} perangkat)`;
    if (allDevices.length === 0) {
      const failEntry: AdminNotifTestLogEntry = {
        id: mockMessage.id,
        timestampIso: new Date(nowMs).toISOString(),
        mode,
        target: "push_subscriptions (kosong)",
        transport: "none",
        status: "Gagal",
        detail:
          "Belum ada data subscription aktif di tabel push_subscriptions. Aktifkan notifikasi di salah satu akun user atau klik 'Gunakan Perangkat Ini'.",
      };
      appendAdminNotifLog(failEntry);
      return {
        status: 200,
        body: {
          ok: false,
          dispatchedCount: 0,
          attemptedCount: 0,
          serverConfigured,
          webhookConfigured: config.webhookConfigured,
          canLocalPreview: Boolean(params.allowLocalPreviewFallback) && !serverConfigured,
          entry: failEntry,
          previewPayload: payload,
          logs: [...adminNotifTestLogs],
        },
      };
    }
    targetDevices.push(...allDevices);
  }

  let succeeded = 0;
  let lastTransport: AdminNotifTestLogEntry["transport"] = "none";
  const details: string[] = [];

  try {
    await withHardTimeout(
      (async () => {
        for (const device of targetDevices) {
          let devOk = false;
          if (device.subscription) {
            lastTransport = "webpush";
            const res = await sendWebPushNotification({
              env: params.env,
              subscription: device.subscription,
              payload,
            });
            details.push(res.detail);
            if (res.ok) {
              succeeded += 1;
              devOk = true;
            }
          }
          if (device.fcmToken && !devOk) {
            lastTransport = "fcm";
            const res = await sendFcmNotification({
              env: params.env,
              token: device.fcmToken,
              payload,
            });
            details.push(res.detail);
            if (res.ok) succeeded += 1;
          }
        }
      })(),
      9500,
      "Pengiriman test push notification"
    );
  } catch (err) {
    const timeoutMsg =
      err instanceof Error ? err.message : "Pengiriman notifikasi melebihi batas waktu.";
    details.unshift(timeoutMsg);
  }

  const canLocalPreview =
    succeeded === 0 && Boolean(params.allowLocalPreviewFallback) && !serverConfigured;

  const entry: AdminNotifTestLogEntry = {
    id: mockMessage.id,
    timestampIso: new Date(nowMs).toISOString(),
    mode,
    target: targetLabel,
    transport: canLocalPreview ? "local_preview" : lastTransport,
    status: succeeded > 0 ? "Sukses" : "Gagal",
    detail:
      succeeded > 0
        ? `${details[0] || "Berhasil dikirim"} (${succeeded}/${targetDevices.length} perangkat).`
        : details[0] ||
          "Server push belum dikonfigurasi atau ditolak oleh layanan push.",
  };

  if (!canLocalPreview) {
    appendAdminNotifLog(entry);
  }

  return {
    status: 200,
    body: {
      ok: succeeded > 0,
      dispatchedCount: succeeded,
      attemptedCount: targetDevices.length,
      serverConfigured,
      webhookConfigured: config.webhookConfigured,
      canLocalPreview,
      entry,
      previewPayload: payload,
      logs: [...adminNotifTestLogs],
    },
  };
}

export function recordAdminLocalPreviewLog(params: {
  mode: ClubChannelType;
  target: string;
  ok: boolean;
  detail: string;
}): AdminNotifTestLogEntry[] {
  appendAdminNotifLog({
    id: `local_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
    timestampIso: new Date().toISOString(),
    mode: params.mode,
    target: params.target || "Browser Admin",
    transport: "local_preview",
    status: params.ok ? "Sukses" : "Gagal",
    detail: params.detail,
  });
  return [...adminNotifTestLogs];
}

export function __clearNotificationMemoryForTests(): void {
  memoryPushSubs.clear();
  dispatchedMessageIds.clear();
  adminNotifTestLogs.length = 0;
  pushSubTableProbeStatus = "unknown";
  pushSubTableMissingUntilMs = 0;
  cachedGoogleOAuthToken = null;
}

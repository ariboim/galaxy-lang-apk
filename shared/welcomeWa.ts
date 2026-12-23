import firebaseConfig from "../firebase-applet-config.json";
import { verifyFirebaseIdTokenEdge } from "./edgeAuthEmail";
import { extractWhatsAppFromInternalEmail, isValidWhatsApp628 } from "./whatsapp";

export interface WelcomeWaEnv {
  FONNTE_TOKEN?: string;
  FIREBASE_PROJECT_ID?: string;
  [key: string]: unknown;
}

export interface WelcomeWaPayload {
  nama?: unknown;
  whatsapp?: unknown;
  referralCode?: unknown;
}

export const WELCOME_WA_ALLOWED_ORIGINS = new Set<string>([
  "https://www.superlingo.my.id",
  "https://superlingo.my.id",
]);

const FONNTE_API_SEND_URL = "https://api.fonnte.com/send";
const FONNTE_TIMEOUT_MS = 10_000;
const WELCOME_WA_DEDUP_TTL_MS = 24 * 60 * 60 * 1000;
const WELCOME_WA_DEDUP_MAX_ENTRIES = 5000;

const sentWelcomeWaKeys = new Map<string, number>();
const inFlightWelcomeWaKeys = new Set<string>();

function pruneDedupCache(nowMs: number): void {
  if (sentWelcomeWaKeys.size <= WELCOME_WA_DEDUP_MAX_ENTRIES / 2) {
    for (const [key, expiresAt] of sentWelcomeWaKeys) {
      if (expiresAt <= nowMs) {
        sentWelcomeWaKeys.delete(key);
      }
    }
    return;
  }
  for (const [key, expiresAt] of sentWelcomeWaKeys) {
    if (expiresAt <= nowMs) {
      sentWelcomeWaKeys.delete(key);
    }
  }
  while (sentWelcomeWaKeys.size > WELCOME_WA_DEDUP_MAX_ENTRIES) {
    const oldestKey = sentWelcomeWaKeys.keys().next().value;
    if (!oldestKey) break;
    sentWelcomeWaKeys.delete(oldestKey);
  }
}

export function isAllowedWelcomeWaOrigin(origin: string | null | undefined): boolean {
  if (!origin) return false;
  return WELCOME_WA_ALLOWED_ORIGINS.has(origin.trim().replace(/\/+$/, ""));
}

export function buildWelcomeWaCorsHeaders(request: Request): Record<string, string> {
  const origin = (request.headers.get("origin") || "").trim().replace(/\/+$/, "");
  const headers: Record<string, string> = {
    Vary: "Origin",
  };
  if (isAllowedWelcomeWaOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export function sanitizeWelcomeWaName(raw: unknown): string {
  if (typeof raw !== "string") return "Kak";
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return cleaned.length >= 1 ? cleaned : "Kak";
}

export function sanitizeWelcomeWaReferralCode(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  return cleaned || undefined;
}

export function buildWelcomeWaMessage(params: {
  nama: string;
  whatsapp: string;
}): string {
  const cleanName = sanitizeWelcomeWaName(params.nama);
  const cleanWa = params.whatsapp.trim();
  return `Halo ${cleanName}, selamat datang di Superlingo! Akun Anda dengan nomor ${cleanWa} sudah terdaftar. Silakan login dan mulai belajar, atau hubungi admin/Team Leader jika butuh bantuan.`;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  request: Request
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...buildWelcomeWaCorsHeaders(request),
    },
  });
}

export function hasWelcomeWaBeenSentRecently(dedupKey: string, nowMs = Date.now()): boolean {
  const expiresAt = sentWelcomeWaKeys.get(dedupKey);
  if (!expiresAt) return false;
  if (expiresAt <= nowMs) {
    sentWelcomeWaKeys.delete(dedupKey);
    return false;
  }
  return true;
}

export function markWelcomeWaSent(dedupKey: string, nowMs = Date.now()): void {
  pruneDedupCache(nowMs);
  sentWelcomeWaKeys.set(dedupKey, nowMs + WELCOME_WA_DEDUP_TTL_MS);
}

export async function handleWelcomeWaRequest(
  request: Request,
  env: WelcomeWaEnv
): Promise<Response> {
  const method = request.method.toUpperCase();
  const originHeader = (request.headers.get("origin") || "").trim().replace(/\/+$/, "");

  if (originHeader && !isAllowedWelcomeWaOrigin(originHeader)) {
    return jsonResponse(
      403,
      {
        ok: false,
        sent: false,
        error: "Origin tidak diizinkan.",
      },
      request
    );
  }

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: buildWelcomeWaCorsHeaders(request),
    });
  }

  if (method !== "POST") {
    return jsonResponse(
      405,
      {
        ok: false,
        sent: false,
        error: `Method ${method} tidak diizinkan. Gunakan POST.`,
      },
      request
    );
  }

  // Require a verified Firebase ID token so the Fonnte WA balance cannot be abused anonymously.
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse(
      401,
      {
        ok: false,
        sent: false,
        error: "Unauthorized: Token sesi tidak ditemukan.",
      },
      request
    );
  }

  const idToken = authHeader.slice("Bearer ".length).trim();
  const projectId = (
    (typeof env.FIREBASE_PROJECT_ID === "string" ? env.FIREBASE_PROJECT_ID : "") ||
    firebaseConfig.projectId ||
    ""
  ).trim();

  if (!idToken || !projectId) {
    return jsonResponse(
      401,
      {
        ok: false,
        sent: false,
        error: "Unauthorized: Konfigurasi sesi tidak valid.",
      },
      request
    );
  }

  let decoded: { uid: string; email: string; name?: string };
  try {
    decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
  } catch {
    return jsonResponse(
      401,
      {
        ok: false,
        sent: false,
        error: "Unauthorized: Token sesi tidak valid atau kedaluwarsa.",
      },
      request
    );
  }

  let body: WelcomeWaPayload;
  try {
    body = (await request.json()) as WelcomeWaPayload;
  } catch {
    return jsonResponse(
      400,
      {
        ok: false,
        sent: false,
        error: "Body JSON tidak valid.",
      },
      request
    );
  }

  const rawWhatsapp = typeof body?.whatsapp === "string" ? body.whatsapp.trim() : "";
  if (!isValidWhatsApp628(rawWhatsapp)) {
    return jsonResponse(
      400,
      {
        ok: false,
        sent: false,
        error: "Nomor WhatsApp wajib angka format 628 (10-15 digit).",
      },
      request
    );
  }

  // Bind the destination WhatsApp number to the signed-in account's WA alias when present.
  const tokenWhatsapp = extractWhatsAppFromInternalEmail(decoded.email);
  if (tokenWhatsapp && tokenWhatsapp !== rawWhatsapp) {
    return jsonResponse(
      403,
      {
        ok: false,
        sent: false,
        error: "Nomor WhatsApp tidak sesuai dengan akun yang terdaftar.",
      },
      request
    );
  }

  const nama = sanitizeWelcomeWaName(body?.nama ?? decoded.name);
  const referralCode = sanitizeWelcomeWaReferralCode(body?.referralCode);
  const dedupKey = `${decoded.uid}:${rawWhatsapp}`;
  const nowMs = Date.now();

  if (hasWelcomeWaBeenSentRecently(dedupKey, nowMs) || inFlightWelcomeWaKeys.has(dedupKey)) {
    return jsonResponse(
      200,
      {
        ok: true,
        sent: false,
        duplicate: true,
        message: "Pesan welcome WhatsApp sudah pernah diproses untuk pendaftaran ini.",
      },
      request
    );
  }

  const fonnteToken = typeof env.FONNTE_TOKEN === "string" ? env.FONNTE_TOKEN.trim() : "";
  if (!fonnteToken) {
    return jsonResponse(
      503,
      {
        ok: false,
        configured: false,
        sent: false,
        error: "FONNTE_TOKEN belum dikonfigurasi pada Secret Cloudflare.",
      },
      request
    );
  }

  const message = buildWelcomeWaMessage({
    nama,
    whatsapp: rawWhatsapp,
  });

  inFlightWelcomeWaKeys.add(dedupKey);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FONNTE_TIMEOUT_MS);

  try {
    const fonnteRes = await fetch(FONNTE_API_SEND_URL, {
      method: "POST",
      headers: {
        Authorization: fonnteToken,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        target: rawWhatsapp,
        message,
      }),
      signal: controller.signal,
    });

    const fonnteJson = (await fonnteRes.json().catch(() => null)) as {
      status?: boolean;
      reason?: string;
      detail?: string;
    } | null;

    if (!fonnteRes.ok || fonnteJson?.status === false) {
      return jsonResponse(
        502,
        {
          ok: false,
          configured: true,
          sent: false,
          error:
            (typeof fonnteJson?.reason === "string" && fonnteJson.reason) ||
            (typeof fonnteJson?.detail === "string" && fonnteJson.detail) ||
            `Gagal mengirim pesan WhatsApp (HTTP ${fonnteRes.status}).`,
        },
        request
      );
    }

    markWelcomeWaSent(dedupKey, Date.now());
    return jsonResponse(
      200,
      {
        ok: true,
        configured: true,
        sent: true,
        duplicate: false,
        ...(referralCode ? { referralCode } : {}),
        message: "Pesan welcome WhatsApp berhasil dikirim.",
      },
      request
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return jsonResponse(
      504,
      {
        ok: false,
        configured: true,
        sent: false,
        error: isAbort
          ? "Koneksi ke layanan Fonnte melewati batas waktu."
          : "Gagal menghubungi layanan Fonnte.",
      },
      request
    );
  } finally {
    clearTimeout(timeoutId);
    inFlightWelcomeWaKeys.delete(dedupKey);
  }
}

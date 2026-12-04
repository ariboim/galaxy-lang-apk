import firebaseConfig from "../firebase-applet-config.json";

export interface EdgeEnv {
  RESEND_API_KEY?: string;
  EMAIL_API_KEY?: string;
  MAIL_API_KEY?: string;
  RESEND_KEY?: string;
  FROM_EMAIL?: string;
  RESEND_FROM_EMAIL?: string;
  EMAIL_FROM?: string;
  APP_URL?: string;
  FIREBASE_PROJECT_ID?: string;
}

export interface EdgeRequestContext {
  request: Request;
  env: EdgeEnv;
}

interface GoogleJwk {
  kid?: string;
  kty: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
}

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  name?: string;
}

interface CachedJwks {
  keys: GoogleJwk[];
  expiresAt: number;
}

const GOOGLE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let jwksCache: CachedJwks | null = null;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const jsonText = new TextDecoder().decode(bytes);
  return JSON.parse(jsonText) as T;
}

async function fetchGoogleJwks(): Promise<GoogleJwk[]> {
  const now = Date.now();
  if (jwksCache && jwksCache.expiresAt > now && jwksCache.keys.length > 0) {
    return jwksCache.keys;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  let res: Response;
  try {
    res = await fetch(GOOGLE_JWKS_URL, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase signing keys (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { keys?: GoogleJwk[] };
  if (!Array.isArray(data.keys) || data.keys.length === 0) {
    throw new Error("Firebase public signing keys response was empty.");
  }

  let maxAgeSec = 3600;
  const cacheControl = res.headers.get("cache-control") || "";
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (match && match[1]) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed > 60) {
      maxAgeSec = parsed;
    }
  }

  jwksCache = {
    keys: data.keys,
    expiresAt: now + maxAgeSec * 1000,
  };
  return data.keys;
}

export async function verifyFirebaseIdTokenEdge(
  idToken: string,
  projectId: string
): Promise<VerifiedFirebaseToken> {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid Firebase ID token format.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Firebase ID token algorithm or missing key ID.");
  }

  const payload = decodeBase64UrlJson<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    name?: string;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    throw new Error("Firebase ID token audience mismatch.");
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error("Firebase ID token issuer mismatch.");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error("Firebase ID token missing subject.");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec - 30) {
    throw new Error("Firebase ID token expired.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at timestamp invalid.");
  }

  const keys = await fetchGoogleJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    throw new Error("Matching Firebase signing key not found.");
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk as JsonWebKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signatureBytes = base64UrlToUint8Array(signatureB64);
  const isValid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signatureBytes.buffer as ArrayBuffer,
    signingInput
  );

  if (!isValid) {
    throw new Error("Invalid Firebase ID token signature.");
  }

  if (typeof payload.email !== "string" || !payload.email) {
    throw new Error("Account email is unavailable.");
  }

  return {
    uid: payload.sub,
    email: payload.email,
    name: typeof payload.name === "string" ? payload.name : undefined,
  };
}

function isAllowedOrigin(candidate: string): string | null {
  if (!candidate || candidate === "MY_APP_URL") return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "www.superlingo.my.id" ||
      host === "superlingo.my.id" ||
      host.endsWith(".pages.dev") ||
      host.endsWith(".workers.dev") ||
      host.endsWith(".run.app") ||
      host === "localhost" ||
      host === "127.0.0.1"
    ) {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function buildCorsHeaders(request: Request): Record<string, string> {
  const originHeader = request.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(originHeader);
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, DELETE, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
  }
  return headers;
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
      ...buildCorsHeaders(request),
    },
  });
}

function resolveSafeAppBaseUrl(request: Request, env: EdgeEnv): string {
  const originHeader = request.headers.get("origin") || "";
  const reqUrl = new URL(request.url);
  const envUrl = isAllowedOrigin((env.APP_URL || "").trim());
  const reqOriginUrl = isAllowedOrigin(originHeader);
  const reqHostUrl = isAllowedOrigin(`${reqUrl.protocol}//${reqUrl.host}`);

  const normalizeLiveDomain = (url: string) =>
    url === "https://superlingo.my.id" ? "https://www.superlingo.my.id" : url;

  if (reqOriginUrl && (reqOriginUrl.includes("superlingo.my.id") || !envUrl)) {
    return normalizeLiveDomain(reqOriginUrl);
  }
  if (reqHostUrl && (reqHostUrl.includes("superlingo.my.id") || !envUrl)) {
    return normalizeLiveDomain(reqHostUrl);
  }
  return envUrl || reqOriginUrl || reqHostUrl || "https://www.superlingo.my.id";
}

function resolveEmailSenderConfig(env: EdgeEnv): {
  apiKey: string;
  fromAddress: string;
  usingFallbackFrom: boolean;
} {
  const apiKey = (
    env.RESEND_API_KEY ||
    env.EMAIL_API_KEY ||
    env.MAIL_API_KEY ||
    env.RESEND_KEY ||
    ""
  ).trim();
  const rawFrom = (
    env.FROM_EMAIL ||
    env.RESEND_FROM_EMAIL ||
    env.EMAIL_FROM ||
    ""
  ).trim();
  if (rawFrom) {
    const formattedFrom = rawFrom.includes("<") ? rawFrom : `Superlingo <${rawFrom}>`;
    return { apiKey, fromAddress: formattedFrom, usingFallbackFrom: false };
  }
  return {
    apiKey,
    fromAddress: "Superlingo <onboarding@resend.dev>",
    usingFallbackFrom: true,
  };
}

async function dispatchEmailViaResend(params: {
  env: EdgeEnv;
  to: string;
  subject: string;
  html: string;
  text: string;
  purpose: "activation" | "welcome";
  uid: string;
}): Promise<{ statusCode: number; body: Record<string, unknown> }> {
  const { apiKey, fromAddress, usingFallbackFrom } = resolveEmailSenderConfig(params.env);
  if (!apiKey) {
    console.error(
      `[Email:${params.purpose}] Missing email API key (RESEND_API_KEY / EMAIL_API_KEY) in Cloudflare environment.`
    );
    return {
      statusCode: 500,
      body: {
        sent: false,
        configured: false,
        from: fromAddress,
        subject: params.subject,
        error:
          "API Key email (RESEND_API_KEY / EMAIL_API_KEY) belum terkonfigurasi di environment Cloudflare Pages.",
        message: "API Key email belum terkonfigurasi di environment server.",
      },
    };
  }

  if (usingFallbackFrom) {
    console.warn(
      `[Email:${params.purpose}] FROM_EMAIL / RESEND_FROM_EMAIL tidak ditemukan, memakai fallback: ${fromAddress}`
    );
  }

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const responseText = await resendRes.text();
    let responseData: {
      id?: string;
      message?: string;
      error?: { message?: string };
    } = {};
    try {
      responseData = JSON.parse(responseText) as typeof responseData;
    } catch {
      // non-JSON response from upstream
    }

    if (!resendRes.ok) {
      const providerMsg =
        responseData?.message ||
        responseData?.error?.message ||
        responseText.slice(0, 200) ||
        `HTTP ${resendRes.status}`;
      console.error(`[Email:${params.purpose}] Provider rejected email:`, {
        status: resendRes.status,
        from: fromAddress,
        to: params.to,
        uid: params.uid,
        providerResponse: providerMsg,
      });
      return {
        statusCode: 502,
        body: {
          sent: false,
          configured: true,
          from: fromAddress,
          subject: params.subject,
          error: `Provider email menolak pengiriman (${resendRes.status}): ${providerMsg}`,
          message: `Gagal mengirim email (${resendRes.status}): ${providerMsg}`,
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        sent: true,
        configured: true,
        from: fromAddress,
        messageId: responseData?.id,
        subject: params.subject,
        message: `Email "${params.subject}" berhasil dikirim ke ${params.to}.`,
      },
    };
  } catch (networkError) {
    const errMsg = networkError instanceof Error ? networkError.message : String(networkError);
    console.error(`[Email:${params.purpose}] Network error contacting email provider:`, {
      from: fromAddress,
      to: params.to,
      error: errMsg,
    });
    return {
      statusCode: 502,
      body: {
        sent: false,
        configured: true,
        from: fromAddress,
        subject: params.subject,
        error: `Gagal menghubungi server pengiriman email: ${errMsg}`,
        message: `Gagal menghubungi server pengiriman email: ${errMsg}`,
      },
    };
  }
}

export async function handleAuthEmailEdgeRequest(
  context: EdgeRequestContext,
  purpose: "activation" | "welcome"
): Promise<Response> {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(request),
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(
      405,
      {
        sent: false,
        configured: false,
        subject: purpose === "activation" ? "Aktivasi Akun Superlingo" : "Registrasi Sukses",
        error: `Method ${request.method} tidak diizinkan. Gunakan POST.`,
        message: `Method ${request.method} tidak diizinkan pada endpoint ini.`,
      },
      request
    );
  }

  const defaultSubject =
    purpose === "activation" ? "Aktivasi Akun Superlingo Anda" : "Registrasi Sukses";

  try {
    const authHeader = request.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse(
        401,
        {
          sent: false,
          configured: false,
          subject: defaultSubject,
          error: "Unauthorized: Missing Bearer token.",
          message: "Sesi autentikasi tidak ditemukan.",
        },
        request
      );
    }

    const idToken = authHeader.slice("Bearer ".length).trim();
    if (!idToken) {
      return jsonResponse(
        401,
        {
          sent: false,
          configured: false,
          subject: defaultSubject,
          error: "Unauthorized: Invalid token.",
          message: "Token autentikasi tidak valid.",
        },
        request
      );
    }

    const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
    if (!projectId) {
      return jsonResponse(
        500,
        {
          sent: false,
          configured: false,
          subject: defaultSubject,
          error: "Firebase projectId is not configured.",
          message: "Konfigurasi projectId Firebase tidak ditemukan.",
        },
        request
      );
    }

    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    const body = (await request.json().catch(() => ({}))) as {
      fullName?: unknown;
      activationToken?: unknown;
    };

    const rawName =
      typeof body?.fullName === "string" && body.fullName.trim().length >= 2
        ? body.fullName.trim().slice(0, 100)
        : typeof decoded.name === "string" && decoded.name.trim().length >= 2
          ? decoded.name.trim().slice(0, 100)
          : decoded.email.split("@")[0] || "Pembelajar Superlingo";

    const safeName = escapeHtml(rawName);
    const safeEmail = escapeHtml(decoded.email);
    const baseUrl = resolveSafeAppBaseUrl(request, env);

    if (purpose === "activation") {
      const activationToken =
        typeof body?.activationToken === "string" ? body.activationToken.trim() : "";
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(activationToken)) {
        return jsonResponse(
          400,
          {
            sent: false,
            configured: false,
            subject: defaultSubject,
            error: "Invalid activationToken.",
            message: "Token aktivasi tidak valid.",
          },
          request
        );
      }

      const activationUrl = `${baseUrl}/?tab=dashboard&activateToken=${encodeURIComponent(
        activationToken
      )}&uid=${encodeURIComponent(decoded.uid)}`;

      const htmlBody = `
        <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fbff;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:28px;">
            <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0284c7;">SUPERLINGO · AI LANGUAGE TUTOR</p>
            <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">Aktivasi Akun Anda, ${safeName}</h1>
            <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
              Terima kasih telah mendaftar di <strong>Superlingo</strong> (www.superlingo.my.id) menggunakan akun Google <strong>${safeEmail}</strong>.
            </p>
            <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:14px;padding:16px;margin-bottom:20px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:#0369a1;">
                Akun Anda saat ini masih berstatus <strong>Menunggu Aktivasi</strong>. Klik tombol di bawah ini untuk mengaktifkan akun dan membuka akses penuh ke Superlingo.
              </p>
            </div>
            <a href="${escapeHtml(activationUrl)}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px;">
              Aktivasi Akun Superlingo Sekarang
            </a>
            <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#64748b;word-break:break-all;">
              Jika tombol tidak berfungsi, salin dan buka tautan berikut di browser Anda:<br />
              ${escapeHtml(activationUrl)}
            </p>
          </div>
        </div>
      `;

      const textBody = [
        `Aktivasi Akun Superlingo Anda, ${rawName}`,
        "",
        `Terima kasih telah mendaftar di Superlingo (www.superlingo.my.id) menggunakan akun Google (${decoded.email}).`,
        "Akun Anda saat ini masih berstatus Menunggu Aktivasi. Buka tautan berikut untuk mengaktifkan akun Anda:",
        activationUrl,
      ].join("\n");

      const result = await dispatchEmailViaResend({
        env,
        to: decoded.email,
        subject: defaultSubject,
        html: htmlBody,
        text: textBody,
        purpose: "activation",
        uid: decoded.uid,
      });

      return jsonResponse(result.statusCode, result.body, request);
    }

    const loginUrl = `${baseUrl}/?tab=dashboard`;
    const htmlBody = `
      <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fbff;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:28px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0284c7;">SUPERLINGO · AI LANGUAGE TUTOR</p>
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">Registrasi Sukses, ${safeName}!</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
            Selamat datang di <strong>Superlingo</strong> (www.superlingo.my.id). Akun Anda telah berhasil didaftarkan menggunakan email <strong>${safeEmail}</strong>.
          </p>
          <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:14px;padding:16px;margin-bottom:20px;">
            <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#0369a1;">Manfaat Belajar Bersama Superlingo:</p>
            <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;color:#1e293b;">
              <li>Latihan percakapan 24/7 dengan AI Tutor bergaya penutur asli di 44 bahasa.</li>
              <li>Panduan huruf, cara baca, goresan karakter, dan tombol audio <em>Cara Pengucapan</em>.</li>
              <li>Dashboard personal untuk memantau progres modul, jam latihan, dan skor Anda.</li>
            </ul>
          </div>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
            Masuk ke dashboard Anda kapan saja menggunakan akun yang baru saja Anda buat:
          </p>
          <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px;">
            Masuk ke Superlingo Sekarang
          </a>
        </div>
      </div>
    `;

    const textBody = [
      `Registrasi Sukses, ${rawName}!`,
      "",
      `Selamat datang di Superlingo (AI Language Tutor · www.superlingo.my.id). Akun Anda (${decoded.email}) telah terdaftar.`,
      "Manfaat Superlingo: AI Tutor 24/7 di 44 bahasa, panduan huruf & cara pengucapan native, serta dashboard progres belajar personal.",
      "",
      `Masuk ke Superlingo di: ${loginUrl}`,
    ].join("\n");

    const result = await dispatchEmailViaResend({
      env,
      to: decoded.email,
      subject: defaultSubject,
      html: htmlBody,
      text: textBody,
      purpose: "welcome",
      uid: decoded.uid,
    });

    return jsonResponse(result.statusCode, result.body, request);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(`[Email:${purpose}] Edge endpoint error:`, errMsg);
    return jsonResponse(
      401,
      {
        sent: false,
        configured: false,
        subject: defaultSubject,
        error: `Unauthorized or invalid ${purpose} email request: ${errMsg}`,
        message: "Gagal memverifikasi sesi saat mengirim email.",
      },
      request
    );
  }
}

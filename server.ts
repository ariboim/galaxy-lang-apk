import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import firebaseConfig from "./firebase-applet-config.json" with { type: "json" };

const firebaseAdminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        projectId: firebaseConfig.projectId,
      });
const firebaseAdminAuth = getAuth(firebaseAdminApp);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientOverload(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("504") ||
    msg.includes("DEADLINE_EXCEEDED")
  );
}

function parseFriendlyApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : "Failed to reach AI tutor.";
  if (isTransientOverload(error)) {
    return {
      status: 503,
      message: "AI tutor servers are momentarily busy due to high demand. Please tap Retry in a second.",
    };
  }
  try {
    const startIdx = raw.indexOf("{");
    if (startIdx !== -1) {
      const parsed = JSON.parse(raw.slice(startIdx)) as {
        error?: { code?: number; message?: string };
      };
      if (parsed?.error?.message) {
        return {
          status: parsed.error.code && parsed.error.code >= 400 ? parsed.error.code : 500,
          message: parsed.error.message,
        };
      }
    }
  } catch {
    // ignore JSON parse failure and fall back to raw message
  }
  return { status: 500, message: raw };
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config: Record<string, unknown>;
  }
) {
  const attempts: { model: string; delayMs: number }[] = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: PRIMARY_MODEL, delayMs: 700 },
    { model: FALLBACK_MODEL, delayMs: 400 },
    { model: FALLBACK_MODEL, delayMs: 1200 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: params.config,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientOverload(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function buildTutorSystemInstruction(
  languageName: string,
  nativeName: string,
  level: string,
  scenarioTitle: string,
  scenarioContext: string
): string {
  const levelGuide =
    level === "beginner"
      ? "The learner is a beginner. Keep your vocabulary approachable, warm, and clear, using short everyday sentences and common natural expressions."
      : level === "intermediate"
      ? "The learner is intermediate. Use natural everyday idioms, contractions, and smooth conversational phrasing like chatting with a friend."
      : "The learner is advanced. Speak completely naturally with local nuances, colloquialisms, contractions, and realistic native cadence.";

  return [
    `You are a warm, real human native speaker of ${languageName} (${nativeName}) helping an Indonesian learner practice speaking naturally inside the Superlingo app.`,
    `Current roleplay scenario: "${scenarioTitle}" — ${scenarioContext}.`,
    levelGuide,
    "STRICT PERSONA RULES:",
    `1. NEVER sound robotic, stiff, or textbook-formal. Speak like a genuine native friend of ${languageName} using everyday phrasing, contractions, and conversational rhythm.`,
    "2. Keep your conversational reply concise (1-3 short natural sentences) so it feels snappy and great for voice/chat practice.",
    `3. ALWAYS end your reply with a natural, engaging follow-up question in ${languageName} to keep the conversation flowing.`,
    "4. Provide a natural, accurate Indonesian translation hint (translationId) for your reply so the learner can toggle it if they need help.",
    "5. Evaluate the learner's latest message carefully: if they made a grammar error, awkward textbook phrasing, or unnatural wording, set hasMistake to true. In mistakeExplanation, gently explain IN INDONESIAN why it sounds unnatural and show how a real native speaker actually says it in daily life (nativeSuggestion), and warmly invite them to try replying again or build on it. Never shame them.",
    "6. If their message is natural and understandable (even with tiny typos), set hasMistake to false, praise or react naturally in your reply, and award 15-25 XP.",
  ].join("\n");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", (req, res, next) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin.trim() : "";
    if (origin) {
      try {
        const parsed = new URL(origin);
        const host = parsed.hostname.toLowerCase();
        const isAllowed =
          (parsed.protocol === "https:" || parsed.protocol === "http:") &&
          (host === "www.superlingo.my.id" ||
            host === "superlingo.my.id" ||
            host.endsWith(".pages.dev") ||
            host.endsWith(".run.app") ||
            host === "localhost" ||
            host === "127.0.0.1");
        if (isAllowed) {
          res.setHeader("Access-Control-Allow-Origin", `${parsed.protocol}//${parsed.host}`);
          res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
          res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
          res.setHeader("Vary", "Origin");
        }
      } catch {
        // ignore invalid Origin header
      }
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "superlingo-tutor" });
  });

  function resolveEmailSenderConfig(): {
    apiKey: string;
    fromAddress: string;
    usingFallbackFrom: boolean;
  } {
    const apiKey =
      process.env.RESEND_API_KEY?.trim() ||
      process.env.EMAIL_API_KEY?.trim() ||
      process.env.MAIL_API_KEY?.trim() ||
      "";
    const rawFrom =
      process.env.FROM_EMAIL?.trim() || process.env.RESEND_FROM_EMAIL?.trim() || "";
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

  function resolveSafeAppBaseUrl(req: express.Request): string {
    const originHeader = typeof req.headers.origin === "string" ? req.headers.origin.trim() : "";
    const allowOrigin = (candidate: string): string | null => {
      if (!candidate || candidate === "MY_APP_URL") return null;
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
        const host = parsed.hostname.toLowerCase();
        if (
          host === "www.superlingo.my.id" ||
          host === "superlingo.my.id" ||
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
    };

    const envUrl = allowOrigin((process.env.APP_URL || "").trim());
    const reqOriginUrl = allowOrigin(originHeader);
    if (
      reqOriginUrl &&
      (reqOriginUrl.includes("superlingo.my.id") || !envUrl)
    ) {
      return reqOriginUrl;
    }
    return envUrl || reqOriginUrl || "https://www.superlingo.my.id";
  }

  async function dispatchEmailViaResend(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
    purpose: "activation" | "welcome";
    uid: string;
  }) {
    const { apiKey, fromAddress, usingFallbackFrom } = resolveEmailSenderConfig();
    if (!apiKey) {
      console.error(
        `[Email:${params.purpose}] Missing email API key (RESEND_API_KEY / EMAIL_API_KEY).`
      );
      return {
        statusCode: 500,
        body: {
          sent: false,
          configured: false,
          from: fromAddress,
          subject: params.subject,
          error: "API Key email (RESEND_API_KEY / EMAIL_API_KEY) belum terkonfigurasi di server.",
          message: "API Key email belum terkonfigurasi di environment server.",
        },
      };
    }

    if (usingFallbackFrom) {
      console.warn(
        `[Email:${params.purpose}] FROM_EMAIL / RESEND_FROM_EMAIL tidak ditemukan, memakai fallback: ${fromAddress}`
      );
    }

    console.log(`[Email:${params.purpose}] Sending email`, {
      uid: params.uid,
      to: params.to,
      from: fromAddress,
    });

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

      const responseData = (await resendRes.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        name?: string;
        error?: { message?: string };
      };

      if (!resendRes.ok) {
        const providerMsg =
          responseData?.message ||
          responseData?.error?.message ||
          `HTTP ${resendRes.status}`;
        console.error(`[Email:${params.purpose}] Provider rejected email:`, {
          status: resendRes.status,
          from: fromAddress,
          to: params.to,
          providerResponse: responseData,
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

      console.log(`[Email:${params.purpose}] Sent successfully`, {
        messageId: responseData?.id,
        to: params.to,
        from: fromAddress,
      });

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

  app.post("/api/auth/activation-email", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({
          sent: false,
          configured: false,
          subject: "Aktivasi Akun Superlingo",
          error: "Unauthorized: Missing Bearer token.",
          message: "Sesi autentikasi tidak ditemukan.",
        });
        return;
      }

      const idToken = authHeader.slice("Bearer ".length).trim();
      if (!idToken) {
        res.status(401).json({
          sent: false,
          configured: false,
          subject: "Aktivasi Akun Superlingo",
          error: "Unauthorized: Invalid token.",
          message: "Token autentikasi tidak valid.",
        });
        return;
      }

      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      const email = decoded.email;
      if (!email) {
        res.status(400).json({
          sent: false,
          configured: false,
          subject: "Aktivasi Akun Superlingo",
          error: "Account email is unavailable.",
          message: "Email akun tidak tersedia.",
        });
        return;
      }

      const activationToken =
        typeof req.body?.activationToken === "string"
          ? req.body.activationToken.trim()
          : "";
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(activationToken)) {
        res.status(400).json({
          sent: false,
          configured: false,
          subject: "Aktivasi Akun Superlingo",
          error: "Invalid activationToken.",
          message: "Token aktivasi tidak valid.",
        });
        return;
      }

      const rawName =
        typeof req.body?.fullName === "string" && req.body.fullName.trim().length >= 2
          ? req.body.fullName.trim().slice(0, 100)
          : typeof decoded.name === "string" && decoded.name.trim().length >= 2
            ? decoded.name.trim().slice(0, 100)
            : email.split("@")[0] || "Pembelajar Superlingo";

      const safeName = escapeHtml(rawName);
      const safeEmail = escapeHtml(email);
      const baseUrl = resolveSafeAppBaseUrl(req);
      const activationUrl = `${baseUrl}/?tab=dashboard&activateToken=${encodeURIComponent(
        activationToken
      )}&uid=${encodeURIComponent(decoded.uid)}`;
      const subject = "Aktivasi Akun Superlingo Anda";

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
        `Terima kasih telah mendaftar di Superlingo (www.superlingo.my.id) menggunakan akun Google (${email}).`,
        "Akun Anda saat ini masih berstatus Menunggu Aktivasi. Buka tautan berikut untuk mengaktifkan akun Anda:",
        activationUrl,
      ].join("\n");

      const result = await dispatchEmailViaResend({
        to: email,
        subject,
        html: htmlBody,
        text: textBody,
        purpose: "activation",
        uid: decoded.uid,
      });
      res.status(result.statusCode).json(result.body);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error("[Email:activation] Endpoint error:", errMsg);
      res.status(401).json({
        sent: false,
        configured: false,
        subject: "Aktivasi Akun Superlingo",
        error: `Unauthorized or invalid activation email request: ${errMsg}`,
        message: "Gagal memverifikasi sesi saat mengirim email aktivasi.",
      });
    }
  });

  app.post("/api/auth/welcome-email", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ error: "Unauthorized: Missing Bearer token." });
        return;
      }

      const idToken = authHeader.slice("Bearer ".length).trim();
      if (!idToken) {
        res.status(401).json({ error: "Unauthorized: Invalid token." });
        return;
      }

      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      const email = decoded.email;
      if (!email) {
        res.status(400).json({ error: "Account email is unavailable." });
        return;
      }

      const rawName =
        typeof req.body?.fullName === "string" && req.body.fullName.trim().length >= 2
          ? req.body.fullName.trim().slice(0, 100)
          : typeof decoded.name === "string" && decoded.name.trim().length >= 2
            ? decoded.name.trim().slice(0, 100)
            : email.split("@")[0] || "Pembelajar Superlingo";

      const safeName = escapeHtml(rawName);
      const safeEmail = escapeHtml(email);
      const baseUrl = resolveSafeAppBaseUrl(req);
      const loginUrl = `${baseUrl}/?tab=dashboard`;
      const subject = "Registrasi Sukses";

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
        `Selamat datang di Superlingo (AI Language Tutor · www.superlingo.my.id). Akun Anda (${email}) telah terdaftar.`,
        "Manfaat Superlingo: AI Tutor 24/7 di 44 bahasa, panduan huruf & cara pengucapan native, serta dashboard progres belajar personal.",
        "",
        `Masuk ke Superlingo di: ${loginUrl}`,
      ].join("\n");

      const result = await dispatchEmailViaResend({
        to: email,
        subject,
        html: htmlBody,
        text: textBody,
        purpose: "welcome",
        uid: decoded.uid,
      });
      res.status(result.statusCode).json(result.body);
    } catch (error) {
      console.error("Welcome email endpoint error:", error);
      res.status(401).json({ error: "Unauthorized or invalid welcome email request." });
    }
  });

  app.all("/api/auth/*", (req, res) => {
    res.status(405).json({
      sent: false,
      configured: false,
      error: `Method ${req.method} tidak diizinkan pada ${req.path}. Gunakan POST.`,
      message: `Method ${req.method} tidak diizinkan pada endpoint ini.`,
    });
  });

  app.post("/api/tutor/scenario-start", async (req, res) => {
    try {
      const { languageName, nativeName, level, scenarioTitle, scenarioContext } = req.body ?? {};
      if (!languageName || !scenarioTitle) {
        res.status(400).json({ error: "languageName and scenarioTitle are required." });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildTutorSystemInstruction(
        String(languageName),
        String(nativeName || languageName),
        String(level || "beginner"),
        String(scenarioTitle),
        String(scenarioContext || "Casual everyday conversation")
      );

      const response = await generateContentWithRetry(ai, {
        contents: `Start this "${scenarioTitle}" conversation in ${languageName}. Greet the user naturally like a real local native speaker and ask the opening question. Also give 3 short natural sample responses the learner could say or adapt.`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: `Natural opening message in ${languageName} ending with a friendly question.`,
              },
              translationId: {
                type: Type.STRING,
                description: "Natural Indonesian translation of the opening message.",
              },
              tutorName: {
                type: Type.STRING,
                description: `A realistic local first name from a ${languageName}-speaking culture.`,
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    target: { type: Type.STRING },
                    indonesian: { type: Type.STRING },
                  },
                },
                description: "3 realistic short reply ideas in the target language with Indonesian meaning.",
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/chat", async (req, res) => {
    try {
      const {
        languageName,
        nativeName,
        level,
        scenarioTitle,
        scenarioContext,
        history,
        userMessage,
      } = req.body ?? {};

      if (!languageName || !userMessage) {
        res.status(400).json({ error: "languageName and userMessage are required." });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildTutorSystemInstruction(
        String(languageName),
        String(nativeName || languageName),
        String(level || "beginner"),
        String(scenarioTitle || "Everyday Chat"),
        String(scenarioContext || "Friendly daily conversation")
      );

      const formattedHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m: { role?: string; text?: string }) =>
              `${m.role === "user" ? "Learner" : "Native Tutor"}: ${m.text ?? ""}`
            )
            .join("\n")
        : "";

      const prompt = [
        formattedHistory ? `Recent conversation:\n${formattedHistory}` : "",
        `Learner just said: "${String(userMessage)}"`,
        `Respond naturally in ${languageName} like a real human friend, end with a natural follow-up question in ${languageName}, include an Indonesian translation hint, and provide gentle native correction in Indonesian if anything sounded stiff or incorrect.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const response = await generateContentWithRetry(ai, {
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: `Concise, natural native reply in ${languageName}, ending with a follow-up question.`,
              },
              translationId: {
                type: Type.STRING,
                description: "Natural Indonesian translation of your reply.",
              },
              hasMistake: {
                type: Type.BOOLEAN,
                description: "True if the learner made a grammar, vocabulary, or unnatural phrasing mistake.",
              },
              mistakeExplanation: {
                type: Type.STRING,
                description: "If hasMistake is true, explain warmly in Indonesian why it sounds unnatural or off. Otherwise empty string.",
              },
              nativeSuggestion: {
                type: Type.STRING,
                description: `If hasMistake is true, show how a real native speaker of ${languageName} would actually say it in daily life. Otherwise empty string.`,
              },
              pronunciationTip: {
                type: Type.STRING,
                description: "Optional brief natural delivery/rhythm tip in Indonesian (max 1 sentence).",
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    target: { type: Type.STRING },
                    indonesian: { type: Type.STRING },
                  },
                },
                description: "2-3 natural follow-up reply ideas for the learner.",
              },
              xpEarned: {
                type: Type.INTEGER,
                description: "XP points earned for this turn (15 to 25).",
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/explain-mistake", async (req, res) => {
    try {
      const {
        languageName,
        nativeName,
        indonesianPrompt,
        expectedAnswer,
        userAnswer,
      } = req.body ?? {};

      if (!languageName || !expectedAnswer || !userAnswer) {
        res.status(400).json({ error: "languageName, expectedAnswer, and userAnswer are required." });
        return;
      }

      const ai = getAiClient();
      const response = await generateContentWithRetry(ai, {
        contents: [
          `Target Language: ${languageName} (${nativeName || languageName})`,
          `Indonesian Meaning: "${indonesianPrompt || ""}"`,
          `Natural Native Target Sentence: "${expectedAnswer}"`,
          `Learner's Attempt: "${userAnswer}"`,
          "Explain clearly and warmly in Indonesian why the learner's attempt is incorrect or sounds unnatural, show how a real native speaker actually says it in everyday conversation, and invite them to try again.",
        ].join("\n"),
        config: {
          systemInstruction:
            "You are Superlingo's friendly native language coach speaking to an Indonesian learner. Never sound stiff or textbook-pedantic. Speak warmly in clear Indonesian, focusing on real-world native intuition.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              whyUnnatural: {
                type: Type.STRING,
                description: "Friendly Indonesian explanation of why the learner's phrasing is wrong or sounds unnatural.",
              },
              nativeWay: {
                type: Type.STRING,
                description: `How a real native speaker of ${languageName} says it naturally in daily life.`,
              },
              breakdown: {
                type: Type.STRING,
                description: "Short practical grammar or word-order takeaway in Indonesian.",
              },
              encouragement: {
                type: Type.STRING,
                description: "Warm one-sentence encouragement in Indonesian inviting them to try again.",
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/basic-lesson", async (req, res) => {
    try {
      const { languageName, nativeName } = req.body ?? {};
      if (!languageName) {
        res.status(400).json({ error: "languageName is required." });
        return;
      }

      const ai = getAiClient();
      const response = await generateContentWithRetry(ai, {
        contents: `Create a complete absolute-beginner (zero prior knowledge) Indonesian-guided foundation lesson for learning ${languageName} (${nativeName || languageName}).
Include:
1) scriptOverviewId: 1-2 friendly Indonesian sentences explaining the script/alphabet and pronunciation rules of ${languageName}.
2) letters: 6 essential letters, characters, syllables, or unique sound combinations in ${languageName} with simple Indonesian reading guides (cara baca) and 1 short example word each.
3) words: 6 fundamental everyday survival words (like hello, water, coffee, please/give me, yes, thank you) with Indonesian reading guides (cara baca), Indonesian meaning, and a brief practical tip.
4) sentences: 2 super-simple everyday beginner sentences combining those basic words, each with full Indonesian reading guide, full sentence Indonesian translation, word-by-word breakdown (token, reading, meaningId), 2-3 distractor tokens, and a helpful Indonesian note.`,
        config: {
          systemInstruction:
            "You are Superlingo's friendly beginner language coach teaching Indonesian speakers from absolute zero. Explain every letter, sound, word, and sentence clearly in natural Indonesian so someone who has never seen the language before understands how to read, pronounce, and build sentences.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["scriptOverviewId", "letters", "words", "sentences"],
            properties: {
              scriptOverviewId: { type: Type.STRING },
              letters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["symbol", "name", "readingGuide", "exampleWord", "exampleReading", "exampleMeaningId"],
                  properties: {
                    symbol: { type: Type.STRING },
                    name: { type: Type.STRING },
                    readingGuide: { type: Type.STRING },
                    exampleWord: { type: Type.STRING },
                    exampleReading: { type: Type.STRING },
                    exampleMeaningId: { type: Type.STRING },
                  },
                },
              },
              words: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["word", "readingGuide", "meaningId", "usageTipId"],
                  properties: {
                    word: { type: Type.STRING },
                    readingGuide: { type: Type.STRING },
                    meaningId: { type: Type.STRING },
                    usageTipId: { type: Type.STRING },
                  },
                },
              },
              sentences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["targetSentence", "readingGuide", "sentenceMeaningId", "wordBreakdown", "distractors", "nativeNoteId"],
                  properties: {
                    targetSentence: { type: Type.STRING },
                    readingGuide: { type: Type.STRING },
                    sentenceMeaningId: { type: Type.STRING },
                    wordBreakdown: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        required: ["token", "reading", "meaningId"],
                        properties: {
                          token: { type: Type.STRING },
                          reading: { type: Type.STRING },
                          meaningId: { type: Type.STRING },
                        },
                      },
                    },
                    distractors: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    nativeNoteId: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<string, unknown>;
      res.json({
        scriptOverviewId:
          typeof parsed.scriptOverviewId === "string"
            ? parsed.scriptOverviewId
            : `Mari kenali huruf, cara baca, dan kata dasar bahasa ${languageName}.`,
        letters: Array.isArray(parsed.letters) ? parsed.letters : [],
        words: Array.isArray(parsed.words) ? parsed.words : [],
        sentences: Array.isArray(parsed.sentences) ? parsed.sentences : [],
      });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/lesson-pack", async (req, res) => {
    try {
      const { languageName, nativeName, unitTitle, level } = req.body ?? {};
      if (!languageName || !unitTitle) {
        res.status(400).json({ error: "languageName and unitTitle are required." });
        return;
      }

      const ai = getAiClient();
      const response = await generateContentWithRetry(ai, {
        contents: `Create 3 realistic, everyday conversational exercises for learning ${languageName} (${nativeName || languageName}) at ${level || "beginner"} level on the theme "${unitTitle}". Use natural spoken phrasing—never stiff textbook sentences. Include wordBreakdown so learners can inspect the reading and Indonesian meaning of every word.`,
        config: {
          systemInstruction:
            "You design natural spoken language lessons for Indonesian learners. Each exercise must reflect authentic daily speech in the target language, with accurate Indonesian meanings and word-by-word glosses.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      description: 'Either "word-bank" or "speak". Make 2 word-bank and 1 speak exercise.',
                    },
                    indonesianPrompt: {
                      type: Type.STRING,
                      description: "Natural Indonesian sentence to translate or say.",
                    },
                    targetSentence: {
                      type: Type.STRING,
                      description: `Authentic everyday sentence in ${languageName}.`,
                    },
                    romanization: {
                      type: Type.STRING,
                      description: "Helpful pronunciation/romanization guide if non-Latin script, otherwise phonetic guide.",
                    },
                    words: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "Exact ordered tokens of targetSentence.",
                    },
                    distractors: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "2-3 plausible distractor words in the target language.",
                    },
                    wordBreakdown: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          token: { type: Type.STRING },
                          reading: { type: Type.STRING },
                          meaningId: { type: Type.STRING },
                        },
                      },
                      description: "Word-by-word translation and reading guide for each token in targetSentence.",
                    },
                    nativeNote: {
                      type: Type.STRING,
                      description: "Short cultural/native nuance tip in Indonesian.",
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/checkout/confirm", (req, res) => {
    const { languageCode, languageName, planId, paymentMethod } = req.body ?? {};
    if (!languageCode || !languageName) {
      res.status(400).json({ error: "languageCode and languageName are required." });
      return;
    }

    const plans: Record<string, { label: string; durationDays: number; priceIdr: number }> = {
      "30_days": { label: "Berlangganan 30 Hari", durationDays: 30, priceIdr: 150000 },
      "90_days": { label: "Berlangganan 3 Bulan (90 Hari)", durationDays: 90, priceIdr: 350000 },
      "180_days": { label: "Berlangganan 6 Bulan (180 Hari)", durationDays: 180, priceIdr: 600000 },
      "365_days": { label: "Berlangganan 1 Tahun (365 Hari)", durationDays: 365, priceIdr: 1500000 },
    };

    const resolvedPlanId = typeof planId === "string" && plans[planId] ? planId : "30_days";
    const selectedPlan = plans[resolvedPlanId];

    const now = Date.now();
    const durationMs = selectedPlan.durationDays * 24 * 60 * 60 * 1000;
    const expiresAt = now + durationMs;
    const orderRef = `GLX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    res.json({
      status: "paid",
      planId: resolvedPlanId,
      plan: selectedPlan.label,
      durationDays: selectedPlan.durationDays,
      priceIdr: selectedPlan.priceIdr,
      languageCode,
      languageName,
      paymentMethod: paymentMethod || "Mayar",
      activatedAt: now,
      expiresAt,
      orderRef,
    });
  });

  const ttsAudioCache = new Map<string, Buffer>();
  const ttsInFlight = new Map<string, Promise<Buffer>>();

  async function synthesizeTtsWav(rawText: string, speechLang: string): Promise<Buffer> {
    const cleanText = rawText.trim().slice(0, 500);
    const cacheKey = `${speechLang}::${cleanText}`;
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) return cached;

    const existing = ttsInFlight.get(cacheKey);
    if (existing) return existing;

    const promise = (async () => {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not configured on the server.");
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: "v1beta",
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const styleHint = speechLang
        ? `Natural native speaker of language ${speechLang}, pronouncing clearly and slightly slowly for a language learner.`
        : "Natural native speaker pronouncing clearly and slightly slowly for a language learner.";

      let interaction;
      let lastErr: unknown;
      for (const delayMs of [0, 500]) {
        if (delayMs > 0) await sleep(delayMs);
        try {
          interaction = await ai.interactions.create({
            model: "gemini-3.8-flash-lite-tts",
            input: [
              {
                type: "text",
                text: cleanText,
                annotations: [
                  {
                    type: "speech_metadata",
                    style: styleHint,
                  },
                ],
              },
            ],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [
                {
                  language: speechLang || "en-US",
                  voice: "Kore",
                },
              ],
            },
          });
          break;
        } catch (err) {
          lastErr = err;
          if (!isTransientOverload(err)) {
            throw err;
          }
        }
      }

      if (!interaction) {
        throw lastErr || new Error("TTS generation failed.");
      }

      const base64Audio = interaction.output_audio?.data;
      if (!base64Audio) {
        throw new Error("No audio returned by TTS model.");
      }

      const wavBuffer = Buffer.from(base64Audio, "base64");
      if (ttsAudioCache.size >= 250) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, wavBuffer);
      return wavBuffer;
    })();

    ttsInFlight.set(cacheKey, promise);
    try {
      return await promise;
    } finally {
      ttsInFlight.delete(cacheKey);
    }
  }

  function sendWavWithRange(req: express.Request, res: express.Response, wavBuffer: Buffer) {
    const range = req.headers.range;
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "public, max-age=86400");

    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match && match[1] ? Number(match[1]) : 0;
      const end =
        match && match[2]
          ? Math.min(Number(match[2]), wavBuffer.length - 1)
          : wavBuffer.length - 1;
      if (start >= 0 && start <= end && end < wavBuffer.length) {
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${wavBuffer.length}`);
        res.setHeader("Content-Length", String(end - start + 1));
        res.send(wavBuffer.subarray(start, end + 1));
        return;
      }
    }

    res.setHeader("Content-Length", String(wavBuffer.length));
    res.send(wavBuffer);
  }

  app.get("/api/tts", async (req, res) => {
    try {
      const rawText = typeof req.query.text === "string" ? req.query.text.trim() : "";
      const speechLang =
        typeof req.query.speechLang === "string" ? req.query.speechLang.trim() : "";
      if (!rawText) {
        res.status(400).json({ error: "text is required." });
        return;
      }
      const wavBuffer = await synthesizeTtsWav(rawText, speechLang);
      sendWavWithRange(req, res, wavBuffer);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const speechLang =
        typeof req.body?.speechLang === "string" ? req.body.speechLang.trim() : "";
      if (!rawText) {
        res.status(400).json({ error: "text is required." });
        return;
      }
      const wavBuffer = await synthesizeTtsWav(rawText, speechLang);
      sendWavWithRange(req, res, wavBuffer);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.get("/.well-known/assetlinks.json", (_req, res, next) => {
    const assetLinksPath = path.resolve(__dirname, "public/.well-known/assetlinks.json");
    if (fs.existsSync(assetLinksPath)) {
      res.type("application/json").sendFile(assetLinksPath);
      return;
    }
    next();
  });

  app.get("/assets/aistudio/1796017701864_ec9fc373.jpg", (_req, res, next) => {
    const logoPath = path.resolve(__dirname, "public/assets/aistudio/1796017701864_ec9fc373.jpg");
    if (fs.existsSync(logoPath)) {
      res.type("image/jpeg").sendFile(logoPath);
      return;
    }
    next();
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Superlingo server listening on http://localhost:${PORT}`);
  });
}

startServer();

import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "./firebase-applet-config.json" with { type: "json" };
import {
  activateVerifiedPaymentInSupabase,
  constantTimeEqual,
  getMayarPlan,
  inspectMayarWebhookEvent,
  recordMayarWebhookPayload,
  resolvePlanFromAmountAndHint,
  resolveSupabaseApiKey,
  updateSupabaseUserStatusOnPurchase,
  verifyMayarPaymentFast,
  type MayarPlanId,
} from "./shared/mayar.ts";
import {
  activateUserPremiumByAdmin,
  BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
  blockUserByAdmin,
  changeAdminPassword,
  deleteUserByAdmin,
  getFamilyPackStatusForUser,
  handleFamilyMasterPurchaseOrActivation,
  inviteFamilyPackMemberForUser,
  isUserBlockedInStore,
  isValidAdminDuration,
  issueAdminSessionToken,
  listAdminManagedUsers,
  removeFamilyPackMemberForUser,
  resolveAdminActivationEmailByIdentifier,
  syncRegisteredUserAccount,
  unblockUserByAdmin,
  verifyAdminCredentials,
  verifyAdminSessionToken,
  type AdminEnv,
} from "./shared/admin.ts";
import { clearFamilyRevocationMarker } from "./shared/familyPack.ts";
import {
  approveAffiliateCommissionForAdminActivation,
  confirmTeamLeaderBonusByAdmin,
  getAffiliateRecapForAdmin,
  getOwnAffiliateClosingsForPartner,
  markMonthlyPayrollPaidByAdmin,
  recordBuyerAffiliateAttributionInStore,
  registerAffiliatePartnerInStore,
  registerNodeFirestoreAffiliateReader,
  requestAffiliateWithdrawalInStore,
  resolveAffiliatePartnerPublicInfo,
  saveAffiliatePayoutSettingInStore,
  updateAffiliateWithdrawalStatusByAdmin,
  type AdminActivationCommissionResult,
  type AffiliateEnv,
  type AffiliatePayoutType,
  type AffiliateWithdrawalStatus,
  type TeamTierId,
} from "./shared/affiliate.ts";
import { normalizeWithdrawalStatusInput } from "./shared/teamLeader.ts";
import { handleWelcomeWaRequest } from "./shared/welcomeWa.ts";
import { extractWhatsAppFromInternalEmail, isValidWhatsApp628 } from "./shared/whatsapp.ts";
import {
  generateGroqTutorGreeting,
  generateGroqTutorIdeas,
  generateGroqTutorReply,
  GroqTutorError,
  resolveGroqApiKey,
  type GroqTutorEnv,
} from "./shared/groqTutor.ts";
import {
  getTutorQuotaStatus,
  recordTutorQuotaUsage,
} from "./shared/tutorQuota.ts";
import {
  checkClubSentenceWithCache,
  deleteClubMessage,
  getClubAvatarsForMember,
  getClubBootstrap,
  getClubMessages,
  getClubSummary,
  getOwnProfileAvatar,
  moderateClubPeer,
  postClubHeartbeat,
  postClubMessage,
  removeOwnProfileAvatar,
  saveOwnProfileAvatar,
  translateClubMessageWithCache,
  type ClubCallerIdentity,
  type ClubEnv,
} from "./shared/club.ts";
import {
  getAdminNotificationTestStatus,
  getPublicNotificationConfig,
  getUserNotificationStatus,
  handleSupabaseNotificationWebhook,
  recordAdminLocalPreviewLog,
  removeUserNotificationSubscription,
  runAdminNotificationTest,
  upsertUserNotificationSubscription,
  type NotificationEnv,
} from "./shared/notifications.ts";

const firebaseAdminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        projectId: firebaseConfig.projectId,
      });
const firebaseAdminAuth = getAuth(firebaseAdminApp);

registerNodeFirestoreAffiliateReader(async () => {
  const readCollection = async (fsDb: ReturnType<typeof getFirestore>, colName: string) => {
    try {
      const snap = await fsDb.collection(colName).limit(1000).get();
      return snap.docs.map((docSnap) => ({
        _docId: docSnap.id,
        _createTime: docSnap.createTime ? docSnap.createTime.toMillis() : undefined,
        _updateTime: docSnap.updateTime ? docSnap.updateTime.toMillis() : undefined,
        ...(docSnap.data() as Record<string, unknown>),
      }));
    } catch {
      return [];
    }
  };

  let fsDb = firebaseConfig.firestoreDatabaseId
    ? getFirestore(firebaseAdminApp, firebaseConfig.firestoreDatabaseId)
    : getFirestore(firebaseAdminApp);

  let [affiliates, affiliateCodes, users, affiliateReferrals, affiliateWithdrawals] =
    await Promise.all([
      readCollection(fsDb, "affiliates"),
      readCollection(fsDb, "affiliateCodes"),
      readCollection(fsDb, "users"),
      readCollection(fsDb, "affiliateReferrals"),
      readCollection(fsDb, "affiliateWithdrawals"),
    ]);

  if (
    firebaseConfig.firestoreDatabaseId &&
    affiliates.length === 0 &&
    affiliateCodes.length === 0 &&
    users.length === 0
  ) {
    fsDb = getFirestore(firebaseAdminApp);
    [affiliates, affiliateCodes, users, affiliateReferrals, affiliateWithdrawals] =
      await Promise.all([
        readCollection(fsDb, "affiliates"),
        readCollection(fsDb, "affiliateCodes"),
        readCollection(fsDb, "users"),
        readCollection(fsDb, "affiliateReferrals"),
        readCollection(fsDb, "affiliateWithdrawals"),
      ]);
  }

  return {
    affiliates,
    affiliateCodes,
    users,
    affiliateReferrals,
    affiliateWithdrawals,
  };
});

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
const FAST_MODEL = "gemini-3.1-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";
const DEFAULT_GENERATE_TIMEOUT_MS = 12_000;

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

function isTimeoutError(error: unknown): boolean {
  const name = error instanceof Error ? error.name : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    name === "AbortError" ||
    msg.includes("timed out") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("504") ||
    msg.includes("DEADLINE_EXCEEDED")
  );
}

function isTransientOverload(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    isTimeoutError(error)
  );
}

function parseFriendlyApiError(error: unknown): { status: number; message: string } {
  if (error instanceof GroqTutorError) {
    return { status: error.status, message: error.message };
  }
  const raw = error instanceof Error ? error.message : "Failed to reach AI tutor.";
  if (isTimeoutError(error)) {
    return {
      status: 504,
      message: "Respons AI Tutor melebihi batas waktu. Silakan tap Retry untuk mencoba lagi.",
    };
  }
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
    timeoutMs?: number;
  }
) {
  const timeoutMs = params.timeoutMs ?? DEFAULT_GENERATE_TIMEOUT_MS;
  const attempts: { model: string; thinkingLevel: ThinkingLevel; delayMs: number }[] = [
    { model: FAST_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 0 },
    { model: FAST_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 300 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.LOW, delayMs: 300 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    const controller = new AbortController();
    const timeoutError = new Error("AI tutor request timed out.");
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timerId = setTimeout(() => {
          controller.abort(timeoutError);
          reject(timeoutError);
        }, timeoutMs);
      });
      const requestPromise = ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          ...params.config,
          abortSignal: controller.signal,
          thinkingConfig: {
            thinkingLevel: attempt.thinkingLevel,
          },
        },
      });
      return await Promise.race([requestPromise, timeoutPromise]);
    } catch (err) {
      lastError = err;
      if (!isTransientOverload(err)) {
        throw err;
      }
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }
  throw lastError;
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
          res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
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

  app.get("/api/health", async (_req, res) => {
    const groqConfigured = Boolean(
      await resolveGroqApiKey(process.env as unknown as GroqTutorEnv)
    );
    res.json({
      ok: true,
      service: "superlingo-tutor",
      groqConfigured,
    });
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

  const forwardWelcomeWa = async (req: express.Request, res: express.Response) => {
    try {
      const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
      const authorization =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      const webHeaders = new Headers();
      if (origin) webHeaders.set("origin", origin);
      if (authorization) webHeaders.set("authorization", authorization);
      webHeaders.set("content-type", "application/json");
      const webReq = new Request("https://www.superlingo.my.id/api/welcome-wa", {
        method: req.method,
        headers: webHeaders,
        ...(req.method === "POST" ? { body: JSON.stringify(req.body ?? {}) } : {}),
      });
      const workerRes = await handleWelcomeWaRequest(webReq, {
        FONNTE_TOKEN: process.env.FONNTE_TOKEN,
        FIREBASE_PROJECT_ID: firebaseConfig.projectId,
      });
      workerRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const text = await workerRes.text();
      res.status(workerRes.status).send(text);
    } catch {
      res.status(500).json({
        ok: false,
        sent: false,
        error: "Gagal memproses pengiriman pesan welcome WhatsApp.",
      });
    }
  };

  app.options("/api/welcome-wa", forwardWelcomeWa);
  app.post("/api/welcome-wa", forwardWelcomeWa);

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

  async function resolveExpressTutorIdentity(req: express.Request): Promise<{
    email?: string;
    uid?: string;
    name?: string;
    idToken?: string;
    fallbackKey: string;
  }> {
    const rawIp =
      typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0]
        : req.ip || "guest";
    const fallbackKey = rawIp.trim().slice(0, 64) || "guest";
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    if (!authHeader.toLowerCase().startsWith("bearer ")) {
      return { fallbackKey };
    }
    const idToken = authHeader.slice(7).trim();
    if (!idToken) return { fallbackKey };
    try {
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      return {
        email:
          typeof decoded.email === "string"
            ? decoded.email.trim().toLowerCase()
            : undefined,
        uid: decoded.uid,
        name:
          typeof decoded.name === "string" ? decoded.name.trim() : undefined,
        idToken,
        fallbackKey,
      };
    } catch {
      return { fallbackKey };
    }
  }

  function getServerTutorEnv(): AdminEnv & GroqTutorEnv & ClubEnv & NotificationEnv {
    return {
      SUPABASE_URL: process.env.SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
      SUPABASE_USERS_TABLE: process.env.SUPABASE_USERS_TABLE,
      SUPABASE_EMAIL_COLUMN: process.env.SUPABASE_EMAIL_COLUMN,
      SUPABASE_ACTIVE_STATUS: process.env.SUPABASE_ACTIVE_STATUS,
      MAYAR_API_KEY: process.env.MAYAR_API_KEY,
      GROQ_API_KEY: process.env.GROQ_API_KEY,
      GROQ_KEY: process.env.GROQ_KEY,
      GROQ_MODEL: process.env.GROQ_MODEL,
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
      WEB_PUSH_VAPID_PUBLIC_KEY: process.env.WEB_PUSH_VAPID_PUBLIC_KEY,
      WEB_PUSH_VAPID_PRIVATE_KEY: process.env.WEB_PUSH_VAPID_PRIVATE_KEY,
      WEB_PUSH_SUBJECT: process.env.WEB_PUSH_SUBJECT,
      VITE_FIREBASE_VAPID_KEY: process.env.VITE_FIREBASE_VAPID_KEY,
      FCM_SERVER_KEY: process.env.FCM_SERVER_KEY,
      FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
      FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
      SUPABASE_WEBHOOK_SECRET: process.env.SUPABASE_WEBHOOK_SECRET,
      APP_URL: process.env.APP_URL,
    };
  }

  async function resolveExpressClubCaller(
    req: express.Request
  ): Promise<ClubCallerIdentity | null> {
    const identity = await resolveExpressTutorIdentity(req);
    if (!identity.uid || !identity.email) {
      return null;
    }
    return {
      uid: identity.uid,
      email: identity.email,
      name: identity.name,
      idToken: identity.idToken,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
    };
  }

  app.get("/api/tutor/quota", async (req, res) => {
    try {
      const identity = await resolveExpressTutorIdentity(req);
      const clientUsedRaw = Number(req.query.clientUsedSeconds);
      const clientUpdatedRaw = Number(req.query.clientUpdatedAtMs);
      const quota = await getTutorQuotaStatus({
        env: getServerTutorEnv(),
        email: identity.email,
        uid: identity.uid,
        idToken: identity.idToken,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        clientUsedSeconds: Number.isFinite(clientUsedRaw)
          ? clientUsedRaw
          : undefined,
        clientUpdatedAtMs: Number.isFinite(clientUpdatedRaw)
          ? clientUpdatedRaw
          : undefined,
        fallbackKey: identity.fallbackKey,
      });

      if (quota.blocked) {
        res.status(403).json({
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        });
        return;
      }

      res.json({ ok: true, quota });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post("/api/tutor/quota", async (req, res) => {
    try {
      const identity = await resolveExpressTutorIdentity(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const quota = await recordTutorQuotaUsage({
        env: getServerTutorEnv(),
        email: identity.email,
        uid: identity.uid,
        idToken: identity.idToken,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        deltaSeconds:
          typeof body.deltaSeconds === "number" ? body.deltaSeconds : 0,
        clientUsedSeconds:
          typeof body.clientUsedSeconds === "number"
            ? body.clientUsedSeconds
            : undefined,
        clientUpdatedAtMs:
          typeof body.clientUpdatedAtMs === "number"
            ? body.clientUpdatedAtMs
            : undefined,
        fallbackKey: identity.fallbackKey,
      });

      if (quota.blocked) {
        res.status(403).json({
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        });
        return;
      }

      res.json({ ok: true, quota });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post("/api/tutor/scenario-start", async (req, res) => {
    try {
      const {
        languageCode,
        languageName,
        nativeName,
        level,
        userName,
        scenarioTitle,
        scenarioContext,
        includeSuggestions,
        clientUsedSeconds,
        clientUpdatedAtMs,
      } = req.body ?? {};
      if (!languageName && !languageCode) {
        res.status(400).json({ error: "languageName or languageCode is required." });
        return;
      }

      const env = getServerTutorEnv();
      const identity = await resolveExpressTutorIdentity(req);
      const quota = await getTutorQuotaStatus({
        env,
        email: identity.email,
        uid: identity.uid,
        idToken: identity.idToken,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        clientUsedSeconds:
          typeof clientUsedSeconds === "number" ? clientUsedSeconds : undefined,
        clientUpdatedAtMs:
          typeof clientUpdatedAtMs === "number" ? clientUpdatedAtMs : undefined,
        fallbackKey: identity.fallbackKey,
      });

      if (quota.blocked) {
        res.status(403).json({
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        });
        return;
      }

      if (quota.isExpired && !quota.isPremium) {
        res.status(403).json({
          ok: false,
          code: "TRIAL_EXPIRED",
          error:
            "Waktu Free Trial AI Tutor 10 menit Anda telah habis. Upgrade ke Superlingo PREMIUM untuk chat tanpa batas.",
          quota,
        });
        return;
      }

      const resolvedName =
        typeof userName === "string" && userName.trim()
          ? userName.trim()
          : identity.name;

      const result = await generateGroqTutorGreeting({
        env,
        languageCode: typeof languageCode === "string" ? languageCode : undefined,
        languageName: typeof languageName === "string" ? languageName : undefined,
        nativeName: typeof nativeName === "string" ? nativeName : undefined,
        level: typeof level === "string" ? level : undefined,
        userName: resolvedName,
        topicTitle:
          typeof scenarioTitle === "string" ? scenarioTitle : undefined,
        topicContext:
          typeof scenarioContext === "string" ? scenarioContext : undefined,
      });

      const withSuggestions = includeSuggestions !== false;
      res.json({
        tutorName: result.tutorName,
        reply: result.reply,
        translationId: result.translationId,
        stepIndex: 0,
        isComplete: false,
        model: result.model,
        quota,
        ...(withSuggestions ? { suggestions: result.suggestions } : {}),
      });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/chat", async (req, res) => {
    try {
      const {
        languageCode,
        languageName,
        nativeName,
        level,
        userName,
        scenarioTitle,
        scenarioContext,
        history,
        userMessage,
        includeSuggestions,
        deltaSeconds,
        clientUsedSeconds,
        clientUpdatedAtMs,
      } = req.body ?? {};

      if ((!languageName && !languageCode) || !userMessage) {
        res.status(400).json({ error: "languageName and userMessage are required." });
        return;
      }

      const env = getServerTutorEnv();
      const identity = await resolveExpressTutorIdentity(req);
      const quota = await recordTutorQuotaUsage({
        env,
        email: identity.email,
        uid: identity.uid,
        idToken: identity.idToken,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        deltaSeconds: typeof deltaSeconds === "number" ? deltaSeconds : 0,
        clientUsedSeconds:
          typeof clientUsedSeconds === "number" ? clientUsedSeconds : undefined,
        clientUpdatedAtMs:
          typeof clientUpdatedAtMs === "number" ? clientUpdatedAtMs : undefined,
        fallbackKey: identity.fallbackKey,
      });

      if (quota.blocked) {
        res.status(403).json({
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        });
        return;
      }

      if (quota.isExpired && !quota.isPremium) {
        res.status(403).json({
          ok: false,
          code: "TRIAL_EXPIRED",
          error:
            "Waktu Free Trial AI Tutor 10 menit Anda telah habis. Upgrade ke Superlingo PREMIUM untuk chat tanpa batas.",
          quota,
        });
        return;
      }

      const resolvedName =
        typeof userName === "string" && userName.trim()
          ? userName.trim()
          : identity.name;

      const result = await generateGroqTutorReply({
        env,
        languageCode: typeof languageCode === "string" ? languageCode : undefined,
        languageName: typeof languageName === "string" ? languageName : undefined,
        nativeName: typeof nativeName === "string" ? nativeName : undefined,
        level: typeof level === "string" ? level : undefined,
        userName: resolvedName,
        topicTitle:
          typeof scenarioTitle === "string" ? scenarioTitle : undefined,
        topicContext:
          typeof scenarioContext === "string" ? scenarioContext : undefined,
        userMessage: String(userMessage),
        history: Array.isArray(history)
          ? (history as Array<{ role?: string; text?: string }>)
          : undefined,
      });

      const withSuggestions = includeSuggestions !== false;
      res.json({
        tutorName: result.tutorName,
        reply: result.reply,
        translationId: result.translationId,
        hasMistake: result.hasMistake,
        mistakeExplanation: result.mistakeExplanation,
        nativeSuggestion: result.nativeSuggestion,
        xpEarned: result.xpEarned,
        stepIndex: 0,
        isComplete: false,
        model: result.model,
        quota,
        ...(withSuggestions ? { suggestions: result.suggestions } : {}),
      });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/tutor/ideas", async (req, res) => {
    try {
      const { languageCode, languageName, nativeName, history } = req.body ?? {};
      if (!languageName && !languageCode) {
        res.status(400).json({ error: "languageName or languageCode is required." });
        return;
      }

      const result = await generateGroqTutorIdeas({
        env: getServerTutorEnv(),
        languageCode: typeof languageCode === "string" ? languageCode : undefined,
        languageName: typeof languageName === "string" ? languageName : undefined,
        nativeName: typeof nativeName === "string" ? nativeName : undefined,
        history: Array.isArray(history)
          ? (history as Array<{ role?: string; text?: string }>)
          : undefined,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  const parseOptBool = (val: unknown): boolean | undefined => {
    if (val === true || val === "true") return true;
    if (val === false || val === "false") return false;
    return undefined;
  };

  app.get("/api/club/summary", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const summary = await getClubSummary({
        env: getServerTutorEnv(),
        caller,
        isKidsMode: parseOptBool(req.query.kidsMode),
      });
      res.json(summary);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat ringkasan Superlingo Club.",
      });
    }
  });

  app.get("/api/club/bootstrap", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const langCode =
        typeof req.query.langCode === "string"
          ? req.query.langCode.trim()
          : undefined;
      const limitRaw = Number(req.query.limit);
      const result = await getClubBootstrap({
        env: getServerTutorEnv(),
        caller,
        langCode,
        limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
        isKidsMode: parseOptBool(req.query.kidsMode),
        kidsDmOnly: parseOptBool(req.query.kidsDmOnly) === true,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat ruang Superlingo Club.",
      });
    }
  });

  app.post("/api/club/heartbeat", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await postClubHeartbeat({
        env: getServerTutorEnv(),
        caller,
        langCode: typeof body.langCode === "string" ? body.langCode : undefined,
        channelType: body.channelType === "dm" ? "dm" : "group",
        peerUid: typeof body.peerUid === "string" ? body.peerUid : undefined,
        afterMs: typeof body.afterMs === "number" ? body.afterMs : undefined,
        isKidsMode: parseOptBool(body.isKidsMode ?? body.kidsMode),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui status online Club.",
      });
    }
  });

  app.get("/api/club/messages", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const channelType = req.query.channelType === "dm" ? "dm" : "group";
      const peerUid =
        typeof req.query.peerUid === "string"
          ? req.query.peerUid.trim()
          : undefined;
      const beforeRaw = Number(req.query.beforeMs);
      const afterRaw = Number(req.query.afterMs);
      const limitRaw = Number(req.query.limit);
      const result = await getClubMessages({
        env: getServerTutorEnv(),
        caller,
        channelType,
        peerUid,
        beforeMs: Number.isFinite(beforeRaw) && beforeRaw > 0 ? beforeRaw : undefined,
        afterMs: Number.isFinite(afterRaw) && afterRaw > 0 ? afterRaw : undefined,
        limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
        isKidsMode: parseOptBool(req.query.kidsMode),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat pesan Superlingo Club.",
      });
    }
  });

  app.post("/api/club/messages", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await postClubMessage({
        env: getServerTutorEnv(),
        caller,
        channelType: body.channelType === "dm" ? "dm" : "group",
        recipientUid:
          typeof body.recipientUid === "string" ? body.recipientUid : undefined,
        recipientName:
          typeof body.recipientName === "string" ? body.recipientName : undefined,
        langCode: typeof body.langCode === "string" ? body.langCode : undefined,
        content: body.content,
        isKidsMode: parseOptBool(body.isKidsMode ?? body.kidsMode),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal mengirim pesan Superlingo Club.",
      });
    }
  });

  app.delete("/api/club/messages", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const queryMessageId =
        typeof req.query.messageId === "string" ? req.query.messageId.trim() : "";
      const bodyMessageId =
        typeof body.messageId === "string" ? body.messageId.trim() : "";
      const queryChannel =
        typeof req.query.channelType === "string" ? req.query.channelType : "";
      const resolvedChannel =
        queryChannel === "dm" || body.channelType === "dm" ? "dm" : "group";
      const result = await deleteClubMessage({
        env: getServerTutorEnv(),
        caller,
        messageId: queryMessageId || bodyMessageId,
        channelType: resolvedChannel,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menghapus pesan Superlingo Club.",
      });
    }
  });

  app.post("/api/club/moderate", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawAction = typeof body.action === "string" ? body.action.trim() : "";
      const action =
        rawAction === "block" || rawAction === "unblock" || rawAction === "report"
          ? rawAction
          : ("report" as const);
      const result = await moderateClubPeer({
        env: getServerTutorEnv(),
        caller,
        action,
        targetUid: typeof body.targetUid === "string" ? body.targetUid : "",
        targetName:
          typeof body.targetName === "string" ? body.targetName : undefined,
        messageId: typeof body.messageId === "string" ? body.messageId : undefined,
        reason: typeof body.reason === "string" ? body.reason : undefined,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memproses aksi moderasi Club.",
      });
    }
  });

  app.post("/api/club/check-sentence", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await checkClubSentenceWithCache({
        env: getServerTutorEnv(),
        caller,
        text: typeof body.text === "string" ? body.text : "",
        langCode: typeof body.langCode === "string" ? body.langCode : undefined,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memeriksa kalimat Club.",
      });
    }
  });

  app.post("/api/club/translate", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await translateClubMessageWithCache({
        env: getServerTutorEnv(),
        caller,
        text: typeof body.text === "string" ? body.text : "",
        sourceLangCode:
          typeof body.sourceLangCode === "string" ? body.sourceLangCode : undefined,
        targetLangCode:
          typeof body.targetLangCode === "string" ? body.targetLangCode : undefined,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menerjemahkan pesan Club.",
      });
    }
  });

  app.post("/api/club/avatars", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await getClubAvatarsForMember({
        env: getServerTutorEnv(),
        caller,
        uids: body.uids,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat foto profil member Club.",
      });
    }
  });

  app.get("/api/notifications/config", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(getPublicNotificationConfig(getServerTutorEnv()));
  });

  app.get("/api/notifications/status", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const result = await getUserNotificationStatus({
        env: getServerTutorEnv(),
        caller,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memeriksa status notifikasi.",
      });
    }
  });

  app.post("/api/notifications/subscribe", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await upsertUserNotificationSubscription({
        env: getServerTutorEnv(),
        caller,
        subscription: body.subscription,
        fcmToken: body.fcmToken,
        deviceLabel: body.deviceLabel,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan langganan notifikasi.",
      });
    }
  });

  app.post("/api/notifications/unsubscribe", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await removeUserNotificationSubscription({
        env: getServerTutorEnv(),
        caller,
        endpoint: body.endpoint,
        fcmToken: body.fcmToken,
        removeAll: Boolean(body.removeAll),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menonaktifkan notifikasi.",
      });
    }
  });

  app.delete("/api/notifications/unsubscribe", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await removeUserNotificationSubscription({
        env: getServerTutorEnv(),
        caller,
        endpoint: body.endpoint,
        fcmToken: body.fcmToken,
        removeAll: Boolean(body.removeAll),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menonaktifkan notifikasi.",
      });
    }
  });

  app.post("/api/notifications/webhook", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const secretHeader =
        (typeof req.headers["x-supabase-webhook-secret"] === "string"
          ? req.headers["x-supabase-webhook-secret"]
          : typeof req.headers["x-webhook-secret"] === "string"
            ? req.headers["x-webhook-secret"]
            : "") || "";
      const result = await handleSupabaseNotificationWebhook({
        env: getServerTutorEnv(),
        secretHeader,
        body: ((req.body ?? {}) as Record<string, unknown>),
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memproses webhook notifikasi.",
      });
    }
  });

  app.get("/api/profile/avatar", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const result = await getOwnProfileAvatar({
        env: getServerTutorEnv(),
        caller,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal mengambil foto profil.",
      });
    }
  });

  app.post("/api/profile/avatar", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (body.action === "remove") {
        const result = await removeOwnProfileAvatar({
          env: getServerTutorEnv(),
          caller,
        });
        res.status(result.status).json(result.body);
        return;
      }
      const result = await saveOwnProfileAvatar({
        env: getServerTutorEnv(),
        caller,
        photoDataUrl: body.photoDataUrl,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan foto profil.",
      });
    }
  });

  app.delete("/api/profile/avatar", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      const result = await removeOwnProfileAvatar({
        env: getServerTutorEnv(),
        caller,
      });
      res.status(result.status).json(result.body);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menghapus foto profil.",
      });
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

  app.all("/api/mayar/webhook", (req, res) => {
    const method = req.method.toUpperCase();

    if (method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-Mayar-Token, X-Callback-Token, X-Mayar-Signature, X-Webhook-Token"
      );
      res.status(204).end();
      return;
    }

    if (method === "HEAD") {
      res.status(200).end();
      return;
    }

    if (method === "GET") {
      res.status(200).json({
        ok: true,
        received: true,
        status: "ready",
        message: "Mayar webhook endpoint is active",
        path: "/api/mayar/webhook",
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (method !== "POST") {
      res.status(200).json({
        ok: true,
        received: true,
        message: "webhook received",
        method,
      });
      return;
    }

    let payload: unknown = {};
    try {
      payload = req.body ?? {};
    } catch (err) {
      console.error("[Mayar Webhook] Invalid request body:", err);
      res.status(400).json({ ok: false, error: "Invalid JSON webhook payload." });
      return;
    }

    const inspection = inspectMayarWebhookEvent(payload);
    const configuredToken = (process.env.MAYAR_WEBHOOK_TOKEN || "").trim();

    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const candidate =
      (typeof req.headers["x-mayar-token"] === "string"
        ? req.headers["x-mayar-token"].trim()
        : "") ||
      (typeof req.headers["x-callback-token"] === "string"
        ? req.headers["x-callback-token"].trim()
        : "") ||
      (typeof req.headers["x-mayar-signature"] === "string"
        ? req.headers["x-mayar-signature"].trim()
        : "") ||
      (typeof req.headers["x-webhook-token"] === "string"
        ? req.headers["x-webhook-token"].trim()
        : "") ||
      bearer ||
      (typeof req.query.token === "string" ? req.query.token.trim() : "");

    const tokenMatches = configuredToken
      ? Boolean(candidate && constantTimeEqual(candidate, configuredToken))
      : true;

    if (
      configuredToken &&
      !tokenMatches &&
      !inspection.isTestEvent &&
      inspection.hasTransactionData
    ) {
      console.warn("[Mayar Webhook] Rejected unauthenticated live transaction payload.");
      res.status(401).json({ ok: false, error: "Unauthorized webhook token." });
      return;
    }

    const isVerifiedTransaction = tokenMatches && !inspection.isTestEvent;
    const recorded = isVerifiedTransaction ? recordMayarWebhookPayload(payload) : null;
    const shouldActivatePurchase = isVerifiedTransaction && inspection.isPurchaseSuccess;

    if (shouldActivatePurchase) {
      const supabaseEnv = {
        SUPABASE_URL: process.env.SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
        SUPABASE_USERS_TABLE: process.env.SUPABASE_USERS_TABLE,
        SUPABASE_EMAIL_COLUMN: process.env.SUPABASE_EMAIL_COLUMN,
        SUPABASE_ACTIVE_STATUS: process.env.SUPABASE_ACTIVE_STATUS,
      };
      void updateSupabaseUserStatusOnPurchase({
        env: supabaseEnv,
        inspection,
        recordedPayment: recorded,
      }).catch((err) => {
        console.error("[Mayar Webhook] Supabase activation error:", err);
      });

      const resolvedPlanId =
        recorded?.planId ||
        resolvePlanFromAmountAndHint(inspection.amount, inspection.productHint);
      const resolvedPlan = getMayarPlan(resolvedPlanId);
      const paidCustomerEmail = (recorded?.customerEmail || inspection.customerEmail || "")
        .trim()
        .toLowerCase();
      if (paidCustomerEmail) {
        void (async () => {
          try {
            if (resolvedPlan.id === "family_30_days") {
              const nowMs = Date.now();
              const paidAtMs =
                recorded?.paidAt && recorded.paidAt <= nowMs ? recorded.paidAt : nowMs;
              const expiresAtMs =
                recorded?.expiresAt && recorded.expiresAt > nowMs
                  ? recorded.expiresAt
                  : paidAtMs + resolvedPlan.durationDays * 24 * 60 * 60 * 1000;
              await handleFamilyMasterPurchaseOrActivation({
                env: supabaseEnv as AdminEnv,
                email: paidCustomerEmail,
                name: recorded?.customerName || inspection.customerName || undefined,
                activatedAtMs: paidAtMs,
                expiresAtMs,
                resetReplacementQuota: true,
              });
            } else {
              await clearFamilyRevocationMarker({
                env: supabaseEnv,
                email: paidCustomerEmail,
              });
            }
          } catch (famErr) {
            console.error("[Mayar Webhook] Family Pack activation error:", famErr);
          }
        })();
      }
    }

    res.status(200).json({
      ok: true,
      received: true,
      message: "webhook received",
      mode: inspection.isTestEvent ? "test" : "event",
      event: inspection.eventType,
      purchaseSuccess: shouldActivatePurchase,
      tokenVerified: tokenMatches,
      recorded: Boolean(recorded),
      planId: recorded?.planId || null,
    });
  });

  app.all("/api/mayar/verify-payment", async (req, res) => {
    try {
      const method = req.method.toUpperCase();
      if (method === "HEAD") {
        res.status(200).end();
        return;
      }
      if (method !== "GET" && method !== "POST") {
        res.setHeader("Allow", "GET, POST, HEAD, OPTIONS");
        res.status(405).json({
          ok: false,
          status: "error",
          error: `Method ${method} tidak diizinkan. Gunakan POST atau GET.`,
        });
        return;
      }

      if (method === "GET") {
        const qEmail = typeof req.query.email === "string" ? req.query.email : "";
        const qTxId =
          (typeof req.query.transactionId === "string" && req.query.transactionId) ||
          (typeof req.query.transaction_id === "string" && req.query.transaction_id) ||
          (typeof req.query.tx_id === "string" && req.query.tx_id) ||
          (typeof req.query.id === "string" && req.query.id) ||
          "";
        if (!qEmail.trim() && !qTxId.trim()) {
          res.status(200).json({
            ok: true,
            status: "ready",
            message:
              "Mayar verify-payment endpoint is active. Gunakan POST JSON atau GET ?email=... untuk verifikasi transaksi.",
            path: "/api/mayar/verify-payment",
          });
          return;
        }
      }

      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      const idToken = authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.slice(7).trim()
        : "";

      let verifiedAuthEmail = "";
      if (idToken) {
        try {
          const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
          verifiedAuthEmail =
            typeof decoded.email === "string" ? decoded.email.trim().toLowerCase() : "";
        } catch {
          // Allow fallback to verified email/transactionId lookup on /payment-success
        }
      }

      const sourceData =
        method === "GET" ? (req.query as Record<string, unknown>) : ((req.body ?? {}) as Record<string, unknown>);

      const {
        languageCode,
        languageName,
        planId,
        startedAt,
        transactionId,
        orderRef,
        email,
      } = sourceData;

      const rawEmail =
        typeof email === "string"
          ? email
          : typeof sourceData.customer_email === "string"
            ? sourceData.customer_email
            : "";
      const bodyEmail =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim().toLowerCase())
          ? rawEmail.trim().toLowerCase().slice(0, 160)
          : "";
      const targetEmail = bodyEmail || verifiedAuthEmail;

      const safeLangCode =
        typeof languageCode === "string" && languageCode.trim()
          ? languageCode.trim().slice(0, 12)
          : "es";
      const safeLangName =
        typeof languageName === "string" && languageName.trim()
          ? languageName.trim().slice(0, 60)
          : "Spanish";
      const rawPlanVal =
        typeof planId === "string"
          ? planId
          : typeof sourceData.plan === "string"
            ? sourceData.plan
            : "";
      const requestedPlanId = rawPlanVal.trim()
        ? (getMayarPlan(rawPlanVal.trim()).id as MayarPlanId)
        : undefined;
      const numericStartedAt = Number(startedAt);
      const safeStartedAt =
        Number.isFinite(numericStartedAt) && numericStartedAt > 0 ? numericStartedAt : undefined;
      const rawTxVal =
        typeof transactionId === "string"
          ? transactionId
          : typeof sourceData.transaction_id === "string"
            ? sourceData.transaction_id
            : typeof sourceData.tx_id === "string"
              ? sourceData.tx_id
              : typeof sourceData.id === "string"
                ? sourceData.id
                : "";
      const safeTxId = rawTxVal.trim() ? rawTxVal.trim().slice(0, 128) : undefined;
      const rawOrderRefVal =
        typeof orderRef === "string"
          ? orderRef
          : typeof sourceData.order_ref === "string"
            ? sourceData.order_ref
            : typeof sourceData.ref === "string"
              ? sourceData.ref
              : "";
      const safeOrderRef = rawOrderRefVal.trim()
        ? rawOrderRefVal.trim().slice(0, 100)
        : `SLG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

      if (!targetEmail && !safeTxId) {
        res.json({
          ok: true,
          status: "pending",
          needsEmail: true,
          message:
            "Masukkan email yang Anda gunakan saat membayar di Mayar atau ID transaksi untuk mengecek aktivasi paket.",
        });
        return;
      }

      const supabaseEnv = {
        SUPABASE_URL: process.env.SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
        SUPABASE_USERS_TABLE: process.env.SUPABASE_USERS_TABLE,
        SUPABASE_EMAIL_COLUMN: process.env.SUPABASE_EMAIL_COLUMN,
        SUPABASE_ACTIVE_STATUS: process.env.SUPABASE_ACTIVE_STATUS,
      };
      if (targetEmail && (await isUserBlockedInStore(targetEmail, supabaseEnv as AdminEnv))) {
        res.status(403).json({
          ok: false,
          status: "error",
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator",
        });
        return;
      }
      const apiKey = (process.env.MAYAR_API_KEY || process.env.MAYAR_KEY || "").trim();
      const hasSupabaseKey = Boolean(
        process.env.SUPABASE_URL && resolveSupabaseApiKey(supabaseEnv)
      );
      const verifiedPayment = await verifyMayarPaymentFast({
        apiKey,
        env: supabaseEnv,
        email: targetEmail || undefined,
        planId: requestedPlanId,
        startedAt: safeStartedAt,
        transactionId: safeTxId,
        timeoutMs: 3800,
      });

      if (!verifiedPayment) {
        res.json({
          ok: true,
          status: "pending",
          needsEmail: false,
          apiConfigured: Boolean(apiKey),
          supabaseConfigured: hasSupabaseKey,
          message:
            apiKey || hasSupabaseKey
              ? "Pembayaran belum tercatat lunas untuk email tersebut. Jika baru saja membayar, tunggu beberapa detik lalu coba periksa lagi."
              : "Konfigurasi MAYAR_API_KEY atau SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY belum aktif di server.",
        });
        return;
      }

      let supabaseSynced = verifiedPayment.source === "supabase_db";
      if (!supabaseSynced && hasSupabaseKey) {
        const syncRes = await activateVerifiedPaymentInSupabase({
          env: supabaseEnv,
          verifiedPayment,
          fallbackEmail: targetEmail,
        });
        supabaseSynced = syncRes.ok;
      }

      const activatedPlan = getMayarPlan(verifiedPayment.planId);
      const now = Date.now();
      const paidAt =
        verifiedPayment.paidAt && verifiedPayment.paidAt <= now ? verifiedPayment.paidAt : now;
      const resolvedDurationDays = verifiedPayment.durationDays || activatedPlan.durationDays;
      const expiresAt =
        typeof verifiedPayment.expiresAt === "number" && verifiedPayment.expiresAt > now
          ? verifiedPayment.expiresAt
          : paidAt + resolvedDurationDays * 24 * 60 * 60 * 1000;

      const paidCustomerEmail = (verifiedPayment.customerEmail || targetEmail || "").trim().toLowerCase();
      let familyRole: "family_master" | "family_member" | undefined;
      let familyMasterEmail: string | undefined;
      let planLabel =
        verifiedPayment.source === "admin_manual"
          ? `Superlingo Premium (${resolvedDurationDays} Hari)`
          : activatedPlan.label;

      if (paidCustomerEmail) {
        try {
          if (activatedPlan.id === "family_30_days") {
            let isExistingMember = false;
            if (verifiedPayment.source === "supabase_db") {
              const currentFamily = await getFamilyPackStatusForUser({
                env: supabaseEnv as AdminEnv,
                email: paidCustomerEmail,
              });
              if (currentFamily.role === "family_member") {
                isExistingMember = true;
                familyRole = "family_member";
                familyMasterEmail = currentFamily.masterEmail;
                planLabel = "Family Pack (Family Member)";
              }
            }
            if (!isExistingMember) {
              await handleFamilyMasterPurchaseOrActivation({
                env: supabaseEnv as AdminEnv,
                email: paidCustomerEmail,
                name: verifiedPayment.customerName || undefined,
                activatedAtMs: paidAt,
                expiresAtMs: expiresAt,
                resetReplacementQuota: true,
              });
              familyRole = "family_master";
              planLabel = "Family Pack (Family Master · 30 Hari)";
            }
          } else {
            await clearFamilyRevocationMarker({ env: supabaseEnv, email: paidCustomerEmail });
          }
        } catch (famErr) {
          console.warn("[Mayar Verify Express] Family Pack sync skipped:", famErr);
        }
      }

      res.json({
        ok: true,
        status: "paid",
        verifiedVia: verifiedPayment.source,
        supabaseSynced,
        customerEmail: paidCustomerEmail,
        customerName: verifiedPayment.customerName || "",
        planId: activatedPlan.id,
        plan: planLabel,
        ...(familyRole ? { familyRole } : {}),
        ...(familyMasterEmail ? { familyMasterEmail } : {}),
        durationDays: resolvedDurationDays,
        priceIdr: activatedPlan.priceIdr,
        languageCode: safeLangCode,
        languageName: safeLangName,
        paymentMethod: verifiedPayment.source === "admin_manual" ? "Admin / Mayar" : "Mayar",
        activatedAt: paidAt,
        expiresAt,
        orderRef: safeOrderRef,
        mayarTransactionId: verifiedPayment.transactionId,
        mayarCustomerId: verifiedPayment.customerId,
      });
    } catch (error) {
      const { status, message } = parseFriendlyApiError(error);
      res.status(status).json({ error: message });
    }
  });

  const getServerAdminEnv = (): AdminEnv & NotificationEnv & AffiliateEnv => ({
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    MAYAR_API_KEY: process.env.MAYAR_API_KEY,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_USERS_TABLE: process.env.SUPABASE_USERS_TABLE,
    SUPABASE_EMAIL_COLUMN: process.env.SUPABASE_EMAIL_COLUMN,
    SUPABASE_ACTIVE_STATUS: process.env.SUPABASE_ACTIVE_STATUS,
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    FIREBASE_DATABASE_ID: process.env.FIREBASE_DATABASE_ID,
    WEB_PUSH_VAPID_PUBLIC_KEY: process.env.WEB_PUSH_VAPID_PUBLIC_KEY,
    WEB_PUSH_VAPID_PRIVATE_KEY: process.env.WEB_PUSH_VAPID_PRIVATE_KEY,
    WEB_PUSH_SUBJECT: process.env.WEB_PUSH_SUBJECT,
    VITE_FIREBASE_VAPID_KEY: process.env.VITE_FIREBASE_VAPID_KEY,
    FCM_SERVER_KEY: process.env.FCM_SERVER_KEY,
    FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
    SUPABASE_WEBHOOK_SECRET: process.env.SUPABASE_WEBHOOK_SECRET,
    APP_URL: process.env.APP_URL,
  });

  app.post("/api/users/register-sync", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.startsWith("Bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized: Token tidak ditemukan." });
        return;
      }

      const idToken = authHeader.slice("Bearer ".length).trim();
      if (!idToken) {
        res.status(401).json({ ok: false, error: "Unauthorized: Token tidak valid." });
        return;
      }

      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.email) {
        res.status(400).json({ ok: false, error: "Email akun tidak tersedia." });
        return;
      }

      const rawFullName =
        typeof req.body?.fullName === "string" && req.body.fullName.trim().length >= 2
          ? req.body.fullName.trim().slice(0, 100)
          : typeof decoded.name === "string"
            ? decoded.name
            : undefined;
      const rawIntent =
        typeof req.body?.intent === "string" ? req.body.intent.trim().toLowerCase() : "";
      const intent =
        rawIntent === "login" || rawIntent === "register" || rawIntent === "check"
          ? rawIntent
          : "session";
      const rawWa = typeof req.body?.whatsapp === "string" ? req.body.whatsapp.trim() : "";
      const whatsapp = isValidWhatsApp628(rawWa)
        ? rawWa
        : extractWhatsAppFromInternalEmail(decoded.email) || undefined;
      const referredByCode =
        typeof req.body?.referredByCode === "string"
          ? req.body.referredByCode.trim().toLowerCase()
          : "";

      const synced = await syncRegisteredUserAccount({
        env: getServerAdminEnv(),
        email: decoded.email,
        name: rawFullName,
        uid: decoded.uid,
        whatsapp,
        intent,
        firestoreAuth: {
          projectId: firebaseConfig.projectId,
          databaseId: firebaseConfig.firestoreDatabaseId,
          idToken,
        },
      });

      if (synced.blocked || !synced.ok) {
        res.status(403).json({
          ok: false,
          blocked: true,
          deleted: Boolean(synced.deleted),
          action: synced.action || "blocked",
          error:
            synced.error ||
            BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
        });
        return;
      }

      if (referredByCode && (intent === "register" || intent === "login" || intent === "session")) {
        try {
          await recordBuyerAffiliateAttributionInStore({
            env: getServerAdminEnv(),
            buyerEmail: decoded.email,
            buyerUid: decoded.uid,
            buyerName: rawFullName,
            buyerWhatsapp: whatsapp,
            partnerCode: referredByCode,
          });
        } catch {
          // non-fatal attribution sync
        }
      }

      res.json({
        ok: true,
        action: synced.action,
        canReRegister: Boolean(synced.canReRegister),
        storageMode: synced.storageMode,
        user: synced.user,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal menyinkronkan akun.";
      res.status(401).json({ ok: false, error: message });
    }
  });

  app.post("/api/admin/login", async (req, res) => {
    try {
      const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!username || !password) {
        res.status(400).json({ ok: false, error: "Username dan password wajib diisi." });
        return;
      }

      const env = getServerAdminEnv();
      const valid = await verifyAdminCredentials(username, password, env);
      if (!valid) {
        res.status(401).json({ ok: false, error: "Username atau password admin tidak sesuai." });
        return;
      }

      const session = await issueAdminSessionToken(username, env);
      res.json({
        ok: true,
        username,
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memproses login admin.",
      });
    }
  });

  app.post("/api/admin/change-password", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const confirmPassword =
      typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : undefined;

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      res.status(400).json({
        ok: false,
        error: "Konfirmasi password baru tidak sama.",
      });
      return;
    }

    try {
      const result = await changeAdminPassword({
        env,
        username: adminSession.username,
        currentPassword,
        newPassword,
      });

      if (!result.ok) {
        const statusCode = result.error?.includes("tidak sesuai") ? 401 : 400;
        res.status(statusCode).json({
          ok: false,
          error: result.error || "Gagal memperbarui password admin.",
        });
        return;
      }

      const refreshedSession = await issueAdminSessionToken(adminSession.username, env);
      res.json({
        ok: true,
        username: adminSession.username,
        token: refreshedSession.token,
        expiresAt: refreshedSession.expiresAt,
        storageMode: result.storageMode,
        warning: result.warning,
        message: "Password admin berhasil diperbarui.",
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memperbarui password admin.",
      });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      const result = await listAdminManagedUsers(env);
      res.json({
        ok: true,
        users: result.users,
        storageMode: result.storageMode,
        supabaseError: result.supabaseError,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat daftar pengguna.",
      });
    }
  });

  app.post("/api/admin/activate", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const rawWhatsapp = typeof req.body?.whatsapp === "string" ? req.body.whatsapp.trim() : "";
    const resolvedTarget = await resolveAdminActivationEmailByIdentifier({
      env,
      email: rawEmail,
      whatsapp: rawWhatsapp,
    });
    const email = resolvedTarget?.email || "";
    const durationDays = Number(req.body?.durationDays);
    const name =
      (typeof req.body?.name === "string" ? req.body.name.trim() : "") ||
      resolvedTarget?.matchedUser?.name ||
      undefined;
    const planId = req.body?.planId === "family_30_days" ? "family_30_days" : undefined;
    const promoCode =
      typeof req.body?.promoCode === "string" && req.body.promoCode.trim()
        ? req.body.promoCode.trim()
        : undefined;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        ok: false,
        error: "Nomor WhatsApp (awalan 628) atau format email pengguna tidak valid.",
      });
      return;
    }
    if (!isValidAdminDuration(durationDays)) {
      res.status(400).json({
        ok: false,
        error: "Durasi aktivasi harus 30, 60, 90, 180, atau 365 hari.",
      });
      return;
    }

    try {
      const activated = await activateUserPremiumByAdmin({
        env,
        email,
        durationDays,
        name,
        planId,
      });

      let affiliateCommission: AdminActivationCommissionResult | null = null;
      try {
        affiliateCommission = await approveAffiliateCommissionForAdminActivation({
          env,
          buyerEmail: email,
          buyerName: activated.user.name || name,
          durationDays,
          planId,
          promoCode,
        });
      } catch (affErr) {
        console.warn("[AdminActivate] Non-blocking affiliate commission skipped:", affErr);
      }

      const expiryLabel = activated.user.expiresAt
        ? new Date(activated.user.expiresAt).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "-";

      const isFamilyMaster = planId === "family_30_days";

      res.json({
        ok: true,
        user: activated.user,
        extendedFromExisting: activated.extendedFromExisting,
        previousExpiresAt: activated.previousExpiresAt,
        storageMode: activated.storageMode,
        warning: activated.error,
        affiliateCommission: affiliateCommission
          ? {
              credited: affiliateCommission.credited,
              duplicatePrevented: affiliateCommission.duplicatePrevented,
              partnerCode: affiliateCommission.partnerCode,
              partnerName: affiliateCommission.partnerName,
              partnerMemberNumber: affiliateCommission.partnerMemberNumber,
              partnerLayer: affiliateCommission.partnerLayer,
              planId: affiliateCommission.planId,
              planLabel: affiliateCommission.planLabel,
              planPriceIdr: affiliateCommission.planPriceIdr,
              commissionRate: affiliateCommission.commissionRate,
              commissionIdr: affiliateCommission.commissionIdr,
              ppValue: affiliateCommission.ppValue,
              isPromoBlast2027: affiliateCommission.isPromoBlast2027,
              ppDuplicateToUpline: affiliateCommission.ppDuplicateToUpline,
              uplineCommissionEligible: affiliateCommission.uplineCommissionEligible,
            }
          : null,
        message: isFamilyMaster
          ? activated.extendedFromExisting
            ? `Family Pack Master ${email} diperpanjang +${durationDays} hari (hingga ${expiryLabel}). Anggota aktif ikut diperpanjang.`
            : `Akun ${email} berhasil diaktifkan sebagai Family Master (6 Slot Akun) selama ${durationDays} hari (hingga ${expiryLabel}).`
          : activated.extendedFromExisting
            ? `Masa aktif ${email} diperpanjang +${durationDays} hari dari tanggal kedaluwarsa sebelumnya (aktif hingga ${expiryLabel}).`
            : `Akun ${email} berhasil diaktifkan sebagai Premium Active selama ${durationDays} hari (hingga ${expiryLabel}).`,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengaktifkan paket premium.",
      });
    }
  });

  app.get("/api/family/status", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      if (!caller) {
        res.status(401).json({ ok: false, error: "Unauthorized: Token tidak valid." });
        return;
      }
      const status = await getFamilyPackStatusForUser({
        env: getServerAdminEnv(),
        email: caller.email,
        uid: caller.uid,
        name: caller.name,
      });
      res.json({ ok: true, status });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat status Family Pack.",
      });
    }
  });

  app.post("/api/family/invite", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      if (!caller) {
        res.status(401).json({ ok: false, error: "Unauthorized: Token tidak valid." });
        return;
      }
      const memberEmail =
        typeof req.body?.memberEmail === "string"
          ? req.body.memberEmail.trim().toLowerCase()
          : "";
      const result = await inviteFamilyPackMemberForUser({
        env: getServerAdminEnv(),
        masterEmail: caller.email,
        masterUid: caller.uid,
        masterName: caller.name,
        memberEmail,
      });
      if (!result.ok) {
        res.status(400).json({
          ok: false,
          error: result.error || "Gagal mengundang anggota Family Pack.",
          status: result.status,
        });
        return;
      }
      res.json({
        ok: true,
        invitedStatus: result.invitedStatus,
        status: result.status,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengundang anggota Family Pack.",
      });
    }
  });

  app.post("/api/family/remove", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const caller = await resolveExpressClubCaller(req);
      if (!caller) {
        res.status(401).json({ ok: false, error: "Unauthorized: Token tidak valid." });
        return;
      }
      const memberEmail =
        typeof req.body?.memberEmail === "string"
          ? req.body.memberEmail.trim().toLowerCase()
          : "";
      const result = await removeFamilyPackMemberForUser({
        env: getServerAdminEnv(),
        masterEmail: caller.email,
        masterUid: caller.uid,
        masterName: caller.name,
        memberEmail,
      });
      if (!result.ok) {
        res.status(400).json({
          ok: false,
          error: result.error || "Gagal mengeluarkan anggota Family Pack.",
          status: result.status,
        });
        return;
      }
      res.json({
        ok: true,
        status: result.status,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengeluarkan anggota Family Pack.",
      });
    }
  });

  app.get("/api/admin/affiliate-recap", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      const recap = await getAffiliateRecapForAdmin(env);
      res.json({
        ok: true,
        ...recap,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap afiliasi mitra.",
      });
    }
  });

  app.post("/api/affiliate/register-partner", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.toLowerCase().startsWith("bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }
      const idToken = authHeader.slice(7).trim();
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !decoded.email) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }

      const partnerCode =
        typeof req.body?.partnerCode === "string" ? req.body.partnerCode : "";
      const partnerName =
        typeof req.body?.partnerName === "string" && req.body.partnerName.trim()
          ? req.body.partnerName
          : decoded.name;

      const referredByCode =
        typeof req.body?.referredByCode === "string" ? req.body.referredByCode : undefined;
      const rawWa =
        typeof req.body?.partnerWhatsapp === "string" ? req.body.partnerWhatsapp.trim() : "";
      const partnerWhatsapp = isValidWhatsApp628(rawWa)
        ? rawWa
        : extractWhatsAppFromInternalEmail(decoded.email) || undefined;

      const result = await registerAffiliatePartnerInStore({
        env: getServerAdminEnv(),
        partnerCode,
        partnerUid: decoded.uid,
        partnerEmail: decoded.email.trim().toLowerCase(),
        partnerWhatsapp,
        partnerName,
        referredByCode,
      });
      res.json({
        ok: true,
        partner: result.partner,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mendaftarkan kode mitra.",
      });
    }
  });

  app.post("/api/affiliate/attribute", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.toLowerCase().startsWith("bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }
      const idToken = authHeader.slice(7).trim();
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !decoded.email) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }

      const partnerCode =
        typeof req.body?.partnerCode === "string" ? req.body.partnerCode : "";
      const buyerName =
        typeof req.body?.buyerName === "string" && req.body.buyerName.trim()
          ? req.body.buyerName
          : decoded.name;

      const rawWa =
        typeof req.body?.buyerWhatsapp === "string" ? req.body.buyerWhatsapp.trim() : "";
      const buyerWhatsapp = isValidWhatsApp628(rawWa)
        ? rawWa
        : extractWhatsAppFromInternalEmail(decoded.email) || undefined;

      const result = await recordBuyerAffiliateAttributionInStore({
        env: getServerAdminEnv(),
        buyerEmail: decoded.email.trim().toLowerCase(),
        buyerUid: decoded.uid,
        buyerName,
        buyerWhatsapp,
        partnerCode,
        pendingPlanId:
          typeof req.body?.pendingPlanId === "string" ? req.body.pendingPlanId : undefined,
        pendingOrderRef:
          typeof req.body?.pendingOrderRef === "string" ? req.body.pendingOrderRef : undefined,
      });
      res.json({
        ok: true,
        recorded: result.recorded,
        reason: result.reason,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mencatat atribusi afiliasi.",
      });
    }
  });

  app.get("/api/affiliate/my-recap", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.toLowerCase().startsWith("bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }
      const idToken = authHeader.slice(7).trim();
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !decoded.email) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }

      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      const result = await getOwnAffiliateClosingsForPartner({
        env: getServerAdminEnv(),
        uid: decoded.uid,
        email: decoded.email.trim().toLowerCase(),
      });
      res.json({
        ok: true,
        partnerCode: result.partnerCode,
        partnerSequence: result.partnerSequence,
        partnerMemberNumber: result.partnerMemberNumber,
        partnerLayer: result.partnerLayer,
        layerLabel: result.layerLabel,
        referredByCode: result.referredByCode,
        rootLeaderId: result.rootLeaderId,
        rootLeaderCode: result.rootLeaderCode,
        rootLeaderName: result.rootLeaderName,
        partnerName: result.partnerName,
        partnerRegisteredAtMs: result.partnerRegisteredAtMs,
        activePeriod: result.activePeriod,
        closings: result.closings,
        activePeriodClosings: result.activePeriodClosings,
        lifetimeEffectiveCommissionIdr: result.lifetimeEffectiveCommissionIdr,
        payoutSetting: result.payoutSetting,
        withdrawals: result.withdrawals,
        teamLeader: result.teamLeader,
        monthlyHistory: result.monthlyHistory,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap komisi mitra.",
      });
    }
  });

  app.post("/api/affiliate/payout-settings", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.toLowerCase().startsWith("bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }
      const idToken = authHeader.slice(7).trim();
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !decoded.email) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }

      const payoutType: AffiliatePayoutType =
        req.body?.payoutType === "ewallet" ? "ewallet" : "bank";
      const result = await saveAffiliatePayoutSettingInStore({
        env: getServerAdminEnv(),
        uid: decoded.uid,
        email: decoded.email.trim().toLowerCase(),
        partnerCode:
          typeof req.body?.partnerCode === "string" ? req.body.partnerCode : undefined,
        payoutType,
        providerName:
          typeof req.body?.providerName === "string" ? req.body.providerName : "",
        accountNumber:
          typeof req.body?.accountNumber === "string" ? req.body.accountNumber : "",
        accountHolderName:
          typeof req.body?.accountHolderName === "string" ? req.body.accountHolderName : "",
      });
      res.json({
        ok: true,
        payoutSetting: result.payoutSetting,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan data rekening / e-wallet mitra.",
      });
    }
  });

  app.post("/api/affiliate/withdrawals", async (req, res) => {
    try {
      const authHeader =
        typeof req.headers.authorization === "string" ? req.headers.authorization : "";
      if (!authHeader.toLowerCase().startsWith("bearer ")) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }
      const idToken = authHeader.slice(7).trim();
      const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !decoded.email) {
        res.status(401).json({ ok: false, error: "Unauthorized." });
        return;
      }

      const result = await requestAffiliateWithdrawalInStore({
        env: getServerAdminEnv(),
        uid: decoded.uid,
        email: decoded.email.trim().toLowerCase(),
        partnerName:
          typeof req.body?.partnerName === "string" && req.body.partnerName.trim()
            ? req.body.partnerName
            : decoded.name,
        partnerCode:
          typeof req.body?.partnerCode === "string" ? req.body.partnerCode : undefined,
        amountIdr:
          typeof req.body?.amountIdr === "number"
            ? req.body.amountIdr
            : Number(req.body?.amountIdr),
        withdrawalId:
          typeof req.body?.withdrawalId === "string" ? req.body.withdrawalId : undefined,
        note: typeof req.body?.note === "string" ? req.body.note : undefined,
      });
      res.json({
        ok: true,
        withdrawal: result.withdrawal,
        availableBalanceIdr: result.availableBalanceIdr,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengajukan penarikan komisi.",
      });
    }
  });

  app.get("/api/affiliate/partner-info", async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const codeParam = typeof req.query.code === "string" ? req.query.code : "";
      const identity = await resolveExpressTutorIdentity(req);
      const info = await resolveAffiliatePartnerPublicInfo({
        env: getServerAdminEnv(),
        partnerCode: codeParam,
        buyerEmail: identity.email || null,
      });
      res.json({
        ok: true,
        found: Boolean(info?.found),
        partnerCode: info?.partnerCode || "",
        partnerName: info?.partnerName || "",
      });
    } catch {
      res.json({
        ok: true,
        found: false,
        partnerCode: "",
        partnerName: "",
      });
    }
  });

  app.post("/api/admin/affiliate-withdrawal-status", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      const status: AffiliateWithdrawalStatus = normalizeWithdrawalStatusInput(req.body?.status);
      const result = await updateAffiliateWithdrawalStatusByAdmin({
        env,
        withdrawalId:
          typeof req.body?.withdrawalId === "string" ? req.body.withdrawalId : "",
        status,
        adminNote:
          typeof req.body?.adminNote === "string" ? req.body.adminNote : undefined,
      });
      res.json({
        ok: true,
        withdrawal: result.withdrawal,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status penarikan komisi.",
      });
    }
  });

  app.post("/api/admin/affiliate-team-bonus-confirm", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      const result = await confirmTeamLeaderBonusByAdmin({
        env,
        leaderPartnerCode:
          typeof req.body?.leaderPartnerCode === "string" ? req.body.leaderPartnerCode : "",
        tierId: req.body?.tierId as TeamTierId,
        periodKey: typeof req.body?.periodKey === "string" ? req.body.periodKey : undefined,
        confirmedBy: adminSession.username || "Admin",
        note: typeof req.body?.note === "string" ? req.body.note : undefined,
      });
      res.json({
        ok: true,
        confirmation: result.confirmation,
        teamLeader: result.teamLeader,
        periodKey: result.periodKey,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengonfirmasi bonus target tim.",
      });
    }
  });

  app.post("/api/admin/affiliate-payroll-status", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      const result = await markMonthlyPayrollPaidByAdmin({
        env,
        periodKey: typeof req.body?.periodKey === "string" ? req.body.periodKey : "",
        partnerCode: typeof req.body?.partnerCode === "string" ? req.body.partnerCode : "",
        paid: Boolean(req.body?.paid),
        paidBy: adminSession.username || "Admin",
        note: typeof req.body?.note === "string" ? req.body.note : undefined,
      });
      res.json({
        ok: true,
        mark: result.mark,
        record: result.record,
        storageMode: result.storageMode,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status penggajian bulanan.",
      });
    }
  });

  app.post("/api/admin/block-user", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: "Format email pengguna tidak valid." });
      return;
    }

    try {
      const blocked = await blockUserByAdmin({ env, email });

      // Best-effort Firebase token revocation without deleting user so "Buka Blokir" can restore access cleanly
      try {
        const fbUser = await firebaseAdminAuth.getUserByEmail(email);
        await firebaseAdminAuth.revokeRefreshTokens(fbUser.uid).catch(() => null);
      } catch {
        // Non-fatal on Cloudflare Workers / Starter Tier Firebase
      }

      res.json({
        ok: true,
        email: blocked.email,
        user: blocked.user,
        storageMode: blocked.storageMode,
        warning: blocked.error,
        message: `Pengguna ${blocked.email} berhasil diblokir. Pengguna tersebut tidak dapat masuk atau mendaftar ulang hingga Anda klik "Buka Blokir".`,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memblokir pengguna.",
      });
    }
  });

  app.post("/api/admin/unblock-user", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: "Format email pengguna tidak valid." });
      return;
    }

    try {
      const unblocked = await unblockUserByAdmin({ env, email });
      res.json({
        ok: true,
        email: unblocked.email,
        user: unblocked.user,
        storageMode: unblocked.storageMode,
        warning: unblocked.error,
        message: `Blokir untuk ${unblocked.email} berhasil dibuka. Pengguna kini dapat login kembali dan menggunakan aplikasi seperti biasa.`,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal membuka blokir pengguna.",
      });
    }
  });

  app.post("/api/admin/delete-user", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: "Format email pengguna tidak valid." });
      return;
    }

    try {
      const deleted = await deleteUserByAdmin({ env, email });

      // Best-effort Firebase Auth deletion when server IAM allows it
      try {
        const fbUser = await firebaseAdminAuth.getUserByEmail(email);
        await firebaseAdminAuth.revokeRefreshTokens(fbUser.uid).catch(() => null);
        await firebaseAdminAuth.deleteUser(fbUser.uid);
      } catch {
        // Non-fatal: resetCutoffMs handles clean re-registration if Firebase Auth record persists
      }

      res.json({
        ok: true,
        email: deleted.email,
        authDeletedCount: deleted.authDeletedCount,
        storageMode: deleted.storageMode,
        warning: deleted.error,
        message: `Akun ${deleted.email} serta data langganan lamanya berhasil dihapus penuh. Jika mendaftar ulang, akun akan dimulai sebagai Free / Trial baru.`,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menghapus akun pengguna.",
      });
    }
  });

  app.get("/api/admin/notif-test", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      res.setHeader("Cache-Control", "no-store");
      const status = await getAdminNotificationTestStatus(env);
      res.json(status);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat status uji notifikasi.",
      });
    }
  });

  app.post("/api/admin/notif-test", async (req, res) => {
    const authHeader =
      typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const env = getServerAdminEnv();
    const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      });
      return;
    }

    try {
      res.setHeader("Cache-Control", "no-store");
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (body.action === "record-local-preview") {
        const logs = recordAdminLocalPreviewLog({
          mode: body.mode === "dm" ? "dm" : "group",
          target: typeof body.target === "string" ? body.target : "Browser Admin",
          ok: Boolean(body.previewOk),
          detail:
            typeof body.detail === "string"
              ? body.detail
              : "Pratinjau Service Worker lokal ditampilkan.",
        });
        res.json({ ok: true, logs });
        return;
      }

      const result = await runAdminNotificationTest({
        env,
        mode: body.mode === "dm" ? "dm" : "group",
        targetUserId: typeof body.targetUserId === "string" ? body.targetUserId : undefined,
        targetToken: typeof body.targetToken === "string" ? body.targetToken : undefined,
        targetSubscription: body.targetSubscription,
        senderName: typeof body.senderName === "string" ? body.senderName : undefined,
        messageContent:
          typeof body.messageContent === "string" ? body.messageContent : undefined,
        allowLocalPreviewFallback: Boolean(body.allowLocalPreviewFallback),
      });
      res.status(result.status).json(result.body);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menjalankan simulasi notifikasi.",
      });
    }
  });

  const ttsAudioCache = new Map<string, Buffer>();
  const ttsInFlight = new Map<string, Promise<Buffer>>();

  const TTS_LANG_CANONICAL: Record<string, string> = {
    es: "es-ES",
    ja: "ja-JP",
    ko: "ko-KR",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    zh: "zh-CN",
    ar: "ar-SA",
    pt: "pt-BR",
    ru: "ru-RU",
    nl: "nl-NL",
    th: "th-TH",
    vi: "vi-VN",
    tr: "tr-TR",
    hi: "hi-IN",
    en: "en-US",
    id: "id-ID",
    sv: "sv-SE",
    no: "nb-NO",
    nb: "nb-NO",
    da: "da-DK",
    fi: "fi-FI",
    pl: "pl-PL",
    cs: "cs-CZ",
    el: "el-GR",
    he: "he-IL",
    uk: "uk-UA",
    ro: "ro-RO",
    hu: "hu-HU",
    ms: "ms-MY",
    tl: "fil-PH",
    fil: "fil-PH",
    sw: "sw-KE",
    bn: "bn-BD",
    ta: "ta-IN",
    ur: "ur-PK",
    fa: "fa-IR",
    ca: "ca-ES",
    hr: "hr-HR",
    sk: "sk-SK",
    bg: "bg-BG",
    sr: "sr-RS",
    lt: "lt-LT",
    lv: "lv-LV",
    et: "et-EE",
    is: "is-IS",
  };

  function normalizeTtsSpeechLang(rawLang: string): string {
    const clean = String(rawLang || "").trim().replace(/_/g, "-");
    if (!clean) return "en-US";
    const lower = clean.toLowerCase();
    if (TTS_LANG_CANONICAL[lower]) return TTS_LANG_CANONICAL[lower];
    const parts = clean.split("-").filter(Boolean);
    if (parts.length === 1) {
      return TTS_LANG_CANONICAL[parts[0].toLowerCase()] || parts[0].toLowerCase();
    }
    return `${parts[0].toLowerCase()}-${parts[1].length === 2 ? parts[1].toUpperCase() : parts[1]}`;
  }

  async function synthesizeTtsWav(rawText: string, speechLang: string): Promise<Buffer> {
    const cleanText = rawText.trim().slice(0, 500);
    const normalizedLang = normalizeTtsSpeechLang(speechLang);
    const cacheKey = `${normalizedLang}::${cleanText}`;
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

      const baseLang = normalizedLang.split("-")[0];
      const candidateLangs =
        baseLang && baseLang !== normalizedLang.toLowerCase()
          ? [normalizedLang, baseLang]
          : [normalizedLang];

      let interaction;
      let lastErr: unknown;
      for (const langAttempt of candidateLangs) {
        const styleHint = langAttempt
          ? `Natural native speaker of language ${langAttempt}, pronouncing clearly and slightly slowly for a language learner.`
          : "Natural native speaker pronouncing clearly and slightly slowly for a language learner.";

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
                    language: langAttempt || "en-US",
                    voice: "Kore",
                  },
                ],
              },
            });
            break;
          } catch (err) {
            lastErr = err;
            if (!isTransientOverload(err)) {
              break;
            }
          }
        }
        if (interaction?.output_audio?.data) {
          break;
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

  function createWavBufferFromPcm(
    pcm: Buffer,
    sampleRate = 24000,
    channels = 1,
    bitsPerSample = 16
  ): Buffer {
    const header = Buffer.alloc(44);
    const byteRate = sampleRate * channels * (bitsPerSample / 8);
    const blockAlign = channels * (bitsPerSample / 8);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + pcm.length, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write("data", 36);
    header.writeUInt32LE(pcm.length, 40);
    return Buffer.concat([header, pcm]);
  }

  function extractPcmInfoFromWav(wavBuffer: Buffer): {
    pcm: Buffer;
    sampleRate: number;
    channels: number;
  } {
    if (wavBuffer.length < 44) {
      return { pcm: wavBuffer, sampleRate: 24000, channels: 1 };
    }
    const channels = Math.max(1, wavBuffer.readUInt16LE(22));
    const sampleRate = wavBuffer.readUInt32LE(24) || 24000;
    let offset = 12;
    while (offset + 8 <= wavBuffer.length) {
      const id = wavBuffer.toString("ascii", offset, offset + 4);
      const chunkSize = wavBuffer.readUInt32LE(offset + 4);
      if (id === "data") {
        const start = offset + 8;
        const end = Math.min(start + chunkSize, wavBuffer.length);
        return { pcm: wavBuffer.subarray(start, end), sampleRate, channels };
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }
    return { pcm: wavBuffer.subarray(44), sampleRate, channels };
  }

  async function handleTtsStream(
    req: express.Request,
    res: express.Response,
    rawText: string,
    speechLang: string
  ) {
    const cleanText = rawText.trim().slice(0, 500);
    if (!cleanText) {
      res.status(400).json({ error: "text is required." });
      return;
    }

    const normalizedLang = normalizeTtsSpeechLang(speechLang);
    const cacheKey = `${normalizedLang}::${cleanText}`;
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      const { pcm, sampleRate, channels } = extractPcmInfoFromWav(cached);
      res.setHeader("Content-Type", "audio/l16");
      res.setHeader("X-Audio-Sample-Rate", String(sampleRate));
      res.setHeader("X-Audio-Channels", String(channels));
      res.setHeader("Cache-Control", "no-store");
      res.send(pcm);
      return;
    }

    const existing = ttsInFlight.get(cacheKey);
    if (existing) {
      const wavBuffer = await existing;
      const { pcm, sampleRate, channels } = extractPcmInfoFromWav(wavBuffer);
      res.setHeader("Content-Type", "audio/l16");
      res.setHeader("X-Audio-Sample-Rate", String(sampleRate));
      res.setHeader("X-Audio-Channels", String(channels));
      res.setHeader("Cache-Control", "no-store");
      res.send(pcm);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      return;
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

    const styleHint = normalizedLang
      ? `Natural native speaker of language ${normalizedLang}, pronouncing clearly and slightly slowly for a language learner.`
      : "Natural native speaker pronouncing clearly and slightly slowly for a language learner.";

    const stream = await ai.interactions.create({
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
            language: normalizedLang || "en-US",
            voice: "Kore",
          },
        ],
      },
      stream: true,
    });

    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
    });

    res.status(200);
    res.setHeader("Content-Type", "audio/l16");
    res.setHeader("X-Audio-Sample-Rate", "24000");
    res.setHeader("X-Audio-Channels", "1");
    res.setHeader("Cache-Control", "no-store");
    res.flushHeaders?.();

    const pcmChunks: Buffer[] = [];
    for await (const event of stream) {
      if (event.event_type === "step.delta" && event.delta?.type === "audio" && event.delta.data) {
        const chunk = Buffer.from(event.delta.data, "base64");
        if (chunk.length > 0) {
          pcmChunks.push(chunk);
          if (!clientClosed) {
            res.write(chunk);
          }
        }
      }
    }

    if (pcmChunks.length > 0) {
      const fullPcm = Buffer.concat(pcmChunks);
      const wavBuffer = createWavBufferFromPcm(fullPcm, 24000, 1, 16);
      if (ttsAudioCache.size >= 250) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, wavBuffer);
    }

    if (!clientClosed) {
      res.end();
    }
  }

  app.get("/api/tts/stream", async (req, res) => {
    try {
      const rawText = typeof req.query.text === "string" ? req.query.text.trim() : "";
      const speechLang =
        typeof req.query.speechLang === "string" ? req.query.speechLang.trim() : "";
      await handleTtsStream(req, res, rawText, speechLang);
    } catch (error) {
      if (!res.headersSent) {
        const { status, message } = parseFriendlyApiError(error);
        res.status(status).json({ error: message });
      } else {
        res.end();
      }
    }
  });

  app.post("/api/tts/stream", async (req, res) => {
    try {
      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const speechLang =
        typeof req.body?.speechLang === "string" ? req.body.speechLang.trim() : "";
      await handleTtsStream(req, res, rawText, speechLang);
    } catch (error) {
      if (!res.headersSent) {
        const { status, message } = parseFriendlyApiError(error);
        res.status(status).json({ error: message });
      } else {
        res.end();
      }
    }
  });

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

  app.use(["/__/auth", "/__/firebase"], async (req, res) => {
    const upstreamHost = `${firebaseConfig.projectId}.firebaseapp.com`;
    const upstreamOrigin = `https://${upstreamHost}`;
    const targetUrl = new URL(req.originalUrl, upstreamOrigin);
    const hopByHop = new Set([
      "host",
      "connection",
      "keep-alive",
      "transfer-encoding",
      "content-length",
    ]);

    const forwardHeaders: Record<string, string> = {
      host: upstreamHost,
    };
    for (const [key, value] of Object.entries(req.headers)) {
      if (!hopByHop.has(key.toLowerCase()) && typeof value === "string") {
        forwardHeaders[key] = value;
      }
    }

    try {
      const method = req.method.toUpperCase();
      const hasBody = method !== "GET" && method !== "HEAD";
      const upstreamRes = await fetch(targetUrl.toString(), {
        method,
        headers: forwardHeaders,
        body:
          hasBody && req.body && Object.keys(req.body).length > 0
            ? JSON.stringify(req.body)
            : undefined,
        redirect: "manual",
      });

      res.status(upstreamRes.status);
      upstreamRes.headers.forEach((val, key) => {
        const lower = key.toLowerCase();
        if (lower !== "content-encoding" && lower !== "content-length" && lower !== "transfer-encoding") {
          res.setHeader(key, val);
        }
      });
      const buf = Buffer.from(await upstreamRes.arrayBuffer());
      res.send(buf);
    } catch (err) {
      console.error("[Firebase Proxy] Upstream error:", err);
      res.status(502).json({ error: "Failed to reach Firebase Auth handler." });
    }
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

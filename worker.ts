import { onRequest as onVerifyPaymentRequest } from "./functions/api/mayar/verify-payment";
import { onRequest as onMayarWebhookRequest } from "./functions/api/mayar/webhook";
import { onRequest as onActivationEmailRequest } from "./functions/api/auth/activation-email";
import { onRequest as onWelcomeEmailRequest } from "./functions/api/auth/welcome-email";
import { onRequest as onWelcomeWaRequest } from "./functions/api/welcome-wa";
import { onRequest as onRegisterSyncRequest } from "./functions/api/users/register-sync";
import { onRequest as onAdminLoginRequest } from "./functions/api/admin/login";
import { onRequest as onAdminUsersRequest } from "./functions/api/admin/users";
import { onRequest as onAdminActivateRequest } from "./functions/api/admin/activate";
import { onRequest as onAdminBlockUserRequest } from "./functions/api/admin/block-user";
import { onRequest as onAdminUnblockUserRequest } from "./functions/api/admin/unblock-user";
import { onRequest as onAdminDeleteUserRequest } from "./functions/api/admin/delete-user";
import { onRequest as onAdminChangePasswordRequest } from "./functions/api/admin/change-password";
import { onRequest as onTutorScenarioStartRequest } from "./functions/api/tutor/scenario-start";
import { onRequest as onTutorChatRequest } from "./functions/api/tutor/chat";
import { onRequest as onTutorIdeasRequest } from "./functions/api/tutor/ideas";
import { onRequest as onTutorQuotaRequest } from "./functions/api/tutor/quota";
import { onRequest as onTutorExplainMistakeRequest } from "./functions/api/tutor/explain-mistake";
import { onRequest as onTutorBasicLessonRequest } from "./functions/api/tutor/basic-lesson";
import { onRequest as onTutorLessonPackRequest } from "./functions/api/tutor/lesson-pack";
import { onRequest as onTtsRequest } from "./functions/api/tts";
import { onRequest as onTtsStreamRequest } from "./functions/api/tts/stream";
import { onRequest as onHealthRequest } from "./functions/api/health";
import { onRequest as onClubSummaryRequest } from "./functions/api/club/summary";
import { onRequest as onClubBootstrapRequest } from "./functions/api/club/bootstrap";
import { onRequest as onClubHeartbeatRequest } from "./functions/api/club/heartbeat";
import { onRequest as onClubMessagesRequest } from "./functions/api/club/messages";
import { onRequest as onClubModerateRequest } from "./functions/api/club/moderate";
import { onRequest as onClubCheckSentenceRequest } from "./functions/api/club/check-sentence";
import { onRequest as onClubTranslateRequest } from "./functions/api/club/translate";
import { onRequest as onClubAvatarsRequest } from "./functions/api/club/avatars";
import { onRequest as onProfileAvatarRequest } from "./functions/api/profile/avatar";
import { onRequest as onNotifConfigRequest } from "./functions/api/notifications/config";
import { onRequest as onNotifSubscribeRequest } from "./functions/api/notifications/subscribe";
import { onRequest as onNotifUnsubscribeRequest } from "./functions/api/notifications/unsubscribe";
import { onRequest as onNotifStatusRequest } from "./functions/api/notifications/status";
import { onRequest as onNotifWebhookRequest } from "./functions/api/notifications/webhook";
import { onRequest as onAdminNotifTestRequest } from "./functions/api/admin/notif-test";
import { onRequest as onAdminAffiliateRecapRequest } from "./functions/api/admin/affiliate-recap";
import { onRequest as onAdminAffiliateTeamBonusConfirmRequest } from "./functions/api/admin/affiliate-team-bonus-confirm";
import { onRequest as onAdminAffiliatePayrollStatusRequest } from "./functions/api/admin/affiliate-payroll-status";
import { onRequest as onAdminAffiliateWithdrawalStatusRequest } from "./functions/api/admin/affiliate-withdrawal-status";
import { onRequest as onAffiliateRegisterPartnerRequest } from "./functions/api/affiliate/register-partner";
import { onRequest as onAffiliateAttributeRequest } from "./functions/api/affiliate/attribute";
import { onRequest as onAffiliateMyRecapRequest } from "./functions/api/affiliate/my-recap";
import { onRequest as onAffiliatePayoutSettingsRequest } from "./functions/api/affiliate/payout-settings";
import { onRequest as onAffiliateWithdrawalsRequest } from "./functions/api/affiliate/withdrawals";
import { onRequest as onAffiliatePartnerInfoRequest } from "./functions/api/affiliate/partner-info";
import { onRequest as onFamilyStatusRequest } from "./functions/api/family/status";
import { onRequest as onFamilyInviteRequest } from "./functions/api/family/invite";
import { onRequest as onFamilyRemoveRequest } from "./functions/api/family/remove";
import { onRequest as onFirebaseAuthProxyRequest } from "./functions/__/auth/[[path]]";
import { onRequest as onFirebaseInitProxyRequest } from "./functions/__/firebase/[[path]]";

interface AssetsFetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface WorkerEnv {
  ASSETS?: AssetsFetcher;
  MAYAR_API_KEY?: string;
  MAYAR_KEY?: string;
  MAYAR_WEBHOOK_TOKEN?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_USERS_TABLE?: string;
  SUPABASE_EMAIL_COLUMN?: string;
  SUPABASE_ACTIVE_STATUS?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_SESSION_SECRET?: string;
  FIREBASE_PROJECT_ID?: string;
  RESEND_API_KEY?: string;
  EMAIL_API_KEY?: string;
  MAIL_API_KEY?: string;
  RESEND_KEY?: string;
  FROM_EMAIL?: string;
  RESEND_FROM_EMAIL?: string;
  EMAIL_FROM?: string;
  APP_URL?: string;
  GEMINI_API_KEY?: string | { get?: () => Promise<string> };
  GOOGLE_API_KEY?: string | { get?: () => Promise<string> };
  GOOGLE_GEMINI_API_KEY?: string | { get?: () => Promise<string> };
  GEMINI_KEY?: string | { get?: () => Promise<string> };
  VITE_GEMINI_API_KEY?: string | { get?: () => Promise<string> };
  GROQ_API_KEY?: string | { get?: () => Promise<string> };
  GROQ_KEY?: string | { get?: () => Promise<string> };
  GROQ_MODEL?: string;
  WEB_PUSH_VAPID_PUBLIC_KEY?: string;
  WEB_PUSH_VAPID_PRIVATE_KEY?: string;
  WEB_PUSH_SUBJECT?: string;
  VITE_FIREBASE_VAPID_KEY?: string;
  FCM_SERVER_KEY?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
  SUPABASE_WEBHOOK_SECRET?: string;
  FONNTE_TOKEN?: string;
  [key: string]: unknown;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx?: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const waitUntil =
      ctx && typeof ctx.waitUntil === "function"
        ? ctx.waitUntil.bind(ctx)
        : undefined;

    try {
      if (pathname === "/google4ecda37272523497.html") {
        return new Response("google-site-verification: google4ecda37272523497.html", {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-cache, no-store, must-revalidate",
          },
        });
      }

      if (pathname === "/sitemap.xml") {
        const siteBaseUrl =
          url.hostname === "www.superlingo.my.id"
            ? "https://www.superlingo.my.id"
            : "https://superlingo.my.id";
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          "  <url>",
          `    <loc>${siteBaseUrl}/</loc>`,
          "    <lastmod>2026-12-07</lastmod>",
          "    <changefreq>daily</changefreq>",
          "    <priority>1.0</priority>",
          "  </url>",
          "</urlset>",
          "",
        ].join("\n");
        return new Response(request.method.toUpperCase() === "HEAD" ? null : xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=0, must-revalidate",
            "Vary": "Host",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      if (pathname === "/robots.txt") {
        const siteBaseUrl =
          url.hostname === "www.superlingo.my.id"
            ? "https://www.superlingo.my.id"
            : "https://superlingo.my.id";
        const txt = [
          "User-agent: *",
          "Allow: /",
          "Disallow: /api/",
          "Disallow: /__/",
          "",
          `Sitemap: ${siteBaseUrl}/sitemap.xml`,
          "",
        ].join("\n");
        return new Response(request.method.toUpperCase() === "HEAD" ? null : txt, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=0, must-revalidate",
            "Vary": "Host",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      if (pathname === "/api/mayar/verify-payment") {
        return await onVerifyPaymentRequest({
          request,
          env,
          waitUntil,
        });
      }

      if (pathname === "/api/mayar/webhook") {
        return await onMayarWebhookRequest({
          request,
          env,
          waitUntil,
        });
      }

      if (pathname === "/api/users/register-sync") {
        return await onRegisterSyncRequest({ request, env });
      }

      if (pathname === "/api/admin/login") {
        return await onAdminLoginRequest({ request, env });
      }

      if (pathname === "/api/admin/users") {
        return await onAdminUsersRequest({ request, env });
      }

      if (pathname === "/api/admin/activate") {
        return await onAdminActivateRequest({ request, env });
      }

      if (pathname === "/api/admin/block-user") {
        return await onAdminBlockUserRequest({ request, env });
      }

      if (pathname === "/api/admin/unblock-user") {
        return await onAdminUnblockUserRequest({ request, env });
      }

      if (pathname === "/api/admin/delete-user") {
        return await onAdminDeleteUserRequest({ request, env });
      }

      if (pathname === "/api/admin/change-password") {
        return await onAdminChangePasswordRequest({ request, env });
      }

      if (pathname === "/api/auth/activation-email") {
        return await onActivationEmailRequest({ request, env });
      }

      if (pathname === "/api/auth/welcome-email") {
        return await onWelcomeEmailRequest({ request, env });
      }

      if (pathname === "/api/welcome-wa") {
        return await onWelcomeWaRequest({ request, env });
      }

      if (pathname === "/api/health") {
        return await onHealthRequest({ request, env });
      }

      if (pathname === "/api/tutor/scenario-start") {
        return await onTutorScenarioStartRequest({ request, env });
      }

      if (pathname === "/api/tutor/chat") {
        return await onTutorChatRequest({ request, env });
      }

      if (pathname === "/api/tutor/ideas") {
        return await onTutorIdeasRequest({ request, env });
      }

      if (pathname === "/api/tutor/quota") {
        return await onTutorQuotaRequest({ request, env });
      }

      if (pathname === "/api/tutor/explain-mistake") {
        return await onTutorExplainMistakeRequest({ request, env });
      }

      if (pathname === "/api/tutor/basic-lesson") {
        return await onTutorBasicLessonRequest({ request, env });
      }

      if (pathname === "/api/tutor/lesson-pack") {
        return await onTutorLessonPackRequest({ request, env });
      }

      if (pathname === "/api/tts/stream") {
        return await onTtsStreamRequest({ request, env });
      }

      if (pathname === "/api/tts") {
        return await onTtsRequest({ request, env });
      }

      if (pathname === "/api/club/summary") {
        return await onClubSummaryRequest({ request, env });
      }

      if (pathname === "/api/club/bootstrap") {
        return await onClubBootstrapRequest({ request, env });
      }

      if (pathname === "/api/club/heartbeat") {
        return await onClubHeartbeatRequest({ request, env });
      }

      if (pathname === "/api/club/messages") {
        return await onClubMessagesRequest({ request, env, waitUntil });
      }

      if (pathname === "/api/club/moderate") {
        return await onClubModerateRequest({ request, env });
      }

      if (pathname === "/api/club/check-sentence") {
        return await onClubCheckSentenceRequest({ request, env });
      }

      if (pathname === "/api/club/translate") {
        return await onClubTranslateRequest({ request, env });
      }

      if (pathname === "/api/club/avatars") {
        return await onClubAvatarsRequest({ request, env });
      }

      if (pathname === "/api/profile/avatar") {
        return await onProfileAvatarRequest({ request, env });
      }

      if (pathname === "/api/notifications/config") {
        return await onNotifConfigRequest({ request, env });
      }

      if (pathname === "/api/notifications/subscribe") {
        return await onNotifSubscribeRequest({ request, env });
      }

      if (pathname === "/api/notifications/unsubscribe") {
        return await onNotifUnsubscribeRequest({ request, env });
      }

      if (pathname === "/api/notifications/status") {
        return await onNotifStatusRequest({ request, env });
      }

      if (pathname === "/api/notifications/webhook") {
        return await onNotifWebhookRequest({ request, env, waitUntil });
      }

      if (pathname === "/api/admin/notif-test") {
        return await onAdminNotifTestRequest({ request, env });
      }

      if (pathname === "/api/admin/affiliate-recap") {
        return await onAdminAffiliateRecapRequest({ request, env });
      }

      if (pathname === "/api/admin/affiliate-team-bonus-confirm") {
        return await onAdminAffiliateTeamBonusConfirmRequest({ request, env });
      }

      if (pathname === "/api/admin/affiliate-payroll-status") {
        return await onAdminAffiliatePayrollStatusRequest({ request, env });
      }

      if (pathname === "/api/admin/affiliate-withdrawal-status") {
        return await onAdminAffiliateWithdrawalStatusRequest({ request, env });
      }

      if (pathname === "/api/affiliate/register-partner") {
        return await onAffiliateRegisterPartnerRequest({ request, env });
      }

      if (pathname === "/api/affiliate/attribute") {
        return await onAffiliateAttributeRequest({ request, env });
      }

      if (pathname === "/api/affiliate/my-recap") {
        return await onAffiliateMyRecapRequest({ request, env });
      }

      if (pathname === "/api/affiliate/payout-settings") {
        return await onAffiliatePayoutSettingsRequest({ request, env });
      }

      if (pathname === "/api/affiliate/withdrawals") {
        return await onAffiliateWithdrawalsRequest({ request, env });
      }

      if (pathname === "/api/affiliate/partner-info") {
        return await onAffiliatePartnerInfoRequest({ request, env });
      }

      if (pathname === "/api/family/status") {
        return await onFamilyStatusRequest({ request, env });
      }

      if (pathname === "/api/family/invite") {
        return await onFamilyInviteRequest({ request, env });
      }

      if (pathname === "/api/family/remove") {
        return await onFamilyRemoveRequest({ request, env });
      }

      if (pathname.startsWith("/__/auth/")) {
        return await onFirebaseAuthProxyRequest({ request });
      }

      if (pathname.startsWith("/__/firebase/")) {
        return await onFirebaseInitProxyRequest({ request });
      }

      if (pathname.startsWith("/api/")) {
        return new Response(
          JSON.stringify({
            ok: false,
            status: "error",
            error: `Endpoint API ${pathname} tidak ditemukan.`,
          }),
          {
            status: 404,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          }
        );
      }

      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status === 404 && request.method.toUpperCase() === "GET") {
          const spaUrl = new URL("/", url.origin);
          return env.ASSETS.fetch(spaUrl.toString());
        }
        return assetRes;
      }

      return new Response("Not Found", { status: 404 });
    } catch (err) {
      console.error("[Worker] Unhandled error:", err);
      if (pathname.startsWith("/api/")) {
        return new Response(
          JSON.stringify({
            ok: false,
            status: "error",
            error:
              err instanceof Error
                ? `Terjadi gangguan Worker pada ${pathname}: ${err.message}`
                : "Terjadi gangguan internal pada Worker API.",
          }),
          {
            status: 500,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          }
        );
      }
      return new Response("Internal Server Error", { status: 500 });
    }
  },
};

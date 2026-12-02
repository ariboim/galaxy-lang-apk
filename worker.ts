import { onRequest as onVerifyPaymentRequest } from "./functions/api/mayar/verify-payment";
import { onRequest as onMayarWebhookRequest } from "./functions/api/mayar/webhook";
import { onRequest as onActivationEmailRequest } from "./functions/api/auth/activation-email";
import { onRequest as onWelcomeEmailRequest } from "./functions/api/auth/welcome-email";
import { onRequest as onRegisterSyncRequest } from "./functions/api/users/register-sync";
import { onRequest as onAdminLoginRequest } from "./functions/api/admin/login";
import { onRequest as onAdminUsersRequest } from "./functions/api/admin/users";
import { onRequest as onAdminActivateRequest } from "./functions/api/admin/activate";
import { onRequest as onAdminBlockUserRequest } from "./functions/api/admin/block-user";
import { onRequest as onAdminChangePasswordRequest } from "./functions/api/admin/change-password";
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

      if (pathname === "/api/admin/change-password") {
        return await onAdminChangePasswordRequest({ request, env });
      }

      if (pathname === "/api/auth/activation-email") {
        return await onActivationEmailRequest({ request, env });
      }

      if (pathname === "/api/auth/welcome-email") {
        return await onWelcomeEmailRequest({ request, env });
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

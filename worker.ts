import { onRequest as onVerifyPaymentRequest } from "./functions/api/mayar/verify-payment";
import { onRequest as onMayarWebhookRequest } from "./functions/api/mayar/webhook";
import { onRequest as onActivationEmailRequest } from "./functions/api/auth/activation-email";
import { onRequest as onWelcomeEmailRequest } from "./functions/api/auth/welcome-email";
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
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    if (pathname === "/api/mayar/verify-payment") {
      return onVerifyPaymentRequest({
        request,
        env,
        waitUntil: ctx.waitUntil.bind(ctx),
      });
    }

    if (pathname === "/api/mayar/webhook") {
      return onMayarWebhookRequest({
        request,
        env,
        waitUntil: ctx.waitUntil.bind(ctx),
      });
    }

    if (pathname === "/api/auth/activation-email") {
      return onActivationEmailRequest({ request, env });
    }

    if (pathname === "/api/auth/welcome-email") {
      return onWelcomeEmailRequest({ request, env });
    }

    if (pathname.startsWith("/__/auth/")) {
      return onFirebaseAuthProxyRequest({ request });
    }

    if (pathname.startsWith("/__/firebase/")) {
      return onFirebaseInitProxyRequest({ request });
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
        const spaUrl = new URL("/index.html", url.origin);
        return env.ASSETS.fetch(spaUrl.toString());
      }
      return assetRes;
    }

    return new Response("Not Found", { status: 404 });
  },
};

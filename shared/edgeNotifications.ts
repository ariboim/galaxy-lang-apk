import firebaseConfig from "../firebase-applet-config.json";
import { verifyAdminSessionToken } from "./admin.ts";
import {
  buildCorsHeaders,
  verifyFirebaseIdTokenEdge,
} from "./edgeAuthEmail.ts";
import {
  getAdminNotificationTestStatus,
  getPublicNotificationConfig,
  getUserNotificationStatus,
  handleSupabaseNotificationWebhook,
  recordAdminLocalPreviewLog,
  removeUserNotificationSubscription,
  runAdminNotificationTest,
  upsertUserNotificationSubscription,
  type NotificationCallerIdentity,
  type NotificationEnv,
} from "./notifications.ts";

export interface EdgeNotificationContext {
  request: Request;
  env: NotificationEnv;
  waitUntil?: (promise: Promise<unknown>) => void;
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

function handlePreflightOrMethod(
  request: Request,
  allowedMethods: string[]
): Response | null {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }
  if (!allowedMethods.includes(method)) {
    return jsonResponse(
      405,
      {
        ok: false,
        error: `Method ${method} tidak diizinkan. Gunakan ${allowedMethods.join(" atau ")}.`,
      },
      request
    );
  }
  return null;
}

async function parseJsonBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

async function resolveEdgeNotificationCaller(
  request: Request,
  env: NotificationEnv
): Promise<NotificationCallerIdentity | null> {
  const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
  const databaseId = firebaseConfig.firestoreDatabaseId || "(default)";
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !projectId) {
    return null;
  }
  try {
    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    if (!decoded.uid || !decoded.email) {
      return null;
    }
    return {
      uid: decoded.uid,
      email: decoded.email.trim().toLowerCase(),
      name: decoded.name,
      idToken,
      projectId,
      databaseId,
    };
  } catch {
    return null;
  }
}

export async function handleNotificationConfig(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  return jsonResponse(200, getPublicNotificationConfig(env), request);
}

export async function handleNotificationStatus(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  try {
    const caller = await resolveEdgeNotificationCaller(request, env);
    const result = await getUserNotificationStatus({ env, caller });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memeriksa status notifikasi.",
      },
      request
    );
  }
}

export async function handleNotificationSubscribe(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeNotificationCaller(request, env);
    const result = await upsertUserNotificationSubscription({
      env,
      caller,
      subscription: body.subscription,
      fcmToken: body.fcmToken,
      deviceLabel: body.deviceLabel,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mendaftarkan perangkat notifikasi.",
      },
      request
    );
  }
}

export async function handleNotificationUnsubscribe(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST", "DELETE"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeNotificationCaller(request, env);
    const result = await removeUserNotificationSubscription({
      env,
      caller,
      endpoint: body.endpoint,
      fcmToken: body.fcmToken,
      removeAll: Boolean(body.removeAll),
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menonaktifkan notifikasi.",
      },
      request
    );
  }
}

export async function handleNotificationWebhook(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env, waitUntil } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const secretHeader =
      request.headers.get("x-supabase-webhook-secret") ||
      request.headers.get("x-webhook-secret") ||
      "";
    const body = await parseJsonBody(request);
    const result = await handleSupabaseNotificationWebhook({
      env,
      secretHeader,
      body,
      waitUntil,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memproses webhook notifikasi.",
      },
      request
    );
  }
}

export async function handleAdminNotifTest(
  context: EdgeNotificationContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      {
        ok: false,
        error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login sebagai admin.",
      },
      request
    );
  }

  try {
    if (request.method.toUpperCase() === "GET") {
      const status = await getAdminNotificationTestStatus(env);
      return jsonResponse(200, status as unknown as Record<string, unknown>, request);
    }

    const body = await parseJsonBody(request);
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
      return jsonResponse(200, { ok: true, logs }, request);
    }

    const targetScope =
      body.targetScope === "webhook_pipeline" ||
      body.targetScope === "active_subscriptions" ||
      body.targetScope === "target"
        ? body.targetScope
        : undefined;

    const result = await runAdminNotificationTest({
      env,
      mode: body.mode === "dm" ? "dm" : "group",
      targetScope,
      targetUserId: typeof body.targetUserId === "string" ? body.targetUserId : undefined,
      targetToken: typeof body.targetToken === "string" ? body.targetToken : undefined,
      targetSubscription: body.targetSubscription,
      senderName: typeof body.senderName === "string" ? body.senderName : undefined,
      messageContent:
        typeof body.messageContent === "string" ? body.messageContent : undefined,
      allowLocalPreviewFallback: Boolean(body.allowLocalPreviewFallback),
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menjalankan simulasi notifikasi.",
      },
      request
    );
  }
}

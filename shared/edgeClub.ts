import firebaseConfig from "../firebase-applet-config.json";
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
} from "./club.ts";
import {
  buildCorsHeaders,
  verifyFirebaseIdTokenEdge,
} from "./edgeAuthEmail.ts";

export interface EdgeClubContext {
  request: Request;
  env: ClubEnv;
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

async function resolveEdgeClubCaller(
  request: Request,
  env: ClubEnv
): Promise<ClubCallerIdentity | null> {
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

function parseOptionalBool(value: unknown): boolean | undefined {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return undefined;
}

export async function handleClubSummary(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  try {
    const url = new URL(request.url);
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await getClubSummary({
      env,
      caller,
      isKidsMode: parseOptionalBool(url.searchParams.get("kidsMode")),
    });
    return jsonResponse(200, result as unknown as Record<string, unknown>, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat ringkasan Superlingo Club.",
      },
      request
    );
  }
}

export async function handleClubBootstrap(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  try {
    const url = new URL(request.url);
    const langCode = (url.searchParams.get("langCode") || "").trim() || undefined;
    const limitRaw = Number(url.searchParams.get("limit"));
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await getClubBootstrap({
      env,
      caller,
      langCode,
      limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
      isKidsMode: parseOptionalBool(url.searchParams.get("kidsMode")),
      kidsDmOnly: parseOptionalBool(url.searchParams.get("kidsDmOnly")) === true,
    });
    return jsonResponse(
      result.status,
      result.body as unknown as Record<string, unknown>,
      request
    );
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat ruang Superlingo Club.",
      },
      request
    );
  }
}

export async function handleClubHeartbeat(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await postClubHeartbeat({
      env,
      caller,
      langCode: typeof body.langCode === "string" ? body.langCode : undefined,
      channelType: body.channelType === "dm" ? "dm" : "group",
      peerUid: typeof body.peerUid === "string" ? body.peerUid : undefined,
      afterMs: typeof body.afterMs === "number" ? body.afterMs : undefined,
      isKidsMode: parseOptionalBool(body.isKidsMode ?? body.kidsMode),
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memperbarui status online Club.",
      },
      request
    );
  }
}

export async function handleClubMessages(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST", "DELETE"]);
  if (rejected) return rejected;

  try {
    const caller = await resolveEdgeClubCaller(request, env);
    const method = request.method.toUpperCase();
    if (method === "GET") {
      const url = new URL(request.url);
      const channelType = url.searchParams.get("channelType") === "dm" ? "dm" : "group";
      const peerUid = (url.searchParams.get("peerUid") || "").trim() || undefined;
      const beforeRaw = Number(url.searchParams.get("beforeMs"));
      const afterRaw = Number(url.searchParams.get("afterMs"));
      const limitRaw = Number(url.searchParams.get("limit"));
      const result = await getClubMessages({
        env,
        caller,
        channelType,
        peerUid,
        beforeMs: Number.isFinite(beforeRaw) && beforeRaw > 0 ? beforeRaw : undefined,
        afterMs: Number.isFinite(afterRaw) && afterRaw > 0 ? afterRaw : undefined,
        limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
        isKidsMode: parseOptionalBool(url.searchParams.get("kidsMode")),
      });
      return jsonResponse(result.status, result.body, request);
    }

    if (method === "DELETE") {
      const url = new URL(request.url);
      const body = await parseJsonBody(request).catch(
        (): Record<string, unknown> => ({})
      );
      const queryMessageId = (url.searchParams.get("messageId") || "").trim();
      const bodyMessageId =
        typeof body.messageId === "string" ? body.messageId.trim() : "";
      const queryChannel = url.searchParams.get("channelType");
      const resolvedChannel =
        queryChannel === "dm" || body.channelType === "dm" ? "dm" : "group";
      const result = await deleteClubMessage({
        env,
        caller,
        messageId: queryMessageId || bodyMessageId,
        channelType: resolvedChannel,
      });
      return jsonResponse(result.status, result.body, request);
    }

    const body = await parseJsonBody(request);
    const result = await postClubMessage({
      env,
      caller,
      channelType: body.channelType === "dm" ? "dm" : "group",
      recipientUid:
        typeof body.recipientUid === "string" ? body.recipientUid : undefined,
      recipientName:
        typeof body.recipientName === "string" ? body.recipientName : undefined,
      langCode: typeof body.langCode === "string" ? body.langCode : undefined,
      content: body.content,
      isKidsMode: parseOptionalBool(body.isKidsMode ?? body.kidsMode),
      waitUntil: context.waitUntil,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memproses pesan Superlingo Club.",
      },
      request
    );
  }
}

export async function handleClubModerate(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeClubCaller(request, env);
    const rawAction = typeof body.action === "string" ? body.action.trim() : "";
    const action =
      rawAction === "block" || rawAction === "unblock" || rawAction === "report"
        ? rawAction
        : ("report" as const);
    const result = await moderateClubPeer({
      env,
      caller,
      action,
      targetUid: typeof body.targetUid === "string" ? body.targetUid : "",
      targetName: typeof body.targetName === "string" ? body.targetName : undefined,
      messageId: typeof body.messageId === "string" ? body.messageId : undefined,
      reason: typeof body.reason === "string" ? body.reason : undefined,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memproses aksi moderasi Club.",
      },
      request
    );
  }
}

export async function handleClubCheckSentence(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await checkClubSentenceWithCache({
      env,
      caller,
      text: typeof body.text === "string" ? body.text : "",
      langCode: typeof body.langCode === "string" ? body.langCode : undefined,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memeriksa kalimat Club.",
      },
      request
    );
  }
}

export async function handleClubTranslate(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await translateClubMessageWithCache({
      env,
      caller,
      text: typeof body.text === "string" ? body.text : "",
      sourceLangCode:
        typeof body.sourceLangCode === "string" ? body.sourceLangCode : undefined,
      targetLangCode:
        typeof body.targetLangCode === "string" ? body.targetLangCode : undefined,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menerjemahkan pesan Club.",
      },
      request
    );
  }
}

export async function handleClubAvatars(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const caller = await resolveEdgeClubCaller(request, env);
    const result = await getClubAvatarsForMember({
      env,
      caller,
      uids: body.uids,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat foto profil member Club.",
      },
      request
    );
  }
}

export async function handleProfileAvatar(
  context: EdgeClubContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST", "DELETE"]);
  if (rejected) return rejected;

  try {
    const caller = await resolveEdgeClubCaller(request, env);
    const method = request.method.toUpperCase();
    if (method === "GET") {
      const result = await getOwnProfileAvatar({ env, caller });
      return jsonResponse(result.status, result.body, request);
    }
    if (method === "DELETE") {
      const result = await removeOwnProfileAvatar({ env, caller });
      return jsonResponse(result.status, result.body, request);
    }

    const body = await parseJsonBody(request);
    if (body.action === "remove") {
      const result = await removeOwnProfileAvatar({ env, caller });
      return jsonResponse(result.status, result.body, request);
    }
    const result = await saveOwnProfileAvatar({
      env,
      caller,
      photoDataUrl: body.photoDataUrl,
    });
    return jsonResponse(result.status, result.body, request);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memproses foto profil.",
      },
      request
    );
  }
}

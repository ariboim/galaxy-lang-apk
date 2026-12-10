import firebaseConfig from "../firebase-applet-config.json";
import { verifyAdminSessionToken, type AdminEnv } from "./admin.ts";
import {
  getAffiliateRecapForAdmin,
  getOwnAffiliateClosingsForPartner,
  recordBuyerAffiliateAttributionInStore,
  registerAffiliatePartnerInStore,
} from "./affiliate.ts";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "./edgeAuthEmail.ts";

export interface EdgeAffiliateContext {
  request: Request;
  env: AdminEnv & { FIREBASE_PROJECT_ID?: string };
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

async function resolveFirebaseCaller(
  request: Request,
  env: EdgeAffiliateContext["env"]
): Promise<{ uid: string; email: string; name?: string } | null> {
  const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !projectId) return null;
  try {
    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    if (!decoded.uid || !decoded.email) return null;
    return {
      uid: decoded.uid,
      email: decoded.email.trim().toLowerCase(),
      name: decoded.name,
    };
  } catch {
    return null;
  }
}

export async function handleAffiliateRegisterPartner(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const partnerCode = typeof body.partnerCode === "string" ? body.partnerCode : "";
    const partnerName =
      typeof body.partnerName === "string" && body.partnerName.trim()
        ? body.partnerName
        : caller.name;

    const result = await registerAffiliatePartnerInStore({
      env,
      partnerCode,
      partnerUid: caller.uid,
      partnerEmail: caller.email,
      partnerName,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        partner: result.partner,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mendaftarkan kode mitra.",
      },
      request
    );
  }
}

export async function handleAffiliateAttribute(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const body = await parseJsonBody(request);
    const partnerCode = typeof body.partnerCode === "string" ? body.partnerCode : "";
    const buyerName =
      typeof body.buyerName === "string" && body.buyerName.trim()
        ? body.buyerName
        : caller.name;

    const result = await recordBuyerAffiliateAttributionInStore({
      env,
      buyerEmail: caller.email,
      buyerUid: caller.uid,
      buyerName,
      partnerCode,
      pendingPlanId: typeof body.pendingPlanId === "string" ? body.pendingPlanId : undefined,
      pendingOrderRef:
        typeof body.pendingOrderRef === "string" ? body.pendingOrderRef : undefined,
    });

    return jsonResponse(
      200,
      {
        ok: true,
        recorded: result.recorded,
        reason: result.reason,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mencatat atribusi afiliasi.",
      },
      request
    );
  }
}

export async function handleAffiliateMyRecap(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  const caller = await resolveFirebaseCaller(request, env);
  if (!caller) {
    return jsonResponse(401, { ok: false, error: "Unauthorized." }, request);
  }

  try {
    const result = await getOwnAffiliateClosingsForPartner({
      env,
      uid: caller.uid,
      email: caller.email,
    });
    return jsonResponse(
      200,
      {
        ok: true,
        partnerCode: result.partnerCode,
        closings: result.closings,
        storageMode: result.storageMode,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap komisi mitra.",
      },
      request
    );
  }
}

export async function handleAdminAffiliateRecap(
  context: EdgeAffiliateContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET"]);
  if (rejected) return rejected;

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonResponse(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const recap = await getAffiliateRecapForAdmin(env);
    return jsonResponse(
      200,
      {
        ok: true,
        ...recap,
      },
      request
    );
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat rekap afiliasi mitra.",
      },
      request
    );
  }
}

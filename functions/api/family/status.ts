import firebaseConfig from "../../../firebase-applet-config.json";
import { getFamilyPackStatusForUser, type AdminEnv } from "../../../shared/admin";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "../../../shared/edgeAuthEmail";

interface FamilyStatusContext {
  request: Request;
  env: AdminEnv & { FIREBASE_PROJECT_ID?: string };
}

function jsonRes(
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

export async function onRequest(context: FamilyStatusContext): Promise<Response> {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }

  if (method !== "GET") {
    return jsonRes(
      405,
      { ok: false, error: `Method ${method} tidak diizinkan. Gunakan GET.` },
      request
    );
  }

  try {
    const authHeader = request.headers.get("authorization") || "";
    if (!authHeader.toLowerCase().startsWith("bearer ")) {
      return jsonRes(401, { ok: false, error: "Unauthorized: Token tidak ditemukan." }, request);
    }

    const idToken = authHeader.slice(7).trim();
    const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
    if (!idToken || !projectId) {
      return jsonRes(401, { ok: false, error: "Unauthorized: Konfigurasi sesi tidak valid." }, request);
    }

    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    if (!decoded.email) {
      return jsonRes(400, { ok: false, error: "Email akun tidak tersedia." }, request);
    }

    const status = await getFamilyPackStatusForUser({
      env,
      email: decoded.email,
      uid: decoded.uid,
      name: decoded.name,
    });

    return jsonRes(200, { ok: true, status }, request);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat status Family Pack.";
    return jsonRes(401, { ok: false, error: message }, request);
  }
}

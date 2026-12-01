import {
  listAdminManagedUsers,
  verifyAdminSessionToken,
  type AdminEnv,
} from "../../../shared/admin";
import { buildCorsHeaders } from "../../../shared/edgeAuthEmail";

interface AdminUsersContext {
  request: Request;
  env: AdminEnv;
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

export async function onRequest(context: AdminUsersContext): Promise<Response> {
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

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminSession = token ? await verifyAdminSessionToken(token, env) : null;
  if (!adminSession) {
    return jsonRes(
      401,
      { ok: false, error: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang." },
      request
    );
  }

  try {
    const result = await listAdminManagedUsers(env);
    return jsonRes(
      200,
      {
        ok: true,
        users: result.users,
        storageMode: result.storageMode,
        supabaseError: result.supabaseError,
        fetchedAt: new Date().toISOString(),
      },
      request
    );
  } catch (err) {
    return jsonRes(
      500,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memuat daftar pengguna.",
      },
      request
    );
  }
}

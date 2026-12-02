import {
  blockOrDeleteUserByAdmin,
  verifyAdminSessionToken,
  type AdminEnv,
} from "../../../shared/admin";
import { buildCorsHeaders } from "../../../shared/edgeAuthEmail";

interface AdminBlockUserContext {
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

export async function onRequest(context: AdminBlockUserContext): Promise<Response> {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }

  if (method !== "POST") {
    return jsonRes(
      405,
      { ok: false, error: `Method ${method} tidak diizinkan. Gunakan POST.` },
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
    const rawText = await request.text();
    const body = rawText.trim()
      ? (JSON.parse(rawText) as { email?: unknown })
      : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonRes(400, { ok: false, error: "Format email pengguna tidak valid." }, request);
    }

    const blocked = await blockOrDeleteUserByAdmin({ env, email });

    return jsonRes(
      200,
      {
        ok: true,
        email: blocked.email,
        storageMode: blocked.storageMode,
        warning: blocked.error,
        message: `Pengguna ${blocked.email} berhasil diblokir dan dihapus. Akun tersebut tidak dapat masuk dan harus mendaftar ulang dengan status Free Trial baru.`,
      },
      request
    );
  } catch (err) {
    return jsonRes(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal memblokir atau menghapus pengguna.",
      },
      request
    );
  }
}

import {
  changeAdminPassword,
  issueAdminSessionToken,
  verifyAdminSessionToken,
  type AdminEnv,
} from "../../../shared/admin";
import { buildCorsHeaders } from "../../../shared/edgeAuthEmail";

interface AdminChangePasswordContext {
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

export async function onRequest(context: AdminChangePasswordContext): Promise<Response> {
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
    const parsed = rawText.trim()
      ? (JSON.parse(rawText) as {
          currentPassword?: unknown;
          newPassword?: unknown;
          confirmPassword?: unknown;
        })
      : {};

    const currentPassword =
      typeof parsed.currentPassword === "string" ? parsed.currentPassword : "";
    const newPassword = typeof parsed.newPassword === "string" ? parsed.newPassword : "";
    const confirmPassword =
      typeof parsed.confirmPassword === "string" ? parsed.confirmPassword : undefined;

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return jsonRes(
        400,
        { ok: false, error: "Konfirmasi password baru tidak sama." },
        request
      );
    }

    const result = await changeAdminPassword({
      env,
      username: adminSession.username,
      currentPassword,
      newPassword,
    });

    if (!result.ok) {
      const statusCode = result.error?.includes("tidak sesuai") ? 401 : 400;
      return jsonRes(
        statusCode,
        { ok: false, error: result.error || "Gagal memperbarui password admin." },
        request
      );
    }

    const refreshedSession = await issueAdminSessionToken(adminSession.username, env);
    return jsonRes(
      200,
      {
        ok: true,
        username: adminSession.username,
        token: refreshedSession.token,
        expiresAt: refreshedSession.expiresAt,
        storageMode: result.storageMode,
        warning: result.warning,
        message: "Password admin berhasil diperbarui.",
      },
      request
    );
  } catch (err) {
    return jsonRes(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Permintaan ubah password admin tidak valid.",
      },
      request
    );
  }
}

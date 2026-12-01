import {
  issueAdminSessionToken,
  verifyAdminCredentials,
  type AdminEnv,
} from "../../../shared/admin";
import { buildCorsHeaders } from "../../../shared/edgeAuthEmail";

interface AdminLoginContext {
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

export async function onRequest(context: AdminLoginContext): Promise<Response> {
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

  try {
    const rawText = await request.text();
    const parsed = rawText.trim()
      ? (JSON.parse(rawText) as { username?: unknown; password?: unknown })
      : {};
    const username = typeof parsed.username === "string" ? parsed.username.trim() : "";
    const password = typeof parsed.password === "string" ? parsed.password : "";

    if (!username || !password) {
      return jsonRes(
        400,
        { ok: false, error: "Username dan password wajib diisi." },
        request
      );
    }

    const valid = await verifyAdminCredentials(username, password, env);
    if (!valid) {
      return jsonRes(
        401,
        { ok: false, error: "Username atau password admin tidak sesuai." },
        request
      );
    }

    const session = await issueAdminSessionToken(username, env);
    return jsonRes(
      200,
      {
        ok: true,
        username,
        token: session.token,
        expiresAt: session.expiresAt,
      },
      request
    );
  } catch (err) {
    return jsonRes(
      400,
      {
        ok: false,
        error: err instanceof Error ? err.message : "Permintaan login admin tidak valid.",
      },
      request
    );
  }
}

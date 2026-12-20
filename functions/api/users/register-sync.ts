import firebaseConfig from "../../../firebase-applet-config.json";
import {
  BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
  syncRegisteredUserAccount,
  type AdminEnv,
} from "../../../shared/admin";
import { recordBuyerAffiliateAttributionInStore } from "../../../shared/affiliate";
import { extractWhatsAppFromInternalEmail, isValidWhatsApp628 } from "../../../shared/whatsapp";
import { buildCorsHeaders, verifyFirebaseIdTokenEdge } from "../../../shared/edgeAuthEmail";

interface RegisterSyncContext {
  request: Request;
  env: AdminEnv & { FIREBASE_PROJECT_ID?: string; [key: string]: unknown };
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

export async function onRequest(context: RegisterSyncContext): Promise<Response> {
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
    const authHeader = request.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonRes(401, { ok: false, error: "Unauthorized: Token tidak ditemukan." }, request);
    }

    const idToken = authHeader.slice("Bearer ".length).trim();
    const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
    if (!idToken || !projectId) {
      return jsonRes(401, { ok: false, error: "Unauthorized: Konfigurasi sesi tidak valid." }, request);
    }

    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    const body = (await request.json().catch(() => ({}))) as {
      fullName?: unknown;
      intent?: unknown;
      whatsapp?: unknown;
      referredByCode?: unknown;
    };
    const fullName =
      typeof body?.fullName === "string" && body.fullName.trim().length >= 2
        ? body.fullName.trim().slice(0, 100)
        : decoded.name;
    const rawIntent = typeof body?.intent === "string" ? body.intent.trim().toLowerCase() : "";
    const intent =
      rawIntent === "login" || rawIntent === "register" || rawIntent === "check"
        ? rawIntent
        : "session";
    const rawWhatsapp = typeof body?.whatsapp === "string" ? body.whatsapp.trim() : "";
    const whatsapp = isValidWhatsApp628(rawWhatsapp)
      ? rawWhatsapp
      : extractWhatsAppFromInternalEmail(decoded.email) || undefined;
    const referredByCode =
      typeof body?.referredByCode === "string" ? body.referredByCode.trim().toLowerCase() : "";

    const synced = await syncRegisteredUserAccount({
      env,
      email: decoded.email,
      name: fullName,
      uid: decoded.uid,
      whatsapp,
      intent,
      firestoreAuth: {
        projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        idToken,
      },
    });

    if (synced.blocked || !synced.ok) {
      return jsonRes(
        403,
        {
          ok: false,
          blocked: true,
          deleted: Boolean(synced.deleted),
          action: synced.action || "blocked",
          error:
            synced.error ||
            BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
        },
        request
      );
    }

    if (referredByCode && (intent === "register" || intent === "login" || intent === "session")) {
      try {
        await recordBuyerAffiliateAttributionInStore({
          env,
          buyerEmail: decoded.email,
          buyerUid: decoded.uid,
          buyerName: fullName,
          buyerWhatsapp: whatsapp,
          partnerCode: referredByCode,
        });
      } catch {
        // non-fatal attribution sync
      }
    }

    return jsonRes(
      200,
      {
        ok: true,
        action: synced.action,
        canReRegister: Boolean(synced.canReRegister),
        storageMode: synced.storageMode,
        user: synced.user,
      },
      request
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyinkronkan registrasi akun.";
    return jsonRes(401, { ok: false, error: message }, request);
  }
}

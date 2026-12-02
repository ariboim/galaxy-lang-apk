import firebaseConfig from "../../../firebase-applet-config.json";

const UPSTREAM_FIREBASE_ORIGIN = `https://${firebaseConfig.projectId}.firebaseapp.com`;
const CUSTOM_AUTH_HOSTS = new Set([
  "www.superlingo.my.id",
  "superlingo.my.id",
  "auth.superlingo.my.id",
]);

interface EdgeContext {
  request: Request;
}

export async function onRequest(context: EdgeContext): Promise<Response> {
  const { request } = context;
  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(
    `${incomingUrl.pathname}${incomingUrl.search}`,
    UPSTREAM_FIREBASE_ORIGIN
  );

  try {
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: request.method,
      redirect: "manual",
    });

    if (
      incomingUrl.pathname === "/__/firebase/init.json" &&
      upstreamRes.ok &&
      CUSTOM_AUTH_HOSTS.has(incomingUrl.hostname.toLowerCase())
    ) {
      const initData = (await upstreamRes.json()) as Record<string, unknown>;
      initData.authDomain = incomingUrl.hostname;
      const headers = new Headers(upstreamRes.headers);
      headers.delete("content-length");
      headers.delete("content-encoding");
      headers.set("Content-Type", "application/json; charset=utf-8");
      headers.set("Cache-Control", "no-store");
      return new Response(JSON.stringify(initData), {
        status: upstreamRes.status,
        headers,
      });
    }

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: new Headers(upstreamRes.headers),
    });
  } catch (err) {
    console.error("[Firebase Init Proxy] Upstream request failed:", err);
    return new Response(
      JSON.stringify({
        error: "Failed to reach Firebase configuration endpoint.",
      }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}

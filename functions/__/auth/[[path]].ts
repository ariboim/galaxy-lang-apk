import firebaseConfig from "../../../firebase-applet-config.json";

const UPSTREAM_AUTH_HOST = `${firebaseConfig.projectId}.firebaseapp.com`;
const UPSTREAM_AUTH_ORIGIN = `https://${UPSTREAM_AUTH_HOST}`;

const HOP_BY_HOP_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-length",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "x-forwarded-host",
  "x-forwarded-proto",
]);

interface EdgeContext {
  request: Request;
}

export async function onRequest(context: EdgeContext): Promise<Response> {
  const { request } = context;
  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(
    `${incomingUrl.pathname}${incomingUrl.search}`,
    UPSTREAM_AUTH_ORIGIN
  );

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });
  forwardHeaders.set("host", UPSTREAM_AUTH_HOST);

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  try {
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method,
      headers: forwardHeaders,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
    });

    const responseHeaders = new Headers(upstreamRes.headers);
    responseHeaders.set("X-Firebase-Auth-Proxy", "superlingo-cloudflare");

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("[Firebase Auth Proxy] Upstream request failed:", err);
    return new Response(
      JSON.stringify({
        error: "Failed to reach Firebase Auth handler.",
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

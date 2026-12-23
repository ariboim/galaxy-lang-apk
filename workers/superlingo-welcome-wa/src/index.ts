import { handleWelcomeWaRequest, type WelcomeWaEnv } from "../../../shared/welcomeWa";

export default {
  async fetch(request: Request, env: WelcomeWaEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    if (pathname === "/" || pathname === "/api/welcome-wa") {
      return handleWelcomeWaRequest(request, env);
    }

    return new Response(
      JSON.stringify({
        ok: false,
        error: `Endpoint ${pathname} tidak ditemukan.`,
      }),
      {
        status: 404,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  },
};

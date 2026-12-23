import { handleWelcomeWaRequest, type WelcomeWaEnv } from "../../shared/welcomeWa";

interface WelcomeWaContext {
  request: Request;
  env: WelcomeWaEnv;
}

export async function onRequest(context: WelcomeWaContext): Promise<Response> {
  return handleWelcomeWaRequest(context.request, context.env);
}

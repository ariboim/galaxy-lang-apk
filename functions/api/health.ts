import {
  handleHealthCheck,
  type EdgeTutorContext,
} from "../../shared/edgeTutor";

export async function onRequest(context: EdgeTutorContext): Promise<Response> {
  return handleHealthCheck(context.request, context.env);
}

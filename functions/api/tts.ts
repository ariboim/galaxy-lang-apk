import {
  handleTtsUnary,
  type EdgeTutorContext,
} from "../../shared/edgeTutor";

export async function onRequest(context: EdgeTutorContext): Promise<Response> {
  return handleTtsUnary(context);
}

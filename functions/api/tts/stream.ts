import {
  handleTtsStream,
  type EdgeTutorContext,
} from "../../../shared/edgeTutor";

export async function onRequest(context: EdgeTutorContext): Promise<Response> {
  return handleTtsStream(context);
}

import {
  handleAuthEmailEdgeRequest,
  type EdgeRequestContext,
} from "../../../shared/edgeAuthEmail";

export async function onRequest(context: EdgeRequestContext): Promise<Response> {
  return handleAuthEmailEdgeRequest(context, "activation");
}

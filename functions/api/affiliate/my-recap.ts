import {
  handleAffiliateMyRecap,
  type EdgeAffiliateContext,
} from "../../../shared/edgeAffiliate";

export async function onRequest(context: EdgeAffiliateContext): Promise<Response> {
  return handleAffiliateMyRecap(context);
}

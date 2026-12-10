import {
  handleAdminAffiliateRecap,
  type EdgeAffiliateContext,
} from "../../../shared/edgeAffiliate";

export async function onRequest(context: EdgeAffiliateContext): Promise<Response> {
  return handleAdminAffiliateRecap(context);
}

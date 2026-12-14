import {
  handleAdminAffiliatePayrollStatus,
  type EdgeAffiliateContext,
} from "../../../shared/edgeAffiliate";

export async function onRequest(context: EdgeAffiliateContext): Promise<Response> {
  return handleAdminAffiliatePayrollStatus(context);
}

import {
  handleNotificationStatus,
  type EdgeNotificationContext,
} from "../../../shared/edgeNotifications";

export async function onRequest(
  context: EdgeNotificationContext
): Promise<Response> {
  return handleNotificationStatus(context);
}

import {
  handleNotificationSubscribe,
  type EdgeNotificationContext,
} from "../../../shared/edgeNotifications";

export async function onRequest(
  context: EdgeNotificationContext
): Promise<Response> {
  return handleNotificationSubscribe(context);
}

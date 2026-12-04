import {
  handleProfileAvatar,
  type EdgeClubContext,
} from "../../../shared/edgeClub";

export async function onRequest(context: EdgeClubContext): Promise<Response> {
  return handleProfileAvatar(context);
}

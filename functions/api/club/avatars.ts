import {
  handleClubAvatars,
  type EdgeClubContext,
} from "../../../shared/edgeClub";

export async function onRequest(context: EdgeClubContext): Promise<Response> {
  return handleClubAvatars(context);
}

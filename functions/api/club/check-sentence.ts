import {
  handleClubCheckSentence,
  type EdgeClubContext,
} from "../../../shared/edgeClub";

export async function onRequest(context: EdgeClubContext): Promise<Response> {
  return handleClubCheckSentence(context);
}

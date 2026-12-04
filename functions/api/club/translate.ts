import {
  handleClubTranslate,
  type EdgeClubContext,
} from "../../../shared/edgeClub";

export async function onRequest(context: EdgeClubContext): Promise<Response> {
  return handleClubTranslate(context);
}

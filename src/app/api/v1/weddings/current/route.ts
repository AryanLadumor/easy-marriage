import { weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";
import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const headers = new Headers();
  try {
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(404, "WEDDING_NOT_FOUND", "You don’t have a wedding workspace yet.");
    return weddingResponse(workspace, headers);
  } catch (error) {
    return weddingErrorResponse("get_current_wedding", error, headers);
  }
}

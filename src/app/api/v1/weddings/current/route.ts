import { readWeddingPayload, requireWeddingOrigin, weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";
import { validateWeddingUpdate } from "@/modules/weddings/wedding-input";
import { getCurrentWedding, updateCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const headers = new Headers();
  try {
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(404, "WEDDING_NOT_FOUND", "You don’t have a wedding workspace yet.");
    const { wedding, membership, admins } = workspace;
    return weddingResponse({ wedding, membership, admins }, headers);
  } catch (error) {
    return weddingErrorResponse("get_current_wedding", error, headers);
  }
}

export async function PATCH(request: Request) {
  const headers = new Headers();
  try {
    requireWeddingOrigin(request, "Edit your wedding details from EasyMarriage.");
    const validation = validateWeddingUpdate(await readWeddingPayload(request, 8192));
    if (!("input" in validation)) {
      const error = new WeddingError(400, "VALIDATION_ERROR", validation.message);
      return weddingErrorResponse("update_current_wedding", error, headers, validation.fields);
    }
    const { expectedWeddingId, changes } = validation.input;
    const wedding = await updateCurrentWedding(request.headers, expectedWeddingId, changes, headers);
    return weddingResponse({ wedding }, headers);
  } catch (error) {
    return weddingErrorResponse("update_current_wedding", error, headers);
  }
}

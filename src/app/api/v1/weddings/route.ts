import { getAuthConfig } from "@/lib/auth-config";
import { readWeddingPayload, weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";
import { validateWeddingInput } from "@/modules/weddings/wedding-input";
import { createWedding, WeddingError } from "@/modules/weddings/wedding-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const headers = new Headers();
  try {
    const config = getAuthConfig();
    if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "The wedding workspace is temporarily unavailable.");
    if (request.headers.get("origin") !== config.baseURL) {
      throw new WeddingError(403, "INVALID_ORIGIN", "Create your wedding from EasyMarriage.");
    }

    const validation = validateWeddingInput(await readWeddingPayload(request));
    if (!("input" in validation)) {
      return weddingErrorResponse("create_wedding", new WeddingError(400, "VALIDATION_ERROR", validation.message), headers, validation.fields);
    }
    return weddingResponse(await createWedding(request.headers, validation.input, headers), headers, 201);
  } catch (error) {
    return weddingErrorResponse("create_wedding", error, headers);
  }
}

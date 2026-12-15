import "server-only";

import { requireWeddingOrigin, readWeddingPayload, weddingErrorResponse, weddingResponse } from "./wedding-api";
import { WeddingError } from "./wedding-service";

export function memberPayload(request: Request) {
  return readWeddingPayload(request, 2048);
}

export function invalidMemberInput(message: string): never {
  throw new WeddingError(400, "VALIDATION_ERROR", message);
}

export async function memberAction(
  request: Request,
  operation: string,
  action: (headers: Headers) => Promise<unknown>,
  status = 200,
) {
  const headers = new Headers({ "Referrer-Policy": "no-referrer" });
  try {
    if (request.method !== "GET") requireWeddingOrigin(request, "Open EasyMarriage before continuing.");
    return weddingResponse(await action(headers), headers, status);
  } catch (error) {
    return weddingErrorResponse(operation, error, headers);
  }
}

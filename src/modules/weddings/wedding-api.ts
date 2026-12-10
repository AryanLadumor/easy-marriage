import "server-only";

import { randomUUID } from "node:crypto";
import { getAuthConfig } from "@/lib/auth-config";
import type { WeddingFieldErrors } from "./wedding-input";
import { MongoNetworkError, MongoServerSelectionError } from "mongodb";
import { WeddingError, WeddingOperationError } from "./wedding-service";

const maxWeddingPayloadBytes = 4096;

export function weddingResponse(data: unknown, headers: Headers, status = 200) {
  headers.set("Cache-Control", "private, no-store");
  return Response.json({ data }, { status, headers });
}

export function weddingErrorResponse(
  operation: "create_wedding" | "get_current_wedding" | "update_current_wedding",
  error: unknown,
  headers: Headers,
  fields?: WeddingFieldErrors,
) {
  const requestId = randomUUID();
  const { code, message, status } = error instanceof WeddingError
    ? error
    : new WeddingError(500, "INTERNAL_ERROR", "Something went wrong. Try again shortly.");
  if (status >= 500) {
    let category = "unexpected";
    if (error instanceof WeddingOperationError) category = error.category;
    else if (error instanceof MongoNetworkError || error instanceof MongoServerSelectionError) category = "database_connection";
    else if (code === "SERVICE_UNAVAILABLE") category = "configuration";
    console.error("Wedding request failed", { requestId, operation, category });
  }
  headers.set("Cache-Control", "private, no-store");
  return Response.json({ error: { code, message, fields }, requestId }, { status, headers });
}

export function requireWeddingOrigin(request: Request, message: string) {
  const config = getAuthConfig();
  if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "The wedding workspace is temporarily unavailable.");
  if (request.headers.get("origin") !== config.baseURL) throw new WeddingError(403, "INVALID_ORIGIN", message);
}

export async function readWeddingPayload(request: Request, maxBytes = maxWeddingPayloadBytes): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!request.body || contentType !== "application/json") {
    throw new WeddingError(400, "INVALID_JSON", "Send the wedding details as JSON.");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let body = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new WeddingError(413, "PAYLOAD_TOO_LARGE", "The wedding details are too long.");
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }

  try {
    return JSON.parse(body + decoder.decode());
  } catch {
    throw new WeddingError(400, "INVALID_JSON", "Send valid wedding details.");
  }
}

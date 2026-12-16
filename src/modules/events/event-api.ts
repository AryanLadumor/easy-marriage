import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";
import { requireWeddingOrigin, weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";

export function eventRoute<T>(action: (id: string, request: Request, context: T) => Promise<unknown>) {
  return async (request: Request, context: T) => {
    const headers = new Headers();
    try {
      if (request.method !== "GET" && request.method !== "HEAD") {
        requireWeddingOrigin(request, "Open EasyMarriage before changing events.");
      }
      const workspace = await getCurrentWedding(request.headers, headers);
      if (!workspace) throw new WeddingError(403, "FORBIDDEN", "Active wedding membership required.");
      const { id, timezone } = workspace.wedding;
      const expected = request.headers.get("X-Expected-Wedding");
      if (expected !== null && expected !== id + "/" + timezone) {
        throw new WeddingError(409, "WORKSPACE_CHANGED", "Your wedding or time zone changed. Refresh this page.");
      }
      const data = await action(id, request, context);
      if (request.method === "DELETE") {
        headers.set("Cache-Control", "private, no-store");
        return Response.json({ success: true }, { headers });
      }
      return weddingResponse(data, headers, request.method === "POST" ? 201 : 200);
    } catch (error) {
      return weddingErrorResponse(request.method + " events", error, headers);
    }
  };
}

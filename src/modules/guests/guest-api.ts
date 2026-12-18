import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";
import { readWeddingPayload, requireWeddingOrigin, weddingErrorResponse } from "@/modules/weddings/wedding-api";
import { deleteGuest, getGuest, listGuests, saveGuest, guestStore } from "./guest-service";

export async function guestRequest(request: Request, guestId?: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const { method } = request;
  try {
    if (method !== "GET" && method !== "HEAD") requireWeddingOrigin(request, "Open EasyMarriage before changing guests.");
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(403, "FORBIDDEN", "Active wedding membership required.");
    const { id, timezone } = workspace.wedding;
    const expected = request.headers.get("X-Expected-Wedding");
    if (expected !== null && expected !== id + "/" + timezone) {
      throw new WeddingError(409, "WORKSPACE_CHANGED", "Your wedding or time zone changed. Refresh the page.");
    }
    const store = await guestStore(id);
    const version = request.headers.get("If-Match");
    if (guestId && method === "DELETE") return Response.json(await deleteGuest(store, guestId, version), { headers });
    if (method === "POST" || method === "PATCH") {
      const data = await saveGuest(store, await readWeddingPayload(request, 8192), guestId, version);
      return Response.json({ data }, { headers, status: method === "POST" ? 201 : 200 });
    }
    if (guestId) return Response.json({ data: await getGuest(store, guestId) }, { headers });
    const result = await listGuests(store, new URL(request.url).searchParams);
    return Response.json(result, { headers });
  } catch (error) {
    return weddingErrorResponse(method + " guests", error, headers);
  }
}

import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";
import { readWeddingPayload, weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";
import { guestInvitationLink, invitationOrigin, publicInvitation, readRsvp, rsvpSummary, submitRsvp } from "./invitation-service";

const privateHeaders = () => new Headers({
  "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex",
});

function rejectQuery(request: Request) {
  if (new URL(request.url).search) throw new WeddingError(400, "VALIDATION_ERROR", "Invalid request.");
}

export async function organiserInvitation(request: Request, guestId?: string) {
  const headers = privateHeaders();
  try {
    rejectQuery(request);
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(403, "FORBIDDEN", "Active wedding membership required.");
    const expected = request.headers.get("X-Expected-Wedding");
    if (expected !== null && expected !== workspace.wedding.id + "/" + workspace.wedding.timezone) {
      throw new WeddingError(409, "WORKSPACE_CHANGED", "Your wedding changed. Refresh the page.");
    }
    const data = guestId ? await guestInvitationLink(workspace.wedding.id, guestId) : await rsvpSummary(workspace.wedding.id);
    return weddingResponse(data, headers);
  } catch (error) {
    return weddingErrorResponse("organiser invitation", error, headers);
  }
}

export async function publicInvitationRequest(request: Request, token: string) {
  const headers = privateHeaders();
  try {
    rejectQuery(request);
    const result = request.method === "POST" ? await (async () => {
      if (request.headers.get("origin") !== invitationOrigin()) throw new WeddingError(403, "INVALID_ORIGIN", "Open the invitation before responding.");
      return submitRsvp(token, readRsvp(await readWeddingPayload(request, 1024)), request.headers.get("If-Match"));
    })() : await publicInvitation(token);
    headers.set("ETag", JSON.stringify(result.revision));
    return weddingResponse(result.data, headers);
  } catch (error) {
    return weddingErrorResponse("public invitation", error, headers);
  }
}

import { guestRequest } from "@/modules/guests/guest-api";

export async function GET(request: Request, context: RouteContext<"/api/guests/[guestId]">) {
  return guestRequest(request, (await context.params).guestId);
}

export const PATCH = GET;
export const DELETE = GET;

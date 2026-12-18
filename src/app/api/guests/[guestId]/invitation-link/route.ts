import { organiserInvitation } from "@/modules/invitations/invitation-api";

export async function GET(request: Request, { params }: RouteContext<"/api/guests/[guestId]/invitation-link">) {
  return organiserInvitation(request, (await params).guestId);
}

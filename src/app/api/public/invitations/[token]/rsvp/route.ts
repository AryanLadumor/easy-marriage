import { publicInvitationRequest } from "@/modules/invitations/invitation-api";

export async function POST(request: Request, { params }: RouteContext<"/api/public/invitations/[token]/rsvp">) {
  return publicInvitationRequest(request, (await params).token);
}

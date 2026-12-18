import { publicInvitationRequest } from "@/modules/invitations/invitation-api";

export async function GET(request: Request, { params }: RouteContext<"/api/public/invitations/[token]">) {
  return publicInvitationRequest(request, (await params).token);
}

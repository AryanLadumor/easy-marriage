import { invalidMemberInput, memberAction, memberPayload } from "@/modules/weddings/member-api";
import { inviteTokenFromHeaders } from "@/modules/weddings/member-invitation-store";
import { acceptMemberInvitation } from "@/modules/weddings/member-service";

export function POST(request: Request) {
  return memberAction(request, "accept_member_invitation", async headers => {
    const body = await memberPayload(request) as { expectedInvitationId?: unknown } | null;
    const id = body?.expectedInvitationId;
    if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) invalidMemberInput("Reopen the original invitation before accepting.");
    return acceptMemberInvitation(request.headers, headers, inviteTokenFromHeaders(request.headers), id.toLowerCase());
  });
}

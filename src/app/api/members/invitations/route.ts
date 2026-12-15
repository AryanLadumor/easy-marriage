import { invalidMemberInput, memberAction, memberPayload } from "@/modules/weddings/member-api";
import { normalizeMemberEmail, readMemberRole } from "@/modules/weddings/member-input";
import { inviteMember, listMemberInvitations } from "@/modules/weddings/member-service";

export function GET(request: Request) {
  return memberAction(request, "list_member_invitations", headers => listMemberInvitations(request.headers, headers));
}

export function POST(request: Request) {
  return memberAction(request, "send_member_invitation", async headers => {
    const body = await memberPayload(request) as { email?: unknown; role?: unknown } | null;
    const email = normalizeMemberEmail(body?.email);
    const role = readMemberRole(body?.role);
    if (!email) invalidMemberInput("Enter a valid email address.");
    if (!role) invalidMemberInput("Choose Admin or Manager.");
    return inviteMember(request.headers, headers, email, role);
  }, 201);
}

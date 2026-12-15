import { memberAction } from "@/modules/weddings/member-api";
import { revokeMemberInvitation } from "@/modules/weddings/member-service";

export function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return memberAction(request, "revoke_member_invitation", async headers =>
    revokeMemberInvitation(request.headers, headers, (await params).id));
}

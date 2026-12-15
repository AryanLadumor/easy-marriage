import { memberAction } from "@/modules/weddings/member-api";
import { acceptMemberInvitation } from "@/modules/weddings/member-service";

export function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return memberAction(request, "accept_member_invitation", async headers =>
    acceptMemberInvitation(request.headers, headers, (await params).token));
}

import { memberAction } from "@/modules/weddings/member-api";
import { retryMemberInvitation } from "@/modules/weddings/member-service";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return memberAction(request, "retry_member_invitation", async headers =>
    retryMemberInvitation(request.headers, headers, (await params).id));
}

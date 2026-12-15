import { memberAction } from "@/modules/weddings/member-api";
import { getPublicInvitation } from "@/modules/weddings/member-service";

export function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return memberAction(request, "view_member_invitation", async () =>
    getPublicInvitation(request.headers, (await params).token));
}

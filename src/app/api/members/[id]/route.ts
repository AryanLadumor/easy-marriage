import { invalidMemberInput, memberAction, memberPayload } from "@/modules/weddings/member-api";
import { readMemberRole } from "@/modules/weddings/member-input";
import { changeMemberAccess } from "@/modules/weddings/member-service";

type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, { params }: Context) {
  return memberAction(request, "change_member_role", async headers => {
    const { id } = await params;
    const body = await memberPayload(request) as { role?: unknown } | null;
    const role = readMemberRole(body?.role);
    if (!role) invalidMemberInput("Choose Admin or Manager.");
    return changeMemberAccess(request.headers, headers, id, role);
  });
}

export function DELETE(request: Request, { params }: Context) {
  return memberAction(request, "remove_wedding_member", async headers =>
    changeMemberAccess(request.headers, headers, (await params).id, null));
}

import { cookies } from "next/headers";
import { getAuthConfig } from "@/lib/auth-config";
import { memberAction, memberPayload, invalidMemberInput } from "@/modules/weddings/member-api";
import { memberInviteCookie, validInviteToken } from "@/modules/weddings/member-invitation-store";
import { getInvitationDetails } from "@/modules/weddings/member-service";

export function POST(request: Request) {
  return memberAction(request, "open_member_invitation", async () => {
    const body = await memberPayload(request) as { token?: unknown } | null;
    const token = body?.token;
    if (!validInviteToken(token)) invalidMemberInput("This invitation link is invalid.");
    const { invite } = await getInvitationDetails(token);
    (await cookies()).set(memberInviteCookie, token, {
      httpOnly: true, secure: getAuthConfig()?.baseURL.startsWith("https:"), sameSite: "lax", path: "/",
      expires: invite.expiresAt,
    });
    return { opened: true };
  });
}

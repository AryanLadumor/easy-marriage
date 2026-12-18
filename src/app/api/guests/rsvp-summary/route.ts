import { organiserInvitation } from "@/modules/invitations/invitation-api";

export function GET(request: Request) {
  return organiserInvitation(request);
}

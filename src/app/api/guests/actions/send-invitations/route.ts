import { emailRequest } from "@/modules/email/email-api";
export const maxDuration = 60;
export async function POST(request: Request) {
  return emailRequest(request, "bulk", "GUEST_INVITATION");
}

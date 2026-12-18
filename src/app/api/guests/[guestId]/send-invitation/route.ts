import { emailRequest } from "@/modules/email/email-api";
export const maxDuration = 60;
export async function POST(request: Request, { params }: { params: Promise<{ guestId: string }> }) {
  return emailRequest(request, "single", "GUEST_INVITATION", (await params).guestId);
}

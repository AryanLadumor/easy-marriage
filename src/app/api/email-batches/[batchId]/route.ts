import { emailRequest } from "@/modules/email/email-api";
export const maxDuration = 60;
export async function GET(request: Request, { params }: { params: Promise<{ batchId: string }> }) {
  return emailRequest(request, "batch", undefined, (await params).batchId);
}

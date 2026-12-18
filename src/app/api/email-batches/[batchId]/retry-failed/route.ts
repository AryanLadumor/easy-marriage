import { emailRequest } from "@/modules/email/email-api";
export const maxDuration = 60;
export async function POST(request: Request, { params }: { params: Promise<{ batchId: string }> }) {
  return emailRequest(request, "retry", undefined, (await params).batchId);
}

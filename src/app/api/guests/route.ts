import { guestRequest } from "@/modules/guests/guest-api";

export function GET(request: Request) {
  return guestRequest(request);
}

export const POST = GET;

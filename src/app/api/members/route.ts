import { memberAction } from "@/modules/weddings/member-api";
import { listWeddingMembers } from "@/modules/weddings/member-service";

export function GET(request: Request) {
  return memberAction(request, "list_wedding_members", headers => listWeddingMembers(request.headers, headers));
}

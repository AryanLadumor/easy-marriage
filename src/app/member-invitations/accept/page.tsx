import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { MemberInvitation } from "@/components/wedding/member-invitation";
import { getAuthConfig } from "@/lib/auth-config";
import { memberInviteCookie } from "@/modules/weddings/member-invitation-store";
import { getInvitationPageView } from "@/modules/weddings/member-service";
import { WeddingError } from "@/modules/weddings/wedding-service";

export const metadata: Metadata = { title: "Private wedding invitation | EasyMarriage", robots: { index: false, follow: false } };

export default async function AcceptMemberInvitationPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  if ((await searchParams).invalid === "1") return <MemberInvitation view={null} />;
  let view: Awaited<ReturnType<typeof getInvitationPageView>>;
  try {
    const token = (await cookies()).get(memberInviteCookie)?.value;
    view = await getInvitationPageView(await headers(), token);
  } catch (error) {
    return <MemberInvitation view={null} unavailable={!(error instanceof WeddingError && error.status === 404)} />;
  }
  return <MemberInvitation view={view} useDevelopmentOutbox={getAuthConfig()?.emailDelivery.outbox} />;
}

import type { Metadata } from "next";
import { publicInvitation } from "@/modules/invitations/invitation-service";
import { WeddingError } from "@/modules/weddings/wedding-service";
import { InvitationPage, UnavailableInvitation } from "@/components/invitations/public-invitation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wedding invitation | EasyMarriage", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const result = await publicInvitation(token).catch((error: unknown) => ({
    temporary: !(error instanceof WeddingError && error.status === 404),
  }));
  if ("temporary" in result) return <UnavailableInvitation temporary={result.temporary} />;
  return <InvitationPage token={token} initial={result.data} revision={result.revision} />;
}

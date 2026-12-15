import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getAuthAvailability, getAuthConfig } from "@/lib/auth-config";
import { acceptInvitationPath, memberInviteCookie } from "@/modules/weddings/member-invitation-store";
import { getInvitationPageView } from "@/modules/weddings/member-service";

export const metadata: Metadata = { title: "Create an account | EasyMarriage" };
export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invitation?: string }> }) {
  let invitedEmail: string | undefined;
  if ((await searchParams).invitation === "1") {
    const token = (await cookies()).get(memberInviteCookie)?.value;
    if (!token) redirect(acceptInvitationPath);
    const view = await getInvitationPageView(await headers(), token).catch(() => null);
    if (view?.state !== "create-account") redirect(acceptInvitationPath);
    invitedEmail = view.email;
  }
  const delivery = getAuthConfig()?.emailDelivery;
  return <AuthForm mode="signup" availability={getAuthAvailability(true, Boolean(invitedEmail))}
    invitation={Boolean(invitedEmail)} invitedEmail={invitedEmail}
    verificationDelivery={delivery?.outbox ? delivery.resend ? "outbox-and-email" : "outbox" : "email"}
    resendTestMode={Boolean(delivery?.resend && delivery.testSender)} />;
}

import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { LoginPanel } from "@/components/auth/login-panel";
import { getAuthAvailability } from "@/lib/auth-config";
import { acceptInvitationPath, memberInviteCookie } from "@/modules/weddings/member-invitation-store";
import { getInvitationPageView } from "@/modules/weddings/member-service";

export const metadata: Metadata = { title: "Sign in | EasyMarriage" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ signedOut?: string; invitation?: string }> }) {
  const query = await searchParams;
  const availability = getAuthAvailability();
  const token = query.invitation === "1" ? (await cookies()).get(memberInviteCookie)?.value : undefined;
  let invitedEmail: string | undefined;
  if (token) {
    const view = await getInvitationPageView(await headers(), token).catch(() => null);
    if (view?.state !== "sign-in") redirect(acceptInvitationPath);
    invitedEmail = view.email;
  }
  return availability === "ready"
    ? <LoginPanel initiallySignedOut={query.signedOut === "1"} invitedEmail={invitedEmail} />
    : <AuthForm mode="login" availability={availability} invitation={Boolean(invitedEmail)} invitedEmail={invitedEmail} />;
}

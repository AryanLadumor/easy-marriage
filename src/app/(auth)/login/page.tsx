import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { LoginPanel } from "@/components/auth/login-panel";
import { getAuthAvailability } from "@/lib/auth-config";

export const metadata: Metadata = { title: "Sign in | EasyMarriage" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ signedOut?: string }> }) {
  const availability = getAuthAvailability();
  return availability === "ready"
    ? <LoginPanel initiallySignedOut={(await searchParams).signedOut === "1"} />
    : <AuthForm mode="login" availability={availability} />;
}

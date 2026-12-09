import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { LoginPanel } from "@/components/auth/login-panel";
import { getAuthAvailability } from "@/lib/auth-config";

export const metadata: Metadata = { title: "Sign in | EasyMarriage" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const availability = getAuthAvailability();
  return availability === "ready" ? <LoginPanel /> : <AuthForm mode="login" availability={availability} />;
}

import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { getAuthAvailability } from "@/lib/auth-config";

export const metadata: Metadata = { title: "Create an account | EasyMarriage" };
export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <AuthForm mode="signup" availability={getAuthAvailability(true)} />;
}

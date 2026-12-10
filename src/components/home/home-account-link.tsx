"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function HomeAccountLink() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending && !session) return null;
  return session
    ? <Link href="/wedding" prefetch={false}>Wedding workspace</Link>
    : <Link href="/login">Sign in</Link>;
}

"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function HomeAccountLink({ prominent = false }: { prominent?: boolean }) {
  const { data: session } = authClient.useSession();

  if (session) {
    return <Link className={prominent ? "home-button home-button-primary" : undefined}
      href="/wedding" prefetch={false}>Wedding workspace</Link>;
  }

  return prominent ? <>
    <Link className="home-button home-button-primary" href="/signup">Sign up</Link>
    <Link className="home-button home-button-secondary" href="/login">Sign in</Link>
  </> : <Link href="/login">Sign in</Link>;
}

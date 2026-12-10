"use client";

import { authClient } from "@/lib/auth-client";

export function WeddingSession() {
  // The browser's auth request can deliver a renewed cookie after a read-only page load.
  authClient.useSession();
  return null;
}

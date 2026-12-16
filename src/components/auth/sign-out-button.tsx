"use client";

import { useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({ className, errorClassName, onSignedOut, label = "Sign out" }: {
  className: string;
  errorClassName: string;
  onSignedOut: () => void;
  label?: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) setFailed(true);
      else onSignedOut();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={signOut} disabled={pending}>
        {pending ? "Signing out…" : label}
      </button>
      {failed && <p className={errorClassName} role="alert">We couldn’t sign you out. Try again shortly.</p>}
    </>
  );
}

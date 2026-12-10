"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { WeddingEntryLink } from "@/components/wedding/wedding-entry-link";
import { AuthForm } from "./auth-form";
import styles from "./auth.module.css";

export function LoginPanel() {
  const { data: session, isPending } = authClient.useSession();
  const [signedOut, setSignedOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  async function signOut() {
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setSignOutFailed(true);
        return;
      }
      setSignedOut(true);
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  if (session) {
    return (
      <section className={styles.card} aria-labelledby="auth-heading">
        <h1 id="auth-heading" className={styles.title}>You’re signed in.</h1>
        <p className={styles.intro}>Signed in as {session.user.email}.</p>
        <div className={styles.fields}>
          <WeddingEntryLink className={styles.workspaceLink} />
          <button type="button" className={styles.submit} onClick={signOut} disabled={signingOut}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
          {signOutFailed && <p className={styles.feedbackError} role="alert">We couldn’t sign you out. Try again shortly.</p>}
          <Link className={styles.back} href="/">Continue to homepage</Link>
        </div>
      </section>
    );
  }

  if (isPending) {
    return <div className={styles.card} role="status">Checking your session…</div>;
  }

  return <AuthForm mode="login" availability="ready" signedOut={signedOut} />;
}

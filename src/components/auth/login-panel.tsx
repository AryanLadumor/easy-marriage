"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { WeddingEntryLink } from "@/components/wedding/wedding-entry-link";
import { AuthForm } from "./auth-form";
import { SignOutButton } from "./sign-out-button";
import styles from "./auth.module.css";

export function LoginPanel({ initiallySignedOut = false, invitedEmail }: {
  initiallySignedOut?: boolean;
  invitedEmail?: string;
}) {
  const { data: session, isPending } = authClient.useSession();
  const [signedOut, setSignedOut] = useState(initiallySignedOut);

  if (session) {
    return (
      <section className={styles.card} aria-labelledby="auth-heading">
        <h1 id="auth-heading" className={styles.title}>You’re signed in.</h1>
        <p className={styles.intro}>Signed in as {session.user.email}.</p>
        <div className={styles.fields}>
          {invitedEmail ? <Link className={styles.workspaceLink} href="/member-invitations/accept">Continue to invitation</Link>
            : <WeddingEntryLink className={styles.workspaceLink} />}
          <SignOutButton className={styles.submit} errorClassName={styles.feedbackError} onSignedOut={() => setSignedOut(true)} />
          <Link className={styles.back} href="/">Continue to homepage</Link>
        </div>
      </section>
    );
  }

  if (isPending) {
    return <div className={styles.card} role="status">Checking your session…</div>;
  }

  return <AuthForm mode="login" availability="ready" signedOut={signedOut} invitation={Boolean(invitedEmail)} invitedEmail={invitedEmail} />;
}

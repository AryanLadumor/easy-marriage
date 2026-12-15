"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLink } from "@/components/brand-link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { authClient } from "@/lib/auth-client";
import { roleDescriptions, roleLabels } from "@/modules/weddings/member-input";
import type { getInvitationPageView } from "@/modules/weddings/member-service";
import styles from "./members.module.css";

type InvitationView = Awaited<ReturnType<typeof getInvitationPageView>>;

function InvitationShell({ children, initials }: { children: ReactNode; initials?: string }) {
  return <div className={styles.invitationPage}>
    <header className={styles.invitationHeader}><BrandLink className={styles.brand} /><span>Private invitation</span></header>
    <main className={styles.invitationCard}>
      {initials && <span className={styles.monogram} aria-hidden="true">{initials}</span>}
      {children}
    </main>
  </div>;
}

export function InvitationLink() {
  const started = useRef(false);
  const [state, setState] = useState<"opening" | "invalid" | "unavailable">("opening");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = window.location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
      window.location.replace("/member-invitations/accept?invalid=1");
      return;
    }
    // Drop the fragment promptly. Only the same-origin request receives the token.
    window.history.replaceState(null, "", window.location.pathname);
    void fetch("/api/member-invitations/exchange", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
    }).then(response => {
      if (response.ok) window.location.replace("/member-invitations/accept");
      else setState(response.status >= 500 ? "unavailable" : "invalid");
    }).catch(() => setState("unavailable"));
  }, []);
  return state === "opening" ? <InvitationShell><h1 role="status">Opening your invitation…</h1></InvitationShell>
    : <MemberInvitation view={null} unavailable={state === "unavailable"} />;
}

export function MemberInvitation({ view, unavailable = false, useDevelopmentOutbox = false }: {
  view: InvitationView | null;
  unavailable?: boolean;
  useDevelopmentOutbox?: boolean;
}) {
  const [state, setState] = useState(view?.state);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState(false);

  async function accept() {
    if (!view) return;
    setPending(true);
    setFeedback("");
    setError(false);
    try {
      const response = await fetch("/api/member-invitations/accept", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedInvitationId: view.invitationId }),
      });
      const result = await response.json();
      if (response.ok) setState("joined");
      else if (response.status === 401 || result.error?.code === "INVITATION_EMAIL_MISMATCH" || result.error?.code === "EMAIL_NOT_VERIFIED") {
        window.location.reload();
      }
      else if (result.error?.code === "ALREADY_HAS_WEDDING") setState("already-member");
      else {
        setFeedback(result.error?.message ?? "Couldn’t join the wedding. Try again.");
        setError(true);
      }
    } catch {
      setFeedback("Couldn’t reach the server. Try again.");
      setError(true);
    } finally {
      setPending(false);
    }
  }

  async function verify() {
    if (!view) return;
    setPending(true);
    setFeedback("");
    setError(false);
    try {
      const result = await authClient.sendVerificationEmail({ email: view.email, callbackURL: "/login?invitation=1" });
      if (result.error) {
        setFeedback(result.error.status === 429 ? "Too many attempts. Try again in a minute." : "Couldn’t request a verification link. Try again shortly.");
        setError(true);
        return;
      }
      setFeedback(useDevelopmentOutbox ? "Check .auth-mail/verification for the verification link." : "If verification is still needed, check your inbox and spam folder for the link.");
    } catch {
      setFeedback("Couldn’t reach the server. Try again shortly.");
      setError(true);
    } finally {
      setPending(false);
    }
  }

  if (!view) return <InvitationShell>
    <h1>{unavailable ? "Invitation temporarily unavailable" : "This invitation is no longer valid"}</h1>
    <p>{unavailable ? "Try opening the original link again in a moment." : "Ask a wedding Admin for a new invitation."}</p>
    <Link className={styles.secondary} href="/">Back to EasyMarriage</Link>
  </InvitationShell>;

  const initials = view.weddingName.split(" & ").map(part => Array.from(part)[0]).join("&");
  const switchAccount = <SignOutButton className={styles.secondary} errorClassName={styles.error} label="Switch account"
    onSignedOut={() => window.location.replace("/member-invitations/accept")} />;

  if (state === "joined") return <InvitationShell initials={initials}>
    <h1>You’ve joined {view.weddingName}’s wedding.</h1>
    <Link className={styles.primary} href="/wedding">Open wedding workspace</Link>
  </InvitationShell>;

  return <InvitationShell initials={initials}>
    <h1>You’re invited to help plan {view.weddingName}’s wedding.</h1>
    <dl className={styles.inviteDetails}>
      <div><dt>Invited email</dt><dd>{view.email}</dd></div>
      <div><dt>Assigned role</dt><dd><span className={styles.role} data-role={view.role}>{roleLabels[view.role]}</span></dd></div>
      <div><dt>Role permissions</dt><dd>{roleDescriptions[view.role]}</dd></div>
    </dl>
    {state === "sign-in" && <>
      <p>Sign in with the invited email to accept this invitation.</p>
      <Link className={styles.primary} href="/login?invitation=1" prefetch={false}>Sign in</Link>
    </>}
    {state === "create-account" && <>
      <p>Create your account with the invited email. Then verify your email and sign in to join the wedding.</p>
      <Link className={styles.primary} href="/signup?invitation=1" prefetch={false}>Create your account</Link>
    </>}
    {state === "ready" && <>
      <button className={styles.primary} onClick={accept} disabled={pending}>{pending ? "Joining…" : "Accept invitation"}</button>
      <p>Signed in as {view.signedInEmail}.</p>
    </>}
    {state === "mismatch" && <>
      <p>You’re signed in as {view.signedInEmail}. Switch to the invited email to join.</p>{switchAccount}
    </>}
    {state === "unverified" && <>
      <p>Verify your email address to accept this invitation.</p>
      <button className={styles.primary} onClick={verify} disabled={pending}>{pending ? "Requesting link…" : "Request a new verification link"}</button>
    </>}
    {state === "already-member" && <>
      <p>Your account already belongs to a wedding workspace.</p>
      <div className={styles.inviteButtons}><Link className={styles.primary} href="/wedding">Open your workspace</Link>{switchAccount}</div>
    </>}
    {feedback && <p className={error ? styles.error : styles.notice} role={error ? "alert" : "status"}>{feedback}</p>}
  </InvitationShell>;
}

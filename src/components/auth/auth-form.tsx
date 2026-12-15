"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { INVALID_SIGNUP_NAME, normalizeSignupName } from "@/lib/signup-name";
import { PasswordField } from "./password-field";
import styles from "./auth.module.css";

type Availability = "ready" | "unconfigured" | "signup-closed";

const unavailableMessages = {
  unconfigured: "Authentication is not configured on this server.",
  "signup-closed": "Account creation is currently closed.",
};

function errorMessage(error: { code?: string; status?: number }, signup: boolean) {
  if (error.status === 429) return "Too many attempts. Try again in a minute.";
  if (error.status === 503) return "Authentication is temporarily unavailable. Try again shortly.";
  if (error.code === INVALID_SIGNUP_NAME.code) return INVALID_SIGNUP_NAME.message;
  if (error.code === "EMAIL_NOT_VERIFIED") return "Verify your email before signing in.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD") return "The email or password is incorrect.";
  return signup
    ? "We couldn’t create your account. Check your details and try again."
    : "We couldn’t sign you in. Try again shortly.";
}

export function AuthForm({
  mode,
  availability,
  signedOut = false,
  invitation = false,
  invitedEmail,
  verificationDelivery = "email",
  resendTestMode = false,
}: {
  mode: "login" | "signup";
  availability: Availability;
  signedOut?: boolean;
  invitation?: boolean;
  invitedEmail?: string;
  verificationDelivery?: "email" | "outbox" | "outbox-and-email";
  resendTestMode?: boolean;
}) {
  const signup = mode === "signup";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationNotice, setVerificationNotice] = useState("");
  const verificationCallback = invitation ? "/login?invitation=1" : "/login";

  async function requestVerificationEmail() {
    setPending(true);
    setError("");
    setVerificationNotice("");
    try {
      const result = await authClient.sendVerificationEmail({ email: verificationEmail, callbackURL: verificationCallback });
      if (result.error?.status === 429) setError("Too many attempts. Try again in a minute.");
      else if (result.error) setError("We couldn’t request a verification link. Try again shortly.");
      else setVerificationNotice("If the account still needs verification, a new link was requested.");
    } catch {
      setError("We couldn’t reach the server. Try again shortly.");
    } finally {
      setPending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (availability !== "ready" || pending || verificationEmail) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const name = normalizeSignupName(String(fields.get("name") ?? ""));
    if (signup && name === null) {
      setError(INVALID_SIGNUP_NAME.message);
      return;
    }

    setPending(true);
    setError("");
    try {
      const result = signup && name !== null
        ? await authClient.signUp.email({ name, email, password, callbackURL: verificationCallback })
        : await authClient.signIn.email({ email, password, ...(invitation ? { callbackURL: "/member-invitations/accept" } : {}) });

      if (result.error) {
        setError(errorMessage(result.error, signup));
        return;
      }

      form.reset();
      if (signup) setVerificationEmail(email);
      else if (invitation) window.location.replace("/member-invitations/accept");
    } catch {
      setError("We couldn’t reach the server. Try again shortly.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="auth-heading">
      <h1 id="auth-heading" className={styles.title}>
        {signup ? "Create your account." : "Welcome back."}
      </h1>
      <p className={styles.intro}>
        {signup
          ? invitation ? "Create an account with your invited email to join the wedding." : "Start organizing your wedding in one shared workspace."
          : invitation ? "Sign in with the invited email to accept your wedding invitation."
            : "Sign in to your wedding workspace and pick up where you left off."}
      </p>

      {signedOut && <p className={styles.intro} role="status">You’re signed out.</p>}

      {signup && availability === "ready" && resendTestMode && (
        <p className={styles.intro}>Resend test mode delivers only to the email address on your Resend account.</p>
      )}

      {verificationEmail ? (
        <div className={styles.fields}>
          <p role="status">{verificationDelivery === "outbox"
            ? "Check .auth-mail/verification for your verification link before signing in."
            : verificationDelivery === "outbox-and-email"
            ? "Check .auth-mail/verification for your link. If your address is enabled for live delivery, also check your inbox."
            : "If this address can be registered, check your inbox and spam folder for a verification link before signing in."}</p>
          <button className={styles.submit} type="button" onClick={requestVerificationEmail} disabled={pending}>
            {pending ? "Requesting link…" : "Request a new verification link"}
          </button>
          {verificationNotice && <p role="status">{verificationNotice}</p>}
          {error && <p className={styles.feedbackError} role="alert">{error}</p>}
          {invitation && <Link href="/login?invitation=1">Sign in after verifying</Link>}
        </div>
      ) : (
        <form method="post" className={styles.fields} onSubmit={submit}>
          {signup && (
            <div className={styles.field}>
              <label htmlFor="account-name">Full name</label>
              <input id="account-name" name="name" type="text" autoComplete="name" placeholder="Your name" required />
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor="account-email">Email address</label>
            <input
              id="account-email"
              name="email"
              type="email"
              autoComplete={signup ? "email" : "username"}
              placeholder="you@example.com"
              defaultValue={invitedEmail}
              readOnly={Boolean(invitedEmail)}
              required
            />
          </div>
          <PasswordField signup={signup} />
          <button
            type="submit"
            className={styles.submit}
            disabled={availability !== "ready" || pending}
            aria-describedby={availability === "ready" ? undefined : "auth-availability"}
          >
            {pending ? (signup ? "Creating account…" : "Signing in…") : (signup ? "Create account" : "Sign in")}
          </button>
          {error && <p className={styles.feedbackError} role="alert">{error}</p>}
          {availability !== "ready" && (
            <p className={styles.availability} id="auth-availability">{unavailableMessages[availability]}</p>
          )}
        </form>
      )}

      <p className={styles.switchPage}>
        {invitation ? <Link href="/member-invitations/accept" prefetch={false}>Back to invitation</Link> : <>
          {signup ? "Already have an account?" : "New to EasyMarriage?"}{" "}
          <Link href={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
        </>}
      </p>
    </section>
  );
}

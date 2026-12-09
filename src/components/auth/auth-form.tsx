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
}: {
  mode: "login" | "signup";
  availability: Availability;
  signedOut?: boolean;
}) {
  const signup = mode === "signup";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (availability !== "ready" || pending || complete) return;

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
        ? await authClient.signUp.email({ name, email, password, callbackURL: "/login" })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(errorMessage(result.error, signup));
        return;
      }

      form.reset();
      if (signup) setComplete(true);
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
          ? "Start organizing your wedding in one shared workspace."
          : "Sign in to your wedding workspace and pick up where you left off."}
      </p>

      {signedOut && <p className={styles.intro} role="status">You’re signed out.</p>}

      {complete ? (
        <div className={styles.fields} role="status">
          <p>If this address can be registered, a verification link will be available in the local auth outbox. Verify your email before signing in.</p>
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
        {signup ? "Already have an account?" : "New to EasyMarriage?"}{" "}
        <Link href={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
      </p>
    </section>
  );
}

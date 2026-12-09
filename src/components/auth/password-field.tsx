"use client";

import { useState } from "react";
import styles from "./auth.module.css";

export function PasswordField({ signup }: { signup: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label htmlFor="account-password">Password</label>
      <div className={styles.passwordField}>
        <input
          id="account-password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={signup ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={signup ? "Create a password" : "Enter your password"}
          minLength={signup ? 8 : undefined}
          maxLength={128}
          required
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls="account-password"
          onClick={() => setVisible((current) => !current)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
            <circle cx="12" cy="12" r="2.5" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

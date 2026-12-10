"use client";

import { SignOutButton } from "@/components/auth/sign-out-button";
import styles from "./wedding.module.css";

export function WeddingAccount({ name, admin }: { name: string; admin: boolean }) {
  return (
    <div className={styles.account}>
      <div className={styles.accountIdentity}>
        <span>{admin ? "Admin logged in" : "Organizer logged in"}</span>
        {name && <strong title={name}>{name}</strong>}
      </div>
      <SignOutButton
        className={styles.secondaryAction}
        errorClassName={styles.accountError}
        onSignedOut={() => window.location.replace("/login?signedOut=1")}
      />
    </div>
  );
}

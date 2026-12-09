import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLink } from "@/components/brand-link";
import { AuthWorkspacePreview } from "@/components/auth/auth-workspace-preview";
import styles from "@/components/auth/auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.entry}>
        <header className={styles.header}>
          <BrandLink className={styles.brand} />
          <Link className={styles.back} href="/">
            <span aria-hidden="true">←</span> Back to home
          </Link>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
      <AuthWorkspacePreview />
    </div>
  );
}

import Link from "next/link";
import { BrandLink } from "@/components/brand-link";
import { WeddingAccount } from "./wedding-account";
import styles from "./wedding.module.css";

export function WeddingHeader({ overview = false, editing = false, members = false, account }: {
  overview?: boolean;
  editing?: boolean;
  members?: boolean;
  account?: { name: string; admin: boolean };
}) {
  return (
    <header className={editing ? `${styles.header} ${styles.editHeader}` : styles.header}>
      <div className={styles.headerContent}>
        <BrandLink className={styles.brand} />
        {(overview || editing || members) && (
          <nav className={styles.navigation} aria-label="Wedding navigation">
            <Link href="/wedding" aria-current={overview ? "page" : undefined}>Overview</Link>
            <Link href="/wedding/events" prefetch={false}>Events</Link>
            <Link href="/wedding/tasks" prefetch={false}>Tasks</Link>
            {account?.admin && <Link href="/wedding/members" aria-current={members ? "page" : undefined}>Members</Link>}
          </nav>
        )}
        {account && <WeddingAccount {...account} />}
      </div>
    </header>
  );
}

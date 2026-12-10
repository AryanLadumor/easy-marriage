import Link from "next/link";
import { BrandLink } from "@/components/brand-link";
import styles from "./wedding.module.css";

export function WeddingHeader({ overview = false }: { overview?: boolean }) {
  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        <BrandLink className={styles.brand} />
        {overview && (
          <nav className={styles.navigation} aria-label="Wedding navigation">
            <Link href="/wedding" aria-current="page">Overview</Link>
            <a href="#events">Events</a>
          </nav>
        )}
      </div>
    </header>
  );
}

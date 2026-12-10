import Link from "next/link";
import { WeddingHeader } from "./wedding-header";
import styles from "./wedding.module.css";

export function WeddingUnavailable({ message }: { message: string }) {
  return (
    <>
      <WeddingHeader />
      <main className={styles.overviewLayout}>
        <section className={styles.card} aria-labelledby="workspace-unavailable">
          <h1 id="workspace-unavailable" className={styles.sectionTitle}>Wedding workspace</h1>
          <p className={styles.intro}>{message}</p>
          <Link className={styles.backLink} href="/login">Back to your account</Link>
        </section>
      </main>
    </>
  );
}

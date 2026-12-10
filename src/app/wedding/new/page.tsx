import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WeddingForm } from "@/components/wedding/wedding-form";
import { WeddingHeader } from "@/components/wedding/wedding-header";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import styles from "@/components/wedding/wedding.module.css";
import { DEFAULT_WEDDING_TIME_ZONE } from "@/modules/weddings/wedding-input";
import { loadWedding } from "../load-wedding";

export const metadata: Metadata = { title: "Create your wedding | EasyMarriage" };

const timeZones = [
  DEFAULT_WEDDING_TIME_ZONE,
  "UTC",
  ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== DEFAULT_WEDDING_TIME_ZONE && zone !== "Asia/Calcutta"),
];

export default async function CreateWeddingPage() {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (result.workspace) redirect("/wedding");

  return (
    <>
      <WeddingHeader />
      <main className={styles.setupLayout}>
        <section className={styles.formCard} aria-labelledby="create-wedding-heading">
          <div className={styles.setupHeading}>
            <h1 id="create-wedding-heading">Create your wedding</h1>
          </div>
          <div className={styles.formContent}>
            <p className={styles.intro}>Add your basic wedding details to set up your private workspace.</p>
            <WeddingForm timeZones={timeZones} />
          </div>
        </section>
        <aside className={styles.example} aria-label="Fictional wedding workspace example">
          <p className={styles.photoBadge}>Example workspace</p>
          <div className={styles.exampleCouple}>
            <span className={styles.monogram} aria-hidden="true">A&amp;M</span>
            <h2>Aarav &amp; Meera</h2>
            <p>10 February 2027</p>
          </div>
          <p className={styles.exampleFooter}>Your private space for guests, events, and shared planning.</p>
        </aside>
      </main>
    </>
  );
}

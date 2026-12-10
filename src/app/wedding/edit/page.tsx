import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WeddingForm } from "@/components/wedding/wedding-form";
import { WeddingHeader } from "@/components/wedding/wedding-header";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import styles from "@/components/wedding/wedding.module.css";
import { isWeddingAdmin, weddingTimeZones } from "@/modules/weddings/wedding-input";
import { loadWedding } from "../load-wedding";

export const metadata: Metadata = { title: "Edit wedding details | EasyMarriage" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

export default async function EditWeddingPage() {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  if (!isWeddingAdmin(result.workspace.membership.role)) redirect("/wedding");

  const { wedding } = result.workspace;
  const monogram = `${Array.from(wedding.groomName)[0]}&${Array.from(wedding.brideName)[0]}`.toLocaleUpperCase();
  const date = dateFormat.format(new Date(`${wedding.primaryDate}T00:00:00Z`));

  return (
    <>
      <WeddingHeader editing />
      <main className={`${styles.setupLayout} ${styles.editLayout}`}>
        <aside className={`${styles.example} ${styles.editCouple}`} aria-label="Your wedding">
          <Link href="/wedding" className={styles.editBack} aria-label="Back to wedding overview">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5m7 7-7-7 7-7" />
            </svg>
          </Link>
          <div className={styles.editCoupleNames}>
            <span className={styles.monogram} aria-hidden="true">{monogram}</span>
            <div>
              <p>{wedding.groomName} &amp; {wedding.brideName}</p>
              <time dateTime={wedding.primaryDate}>{date}</time>
            </div>
          </div>
        </aside>
        <section className={`${styles.formCard} ${styles.editCard}`} aria-labelledby="edit-wedding-heading">
          <h1 id="edit-wedding-heading">Edit wedding details</h1>
          <p className={styles.intro}>Update the details shown in your wedding workspace.</p>
          <WeddingForm timeZones={weddingTimeZones(wedding.timezone)} initialDetails={wedding} />
        </section>
      </main>
    </>
  );
}

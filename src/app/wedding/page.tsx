import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WeddingHeader } from "@/components/wedding/wedding-header";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import styles from "@/components/wedding/wedding.module.css";
import { DEFAULT_WEDDING_TIME_ZONE, type AdminRole } from "@/modules/weddings/wedding-input";
import { loadWedding } from "./load-wedding";

export const metadata: Metadata = { title: "Wedding overview | EasyMarriage" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const slots = [
  { role: "bride", label: "Bride" },
  { role: "groom", label: "Groom" },
] as const satisfies readonly { role: AdminRole; label: string }[];

function DetailIcon({ icon }: { icon: "calendar" | "clock" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={icon === "calendar" ? "M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18" : "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 3"} />
    </svg>
  );
}

function initial(name: string) {
  return Array.from(name)[0]?.toLocaleUpperCase() ?? "";
}

export default async function WeddingOverviewPage({ searchParams }: {
  searchParams: Promise<{ created?: string }>;
}) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");

  const { wedding, admins } = result.workspace;
  const date = dateFormat.format(new Date(`${wedding.primaryDate}T00:00:00Z`));
  const timeZone = wedding.timezone === DEFAULT_WEDDING_TIME_ZONE
    ? "India Standard Time (Asia/Kolkata)" : wedding.timezone.replaceAll("_", " ");
  const monogram = `${initial(wedding.groomName)}&${initial(wedding.brideName)}`;
  const created = (await searchParams).created === "1";

  return (
    <>
      <WeddingHeader overview />
      <main className={styles.overviewLayout}>
        <section className={styles.hero} aria-labelledby="wedding-name">
          <span className={styles.monogram} aria-hidden="true">{monogram}</span>
          <div className={styles.heroCopy}>
            <h1 id="wedding-name">{wedding.groomName} &amp; {wedding.brideName}’s Wedding</h1>
            <time dateTime={wedding.primaryDate}>{date}</time>
          </div>
          {created && <p className={styles.photoBadge} role="status">Workspace created</p>}
        </section>

        <div className={styles.overviewGrid}>
          <section className={styles.card} aria-labelledby="details-heading">
            <h2 className={styles.sectionTitle} id="details-heading">Wedding details</h2>
            <dl className={styles.details}>
              <div>
                <dt><span className={styles.iconTile}><DetailIcon icon="calendar" /></span>Wedding date</dt>
                <dd><time dateTime={wedding.primaryDate}>{date}</time></dd>
              </div>
              <div>
                <dt><span className={styles.iconTile}><DetailIcon icon="clock" /></span>Time zone</dt>
                <dd>{timeZone}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.card} aria-labelledby="admins-heading">
            <h2 className={styles.sectionTitle} id="admins-heading">Administrators</h2>
            <dl className={styles.admins}>
              {slots.map(({ label, role }) => {
                const admin = admins.find((member) => member.role === role);
                const name = role === "bride" ? wedding.brideName : wedding.groomName;
                return (
                  <div key={role}>
                    <dt>{label}</dt>
                    <dd>{admin ? <>{name}{admin.isYou ? " · You" : ""}</> : <span className={styles.openSlot}>Open</span>}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
        </div>

        <section className={styles.card} id="events" aria-labelledby="events-heading">
          <h2 className={styles.sectionTitle} id="events-heading">Events</h2>
          <div className={styles.emptyState}>
            <span className={styles.iconTile}><DetailIcon icon="calendar" /></span>
            <h3>No events added yet</h3>
            <p>Your wedding schedule will appear here as events are added.</p>
          </div>
        </section>
      </main>
    </>
  );
}

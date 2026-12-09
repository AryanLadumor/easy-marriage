import styles from "./auth.module.css";

const events = [
  { name: "Haldi Ceremony", schedule: "Nov 18 · 10:00 AM", status: "Confirmed" },
  { name: "Mehendi", schedule: "Nov 18 · 4:00 PM", status: "Confirmed" },
  { name: "Sangeet Night", schedule: "Nov 19 · 7:30 PM", status: "In progress" },
  { name: "Wedding Ceremony", schedule: "Nov 20 · 11:15 AM", status: "Upcoming" },
] as const;

export function AuthWorkspacePreview() {
  return (
    <aside className={styles.visual} aria-label="Wedding workspace preview">
      <div className={styles.visualContent}>
        <p className={styles.tagline}>Plan beautifully.<br />Celebrate effortlessly.</p>
        <p className={styles.visualIntro}>Every little detail. Every special moment. Together in one place.</p>

        <div className={styles.preview}>
          <div className={styles.previewHeader}>
            <div>
              <p className={styles.eyebrow}>Workspace preview</p>
              <h2>Aarav &amp; Meera</h2>
            </div>
            <span className={styles.sample}>Fictional example</span>
          </div>
          <dl className={styles.metrics}>
            <div><dt>Guest RSVPs</dt><dd>312 of 350</dd></div>
            <div><dt>Vendors</dt><dd>14 confirmed</dd></div>
            <div><dt>Wedding site</dt><dd>Published</dd></div>
          </dl>
          <h3 className={styles.eyebrow}>Ceremony timeline</h3>
          <ul className={styles.timeline}>
            {events.map(({ name, schedule, status }) => (
              <li key={name}>
                <span><strong>{name}</strong><small>{schedule}</small></span>
                <span className={styles.eventStatus} data-status={status}>{status}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}

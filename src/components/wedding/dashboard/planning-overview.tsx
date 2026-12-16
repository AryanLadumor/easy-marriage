import { useRouter } from "next/navigation";
import { eventHours, type EventSummary } from "@/modules/events/event";
import { Icon } from "@/components/home/icon";
import { sample } from "./sample";
import styles from "./dashboard.module.css";

const { attending, pending, declined } = sample.rsvp;
const replies = attending + declined;
const invitations = replies + pending;
const percent = (count: number, total: number) => Math.round(count / total * 100);
const completion = percent(sample.completed, sample.taskCount);
const rupees = (value: number) => "₹" + value.toLocaleString("en-IN");
const spent = sample.expenses.reduce((sum, [, cost]) => sum + cost, 0);

const metrics = [
  ["Tasks", "check", sample.completed, "Tasks completed", sample.taskCount],
  ["Guests", "users", sample.guests, "Total guests"],
  ["RSVP", "mail", replies, "Invitations answered", invitations],
  ["Expenses", "wallet", rupees(spent), "Recorded expenses"],
  ["Vendors", "store", sample.vendors, "Saved vendors"],
] as const;

function RsvpRing() {
  const segments = [
    ["Attending", attending, "var(--home-wine)", 0],
    ["Awaiting reply", pending, "#e48ca1", attending],
    ["Declined", declined, "#dfd2d6", attending + pending],
  ] as const;
  return (
    <>
      <div className={styles.ring}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {segments.map(([label, value, color, offset]) => (
            <circle key={label} cx="60" cy="60" r="51" fill="none" stroke={color} strokeWidth="14"
              pathLength={invitations} strokeDasharray={`${value - 1} ${invitations - value + 1}`}
              strokeDashoffset={-offset} transform="rotate(-90 60 60)" />
          ))}
        </svg>
        <div><strong>{invitations}</strong>Invitations</div>
      </div>
      <dl className={styles.legend}>
        {segments.map(([label, value, color]) => (
          <div className={styles.row} key={label}>
            <dt><span style={{ background: color }} />{label}</dt><dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function PlanningOverview({ events, timezone, onPreview }: { events: EventSummary | null; timezone: string; onPreview: (feature: string) => void }) {
  const router = useRouter();
  const openEvents = () => router.push("/wedding/events");
  return (
    <section aria-labelledby="planning">
      <div className={styles.row}>
        <h2 id="planning">Planning overview</h2>
        <span className={styles.sample}>Sample data except events</span>
      </div>
      <div className={styles.metrics}>
        <button onClick={openEvents}>
          <span className={styles.row}>Events<Icon name="calendar" /></span>
          <strong>{events?.count ?? "—"}</strong>
          <span>{events ? "Wedding events" : "Events unavailable"}</span>
        </button>
        {metrics.map(([label, icon, value, caption, total]) => (
          <button key={label} onClick={() => onPreview(label)}>
            <span className={styles.row}>{label}<Icon name={icon} /></span>
            <strong>{value}{total && <small> / {total}</small>}</strong>
            <span>{caption}</span>
          </button>
        ))}
      </div>
      <div className={styles.panels}>
        <section id="events" className={styles.events}>
          <div className={styles.row}>
            <h3>Upcoming events</h3>
            <button onClick={openEvents}>View all <Icon name="arrow" /></button>
          </div>
          {!events ? <p>Events unavailable. Open the schedule to retry.</p> :
            !events.upcoming.length && <p>No upcoming celebrations scheduled.</p>}
          {events?.upcoming.map(event => {
            const date = new Date(event.startsAt);
            return (
              <button className={styles.event} key={event.id} data-type={event.type}
                onClick={() => router.push("/wedding/events?event=" + event.id)}>
                <span>{date.toLocaleString("en-GB", { month: "short", timeZone: timezone })}
                  <b>{date.toLocaleString("en-GB", { day: "numeric", timeZone: timezone })}</b>
                </span>
                <span>{event.name}<small>{eventHours(event, timezone)}{event.venueName && " · " + event.venueName}</small></span>
                <Icon name="chevron" />
              </button>
            );
          })}
        </section>
        <section>
          <div className={styles.row}>
            <h3>RSVP overview</h3>
            <button aria-label="View RSVP" onClick={() => onPreview("RSVP")}><Icon name="arrow" /></button>
          </div>
          <RsvpRing />
        </section>
        <section>
          <div className={styles.row}>
            <h3>Upcoming tasks</h3>
            <button onClick={() => onPreview("Tasks")}>View all <Icon name="arrow" /></button>
          </div>
          <p className={styles.row}>{sample.completed} of {sample.taskCount} completed <b>{completion}%</b></p>
          <div className={styles.bar}><span style={{ width: completion + "%" }} /></div>
          {sample.tasks.map(([task, due, owner]) => (
            <button className={styles.task} key={task} onClick={() => onPreview("Tasks")}>
              <span>{task}<small>{due} · {owner}</small></span><span className={styles.avatar}>{owner[0]}</span>
            </button>
          ))}
        </section>
        <section>
          <div className={styles.row}>
            <h3>Expense summary</h3>
            <button aria-label="View expenses" onClick={() => onPreview("Expenses")}><Icon name="arrow" /></button>
          </div>
          <strong className={styles.total}>{rupees(spent)}</strong>
          {sample.expenses.map(([category, cost]) => (
            <div key={category} className={styles.expense}>
              <p className={styles.row}>{category}<b>{rupees(cost)}</b></p>
              <div className={styles.bar}><span style={{ width: percent(cost, spent) + "%" }} /></div>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}

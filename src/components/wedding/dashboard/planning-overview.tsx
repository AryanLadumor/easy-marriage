import { formatGuestCount, type GuestSummary } from "@/modules/guests/guest";
import { due, eventLabel, initials, owner, priorities, type DashboardTasks } from "@/modules/tasks/task";
import { useRouter } from "next/navigation";
import { eventHours, type EventSummary } from "@/modules/events/event";
import { Icon } from "@/components/home/icon";
import { sample } from "./sample";
import styles from "./dashboard.module.css";

const { attending, pending, declined } = sample.rsvp;
const replies = attending + declined;
const invitations = replies + pending;
const percent = (count: number, total: number) => Math.round(count / total * 100);
const rupees = (value: number) => "₹" + value.toLocaleString("en-IN");
const spent = sample.expenses.reduce((sum, [, cost]) => sum + cost, 0);

const metrics = [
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

export function PlanningOverview({ guests, tasks, events, timezone, onPreview }: { guests: GuestSummary | null; tasks: DashboardTasks | null; events: EventSummary | null; timezone: string; onPreview: (feature: string) => void }) {
  const router = useRouter();
  const completion = tasks?.total ? percent(tasks.completed, tasks.total) : 0;
  const openTasks = () => router.push("/wedding/tasks");
  const openEvents = () => router.push("/wedding/events");
  return (
    <section aria-labelledby="planning">
      <div className={styles.row}>
        <h2 id="planning">Planning overview</h2>
        <span className={styles.sample}>RSVP, expenses and vendors show sample data</span>
      </div>
      <div className={styles.metrics}>
        <button onClick={openEvents}>
          <span className={styles.row}>Events<Icon name="calendar" /></span>
          <strong>{events?.count ?? "—"}</strong>
          <span>{events ? "Wedding events" : "Events unavailable"}</span>
        </button>
        <button onClick={openTasks}>
          <span className={styles.row}>Tasks<Icon name="check" /></span>
          <strong>{tasks ? <>{tasks.completed}<small> / {tasks.total}</small></> : "—"}</strong>
          <span>{tasks ? "Tasks completed" : "Tasks unavailable"}</span>
        </button>
        <button onClick={() => router.push("/wedding/guests")}>
          <span className={styles.row}>Guest groups<Icon name="users" /></span>
          <strong>{guests ? formatGuestCount(guests.groups) : "—"}</strong>
          <span>{guests ? "Maximum invited guests · " + formatGuestCount(guests.capacity) : "Guest list unavailable"}</span>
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
            <button onClick={openTasks}>View all <Icon name="arrow" /></button>
          </div>
          {!tasks ? <p>Tasks unavailable. Open the task list to retry.</p> : <>
            <p className={styles.row}>{tasks.completed} of {tasks.total} completed <b>{completion}%</b></p>
            <div className={styles.bar}><span style={{ width: completion + "%" }} /></div>
            {!tasks.upcoming.length && <p>No open tasks with a due date.</p>}
            {tasks.upcoming.map(task => {
              const deadline = due(task, timezone, tasks.today);
              return (
                <button className={styles.task} key={task.id} onClick={() => router.push("/wedding/tasks?task=" + task.id)}>
                  <span>{task.title}
                    <small>{eventLabel(task)} · {priorities[task.priority]} priority</small>
                    <small>{owner(task)} · {deadline.overdue && "Overdue · "}{deadline.label}</small>
                  </span>
                  <span className={styles.avatar}>{initials(task)}</span>
                </button>
              );
            })}
          </>}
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

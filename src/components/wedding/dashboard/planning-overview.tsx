import { responded, type RsvpSummary } from "@/modules/invitations/invitation";
import { RsvpChart } from "../invitations/rsvp-chart";
import { formatGuestCount, type GuestSummary } from "@/modules/guests/guest";
import { due, eventLabel, initials, owner, priorities, type DashboardTasks } from "@/modules/tasks/task";
import { useRouter } from "next/navigation";
import { eventHours, type EventSummary } from "@/modules/events/event";
import { Icon } from "@/components/home/icon";
import { sample } from "./sample";
import styles from "./dashboard.module.css";

const percent = (count: number, total: number) => Math.round(count / total * 100);
const rupees = (value: number) => "₹" + value.toLocaleString("en-IN");
const spent = sample.expenses.reduce((sum, [, cost]) => sum + cost, 0);

const metrics = [
  ["Expenses", "wallet", rupees(spent), "Recorded expenses"],
  ["Vendors", "store", sample.vendors, "Saved vendors"],
] as const;

export function PlanningOverview({ rsvp, guests, tasks, events, timezone, onPreview }: { rsvp: RsvpSummary | null; guests: GuestSummary | null; tasks: DashboardTasks | null; events: EventSummary | null; timezone: string; onPreview: (feature: string) => void }) {
  const router = useRouter();
  const completion = tasks?.total ? percent(tasks.completed, tasks.total) : 0;
  const openTasks = () => router.push("/wedding/tasks");
  const openEvents = () => router.push("/wedding/events");
  return (
    <section aria-labelledby="planning">
      <div className={styles.row}>
        <h2 id="planning">Planning overview</h2>
        <span className={styles.sample}>Expenses and vendors show sample data</span>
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
        <button onClick={() => router.push("/wedding/rsvp")}>
          <span className={styles.row}>RSVP<Icon name="mail" /></span>
          <strong>{rsvp ? <>{formatGuestCount(responded(rsvp))}<small> / {formatGuestCount(rsvp.totalGuests)}</small></> : "—"}</strong>
          <span>{rsvp ? formatGuestCount(rsvp.totalPeopleAttending) + " people attending" : "RSVP unavailable"}</span>
        </button>
        {metrics.map(([label, icon, value, caption]) => (
          <button key={label} onClick={() => onPreview(label)}>
            <span className={styles.row}>{label}<Icon name={icon} /></span>
            <strong>{value}</strong>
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
            <button aria-label="View RSVP" onClick={() => router.push("/wedding/rsvp")}><Icon name="arrow" /></button>
          </div>
          {rsvp ? <RsvpChart summary={rsvp} /> : <p>RSVP counts unavailable.</p>}
          {guests && <div className={styles.row}><p>{formatGuestCount(guests.invitationsSent)} of {formatGuestCount(guests.groups)} invitations emailed</p><button onClick={() => router.push("/wedding/invitations")}>Invitations <Icon name="arrow" /></button></div>}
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

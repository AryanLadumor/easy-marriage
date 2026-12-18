import { Icon } from "@/components/home/icon";
import { formatGuestCount, rsvpLabels, type Guest } from "@/modules/guests/guest";
import ui from "../events/events.module.css";
import styles from "./guests.module.css";

export type GuestPanel = { mode: "create" | "filters"; guest?: undefined } | { mode: "view" | "edit" | "delete"; guest: Guest };

export function GuestIdentity({ guest }: { guest: Guest }) {
  const initials = guest.name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase();
  return <span className={styles.initials} aria-hidden="true">{initials}</span>;
}

export function RsvpBadge({ guest }: { guest: Guest }) {
  const icon = { PENDING: "◷", ATTENDING: "✓", NOT_ATTENDING: "×" }[guest.rsvpStatus];
  return <span className={styles.rsvp} data-status={guest.rsvpStatus}>
    <span aria-hidden="true">{icon}</span> {rsvpLabels[guest.rsvpStatus]}
  </span>;
}

export function GuestCard({ guest, open, busy }: { guest: Guest; open: (panel: GuestPanel) => void; busy: boolean }) {
  const events = guest.invitedEvents.slice(0, 3);
  const extra = guest.invitedEvents.length - events.length;
  return (
    <article className={styles.card}>
      <GuestIdentity guest={guest} />
      <div className={styles.name}><h3>{guest.name}</h3>
        <div className={styles.contact}>
          {guest.email && <span><Icon name="mail" />{guest.email}</span>}
          {guest.phone && <span><span aria-hidden="true">☎</span>{guest.phone}</span>}
          <span><Icon name="users" />Up to {formatGuestCount(guest.maxGuests)} {guest.maxGuests === 1 ? "guest" : "guests"}</span>
        </div>
        <div className={styles.chips}>
          {events.map(event => <span key={event.id} data-kind={event.type}>{event.name}{event.archivedAt && " · Archived"}</span>)}
          {extra > 0 && <span aria-label={extra + " more events"}>+{extra}</span>}
          {!events.length && <small>{guest.invitedEventIds.length ? "Invited events unavailable" : "No events selected"}</small>}
        </div>
      </div>
      <div className={styles.cardActions}>
        <RsvpBadge guest={guest} />
        <button disabled={busy} className={ui.secondary} onClick={() => open({ mode: "view", guest })}>Details</button>
      </div>
      <details className={ui.actions}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
        onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); } }}>
        <summary aria-label={"Actions for " + guest.name}>•••</summary>
        <div>{(["edit", "delete"] as const).map(mode => (
          <button key={mode} disabled={busy} onMouseDown={event => event.preventDefault()} onClick={event => {
            event.currentTarget.closest("details")!.open = false;
            open({ mode, guest });
          }}>{mode === "edit" ? "Edit guest" : "Delete guest"}</button>
        ))}</div>
      </details>
    </article>
  );
}

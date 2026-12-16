import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/home/icon";
import { displayDate, eventHours, eventTypes, type EventFields, type WeddingEvent } from "@/modules/events/event";
import { Mark, Sprig } from "./art";
import { EventForm } from "./event-form";
import styles from "./events.module.css";

export type Panel = { mode: "create"; event?: undefined } | { mode: "view" | "edit" | "archive"; event: WeddingEvent };
type Props = {
  panel: Panel;
  open: (panel: Panel) => void;
  close: (message?: string) => void;
  zone: string;
  zoneLabel: string;
  weddingId: string;
};

function Details({ event, zone, zoneLabel }: { event: WeddingEvent; zone: string; zoneLabel: string }) {
  const rows = [
    ["Date", displayDate(event.startsAt, zone), <Icon key="date" name="calendar" />],
    ["Time", eventHours(event, zone), <Mark key="time" name="clock" />],
    ["Time zone", zoneLabel, <Icon key="zone" name="globe" />],
    ["Venue", event.venueName, <Mark key="venue" name="pin" />],
    ["Address", event.address, <Mark key="address" name="pin" />],
    ["Dress code", event.dressCode, <Mark key="dress" name="dress" />],
    ["Description", event.description, <Mark key="description" name="note" />],
  ] as const;
  return <>
    <div className={styles.banner} data-kind={event.type}>
      <div>{event.type && <span>{eventTypes[event.type]}</span>}<h3>{event.name}</h3></div><Sprig />
    </div>
    <dl className={styles.details}>
      {rows.map(([label, value, icon]) => value && (
        <div key={label}><dt>{icon}{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  </>;
}

export function EventPanel({ panel, close, open, zone, zoneLabel, weddingId }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string }>();
  const { mode, event } = panel;
  const archive = mode === "archive";
  const title = mode === "view" ? "Event details" : archive ? "Archive event" : event ? "Edit event" : "Create event";

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  async function save(fields?: EventFields) {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch("/api/events" + (event ? "/" + event.id : ""), {
        method: archive ? "DELETE" : event ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-Wedding": weddingId + "/" + zone,
          ...(event && { "If-Match": '"' + event.updatedAt + '"' }),
        },
        body: fields && JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? { message: "Couldn’t save. Please try again." });
        return;
      }
      close(archive ? "Event archived" : event ? "Event updated" : "Event created");
    } catch {
      setError({ message: "Couldn’t confirm the change. Check your connection and schedule before retrying." });
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} className={archive ? styles.confirm : styles.drawer} aria-labelledby="panel-title"
      onCancel={e => { e.preventDefault(); if (!pending) close(); }}>
      <header>
        <div><span className={styles.kicker}>Wedding events</span>
          <h2 id="panel-title">{archive ? "Archive " + event.name + "?" : title}</h2>
          {mode === "create" && <p>Add a celebration to your wedding schedule.</p>}
        </div>
        <button disabled={pending} aria-label="Close" onClick={() => close()}>×</button>
      </header>
      <div className={styles.body}>
        {archive ? <p>This event will leave the schedule and won’t be available for new invitations. Existing records will be kept.</p>
          : mode === "view" ? <Details event={event} zone={zone} zoneLabel={zoneLabel} />
          : <EventForm event={event} zone={zone} zoneLabel={zoneLabel} save={save} pending={pending} />}
      </div>
      {error && <div role="alert" className={styles.error}>{error.message}
        {["CONFLICT", "EVENT_NOT_FOUND", "WORKSPACE_CHANGED"].includes(error.code ?? "") &&
          <button onClick={() => window.location.reload()}>Reload schedule</button>}
      </div>}
      <footer>
        {mode === "view" ? <>
          <button className={styles.archive} onClick={() => open({ mode: "archive", event })}>Archive event</button>
          <button className={styles.primary} onClick={() => open({ mode: "edit", event })}>Edit event</button>
        </> : <>
          <button className={styles.secondary} disabled={pending} onClick={() => close()}>Cancel</button>
          {archive ? <button className={styles.primary} disabled={pending} onClick={() => save()}>
            {pending ? "Archiving…" : title}
          </button> : <button className={styles.primary} form="event-form" disabled={pending}>
            {pending ? "Saving…" : event ? "Save changes" : title}
          </button>}
        </>}
      </footer>
    </dialog>
  );
}

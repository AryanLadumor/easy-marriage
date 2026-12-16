"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/home/icon";
import { displayDate, eventHours, localParts, type WeddingEvent } from "@/modules/events/event";
import { EventPanel, type Panel } from "./event-panel";
import { Mark, Sprig, Tile } from "./art";
import styles from "./events.module.css";

type Props = {
  weddingId: string;
  events: WeddingEvent[] | null;
  initialId?: string;
  zone: string;
  zoneLabel: string;
  bride: string;
  groom: string;
  city?: string;
  date: string;
};

function Actions({ event, open }: { event: WeddingEvent; open: (panel: Panel) => void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details className={styles.actions} ref={menu}
      onToggle={e => { if (e.currentTarget.open) e.currentTarget.querySelector("summary")?.focus(); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
      onKeyDown={e => { if (e.key === "Escape") { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
      <summary aria-label={"Actions for " + event.name}>•••</summary>
      <div>{(["view", "edit", "archive"] as const).map(mode =>
        <button key={mode} onMouseDown={e => e.preventDefault()} onClick={() => {
          if (menu.current) menu.current.open = false;
          open({ mode, event });
        }}>{mode === "view" ? "View details" : mode === "edit" ? "Edit event" : "Archive event"}</button>
      )}</div>
    </details>
  );
}

export function Schedule({ weddingId, events, initialId, zone, zoneLabel, bride, groom, city, date }: Props) {
  const router = useRouter();
  const [refreshing, transition] = useTransition();
  const initial = events?.find(item => item.id === initialId);
  const [panel, setPanel] = useState<Panel | null>(initial ? { mode: "view", event: initial } : null);
  const [notice, setNotice] = useState(initialId && !initial && events ? "This event is unavailable." : "");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  function close(message?: string) {
    setPanel(null);
    if (initialId) window.history.replaceState(null, "", "/wedding/events");
    if (message) {
      setNotice(message);
      transition(() => router.refresh());
    }
  }

  const groups = new Map<string, WeddingEvent[]>();
  const venues = new Set<string>();
  for (const event of events ?? []) {
    const day = localParts(event.startsAt, zone).day;
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(event);
    if (event.venueName) venues.add(event.venueName.toLowerCase().replace(/\s+/g, " "));
  }
  const create = () => setPanel({ mode: "create" });

  return (
    <section className={styles.schedule} aria-busy={refreshing}>
      <div className={styles.intro}>
        <div>
          <span className={styles.kicker}>Wedding planning</span>
          <h1>Wedding Events</h1>
          <p>Every celebration, beautifully organised.</p>
          <p>{bride} <em>&amp;</em> {groom} · {date}{city && " · " + city}</p>
        </div>
        <Sprig />
        {!!events?.length && <button className={styles.primary} onClick={create}><Mark name="CUSTOM" />Create event</button>}
      </div>
      {!events ? (
        <div className={styles.empty} role="alert">
          <h2>We couldn’t load the schedule</h2>
          <button className={styles.primary} onClick={() => window.location.reload()}>Try again</button>
        </div>
      ) : events.length === 0 ? (
        <div className={styles.empty}>
          <Image src="/event-stationery.webp" width={360} height={270} alt="" />
          <h2>Every celebration starts with a plan.</h2>
          <p>From Mehendi to the reception, keep every celebration in one place.</p>
          <button className={styles.primary} onClick={create}><Mark name="CUSTOM" />Create your first event</button>
          <small>You can add more events and edit their details anytime.</small>
        </div>
      ) : (
        <>
          <div className={styles.stats}>
            <span><Icon name="calendar" />{events.length} Event{events.length !== 1 && "s"}</span>
            <span><Icon name="calendar" />{groups.size} <span>Celebration </span>Day{groups.size !== 1 && "s"}</span>
            <span><Mark name="pin" />{venues.size} Venue{venues.size !== 1 && "s"}</span>
            <small>All times in {zoneLabel}</small>
          </div>
          <div className={styles.timeline}>
            {Array.from(groups, ([day, items]) => (
              <section key={day}>
                <h2>{displayDate(items[0].startsAt, zone)}</h2>
                {items.map(event => (
                  <article className={styles.card} key={event.id} data-kind={event.type}
                    data-past={Date.parse(event.endsAt ?? event.startsAt) < now}>
                    <button className={styles.view} onClick={() => setPanel({ mode: "view", event })}>
                      <Tile type={event.type} />
                      <span className={styles.info}>
                        <strong>{event.name}</strong>
                        <span className={styles.meta}>
                          <span><Mark name="clock" />{eventHours(event, zone)}</span>
                          {event.venueName && <span><Mark name="pin" />{event.venueName}</span>}
                        </span>
                        {event.dressCode && <span className={styles.pill}>Dress code · {event.dressCode}</span>}
                      </span>
                      <span className={styles.more}>View details <Icon name="chevron" /></span>
                    </button>
                    <Actions event={event} open={setPanel} />
                  </article>
                ))}
              </section>
            ))}
          </div>
          <small className={styles.zone}>All times in {zoneLabel}</small>
        </>
      )}
      {panel && <EventPanel key={panel.mode} panel={panel} open={setPanel} close={close}
        zone={zone} zoneLabel={zoneLabel} weddingId={weddingId} />}
      <div role="status">{notice && <div className={styles.toast}>{notice}</div>}</div>
    </section>
  );
}

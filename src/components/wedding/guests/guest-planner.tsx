"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/home/icon";
import { displayDate, eventHours } from "@/modules/events/event";
import { formatGuestCount, rsvpLabels, type Guest, type GuestEvent, type GuestFields, type GuestList, type GuestSummary } from "@/modules/guests/guest";
import { Mark, Sprig, Tile } from "../events/art";
import ui from "../events/events.module.css";
import { GuestCard, GuestIdentity, RsvpBadge, type GuestPanel } from "./guest-card";
import { GuestForm } from "./guest-form";
import styles from "./guests.module.css";

function Filters({ events, query }: { events: GuestEvent[]; query: URLSearchParams }) {
  return <>
    <label>Invited event<select name="eventId" defaultValue={query.get("eventId") ?? ""}>
      <option value="">All events</option>
      {events.map(event => <option key={event.id} value={event.id}>{event.name}{event.archivedAt && " (archived)"}</option>)}
    </select></label>
    <label>RSVP status<select name="rsvpStatus" defaultValue={query.get("rsvpStatus") ?? ""}>
      <option value="">All statuses</option>
      {Object.entries(rsvpLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
  </>;
}

function Details({ guest, zone }: { guest: Guest; zone: string }) {
  const unavailable = guest.invitedEventIds.length - guest.invitedEvents.length;
  return <>
    <div className={styles.identity}><GuestIdentity guest={guest} /><div><h3>{guest.name}</h3><RsvpBadge guest={guest} /></div></div>
    <dl className={styles.details}>
      <div><dt>Email</dt><dd>{guest.email || "No email added"}</dd></div>
      <div><dt>Phone</dt><dd>{guest.phone || "No phone added"}</dd></div>
      <div><dt>Maximum guests allowed</dt><dd>{formatGuestCount(guest.maxGuests)} including the primary guest</dd></div>
      <div><dt>Attending</dt><dd>{guest.attendingCount === null ? "Awaiting response" : formatGuestCount(guest.attendingCount)}</dd></div>
    </dl>
    <h3>Invited events</h3>
    {!guest.invitedEventIds.length && <p>No events selected.</p>}
    {guest.invitedEvents.map(event => <div className={styles.eventDetails} key={event.id}>
      <Tile type={event.type} /><div><strong>{event.name}{event.archivedAt && " · Archived"}</strong>
        <small>{displayDate(event.startsAt, zone)} · {eventHours(event, zone)}</small>
        {event.venueName && <small>{event.venueName}</small>}
      </div>
    </div>)}
    {unavailable > 0 && <p>{unavailable} unavailable {unavailable === 1 ? "event" : "events"}</p>}
    {guest.notes && <div className={styles.notes}><h3>Private notes</h3><p>{guest.notes}</p></div>}
  </>;
}

type Props = {
  weddingId: string; zone: string; bride: string; groom: string; date: string; city?: string;
  events: GuestEvent[]; summary: GuestSummary; list: GuestList; filters: string;
};

export function GuestPlanner({ weddingId, zone, bride, groom, date, city, events, summary, list, filters }: Props) {
  const router = useRouter();
  const [refreshing, transition] = useTransition();
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<GuestPanel | null>(null);
  const [error, setError] = useState<{ message: string; reload?: boolean }>();
  const [notice, setNotice] = useState("");
  const busy = saving || refreshing;
  const query = new URLSearchParams(filters);
  const guest = panel?.guest;
  const mode = panel?.mode;
  const { page, totalPages, total, limit } = list.pagination;

  useEffect(() => {
    const element = dialog.current;
    if (!mode || !element) return;
    element.showModal();
    return () => element.close();
  }, [mode]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  function open(next: GuestPanel | null) {
    setError(undefined);
    setPanel(next);
  }

  function navigate(next: URLSearchParams) {
    open(null);
    transition(() => router.replace("/wedding/guests" + (next.size ? "?" + next : ""), { scroll: false }));
  }

  function apply(event: FormEvent<HTMLFormElement>, mobile = false) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams(mobile ? filters : "");
    next.delete("page");
    for (const [key, value] of form) {
      if (String(value).trim()) next.set(key, String(value).trim());
      else next.delete(key);
    }
    navigate(next);
  }

  function paginate(next: number) {
    query.set("page", String(next));
    navigate(query);
    window.scrollTo(0, 0);
  }

  async function write(fields?: GuestFields) {
    if (busy || writing.current) return;
    writing.current = true;
    setSaving(true);
    setError(undefined);
    setNotice("");
    try {
      const response = await fetch("/api/guests" + (guest ? "/" + guest.id : ""), {
        method: !fields ? "DELETE" : guest ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-Wedding": weddingId + "/" + zone,
          ...(guest && { "If-Match": JSON.stringify(guest.updatedAt) }),
        },
        body: fields && JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok) {
        setError({ message: result.error?.message ?? "Unable to save. Please try again.",
          reload: ["CONFLICT", "WORKSPACE_CHANGED", "NOT_FOUND"].includes(result.error?.code) });
        return;
      }
      open(null);
      setNotice(!fields ? "Guest deleted" : guest ? "Guest updated" : "Guest added");
      if (!guest && filters) navigate(new URLSearchParams());
      else transition(() => router.refresh());
    } catch {
      setError({ message: "Couldn’t confirm the change. Reload the guest list before retrying.", reload: true });
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  const titles = { view: "Guest details", edit: "Edit guest", create: "Add guest", delete: "Delete guest?", filters: "Filters" };
  const clear = () => navigate(new URLSearchParams());
  const create = () => open({ mode: "create" });

  return (
    <section className={ui.schedule + " " + styles.planner} aria-busy={busy}>
      <div className={ui.intro}>
        <div><span className={ui.kicker}>Guest management</span><h1>Guest List</h1>
          <p>Everyone you want by your side.</p>
          <p>{bride} <em>&amp;</em> {groom} · {date}{city && " · " + city}</p>
        </div>
        <Sprig />
        {summary.groups > 0 && <button className={ui.primary} onClick={create} disabled={busy}><Mark name="CUSTOM" />Add guest</button>}
      </div>
      {!summary.groups ? <div className={ui.empty}>
        <Image src="/guest-stationery.webp" width={360} height={269} loading="eager" alt="" />
        <h2>Who will celebrate with you?</h2>
        <p>Add your first guest group and choose which celebrations to invite them to.</p>
        <button className={ui.primary} onClick={create} disabled={busy}><Mark name="CUSTOM" />Add your first guest</button>
      </div> : <>
        <div className={styles.stats}>
          <div><span><Icon name="users" /></span><div><b>{formatGuestCount(summary.groups)}</b><small>Guest groups</small></div></div>
          <div><span><Icon name="heart" /></span><div><b>{formatGuestCount(summary.capacity)}</b><small>Maximum invited guests</small></div></div>
        </div>
        <form key={filters} className={styles.toolbar} onSubmit={event => apply(event)} role="search">
          <label className={styles.search}>Search guests
            <input name="search" type="search" maxLength={120} placeholder="Name, email or phone" defaultValue={query.get("search") ?? ""} />
          </label>
          <div className={styles.desktopFilters}><Filters events={events} query={query} /></div>
          <button className={ui.secondary} disabled={busy}>Search</button>
          <button className={styles.filterButton} type="button" disabled={busy} onClick={() => open({ mode: "filters" })}>Filters</button>
        </form>
        <div className={styles.results}>
          <p>{total ? "Showing " + formatGuestCount((page - 1) * limit + 1) + "–" +
            formatGuestCount((page - 1) * limit + list.data.length) + " of " + formatGuestCount(total) + " guest groups" : "No matching guest groups"}</p>
          {query.size > 0 && <button onClick={clear} disabled={busy}>Clear filters</button>}
        </div>
        {!list.data.length && <div className={ui.empty}><h2>No guests match your search</h2><p>Try a different name or clear your filters.</p></div>}
        {list.data.map(item => <GuestCard key={item.id} guest={item} open={open} busy={busy} />)}
        {totalPages > 1 && <nav className={styles.pages} aria-label="Guest list pages">
          <button disabled={page <= 1 || busy} onClick={() => paginate(page - 1)}>Previous</button>
          <span>Page {formatGuestCount(page)} of {formatGuestCount(totalPages)}</span>
          <button disabled={page >= totalPages || busy} onClick={() => paginate(page + 1)}>Next</button>
        </nav>}
      </>}
      {panel && <dialog key={panel.mode} ref={dialog} className={panel.mode === "delete" ? ui.confirm : panel.mode === "filters" ? styles.sheet : ui.drawer}
        aria-labelledby="guest-dialog-title" onCancel={event => { event.preventDefault(); if (!busy) open(null); }}>
        <header>
          <div><span className={ui.kicker}>Guest list</span><h2 id="guest-dialog-title">{titles[panel.mode]}</h2></div>
          <button disabled={busy} aria-label="Close" onClick={() => open(null)}>×</button>
        </header>
        <div className={ui.body}>
          {panel.mode === "filters" ? <form className={styles.mobileFilters} id="guest-filters" onSubmit={event => apply(event, true)}>
            <Filters events={events} query={query} />
          </form> : panel.mode === "view" ? <Details guest={panel.guest} zone={zone} />
            : panel.mode === "delete" ? <p><strong>{panel.guest.name}</strong> will be permanently removed from your guest list. This cannot be undone.</p>
              : <GuestForm guest={guest} events={events} zone={zone} busy={busy} save={write} />}
          {error && <div className={ui.error} role="alert">{error.message}
            {error.reload && <button onClick={() => { open(null); transition(() => router.refresh()); }}>Reload guests</button>}
          </div>}
        </div>
        <footer>
          {panel.mode === "view" ? <>
            <button className={styles.error} onClick={() => open({ mode: "delete", guest: panel.guest })}>Delete guest</button>
            <button className={ui.primary} onClick={() => open({ mode: "edit", guest: panel.guest })}>Edit guest</button>
          </> : panel.mode === "filters" ? <>
            <button onClick={() => { query.delete("eventId"); query.delete("rsvpStatus"); query.delete("page"); navigate(query); }}>Clear filters</button>
            <button className={ui.primary} form="guest-filters">Apply filters</button>
          </> : <>
            <button className={ui.secondary} onClick={() => open(null)} disabled={busy}>Cancel</button>
            {panel.mode === "delete" ? <button className={ui.primary + " " + styles.danger} disabled={busy}
              onClick={() => write()}>{busy ? "Deleting…" : "Delete guest"}</button>
              : <button className={ui.primary} form="guest-form" disabled={busy}>{busy ? "Saving…" : guest ? "Save changes" : "Add guest"}</button>}
          </>}
        </footer>
      </dialog>}
      <div role="status">{notice && <div className={ui.toast}>{notice}</div>}</div>
    </section>
  );
}

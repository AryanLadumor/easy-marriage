"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { eventHours, displayDate } from "@/modules/events/event";
import { formatGuestCount } from "@/modules/guests/guest";
import type { PublicInvitation, RsvpAnswer } from "@/modules/invitations/invitation";
import { Tile } from "@/components/wedding/events/art";
import styles from "./public-invitation.module.css";

export function UnavailableInvitation({ temporary = false }: { temporary?: boolean }) {
  return <main className={styles.page}><section className={styles.unavailable}>
    <span className={styles.flourish} aria-hidden="true">✧</span>
    <h1>{temporary ? "We couldn’t load your invitation" : "This invitation link is no longer available"}</h1>
    <p>{temporary ? "Please try again shortly." : "Please contact the organiser for help with your invitation."}</p>
    {temporary && <button className={styles.primary} onClick={() => window.location.reload()}>Try again</button>}
    <small>EasyMarriage</small>
  </section></main>;
}

type Draft = { status: RsvpAnswer["status"] | null; attendingCount: number };
function draftFrom(invitation: PublicInvitation): Draft {
  const { rsvpStatus, attendingCount } = invitation.guest;
  return { status: rsvpStatus === "PENDING" ? null : rsvpStatus, attendingCount: attendingCount && attendingCount > 0 ? attendingCount : 1 };
}

export function InvitationPage({ token, initial, revision }: { token: string; initial: PublicInvitation; revision: string }) {
  const endpoint = "/api/public/invitations/" + token;
  const [invitation, setInvitation] = useState(initial);
  const [version, setVersion] = useState(revision);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(initial));
  const [editing, setEditing] = useState(initial.guest.rsvpStatus === "PENDING");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const writing = useRef(false);
  const requestNumber = useRef(0);
  const dirty = useRef(false);
  const currentVersion = useRef(revision);
  const { guest, wedding, events } = invitation;
  const couple = wedding.brideName + " & " + wedding.groomName;
  const date = new Date(wedding.weddingDate + "T00:00:00Z").toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      if (writing.current) return;
      const sequence = ++requestNumber.current;
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        if (cancelled || sequence !== requestNumber.current || writing.current) return;
        if (response.status === 404) { setUnavailable(true); return; }
        if (!response.ok) return;
        const { data } = await response.json() as { data: PublicInvitation };
        if (cancelled || sequence !== requestNumber.current || writing.current) return;
        const latestVersion = response.headers.get("etag");
        if (!latestVersion) return;
        const next = JSON.parse(latestVersion) as string;
        const changed = next !== currentVersion.current;
        currentVersion.current = next;
        setVersion(next);
        setInvitation(data);
        setUnavailable(false);
        if (changed && !dirty.current) {
          setDraft(draftFrom(data));
          setEditing(data.guest.rsvpStatus === "PENDING");
        } else if (changed) {
          setError("Your invitation was updated. Review the latest details before confirming.");
        }
      } catch { /* Existing invitation remains visible while offline. */ }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === "easymarriage-rsvp-change") void refresh();
    }
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [endpoint]);

  function updateDraft(next: Draft) {
    dirty.current = true;
    setDraft(next);
    setError("");
  }

  async function reload() {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (response.status === 404) { setUnavailable(true); return; }
      if (!response.ok) throw Error();
      const { data } = await response.json() as { data: PublicInvitation };
      const tag = response.headers.get("etag");
      if (!tag) throw Error();
      const next = JSON.parse(tag) as string;
      setInvitation(data);
      setVersion(next);
      currentVersion.current = next;
    } catch { setError("We couldn’t refresh your invitation. Try again shortly."); }
  }

  async function submit() {
    if (writing.current) return;
    if (!draft.status) { setError("Please select whether you can attend."); return; }
    const count = draft.status === "NOT_ATTENDING" ? 0 : draft.attendingCount;
    if (!Number.isInteger(count) || count < 0 || (draft.status === "ATTENDING" && (count < 1 || count > guest.maxGuests))) {
      setError("Choose a party size within your invitation limit."); return;
    }
    writing.current = true;
    requestNumber.current++;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint + "/rsvp", {
        method: "POST", headers: { "Content-Type": "application/json", "If-Match": JSON.stringify(version) },
        body: JSON.stringify({ status: draft.status, attendingCount: count }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 404) { setUnavailable(true); return; }
        setError(result.error?.message ?? "We couldn’t save your response. Please try again.");
        if (response.status === 409 || result.error?.code === "PARTY_SIZE_CHANGED") await reload();
        return;
      }
      const tag = response.headers.get("etag");
      if (tag) { const next = JSON.parse(tag); currentVersion.current = next; setVersion(next); }
      setInvitation(current => ({ ...current, guest: { ...current.guest, rsvpStatus: result.data.status, attendingCount: result.data.attendingCount } }));
      dirty.current = false;
      setEditing(false);
      try { localStorage.setItem("easymarriage-rsvp-change", String(Date.now())); } catch { /* Optional tab notification. */ }
    } catch {
      setError("We couldn’t confirm your RSVP. Your selection is saved here. Please try again.");
    } finally { writing.current = false; setBusy(false); }
  }

  if (unavailable) return <UnavailableInvitation />;
  const attending = guest.rsvpStatus === "ATTENDING";

  return <main className={styles.page}>
    <header className={styles.header}>
      <a href="#invitation">{couple}</a>
      <nav aria-label="Invitation navigation"><a href="#invitation">Invitation</a><a href="#schedule">Schedule</a></nav>
      <a className={styles.primary} href="#rsvp">RSVP</a>
    </header>
    <section id="invitation" className={styles.hero}>
      <div className={styles.art}><Image src="/invitation-art.webp" alt="" width={900} height={672} priority /></div>
      <div className={styles.welcome}>
        <p className={styles.eyebrow}>Dear {guest.name}</p>
        {wedding.title && <p>{wedding.title}</p>}
        <h1>{wedding.brideName} <em>&amp;</em> {wedding.groomName}</h1>
        <p>Together with our families, we joyfully invite you to celebrate the beginning of our forever.</p>
        <p className={styles.date}>{date}{wedding.location && " · " + wedding.location}</p>
        <a className={styles.heroLink} href="#rsvp">Respond to invitation <span aria-hidden="true">↓</span></a>
      </div>
    </section>
    <section id="schedule" className={styles.schedule}>
      <p className={styles.eyebrow}>The celebrations</p><h2>Celebration Schedule</h2>
      <p className={styles.subtitle}>All times in {wedding.timeZone.replaceAll("_", " ")}</p>
      {events.length ? <div className={styles.events}>
        {events.map((event, index) => <article key={index}>
          <div className={styles.eventTop}><Tile type={event.type} />{event.dressCode && <span>{event.dressCode}</span>}</div>
          <h3>{event.name}</h3>
          <p>{displayDate(event.startsAt, wedding.timeZone)} · {eventHours(event, wedding.timeZone)}</p>
          {(event.venueName || event.address) && <div className={styles.venue}><strong>{event.venueName}</strong>{event.address && <p>{event.address}</p>}</div>}
          {event.description && <p>{event.description}</p>}
        </article>)}
      </div> : <p className={styles.noEvents}>Event details will be shared soon.</p>}
    </section>
    <section id="rsvp" className={styles.rsvp}>
      {editing ? <div className={styles.form}>
        <p className={styles.eyebrow}>Kindly respond</p>
        <h2>Will you be joining us?</h2>
        {guest.rsvpStatus !== "PENDING" && <p>Updating your previous response.</p>}
        <fieldset disabled={busy}>
          <legend className="sr-only">Attendance response</legend>
          <div className={styles.choices}>
            {([["ATTENDING", "Joyfully accepts", "I will attend the celebration"], ["NOT_ATTENDING", "Regretfully declines", "Sending warm wishes from afar"]] as const)
              .map(([value, label, text]) => <label key={value} data-checked={draft.status === value}>
                <input type="radio" name="response" value={value} checked={draft.status === value} onChange={() => updateDraft({ ...draft, status: value })} />
                <strong>{label}</strong><small>{text}</small>
              </label>)}
          </div>
          {draft.status === "ATTENDING" && <div className={styles.party}>
            <label htmlFor="attending-count">Number of guests attending</label>
            {guest.maxGuests === 1 ? <p>1 guest (the invited guest)</p> : guest.maxGuests <= 6 ?
              <div className={styles.numbers} id="attending-count" role="group" aria-label="Party size">
                {Array.from({ length: guest.maxGuests }, (_, i) => i + 1).map(value =>
                  <button key={value} type="button" aria-pressed={draft.attendingCount === value} onClick={() => updateDraft({ ...draft, attendingCount: value })}>{value}</button>)}
              </div> :
              <input id="attending-count" type="number" min={1} max={guest.maxGuests} step={1} value={draft.attendingCount || ""}
                onChange={event => updateDraft({ ...draft, attendingCount: Number(event.target.value) })} />}
            <small>Maximum {formatGuestCount(guest.maxGuests)} guests, including you.</small>
          </div>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.buttons}>
            {guest.rsvpStatus !== "PENDING" && <button type="button" className={styles.secondary} onClick={() => {
              dirty.current = false; setDraft(draftFrom(invitation)); setEditing(false); setError("");
            }}>Cancel</button>}
            <button type="button" className={styles.primary} onClick={submit}>{busy ? "Confirming your RSVP…" : guest.rsvpStatus !== "PENDING" ? "Save updated RSVP" : "Confirm RSVP"}</button>
          </div>
        </fieldset>
      </div> : <div className={styles.confirmation} aria-live="polite">
        <span className={styles.flourish} aria-hidden="true">✧</span>
        <h2>{attending ? "Thank you, " + guest.name + "!" : "Thank you for letting us know, " + guest.name + "."}</h2>
        <p>{attending ? "Your RSVP is confirmed." : "We’ve recorded that you’re unable to attend."}</p>
        {attending && <p className={styles.party}>Attending with {formatGuestCount(guest.attendingCount ?? 0)} {guest.attendingCount === 1 ? "person" : "people"}</p>}
        <button className={styles.secondary} onClick={() => { setDraft(draftFrom(invitation)); setEditing(true); }}>Edit your response</button>
        <p>{attending ? "We cannot wait to celebrate with you." : "You will be missed! Sending our warmest wishes."} — {couple}</p>
      </div>}
    </section>
    <footer className={styles.footer}>Crafted with <strong>EasyMarriage</strong></footer>
  </main>;
}

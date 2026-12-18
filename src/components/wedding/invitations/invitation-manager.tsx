"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/home/icon";
import { formatGuestCount, rsvpLabels, type Guest, type GuestEvent, type GuestList } from "@/modules/guests/guest";
import { responded, responsePercent, type RsvpSummary } from "@/modules/invitations/invitation";
import { GuestIdentity, RsvpBadge } from "../guests/guest-card";
import ui from "../events/events.module.css";
import guests from "../guests/guests.module.css";
import styles from "./invitations.module.css";
import { emailLabels, type EmailState, type EmailSummary } from "@/modules/email/email";
import { EmailDialog, type Couple, type EmailAction } from "./email-dialog";
import { RsvpChart } from "./rsvp-chart";

type Props = { mode: "invitations" | "rsvp"; weddingId: string; zone: string; list: GuestList; events: GuestEvent[]; summary: RsvpSummary; filters: string; email: { states: Record<string, EmailState>; summary: EmailSummary }; batches: { id: string; createdAt: string; total: number }[]; couple: Couple };
type Share = { guest: Guest; url?: string; error?: string; feedback?: string; failedCopy?: boolean };

export function InvitationManager({ mode, weddingId, zone, list, events, summary, filters, email, batches, couple }: Props) {
  const router = useRouter();
  const [busy, transition] = useTransition();
  const [share, setShare] = useState<Share>();
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState<EmailAction>();
  const [feedback, setFeedback] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const query = new URLSearchParams(filters);
  const path = "/wedding/" + mode;
  const isRsvp = mode === "rsvp";
  const { totalGuests, attendingInvitations, pendingInvitations, notAttendingInvitations, totalPeopleAttending } = summary;
  const reply = responded(summary);
  const percent = responsePercent(summary);
  const { page, totalPages, total, limit } = list.pagination;
  const visibleSelected = selected.filter(id => list.data.some(guest => guest.id === id));
  const dialogOpen = !!share || filterOpen;
  const kind = isRsvp ? "RSVP_REMINDER" : "GUEST_INVITATION";
  const activeJobs = Object.values(email.states).some(state => state.status === "PENDING" || state.status === "PROCESSING");
  useEffect(() => { if (!activeJobs) return; const timer = setInterval(() => router.refresh(), 8000); return () => clearInterval(timer); }, [activeJobs, router]);

  useEffect(() => {
    const ref = dialog.current;
    if (!dialogOpen || !ref) return;
    ref.showModal();
    return () => ref.close();
  }, [dialogOpen]);

  useEffect(() => {
    const refresh = () => router.refresh();
    const storage = (event: StorageEvent) => { if (event.key === "easymarriage-rsvp-change") refresh(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", storage); };
  }, [router]);

  function close() {
    requestId.current++;
    setShare(undefined);
    setFilterOpen(false);
  }

  async function fetchLink(guest: Guest, action?: "copy" | "open") {
    const sequence = ++requestId.current;
    const tab = action === "open" ? window.open("about:blank", "_blank") : null;
    if (tab) tab.opener = null;
    setShare({ guest });
    try {
      const response = await fetch("/api/guests/" + guest.id + "/invitation-link", {
        cache: "no-store", headers: { "X-Expected-Wedding": weddingId + "/" + zone },
      });
      const result = await response.json();
      if (sequence !== requestId.current) { tab?.close(); return; }
      if (!response.ok) { tab?.close(); setShare({ guest, error: result.error?.message ?? "Couldn’t load invitation link." }); return; }
      const url = result.data.url as string;
      setShare({ guest, url });
      if (action === "copy") await copy(url, guest, sequence);
      if (tab && !tab.closed) { tab.location.replace(url); close(); }
    } catch {
      tab?.close();
      if (sequence === requestId.current) setShare({ guest, error: "Couldn’t load invitation link. Try again." });
    }
  }

  async function copy(url: string, guest: Guest, sequence = requestId.current) {
    try {
      await navigator.clipboard.writeText(url);
      if (sequence === requestId.current) setShare({ guest, url, feedback: "Invitation link copied to clipboard" });
    } catch {
      if (sequence === requestId.current) {
        setShare({ guest, url, failedCopy: true });
        input.current?.focus();
        input.current?.select();
      }
    }
  }

  function navigate(next: URLSearchParams) {
    close(); setSelected([]);
    transition(() => router.replace(path + (next.size ? "?" + next : ""), { scroll: false }));
  }

  function apply(event: FormEvent<HTMLFormElement>, filterOnly = false) {
    event.preventDefault();
    const next = new URLSearchParams(filterOnly ? filters : "");
    next.delete("page");
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (String(value).trim()) next.set(key, String(value).trim());
      else next.delete(key);
    }
    navigate(next);
  }

  function filterFields() {
    return <>
      <label>RSVP status<select name="rsvpStatus" defaultValue={query.get("rsvpStatus") ?? ""}>
        <option value="">All statuses</option>{Object.entries(rsvpLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Email status<select name="emailStatus" defaultValue={query.get("emailStatus") ?? ""}><option value="">All email statuses</option>{Object.entries(emailLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Invited event<select name="eventId" defaultValue={query.get("eventId") ?? ""}>
        <option value="">All events</option>{events.map(event => <option key={event.id} value={event.id}>{event.name}{event.archivedAt && " (archived)"}</option>)}
      </select></label>
    </>;
  }

  const stats = isRsvp ? [
    ["Total guest groups", totalGuests], ["Attending groups", attendingInvitations], ["Pending groups", pendingInvitations],
    ["Not attending groups", notAttendingInvitations], ["Confirmed attendees", totalPeopleAttending],
  ] as const : [
    ["Total guest groups", totalGuests], ["Invitations sent", email.summary.sent], ["Awaiting email", email.summary.awaiting], ["Failed emails", email.summary.failed],
  ] as const;

  function chips(guest: Guest) {
    const active = guest.invitedEvents.filter(event => !event.archivedAt);
    return <div className={guests.chips}>
      {active.slice(0, 3).map(event => <span data-kind={event.type} key={event.id}>{event.name}</span>)}
      {active.length > 3 && <span aria-label={active.length - 3 + " more events"}>+{active.length - 3}</span>}
      {!active.length && <small>No active invited events</small>}
    </div>;
  }

  return <section className={ui.schedule + " " + guests.planner + " " + styles.manager} aria-busy={busy}>
    <div className={ui.intro}><div><span className={ui.kicker}>Guest management</span>
      <h1>{isRsvp ? "RSVP Overview" : "Wedding Invitations"}</h1>
      <p>{isRsvp ? "Track guest responses and confirmed attendance." : "Share your celebration with the people who matter most."}</p>
    </div>{totalGuests > 0 && <button className={ui.primary} onClick={() => setAction({ scope: { scope: isRsvp ? "ALL_PENDING_RSVP" : "ALL_UNSENT" } })}>{isRsvp ? "Send pending reminders" : "Send all unsent"}</button>}</div>
    {feedback && <p role="status" className={styles.success}>{feedback}</p>}
    {totalGuests === 0 ? <div className={ui.empty}>
      <Icon name="mail" /><h2>{isRsvp ? "No guest responses yet" : "No invitations ready yet"}</h2>
      <p>Add guests to your guest list to share personalised invitations.</p>
      <Link className={ui.primary} href="/wedding/guests">Add guest</Link>
    </div> : <>
      <div className={styles.stats} data-rsvp={isRsvp}>{stats.map(([label, value]) => (
        <div key={label}><span>{label}</span><strong>{formatGuestCount(value)}</strong></div>
      ))}</div>
      {isRsvp && <div className={styles.analytics}>
        <section><h2>RSVP Breakdown</h2><RsvpChart summary={summary} /></section>
        <section><h2>Response Progress</h2><p>{formatGuestCount(reply)} of {formatGuestCount(totalGuests)} guest groups responded</p>
          <progress className={styles.progress} value={percent} max={100} aria-label="Response progress" />
          <strong>{percent}% responded</strong>
          <div className={styles.progressSummary}><span>{formatGuestCount(reply)} responded</span><span>{formatGuestCount(pendingInvitations)} awaiting response</span></div>
        </section>
      </div>}
      <div className={styles.emailTools}>
        <span>{formatGuestCount(email.summary.missingEmail)} guest groups without email</span>
        {batches.length > 0 && <details><summary>Recent email activity</summary><ul>{batches.map(batch => <li key={batch.id}><Link href={"/wedding/email-batches/" + batch.id}>{new Date(batch.createdAt).toLocaleDateString("en-GB", { timeZone: zone })} · {batch.total} emails</Link></li>)}</ul></details>}
      </div>
      <form className={guests.toolbar} key={filters} onSubmit={event => apply(event)} role="search">
        <label className={guests.search}>Search guests<input name="search" type="search" maxLength={120}
          placeholder="Name, email or phone" defaultValue={query.get("search") ?? ""} /></label>
        <div className={guests.desktopFilters}>{filterFields()}</div>
        <button className={ui.secondary} disabled={busy}>Search</button>
        <button className={guests.filterButton} type="button" onClick={() => setFilterOpen(true)}>Filters</button>
      </form>
      <div className={guests.results}><p>{total ? "Showing " + formatGuestCount((page - 1) * limit + 1) + "–" +
        formatGuestCount((page - 1) * limit + list.data.length) + " of " + formatGuestCount(total) + " guest groups" : "No matching guest groups"}</p>
        {query.size > 0 && <button onClick={() => navigate(new URLSearchParams())}>Clear filters</button>}
      </div>
      {!list.data.length && <div className={ui.empty}><h2>No guests match your search</h2><p>Try adjusting your search or filters.</p></div>}
      {!!list.data.length && <div className={styles.selection}>
        <label><input type="checkbox" checked={list.data.every(guest => selected.includes(guest.id))} onChange={event => setSelected(event.target.checked ? list.data.map(guest => guest.id) : [])} /> Select this page</label>
        <span>{visibleSelected.length} selected</span>
        <button className={ui.secondary} disabled={!visibleSelected.length} onClick={() => setAction({ scope: { scope: "SELECTED", guestIds: visibleSelected } })}>{isRsvp ? "Remind selected" : "Email selected"}</button>
      </div>}
      {list.data.map(guest => <article className={guests.card + " " + styles.card} key={guest.id}>
        <input className={styles.selectGuest} aria-label={"Select " + guest.name} type="checkbox" checked={selected.includes(guest.id)} onChange={event => setSelected(current => event.target.checked ? [...current, guest.id] : current.filter(id => id !== guest.id))} />
        <GuestIdentity guest={guest} />
        <div className={guests.name}><h3>{guest.name}</h3>
          <div className={guests.contact}>
            {guest.email && <span><Icon name="mail" />{guest.email}</span>}
            {!isRsvp && guest.phone && <span>☎ {guest.phone}</span>}
            <span><Icon name="users" />{guest.rsvpStatus === "PENDING" ? "Up to " + formatGuestCount(guest.maxGuests) + " guests" :
              formatGuestCount(guest.attendingCount ?? 0) + " of " + formatGuestCount(guest.maxGuests) + " attending"}</span>
          </div>
          {chips(guest)}
          <div className={styles.deliveryMeta}><span className={styles.emailBadge} data-status={email.states[guest.id]?.status ?? "NOT_SENT"}>{emailLabels[email.states[guest.id]?.status ?? "NOT_SENT"]}</span>{!guest.email && <span>No email address</span>}{(isRsvp ? guest.lastReminderSentAt : guest.invitationSentAt) && <span>Last sent {new Date((isRsvp ? guest.lastReminderSentAt : guest.invitationSentAt)!).toLocaleDateString("en-GB", { timeZone: zone })}{isRsvp && " · " + (guest.reminderCount ?? 0) + " reminders"}</span>}{email.states[guest.id]?.batchId && <Link href={"/wedding/email-batches/" + email.states[guest.id].batchId}>View email activity</Link>}</div>
        </div>
        <div className={guests.cardActions}>
          <RsvpBadge guest={guest} />
          <button className={ui.secondary} disabled={!guest.email || (isRsvp && guest.rsvpStatus !== "PENDING") || ["PENDING", "PROCESSING"].includes(email.states[guest.id]?.status ?? "NOT_SENT")} onClick={() => setAction({ guest, scope: { scope: "SELECTED", guestIds: [guest.id] } })}>{isRsvp ? "Send reminder" : guest.invitationSentAt ? "Resend email" : "Send email"}</button>
          {!isRsvp && <button className={ui.secondary} onClick={() => fetchLink(guest)}>Share invitation</button>}
        </div>
        {!isRsvp && <details className={ui.actions} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}>
          <summary aria-label={"Sharing actions for " + guest.name}>•••</summary>
          <div><button onMouseDown={event => event.preventDefault()} onClick={event => { event.currentTarget.closest("details")!.open = false; void fetchLink(guest, "copy"); }}>Copy link</button>
            <button onMouseDown={event => event.preventDefault()} onClick={event => { event.currentTarget.closest("details")!.open = false; void fetchLink(guest, "open"); }}>Open invitation</button></div>
        </details>}
      </article>)}
      {totalPages > 1 && <nav className={guests.pages} aria-label="Guest pages">
        <button disabled={page <= 1 || busy} onClick={() => { query.set("page", String(page - 1)); navigate(query); }}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button disabled={page >= totalPages || busy} onClick={() => { query.set("page", String(page + 1)); navigate(query); }}>Next</button>
      </nav>}
    </>}
    {action && <EmailDialog kind={kind} action={action} couple={couple} weddingHeader={weddingId + "/" + zone} close={() => setAction(undefined)} done={message => { setAction(undefined); setSelected([]); setFeedback(message); }} />}
    {dialogOpen && <dialog ref={dialog} className={styles.dialog} aria-labelledby="share-title" onCancel={event => { event.preventDefault(); close(); }}>
      <header><h2 id="share-title">{share ? "Share invitation" : "Filters"}</h2><button aria-label="Close" onClick={close}>×</button></header>
      <div className={ui.body}>
        {share ? <>
          <div className={guests.identity}><GuestIdentity guest={share.guest} /><div><h3>{share.guest.name}</h3><small>Maximum {formatGuestCount(share.guest.maxGuests)} guests</small></div></div>
          <strong>Invited events</strong>{chips(share.guest)}
          <p className={styles.shareCopy}>Share this personalised link with your guest through a messaging app. Anyone with the link can view the invitation and respond.</p>
          {share.error ? <div role="alert" className={ui.error}>{share.error}<button onClick={() => fetchLink(share.guest)}>Retry</button></div> :
            share.url ? <label>Personalised invitation link<input ref={input} className={styles.url} readOnly value={share.url} onFocus={event => event.target.select()} /></label> :
              <p role="status">Loading invitation link…</p>}
          {share.feedback && <p role="status" className={styles.success}>{share.feedback}</p>}
          {share.failedCopy && <p role="alert" className={ui.error}>Couldn’t copy automatically. Select and copy the link above.</p>}
        </> : <form id="invitation-filters" className={guests.mobileFilters} onSubmit={event => apply(event, true)}>{filterFields()}</form>}
      </div>
      <footer>{share ? <>
        <button className={ui.primary} disabled={!share.url} onClick={() => share.url && copy(share.url, share.guest)}>Copy link</button>
        {share.url && <a className={ui.secondary} href={share.url} target="_blank" rel="noreferrer noopener">Open invitation</a>}
      </> : <>
        <button className={ui.secondary} onClick={() => { query.delete("rsvpStatus"); query.delete("eventId"); query.delete("emailStatus"); query.delete("page"); navigate(query); }}>Clear filters</button>
        <button className={ui.primary} form="invitation-filters">Apply filters</button>
      </>}</footer>
    </dialog>}
  </section>;
}

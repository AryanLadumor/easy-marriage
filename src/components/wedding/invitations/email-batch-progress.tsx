"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emailLabels, emailStatuses, type EmailBatch, type EmailBatchRow } from "@/modules/email/email";
import { formatGuestCount } from "@/modules/guests/guest";
import ui from "../events/events.module.css";
import styles from "./invitations.module.css";
import guests from "../guests/guests.module.css";

export function EmailBatchProgress({ summary, rows, weddingHeader, zone }: {
  summary: EmailBatch; rows: EmailBatchRow[]; weddingHeader: string; zone: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (summary.completed) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [summary.completed, router]);

  const matched = rows.filter(row => (!status || row.status === status) && (row.guestName + " " + row.recipientEmail).toLowerCase().includes(search.toLowerCase()));
  const lastPage = Math.max(1, Math.ceil(matched.length / 20));
  const currentPage = Math.min(page, lastPage);
  const completed = summary.sent + summary.failed + summary.cancelled;
  const progress = Math.round(completed / summary.total * 100);
  const reminder = summary.type === "RSVP_REMINDER";

  async function retry(jobId?: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/email-batches/" + summary.batchId + "/retry-failed", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Expected-Wedding": weddingHeader },
        body: JSON.stringify(jobId ? { jobId } : {}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Retry failed.");
      setNotice(result.data.retried ? result.data.retried + " emails queued for retry." : "No eligible failed email jobs to retry.");
      router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to retry email."); }
    finally { setBusy(false); }
  }

  return <section className={ui.schedule + " " + guests.planner + " " + styles.manager}>
    <Link className={styles.back} href={reminder ? "/wedding/rsvp" : "/wedding/invitations"}>← Back to {reminder ? "RSVP" : "Invitations"}</Link>
    <div className={ui.intro}><div><span className={ui.kicker}>Email activity</span><h1>Email batch progress</h1>
      <p>{reminder ? "RSVP reminders" : "Wedding invitations"} · {formatGuestCount(summary.total)} recipients</p></div>
      <button className={ui.secondary} onClick={() => router.refresh()}>Refresh</button></div>
    <section className={styles.batchProgress}><div><h2>{summary.completed ? "Sending complete" : "Sending in progress"}</h2><strong>{progress}%</strong></div>
      <progress className={styles.progress} value={progress} max={100} aria-label="Email processing progress" />
      <p>{formatGuestCount(completed)} of {formatGuestCount(summary.total)} emails processed {summary.completed ? "" : "· Updates automatically"}</p></section>
    <div className={styles.batchStats}>{[["Queued", summary.pending], ["Processing", summary.processing], ["Sent", summary.sent], ["Failed", summary.failed], ["Cancelled", summary.cancelled]].map(([name, count]) => <div key={name}><span>{name}</span><strong>{count}</strong></div>)}</div>
    <div className={styles.emailTools}><p>Sent emails have been accepted for sending. Failed emails can be retried when eligible.</p>
      <button className={ui.primary} disabled={busy || !summary.retryable} onClick={() => retry()}>Retry failed emails</button></div>
    {notice && <p role="status" className={styles.success}>{notice}</p>}{error && <p role="alert" className={ui.error}>{error}</p>}
    <form className={guests.toolbar} onSubmit={event => event.preventDefault()}><label className={guests.search}>Search recipients<input type="search" value={search} placeholder="Guest name or email" onChange={event => { setSearch(event.target.value); setPage(1); }} /></label>
      <label>Delivery status<select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{emailStatuses.map(key => <option key={key} value={key}>{emailLabels[key]}</option>)}</select></label></form>
    <div className={styles.batchRows}>
      {matched.slice((currentPage - 1) * 20, currentPage * 20).map(row => <article key={row.id}><div><h3>{row.guestName}</h3><p>{row.recipientEmail}</p></div><div><span className={styles.emailBadge} data-status={row.status}>{emailLabels[row.status]}</span>
        {row.note && <p>{row.note}</p>}</div><small>{new Date(row.updatedAt).toLocaleString("en-GB", { timeZone: zone, dateStyle: "medium", timeStyle: "short" })}</small>
        {row.canRetry && <button className={ui.secondary} disabled={busy} onClick={() => retry(row.id)}>Retry</button>}</article>)}
      {!matched.length && <div className={ui.empty}><h2>No matching emails</h2><p>Try another status or search.</p></div>}
    </div>
    {lastPage > 1 && <nav className={guests.pages} aria-label="Email pages"><button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage} of {lastPage}</span><button disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</button></nav>}
  </section>;
}

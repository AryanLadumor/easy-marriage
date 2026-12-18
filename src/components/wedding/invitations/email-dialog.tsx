"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { emailMessage, type EmailKind, type EmailPreview, type EmailScope } from "@/modules/email/email";
import type { Guest } from "@/modules/guests/guest";
import ui from "../events/events.module.css";
import styles from "./invitations.module.css";

export type EmailAction = { scope: EmailScope; guest?: Guest };
export type Couple = { bride: string; groom: string; date: string };

export function EmailDialog({ kind, action, couple, weddingHeader, close, done }: {
  kind: EmailKind; action: EmailAction; couple: Couple; weddingHeader: string; close: () => void; done: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [requestId] = useState(() => crypto.randomUUID());
  const [preview, setPreview] = useState<EmailPreview>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reminder = kind === "RSVP_REMINDER";
  const label = reminder ? "reminder" : "invitation";
  const guest = action.guest;
  const message = emailMessage(kind, guest?.name ?? "Guest", couple.bride, couple.groom, couple.date);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/guests/actions/email-preview", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Expected-Wedding": weddingHeader },
      body: JSON.stringify({ ...action.scope, type: kind }), signal: controller.signal,
    }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Unable to check recipients.");
      setPreview(result.data);
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [action, kind, weddingHeader]);

  async function send() {
    setBusy(true); setError("");
    const endpoint = guest ? "/api/guests/" + guest.id + "/send-" + label : "/api/guests/actions/send-" + label + "s";
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json", "X-Expected-Wedding": weddingHeader, "X-Email-Request-Id": requestId },
        body: JSON.stringify(action.scope),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Unable to send email.");
      if (result.success) { done(reminder ? "Reminder sent successfully." : "Invitation email sent successfully."); router.refresh(); }
      else { close(); router.push("/wedding/email-batches/" + result.data.batchId); }
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to send email. Try again."); }
    finally { setBusy(false); }
  }

  return <dialog className={styles.dialog} ref={dialog} aria-labelledby="email-dialog-title" onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header><h2 id="email-dialog-title">{guest ? "Send " + label : "Send " + label + "s in bulk"}</h2><button aria-label="Close" disabled={busy} onClick={close}>×</button></header>
    <div className={ui.body}>
      {guest ? <div className={styles.recipient}><strong>{guest.name}</strong><small>{guest.email}</small></div> :
        <p className={styles.shareCopy}>{action.scope.scope === "SELECTED" ? "Selected guest groups" : reminder ? "All guest groups still awaiting RSVP" : "All guest groups without a sent invitation"}</p>}
      {preview ? <><p className={styles.shareCopy}>{preview.total} guest {preview.total === 1 ? "group" : "groups"} in this selection.</p><div className={styles.emailCounts}>
        <div><strong>{preview.eligible}</strong><span>Ready to send</span></div>
        <div><strong>{preview.missingEmail}</strong><span>Missing or invalid email</span></div>
        <div><strong>{preview.skipped + preview.alreadySent}</strong><span>Skipped</span></div>
      </div></> : !error && <p role="status">Checking recipients…</p>}
      <div className={styles.emailPreview}><small>Email preview</small><strong>{message.subject}</strong>
        <div><Image src="/invitation-art.webp" width={160} height={110} alt="" className={styles.previewArt} /><p className={styles.emailCouple}>{message.couple}</p><p>{couple.date}</p><p>{message.greeting}</p><p>{message.message}</p><span>{message.action}</span></div>
      </div>
      <p className={styles.shareCopy}>{guest ? "The email includes their personal invitation and RSVP link." : "Each eligible guest receives their own personalised email. You can follow delivery progress and retry failed emails."}</p>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </div>
    <footer><button className={ui.secondary} disabled={busy} onClick={close}>Cancel</button>
      <button className={ui.primary} disabled={busy || !preview?.eligible} onClick={send}>{busy ? "Sending…" : guest ? "Send " + label : "Send " + (preview?.eligible ?? 0) + ((preview?.eligible ?? 0) === 1 ? " email" : " emails")}</button></footer>
  </dialog>;
}

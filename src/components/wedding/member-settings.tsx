"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { roleDescriptions, roleLabels } from "@/modules/weddings/member-input";
import type { MembershipRole } from "@/modules/weddings/wedding-input";
import styles from "./members.module.css";

type Member = { membershipId: string; user: { name: string; email: string }; role: MembershipRole; isYou: boolean };
type Invitation = {
  id: string;
  email: string;
  role: MembershipRole;
  expiresAt: string;
  deliveryStatus: "sending" | "sent" | "failed";
};
type Action =
  | { type: "invite" }
  | { type: "role" | "remove"; member: Member }
  | { type: "revoke" | "retry"; invitation: Invitation };

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function memberInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase();
}

export function MemberSettings({ weddingName, members, invitations }: {
  weddingName: string;
  members: Member[];
  invitations: Invitation[];
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [failureCode, setFailureCode] = useState("");
  const hasDialog = action !== null;
  const lastAdmin = (action?.type === "role" || action?.type === "remove") &&
    action.member.role === "admin" && members.filter(member => member.role === "admin").length === 1;
  const protectedAdmin = lastAdmin || failureCode === "LAST_ADMIN";

  useEffect(() => {
    if (hasDialog && !dialog.current?.open) dialog.current?.showModal();
  }, [hasDialog]);

  function open(next: Action, menu?: HTMLDetailsElement | null) {
    if (menu) menu.open = false;
    setFailure("");
    setFailureCode("");
    setAction(next);
  }

  function close() {
    dialog.current?.close();
    setAction(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || pending || protectedAdmin) return;
    const fields = new FormData(event.currentTarget);
    let endpoint = "/api/members/invitations";
    let method = "POST";
    let body: { email?: FormDataEntryValue | null; role: FormDataEntryValue | null } | undefined;
    let message = "";
    switch (action.type) {
      case "invite":
        body = { email: fields.get("email"), role: fields.get("role") };
        message = `Invitation sent to ${String(body.email).trim()}.`;
        break;
      case "retry":
        endpoint += `/${action.invitation.id}/retry`;
        message = `Invitation sent to ${action.invitation.email}.`;
        break;
      case "role":
        endpoint = `/api/members/${action.member.membershipId}`;
        method = "PATCH";
        body = { role: fields.get("role") };
        message = "Member role updated.";
        break;
      case "remove":
        endpoint = `/api/members/${action.member.membershipId}`;
        method = "DELETE";
        message = "Member access removed.";
        break;
      case "revoke":
        endpoint += `/${action.invitation.id}`;
        method = "DELETE";
        message = "Invitation revoked.";
        break;
    }

    setPending(true);
    setFailure("");
    setFailureCode("");
    try {
      const response = await fetch(endpoint, {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });
      const result = await response.json();
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok) {
        setFailure(result.error?.message ?? "Couldn’t save this change. Try again.");
        setFailureCode(result.error?.code ?? "");
        if (result.error?.code === "EMAIL_FAILED" || action.type === "retry") router.refresh();
        return;
      }
      if (result.data?.isYou) {
        window.location.replace("/wedding");
        return;
      }
      setNotice(message);
      close();
      router.refresh();
    } catch {
      setFailure("Couldn’t reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  const heading = protectedAdmin ? "Cannot change or remove the final Admin"
    : action?.type === "role" ? `Change ${action.member.user.name}’s role?`
    : action?.type === "remove" ? `Remove ${action.member.user.name}’s access?`
    : action?.type === "revoke" ? `Revoke invitation for ${action.invitation.email}?`
    : action?.type === "retry" ? "Retry invitation delivery?"
    : "Invite member";
  const destructive = action?.type === "remove" || action?.type === "revoke";
  const submitLabel = action?.type === "role" ? "Save role" : action?.type === "remove" ? "Remove access"
    : action?.type === "revoke" ? "Revoke invitation" : action?.type === "retry" ? "Retry delivery" : "Send invitation";
  const inviteEmailError = action?.type === "invite" &&
    ["VALIDATION_ERROR", "EXISTING_MEMBER", "PENDING_INVITATION"].includes(failureCode);

  return (
    <main className={styles.workspace}>
      <header className={styles.pageHeading}>
        <div><Link className={styles.back} href="/wedding">Back to wedding overview</Link>
          <p className={styles.context}>{weddingName}</p><h1>Wedding members</h1>
          <p>Manage who can help plan your wedding.</p></div>
        <button className={styles.primary} onClick={() => open({ type: "invite" })}>Invite member</button>
      </header>
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      <section className={styles.panel} aria-labelledby="active-members">
        <h2 id="active-members">Active members <span className={styles.count}>{members.length}</span></h2>
        <div className={`${styles.memberRow} ${styles.labels}`} aria-hidden="true">
          <span>Name</span><span>Email</span><span>Role</span><span>Actions</span>
        </div>
        <ul className={styles.rows}>
          {members.map(member => <li key={member.membershipId} className={styles.memberRow}>
            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{memberInitials(member.user.name)}</span>
              <strong>{member.user.name}{member.isYou && <span className={styles.you}>You</span>}</strong>
            </div>
            <span className={styles.email}>{member.user.email}</span>
            <span className={styles.role} data-role={member.role}>{roleLabels[member.role]}</span>
            <details className={styles.menu}>
              <summary aria-label={`Actions for ${member.user.name}`}>⋯</summary>
              <div className={styles.menuActions}>
                <button onClick={event => open({ type: "role", member }, event.currentTarget.closest("details"))}>Change role</button>
                <button className={styles.warningText} onClick={event => open({ type: "remove", member }, event.currentTarget.closest("details"))}>Remove access</button>
              </div>
            </details>
          </li>)}
        </ul>
      </section>

      <section className={styles.panel} aria-labelledby="pending-invitations">
        <h2 id="pending-invitations">Pending invitations <span className={styles.count}>{invitations.length}</span></h2>
        {invitations.length ? <>
          <div className={`${styles.inviteRow} ${styles.labels}`} aria-hidden="true">
            <span>Email</span><span>Role</span><span>Expires</span><span>Action</span>
          </div>
          <ul className={styles.rows}>
          {invitations.map(invitation => <li key={invitation.id} className={styles.inviteRow}>
            <strong className={styles.email}>{invitation.email}</strong>
            <span className={styles.role} data-role={invitation.role}>{roleLabels[invitation.role]}</span>
            <span className={styles.muted}>
              {invitation.deliveryStatus === "failed" ? "Delivery failed" : invitation.deliveryStatus === "sending"
                ? "Sending" : <>Expires <time dateTime={invitation.expiresAt}>{date.format(new Date(invitation.expiresAt))}</time></>}
            </span>
            <div className={styles.rowActions}>
              {invitation.deliveryStatus !== "sent" && <button className={styles.secondary} onClick={() => open({ type: "retry", invitation })}>Retry delivery</button>}
              <button className={styles.textButton} onClick={() => open({ type: "revoke", invitation })}>Revoke invitation</button>
            </div>
          </li>)}
          </ul>
        </> : <div className={styles.empty}><strong>No pending invitations</strong>
          <p>Invited members will appear here until they accept.</p></div>}
      </section>

      {action && <dialog ref={dialog} className={styles.dialog} data-invite={action.type === "invite"}
        aria-labelledby="member-dialog-heading" onCancel={event => { event.preventDefault(); if (!pending) close(); }}>
        <div className={styles.dialogHeading}>
          <h2 id="member-dialog-heading">{heading}</h2>
          <button className={styles.dismiss} type="button" aria-label="Close" onClick={close} disabled={pending}>×</button>
        </div>
        {protectedAdmin ? <div className={styles.dialogBody}>
          <p>This wedding needs at least one Admin. Make another member an Admin before changing or removing this role.</p>
          <div className={styles.buttons}><button className={styles.primary} onClick={close}>Got it</button></div>
        </div> : <form className={styles.dialogBody} onSubmit={submit}>
          <fieldset disabled={pending} className={styles.formFields}>
            {action.type === "invite" && <>
              <p>Invite someone to help plan {weddingName}’s wedding.</p>
              <label className={styles.field}>Email address
                <input name="email" type="email" autoComplete="email" required maxLength={254}
                  aria-invalid={inviteEmailError || undefined} aria-describedby={inviteEmailError ? "member-action-error" : undefined}
                  placeholder="name@example.com" />
              </label>
              <fieldset className={styles.roles}><legend>Role</legend>
                {(["manager", "admin"] as const).map(role => <label className={styles.roleChoice} key={role}>
                  <input type="radio" name="role" value={role}
                    defaultChecked={role === "manager"} />
                  <span><strong>{roleLabels[role]}</strong><small>{roleDescriptions[role]}</small></span>
                </label>)}
              </fieldset>
            </>}
            {action.type === "role" && <label className={styles.field}>Assigned role
              <select name="role" defaultValue={action.member.role === "admin" ? "manager" : "admin"}>
                <option value="admin">Admin</option><option value="manager">Manager</option>
              </select>
              <small>Admins can invite members, change roles and remove access.</small>
            </label>}
            {action.type === "remove" && <p>{action.member.user.name} will immediately lose access to {weddingName}’s wedding workspace.</p>}
            {action.type === "retry" && <p>Send the existing invitation to {action.invitation.email} again.</p>}
            {action.type === "revoke" && <p>The link sent to {action.invitation.email} will stop working.</p>}
          </fieldset>
          {failure && <p id="member-action-error" className={styles.error} role="alert">{failure}</p>}
          <div className={styles.buttons}>
            <button className={styles.secondary} type="button" disabled={pending} onClick={close}>{action.type === "revoke" ? "Keep invitation" : "Cancel"}</button>
            <button className={destructive ? styles.danger : styles.primary} disabled={pending} type="submit">
              {pending ? action.type === "invite" || action.type === "retry" ? "Sending invitation…" : "Saving…" : submitLabel}
            </button>
          </div>
        </form>}
      </dialog>}
    </main>
  );
}

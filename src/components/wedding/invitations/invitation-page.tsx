import { ObjectId } from "mongodb";
import { emailStates, recentEmailBatches } from "@/modules/email/email-service";
import { emailLabels, type EmailKind } from "@/modules/email/email";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/wedding/dashboard/workspace-shell";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { loadWedding } from "@/app/wedding/load-wedding";
import { guestEvents, guestStore, listGuests } from "@/modules/guests/guest-service";
import { rsvpSummary } from "@/modules/invitations/invitation-service";
import { InvitationManager } from "./invitation-manager";

async function load(id: string, query: URLSearchParams, type: EmailKind) {
  const store = await guestStore(id);
  const [events, summary, email, batches] = await Promise.all([guestEvents(store), rsvpSummary(id), emailStates(id, type), recentEmailBatches(id, type)]);
  const status = query.get("emailStatus");
  const guestIds = status && Object.hasOwn(emailLabels, status) ? Object.entries(email.states).filter(([, state]) => state.status === status).map(([id]) => new ObjectId(id)) : undefined;
  const guestQuery = new URLSearchParams(query); guestQuery.delete("emailStatus");
  const list = await listGuests(store, guestQuery, events, guestIds);
  return { events, summary, list, email, batches };
}

export async function OrganiserInvitationPage({ mode, params }: {
  mode: "invitations" | "rsvp"; params: Record<string, string | string[] | undefined>;
}) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  const { wedding, membership, viewerName } = result.workspace;
  const query = new URLSearchParams();
  for (const key of ["search", "eventId", "rsvpStatus", "emailStatus", "page"]) {
    const value = params[key];
    if (typeof value === "string" && value) query.set(key, value);
  }
  const data = await load(wedding.id, query, mode === "rsvp" ? "RSVP_REMINDER" : "GUEST_INVITATION").catch(() => null);
  const path = "/wedding/" + mode;
  if (data) {
    const lastPage = Math.max(1, data.list.pagination.totalPages);
    if (data.list.pagination.page > lastPage) {
      query.set("page", String(lastPage));
      redirect(path + "?" + query);
    }
  }
  return <WorkspaceShell active={mode === "rsvp" ? "RSVP" : "Invitations"} name={viewerName} admin={membership.role === "admin"}>
    {data ? <InvitationManager key={wedding.id + mode} {...data} mode={mode} filters={query.toString()} weddingId={wedding.id} zone={wedding.timezone} couple={{ bride: wedding.brideName, groom: wedding.groomName, date: new Date(wedding.primaryDate + "T00:00:00Z").toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" }) }} />
      : <p role="alert">Unable to load this page. <a className="underline" href={path}>Try again</a></p>}
  </WorkspaceShell>;
}

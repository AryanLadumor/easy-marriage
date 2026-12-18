import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/wedding/dashboard/workspace-shell";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { GuestPlanner } from "@/components/wedding/guests/guest-planner";
import { guestEvents, guestStore, guestSummary, listGuests } from "@/modules/guests/guest-service";
import { loadWedding } from "../load-wedding";

export const metadata = { title: "Guest list | EasyMarriage" };

async function loadGuests(id: string, query: URLSearchParams) {
  const store = await guestStore(id);
  const [events, summary] = await Promise.all([guestEvents(store), guestSummary(id)]);
  const list = await listGuests(store, query, events);
  return { events, summary, list };
}

export default async function GuestsPage({ searchParams }: PageProps<"/wedding/guests">) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  const { wedding, membership, viewerName } = result.workspace;
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["search", "eventId", "rsvpStatus", "page"]) {
    if (typeof params[key] === "string" && params[key]) query.set(key, params[key]);
  }
  const data = await loadGuests(wedding.id, query).catch(() => null);
  if (data) {
    const lastPage = Math.max(1, data.list.pagination.totalPages);
    if (data.list.pagination.page > lastPage) {
      query.set("page", String(lastPage));
      redirect("/wedding/guests?" + query);
    }
  }
  const date = new Date(wedding.primaryDate).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
  return (
    <WorkspaceShell active="Guest list" name={viewerName} admin={membership.role === "admin"}>
      {data ? <GuestPlanner key={wedding.id} {...data} filters={query.toString()} weddingId={wedding.id}
        zone={wedding.timezone} bride={wedding.brideName} groom={wedding.groomName} city={wedding.location?.city} date={date} />
        : <p role="alert">Unable to load the guest list. <a className="underline" href="/wedding/guests">Reload guest list</a></p>}
    </WorkspaceShell>
  );
}

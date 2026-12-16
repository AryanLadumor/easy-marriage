import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { WorkspaceShell } from "@/components/wedding/dashboard/workspace-shell";
import { Schedule } from "@/components/wedding/events/schedule";
import { listEvents } from "@/modules/events/event-service";
import { weddingTimeZoneLabel } from "@/modules/weddings/wedding-input";
import { loadWedding } from "../load-wedding";

export const metadata: Metadata = { title: "Wedding events | EasyMarriage" };

export default async function EventsPage({ searchParams }: PageProps<"/wedding/events">) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  const { wedding, membership, viewerName } = result.workspace;
  const { event } = await searchParams;
  const events = await listEvents(wedding.id).catch(() => null);
  return (
    <WorkspaceShell active="Events" name={viewerName} admin={membership.role === "admin"}>
      <Schedule key={wedding.id + wedding.timezone} weddingId={wedding.id} events={events}
        initialId={typeof event === "string" ? event : undefined}
        zone={wedding.timezone} zoneLabel={weddingTimeZoneLabel(wedding.timezone)}
        bride={wedding.brideName} groom={wedding.groomName} city={wedding.location?.city}
        date={new Date(wedding.primaryDate).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })} />
    </WorkspaceShell>
  );
}

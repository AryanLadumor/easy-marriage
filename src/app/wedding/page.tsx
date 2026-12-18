import { rsvpSummary } from "@/modules/invitations/invitation-service";
import { guestSummary } from "@/modules/guests/guest-service";
import { dashboardTasks } from "@/modules/tasks/task-service";
import { eventSummary } from "@/modules/events/event-service";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Dashboard } from "@/components/wedding/dashboard/dashboard";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { weddingTimeZoneLabel } from "@/modules/weddings/wedding-input";
import { loadWedding } from "./load-wedding";

export const metadata: Metadata = { title: "Wedding dashboard | EasyMarriage" };

export default async function WeddingOverviewPage({ searchParams }: {
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");

  const { wedding, admins, membership, viewerName } = result.workspace;
  const admin = membership.role === "admin";
  const { created, saved } = await searchParams;
  const confirmation = saved === "1" ? "Wedding details saved" : created === "1" ? "Workspace created" : null;

  const [events, tasks, guests, rsvp] = await Promise.all([
    eventSummary(wedding.id).catch(() => null),
    dashboardTasks(wedding.id, wedding.timezone).catch(() => null),
    guestSummary(wedding.id).catch(() => null),
    rsvpSummary(wedding.id).catch(() => null),
  ]);

  return (
    <Dashboard
      events={events}
      guests={guests}
      rsvp={rsvp}
      tasks={tasks}
      name={viewerName}
      admin={admin}
      adminCount={admins.length}
      title={wedding.title}
      groomName={wedding.groomName}
      brideName={wedding.brideName}
      date={wedding.primaryDate}
      timezone={wedding.timezone}
      timezoneLabel={weddingTimeZoneLabel(wedding.timezone)}
      city={wedding.location?.city}
      description={wedding.description}
      confirmation={confirmation}
    />
  );
}

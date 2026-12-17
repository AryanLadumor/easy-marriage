import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/wedding/dashboard/workspace-shell";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { Planner } from "@/components/wedding/tasks/planner";
import { localParts } from "@/modules/events/event";
import { getTask, listTasks, taskChoices, taskStore, taskSummary } from "@/modules/tasks/task-service";
import { WeddingError } from "@/modules/weddings/wedding-service";
import { loadWedding } from "../load-wedding";

export const metadata = { title: "Wedding tasks | EasyMarriage" };

async function loadPlanner(id: string, zone: string, memberId: string, query: URLSearchParams, taskId?: string) {
  const store = await taskStore(id);
  const today = localParts(new Date().toISOString(), zone).day;
  const [choices, summary, selected] = await Promise.all([
    taskChoices(store), taskSummary(store, zone, today),
    taskId ? getTask(store, taskId).catch(error => {
      if (error instanceof WeddingError && error.status === 404) return null;
      throw error;
    }) : undefined,
  ]);
  const list = await listTasks(store, query, memberId, choices);
  return { choices, summary, today, selected, list };
}

export default async function TasksPage({ searchParams }: PageProps<"/wedding/tasks">) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  const { wedding, membership, membershipId, viewerName } = result.workspace;
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["mine", "priority", "eventId", "assignedMembershipId", "status", "page"]) {
    if (typeof params[key] === "string") query.set(key, params[key]);
  }
  const taskId = typeof params.task === "string" ? params.task : undefined;
  const data = await loadPlanner(wedding.id, wedding.timezone, membershipId, query, taskId).catch(() => null);
  if (data) {
    const { page, totalPages } = data.list.pagination;
    const lastPage = Math.max(1, totalPages);
    if (page > lastPage) {
      query.set("page", String(lastPage));
      if (taskId) query.set("task", taskId);
      redirect("/wedding/tasks?" + query);
    }
  }
  return (
    <WorkspaceShell active="Tasks" name={viewerName} admin={membership.role === "admin"}>
      {data ? <Planner key={wedding.id + wedding.timezone + (taskId ?? "")} {...data}
        weddingId={wedding.id} zone={wedding.timezone} filters={query.toString()}
        bride={wedding.brideName} groom={wedding.groomName} city={wedding.location?.city}
        date={new Date(wedding.primaryDate).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })} />
        : <p role="alert">Unable to load these tasks. <a className="underline" href="/wedding/tasks">Reload all tasks</a></p>}
    </WorkspaceShell>
  );
}

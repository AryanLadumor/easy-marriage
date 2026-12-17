import { localParts } from "@/modules/events/event";

export const statuses = { TODO: "To do", IN_PROGRESS: "In progress", COMPLETED: "Completed" };
export const priorities = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };
export type Status = keyof typeof statuses;
export type Priority = keyof typeof priorities;
export type Assignee = { membershipId: string; name: string; role: "ADMIN" | "MANAGER" };
export type RelatedEvent = { id: string; name: string; archivedAt: string | null };
export type Choices = { members: Assignee[]; events: RelatedEvent[] };
export type Task = {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assignedMembershipId: string | null;
  eventId: string | null;
  assignee: Assignee | null;
  event: RelatedEvent | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
export type TaskList = { data: Task[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type Summary = { total: number; completed: number; inProgress: number; overdue: number };
export type DashboardTasks = Summary & { upcoming: Task[]; today: string };

export function owner(task: Task) {
  return task.assignee?.name ?? (task.assignedMembershipId ? "Former member" : "Unassigned");
}

export function initials(task: Task) {
  return task.assignee ? task.assignee.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() : "–";
}

export function eventLabel(task: Task) {
  if (!task.event) return task.eventId ? "Unavailable event" : "General wedding";
  return task.event.name + (task.event.archivedAt ? " (archived)" : "");
}

export function due(task: Task, zone: string, today: string) {
  if (!task.dueDate) return { label: "No due date", overdue: false };
  const day = localParts(task.dueDate, zone).day;
  const overdue = day < today && task.status !== "COMPLETED";
  const date = new Date(task.dueDate).toLocaleDateString("en-GB", { timeZone: zone, dateStyle: "medium" });
  return { overdue, label: day === today ? "Due today" : "Due " + date };
}

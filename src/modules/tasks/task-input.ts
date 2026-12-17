import { ObjectId } from "mongodb";
import { timestamp } from "@/modules/events/event-input";
import { WeddingError } from "@/modules/weddings/wedding-service";
import { priorities, statuses, type Task } from "./task";

function invalid(message: string): never {
  throw new WeddingError(400, "VALIDATION_ERROR", message);
}

function reference(value: unknown) {
  if (value === null) return null;
  if (typeof value !== "string" || !ObjectId.isValid(value)) invalid("Choose a valid member or event.");
  return new ObjectId(value);
}

function option<T extends Record<string, string>>(allowed: T, value: unknown) {
  if (typeof value !== "string" || !Object.hasOwn(allowed, value)) invalid("Invalid task status or priority.");
  return value as keyof T;
}

const editable = ["title", "description", "priority", "status", "dueDate", "assignedMembershipId", "eventId"];

export function taskInput(payload: unknown, current?: Task) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || !Object.keys(payload).length ||
    Object.keys(payload).some(key => !editable.includes(key))) invalid("Send only editable task fields.");
  const fields: Record<string, unknown> = {
    description: "", status: "TODO", priority: "MEDIUM", dueDate: null,
    assignedMembershipId: null, eventId: null, ...current, ...payload,
  };
  if (typeof fields.title !== "string" || !fields.title.trim() || fields.title.trim().length > 200) {
    invalid("Enter a task title of 1 to 200 characters.");
  }
  if (typeof fields.description !== "string" || fields.description.length > 2000) invalid("Use up to 2,000 characters for the description.");
  return {
    title: fields.title.trim(), description: fields.description.trim(),
    priority: option(priorities, fields.priority), status: option(statuses, fields.status),
    dueDate: fields.dueDate === null ? null : timestamp(fields.dueDate),
    assignedMembershipId: reference(fields.assignedMembershipId), eventId: reference(fields.eventId),
  };
}

export function taskQuery(query: URLSearchParams, memberId: string) {
  const allowed = ["page", "limit", "mine", "priority", "status", "eventId", "assignedMembershipId"];
  for (const key of query.keys()) {
    if (!allowed.includes(key) || query.getAll(key).length !== 1) invalid("Invalid task filter.");
  }
  function number(key: string, fallback: number, max: number) {
    const raw = query.get(key);
    if (raw === null) return fallback;
    if (!/^[1-9]\d*$/.test(raw) || Number(raw) > max) invalid("Invalid page or page size.");
    return Number(raw);
  }
  const mine = query.get("mine") ?? "false";
  if (!["true", "false"].includes(mine)) invalid("Invalid My tasks filter.");
  const link = (key: string) => query.get(key) === "none" ? null : reference(query.get(key));
  const filter = {
    ...(query.has("status") && { status: option(statuses, query.get("status")) }),
    ...(query.has("priority") && { priority: option(priorities, query.get("priority")) }),
    ...(query.has("eventId") && { eventId: link("eventId") }),
    ...(query.has("assignedMembershipId") && { assignedMembershipId: link("assignedMembershipId") }),
    ...(mine === "true" && { $and: [{ assignedMembershipId: new ObjectId(memberId) }] }),
  };
  return { page: number("page", 1, 100000), limit: number("limit", 20, 100), filter };
}

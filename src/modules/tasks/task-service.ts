import "server-only";
import { ObjectId } from "mongodb";
import { getWeddingStore, membershipRole, WeddingError } from "@/modules/weddings/wedding-service";
import { localParts, toInstant } from "@/modules/events/event";
import { taskInput, taskQuery } from "./task-input";
import type { Assignee, Choices, DashboardTasks, Summary, Task, TaskList } from "./task";

type Row = ReturnType<typeof taskInput> & {
  _id: ObjectId;
  weddingId: ObjectId;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
type EventRow = { weddingId: ObjectId; name: string; archivedAt: Date | null };
type Store = Awaited<ReturnType<typeof taskStore>>;

export async function taskStore(id: string) {
  const { db, memberships } = await getWeddingStore();
  return {
    weddingId: new ObjectId(id), memberships,
    tasks: db.collection<Row>("tasks"),
    events: db.collection<EventRow>("events"),
    users: db.collection<{ _id: ObjectId | string; name: string }>("user"),
  };
}

// Resolve only the referenced records for API and dashboard results.
export async function taskChoices(store: Store, rows?: Row[]): Promise<Choices> {
  const { weddingId } = store;
  const [members, events] = await Promise.all([
    store.memberships.find({
      weddingId, status: "active", role: { $in: ["admin", "manager", "bride", "groom", "organizer"] },
      ...(rows && { _id: { $in: rows.flatMap(row => row.assignedMembershipId ?? []) } }),
    }).toArray(),
    store.events.find({
      weddingId, ...(rows && { _id: { $in: rows.flatMap(row => row.eventId ?? []) } }),
    }, { projection: { name: 1, archivedAt: 1 } }).sort({ name: 1 }).toArray(),
  ]);
  const ids = members.flatMap(({ userId }) => ObjectId.isValid(userId) ? [userId, new ObjectId(userId)] : [userId]);
  const users = await store.users.find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray();
  const names = new Map(users.map(user => [String(user._id), user.name]));
  return {
    members: members.map((member): Assignee => ({
      membershipId: member._id.toHexString(), name: names.get(member.userId) || "Wedding member",
      role: membershipRole(member.role) === "admin" ? "ADMIN" : "MANAGER",
    })).sort((a, b) => a.name.localeCompare(b.name)),
    events: events.map(event => ({
      id: event._id.toHexString(), name: event.name, archivedAt: event.archivedAt?.toISOString() ?? null,
    })),
  };
}

function serialize(row: Row, choices: Choices): Task {
  const assignedMembershipId = row.assignedMembershipId?.toHexString() ?? null;
  const eventId = row.eventId?.toHexString() ?? null;
  return {
    id: row._id.toHexString(), title: row.title, description: row.description, status: row.status,
    priority: row.priority, assignedMembershipId, eventId,
    assignee: choices.members.find(m => m.membershipId === assignedMembershipId) ?? null,
    event: choices.events.find(e => e.id === eventId) ?? null,
    dueDate: row.dueDate?.toISOString() ?? null, completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listTasks(store: Store, query: URLSearchParams, memberId: string, choices?: Choices): Promise<TaskList> {
  const { page, limit, filter } = taskQuery(query, memberId);
  const scoped = { weddingId: store.weddingId, ...filter };
  const [total, rows] = await Promise.all([
    store.tasks.countDocuments(scoped),
    store.tasks.find(scoped).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  const links = choices ?? await taskChoices(store, rows);
  return { data: rows.map(row => serialize(row, links)), pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function taskSummary(store: Store, zone: string, today: string): Promise<Summary> {
  const scope = { weddingId: store.weddingId };
  const midnight = toInstant(today, "00:00", zone);
  const [total, completed, inProgress, overdue] = await Promise.all([
    store.tasks.countDocuments(scope),
    store.tasks.countDocuments({ ...scope, status: "COMPLETED" }),
    store.tasks.countDocuments({ ...scope, status: "IN_PROGRESS" }),
    store.tasks.countDocuments({ ...scope, status: { $ne: "COMPLETED" },
      ...(midnight ? { dueDate: { $lt: new Date(midnight) } } : {
        dueDate: { $ne: null }, $expr: { $lt: [{ $dateToString: { date: "$dueDate", timezone: zone, format: "%Y-%m-%d" } }, today] },
      }),
    }),
  ]);
  return { total, completed, inProgress, overdue };
}

export async function dashboardTasks(id: string, zone: string): Promise<DashboardTasks> {
  const store = await taskStore(id);
  const today = localParts(new Date().toISOString(), zone).day;
  const [summary, rows] = await Promise.all([
    taskSummary(store, zone, today),
    store.tasks.find({ weddingId: store.weddingId, status: { $ne: "COMPLETED" }, dueDate: { $ne: null } })
      .sort({ dueDate: 1, _id: 1 }).limit(4).toArray(),
  ]);
  const choices = await taskChoices(store, rows);
  return { ...summary, upcoming: rows.map(row => serialize(row, choices)), today };
}

const missing = () => new WeddingError(404, "NOT_FOUND", "This task, event or member is unavailable.");
const conflict = () => new WeddingError(409, "CONFLICT", "This task has changed. Reload the latest version before continuing.");

async function find(store: Store, id: string) {
  if (!ObjectId.isValid(id)) throw missing();
  const row = await store.tasks.findOne({ weddingId: store.weddingId, _id: new ObjectId(id) });
  if (!row) throw missing();
  return row;
}

export async function getTask(store: Store, id: string) {
  const row = await find(store, id);
  return serialize(row, await taskChoices(store, [row]));
}

let indexes: Promise<string[]> | undefined;

export async function saveTask(store: Store, input: unknown, id?: string, revision?: string | null) {
  const previous = id ? await find(store, id) : null;
  if (previous && revision != null && revision !== '"' + previous.updatedAt.toISOString() + '"') throw conflict();
  const fields = taskInput(input, previous ? serialize(previous, { members: [], events: [] }) : undefined);
  const now = new Date(Math.max(Date.now(), (previous?.updatedAt.getTime() ?? 0) + 1));
  const row: Row = {
    ...fields, _id: previous?._id ?? new ObjectId(), weddingId: store.weddingId,
    createdAt: previous?.createdAt ?? now, updatedAt: now,
    completedAt: fields.status === "COMPLETED" ? previous?.completedAt ?? now : null,
  };
  const result = serialize(row, await taskChoices(store, [row]));
  if (row.assignedMembershipId && !row.assignedMembershipId.equals(previous?.assignedMembershipId) && !result.assignee) throw missing();
  if (row.eventId && !row.eventId.equals(previous?.eventId) && (!result.event || result.event.archivedAt)) throw missing();

  if (previous) {
    const updated = await store.tasks.updateOne({
      weddingId: store.weddingId, _id: previous._id, updatedAt: previous.updatedAt,
    }, { $set: { ...fields, completedAt: row.completedAt, updatedAt: now } });
    if (!updated.matchedCount) throw conflict();
  } else {
    indexes ??= store.tasks.createIndexes([
      { key: { weddingId: 1, createdAt: -1, _id: -1 } },
      { key: { weddingId: 1, status: 1 } },
      { key: { weddingId: 1, dueDate: 1 } },
      { key: { weddingId: 1, assignedMembershipId: 1, status: 1 } },
      { key: { weddingId: 1, eventId: 1 } },
    ]).catch(error => { indexes = undefined; throw error; });
    await indexes;
    await store.tasks.insertOne(row);
  }
  return result;
}

export async function deleteTask(store: Store, id: string, revision: string | null) {
  const row = await find(store, id);
  if (revision !== null && revision !== '"' + row.updatedAt.toISOString() + '"') throw conflict();
  const deleted = await store.tasks.deleteOne({ weddingId: store.weddingId, _id: row._id, updatedAt: row.updatedAt });
  if (!deleted.deletedCount) throw conflict();
  return { success: true };
}

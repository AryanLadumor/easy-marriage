import "server-only";
import { ObjectId } from "mongodb";
import { getWeddingStore, WeddingError } from "@/modules/weddings/wedding-service";
import type { WeddingEvent } from "./event";
import { readEvent, type readListQuery } from "./event-input";

type Record = ReturnType<typeof readEvent> & {
  _id: ObjectId;
  weddingId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
};

function serialize(row: Record): WeddingEvent {
  return {
    id: row._id.toHexString(), name: row.name, type: row.type,
    startsAt: row.startsAt.toISOString(), endsAt: row.endsAt?.toISOString() ?? null,
    venueName: row.venueName, address: row.address, dressCode: row.dressCode, description: row.description,
    updatedAt: row.updatedAt.toISOString(), archivedAt: row.archivedAt?.toISOString(),
  };
}

let indexes: Promise<string[]> | undefined;

async function collection() {
  const { db } = await getWeddingStore();
  return db.collection<Record>("events");
}

const ordering = { startsAt: 1, _id: 1 } as const;

export async function listEvents(id: string, filters?: ReturnType<typeof readListQuery>) {
  const { includeArchived, from, to } = filters ?? {};
  const events = await collection();
  const rows = await events.find({
    weddingId: new ObjectId(id),
    ...(!includeArchived && { archivedAt: null }),
    ...((from || to) && { startsAt: { ...(from && { $gte: from }), ...(to && { $lt: to }) } }),
  }).sort(ordering).toArray();
  return rows.map(serialize);
}

export async function eventSummary(id: string) {
  const events = await collection();
  const active = { weddingId: new ObjectId(id), archivedAt: null };
  const [count, rows] = await Promise.all([
    events.countDocuments(active),
    events.find({ ...active, startsAt: { $gte: new Date() } }).sort(ordering).limit(4).toArray(),
  ]);
  return { count, upcoming: rows.map(serialize) };
}

export async function createEvent(id: string, payload: unknown) {
  const fields = readEvent(payload);
  const events = await collection();
  indexes ??= events.createIndexes([
    { key: { weddingId: 1, startsAt: 1 } },
    { key: { weddingId: 1, archivedAt: 1 } },
  ]).catch(error => { indexes = undefined; throw error; });
  await indexes;
  const now = new Date();
  const row = { ...fields, _id: new ObjectId(), weddingId: new ObjectId(id), createdAt: now, updatedAt: now, archivedAt: null };
  await events.insertOne(row);
  return serialize(row);
}

function scope(id: string, eventId: string) {
  if (!ObjectId.isValid(eventId)) throw missing();
  return { weddingId: new ObjectId(id), _id: new ObjectId(eventId) };
}

const missing = () => new WeddingError(404, "EVENT_NOT_FOUND", "This event is unavailable.");
const conflict = () => new WeddingError(409, "CONFLICT", "This event has changed. Reload it before continuing.");

export async function getEvent(id: string, eventId: string) {
  const row = await (await collection()).findOne(scope(id, eventId));
  if (!row) throw missing();
  return serialize(row);
}

export async function changeEvent(id: string, eventId: string, revision: string | null,
  change: { archive: true } | { archive: false; payload: unknown }) {
  const events = await collection();
  const filter = scope(id, eventId);
  const row = await events.findOne(filter);
  if (!row) throw missing();
  if (change.archive && row.archivedAt) return serialize(row);
  if (row.archivedAt || (revision !== null && revision !== '"' + row.updatedAt.toISOString() + '"')) throw conflict();
  const updatedAt = new Date(Math.max(Date.now(), row.updatedAt.getTime() + 1));
  const fields = change.archive ? { archivedAt: updatedAt } : readEvent(change.payload, serialize(row));
  const saved = await events.findOneAndUpdate(
    { ...filter, updatedAt: row.updatedAt, archivedAt: null },
    { $set: { ...fields, updatedAt } }, { returnDocument: "after" },
  );
  if (!saved) {
    if (change.archive) {
      const current = await getEvent(id, eventId);
      if (current.archivedAt) return current;
    }
    throw conflict();
  }
  return serialize(saved);
}

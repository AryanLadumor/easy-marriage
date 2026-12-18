import "server-only";
import { randomBytes } from "node:crypto";
import { ObjectId, type Filter } from "mongodb";
import { getWeddingStore, WeddingError } from "@/modules/weddings/wedding-service";
import { guestInput, guestQuery } from "./guest-input";
import type { Guest, GuestEvent, GuestFields, GuestList, GuestSummary, RsvpStatus } from "./guest";

type EventRow = Omit<GuestEvent, "id" | "startsAt" | "endsAt" | "archivedAt"> & {
  weddingId: ObjectId; startsAt: Date; endsAt?: Date | null; archivedAt?: Date | null;
};
export type GuestRow = Omit<GuestFields, "invitedEventIds"> & {
  _id: ObjectId; weddingId: ObjectId; invitedEventIds: ObjectId[];
  emailNormalized: string; invitationToken: string;
  invitationSentAt: Date | null; lastReminderSentAt: Date | null; reminderCount: number;
  rsvpStatus: RsvpStatus; attendingCount: number | null; rsvpUpdatedAt: Date | null;
  createdAt: Date; updatedAt: Date;
};
type ReadRow = Omit<GuestRow, "invitationToken" | "emailNormalized">;
const privateFields = { invitationToken: 0, emailNormalized: 0 } as const;

export async function guestStore(id: string) {
  const { db, client } = await getWeddingStore();
  return { client, db, weddingId: new ObjectId(id), guests: db.collection<GuestRow>("guests"), events: db.collection<EventRow>("events") };
}
type Store = Awaited<ReturnType<typeof guestStore>>;

export async function guestEvents(store: Store, ids?: ObjectId[]): Promise<GuestEvent[]> {
  const rows = await store.events.find({
    weddingId: store.weddingId, ...(ids && { _id: { $in: ids } }),
  }, { projection: { name: 1, type: 1, startsAt: 1, endsAt: 1, archivedAt: 1, venueName: 1 } }).sort({ startsAt: 1, _id: 1 }).toArray();
  return rows.map(row => ({
    id: row._id.toHexString(), name: row.name, type: row.type, startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt?.toISOString() ?? null, archivedAt: row.archivedAt?.toISOString() ?? null, venueName: row.venueName,
  }));
}

function serialize(row: ReadRow, events: GuestEvent[]): Guest {
  const invitedEventIds = row.invitedEventIds.map(id => id.toHexString());
  return {
    id: row._id.toHexString(), name: row.name, email: row.email ?? "", phone: row.phone ?? "",
    maxGuests: row.maxGuests, notes: row.notes ?? "", invitedEventIds,
    invitedEvents: events.filter(event => invitedEventIds.includes(event.id)),
    rsvpStatus: row.rsvpStatus, attendingCount: row.attendingCount ?? null,
    invitationSentAt: row.invitationSentAt?.toISOString() ?? null,
    lastReminderSentAt: row.lastReminderSentAt?.toISOString() ?? null, reminderCount: row.reminderCount ?? 0, updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listGuests(store: Store, query: URLSearchParams, events?: GuestEvent[], guestIds?: ObjectId[]): Promise<GuestList> {
  const { page, limit, search, rsvp, eventId, sent } = guestQuery(query);
  const filter: Filter<GuestRow> = { weddingId: store.weddingId };
  if (guestIds) filter._id = { $in: guestIds };
  if (rsvp) filter.rsvpStatus = rsvp;
  if (eventId) filter.invitedEventIds = eventId;
  if (sent !== null) filter.invitationSentAt = sent === "true" ? { $ne: null } : null;
  if (search) {
    const literal = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: literal }, { emailNormalized: literal }, { phone: literal }];
  }
  const [total, rows] = await Promise.all([
    store.guests.countDocuments(filter),
    store.guests.find<ReadRow>(filter, { projection: privateFields })
      .sort({ name: 1, _id: 1 }).collation({ locale: "en", strength: 2 })
      .skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  const related = events ?? await guestEvents(store, rows.flatMap(row => row.invitedEventIds));
  return { data: rows.map(row => serialize(row, related)), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function guestSummary(id: string): Promise<GuestSummary> {
  const store = await guestStore(id);
  const totals = await store.guests.aggregate<GuestSummary>([
    { $match: { weddingId: store.weddingId } },
    { $group: { _id: null, groups: { $sum: 1 }, capacity: { $sum: "$maxGuests" }, invitationsSent: { $sum: { $cond: [{ $ne: [{ $ifNull: ["$invitationSentAt", null] }, null] }, 1, 0] } } } },
    { $project: { _id: 0 } },
  ]).next();
  return totals ?? { groups: 0, capacity: 0, invitationsSent: 0 };
}

const missing = () => new WeddingError(404, "NOT_FOUND", "This guest is unavailable.");
const conflict = () => new WeddingError(409, "CONFLICT", "This guest changed. Reload before continuing.");
async function find(store: Store, id: string) {
  if (!ObjectId.isValid(id)) throw missing();
  const row = await store.guests.findOne<ReadRow>(
    { weddingId: store.weddingId, _id: new ObjectId(id) }, { projection: privateFields },
  );
  if (!row) throw missing();
  return row;
}

export async function getGuest(store: Store, id: string) {
  const row = await find(store, id);
  return serialize(row, await guestEvents(store, row.invitedEventIds));
}

let indexes: Promise<string[]> | undefined;

export async function saveGuest(store: Store, payload: unknown, id?: string, revision?: string | null) {
  const previous = id ? await find(store, id) : null;
  if (previous && revision != null && revision !== JSON.stringify(previous.updatedAt.toISOString())) throw conflict();
  const previousIds = previous?.invitedEventIds.map(value => value.toHexString());
  const fields = guestInput(payload, previous ? serialize(previous, []) : undefined);
  if (fields.maxGuests < (previous?.attendingCount ?? 0)) {
    throw new WeddingError(400, "VALIDATION_ERROR", "Party size cannot be below recorded attendance.");
  }
  const invitedEventIds = fields.invitedEventIds.map(value => new ObjectId(value));
  const events = await guestEvents(store, invitedEventIds);
  const active = new Set(events.filter(event => !event.archivedAt).map(event => event.id));
  if (fields.invitedEventIds.some(eventId => !active.has(eventId) && !previousIds?.includes(eventId))) {
    throw new WeddingError(404, "NOT_FOUND", "Choose active events from this wedding.");
  }
  const now = new Date(Math.max(Date.now(), (previous?.updatedAt.getTime() ?? 0) + 1));
  const changes = { ...fields, invitedEventIds, emailNormalized: fields.email.toLowerCase(), updatedAt: now };
  if (previous) {
    const saved = await store.guests.findOneAndUpdate({
      weddingId: store.weddingId, _id: previous._id, updatedAt: previous.updatedAt,
      $or: [{ attendingCount: null }, { attendingCount: { $lte: fields.maxGuests } }],
    }, { $set: changes }, { projection: privateFields, returnDocument: "after" });
    if (!saved) throw conflict();
    return serialize(saved, events);
  }
  indexes ??= store.guests.createIndexes([
    { key: { invitationToken: 1 }, unique: true },
    { key: { weddingId: 1, name: 1, _id: 1 }, collation: { locale: "en", strength: 2 } },
    { key: { weddingId: 1, rsvpStatus: 1 } },
    { key: { weddingId: 1, invitedEventIds: 1 } },
  ]).catch(error => { indexes = undefined; throw error; });
  await indexes;
  const row: GuestRow = {
    ...changes, _id: new ObjectId(), weddingId: store.weddingId, invitationToken: randomBytes(32).toString("base64url"),
    invitationSentAt: null, lastReminderSentAt: null, reminderCount: 0,
    attendingCount: null, rsvpUpdatedAt: null, rsvpStatus: "PENDING", createdAt: now,
  };
  await store.guests.insertOne(row);
  return serialize(row, events);
}

export async function deleteGuest(store: Store, id: string, revision: string | null) {
  const row = await find(store, id);
  if (revision !== null && revision !== JSON.stringify(row.updatedAt.toISOString())) throw conflict();
  const session = store.client.startSession();
  try {
    await session.withTransaction(async () => {
      const result = await store.guests.deleteOne({ weddingId: store.weddingId, _id: row._id, updatedAt: row.updatedAt }, { session });
      if (!result.deletedCount) throw conflict();
      await store.db.collection("email_jobs").updateMany({ weddingId: store.weddingId, guestId: row._id, status: "PENDING" },
        { $set: { status: "CANCELLED", active: false, nextAttemptAt: null, updatedAt: new Date(), lastError: "Guest deleted." } }, { session });
    });
  } finally { await session.endSession(); }
  return { success: true };
}

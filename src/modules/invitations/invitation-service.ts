import "server-only";
import { createHmac } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { getAuthConfig } from "@/lib/auth-config";
import { getWeddingStore, WeddingError } from "@/modules/weddings/wedding-service";
import { guestStore, type GuestRow } from "@/modules/guests/guest-service";
import type { EventFields } from "@/modules/events/event";
import type { PublicInvitation, RsvpAnswer, RsvpSummary } from "./invitation";

const unavailable = () => new WeddingError(404, "NOT_FOUND", "This invitation link is unavailable.");
const conflict = () => new WeddingError(409, "CONFLICT", "Your invitation changed. Review the latest details and try again.");
const capacityError = () => new WeddingError(400, "PARTY_SIZE_CHANGED", "Choose a party size within your invitation limit.");

export function invitationOrigin() {
  const config = getAuthConfig();
  if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "Invitations are temporarily unavailable.");
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (!configured) return config.baseURL;
  try {
    const url = new URL(configured);
    if (url.origin !== config.baseURL || url.pathname !== "/" || url.search || url.hash || url.username || url.password) throw Error();
    return url.origin;
  } catch {
    throw new WeddingError(503, "SERVICE_UNAVAILABLE", "Invitations are temporarily unavailable.");
  }
}

export async function guestInvitationLink(weddingId: string, guestId: string) {
  if (!ObjectId.isValid(guestId)) throw unavailable();
  const store = await guestStore(weddingId);
  const guest = await store.guests.findOne(
    { weddingId: store.weddingId, _id: new ObjectId(guestId) }, { projection: { invitationToken: 1 } },
  );
  if (!guest || !validToken(guest.invitationToken)) throw unavailable();
  return { url: invitationOrigin() + "/invite/" + guest.invitationToken };
}

function validToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token) && Buffer.from(token, "base64url").toString("base64url") === token;
}

type PublicGuestRow = Pick<GuestRow, "_id" | "weddingId" | "name" | "maxGuests" | "rsvpStatus" | "attendingCount" | "invitedEventIds" | "updatedAt" | "rsvpUpdatedAt">;

async function resolve(token: string) {
  if (!validToken(token)) throw unavailable();
  const { db, weddings } = await getWeddingStore();
  const guests = db.collection<GuestRow>("guests");
  const guest = await guests.findOne<PublicGuestRow>({ invitationToken: token }, {
    projection: { weddingId: 1, name: 1, maxGuests: 1, rsvpStatus: 1, attendingCount: 1, invitedEventIds: 1, updatedAt: 1, rsvpUpdatedAt: 1 },
  });
  if (!guest) throw unavailable();
  const wedding = await weddings.findOne({ _id: guest.weddingId, status: "active" }, {
    projection: { brideName: 1, groomName: 1, primaryDate: 1, timezone: 1, title: 1, location: 1 },
  });
  if (!wedding) throw unavailable();
  return { db, guests, guest, wedding };
}

type EventRow = Omit<EventFields, "startsAt" | "endsAt"> & { startsAt: Date; endsAt?: Date | null; weddingId: ObjectId; archivedAt?: Date | null };

export async function publicInvitation(token: string): Promise<{ data: PublicInvitation; revision: string }> {
  const { db, guest, wedding } = await resolve(token);
  const events = await db.collection<EventRow>("events").find({
    _id: { $in: guest.invitedEventIds }, weddingId: guest.weddingId, archivedAt: null,
  }, { projection: { name: 1, type: 1, startsAt: 1, endsAt: 1, venueName: 1, address: 1, dressCode: 1, description: 1 } })
    .sort({ startsAt: 1, _id: 1 }).toArray();
  return {
    revision: guest.updatedAt.toISOString(),
    data: {
      guest: { name: guest.name, maxGuests: guest.maxGuests, rsvpStatus: guest.rsvpStatus, attendingCount: guest.attendingCount ?? null },
      wedding: {
        brideName: wedding.brideName, groomName: wedding.groomName, weddingDate: wedding.primaryDate,
        timeZone: wedding.timezone, title: wedding.title, location: wedding.location?.city,
      },
      events: events.map(event => ({
        name: event.name, type: event.type, startsAt: event.startsAt.toISOString(), endsAt: event.endsAt?.toISOString() ?? null,
        venueName: event.venueName, address: event.address, dressCode: event.dressCode, description: event.description,
      })),
    },
  };
}

export function readRsvp(input: unknown): RsvpAnswer {
  const invalid = () => new WeddingError(400, "VALIDATION_ERROR", "Choose an attendance response and valid party size.");
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 2 ||
    !Object.hasOwn(input, "status") || !Object.hasOwn(input, "attendingCount")) throw invalid();
  const { status, attendingCount } = input as Record<string, unknown>;
  if (status !== "ATTENDING" && status !== "NOT_ATTENDING") throw invalid();
  if (typeof attendingCount !== "number" || !Number.isSafeInteger(attendingCount) ||
    (status === "ATTENDING" ? attendingCount < 1 || attendingCount > 10000 : attendingCount !== 0)) throw invalid();
  return { status, attendingCount };
}

let ttlIndex: Promise<string> | undefined;
async function consumeQuota(db: Awaited<ReturnType<typeof getWeddingStore>>["db"], scope: string, minutes: number, ceiling: number) {
  const config = getAuthConfig();
  if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "Invitations are temporarily unavailable.");
  const counters = db.collection<{ _id: string; count: number; expiresAt: Date }>("rsvpRateLimits");
  ttlIndex ??= counters.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(error => { ttlIndex = undefined; throw error; });
  await ttlIndex;
  const duration = minutes * 60000;
  const window = Math.floor(Date.now() / duration);
  const id = createHmac("sha256", config.secret).update("rsvp:" + scope + ":" + window).digest("hex");
  try {
    await counters.updateOne({ _id: id, count: { $lt: ceiling } }, {
      $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * duration) },
    }, { upsert: true });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      // A concurrent first insertion can also produce a duplicate key. Retry without upsert.
      const result = await counters.updateOne({ _id: id, count: { $lt: ceiling } }, { $inc: { count: 1 } });
      if (result.matchedCount) return;
      throw new WeddingError(429, "RATE_LIMITED", "Too many responses. Please try again later.");
    }
    throw error;
  }
}

export async function submitRsvp(token: string, answer: RsvpAnswer, revision: string | null) {
  const { db, guests, guest } = await resolve(token);
  if (answer.attendingCount > guest.maxGuests) throw capacityError();
  await consumeQuota(db, "invitation:" + token, 15, 20);
  await consumeQuota(db, "global", 1, 300);
  const same = answer.status === guest.rsvpStatus && answer.attendingCount === guest.attendingCount;
  if (!same && revision !== null && revision !== JSON.stringify(guest.updatedAt.toISOString())) throw conflict();
  if (same) return { data: { ...answer, updatedAt: (guest.rsvpUpdatedAt ?? guest.updatedAt).toISOString() }, revision: guest.updatedAt.toISOString() };
  const now = new Date(Math.max(Date.now(), guest.updatedAt.getTime() + 1));
  const filter = {
    _id: guest._id, weddingId: guest.weddingId, invitationToken: token,
    updatedAt: guest.updatedAt, maxGuests: { $gte: answer.attendingCount },
  };
  const result = await guests.updateOne(filter, {
    $set: { rsvpStatus: answer.status, attendingCount: answer.attendingCount, rsvpUpdatedAt: now, updatedAt: now },
  });
  if (!result.matchedCount) {
    const latest = await resolve(token);
    if (answer.attendingCount > latest.guest.maxGuests) throw capacityError();
    throw conflict();
  }
  return { data: { ...answer, updatedAt: now.toISOString() }, revision: now.toISOString() };
}

export async function rsvpSummary(id: string): Promise<RsvpSummary> {
  const store = await guestStore(id);
  const row = await store.guests.aggregate<RsvpSummary>([
    { $match: { weddingId: store.weddingId } },
    { $group: {
      _id: null, totalGuests: { $sum: 1 },
      pendingInvitations: { $sum: { $cond: [{ $eq: ["$rsvpStatus", "PENDING"] }, 1, 0] } },
      attendingInvitations: { $sum: { $cond: [{ $eq: ["$rsvpStatus", "ATTENDING"] }, 1, 0] } },
      notAttendingInvitations: { $sum: { $cond: [{ $eq: ["$rsvpStatus", "NOT_ATTENDING"] }, 1, 0] } },
      totalPeopleAttending: { $sum: { $cond: [{ $eq: ["$rsvpStatus", "ATTENDING"] }, { $ifNull: ["$attendingCount", 0] }, 0] } },
    } },
    { $project: { _id: 0 } },
  ]).next();
  return row ?? { totalGuests: 0, pendingInvitations: 0, attendingInvitations: 0, notAttendingInvitations: 0, totalPeopleAttending: 0 };
}

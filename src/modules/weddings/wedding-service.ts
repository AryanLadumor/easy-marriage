import "server-only";

import { MongoNetworkError, MongoServerError, MongoServerSelectionError, ObjectId, type Collection } from "mongodb";
import { getAuth } from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-config";
import { getMongoConnection } from "@/lib/mongodb";
import type { MembershipRole, WeddingDetails, WeddingDetailsUpdate, WeddingInput } from "./wedding-input";

type WeddingRecord = WeddingDetails & {
  _id: ObjectId;
  description?: string;
  status: "active" | "archived";
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  membershipRevision?: number;
};

export type MembershipRecord = {
  _id: ObjectId;
  weddingId: ObjectId;
  userId: string;
  role: MembershipRole | "bride" | "groom" | "organizer";
  status: "active" | "revoked";
  joinedAt: Date;
};

export class WeddingError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type FailureCategory = "database_connection" | "session_lookup" | "membership_indexes" | "create_transaction" | "update_wedding";

export class WeddingOperationError extends Error {
  readonly category: FailureCategory;

  constructor(category: FailureCategory, error: unknown) {
    super("Wedding operation failed");
    this.category = error instanceof MongoNetworkError || error instanceof MongoServerSelectionError
      ? "database_connection"
      : category;
  }
}

async function getWeddingContext(headers: Headers, responseHeaders?: Headers) {
  const user = await getWeddingUser(headers, responseHeaders);
  if (!user) throw new WeddingError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!user.emailVerified) throw new WeddingError(403, "EMAIL_NOT_VERIFIED", "Verify your email to continue.");
  return { ...await getWeddingStore(), userId: user.id, viewerName: user.name };
}

export async function getWeddingStore() {
  const config = getAuthConfig();
  if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "The wedding workspace is temporarily unavailable.");
  const { client, db } = await getMongoConnection(config).catch((error: unknown) => {
    throw new WeddingOperationError("database_connection", error);
  });
  return {
    client,
    db,
    weddings: db.collection<WeddingRecord>("weddings"),
    memberships: db.collection<MembershipRecord>("memberships"),
  };
}

export async function getWeddingUser(headers: Headers, responseHeaders?: Headers) {
  if (!getAuthConfig()) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "The wedding workspace is temporarily unavailable.");
  const auth = await getAuth();
  // Server Components can read sessions, but only a writable response can renew the cookie.
  const result = await auth?.api.getSession({
    headers,
    query: { disableRefresh: !responseHeaders },
    returnHeaders: true,
  }).catch((error: unknown) => {
    if (error instanceof Error && "statusCode" in error && error.statusCode === 401) return null;
    throw new WeddingOperationError("session_lookup", error instanceof Error ? error.cause ?? error : error);
  });
  if (result && responseHeaders) {
    for (const cookie of result.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);
  }
  return result?.response?.user ?? null;
}

let membershipIndexes: Promise<string[]> | undefined;

export function ensureMembershipIndexes(memberships: Collection<MembershipRecord>) {
  // Ensure the constraints before the first write. MongoDB reuses existing indexes.
  membershipIndexes ??= memberships.createIndexes([
    {
      name: "one_active_wedding_per_user",
      key: { userId: 1 },
      unique: true,
      partialFilterExpression: { status: "active" },
    },
  ]).catch((error: unknown) => {
    membershipIndexes = undefined;
    throw new WeddingOperationError("membership_indexes", error);
  });
  return membershipIndexes;
}

function weddingDetails(wedding: WeddingRecord) {
  return {
    id: wedding._id.toHexString(),
    brideName: wedding.brideName,
    groomName: wedding.groomName,
    primaryDate: wedding.primaryDate,
    timezone: wedding.timezone,
    ...(wedding.title ? { title: wedding.title } : {}),
    ...(wedding.location?.city ? { location: { city: wedding.location.city } } : {}),
    ...(wedding.description !== undefined ? { description: wedding.description } : {}),
    status: wedding.status,
  };
}

function alreadyHasWedding() {
  return new WeddingError(409, "WEDDING_ALREADY_EXISTS", "You already have a wedding workspace.");
}

export async function createWedding(headers: Headers, input: WeddingInput, responseHeaders: Headers) {
  const { userId, client, weddings, memberships } = await getWeddingContext(headers, responseHeaders);
  await ensureMembershipIndexes(memberships);

  const now = new Date();
  const wedding: WeddingRecord = {
    _id: new ObjectId(),
    ...input,
    status: "active",
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
  };
  const membership: MembershipRecord = {
    _id: new ObjectId(),
    weddingId: wedding._id,
    userId,
    role: "admin",
    status: "active",
    joinedAt: now,
  };

  try {
    await client.withSession((session) => session.withTransaction(async () => {
      if (await memberships.findOne({ userId, status: "active" }, { session, projection: { _id: 1 } })) {
        throw alreadyHasWedding();
      }
      await weddings.insertOne(wedding, { session });
      await memberships.insertOne(membership, { session });
    }));
  } catch (error) {
    if (error instanceof WeddingError) throw error;
    if (error instanceof MongoServerError && error.code === 11000 &&
      await memberships.findOne({ userId, status: "active" }, { projection: { _id: 1 } })) {
      throw alreadyHasWedding();
    }
    throw new WeddingOperationError("create_transaction", error);
  }

  return {
    wedding: weddingDetails(wedding),
    membership: { id: membership._id.toHexString(), role: membership.role },
  };
}

export async function updateCurrentWedding(
  headers: Headers,
  expectedWeddingId: string,
  changes: WeddingDetailsUpdate,
  responseHeaders: Headers,
) {
  const { userId, weddings, memberships } = await getWeddingContext(headers, responseHeaders);
  const membership = await memberships.findOne({
    userId, status: "active", role: { $in: ["admin", "manager", "bride", "groom", "organizer"] },
  });
  if (!membership) throw new WeddingError(404, "WEDDING_NOT_FOUND", "You don’t have a wedding workspace yet.");
  if (membership.weddingId.toHexString() !== expectedWeddingId) {
    throw new WeddingError(409, "WEDDING_CHANGED", "This form is for a different wedding. Reopen Edit details from your current workspace.");
  }

  const { location, ...details } = changes;
  const wedding = await weddings.findOneAndUpdate(
    { _id: membership.weddingId, status: "active" },
    { $set: { ...details, ...(location ? { "location.city": location.city } : {}), updatedAt: new Date() } },
    { returnDocument: "after" },
  ).catch((error: unknown) => {
    throw new WeddingOperationError("update_wedding", error);
  });
  if (!wedding) throw new WeddingError(404, "WEDDING_NOT_FOUND", "Your wedding workspace is unavailable.");
  return weddingDetails(wedding);
}

export async function getCurrentWedding(headers: Headers, responseHeaders?: Headers) {
  const { userId, viewerName, weddings, memberships } = await getWeddingContext(headers, responseHeaders);
  const membership = await memberships.findOne({
    userId, status: "active", role: { $in: ["admin", "manager", "bride", "groom", "organizer"] },
  });
  if (!membership) return null;

  const wedding = await weddings.findOne({ _id: membership.weddingId, status: "active" });
  if (!wedding) throw new WeddingError(404, "WEDDING_NOT_FOUND", "Your wedding workspace is unavailable.");

  const admins = await memberships.find({
    weddingId: membership.weddingId,
    status: "active",
    role: { $in: ["admin", "bride", "groom"] },
  }, { projection: { userId: 1 } }).toArray();

  return {
    wedding: weddingDetails(wedding),
    membershipId: membership._id.toHexString(),
    membership: { role: membershipRole(membership.role) },
    admins: admins.map(({ userId: adminId }) => ({ role: "admin" as const, isYou: adminId === userId })),
    viewerName,
  };
}

export function membershipRole(role: MembershipRecord["role"]): MembershipRole {
  return role === "manager" || role === "organizer" ? "manager" : "admin";
}

import "server-only";

import { createHmac } from "node:crypto";
import { MongoServerError, ObjectId, type ClientSession } from "mongodb";
import { getAuthConfig } from "@/lib/auth-config";
import { sendTransactionalEmail } from "@/lib/transactional-email";
import { hashInviteToken, memberInvitations, validInviteToken, type MemberInvitationRecord } from "./member-invitation-store";
import { normalizeMemberEmail, roleLabels } from "./member-input";
import { ensureMembershipIndexes, getWeddingStore, getWeddingUser, membershipRole, WeddingError } from "./wedding-service";
import type { MembershipRole } from "./wedding-input";

const adminRoles = ["admin", "bride", "groom"] as const;
const memberRoles = [...adminRoles, "manager", "organizer"] as const;
const inviteLifetime = 7 * 24 * 60 * 60 * 1000;
const sendLease = 30_000;
const sendRetryWindow = 23 * 60 * 60 * 1000;
type Store = Awaited<ReturnType<typeof getWeddingStore>>;
let invitationIndexes: Promise<string[]> | undefined;

function ensureInvitationIndexes(store: Store) {
  invitationIndexes ??= memberInvitations(store.db).createIndexes([
    { key: { tokenHash: 1 }, unique: true, name: "unique_member_invitation_token" },
    {
      key: { weddingId: 1, email: 1 }, unique: true, name: "one_pending_member_invitation",
      partialFilterExpression: { status: "pending" },
    },
  ]).catch(error => {
    invitationIndexes = undefined;
    throw error;
  });
  return invitationIndexes;
}

function objectId(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new WeddingError(404, "NOT_FOUND", "This item was not found.");
  return new ObjectId(id);
}

function unavailableInvite() {
  return new WeddingError(404, "INVALID_TOKEN", "This invitation is no longer valid. Ask an Admin for a new invitation.");
}

async function verifiedUser(headers: Headers, response?: Headers) {
  const user = await getWeddingUser(headers, response);
  if (!user) throw new WeddingError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!user.emailVerified) throw new WeddingError(403, "EMAIL_NOT_VERIFIED", "Verify your email before continuing.");
  return user;
}

async function activeMember(store: Store, userId: string, session?: ClientSession) {
  return store.memberships.findOne({
    userId, status: "active", role: { $in: [...memberRoles] },
  }, { session });
}

async function memberContext(headers: Headers, response?: Headers, adminOnly = true) {
  const user = await verifiedUser(headers, response);
  const store = await getWeddingStore();
  const member = await activeMember(store, user.id);
  if (!member || (adminOnly && membershipRole(member.role) !== "admin")) {
    throw new WeddingError(403, "FORBIDDEN", "Only wedding Admins can manage members.");
  }
  const wedding = await store.weddings.findOne({ _id: member.weddingId, status: "active" });
  if (!wedding) throw new WeddingError(404, "WEDDING_NOT_FOUND", "This wedding is unavailable.");
  return { store, user, wedding };
}

async function lockWedding(store: Store, weddingId: ObjectId, session: ClientSession) {
  const wedding = await store.weddings.findOneAndUpdate(
    { _id: weddingId, status: "active" },
    { $inc: { membershipRevision: 1 } },
    { session, returnDocument: "after" },
  );
  if (!wedding) throw new WeddingError(404, "WEDDING_NOT_FOUND", "This wedding is unavailable.");
  return wedding;
}

async function asAdmin<T>(
  headers: Headers,
  response: Headers,
  action: (store: Store, weddingId: ObjectId, userId: string, session: ClientSession) => Promise<T>,
) {
  const { store, user, wedding } = await memberContext(headers, response);
  await ensureInvitationIndexes(store);
  return store.client.withSession(session => session.withTransaction(async () => {
    await lockWedding(store, wedding._id, session);
    const admin = await activeMember(store, user.id, session);
    if (!admin || !admin.weddingId.equals(wedding._id) || membershipRole(admin.role) !== "admin") {
      throw new WeddingError(403, "FORBIDDEN", "Only wedding Admins can manage members.");
    }
    return action(store, wedding._id, user.id, session);
  }));
}

function invitationSummary(invitation: MemberInvitationRecord) {
  return {
    id: invitation._id.toHexString(),
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt.toISOString(),
    deliveryStatus: invitation.deliveryStatus,
  };
}

async function roster(store: Store, weddingId: ObjectId, userId: string) {
  const entries = await store.memberships.find({
    weddingId, status: "active", role: { $in: [...memberRoles] },
  }).sort({ joinedAt: 1, _id: 1 }).toArray();
  const ids = entries.flatMap(({ userId: id }) => /^[a-f\d]{24}$/i.test(id) ? [id, new ObjectId(id)] : [id]);
  const users = await store.db.collection<{ _id: ObjectId | string; name: string; email: string }>("user")
    .find({ _id: { $in: ids } }, { projection: { name: 1, email: 1 } }).toArray();
  const byId = new Map(users.map(user => [String(user._id), user]));
  return entries.map(member => {
    const user = byId.get(member.userId);
    return {
      membershipId: member._id.toHexString(),
      joinedAt: member.joinedAt.toISOString(),
      user: { id: member.userId, name: user?.name || "Wedding member", email: user?.email || "" },
      role: membershipRole(member.role),
      isYou: member.userId === userId,
    };
  });
}

async function pendingInvitations(store: Store, weddingId: ObjectId) {
  return (await memberInvitations(store.db)
    .find({ weddingId, status: "pending", expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1, _id: -1 }).toArray()).map(invitationSummary);
}

export async function listWeddingMembers(headers: Headers, response: Headers) {
  const { store, user, wedding } = await memberContext(headers, response, false);
  return (await roster(store, wedding._id, user.id)).map(({ membershipId, joinedAt, user, role }) => ({
    membershipId, joinedAt, user, role: role.toUpperCase(),
  }));
}

export async function listMemberInvitations(headers: Headers, response: Headers) {
  const { store, wedding } = await memberContext(headers, response);
  return pendingInvitations(store, wedding._id);
}

export async function getMemberSettings(headers: Headers) {
  const { store, user, wedding } = await memberContext(headers);
  const [members, invitations] = await Promise.all([
    roster(store, wedding._id, user.id),
    pendingInvitations(store, wedding._id),
  ]);
  return { weddingName: `${wedding.groomName} & ${wedding.brideName}`, accountName: user.name, members, invitations };
}

function invitationEmailConfig() {
  const config = getAuthConfig();
  if (!config) throw new WeddingError(503, "SERVICE_UNAVAILABLE", "Member invitations are temporarily unavailable.");
  if (!config.emailDelivery.outbox && !config.emailDelivery.resend) {
    throw new WeddingError(503, "EMAIL_UNAVAILABLE", "Invitation email is temporarily unavailable.");
  }
  return config;
}

function invitationToken(id: ObjectId, secret: string) {
  return createHmac("sha256", secret).update(`easy-marriage:member-invitation:${id.toHexString()}`).digest("base64url");
}

export async function inviteMember(headers: Headers, response: Headers, email: string, role: MembershipRole) {
  const config = invitationEmailConfig();
  const invitation = await asAdmin(headers, response, async (store, weddingId, actor, session) => {
    const invites = memberInvitations(store.db);
    const now = new Date();
    const account = await store.db.collection("user").findOne({ email }, { session, projection: { _id: 1 } });
    if (account && await store.memberships.findOne({
      weddingId, status: "active", userId: String(account._id),
    }, { session })) {
      throw new WeddingError(409, "EXISTING_MEMBER", "This email already belongs to a wedding member.");
    }

    await invites.updateOne({ weddingId, email, status: "pending", expiresAt: { $lte: now } },
      { $set: { status: "expired" } }, { session });
    if (await invites.findOne({ weddingId, email, status: "pending" }, { session })) {
      throw new WeddingError(409, "PENDING_INVITATION", "This email already has a pending invitation.");
    }

    const id = new ObjectId();
    const record: MemberInvitationRecord = {
      _id: id, weddingId, email, role, status: "pending", deliveryStatus: "sending",
      invitedBy: actor, createdAt: now, deliveryAttemptAt: now,
      expiresAt: new Date(now.getTime() + inviteLifetime), tokenHash: hashInviteToken(invitationToken(id, config.secret)),
    };
    await invites.insertOne(record, { session });
    return record;
  });
  return deliverInvitation(invitation, config);
}

export async function retryMemberInvitation(headers: Headers, response: Headers, id: string) {
  const config = invitationEmailConfig();
  const _id = objectId(id);
  const invitation = await asAdmin(headers, response, async (store, weddingId, _actor, session) => {
    const now = new Date();
    const invites = memberInvitations(store.db);
    const filter = { _id, weddingId, status: "pending" as const, expiresAt: { $gt: now } };
    const original = await invites.findOne(filter, { session });
    if (!original) throw unavailableInvite();
    if (original.deliveryStatus === "sent") {
      throw new WeddingError(409, "INVITATION_ALREADY_SENT", "This invitation has already been sent.");
    }
    if (now.getTime() - original.createdAt.getTime() > sendRetryWindow ||
      original.tokenHash !== hashInviteToken(invitationToken(original._id, config.secret))) {
      throw new WeddingError(409, "REVOKE_FIRST", "Revoke the earlier invitation before sending a new one.");
    }
    if (original.deliveryStatus === "sending" && now.getTime() - original.deliveryAttemptAt.getTime() < sendLease) {
      throw new WeddingError(409, "INVITATION_SENDING", "This invitation is still sending. Check again shortly.");
    }
    await invites.updateOne(filter, { $set: { deliveryStatus: "sending", deliveryAttemptAt: now } }, { session });
    return { ...original, deliveryStatus: "sending" as const, deliveryAttemptAt: now };
  });
  return deliverInvitation(invitation, config);
}

async function deliverInvitation(invitation: MemberInvitationRecord, config: ReturnType<typeof invitationEmailConfig>) {
  const { db } = await getWeddingStore();
  const invites = memberInvitations(db);
  const claim = { _id: invitation._id, status: "pending" as const, deliveryAttemptAt: invitation.deliveryAttemptAt };
  if (!await invites.findOne({ ...claim, expiresAt: { $gt: new Date() } }, { projection: { _id: 1 } })) throw unavailableInvite();
  try {
    await sendTransactionalEmail({
      kind: "invitations",
      to: invitation.email,
      subject: "You’re invited to a wedding workspace on EasyMarriage",
      text: `You’ve been invited to help plan a wedding as a ${roleLabels[invitation.role]}. Open this private link to accept using the invited email address. Your link expires in seven days.\n\n${config.baseURL}/member-invitations#${invitationToken(invitation._id, config.secret)}`,
      idempotencyKey: `member-invitation/${invitation._id.toHexString()}`,
    }, config.emailDelivery);
  } catch {
    await invites.updateOne(claim, { $set: { deliveryStatus: "failed" } });
    throw new WeddingError(503, "EMAIL_FAILED", "Couldn’t send the invitation. Use Retry delivery under Pending invitations.");
  }
  await invites.updateOne(claim, { $set: { deliveryStatus: "sent" } });
  return invitationSummary({ ...invitation, deliveryStatus: "sent" });
}

export async function revokeMemberInvitation(headers: Headers, response: Headers, id: string) {
  const _id = objectId(id);
  await asAdmin(headers, response, async (store, weddingId, _actor, session) => {
    const result = await memberInvitations(store.db).updateOne(
      { _id, weddingId, status: "pending", expiresAt: { $gt: new Date() } },
      { $set: { status: "revoked" } }, { session },
    );
    if (!result.matchedCount) throw new WeddingError(404, "NOT_FOUND", "This invitation is no longer pending.");
  });
}

async function findInvitation(store: Store, token: unknown, session?: ClientSession) {
  if (!validInviteToken(token)) throw unavailableInvite();
  const invite = await memberInvitations(store.db).findOne({ tokenHash: hashInviteToken(token) }, { session });
  if (!invite || invite.status === "revoked" || invite.status === "expired" ||
    (invite.status === "pending" && invite.expiresAt <= new Date())) throw unavailableInvite();
  return invite;
}

export async function getInvitationDetails(token: unknown) {
  const store = await getWeddingStore();
  const invite = await findInvitation(store, token);
  const wedding = await store.weddings.findOne({ _id: invite.weddingId, status: "active" });
  if (!wedding) throw unavailableInvite();
  return { invite, wedding, store };
}

async function resolveInvitationView(headers: Headers, token: unknown) {
  const { invite, wedding, store } = await getInvitationDetails(token);
  const user = await getWeddingUser(headers);
  const member = user ? await activeMember(store, user.id) : null;
  if (invite.status === "accepted" && (invite.acceptedBy !== user?.id || !member?.weddingId.equals(invite.weddingId))) {
    throw unavailableInvite();
  }
  const view = {
    invitationId: invite._id.toHexString(), weddingName: `${wedding.groomName} & ${wedding.brideName}`,
    email: invite.email, role: invite.role, signedInEmail: user?.email,
    state: invite.status === "accepted" ? "joined"
      : !user ? "signed-out"
      : normalizeMemberEmail(user.email) !== invite.email ? "mismatch"
      : !user.emailVerified ? "unverified"
      : member ? "already-member"
      : "ready",
  } as const;
  return { view, store, wedding };
}

export async function getPublicInvitation(headers: Headers, token: unknown) {
  const { view, wedding } = await resolveInvitationView(headers, token);
  return {
    email: view.email,
    role: view.role.toUpperCase(),
    wedding: { brideName: wedding.brideName, groomName: wedding.groomName, weddingDate: wedding.primaryDate },
    requiresLogin: view.state === "signed-out" || view.state === "mismatch" || view.state === "unverified",
  };
}

export async function getInvitationPageView(headers: Headers, token: unknown) {
  const { view, store } = await resolveInvitationView(headers, token);
  if (view.state !== "signed-out") return { ...view, state: view.state };

  const account = await store.db.collection<{ email: string; emailVerified: boolean }>("user")
    .findOne({ email: view.email }, { projection: { _id: 0, emailVerified: 1 } });
  const state = !account ? "create-account" : account.emailVerified ? "sign-in" : "unverified";
  return { ...view, state };
}

export async function acceptMemberInvitation(headers: Headers, response: Headers, token: unknown, expectedInvitationId?: string) {
  const user = await verifiedUser(headers, response);
  const store = await getWeddingStore();
  const initial = await findInvitation(store, token);
  if (expectedInvitationId && initial._id.toHexString() !== expectedInvitationId) {
    throw new WeddingError(409, "INVITATION_CHANGED", "Another invitation was opened. Reopen the original email link before accepting.");
  }
  await ensureMembershipIndexes(store.memberships);
  const alreadyMember = () => new WeddingError(409, "ALREADY_HAS_WEDDING", "Your account already belongs to a wedding workspace.");
  try {
    return await store.client.withSession(session => session.withTransaction(async () => {
      await lockWedding(store, initial.weddingId, session);
      const invite = await findInvitation(store, token, session);
      if (normalizeMemberEmail(user.email) !== invite.email) {
        throw new WeddingError(403, "INVITATION_EMAIL_MISMATCH", "Sign in with the email address on this invitation.");
      }
      const membership = await activeMember(store, user.id, session);
      if (invite.status === "accepted") {
        if (invite.acceptedBy === user.id && membership?.weddingId.equals(invite.weddingId)) {
          return { role: membershipRole(membership.role) };
        }
        throw unavailableInvite();
      }
      if (membership) throw alreadyMember();

      const now = new Date();
      const claimed = await memberInvitations(store.db).updateOne(
        { _id: invite._id, status: "pending", expiresAt: { $gt: now } },
        { $set: { status: "accepted", acceptedBy: user.id, acceptedAt: now } }, { session },
      );
      if (!claimed.matchedCount) throw unavailableInvite();
      await store.memberships.insertOne({
        _id: new ObjectId(), weddingId: invite.weddingId, userId: user.id,
        status: "active", role: invite.role, joinedAt: now,
      }, { session });
      return { role: invite.role };
    }));
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) throw alreadyMember();
    throw error;
  }
}

export async function changeMemberAccess(headers: Headers, response: Headers, id: string, role: MembershipRole | null) {
  const _id = objectId(id);
  return asAdmin(headers, response, async (store, weddingId, _actor, session) => {
    const filter = { _id, weddingId, status: "active" as const };
    const member = await store.memberships.findOne(filter, { session });
    if (!member) throw new WeddingError(404, "NOT_FOUND", "This member no longer has access.");
    if (membershipRole(member.role) === "admin" && role !== "admin" &&
      !await store.memberships.findOne({
        _id: { $ne: _id }, weddingId, status: "active", role: { $in: [...adminRoles] },
      }, { session, projection: { _id: 1 } })) {
      throw new WeddingError(409, "LAST_ADMIN", "This wedding needs at least one Admin. Make another member an Admin first.");
    }
    await store.memberships.updateOne(filter, { $set: role ? { role } : { status: "revoked" } }, { session });
    return { isYou: member.userId === _actor };
  });
}

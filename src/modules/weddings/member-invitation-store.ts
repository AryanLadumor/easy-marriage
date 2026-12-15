import "server-only";

import { createHash } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import { getAuthConfig } from "@/lib/auth-config";
import { getMongoConnection } from "@/lib/mongodb";
import type { MembershipRole } from "./wedding-input";

export const memberInviteCookie = "easy-marriage-member-invite";
export const acceptInvitationPath = "/member-invitations/accept";
export const invitationLoginPath = "/login?invitation=1";
export const invitationSignupPath = "/signup?invitation=1";

export type MemberInvitationRecord = {
  _id: ObjectId;
  weddingId: ObjectId;
  email: string;
  role: MembershipRole;
  tokenHash: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: Date;
  createdAt: Date;
  invitedBy: string;
  deliveryAttemptAt: Date;
  deliveryStatus: "sending" | "sent" | "failed";
  acceptedBy?: string;
  acceptedAt?: Date;
};

export function memberInvitations(db: Db) {
  return db.collection<MemberInvitationRecord>("wedding_member_invitations");
}

export function validInviteToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteTokenFromHeaders(headers: Headers | undefined) {
  const cookie = headers?.get("cookie")?.match(/(?:^|;\s*)easy-marriage-member-invite=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
  return cookie;
}

export async function canRegisterInvitedMember(email: string, headers?: Headers) {
  const token = inviteTokenFromHeaders(headers);
  const config = getAuthConfig();
  if (!token || !config) return false;
  const { db } = await getMongoConnection(config);
  const invitation = await memberInvitations(db).findOne({
    tokenHash: hashInviteToken(token),
    email: email.trim().toLowerCase(),
    status: "pending",
    expiresAt: { $gt: new Date() },
  });
  if (!invitation) return false;
  return Boolean(await db.collection("weddings").findOne({ _id: invitation.weddingId, status: "active" }));
}

import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { MongoServerError, ObjectId, type ClientSession, type Filter } from "mongodb";
import { getAuthConfig } from "@/lib/auth-config";
import { EmailDeliveryError, sendTransactionalEmail } from "@/lib/transactional-email";
import { getWeddingStore, WeddingError } from "@/modules/weddings/wedding-service";
import { type GuestRow } from "@/modules/guests/guest-service";
import { isGuestEmailValid } from "@/modules/guests/guest";
import { invitationOrigin } from "@/modules/invitations/invitation-service";
import { guestEmail, type EmailSnapshot } from "./email-template";
import type { EmailBatch, EmailBatchRow, EmailKind, EmailPreview, EmailScope, EmailState, EmailSummary, JobStatus } from "./email";

export type EmailJob = {
  _id: ObjectId; weddingId: ObjectId; guestId: ObjectId; type: EmailKind;
  recipientEmail: string; guestName: string; status: JobStatus; active: boolean;
  batchId: string; idempotencyKey: string; selectionKey: string; onlyUnsent?: boolean; attempts: number; firstAttemptAt?: Date; uncertain?: boolean;
  nextAttemptAt: Date | null; lockedAt: Date | null; lockId: string | null;
  sentAt?: Date; providerMessageId?: string | null; lastError?: string;
  snapshot?: EmailSnapshot; createdAt: Date; updatedAt: Date;
};

const retryWindow = 23 * 60 * 60 * 1000;
const lockDuration = 2 * 60 * 1000;
const maxAttempts = 3;
const expiredLockCutoff = (now: Date) => new Date(now.getTime() - lockDuration);
let indexes: Promise<unknown> | undefined;

type EmailRequest = {
  weddingId: ObjectId; batchId: string; type: EmailKind; selectionKey: string;
  jobsCreated: number; skipped?: number; createdAt: Date;
};

async function storeJobs() {
  const store = await getWeddingStore();
  return { ...store, jobs: store.db.collection<EmailJob>("email_jobs"), requests: store.db.collection<EmailRequest>("email_requests"), guests: store.db.collection<GuestRow>("guests") };
}

async function ensureIndexes(store: Awaited<ReturnType<typeof storeJobs>>) {
  indexes ??= Promise.all([store.requests.createIndex({ weddingId: 1, batchId: 1 }, { unique: true }), store.jobs.createIndexes([
    { key: { idempotencyKey: 1 }, unique: true },
    { key: { weddingId: 1, guestId: 1, type: 1 }, unique: true, partialFilterExpression: { active: true } },
    { key: { weddingId: 1, batchId: 1, createdAt: 1 } },
    { key: { status: 1, nextAttemptAt: 1 } },
    { key: { status: 1, lockedAt: 1 } },
  ])]).catch(error => { indexes = undefined; throw error; });
  await indexes;
}

const unavailable = () => new WeddingError(404, "NOT_FOUND", "This email operation is unavailable.");
const invalid = (message: string) => new WeddingError(400, "VALIDATION_ERROR", message);
const duplicate = (error: unknown) => error instanceof MongoServerError && error.code === 11000;

export function readSelection(value: unknown, type: EmailKind): EmailScope {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid("Choose who should receive the email.");
  const { scope, guestIds } = value as Record<string, unknown>;
  if (scope === "SELECTED" && Array.isArray(guestIds) && guestIds.length && guestIds.length <= 1000 &&
    guestIds.every(id => typeof id === "string" && ObjectId.isValid(id))) {
    return { scope, guestIds: [...new Set(guestIds.map(id => id.toLowerCase()))] };
  }
  if ((scope === "ALL_UNSENT" && type === "GUEST_INVITATION") || (scope === "ALL_PENDING_RSVP" && type === "RSVP_REMINDER")) return { scope };
  throw invalid("Choose a valid email selection.");
}

export function batchId(value?: string | null) {
  if (value == null) return randomUUID();
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value)) throw invalid("Invalid email request ID.");
  return value.toLowerCase();
}

function eligibleEmail(guest: Pick<GuestRow, "email">) {
  return !!guest.email?.trim() && isGuestEmailValid(guest.email);
}

async function selection(store: Awaited<ReturnType<typeof storeJobs>>, id: ObjectId, type: EmailKind, scope: EmailScope, session?: ClientSession) {
  const filter: Filter<GuestRow> = { weddingId: id };
  if (scope.scope === "SELECTED") filter._id = { $in: scope.guestIds.map(value => new ObjectId(value)) };
  if (scope.scope === "ALL_UNSENT") filter.invitationSentAt = null;
  if (scope.scope === "ALL_PENDING_RSVP") filter.rsvpStatus = "PENDING";
  const rows = await store.guests.find(filter, { session, projection: { name: 1, email: 1, invitationSentAt: 1, rsvpStatus: 1 } }).sort({ _id: 1 }).toArray();
  const active = await store.jobs.find({ weddingId: id, type, active: true }, { session, projection: { guestId: 1 } }).toArray();
  if (scope.scope === "SELECTED" && rows.length !== scope.guestIds.length) throw unavailable();
  const locked = new Set(active.map(row => row.guestId.toHexString()));
  const preview: EmailPreview = { total: rows.length, eligible: 0, missingEmail: 0, skipped: 0, alreadySent: 0 };
  const eligible = rows.filter(guest => {
    if (!eligibleEmail(guest)) { preview.missingEmail++; return false; }
    if (locked.has(guest._id.toHexString()) || (type === "RSVP_REMINDER" && guest.rsvpStatus !== "PENDING")) {
      preview.skipped++; return false;
    }
    if (scope.scope === "ALL_UNSENT" && guest.invitationSentAt) { preview.alreadySent++; return false; }
    preview.eligible++;
    return true;
  });
  return { eligible, preview };
}

export async function previewEmails(weddingId: string, type: EmailKind, scope: EmailScope) {
  return (await selection(await storeJobs(), new ObjectId(weddingId), type, scope)).preview;
}

export async function queueEmails(weddingId: string, type: EmailKind, scope: EmailScope, requestedBatch: string) {
  const config = getAuthConfig();
  if (!config || (!config.emailDelivery.resend && !config.emailDelivery.outbox)) {
    throw new WeddingError(503, "EMAIL_UNAVAILABLE", "Email delivery is not configured.");
  }
  // Validate configured origin before creating jobs.
  invitationOrigin();
  const store = await storeJobs();
  const id = new ObjectId(weddingId);
  await ensureIndexes(store);
  const selectionKey = createHash("sha256").update(scope.scope + (scope.scope === "SELECTED" ? ":" + [...scope.guestIds].sort().join(",") : "")).digest("hex");
  const filter = { weddingId: id, batchId: requestedBatch };
  const session = store.client.startSession();
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await session.withTransaction(async () => {
          const previous = await store.requests.findOne(filter, { session });
          if (previous) {
            if (previous.type !== type || previous.selectionKey !== selectionKey) throw invalid("This request ID has already been used.");
            return { batchId: requestedBatch, jobsCreated: previous.jobsCreated, skipped: previous.skipped };
          }

          const now = new Date();
          // Reserve the request and commit its jobs together. A failed enqueue releases the reservation.
          await store.requests.insertOne({ ...filter, type, selectionKey, jobsCreated: 0, createdAt: now }, { session });

          // Preserve request IDs from batches created before reservations were introduced.
          const legacy = await store.jobs.find(filter, { session, projection: { type: 1, selectionKey: 1 } }).toArray();
          if (legacy.length) {
            if (legacy.some(job => job.type !== type || job.selectionKey !== selectionKey)) throw invalid("This request ID has already been used.");
            await store.requests.updateOne(filter, { $set: { jobsCreated: legacy.length } }, { session });
            return { batchId: requestedBatch, jobsCreated: legacy.length, skipped: undefined };
          }

          const { eligible, preview } = await selection(store, id, type, scope, session);
          const jobs: EmailJob[] = eligible.map(guest => ({
            _id: new ObjectId(), weddingId: id, guestId: guest._id, type, recipientEmail: guest.email.trim(),
            guestName: guest.name, status: "PENDING", active: true, batchId: requestedBatch, selectionKey, onlyUnsent: scope.scope === "ALL_UNSENT",
            idempotencyKey: "guest-email:" + requestedBatch + ":" + guest._id.toHexString() + ":" + type,
            attempts: 0, nextAttemptAt: now, lockedAt: null, lockId: null, createdAt: now, updatedAt: now,
          }));
          if (jobs.length) await store.jobs.insertMany(jobs, { session });
          const jobsCreated = jobs.length;
          const skipped = preview.total - jobsCreated;
          await store.requests.updateOne(filter, { $set: { jobsCreated, skipped } }, { session });
          return { batchId: requestedBatch, jobsCreated, skipped };
        });

        // Handle deletion racing the transaction using the actual committed batch membership.
        const pending = await store.jobs.find({ ...filter, status: "PENDING" }, { projection: { guestId: 1 } }).toArray();
        if (pending.length) {
          const existing = await store.guests.find({ weddingId: id, _id: { $in: pending.map(job => job.guestId) } }, { projection: { _id: 1 } }).toArray();
          const guestIds = new Set(existing.map(guest => guest._id.toHexString()));
          const deleted = pending.filter(job => !guestIds.has(job.guestId.toHexString())).map(job => job._id);
          if (deleted.length) await store.jobs.updateMany({ ...filter, status: "PENDING", _id: { $in: deleted } },
            { $set: { status: "CANCELLED", active: false, nextAttemptAt: null, lastError: "Guest deleted.", updatedAt: new Date() } });
        }
        return result;
      } catch (error) {
        // Another transaction may win the request ID or active-job index. Re-read its committed state.
        if (!duplicate(error)) throw error;
        if (attempt === 2) throw new WeddingError(409, "CONFLICT", "Email selection changed. Try again.");
      }
    }
  } finally { await session.endSession(); }
}

function canRetry(job: EmailJob) {
  return job.status === "FAILED" && (!job.uncertain || !job.firstAttemptAt || Date.now() - job.firstAttemptAt.getTime() < retryWindow);
}

function note(job: EmailJob) {
  return job.status === "SENT" ? "Accepted for sending" : job.lastError;
}

export async function emailStates(weddingId: string, type: EmailKind) {
  const store = await storeJobs();
  const id = new ObjectId(weddingId);
  const [guests, jobs] = await Promise.all([
    store.guests.find({ weddingId: id }, { projection: { email: 1, invitationSentAt: 1, lastReminderSentAt: 1 } }).toArray(),
    store.jobs.aggregate<EmailJob>([
      { $match: { weddingId: id, type } }, { $sort: { active: -1, createdAt: -1, _id: -1 } },
      { $group: { _id: "$guestId", latest: { $first: "$$ROOT" } } }, { $replaceRoot: { newRoot: "$latest" } },
      { $unset: ["snapshot", "idempotencyKey", "recipientEmail"] },
    ]).toArray(),
  ]);
  const byGuest = new Map(jobs.map(job => [job.guestId.toHexString(), job]));
  const states: Record<string, EmailState> = {};
  const summary: EmailSummary = { sent: 0, awaiting: 0, failed: 0, missingEmail: 0 };
  for (const guest of guests) {
    const key = guest._id.toHexString();
    const job = byGuest.get(key);
    const sentAt = type === "GUEST_INVITATION" ? guest.invitationSentAt : guest.lastReminderSentAt;
    const status = job?.status ?? (sentAt ? "SENT" : "NOT_SENT");
    states[key] = { status, updatedAt: job?.updatedAt.toISOString() ?? sentAt?.toISOString(), note: job && note(job), batchId: job?.batchId, canRetry: job && canRetry(job) };
    if (sentAt) summary.sent++;
    if (!eligibleEmail(guest)) summary.missingEmail++;
    if (status === "FAILED") summary.failed++;
    else if (!sentAt && eligibleEmail(guest)) summary.awaiting++;
  }
  return { states, summary };
}

async function finish(store: Awaited<ReturnType<typeof storeJobs>>, job: EmailJob, status: JobStatus, lastError?: string, uncertain?: boolean) {
  const now = new Date();
  const retry = status === "PENDING";
  await store.jobs.updateOne({ _id: job._id, lockId: job.lockId, status: "PROCESSING" }, {
    $set: {
      status, active: retry, lockedAt: null, lockId: null, lastError: lastError ?? "",
      uncertain: uncertain ?? job.uncertain ?? false, updatedAt: now,
      nextAttemptAt: retry ? new Date(now.getTime() + 60_000 * 5 ** (job.attempts - 1)) : null,
    },
  });
}

async function processClaim(store: Awaited<ReturnType<typeof storeJobs>>, job: EmailJob) {
  const config = getAuthConfig();
  if (!config) { await finish(store, job, "FAILED", "Email delivery is unavailable."); return "FAILED"; }
  const [guest, wedding] = await Promise.all([
    store.guests.findOne({ _id: job.guestId, weddingId: job.weddingId }, {
      projection: { name: 1, email: 1, maxGuests: 1, invitationToken: 1, rsvpStatus: 1, invitationSentAt: 1 },
    }),
    store.weddings.findOne({ _id: job.weddingId, status: "active" }),
  ]);
  if (!guest || !wedding || !eligibleEmail(guest) || guest.email.trim().toLowerCase() !== job.recipientEmail.toLowerCase() ||
    (job.type === "RSVP_REMINDER" && guest.rsvpStatus !== "PENDING")) {
    await finish(store, job, "CANCELLED", !guest || !wedding ? "Guest or wedding no longer available." :
      job.type === "RSVP_REMINDER" && guest.rsvpStatus !== "PENDING" ? "Guest already responded." : "Guest email changed or is unavailable.");
    return "CANCELLED";
  }
  if (job.onlyUnsent && guest.invitationSentAt && !job.uncertain) {
    await finish(store, job, "CANCELLED", "Invitation was already sent.");
    return "CANCELLED";
  }
  if (job.uncertain && job.firstAttemptAt && Date.now() - job.firstAttemptAt.getTime() >= retryWindow) {
    await finish(store, job, "FAILED", "Previous sending result is uncertain. Review before sending another email.");
    return "FAILED";
  }
  const snapshot = job.snapshot ?? {
    guestName: guest.name, brideName: wedding.brideName, groomName: wedding.groomName, maxGuests: guest.maxGuests,
    date: new Date(wedding.primaryDate + "T00:00:00Z").toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" }),
    origin: invitationOrigin(),
  };
  // Persist the stable rendering inputs before contacting the provider.
  const prepared = await store.jobs.updateOne({ _id: job._id, lockId: job.lockId, status: "PROCESSING" },
    { $set: { snapshot, firstAttemptAt: job.firstAttemptAt ?? new Date(), uncertain: true } });
  if (!prepared.matchedCount) return "CANCELLED";
  let providerId: string | null;
  try {
    providerId = await sendTransactionalEmail({
      ...guestEmail(job.type, snapshot, guest.invitationToken),
      to: job.recipientEmail, kind: job.type === "GUEST_INVITATION" ? "guest-invitations" : "rsvp-reminders",
      idempotencyKey: job.idempotencyKey,
    }, config.emailDelivery);
  } catch (error) {
    const retryable = !(error instanceof EmailDeliveryError) || error.retryable;
    const uncertain = job.uncertain || !(error instanceof EmailDeliveryError) || error.uncertain;
    const status = retryable && job.attempts < maxAttempts ? "PENDING" : "FAILED";
    await finish(store, job, status, "Email sending failed. " + (status === "PENDING" ? "A retry is scheduled." : "Review and retry."), uncertain);
    return status;
  }
  const session = store.client.startSession();
  try {
    await session.withTransaction(async () => {
      const now = new Date();
      const result = await store.jobs.updateOne({ _id: job._id, lockId: job.lockId, status: "PROCESSING" }, {
        $set: { status: "SENT", active: false, sentAt: now, providerMessageId: providerId, uncertain: false,
          nextAttemptAt: null, lockedAt: null, lockId: null, lastError: "", updatedAt: now },
      }, { session });
      if (!result.matchedCount) return;
      const filter = { _id: job.guestId, weddingId: job.weddingId };
      if (job.type === "GUEST_INVITATION") await store.guests.updateOne(filter, { $max: { invitationSentAt: now } }, { session });
      else await store.guests.updateOne(filter, { $max: { lastReminderSentAt: now }, $inc: { reminderCount: 1 } }, { session });
    });
  } finally { await session.endSession(); }
  return "SENT";
}

export async function processEmails(filter: { weddingId?: ObjectId; batchId?: string } = {}, max = 25, budgetMs = 45_000) {
  const store = await storeJobs();
  await ensureIndexes(store);
  const now = new Date();
  await store.jobs.updateMany({ ...filter, status: "PROCESSING", lockedAt: { $lte: expiredLockCutoff(now) } },
    { $set: { status: "PENDING", active: true, lockedAt: null, lockId: null, nextAttemptAt: now, updatedAt: now } });
  const summary = { claimed: 0, sent: 0, failed: 0, pending: 0, cancelled: 0 };
  const deadline = Date.now() + budgetMs;
  for (let i = 0; i < max && Date.now() + 12_000 < deadline; i++) {
    const job = await store.jobs.findOneAndUpdate({ ...filter, status: "PENDING", nextAttemptAt: { $lte: new Date() } },
      { $set: { status: "PROCESSING", lockedAt: new Date(), lockId: randomUUID(), updatedAt: new Date() }, $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1, _id: 1 }, returnDocument: "after" });
    if (!job) break;
    summary.claimed++;
    if (job.attempts > maxAttempts + 1) { await finish(store, job, "FAILED", "Maximum automatic attempts reached."); summary.failed++; continue; }
    try {
      const status = await processClaim(store, job);
      if (status === "SENT") summary.sent++;
      else if (status === "FAILED") summary.failed++;
      else if (status === "CANCELLED") summary.cancelled++;
      else summary.pending++;
    } catch {
      // A failed finalisation leaves the claim for stale-lock recovery with the same provider key.
      console.error("Guest email worker could not finish a job.");
      summary.pending++;
    }
    if (i + 1 < max) await new Promise(resolve => setTimeout(resolve, 550));
  }
  return summary;
}

export async function batchSummary(weddingId: string, batch: string): Promise<{ summary: EmailBatch; rows: EmailBatchRow[]; shouldProcess: boolean }> {
  const store = await storeJobs();
  const rows = await store.jobs.find({ weddingId: new ObjectId(weddingId), batchId: batch },
    { projection: { snapshot: 0, idempotencyKey: 0 } }).sort({ createdAt: 1, _id: 1 }).toArray();
  if (!rows.length) throw unavailable();
  const summary: EmailBatch = { batchId: batch, type: rows[0].type, total: rows.length, pending: 0, processing: 0, sent: 0, failed: 0, cancelled: 0, completed: false, retryable: 0 };
  const statusKeys = { PENDING: "pending", PROCESSING: "processing", SENT: "sent", FAILED: "failed", CANCELLED: "cancelled" } as const;
  const result = rows.map(row => {
    summary[statusKeys[row.status]]++;
    const retry = canRetry(row);
    if (retry) summary.retryable++;
    return { id: row._id.toHexString(), guestName: row.guestName, recipientEmail: row.recipientEmail, status: row.status,
      note: note(row), updatedAt: row.updatedAt.toISOString(), canRetry: retry };
  });
  summary.completed = !summary.pending && !summary.processing;
  const now = new Date();
  const cutoff = expiredLockCutoff(now);
  const stale = rows.some(row => row.status === "PROCESSING" && row.lockedAt && row.lockedAt <= cutoff);
  const ready = rows.some(row => row.status === "PENDING" && row.nextAttemptAt && row.nextAttemptAt <= now);
  return { summary, rows: result, shouldProcess: stale || (ready && !summary.processing) };
}

export async function retryBatch(weddingId: string, batch: string, jobId?: string) {
  const store = await storeJobs();
  const id = new ObjectId(weddingId);
  const rows = await store.jobs.find({ weddingId: id, batchId: batch }).toArray();
  if (!rows.length || (jobId && !rows.some(row => row._id.toHexString() === jobId))) throw unavailable();
  await ensureIndexes(store);
  let retried = 0;
  for (const row of rows.filter(row => canRetry(row) && (!jobId || row._id.toHexString() === jobId))) {
    try {
      const result = await store.jobs.updateOne({ _id: row._id, weddingId: id, status: "FAILED", updatedAt: row.updatedAt },
        { $set: { status: "PENDING", active: true, attempts: 0, nextAttemptAt: new Date(), updatedAt: new Date(), lastError: "" },
          ...(!row.uncertain && { $unset: { firstAttemptAt: "" } }) });
      retried += result.modifiedCount;
    } catch (error) { if (!duplicate(error)) throw error; }
  }
  return { retried };
}

export async function recentEmailBatches(weddingId: string, type: EmailKind) {
  const store = await storeJobs();
  const rows = await store.jobs.aggregate<{ _id: string; createdAt: Date; total: number }>([
    { $match: { weddingId: new ObjectId(weddingId), type } },
    { $group: { _id: "$batchId", createdAt: { $max: "$createdAt" }, total: { $sum: 1 } } },
    { $sort: { createdAt: -1 } }, { $limit: 8 },
  ]).toArray();
  return rows.map(row => ({ id: row._id, createdAt: row.createdAt.toISOString(), total: row.total }));
}

# EasyMarriage — Simple Database Design

**Version:** 1.0 · **Date:** 3 December 2026  
**For:** One developer building a controlled pilot  
**Based on:** Frozen EasyMarriage PRD v1.1 and Simple SDD v1.1

> **The idea:** MongoDB stores the facts about a wedding. S3 stores the actual photos and receipts. The database connects everything using IDs. Keep the design simple, but protect private data and attendance counts from mistakes.

## 1. Our database in plain English

We will use **MongoDB Atlas**. Development and production should have **separate databases** (and separate credentials). In production, many couples can use the same database; the wedding records are kept apart using `weddingId`.

Think of a **collection** as a group of similar records:

- `weddings` stores wedding information.
- `events` stores Haldi, Sangeet, Reception and other events.
- `tasks` stores work that needs to be completed.
- `guests` stores guest names and contact information.
- `eventInvitations` stores who is invited to each event, RSVP counts and actual arrival counts.
- `photos` stores details about photos, **not the photos themselves**. The real image files are in S3.

**Do not create a database for each wedding.** Use the same collections and always check `weddingId` before reading or changing records.

### Three different kinds of IDs

| ID | What it identifies |
|---|---|
| `userId` | A logged-in Bride, Groom or Organizer; comes from Better Auth |
| `weddingId` | The wedding workspace that owns a record |
| `eventId`, `invitationId`, etc. | A particular event or other record |

For domain records, use MongoDB `ObjectId` values. Better Auth user IDs may be strings; keep them in the format the authentication adapter returns. **The example IDs below are readable placeholders, not literal MongoDB ObjectIds.**

## 2. Collections we will create

You do not have to create all of these on day one. Build them as you implement each feature.

| Group | Collections | What they store |
|---|---|---|
| Login | Better Auth-managed collections | Accounts, passwords, sessions and verification |
| Wedding | `weddings`, `memberships`, `membershipInvitations` | Wedding details, admins, organizers and joining invitations |
| Planning | `events`, `tasks`, `expenses`, `vendors` | Event dates, work, actual payments and vendor contacts |
| Guests | `guests`, `guestGroups`, `invitations`, `eventInvitations` | Guest lists, families, private invitation links, RSVP and check-in |
| Website | `weddingWebsites`, `announcements` | Wedding website drafts, published content and announcements |
| Photos | `galleries`, `photos`, `photographerUploadGrants` | Gallery metadata, S3 keys and restricted upload links |
| Messages | `notifications`, `jobs`, `emailDeliveries` | In-app alerts, scheduled work and email attempts |
| History | `auditLogs` | Important changes for review and recovery |

**Why no separate dashboard collection?** The planning dashboard and wedding-day dashboard simply read and summarize other collections. The YouTube livestream link belongs to an event; it doesn't need its own collection.

## 3. Wedding, admin and organizer records

### `weddings` — one record per wedding

| Field | Meaning |
|---|---|
| `_id` | Wedding ID |
| `brideName`, `groomName` | Names shown in the application |
| `primaryDate` | Main wedding date |
| `timezone` | Example: `Asia/Kolkata` |
| `description`, `coverImageKey` | Optional details and S3 cover-image key |
| `status` | `active` or `archived` |
| `createdBy`, `createdAt`, `updatedAt` | Who created it, and when |

```json
{
  "_id": "wedding_123",
  "brideName": "Priya",
  "groomName": "Aryan",
  "timezone": "Asia/Kolkata",
  "status": "active"
}
```

### `memberships` — who can log in to this wedding?

| Field | Meaning |
|---|---|
| `weddingId` | Wedding they belong to |
| `userId` | Better Auth user ID |
| `role` | `bride`, `groom` or `organizer` |
| `status` | `active` or `revoked` |
| `joinedAt`, `revokedAt` | Membership history |

**Rules:** One user can have **only one active wedding membership**. A wedding may have **one active Bride and one active Groom**. During setup, the second admin slot may be empty until the invitation is accepted. Removing an organizer changes membership status; it does not delete tasks or expenses they created.

### `membershipInvitations` — invite Groom or organizers

Store `weddingId`, invited `email`, target `role`, hashed `tokenHash`, `expiresAt`, `status` and `invitedBy`. Never store a usable invitation token in plaintext. Check again for a free admin slot or existing membership when the user accepts the invite.

**Better Auth records:** Let Better Auth create and manage its own user, account, session and verification collections. Do not write custom Mongoose models for its internal records. Our `memberships.userId` points to the auth user.

## 4. Event and planning records

### `events`

| Field | Meaning |
|---|---|
| `weddingId` | Owner wedding |
| `name`, `description` | Example: Reception |
| `startAt`, `endAt` | UTC dates/times |
| `venue` | Small object: name, address, optional map link |
| `status` | `scheduled` or `cancelled` |
| `isPublic` | Can this event appear on the public website? |
| `livestreamUrl` | Optional YouTube link |
| `createdAt`, `updatedAt` | Timestamps |

Store real times in UTC and show them using the wedding's configured time zone. Cancelling an event should not erase the expenses and RSVP history that already exist.

### `tasks`

Store `weddingId`, optional `eventId`, `title`, `description`, `status` (`pending`, `in_progress`, `completed`), `priority` (`low`, `medium`, `high`), `dueAt`, optional `assignedToUserId`, `completedByUserId`, `completedAt`, and timestamps. When a task is reopened, clear its *current* completion fields but keep an audit record.

### `expenses`

Store `weddingId`, optional `eventId`, optional `vendorId`, `amountMinor`, `currency`, `category`, `paidAt`, `payerUserId`, `description`, optional `receiptS3Keys`, `createdByUserId` and timestamps.

```json
{
  "weddingId": "wedding_123",
  "eventId": "reception_1",
  "category": "Catering",
  "amountMinor": 500000,
  "currency": "INR",
  "payerUserId": "user_42"
}
```

`500000` paise = **₹5,000**. Record **actual payments only**. If someone makes two payments, create two expense records. Do not add budgets or forecast fields.

### `vendors`

Store `weddingId`, `name`, `serviceType`, `phone`, `email`, `notes`, `eventIds` and `archivedAt`. A vendor may work at several events. Archive records used by expenses rather than deleting their history. This is a simple contact directory, **not** a marketplace.

## 5. Guests, families, invitations, RSVP and check-in

These records are the most important part of the design. Let's keep them separate enough to understand without creating an unnecessary collection for each screen.

### `guestGroups` and `guests`

A group might be "Sharma Family". It contains known family members, but some invitations may also allow unnamed additional people.

- `guestGroups`: `weddingId`, `name`, optional contact notes, timestamps.
- `guests`: `weddingId`, `name`, optional `email`, optional `phone`, optional `guestGroupId`, timestamps.

Guests do **not** have Better Auth accounts. The `guests` collection is just the wedding's guest list.

### `invitations` — one private link for a recipient

| Field | Meaning |
|---|---|
| `weddingId` | Owner wedding |
| `recipientType` | `guest` or `group` |
| `guestId` / `guestGroupId` | Who receives the invitation |
| `tokenHash` | Hashed private invitation token |
| `status` | `active` or `revoked` |
| `expiresAt` | Optional expiration |
| `createdAt`, `sentAt` | History |

One family can receive one link covering multiple events. The link is a **bearer credential**: someone who obtains it may be able to use it. Support revoking and regenerating links. Do not store the raw token in MongoDB or normal application logs.

### `eventInvitations` — the single source for event eligibility and current counts

Make one document for **each invitation + event** pair.

```json
{
  "_id": "event_inv_1",
  "weddingId": "wedding_123",
  "invitationId": "invitation_7",
  "eventId": "reception_1",
  "status": "active",
  "maxAttendees": 4,
  "rsvp": {
    "response": "accepted",
    "attendeeCount": 3,
    "version": 2
  },
  "checkIn": {
    "attendeeCount": 2,
    "requestIds": ["arrival_request_1"]
  },
  "qrVersion": 1
}
```

**Read the three numbers separately:**

| Number | Meaning |
|---|---|
| `maxAttendees: 4` | The family is invited for up to four people at Reception |
| `rsvp.attendeeCount: 3` | They say three people plan to come |
| `checkIn.attendeeCount: 2` | Two people have actually arrived |

A family can have a different allowed count and RSVP for Haldi versus Reception.

**Required rules:**

1. Only events linked to the invitation can be shown or updated.
2. `0 ≤ RSVP count ≤ maxAttendees` and `0 ≤ check-in count ≤ maxAttendees`.
3. Changing the RSVP does not automatically change check-in.
4. A QR code is **not** the private RSVP link. Generate a **signed, event-specific QR code** from the event-invitation ID and a `qrVersion` number. The server verifies the signature and current version when scanned; we do not need to store a readable QR secret.
5. The organizer must be logged in to confirm check-in.
6. A repeated confirmation request with the same request ID must not count again.
7. Prevent a named guest from being simultaneously counted through overlapping individual and group invitations for the same event.
8. Revoking a link should stop future guest access without silently erasing attendance history.

**How to avoid two people overwriting an RSVP:** The browser sends the last known `rsvp.version`. The server updates only if that version still matches; otherwise return a conflict so the latest RSVP can be reloaded.

**How to avoid double check-in:** Update count and record the unique confirmation request ID in **one atomic MongoDB update**, checking the maximum capacity in that same update. For the small pilot, a short list of confirmation IDs per event invitation is practical. If this list ever grows large, move attendance actions to their own collection later. Single-document MongoDB writes are atomic, which is why this design stays simple.

## 6. Wedding website, announcements and galleries

### `weddingWebsites` — one document per wedding

Store `weddingId`, unique lowercase `slug`, `status` (`draft`, `published`, `unpublished`), `draft`, `published`, `publishedAt` and revision numbers.

```json
{
  "weddingId": "wedding_123",
  "slug": "aryan-and-priya",
  "status": "published",
  "draft": {
    "theme": "modern-minimal",
    "sections": ["hero", "events", "story", "gallery", "rsvp"],
    "colors": { "primary": "#8B5E83" }
  },
  "published": {
    "theme": "royal-elegant",
    "sections": ["hero", "story", "events", "gallery", "rsvp"],
    "colors": { "primary": "#5B3856" }
  }
}
```

The draft can change while the published design stays the same. **Do not duplicate event dates or venues in the website record**: display current public event data from `events`.

### `announcements`

Store `weddingId`, optional `eventId`, `title`, `message`, `visibility`, `status`, `createdByUserId` and timestamps. Only public announcements go on the public wedding website.

### `galleries` and `photos`

- `galleries`: `weddingId`, `eventId`, `name`, `status`, timestamps.
- `photos`: `weddingId`, `galleryId`, `s3Key`, `thumbnailS3Key`, `fileName`, `sizeBytes`, `contentType`, `uploadedBy`, `status` (`pending`, `processing`, `ready`, `published`, `rejected`) and timestamps.
- `photographerUploadGrants`: `weddingId`, `galleryId`, hashed `tokenHash`, `expiresAt`, `revokedAt`.

**S3 stores the image. MongoDB stores its location and permissions.** Photos are not visible to guests until published. A gallery must be accessible only when the guest's valid invitation allows that event. Never expose permanent public URLs to private original files.

A photographer upload grant is restricted to its gallery and does **not** give the photographer an organizer account.

## 7. Notifications, emails and background jobs

We need only a few small collections:

- `notifications`: `weddingId`, recipient `userId`, `type`, `title`, `message`, `readAt`, `createdAt`. Used by the in-app notification center.
- `jobs`: `type`, optional `weddingId`, `payload`, `status`, `runAt`, `attempts`, `maxAttempts`, `leaseUntil`, `idempotencyKey`, `lastError`. The worker takes jobs from here.
- `emailDeliveries`: related `jobId`, recipient address, email template/type, provider message ID, delivery status and timestamps.
- `auditLogs`: who changed important membership, expense, RSVP, invitation, check-in or website information and when. Avoid storing secret tokens or sensitive request bodies.

**Simple reminder example:** The organizer changes an event time. The app saves the new event and schedules the appropriate notification job. Before sending, the worker checks the event again so the email doesn't contain an old time.

**Worker safety:** Claim jobs atomically, use a lease so stuck jobs can be retried, limit retries, and give each logical job a unique idempotency key. A retry must not intentionally send multiple copies; external email delivery may still be uncertain after a crash, so keep delivery records.

## 8. Indexes: the database rules to create early

An **index** helps MongoDB find records quickly. A **unique index** can also prevent duplicate records. Create the essential ones as you build the corresponding collections.

| Collection | Index / constraint | Why |
|---|---|---|
| `memberships` | Unique `userId` **where status = active** | One active wedding per user |
| `memberships` | Unique `(weddingId, role)` for active Bride/Groom | No third occupied admin slot |
| `events` | `(weddingId, startAt)` | Upcoming event list |
| `tasks` | `(weddingId, status, dueAt)` | Pending/overdue tasks |
| `expenses` | `(weddingId, paidAt)` | Expense list and summaries |
| `invitations` | Unique `tokenHash` | Find a private invitation safely |
| `eventInvitations` | Unique `(invitationId, eventId)` | No duplicate event invitation |
| `eventInvitations` | `(weddingId, eventId)` | Scan resolution and event summaries |
| `weddingWebsites` | Unique `weddingId` and unique `slug` | One website per wedding and unique public URL |
| `photos` | `(weddingId, galleryId, status)` | Gallery browsing |
| `jobs` | `(status, runAt)` and unique `idempotencyKey` | Find due jobs and avoid duplicate job creation |

For the two admin slot constraints, use **partial unique indexes**: the uniqueness rule applies only to active admin memberships. Revoked members must not block valid replacements.

## 9. A few mistakes to avoid

**Never trust a client-supplied `weddingId`.** For a logged-in organizer, look up their active membership and scope every database query to that wedding.

**Never copy whole guest lists into public website data.** Public wedding pages should return only content deliberately marked public.

**Never store full-size photos in MongoDB.** Use S3 and keep only private S3 object keys and related metadata in MongoDB.

**Never calculate financial totals using JavaScript floating-point rupee values.** Store integers in paise and sum them safely.

**Never use a simple `find()` then `save()` for competing RSVP or check-in requests.** Use a conditional atomic MongoDB update, and a transaction when more than one document must change as a single operation.

**Never hard-delete records that are still needed for historical accuracy.** Revoke/archived-membership or vendor records, and define data deletion and retention rules before using real guest information.

## 10. Build the database in this order

| Step | Collections to introduce | Working result |
|---|---|---|
| 1 | Better Auth records, `weddings`, `memberships`, `membershipInvitations` | Bride creates wedding and invites Groom/organizer |
| 2 | `events`, `tasks`, `expenses`, `vendors` | Users can plan events and record work/payments |
| 3 | `guestGroups`, `guests`, `invitations`, `eventInvitations` | Guests receive links and RSVP per event |
| 4 | `weddingWebsites`, `announcements` | Couple edits and publishes a website |
| 5 | `galleries`, `photos`, `photographerUploadGrants` | Photographer uploads; guests see published photos |
| 6 | `notifications`, `jobs`, `emailDeliveries`, `auditLogs` | Emails, reminders and reliable processing |

Start with one schema and one working flow at a time. You don't need to implement 20 collections before building your first page. Introduce basic audit records earlier for sensitive operations such as expense edits, RSVP and check-in; the final phase completes the general logging and worker features.

### Suggested folders

```text
src/
  lib/
    db.ts                  # Connect to MongoDB Atlas
    auth.ts                # Better Auth configuration
  modules/
    weddings/wedding.model.ts
    weddings/membership.model.ts
    events/event.model.ts
    tasks/task.model.ts
    expenses/expense.model.ts
    guests/guest.model.ts
    guests/invitation.model.ts
    guests/event-invitation.model.ts
    website/website.model.ts
    galleries/photo.model.ts
    notifications/job.model.ts
```

Only create files as their features are developed. A schema defines the data shape; a service applies the business rules.

## 11. What is fixed, and what can be chosen later?

**Fixed by our project decisions:** MongoDB Atlas, the single-wedding-per-account rule, two admin slots, guests without accounts, event-specific invitations, one website per wedding, S3 images, and a MongoDB-backed durable job queue.

**Simple implementation defaults:** Mongoose + Zod for domain data, Better Auth for login, and the current RSVP/check-in fields embedded in `eventInvitations`. If a library or field structure needs to change during development, that is an implementation adjustment, **not a reason to change the frozen PRD**.

**Set before the real pilot:** Atlas cluster/backup tier, data deletion period, maximum photo size, expected gallery storage, email configuration, and what happens when a family invitation is reissued after some guests have already RSVP'd.

---

### One-minute summary

EasyMarriage needs a **shared MongoDB database with wedding-owned records**, simple collections for planning, separate invitation records for guests, and one `eventInvitations` record per invited event that keeps **invited / RSVP / checked-in** numbers distinct. Store media in S3, protect every private access, and add collections gradually as you build each feature.

**Reference documentation**  
- MongoDB atomic updates: https://www.mongodb.com/docs/manual/core/write-operations-atomicity/  
- MongoDB indexes: https://www.mongodb.com/docs/manual/core/index-partial/  
- MongoDB transactions: https://www.mongodb.com/docs/manual/core/transactions/  
- Better Auth MongoDB adapter: https://www.better-auth.com/docs/adapters/mongo

# EasyMarriage — API Design
**Version 1.0 | 3 December 2026 | Solo-developer edition**

Based on frozen PRD v1.1, Simple SDD v1.1 and Simple Database Design v1.0. This document defines what the frontend sends to the backend, what comes back, and the rules the backend follows. All 19 features stay in scope; no Express server, microservices, Redis or CI/CD is added.

## 1. How our APIs work

Browser → NGINX → Next.js Route Handler → feature service → MongoDB Atlas. The service can also use S3 or save a job for the Node.js worker. A Server Component can call the service directly; it does not need to make an HTTP request to its own app. Server Actions are optional for internal forms and must use the same checks. Build one service per feature, not a separate backend per feature.

### Basic rules

- All application routes below start with `/api/v1`. The tables use paths relative to that prefix, unless a full path is shown. Successful responses are HTTP 200 unless a different status is stated. `:id` means a dynamic path parameter, implemented as `[id]` in Next.js.
- `GET` reads; `POST` creates or performs an action; `PATCH` edits selected fields; `PUT` replaces a small complete state; `DELETE` removes or revokes a record as specified.
- JSON requests use `Content-Type: application/json`. S3 uploads are the exception. IDs in examples are readable placeholders; validate actual ObjectIds and preserve the Better Auth user ID type.
- Return only fields needed by the screen. Do not return token hashes, internal storage keys, password data or raw database documents. Dates are ISO 8601 UTC; `primaryDate` is a wedding-local calendar date (`YYYY-MM-DD`). Money is integer paise (INR for the pilot).

### Who can call an API?

| Access | Meaning |
|---|---|
| A | Bride or Groom, active admin membership |
| M | Admin or active Organizer, same wedding |
| U | Verified authenticated account; membership may not exist yet |
| G | Valid guest invitation session; only its allowed events |
| P | Valid photographer upload grant; only its gallery |
| Public | No login; deliberately public content only |

On every protected call, check the session or capability and resolve the wedding on the server. Never trust `weddingId`, roles, creator IDs or counters supplied by the browser. Guests and photographers use separate credentials, not Better Auth accounts.

## 2. Common request and response format

Use a single small response helper in Next.js. Better Auth keeps its own native response format; S3 and provider callbacks follow their own protocols.

```json
// Successful creation: HTTP 201
{"data":{"id":"event_1","name":"Reception"}}

// Failed validation: HTTP 400
{"error": {"code": "VALIDATION_ERROR", "message": "Check the form.", "fields": {"name": "Required"}}, "requestId": "req_123"}

// List: HTTP 200
{"data":[{"id":"event_1","name":"Reception"}],"page":{"nextCursor":null,"hasMore":false}}
```

| Status | When to return it |
|---|---|
| 200 | Read, update or repeated successful action |
| 201 / 202 | Record created / work safely queued (not yet delivered) |
| 204 | Successful deletion or revocation with no response body |
| 400 | Invalid ID, fields, dates, count or unsupported value |
| 401 | Missing, expired or invalid session/guest/upload credential |
| 403 | Valid identity, but not allowed to perform the action |
| 404 | Missing resource or resource outside the caller's allowed wedding/events |
| 409 | Duplicate, occupied admin slot, stale version or capacity conflict |
| 413 / 429 | Upload/body too large / rate limit reached (include Retry-After for 429) |
| 500 / 503 | Unexpected error / dependency temporarily unavailable |

### Lists, validation and repeat requests

`GET /api/v1/tasks?status=pending&limit=25&cursor=...` returns a page. Use default 25, maximum 100, stable sorting (date plus ID), and opaque cursors tied to the filters. Guests and photos also use search/filter parameters. Small summary endpoints return one object, not a page.

Use Zod at the boundary. Reject unknown write fields, invalid references and negative counts. For PATCH, omitted means unchanged; null clears only an optional field explicitly allowed to be cleared. Do not pass arbitrary filter objects to MongoDB. Trim strings, cap text lengths and validate URLs.

For repeated check-ins, invitation sends and uploads, accept a stable `requestId` (UUID) from the client. Store the action/result or job key so retrying does not create another effect. Same ID with a different payload returns 409. Ordinary CRUD creates should disable double-submit in the UI; use idempotency where duplicate payments or records would be harmful. Private responses use `Cache-Control: private, no-store`.

## 3. Login, wedding setup and members (M01–M03)

Better Auth handles login, registration, verification, reset password, session and logout at `/api/auth/[...all]`. Use its official client methods, such as `signUp.email`, `signIn.email`, `signOut` and `getSession`, rather than recreating these endpoints. Use secure HttpOnly cookies and verified email; password reset revokes old sessions. The application reads the current active membership separately on every protected call.

| Method and path | Who | Input → result |
|---|---|---|
| GET /me | U | No body → safe account + membership or null |
| POST /weddings | U | brideName, groomName, primaryDate, timezone, ownRole → wedding + membership (201) |
| GET /weddings/current | M | No body → wedding details |
| PATCH /weddings/current | A | `expectedWeddingId` plus one or more of `brideName`, `groomName`, `primaryDate`, `timezone`, `description` → updated wedding |
| POST /weddings/current/cover | A | capped multipart image → validated cover reference (201) |
| GET /memberships | M | status filter → members (limited contact fields) |
| POST /membership-invitations | A | email, role, requestId → invitation ID + queued email (201) |
| GET /membership-invitations | A | status filter → pending/used/revoked invites, no secrets |
| DELETE /membership-invitations/:id | A | Revoke unused invite → 204 |
| POST /membership-invitations/accept | U | token → joined membership (200) |
| DELETE /memberships/:id | A | Revoke organizer → 204 |

**Example: create wedding**
```json
{"brideName": "Priya", "groomName": "Rohan", "primaryDate": "2027-02-10", "timezone": "Asia/Kolkata", "ownRole": "bride"}
```

For updates, resolve the wedding from the caller’s active admin membership. Use `expectedWeddingId` only to confirm that the form showed that wedding. A mismatch returns `409 WEDDING_CHANGED` without saving. Omitted fields retain their current values.

Create the wedding and first membership together in a transaction. The second admin joins later. `ownRole` must be bride or groom. Return 409 if the account already belongs to a wedding. Joining requires a valid unused invite, matching verified email, a free admin slot (if relevant) and no active membership elsewhere. Use unique partial indexes; accept and consume the invite in one transaction. Organizer removal does not delete expenses or task history; unassign their current tasks or mark them unavailable, revoke access and record the action. Do not expose a general admin-removal endpoint; handle occupied admin replacement through the verified recovery process from the PRD.

Pilot onboarding is controlled by the developer (allowlisted accounts or manual enrollment); this is not an extra end-user role. Membership invitation email jobs carry an encrypted, short-lived delivery payload, not a plaintext token in the invitation record. Never log it.

## 4. Events and tasks (M04, M06)

### Events — collection: events

| Method and path | Who | Input → result |
|---|---|---|
| GET /events | M | status, from, to, limit, cursor → event list |
| POST /events | M | name, description, startAt, endAt?, venue, isPublic → event (201) |
| GET /events/:id | M | event ID → event details |
| PATCH /events/:id | M | editable fields, optional livestream settings → event |
| POST /events/:id/cancel | M | optional reason, requestId → cancelled event |

```json
{"name": "Reception", "startAt": "2027-02-10T13:30:00Z", "endAt": "2027-02-10T17:30:00Z", "venue": {"name": "City Hall", "address": "Ahmedabad"}, "isPublic": true}
```

Start must be before end if supplied; store UTC and render using the wedding time zone. Event overlaps are allowed. Cancellation keeps tasks, payments and attendance history; stops new RSVP/check-ins and supersedes future reminders. Notify affected invitees when an event is cancelled or its time/venue materially changes; save notification intent with the event change. Preserve existing RSVPs. Public event visibility is not invitation eligibility. Optional livestreamUrl and livestreamVisibility (`public` or `invited`) live on the event, not in a separate streaming API.

### Tasks — collection: tasks

| Method and path | Who | Input → result |
|---|---|---|
| GET /tasks | M | eventId, status, priority, assignedToUserId, dueBefore, cursor → tasks |
| POST /tasks | M | title, description?, eventId?, assignedToUserId?, dueAt, priority → task (201) |
| GET /tasks/:id | M | task ID → task |
| PATCH /tasks/:id | M | editable fields, status pending/in_progress → task |
| POST /tasks/:id/complete | M | no body → completed task |
| POST /tasks/:id/reopen | M | no body → pending task |

Priority: low, medium, high. Status: pending, in_progress, completed. Assignee must be an active member of this wedding; optional event must belong to it. Completion records the actual acting user and timestamp, even if they were not the assignee. Completing twice is a no-op; reopening clears current completion fields and keeps audit history. Recompute reminders on assignment or due-date changes. Do not add subtasks, dependencies or comments.

## 5. Expenses and vendors (M07–M08)

### Expenses — collection: expenses

| Method and path | Who | Input → result |
|---|---|---|
| GET /expenses | M | eventId, payerUserId, category, from, to, cursor → list |
| POST /expenses | M | amountMinor, currency, category, paidAt, payerUserId, eventId?, vendorId?, description?, requestId → expense (201) |
| GET /expenses/:id | M | expense details and receipt IDs |
| PATCH /expenses/:id | M | corrected payment fields → updated expense |
| DELETE /expenses/:id | M | void record, retain audit → 204 |
| GET /expenses/summary | M | same filters → total and event/category/payer breakdown |
| POST /expenses/:id/receipts | M | multipart file → validated receipt reference (201) |
| GET /expenses/:id/receipts/:receiptId | M | authorized short-lived download URL |
| DELETE /expenses/:id/receipts/:receiptId | M | detach receipt, schedule cleanup → 204 |

```json
{"amountMinor": 500000, "currency": "INR", "category": "Catering", "paidAt": "2027-02-01T09:00:00Z", "payerUserId": "user_42", "eventId": "event_1", "requestId": "uuid-1"}
```

The example records INR 5,000. Require a positive safe integer and an allowed currency. One actual payment, one payer; no budgets, balance or installment schedule. Payer must belong to the wedding; preserve historical payer reference even after removal. An existing expense may retain a former payer or archived vendor. Sum non-voided records only. Store a bounded request key on the expense and enforce uniqueness within a wedding for duplicate create requests. Audit edits and voids. Receipt IDs are server-created references, not arbitrary S3 paths.

### Vendors — collection: vendors

| Method and path | Who | Input → result |
|---|---|---|
| GET /vendors | M | serviceType, eventId, search, archived, cursor → list |
| POST /vendors | M | name, serviceType, phone?, email?, notes?, eventIds → vendor (201) |
| GET /vendors/:id | M | vendor details |
| PATCH /vendors/:id | M | editable contact details and eventIds → vendor |
| POST /vendors/:id/archive | M | no body → archived vendor |

All associated event IDs must belong to the wedding. Archive a vendor rather than breaking older expense references. New expenses should not reference archived vendors. No vendor accounts, marketplace, quotations or discovery.

## 6. Guest and family management (M09)

Collections: `guests` and `guestGroups`. Guest names and contact information are private, never returned from public routes. A family is a grouping of known guests; its invitation capacity can include unnamed additional attendees.

| Method and path | Who | Input → result |
|---|---|---|
| GET /guests | M | search, groupId, eventId, cursor → guest list |
| POST /guests | M | name, email?, phone?, guestGroupId? → guest (201) |
| GET /guests/:id | M | guest and allowed-event summary |
| PATCH /guests/:id | M | editable contact fields/group → guest |
| DELETE /guests/:id | M | remove/archive guest, with dependency rules → 204 |
| GET /guest-groups | M | search, cursor → groups |
| POST /guest-groups | M | name, optional contact notes → group (201) |
| GET /guest-groups/:id | M | group + named members |
| PATCH /guest-groups/:id | M | name, contact notes → group |
| DELETE /guest-groups/:id | M | archive empty/unreferenced group → 204 |

```json
{"name":"Meera Sharma","email":"meera@example.com","guestGroupId":"group_1"}
```

A guest can belong to only one family group. Adding or moving them must not make the person count twice for the same event. Group changes and invitation changes must use the same overlap rule. If a group has active invitations, reject changes that alter its eligibility until the organizer adjusts/revokes the affected event invitations. An invitation must explicitly specify its allowed count; group size alone is not the event limit.

Guest removal must not silently erase attendance, RSVP history or financial records. For a linked guest, archive and revoke affected individual eligibility, or require organizer adjustment of family capacity first. If arrival or RSVP counts would become inconsistent, return 409 with a clear next action. Follow the agreed retention/deletion policy for actual personal-data erasure before the pilot; archiving is not the same as erasing data.

## 7. Digital invitations (M10)

An invitation belongs to one guest or one family. Each invited event has its own `eventInvitations` document, containing allowed capacity, current RSVP and current check-in. Only a valid active invitation can access these documents. All ID examples are placeholders.

| Method and path | Who | Input → result |
|---|---|---|
| GET /invitations | M | recipient, eventId, status, cursor → invitations (no raw tokens) |
| POST /invitations | M | recipientType, guestId or guestGroupId, events[], requestId → invitation + initial link (201) |
| GET /invitations/:id | M | safe recipient, event eligibility and delivery state |
| PATCH /invitations/:id/events | M | changes to event eligibility/capacity and RSVP close time → updated invitation |
| POST /invitations/:id/send | M | email, requestId → queued delivery (202) |
| POST /invitations/:id/link | M | no body → current private link (no-store) |
| POST /invitations/:id/regenerate | M | requestId → new link (200) |
| POST /invitations/:id/revoke | M | no body → revoked invitation |

```json
{"recipientType": "group", "guestGroupId": "group_1", "events": [{"eventId": "haldi_1", "maxAttendees": 2}, {"eventId": "reception_1", "maxAttendees": 4}], "requestId": "uuid-2"}
```

The create response includes `id`, `inviteUrl` and event summaries. To support automatic reminders without storing usable tokens, derive the opaque token with HMAC-SHA-256 using a dedicated server-only secret, invitation ID and a random credential nonce/version. Store its hash and the nonce/key version; the raw token is never stored in the invitation record. The server can reconstruct the same link for authorized copy/send/reminder operations. Keep the signing key outside MongoDB and retain key versions until links expire or are explicitly rotated. Use the link endpoint to copy it again. A retry of creation/regeneration with the same request ID returns the same logical result; if the credential has since rotated, return 409 rather than an obsolete link. Regeneration changes the nonce, invalidates the old link/session and preserves RSVP/check-in history. Revocation blocks future access. The worker checks current credential version and eligibility before email delivery; stale jobs are cancelled, and delivery status stays separate. Never log usable links.

### Eligibility and counts

Enforce one active invitation per named guest/event, including overlapping group invitations. In a transaction, serialize eligibility and group membership changes with a version update on the wedding document, then check overlaps and save changes. This simple per-wedding guard is fine for a small pilot. This avoids two simultaneous creates bypassing a simple read-before-write check. A capacity decrease cannot go below current accepted or checked-in count until an authorized correction/reset is made. Removing an invited event revokes its eligibility but keeps history. New invitations to cancelled events are rejected. Email status is separate from invitation status; queued is not delivered.

## 8. Guest access and RSVP (M11, M13)

Guest opens `/i/[token]`. Validate the token on the server, issue a short-lived signed HttpOnly guest cookie and redirect to a token-free private invitation page. The cookie contains only a reference to the invitation and credential version/fingerprint; the backend rechecks current token version/hash, revocation and expiry on each request. One active guest invitation per browser is enough for the pilot; opening another link replaces the guest context. Keep this cookie separate from admin login. Use same-origin checks on cookie-authenticated writes, no third-party scripts, `Referrer-Policy: no-referrer` and no caching/logging of the token URL (redact it in NGINX access logs too).

| Method and path | Who | Input → result |
|---|---|---|
| GET /guest-access/invitation | G | recipient display name + eligible events only |
| GET /guest-access/events/:id | G | event-invitation ID → event, RSVP, allowed count |
| PUT /guest-access/events/:id/rsvp | G | response, attendeeCount, expectedVersion → updated RSVP |
| GET /guest-access/events/:id/qr | G | signed QR payload for active eligible event |
| GET /events/:id/attendance | M | expected, invited and checked-in counts |
| PUT /event-invitations/:id/rsvp | M | response, attendeeCount, expectedVersion → manual correction |

Here `:id` on guest routes means the **eventInvitation ID**, not the event ID. The organizer attendance route uses the actual event ID. A private event can be invited without being public. Cancelled, revoked or expired eligibility blocks new guest actions; past history stays readable to members. RSVP closes at an event-specific cutoff (default event start); members can correct records with an audit entry. An authorized reset to pending is allowed for members only.

```json
// Guest PUT request (family allowed up to 4)
{"response":"accepted","attendeeCount":3,"expectedVersion":2}
// HTTP 200 response
{"data":{"response":"accepted","attendeeCount":3,"version":3}}
```

Accepted requires 1 to maxAttendees; declined and pending require 0. The service checks wedding, invitation, current event status, capacity and version; update only when the stored version equals `expectedVersion`. Increase version on success. Stale version returns 409 `RSVP_VERSION_CONFLICT` with instruction to reload. An exact repeat may return current state if it matches; it must never overwrite newer conflicting changes. For the pilot, perform eligibility-changing writes, RSVP and check-in inside transactions that update the same wedding eligibility revision first, then re-read current event, invitation and count state. Cancellation and revocation also use that guard. This avoids a concurrent revoke/cancel racing with a new arrival or response; retry transient write conflicts. The count/version update remains conditional. An RSVP is expected attendance, not actual arrival.

## 9. QR attendance and wedding-day check-in (M16)

The QR is a signed event-specific reference containing eventInvitation ID and `qrVersion`, not the guest's private RSVP link. Sign it using a separate server-only QR key and validate it only on the server. Guests may display it on their invitation page. Admin/Organizer must log in to scan or manually confirm arrivals.

| Method and path | Who | Input → result |
|---|---|---|
| POST /check-ins/resolve | M | qrPayload, eventId → safe recipient + max/current counts |
| GET /events/:id/check-ins | M | search, cursor → invitation attendance list for manual lookup |
| POST /check-ins/confirm | M | eventInvitationId, eventId, addCount, requestId → new total |
| POST /check-ins/correct | M | eventInvitationId, attendeeCount, expectedCount, reason, requestId → corrected total |

**Example: four invited, three accepted, two have arrived.**
```json
// Confirm one additional arrival
{"eventInvitationId": "event_inv_1", "eventId": "reception_1", "addCount": 1, "requestId": "arrival-uuid-2"}
// HTTP 200
{"data":{"maxAttendees":4,"rsvpCount":3,"checkedInCount":3}}
```

Scanning alone never changes attendance. `addCount` must be a positive integer; validate that current count plus arrivals does not exceed the event invitation capacity. Match the selected event and current wedding, active invitation and QR version. Manual lookup uses the same authorization and confirmation service (no QR required). A declined or pending RSVP can still be checked in if invited. A cancelled event cannot accept new arrivals.

Use one atomic conditional MongoDB update to add the count and store the confirmation request ID. Store action results (ID, payload fingerprint and resulting count) so repeat requests return the prior result without increasing the count. Bound the list with a configured pilot limit; do not evict IDs during the event/retry window. Retain results in audit history if migrating to a larger design. A different payload with the same ID returns 409. Record an audit entry with actor/time in the same transaction; use the wedding eligibility guard described in section 8. Corrections set an absolute count only if expectedCount still matches; must remain between zero and capacity. To admit more people, first change the allowed capacity as an authorized organizer, not bypass the limit. A repeated scan shows the existing count; the operator must explicitly confirm new arrivals.

If the camera fails, use manual search. If internet is down, keep a paper tally and enter it when online, carefully reconciling earlier confirmations. No offline sync or WebSockets in this pilot.

## 10. Website, announcements and livestream (M13, M14, M19)

Website builder writes presentation settings, not duplicate copies of events. Public pages read published presentation plus current public operational event data. Admins alone edit and publish design. Guest RSVP and gallery authorization are independent of whether the public site is published or whether their navigation sections are hidden.

| Method and path | Who | Input → result |
|---|---|---|
| GET /website/draft | A | current draft and revision (initialize the default in the website editor milestone, including for existing weddings) |
| PATCH /website/draft | A | expectedRevision, theme?, sections?, colors?, content?, slug? → saved draft |
| POST /website/publish | A | expectedRevision → published revision + URL |
| POST /website/unpublish | A | no body → status unpublished |
| GET /public/weddings/:slug | Public | published public DTO only; 404 if unpublished |
| GET /announcements | M | eventId, status, cursor → announcements |
| POST /announcements | M | title, message, eventId?, visibility, status → announcement (201) |
| PATCH /announcements/:id | M | editable fields → announcement |
| DELETE /announcements/:id | M | remove/withdraw announcement → 204 |

```json
{"expectedRevision": 4, "theme": "modern-minimal", "sections": [{"key": "hero", "visible": true}, {"key": "events", "visible": true}, {"key": "gallery", "visible": false}], "colors": {"primary": "#8B5E83"}}
```

Allow only the three approved themes and nine supported section keys (hero, story, countdown, events, gallery, rsvp, livestream, announcements, contact). No duplicates or arbitrary scripts/HTML. Omit sections to keep their state/order; when supplied, include every supported section exactly once (the JSON above is an abbreviated illustration). Store draftRevision and publishedRevision separately; publish only the expected draft. Theme switches preserve content. Normalize and reserve unique slug; pilot default: lock slug after first publication to avoid broken links. Preview uses the same renderer with the draft and an admin session. Event changes appear without website republish. Start with fresh server rendering for public event data; optimize caching later. Never include guest lists, expenses, private event details or tokens in public JSON.

Livestream settings use PATCH /events/:id. Accept supported YouTube video/live links only, normalize video ID, never fetch arbitrary URLs from the server. Public streams require public event visibility; invited streams need a valid eligible guest. YouTube controls playback; a shared YouTube link is not protected by EasyMarriage. Announcements marked invited are shown only to the relevant invitation scope; member-only notices stay private.

## 11. Photo gallery and direct S3 uploads (M15)

The web server authorizes the upload, the browser sends the file to private S3, and the worker validates and generates previews. MongoDB stores metadata. New photos stay hidden until approved. A photographer has only a restricted upload grant for one gallery.

| Method and path | Who | Input → result |
|---|---|---|
| GET /galleries | M | eventId, cursor → galleries |
| POST /galleries | M | eventId, name → gallery (201) |
| GET /galleries/:id/photos | M | status, cursor → safe photo metadata |
| PATCH /galleries/:id | M | name, status → gallery |
| POST /galleries/:id/upload-grants | M | expiresAt → restricted link (201) |
| DELETE /galleries/:id/upload-grants/:grantId | M | revoke grant → 204 |
| POST /gallery-uploads/authorize | M/P | galleryId, fileName, contentType, sizeBytes, requestId → photoId + S3 POST grant (201) |
| POST /gallery-uploads/complete | M/P | photoId → processing status (202) |
| POST /photos/:id/publish | M | no body → published photo |
| DELETE /photos/:id | M | hide/remove photo, queue object cleanup → 204 |
| GET /guest-access/galleries | G | eligible galleries only |
| GET /guest-access/galleries/:id/photos | G | cursor → published photos + short-lived thumbnails |
| GET /guest-access/photos/:id/download | G | authorized original download URL + expiresAt |
| GET /photos/:id/download | M | authorized original/preview URL |

```json
// Authorize request
{"galleryId": "gallery_1", "fileName": "haldi.jpg", "contentType": "image/jpeg", "sizeBytes": 2400000, "requestId": "uuid-3"}
// Response shape (placeholder S3 form fields)
{"data": {"photoId": "photo_1", "upload": {"method": "POST", "url": "https://bucket.example/", "fields": {"key": "staging/unique-key", "policy": "...", "x-amz-signature": "..."}}, "expiresAt": "2027-02-10T12:10:00Z"}}
```

Issue a presigned POST with exact server-generated staging key, allowed size and short expiry. Reserve quota and pending photo record; repeated authorize uses the same logical upload. Browser sends all returned fields plus file to S3. Complete verifies grant/membership, pending photo ownership, object size and actual content through the worker. Copy the validated bytes to a different final key (or pin a specific S3 version) so replaying an upload grant cannot overwrite a published original. Worker records ready or rejected; publish only ready photos. Repeated completion does not create another job. Clean abandoned staging files. Validate type by decoding, not only extension; cap dimensions and processing concurrency. Guest download checks current invitation, event eligibility, gallery and published photo each time; signed URLs can be reused until expiry, so keep expiry short.

## 12. Dashboards, notifications and supporting files (M05, M12, M17, M18)

Dashboards read existing collections. They do not create a separate database copy of the wedding. Only active members see operational data.

| Method and path | Who | Input → result |
|---|---|---|
| GET /dashboards/planning | M | upcoming events, task counts, actual spending, RSVP summaries |
| GET /dashboards/wedding-day | M | optional date/eventId → active/next events, urgent tasks, attendance |
| GET /notifications | M | unread, cursor → current user's notifications |
| PATCH /notifications/:id | M | read: true/false → own notification |
| POST /notifications/read-all | M | no body → count updated |
| POST /invitations/:id/remind | M | requestId → queued reminder (202) |
| GET /invitations/:id/deliveries | M | delivery attempts, status and safe failure reason |
| POST /website/assets | A | multipart image → validated draft image reference (201) |
| DELETE /website/assets/:id | A | remove unused draft image (not published asset) → 204 |
| GET /public/weddings/:slug/assets/:id | Public | only referenced published image → short-lived redirect/stream |
| GET /api/health (full path) | Public | minimal liveness status, no secrets |

**Example planning response**
```json
{"data": {"tasks": {"pending": 8, "inProgress": 2, "completed": 5}, "expenses": {"totalMinor": 1250000, "currency": "INR"}, "attendance": {"invited": 120, "accepted": 93, "checkedIn": 0}, "upcomingEvents": []}}
```

Attendance totals in a wedding-wide summary are event-attendee places, not unique people; label them clearly. Per-event totals sum active invitation capacities and accepted responses; separately show historical arrivals for revoked/cancelled eligibility where relevant, not as new expected attendance. Wedding-day dashboard polls every 10–15 seconds; scanner confirmation is immediate. Time windows use wedding timezone. Include member announcements and next event when none is active.

For small receipts, wedding cover images and website images, a capped multipart request through Next.js is simpler than another general-purpose upload API. Validate content and size, generate server-owned S3 key/reference, store in the expense, wedding cover or website draft asset list, never accept a raw client S3 key. Public images are served only while referenced in the published snapshot; avoid deleting images still in use. Private originals, receipts, and draft previews stay protected. Configure NGINX and application body limits to agree.

SES delivery events can be consumed by a small internal worker integration (e.g., verified SNS webhook at `/api/v1/internal/email-events` if configured); verify provider signature, expected topic and deduplicate event IDs. Never accept a public request claiming an email was delivered. Worker/job processing has no public API. Keep failures visible in logs/delivery status; manual retries should use a controlled operator script rather than a public admin job console.

## 13. How to implement it in Next.js

Start with three files per feature, adding more only when needed: model, validation, service. Route handlers stay small. No mandatory controller, repository, use-case and adapter class for every simple operation.

```text
src/
  app/api/auth/[...all]/route.ts
  app/api/v1/events/route.ts
  app/api/v1/events/[id]/route.ts
  app/api/v1/guest-access/events/[id]/rsvp/route.ts
  modules/events/event.model.ts
  modules/events/event.validation.ts
  modules/events/event.service.ts
  lib/auth.ts
  lib/db.ts
  lib/api.ts
  worker/index.ts
```

```ts
// app/api/v1/events/route.ts (illustrative skeleton)
import { requireMember } from '@/lib/auth';
import { createEventSchema } from '@/modules/events/event.validation';
import { createEvent } from '@/modules/events/event.service';
import { apiError, ok } from '@/lib/api';

export async function POST(request: Request) {
  try {
    const actor = await requireMember(request); // active membership
    const input = createEventSchema.parse(await request.json());
    const event = await createEvent(actor, input); // scoped write
    return ok(event, 201); // safe DTO, not raw document
  } catch (error) {
    return apiError(error); // controlled status + safe message
  }
}
```

These are planned helpers, not a drop-in implementation. The service must enforce authorization even if called by a Server Action or Server Component. A scoped update should include `{ _id: id, weddingId: actor.weddingId }` in the database filter. For cookie-authenticated mutations, enforce allowed origins/CSRF protection. Validate route IDs and body, cap query sizes, and rate limit auth/guest/QR/upload/send endpoints. Use the Node.js runtime for Mongoose/AWS integrations. Never send stack traces, raw secrets, or database errors to the browser. Use request IDs in logs and return safe error codes.

### Simple build order

| Stage | First working APIs |
|---|---|
| 1 | Auth, /me, wedding creation, membership invites, basic durable email job |
| 2 | Events, tasks, expenses, vendors, planning dashboard |
| 3 | Guests, groups, invitations, guest access, RSVP |
| 4 | Website draft, publish, public pages, announcements |
| 5 | QR check-in, gallery uploads/downloads, livestream, wedding-day dashboard |
| 6 | Remaining reminders, delivery tracking, tests and pilot hardening |

## 14. Tests and decisions before launch

Use Postman or a small HTTP test suite to verify these contracts; run database integration tests for race conditions. A basic authenticated happy path is not enough.

| Test | Expected result |
|---|---|
| Organizer attempts website publish | 403; no changes |
| User reads expense from another wedding | 404; no private information |
| Two accounts accept the same admin slot | One succeeds; other 409 |
| Invalid/expired guest link | 401; no private information |
| Guest requests uninvited event or photo | 404 |
| Family of four RSVPs for five | 400 or 409 if capacity changed; no write |
| Two RSVP writes with same version | One wins; conflicting write gets 409 |
| Same QR confirmation retried | Same result; no extra arrivals |
| Two scanners exceed remaining capacity | One succeeds; other 409 |
| Website draft changed without publish | Public design remains unchanged |
| Unpublished website / existing private invite | Public 404; valid private invitation still works |
| Photo upload not approved | Guest cannot see/download it |
| Worker or SES unavailable | Job remains durable; status not falsely delivered |
| Event cancellation / reschedule | No new attendance for cancelled event; stale reminder superseded |

### Defaults and small additions to the database design

This API design uses Better Auth, Mongoose, Zod and SES as the existing recommended defaults, not newly confirmed technology choices. To make contracts precise, add small fields where necessary: invitation credential nonce/key version/expiry and RSVP cutoff, wedding eligibility revision for concurrent edits, check-in request result metadata, expense void/request key and receipt references, website draft revision and asset references, livestream visibility, and upload staging metadata/quota. No new user-facing modules or required collections. Serialize group membership and invitation writes with a shared wedding-level revision in the same transaction, so concurrent group moves cannot bypass event overlap checks. Retain job idempotency and leases; keep sensitive delivery payloads encrypted and expiring. Default choices: stable slug after first publish, INR-only pilot, one guest cookie context, no silent link rotation; reconstructible HMAC invitation tokens (hash plus nonce/key version, no plaintext). Confirm these while coding; they do not change the frozen scope.

Before real weddings, set domain, Atlas tier/backups, retention/deletion policy, expiry periods, RSVP cutoffs, rate limits, upload quotas and recovery process. One EC2 instance remains a single point of failure; the API design is not a high-availability guarantee. No code has been implemented or tested here: this is the contract to build against.

### References

- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js authentication: https://nextjs.org/docs/app/guides/authentication
- Next.js backend guide: https://nextjs.org/docs/app/guides/backend-for-frontend
- Better Auth email/password: https://better-auth.com/docs/authentication/email-password
- MongoDB atomic updates: https://www.mongodb.com/docs/manual/core/write-operations-atomicity/
- S3 POST policy: https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sigv4-HTTPPOSTConstructPolicy.html

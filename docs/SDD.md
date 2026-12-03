---
title: 'EasyMarriage — System Design Document'
subtitle: 'Architecture, Data Model, API Contracts & Deployment Design'
author: 'EasyMarriage Engineering'
date: '3 December 2026'
---

# Document control

| Field | Value |
|---|---|
| Document | EasyMarriage System Design Document (SDD) |
| Version | 1.0 |
| Status | **Implementation baseline — first technical edition** |
| Date | 3 December 2026 |
| Product baseline | EasyMarriage PRD v1.1, 19 approved MVP modules |
| Initial release | Controlled pilot, approximately 3–5 real weddings |
| Deployment | Single AWS EC2 instance, Docker Compose, NGINX |
| Owner | EasyMarriage Engineering |

**Scope guardrail.** This is a technical implementation of the frozen PRD, not a new feature proposal. The final Next.js choice **supersedes the older PRD's Express.js technology assumption**, without changing its product behavior. No standalone Express API, microservices, multi-wedding dashboard, budgeting, WhatsApp API, native apps, CI/CD pipeline, or vendor marketplace is introduced.

**Decision provenance.** Explicitly selected: modular monolith; Next.js App Router; Node.js; MongoDB Atlas; S3; EC2; Docker and Compose; NGINX; MongoDB durable jobs and separate worker; one instance; controlled pilot; defer CI/CD. **Implementation defaults adopted in this SDD, not separately confirmed:** TypeScript, Better Auth, MongoDB sessions, Mongoose, Zod, Amazon SES, Sharp, Let's Encrypt/Certbot, AWS Mumbai as preferred region, CloudWatch and AWS Systems Manager Parameter Store. These defaults may be substituted without expanding PRD scope. Domain ownership and an initial cost ceiling remain deployment configuration items.

# Contents

- [1. Executive architecture summary](#1-executive-architecture-summary)
- [2. System boundaries and module ownership](#2-system-boundaries-and-module-ownership)
- [3. Identities, authorization, and multi-tenancy](#3-identities-authorization-and-multi-tenancy)
- [4. Data architecture and schema contracts](#4-data-architecture-and-schema-contracts)
- [5. API architecture and contract conventions](#5-api-architecture-and-contract-conventions)
- [6. Critical workflow specifications](#6-critical-workflow-specifications)
- [7. Background jobs and email reliability](#7-background-jobs-and-email-reliability)
- [8. Storage, privacy and media delivery](#8-storage-privacy-and-media-delivery)
- [9. Rendering, cache and interactive UX](#9-rendering-cache-and-interactive-ux)
- [10. EC2, Docker Compose and NGINX deployment design](#10-ec2-docker-compose-and-nginx-deployment-design)
- [11. Observability, backup and disaster recovery](#11-observability-backup-and-disaster-recovery)
- [12. Security and privacy review checklist](#12-security-and-privacy-review-checklist)
- [13. Quality attributes and performance verification](#13-quality-attributes-and-performance-verification)
- [14. Implementation roadmap and dependency order](#14-implementation-roadmap-and-dependency-order)
- [15. Repository structure and coding conventions](#15-repository-structure-and-coding-conventions)
- [16. Open implementation parameters and change control](#16-open-implementation-parameters-and-change-control)
- [Appendix A. Engineering acceptance examples](#appendix-a-engineering-acceptance-examples)
- [Appendix B. Official reference documentation](#appendix-b-official-reference-documentation)

# 1. Executive architecture summary

EasyMarriage is a **single deployable application codebase with two Node.js runtime processes**: a Next.js web server and a durable background-job worker. An NGINX reverse proxy provides HTTP routing and TLS termination. The processes run as three Docker Compose services on one EC2 instance. MongoDB Atlas hosts application records, sessions, and scheduled-job state. Private Amazon S3 buckets store images, photographs, and receipts. Amazon SES is the proposed transactional email service. There is no inter-service HTTP hop between frontend and an Express API.

**Logical request path**

```text
Browser (Bride / Groom / Organizer / Guest)
  |
  | HTTPS
  v
NGINX (EC2, Docker)
  |
  +--> Next.js web (EC2, Docker)
         |-- App Router pages, Server Components and Client Components
         |-- Server Actions and Route Handlers
         |-- Session / invitation authentication
         |-- Authorization and application services
         |-- Domain repositories --> MongoDB Atlas
         |-- Media grants / metadata --> Private Amazon S3
         +-- Durable jobs --> MongoDB Atlas jobs collection
                                     ^
                                     |
                             Node.js worker (EC2, Docker)
                               |-- Amazon SES (email)
                               +-- S3 photo validation / thumbnails

Browser -- presigned upload / download --> S3 (only after server permission)
```

## 1.1 Architectural decisions

| ADR | Decision | Reason / constraint |
|---|---|---|
| ADR-001 | Modular monolith | One shared business model, avoids distributed coordination |
| ADR-002 | Full-stack Next.js App Router | SSR for wedding websites and direct server-side domain access |
| ADR-003 | Node.js LTS + TypeScript | Shared type system for web and worker |
| ADR-004 | Single EC2 + Compose | Controlled pilot, simple manual operations; **not high availability** |
| ADR-005 | NGINX as reverse proxy | TLS, canonical host, request forwarding, protection of port 3000 |
| ADR-006 | MongoDB Atlas, shared collections | Several isolated wedding workspaces; no database per wedding |
| ADR-007 | Private S3 with signed operations | Wedding gallery originals and receipts must not become public objects |
| ADR-008 | MongoDB-backed durable queue | No additional queue service during pilot; worker runs separately |
| ADR-009 | Database sessions for admins/organizers | Revocation and immediate membership enforcement |
| ADR-010 | Event-invitation aggregate owns current attendance | Single-document atomic updates for common RSVP/check-in operations |
| ADR-011 | Draft/published website presentation separated from live events | No accidental publication of design edits; event updates still go live |
| ADR-012 | Manual container releases; no CI/CD | Matches user choice; tests, migration review, rollback remain required |

## 1.2 Pilot load assumptions (test inputs, not quotas)

| Indicator | Planning scenario |
|---|---|
| Weddings | 3–5 active weddings |
| Guests | 300–500 invitees per wedding |
| Organizers | 5–15 per wedding |
| RSVP burst | 20–50 simultaneous attempts across weddings |
| Check-in devices | 10–20 simultaneous scanners |
| Photos | Hundreds to thousands per wedding |
| Deployment | One EC2 instance, candidate 2 vCPU / 4–8 GiB RAM; benchmark before selection |

Scale only after measuring queue latency, peak memory during photo processing, database connection usage, file transfer volume, and p95 request latency. A single instance is a deliberate pilot risk; PRD availability targets are **objectives to validate**, not an achieved guarantee.

# 2. System boundaries and module ownership

The Next.js process handles HTTP transport and rendering. Business logic lives in domain modules. Each module exposes services; only its repository accesses its owned collections. Other modules call its public service rather than modifying its documents directly. Cross-module operations are orchestrated by application use cases and use transactions where atomicity is required.

| PRD module | Owner / major service | Source of truth |
|---|---|---|
| M01 Authentication | AuthIntegration, SessionGuard | Better Auth collections |
| M02 Wedding setup | WeddingService | weddings |
| M03 Organizer management | MembershipService | memberships, membershipInvitations |
| M04 Event management | EventService | events |
| M05 Planning dashboard | PlanningQueryService | Read models computed from events/tasks/expenses/RSVP |
| M06 Task planner | TaskService | tasks |
| M07 Expense tracker | ExpenseService | expenses, media references |
| M08 Vendor management | VendorService | vendors |
| M09 Guest management | GuestService | guests, guestGroups |
| M10 Digital invitations | InvitationService | invitations, eventInvitations |
| M11 RSVP | RSVPService | eventInvitations.rsvp |
| M12 Notifications | NotificationService, JobService | notifications, jobs, emailDeliveries |
| M13 Guest portal | GuestPortalQueryService | Published website + invitation permissions |
| M14 YouTube livestream | EventService, StreamEmbed | events.youtubeLive |
| M15 Photo gallery | GalleryService, MediaService | galleries, photos, S3 |
| M16 QR check-in | CheckInService | eventInvitations.checkIn, checkInOperations |
| M17 Wedding-day dashboard | WeddingDayQueryService | Event/task/RSVP/check-in projections |
| M18 Platform/security | Infrastructure adapters/guards | Shared infrastructure and auditLogs |
| M19 Wedding website builder | WebsiteService | weddingWebsites |

**Layer contract:** React UI / App Router -> Server Action or Route Handler -> authentication and capability check -> use-case/application service -> domain model -> repository -> Atlas/S3/job adapter. Server Components may call authorized query services directly rather than HTTP-calling their own API. Route Handlers and Server Actions both revalidate authorization.

## 2.1 Runtime topology

- `nginx`: internet-facing reverse proxy; only ports 80/443 exposed.
- `web`: standalone Next.js server on an internal Docker network; health and readiness endpoints; does not run scheduled jobs.
- `worker`: consumes MongoDB jobs and performs SES/email and photo operations; no listening public port.
- Atlas, S3, and SES: managed cloud services, external to EC2; no MongoDB container on the server.
- All state critical to restoring the app lives outside ephemeral container filesystems, except short-lived processing scratch files.

# 3. Identities, authorization, and multi-tenancy

## 3.1 Administrator and organizer login

Use **Better Auth (proposed)** with its official MongoDB adapter. Let Better Auth own user, account, session and verification records. App membership documents reference its stable user ID. Do not create a parallel password/user database.

1. User signs up with email/password; email verification is required before joining an operational wedding.
2. Better Auth validates credentials and issues a secure, HttpOnly session cookie.
3. For every protected request, the server resolves the session, then loads *current active* wedding membership.
4. Each domain action checks its capability, its resource's `weddingId`, and all referenced child entities.
5. Organizer revocation takes effect via membership check even if a previously issued cookie has not expired.

**Session defaults:** Secure cookie with SameSite=Lax, `HttpOnly`, seven-day idle/expiry policy as configured; server-managed invalidation on password reset; disable session-cookie caching if it delays immediate revocation. Re-authentication for admin replacement and sensitive account changes. Rate limit login, resets and invitations. The exact library version, cookie attributes and session expiration are validated against the pinned release during implementation.

## 3.2 Roles and capability matrix

| Capability | Bride/Groom admin | Organizer | Invitation guest | Photographer upload grant |
|---|---|---|---|---|
| Wedding settings / admin replacement | Full | None | None | None |
| Organizer invitations and removal | Full | None | None | None |
| Events, tasks, expenses, vendors | Full | Operational | None | None |
| Guest list, invitations, RSVP dashboard | Full | Operational | Own invited responses only | None |
| QR scanning/check-in | Yes | Yes | Present QR only | None |
| Website theme/draft/publish | Full | None | None | None |
| Photo upload/publish | Full | Full | None | Upload only; no publish |
| Private event gallery viewing | Full | Full | Only permitted event gallery | Not implicitly |

Enforce **both role and resource ownership**. Frontend gating is convenience, never security. A staff member cannot access another wedding by changing an ID in a URL or JSON payload.

## 3.3 Tenant key model

Every wedding-owned collection has a required immutable `weddingId` (Mongo ObjectId or consistent string ID; choose one in code). Server-scoped repository calls receive a trusted `WeddingContext`, never a user-supplied unrestricted wedding ID. For every related ID (`eventId`, `guestId`, `vendorId`, `galleryId`), verify it belongs to the same wedding. Public lookups by slug use intentionally restricted projection/DTOs.

Enforce one **active** wedding membership per authenticated user with a partial unique index on `userId`. Enforce one active Bride slot and one active Groom slot with a partial unique index on `(weddingId, role)` for those two roles. Organizer roles are unrestricted per wedding. Use a transaction / conditional claim when accepting a pending admin invitation; the initial wedding may have one active admin and one vacant/pending slot. Admin replacement requires verified recovery; do not introduce a third admin.

## 3.4 Guest, QR and photographer tokens

Guests do **not** receive accounts. Invitees receive high-entropy opaque bearer links. Persist only hashed credentials, with explicit invitation/wedding scope, expiry or revocation as appropriate. Avoid placing raw tokens in logs, telemetry, email-provider tags, referrers or analytics.

**Preferred flow:** open `/i/[token]` -> validate token -> exchange into a short-lived, scoped HttpOnly guest-session cookie -> redirect to a tokenless guest page. The first landing request must be explicitly redacted in NGINX and application access logs; use `Referrer-Policy: no-referrer`, and avoid third-party analytics/scripts on sensitive pages. Token regeneration invalidates earlier sessions or checks the current invitation version.

Use **distinct** QR/check-in tokens scoped to each event invitation: a QR token only resolves attendance eligibility when an authenticated operator scans it. It must not grant RSVP, invitation, or gallery access. Photographer upload grants scope to gallery/event and allow upload only; they must never inherit organizer permissions.

## 3.5 CSRF, XSS, and authorization

Session-cookie mutations require proper origin/CSRF protection; treat all Server Actions and Route Handlers as publicly callable and verify on the server. Validate rich text as plain text or sanitize at display. Verify redirect destinations and image sources; use Content Security Policy where practical, constrained by YouTube embeds and the Next.js runtime. Do not expose MongoDB/Mongoose documents directly as API responses.

# 4. Data architecture and schema contracts

**Database:** one EasyMarriage application database per environment in Atlas. Production data is separate from staging/development. Mongoose is proposed for domain schemas; Better Auth's MongoDB adapter owns its own collections using the native driver. Reuse database connections / pools, avoid one connection per request, set query timeouts and bounded pagination. Use Zod at HTTP boundaries and explicit domain invariants in services.

## 4.1 Common document contract

Every wedding-owned document uses: `_id`, `weddingId`, `createdAt`, `updatedAt`; optional `createdBy`, `updatedBy`, `archivedAt`, `version` as relevant. Use stable IDs, UTC instants and a configured IANA time zone per wedding (`Asia/Kolkata` initial default). Normalize emails for equality; keep display capitalization separately. Money is stored in integer minor currency units (`amountMinor: 500000` for ₹5,000) and currency ISO code (`INR`). Sensitive tokens are stored as hashes, never raw.

## 4.2 Primary collection definitions

| Collection | Required / key fields | Notes and invariants |
|---|---|---|
| `weddings` | `_id`, `brideName`, `groomName`, `primaryDate`, `timezone`, `status`, `createdBy` | One workspace per couple; status active/archived |
| `memberships` | `weddingId`, `userId`, `role`, `status`, `joinedAt`, `revokedAt?` | Active-role uniqueness; revoke, do not erase history |
| `membershipInvitations` | `weddingId`, `inviteeEmailNormalized`, `role`, `tokenHash`, `status`, `expiresAt`, `invitedBy` | Role either organizer or vacant Bride/Groom slot |
| `events` | `weddingId`, `title`, `startAt`, `endAt?`, `venue`, `status`, `publicVisible`, `youtubeLive?` | Custom events; current operational state, UTC times |
| `tasks` | `weddingId`, `eventId?`, `title`, `priority`, `status`, `dueAt?`, `assignedTo?`, `completedBy?`, `completedAt?` | Assignment targets active membership; completion history |
| `expenses` | `weddingId`, `eventId?`, `vendorId?`, `payerUserId`, `payerSnapshot`, `amountMinor`, `currency`, `paidAt`, `category`, `receiptIds[]` | One actual payment per record; never a budget |
| `vendors` | `weddingId`, `name`, `serviceType`, `contacts`, `eventIds[]`, `archivedAt?` | Directory only, no vendor accounts or marketplace |
| `announcements` | `weddingId`, `eventId?`, `text`, `visibility`, `publishedAt?` | Public/private distinction |
| `guests` | `weddingId`, `name`, `email?`, `phone?`, `guestGroupId?`, `archivedAt?` | Private records, optional contact fields |
| `guestGroups` | `weddingId`, `name`, `memberGuestIds[]` or query-based membership | Membership of a family independent of invitation limits |
| `invitations` | `weddingId`, `recipientType`, `recipientId`, `accessTokenHash`, `tokenVersion`, `status`, `expiresAt?`, `sentAt?` | One family or individual recipient, revocable bearer access |
| `eventInvitations` | `weddingId`, `invitationId`, `eventId`, `maxAttendees`, `status`, `rsvp`, `checkIn`, `qrTokenHash` | Owns event eligibility and current counts |
| `checkInOperations` | `weddingId`, `eventInvitationId`, `requestId`, `delta`, `operatorId`, `resultingCount`, `createdAt` | Unique idempotency record for successful mutations |
| `galleries` | `weddingId`, `eventId`, `title`, `status`, `visibility` | Private per invited event; event-specific grants |
| `photos` | `weddingId`, `galleryId`, `s3Key`, `thumbnailKeys`, `state`, `size`, `mediaType`, `uploadedBy`, `publishedAt?` | States pending/processing/ready/published/rejected |
| `uploadGrants` | `weddingId`, `galleryId`, `tokenHash`, `expiresAt`, `revokedAt?`, `limits` | Restricted photographer grants |
| `uploadSessions` | `weddingId`, `galleryId`, `objectKey`, `state`, `expiresAt`, `expectedType`, `maxBytes` | Track direct S3 upload completion and abandoned uploads |
| `weddingWebsites` | `weddingId`, `slugNormalized`, `status`, `draft`, `published`, `draftRevision`, `publishedRevision` | Exactly one website per wedding; design vs operational data |
| `notifications` | `weddingId`, `userId`, `type`, `payload`, `readAt?` | In-app member notifications |
| `jobs` | `type`, `weddingId?`, `idempotencyKey`, `payload`, `status`, `runAt`, `attempts`, `leaseUntil?`, `lockedBy?` | Durable job delivery and scheduling |
| `emailDeliveries` | `weddingId?`, `jobId`, `recipient`, `template`, `providerMessageId?`, `status`, `attempts` | Sending and bounce/complaint state; minimize PII |
| `auditLogs` | `weddingId`, `actorType`, `actorId?`, `action`, `resourceType`, `resourceId`, `at`, `metadata` | Sensitive action history, exclude raw secrets |

Better Auth collections (`user`, `account`, `session`, verification tables/collections) are owned by the pinned library and **are not recreated** as custom Mongoose models.

## 4.3 Event invitation aggregate and counting rules

```ts
interface EventInvitation {
  weddingId: Id;
  invitationId: Id;
  eventId: Id;
  maxAttendees: number;        // integer >= 1
  status: 'active' | 'revoked';
  rsvp: {
    response: 'pending' | 'accepted' | 'declined';
    attendeeCount: number;     // 0 ... maxAttendees
    version: number;
    updatedAt?: Date;
  };
  checkIn: {
    attendeeCount: number;     // 0 ... maxAttendees
    version: number;
    updatedAt?: Date;
  };
  qrTokenHash: string;
}
```

**Invited capacity**, **RSVP expected count**, and **actual checked-in count** are independent. A family may be invited for four, RSVP three, and check in two. A family may have different capacities across events. Declining sets RSVP count to zero; editing is allowed while the invitation/RSVP window is open. The absence of guest contact information does not block manually shared invitations.

**RSVP concurrent update:** require `expectedVersion`, check current token/event authorization and capacity, then perform conditional atomic update on `eventInvitations` with `(id, rsvp.version, status)` filter. If the filter fails, return HTTP `409 RSVP_VERSION_CONFLICT` and the current state on a subsequent read. Multi-document audit/job generation uses a transaction or a reliable outbox mechanism when these side effects must be committed together.

**Check-in concurrency:** after QR resolution, the authenticated operator confirms arrival count and supplies an idempotency `requestId`. In one transaction, insert a unique `(eventInvitationId, requestId)` operation, conditionally update `checkIn.attendeeCount` if resulting total is <= allowed capacity, and record an audit event. A duplicate request returns its original result. A second *legitimate* arrival uses a new request ID; simple rescanning without confirmation never increments. Corrections require authorized operator action and negative deltas with nonnegative lower bound.

**Double-counting guard:** for each event, the same identified guest must not be simultaneously active in two overlapping individual/family invitations; maintain a server-checked unique invitation participation mapping as appropriate when named members are linked to a group. For unnamed +1 attendees, invitation capacity is the tracking authority. This is a domain invariant, not merely a frontend warning.

## 4.4 Website design state

```ts
interface WebsitePresentation {
  theme: 'royal-elegant' | 'modern-minimal' | 'traditional-indian';
  colors: Record<string, string>;
  sections: Array<{ id: string; visible: boolean; order: number; content: object }>;
}
interface WeddingWebsite {
  weddingId: Id;
  slugNormalized: string;
  status: 'draft' | 'published' | 'unpublished';
  draft: WebsitePresentation;
  published?: WebsitePresentation;
  draftRevision: number;
  publishedRevision?: number;
  publishedAt?: Date;
}
```

The current published presentation is a snapshot; updates to theme, section ordering and text require publication. Public event dates/venues, approved announcements and allowed streams are loaded from `events` at read time, with explicit cache invalidation when operational data changes. Hiding an RSVP section must not disable the underlying invitation route. Unpublishing the public wedding page does not automatically revoke invitations or galleries. Slug changes are controlled, with old-slug redirect records where appropriate so existing links do not break.

## 4.5 Primary indexes

| Collection | Index / constraint |
|---|---|
| memberships | Partial unique `{ userId: 1 }` when `status: 'active'` |
| memberships | Partial unique `{ weddingId: 1, role: 1 }` for active Bride/Groom slots |
| membershipInvitations | Unique `tokenHash`; `(weddingId, status, expiresAt)` |
| events | `(weddingId, startAt)` |
| tasks | `(weddingId, status, dueAt)`; `(weddingId, assignedTo, status)` |
| expenses | `(weddingId, paidAt)`; `(weddingId, eventId, paidAt)` |
| guests | `(weddingId, guestGroupId)`; searchable normalized name |
| invitations | Unique `accessTokenHash` |
| eventInvitations | Unique `(weddingId, invitationId, eventId)`; unique `qrTokenHash` |
| checkInOperations | Unique `(eventInvitationId, requestId)` |
| weddingWebsites | Unique `weddingId`, unique `slugNormalized` |
| galleries/photos | `(weddingId, eventId)` and `(weddingId, galleryId, state)` |
| jobs | Unique `idempotencyKey`; `(status, runAt, leaseUntil)` |
| auditLogs | `(weddingId, at)`; indexed retention/archive fields |

Create indexes through controlled migration/setup scripts, not every application startup. Verify partial-index filter correctness with the deployment's MongoDB version. Do not infer access authorization from successful lookup of an opaque record ID.

# 5. API architecture and contract conventions

## 5.1 Transport choices

Use Next.js **Server Components** for initial authorized reads, **Server Actions** for forms and mutations convenient within the app, and **Route Handlers** for explicit HTTP entry points (guest token exchange, RSVP, QR check-in, S3 grants, SES event callbacks, health checks). All call the same application services. Explicit APIs use `/api/v1` except Better Auth's `/api/auth/[...all]` integration.

**Request invariants:** Zod validation; server-resolved identity/tenant; bound IDs; HTTP method restrictions; request size and rate limits; no untrusted user-supplied `weddingId` as authority; idempotency key on at-least-once actions; domain error mapping. **Response:** curated DTOs, UTC timestamps in ISO 8601, no password hashes/token hashes/private storage keys, paginated large lists.

## 5.2 Resource endpoint inventory

| Owner | Example routes and verbs | Access |
|---|---|---|
| Auth | `/api/auth/[...all]` | Better Auth-managed |
| Weddings | `POST /api/v1/weddings`; `GET/PATCH /api/v1/weddings/current` | Authenticated admin |
| Memberships | `GET /api/v1/memberships`; `POST /api/v1/membership-invitations`; `POST /api/v1/membership-invitations/accept`; `DELETE /api/v1/memberships/:id` | Admin for management; valid invite for accept |
| Events | `GET/POST /api/v1/events`; `GET/PATCH /api/v1/events/:id`; `POST /api/v1/events/:id/cancel` | Admin/organizer |
| Dashboard | `GET /api/v1/dashboards/planning` | Admin/organizer |
| Tasks | `GET/POST /api/v1/tasks`; `PATCH /api/v1/tasks/:id`; `POST /api/v1/tasks/:id/complete`; `POST /api/v1/tasks/:id/reopen` | Admin/organizer |
| Expenses | `GET/POST /api/v1/expenses`; `PATCH /api/v1/expenses/:id`; `GET /api/v1/expenses/summary` | Admin/organizer |
| Vendors | `GET/POST /api/v1/vendors`; `PATCH /api/v1/vendors/:id`; `POST /api/v1/vendors/:id/archive` | Admin/organizer |
| Guests/groups | `GET/POST /api/v1/guests`; `GET/POST /api/v1/guest-groups` | Admin/organizer |
| Invitations | `POST /api/v1/invitations`; `POST /api/v1/invitations/:id/send`; `POST /api/v1/invitations/:id/revoke` | Admin/organizer |
| Guest access | `POST /api/v1/guest-access/exchange`; `GET /api/v1/guest-access/invitation`; `PUT /api/v1/guest-access/event-invitations/:id/rsvp` | Valid guest token/session |
| Notifications | `GET /api/v1/notifications`; `PATCH /api/v1/notifications/:id/read` | Authenticated member |
| Public site | `GET /api/v1/public/weddings/:slug`; Next.js `/w/[slug]` | Public DTO only |
| Galleries | `GET /api/v1/galleries`; `POST /api/v1/media/uploads/authorize`; `POST /api/v1/media/uploads/complete`; `POST /api/v1/photos/:id/publish`; `GET /api/v1/photos/:id/download` | Scope-dependent |
| Check-in | `POST /api/v1/check-ins/resolve`; `POST /api/v1/check-ins/confirm`; `POST /api/v1/check-ins/correct` | Admin/organizer |
| Wedding-day | `GET /api/v1/dashboards/wedding-day` | Admin/organizer |
| Website builder | `GET/PATCH /api/v1/website/draft`; `POST /api/v1/website/publish`; `POST /api/v1/website/unpublish`; `PATCH /api/v1/website/slug` | Admin |
| Platform | `GET /api/health/live`; `GET /api/health/ready` | Minimal public liveness / restricted readiness |

All listed routes are **contract targets**; not every server-side query needs a corresponding browser API. Event YouTube URL updates are part of EventService, not a custom streaming backend. Dashboard endpoints are read-only projections, not authoritative data stores.

## 5.3 Example contracts

**Create event**

```http
POST /api/v1/events
Cookie: <authenticated session>
Content-Type: application/json

{
  "title": "Reception",
  "startAt": "2027-02-04T14:00:00.000Z",
  "endAt": "2027-02-04T18:00:00.000Z",
  "venue": { "name": "Example Hall", "address": "Ahmedabad, Gujarat, India" },
  "publicVisible": true
}
```

Server gets `weddingId` from active membership; response: `201 {"data":{"id":"evt_...", "title":"Reception", ...}}`. Client-supplied `weddingId` is ignored/rejected.

**Submit guest RSVP**

```http
PUT /api/v1/guest-access/event-invitations/:id/rsvp
Cookie: <scoped guest session>
Content-Type: application/json

{"response":"accepted","attendeeCount":3,"expectedVersion":2}
```

Server requires event eligibility, open editing window and 0 <= count <= max. `200` returns current `rsvp` DTO and new version; stale input -> `409 RSVP_VERSION_CONFLICT`; invalid invitation -> safe `401/403/404`, with no leaked guest data.

**Confirm check-in**

```http
POST /api/v1/check-ins/confirm
Cookie: <authenticated organizer session>
Idempotency-Key: <UUID for this confirmation>
Content-Type: application/json

{"eventInvitationId":"...","delta":2}
```

`200` returns updated checked-in total; repeated identical idempotency key returns original result. Exceeding capacity -> `409 ATTENDANCE_CAPACITY_EXCEEDED`. A scan alone calls `resolve`, not `confirm`.

**Authorize upload**

```http
POST /api/v1/media/uploads/authorize
Cookie: <authorized member or restricted photographer session>
Content-Type: application/json

{"galleryId":"...","contentType":"image/jpeg","sizeBytes":8250100}
```

Returns an upload session ID, unique object key implicitly owned by the server, and an expiring presigned POST policy (with content-length-range) or equivalent authorized upload grant. After browser upload, `complete` verifies the object and queues validation; it does **not** publish the photo.

## 5.4 Error taxonomy

| HTTP | Code / meaning |
|---|---|
| 400 | `VALIDATION_ERROR` for malformed input |
| 401 | `UNAUTHENTICATED` or `INVALID_GUEST_ACCESS` |
| 403 | `FORBIDDEN` (authenticated but insufficient capability) |
| 404 | `NOT_FOUND` (including deliberately masked cross-tenant IDs) |
| 409 | `RSVP_VERSION_CONFLICT`, `ATTENDANCE_CAPACITY_EXCEEDED`, `ADMIN_SLOT_OCCUPIED` |
| 413 | `UPLOAD_TOO_LARGE` |
| 429 | `RATE_LIMITED` |
| 503 | `SERVICE_UNAVAILABLE` / temporary Atlas or storage outage |

Error envelope: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`. Return useful validation details without leaking private fields, token existence, traces or MongoDB errors.

# 6. Critical workflow specifications

## 6.1 Wedding creation and administrator onboarding

Authenticated initial user creates wedding and Bride or Groom slot in a transaction. The other slot is vacant until invite acceptance. Membership invitation has hashed one-use token, expiration and role claim. Acceptance verifies email and available slot, then conditionally creates membership. Concurrent acceptance cannot produce a third admin. Existing users with another active wedding cannot accept. Lost-account recovery is an audited manual verified support process; never automatically grant a third permanent role.

## 6.2 Organizer lifecycle

Invite -> email job -> account verification/sign-in -> membership acceptance -> operational access. On removal, mark membership revoked and invalidate usable authorization immediately; retain tasks, expense payer snapshots and audit history. Assigned pending tasks are unassigned or flagged for reassignment. Do not cascade-delete records authored by that organizer.

## 6.3 Event change and notification

Change event status, venue, date or time -> validate -> update event -> invalidate cached public event data -> write notification intent (transactional outbox when required) -> schedule/send appropriate email. Reminder worker checks latest event revision and current recipient eligibility before delivery. Cancelled events reject new check-ins and should not send stale invitations/reminders. Existing RSVP history is preserved unless an authorized explicit reset operation is implemented.

## 6.4 Expense consistency

An expense represents **actual paid money**. One payer, one payment amount, optional event/vendor and receipt. Multiple installments are separate payment records; no planned installment schedule/budget feature. Totals derive from non-void records; correction/void operations create audit records and use clear statuses. Never lose historical payer information when a membership is revoked.

## 6.5 Wedding website publication and privacy

Admin edits `draft` and previews. `publish` atomically copies a validated draft revision to `published` and sets publication state; organizer cannot call publish. Public route `/w/[slug]` resolves published presentation plus *currently public* event data and announcements. Private gallery and RSVP endpoints require guest access regardless of whether the section is hidden. Public website unpublishing does not revoke private invitation functionality. Theme selection changes appearance only, not features or data. Avoid cache bleeding between wedding slugs or guest sessions.

## 6.6 Photographer photo upload

Restricted upload token -> validate grant scope/rate/size/type -> create `uploadSession` and unique private S3 key -> browser uploads using presigned POST -> completion endpoint verifies actual object metadata -> job validates content signature/image decode and produces preview using Sharp -> mark ready/unpublished -> organizer/admin publishes -> authorized guests may view/download. Never trust declared MIME alone; no direct public ACLs or permanent private media URLs. Clean abandoned sessions and S3 multipart remnants.

## 6.7 QR check-in and degraded operation

Scanner requires admin/organizer session and selects current event. QR `resolve` displays eligible group and current count but does not mutate. Operator confirms incremental arriving headcount with unique request ID; atomic capacity guard + idempotency. Two concurrent scanners cannot over-count. On camera failure use authenticated manual name/record lookup. On internet failure use an **external manual roster** and reconcile only after reconnecting; real offline sync is excluded from the pilot. Venue operations need a printed/downloadable roster before the event without creating a new transportation/check-in module.

# 7. Background jobs and email reliability

A **MongoDB durable queue** runs in the existing Atlas database. Web requests only persist job intent; a separate worker process claims and executes jobs. No critical email is implemented as an unawaited fire-and-forget function in the Next.js request lifecycle.

## 7.1 Job state and algorithm

States: `pending -> processing -> completed`; retry failure returns to `pending` with future `runAt`; exhausted attempts become `dead`, with alert and manual recovery. Each job has `idempotencyKey`, `attempts`, `maxAttempts`, `runAt`, `lockedBy`, `leaseUntil`, minimal payload and last error summary. Worker uses atomic `findOneAndUpdate` to claim an eligible job, with a bounded lease and heartbeat for long photo-processing jobs. Claim only jobs due, or abandoned after lease expiry. Use exponential retry backoff with jitter; re-check live event/token/recipient state before side effects.

**Durability guarantee:** At-least-once attempt, **not** exactly-once execution. SES may accept a message just before the worker crashes without a durable acknowledgement, resulting in a possible duplicate on retry. Use delivery records and deduplication where possible, recognize residual uncertainty, and do not claim perfect exactly-once external email delivery.

**Atomic write + notification:** In the same MongoDB transaction, save critical domain change plus an outbox/job intent when needed. Perform SES calls only after commit. On worker restart, outstanding jobs remain recoverable. Avoid using TTL deletion timers as the reminder scheduler; TTL is for eventual cleanup only.

## 7.2 Job types

| Job | Producer | Consumer action |
|---|---|---|
| `SEND_INVITATION_EMAIL` | Invitations | SES template with secure link |
| `SEND_ACCOUNT_EMAIL` | Auth workflows | Verification/reset email |
| `SEND_TASK_REMINDER` | Tasks/scheduler | Recheck assignment and due time; notify member |
| `SEND_EVENT_REMINDER` | Event/scheduler | Recheck current event and recipients |
| `SEND_RSVP_REMINDER` | Invitations/scheduler | Recheck pending responses and email availability |
| `SEND_EVENT_CHANGE` | EventService | Notify affected event invitees |
| `PROCESS_PHOTO` | Upload completion | Validate and generate S3 thumbnail variants |
| `CLEAN_UPLOAD_SESSION` | Scheduled sweep | Remove incomplete uploads and metadata |

**SES configuration:** Verified sending identity, DKIM and SPF/DMARC, production access (sandbox removal), email suppression/bounce/complaint handling and delivery event recording. SES configuration sets plus SNS notifications are an optional feedback integration; if not implemented at pilot launch, operational metrics and provider failure handling must still satisfy the release checklist. Use an EC2 IAM role, not embedded AWS access keys.

# 8. Storage, privacy and media delivery

## 8.1 S3 layout

Suggested logical prefixes (not authorization boundaries by themselves):

```text
s3://easymarriage-media-prod/
  weddings/<weddingId>/website/...
  weddings/<weddingId>/gallery/<galleryId>/original/...
  weddings/<weddingId>/gallery/<galleryId>/thumb/...
  weddings/<weddingId>/receipts/...
  temporary/uploads/<uploadSessionId>/...
```

Use globally unique object keys, a private bucket and S3 Block Public Access. Scope the EC2 instance role to required bucket prefixes/actions. Separate production and development buckets or distinct accounts/configurations. For uploads, issue short-lived presigned POSTs with size restriction where feasible; verify the final stored object's content, size, owner and key. Presigned download URLs are bearer capabilities, can be reshared until expiry, and should have short lifetimes.

## 8.2 Media access policy

| Media | Allowed access | Delivery |
|---|---|---|
| Website published hero/story image | Public after publication | Application-mediated/cached; no unrestricted bucket ACL |
| Unpublished website assets | Admin only | Signed, authorized preview |
| Event gallery thumbnail | Admin/organizer and invited guest for that event | Authorized short-lived URL/proxy |
| Original gallery photo | Same authorized event scope | Authorized short-lived S3 URL |
| Expense receipt | Active admin/organizer of same wedding | Authorized short-lived URL |
| Pending photo | Uploader with grant + management users only | Not visible to guests |

Public presentation cache must be invalidated on publication/unpublication. Public images already stored by a viewer/browser or intermediate cache may persist; unpublishing is not retroactive removal from users' devices. No CloudFront required for pilot; add later if traffic and delivery demand it.

## 8.3 Limits and privacy rules

Proposed **configurable launch defaults**, subject to pilot benchmarking: JPEG/PNG/WebP input, 20 MiB per photo initially, at most 10 concurrent uploads per uploader, 1–5 MiB receipts, and capped photo-processing concurrency (1–2 tasks on 4–8 GiB EC2). Exact quotas per wedding and retention/delete periods are launch configuration decisions, not new PRD modules. Do not promise unlimited S3 storage or lossless availability until costs and limits are tested.

Minimize retained guest contact information; protect receipts and gallery data; apply appropriate user-facing notices, photo sharing expectations, removal workflows and applicable Indian data-protection requirements. Document archival/deletion policy **before** use with real weddings; default product behavior is no surprise automatic wedding deletion. Support confirmed manual/archive deletion requests with audit and restoration considerations.

# 9. Rendering, cache and interactive UX

- **Server Components:** published wedding pages, guest invitation landing, event details and initial authenticated dashboard reads.
- **Client Components:** RSVP controls, task actions, website drag/drop editor (keyboard alternative), camera QR scanner and upload progress.
- **Cacheable:** public website presentation and public event content by slug, with explicit invalidation on publish/event updates.
- **Not public-cacheable:** session-protected data, invitee-specific RSVP, gallery authorization, check-in and expenses. Set appropriate `Cache-Control: private, no-store` for bearer/session views.
- **Polling:** wedding-day dashboard refresh approximately every 10–15 seconds initially. QR scan confirms immediately on request; no WebSocket server is required.
- **SEO:** public published website receives metadata and canonical URL, but personalized private invitation routes must not be indexed.

Use shared section schema for Royal Elegant, Modern Minimal and Traditional Indian themes. Theme-specific components/styles must not duplicate source business data. Reordering supports keyboard access. YouTube embeddings follow event visibility, but invite-only embedding is not a guarantee that an unlisted YouTube URL cannot be shared outside EasyMarriage.

# 10. EC2, Docker Compose and NGINX deployment design

## 10.1 AWS infrastructure

- One EC2 Linux instance (preferred initial region `ap-south-1`, subject to Atlas/S3 region availability and cost).
- Candidate capacity 2 vCPU / 4–8 GiB memory; tune after load tests and Sharp memory measurement.
- EBS root volume sized for OS, images and logs; no persistent database or media stored on EC2.
- Static outbound address / Elastic IP if needed for Atlas access-list stability (public IPv4 is billable).
- AWS security group: public 443; optional 80 for certificate issuance/redirect; no public TCP 3000, worker, database or remote admin port.
- Administrative access via SSM Session Manager; enable role-based instance authentication and patch OS/container base images.
- EC2 instance profile with least-privilege S3 read/write to specific paths, SES sending and parameter read permissions.
- MongoDB Atlas TLS connection and restricted IP access list; never use `0.0.0.0/0` for production Atlas ingress.

## 10.2 Docker Compose services

| Service | Image/process | Exposed ports / dependencies |
|---|---|---|
| `nginx` | NGINX + TLS config | Host 80/443 -> internal `web:3000` |
| `web` | Next.js `standalone` Node.js build | Internal 3000; no host binding; needs Atlas/S3/SES configuration |
| `worker` | Built from same codebase, worker entrypoint | No inbound port; accesses Atlas, S3, SES |

Use internal Docker network, restart policies, log rotation and Docker health checks. Keep `web` and `worker` image versions coordinated; using the same Git revision reduces job schema drift. Worker build must include its runtime dependencies and compiled code (Next.js standalone output alone does not automatically package an unrelated worker entrypoint). Never place AWS credentials in images. Supply secrets securely at runtime; protect Compose env files and enforce restrictive file permissions.

## 10.3 NGINX configuration contract

- Terminate TLS with a valid certificate and automated renewal (proposed Let's Encrypt/Certbot).
- Redirect HTTP to HTTPS and preserve canonical `Host`, `X-Forwarded-For` and `X-Forwarded-Proto` headers.
- Proxy **all** Next.js page and API paths—including `/w/...`, `/i/...`, `/_next/...` and `/api/...`—to `web:3000`; do **not** use SPA `try_files ... /index.html` or Next.js static export.
- Disable proxy buffering for streaming routes as required by the pinned Next.js version; configure timeouts and request limits.
- Redact tokens in URL-based invitation routes from access logging; deny accidental exposure of env files and internal health details.
- Gallery binaries use direct authorized S3 transfer, not large payload streaming through NGINX/Next.js.

**Failure mode to avoid:** Refreshing a dynamic Next.js route returning NGINX 404 because NGINX was configured to serve local static files. All application paths must proxy to Next.js.

## 10.4 Manual releases (CI/CD intentionally excluded)

1. Review changes, record release tag and produce a versioned image from tested source.
2. Run typecheck, lint, unit tests, integration tests and schema/index checks manually (document checklist).
3. Build tagged production web and worker images; export/push or build on EC2 as available.
4. Back up database according to policy and verify schema compatibility.
5. Copy approved configuration through secure channel; never commit production secrets.
6. `docker compose up -d` with the new image tag; check `/api/health/ready`, logs, auth, guest and worker smoke tests.
7. On failure, restore previous image tag; roll back data only with an explicit compatible migration/recovery plan.
8. Avoid deployments during active wedding arrival windows. Single-EC2 manual upgrades may have downtime.

Maintain a release runbook with `docker compose ps`, `docker compose logs`, service restart, certificate renewal, disk cleanup and EC2 replacement. No Github Actions, ECR requirement, blue-green system or build pipeline is introduced for the pilot.

# 11. Observability, backup and disaster recovery

**Monitoring defaults:** CloudWatch for EC2/container/system/application logs and alarms, with structured `requestId`, `weddingId` (internal ID only), module and safe error code. Do not log credentials, names/phone lists, private invitation URL tokens or presigned S3 URLs. Monitor p95 latency, 5xx errors, Atlas connectivity, worker heartbeat, pending job age, dead jobs, SES failures, disk and memory, photo-processing errors, RSVP/check-in conflict counts.

**Backups:** Use Atlas backup/recovery capabilities appropriate to the chosen tier (do not assume free/shared tier supports desired point-in-time restore); test restoration into a separate environment. S3 bucket versioning and appropriate lifecycle/deletion safeguards where cost and privacy policy permit. Store app configuration and recovery steps securely outside the EC2 instance. Use Git version control for source; do not confuse a local EBS snapshot with Atlas/S3 backup.

**Pilot recovery objectives:** Proposed planning targets—restore application compute within **4 hours** when Atlas/S3 are healthy; choose a database RPO consistent with actual Atlas backup schedule, ideally substantially under 24 hours. These are *test targets*, not contractual guarantees. A single EC2 instance is not HA. During prolonged outages, venue staff must use a manually prepared check-in roster and reconcile later. No built-in offline sync is added.

**Failure table**

| Failure | Expected behavior / runbook |
|---|---|
| EC2 reboot/failure | Atlas jobs and S3 data persist; restore Compose on EC2; expect app outage |
| Web container crash | Docker restarts; NGINX 502 until ready; alert |
| Worker crash | Lease expires; job becomes claimable; monitor duplicates/retries |
| Atlas outage | Safe 503/controlled failure; no fake success; retry bounded operations |
| SES outage | Persist pending email job; backoff and alert; invite record remains |
| S3 upload interruption | Upload session stays pending; retry/cleanup; no published broken photo |
| QR scanning camera unavailable | Manual authenticated lookup and confirm |
| Internet unavailable at venue | External manual attendance sheet, later reconciliation |
| Draft changed during publish | Revision check prevents unintended stale publication |
| Organizer revoked mid-session | Active membership check denies future protected actions |

# 12. Security and privacy review checklist

- [ ] TLS/NGINX hardening; non-public web/worker ports; secure headers; controlled secrets.
- [ ] Auth library pinned; login/password-reset/verification and revocation tested.
- [ ] Tenant IDOR tests on **every** domain entity, including media and nested IDs.
- [ ] Two-admin slot concurrent acceptance and verified recovery tested.
- [ ] Guest, QR and photographer credentials have separate scopes; hash stored tokens.
- [ ] No raw token in NGINX/Next.js logs or third-party analytics/referrer.
- [ ] Origin/CSRF protection on session-based mutations; input validation and output encoding.
- [ ] Rate limiting backed by shared durable state where security matters (not worker-local memory alone).
- [ ] File validation by content/signature, size caps, image decoder safety and private S3 permissions.
- [ ] No cross-wedding photo downloads; short-lived signed URLs.
- [ ] Atlas least-privilege credentials, TLS, restricted ingress and tested backups.
- [ ] Audit privileged actions, revocations, invitation changes, RSVP, check-in corrections and expense changes.
- [ ] Data notices, deletion/retention process and photo visibility clearly communicated.

# 13. Quality attributes and performance verification

The PRD targets remain guiding objectives: typical authorized API reads p95 < 500 ms under a defined load, public LCP p75 < 2.5 seconds on representative mobile networks and QR confirmation around 2 seconds under normal connectivity. Validate by measuring the **pilot load scenarios** in Section 1.2, including 20–50 concurrent RSVP attempts, 10–20 scanners, concurrent gallery uploads and worker photo processing. Test CPU, memory, network egress and Atlas pool saturation; do not treat an unbenchmarked EC2 size as guaranteed.

## 13.1 Required automated tests

**Unit:** capability matrix, money totals, RSVP count bounds/version checks, token hashing, publication transitions, job retry and lease logic, check-in capacity guards.

**Integration:** Better Auth membership lookup, database uniqueness/transactions, guest invitation redemption, S3 upload completion, SES retry/intents, cache invalidation and full API contract validation.

**End-to-end:** register/create wedding/invite second admin; invite organizer; add event/tasks/vendors/expenses; invite family and RSVP differently per event; publish website; exercise private gallery; scan and partially check in family; upload/photo review/download; remove organizer and ensure historical records remain.

**Adversarial:** crossing wedding IDs, duplicate concurrent admin acceptance, QR replay, two scanners at once, RSVP races, oversized/malicious image, expired/revoked links, stale reminder jobs, worker crash after SES accepted, unpublish vs active guest invitation, direct S3 object access.

## 13.2 Pilot acceptance gates

- All 19 approved module acceptance criteria satisfied.
- No known critical/high security issues; wedding isolation verified at API and media layers.
- RSVP and QR counts accurate under concurrent test load.
- Image uploads validated and unpublished until approval; originals private.
- Publishing and theme switching preserve content and protect draft changes.
- Invitations/recovery/reminders have monitored failure handling.
- Successful Atlas restore test; deployment rollback rehearsal; worker restart rehearsal.
- HTTPS, NGINX refresh routing, CloudWatch alarms and IAM permissions verified.
- Privacy/retention notices, operations support and venue manual fallback ready.
- Controlled pilot wedding workflow successfully completed before broad availability.

# 14. Implementation roadmap and dependency order

| Phase | Technical milestone | Modules |
|---|---|---|
| P1 | Repo, Next.js, auth integration, Atlas connection, membership isolation, NGINX/Compose dev skeleton | M01–M03, M18 foundation |
| P2 | Events, tasks, expenses, vendors; query services and indexes | M04–M08 |
| P3 | Guest/group model, invitations, per-event eligibility, RSVP, guest token session, email sending | M09–M13 foundations |
| P4 | Shared website sections/themes, draft/preview/publish, public dynamic event projection | M13, M19 |
| P5 | QR check-in, wedding-day projections, S3 media, photo processing, YouTube embed | M14–M17 |
| P6 | Durable reminders, failure handling, security, tests, monitoring, backup/restore, pilot release | M12, M18 hardening |

Basic email for verification, organizer onboarding and guest invitations must exist earlier than P6. Each phase uses tests and access-control checks; the phases do **not** remove any MVP module.

# 15. Repository structure and coding conventions

```text
easymarriage/
  src/
    app/
      (auth)/                # sign-in, signup, recovery
      (dashboard)/           # authenticated planning UI
      w/[slug]/              # published wedding website
      i/[token]/             # guest link exchange/redirect
      guest/                 # scoped tokenless guest experience
      api/auth/[...all]/     # Better Auth integration
      api/v1/                # external/browser endpoints
    modules/
      weddings/ memberships/ events/ tasks/ expenses/
      vendors/ guests/ invitations/ rsvp/ check-in/
      galleries/ website/ notifications/ dashboards/
    infrastructure/
      auth/ database/ jobs/ storage/ email/ logging/
    shared/
      validation/ authorization/ errors/ dto/ types/
    components/
    workers/
      main.ts
      handlers/
  docker/
    nginx/
  scripts/
    migrate-indexes.ts
    seed-development.ts
  tests/
    unit/ integration/ e2e/
  Dockerfile
  compose.yaml
  next.config.ts
  package.json
```

Within a substantial module, use `*.service.ts` (business operations), `*.repository.ts` (persistence), `*.schema.ts` (Mongoose), `*.validation.ts` (Zod), `*.permissions.ts`, and `*.types.ts` where justified. No requirement to create empty files. Prefer explicit module APIs; prohibit direct imports of another module's persistence schema except via approved shared interfaces. Pin package versions, use typechecking/linting, validate environment config on startup, use structured errors and assign correlation IDs.

# 16. Open implementation parameters and change control

These are **not unresolved feature requests**; they are numerical or provider settings set during provisioning and validated before accepting real weddings:

| Parameter | Initial direction / acceptance prerequisite |
|---|---|
| Domain name | Configurable; purchase/confirm DNS before real SES/HTTPS setup |
| Region | Prefer Mumbai if Atlas/S3/EC2 availability and costs permit |
| EC2 size | Benchmark 2 vCPU, 4–8 GiB candidate |
| Atlas tier | Must support chosen transaction/index/backup requirements; validate current plan |
| Photo format/size/quota | Pilot configurable caps; publish exact limits in organizer UI |
| SES identity | Verify domain, obtain production sending access, configure feedback |
| App session TTL | Seven-day proposal; confirm after auth library integration |
| Guest token/QR TTL | Set secure, wedding-appropriate lifetimes and explicit revoke paths |
| Retention/archival | Publish privacy-aligned policy before production personal data |
| Atlas RPO / EC2 RTO | Set tested operational objectives and document limitations |
| Total monthly infrastructure budget | Set monitoring/alerts and maximum acceptable monthly spend |

**Architecture change control:** Explicit user selections (single EC2, Compose, NGINX, Atlas, S3, Next.js, Mongo job queue, no CI/CD) are binding design inputs. Implementation defaults may be refined after documented testing, but the 19 PRD modules and exclusions are fixed unless a separate scope change is authorized. This SDD is implementation-ready as a baseline, subject to the launch parameters above and a technical review of the actual dependency versions.

# Appendix A. Engineering acceptance examples

| Case | Expected result |
|---|---|
| RSVP simultaneous versions | One write succeeds; other receives 409, not silent overwrite |
| Duplicate QR confirmation with same request ID | Original result returned; count unchanged |
| Two legitimate partial family arrivals | Count increments without exceeding max |
| Revoked organizer refreshes dashboard | Protected data denied |
| Guest guesses other eventInvitation ID | No private eligibility or RSVP data disclosed |
| Event venue changes after website publication | Public event detail reflects current venue; draft theme unchanged |
| Unpublish wedding website | Public page hidden; private invitation behavior remains independent |
| Removed organizer paid an expense | Amount/payer snapshot/audit record remain intact |
| Photo upload interrupted | Photo remains unpublished, cleanup eligible |
| Worker dies mid-reminder | Job lease eventually expires and is eligible for safe retry |
| Dynamic `/w/:slug` browser refresh | NGINX proxies to Next.js; no static-SPA 404 |

# Appendix B. Official reference documentation

These references are design guidance, not a substitute for pinning and validating actual package versions at implementation time.

1. Next.js, *Self-Hosting*: https://nextjs.org/docs/app/guides/self-hosting
2. Next.js, *Getting Started / Deploying*: https://nextjs.org/docs/app/getting-started/deploying
3. Better Auth, *Next.js integration*: https://better-auth.com/docs/integrations/next
4. Better Auth, *MongoDB adapter*: https://better-auth.com/docs/adapters/mongo
5. MongoDB, *Unique indexes*: https://www.mongodb.com/docs/manual/core/index-unique/
6. MongoDB, *Transactions*: https://www.mongodb.com/docs/manual/core/transactions/
7. AWS, *S3 Block Public Access*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html
8. AWS, *SES Production Access*: https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html
9. AWS, *SES Configuration Sets*: https://docs.aws.amazon.com/ses/latest/dg/using-configuration-sets.html

**End of EasyMarriage SDD v1.0.**

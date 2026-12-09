###### EasyMarriage — Final Product Requirements Document

**Document version:** 1.1
**Status:** FROZEN — Approved MVP product baseline
**Freeze date:** November 5, 2026
**Product:** EasyMarriage
**Platform:** Responsive web application
**Technology:** MongoDB, Express.js, React, Node.js (MERN)
**Initial market:** India

---

## 1. Executive Summary

EasyMarriage is a wedding management and guest experience platform designed for couples, family organizers, professional organizers and wedding guests.

The platform centralizes wedding events, tasks, spending, vendors, guest invitations, RSVPs, notifications, guest attendance, photographs, livestreams and customizable wedding websites.

The product must be straightforward for families to use while providing secure and reliable functionality for real weddings.

**Product vision:** Make organizing a wedding easier for the people planning it and accessing wedding information effortless for the people attending it.

### Primary objectives

- Centralize wedding planning and coordination.
- Improve visibility of responsibilities and completed tasks.
- Maintain accurate records of actual wedding spending.
- Simplify event-specific guest invitations and RSVP collection.
- Provide guests with one reliable source of wedding information.
- Enable easy sharing of livestreams and photographs.
- Support wedding-day guest check-in and operational coordination.
- Allow couples to publish attractive wedding websites without coding.

### Product principles

1. Simplicity over unnecessary functionality.
2. One authoritative source for wedding and event information.
3. Collaboration without complicated role hierarchies.
4. Privacy by default for guest and financial information.
5. Mobile-friendly guest experiences.
6. Reliability during active wedding events.
7. No wedding budgeting functionality.
8. No multi-wedding management for individual accounts in the MVP.

---

## 2. Product Scope

### 2.1 Approved MVP modules

| ID  | Module                                |
| --- | ------------------------------------- |
| M01 | Authentication and User Roles         |
| M02 | Wedding Setup                         |
| M03 | Organizer Management                  |
| M04 | Event Management                      |
| M05 | Wedding Planning Dashboard            |
| M06 | Task Planner                          |
| M07 | Expense Tracker                       |
| M08 | Vendor Management                     |
| M09 | Guest Management                      |
| M10 | Digital Invitations                   |
| M11 | RSVP System                           |
| M12 | Notifications and Reminders           |
| M13 | Guest-Facing Wedding Portal           |
| M14 | YouTube Livestream Integration        |
| M15 | Wedding Photo Gallery                 |
| M16 | QR Guest Check-In                     |
| M17 | Wedding-Day Dashboard                 |
| M18 | Platform, Security and Infrastructure |
| M19 | Wedding Website Builder               |

All 19 modules are included in the MVP. Development may be phased, but no approved module is removed.

### 2.2 Wedding workspace model

- Each couple has one wedding workspace.
- Each authenticated user may belong to only one wedding workspace.
- The EasyMarriage platform supports multiple independent couples and weddings.
- Wedding information is isolated between workspaces.
- Each workspace supports exactly two administrator positions: Bride and Groom.
- One administrator may initially create the workspace while the second administrator invitation is pending.
- Each wedding has one guest-facing wedding website.
- The MVP does not provide multiple weddings per account or planner multi-client management.

### 2.3 Explicit exclusions

The MVP does not include:

- Multiple weddings per user
- Separate Bride-side and Groom-side workspaces
- Advanced/custom organizer permission hierarchies
- Wedding budgets, budget limits or forecasts
- Cultural/religious event templates
- Task dependencies, subtasks or task discussion threads
- Accommodation and transport management
- Internal chat
- WhatsApp API integration
- Native mobile applications
- Vendor accounts, discovery, quotation comparison or marketplace
- Advanced invitation design tools
- Custom website domains
- Custom livestream infrastructure
- Facial recognition or AI photo search
- Subscription billing and monetization
- Professional planner multi-client dashboard

---

## 3. User Personas

### 3.1 Bride and Groom — Administrators

The Bride and Groom have equal administrative privileges.

They can:

- Configure wedding information.
- Manage organizers.
- Manage all wedding operational records.
- View spending and attendance.
- Edit and publish the wedding website.
- Manage public/private content visibility.
- Access planning and wedding-day dashboards.

### 3.2 Family Member / Organizer

An organizer is an authenticated collaborator, including a family member or a professional planner working on the wedding.

Organizers can:

- Create and update events.
- Create, assign and complete tasks.
- Record expenses and manage vendors.
- Manage guest lists, invitations and RSVPs.
- Send supported notifications.
- Scan guest QR codes.
- Manage event galleries.
- View operational dashboards.

Organizers cannot:

- Add or remove other organizers.
- Change administrator identities.
- Edit wedding website presentation.
- Publish or unpublish the wedding website.

### 3.3 Guest

Guests do not require accounts.

They can:

- View public wedding information.
- Open secure invitations.
- RSVP to invited events.
- Access authorized private galleries.
- Download permitted photographs.
- Watch available livestreams.
- Present QR codes for check-in.

### 3.4 Photographer

Photographers do not receive organizer accounts solely for photo uploads.

They may receive a restricted, event-specific upload link. The link permits photo uploading only to authorized galleries.

---

## 4. Access Control and Permissions

| Capability                | Admin           | Organizer       | Guest           | Photographer    |
| ------------------------- | --------------- | --------------- | --------------- | --------------- |
| Manage wedding settings   | Yes             | No              | No              | No              |
| Manage organizers         | Yes             | No              | No              | No              |
| Manage events             | Yes             | Yes             | No              | No              |
| Manage tasks              | Yes             | Yes             | No              | No              |
| Record/view expenses      | Yes             | Yes             | No              | No              |
| Manage vendors            | Yes             | Yes             | No              | No              |
| Manage guests/invitations | Yes             | Yes             | No              | No              |
| View RSVP management      | Yes             | Yes             | No              | No              |
| Submit RSVP               | With invitation | With invitation | With invitation | With invitation |
| Manage notifications      | Yes             | Yes             | No              | No              |
| Scan QR codes             | Yes             | Yes             | No              | No              |
| Upload photos             | Yes             | Yes             | No              | Restricted      |
| View private gallery      | Yes             | Yes             | Authorized      | Authorized      |
| Edit website design       | Yes             | No              | No              | No              |
| Publish website           | Yes             | No              | No              | No              |
| View public website       | Yes             | Yes             | Yes             | Yes             |

Permission enforcement is mandatory on the backend.

A wedding membership must never authorize access to another wedding.

---

## 5. Functional Requirements

### M01 — Authentication and User Roles

**Objective:** Secure access for administrators and organizers, with passwordless guest invitation access.

**Requirements**

- Email/password registration and login.
- Verified email addresses for authenticated accounts.
- Logout and password recovery.
- Secure sessions.
- Admin and organizer authorization.
- Email-based organizer invitations.
- Invitation expiration and revocation.
- One wedding membership per authenticated user.
- Exactly two administrator slots per wedding.
- No registered guest account requirement.

**Recovery rules**

- Either existing administrator may fill a vacant administrator slot through a secure invitation.
- Replacement of an occupied administrator slot requires a verified recovery or replacement process.
- If both administrators lose access, recovery requires manual identity/ownership verification.
- No permanent third administrator role is introduced.

**Acceptance criteria**

- An organizer cannot access admin-only functionality.
- An authenticated user cannot join a second wedding workspace.
- Revoked organizers immediately lose protected access.
- Guests can RSVP without registration.
- A third administrator cannot be created.

### M02 — Wedding Setup

**Objective:** Create and configure a wedding workspace.

**Requirements**

- Initial admin creates the wedding.
- Collect Bride and Groom names.
- Collect primary wedding date and basic details.
- Support optional cover image and description.
- Invite the second administrator.
- Generate a unique wedding identifier.
- Allow admins to update wedding information.
- No mandatory cultural or religious ceremony templates.

**Acceptance criteria**

- A wedding can be created without predefined events.
- The first administrator can start planning before the second joins.
- Wedding data is accessible only to authorized workspace members.

### M03 — Organizer Management

**Objective:** Enable simple collaboration.

**Requirements**

- Admins can invite multiple organizers.
- Organizers authenticate using their accounts.
- Admins can view pending and accepted invitations.
- Admins can revoke organizer access.
- All organizers share the same operational permission level.
- Operational records identify the person who performed important actions.

**Edge cases**

- Removing an organizer does not delete tasks, expenses or historical records.
- Tasks assigned to removed organizers become unassigned or are flagged for reassignment.
- A removed organizer cannot continue using an existing session to access wedding data.

**Acceptance criteria**

- Organizers can join using invitations.
- Organizers can manage permitted wedding operations.
- Admins can remove access without destroying historical data.

### M04 — Event Management

**Objective:** Manage arbitrary wedding events.

**Requirements**

Each event supports:

- Custom event name
- Date
- Start and optional end time
- Venue name and address
- Description
- Status
- Public website visibility
- Event-specific guests
- Event-specific tasks
- Event-specific expenses
- Associated vendors
- Event gallery
- Optional YouTube livestream

Admins and organizers may create, edit or cancel events.

**Business rules**

- No fixed event templates.
- Events may have overlapping schedules.
- Event dates and times use the wedding's configured time zone.
- Cancelling an event preserves historical invitations, RSVPs and spending.
- Relevant invited guests may receive event-change notifications.
- Existing RSVPs are preserved when event details change unless an authorized user explicitly resets them.
- Public event visibility does not grant RSVP eligibility.

**Acceptance criteria**

- Different events can have different venues and guest lists.
- Event changes appear in operational dashboards.
- Publicly visible event information updates on the wedding website.
- Cancelled events cannot accept new attendance check-ins.

### M05 — Wedding Planning Dashboard

**Objective:** Provide a central planning overview.

**Requirements**

Display:

- Upcoming events
- Pending and completed tasks
- Overdue tasks
- Task priorities
- Recorded spending totals
- Event-level spending
- Guest invitation statistics
- RSVP statistics
- Relevant reminders and announcements

The dashboard must link to the underlying records.

**Acceptance criteria**

- Dashboard totals agree with saved records.
- Task completion updates progress counts.
- Spending summaries contain no budget or remaining-budget calculations.

### M06 — Task Planner

**Objective:** Track responsibilities and completion.

**Task fields**

- Title
- Optional description
- Status
- Priority
- Deadline
- Optional event
- Optional assigned admin/organizer
- Creator
- Completion timestamp
- Completed-by user

**Statuses**

- Pending
- In Progress
- Completed

**Priorities**

- Low
- Medium
- High

**Business rules**

- Tasks may remain unassigned.
- Authorized admins and organizers can complete tasks regardless of assignment.
- Completing a task records the actual completing user.
- Reopening a task clears its active completed state but preserves historical activity.
- Tasks can be filtered by event, status, priority, assignee and deadline.
- No subtasks, dependencies or task discussion threads.

**Acceptance criteria**

- Tasks can be created and assigned.
- Overdue tasks are identifiable.
- Completion is reflected in dashboards.
- Removing an organizer does not delete their task history.

### M07 — Expense Tracker

**Objective:** Track actual wedding spending without budgets.

**Expense fields**

- Amount
- Currency
- Category
- Payment date
- Payer
- Optional event
- Optional vendor
- Optional description
- Receipt/invoice attachments
- Creator and update history

**Business rules**

- Expenses represent actual payments.
- One expense record has one payer.
- Multiple payments are represented by separate expense records.
- Each payment can reference the same vendor and event.
- Amounts are stored using precision-safe monetary values.
- Expense edits and deletions preserve an audit trail.
- Removing an organizer does not erase historical payer records.
- The system calculates totals by wedding, event, category and payer.

**Explicit exclusions**

- Budget creation
- Budget allocation
- Spending forecasts
- Budget overrun alerts
- Complex financial accounting

**Acceptance criteria**

- Adding a ₹5,000 payment increases applicable spending totals by ₹5,000.
- Separate payments are not counted twice.
- Payer history remains accurate after membership changes.
- Receipts are private and accessible only to authorized users.

### M08 — Simple Vendor Management

**Objective:** Maintain vendor contact and service information.

**Vendor fields**

- Name
- Service type
- Phone/email
- Optional address
- Optional notes
- Associated events
- Linked expenses

**Business rules**

- Vendors are contact records, not authenticated users.
- A vendor can be associated with multiple events.
- Vendor records with historical financial references should be archived rather than destructively deleted.
- No marketplace, vendor discovery or quotation comparison in the MVP.

**Acceptance criteria**

- Organizers can create and edit vendors.
- Vendors can be associated with events.
- Related expenses can be viewed.
- Vendor removal does not corrupt expense history.

### M09 — Guest Management

**Objective:** Manage guest invitations and attendance with minimal personal data.

**Guest fields**

- Name
- Optional email
- Optional phone
- Family/group membership
- Event invitation associations
- RSVP information
- Check-in information

**Family/group model**

- Guests can be grouped into families.
- One invitation may represent a family/group.
- Each invitation has an allowed attendee count.
- Attendance counts can differ by event.
- Individual attendee names may be recorded when available, but are not mandatory for every family member.
- The system must not count both individual and group attendance as separate guests.

**Business rules**

- Guests may be invited to selected events.
- Removing a guest from an invitation updates permitted attendance counts.
- Historical RSVP and check-in activity is preserved as appropriate.
- Guest information remains private.

**Acceptance criteria**

- One family can receive one invitation for multiple events.
- Different attendance counts can be recorded for different events.
- Uninvited events do not appear in the guest's personalized RSVP interface.

### M10 — Digital Invitations

**Objective:** Provide simple, secure digital invitations.

**Requirements**

- Generate invitation links.
- Support individual and family/group invitations.
- Include wedding and invited-event information.
- Support link sharing and email delivery.
- Generate unique, cryptographically secure access tokens.
- Support token revocation and regeneration.
- Track invitation status.
- Avoid a custom invitation card designer.

**Security rules**

- Invitation links act as bearer credentials.
- Possession of a valid link grants only the access associated with that invitation.
- Links must not expose raw database identifiers as authorization secrets.
- Tokens must be non-guessable and revocable.
- Token values must not be written into ordinary application logs.
- Forwarded links may be usable by others; the product must not imply that a link proves identity.

**Acceptance criteria**

- Guests can open invitations without accounts.
- Guests see only invited events.
- Revoked links no longer grant access.

### M11 — RSVP System

**Objective:** Collect event-specific attendance responses.

**Requirements**

- Account-free RSVP through secure invitation links.
- Accept or decline individual invited events.
- Support family attendance counts.
- Support allowed additional attendees.
- Allow RSVP changes while the response window is open.
- Show RSVP statistics to organizers/admins.
- Prevent attendance counts exceeding invitation limits.
- Protect against duplicate or conflicting submissions.

**Business rules**

- RSVP status is stored per event.
- A guest may accept one event and decline another.
- The latest valid response becomes the current response.
- Simultaneous conflicting updates must be handled consistently.
- Revoking an invitation blocks future responses but preserves historical records.
- RSVP counts represent expected attendance, not actual check-ins.

**Acceptance criteria**

- Guests can RSVP in under a minute under normal conditions.
- Family counts cannot exceed configured limits.
- RSVP dashboards update correctly.
- Guests cannot RSVP to uninvited events.

### M12 — Notifications and Reminders

**Objective:** Keep organizers and guests informed.

**Channels**

- In-app notifications for authenticated users.
- Email notifications for supported events.

**Notification types**

- Organizer invitations
- Task assignment
- Upcoming task deadlines
- Upcoming wedding events
- Guest invitations
- RSVP reminders
- Event date/time changes
- Venue changes
- Important announcements

**Business rules**

- Scheduled reminders use background processing.
- Failed email delivery is logged and retried when appropriate.
- Duplicate job execution must not generate duplicate messages.
- Guest email reminders require a usable email address.
- Guests without email may still receive manually shared invitation links.
- Notification delivery cannot be guaranteed; failures must be visible to authorized users where relevant.
- No WhatsApp API integration.
- No internal messaging.

**Acceptance criteria**

- Assigned organizers receive relevant task notifications.
- Event changes can notify affected guests.
- Failed emails do not corrupt application data.
- Retried jobs do not send unnecessary duplicates.

### M13 — Guest-Facing Wedding Portal

**Objective:** Provide a central destination for wedding guests.

The guest portal is part of the wedding website, not a separate website.

**Public content**

- Couple information
- Public event overview
- Wedding countdown
- Our Story
- Public announcements
- Public contact information
- Available public livestream content

**Private content**

- Personalized invitations
- RSVP
- Private galleries
- Guest-specific event access

**Business rules**

- Public visitors do not need accounts.
- Private features require valid access credentials.
- An unpublished website is unavailable to ordinary public visitors.
- Hidden website sections do not disable the underlying authorized invitation or RSVP functionality.

**Acceptance criteria**

- Public wedding information is accessible through the published URL.
- Private guest information is not exposed.
- Guests can navigate between permitted features.

### M14 — YouTube Livestream Integration

**Objective:** Allow remote guests to watch wedding events.

**Requirements**

- Admins/organizers can associate YouTube Live URLs with events.
- Supported streams are embedded in the wedding website.
- Invalid links are rejected.
- Unavailable streams display an appropriate fallback.
- Event visibility and stream visibility are respected.
- The application does not host, capture, encode or distribute livestream video.

**Acceptance criteria**

- An embeddable YouTube livestream displays correctly.
- A missing or blocked livestream does not break the website.
- Guest-only streams are not exposed through public pages when configured as private.

### M15 — Wedding Photo Gallery

**Objective:** Organize and share wedding photographs by event.

**Requirements**

- Event-specific galleries.
- Admin and organizer photo uploads.
- Restricted photographer upload links.
- Original-quality downloads for authorized guests.
- Upload file validation.
- Image previews and optimized thumbnails.
- Private storage access.
- Gallery visibility management.
- Photo removal.
- Upload limits and error handling.

**Publishing rules**

- Newly uploaded photographs remain unpublished until an admin or organizer makes them available.
- Guests see only published photographs in authorized galleries.
- Photographer upload access is limited to specified galleries.
- Upload links may expire or be revoked.
- Original files must not be publicly accessible through unrestricted permanent URLs.

**Acceptance criteria**

- Photographers can upload without organizer accounts.
- Organizers can publish uploaded photographs.
- Authorized guests can view and download originals.
- Unauthorized users cannot access private files.
- Interrupted uploads do not create duplicate published photos.

### M16 — QR Guest Check-In

**Objective:** Record actual event attendance.

**Requirements**

- Generate secure QR check-in references.
- Support event-specific validation.
- Scan using a mobile web interface.
- Require an authenticated organizer/admin scanner.
- Support family/group attendance counts.
- Detect duplicate scans.
- Update event attendance totals.
- Provide manual check-in fallback.

**Business rules**

- QR codes do not directly expose sensitive guest information.
- A valid invitation does not authorize check-in to uninvited events.
- Repeated scans must not inflate attendance.
- Partial family arrivals are supported by recording checked-in counts.
- Attendance cannot exceed permitted event capacity without an authorized correction.
- Manual check-in is available if camera scanning fails or connectivity is unavailable.

**Acceptance criteria**

- Organizers can scan guest QR codes.
- Duplicate scans show the existing attendance record.
- Check-in totals remain consistent.
- Manual attendance entry is possible.

### M17 — Wedding-Day Dashboard

**Objective:** Give organizers a live operational overview.

**Requirements**

Display:

- Current event
- Upcoming events
- Event timing
- Urgent tasks
- Task completion
- Expected guest counts
- Checked-in guest counts
- Important announcements
- Operational reminders

**Business rules**

- Dashboard data refreshes periodically.
- Initial implementation may use polling rather than WebSockets.
- Attendance totals are based on actual check-in records.
- When no event is active, the next scheduled event is displayed.
- Access is restricted to admins and organizers.

**Acceptance criteria**

- Check-in updates appear promptly.
- Task completion updates are reflected.
- Dashboard handles days without active events.
- No accommodation or transport management is required.

### M18 — Platform, Security and Infrastructure

**Objective:** Provide a production-ready foundation.

**Requirements**

- React frontend.
- Node.js/Express backend.
- MongoDB database.
- Secure authentication and authorization.
- Wedding-level data isolation.
- Object/media storage for uploads.
- Background email and reminder processing.
- Input validation.
- File upload validation.
- Audit logging.
- Error handling.
- Monitoring.
- Backup and recovery.
- HTTPS deployment.
- Secure environment configuration.
- Responsive design.

**Architecture approach**

Use a modular monolith.

The frontend and backend should be organized into domain modules without introducing unnecessary microservices.

**Acceptance criteria**

- Cross-wedding data access is prevented.
- Protected APIs enforce authorization.
- Private media cannot be downloaded by unauthorized users.
- Production backups and restoration procedures are tested.
- Critical failures are observable.

### M19 — Wedding Website Builder

**Objective:** Enable couples to create a beautiful, customizable wedding website without coding.

**Website model**

- One wedding website per wedding workspace.
- URL format: `easymarriage.com/w/:slug`.
- Slugs must be unique.
- Only Bride and Groom can edit website presentation or publishing state.

**Themes**

1. Royal Elegant
2. Modern Minimal
3. Traditional Indian

All three themes share the same content schema and functionality.

Changing themes changes presentation only.

**Customization**

- Edit couple information and website text.
- Upload cover and section photos.
- Change supported colors.
- Show/hide sections.
- Reorder sections.
- Preview website.
- Save drafts.
- Publish.
- Unpublish.

**Website sections**

- Hero
- Our Story
- Countdown
- Events
- Gallery
- RSVP
- Livestream
- Announcements
- Contact

**Publishing rules**

- Website presentation changes remain drafts until published.
- The published presentation remains stable while a new draft is edited.
- Operational event information is read from the current authorized event data.
- Organizers may update event information without editing website presentation.
- Public event information updates on the published website.
- Private RSVP and gallery access remains protected regardless of section visibility.
- Unpublishing hides the public website without deleting wedding data.
- Slug changes must avoid breaking existing shared links; redirect or controlled-change behavior is required.

**Acceptance criteria**

- Admin can select any of the three themes.
- Theme switching preserves content.
- Admin can hide and reorder sections.
- Draft edits do not affect the published presentation.
- Admin can publish and unpublish the website.
- Organizer cannot change website presentation.
- Guests can view public sections without authentication.
- Private RSVP and gallery resources require valid access.

---

## 6. Core User Journeys

### Journey 1 — Wedding onboarding

1. Bride or Groom registers.
2. First admin creates wedding workspace.
3. Wedding information is entered.
4. Second administrator is invited.
5. Second administrator accepts.
6. Both access the planning dashboard.

**Success:** One wedding workspace with two administrator positions.

### Journey 2 — Organizer collaboration

1. Admin invites an organizer.
2. Organizer receives an email invitation.
3. Organizer authenticates.
4. Organizer joins the wedding.
5. Organizer creates events and tasks.
6. Task progress is visible to admins.

**Success:** Authorized collaboration without advanced permissions.

### Journey 3 — Wedding planning

1. Organizer creates events.
2. Organizer creates tasks.
3. Tasks are assigned and prioritized.
4. Vendors are recorded.
5. Expenses are entered.
6. Planning dashboard displays progress.

**Success:** Wedding operations are coordinated centrally.

### Journey 4 — Guest invitations

1. Organizer creates guests and family groups.
2. Organizer selects invited events.
3. System generates invitation links.
4. Invitations are emailed or shared.
5. Guests open invitations.
6. Guests submit RSVP responses.

**Success:** Event-level guest attendance expectations are recorded.

### Journey 5 — Website publishing

1. Admin selects a theme.
2. Admin edits website sections.
3. Admin previews the draft.
4. Admin publishes the website.
5. Visitors open the public URL.
6. Invited guests access personalized features.

**Success:** A customizable public wedding website is available.

### Journey 6 — Wedding-day attendance

1. Guest arrives.
2. Guest presents QR code.
3. Organizer scans the code.
4. System verifies event eligibility.
5. Attendance is recorded.
6. Wedding-day dashboard updates.

**Success:** Actual event attendance is accurately tracked.

### Journey 7 — Photo sharing

1. Photographer receives restricted upload access.
2. Photographer uploads photos.
3. Organizer reviews and publishes photos.
4. Guests access authorized galleries.
5. Guests download original-quality images.

**Success:** Event photographs are securely shared.

---

## 7. Data Model

The following are conceptual entities. Final MongoDB collection boundaries will be decided during software design.

| Entity                  | Purpose                               |
| ----------------------- | ------------------------------------- |
| User                    | Authenticated accounts                |
| Wedding                 | Wedding workspace                     |
| WeddingMembership       | User roles and wedding membership     |
| OrganizerInvitation     | Organizer onboarding                  |
| Event                   | Wedding events                        |
| Task                    | Tasks and completion records          |
| Expense                 | Actual payment records                |
| Vendor                  | Vendor contact records                |
| Guest                   | Guest information                     |
| GuestGroup              | Family/group relationships            |
| EventInvitation         | Event-specific invitation eligibility |
| InvitationToken         | Secure guest access                   |
| RSVP                    | Expected attendance                   |
| CheckIn                 | Actual attendance                     |
| Notification            | In-app notification records           |
| EmailJob                | Email/reminder processing             |
| Gallery                 | Event galleries                       |
| Photo                   | Uploaded media metadata               |
| PhotographerUploadToken | Restricted photo upload authorization |
| WeddingWebsite          | Website identity and configuration    |
| WebsiteDraft            | Editable presentation                 |
| WebsitePublication      | Published presentation                |
| Announcement            | Wedding/event announcements           |
| AuditLog                | Important operational history         |

**Data integrity rules**

- Every wedding-owned record is scoped to a wedding identifier.
- Cross-wedding references are rejected.
- Historical financial records are not destroyed by membership changes.
- RSVP and check-in counts are stored and calculated consistently.
- Public website content never includes private guest or expense data.
- Website presentation and operational event information remain logically separate.

---

## 8. API Requirements

Suggested REST API domains:

| Domain          | Base path                       |
| --------------- | ------------------------------- |
| Authentication  | `/api/v1/auth`                  |
| Wedding         | `/api/v1/weddings`              |
| Organizers      | `/api/v1/organizers`            |
| Events          | `/api/v1/events`                |
| Tasks           | `/api/v1/tasks`                 |
| Expenses        | `/api/v1/expenses`              |
| Vendors         | `/api/v1/vendors`               |
| Guests          | `/api/v1/guests`                |
| Invitations     | `/api/v1/invitations`           |
| Guest RSVP      | `/api/v1/guest-access`          |
| Notifications   | `/api/v1/notifications`         |
| Galleries       | `/api/v1/galleries`             |
| Check-In        | `/api/v1/check-ins`             |
| Dashboards      | `/api/v1/dashboard`             |
| Website Builder | `/api/v1/website-builder`       |
| Public Wedding  | `/api/v1/public/weddings/:slug` |

**API standards**

- Consistent response structures.
- Validated request bodies and parameters.
- Correct HTTP status codes.
- Pagination for large collections.
- Wedding-scoped authorization.
- Rate limiting for sensitive endpoints.
- Idempotency for operations that may be retried.
- Controlled errors without exposing internal implementation details.
- API documentation maintained alongside implementation.

---

## 9. Non-Functional Requirements

### 9.1 Performance

Initial engineering targets:

- Authenticated API read requests: p95 below 500 ms under defined normal-load conditions, excluding external dependencies.
- Public website Largest Contentful Paint: p75 below 2.5 seconds on representative mobile conditions.
- QR check-in confirmation: target under 2 seconds under normal connectivity.
- Dashboard updates: target refresh within 15 seconds.
- Use lazy loading and optimized image delivery.
- Process large uploads and emails without blocking normal requests.

Performance targets must be validated under realistic pilot loads.

### 9.2 Reliability

- Initial availability objective: 99.5% monthly, excluding scheduled maintenance.
- Background jobs use controlled retries.
- Duplicate processing is prevented for critical operations.
- Database backups are automated.
- Backup restoration is tested.
- Manual check-in remains available when scanning is unavailable.
- Critical failures are logged and monitored.

### 9.3 Security

- HTTPS for production.
- Secure password hashing.
- Secure session management.
- CSRF protection where applicable.
- Backend authorization for every protected operation.
- Wedding-level tenant isolation.
- Secure random invitation and upload tokens.
- Token revocation and expiration where appropriate.
- Rate limiting.
- Input validation.
- Safe file handling.
- Restricted private media access.
- Audit logging.
- Secure secret management.
- No sensitive credentials in client bundles or application logs.

### 9.4 Privacy

- Minimize guest personal information.
- Keep expenses and guest lists private.
- Make public/private website visibility explicit.
- Provide appropriate privacy notices.
- Support authorized guest information removal.
- Define data retention and deletion policies before launch.
- Review applicable Indian privacy and data protection requirements.
- Provide appropriate controls for photographs and guest access.

### 9.5 Accessibility

- Target WCAG 2.2 AA for primary journeys.
- Keyboard-accessible forms and navigation.
- Accessible labels and validation feedback.
- Keyboard alternative for website section reordering.
- Manual alternative for QR scanning.
- Responsive typography and sufficient contrast.

### 9.6 Compatibility

- Responsive web application.
- Support current major desktop and mobile browsers.
- Mobile-first guest RSVP and gallery experiences.
- No native Android or iOS applications.

### 9.7 Maintainability

- Modular backend architecture.
- Reusable frontend components.
- Shared website theme data model.
- Consistent error handling.
- Automated unit and integration testing.
- Documented APIs.
- Controlled database schema evolution.

### 9.8 Operational limits

The application must enforce configurable limits for:

- Upload file size
- Supported image formats
- Gallery storage
- Invitation sending rate
- Login attempts
- QR check-in requests
- Background job retries

Specific numeric limits are deployment configuration values, not separate product features.

---

## 10. Implementation Architecture

### 10.1 Frontend

React-based responsive application with:

- Admin/organizer dashboard
- Wedding management modules
- Guest invitation and RSVP pages
- Wedding website builder
- Published wedding website
- QR check-in interface
- Gallery and livestream interfaces

### 10.2 Backend

Node.js and Express modular monolith.

Responsibilities:

- Authentication and authorization
- Wedding membership
- Event/task/expense/vendor management
- Guest and invitation logic
- RSVP validation
- QR check-in
- Gallery authorization
- Website publishing
- Notifications
- Audit logging

### 10.3 Database

MongoDB for application records.

Use suitable indexes for:

- Wedding membership
- Event dates
- Task status and deadlines
- Guest invitations
- Website slugs
- RSVP and check-in uniqueness
- Notification processing

### 10.4 Media storage

Use object/media storage for:

- Wedding images
- Website cover images
- Gallery photographs
- Expense receipts
- Vendor-related documents where applicable

Private assets require controlled authorization.

### 10.5 Email and background processing

Use background jobs for:

- Organizer invitations
- Guest invitations
- RSVP reminders
- Task reminders
- Event-change notifications

### 10.6 Livestream

Use YouTube embeds.

EasyMarriage does not operate its own streaming servers.

### 10.7 Website rendering

Use one reusable website content schema with three visual themes.

The website builder stores editable presentation configuration separately from published presentation state.

---

## 11. MVP Development Phases

### Phase 1 — Foundation

- Authentication
- Wedding setup
- Two-admin model
- Organizer management
- Authorization
- Basic application layout

**Exit condition:** Admins and organizers can securely collaborate in one wedding.

### Phase 2 — Wedding Operations

- Events
- Tasks
- Expenses
- Vendors
- Planning dashboard

**Exit condition:** Core wedding planning is functional.

### Phase 3 — Guests and Invitations

- Guest management
- Family groups
- Invitations
- Secure guest links
- RSVP
- Basic guest portal
- Email invitation delivery

**Exit condition:** Guests can receive invitations and RSVP without accounts.

### Phase 4 — Wedding Website Builder

- Three themes
- Website URL slug
- Section editing
- Section visibility and ordering
- Drafts and previews
- Publishing and unpublishing
- Public/private content integration

**Exit condition:** Couples can publish customized wedding websites.

### Phase 5 — Wedding-Day Experience

- QR check-in
- Wedding-day dashboard
- Photo galleries
- Photographer upload links
- Original photo downloads
- YouTube livestream integration

**Exit condition:** Wedding-day attendance and media experiences work.

### Phase 6 — Notifications and Production Readiness

- In-app notifications
- Scheduled reminders
- Event-change emails
- Security testing
- Integration testing
- Performance testing
- Monitoring
- Backup/recovery testing
- Production deployment

**Exit condition:** All 19 MVP modules satisfy their acceptance criteria.

---

## 12. Testing Strategy

### Unit tests

- Role permissions
- Expense calculations
- Task state transitions
- RSVP validation
- Family attendance counts
- QR eligibility
- Website publishing rules
- Invitation token validation

### Integration tests

- Wedding onboarding
- Organizer invitations
- Event/task management
- Expense/vendor associations
- Guest invitations and RSVP
- Website publishing
- Gallery uploads and downloads
- Check-in processing
- Email job handling

### End-to-end tests

- Create wedding and invite second admin.
- Invite organizer.
- Create event and assign tasks.
- Record expense and receipt.
- Create guest family invitation.
- Submit event-specific RSVP.
- Publish wedding website.
- Access private guest features.
- Scan guest QR.
- Upload and publish photos.
- Download authorized gallery images.

### Security tests

- Cross-wedding data access
- Privilege escalation
- Revoked organizer access
- Token guessing and reuse
- Unauthorized photo downloads
- Malicious file uploads
- Duplicate QR scans
- API rate limits
- Public/private website separation

---

## 13. Production Release Acceptance Criteria

The product is ready for production release only when:

1. All 19 modules meet their functional acceptance criteria.
2. Critical end-to-end journeys pass.
3. Wedding-level data isolation is verified.
4. Admin and organizer permissions are enforced.
5. Invitation and RSVP access is secure.
6. Private galleries cannot be accessed publicly.
7. QR check-in does not inflate attendance.
8. Expense totals are accurate.
9. Website drafts and publishing work across all three themes.
10. Guest mobile experiences are usable.
11. Email failures and retries are handled.
12. No unresolved critical or high-severity security issues remain.
13. Monitoring and error tracking are operational.
14. Database backup restoration is tested.
15. Privacy notices and data retention procedures are ready.
16. A controlled pilot wedding has validated essential planning and guest workflows.

---

## 14. Risks and Mitigations

| Risk                               | Mitigation                                               |
| ---------------------------------- | -------------------------------------------------------- |
| Feature scope expands unexpectedly | Freeze MVP scope and use change control                  |
| Guest data exposure                | Wedding-scoped authorization and private token access    |
| Shared invitation links            | Revocation, access limits and clear guest communication  |
| Gallery storage costs              | File limits, image optimization and monitoring           |
| Failed reminders                   | Background retries and delivery monitoring               |
| QR duplication                     | Idempotent check-in validation                           |
| Event changes confuse guests       | Controlled notifications and current event information   |
| Accidental website publication     | Separate drafts and published presentation               |
| Administrator account loss         | Verified recovery process                                |
| Wedding-day outages                | Monitoring, tested recovery and manual check-in fallback |

---

## 15. Future Roadmap

The following are explicitly outside the frozen MVP.

### Potential Version 2

- Bride-side and Groom-side separation
- Custom organizer permissions
- Advanced tasks and dependencies
- Accommodation management
- Transportation management
- Additional wedding website themes
- Custom domains
- WhatsApp API notifications
- Advanced invitation customization
- Advanced vendor payment management

### Potential Version 3

- Multiple wedding workspaces per user
- Planner multi-client dashboard
- Vendor discovery and marketplace
- Quotation comparison
- AI wedding planning assistant
- AI photo organization with appropriate consent
- Native mobile applications
- Advanced analytics
- Monetization and subscriptions

Future features require a separate product scope approval.

---

## 16. Product Success Metrics

Initial metrics to measure after launch:

- Wedding setup completion rate
- Time required to create a wedding event
- Percentage of invited organizers who join
- Task completion rate
- Percentage of invited guests who submit RSVPs
- Average time to complete RSVP
- Wedding website publication rate
- Guest check-in success rate
- Email delivery success rate
- Gallery upload and download success rates
- Number of support incidents during active wedding events

Targets should be calibrated using pilot-wedding usage data.

---

## 17. Change Control

**This document is the frozen EasyMarriage MVP product baseline.**

The following are fixed unless an explicit scope change is approved:

- The 19 feature modules
- Three main user access levels
- Exactly two administrator positions
- One wedding workspace per authenticated user
- One website per wedding
- Three predefined wedding website themes
- Section-based website customization
- Draft, preview, publish and unpublish functionality
- Public website with private RSVP and gallery access
- No wedding budgeting
- No multi-wedding management
- No native mobile app
- No vendor marketplace
- No custom livestream infrastructure
- MERN-based web application

Implementation-level decisions may be refined in the Software Design Document provided they do not change the agreed product behavior.

Any future feature addition, removal or material behavioral change must be documented separately and approved before changing the baseline.

---

## 18. Final Product Definition

**EasyMarriage is a centralized wedding operating system for couples, organizers and guests.**

It provides the tools necessary to coordinate wedding events, responsibilities, actual spending, vendors, invitations, guest responses, attendance, photographs and communication.

It also gives couples the ability to create a beautiful wedding website using three customizable themes, while protecting private guest information.

The MVP emphasizes simplicity, collaboration, privacy and operational reliability.

**Final status: PRD v1.1 — FROZEN.**

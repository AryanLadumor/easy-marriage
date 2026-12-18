# EasyMarriage project status

Last updated December 18, 2026. Development branch `dev`.

## Milestones

### December 9, 2026 — Project scaffold

- Set up Next.js App Router, strict TypeScript, npm, ESLint, and Tailwind CSS. Scaffold commit `4f6922c`.
- Verified a clean dependency install, lint, type checking, a production build, and the development and production servers.

### December 9, 2026 — Public homepage

- Built the responsive homepage at `/` from the desktop and mobile designs in the Google Stitch project **EasyMarriage SaaS Landing Page**. Homepage commit `5c01564`.
- The page includes a fictional Aarav & Meera workspace, planning features, wedding website themes, roles, workflow, guest experience, privacy, and an FAQ. **Request early access** remains visible and disabled until a destination is agreed.
- The [route](src/app/page.tsx) assembles [homepage components](src/components/home/). Styling uses Tailwind utilities and [global CSS](src/app/globals.css). The Stitch logo and photos are in [public/home](public/home/).
- Verified lint, type checking, the production build, and Chrome checks from 320 to 1440 px. Checked the gallery's 540 px layout switch and confirmed that both photos use column-sized image variants at 600 px with 2× pixel density.

### December 9, 2026 — Signup, sign-in, and sign-out

- Built responsive `/signup` and `/login` pages and linked them from the homepage. Better Auth's email/password API at `/api/auth/[...all]` stores accounts and sessions through the official MongoDB adapter. The login page shows an active session and lets the user sign out.
- Sign-in requires a verified email. The local development inbox `.auth-mail/` holds verification links and is ignored by Git. Production signup stays closed until pilot onboarding and email delivery are in place.
- Addressed code review findings. The server trims signup names, rejects names outside 1–100 characters after trimming, and ignores caller-supplied client IP headers when throttling direct auth requests. Throttled responses return `429` with `Retry-After`.
- Verified lint, type checking, and the production build. Tested signup, verification, invalid credentials, session persistence, and sign-out using a disposable local MongoDB replica set. Direct API checks confirmed that invalid names create no accounts and forwarded headers cannot change the login throttle. A browser check confirmed that sign-out revokes the session and clears the cookie.
- The developer completed code review and manual testing. The development Atlas browser check covered signup, local email verification, invalid credentials, sign-in, session persistence, and sign-out.

### December 10, 2026 — First wedding workspace

- Built `/wedding/new` and the private `/wedding` overview from the approved desktop and mobile Stitch designs. The signed-in view links to the creation form or the existing wedding.
- Added `POST /api/v1/weddings` and `GET /api/v1/weddings/current`. A verified user can save the couple’s names, local wedding date, time zone, and their Bride or Groom role. MongoDB writes the wedding and the first membership together. Unique active membership and admin-slot indexes are ensured before the first create. Better Auth and the wedding service share the existing MongoDB driver connection.
- The overview shows saved details, the current admin, the open slot, and an empty events section. The agreed website draft initialization is deferred to the website editor milestone.
- Verified lint, type checking, and the production build. HTTP and Chrome checks using a disposable local MongoDB replica set covered origin and field validation, unauthorized access, concurrent creation, wedding isolation, and the desktop and mobile workflow.
- Fixed two review findings. Wedding pages read sessions without refreshing them during server rendering. The browser and wedding API responses now deliver renewed cookies through writable responses. Wedding API logs include a request ID, operation, and sanitized failure category. Reran lint, type checking, the production build, and local HTTP and Chrome checks, including renewal for a near-expiry session and simulated index and transaction failures.
- Manually checked the development Atlas flow in an isolated browser session. An existing verified test account with no wedding saw **Create your wedding** after login. Empty required fields were blocked. A whitespace-only bride name received a field error. Creating a wedding with padded names, a valid date, the default India time zone, and the Bride role saved trimmed names and displayed the correct overview, admin slot, and empty Events state. Reload retained the wedding, `/wedding/new` redirected to the overview, sign-out denied the private route, and sign-in again showed **Open your wedding** leading to the saved overview. A separately signed-in Chrome account displayed its own different wedding. The existing Chrome account also retained its overview after reload and its Events link reached the section. The Atlas test wedding remains in the development database.
- Before committing, reran `npm run lint`, `npm run typecheck`, and `git diff --check`. All passed. Onboarding and the private overview are in commit `3d96093`.

### December 10, 2026 — Edit wedding details

- Added an admin-only **Edit details** action to the existing overview and built `/wedding/edit` from the approved desktop and mobile Stitch designs. The prefilled form supports both names, the wedding date, the time zone, and an optional description of up to 500 characters. Cancel returns without saving. Successful saves show the updated overview and a confirmation.
- Added `PATCH /api/v1/weddings/current` for partial updates. The server resolves the wedding from the verified user's active admin membership, validates editable fields, and checks the request origin. Existing weddings can be edited without a migration.
- Passed lint, TypeScript, the production build, and HTTP and Chrome checks using a disposable MongoDB replica set. Verified the existing creation flow, editing at desktop and mobile sizes, cancel, validation, persistence after reload, organizer restrictions, and wedding isolation.
- Manually tested the running `localhost:3000` app in the user's Chrome session. Checked prefilled details, Cancel, required names, unchanged saves, and saving both names, the date, the time zone, and a cleared description. Verified the saved changes persisted after reload and restored the original details. Visually checked the overview and form at 390 px. A check on a confirmed development Atlas connection is still pending for edits.
- Fixed two review findings. Saves require the wedding ID shown in the form and reject a mismatch with the wedding resolved from the current session. The form compares description line endings consistently so date-only edits omit an unchanged description. Verified both cases in Chrome and HTTP tests with disposable MongoDB, including a switched session and a newer description saved while a date edit was open. Lint, TypeScript, and the production build passed again.

### December 10, 2026 — Signed-in navigation

- The wedding overview header shows the signed-in account name, the admin or organizer label, and **Sign out**. It uses the existing Better Auth session and sign-out endpoint. The public homepage navigation shows **Wedding workspace** for signed-in users and **Sign in** for visitors.
- Passed lint, TypeScript, the production build, and Chrome checks with a disposable local database. Verified desktop and mobile navigation, the 320 px overview header, routing to onboarding for an account without a wedding, sign-out confirmation, and session revocation.

## December 10, 2026 — V1 requirements and architecture

- Aligned the local PRD, system design, database design and API design to the supplied Make My Marriage V1 references under the EasyMarriage name. The target uses Admin and Manager memberships, invitation-level RSVP, vendor discovery and a guest gallery QR.
- Recorded Better Auth with verified email, MongoDB Atlas, Vercel and Vercel Cron, private Cloudflare R2, Resend and Google Places. The development verification outbox remains active until production email is connected.
- Replaced the abbreviated repository docs with the full supplied references. Adapted the project name and Better Auth details and preserved the source implementation notes as reference material. Those notes do not record EasyMarriage implementation milestones.
- Compared the four repository docs directly against the sources and checked the Git diff while allowing the source Markdown's trailing spaces.

### December 10, 2026 — Existing feature alignment

- Compared the running feature scope in the code with the four design documents. Updated the local homepage copy and sample workspace for Admins and Managers, invitation-level RSVP, the gallery QR, V1 wedding themes, expense tracking and upcoming tasks. Passed lint, type checking and `git diff --check -- src`.

### December 10, 2026 — Wedding onboarding and membership alignment

- New weddings require a location and assign the creator the Admin role on the server. Creation and editing support optional titles and descriptions. Admins and Managers can edit their own wedding. Existing weddings can be edited before a location is added. Preserved the existing API URLs and stale-edit protection.
- Added a previewable role migration for the existing `memberships` collection. Legacy Bride/Groom reads as Admin and Organizer reads as Manager during rollout. The migration converts those roles and retires the slot index while retaining active-user uniqueness.
- Passed lint, type checking, a webpack production build and HTTP checks against a disposable MongoDB replica set. Verified concurrent create, validation, Manager edit, stale wedding rejection, and migration preview, apply and repeat behavior with existing session access. The default Turbopack build hit a Windows junction permission error.
- Applied the migration on development Atlas. The post-migration read found two active Admins, both active weddings, the unique active-user index intact and the old slot index removed.
- The developer verified their existing wedding opened as Admin, saved a temporary title, refreshed to confirm it persisted and restored the original title. The Atlas migration and browser verification were for development only. Source and documentation changes are recorded on `dev`.

### December 11, 2026 — Wedding member invitations and roles

- Built Admin-only Wedding Members settings, the invite dialog, invitation acceptance and role, removal and revocation confirmations from the Stitch desktop and mobile designs and secondary state sheet. Managers keep standard workspace access. The server checks verified email, wedding scope, invitation expiry and one active wedding per account. Membership transactions preserve an Admin even during concurrent role changes or removals.
- Added server-side Resend delivery and the local development outbox. Links exchange a private token for an HttpOnly cookie that survives the existing Better Auth account flow. Production signup requires a matching invitation and configured Resend email.
- Passed lint, type checking, the webpack production build and `git diff --check`. Disposable MongoDB HTTP checks covered invitation delivery to the local outbox, verified signup, acceptance and replay, duplicate invites, wedding isolation, Manager restrictions, revoke, conflicting Admin demotions and immediate loss of access. The final production build passed a mocked Resend check for delivery, invite-only signup, the fixed invited-email field, verification and Admin acceptance. No live Resend send or Atlas write ran for this feature. Changes are local.
- Started the webpack development server on December 11, 2026. Home and signup returned HTTP 200. After the developer activated the current IP in Atlas, a read-only ping reached `easymarriage_dev` and Wedding Members redirected signed-out requests to login.
- Added visible **Sign up** and **Sign in** buttons to the homepage hero for signed-out visitors. Signed-in members get **Wedding workspace**. Lint, type checking and the local HTTP check for both hero links and destinations passed. This change is local.
- Added `RESEND_DEV_DELIVERY` so localhost can send member invitations and Better Auth verification emails through Resend while keeping local signup available. Confirmed the current `.env.local` uses the outbox and has no Resend key or sender. Lint, type checking and mocked checks for transport selection, missing credentials and production signup passed. Live delivery awaits credentials and a sender. This change is local.
- The developer added a Resend key and sender on December 11, 2026. Enabled live development delivery and restarted localhost. The homepage returned HTTP 200, but the Atlas ping failed during TLS and the member page request timed out. Live delivery remains unverified. No email was sent during restart checks.

### December 13, 2026 — Signup verification delivery

- Confirmed local signup is configured for live Resend delivery with a `resend.dev` test sender. Resend accepted a request to its delivery simulator. The test sender is restricted to the Resend account email for real inboxes. Development Atlas answered a read-only ping. No user inbox was tested.
- Signup now explains the active delivery mode and lets users request another verification link. Resend error logs include the HTTP status without publishing the address, provider response, or verification link. The public verification reply stays generic.
- Passed lint, TypeScript, the webpack build, and mocked Better Auth checks on disposable MongoDB for signup, resend, verification, login, and provider rejection. The running localhost signup page returned HTTP 200 and showed the test sender notice. Changes are local. A verified sender is still needed for delivery to other addresses.

### December 15, 2026 — Guided invitation onboarding

- The private invitation page now picks the next step for the invited email: create an account, request a verification link, sign in, accept the invite, or switch accounts if the signed-in email differs. Invitation sign-in and signup prefill and lock the invited email. Account status stays out of the public invitation API.
- Passed lint, TypeScript, the webpack production build, and local HTTP and Chrome checks with disposable MongoDB and mocked email. Verified the invitation survives verification, account switching returns to the invitation, and expired or revoked links stay unavailable. Changes are local. Live inbox delivery was not tested.

### December 15, 2026 — Local outbox and Resend together

- Development can save signup verification and member invitation emails to the outbox while sending a copy through Resend. The Resend test sender requires `RESEND_DEV_ALLOWED_EMAIL` and only sends to that address. A verified custom sender can send to any recipient when the local allowlist is blank. Production ignores the development options.
- New messages use dated `latest-…txt` files under `.auth-mail/verification/` and `.auth-mail/invitations/`, with one current file per address and message type. Previous files remain in place. A Resend rejection leaves the outbox copy available.
- Passed lint, TypeScript, the webpack build, mocked transport checks and the local Chrome and HTTP invitation flow with disposable MongoDB. No real email was sent and `.env.local` was left as configured. Changes are local.

### December 15, 2026 — Invitation review fixes

- Bound browser acceptance to the invitation shown in that tab and restricted delivery retries to their original pending, unexpired invitation. Applied development Resend controls on HTTPS hosts and restored the documented public invitation and member roster fields.
- Passed lint, TypeScript, the webpack production build, and local Chrome and HTTP checks with disposable MongoDB and mocked email. Verified the two-tab conflict, the Retry delivery button, expired and revoked retry rejection, both API response shapes, and HTTPS development delivery rules.
- Manual QA began in the signed-in Chrome development session. The existing Atlas-backed workspace displayed one Admin, one Manager, and zero pending invitations. `.env.local` selects `easymarriage_dev` and enables development Resend delivery; no recipient allowlist was configured. The local outbox currently has only two files at its root, with no verification or invitation subfolder files. No invitation or real email was sent during this check. The invitation workflows still need live manual verification in a controlled test setup.
- A follow-up attempt to run outbox-only QA could not start a separate Next.js server because the existing project dev lock reported a server on port 3000, while its recorded PID was unavailable to the shell. The server restart attempt exited and no invitations were created. The temporary `.env.local` change was restored to `RESEND_DEV_DELIVERY=true`; live invitation QA remains pending.
- Rechecked the outbox after the developer's manual activity: `.auth-mail/invitations/` contains one current invitation file and `.auth-mail/verification/` contains two current verification files, written on December 15 at 13:10–13:13 local filesystem time. The previous inventory was taken before these files appeared. File presence is confirmed; the full invitation flow and mail delivery behavior are not yet verified by this check.
- Manual Chrome QA on the reset development wedding (Aryan and Arya) used the two supplied addresses. The sole Admin invited the second address as Manager; Pending invitations showed the role, and duplicate pending and existing-member invites were blocked. The different signed-in account was asked to switch. Invited signup locked the email, produced an outbox verification file, and requesting a fresh link replaced that file. Verification returned to invitation sign-in with the email locked; acceptance joined as Manager. The Manager had no Members navigation and direct Members access redirected. The Admin was prevented from changing the final Admin, promoted and demoted the test member, then removed access. The removed account could sign in but `/wedding` redirected to wedding creation. The test account remains registered, with no active membership. Two-tab conflict, replay, retry, expired/revoked links, API shapes, live Resend delivery, and Admin invitation onboarding remain unverified in this manual run.

**Commit done.** The `dev` milestone includes wedding member access, guided invitations, verification email, dual outbox and Resend delivery, and the invitation review fixes. Manual QA confirmed the Manager invitation and access changes on development Atlas. Real inbox delivery remains pending.

### December 16, 2026 — Wedding dashboard

- Reworked `/wedding` using the Stitch Wedding Overview and Dashboard V2 screens. The saved wedding, time-zone countdown, role and account actions accompany labelled sample metrics, event and task lists, an invitation-level RSVP ring and expense bars. Unfinished actions show Coming Soon. No new database writes or dependencies.
- Lint, type checking, webpack production build and diff check passed. Chrome checks with isolated fixture data covered desktop and mobile layouts down to 320 px, the account menu, Admin and Manager navigation and Coming Soon. Chrome showed a hydration warning for browser-added `bis_*` attributes absent from the server HTML. Signed-in integration QA remains pending.
- The developer reported the earlier deployment live on www.easymarriage.site and email working. Specific live delivery flows were not independently retested.
- Refined the banner with a gold ampersand, separate wedding title, date/location/time zone icons and photo fades. Added a slim scrolling menu, header avatar and notification bell. Chrome showed the initial banner at 320, 390 and 1280 px. Account settings and notifications show Coming Soon.
- Removed the duplicate profile from the sidebar and mobile drawer. The top-right dropdown has a tinted identity header and separate icon buttons for settings and sign-out. Sign-out keeps the existing handler. Lint, type checking and static rendering checks for Admin and Manager passed, including a single account menu and Admin-only member links. Final browser interaction and visual review remain pending. Local changes only.

- Fixed both P2 dashboard findings locally. The account dropdown stays open when sign-out disables the focused button. Upcoming events has its own sample label and anchor clearance. TypeScript, targeted ESLint and diff checks passed. Isolated headless Chrome at 1280, 390 and 320 px confirmed pending and failed sign-out feedback with a mocked failure, dismissal on outside focus and the visible label at `/wedding#events`. Signed-in QA and independent re-review remain pending.

- Pushed the dashboard and review fixes to `origin/dev` in `bb1af7a`. Deployment of this commit was not verified.

### December 16, 2026 — Wedding events

- Added the responsive schedule at `/wedding/events`, event details, creation, editing and archive confirmation. The dashboard shows the active count and next four events. Other planning metrics remain samples.
- Added wedding-scoped `/api/events` and `/api/events/[eventId]` using the existing MongoDB driver. Admins and Managers can manage events. Times use the wedding time zone, including overnight celebrations. Archived events retain their records. Stale changes return a conflict.
- Passed lint, type checking, webpack production build, diff check and time conversion checks for India and US daylight saving transitions. An isolated local MongoDB replica set and signed-in Next.js tests covered validation, date filtering, permissions, cross-wedding access, stale changes and repeat archive requests. No live database or email service was used for these checks.
- Signed-in headless Chrome checks passed for empty state, required fields, overnight create, details, editing, archiving back to empty, grouped dates, dashboard links and schedule widths of 320, 390 and 1280 px. The developer reported manual QA passed. Cover uploads are deferred.
- Fixed the independent review’s P2 archive response finding. Local integration checks confirmed the first and repeated DELETE returned HTTP 200 with exactly `{"success":true}`, session renewal cookies and private no-store caching. Lint, type checking and staged diff checks passed after the fix. Approved for push to `dev`. Deployment remains unverified.

- Events was pushed to `origin/dev` in `2d78ecc`.

### December 17, 2026 — Wedding tasks

- Added the V2 task cards, create/edit forms, details, completion and reopening, permanent delete confirmation, tabs, filters and pagination at `/wedding/tasks`. The dashboard uses real totals and the four earliest dated incomplete tasks, including overdue work. Undated tasks stay in the task list.
- Added `/api/tasks` and `/api/tasks/[taskId]` for active Admins and Managers. Assignments and event links are wedding-scoped. Tasks retain references to former members and archived events. Due dates follow the wedding time zone.
- Signed-in local tests with isolated MongoDB and email delivery disabled passed for validation, membership and wedding isolation, combined filters, pagination, stale updates and deletes, completion timestamps, retained references and hard deletion. Chrome passed the empty-state create, edit, complete, reopen and delete flow, My tasks, mobile filtering, clearing no matches, long titles, dashboard links and width checks at 320, 390, 768, 1024 and 1280 px.
- Lint, TypeScript, webpack production build and staged diff checks passed again after the pagination fix. Deployment remains unverified.
- Fixed the pagination review finding locally. The planner now redirects out-of-range pages to the last available filtered page after edits or deletions. With 21 completed tasks in isolated MongoDB, Chrome reopened the only task on page 2 and showed all 20 remaining cards on page 1, preserving status, priority, event and assignee filters. TypeScript, targeted ESLint and diff checks passed. Re-review and manual QA remain pending.

### December 17–18, 2026 — Guest Management

- Implemented the approved Stitch Guest Management designs at `/wedding/guests`, including guest cards, details, create and edit drawers, delete confirmation, search, filters and alphabetical pagination. The dashboard shows saved guest groups and summed party limits.
- Added wedding-scoped guest CRUD. It supports shared family email addresses, active event selection, retained archived associations, optimistic updates and attendance capacity validation. Invitation secrets are excluded from ordinary responses. RSVP badges are read-only. Public invitation links, email delivery and RSVP submission are planned separately.
- Isolated MongoDB API checks passed for validation, wedding scope, search, filters, pagination, invitation secret exclusion, archival associations, stale edits and deletion.
- Chrome verified guest creation, details, editing, mobile filtering and permanent deletion using an isolated local database. TypeScript, ESLint, the webpack production build and Git diff checks passed. Independent review and manual QA are pending.
- Addressed both review findings. POST, PATCH and the guest form share optional email validation. The planner, cards and dashboard use explicit `en-IN` count formatting. Isolated API checks rejected malformed domains and accepted cleared and valid email addresses. Chrome confirmed editing and clearing email and consistent count formatting with a `de-DE` browser locale. TypeScript, ESLint, webpack production build and staged diff checks passed again on December 18. Approved for push to `dev`. Re-review, manual QA and deployment verification remain pending.

### December 18, 2026 — Invitation sharing and RSVP (dev milestone)

- Added organiser Invitations and RSVP Overview pages, share dialogs, search, filters and pagination. Public `/invite/[token]` follows Stitch's floral invitation design and renders only active events invited to that guest. Guests can accept, decline and edit their group response without an account. Dashboard RSVP metrics and charts use saved responses.
- Secure link retrieval is wedding-scoped. Public responses exclude contact information, internal notes and database identifiers, use private no-store headers and omit invitation paths from incoming request logs. RSVP writes use the same monotonic `updatedAt` revision as guest updates, enforce attendance capacity and apply MongoDB-backed rate limits.
- The canonical invitation domain defaults to `BETTER_AUTH_URL`. Optional `NEXT_PUBLIC_APP_URL` must match that origin. No new dependency is required.
- Isolated API tests passed for stable links, permissions, privacy, active-event filtering, invalid input, origin checks, capacity, stale writes, idempotency and RSVP summary totals. TypeScript, ESLint, webpack production build and Git diff checks passed.
- Final signed-in and public Chrome checks passed for the share dialog and clipboard feedback, acceptance with three guests, editing to decline, live RSVP list and dashboard counts, and public invitation widths of 320, 390 and 1280 px. The local API fixture verified rate limits, deleted links and absence of invitation tokens in Next request logs. Independent code review and manual QA are pending.

### December 18, 2026 — Invitation emails and RSVP reminders (Phase 2, dev milestone)

- Added single invitation send/resend and pending RSVP reminders, selection and all-unsent/all-pending bulk confirmations, recipient eligibility preview, delivery filters and badges, recent batches and searchable batch progress with individual and batch retry actions. The dashboard shows guest groups emailed. Responsive pages and email templates follow the approved Stitch designs.
- Guest emails use the existing Resend transport and canonical personalised invitation link. MongoDB job records enforce active-job uniqueness, stable request idempotency, scoped reads and updates, worker claims and bounded retries. Sent guest metadata is updated transactionally. The worker revalidates guest email and RSVP eligibility before delivery.
- Configured a secret-protected Vercel Cron GET/POST worker with a daily Hobby-compatible schedule and immediate bounded processing on send and retry. The batch progress page continues pending jobs while open. Production requires CRON_SECRET and Fluid Compute enabled (300-second cron duration). For a paid Vercel plan, a five-minute cron schedule is preferable for automatic retries.
- Isolated MongoDB and local outbox API tests passed for single sends, repeated request ID, bulk invitation and reminder eligibility and completion, recipient link, retry of a synthetic failed job, Cron authorization, wedding isolation and authenticated page rendering. Chrome passed single email, selected bulk send, batch completion, reminder eligibility and responsive widths of 320, 390, 768, 1024 and 1280 px. A final isolated API run additionally verified conflicting reuse of a request ID, cancellation for already-sent bulk invitations, responded guests and deleted guests, stale-lock recovery, and expired uncertain-provider retry protection. TypeScript, ESLint, webpack production build and Git diff checks passed. Real Resend delivery and production Cron remain unverified.
- Addressed both P2 review findings on December 18. A unique wedding/request reservation and its jobs commit in one transaction. The progress page resumes expired claims without disturbing live locks. Isolated MongoDB and mocked Resend regression tests passed for simultaneous conflicting and matching requests, rollback and existing-batch replay, interrupted finalization after provider acceptance, concurrent progress-page recovery, a single provider acceptance and reminder increment across repeated attempts, and expiry of the provider retry window. TypeScript, ESLint, webpack production build and Git diff checks passed. Both invitation phases and review fixes are approved for commit and push to `dev`. Re-review and production verification remain pending.

## Remaining work
- Independent review and manual QA for Phase 1 and Phase 2. Configure the production Cron secret and verify deployment and controlled live guest email delivery.
- Signup rejects passwords shorter than eight characters. The form still gives a generic error for that case.
- Review the dashboard and member screens signed in on desktop and mobile. Confirm both invitation and verification delivery before the pilot. Replace dashboard samples as each module ships.
- Set up initial pilot Admin onboarding and password recovery. Configure Vercel, Cron, private R2 and database access before the pilot. Cover uploads, gallery and vendor discovery remain planned features.

Use the [PRD](docs/PRD.md), [SDD](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md) for requirements and implementation decisions.

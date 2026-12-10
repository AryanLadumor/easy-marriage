# EasyMarriage project status

Last updated December 10, 2026. Development branch `dev`.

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

## Remaining work

- Signup rejects passwords shorter than eight characters. The form still gives a generic error for that case.
- Proposed next feature for planning is wedding member invitations and role management. Older weddings can add their location in Edit details. Cover uploads remain part of the private R2 media work.
- Connect Resend verification and password recovery before production signup. Configure and verify Vercel, Cron, private R2, and database access before the pilot. Gallery, guest invitations and RSVP, and vendor discovery remain planned features.

Use the [PRD](docs/PRD.md), [SDD](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md) for requirements and implementation decisions.

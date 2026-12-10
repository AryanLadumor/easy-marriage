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
- Before committing, reran `npm run lint`, `npm run typecheck`, and `git diff --check`; all passed. The wedding milestone is committed locally on `dev`. It has not been pushed.

## Remaining work

- Signup rejects passwords shorter than eight characters. The form still gives a generic error for that case.
- Production signup needs controlled pilot onboarding and verification email delivery. Per-client throttling belongs in deployment work, once only NGINX can reach Next.js and NGINX replaces incoming client IP headers.
- **Proposed next feature:** edit the saved wedding details as an admin. Cover uploads, inviting the second admin or other organizers, and adding events remain separate tasks.

Use the [PRD](docs/PRD.md), [SDD](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md) for requirements and implementation decisions.

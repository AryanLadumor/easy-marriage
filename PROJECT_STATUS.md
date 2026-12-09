# EasyMarriage project status

Last updated December 9, 2026. Development branch `dev`.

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

## Remaining work

- Signup rejects passwords shorter than eight characters. The form still gives a generic error for that case.
- Production signup needs controlled pilot onboarding and verification email delivery. Per-client throttling belongs in deployment work, once only NGINX can reach Next.js and NGINX replaces incoming client IP headers.
- **Proposed next feature:** let a verified user create one wedding workspace and become its first admin. Wedding setup, organizer invitations, and the first protected workspace remain separate from the completed auth milestone.

Use the [PRD](docs/PRD.md), [SDD](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md) for requirements and implementation decisions.

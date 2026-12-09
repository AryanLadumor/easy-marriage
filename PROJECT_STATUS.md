# EasyMarriage project status

Last updated December 9, 2026.

## Built so far

- **Project scaffold.** Next.js App Router, strict TypeScript, npm, ESLint, and Tailwind CSS. The scaffold commit `4f6922c` was pushed to `origin/dev`.
- **Public homepage.** Implemented at `/` using the desktop and mobile designs from the Google Stitch project **EasyMarriage SaaS Landing Page**. The responsive page includes navigation, a hero, a fictional Aarav & Meera workspace preview, planning features, a wedding website theme preview, roles, a workflow section, guest experience, privacy, and an FAQ.
- **Homepage components.** [The route](src/app/page.tsx) assembles [homepage components](src/components/home/). The components share branding, navigation, icons, and the early-access button. Tailwind utilities and [global CSS](src/app/globals.css) provide the styling. The Stitch logo and photos are stored in [public/home](public/home/).
- **Homepage decisions.** The dashboard and theme previews are static examples. The mobile menu, FAQ, and links between sections work. **Request early access** is intentionally visible and disabled on desktop and mobile until a destination is agreed.
- **Gallery photo sizing.** Both guest-experience photos now use image size hints that match the gallery's one-column and two-column layouts, which switch above 540 px.
- **Git state at this update.** The homepage milestone is committed locally on `dev` and awaits a push.

## Last verification

After the component refactor, `npm run lint`, `npm run typecheck`, and `npm run build` passed. Chrome checks passed at 320, 390, 768, and 1440 pixels, covering navigation, FAQ behavior, section links, image loading, and the disabled early-access buttons.

After the photo sizing fix, lint, TypeScript, and the production build passed again. Chrome at 2× pixel density verified the layout at 540, 541, 600, and 1440 px. At 600 px, both photos requested 640 px image variants for their columns.

## Next milestone

The proposed next milestone is server-side environment validation and a development MongoDB Atlas connection. Confirm that scope before implementation. Authentication, wedding membership, and the first protected workspace follow as separate tasks. The homepage currently requires zero environment variables. Application APIs, the worker, storage, email, and deployment are still pending.

Use the [PRD](docs/PRD.md), [SDD](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md) for requirements and implementation decisions.

# EasyMarriage

EasyMarriage is a wedding planning and management web application. This scaffold contains a placeholder homepage and the development tools for the project.

## Local setup

Use Node.js **24.23.0** and npm **11.21.3**, which ships with that Node.js version. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If PowerShell blocks the `npm` script shim, use `npm.cmd` in the same commands. The homepage runs without environment variables.

## Local authentication

1. Copy `.env.example` to `.env.local`. Use a development MongoDB Atlas connection string for `MONGODB_URI` and a dedicated development database for `MONGODB_DB_NAME`.
2. Generate a random value for `BETTER_AUTH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Keep it in `.env.local`. Set `BETTER_AUTH_URL` to the same origin you open in your browser, for example `http://localhost:3000`.
3. Keep `AUTH_DEV_OUTBOX=true` and `RESEND_DEV_DELIVERY=false` to test signup with the local outbox. Restart `npm run dev` after editing the file.
4. Create a development account at `/signup`. Open its `latest-…txt` file in `.auth-mail/verification/` and use the verification link. Then sign in at `/login`. A new request replaces the file for that address. The outbox is local, ignored by Git, and available only in development on a loopback origin. Treat the links like credentials.
5. While signed in, open `/login` and select **Sign out**. The page confirms that you are signed out and displays the sign-in form again.

Verified email is required for sign-in. Production signup requires configured verification email and a valid member invitation.

## Wedding member invitations

From an Admin workspace, open **Members** and choose **Invite member**. With the local development outbox enabled, look for the address in `.auth-mail/invitations/`. Open the invitation in a separate browser profile to test joining with the invited email. Configured production signup requires a current invitation matching the email.

To keep local copies and send real mail from localhost, set both `AUTH_DEV_OUTBOX=true` and `RESEND_DEV_DELIVERY=true`. Fill in `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `RESEND_DEV_ALLOWED_EMAIL` in the ignored `.env.local` file, then restart the server. Every message gets a local copy, and only the allowed address gets a Resend copy. Development links point to localhost and should be opened on the machine running the app.

For the Resend test sender (`onboarding@resend.dev`), `RESEND_DEV_ALLOWED_EMAIL` must be the address associated with your Resend account. After you [verify your sending domain](https://resend.com/docs/dashboard/domains/introduction), set `RESEND_FROM_EMAIL` to an address on that domain. You can then leave `RESEND_DEV_ALLOWED_EMAIL` blank to allow any recipient from localhost. The development flags and local allowlist do not affect production delivery.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```

To preview the production build locally, stop the development server and run `npm start` after `npm run build`.

## Project files

- `src/app/` contains the root layout, homepage, and global Tailwind styles.
- `docs/` contains the [product requirements](docs/PRD.md), [system design](docs/SDD.md), [database design](docs/DATABASE_DESIGN.md), and [API design](docs/API_DESIGN.md).
- `AGENTS.md` records the development instructions for this repository.

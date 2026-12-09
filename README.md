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
3. Keep `AUTH_DEV_OUTBOX=true` to test signup locally. Restart `npm run dev` after editing the file.
4. Create a development account at `/signup`. Open the text file for that address under `.auth-mail/` and use its verification link. Then sign in at `/login`. If you need a fresh link, sign in again with the unverified account. The outbox is local, ignored by Git, and available only in development on a loopback origin. Treat the links like credentials.
5. While signed in, open `/login` and select **Sign out**. The page confirms that you are signed out and displays the sign-in form again.

Verified email is required for sign-in. Production signup stays closed until the planned pilot onboarding and verification-email delivery are connected.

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

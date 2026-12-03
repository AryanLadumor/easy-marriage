# EasyMarriage

EasyMarriage is a wedding planning and management web app for couples, organizers, and guests. The current milestone provides a minimal Next.js app and its development tooling.

## Local setup

Use Node.js **24.23.0** with its bundled **npm 11.21.3**. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

The current app runs without environment variables. When a feature needs local settings, add them to the ignored `.env.local` file and document placeholder values in `.env.example`.

The VS Code workspace uses two-space indentation and formats supported source files on save.

## Checks and production build

```sh
npm run lint
npm run typecheck
npm run build
npm run start
```

Stop the development server before running `npm run start` on the same port. `npm run start` serves the output from `npm run build`.

## Project documents

- [Product requirements](docs/PRD.md)
- [System design](docs/SDD.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API design](docs/API_DESIGN.md)

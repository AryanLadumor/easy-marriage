# EasyMarriage

EasyMarriage is a wedding planning and management web application. This scaffold contains a placeholder homepage and the development tools for the project.

## Local setup

Use Node.js **24.23.0** and npm **11.21.3**, which ships with that Node.js version. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If PowerShell blocks the `npm` script shim, use `npm.cmd` in the same commands. The scaffold runs without environment variables. `.env.example` shows the format for future local settings.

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

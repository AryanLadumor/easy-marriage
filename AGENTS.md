# EasyMarriage — Development Instructions

## Project

EasyMarriage is a wedding planning and management SaaS application built and maintained by a solo developer.

## Project status

Read [PROJECT_STATUS.md](PROJECT_STATUS.md) at the start of every project task, including in a new chat. Use it to understand what is built, what has been verified, and what remains. Check the current code and Git status when accuracy depends on them. Use the design documents below for product and architecture decisions.

Update `PROJECT_STATUS.md` as part of any task that changes the implementation, verification status, or next step. Record the date, what changed, which checks actually ran, and any remaining work or blockers. Distinguish local work from pushed changes and proposed work from approved work. Keep the file concise by updating the current summary as milestones progress.

## Source of Truth

Refer to the following documents before implementing relevant functionality:

- `docs/PRD.md`
- `docs/SDD.md`
- `docs/DATABASE_DESIGN.md`
- `docs/API_DESIGN.md`

The PRD is frozen. Do not change product requirements or introduce additional features without approval.

If documentation contains conflicting requirements, explain the conflict and ask for a decision.

## Architecture

- Full-stack Next.js App Router
- TypeScript and Node.js
- Modular monolith
- MongoDB Atlas
- Better Auth with verified email
- Private Cloudflare R2 media storage
- Resend email delivery
- MongoDB-backed email jobs processed in bounded batches by Vercel Cron
- Vercel hosting

Do not introduce a separate Express backend or microservices.

## Development Principles

- Keep the code simple, readable, and maintainable.
- Prefer clear solutions over unnecessary abstractions.
- Implement only the requested functionality.
- Avoid unnecessary dependencies.
- Follow existing project conventions.
- Use meaningful variable, function, and file names.
- Keep business logic separate from UI and HTTP handlers.
- Reuse existing components and utilities.
- Explain important architectural decisions.
- Do not modify unrelated files.

## Security

- Never expose secrets or environment variables in client-side code.
- Never commit credentials.
- Validate all external inputs.
- Enforce authorization on the server.
- Scope wedding-owned records by the authorized wedding ID.
- Never trust client-supplied roles or wedding ownership.
- Protect invitation and gallery tokens and private R2 files.
- Keep RSVP updates, email retries and upload completion consistent under repeated requests.

## Development Workflow

1. Understand the requirements.
2. Inspect the relevant existing code.
3. Discuss major implementation decisions.
4. Obtain approval for significant changes.
5. Implement the approved task.
6. Run relevant checks and tests.
7. Explain the changes and remaining limitations.

Do not commit, push, install new dependencies, or make destructive changes without explicit authorization.

When instructed to plan or discuss, do not modify the project.

## Project Philosophy

This project is maintained by one developer.

Avoid enterprise-level complexity unless justified by a real requirement.

Build incrementally, keep the project working after every milestone, and prioritize correctness, simplicity, security, and maintainability.

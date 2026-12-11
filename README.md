# Marquee: Event Ticket Booking System

> **Status: initial AI-generated implementation.** It has not been verified against a live Supabase
> project, has no deployment, and was **not** developed through commit-by-commit TDD.

## 1. Project overview

A full-stack application for discovering events and booking tickets, with an admin area for
managing events and inventory. Built for the Incubyte Software Craftsperson assessment.

## 2. Features

- Register and sign in with Supabase Auth; customer and admin roles.
- Browse upcoming events; search by name and venue; filter by category, date and price.
- Book tickets with a live total; no overselling; retries do not double-book.
- My Bookings with cancellation before the event starts.
- Admin: create, edit and delete events, add seats, view inventory and bookings.

## 3. Technology stack

React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod ·
Node.js 22, Express 5, Drizzle ORM, PostgreSQL (Supabase), jose, Pino (structured logs) ·
Vitest, Supertest, React Testing Library, Playwright, ESLint, Prettier.

## 4. Architecture

Modular monolith. See [docs/architecture.md](docs/architecture.md), including design decisions and
limitations.

```
backend/    Express API, Drizzle schema and migrations, tests
frontend/   React SPA and component tests
e2e/        Playwright journeys
docs/       Architecture, database, API, testing, screenshots
prompts/    AI chat history (must be added before submission)
```

## 5. Database design

`profiles`, `events`, `bookings`. ER diagram and constraints: [docs/database.md](docs/database.md).

## 6. Installation

Requires Node.js 22+, npm 10+, a Supabase project, and PostgreSQL 16 or Docker for tests.

```bash
npm ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## 7. Backend setup

After Supabase setup (section 9):

```bash
npm run db:migrate -w backend
npm run db:seed -w backend      # optional sample events, development only
npm run dev:backend             # http://localhost:4000
```

## 8. Frontend setup

```bash
npm run dev:frontend            # http://localhost:5173
```

## 9. Supabase setup

1. Create a project. Copy the project URL and **publishable** key into `backend/.env`.
2. Authentication → Sign In / Providers → Email: turn **Confirm email** off for local use and
   review. With it on, registration asks the user to confirm before signing in.
3. Open **Connect** and copy the **Session pooler** connection string. Put it in
   `MIGRATION_DATABASE_URL` with your database password.
4. Run `npm run db:migrate -w backend`.
5. In the SQL editor, enable the API role with a strong password that you choose:
   ```sql
   ALTER ROLE app_api WITH LOGIN PASSWORD 'replace-with-a-strong-password';
   ```
6. Set `DATABASE_URL` to the same pooler host, with user `app_api.<project-ref>` and that password.
   URL-encode special characters.
7. Tokens: projects with asymmetric signing keys need nothing more. Legacy HS256 projects must set
   `SUPABASE_JWT_SECRET`.
8. Make yourself an admin: register in the app, then
   `npm run make-admin -w backend -- you@example.com`, and sign in again.

## 10. Environment variables

| Variable                                   | Where         | Purpose                                                             |
| ------------------------------------------ | ------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`                             | backend       | Runtime connection as `app_api`                                     |
| `MIGRATION_DATABASE_URL`                   | local scripts | Owner connection                                                    |
| `DATABASE_SSL`, `DATABASE_CA_CERT`         | backend       | TLS mode. Use `verify` with Supabase's CA certificate in production |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | backend       | Auth                                                                |
| `SUPABASE_JWT_SECRET`                      | backend       | Legacy signing only                                                 |
| `CORS_ORIGINS`                             | backend       | Comma-separated allowed origins                                     |
| `PORT`, `TRUST_PROXY`, `LOG_LEVEL`         | backend       | Server                                                              |
| `VITE_API_URL`                             | frontend      | API base URL (public)                                               |

The backend validates these at startup.

## 11. API documentation

[docs/api.md](docs/api.md), [backend/openapi.yaml](backend/openapi.yaml), and Swagger UI at `/api/docs`.

## 12. Testing

```bash
docker compose up -d --wait
npm test
npm run test:e2e
```

See also the [generation report](docs/generation-report.md). Details and coverage reports: [docs/testing.md](docs/testing.md). Latest results:
[docs/test-report.md](docs/test-report.md).

## 12a. Docker

The test database (`docker compose up -d --wait`) needs no configuration. To run the application
itself in containers you need a real Supabase project and a filled-in `backend/.env`:

```bash
npm run db:migrate -w backend          # migrations run from the host, not at container start
docker compose --profile app up --build
# web: http://localhost:8080   api: http://localhost:4000/health
```

Both images build and the API container answers `/health` (verified locally). A full run against
Supabase has not been verified.

## 13. Screenshots

Captured from the running application with the local test stack (not a live Supabase project).

|                                                             |                                                       |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| ![Welcome](docs/screenshots/01-welcome.png)                 | ![Home](docs/screenshots/03-home.png)                 |
| ![Events and filters](docs/screenshots/02-events.png)       | ![Event detail](docs/screenshots/04-event-detail.png) |
| ![Confirmation](docs/screenshots/05-booking-confirmed.png)  | ![My bookings](docs/screenshots/06-my-bookings.png)   |
| ![Admin inventory](docs/screenshots/07-admin-inventory.png) | ![New event](docs/screenshots/08-admin-new-event.png) |

<img src="docs/screenshots/09-mobile-events.png" alt="Mobile event list" width="300">

## 14. My AI Usage

> The facts about the initial generation are filled in. Items marked **TO COMPLETE** are the
> author's own account and must be written by the author, truthfully, before submission.

**Tools used**

- Claude (Anthropic), Claude Sonnet 5.5: generated the initial implementation.
- **TO COMPLETE:** Claude Code and any other tool used afterwards, including any used to draft the
  generation specification.

**How it was used so far**

Claude was given the assessment PDF and a detailed specification, and in one session produced the
architecture, schema and migrations, backend, frontend, tests, documentation and screenshots. It
ran type checks, tests and builds in its own sandbox. This was not red-green-refactor development:
code and tests were produced together.

**How the generated code was reviewed** — TO COMPLETE

**Effect on productivity and quality** — TO COMPLETE

**Decisions I made myself** — TO COMPLETE (the technology stack and requirements came from the
specification supplied to Claude; record which of those choices were yours).

Complete chat history belongs in [prompts/](prompts/README.md).

## 15. Deployment

None of this has been executed yet.

1. **Database:** run the migrations and Supabase steps above against the production project.
2. **API on Render:** create a Blueprint from `render.yaml`; set the secret variables. Set
   `CORS_ORIGINS` to the Vercel origin. Do not set `MIGRATION_DATABASE_URL` there.
3. **Frontend on Vercel:** import the repository with root directory `frontend`; set
   `VITE_API_URL` to the Render URL.
4. In Supabase Auth, set the site URL to the Vercel origin if email confirmation is on.

Auth calls reach Supabase from the API server's IP, so Supabase's own per-IP limits apply to all
users together. Check them before real traffic.

- Live application: `TO BE ADDED AFTER DEPLOYMENT`
- API: `TO BE ADDED AFTER DEPLOYMENT`

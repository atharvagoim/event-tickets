# Generation report

## Implemented

- All endpoints in the assessment, including `GET /api/bookings/me`, plus `GET /api/auth/me`,
  `GET /api/events/:id`, `GET /api/admin/events` and `GET /api/admin/bookings`.
- All business rules: unique event code, whole-number ticket counts, no past bookings, booking
  records with price snapshot, owner-only cancellation, single inventory restoration.
- Row locking, idempotency keys, database constraints, RLS, least-privileged API role.
- Customer and admin screens listed in the specification.
- OpenAPI, documentation, CI workflow, Render and Vercel configuration.

## Verified

See [test-report.md](test-report.md). Also run in the sandbox: migrate (twice), seed and
make-admin scripts against an empty database; the built API started and served `/health` and
Swagger UI; a pattern scan found no secrets; the browser bundle contains no server settings.

## Not verified

- Anything against a real Supabase project: migrations (including the trigger on `auth.users`),
  creating `app_api`, pooler login, sign-up, sign-in, email confirmation, JWKS verification, TLS.
- The GitHub Actions workflow, `docker-compose.yml`, Render and Vercel configuration.
- Windows or macOS; browsers other than Chromium; screen-reader testing.

## Manual configuration required

Supabase project, `.env` files, `app_api` password, first admin, deployment variables. See README.

## Outstanding before submission

- No Git history. The assessment expects frequent commits showing Red-Green-Refactor; this initial
  code was not built that way, apart from two late review fixes (featured event Book button, event
  time kept on edit) whose tests failed before the fix. No commits record either step.
- `prompts/` has no transcripts yet.
- "My AI Usage" has sections only the author can write.
- Deployment is optional and not done.

## Known limitations

Listed in [architecture.md](architecture.md#limitations).

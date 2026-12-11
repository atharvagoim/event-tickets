# Test report

Run on 12 December 2026 in the project working tree (Windows 11, Node 26, PostgreSQL 16 in Docker,
Playwright Chromium). Supabase and Groq were **not** involved in the automated tests; see
[testing.md](testing.md) for the stand-ins. This replaces the earlier report from the initial
generation, whose figures are no longer current.

| Check                          | Command                 | Result                          |
| ------------------------------ | ----------------------- | ------------------------------- |
| Formatting                     | `npm run format:check`  | Pass                            |
| Lint                           | `npm run lint`          | Pass                            |
| Type check                     | `npm run typecheck`     | Pass                            |
| Backend unit and API tests     | `npm run test:coverage` | 339 passed, 0 failed (25 files) |
| Frontend component tests       | `npm run test:coverage` | 68 passed, 0 failed (11 files)  |
| End-to-end journeys (Chromium) | `npm run test:e2e`      | 3 passed, 0 failed              |
| Production build               | `npm run build`         | Pass                            |
| Production dependency audit    | `npm run audit`         | 0 vulnerabilities               |

## Coverage

|          | Statements | Branches | Functions | Lines  |
| -------- | ---------- | -------- | --------- | ------ |
| Backend  | 96.59%     | 90.30%   | 97.23%    | 98.23% |
| Frontend | 89.81%     | 86.61%   | 86.86%    | 91.82% |

## Known limitations

- The frontend suite is timing-sensitive: a few typing-heavy tests failed intermittently when every
  file ran in parallel on a busy machine. Timeouts were raised (`d5188cb`); under deliberately
  extreme load one failure in five runs was still seen.
- Not run: a clean-checkout run of the latest commits, GitHub Actions, a live Supabase project, and
  automated tests against the real Groq API (use `npm run ai:check`).
- See [tdd-progress.md](tdd-progress.md) for which tests were written first and which were not.

## Checks on the tests themselves

From the initial generation and not repeated since: with the event row lock removed from the code,
the "never oversells" test failed, then passed once the lock was restored.

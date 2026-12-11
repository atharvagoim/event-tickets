# Test report

Run on 11 December 2026 from a fresh extraction of the project (`npm ci`), in a Linux sandbox with
Node 22 and PostgreSQL 16. Supabase was **not** involved; see [testing.md](testing.md) for the
stand-ins.

| Check                          | Command                 | Result                                                       |
| ------------------------------ | ----------------------- | ------------------------------------------------------------ |
| Formatting                     | `npm run format:check`  | Pass                                                         |
| Lint                           | `npm run lint`          | Pass                                                         |
| Type check                     | `npm run typecheck`     | Pass                                                         |
| Backend unit and API tests     | `npm run test:coverage` | 124 passed, 0 failed (10 files)                              |
| Frontend component tests       | `npm run test:coverage` | 25 passed, 0 failed (5 files)                                |
| End-to-end journeys (Chromium) | `npm run test:e2e`      | 3 passed, 0 failed                                           |
| Production build               | `npm run build`         | Pass                                                         |
| Production dependency audit    | `npm run audit`         | 0 vulnerabilities                                            |
| Full dependency audit          | `npm audit`             | 4 moderate, development only (`drizzle-kit` → old `esbuild`) |

## Coverage

|          | Statements | Branches | Functions | Lines  |
| -------- | ---------- | -------- | --------- | ------ |
| Backend  | 94.18%     | 84.81%   | 96.26%    | 97.01% |
| Frontend | 87.73%     | 84.42%   | 83.22%    | 89.32% |

## Checks on the tests themselves

With the event row lock removed from the code, the "never oversells" test failed, then passed once
the lock was restored. So that test detects the race it is meant to detect.

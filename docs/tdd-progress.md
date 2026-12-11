# TDD progress

This file is supplementary. **The Git history is the evidence**: run `git log --oneline` and read the
commits. Nothing here replaces it, and nothing in the history was rewritten or back-dated.

## What was and was not developed test-first

| Part of the project                                      | Test-first? | Evidence                                                                                                                               |
| -------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Original application (auth, events, bookings, admin, UI) | **No**      | `41d867f`. Code and tests were written together by AI in one session.                                                                  |
| Docker files and CI image builds                         | No          | `d8faaee`. Infrastructure; checked by building the images.                                                                             |
| Regression tests for existing behaviour                  | **No**      | `c14f626`, `fde9deb`. Written after the code; they passed on the first run. They guard behaviour, but they are not Red-Green evidence. |
| 10-ticket limit per booking (API and booking form)       | Yes         | Two cycles below.                                                                                                                      |
| Groq provider, booking policies and the six AI features  | Yes         | Cycles below.                                                                                                                          |

## How each cycle was run

RED: the test was written first, run, and its failure read before committing. GREEN: the smallest
implementation, then the focused tests, then the whole suite. REFACTOR only where there was
something real to improve; several cycles have no refactor commit because none was needed.

Where a RED suite contained tests that already passed (for example the 401 and 403 cases, which the
existing admin mount already enforced), that is noted below instead of being hidden.

## Genuine test-first cycles

Hashes are abbreviated commit ids. "Tests" is the number in the new file(s).

| Feature                           | Tests | RED       | GREEN     | REFACTOR  | Notes                                                                                                                                                                                                                    |
| --------------------------------- | ----- | --------- | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Booking limit, API                | 2     | `17e818e` | `d84e37b` | `a823277` | Done in an earlier session. `389afbc` on `main` is a byte-identical copy of the RED test; its failure ("rejects 11 tickets") was confirmed on `main` before the merge. The branch's other red runs were not re-observed. |
| Booking limit, form               | 1     | `4e8483a` | `dddab46` | `0c60434` | Same earlier session. Recorded in `4af458d`. Commits are stamped within about a minute of each other.                                                                                                                    |
| Groq provider and config          | 8     | `787d250` | `b0854eb` | none      | One config test ("disabled with no key") already passed.                                                                                                                                                                 |
| Booking policies                  | 11    | `5cc0248` | `f073a39` | none      | Checks the wording is present; it cannot prove the wording matches the rules.                                                                                                                                            |
| Event content service             | 16    | `4a08419` | `175c939` | none      |                                                                                                                                                                                                                          |
| Prompt fence escape (`</event>`)  | 1     | `3b38b08` | `dff08c7` | none      | A real failing test that exposed a real weakness.                                                                                                                                                                        |
| Admin description endpoint        | 15    | `dfb1697` | `974c751` | none      | 13 failed first; the 401 and 403 cases already passed.                                                                                                                                                                   |
| "Draft with AI" form button       | 4     | `28e358c` | `8f0fe11` | none      | A fifth test was dropped because the test helper could not delay a reply.                                                                                                                                                |
| Search interpreter                | 17    | `f85ebc5` | `e14efef` | none      |                                                                                                                                                                                                                          |
| Interpret-search endpoint         | 13    | `5c8aeb0` | `332cda8` | none      | 12 failed first; the 401 case already passed.                                                                                                                                                                            |
| "Ask in plain English" box        | 5     | `6bd8c71` | `f6da75e` | none      |                                                                                                                                                                                                                          |
| Default Groq model (qwen)         | 1     | `f23e58c` | `88d29ce` | none      | Changed after the live check showed the old default was unavailable.                                                                                                                                                     |
| Support service                   | 16    | `70a5fce` | `b017ada` | none      |                                                                                                                                                                                                                          |
| Support endpoint                  | 14    | `9f4df23` | `22a0065` | none      | All failed first, including 401 (route not mounted).                                                                                                                                                                     |
| Help page                         | 7     | `16489f6` | `d9dec63` | none      |                                                                                                                                                                                                                          |
| Analytics interpreter             | 18    | `9bcf1d1` | `ea0de96` | none      |                                                                                                                                                                                                                          |
| Analytics queries (real Postgres) | 10    | `bfc8592` | `af9d094` | none      | Figures checked against known data, including cancelled bookings excluded from revenue.                                                                                                                                  |
| Analytics endpoint                | 15    | `d7015e3` | `8c69f0d` | none      | 13 failed first; 401 and 403 already passed.                                                                                                                                                                             |
| Analytics page                    | 7     | `764dae9` | `1ea3a23` | `3ff77d0` |                                                                                                                                                                                                                          |
| Insights endpoint                 | 21    | `cc697a2` | `d454cd7` | none      | 19 failed first; 401 and 403 already passed.                                                                                                                                                                             |
| Insights page                     | 8     | `8a7ecf8` | `a1ecdad` | `ef0636d` | Refactor shares one table component between Analytics and Insights.                                                                                                                                                      |
| Recommendations endpoint          | 26    | `6c9a3a4` | `05f57d4` | none      | All failed first.                                                                                                                                                                                                        |
| Recommendations page              | 11    | `3bdaaff` | `5bdf684` | none      |                                                                                                                                                                                                                          |

## Corrections made along the way

These are honest fix-ups, not extra TDD cycles. Nothing was amended; each is its own commit.

| Commit               | What it fixed                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `836d345`, `0a0f953` | Typing slips in my own test helpers (TypeScript errors).                                                                                                                        |
| `5fb5817`            | A fake that threw a plain `Error` where the real provider throws `AppError`.                                                                                                    |
| `eb613d9`, `7dd9143` | A default parameter that turned "missing question" into a valid request, and a leftover line that broke the file (`eb613d9` was committed in a broken state and fixed forward). |
| `e026cdf`            | A test asserted before the router had updated the URL.                                                                                                                          |
| `5e6383d`            | A shared test app hit the real AI rate limit (429s).                                                                                                                            |
| `201cb15`            | A lint error (type-only import).                                                                                                                                                |
| `3e8c97a`            | A test file committed before it was formatted.                                                                                                                                  |
| `d5188cb`            | Frontend test timeouts raised after intermittent failures under load; no assertion changed.                                                                                     |

`8d85481` (`npm run ai:check`) has no automated test; it was verified by running it against Groq.

## Merges

Normal merges, nothing squashed or rebased: `92a95f7` (booking limit), `bcca62b`, `4a240ce`,
`f99c8ee`, `d273e93`, `f3b3a8f`, `f4b589f`.

## Verification status (12 December 2026, Windows 11, Node 26, local PostgreSQL 16)

| Check                                     | Result                |
| ----------------------------------------- | --------------------- |
| Backend tests                             | 339 passed (25 files) |
| Frontend tests                            | 68 passed (11 files)  |
| End-to-end (Playwright, Chromium)         | 3 passed              |
| Type check, lint, format check            | Pass                  |
| Production build                          | Pass                  |
| `npm run audit` (production dependencies) | 0 vulnerabilities     |

## What is not verified

- **Real Groq behaviour.** Every automated AI test uses a fake model. Beyond `npm run ai:check`, the
  description generator and the search interpreter were run once against the live model and gave
  sensible output. The support, analytics, insights and recommendations features have never been
  run against it, so answer quality is unknown.
- **A live Supabase project.** Tests use a local stand-in (see [testing.md](testing.md)).
- **GitHub Actions.** The workflow has never been run on GitHub.
- **End-to-end coverage of the AI pages.** No Playwright test covers them.
- **The 10-ticket cycles.** Their RED and GREEN runs happened in an earlier session and were not
  re-observed here.

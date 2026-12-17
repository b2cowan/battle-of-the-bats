# Installed app: no copies of private pages or files — Implementation Plan

> **Closed by the owner 2026-12-16** (live on production since 2026-12-01).

> **Status:** Built and reviewed on dev 2026-11-30 (owner: "A, build it now"); on prod 2026-12-01 (`2b23de380`, in job 298), before club photos were switched on.
> **Branch:** dev
> **Origin:** `docs/agents/legal/BOARD_READY_STAGE5_P3_S3B_BUILD_RECHECK.md`, owner question 2.
> **PM brief:** [INSTALLED_APP_PRIVATE_COPIES_PM_BRIEF.md](INSTALLED_APP_PRIVATE_COPIES_PM_BRIEF.md)

## Goal

The phone app keeps a last-good copy of public pages and public data so scores can be read with no signal. It must keep
nothing else: no private page, and no file the server marks as not to be kept.

## What the code did before this build

All in `public/sw.js`. The app registers on a club's own web address too (`app/layout.tsx:130`), and on that address the
browser's path carries no club segment (`lib/club-host.ts`). Visitors who are not signed in are forwarded to the club's
own address where it is in use (`lib/club-forward.ts`), so for such a club that is a family's normal link.

| # | What stayed on the phone | Where | Cause |
|---|---|---|---|
| 1 | A family's house league sign-up page (children's first names, amounts owed, receipts, photo answers) | club's own address | `league` was only matched as the second segment |
| 2 | Club photos | every address | every `/api/public/` answer was stored, although the photo route says `no-store` (`lib/club-photos-serve.ts`); the upcoming Privacy Policy §10 says a photo that may not show "no longer opens, even for someone who saved its web address" |
| 3 | A business's sponsorship invoice, credit note and payment check | every address | same rule as 2 |
| 4 | A volunteer tryout evaluator's private link (page frame only) | main site | matched no rule |
| 5 | A house league coach's signed-in team page (each family's name, email and phone), if opened signed in on the club's own address (found in `/review`; no link we send was found leading there) | club's own address | same cause as 1 |

A stored copy was only shown when the phone could not reach us. This was the third round of private pages found after the
fact (pay page 2026-11-01, sponsorship 2026-11-23), which is why task 5 exists.

## Scope (ruled)

Owner 2026-11-30: **"A, build it now"** — rows 1–4, the three email "stop" pages, and the test that catches the next one.
Row 5 is the same gap, found by the review during the build, and is fixed with it.

## Phase 1 — done

- [x] 1. Never keep: `league/{season}/status…` and `league/{season}/team…` on a club's own address (the public league
  pages there stay kept); `/tryout-score`, `/unsubscribe`, `/second-parent-stop`, `/invitation-stop`.
- [x] 2. Public data is a named list (`OFFLINE_API_PATHS`): `tournament-data`, `team-profile`, `stats`, `tournaments`,
  `club-origin`. The last three were added at review: all anonymous, and without them a weak signal showed a full
  division as open on Register, an empty tournament directory on a repeated filter, and our address in a club's share
  links for the rest of the visit.
- [x] 3. `CACHE_VERSION` v16.
- [x] 4. `tests/unit/sw-private-copies.test.ts` runs the real worker and asserts what it writes.
- [x] 5. Same file: walks `app/` for private pages (a `…token]` folder, a token read from the query, or a club page that
  redirects to sign-in) and fails if any served address could be kept. A page that reads its key or checks sign-in in
  another file is not caught.
- [x] 6. `/review` (two finders), `/legal` re-check, type check.

## Verification (2026-11-30)

- The new tests fail against the previous worker and pass against this one; 87 tests across the five worker-related
  files pass; type check, lint (4 old unused-name warnings) and the spelling check pass. The full test run and the layout
  sweep were not run.
- Real Chromium, a throwaway local server serving the previous then the new worker: the previous one stored rows 1–5;
  the new one waited until the app was closed, deleted every old copy on reopening, stored none of them again, showed the
  offline screen for the private pages with no server, and still opened the saved public pages.
- No walk. Optional after staging: open a family sign-up link on a phone, go offline, reload — the offline screen shows.

## Dependencies

- Was to be on production **before club photos are switched on** for real clubs: both went live 2026-12-01 in job 298.
- No migration, no wording change, no help-doc change.

## What changes for people using it

- Copies already on phones clear once the app has been fully closed and reopened after the update. Saved tournament pages
  clear with them and are saved again on the next visit.
- With no signal, a saved club page shows without its photos (a team page shows an empty photo frame with its text).
- With no signal, tournament schedules and scores behave as before.

## Left as is (review, advisory)

- `/pitch/{slug}` (unlisted marketing slides, no person) is still kept.
- Hand-typed percent-encoded addresses are not matched; we generate none.
- A club whose web name is `league` would lose the offline copy of a few of its own pages.

## Out of scope

Public pages that name players (they are public); the browser's own history; files a person downloaded.

## Architectural decisions

- **Decision:** a named list of public data to keep, not "keep unless the server says `no-store`". **Rationale:** the file
  already says it is a strict allowlist; a new public address is not kept until someone chooses to keep it.
- **Decision:** pages keep their current rule plus named exclusions. **Rationale:** every dynamic page says `no-store`, so
  following that header would end offline tournament pages.

## Words for /marketing

None: no customer-visible words.

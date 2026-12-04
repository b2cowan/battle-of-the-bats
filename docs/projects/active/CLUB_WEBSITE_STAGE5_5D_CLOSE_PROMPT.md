# Club Website Stage 5 · Session 5D close-out prompt (paste this into a fresh chat)

You are finishing **Club Website Enhancements, Stage 5, Session 5D**: a sponsor can be put on a club event, the event's public
page shows a counted "Sponsored by" line, a logo that fails to load falls back to the sponsor's name, and the division line is 14 px.
The BUILD is done on dev and **nothing is committed**. Your job is the close, in this order. Read `CLAUDE.md`, `AGENCY_RULES.md`
and the plan's Progress entry dated 2026-12-04 (`docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`) first. Plan of record:
`CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md`, "Session 5D" and "Session 5D close". Speak to the owner as a product owner (what they see
and do), not as an engineer. Disagree out loud before doing work you think is wrong.

## What is already true (verify, do not redo)

- **Migration 595** (`supabase/migrations/595_a_sponsor_can_be_on_an_event.sql`) is applied to **dev only**; production step is
  `pending` in `MANUAL_PROD_STEPS.json` (order: 591, 593, then 595, before the promote that carries 5D). It widens four CHECKs
  (`club_sponsor_places_kind_check`, `club_sponsorship_packages_place_kind_check`, `club_sponsor_deals_place_kind_check`,
  `club_sponsor_counts_surface_check`) with `event`, replaces `club_sponsor_count`, and adds trigger `club_sponsor_places_event_gone`.
- Rolled-back dev tests pass: `tests/sql/club-sponsor-event-fixture.sql` 8/8, the 591 and 593 fixtures. Snapshots and the
  dictionary are refreshed (`npm run refresh:snapshots`, `check:dictionary` green).
- `tsc` (with `NODE_OPTIONS=--max-old-space-size=8192`), `lint:focused`, `check:spelling` and the help tests are clean. The sponsor
  unit tests pass, including the new `tests/unit/club-sponsor-event-place.test.ts`.
- **Decisions taken in the build, to be shown to the owner as calls in the walk (each with a recommendation):**
  1. An event place also makes the sponsor show on the **About** page, as a division's place does (the shipped rule). Recommend keep.
  2. The "Shows on" list offers only events shown to everyone; an ended or cancelled one is listed but cannot take a NEW place, and
     there is no server refusal (unlike a finished tournament). Recommend keep.
  3. The line shows on a **coming** event only (not cancelled, not ended) and is counted only there. Recommend keep.
  4. The line sits **above the sign-up box**, under the place card, as the drawing says. Alternative: below the box. Recommend keep.
- `/legal` was read: **no new policy version** (the privacy sentence says "a club's page that shows a sponsor"; an event page shows
  no photo, so the team-photo promise does not apply). Add one line to `docs/agents/legal/SPONSOR_VISIT_COUNTING.md` saying so.
- Help (`lib/help-content/org.tsx`) already names events as a place, as counted, and in the package picker.
- Other failures in the full suite are NOT this work: `seed-milton-followup-extras.mjs` (prefix test), `PrintedPage.module.css`
  (table recipe), schedules tests, the game window, an admin Delete test. Report them; do not fix them here.

## Steps

1. **`/design`** on the event page with a sponsor at **390 and 1280** (the line under the place card, a wrapped line with three
   sponsors, a sponsor with no logo, a failed logo, a cancelled event with none) and on the Sponsors window's **Events** group and the
   package window's "A club event". Fix MUST/SHOULD findings. Use `npm run check:layout --changed` for the touched screens, not a
   sweep. Dev data: UAT Rep Club (`uat-rep-club`); make a coming public event, a cancelled one and a staff-only one, and put three
   sponsors on the coming one (one with no logo, one with a logo address that fails). A seed script is fine; dev only.
2. **`/simplify`**, then **`/review`** (the adversarial funnel). New abstractions to look at: `SponsorLogo`, `sponsorsByTarget`,
   `eventExists`, the events read inside `lib/club-sponsorships-server.ts`. Fix what is real; record the rest in the plan.
3. **Restart the dev server** (new files): stop it, delete `.next` with Git Bash `rm -rf`, `npm run dev`, wait for "Ready", check
   `/platform-admin/login` returns 200 and the log has no Supabase `EACCES`.
4. **The walk** (owner QA ledger, next number after §619: check the ledger tail, never renumber). One checkable Artifact,
   20 to 50 boxes, **one action per step**, exact logins (`uat-club-owner@uat-rep-club.local`, password `UATPassword2026!`; a family
   is a signed-out private window). Words traced to the render branch, not the plan. Cover: A the event page line (coming, with
   three sponsors, no sponsor, cancelled, and counted: opens and a press show on the Report tab); B picking an event in the
   Sponsors window and the package window, an ended event greyed out; C a deal on an event end to end (offer, the business's own
   page names the event, paid, the logo shows on the event page); D a failed logo shows the name; E the division line at 14 px;
   F a phone at 390; G the help. Put the four calls above on the last card. Tell the owner the walk is `/prewalk`-able only if they ask.
5. **Commit** only on the owner's word, to `dev`. **Shared files hold other sessions' uncommitted hunks** (the board JSON, the
   ledger, `MANUAL_PROD_STEPS.json` which also holds migration 594's entry, `DATA_DICTIONARY.md`, the snapshots, `org.tsx`,
   `TODO.md`). Build those blobs as HEAD + your exact edits in a temp index, one script, `commit-tree` on the recorded base, run
   `.githooks/pre-commit` with that index, then a compare-and-swap `update-ref`; then `git show --stat HEAD` and confirm only your
   paths. Read `reference_partial_commit_shared_tree` in memory first. Your files: the 5D source (`lib/club-sponsorships*.ts`,
   `lib/club-sponsorship-*.ts`, `lib/club-sponsor-*.ts`, `lib/sponsor-*.ts`, `lib/club-events-server.ts`, the sponsorships admin
   components, `components/public/ClubSponsors*`, `SponsorLogo.tsx`, `ClubEventPage*`, the event page, the counting route), migration
   595, its two fixtures, the tests (`club-sponsor-event-place`, the counting guards, `club-stage4d-guard`, `club-sponsor-report`,
   `public-tournament-sponsors-section`, `board-ready-stage6-offer-again`), the help, the dictionary, the snapshots, the prod steps,
   and your lines in the plan, board and ledger. Migration 594 and the seed scripts are **not** yours.
6. **Close Stage 5** once the walk passes: tick Stage 5 on the plan's ladder, **replace** (never add to) the board line, update the
   memory note `project_club_stage5_sponsors`, offer `/simplify` once across the whole stage's diff, and tell the owner the promote
   order (Stage 4's 587 and 588, then 591, 593, 595). Demos are `/demos` afterwards, never a build step.

## Rules that bite here

- Nothing outside `lib/club-events-server.ts` and `lib/venue-library-server.ts` may read `from('club_events')` (a guard test); sponsor
  code goes through `readClubEvents`, `readEventNames`, `eventExists`.
- Do not apply anything to production. Do not change hooks, settings or database checks. AI sessions read production only as counts.
- Every NEW artifact (the walk) comes with the **first 5 entries of the queue** in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`
  (link, delete or keep, one-line reason); never delete without the owner's yes; record the answer in the queue file.
- Regexes written through `node -e` or a shell heredoc lose backslashes: use the Edit tool or a `.cjs` file.
- One spelling per word (`check:spelling`); the clock is "8:00 a.m." via `formatTime()`.
- Browser testing is the owner's; do not drive a browser unless asked.

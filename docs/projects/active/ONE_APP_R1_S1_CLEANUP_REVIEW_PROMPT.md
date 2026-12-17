# One app · Release 1 · Session 1 — cleanup and review passes

> Paste into a fresh session: **"Run docs/projects/active/ONE_APP_R1_S1_CLEANUP_REVIEW_PROMPT.md"**
> Written 2026-12-17. Session 1 (Today and the Inbox) is committed `7aaca3305` and pushed to `dev`; its walk is
> Owner QA Ledger §688 ([ONE_APP_R1_S1_WALK.html](ONE_APP_R1_S1_WALK.html), artifact
> https://claude.ai/artifact/1YFNtN1C4riNMnGnZ67kta). This prompt closes the session-end steps the build prompt
> ([ONE_APP_R1_BUILD_PROMPT.md](ONE_APP_R1_BUILD_PROMPT.md)) lists: `/simplify`, `/review`, and the help check.
> **No commit, push or release without the owner's yes.**

## What Session 1 did (read the commit, not this summary, before judging it)

`git show 7aaca3305` — 81 files. In short:

- **Today** (`/today`): one request (`app/api/consumer/today/route.ts` → `lib/today.ts`) builds a "Needs you" list
  across every club and role, then "Next", then places and follows. Reach comes from the person's access contexts
  (`lib/today-reach.ts`); **each club is asked through that club's own role gate**, and one failing club costs only
  its own rows (`quietly`). The screen is `components/consumer/TodayClient.tsx`; it reuses the Home cards exported
  from `HomePersonalization.tsx`.
- **Inbox** (`/inbox`): one list across every club the person can open (`lib/inbox-reach.ts`, the `ALL_BELL` branch
  of `lib/notification-bell-scope.ts`, `app/api/notifications/route.ts`), each row naming its sender, Needs-attention
  rows pinned on the first page, mark-all-read on the same filter. Screen: `components/consumer/InboxClient.tsx`.
- **Lifted, meant to be unchanged:** the portals' own readers moved out of their routes so Today could call them —
  `lib/club-brief.ts`, `lib/attention-summary.ts`, `lib/club-morning-doors.ts`, `lib/tournament-worklist.ts`,
  `lib/scorekeeper-scope.ts`, `lib/scorekeeper-buckets.ts` (now holds `toGameStatus`), `lib/consumer-home.ts`, and
  `eventHeadcounts` in `lib/family-availability-coach.ts`. The old routes are now thin wrappers. 17 guard tests were
  repointed to the new homes.
- **Bar and doors:** signed-in bar Today · Scores · Inbox · Account; the installed/store app opens on Today
  (`lib/login-destination.ts` `inApp`, `lib/app-front-door.ts`); the three phone sheets' Home row reads Today.

## Step 1 — `/simplify`

Run it on the commit's diff (`7aaca3305^..7aaca3305`). Look hardest at:

1. **The lift.** Confirm each lifted reader is the route's old code moved, not rewritten — diff old route body against
   the new lib. Any behaviour change in a portal route is a defect here, not a cleanup.
2. **Today's screen vs Home.** `TodayClient` and Home share cards; look for a second copy of anything Home already
   does (hide/show, waiting/lapsed workspaces, follow cards, the invitations card).
3. **Times.** `whenWords` in `TodayClient` — check it builds only on `formatTime()` / the org-zone helpers in
   `lib/utils.ts` and doesn't duplicate an existing day-word helper.
4. **The notifications route** grew by ~500 lines (pinned rows, sender names, the Inbox filter). Look for repetition
   between the bell and Inbox paths, and in `useNotificationFeed`'s merge and dedupe.
5. **`lib/today.ts`**: repeated per-place shapes in `clubNeeds` / `tournamentWork` / `teamWork`; the
   tournament-day card merge.

Do not touch what other sessions own (anything outside the 81 files). Simplify is quality only: it must not change
what a screen shows.

## Step 2 — `/review`

Run it on the same diff, after Step 1's changes. What matters most, in order:

1. **Who sees what.** A person sees a club's rows only through their role in *that* club: an assistant without
   attendance sees no attendance count; a removed or paused member gets nothing from Today or the Inbox; a follower
   gets no staff rows. Check every reader `lib/today.ts` calls, and the Inbox filter (uuid-only values in the
   PostgREST or-filter).
2. **Counts agree with the screens they open.** Each "Needs you" row's number must match the page its link opens
   (organizer's teams to review, games to finalize, scorekeeper's games to score, the club's This-morning counts).
3. **The red number.** The Inbox badge counts everything unread (ruling 5); mark-all-read and opening a row must
   refresh both the Inbox badge and any portal bell (`lib/use-notification-unread.ts`).
4. **Where people land.** Store/installed app → Today; a browser lands as before; signed-out bar unchanged;
   `/today` signed out goes to sign-in and back.
5. **Dates and times** in the club's own zone, spelled "8:00 a.m." (`formatTime` only).
6. **Cost.** Today is one request; reads run in parallel; nothing reads per row in a loop.

## Step 3 — help check

Session 1 changed five help passages by hand (the Home door is now Today; the tournaments phone-bar paragraph). Run
`/docs` only to confirm nothing else names the old Home door or the old bar, and that no article describes the Inbox
or Today wrongly. Don't write new articles for Today or the Inbox unless `/docs` finds a guide that already promises one.

## Known — report, don't fix

These are the owner's calls on the walk; leave them alone and don't re-raise them as findings:

- **The portals' existing bells never check that the person still belongs to the club** (the Inbox does). Owner call 6.
- Four This-morning items are not on Today (house-league time asks, permit dates off, places closed, a house-league or
  free coach's next games). Owner call 5.
- The tray icon now means both the support console's Today and the app's Inbox. Owner call 1.
- One Following section; one centred column on a computer; "Needs attention" (Inbox) vs "Needs you" (Today). Calls 2–4.

Failures that predate Session 1 and are not its to fix: `check-css-selectors` (10 dead classes in other sessions'
files), the `<a>` lint errors at the Close-my-account line of the coaches help, dot-join hits in other files, and
the default `npm run typecheck` running out of memory (run `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`).

## Checks before hand-off

- `npm test` (Session 1 ended at 24,016 pass, 0 fail), the typecheck above, `npm run verify:changed`.
- Never weaken a guard test to make it pass; a failing guard is a finding.
- If a screen changed: `npm run check:layout -- --only=one-app-today,one-app-inbox` (plus the phone-sheet screens if
  the sheets changed). **Not** a whole-product sweep — that never runs on the dev server.
- The dev server is already running in its own window. Restart it only if the work added or deleted files or changed a
  shared module, using the own-window sequence in `AGENTS.md`.
- If a fix changes what a walk step says, edit `ONE_APP_R1_S1_WALK.html` and **republish the same artifact**
  (slug `045ceace-da3c-4260-ba15-5e0a42754abb`), never a new one.

## Hand-off

In product-owner voice: what each pass found, what was changed and why, what was left and why, the test results. Then
ask for the yes to commit: explicit pathspecs only, only this session's files (other sessions keep uncommitted work in
the board, the One app plan and help files), no Co-Authored-By line, and no push without its own yes. A
finding that changes the walk or needs an owner ruling goes into §688's calls, not into code.

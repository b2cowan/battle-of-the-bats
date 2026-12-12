# Alerts and emails that never leave — Implementation Plan

> **Status:** Planning — priority NOW, ahead of the app (owner 2026-12-12); routed from One app Stage A1; not built
> **Created:** 2026-12-12
> **Branch:** dev
> **PM brief:** [HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md](HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md)

## Goal

Make every phone alert, bell notice and email that a request starts actually go out on our hosting. Today a send that
the code starts and does not wait for is cut off when the reply is returned, so on staging (and very likely on
production) a tournament follower's score alert, the staff "Score submitted" notice and about two dozen other staff
notices and emails never leave. Fix them all with the pattern the repo already uses where it works (wait for the send,
never let it fail the request), prove it on staging the way the defect was found, and fix the second defect found in
the same test: undoing a playoff score leaves the winner placed in the next game.

## PM Brief

See [HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md](HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md). In one line: alerts and emails we
already promise start arriving, starting with the Tournament Plus score alerts; no new feature, no new words.

## Evidence (2026-12-12, One app A1; `ONE_APP_PLAN.md` §9 "A1 results, Android", gap 1)

- A score save through staging (`PATCH /api/admin/games`, `submit-score`, as `uat-owner@uat-test-org.local` on A2 Walk
  Classic, U13 published, Tournament Plus) sent **nothing**, twice: the follower's `push_subscriptions.last_used_at`
  never moved. Every gate in `lib/fan-notify.ts` was checked on the data and passes.
- The identical save through a long-running local `next dev` server (same dev database, same VAPID key as staging,
  compared in a script) reached the phone within a second, filed under the app, and a tap opened the game.
- Staff bell rows (`notifications`, `score_submitted`): **none** for the two staging saves; two within two seconds for
  the local one. So the un-awaited staff notice drops too.
- Cause: the host (Amplify SSR compute) has no `waitUntil` bridge; work started after the response is frozen or
  dropped. Already recorded as a rule in the Claude memory note `reference_next_after_amplify.md` ("await side-writes;
  no `after()` until the bridge is proven"). The repo's working pattern carries comments like "AWAITED, Amplify has no
  waitUntil" (`app/api/admin/teams/route.ts` ~615 and ~754, registrations bulk ~453, `lib/playoffs-set.ts` ~102,
  `lib/team-coach-notices.ts` ~30, `lib/observability/capture.ts` ~170); `lib/no-tell-floor.ts` states it outright.

## Census (a read-only helper's count, 2026-12-12; four sites spot-checked by hand — every one re-verified in Phase 0)

| Group | Call sites (approximate lines) | Trigger |
|---|---|---|
| **Fan alerts (3)** | `lib/tournament-scoring-service.ts` ~331 `void notifyFansForGame`; ~334 `void announceChampionsIfComplete` → `lib/champions-notify.ts` ~120 `notifyFansForChampions(...).catch`; ~337 `void announcePlayoffsSetForGame` | Any score save, forfeit, finalize (admin route and `app/api/scorekeeper/[orgSlug]/score/route.ts`); the final playoff score; the score that ends round robin |
| **Staff alerts (19)** | `app/api/admin/games/route.ts` ~1507, ~1541 `sendScoreNotice` (**spot-checked**); scorekeeper score route ~72; `lib/champions-notify.ts` ~109; `app/api/admin/check-in/route.ts` ~218 `void notify` (**spot-checked**); `app/api/admin/teams/our-teams/route.ts` ~117; `own-team/route.ts` ~79; `app/api/admin/teams/route.ts` ~426, ~704, ~723, ~734; `app/api/admin/tournaments/[tournamentId]/registrations/bulk/route.ts` ~401, ~410, ~419, ~428; `app/api/register/route.ts` ~775; `app/api/admin/house-league/seasons/[seasonId]/registrations/route.ts` ~215; `lib/team-payment-notices.ts` ~73; `lib/billing-webhook-handler.ts` ~932 payment failed (**spot-checked**) | Score saves, check-in, adding teams, team status changes, bulk registration actions, public team registration, a desk sign-up, a team marked paid, a failed subscription payment |
| **Emails (4)** | `app/api/feedback/route.ts` ~162 `void sendEmail` submitter confirmation (**spot-checked**); `app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts` ~356 `void sendLeagueRefundEmail`; `app/api/admin/games/route.ts` ~195 and ~1162 `void syncGameDayRemindersAfterReschedule` | Feedback sent; a door refund; a game time saved or a bulk shift |
| **Family alerts (0)** | every `notifyFamiliesOfGameUpdate` call is awaited | — |

Inside `lib/fan-notify.ts` and `lib/notify.ts` every `sendWebPush` / `sendEmail` is awaited; the defect is only at the
call sites.

## Phases

### Phase 0 — Confirm the scope (no code change)
- [ ] Re-verify every census row line by line (the numbers above are approximate and a helper's); add any it missed by
      searching for `void ` before an async call, a bare un-awaited call to a known sender (`notify`, `say.notify`,
      `sendEmail`, `sendWebPush`, `notifyFansFor*`, `send*Notice`, `announce*`), `.then(` chains into a sender,
      `.catch(() => …)` on a call that is not awaited, an un-awaited `Promise.all`/`allSettled`, and `after(`.
- [ ] Confirm on **production with counts only** (owner ruling 2026-11-18: AI sessions read production as counts and
      schema, never a person's rows): e.g. the number of `notifications` rows of type `score_submitted` in the last 90
      days against the number of games given a score by an admin in the same window; the number of fan
      `push_subscriptions` whose `last_used_at` moved in the last 90 days. A near-zero ratio confirms production drops
      too. Record the counts here.
- [ ] Measure the biggest real fan-out (count only): the largest number of follower devices on one team / one game on
      production. This decides Phase 1's shape (see the decision below).

### Phase 1 — The score path (fan alerts, the staff score notice, champions, playoffs set)
- [ ] Make the score path wait for its sends: `onScored` returns a promise that `submit`, `forfeit` and `finalize`
      await (or the routes await it), each send wrapped so it can never fail the save
      (`lib/tournament-scoring-service.ts`, `app/api/admin/games/route.ts`, `app/api/scorekeeper/[orgSlug]/score/route.ts`).
- [ ] `sendScoreNotice` awaited at both admin sites and the scorekeeper site.
- [ ] `lib/champions-notify.ts`: await both the staff `notify` (~109) and `notifyFansForChampions` (~120) — the second
      is dropped even when callers await today.
- [ ] Send to many devices **in parallel with a cap** inside `sendToTargets` (`lib/fan-notify.ts`) instead of one after
      another, so waiting does not make a score save slow: bounded concurrency (for example 10 at a time), each
      endpoint never-throw, dead endpoints still cleaned up.
- [ ] Unit tests: the scoring service awaits `onScored`; a throwing sender never fails a save; `sendToTargets` keeps
      dedupe and dead-endpoint cleanup under concurrency (`tests/unit/`).

### Phase 2 — The other staff alerts and emails
- [ ] Each remaining census site awaited with the never-throw pattern (staff `notify` sites; `lib/team-payment-notices.ts`
      — dropped even though its callers await; the billing webhook's payment-failed notice; the feedback confirmation;
      the door refund email; the game-day reminder resync).
- [ ] Reuse the existing never-throw convention; add a shared helper only if three or more sites would otherwise repeat
      the same wrapper (then offer `/simplify`).
- [ ] The billing webhook: Stripe retries a webhook that answers slowly or with an error. Keep the notice never-throw and
      check its added time stays well inside Stripe's timeout.

### Phase 3 — Prove it on staging (after a push to `dev`; respect a release freeze)
- [ ] Score a game from the computer as a second device (the A1 probe `C:\flhq-app\score-game.mjs`, dev-only guard; or
      the admin Results screen) on a Tournament Plus event with a follower whose phone has alerts on; check
      `push_subscriptions.last_used_at` moves and the alert arrives with the app or browser closed; check the staff
      `score_submitted` bell rows appear. Undo the score afterwards.
- [ ] One check per other group: a check-in notice, a team added, the feedback confirmation email.
- [ ] Time a score save on the biggest dev fan-out before and after.
- [ ] A checkable walk for the owner (20–50 boxes, exact logins, Copy-summary, through `/design`).

### Phase 4 — Undoing a playoff score clears the next game's slot (second defect)
- [ ] Seen 2026-12-12: undoing (`revert-score`) the A2 Walk Classic U13 semifinal left the winner as the final's away
      team (placeholder "Winner SF1"); restored by hand on dev. Read `revertTournamentScore` and the playoff advance
      (`lib/tournament-scoring-service.ts`, the bracket advance it calls) and decide with the owner: undoing a score
      takes its winner back out of every game it fed, **unless that game has been played** — then follow the existing
      "who played next" rule (owner 2026-12-01) rather than rewriting a played game.
- [ ] Unit test for the undo, both cases.

### Phase 5 — A guard against new dropped sends (**only on the owner's explicit ask**)
- [ ] A unit test or lint rule that fails when a known sender is called without being awaited on a request path. This
      is a change to the shared checks; per `AGENCY_RULES.md` (2026-09-26) it is built only when the owner asks for it
      in that conversation, in its own commit. Recommended: yes, a unit test over `app/api/**` and `lib/**` for the
      named senders, because this defect class is invisible on a local server and was missed for months.

## Release

No database change (unless Phase 0's measurement forces the queue below). Ships with an ordinary promote. After the
promote, re-run Phase 0's production counts for a week and record that score alerts and staff notices now move.
**People will start getting alerts and emails they were promised and never received** (Tournament Plus followers, staff,
organizers). That is the point, but tell `/marketing` before the promote in case a customer asks why alerts started.

## Architectural Decisions

- **Decision:** wait for the send inside the request, never-throw, with capped parallel sending. **Rationale:** it is the
  repo's proven pattern on this host, it needs no new infrastructure, and parallel sending keeps a score save fast.
- **Decision (conditional):** if Phase 0 finds fan-outs large enough that even parallel sending makes a save slow (rough
  line: more than a few seconds), move fan alerts to a durable send queue (an outbox table drained by a scheduled job)
  instead. That needs a migration first, the data dictionary and snapshots in the same unit of work, and its own owner
  ask. Not planned unless the numbers require it.
- **Decision:** no `after()` and no fire-and-forget on this host until a `waitUntil` bridge is wired and proven on
  Amplify (the standing memory rule).

## Reviews

- **`/accounting`:** not needed. Nothing changes what FieldLogicHQ charges, collects, invoices or records; the billing
  webhook only starts delivering a payment-failed notice it already tries to send.
- **`/legal`:** a light read. The door refund email and the feedback confirmation start arriving (transactional under
  CASL, wording unchanged); check whether any policy or terms page promises a refund notice or an alert that we have
  not been delivering (a promise the product broke is a defect record, not wording to soften).
- `/review` after Phases 1–2; `/simplify` only if a shared helper is added; `/docs` not needed (no flow changes).

## Words for /marketing

None. No customer wording changes. (The release heads-up above is a note, not copy.)

## Open Questions

- [x] Priority — **ruled 2026-12-12: now, ahead of the app work** (owner: "yes, move it to now").
- [ ] Phase 4's rule when the next game has already been played (owner call).
- [ ] Phase 5's guard (owner's explicit ask).

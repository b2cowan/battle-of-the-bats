# Alerts and emails that never leave — Implementation Plan

> **Status:** Phases 1–2 committed `5627dbcd8`, Phase 4 `832a72482`, Phase 5 guard `63b5f06f5` (2026-12-13; asks ruled that day: Phase 4 = A, guard = yes, staging = A — the owner pushes with his release); Phase 3 (the staging proof) follows that push
> **Created:** 2026-12-12
> **Branch:** dev
> **PM brief:** [HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md](HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md)
> **Build prompt:** [HOSTING_DROPPED_SENDS_BUILD_PROMPT.md](HOSTING_DROPPED_SENDS_BUILD_PROMPT.md) (written 2026-12-13; pasting it is the go for Phases 0–4)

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

### Corrected census (Phase 0, 2026-12-13: every line opened by hand; a helper's AST sweep of `app/` + `lib/` for the misses)

**39 statements**, not 26. The Phase 5 guard, run over the pre-fix files, flags exactly these 39 and nothing else.

| Group | Sites | Correction to the first count |
|---|---|---|
| Fan alerts and champions (5) | scoring hook: `notifyFansForGame`, `announceChampionsIfComplete`, `announcePlayoffsSetForGame`; `lib/champions-notify.ts` staff `notify` and `notifyFansForChampions` | Champions also drop on the routes that DO await it (`admin/divisions`, `admin/schedule-publish`), and its claim is stamped first, so a drop is lost for good |
| Staff alerts (18) | score notice ×3 (admin forfeit, admin submit, scorekeeper); check-in no-show; own-team; our-teams (one per team); teams route ×4; bulk ×4; public registration; house league desk sign-up (a `.then` chain); team marked paid; billing payment failed | Team marked paid drops although every caller awaits `announceTeamPaid` (the notify inside does not); the online landing returns before it |
| Emails (16) | feedback confirmation; game-day reminder re-sync ×2 (inside an awaited `announceScheduleChanges` and the bulk shift); house league `[regId]`: door refund, price-correction refunds, waitlist promoted ×3 calls, approved, waitlisted, declined / released / withdrawn; staff access removed, suspended, changed (`admin/members/[memberId]`); tryout application received | **New:** the house league family emails beyond the refund, the three staff-access emails and the tryout email were missed. A dropped refund email also leaves the refund unstamped as emailed |
| Already awaited (census wrong) | `register` route's other emails (`Promise.allSettled`), `lib/family-notify.ts`, `lib/families-payment.ts`, `lib/playoffs-set.ts` body, `club-money-moves`, `club-schedule-trade-coach` | Reported, not changed |
| Not a send, same pattern | `refreshTournamentChatMembership(...).catch` in `admin/teams/our-teams` and `own-team` (chat room seats) | Reported, not changed (out of scope: no alert or email) |

No `after(` anywhere; no server actions.

### Production counts (Phase 0, 2026-12-13, counts only; owner ruling 2026-11-18)

| Count | Production | Dev |
|---|---|---|
| `score_submitted` bells, last 90 days | 0 | — |
| Tournament games given a score, last 90 days | **0** | — |
| `score_submitted` bells ever / games scored ever | 83 / 53 | 675 / 480 |
| Last tournament score saved | **2026-07-12** | 2026-12-13 |
| Signed-in follower devices (used in 90 days) | 1 (1) | — |
| Legacy anonymous fan devices (used in 90 days) | 13 (0) | 0 |
| Most follower devices on one team: account / anonymous | 1 / 6 | 1 / 0 |
| All bell rows, last 90 days | 126 | 2,276 |

**What they say.** Production has had no tournament score since 2026-07-12, so no follower has missed a score alert in
five months: the defect is latent there and bites the first live tournament. In July, staff score bells DID land on
production under the same un-awaited code (83 for 53 saves; the notice was a bare `notify(...).catch` then too), so
production may drop only some of the time (a container kept busy finishes detached work; a quiet one freezes it). The
staging test is the proof, not production's history. The largest fan-out (7 devices on one team) makes parallel
sending a fraction of a second: **no outbox is needed** (the conditional decision below stays unused).

## Phases

### Phase 0 — Confirm the scope (no code change)
- [x] *(2026-12-13, "Corrected census" above)* Re-verify every census row line by line (the numbers above are approximate and a helper's); add any it missed by
      searching for `void ` before an async call, a bare un-awaited call to a known sender (`notify`, `say.notify`,
      `sendEmail`, `sendWebPush`, `notifyFansFor*`, `send*Notice`, `announce*`), `.then(` chains into a sender,
      `.catch(() => …)` on a call that is not awaited, an un-awaited `Promise.all`/`allSettled`, and `after(`.
- [x] *(2026-12-13, "Production counts" above)* Confirm on **production with counts only** (owner ruling 2026-11-18: AI sessions read production as counts and
      schema, never a person's rows): e.g. the number of `notifications` rows of type `score_submitted` in the last 90
      days against the number of games given a score by an admin in the same window; the number of fan
      `push_subscriptions` whose `last_used_at` moved in the last 90 days. A near-zero ratio confirms production drops
      too. Record the counts here.
- [x] *(2026-12-13: 1 account + 6 anonymous devices on one team; no queue)* Measure the biggest real fan-out (count only): the largest number of follower devices on one team / one game on
      production. This decides Phase 1's shape (see the decision below).

### Phase 1 — The score path (fan alerts, the staff score notice, champions, playoffs set)
- [x] *(built 2026-12-13: `afterScore` awaits the hook in try/catch; the hook runs the three with `Promise.allSettled`)* Make the score path wait for its sends: `onScored` returns a promise that `submit`, `forfeit` and `finalize`
      await (or the routes await it), each send wrapped so it can never fail the save
      (`lib/tournament-scoring-service.ts`, `app/api/admin/games/route.ts`, `app/api/scorekeeper/[orgSlug]/score/route.ts`).
- [x] *(built 2026-12-13)* `sendScoreNotice` awaited at both admin sites and the scorekeeper site.
- [x] *(built 2026-12-13, `Promise.all`)* `lib/champions-notify.ts`: await both the staff `notify` (~109) and `notifyFansForChampions` (~120) — the second
      is dropped even when callers await today.
- [x] *(built 2026-12-13: `lib/fan-push-dispatch.ts` on the shared `lib/in-batches.ts`, 10 at a time; each push now gives up after 5 s unanswered, `PUSH_TIMEOUT_MS` in `lib/web-push.ts`, staff pushes included)* Send to many devices **in parallel with a cap** inside `sendToTargets` (`lib/fan-notify.ts`) instead of one after
      another, so waiting does not make a score save slow: bounded concurrency (for example 10 at a time), each
      endpoint never-throw, dead endpoints still cleaned up.
- [x] *(2026-12-13: `fan-push-dispatch.test.ts` behaviour; `tournament-scoring-sends-awaited.test.ts` reads the source, because the runner cannot load `lib/db.ts`; `playoffs-set.test.ts` updated from the old `void` line)* Unit tests: the scoring service awaits `onScored`; a throwing sender never fails a save; `sendToTargets` keeps
      dedupe and dead-endpoint cleanup under concurrency (`tests/unit/`).

### Phase 2 — The other staff alerts and emails
- [x] *(built 2026-12-13, all 31 sites in the corrected census outside the score path; after /review: the reminder re-sync runs 2 teams at a time (its single sends have no "too busy" retry) and, on a rain delay, after the schedule-change notices are queued; the one-per-team staff notices (our teams, bulk team changes) go 8 at a time; the price-correction refund email goes after the pay pages close)* Each remaining census site awaited with the never-throw pattern (staff `notify` sites; `lib/team-payment-notices.ts`
      — dropped even though its callers await; the billing webhook's payment-failed notice; the feedback confirmation;
      the door refund email; the game-day reminder resync).
- [x] *(2026-12-13: no new helper; each site keeps its own never-throw — `notify` never throws, the rest carry `.catch` or a whole try/catch)* Reuse the existing never-throw convention; add a shared helper only if three or more sites would otherwise repeat
      the same wrapper (then offer `/simplify`).
- [x] *(2026-12-13: adds one owners' `notify` — a bell row, a push and an email per owner, about a second — well inside Stripe's webhook timeout)* The billing webhook: Stripe retries a webhook that answers slowly or with an error. Keep the notice never-throw and
      check its added time stays well inside Stripe's timeout.

### Phase 3 — Prove it on staging (after a push to `dev`; respect a release freeze)
- [ ] *(walked 2026-12-14, ledger §672: staff bell, the undo and the feedback receipt passed; the closed-phone lock-screen alert was NOT tested — it waits on the phone-alert functionality; records check on dev 2026-12-14: bell rows written, member push `last_used_at` moved at the second score, final's slot empty after the undo)* Score a game from the computer as a second device (the A1 probe `C:\flhq-app\score-game.mjs`, dev-only guard; or
      the admin Results screen) on a Tournament Plus event with a follower whose phone has alerts on; check
      `push_subscriptions.last_used_at` moves and the alert arrives with the app or browser closed; check the staff
      `score_submitted` bell rows appear. Undo the score afterwards.
- [ ] One check per other group: a check-in notice, a team added, the feedback confirmation email.
- [ ] Time a score save on the biggest dev fan-out before and after.
- [x] A checkable walk for the owner (20–50 boxes, exact logins, Copy-summary, through `/design`). *(2026-12-13: ledger §672, `HOSTING_DROPPED_SENDS_WALK.html`, artifact https://claude.ai/artifact/W6qVQqKQUFYJEHhPRoWut7; 26 boxes; `/legal` light read `docs/agents/legal/HOSTING_DROPPED_SENDS_LIGHT_READ.md`)*

### Phase 4 — Undoing a playoff score clears the next game's slot (second defect)
- [x] *(ruled 2026-12-13: **A** — a played next game keeps the teams who took the field; built: `undoWrites` in `lib/playoff-feeds.ts`, `undoGameResult` in `lib/db.ts`. After /review: the slots are emptied BEFORE the score is reset (a failed undo is finished by pressing Undo again), each only while it still holds that team unplayed (a racing re-score is never wiped), from a strict read; a called-off second Grand Final is NOT reinstated (re-scoring the Grand Final decides it again, and reinstating would skip the schedule's reinstate check))* Seen 2026-12-12: undoing (`revert-score`) the A2 Walk Classic U13 semifinal left the winner as the final's away
      team (placeholder "Winner SF1"); restored by hand on dev. Read `revertTournamentScore` and the playoff advance
      (`lib/tournament-scoring-service.ts`, the bracket advance it calls) and decide with the owner: undoing a score
      takes its winner back out of every game it fed, **unless that game has been played** — then follow the existing
      "who played next" rule (owner 2026-12-01) rather than rewriting a played game.
- [x] Unit test for the undo, both cases. *(2026-12-13, `playoff-feeds.test.ts` "undoWrites", 6 cases)*

### Phase 5 — A guard against new dropped sends (**only on the owner's explicit ask**)
- [x] *(owner's yes 2026-12-13, built: `tests/unit/request-path-sends-awaited-guard.test.ts`, own commit)* A unit test or lint rule that fails when a known sender is called without being awaited on a request path. This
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
- [x] Phase 4's rule when the next game has already been played — **ruled 2026-12-13: A** (it keeps the teams who took the field; refusing the undo was B).
- [x] Phase 5's guard — **ruled 2026-12-13: yes**, in its own commit. Getting the fix onto staging — **ruled 2026-12-13: A** (merge `origin/dev` into local `dev`, typecheck, push).

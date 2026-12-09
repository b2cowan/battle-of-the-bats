# Scheduling simplicity pass, Session B: the close (two small builds, reviews, words, help, walk, records)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_SESSION_B_CLOSE_PROMPT.md"**

Session B ("A team's club time", stage 3) is **built, cleaned up with `/simplify`, and not committed**. This session:
- builds the two owner rulings C1 and C2 (both small);
- runs `/review`, `/design`, `/marketing`, `/legal` and `/docs`;
- publishes the owner's walk;
- writes the records and asks for the commit.

A review finding that needs code is fixed in place, small and named. Anything bigger is an owner question.

**Read first:** [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md), the sections
"What every session here keeps to", "Session B" (and its two "⚖ Ruled 2026-12-08" blocks) and "Fixtures and logins".
Its rules hold here unchanged:
- Argue from the code.
- One shared working copy: stage explicit paths, and check whose lines are in a shared file before staging it.
- Ask before any commit. No commit footer naming an assistant.
- No production rows, counts and schema only. A migration is applied to dev only at the owner's word.
- Times only through `formatTime()`. No dotted joins in a cell or list row. One lime button per window.
- **Only a Permits reader reads "permit".**
- Nothing a family reads changes except what Session B's rulings (and C2) name, and those words go through `/legal` built.

Re-read the build prompt and this file before you publish or hand off.

## Where it stands (2026-12-08)

- **The defect, fixed first.** Migration 617 means a removed club slot's home game is cancelled, never deleted. It is
  applied to dev and its SQL fixture passes 5/5. It is listed as **prod pending** in `MANUAL_PROD_STEPS.json` and ships
  with this code. The dictionary entry and `/dba` Finding #65 are written.
- **The coach's window on the club's time.**
  - The strip reads "{team}'s time from the club".
  - A practice's three doors: *Make it a home game*, *Cancel this practice*, and the one pass-on door, which names only
    what is inside (B2).
  - A game's three doors: *Make it a practice again* (gone once a score is saved), *Cancel this game*, *Hand back this
    time*.
  - *Put it back* when cancelled, and everywhere else in the coach's sheet (B4).
  - The "Trade, give or hand back" window opens the existing Trade, Give and Hand back windows.
- **The pencil's form.**
  - "What's on this time": a Practice / Home game choice, the opponent, a read-only Home, and the scrimmage box.
  - The shared-time warning (ruling 10), and the B5 sentence saying what ends.
  - The foot sentence: "N connected families are notified …".
- **Add Game on the team's own club time.** It is decided from the final schedule's slots, so it works with no permit.
  The line under the place says so, the lime button reads "Make it a home game", and the save turns that practice into
  the game. An older screen that didn't say so gets the sentence back, never a second booking.
- **The server.**
  - One rule decides a save on the club's time: a home game and back, refused once a score is saved, and Cancel / Put it
    back.
  - When a practice becomes a game, a waiting trade, give or hand-back request ends (B5). A coach without money access
    is refused while a money request waits (C3).
  - Families are told it's now a game, a practice again, or has a new opponent. Nobody is told for a past date.
- **The club's side.**
  - A home game on a shared slot shows as its own row on the club calendar.
  - A series hand-back never sweeps a game along.
  - Rows read "From the club"; the club still reads the schedule's name on its own calendar.
  - A place closure on the club's time says only the club can move it.
- **Checks.**
  - Typecheck: clean.
  - Tests: 825 pass across the touched area, including a new `tests/unit/club-time-event.test.ts`.
  - `npm run verify:changed` fails only on two other sessions' files: `scripts/seed-milton-followup-extras.mjs`, which
    fails two tests, and the house-league schedule page's permit-window count. Don't fix them; name them.
- **`/simplify` done** (2026-12-08). It made these changes:
  - Add Game reuses the pencil's rule and a shared "what waits" step.
  - There is one score check and one practice/game switch.
  - The own-time read reuses `readGivenSlots`.
  - The family count runs beside the other reads.
  - The unread "From {schedule}" words and `scheduleNameOfSlot` are deleted.

  It left these alone, on purpose:
  - **The family count is a separate copy of "who counts".** `connectedFamilies` in `lib/club-time-event-server.ts`
    sits beside `readRepFamilies` and `reachFamilies`.
  - **Turning back is still a guarded write followed by the ordinary write.**
  - **The form derives its own foot sentence** rather than asking `clubEventChange`.

### Session B's files (stage only these, and only your hunks)

- **lib:**
  - new: `lib/club-time-event.ts`, `lib/club-time-event-server.ts`, `lib/club-time-coach-words.ts`
  - changed: `lib/club-slot-event.ts`, `lib/family-notify.ts`, `lib/club-schedule-coach.ts`, `lib/club-calendar.ts`,
    `lib/club-time-server.ts` (the `readGivenSlots` export only), `lib/club-schedule-words.ts`,
    `lib/club-schedule-trade-words.ts`, `lib/club-schedule-server.ts` (deletions only)
- **Routes:**
  - `app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts`
  - `app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts`
  - `app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts`
- **Pages and components:**
  - `app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx`
  - `components/coaches/ScheduleEventSheet.tsx`, `ClubSlotParts.tsx`, `ClubSlot.module.css`, `ScheduleEventForm.tsx`,
    `ScheduleCalendarViews.tsx`
  - `components/venue/useClashCheck.ts`
- **Tests:**
  - new: `tests/unit/club-time-event.test.ts`
  - changed: `tests/unit/club-scheduler-guard.test.ts`, `club-schedule-trade-coach.test.ts`,
    `club-scheduler-screens-guard.test.ts`, `club-hand-back-money-audience.test.ts`
- **Database:**
  - `supabase/migrations/617_a_game_on_club_time_is_never_deleted.sql`, `tests/sql/club-time-home-game-fixture.sql`
  - shared files, your lines only: `MANUAL_PROD_STEPS.json` (617), `docs/agents/db/DATA_DICTIONARY.md`, and
    `docs/agents/db/DB_ARCHITECTURE_REVIEW.md` (#65); plus the snapshot refresh
- **Plan:** `docs/projects/active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md` (the rulings and progress)

⚠ The board JSON, the ledger, the dictionary and `help/coaches.tsx` / `org.tsx` carry other sessions' uncommitted
lines. Stage hunks, never whole files, and run `git show --stat HEAD` after the commit.

## 1 · Build C1: a cancelled practice on the club's time can be handed back or given (not traded)

The ruling is in the build prompt. Today the database refuses all three ways: hand back and the money ask (migs 328 and
330) and the trade's row check (`club_schedule_trade_row_stands`, mig 574) each require a practice that isn't cancelled.

- **`/dba` first.** One migration that lets hand back, the money ask and a give accept a **cancelled** club practice,
  and keeps trade refusing it. Things `/dba` must answer:
  - **Take it back.** Take back (mig 330) puts *every* cancelled event on the slot back to scheduled. A practice the
    coach cancelled *before* handing it back must come back cancelled, not on.
  - **What the hand-back sweep counts.** It counts cancelled / deleted.
  - **Who the give hands the time to.** The taker gets a live practice; the giver's stays cancelled.
  - **Search path and grants**, as Findings #57, #58 and #65 require.
- **SQL fixture** in `tests/sql/`:
  - a cancelled practice hands back;
  - it is given;
  - it is refused as a trade;
  - taking it back leaves it cancelled.
- **Apply to dev only at the owner's word.** Then update the dictionary, the snapshots and `MANUAL_PROD_STEPS.json`
  (prod pending, with 617).
- **The window.** The cancelled foot (`ClubTimeEnd` in `components/coaches/ClubSlotParts.tsx`, cancelled branch) shows
  *Put it back* and, while it is upcoming, the pass-on door, worded by B2 without trade: "Give or hand back", or "Hand
  back this practice" where gives are off. The pass-on window then shows no trade row. Check the Give and Hand back
  windows' own reads accept the cancelled practice too: `practiceSeries` and the give route's GET.
- **Family words.** A handed-back or given cancelled practice tells nobody new. It was already off for them. Confirm
  the routes don't send "cancelled" a second time.

## 2 · Build C2: families are told a game as a game when the club moves it

Send the changes tells each team's families one summary, `familySummary` in `lib/club-schedule-family-tell.ts`
(intro "Practice changes"). A home game on a moved slot is named as the game it is: its opponent, "game" not "practice".

- Find where the summary's runs are built from the moved events (`lib/club-schedule-send.ts`, `planChanges` and
  `tellFamilies`). The moved event's type and opponent must reach the summary.
- The same goes for a **removed** slot's cancelled game. Mig 617 cancels it; its families line must say the game is
  off.
- The window's sample is the same words, so check it in the club's Send window.
- **`/legal` and `/marketing` on the built family sentences.** The email goes through the family sender with its
  unsubscribe link. That is unchanged.
- Unit test the summary with one practice and one game on a moved slot.

## 3 · `/review` on Session B's whole diff

Run `/review` (`.claude/commands/review.md`) scoped to the files above plus C1 and C2. Things to hand it:

- **The two-write turn-back.** In the edit route, the guard write is followed by the ordinary write.
- **The 409 own-time round trip.** Add Game's `own_time` refusal, then the second press.
- **The ask_waits refusal.** It now goes through `waitingForGame`.
- **Sends families can't see.** `endWaitingOnEvent` now ends items side by side.
- **Two gaps of mine, worth a look:**
  - Add Game onto a **shared** slot doesn't show the shared-time warning. The pencil does.
  - A game added with no opponent yet is named "Game".

## 4 · `/design` on the built window, at 390px and at a desk

Check these, against the hub's tab 5 (https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT):
- **The window's states:** a practice, a game, cancelled (with C1's door), an open offer, and a waiting money ask on a
  phone (its status ends the body).
- **The pass-on window.**
- **The pencil's "What's on this time".** Include the disabled Practice row after a score.
- **Add Game's own-time line.**
- **The rows' "From the club".**
- **One lime button per window.**

Restart the dev server first, because new files were added. Run `npm run check:layout --changed` on the coach's schedule
and the event window.

## 5 · `/marketing` on every new sentence built

The sentences live in `lib/club-time-coach-words.ts` (all marked `[marketing]`), the refusals in `lib/club-time-event.ts`,
and the family notices in `lib/family-notify.ts` (`now_game`, `now_practice`, `opponent_change`), plus C1's and C2's
words. Read them on the built screen, not in the file.

## 6 · `/legal` on the built notices and foot sentences, before hand-off

This is a change to what the product emails people. Covered:
- the three new family notices;
- C2's summary wording;
- every "N connected families are notified …" foot sentence (it counts, never promises delivery);
- "No family is notified";
- the past-date case.

⚠ Raise this with `/legal` and `/marketing`: the coach family notice writes its time through `formatInOrgZone`, not
`formatTime()`, so the new notices inherit "6:00 PM". It predates this session and lives in the shared notice. Fix it
there if they agree, or record it as a finding.

## 7 · `/docs`

The coach's schedule help (`lib/help-content/coaches.tsx`):
- a practice from the club ("{team}'s time from the club");
- making it a home game, and back;
- cancelling and putting it back;
- passing it on (trade, give, hand back, and a cancelled one);
- Add Game on your own club time.

The club's help (`lib/help-content/org.tsx`), where it says what a coach can do with given time. Include each article's
`keywords` / `searchText`, and grep for the old "From {schedule} · the club's schedule" wording.

## 8 · The owner's walk (a checkable artifact)

First a coach on a phone, then the club's calendar. Exact logins come from "Fixtures and logins": the 15U AAA coach,
then the club owner (`UATPassword2026!`). **B3:** use one of the owner's own linked family aliases if one reaches
15U AAA; create a family login only with the owner's yes. 20–50 boxes, one action per step, words traced to the render
branch. A Copy-summary button. Open it after publishing. Cover:
- practice → home game, then a new opponent, then back to a practice;
- a scored game keeps "Make it a practice again" off;
- cancel and put back, the foot counting families;
- the pass-on door per B2, and a cancelled practice passed on (C1);
- B5's sentence and its ending, on a practice with an offer;
- Add Game on own time, with and without a permit (`qa-families-fixture` has none, so check its fixture can carry it);
- the club calendar shows the game as its own row on a shared slot;
- the club removes the slot: the game is cancelled, not deleted;
- the club moves it: families are told it is a game (C2).

Then list the **first 5 entries under "Queue"** in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a delete / keep
recommendation (CLAUDE.md's artifact rule).

## 9 · Records, then the commit ask

- **The ledger:** a new `docs/projects/active/OWNER_QA_LEDGER.md` section for the walk. Never re-sort the § numbers.
- **The board line** for scheduling-end-to-end in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`. It is hand-formatted:
  replace the text, never re-stringify the file. Next step: up to 200 characters.
- **The plan's §5** (`SCHEDULING_SIMPLICITY_PASS_PLAN.md`) and the **parent plan's Stage 8 record**
  (`SCHEDULING_END_TO_END_PLAN.md`, rep home games).
- **This prompt's and the build prompt's progress boxes.**
- **The prod order:** mig 617, then C1's migration, before the promote.

Ask the owner before any commit. List the files and hunks, stage explicit paths only, and run `git show --stat HEAD`
after.

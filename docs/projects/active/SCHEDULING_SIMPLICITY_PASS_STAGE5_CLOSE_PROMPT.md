# Scheduling simplicity pass, stage 5 (Session C): the close (reviews, drawings, words, help, walk, records)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE5_CLOSE_PROMPT.md. /simplify, /review and the four review answers are DONE (see 'Where the close stands' below); start at the limited-admin fixture."**

Stage 5, "the club's own screens", is **built on dev and not committed** (2026-12-09). Its unit tests pass, and so do the
typecheck and lint. This session:
- runs `/simplify`, `/review`, `/design`, `/marketing` and `/docs`;
- publishes the owner's walk;
- writes the records and asks for the commit.

A review finding that needs code is fixed in place, small and named. Anything bigger is an owner question.

**Read first:** [SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md),
the whole file. Its rules hold here unchanged:
- Argue from the code.
- One shared working copy: stage explicit paths, and check whose lines are in a shared file before staging it.
- Ask before any commit. No commit footer naming an assistant.
- No production rows, counts and schema only. No migration in this stage.
- Times only through `formatTime()`. No dotted joins in a cell or list row.
- **Only a Permits reader reads "permit".**
- Nothing a family reads changes.
- The words pass is stage 4's: record stray words, don't sweep them.

Re-read the build prompt and this file before you publish or hand off.

## Where the close stands (2026-12-09, written when the first chat ran long)

**Done, do not redo:** `/simplify`, `/review`, and the owner's "yes to all four" on the review questions. All four are built, tested
(131 of 131 across the stage 5, permit-dates-off, scheduler-screens and 13c-b guards), typecheck, lint and spelling clean:
1. **The Overview's empty row** says "Date off" only on one of the schedule's own dates off (at that row's park, through `dateOffCovers`);
   on any other date the row simply doesn't run, it says "Nothing on this date" (`CSW.schedule.marks.nothingOn`). The page passes `v.time.datesOff`.
2. **One count, with "also on".** The club still counts a booking once (`takenOnce`); a permit's own Permits-list row now adds a second line
   "2 of them are also on {other permit}." when another permit took the same bookings (`CSW.dateOffCount.also`, `takenAlso`, `list.taken[…].also`).
3. **House league's ask card on a phone** (the Overview card, no-permit or not) says "New schedule opens on a computer." and is no door; a desk is unchanged.
4. **The "Set by hand" hint** reads "A regenerate keeps it here while the time still holds it. Unlock it to let a regenerate move it."

**Not run:** `check:layout --changed` (needs the signed-in fixture sessions; refreshing them signs every other fixture out, so ASK the owner first).

**Still to do, in this order** (the boxes at the bottom): limited-admin fixture on dev → `/design` (three drawings) → `/marketing` →
`/docs` → the walk (publish, OPEN it, ledger section) → the 5 cleanup candidates → records, fixture removed → ask before any commit.
**The walk must also cover the four answers above:** a schedule Overview date the row doesn't run ("Nothing on this date") against a real date off;
a booking two permits took ("also on" on each permit's row, one number on the Overview card); the hub's house league ask card on a phone; the
hint's new words. Say `/legal` and `/accounting` are not triggered (section 6).
**Commit note:** `lib/club-own-screens-words.ts` and `tests/unit/scheduling-simplicity-stage5.test.ts` are untracked and many staged files import
the first, so they go in the same commit. New files this review touched beyond the list below: `lib/venue-clash-words.ts`,
`app/api/admin/club-calendar/route.ts`, `app/api/admin/org/permits/route.ts`, `lib/permit-server.ts`, `lib/permit-dates-off-view.ts` (read only). Check `git diff` per shared file.

## Where it stands (2026-12-09)

**Open points P1–P6 were ruled 2026-12-09, all as recommended.**
- **P1:** house league's window is in this stage.
- **P2:** "See it a week at a time ›" shows for everyone who reads that window.
- **P3:** one mark, "Set by hand". The census found:
  - every hand move also locks the slot;
  - a regenerate keeps a slot that is locked or moved by hand;
  - Unlock clears both.
- **P4:** a club with no permit sends house league's ask to New schedule, with House league ticked.
- **P5:** New schedule on a phone is recorded, not built.
- **P6:** a limited admin sees For and Team in the first view.

These are recorded in the plan's §5 stage 5 row.

**What was built:**
- **One word home:** `lib/club-own-screens-words.ts`.
  - Placeholders until `/marketing` reads them on the built screen.
  - Older words modules delegate to it: `permit-words`, `club-schedule-words`, `league-time`, `league-time-handoff` and `club-setup-words`.
- **The club calendar:**
  - The day chip and its glyph are gone.
  - Each booking a date off took carries an amber "On a date off" line: on the Week card, the phone row and the List caption.
  - Month's flag uses the same word.
  - The booking's window says "Dec 12 is a date off on the club's permit for Diamond B." and has a "See the permit" door.
  - The Permits list flag, the permit's own notice, the Overview card and the menu count all say "on a date off".
  - The list flag and the window both read `readDatesOffTaken` from today, so they give one count.
- **The schedule page's top:**
  - **Facts row:** a `<dl>` of Place, Days, Dates, then Sent (or Sent for review, or Teams when not sent), then the Permit or Permits fact.
    - The Permit fact shows only to a Permits reader and only when the schedule has a permit.
    - Each permit is its own door.
    - On a phone each fact is a label/value row.
  - **Tiles:** Given ("N of M"), Teams short of time, Clashes, and Billed to teams (or Open for a reader without Money). They become rows on a phone.
  - **Row marks:** "Set by hand", with a hint in the slot window, and "Date off". The overview row's "who holds it" is now said in words, not dots.
  - **Clash lines:** they use the one clash sentence ("Sun, Dec 13: Field 1 is booked by 15U AAA practice, 9:30–11:00 a.m.").
  - **Small defect 1, "15 of 0", is fixed.** The server's totals gained `givenOf`, the seats plus the slots given while a booking holds them.
- **Add permit:**
  - The order is now Name, the time (Venue, then the venue's own facility word, Days, Start time, End time), First day / Last day, Cost and the budget line.
  - Then a "More — issuer, reference, who it's for, document, notes" disclosure, using the shipped `CoachFormDisclosure`.
  - It opens already open when any of its fields is filled, and its meta reads "N filled in".
  - A limited admin sees For and Team right after Name.
  - `permitPayload` is untouched. A byte-for-byte test pins the body.
- **House league's time window** (`HouseLeagueTimeWindow`, `lib/league-time.ts`):
  - The source line reads "From the club, at {place}, {dates}." followed by "See it a week at a time ›".
  - The menu and the drawer say "Use it for"; unused time says "Not used yet".
  - Each row is a sentence ("Tuesdays, 6:00–9:00 p.m., on Diamond 1 and Diamond 2").
- **A club with no permits:**
  - New schedule shows no Permits field when the club has none.
  - The house league door goes to New schedule with House league ticked.
  - The Permits page's `?for=league` callout, for older bells, points on to New schedule.
  - The setup step reads "Hold a permit? Add it, and the club's time is tracked for you."
  - The menu row stays.

**Tests:**
- Added `tests/unit/scheduling-simplicity-stage5.test.ts` (23 tests).
- Updated tests that pinned the old words or layout, each with a reason in a comment:
  - `club-scheduler-screens-guard`;
  - `club-stage13c-b-guard`;
  - `club-stage13d-time-handoff`;
  - `club-stage6c-screens-guard`;
  - `house-league-parts` (the new `clock` field);
  - `league-time`;
  - `permit-dates-off`;
  - `permit-time`;
  - `schedules-s1-group-s-guard`.
- Full suite: 22,450 of 22,459 pass. **The 3 failures were already there:**
  - `club-schedule-parts-guard` and `stripe-mode` both flag `scripts/seed-milton-followup-extras.mjs`;
  - `house-league-game-window-guard` reads the season schedule page, which this stage did not touch.

**Checks:**
- Typecheck is clean. The plain `npm run typecheck` ran out of heap, so it was run with `NODE_OPTIONS=--max-old-space-size=8192`.
- `lint:focused` reports 0 errors; its 2 warnings are in New schedule's `heldRule`, which this stage did not change.
- `verify-changed`, `check-spelling`, `check-date-correctness` and `check-dictionary-coverage` all pass.
- **Already failing before this work, and none of their findings are in lines this stage wrote:**
  - `check-dot-joins` flags committed files no one has changed;
  - `check-admin-type` flags lettering in files this stage didn't restyle; `Permits.module.css` `.noticeDay` was already committed;
  - `check-css-selectors` flags dead classes, none in this stage's stylesheets.
- `check:layout --changed` has not run: it needs signed-in fixture sessions. Ask the owner before re-running the auth setup.

**Recorded, not built (say these in the close):**
- **"Changed since sent" stays after a change is undone.**
  - Only a send clears the flag, and the Schedules list reads the raw flag.
  - The real fix needs a DB change, so it is an owner question for a later stage.
- **New schedule on a phone (P5).**
- **Stray words for stage 4:**
  - `permitLine` "Outside the club's permit…" on the tournament and house league screens;
  - Generate games' "give" verbs and `noneGivenClubHint`;
  - `openNote`;
  - BillWindow's `billNoPermitHint`;
  - the Overview card's sub (`outsideCardWords`, which still has a dotted join);
  - the house league stretch headings;
  - the setup step's "Hand out the time".
- **Help content still describes the old words.** For example `lib/help-content/house-league.tsx` near line 1361 has "Given by the club in" and "Hours add up across facilities". This goes to `/docs`, below.

### Stage 5's files (stage only these, and only your hunks; some are shared: check `git diff` per file)

**Code:**
- `lib/club-own-screens-words.ts` (new)
- `lib/permit-words.ts`
- `lib/club-schedule-words.ts`
- `lib/club-schedule-server.ts`
- `lib/club-schedule-family.ts`
- `lib/league-time.ts`
- `lib/league-time-handoff.ts`
- `lib/league-game-generator.ts` (one word)
- `lib/club-setup-words.ts`
- `components/admin/kit/club/ClubCalendarViews.tsx`
- `components/admin/kit/club/ClubCalendar.module.css`
- `components/admin/kit/club/ClubHubKit.tsx`
- `components/admin/kit/AdminKitRail.tsx`
- `components/admin/kit/club/PermitWindows.tsx`
- `components/admin/kit/club/Permits.module.css`
- `components/admin/kit/club/schedules/FairShares.tsx`
- `components/admin/kit/club/schedules/ScheduleParts.tsx`
- `components/admin/kit/club/schedules/ScheduleOverview.tsx`
- `components/admin/kit/club/schedules/ScheduleWindows.tsx`
- `components/admin/kit/club/schedules/NewScheduleWindow.tsx`
- `components/admin/kit/club/schedules/Schedules.module.css`
- `components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx`
- `app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx`
- `app/[orgSlug]/admin/schedules/page.tsx`
- `app/[orgSlug]/admin/permits/page.tsx`
- `app/[orgSlug]/admin/house-league/seasons/[seasonId]/club-schedule/[scheduleId]/page.tsx`

**Tests:** the new test file, and the nine updated tests listed above.

**Docs:**
- the build prompt (its progress boxes);
- `SCHEDULING_SIMPLICITY_PASS_PLAN.md` (the §5 stage 5 row);
- `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (the scheduling-end-to-end line only; other sessions have hunks in this file);
- this file.

## 1 · `/simplify` on stage 5's diff

Things to look at:
- Is `CLUB_SCREENS_WORDS.schedule.facts.notSent` used? Delete it if not.
- Should the `permit-words` / `club-schedule-words` wrappers that now only delegate be inlined at their callers?
- `league-time.ts` has both `partsWords` (with a dot) and `rowWords`.
- The facts row's helpers in the schedule page.

## 2 · `/review` on stage 5's whole diff (high-risk: shared club words and permit screens)

Point it at:
- **`givenOf` in `lib/club-schedule-server.ts`.** It counts a given slot that a booking holds only when `avoidBookings` is on. Check the server and family totals agree.
- **The Teams short of time tile.** Its value is the set of teams, but its door still keys on `t.short > 0`.
- **More's `defaultOpen`.** It is mount-only; the edit form mounts after the draft is seeded. Check Renew too.
- **The limited admin's `paperwork` count.** It leaves For out because For is shown in the first view.
- **The no-permit door**, for a club whose permit read fails.
- **The `?for=league` callout** for a reader who can't save.
- **The calendar's `DateOffMark`.** It shows only when `useMarked(b) && !b.state`. Check it agrees with Month's count and with the window line's `permitHref` context.

## 3 · `/design` on the built screens, at 390 px and at a desk

The build prompt names three drawings:
- the limited-admin Add permit;
- several permits on the schedule's facts;
- a booking carrying both marks.

Draw from the shipped components, as an HTML artifact, never the canvas.

**There is no limited-admin fixture on `uat-rep-club`.** For the walk, make one on dev:
- use a registrar-role member;
- add an `org_member_rep_group_scopes` row, which also sets `limited_to_levels`;
- use a host-guarded probe in `.probe/simplicity-pass/`;
- remove it after the walk. Say when it is made and when it is removed.

## 4 · `/marketing` on every sentence in `lib/club-own-screens-words.ts`, read on the built screen

## 5 · `/docs`

The club's help for permits, the calendar, schedules and house league's time, at least `lib/help-content/house-league.tsx`. **`lib/help-content/*` is shared: stage only your own hunks.**

## 6 · `/legal` and `/accounting` are not triggered

Say this in the close:
- `/legal`: no family notice changes and no policy changes.
- `/accounting`: "Billed to teams" is a label; no figure changes.

## 7 · The owner's walk (a checkable artifact)

A club admin at a computer first, then a phone. Exact logins come from the build prompt's "Fixtures and logins" (`UATPassword2026!`). 20–50 boxes, one action per step, words traced to the render branch. Add a Copy-summary button, and open the artifact after publishing.

Cover:
- **The Calendar** on Kinsmen Park's Dec 12 date off: each booking says "On a date off", there is no day chip, and the window line and its door are there.
- **The Permits list flag** says the same count as the permit's own notice.
- **"Winter dome · Sundays"** (final) and **"Winter dome 2026–27"** (in review):
  - the facts row, with no dotted join;
  - the Permit fact as each permit's own door;
  - the four tiles: Given is never "15 of 0"; Billed to teams for the owner;
  - the "Set by hand" mark and its hint;
  - a clash sentence;
  - phone rows.
- **Add permit:** the order; More, closed and then open; editing a permit with a reference opens More.
- **The same Add permit as the limited admin:** For and Team come after Name.
- **The house league window,** as the league admin: the source line, "See it a week at a time ›", "Use it for", "Not used yet".
- **`qa-families-fixture`,** the no-permit club:
  - the setup step's words;
  - New schedule with no Permits field;
  - the house league ask's door;
  - the Permits menu row is still there.

Then list the **first 5 entries under "Queue"** in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a delete or keep recommendation (CLAUDE.md's artifact rule).

## 8 · Records, then the commit ask

- **The ledger:** a new `docs/projects/active/OWNER_QA_LEDGER.md` section for the walk. Never re-sort the § numbers.
- **The board line** for scheduling-end-to-end (written 2026-12-09 for "built, close owed"). Replace its text with the close's state. The file is hand-formatted: never re-stringify it. Next step: up to 200 characters.
- **The plan's §5 stage 5 row.**
- **This prompt's and the build prompt's progress boxes** (the build prompt's last box).
- **Remove the limited-admin fixture.**

Ask the owner before any commit. List the files and hunks, stage explicit paths only, and run `git show --stat HEAD` after.

## Progress (tick as you go)

- [x] `/simplify` (2026-12-09: ten cleanups applied, typecheck + lint clean, 353 tests in the touched files pass; findings that are about correctness went to `/review`)
- [x] `/review` (2026-12-09, high-risk, 4 lenses; 4 fixes applied; 4 owner questions and 3 notes below; check:layout NOT run, signed-in sessions need the owner's OK)
  - Fixed: the calendar route sent date-off marks to readers who can't open Permits (the word "permit" reached them); Open now counts seats after slots given inside them; the By-team footnote can't read "15 of 0"; the Permits callout on a phone no longer links to a New schedule that isn't there.
  - Owner questions (ALL FOUR ANSWERED YES 2026-12-09 and built, see "Where the close stands"): (1) an empty row on the schedule Overview says "Date off" (ruled replacement for "No time held") but also appears for a row that simply doesn't run that date; (2) a booking two permits both take shows once on the Overview and once on each permit's own list line (documented design); (3) house league's ask card for a no-permit club on a PHONE lands on the Schedules list with no New schedule (P5); (4) the Overview's "Unlock" hint says a hand-set slot "stays put when you regenerate", the rule is "while the new time still holds it".
  - Notes: shared disclosure remounts children on toggle (pre-existing); a dead `|| draft.permitIds.length > 0` clause in New schedule; the untracked words module must be committed with the files that import it.
- [x] Limited-admin fixture: NOT made (2026-12-09, owner ruled): the state cannot exist (the database refuses an owner or admin limited to levels; only an owner or admin can add a permit). Branch kept, no drawing or walk step
- [x] `/design` (2026-12-09): two drawings from the built screens (several permits on the facts; a booking with both marks, composed from the two shipped lines) at 390 and a desk, no code change from it: https://claude.ai/artifact/YRyPSn41fmzQnFc4yaxmJ4
- [x] `/marketing` (2026-12-09): 48 sentences, one changed (the tick hint); the setup step alternative is owner call 2
- [x] `/docs` (2026-12-09): `org.tsx` and `house-league.tsx` only (every hunk mine); `coaches.tsx` is another session's
- [x] The walk published, opened, and its ledger section written (2026-12-09, §651, 45 boxes: https://claude.ai/artifact/WXWKYT6117Sd1mvzFAQiS5). The close also found and fixed a defect: a booking's window opened outside the marks' context and never said its date-off line
- [x] Artifact cleanup offer (5) made in the hand-over reply
- [x] Records: board line, plan row, progress boxes. The walk's second Kinsmen permit was removed from dev 2026-12-09 (`.probe/simplicity-pass/unseed-also.sql`; its block and date off went with it, none left)
- [x] Committed `c9a6f671d` (2026-12-09); the owner's walk §651 passed 45 of 45 the same day, owner calls 1 and 2 "As built"

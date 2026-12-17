# Scheduling simplicity pass, Session A: the close (design, words, help, walk, records)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_SESSION_A_CLOSE_PROMPT.md"**

Session A ("Picking a place", stages 1 and 2) is **built and reviewed, not committed**. This session finishes it:
`/design`, `/marketing`, `/docs`, the owner's walk, the records, and the commit ask. It builds no new behaviour. A
finding that needs code is fixed in place, small and named; anything bigger is an owner question.

**Read first:** [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md), the sections
"What every session here keeps to", "Session A" and "Fixtures and logins". Its rules hold here unchanged: argue from
the code, one shared working copy, ask before any commit, no commit footer naming an assistant, no production rows,
times only through `formatTime()`, the sport's own word for a field, and **only a Permits reader reads "permit"**.
Re-read it and this file before you publish or hand off.

## Where it stands (2026-12-07)

- **Built:**
  - The club's switch (`organizations.is_club_time_open`, mig 613, on by default). Applied to dev; **prod pending** in
    `MANUAL_PROD_STEPS.json`, and it must run before the promote.
  - One answer to "whose time is it" (`lib/club-time.ts`, `lib/club-time-server.ts`), one words module
    (`lib/club-time-words.ts`) and the shared second line (`components/venue/ClubTimeLine.tsx`).
  - The coach practice/game form, the coach tryout day, the house-league game and practice windows, and the tournament
    game window (live, ruling 10).
  - The club event's "who's there" lines (A1). The Organization › Settings card. The one-time pointer on a club's first
    permit. The calendar's "Not 15U AAA's time" mark.
- **Rulings A1–A4 (owner 2026-12-07, all as recommended):**
  - A1: the event form reads who's there.
  - A2: house league is refused in its own words.
  - A3: the refusal offers the team's own time nearest the typed start.
  - A4: the owner and admins are never refused.
- **`/simplify` and `/review` are done** (2026-12-07). The review fixed 12 findings:
  - the offer now writes the time boxes;
  - an edit that stands is never asked;
  - restoring a cancelled booking is asked;
  - replies trimmed to what the line says;
  - a day off on one permit no longer hides another;
  - back-to-back slots join;
  - past and cancelled series dates are skipped;
  - house league's `club_time` opens open times;
  - the switch is on the owner's Audit log;
  - the tournament check is steady;
  - a failed seat read is quiet;
  - all-day events on a clock-change day are right.

  Tests: `tests/unit/club-time.test.ts` 37/37 plus the touched guards. Typecheck, lint and spelling are clean.
- **Two owner calls left open by the review.** Ask them in this session, flexible option recommended:
  1. **Two wordings side by side.** While editing, a booking reads the new club's-time words. Once saved, the read
     windows and the calendar still use the old permit wording (Stage 10a's `permitCalendarLine`, `booking.permit`). The
     fold changes one behaviour: an ended permit reads "the permit ended Sep 30" today and the new answer says nothing
     there. Ask: fold now (in this close), or as its own piece with stage 4's sweep.
  2. **Who the one-time pointer is spent on.** If the club's first permit is added by someone who can open Permits but
     isn't the owner or an admin, they see the pointer without its Settings door, and it is never shown again. Ask: keep
     it, or spend it only on the owner or an admin (`firstPermitPointer`).
- **Known and left alone** (record, don't build):
  - a booking crossing midnight is checked on its start day only;
  - the house-league "Ask the club for this time" door doesn't know the league asked earlier that week;
  - "who's there" shows every field's bookings to anyone who opens Events (that is A1 as ruled).

## 1. `/design`, at 390px and on a desk

Restart the dev server first: new files were added. Stop it, clear `.next` with Git Bash `rm -rf .next`, then run
`npm run dev`. Check that `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200 and that
the log shows no `EACCES`. Then run `/design` on each built surface, with the switch **off** (to see the red line) and
**on**:

- the coach's Add practice and Edit practice, a weekly run, and the tryout day card;
- the house-league game window and practice window, including the told line's two doors;
- the tournament game window (the live line while editing);
- the club event window ("Fields for this event" and the who's-there lines);
- Organization › Settings (the card's switch row);
- Permits › Add permit (the one-time pointer);
- the club calendar (the mark on a card, a phone row, the list caption and the read window's "See the permit").

The things to look at:

- On a phone, the red refusal and its "Use 9:30–11:00 a.m." button sit **above the sticky foot**.
- One lime button per window.
- No dotted joins in a cell or row.

`npm run check:layout -- --changed` widens to every screen, because the calendar stylesheet is shared. It last failed
before any screen on three expired public tournament fixtures. Repairing them (`node
scripts/refresh-layout-public-fixtures.mjs`, dev only) is fine. A full sweep does not run on the dev server, so scope
it to the touched routes, or say it was skipped.

## 2. `/marketing`, on every new sentence as built

The words module is the one home (`CLUB_TIME_WORDS`, `clubTimeLine`, `clubTimeSeriesLine`, `clubTimeRefusalWords`,
`clubTimeDateMark` in `lib/club-time-words.ts`). Read each sentence on its screen, not in the file:

- the states, for a team and for a division, in Field, Diamond and Court:
  - outside the hours ("The club doesn't have …");
  - a date off;
  - told ("The club hasn't given …");
  - refused ("… can only use … at times the club has given it. This isn't one of them.");
- the weekly-run versions and the date marks;
- the setting's title, label, hint, saved and failed lines;
- the pointer ("Permit added. …") and its door ("Change this in Settings ›");
- "See the permit", "Not 15U AAA's time", "See U10's open times there", "Ask the club for this time";
- the event window's "Fields for this event" and its who's-there lines;
- the two Audit log sentences in `lib/member-audit.ts` (`club_time_open_on` / `club_time_open_off`).

A changed word changes in the module and in the guard tests that pin it, in the same unit of work. Run `npm run
check:spelling`.

## 3. `/docs`, the help that now says something false

The review found these. Open each one, because line numbers drift:

- `lib/help-content/coaches.tsx` around 3495 and 3838. The old grey "Outside the club's permit…" line. **A coach must
  never read "permit"** (ask 3).
- `lib/help-content/house-league.tsx` around 987, 1130–1132, 1179–1181 and 1408:
  - the old "X is on the club's Winter permit…" refusals, now "outside {division}'s … time" or the club's-time line;
  - the whole-venue rule, now free where the club has no time, told where it didn't give it, and refused only with the
    switch off or on house league's own time.
- `lib/help-content/org.tsx`:
  - around 1090, 1245 and 1307: the club-side permit lines;
  - around 3234: the term "Field time from your permit", now "Fields for this event", and its opening sentence.
- `lib/help-content/tournaments.tsx` around 1648 and 1654.
- **New help:**
  - Organization settings: the switch, what on and off mean, and that the owner and admins are never refused.
  - The calendar's mark.
  - The coach's red line and its "Use …" offer.

Update the help's `keywords` and `searchText` too. `/legal` is **not** triggered: no sentence a family reads changed.
Confirm that, and say so.

## 4. The owner's walk

The walk is a checkable Claude Artifact. Run `guide` (topic pages) before the first publish.

- It has a **Copy-summary button**, 20 to 50 boxes, one action each, and exact logins (password `UATPassword2026!`).
- Its words are traced to the branch that renders them. Open the render code for each expected sentence.
- The switch is walked **off, then on**, from three seats plus a phone:
  - the coach of 15U AAA (`uat-club-coach-15aaa@uat-rep-club.local`);
  - the league admin (`uat-club-league-admin@uat-rep-club.local`);
  - the club owner (`uat-club-owner@uat-rep-club.local`);
  - a 390px phone pass of the coach's red line and its offer.

Cover these:

- the told line;
- the red refusal with Save greyed, then "Use …" setting the time boxes;
- an unmoved edit of an old booking saving freely;
- the owner never refused;
- outside the hours never refused;
- the calendar mark, and the owner's "See the permit" against the coach's none;
- the Settings card and its Audit log line;
- the pointer on a first permit, for which `qa-families-fixture` has no permits;
- the event window's who's-there;
- the tournament game's live line.

Lakeshore Dome holds a Sunday permit on Fields 1 to 6. Kinsmen Park holds a Saturday permit with Dec 12, 2026 off.
**Check the fixture has the given slots the walk needs** (a final club schedule giving 15U AAA a Sunday stretch) before
writing a box that depends on it. Reseeding signs everyone out, so that is the owner's call.

Publish the walk, open it (`Start-Process` the link), and in the same reply list the **first 5 entries under "Queue"**
in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`. Give each one its link, a delete or keep recommendation, and a
one-line reason, checked per CLAUDE.md's cleanup rules.

## 5. Records, in the same unit of work

- **`docs/projects/active/OWNER_QA_LEDGER.md`:** the walk's section, at the next free §. Never sort the § numbers.
- **The board line `scheduling-end-to-end`** in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`:
  - replace its text: next step up to 200 characters, the other notes up to 400;
  - the file is hand-formatted, so edit the line and never re-stringify it.
- **`docs/projects/archive/SCHEDULING_END_TO_END_PLAN.md` §5:** what was built, the commit, the date, mig 613 (prod
  pending), and rulings A1–A4.
- **The build prompt's Progress list:** tick "Close" when done.

## 6. The commit: ask first

Ask the owner before committing.

- Check `git rev-parse --abbrev-ref HEAD` is `dev`.
- Stage **explicit paths only**.
- Other sessions' lines may sit in the same files. Check each file with `git diff -- <file>` and partial-stage when they
  do:
  - `DATA_DICTIONARY.md`, `MANUAL_PROD_STEPS.json`;
  - `PermitWindows.tsx`, the permits page, `SettingsKit.tsx`;
  - `club-calendar-view.ts`, `ClubCalendarViews.tsx`;
  - the tournament schedule page;
  - `lib/member-audit.ts`, the audit route;
  - the league `GameWindow.tsx`;
  - the board JSON, the ledger, the plans.
- `components/admin/kit/club/events/ListingBlock.tsx` is **not** this session's.
- The two coach event routes were normalised to LF line endings 2026-12-07, so their diff is this session's 60 lines
  only. If either shows a whole-file diff again, normalise again before staging.
- After the commit, run `git show --stat HEAD` and confirm only this session's files landed.
- Name what changes in the commit message. No assistant footer.

**Session B (rep home games) does not start here.** It waits for the owner's walk of A, in a fresh chat.

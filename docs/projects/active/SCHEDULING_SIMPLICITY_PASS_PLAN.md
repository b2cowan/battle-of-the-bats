# Scheduling simplicity pass — plan

**Drawn 2026-12-07; all 14 asks ruled the same day, as recommended (owner: "i agree with your recommendations here").
**Go 2026-12-07 for stages 1 to 3** (owner: "commit, then give me the build prompt"), in two sessions: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md).
Stages 1 to 3 are built. Stage 5 has a go (2026-12-09); stages 4, 6 and 7 have no go.** Agreeing a drawing is not a go to build.
The hub (model, five-minute demo script, the walk, the end state drawn, the matrix, the words, the ladder, the asks):
[SCHEDULING_SIMPLICITY_PASS_HUB.html](SCHEDULING_SIMPLICITY_PASS_HUB.html), artifact https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT. PM brief:
[SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md). The session's prompt:
[SCHEDULING_SIMPLICITY_PASS_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_PROMPT.md). Parent plan:
[SCHEDULING_END_TO_END_PLAN.md](SCHEDULING_END_TO_END_PLAN.md) (§5, Stage 8 holds the rep home games rulings this pass
would change). Status lives on the board (`scheduling-end-to-end`).

## 0. Why this exists

The owner asked for one pass over every place someone books, changes, trades or removes a game, a practice or an event,
with one test: the whole scheduling story demos in five minutes and nothing on screen needs explaining. He named the
split that matters: a **permit** (the club booking time at a place) apart from **what is booked on it**, tied together
only where the tie helps (who else is there; whether the club holds the place).

## 1. The owner's words (2026-12-07)

Simplicity and ease of use are paramount. Bookings "need to feel isolated from the permits but have the ability to tie
to them in the ways that make sense". Booking, adjusting, trading and removing should work the same way across the app.
"Being able to demo this in five minutes is one of our best wow factors", with nobody asking "why is that there? what
does that mean? how do these things relate?"

## 2. The model

Confirmed with one correction: three steps, not two layers.

1. **A permit is time the club holds at a place.** Only the owner, admins and the money people open it.
2. **The club gives that time to a team or to house league.** The missing middle step. It is the club's act, and the
   only place "give", "hand back" and "trade" belong.
3. **A booking is something happening at a place, and anyone books on their own schedule without a permit.** One booking
   kind breaks this today: a club event (§3, finding 7).
4. **When someone picks a place and time, the product tells them at most two things, the same way everywhere: who is
   already there, and whether it is their time.** "Held / not held / outside the hours" is the club's question. The
   person booking gets one plain answer and never the word "permit". A club with no permit for that field sees only the
   first line.
5. **A family sees bookings and nothing else.** Already true: no permit, slot or given-time word reaches a family.

## 3. What the census and the walk found

Read from the code by helpers, key claims opened and checked; walked on dev 2026-12-07 at 1440 and 390 px on
`uat-rep-club` (permits), `qa-families-fixture` (no permits, club admin only) and `milton-bats` (computer only). Ordered by
harm to the demo.

**Not reached on the walk** (the hub's walk tab lists these at its foot): a family's pages (the fixture family's and the
Milton parent's sign-ins both timed out); `uat-rep-only`, the first no-permit fixture (its owner and its coach both stop at
the "We've published our Terms" screen, and ticking it is a save); a league admin's refusal (it comes on Create game, which
saves); a coach's Trade and Give windows; a tryout day with a venue picked; a no-permit club's coach. Each of those is
answered from the code. The walk saved nothing.

1. **"The club's place" has two meanings and two outcomes.** A league admin (on a club-scheduler plan) is **refused**
   across the whole venue, any field, any hour, on every date a permit there runs (`lib/permit-time.ts`
   `permitHoldingPlace`; `lib/league-game-place.ts` `placeGame`). A rep coach, as ruled 2026-12-07, is **told**, on the
   permitted field inside the permit's hours, with a club switch. Owners and admins are never checked.
2. **"Permit" reaches people who are not the club.** The quiet line "Outside the club's permit for …" (`lib/permit-words.ts`)
   shows to a coach adding a game or a tryout day and to calendar readers; a league admin's refusal names the permit and
   offers "See the permit" (`lib/league-schedule-words.ts`).
3. **A practice on club time would carry five doors** once the rep home games rulings are built on top of the shipped
   Trade, Give and Hand back. Three of the five mean "this time goes to someone else".
4. **One act, several words.** Undo a cancel: Restore (coach), Reinstate (tournament), Put it back (event), Put it back on
   (house league). The club hands out / gives / "held by". "Call off" is ruled but appears nowhere in the product.
5. **The demo cannot run on one club.** The prompt named Kestrel Bay; it is the invented club the on-sale pictures are shot
   from and holds no permit (`scripts/on-sale-pictures.kestrel.config.mjs`). Milton has the permit world and no family
   who can sign in (its parent sign-in timed out on the walk), and its youngest division has no teams.
6. **The coach's rows name the club's schedule** ("From Winter dome · Sundays · the club's schedule", `lib/club-schedule-words.ts`).
7. **A club event is tied hardest to a permit.** Its own day, time and place are checked against nothing
   (`app/api/admin/events` imports neither the clash nor the permit lookup); it counts only when time is ticked in a list
   titled "Field time from your permit" (`lib/club-event-field-time.ts`). The list shows where a permit or a schedule covers
   the venue that day, so a club with no permit that built a schedule from typed time reads the title too.
8. **Families are told, and the window sometimes says so.** Hand back and Take it back tell families and say nothing
   (their words were ruled 2026-11-27, before the notice existed). House league games and practices leave by two doors.
9. **"Outside the permit" is one label for two things:** a booking on a permit's date off (someone must move it) and an
   hour the club does not hold (may be fine). The calendar's chip sits on the whole day.
10. **The club's own nouns double up:** slot (three meanings), held (four), Use / Used / Booked. "Give" is the club giving time
    to house league and also the league admin giving it on to a division ("Give it to", in the House league's time window).
11. **A club with no permits meets them in five places:** the menu row (seen), the setup step (`lib/club-setup-words.ts`),
    the New schedule form's Permits field, set to "No permit: type the time below" over a hint about the permit (seen), the
    house league card ("House league's time comes from a permit", untrue; `lib/league-time-handoff.ts`), and the event
    list's title once such a club has built a schedule from typed time. Its Calendar and Add an event carry no permit word
    (seen).
12. **Add permit asks for the paperwork first.** Issuer, Reference and For precede the place and the time; two fields are
    named From. (A helper reported that "For" drives nothing. Checked: it changes nothing about scheduling, and it does
    decide who may edit a permit when an admin is limited to some team groups, `lib/permit-group-scope.ts`.)
13. **The clash line is already one check and one sentence** (`lib/venue-clash.ts`, `lib/venue-clash-words.ts`), with three
    gaps: a club event is not in it; a tournament game learns of a clash only after the save; a refusal inside one schedule
    is worded three ways.

Also seen on the walk: the in-review club schedule's tile reads "Handed out 15 of 0" (a wrong total, to fix where the
page is next touched); one final schedule wears the badge "Changed since sent" beside a notice reading "nothing waits to
be sent"; the permit counts 3 bookings on a date off where the schedule says "5 slots still on it"; on a phone, Schedules
has no New schedule. The walk helper also reported that a coach's Add Practice shows no clash line: checked and not so
(`components/coaches/ScheduleEventForm.tsx` runs the one check for every kind but an away tournament; the capture had no
field picked).

## 4. The end state

Drawn in the hub, before (capture) and after (drawn), computer and phone.

- **Tab 4 · One line where you pick a place.** The same two lines under the place in all five booking forms (coach
  game/practice, tryout day, house league game, club event, tournament game), before the save: who is already there
  (shipped words), then whose time it is. No "permit" for anyone who cannot open Permits.
- **Tab 5 · A team's club time.** A practice carries three doors where the ruling drew five: "Make it a home game",
  "Cancel this practice" (it asks first with the shipped Cancel question; a cancelled practice shows "Put it back" and can
  still be passed on), and "Trade, give or hand back" (one door, then one tap on a row; nothing lime). A game keeps the
  ruling's three, "Make it a practice again" included. The strip reads "15U AAA's time from the club"; the list row reads
  "From the club".
- **Tab 6 · The club's own screens.** "On a date off" on each booking, the day chip gone; the schedule page's facts in a
  row and its four tiles renamed (Given, Teams short of time, Clashes, Billed to teams); Add permit in the order it is said, the
  paperwork behind More; one switch in Organization › Settings for coaches and house league, pointed to once when the first permit is
  saved; the league admin's "House league's time" window, where only the club "gives" and house league's time is "used for" a
  division; a no-permit club cleared of permit words where it books.
- **Tab 7 · The matrix.** Ten booking kinds by nine verbs, each cell today and after.
- **Tab 8 · The words.** One word per idea, and every new sentence listed for the words pass.

## 5. Stages

All 14 asks are ruled (§6). **Stages 1 to 3 have a go (2026-12-07; owner: "commit, then give me the build prompt"),
built as two sessions with the owner's walk between: Session A = stages 1 and 2 (what you are told when you pick a
place), Session B = stage 3 (a team's club time).** Build prompt: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md). Stage 5 = Session C, go 2026-12-09: [SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md). Stage 4a to 4c = go 2026-12-10: [SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md). Stages 4d, 6 and 7 have no go.

| Stage | Covers | Asks | State |
|---|---|---|---|
| 1 · One line where you pick a place | The two lines, same words, all five forms, before the save. A club event's own time joins the clash check; a tournament asks before the save; the event list retitled. | 3, 4 | Go 2026-12-07, Session A. |
| 2 · One rule, one switch | The club's time = the field and hours a permit holds, for a coach and a league admin alike. Told by default; the club's switch refuses. House league's own blocks still cannot be added on club time. | 2 | Go 2026-12-07, Session A. Changes ruling 10, the 2026-11-30 whole-venue ruling and rep ask 9. |
| 3 · A team's club time | The rep home games build, with three doors and "From the club". | 6, 10 | Go 2026-12-07, Session B. Changes how rep asks 11 and 12 are shown. **Built and closed on dev 2026-12-08** (with C1, a cancelled practice passed on, and C2, families told a game as a game; migrations 617 and 619, dev only). Walk §646 closed 2026-12-09 on the owner's word (walks B to D not run); six calls ruled, call 1 changed (a phone pins nothing on club time). |
| 4 · One word per act, and who is told | Put it back everywhere; a way back for a house league practice; practices leave with the games; every window's foot says who is told. | 7, 8 | **Drawn 2026-12-10 and all ten calls ruled as recommended** ([drawing](SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html)). Split into **4a words, 4b who is told (coach side), 4c house league practice Put it back** (go given; [build prompt](SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md)) and **4d practices through the one door (no go; own drawing)**. **4a to 4c built on dev 2026-12-10** (no migration): /legal and /marketing read every sentence before it went in (/legal changed the money-back sentence to "If the club accepts the practices back, connected families are notified then that those practices are off.", which promises no acceptance and names no count; /marketing changed five strings; both reads' points not taken are owner calls on the walk). Walk [§657](SCHEDULING_SIMPLICITY_PASS_STAGE4_WALK.html) **passed 40 of 40 on 2026-12-11; owner calls 1 to 3 ruled "As built", call 3 then reversed and call 4 ruled by §6b; nothing to fix in the stage as walked**; **the stage was simplified, reviewed (no Critical or High finding), helped, layout-swept (no new findings) and design-read, then committed ahead of the walk on the owner's yes**. Found in the code: a tournament delete queues no follower notice, so its window draws no sentence (as drawn); deleting a game cancelled inside the alert's quiet window also drops that queued cancellation alert (recorded); the test titled "families are sent nothing" passed through a gap in its pattern (fixed: it now asserts families are told); a coach's own repeating-series save notifies families even when only the notes changed (owner call 3 on the walk, ruled "as built" 2026-12-11, then reversed the same day by §6b). Recorded, not built: the house league cancel modal is the older modal, not the kit's (drift); the stray words still in `permitLine`, Generate games' "give" verbs, `noneGivenClubHint`, `openNote`, `billNoPermitHint`, the row detail "days · clock · place" (`partsWords`), the Rain delay row's "Cancel game"; the generator foot "The rest stays not given."; a single-date coach save tells families on every save (owner call 4, ruled the same day by §6b: families are told only for real changes, with a tick to tell or not; Cancel wears danger colour in the coach's question, not the tournament window). **§6b (families told only for real changes, one tick) built on dev 2026-12-11, no migration; walk [§660](SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html) owed** (see §6b). |
| 5 · The club's own screens | Date off; the schedule page's top; the Add permit form; a no-permit club. | 9, 11, 12 | **Built on dev 2026-12-09 (Session C), reviewed, drawn, worded and helped; walk §651 PASSED 45 of 45 on 2026-12-09 (owner calls 1 and 2 both "As built"); committed `c9a6f671d`** ([build prompt](SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md), [close prompt](SCHEDULING_SIMPLICITY_PASS_STAGE5_CLOSE_PROMPT.md), [close drawings](SCHEDULING_SIMPLICITY_PASS_STAGE5_CLOSE_DRAWINGS.html), [walk](SCHEDULING_SIMPLICITY_PASS_STAGE5_WALK.html)). Open points ruled 2026-12-09, all as recommended: P1 house league's window IN; P2 "See it a week at a time ›" for everyone who reads the window; P3 one mark, "Set by hand" (census: every hand move locks, a rebuild keeps both, Unlock clears both); P4 the no-permit door is New schedule with House league ticked; P5 New schedule on a phone recorded, not built; **P6 a limited admin sees For and Team in the first view: ruled on a state that cannot exist** (the database refuses an owner or admin limited to some levels, and only an owner or admin can add a permit); the small branch stays, no drawing or walk (owner 2026-12-09). No migration. The close found and fixed one defect the tests could not see: a booking's window never said its date-off sentence or showed "See the permit", because it opened outside the marks' context. Recorded, not built: "Changed since sent" stays after a change is undone (the flag is cleared only by a send; the fix needs a DB change); the schedule page draws no four figures on a phone (never did); stray words for stage 4 (the close prompt's list, plus "Not given yet" still said by the own-time form in `lib/league-own-time.ts`, dotted joins in the schedule Overview's "Different on a date" rows and the league window's stretch headings, and the phone Calendar's long dotted captions). |
| 6 · The five-minute demo | A demo club that runs all six beats, a family login, the run sheet rewritten. | 13 | Ruled: Kestrel Bay, seeded. No go. Scripted, timed on paper only. |
| 7 · Events book like everything else | The tick list goes; saving an event on open club time takes it. | 5 | Ruled in direction. No go. One form drawn; owes its own drawing session. Changes Board Ready stage 5 part 2. |

**Against the rep home games build** (drawn and ruled 2026-12-07, not built): stage 1 goes before it or is its first
step (it rewrites the line that build would add a sentence to); stage 2 is folded into it (one check and one switch,
built once for coaches and league admins); stage 3 **is** that build with this pass's changes. **Ruled order (ask 14):** 1,
then 2 and 3 together, then 4, 5, 6, and 7 on its own go. **Regrouped with the go, 2026-12-07 (owner):** the same order,
cut as stages 1 and 2 together, then stage 3. Stage 1 alone would leave a league admin reading "permit" and refused
across a park while a coach reads the new sentence: the league admin's sentence cannot change until stage 2's rule does.
Stages 1 and 2 are one idea (what you are told when you pick a place); stage 3 is another (what a coach can do with
time the club gave).

### 5.1 With the rest of the parent plan's Stage 8

The owner asked (2026-12-07) whether this pass includes Stage 8's planned work or runs beside it. As ruled in ask 14:

- **Rep home games has no build of its own.** It is stages 2 and 3 here, after stage 1. Its 17 rulings stand except where
  asks 2, 3, 6, 9 and 10 change them (§6, last column). One build prompt, written from both plans: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md) (Session B is this item).
- **A Schedules permission** (parent ruling 16) stays its own item: its own drawing and asks, not part of this ladder.
- **The five walk questions** (weather closure, a coach with two teams, swapping two games, adjusting one handed-out
  practice, the house league coach copied at publish) stay unasked in the parent plan.
- **A game length per division** and **the rep families notice** are built; this pass changes neither.

One board project holds all of it: `scheduling-end-to-end`.

## 6. Asks (all ruled 2026-12-07, as recommended)

**Ruled 2026-12-07 (owner): "i agree with your recommendations here."** Every ask stands at the option in the Recommended
column, the second choice inside asks 2, 6 and 9 included (the switch starts as told; the word is "Cancel this practice",
not "Call off"; the mark "Home game on club time" is dropped and the other reads "Not 15U AAA's time"). Ask 14 ruled the
order; **the go for stages 1 to 3 came later the same day, regrouped as two sessions (§5).** Where the last column names an earlier ruling, that ruling is changed as
the ask says, and the parent plan carries the pointer (its §2.1a).

| # | Ask | Ruled (as recommended) | Changes |
|---|---|---|---|
| 1 | The model | Three steps | — |
| 2 | One rule for booking on the club's time (two choices: the rule; what the switch starts as) | One rule; starts as told | Ruling 10; the 2026-11-30 whole-venue ruling; rep ask 9 |
| 3 | Who reads "permit" | Only people who can open Permits; a plain sentence for everyone else | The quiet line rep ask 17 kept |
| 4 | The same two lines in every form, before the save | Close all three gaps | — |
| 5 | A club event books like everything else | In two steps (stage 1, then stage 7) | Board Ready stage 5 part 2 |
| 6 | The doors on a practice the club gave (two choices: how many; the word) | Three; "Cancel this practice" | How rep asks 11 and 12 are shown; where Trade and Give sit; the ruled "Call off" |
| 7 | One word per act | Adopt tab 8's list, subject to the words pass | — |
| 8 | Every window says who is told | A foot sentence wherever families are told | The 2026-11-27 wording ruling on Hand back / Take it back |
| 9 | The club's marks on its calendar (two choices: a booking on a date off; the two marks ruled 2026-12-07) | Words on each booking, no day chip; drop one mark and reword the other | Two calendar marks from the rep home games drawing |
| 10 | Where a practice came from, on the coach's rows | "From the club", for practices and club events alike | — |
| 11 | A club with no permits | Keep the two doors, clear the other three places | — |
| 12 | The Add permit form | As drawn; no field removed; Cost and Budget line stay in view | — |
| 13 | Which club the demo runs on | Kestrel Bay, seeded | — |
| 14 | Order, and build or not (two choices: the order; a go) | Order as recommended. **Go given 2026-12-07 for stages 1 to 3**, cut as Session A (stages 1 and 2) and Session B (stage 3) | — |

## 6a. Ruled after Session A: hours the club doesn't hold say nothing (owner, 2026-12-08)

The owner asked for it ("it should behave the same way a club venue with no permit [does]"), agreed to the proposal and
said go the same day.

- **No warning for hours a permit doesn't hold** (another weekday, an earlier or later time), on coach, house league,
  tournament and club screens. They read like a field with no permit. A permit dated April to September for one hour on
  Sundays had warned at every other day and time on that field, all season.
- **No "the permit ended" line**, anywhere. It repeated on every later booking at that venue.
- **A field no permit names says nothing**, even on a date another field's permit has off.
- **A date off is still said, but only for hours the club would otherwise have had** (owner, same day: "yes limit it").
  One definition for every screen (`dateOffSaid`, `lib/permit-time.ts`): the booking overlaps hours the permit with the
  day off would have held on that field. A 7:00 p.m. booking on a date off of a mornings-only permit says nothing.
- **The switch's turned-off sentence** reads "On permitted time, coaches and house league can book only what you've given
  them. Everywhere else books as usual."

**Changes:** rep ask 17 (the quiet "outside the hours" line); 9d2a·H of 2026-10-27 ("the permit ended"); the grey
"outside the hours" line drawn on the hub's tab 4. Any later stage or build prompt that expects either line is wrong on
that point. The "not given" warning and refusal inside the club's hours are unchanged.

## 6b. Ruled after the Stage 4 walk: families are told only for real changes, and the coach chooses (owner, 2026-12-11)

Asked for in the owner's words: "I don't want emails going to parents when a coach changes things like attendance or notes,
only for real changes to events like dates, times, cancellations, etc.", then "I also want the event changer to have the
option (if I cancel a game I can cancel and notify or cancel and not notify)". Both agreed as recommended and ordered
recorded, then drawn (2026-12-11). **Walk §657 call 3 ("as built") is reversed by the first ruling; call 4 is ruled by it.**

1. **The rule.** Connected families are told when a cancel, a put-back, a date, a start or end time, a place or the club's
   time changes. Never for notes, uniform, tags, arrival time, opponent, attendance or a score. Decided by comparing the
   saved event before and after the save, never by what the form sent; a save that moves nothing is silent. One practice
   or game and a series follow the same rule. (Found in the code 2026-12-11: the single save compared the form's date text
   with the stored text and read a re-sent date as a move; a series save told families whenever the form carried a time or
   place, which it always does; an end-time-only change told nobody.)
2. **The choice.** When a save contains a real change, the window's foot shows one tick, "Tell connected families (n)",
   ticked by default; unticked, the save goes through without sending anything and the foot's sentence says so. When a
   save contains no real change there is no tick and the foot says nothing is sent. One tick, not two sets of buttons.
   Coach windows only: cancel, put back, the pencil and series saves. Not the house league (its reminder already lets the
   admin choose when), not tournaments (followers), not Hand back or Take back (they tell the club).
3. **Cancel's colour.** Cancel wears the danger colour in the coach's question, as it does in the house league's; the
   tournament window stays as it is (undone from the toast).

**Drawn 2026-12-11:** [drawing](SCHEDULING_SIMPLICITY_PASS_STAGE4B_TELL_FAMILIES_DRAWINGS.html) (real screenshots of the shipped coach windows at 1440 and 390, tick added in the browser; eight calls on its last tab; round 1, awaiting the owner). Found while drawing: Cancel acts on one date and has no scope list; an own practice's Cancel sentence has no count; the shipped tick is 44 px tall and the drawing set it 32. **Eight calls on the drawing ruled 2026-12-11, all as recommended (option A):** (1) one tick, "Tell connected families (n)", on by default; the button keeps its name; (2) the tick does not remember: on every time a window opens; (3) the consequence sentence stays and reads "No one is notified." when unticked; (4) a save with no real change shows "No one is notified." and no tick (reverses the stage 4 line that a window speaks only when someone is told); (5) an own practice's Cancel sentence reads like the club-given one, with the count; (6) Cancel is red on both own and club-given practices; (7) a silently saved change cannot be told later in this version; (8) the tick looks as Hand back's does, olive-lime when ticked. **Go to build given 2026-12-11** ([build prompt](SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md)). **Built 2026-12-11, no migration, committed 9e5ecf0b4; walk [§660](SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html) passed 31 of 31 on 2026-12-12, owner calls 1 to 4 ruled as built.** One "real change" rule (`lib/coach-event-real-change.ts`) shared by the events save and the form, on the event before and after the save; a single date and a series notify only on a real change, and only when the request does not say `notifyFamilies: false` (absent = on); a series is one message, only when a date's time or place really moved; the new-opponent notice is gone. The four owed items were done in order: /legal before the words (no law requires the notice, no policy over-promises; one MUST applied: a practice made a home game while a trade, give or hand-back waits says "No family is notified.", because that request's ending still tells the other team or the club; built words re-read, clear; `docs/agents/legal/REP_FAMILIES_TOLD_ONLY_REAL_CHANGES_REVIEW.md`); the silent-path check (the family notice is the only sender on these saves, so unticked tells no one; the club is not told of a coach's cancel); then the build; then the walk fixtures (`scripts/seed-tell-families-walk-fixture.mjs`). Four owner calls are on the walk: adding a game on the club's time still tells families; "the club's time" read as a kind change; place includes the field and address; the family settings line. **Closed by call 7:** whether a change saved silently can be told later; it is not. (Was: open for the drawing) whether a change saved silently can be told later (the house league's "Tell the families"
reminder is the pattern); the first version leaves it out unless the owner would miss it.

## 7. The five-minute demo (the acceptance test)

Six beats, one sentence each; if the presenter must say more to explain a screen, the screen has failed.

| Time | Seat | Beat | Blocked today by |
|---|---|---|---|
| 0:00–0:50 | Club admin | The club holds time: add the permit | The form's order and labels (stage 5) |
| 0:50–2:00 | Club admin | The club gives it to its teams: New schedule, three drafts, Finalize and send | Tile and header words (stage 5) |
| 2:00–2:30 | Club admin | House league gets its share, on the same Schedules page a team does | The card's sentence; slot / game slot / open time; "Give it to" said twice (stage 5) |
| 2:30–3:20 | Coach, phone | A practice becomes a home game | Not built (stage 3); "permit" on the coach's form (stage 1) |
| 3:20–4:20 | Club admin | Generate games, publish | A league admin in this seat is refused where the coach in beat 4 was told (stage 2); a division with no teams (stage 6) |
| 4:20–5:00 | Parent, phone | A family sees its week | No family login in the demo world (stage 6) |

**Not run against a stopwatch.** The walk does not save on the shared dev data; the times are counted from taps and
fields and leave out the swap between seats. Three seats, signed in beforehand: the club's admin at a computer, a coach's
phone, a parent's phone. Beat 2 is the one most likely to run long. The timed run is part of stage 6.

## 8. Reviews before hand-off

All four ran on the hub's parts on 2026-12-07, before the publish. What they found is in the drawings; what was not
applied is listed with its reason.

- **`/ux` (flow).** Direction right; the risk it named was undrawn states, not words. **Applied:** "Make it a practice
  again" stays on a game (a first draft dropped it, and a coach who made a home game by mistake would have reached for
  Cancel); the Cancel question and the cancelled window are drawn, and a cancelled practice can still be passed on; the
  outside-the-hours line says the save goes through; a refusal reads first and offers the team's own time; "For" stays in
  view for an admin limited to some team groups; a one-time pointer to the switch when the first permit is saved; the
  demo's beat 3 uses one door (Schedules), three seats where the draft had five, beat 5 run as the club's admin; asks 2,
  6, 9 and 14 split into their separate choices and options added to asks 9 and 12; matrix cells that contradicted tab 5
  fixed. **Not applied:** a coach's "ask the club for time" door (outside this pass); what a flip between practice and
  game does to a practice plan or a lineup (the rep build's own question).
- **`/design`.** **Applied:** the phone-width overflow; the pass-on window has nothing lime and no pre-picked choice;
  dotted joins removed from the After specimens; phone drawings added (Add permit, the schedule's top, the Add Game
  fields); the refused state pinned; the Add permit form drawn with the shipped window's eyebrow, time box, Cost section
  and bordered Cancel, Budget line kept beside Cost; the schedule's top redrawn as a quiet fact row and four tiles.
  **Kept against the review, with the reason:** the "not your time" line stays amber, because the ruling that created it
  is the "Warn" default and a club needs the coach to notice it; "On a date off" is drawn on each booking with the day
  chip gone, and the chip-kept alternatives are options in ask 9.
- **`/marketing` (words).** **Kept:** Put it back; Give / Given; Cancel this…; Delete; Date off; "Trade, give or hand
  back"; Set by hand; First day / Last day / Start time / End time. **Changed on its read:** "holds" became "has" in every
  line a coach reads; "This is 15U AAA's club time"; "The club hasn't given 15U AAA Field 1 at this time"; the refusal
  ("15U AAA can only use Field 1 at times the club has given it. This isn't one of them."); "Teams short of time"; the
  schedule's fact label "Permit"; "…you haven't given them". `/ux` preferred "Pass this time on" for the pass-on door and
  `/marketing` the three-verb label; the three-verb label is drawn and the other is option C of ask 6. Every sentence is
  read again when it is built.
- **`/legal`.** Stage 4 can be ruled on as drawn: no notice changes its legal character and no policy needs a new
  version. Two conditions for the build: rep notices stay on the family sender (with its unsubscribe link) and house
  league notices on the service sender; and a foot sentence says who is notified without promising delivery ("14
  connected families are notified…", never "will be told" or "everyone"; house league says "families registered on the
  team"). The built words go back to `/legal`. Not covered by the research on file: the CASL class of a club event's
  cancellation email in its own right.
- **`/accounting`** was not run: no stage changes a permit's cost, a team's share or a bill.

## 9. Rules for a build session, when one has a go

1. Build to the hub's drawing for that stage; a stage marked "owes its own drawing" publishes one and gets its asks
   ruled first. Every drawing goes through `/design` before hand-off.
2. Every new sentence is a placeholder until `/marketing` has read it. A sentence about who is told is read by `/legal`.
3. No stage changes a permit's cost, a team's share or a bill (`/accounting` is not triggered). No plan gate moves.
4. Argue from the code: §3's file references are starting points, opened again before they are built on.
5. Nothing a family reads changes without its own ask.

## 10. Records

- **This plan** holds the model, the findings, the stages and the asks. **The board** holds the status.
- **The hub** is the walk and the drawings; its Asks tab has a Copy my answers button.
- When the owner rules, the rulings are recorded here in §6 as ruled, and in `SCHEDULING_END_TO_END_PLAN.md` §2 where
  they change a ruling there.

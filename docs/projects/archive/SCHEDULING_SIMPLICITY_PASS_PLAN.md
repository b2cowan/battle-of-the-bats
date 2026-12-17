# Scheduling simplicity pass — plan

> **Closed by the owner 2026-12-16.** Everything built is live. What was not built or asked is in `docs/projects/IDEAS_BACKLOG.md`.

**Drawn 2026-12-07; all 14 asks ruled the same day, as recommended (owner: "i agree with your recommendations here").
**Go 2026-12-07 for stages 1 to 3** (owner: "commit, then give me the build prompt"), in two sessions: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md).
Stages 1 to 3 are built. Stage 5 has a go (2026-12-09); stages 4, 6 and 7 have no go.** Agreeing a drawing is not a go to build.
The hub (model, five-minute demo script, the walk, the end state drawn, the matrix, the words, the ladder, the asks):
[SCHEDULING_SIMPLICITY_PASS_HUB.html](../active/SCHEDULING_SIMPLICITY_PASS_HUB.html), artifact https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT. PM brief:
[SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md). The session's prompt:
[SCHEDULING_SIMPLICITY_PASS_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_PROMPT.md). Parent plan:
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
place), Session B = stage 3 (a team's club time).** Build prompt: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md). Stage 5 = Session C, go 2026-12-09: [SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md). Stage 4a to 4c = go 2026-12-10: [SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md). Stage 4d = go 2026-12-12 (all ten calls ruled as recommended, §6c): [SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md). Stages 6 and 7 have no go.

| Stage | Covers | Asks | State |
|---|---|---|---|
| 1 · One line where you pick a place | The two lines, same words, all five forms, before the save. A club event's own time joins the clash check; a tournament asks before the save; the event list retitled. | 3, 4 | Go 2026-12-07, Session A. |
| 2 · One rule, one switch | The club's time = the field and hours a permit holds, for a coach and a league admin alike. Told by default; the club's switch refuses. House league's own blocks still cannot be added on club time. | 2 | Go 2026-12-07, Session A. Changes ruling 10, the 2026-11-30 whole-venue ruling and rep ask 9. |
| 3 · A team's club time | The rep home games build, with three doors and "From the club". | 6, 10 | Go 2026-12-07, Session B. Changes how rep asks 11 and 12 are shown. **Built and closed on dev 2026-12-08** (with C1, a cancelled practice passed on, and C2, families told a game as a game; migrations 617 and 619, dev only). Walk §646 closed 2026-12-09 on the owner's word (walks B to D not run); six calls ruled, call 1 changed (a phone pins nothing on club time). |
| 4 · One word per act, and who is told | Put it back everywhere; a way back for a house league practice; practices leave with the games; every window's foot says who is told. | 7, 8 | **Drawn 2026-12-10 and all ten calls ruled as recommended** ([drawing](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html)). Split into **4a words, 4b who is told (coach side), 4c house league practice Put it back** (go given; [build prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md)) and **4d practices through the one door (drawn 2026-12-12, all ten calls ruled as recommended the same day and a go given for 4d-1 and 4d-2 as one session, ledger §663: [drawing](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWINGS.html), see §6c)**. **4a to 4c built on dev 2026-12-10** (no migration): /legal and /marketing read every sentence before it went in (/legal changed the money-back sentence to "If the club accepts the practices back, connected families are notified then that those practices are off.", which promises no acceptance and names no count; /marketing changed five strings; both reads' points not taken are owner calls on the walk). Walk [§657](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4_WALK.html) **passed 40 of 40 on 2026-12-11; owner calls 1 to 3 ruled "As built", call 3 then reversed and call 4 ruled by §6b; nothing to fix in the stage as walked**; **the stage was simplified, reviewed (no Critical or High finding), helped, layout-swept (no new findings) and design-read, then committed ahead of the walk on the owner's yes**. Found in the code: a tournament delete queues no follower notice, so its window draws no sentence (as drawn); deleting a game cancelled inside the alert's quiet window also drops that queued cancellation alert (recorded); the test titled "families are sent nothing" passed through a gap in its pattern (fixed: it now asserts families are told); a coach's own repeating-series save notifies families even when only the notes changed (owner call 3 on the walk, ruled "as built" 2026-12-11, then reversed the same day by §6b). Recorded, not built: the house league cancel modal is the older modal, not the kit's (drift); the stray words still in `permitLine`, Generate games' "give" verbs, `noneGivenClubHint`, `openNote`, `billNoPermitHint`, the row detail "days · clock · place" (`partsWords`), the Rain delay row's "Cancel game"; the generator foot "The rest stays not given."; a single-date coach save tells families on every save (owner call 4, ruled the same day by §6b: families are told only for real changes, with a tick to tell or not; Cancel wears danger colour in the coach's question, not the tournament window). **§6b (families told only for real changes, one tick) built 2026-12-11, no migration, committed `9e5ecf0b4`; walk [§660](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html) passed 31 of 31 on 2026-12-12, calls 1 to 4 ruled as built** (see §6b). **4d (4d-1 and 4d-2) built on dev 2026-12-12, no migration, committed `48ce1d71a`; walk [§666](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_WALK.html) passed 35 of 35 on 2026-12-12, both owner calls ruled as built** (see §6c). |
| 5 · The club's own screens | Date off; the schedule page's top; the Add permit form; a no-permit club. | 9, 11, 12 | **Built on dev 2026-12-09 (Session C), reviewed, drawn, worded and helped; walk §651 PASSED 45 of 45 on 2026-12-09 (owner calls 1 and 2 both "As built"); committed `c9a6f671d`** ([build prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md), [close prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE5_CLOSE_PROMPT.md), [close drawings](../active/SCHEDULING_SIMPLICITY_PASS_STAGE5_CLOSE_DRAWINGS.html), [walk](../active/SCHEDULING_SIMPLICITY_PASS_STAGE5_WALK.html)). Open points ruled 2026-12-09, all as recommended: P1 house league's window IN; P2 "See it a week at a time ›" for everyone who reads the window; P3 one mark, "Set by hand" (census: every hand move locks, a rebuild keeps both, Unlock clears both); P4 the no-permit door is New schedule with House league ticked; P5 New schedule on a phone recorded, not built; **P6 a limited admin sees For and Team in the first view: ruled on a state that cannot exist** (the database refuses an owner or admin limited to some levels, and only an owner or admin can add a permit); the small branch stays, no drawing or walk (owner 2026-12-09). No migration. The close found and fixed one defect the tests could not see: a booking's window never said its date-off sentence or showed "See the permit", because it opened outside the marks' context. Recorded, not built: "Changed since sent" stays after a change is undone (the flag is cleared only by a send; the fix needs a DB change); the schedule page draws no four figures on a phone (never did); stray words for stage 4 (the close prompt's list, plus "Not given yet" still said by the own-time form in `lib/league-own-time.ts`, dotted joins in the schedule Overview's "Different on a date" rows and the league window's stretch headings, and the phone Calendar's long dotted captions). |
| 6 · The five-minute demo | A demo club that runs all six beats, a family login, the run sheet rewritten. | 13 | Ruled: Kestrel Bay, seeded. No go. Scripted, timed on paper only. **Paper walk prompt written 2026-12-12** (no build: the six beats checked against today's product, the demo club's data, a draft run sheet, a proposed cut and asks): [SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK_PROMPT.md). **Paper walk done 2026-12-12 (§6e): every beat runs on today's product and waits on Kestrel Bay's data; eight asks ruled 2026-12-13, all as recommended** ([page](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html)). **Go for session 6-1 (the Kestrel Bay demo layer, scripts only) given 2026-12-13:** [SCHEDULING_SIMPLICITY_PASS_STAGE6_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_BUILD_PROMPT.md). **6-1 built on dev 2026-12-13** (see §6e). **6-2 run 2026-12-13 on staging** ([prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_2_BUILD_PROMPT.md); §6e "6-2 run": every beat ran and saved, about 4:15 at a presenter's pace, beat 2 at its limit; five owner questions, ruled as recommended the same day). **Go for 6-3 (the run sheet) given 2026-12-13:** [prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_3_BUILD_PROMPT.md). **6-3 done 2026-12-13:** its own sheet for Kestrel Bay (ask ruled A), [run sheet](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_RUN_SHEET.html) (https://claude.ai/artifact/XttBtGteXqLYjN98K8kfMc; §6e "6-3 run sheet"); Milton's Demo 1 points to it. **Go for 6-4 (the five rulings) given 2026-12-13:** [prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_4_BUILD_PROMPT.md). **6-4 built on dev 2026-12-13** (§6e "6-4 built"; walk §671, [page](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_4_WALK.html)). The re-timed run on staging has no go. |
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
  asks 2, 3, 6, 9 and 10 change them (§6, last column). One build prompt, written from both plans: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md) (Session B is this item).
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

**Drawn 2026-12-11:** [drawing](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_TELL_FAMILIES_DRAWINGS.html) (real screenshots of the shipped coach windows at 1440 and 390, tick added in the browser; eight calls on its last tab; round 1, awaiting the owner). Found while drawing: Cancel acts on one date and has no scope list; an own practice's Cancel sentence has no count; the shipped tick is 44 px tall and the drawing set it 32. **Eight calls on the drawing ruled 2026-12-11, all as recommended (option A):** (1) one tick, "Tell connected families (n)", on by default; the button keeps its name; (2) the tick does not remember: on every time a window opens; (3) the consequence sentence stays and reads "No one is notified." when unticked; (4) a save with no real change shows "No one is notified." and no tick (reverses the stage 4 line that a window speaks only when someone is told); (5) an own practice's Cancel sentence reads like the club-given one, with the count; (6) Cancel is red on both own and club-given practices; (7) a silently saved change cannot be told later in this version; (8) the tick looks as Hand back's does, olive-lime when ticked. **Go to build given 2026-12-11** ([build prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md)). **Built 2026-12-11, no migration, committed 9e5ecf0b4; walk [§660](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html) passed 31 of 31 on 2026-12-12, owner calls 1 to 4 ruled as built.** One "real change" rule (`lib/coach-event-real-change.ts`) shared by the events save and the form, on the event before and after the save; a single date and a series notify only on a real change, and only when the request does not say `notifyFamilies: false` (absent = on); a series is one message, only when a date's time or place really moved; the new-opponent notice is gone. The four owed items were done in order: /legal before the words (no law requires the notice, no policy over-promises; one MUST applied: a practice made a home game while a trade, give or hand-back waits says "No family is notified.", because that request's ending still tells the other team or the club; built words re-read, clear; `docs/agents/legal/REP_FAMILIES_TOLD_ONLY_REAL_CHANGES_REVIEW.md`); the silent-path check (the family notice is the only sender on these saves, so unticked tells no one; the club is not told of a coach's cancel); then the build; then the walk fixtures (`scripts/seed-tell-families-walk-fixture.mjs`). Four owner calls are on the walk: adding a game on the club's time still tells families; "the club's time" read as a kind change; place includes the field and address; the family settings line. **Closed by call 7:** whether a change saved silently can be told later; it is not. (Was: open for the drawing) whether a change saved silently can be told later (the house league's "Tell the families"
reminder is the pattern); the first version leaves it out unless the owner would miss it.

## 6c. Stage 4d: practices through Changes to send (drawn and ruled 2026-12-12; 4d-1 and 4d-2 built 2026-12-12)

Drawn from the session prompt [SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWING_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWING_PROMPT.md):
[drawing](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWINGS.html), artifact https://claude.ai/artifact/T4F5gQhoPkgQdcM9YJw9MP (real screenshots of the shipped windows at 1440 and 390, sample
changes fed to the page in the browser, nothing saved). **Ruled 2026-12-12, all ten calls as recommended** (owner: "i agree
all as recommended … get me the prompt to start the 4d build"); **go for 4d-1 and 4d-2, built as one session, no migration**
([build prompt](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md)); 4d-3 is not built (call 8 A). The calls as ruled: (1) practice
changes join Changes to send; (2) no Undo on a practice row; (3) one email per family, two email-history lines per combined
send; (4) the reminder keeps a team's first email only; (5) a practice change is not held back from coaches' pages; (6) the
coaches' copy carries practice changes; (7) the door shows whenever something waits, a draft game schedule included; (8) the
club's own send left as it is; (9) house league's own rule decides what counts; (10) "published" stays the word for teams.

**Found in the code (the drawing's first tab, with file and line):**
- A waiting game change is one row per edit in a game-only table (`league_game_changes`, mig 409:92-108, written by a
  trigger that skips a draft schedule, mig 552:261-264); practices cannot use it. They do not need to: a practice's told
  state is a per-team snapshot compared with the upcoming practices now (`league_team_practices_told`, mig 415:46;
  `lib/league-practice-tell.ts:54-88`), which already gives the net change, cancels out a cancel-then-put-back and yields
  the Now / Was / Cancelled / Added lines.
- **No migration** for the recommended version. A migration only for Undo on every practice row (the snapshot has no
  practice ids) or for one email-history line per combined send (the notice kind is a fixed list, mig 415:171).
- What counts stays house league's one rule (day, start, end, place with the side of a field, cancel, put back, added,
  removed; upcoming only; never notes). The §6b coach rule ignores the side of a field: recorded.
- The practice reminder does two jobs (a team's first email of every date, and later changes); only the second moves.
- A waiting game change is held back from the public schedule and coaches' pages; a practice change shows at once.
- Three doors today: the club's own Send the changes emails house league practice changes at once and parks its game
  changes in the division's Changes to send.
- Coaches get a copy of every game-change send and no copy of a practice change.
- A shipped sentence promises delivery: "10 families who were told will get the change." (retires with the change window).

**Recommended (call 1 A):** practice changes wait in Changes to send beside the games, no Undo on a practice row ("Change a
practice back and its row goes."), one Send, one email per family ("Schedule changed for …", each child's games then
practices; one kind keeps today's subject), the first practice email stays its own reminder, the door shows whenever
something waits (a draft game schedule included), coaches' copy carries practices. Cut as 4d-1 words (small), 4d-2 one
door (medium, no migration), 4d-3 the club's practice changes wait too (only on call 8 B).

**Reviews before hand-off:** /legal ([review](../../agents/legal/HOUSE_LEAGUE_PRACTICES_ONE_DOOR_REVIEW.md)): one MUST
applied, the link reads "See the games schedule →" when an email has practice lines (families have no page that shows
practices); the edge sentences reworded so none says "nobody is notified" where game changes may go in the same Send;
CASL character unchanged (service mail); a coach copy of practice changes is fine; build conditions: the foot counts every
family that gets either part, the coaches' count names only teams really copied, a practice's notes never reach a row or
the email. /marketing: "along with any game changes" (not "with the games"), the line in place of Undo, the combined
subject only when both kinds changed; one point not taken ("published" kept for teams, call 10). /design: no must-fix; four suggestions applied (phone tab bar not pinned, the shipped "·" row pattern noted, the
line in place of Undo set apart from the household note, a caption on the phone's own date pickers); the practice email's
"Was:" line repeating what did not change is recorded, not drawn (a family-read change needs its own ask). Neighbours to reword at build: "You'll choose whether to tell those families next", the coach page's "They
haven't been sent these times yet.", help house league "Who is told" (~900 and ~1563, through /docs).

**Built 2026-12-12 (4d-1 and 4d-2, one session, no migration; committed `48ce1d71a` 2026-12-12 after /simplify and /review; ledger §663, walk [§666](../active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_WALK.html) passed 35 of 35 on 2026-12-12).** As ruled: a told team's practice changes, read from its told record, wait in Changes to send after the game rows in one list (no Undo, "Change a practice back and its row goes."); Send and the door both count rows; one press checks the practices the window saw, claims the games, then the practices, and emails each household once; two history lines per combined send; the coaches' copy carries practices; the reminder keeps first emails only and the change window is gone; Cancel, Put it back and the practice pencil say who is notified. The neighbours were reworded: the hand-out foot now reads "Nobody is emailed until you send it." (walk call 2), the coach page reads "The change hasn't been sent to them yet.", and help went through /docs. **Found and fixed on the way to the walk:** the press first compared only which teams waited, so a second practice changed on a waiting team while the window was open would have gone unseen; it now compares the rows shown and refuses with the games' sentence (walk call 1). /legal read the built words (two changes applied: a foot with no reachable family says so; "until you send the changes"); /design's one fix applied (one list). Walk fixture: `scripts/seed-changes-to-send-walk.mjs`. Not run: `check:layout` (expired sign-in sessions; the owner's OK to re-sign is owed).

**Close review 2026-12-12 (/simplify then /review; owner: commit now, carry the words).** Applied in the commit: a practice claim that throws after the games are claimed lets the games go alone; the hand-out step opens the Tell step whenever nothing waits (as before 4d); the coach count in the foot asks the send's own coach rule; one games-claim helper; dead Tell fields removed. **Carried, none sends a wrong email or loses data:** (1) the "practices left" message always says the practices "changed while this window was open", wrong when the cause was a send still in progress or a finished season (words); (2) a stale second press that carries practices says "changed" where the games alone would say who sent it and when (words); (3) the Tell step's "Everyone has been told" reads a change send as "sent the practice times to N families", and Send again is offered from a change send (words); (4) the hand-out-again question says the changes wait in Changes to send even when no family can be emailed (words); (5) the season read behind the door count and the who-is-notified lines reads every household on each schedule reload, where it read none when everyone was told (cost; no safe cheap cut found); (6) Changes to send's practice read is not fenced, so a read failure there stops the games list too; (7) a window left open past a practice's start time refuses its Send as changed (safe, noisy); (8) the foot undercounts coach teams where a team has no emailable family (safe side); (9) an upper-case division id in the request fails closed. `check:layout` not run (its sign-in sessions expired; re-signing signs everyone else out).

## 6d. Ruled in the Stage 4d walk: a put-back is never refused for a typed place (owner, 2026-12-12)

**Found at walk step 4.** "Put it back" on a cancelled house league practice answered "Pick the place from the venue list…"
because the practice stood at a typed place (the walk's seed typed every place) and 4c had ruled a put-back is "asked as an
add is", which refuses a typed place for a league scheduler. A coach's old practice at a typed place could be cancelled and
never brought back.

**Ruled (owner: do both).** (1) **The walk's data stands on a real Venue library place** ("Walk Park", Fields 1 to 4; games
too), re-seeded; the walk restarts from step 1. (2) **Changes 4c ruling 7 for typed places only:** a practice at a typed place
comes back with no place question (it stood there before; a put-back is no new placing). **A picked venue is still asked**
where it may go and for the one booking pool, as before (its club time may have changed); a refusal there still changes
nothing. Lean-flexible ruling (2026-12-07): the restriction had no reason a restore could honour. **Not changed:** Add practice
and editing a practice (a move) still refuse a typed place for a league scheduler.

Built 2026-12-12: the put-back skips the place question when no venue is picked; one test holds it
(`scheduling-stage4.test.ts`, 4c). Proved on dev as the league admin: cancel then put back succeeds at a picked venue and at a
typed place.

**Walk §666 passed 35 of 35 on 2026-12-12 (after the restart).** Owner calls ruled "As built": (1) a practice changed in
another tab while Changes to send is open stops the whole press, games included; (2) the Hand out practices foot reads
"Nobody is emailed until you send it." Stage 4 (4a to 4d) is fully walked; nothing to fix.

## 6e. Stage 6 paper walk (2026-12-12; all eight asks ruled 2026-12-13, as recommended)

From [SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK_PROMPT.md). Page:
[SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html), artifact
https://claude.ai/artifact/VCUgAuZS3VztWiQ4Ra9awD. Nothing built, nothing saved, no seed run; the code read on `244fc82e3`, dev
counted as counts and names, five screenshots from dev data that already existed.

**Verdict: all six beats run on today's product; every beat is blocked by Kestrel Bay's data; beat 6 also needs the
signed-in family pages, which are one switch for the whole product (on for dev and staging, off on production).** Counted
from taps and fields: about 3:25 of the 5:00 before seat swaps (beat 1 ~1:00 against 0:50; beat 2 ~0:35 against 1:10, no
longer the long one; beats 3 to 6 within budget). The §7 column checked in the code: beat 1 cleared by stage 5; beat 2
changed shape (tiles renamed, "15 of 0" cannot render, "Handed out" left in the list column, phone caption and one note);
beat 3 cleared ("comes from a permit" gone) and changed shape (the window says "Use it for", but Generate games still opens on
"Give U9 this time" for a division with no time, seen on dev); beat 4 cleared by stages 3 and 1; beat 5 cleared by stage 2,
and U9 has four teams; beat 6 changed shape (the family screen exists since 2026-11-08; no parent login, and an invitation
cannot reach Kestrel Bay's no-mail addresses, so only a seed can make one).

**Kestrel Bay on dev (2026-12-12):** no permit; five venues, no dome; one rep team (from the pictures' extras), no
practices; one final house league schedule ("2026 field time"); season "2026 House League" open; U9 four teams unpublished,
no games, no game length; U11 and U15 published (90-minute games, committed: the parent plan's ~760 "uncommitted" line is
stale); no family links, no parent account. The seed builds no rep side for Kestrel Bay (its settings list no rep teams).

**Proposed cut (no migration anywhere):** 6-1 a Kestrel Bay demo layer (data, medium); 6-2 the timed run on staging
(rehearsal, small; five open points listed on the page); 6-3 the run sheet (docs, small); 6-4 words (product, optional,
small).

**Asks, ruled 2026-12-13, all eight as recommended (option A; the owner pasted the page's answers).** (1) The demo runs on
**staging**. (2) **Kestrel Bay, with the rep side as its own demo layer** run after the base seed; the pictures' base is
untouched. (3) Beat 4's practice comes **from beat 2's send, live**. (4) Beat 3 **shows house league's schedule beside beat
2's, then uses the time for U9 games** (which also keeps Generate games' "Give U9 this time" off beat 5's screen). (5) The
parent has **a child on U9 and a child on the coach's rep team**. (6) **Beat 1 gets a minute and beat 6 thirty seconds.** (7)
**No words session before the timed run**; the words carry to the next words pass. (8) **The demo layer makes the
once-per-club permit line ready again on every run.** Options not taken: dev on a laptop or a production preview; the rep
side in the base seed, a second invented club or Milton; a schedule sent beforehand; House league ticked inside beat 2 or
show only; one U9 child; skipping the cost or a shorter form; a 6-4 session first; leaving the line. **Go for 6-1 given
2026-12-13** (owner: "go for 6-1, give me the build prompt"): [SCHEDULING_SIMPLICITY_PASS_STAGE6_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_BUILD_PROMPT.md).
6-2, 6-3 and 6-4 have no go. **Go for 6-2 given 2026-12-13** (owner: "go for 6-2, give me the build prompt"):
[SCHEDULING_SIMPLICITY_PASS_STAGE6_2_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_2_BUILD_PROMPT.md); it opens with two
asks (the parent's unpaid U9 fee card, recommended recorded as paid; the rep coach's missing assistant, recommended left).
6-3 and 6-4 have no go.

**6-1 built on dev 2026-12-13 (scripts only; no product code, no migration):**
[scripts/seed-kestrel-demo-layer.mjs](../../../scripts/seed-kestrel-demo-layer.mjs), run after the base seed
(`node --env-file=.env.local scripts/seed-kestrel-demo-layer.mjs`; flags `--counts`, `--reset-run`, `--teardown`,
`--demo-day=YYYY-MM-DD`; dev only, Kestrel Bay only). It makes: "Kestrel Bay Indoor Dome" with Fields 1 to 6; eight rep teams
(U11 Falcons and Merlins, U13 Ospreys and Harriers, U15 Kites and Peregrines, U17 Hawks and Condors), each on an active
"2026 Season" with a head coach on @kestrel-bay.example.test and a six-player roster (the pictures' Ospreys and rep.coach are
reused when there); rep.coach as the Ospreys' head coach with nothing on the coming eight Sundays; U9 placed (the base
seed's snake draft) and published through the product's publish (27 family emails recorded, kept as sent history, nothing
mailed), 90-minute games, none of house league's time used; the parent adaeze.baptiste@kb.example.test (owner, 2026-12-13:
a U9 family whose only house league child is on U9, not Lachance, whose Owen on U11 would make a third card), connected as
two accepted invitations connect one (Nia on U9's Otters; Maeve added to the Ospreys); the once-per-club permit line removed
on every run. **Item 4 (trade and give):** per schedule, no club default and no tick in New schedule; beat 2 switches them
on in the sent schedule's Tools › Coach trades, a run-sheet step for 6-3.
**Proved on dev:** `--counts` all OK; run twice (the second finds everything), teardown, run again; the reseed (base seed 18 s,
then the layer 8 s) all OK; each seat signs in by password in a fresh client (200, no Terms screen, no two-step code); the
parent's Your family at 390 (two cards, added to the paper walk's beat 6); New schedule ticks exactly the eight teams;
Generate games for U9 reads "U9 has no game time yet" with House league's time showing "Not used yet" rows; `--reset-run`
removes the permit line. **Not proved (6-2):** beats 2, 4 and 5 saving; the trade and give doors; Up next; the bill;
`--reset-run` on a real run's leftovers (schedule, bookings, U9's uses), since only the permit-line path ran. **Open for
6-2:** the parent's card reads "$120.00 to pay" (U9 fee unpaid); the rep coach has no assistant.
**/simplify then /review (2026-12-13), no Critical or High finding.** /simplify reused the pictures' config, the base seed's
snake draft and date helpers; its reuse of `prospect-demo-rep.mjs` tripped `club-scheduler-guard` (that module runs the
send-and-bill step and only the base seed may import it), so its two small helpers are repeated in the layer instead. /review
fixes: teardown removes only the parent's two connections (found through the sibling the layer made); U9's sent-history
step runs on every run (a stop between publish and it no longer leaves "send again" behind) and marks only pending emails; an
interrupted placement is drafted again whole; a re-run reuses this year's season or makes a new link beside an ended one;
`--reset-run` also removes correction bills; the dome stays while a permit or demo schedule remains; the team age column the
product no longer writes is left empty; `--counts` will not combine with the other two flags. Recorded, not changed:
`--reset-run` and teardown's U9 step are club-wide back-to-base steps on a demo club (a hand-made Kestrel permit or schedule
goes too); teardown leaves what it adopted (the pictures' Ospreys keep rep.coach); reads assume Kestrel's sizes (under 1,000
rows each).

**6-2 run: the timed rehearsal on staging (2026-12-13, Sunday from about 3:30 p.m. Toronto time).** Asks ruled at the start, as
recommended: (1) **the U9 fee is recorded as received** by the layer, through the product's money function as "Mark received"
records it. The ask's premise was wrong: a paid fee does not remove the sign-up row from Your family; it reads "Paid", below the
children. (2) **No assistant coach** for the Ospreys. **Staging was behind:** it runs `origin/dev` of 2026-12-10, which lacks
stages 4a to 4d, 6b and the Add permit cost words, and local `dev` and `origin/dev` have split (origin holds release records local
lacks). Owner: run on staging as it is. Every button the beats press exists there; beat 1's form reads "Cost" and "Budget line",
and beat 4's form has no tell-families tick. **Before the demo, staging must carry today's dev** (a merge, then a push on the
owner's yes; a freeze stops other pushes until the demo is over).
Measured machine time against the run sheet's slots, with a presenter's pace estimated from the taps (not a stopwatch):

| Beat | Machine | Presenter (est.) | Slot | Taps against the paper walk |
|---|---|---|---|---|
| 1 Permit | 0:05 | ~1:00 | 1:00 | as counted, plus 1 tap to close the day list |
| 2 Schedule | 0:28 | ~1:05 | 1:05 | 12 against 6: Tools, Coach trades, two switches, Close (6-1's step) |
| 3 House league | 0:13 | ~0:30 | 0:35 | 8, as counted |
| 4 Home game | 0:10 | ~0:35 | 0:50 | as counted, plus Next week on the Calendar (a Sunday-afternoon run) |
| 5 Games | 0:13 | ~0:50 | 1:00 | 11 against 6: back from the Calendar (3), the Division pill to U9 (2) |
| 6 Family | 0:03 | ~0:15 | 0:30 | none |

About 4:15 before seat swaps. **Beat 2 is at its limit**; no beat runs over at the estimate. Every seat signed in with no
Terms screen and no two-step code, before and after.
**The five open points:** (1) *The cost:* no bill rides with beat 2. The bill is its own step ("Bill the teams"), which the run
sheet doesn't take; with no bill Send opens on "Final now" (with one it opens on "For review first"); the coach's team sees
nothing on Money. (2) *This Sunday's practice:* yes, the Ospreys got 1:00 to 2:00 p.m. every Sunday. Today's had passed, so the
home game went on Sunday Dec 20. (3) *U9's first games:* "Week of Dec 19", the first coming Saturday of U9's time (16 games in 32
slots, Dec 19 to Feb 6); Up next reads "at Pines · Sat, Dec 19 · 9:00 a.m.". (4) *Up next for the rep child:* yes, "vs Oakville ·
Sun, Dec 20 · 1:00 p.m.". (5) *The reset:* the base seed 16.7 s then the layer 6.0 s before the run; 13.4 s and 6.2 s after:
**about 20 to 23 seconds**.
**`--reset-run` on the real leftovers (5.5 s):** removed the schedule with its 936 slots and 208 bookings (the home game and the
trade settings with it), the permit, U9's 32 uses, and made the permit line ready again. It could not remove U9's 16 published
games, the 27 schedule emails and notice kept as history, or the family notice already sent; `--counts` then fails on U9.
**Confirmed: the morning order stays "base seed, then the layer"**; `--reset-run` is not a reset.
**What the run queued (all to no-mail names; a probe cannot prove an email went):** beat 2, one email per team's coaches (8 people,
0 failed); beat 4, one family notice to the parent (sent directly, unlogged); beat 5, 27 family schedule emails marked sent and
the season notice. Beats 1 and 3 send nothing. The trade and give doors opened on Dec 27's practice (Trade lists seven same-length
practices, Give the two teams free then) and nothing was sent.
**Layer fix (6-2 ask 1):** the fee step, a `--counts` row for it, and teardown undoing the fee through the money function's Undo;
proved by a reseed, a teardown and a rebuild, all rows OK.
**Owner questions found (not fixed; no product code changed):**
1. *Every draft in beat 2 opens on "8 teams short … 91 slots short of their share"*, all three at 69/100. The share is the permit
   split evenly (117 slots each), while the club's own one-practice-a-day rule caps a team at 26. The screen contradicts the beat's
   sentence. The question: should a share count the daily rule, or should the run sheet change the split (for example "A set
   number a week")? The second is unproven.
2. *The draft's "Billed to teams $2,133.33" tile* bills nobody: after Send it reads "Not billed". Do the words change, or does
   beat 2 add "Bill the teams"?
3. *"October to March" books the past.* A schedule from Oct 1 made 88 practices that had already happened. Should a new schedule
   skip past dates, or should the run sheet say "December to March"?
4. *House league's time:* two rows share the heading "Sat · 9:00 a.m.–12:00 p.m. · Diamond 2 and Diamond 3" (the park isn't
   named), and the row did not read "U9 games" within a second of the pick (it did on reopening). Check at the next rehearsal.
5. *Words:* Up next joins place and field two ways ("Harbourview Park · Diamond 3", "Kestrel Bay Indoor Dome, Field 2"); the
   permit window says "every facility" where the form says Fields, and "Permit · 2026" for a permit that runs to March 2027.
**The five questions, ruled 2026-12-13 as recommended** (owner: "I am fine with your recommendations"; the recommendations
were first written out in the same reply, so any he reverses on reading is re-opened, not overruled):
1. **A share counts the club's own rules.** A team is short only of what the club's rules would let it have: at one practice a
   day it is due 26 Sundays, and the drafts don't call that short or mark it down. Product, 6-4.
2. **No bill, no figure.** A schedule with no bill set reads "Not billed" on its tile before Send as after. Words, 6-4. Beat 2
   does not add "Bill the teams" (the tightest beat).
3. **New schedule starts no earlier than today by default** when its permit began earlier; the date stays editable. The
   spoken sentence keeps "October to March". Product, 6-4.
4. **House league's time names the park** in a row's heading, and a row shows its new use as soon as it is picked (6-4 reads
   the code first: if it already refreshes, nothing to build).
5. **Words:** Up next joins place and field one way ("Harbourview Park · Diamond 3"); the permit window says "every field"
   where the form says Fields. "Permit · 2026" stays (the club's fiscal year). 6-4.
**Go for 6-3 (the run sheet) given 2026-12-13** (owner: "go ahead with 1 2 and 3"):
[SCHEDULING_SIMPLICITY_PASS_STAGE6_3_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_3_BUILD_PROMPT.md). 6-4 (the five
rulings above, no migration) has no go.

**What 6-3 must say:** beat 1 names the permit and taps away from the day list; beat 2 adds Tools › Coach trades (two switches,
Close) before Send, and says nothing about billing unless question 2 changes it; beat 3 uses the first Saturday-morning row;
beat 4 taps the coming Sunday's practice (on a Sunday the finished one is listed first), and Calendar may need Next week; beat 5
starts with House league, the season, Schedule and the Division pill to U9 (or a second tab left open there); beat 6 as it is.
The morning order: base seed, then the layer, then `--counts`, then the seats; staging carries today's dev; nothing pushed after.

**6-3 run sheet (2026-12-13, docs only; no product code, no seed run, no rehearsal).** Ask ruled at the start, as recommended:
**A, its own sheet for Kestrel Bay**, with the Milton sheet's Demo 1 pointing to it in one line. The cut's premise ("replaces the
Milton run sheet's scheduling part") had gone stale: the Milton meeting was held on 24 November, and its Demo 1 runs on Milton Bats
with two windows, Milton's password and a different story (part 1 sent, part 2 built, billed, "For review first"). Options not
taken: inside the Milton sheet switching club and seats (five windows, two passwords, two reseeds); rewritten onto Milton's world
(needs a data session there: no parent seat). Sheet: [SCHEDULING_SIMPLICITY_PASS_STAGE6_RUN_SHEET.html](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_RUN_SHEET.html),
artifact https://claude.ai/artifact/XttBtGteXqLYjN98K8kfMc (tick boxes, one five-minute clock that stamps each beat, verdicts,
notes, Copy summary). It holds the six beats as staging took them, one sentence each, the slots as 6-2 left them (1:00, 1:05,
0:35, 0:50, 1:00, 0:30); the permit typed as Winter dome, Sundays 8:00 a.m. to 2:00 p.m., Oct 1, 2026 to Mar 31, 2027, $9,600
(the figure behind 6-2's $2,133.33 tile: 208 of 936 slots); an orange "Until 6-4" line on beats 1, 2, 3 and 6; the morning of in
order with the exact commands and the three logins; between runs; what not to claim (the draft's two, plus no bill went to the
teams and every email goes to an address that receives nothing). **If the room is slow:** past 1:00 skip Coach trades (the third
door reads differently; beat 4 doesn't use it), past 2:40 skip beat 4's Calendar step. **Beat 5 starts from a tab, read from the
code, not rehearsed:** the computer holds two tabs (tab 1 Permits, tab 2 the club Calendar). Beat 4's Calendar step is a reload of
tab 2, and beat 5 returns to tab 1, still on the season's Schedule from beat 3. The Division pick is page state only (not in the
address), and the page opens on the first division, so the pill to U9 stays. U9's time is fresh because the House league's time
window saves at the pick and the page re-reads it then; Generate games reads only the page's copy and fetches nothing when it
opens. So a tab loaded before beat 3 would read "U9 has no game time yet". The sheet prints the timed path as the fallback. The
paper walk page's "Run sheet (draft)" tab (now "Run sheet (draft, replaced)") and its Stage 6 cut row point to the sheet;
Milton's Demo 1 carries the one line. Next: 6-4 has no go; the demo itself needs staging to carry today's dev (merge, push on the
owner's yes, freeze), then the morning list.
**Go for 6-4 given 2026-12-13** (owner: "commit, then write the 6-4 prompt", after the 6-3 session recommended building it before
any prospect sees the demo: the run sheet works, but only by telling the presenter to say nothing about four screens, and beat 2's
drafts open on the shortage warning right after "The product works out who gets what"):
[SCHEDULING_SIMPLICITY_PASS_STAGE6_4_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_4_BUILD_PROMPT.md). Ruling 1 is held to the
measure (the shortage, the warning, the score, the tile, the page line): what a team is given and what a bill charges do not
change, the bill being priced from the slots a team got, never a target (§9 rule 3's exception, kept narrow). Read in the code for
the prompt: the per-day ceiling already exists (`teamsCanHold`), parts already start at the later of the permit and today, the
one-way place and field helper already exists, and House league's time already re-reads a row after "Use it for" (ruling 4's
second half: confirm, build nothing). Two asks open the session: the Bill column with no bill, and how far "every facility" goes.
The re-timed run on staging, and taking the run sheet's "Until 6-4" lines off, have no go.

**6-4 built on dev 2026-12-13** (walk §671, [page](../active/SCHEDULING_SIMPLICITY_PASS_STAGE6_4_WALK.html),
https://claude.ai/artifact/Ui7rFR6EHGwNXv1woHx5PV). Both opening asks were ruled A: the Bill column follows the tile, and
"every facility" changes in all four places. No migration, no plan gate, no seed change.
1. **The share counts the rules.** `measuredTargets` (engine) holds each team's share to `teamsCanHold`'s ceiling, kept at its
   slot size under units. Only the measure reads it: `measure()` (short, over, the score, the cap warning), the New schedule
   Slots column (the route; it was "25 of 65", now one plain figure), and the saved page. The saved page now reads the ticked teams'
   bookings when an avoid rule is on, so it measures the way the drafts do. The drafts are placed against `prep.targets` exactly
   as before, and a bill is priced from the slots a team got. Gaps: open time with nobody short, under a split that hands out the
   whole time, reads "N slots are open, and every team has what the rules allow" with the Change the rules door. A sharing rule
   keeps "its share", because the ceiling isn't counted there.
2. **No bill, no figure.** The tile reads "Not billed" whenever no bill is set and nothing was paid, draft or final. Fair shares
   drops its Bill column until a bill exists. The "finalized without a bill" note is gone.
3. **From is today.** `fromTodayOn` fills From with today in four places: starting from a permit, ticking a permit, Find the
   time, and Copy a year on. A typed date is kept, an ended permit keeps its dates, and Settings… never moves. A permit's dates
   off before From are no longer copied in. No new refusal.
4. **House league's time names the park** in a stretch's heading ("… at Harbourview Park on Diamond 2 and Diamond 3"). The row
   refresh was confirmed in the code (save, then reload with no-store; rows render from the reload). Nothing was built for it.
5. **Words.** Up next on Your family and the team page joins place and field with `parkFieldWords`, which also keeps the part. A
   whole venue says the permit form's own noun through `everyFacilityWords`, in the permit window, the Permits list and its
   export, New schedule ("Every field on this permit"), and the workbook. Each block reads its own venue's kinds (`everyKinds`).

**Pinned tests changed, each because it pinned what the rulings changed:**
- The day-off test now expects no shortage, against a target of 48.
- The 7U quarters test now expects short 0, against a target of 7.5.
- The 13c C5 "25 of 65" guard was replaced with a ruling-1 guard.
- The tile regexes now read `noBill`.
- Two parts guards now accept the new family helper and the saved page's team read.
- New tests: the 8-team Sunday case (each team gets 25, target 25, score at least 90, placement unchanged), the zero ceiling, the
  per-venue noun, and `scheduling-simplicity-6-4.test.ts`.

**/review:** no Critical or High findings.
- Fixed: a team the rules keep off every slot now keeps its whole share, so it reads short instead of vanishing (owner call 1
  on the walk).
- Fixed: the sharing-rule wording, the past dates off, and the per-venue noun.
- Recorded, not changed:
  - The saved page now runs the ceiling's flow on every load. Measure it on a large club.
  - Draft order can change with the score, though what each draft hands out cannot.
  - The trade coach's "over" now means over what the rules allow.
  - The Fair shares window keeps its title, since Bill the teams lives there.
  - A schedule's outside-the-permit dates-off row still says "every facility". It is not a ruled place.

**/marketing:** every sentence kept except the Gaps explanation, which was reworded. /docs updated the org and house league help.
/accounting was not triggered: no price, fee, bill or share of a bill changes. Checks:
- The focused tests all pass.
- Typecheck clean.
- Spelling, dates and dictionary pass; the dot-joins this change touched carry their reasons.
- Layout: 8 screens at three widths, no new findings.

The full suite's 8 failures belong to other sessions' unfinished files.

Next: the owner's walk, then a push on the owner's yes, then the re-timed run on staging. The run sheet's "Until 6-4" lines come off
after that run.

**Owner, 2026-12-16:** walk §671 closed unwalked. *"I don't have any prospect demos scheduled and when I do I will plan demo walks
based on those clubs specific use cases."* So the re-timed run and the generic Kestrel Bay demo are not scheduled.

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

# Club schedules: part of a permit, teams at the same time, coach trades — plan

> **Status:** on the board (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, project `schedule-fields-trades`). Never restated here.
> **Created:** 2026-11-25 · **Branch:** dev · **PM brief:** [SCHEDULE_FIELDS_SAME_TIME_TRADES_PM_BRIEF.md](SCHEDULE_FIELDS_SAME_TIME_TRADES_PM_BRIEF.md)
> **Production:** Stages 1 and 2, with migrations 541, 544, 545, 546, 552 and 553, on prod 2026-11-27 (`fd6d17f7e`, job 296);
> notes below that say production is pending or waits for the promote were written before it. The regenerate keep
> (`b8c632860`), Stages 3 to 5 (teams at the same time, coach trades, gives) and their two money limits, with migrations up to
> 583, on prod 2026-12-01 (`15eee28dc`, job 298).
> **Build go given for Stage 1 only** (owner 2026-11-25, with its six rulings: "go ahead and build"). Every later stage is
> drawn and ruled before it is built.

## 0. Why this exists

Three asks came out of the owner's demo with Milton Bats (2026-11-25), all about the club's winter dome schedule:

1. **Teams at the same time.** Some families have children on different rep teams. The club wants a rule that names
   several teams and has the builder try to put them at the same time, entered as often as needed, with a note at the
   end saying where it could not and why.
2. **Coaches trade time themselves.** A team asks another team to give, take or swap a time; the other team agrees; the
   club gets one notice and the money follows. Today a coach can only hand a practice back, and the club re-gives it by
   hand.
3. **A schedule on part of a permit.** On a permit for six fields, run a schedule on two of them for a period, and run
   a schedule on half of a field. The owner: "we need the ability to do both."

## 1. What the product does today (read from the code, 2026-11-25)

**Confirmed by this session (the lines were opened):**

- The builder places week by week; each team's weekly quota is its own deficit against its season share
  (`needsFor`, `lib/club-schedule-engine.ts`). Nothing ties one team's week to another's except the sharing rule.
- "Sharing a facility" (`rules.sharing`, `lib/club-schedule-settings.ts`) is the only rule about more than one team: 2
  to 4 teams in ONE slot on ONE full field, each counted and billed a fraction. A team may be in one sharing rule only.
  When a partner group cannot be placed together its teams are placed alone (`placersFor`, the `missed` → `alone` path).
- A slot is one field for one length of time. Several fields at one start is the normal case, so "same time, own field"
  needs no new capacity model.
- A half is a price share on the PERMIT, per field ("Full cost" / "Half cost" / "A percent", `lib/permit-words.ts`). A
  slot under full weight holds one team and is never shared (`slotRoom`). The two halves of a field are not two places.
- In New schedule, a permit's rows show their fields as text; the only controls are Days, From, Until and remove
  (`rowFields`, `components/admin/kit/club/schedules/NewScheduleWindow.tsx`). Fields cannot be unticked there.
- A coach may not write when, where or whether the club's practice happens (`CLUB_OWNED_API_FIELDS`,
  `lib/club-slot-event.ts`); the refusal reads "Only the club can move or remove this practice."
- At Send the changes, a team's gain is billed as a new correction and a loss is credited, at the rates the bill kept
  (`changesMoney`, `lib/club-schedule-send.ts`). A plain hand-back leaves the team paying; its minutes are added back
  so it is not credited twice (`measureWithHandBacks`).
- "Coaches trading slots with each other" is listed under "Not in the first cut (proposed)" in
  `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` §8 and `CLUB_TIER_PRODUCTION_READINESS_PLAN.md`. A deferral, not a ruling against.
- **A sharing rule that cannot pair is reported nowhere** (Stage 0, confirmed 2026-11-25). The draft card's only sharing
  sentence comes from the `sharing` measure, which lists the rules a shared slot came from; a rule that was never used
  drops off the card, and nothing counts the weeks a pair practised alone. A team placed alone counts and is billed a
  whole facility for that slot.
- **Placements dropped when the week's 12 attempts run out are reported nowhere** (`planWeek` returns `holdable(...)`
  with no flag). The seat reads as one more open slot and the team as one more short.
- With one permit ticked, a permit's rows are not held to the permit's dates (`settled` in `NewScheduleWindow.tsx`:
  `several` is false, so a row sends no dates). With two or more, each permit's rows keep to its own dates. **Changed by
  Stage 1 (S6, 2026-11-25):** one permit's rows now stop at its dates once From or To reach past them.
- The several-permits plan owes ONE `/plan` item: the permit's Used figure, the finder's pick and the builder do not see
  other schedules' final time (`CLUB_SCHEDULE_SEVERAL_PERMITS_PLAN.md`, Session D review note).

**Leads from helper searches (NOT yet opened by a building session; verify before building on each):**

- "Find the time across every permit" lets the admin tick Field 1 and Field 2 only, and the row keeps its permit and
  price (`rowsFromFound`, `lib/club-schedule-permit-rows.ts`). Read from code, not run in a browser.
- Schedule From/To are not held inside the permit's dates on a one-permit schedule (a To typed past the permit's end
  cuts slots past it).
- The place-unique index is per schedule family, so two separate schedules can hold the same field at the same start;
  the builder reads bookings, never another schedule's draft or open slots. *(The index half is confirmed from the dev
  snapshot by the Stage 2 census, 2026-11-25. It is the only double-booking floor in the database, and it matches the
  same start only.)*
- Coaches read only their own team's slots; the one cross-team glimpse is the venue clash check.
- Hand back and take back need the schedule permission (assistants hold it by default); money asks need the team's
  money access; replying to a review is head coach only (`lib/coach-capabilities.ts`).
- A loss on a team that has already paid becomes a request to pay rather than a credit (`lostTime`).
- Coach notices from the scheduler are bell only; rep families are not messaged about a club slot change.
- The venue list has no parent or part-of-a-field idea. *(Confirmed by the census, 2026-11-25: `org_venue_facilities`
  has 8 columns in the dev snapshot, none of them a parent or a count.)*

## 2. Rulings (owner, 2026-11-25)

Recorded as ruled. Anything not in this table is a proposal (§3).

### 2a. Teams at the same time

| # | Ruling |
|---|---|
| R1 | **Build it as one more entry in "Add a rule"**, entered as many times as needed for different team groups. |
| R2 | **It tries; it does not guarantee.** The builder reports where it could not place a group together, and why. |
| R3 | **Same time means same place.** The teams are at the same start in the same building, each on its own field, each at full price. The bill does not change. |
| R4 | **A team's share stays the limit** (ruling 1 of `SCHEDULE_GAPS_PLAN.md`). The builder never hands a team extra time to match its partner; the report says so. |
| R5 | **No "adjacent fields".** The product does not know which fields are next to each other. |
| R6 | **A group that can never line up is caught when the rule is entered**, not at the end of a run. |
| R7 | **A hand move that breaks a group warns.** |
| R8 | **The report is per rule, and it covers "Sharing a facility" too**, if the check in Stage 0 confirms sharing falls back silently. (Confirmed 2026-11-25: it does.) |
| R9 | **The opposite, "never at the same time", is offered with it.** |
| R10 | **Named by teams only.** No mention of siblings or the board anywhere in the product. |

### 2b. Coach trades

| # | Ruling |
|---|---|
| T1 | **Two coaches' agreement moves the time, with no club approval.** The club gets one notice. This replaces "only the club can move a practice" for a trade between two teams on the same schedule. |
| T2 | **The bill follows the time**, at the rates the bill already kept: the receiving team is charged, the giving team credited, the club's total unchanged. |
| T3 | **The paid-in-full case still goes to the club's money person.** Where the giving team has already paid, the club would owe money back; that one piece is not automatic. |
| T4 | **Coaches may see other teams' times on the same schedule: team name, time and field only.** |
| T5 | **Who can agree:** anyone who can hand a practice back today, for a like-for-like swap; someone with the team's money access when what a team owes changes. |
| T6 | **What still blocks a trade:** a team in two places at once, and a field the club keeps for another group. Everything else goes through and is named in the club's notice, including a team going over its share and a broken "same time" group. |
| T7 | **A per-schedule switch** turns coach trades on or off. |
| T8 | **A coach taking an open slot nobody holds is left out.** There is no second team to agree, and ruling R4's source covers it. |
| T9 | **Like-for-like swaps are built before give and take.** |

### 2c. A schedule on part of a permit

| # | Ruling |
|---|---|
| P1 | **A schedule can run on some of a permit's fields, for a period.** ("We need the ability to do both.") |
| P2 | **A schedule can run on half of a field, case A:** the club holds the whole field and puts one team on each half, as separate slots. |
| P3 | **Case B too:** one half goes to this schedule and the other half to something else (another schedule, house league, or time the club does not hand out here). |

Case C (the club's permit is only for half the field) works today through "Half cost" and is unchanged.

## 3. Proposals (NOT ruled; each is an ask for its drawing session)

- **How P1 is done:** the Facilities ticks that typed rows already have, on a permit's rows in New schedule.
- **How P2/P3 are done:** a field in the venue list can be split into parts; every clash check knows the parts are the one
  field; a schedule row names the whole field or a part.
- **The owed "does not see other schedules" item is pulled into Stage 2**, because P3 and two schedules on one permit
  depend on it. (It is owed by the several-permits plan either way.)
- **Order:** tickable fields; halves and the same-time rule drawn together; like-for-like swaps; give and take. The rule
  counts free fields at a start, and two teams on the two halves of one field is a case it should handle, so building
  the rule before halves are settled risks rework.
- **Where the same-time rule ranks:** below the hard rules (days off, game days, shares, start and finish times, a
  team twice at once) and above the conveniences (the same field each week, rotation).
- **A team in both a sharing rule and a same-time rule:** refuse it on entry, as "a team in two sharing rules" is refused.
- **Different fields for different periods in one schedule** (Fields 1–2 in January, all six after): today only by using
  the finder twice. Whether rows get their own dates on the form is an ask for Stage 1's drawing.
- **A trade proposal lapses** if it is not answered before the practice.
- **Families:** rep families are not messaged about club slot changes today; whether a trade tells them is an ask for
  Stage 4's drawing.

## 4. Stages

Order is by dependency and rework risk. Every stage that changes a screen has its own drawing session (a Claude Artifact
page, through `/design` before hand-off) and its asks ruled before the build. Each drawing session starts in a fresh chat
from a prompt this plan carries.

### Stage 0 — Checks before any drawing (no code)
- [x] Confirm whether a sharing rule that cannot pair is reported anywhere on a draft (R8 depends on it). **Done
      2026-11-25: it is not** (§1). R8 therefore applies: the per-rule report covers "Sharing a facility". The only
      indirect sign today is the "12 · 8 shared" count on a team's row. An existing test covers the fall-back's
      placements (`tests/unit/club-schedule-engine.test.ts`, the 9U AA day-off case), nothing the admin reads.
- [x] Confirm the `holdable` drop is unreported. **Done 2026-11-25: it is unreported, and untested.** Whether the
      per-rule report names it is an ask for Stage 3's drawing. A helper lead, not yet opened: the "why" window does not
      model back-to-back days, so a seat dropped for that rule may be offered to the team that was just dropped from it.
- [x] Census every reader of a venue facility (permits, the builder, the clash checks, bookings, house league, tournaments,
      the public site) for Stage 2. Hand it to `/dba` with the two storage shapes in §5. Prompt: §4a below. **Done
      2026-11-25:** the census is under Stage 2 ("Census"). `/dba` proposes shape (B), reversing the earlier lean to
      (A), in §5. Still a proposal: the owner rules it in the halves drawing.
- [x] ~~Owner, in a browser: "Find the time" with two of a permit's fields~~ — superseded: Stage 1 built P1 on the form
      itself, and the owner checked that build in a browser (2026-11-25).

#### 4a. Prompt for the census session (fresh chat)

> Census for the club schedules plan, Stage 0's last item. Plan: `docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`
> — read §1, §2c (P2, P3), Stage 2 and §5. No code and no migration in this session: the census, then `/dba`, then records.
>
> **The question.** P2/P3 let a club split a field into parts (one team on each half; or one half here and the other
> elsewhere). Today a facility is one place: one slot, one booking, one clash. Find EVERY reader in the product that
> treats a venue facility as a place, so the storage choice in §5 — (A) a part is its own facility row linked to its
> field, or (B) a field carries a number of parts and a slot names which part — is made knowing its full reach.
>
> **Cover at least:** the venue library and its windows; permits (time blocks, facility shares, "Half cost", free time,
> Used, the permit answer, dates off); the club schedule builder (`cutSlots`, `slotRoom`, sharing, value balancing,
> keep, the place-unique index, Find the time); every clash check (`lib/venue-clash*.ts`, the database floor, house
> league's and the coaches portal's); bookings and the club calendar; house league (fields, games, practices, its
> schedules); rep-team events and the coaches portal's venue list; tournaments (diamonds/fields, the schedule
> generator, brackets); the public site and exports; the demo seeds and UAT fixtures. Decide from the schema snapshots
> and `docs/agents/db/DATA_DICTIONARY.md`, never from migration files.
>
> **Use helpers for the reading** (CLAUDE.md "Broad reading and searching go to a helper agent"): split the areas
> across parallel Explore agents; open the cited lines yourself before recording anything as fact.
>
> **Produce** one table per area in a new section of the plan (Stage 2, "Census"): reader · file:line · what it reads
> (a facility id, a venue's facility list, a facility name) · whether it assumes one facility = one place at a time ·
> what shape (A) would need there · what shape (B) would need there. Then a short verdict: how many readers each shape
> touches, and which ones are risky (money, clash floors, anything a customer is billed or double-booked by).
>
> **Then run `/dba`** on the two shapes with the census in hand, and record its finding in §5 (still a proposal, not a
> ruling: the owner rules it in the halves drawing). Note any reader that makes "Sharing a facility" and halves give
> two different bills for the same picture.
>
> **Records:** the plan (Stage 0 ticked, the census, §5), the board line `schedule-fields-trades` in
> `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (that file holds other sessions' edits: change only this block, and
> commit only it). Commit at the owner's word. Finish with a product-owner summary: how far halves reach, the
> recommended shape and why, and anything that changes what the halves drawing must show.

#### 4b. Prompt for the halves and same-time drawing (fresh chat)

> Drawing session for the club schedules plan, Stages 2 and 3 drawn together (halves of a field, and teams at the same
> time). Plan: `docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`. Read §1, §2a (R1–R10), §2c (P2, P3),
> §3, Stage 2 with its Census, Stage 3, §5 and the Open questions. **No code and no migration in this session:**
> drawings, `/design`, the asks, then records.
>
> **Why together.** The same-time rule counts free fields at one start, and two teams on the two halves of one field is
> a case it must handle (§3). Draw them as one picture so neither is built and then redrawn.
>
> **Draw** one Claude Artifact page (house layout, whole-screen before and after at true size, every highlight
> clickable). Draw each control from the component the product already ships, and use the coaches portal's written
> formatting rules as the benchmark. Cover:
> 1. **The venue list:** splitting a field into halves, and what a field with halves looks like there.
> 2. **New schedule and its rows:** a row on a whole field, on one half (P3: the other half goes elsewhere), or on
>    both halves (P2).
> 3. **The schedule grid:** a field with halves (one row with a split cell, or a row per half; draw both).
> 4. **The bill and the schedule's PDF:** what a half costs and how it is labelled, beside a "Half cost" field (case C,
>    unchanged) and beside "Sharing a facility".
> 5. **The permit's Used figure** once the builder sees other schedules' time (Stage 2's owed item), and what a booked
>    half does to it.
> 6. **The same-time rule (Stage 3's drawing list):** the rule row with "at the same time / never at the same time";
>    the message when a group can never line up (R6); the per-rule report on the draft cards and in the "Open slots
>    and short teams" window, covering "Sharing a facility" too (R8); the warning when a hand move breaks a group (R7).
>
> **The asks to put to the owner, each with a recommendation** (lettered choices, the plan's Ask style):
> - The storage shape: (B), as `/dba` proposes in §5, or (A). Explain it in what the club sees, not in columns.
> - Does a practice on half a field count as one practice or half a practice toward a team's share (Census, "the two
>   bills")? Show the season's numbers for one picture under each answer.
> - A half's price: derived as the field's price ÷ 2, and whether a club may change it.
> - Halves only, or up to four parts? Named or numbered?
> - How far halves reach: club schedules and the practices they make only, or also house-league games on club time,
>   a coach's own event, tryout days, tournaments.
> - How "Sharing a facility", house league's "teams at once" and halves relate.
> - The same-time rule: where it ranks (§3); refusing a team that is in both a sharing rule and a same-time rule; and
>   whether the report names the placements the week drops when its attempts run out (Stage 0).
> - Whether halves and the same-time rule apply to a house-league schedule unchanged (Open questions).
>
> **Words:** working words only. Halves need words that are neither "half field" / "Half cost" (case C, already on the
> bill and the PDF) nor "part" (already time added to a schedule). They go to the one `/marketing` pass per stage.
>
> **Before hand-off:** run `/design` on the page and apply its findings. **Records:** the plan (the drawing under
> Stage 2 and Stage 3, the asks), and the board line `schedule-fields-trades` in
> `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (that file holds other sessions' edits: change only this block, and
> commit only it). Commit at the owner's word. Finish with a product-owner summary: what the club would see, and each
> ask with its recommendation.

#### 4c. Prompt for round 2 of the halves and same-time drawing (fresh chat)

> Drawing session for the club schedules plan, round 2 of Stages 2 and 3. Plan:
> `docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`. Read §2, Stage 2 "Drawing, round 1: the asks" (the
> owner's fourteen rulings, the two follow-ups, and "What round 1 did not draw"), the Census (§E, house league), Stage 3,
> §5 and the Open questions. **No code and no migration in this session:** drawings, `/design`, the asks, then records.
>
> **Round 1** is `docs/projects/active/SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html`, artifact
> https://claude.ai/artifact/YTTYBE67znkupmwLYkLZRR. Round 2 is the SAME page, republished from the same file path so the
> history threads: update its tabs, show the round 1 rulings in "What you already ruled", and draw only what the rulings
> add. Keep the house layout, whole-screen before and after at true size, every highlight clickable, controls drawn from
> the shipped component, the coaches portal's written rules as the benchmark. Round 1's `/design` lessons hold (a flat
> tick list; a tick only for yes or no; hatching means a booking, dashed means undecided; the schedule page's one line).
>
> **Two follow-ups come first.** If the owner has not answered them in the chat, they are the first two asks, each with
> a recommendation: (1) does Ask 14 C widen Ask 5 to house-league time a club schedule hands out, practices and games;
> (2) may a field in four quarters also be used as halves (two quarters together) and whole. Where an answer changes a
> picture, draw both.
>
> **Draw:**
> 1. **The venue list:** the three-way choice (whole only, two sides, four quarters), now a select; locked while a part
>    is booked; the read card.
> 2. **New schedule:** a field in quarters in the flat tick list, the box's words, and (if allowed) halves of a quartered
>    field.
> 3. **The grid:** a field in quarters (up to four rows under its field, Ask 8 B), at the page's true width.
> 4. **The bill and the PDF:** a quarter on the bill (its caption reads "1 more" today) and the Split hint; the PDF with
>    a column per part at A4 width (check it still fits beside the other fields).
> 5. **House league (Ask 14 C), using helpers to read its shipped screens** (CLAUDE.md, broad reading): its Practice time
>    window with a field in parts beside its own "Teams at once" (how the two relate on a split field); where the
>    same-time rule is entered in house league (it has no "Add a rule": find the shipped home), its entry-time message
>    (R6) and its report; house-league games generated on club time on a part, and the words a part takes on the public
>    schedule page, family emails and game-day reminders.
>
> **The asks, each with a recommendation (lettered choices):** the two follow-ups if open; confirm how Asks 2 A and 3 A
> extend to quarters (a quarter counts a quarter of a practice and costs the field's price ÷ 4); the words for a quarter
> ("side" does not fit four parts); "Teams at once" beside parts in house league; where the house-league same-time rule
> lives and how it reports; anything else the drawing shows that the rulings do not settle.
>
> **Words:** working words only, for the one `/marketing` pass per stage.
>
> **Before hand-off:** run `/design` on the page and apply its findings. **After the owner rules:** run `/dba` on how a
> booking names its part (four parts, halves of a quartered field if allowed, house-league games and practices), and
> record its finding in §5 (still no migration). **Records:** the plan (round 2 under Stage 2 and Stage 3, the asks),
> and the board line `schedule-fields-trades` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (that file holds other
> sessions' edits: change only this block, and commit only it). Commit at the owner's word. Finish with a product-owner
> summary: what the club and the house-league admin would see, and each ask with its recommendation.

### Stage 1 — Pick the fields (P1)
No migration expected.
- [x] Drawing, round 1 (2026-11-25): [SCHEDULE_PICK_FIELDS_DRAWINGS.html](SCHEDULE_PICK_FIELDS_DRAWINGS.html), artifact
      https://claude.ai/artifact/CDJ5S8uoURQBf7erQSGX1V. Through `/design` (10 findings, all applied; listed on its Asks
      tab).
- [x] **Rulings (owner, 2026-11-25: "Ask 1 A … Ask 6 A. go ahead and build"):**

  | # | Ruling |
  |---|---|
  | S1 | **A list with ticks on the row**: the Facilities list the permit's form already has. |
  | S2 | **The venue's name at the end of the label line**, in quieter type, cut short when long. |
  | S3 | **The "not on this schedule" line**: only when a field the permit holds is on none of its rows; whole fields, never hours; "not on this added time" on Add time. |
  | S4 | **Each permit's card gets its own "Add hours"**; the door under the cards reads "Add hours with no permit" on a form with a permit ticked. |
  | S5 | **Rows with their own dates: not now.** A later period is Add time, or the finder. |
  | S6 | **A permit's time stops at the permit's dates**, with the line under To saying so. |
- Build facts the drawing rests on (opened in the code 2026-11-25): the control is `PickField` with `everyLabel`
  (`components/admin/kit/club/PermitWindows.tsx`): nothing ticked means every option, the first row clears the ticks, so
  the field has no required marker. The permit form's own Facilities field is the precedent ("Every facility"). The box
  naming the fields when all are in ("Fields 1–6") needs one small addition to `PickField`. The new line uses the
  card's existing hint slot (where Add time's `usedLine` renders); on Add time the two stack, so its wording names the
  added time. The reworded outer door applies in the cards branch only (`addHoursDoor` is shared with the no-permit form).
  The old place cell also carried the "No permit" note and the finder's `foundNote` lines: the note goes (the card is
  titled "Typed here"), the found notes become a hint under the field; a venue with no facilities keeps the plain text.
- [x] **Built, reviewed (`/review`, one High fixed) and committed 2026-11-25 (dev).** `NewScheduleWindow.tsx`: a card row's place is `PickField`
      (`rowPlaceOf`): a permit row offers its permit's fields at the row's venue (`permitPlaces`), a typed row every field
      there; a field the row names that the permit no longer holds stays an option so it can be unticked. A venue with no
      facilities keeps its plain name. The "No permit" note went (`rowNoPermit` deleted); the finder's notes are a line
      under the row (`.rowNotes`). `PickField` gained `labelAside` (S2) and `everyValue` (the box says "Fields 1–6").
- [x] S3: `fieldsLeftOff` + `leftLine`, under the card's name (`.cardLine`), stacking under Add time's `usedLine`.
- [x] S4: `addPermitRow` — the card's own door, after its last row: the fields the card's other rows don't use (all when
      none is left), the last row's days, hours and dates. The outer door reads "Add hours with no permit" in the cards
      branch with a permit behind a row.
- [x] Server: `permitGone` (so all three time saves) now also refuses a permit row naming a place its permit holds no time
      on (`rowOffItsPermit`, refusal `permit_facility`). `Prices` carries `held` and `venueFacilities`. **/review
      2026-11-25 (High, fixed):** only the rows the request ASKED are checked, never rows the keep rule brought back, and a
      place the schedule's own saved rows held on that permit stays allowed (`savedPermitPlaces`; the generate and
      `[scheduleId]` routes pass `{ asked, saved }`). So a permit edited after a schedule was saved never blocks a save of
      time the admin didn't touch; only a newly ticked field the permit doesn't hold is refused.
- [x] `lib/club-schedule-keep.ts` needs no change: `blockHolds` matches on the facility, so a sent schedule's narrowed row
      brings its old row back to yesterday, as the drawing's "After the schedule exists" says.
- [x] The bill: nothing changed. Test: 2 of 6 fields bills 30 slots × 1.5 h at the permit's hour, not its cost.
- [x] S6: `permitRowDates` — with one permit a row follows From and To as before UNLESS they reach past the permit, then
      it carries the permit's dates (a saved row with none in Settings… gets the same stop, looked up by its permit). Line
      under To: `toStopsAt`; under From, typed before the permit's first day, `fromStartsAt` (/review: the rule clips both
      ends, so both are said). ⚠ A sent one-permit schedule whose To already ran past its permit loses those slots the next
      time its Settings… is saved (time the club doesn't hold, the ruling's reason).
- Tests: `tests/unit/club-schedule-pick-fields.test.ts` (15). Help: a new sub-topic, "A schedule on some of a permit's fields" (`club-schedules-t-fields`, `lib/help-content/org.tsx`). Owed: the `/marketing` pass on the new phrases and a browser walk.

### Stage 2 — A field in halves, and the builder sees other schedules (P2, P3)
Migration first. Drawn together with Stage 3.
- [x] `/dba` on the storage shape (§5): proposes (B), 2026-11-25; the owner rules it in the drawing.
- [x] Drawing, round 1 (2026-11-25), Stages 2 and 3 together: [SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html](SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html),
      artifact https://claude.ai/artifact/YTTYBE67znkupmwLYkLZRR. Through `/design` (20 findings, listed on its Asks tab;
      all applied except: no separate Today frame where only one hint or the arithmetic changes (the bill, the Permits
      row; said on the drawing), and one reported for the register owner, below). Its fourteen asks are below
      ("Drawing, round 1: the asks"), **ruled by the owner 2026-11-25** (Ask 4 B and Ask 14 C against the recommendation).
- [x] Drawing, round 2 (2026-11-25): the SAME page and artifact, republished so the history threads (round 1 is in its
      version history). Draws what Ask 4 B and Ask 14 C add; its eight asks are below ("Drawing, round 2: the asks"),
      **ruled by the owner 2026-11-25, all eight as recommended**. Through `/design` before hand-off (findings on its
      Asks tab).
- [x] The owner rules round 2 (2026-11-25: all A).
- [x] `/dba` on how a booking names a part (four parts; the halves A–B and C–D of a quartered field, Ask 2 A;
      house-league games and practices on club time, Ask 1 A; a split locked while any part is booked, Ask 7 A),
      recorded in §5 (2026-11-25): a four-bit mask in quarter units, 0 = whole; the place floor becomes an exclusion
      constraint; the same five tables. Proposed; the migration session builds on it (Finding #55).
- [ ] **The build, five sessions (2026-11-25):** [SCHEDULE_PARTS_STAGE2_BUILD_PROMPT.md](SCHEDULE_PARTS_STAGE2_BUILD_PROMPT.md).
      2A the database, the shared part helpers, every clash check and the venue list's split · 2B New schedule, the
      slots, shares, the grid and the bill · 2C Send, the coaches portal, the calendar and the PDF · 2D other schedules
      and the permit's Used figure · 2E house league, then the stage's close (words, help, review, walk) and Stage 3's
      prompt. The checklist items below are built across them.
  - [x] **2A built 2026-11-25** (mig 541, applied to DEV 2026-11-25; applied to prod 2026-11-27 — `MANUAL_PROD_STEPS.json`).
        Re-count first: dev 0 overlapping same-place pairs among 1,516 slots and 0 slot-made rows off their slot's field
        (385 rep events, 7 practices, 64 games); prod 0 of each. `/dba` pass on the text: apply as-is, one clause taken
        (`FOR SHARE` on the legality read, so a split change racing a booking waits for it). Proof
        `scripts/schedule-parts-floor-check.sql`, rolled back, 17 of 17. Built: `lib/field-parts.ts` (legal masks,
        `partsOverlap`, `partFactor`, the words; pure, imports nothing); the 23P01 mapping and `partGone` words in
        `floorRefusal`; the clash rules `clashKindOf` and `placementsShareSurface` compare (field, part) through
        `partsOverlap`; the clash pool selects `section_mask` on rep events and house-league games and practices; the
        Venue library's split select, its locked line and the read card's "Four quarters, A to D"; the route refuses a
        locked split in words first. **Four things the code decided, said out loud in the session:**
        (1) the floor ignores removed slots (`WHERE removed_at IS NULL`): `club_schedule_save` keeps a moved slot's old row
        on a FINAL schedule until Send the changes, so counting it would refuse every overlapping move until the club sent;
        (2) it is `DEFERRABLE INITIALLY DEFERRED`, not IMMEDIATE-and-deferred-in-the-save: the save inserts a moved slot
        before it removes the old one and extends `ends_at` row by row, and every writer is one RPC = one transaction, so no
        function body was copied; (3) no new `ends_at > starts_at` CHECK — `club_schedule_slots_window` already holds it
        (the §5 note read the snapshot wrong); (4) **owner ruling 2026-11-25 (asked in the session, "Upcoming only"): the
        split lock counts only bookings still to come** (a live slot not yet ended, a schedule not yet over, an uncancelled
        event, practice or game not yet ended). A past part never locks the field for good; if the split later changes, the
        past booking reads in quarter words ("quarters A–B"). The locked line says "bookings", not the drawing's
        "practices", because a house-league game on club time can hold a part too (for `/marketing`).
        **Owed to later sessions (from `/dba` and the build):** 2B — readers that build `facilityIds` from a block's rows
        de-duplicate once a block names parts (`lib/club-schedule-server.ts:272`, `:1142`, `lib/permit-lookup.ts:170`,
        the venues route's held check), and `club_schedule_save`'s match-by-start lookup (mig 494 `:155-159`) must add the
        mask; 2C — the coach live-check body and `clashesForSavedRepEvents` carry the part once a coach's screens show
        one (they read 0 today, which over-reports); 2E — `league_games_record_change` (mig 539) compares the field but
        not `section_mask`, so a game moved from side A to side B would not count as news to families, and the
        house-league callers of `placementsShareSurface` pass the part (`lib/league-schedule-conflict.ts`
        `toPlacementSource` and `LeagueBooking`, and the routes that build `bookingOfLeagueRow` rows). From `/review`
        (2026-11-25, all Low, accepted for now): the library read asks the lock once per split field (a set-returning
        function if a club ever splits many); a page open since another admin changed a split writes its old split back on
        an unrelated save (last write wins, as names do; the lock stops it once a part is booked); after a refused
        `split_locked` save the window keeps the new choice with the refusal's words (could reset the row). `/review` also
        taught the club calendar's three reads the part (it was in area D). Close a place needed nothing: a field-level
        closure compares the field only, which covers every part (start condition 3).
  - [x] **2B built 2026-11-26** (mig 544, `club_schedule_save` re-made: a row's facility rows per (field, part), the slot
        lookup and insert carry `section_mask`; `/dba` on the text: apply as-is, one nesting nit taken; rolled-back dry
        run with `scripts/schedule-parts-save-check.sql`, 8 of 8; **applied to dev 2026-11-26** at the owner's word ("apply
        544 to dev"), read back + the proof re-run on the applied function, 8 of 8; prod pending, ORDER after 541, before
        the 2B promote — `MANUAL_PROD_STEPS.json`).
        Built: `ScheduleBlock.parts` and `Slot.sectionMask`; `slotKeyOf`/`slotPosOf` carry the part (a whole field's key
        is unchanged); `cutSlots` cuts one slot per ticked part and never two on overlapping ground; ONE weight,
        `slotWeight(share, facility, mask, permit)`, at every weight site (the several-permits guard test now holds it);
        the share counts a slot's size (`seatCounts.units`, quarters as the grain when the time has parts, a top-up for a
        team that landed on smaller slots than its quota assumed, `balanceValue` never swaps two sizes); `heldSlots`,
        `familyClashes`, `slotsWithPinned` and `blockHolds` compare the part; `blockPlaces` reads each field once
        (`readScheduleTime`, `scheduleList`), `permit-lookup` de-duplicates; `readClubPlaces.sectionsOf`; New schedule's
        tick list (`tickOptions`, `resolveTicks`, `rowPlacesWords`), the grid's part rows (`placeRows`, `slotPlaceName`),
        the bill's "quarter-field slots" and the Split hint's "or one side" / "a quarter". Tests:
        `club-schedule-parts` (16: both drawing pictures to the cent, the cut, the hand move, "no split = identical"),
        `club-schedule-pick-parts`, `club-schedule-grid-parts`; every existing scheduler test unchanged.
        **Said out loud in the session:** the drawing's quarters picture says today's four-way sharing reads "10 short";
        the code says 3 (units, rounded up). A team on parts now reads its shortfall in its own slots ("30 of 40", as
        drawn); sharing's figure is unchanged. The venues route's held check needed nothing (`limit(1)`: any row is held).
        **`/simplify` + `/review` 2026-11-26 (before the commit):** one home each for the part order (`maskRank`), the
        cut's order (`slotOrder`, shared with the kept merge), "same place?" (`samePlace` at every clash reader), the key
        suffix and the optional part (`maskSuffix`, `maskProp`); `teamSlotSizes` once per read. Fixed: under "A set
        number a week" a team on parts was handed its number ÷ its slot size (2× on sides, 4× on quarters — the number
        counts practices; test added, proved failing on the old line); `topUp` now keeps the week's cap; the last pass
        never spends past its budget on a part; with parts a quota rounds down (`topUp` fills); the drafts step names
        the part ("Field 1 side A"). **Open, found by `/review`, parts only:** prime time under "A set number a week"
        with parts mixes units and practices (`shareTargets` grain, `needsFor`'s prime block) — a design call; the
        house-league reads of a club schedule (`league-club-schedule*`) and league-time counting (`league-time*`) don't
        carry the part (2E); free time reads a part as the whole field busy; the schedule page's after-a-move span
        matches on the field, not the part; the bill's Split hint names a side by size, not price, on a "Half cost"
        field; two rows naming side A and side B at one time are refused (`overlappingBlocks`, by design today); the
        save proof covers draft schedules only (a final whole→parts re-save is unproved).
        **Owed to later sessions:** 2C — the coach's hand-back series key (`lib/club-schedule-coach.ts` `placeKey`) and the
        PDF cell (`lib/club-schedule-document.ts:160`) carry the part; Send writes it on the practice. 2E —
        `lib/club-schedule-league-plan.ts` `sig` carries the part. `/dba` advisory, BUILT at the owner's word 2026-11-26 ("build
        the dba index on the slot lookup then apply to dev"): mig 545 `club_schedule_slots_schedule_idx` on (schedule_id,
        org_venue_id, starts_at) — the table had no index starting with the schedule; applied to dev 2026-11-26, the save's
        lookup plan reads it (Index Scan); schema-visible, so `check:migrations` tracks it to prod (no order: any time). For `/marketing` (2E): the sharing rule's "half facilities"
        sentence names case C fields only; a part is never shared but is not called a half facility.
  - [x] **2C part 1 built 2026-11-26** (mig 546, `club_practices_write` and `club_schedule_apply_changes` re-made from
        the live bodies: a practice Finalize or Send the changes writes, reinstates or moves takes its SLOT’s part, never
        the payload’s; a house-league practice or game the send moves takes its slot’s part, said to the owner out loud
        (round 2 Ask 1 A); a catch-up for practices already on a part slot (0 rows on dev and prod). `/dba` on the text:
        the bodies differ from the live ones only by the part lines; the catch-up skips a part its field no longer offers.
        Rolled-back proof `scripts/schedule-parts-send-check.sql`, 12 of 12; **applied to dev 2026-11-26** at the owner’s
        word (“apply 546 to dev”, and again for the revision after `/review`), read back + the proof re-run on the applied
        functions, 12 of 12; prod pending, ORDER after 541 and 544, before the 2C promote — `MANUAL_PROD_STEPS.json`).
        Built: the PDF’s column per (field, part) and its split of a day too wide for the page into tables, each field
        kept with its parts, never a column dropped (`PdfGroupSplit` in `lib/export/pdf.ts`, `splitOf` on the shared day
        document); the workbook’s “Field 1, quarter A” and By field a row per part; the calendar file’s place; the club
        calendar and its CSV; `clubPlaceWords` (the one home for a coach line’s place) on the review card, the hand-back
        Sundays and the late-ask offer; the hand-back series keyed by the practice’s part; the schedule page’s after-a-move
        span and Facility filter. Tests: `club-schedule-parts-paper`, `pdf-export-contract` (the split).
        **`/simplify` + `/review` 2026-11-26 (before the commit):** one home for a slot’s place with its part
        (`slotPlaceWords`; the screens’ `slotPlaceName` calls it); the split said where the day is built. Fixed: a
        house-league game the send carried to another part of the same field kept its old part (the plan writes no move
        for it; the function now sets it, proof P11); a Finalize of an ended schedule whose field was split anew was
        refused (written as the whole field now, P12); the schedule page’s hand-back callout named the field without the
        part; a split table’s heading could run off the paper; a table of idle fields printed no rows.
        **Accepted, found by `/review`:** the hand-back series reads the chosen practice’s part from its slot, so 546 goes
        to a database before the code does; proof P07 runs a copy of the catch-up statement, not the file’s.
        **Owed to 2C part 2:** (a) the send’s email place words (`placeOf`, `changePlaceOf`, `patternsFor` through
        `clubPlaceWords`) and Finding #56 (a gained shared slot’s hours at its share: `gainedSlots` carry the slot’s real
        `teamIds` via `billSlotsOf`, `gainedMinutes` = `pricedMinutes(…).get(t)`), both in `lib/club-schedule-send.ts`;
        (b) every coach and family place word (about 25 readers): teach the two shared readers, `mapRepTeamEvent` /
        `getRepTeamEvents` (`lib/db.ts`) and `EVENT_COLUMNS` / `toEntry` (`lib/family-view.ts`), the event’s part and its
        field’s split, then append the part in the place helpers they feed (`ScheduleEventSheet`, `practicePlaceLabel`,
        `feedPlace`, the schedule calendar export, the family `placeLabel` and `family-team-schedule`) — read at read time,
        never stored text, since the Venue library rename cascade rewrites `field_number`; (c) a side-only move trips no
        family “schedule change” notice (the coach event route watches `location` and `starts_at`), and a house-league
        practice or game that changes only part is told to nobody; (d) the club calendar’s clash line names the other
        booking’s field without its part. **2E:** the house-league season calendar and public schedule say no part
        (`lib/league-season-calendar.ts`).
  - [x] **2C part 2 built 2026-11-26** (no migration; the owner’s go 2026-11-26: “go ahead with (a)–(e), no family
        notice”). (a) Send the changes’ email: the pattern lines (`patternsFor`, now through `clubPlaceWords`) and the
        moved / gains / loses lines (`changePlaceOf`, through the new `clubFieldWords`, the one home `clubPlaceWords`
        also calls) say the part: “Prospect Park · Field 1, side A”. **Finding #56 addressed:** a gained slot carries
        every holder on it (`billSlotsOf([g], …)`), so its hours (`splitValue`) are the team’s share (`pricedMinutes`);
        the correction’s amount was already right and does not move (house league on a slot counts as the bill counts
        it). The send’s clash count (`checkWritten`) now reads each practice’s `section_mask`: side A beside side B is
        no clash. (b) **The two shared readers:** every read the coach mapper turns into an event asks for its field’s
        split (`REP_EVENT_SELECT` = `*, facility_split:org_venue_facilities(sections)`, all 11 sites, a census guard
        holds it); `RepTeamEvent.sectionMask` / `fieldSections`; the family reader likewise (`EVENT_COLUMNS`,
        `FamilyScheduleEntry`, optional; absent on house-league entries). Words: `eventFieldName` (field-parts,
        `EventPart`) and `eventSurfaceLabel` (sports: the sport’s word plus the part), at the event sheet’s Where, the
        team’s next-up card, the game-day chip, the practice plan’s where-line and its printed sheet (live and the
        closed-season page, whose read route passes the two fields), the calendar file and subscribed feed (coach,
        family, public: `feedPlace`), the coach’s CSV/XLSX Field column, the family team schedule and family home, and
        the restricted form’s “From the club” Where line (the schedule page passes the part on `editing.club`). Seven
        places name only the park, never the field (practice and lineup hubs, helper home, public team page, club
        website games, the family change notice, the availability reminder): left as they are. With no split field
        every place reads byte-for-byte as before (tests). (c) **Owner ruling 2026-11-26: a side-only change tells
        families nothing**, as a field change at the same park already doesn’t (the coach event route’s standing rule:
        a family hears a new time, a new park, called off, back on); the coach is told: the send’s email counts a
        side-only change as a move and names both sides (test). A house-league practice or game changed only in part is
        told to nobody (`planLeagueChanges` sees the same venue, field and time; `league_games_record_change` compares
        the field): **2E’s**. (d) The club calendar’s clash line names the other booking’s part, joined as a
        booking’s own line joins it (`partProp`). (e) Found in the session: a coach-side field write is the whole field
        (`updateRepTeamEvent`, the series edit), so a cancelled club practice a send left detached from its slot can be
        moved onto a field that isn’t split without the database refusing it; an edit or a re-import that leaves the
        field alone keeps its part (the route and the import pass the stored one). Tests:
        `club-schedule-send-parts` (8), `schedule-parts-readers` (15); `coach-tournament-games`’s fixture and
        `club-website-stage1-live`’s column order kept.
        **`/simplify` + `/review` 2026-11-26 (before the commit):** one home for “park · field, part”
        (`clubFieldWords`) and for an event’s field words (`eventSurfaceLabel`); `feedPlace` takes the event; the
        two misses `/simplify` found (the form’s “From the club” line, the send’s clash count) built; `/review`: an
        unchanged field kept its part (fixed), whole fields not trimmed (fixed), house league on a gained slot tested.
        **Accepted:** a series edit resets each date’s part (a series names one field for every date); the feed line
        reads “Field 1, side A, 1 Park Rd” (two commas); the house-league writers (`lib/db.ts` league practices and
        games) still keep a part when their field changes, harmless until house league carries parts: **2E’s**.
        **`/legal` 2026-11-26:** no finding. The send email stays the club’s service notice to its own coaches
        (`CASL_LATE_BILL_EMAIL.md`, `CASL_COACH_GROUP_EMAIL.md`, both unstale; a part word adds no offer or link); no
        new data about a person; no notice sent is never a CASL exposure, and no help article or policy draft promises
        families a notice for every change (the coach help’s “field changed” line is a tournament organizer’s game).
        ⚠ **Release order, sharper now:** every coach and family schedule read asks for `section_mask` and the field’s
        `sections`, so **541 must be on a database before this code is** (a read fails outright without it, where the
        old `select('*')` did not). Production order unchanged: 541 → 544 → 546 before the 2B/2C promote.
  - [ ] **2E split in three, said out loud 2026-11-26:** the census counted 7 house-league readers; the code has about 40
        (6 database functions and about 30 readers that say or compare a house-league place). Part 1 = the part travels
        and is respected; Part 2 = every place word (admin, public, coach, email, calendar, export); Part 3 = the stage's
        close (`/simplify`, `/review`, `/marketing`, `/docs`, the board, the walk) and Stage 3's prompt.
  - [ ] **2E part 1 built 2026-11-26** (mig 552, re-made from the live dev bodies: `league_games_generate_save` and
        `league_practices_hand_out` write the SLOT's part, never the payload's; a part slot holds ONE practice at a time
        whatever Teams at once says (round 2 Ask 5 A; the refusal names 1); `league_game_snapshot` carries
        `sectionMask`; `league_games_record_change` counts a part change as a change of place (round 2 tab 8), which now
        also reaches mig 546's carry; `league_game_undo` puts the part back (a part the field no longer offers is the
        whole field); `league_game_club_write` writes `section_mask` when the patch names it; a catch-up runs first (0 rows
        on dev; prod has no house-league rows). `/dba` on the text: apply with changes, all taken (the refusal's number,
        Undo after a re-split, the prod-steps entry); one accepted: when a facility is cleared the `after` snapshot shows the
        old mask beside no field (the recorder sorts before the mask check; the row ends at 0). Rolled-back dry run of the
        migration with `scripts/schedule-parts-house-league-check.sql`, 9 of 9 (it caught a type fault in Undo, fixed).
        **Applied to dev 2026-11-26** (the owner's go: the "2E part 1, finish" prompt), the live functions read back equal to
        the file, the proof on the applied functions 9 of 9; re-applied the same day after `/review` (below), 11 of 11, and
        2A's `schedule-parts-floor-check.sql` 17 of 17; applied to prod 2026-11-27, after 541 and 546.
        Built: Practice time keys a side as its own place (side A and side B at one clock were ONE part, and the second
        slot was silently dropped); the time row folds "Field 1 in two sides, Field 3" and counts a side at half (9 hours
        stays 9); the line "Field 1’s sides hold one team each. Teams at once is for whole facilities." only when the time
        has a part; House league's time and the hand-off bell key and count a part the same way; generated games and the
        stored line carry the part ("Milton Sports Dome — Field 1, side A", a comma, never a second dash —
        `formatPartLocation`); every house-league clash check passes the part (`LeagueBooking.sectionMask`, the booking
        pool, Schedule health, the season calendar, the live check, the generator); the game-to-slot match keys by part;
        a hand edit keeps its part on its own field and is the whole field on another (`keptPart`, inside
        `resolveLeagueVenueSelection`, so the stored line keeps ", side A" too); the venue rename writes one line per
        part; the club's Send the changes moves a house-league game or practice to the other side as a move (2B's owed
        `sig`) and its words name both sides; the Tell step's told snapshot remembers the side (`m`, absent when whole);
        the league admin's view of a club schedule draws a part's row under its field. `getOrgPlaceNames` reads each
        field's split (for Part 2's words). Tests: `house-league-parts` (30), `league-schedule-health`'s row test gains
        the part; every other related test unchanged.
        **Said out loud in the session:** (1) a league admin on the club's schedule may place a game only on its
        division's game time; a hand-placed game is on a whole field, so on a field whose game time is all sides a league
        admin can't add a game there by hand (refused "outside the time"). Follows Ask 1 A (house league never splits a
        field); an owner question if it bites. (2) A club send that only changes a published game's side now waits in
        Changes to send as the club's change (families hear it as a place change), where 546 said nothing.
        **The two shared files** went in as one change each, the other session's edits left uncommitted:
        `place-closures-guard.test.ts` counts only migrations that TURN `league.quiet_link` on (552 re-makes the recorder,
        which reads it), and `MANUAL_PROD_STEPS.json` has 552's entry. That guard reads only `$$`-quoted function bodies,
        so it still reads 539's recorder, not 552's; `house-league-parts` holds the "Link both" rule on 552's.
        **`/review` 2026-11-26** (high-risk, four lenses; no Critical or High). Fixed: a score could not be saved on a game
        whose field had since been split differently (an error; the club-write function names the field and part on every
        save) — `section_mask_check` (541's, all five tables) now judges only a NEW field or part, in 552; a hand edit on
        such a booking puts it on the whole field and says no part (`keptPart` takes the field's split); the live clash line
        keeps an edited practice's part, as the save does; a club send re-timing both sides together keeps each on its side
        (the pairing broke the tie on slot ids); two stale dictionary lines, the snapshot's keys and one SQL comment.
        **Accepted:** a venue rename skips an upcoming CANCELLED booking on a part its field no longer offers; Undo puts the
        stored line back with its old part words after such a re-split (the booking is the whole field); two finalized
        schedules showing one ground could each hand it out; Schedule health counts two sides as one place and a practice
        run alternating sides reads "Every Wednesday"; rows 546 put on a part before this change read changed once (none on
        dev, no house league on prod). ⚠ **Part 1 does not go to production without Part 2:** a move from side A to side B
        is now news while the emails and Changes to send still say "Field 1" for both.
        **Two owner questions from the review (not built):** (A) the hand pickers offer whole fields, so on game time that
        is all sides a league admin can neither ADD nor MOVE a game there (said (1) covered adding only), and an owner or
        admin moving a side-A game to side-B time saves it still labelled side A (or meets a clash on side A while side B
        is free); (B) Send the changes can put two house-league practices on one side (a whole-field slot with two teams at
        once changed to sides: the pairing carries both onto one, nothing checks the one-team rule there).
        **RULED 2026-11-27 (the 2E part 2 session), both as recommended:** (A) the side follows the time; (B) one per side,
        extras unplaced, and (said out loud: B needs a database change) "build it now". Built in 2E part 2, below.
  - [ ] **2E part 2 built 2026-11-27** (mig 553 **applied to dev 2026-11-27** at the owner's word — "apply 553 and commit" — the live function read back equal to the file; prod pending, ORDER after 546). **The two rulings first:**
        (A) a hand-placed game takes the side of its division's game time it lands on — its own part when that time is there
        and no other game holds it, else the first free part in the one order, else the first (the booking check then refuses
        it by name); a move from side A onto side B's time is side B, a whole field picked onto side time is side A
        (`placeGame` + `gameSlotsAt`; the edit route now places BEFORE the booking check, so the check reads the side it lands
        on, and re-words the stored line, `onPart`); the window's live line asks the same (`divisionId` to the live check).
        The pickers still offer whole fields (round 2 Ask 1 A holds). (B) Send the changes keeps one team a part: the first
        practice keeps the side its use went to, the next takes a free part beside it (same field, start and end, house
        league's since the last send, no use), which becomes the same division's practice time (`p_league.copies`, mig 553:
        `club_schedule_apply_changes` re-made from the live dev body, equal to 546's, plus loop 1b; `/dba` 2026-11-27: apply
        with changes, both taken — `on conflict do nothing`, the part proven the same field, start and end; a rolled-back
        dry run compiles); one with no part left is cancelled, said with the send's existing "cancelled" words (no new
        sentence; the option's "needs a new time" was working words — /marketing's call in Part 3).
        **Every place word carries the part** ("Milton Sports Dome · Field 1, side A"; a comma, never a second dash or dot):
        the season calendar's `where` (`part`; the admin schedule, the public schedule page, Find), the admin list's practice
        night (side A and side B are two places, folded "Field 1, side A and side B"), the tray's and Schedule health's
        place (a clash names the side only when both bookings are on it), both family emails (`placeTextOf`, now pure), the
        club website's game lists, Find's next line, the cross-program clash line (shared with rep teams: the booking's own
        part), the house-league coach page and the coach calendar (`placeNamer`, moved to a pure module). Left on the stored
        line, which carries the part for every row written since 552 (no part row existed before it: 0 on dev, no house
        league on prod): the CSV/XLSX/ICS exports, the practice window, the coach feed's practices and `readTeamPractices`.
        The Generate games window already counts each side as its own slot. Tests: `house-league-parts` (+9: both rulings and
        the migration's text), `house-league-parts-words` (8), `house-league-parts-coach-family` (8), each with the "no split
        = identical" case; two guards brought along (the club website read's import list gains the pure `field-parts`; the
        live check ties its new `divisionId` to the season, plan I01).
        **`/review` 2026-11-27** (high-risk; no Critical or High; full `npm test` 0 failed). Fixed: a failed read of taken
        game time no longer reads as every part free (and the live check takes only a uuid game id); the edit route never
        writes a part beside the old words (refuses instead); the live check's refusal words name the side it chose.
        **Accepted:** a league admin's move that is both off the division's time and a clash now says "outside the time"
        first (both refused); the coach feed's practices, `readTeamPractices`, the exports and the two windows show the
        stored line, true for every row since 552 (none before it); two different facility names that read the same fold
        in a practice night's places.
  - [ ] **2E part 3, the stage's close (2026-11-27).** Owner: "Seams only", "Fix both now", "Yes, write it" (the walk).
        **Scope, said out loud before the work:** the stage's diff is ~9,000 lines over ~140 files and every session had
        run `/simplify` and `/review` on its own lines, so the whole-stage passes read the SEAMS between sessions (one home
        per word, the five migrations' order, "no split reads as before" across every surface, the accepted items added up).
        **`/simplify` (cross-session):** one rule for the part an edit keeps (`keptMask`, field-parts; the house-league
        `keptPart` calls it) — the coach's event edit and re-import kept a part without asking whether the field still
        offers it (a behaviour gap, now the whole field, as house league reads it); one home for "Park · Field 1, side A"
        (`parkFieldWords`, field-parts) in place of `placeNamer`'s and `placeTextOf`'s own copies and three inline ones
        (the club website's game lists, the league admin's club-schedule view, the schedule page's clash pool). Not taken:
        `samePlace` at three hand-written same-place checks (each sits inside a "both name a field" branch, so each is
        already `samePlace`'s rule; a swap would change nothing); one type for the five place-name map shapes (touches every reader for no change a person sees).
        **`/review` (three seam lenses: words across surfaces, data and release order, closures; no Critical or High).**
        Fixed: **the club calendar said a house-league part twice** ("Milton Sports Dome · Field 1, side A, side A": it
        reads the facility from the stored line, which carries the part since 552, and adds the part from the mask) — the
        line's part words are taken off (`withoutPartWords`) and the mask says it once; `MANUAL_PROD_STEPS.json`: 552's
        ORDER now names 539 (552's recorder is 539's plus the part; 539 re-run after 552 silently drops "side A → side B is
        news") and 541's entry says never to re-run it after 552. The plan's "a read fails outright without 541" was half
        true: reads through the paging helper throw, but the house-league booking check reads a failed pool as empty and
        every save carries on (`checkLeagueBookings`, the shipped 9d-2a policy, not Stage 2's; only Generate refuses), and
        without 544, 546 or 552 the functions take no part and store the whole field — the release order is the only guard.
        **Accepted:** the send's carry of a game to another part of the same field (no move written) updates the part,
        not the stored line, so the exports and calendar file can say the old side until the next write — only where the
        plan wrote no move, which since 2E part 1 counts a part change as a move (the calendar now reads the mask, so it is
        right there); clash words in the venue-clash line name the other booking's field without its part (the club
        calendar's carries it); an archived venue's part rows can say the part twice after an edit; a cancelled booking
        un-cancelled after a re-split keeps a part its field no longer offers (read in quarter words, as ruled 2026-11-25);
        the verify queries for 541, 546 and 552 prove the functions exist, not every change; closures compare fields, never
        parts, by design (a field-level closure covers every part; the closure emails name the field).
        **2D design check P1 and P2 fixed** (owner: "Fix both now"): a draft card is a box holding its pick button (its name
        and score) with the measures as the button's description, the button's cover keeping the whole card pressable;
        Find the time's rows carry table roles with a read header (`TABLE_EXCEPTION_REGISTER.md` K-33).
        **`/marketing` (the one pass):** every Stage 2 word kept, three rulings (owner 2026-11-27, all as recommended): a comma
        for one booked place everywhere, "waiting to be sent" in the Used note, "cancelled" kept (the Words section, below).
        **`/docs`:** split fields in the Venue library (`#venue-library-t-split`), Schedules (`#club-schedules-t-parts`,
        `#club-schedules-t-held`, the 2D notes folded in), Permits (`#permits-t-held`), house league
        (`#house-league-time-t-sides`) and the coach's club practice; the stale "a second schedule isn't told" note corrected.
        **`/legal` not triggered** (no new email, nothing new collected; a part only joins the place words) and **`/accounting`
        not triggered** (customer bookkeeping), said so the owner can disagree. **Walk §581** published
        (https://claude.ai/artifact/5Es159enb523YWCApKPDBp, 50 steps; fixture `.probe/schedule-parts-walk/fixture.mjs` on dev,
        teardown after). **Stage 3's build prompt** written under Stage 3. Tests: 5,552 of the related tests pass; typecheck clean.
- [x] **Walk §581 passed 2026-11-27, 50 of 50** (owner: "that walk is already done"; the ledger holds the detail).
- [x] **Faults found by the walk’s check, fixed 2026-11-27** (owner: "can you check and fix those 3?"; tests
      `tests/unit/schedule-parts-walk-faults.test.ts`). **1 (serious, predates Stage 2, in the 11-24 release’s code):** a
      schedule’s own house-league **games** held its time (only practices carried their slot), so a regenerate dropped
      those slots from house league and Send the changes would move or take off the games and could cancel practices. The
      pool now reads `league_games.slot_use_id` (`gameSlotOf`) and the builder leaves its own out; the clash rule is
      unchanged. Reproduced on dev through the real read: 6 of the walk schedule’s slots held against itself before, 0
      after. Production counts the same day: no club schedules and no game on club time, so no one was affected. **2:**
      Generate games said a side’s share as the game length; a time part now carries `slotMinutes`. **3:** Find the time
      read the form’s own side as the whole field. It keeps the part (`placesHeld`, `lib/permit-time.ts`), and so that the
      found side can be saved, two rows on different sides of one field at one time are no longer refused
      (`overlappingBlocks`) and two permits’ settling leaves the other side (`settleOverlaps`); the keep rule still trims
      by field, as before.
      **`/review` before the commit (2026-11-27; four lenses, then one over the fixes).** Fixed: **High**, leaving a game
      out entirely let a slot cut shorter than its game (or a game hand-extended past its slot) give the next slot to a rep
      team: an own game now never holds its own slot, holds any other it runs into while its slot stays, and holds nothing
      when its slot goes or no end is stored (`heldSlots`, `ownGame`); a family member's game stays an ordinary booking; the
      keep rule compares by side for a row holding its own past, so an untouched side row is no longer split in two (this
      replaces "trims by field, as before" above). **For the owner:** a regenerate is still a fresh hand-out: an unlocked
      slot with a saved game can go to a rep team, and Send then moves the game with house league's time or takes it off,
      as it does practices (lock the slot to keep it). **Ruled 2026-11-27** (owner: "I agree with your recommendation on
      1"): a regenerate keeps any slot that has a saved house-league game. **Then (owner: "yes to both, build now"):** a
      slot with a house-league practice is kept the same way; when the new hours no longer have that time it works as a
      locked slot does (not kept; Send moves what is on it with house league's time that week, or takes it off).
      **Built 2026-11-27:** `savedForHouseLeague` (a game not cancelled or postponed, a practice not cancelled, on a slot
      house league holds), read by the drafts (`buildEngineInput`) and the regenerate save, never stored as locked; the
      regenerate question says how many stay and how many the new time no longer has; the help says it. Not kept once
      house league is unticked in the settings; taking a permit off is not a regenerate. Checked on dev through the real
      reads, nothing written: 22 of the walk schedule's 48 slots kept at the same hours, 0 kept and 22 reported when the
      hours move 30 minutes. The drafts step shows a kept slot with the lock mark, as it does a locked one. Accepted: a
      game saved between the drafts and the save still keeps its slot, so a team the draft put there gets one fewer.
      The two new sentences have had no `/marketing` pass; not browser-checked.
      **`/review` before the commit (four lenses, then one over the fixes).** Fixed: a slot dropped and not yet sent was
      not kept when new hours brought its time back (three lenses; now kept, never locked, `leagueKeptSlots`); a saved
      practice running past a shortened slot did not hold the next one (practices now follow the games' rule, by the slot
      they sit on: `home`, replacing `ownGame`); "replaces every slot nobody placed by hand" beside the new line (the
      drafts step and the question now say what isn't kept); the help named neither the unticked case nor "still to come";
      tests that passed with the feature removed. **Accepted:** the draft/save race above; a slot dropped earlier and now
      in the past can count as "isn't in the new time" with nothing left to move; a practice past a shortened slot is not
      moved by Send, and the next slot is held only with "never over a booking" on (locked slots the same). **Open:**
      whether a schedule with house league unticked should keep such slots (built: not kept; the question says nothing
      about them).
      **Accepted:** a game that already started today no longer holds its slot against a regenerate (practices the same);
      Send does not move a game left running past a shortened slot (practices the same). **Older limits, not fixed:** Find
      the time offers no side when the form's other side covers only part of the permit's hours, and a found whole-field
      row can span time the form holds, which the save refuses; two permits sharing one side, the later row naming both
      sides loses both on those days. Typecheck, lint, spelling, the automatic checks and the related tests pass; not
      browser-checked.
- [x] **2D design check, applied 2026-11-26** (owner: "I agree with your recommendations", both asks of
      `claude.ai/artifact/EVyadHYH81Ga9zMtaNNwyq` as recommended; source `SCHEDULE_PARTS_2D_DESIGN_CHECK.html`): the Used
      line is the Use band's one note, total first (`heldUnusedWords` over the whole list; the workbook one note too);
      a draft card says only its count and the other draft, the rule once in a warning notice above the cards
      (`foundDraftRule`, only when a draft has such slots); Find the time's rows say the tick list's words (`tickLabel`,
      shared with `tickOptions`); its count line reads the reading's own `places` and ground-once `freeMinutes` (a part
      adds its minutes only on a day no row over its ground counts). Tests in `schedule-parts-other-schedules`.
      **Help:** the drafts-step notice and the finder's row words fold into the 2E `/docs` pass.
      **2D built** (no migration): the builder leaves out another schedule's final time and warns on another draft's, by
      part; Find the time offers a split field's sides and quarters and counts other schedules' final time as taken; a
      permit's Used counts a part by its share and the note says what of Unused the final schedules hold; the three
      readers share one read of every schedule's slots (`lib/club-schedule-others-server.ts`).
      **`/simplify` + `/review` 2026-11-26 (before the commit):** one shape for a slot as read, and a narrower read (the
      window bounded on the start; the schedule page and the permit window read final slots at their own places); one
      "held first" order (`byFirstHeld`) for the builder's name and the Used note. Fixed: "finalized first" was judged
      per schedule, so hours a final schedule gained later (Settings…) took time a later-finalized one already held,
      with no warning (High; now judged slot by slot, from when the schedule held it); the Used note could pass Unused
      where a booking with no facility set overlaps a field's own booking; Find the time's count line missed the hours
      only a part is free on a day the field's row also has some; an argument on the house-league save that could never
      be used is gone.
      - Deferred, predates 2D: in a saved draft's Settings…, Find the time can list the draft's own time (a row since
        removed) as "held by the draft X"; fix: send the edited schedule's id and skip its own slots, its family still taken.
      - Deferred, predates 2D: a found row can cover hours a row already on the form holds, and the save then refuses
        "Two rows of hours overlap".
      - Accepted: a final schedule's slot that grows longer at the same place and start keeps its older date, so the added
        minutes are not checked against a schedule finalized since.
      - Accepted (words, 2E): a schedule's hold reads like a booking on the scheduler ("held by Spring rep 2027's
        booking", "Booked · …").
      - Accepted (words, 2E): a house-league game made from a slot and then called off reads "house-league time … not
        given out".
      - Accepted: the Used note rounds each figure by itself, so quarter parts on odd lengths can differ from the total by
        0.01 h.
      - Accepted: the drafts step's warning also counts the past and locked slots a regenerate keeps.
      - Accepted: an owner or admin without Rep Teams access reads rep schedule names where those schedules hold time
        (names only).
      - Not taken: skipping the holder columns for readers that don't say them, and one slot read shared across a
        schedule page's added parts.
- [x] **Fixed in the 2E part 3 close, 2026-11-27** (owner: "Fix both now"). Reported by the 2D design check, not 2D's: **P1** a draft card is a
      `<button>` holding a `<ul>` (invalid; a screen reader reads the whole card as the button's name); **P2** Find the
      time's list is a div table with an `aria-hidden` header and no `TABLE_EXCEPTION_REGISTER.md` row.
- [ ] Reported by `/design`, not this project's to fix: the shipped "Give it to" menu inside a cell of the "Open slots and
      short teams" window has no row on `docs/agents/design/TABLE_EXCEPTION_REGISTER.md` (it was ruled for that window;
      a register row should say it is not a precedent).
- Build notes from the drawing's design check (each a small addition to a shared piece): the tick list (`PickField`)
  needs "a side unticks its whole field and the reverse", and new box words ("Field 1 in two sides, Field 2 side A") in
  the field-list words; the notice pill needs a held, wrapping face for the R7 notice (its error face already has one);
  the PDF needs a side-aware column key and no price word on a side's heading (`weightWords` would print "· half").
- [x] The migration on the ruled shape (§5's columns and floor; a `/dba` pass on the migration itself); **update `docs/agents/db/DATA_DICTIONARY.md` and run
      `npm run refresh:snapshots` (dev + prod) in the same unit of work** (`npm run check:dictionary`). Mig 541, Session 2A.
- [x] Venue list: split a field into parts (`VenueLibraryWindows.tsx`). Session 2A.
- [ ] Permits: a permit holds a whole field or a part; "Half cost" stays for case C. Decide in the drawing how a part's
      price relates to the field's (`lib/permit-time.ts` `shareOf`, `lib/permit-words.ts`).
- [ ] The builder: `cutSlots` cuts a part as its own slot; `slotRoom`, sharing and value balancing read a part
      correctly; a team is never on a field and one of its parts at once.
- [ ] Every clash check learns that a part overlaps its field and its field overlaps each part
      (`lib/venue-clash.ts`, `lib/venue-clash-lookup.ts`, the database's place-unique floor).
- [ ] The owed item: the builder, the finder's pick and the permit's Used figure see other schedules' final time, and
      the builder sees another schedule's draft (warn, as the finder does). Used is a number the Permits page shows: the
      change is said in the drawing.
- [ ] What "Sharing a facility" means beside halves (a rule about teams) is an ask for the drawing; the two must not
      give two different bills for the same picture. **The census found they do today (Census §E): settle the counting
      rule in the drawing.**

#### Drawing, round 1: the asks (Stages 2 and 3) — RULED by the owner 2026-11-25

**Ruled (owner, 2026-11-25, pasted from the drawing):** "Ask 1 A, Ask 2 A, Ask 3 A, Ask 4 B, Ask 5 A, Ask 6 A, Ask 7 A,
Ask 8 B, Ask 9 A, Ask 10 A, Ask 11 A, Ask 12 A, Ask 13 A, Ask 14 C." No notes. Two answers differ from the recommendation:
**Ask 4 B** (up to four parts, lettered A–D, offered now: "Two sides" / "Four quarters") and **Ask 14 C** (sides and the
same-time rule both reach house league).

**Read together, two answers need the owner's word before the build (asked 2026-11-25, open below):**
- **Ask 5 A and Ask 14 C.** 14 C has house-league practices and games carry a side, which is what Ask 5 B said. Recorded
  as ruled; this plan reads 14 C as widening Ask 5 to house-league time a club schedule hands out, until the owner says
  otherwise. Ask 5's C (a coach's own event, tryout days) and D (tournaments) stay out.
- **Ask 4 B and Ask 1 A.** Ask 1 A stores one part per booking (0 = the whole field). If a quartered field may also be
  used as halves (quarters A+B together), a booking must be able to name a half of a quartered field. The storage shape
  holds, but how a booking names a part changes: a `/dba` pass before the migration.

Working words in the drawing: a field's tick in the venue list reads "Two sides"; its parts are **"side A" and "side B"**;
a row reads "Field 1 in two sides" or "Field 2 side A". With Ask 4 B a field may be in four parts, A–D: the words for
quarters are new for the `/marketing` pass. None is settled. Each ask below carries the drawing's recommendation and the
owner's answer.

| # | Ask | Recommended |
|---|---|---|
| 1 | How sides are kept: **A** one field that splits in two (`/dba`'s shape (B)) · **B** each side its own facility (shape (A)) | A |
| 2 | A side toward a share (Evenly, By percentage): **A** half a practice, like a shared slot · **B** one practice · **C** one, and sharing changes to match. The drawing's numbers: Field 1 in sides for two 9U teams, Field 2 whole for two 15U teams, 30 starts each, Evenly, $120 a slot. A: every team $1,800, nothing open, $7,200 billed. B: shares of 22–23, the 15U teams 7 and 8 short, 15 sides unused, $6,300 billed. | A |
| 3 | A side's price: **A** the field's price ÷ 2, worked out, never typed (a side of a "Half cost" field is a quarter) · **B** worked out, and a club may set its own share per field | A |
| 4 | How many and what names: **A** two sides, lettered A and B (storage allows four later) · **B** up to four, A–D · **C** names the club types | A |
| 5 | How far sides reach: **A** rep schedules and the practices they make · **B** + house-league time a schedule hands out · **C** + a coach's event and tryout days · **D** + tournaments | A |
| 6 | Sharing, "teams at once" and sides: **A** keep all three, counted and billed alike; a side is never shared · **B** sides replace sharing for two at once | A |
| 7 | May a same-time group land on two sides of one field? R3 ("each on its own field, at full price") predates sides. **A** yes: a side is a place, each team billed for the place it got, as without the rule · **B** no: groups take whole fields | A |
| 8 | The grid: **A** one row per field, its cell split (about 60 px a side: names cut) · **B** a row per side, indented under its field; a whole-field slot stays on the field's row; the PDF gets a column per side | B |
| 9 | The permit's Used figure: **A** stays booked time, a side counts half; one line names unused time a final schedule holds that no team has (open slots, house-league time not yet given out) · **B** Used counts that held time too | A |
| 10 | The same-time rule's rank: **A** below the hard rules, above the conveniences (§3; prime time with the conveniences) · **B** below everything | A |
| 11 | A team in a sharing rule and a same-time rule: **A** refused on entry · **B** allowed, the pair moves as one member | A |
| 12 | The hand-move warning (R7): **A** the drag tooltip, and the notice after the drop repeats it (the notice's held, wrapping face) · **B** the tooltip only, like every rule today | A |
| 13 | Name the placements a week drops when its tries run out: **A** yes, one sentence in the why window's free group, and fix the back-to-back gap with it · **B** no | A |
| 14 | House league: **A** rep schedules only for this project; a house-league same-time rule goes to the ideas backlog · **B** the rule also reaches house league's Practice time · **C** both reach house league | A |

**The owner's answers:** 1 A · 2 A · 3 A · **4 B** · 5 A (widened by 14 C, above) · 6 A · 7 A · 8 B · 9 A · 10 A · 11 A ·
12 A · 13 A · **14 C**.

**What round 1 did not draw, and the rulings now need (round 2, before any build):**
- **The venue list control for four parts.** Round 1 drew a "Two sides" tick; with Ask 4 B the choice has three answers
  (whole only, two sides, four quarters), so it is a select again, not a tick (the design check's own rule: a tick is for
  yes or no).
- **A field in quarters** on the New schedule tick list, the grid (Ask 8 B: up to four rows under a field), the PDF's
  columns and the bill's caption (a quarter of a full field costs a quarter and reads "1 more" today).
- **Halves of a quartered field**, if the owner allows them (open question below).
- **House league (Ask 14 C):** its Practice time window with a field in sides or quarters and its own "Teams at once";
  the same-time rule built into that window (a club schedule's rules never name house league); house-league games on a
  side or quarter (the game generator on club time, the public schedule pages, family emails and game-day reminders
  carry the part in their place words). House league reads its seasons in place (CLAUDE.md, House League 9f·17): no
  closed-season page question arises.
- How Ask 2 A and Ask 3 A extend to quarters: a quarter counts a quarter of a practice toward a share and costs the
  field's price ÷ 4. Recorded as how the rulings combine, for the owner to correct in round 2.

**Facts the drawing rests on (opened in the code 2026-11-25):**
- **The bill counts a slot by its price, not its place** (`BillWindow.tsx:138-150`, `billTeamCaption` in
  `lib/club-schedule-words.ts:1337`): one team at weight 0.5 is "half", whatever made it 0.5. So a side reads "half-field
  slots" on the bill with no caption change; only the Split hint gains "or one side". The drawing keeps the word "half"
  there on purpose: a side of a full field and a "Half cost" field cost the club the same.
- **Used already counts every finalized practice** (`permitUse` reads `readClubBookings`). What it misses is a final
  schedule's open slots and house-league time not yet divided (`CLUB_SCHEDULE_SEVERAL_PERMITS_PLAN.md`, Session D note).
  Hence Ask 9: the drawing says that time in a line, rather than counting it as used.
- **A hand-move rule break is said only in the drag tooltip** (`dropVerdict`, `lib/club-schedule-view.ts:334-382`;
  `ruleBroken` `:385`); nothing after the drop repeats it. Hence Ask 12.
- **A club schedule's rules never name house league** (`lib/league-practice-time-server.ts:32`); house league divides its
  own time with "Teams at once" (1–4 per facility). So the open question's "apply unchanged" cannot hold. Hence Ask 14.
- **Every rule refusal is server-side today** (`readScheduleSettings`, `lib/club-schedule-settings.ts:387-407`). R6's
  entry-time message is worked out in the window from what the form holds; game days can't be known there and go to the
  report.
- **Shares are a split of the whole supply** (`shareTargets`, `lib/club-schedule-engine.ts:19-21`), which is why counting
  a side as one practice (Ask 2 B) inflates the supply and leaves whole-field teams short.

#### Drawing, round 2: the asks (Stages 2 and 3) — RULED by the owner 2026-11-25 (drawn 2026-11-25; Version 3 of the artifact)

**Ruled (owner, 2026-11-25, pasted from the drawing):** "Ask 1 A, Ask 2 A, Ask 3 A, Ask 4 A, Ask 5 A, Ask 6 A, Ask 7 A,
Ask 8 A." No notes. Every answer is the recommendation. The two round 1 follow-ups are settled by Asks 1 and 2.

**What the rulings settle for the build:**
- **House league (Ask 1 A):** a part reaches house-league time a club schedule hands out, practices and games. The part
  comes with the slot; house league never splits a field itself, and its own place pickers offer whole facilities only.
  `league_games` and `league_practices` carry the part (§5).
- **A quartered field (Ask 2 A):** whole, the halves A–B and C–D (fixed pairs, never B–C), or one quarter: seven options
  in the tick list, up to six grid rows under the field.
- **A quarter's count and price (Ask 3 A):** ¼ of a practice toward a share, the field's price ÷ 4, worked out, never
  typed. Accepted with it: under Evenly, a schedule mixing quarters and whole fields leaves the quarter teams short (the
  drawing's picture: 7U 10 short each, 10 Field 2 slots open); By percentage is how a club fills it. How the rulings
  combine (not separately asked): a half of a quartered field counts ½ and costs ÷ 2, as a side does (round 1 Asks 2 A,
  3 A).
- **Words (Ask 4 A):** the word says the size: "side A", "quarter C", "quarters A–B". Working words still go to the
  `/marketing` pass.
- **Teams at once (Ask 5 A):** a part holds one team; Teams at once counts on whole facilities only, with a line when the
  time has a part.
- **The house-league same-time rule (Ask 6 A):** in Practice time under "Hand it to the teams", naming teams in any
  division, shown in each division's window; whichever division is handed out matches the other's practices as they
  stand; R6 on entry; one line per rule in the window's existing notice, before Hand out.
- **Changing a split (Ask 7 A):** locked while any part is booked; free while only whole-field bookings exist. This is
  wider than §5's "lowering the count is refused while anything names a higher one": two sides → four quarters is
  refused too while a side is booked.
- **The PDF (Ask 8 A):** a day too wide for one page splits into two tables, each field kept with its parts (today the
  PDF drops columns that don't fit, `lib/export/pdf.ts:630-640`).

The same page, [SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html](SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html), artifact
https://claude.ai/artifact/YTTYBE67znkupmwLYkLZRR. Tabs: Round 2 · Venue list (the split is a select: "Not split" / "Two
sides" / "Four quarters", locked while a part is booked) · New schedule (quarters in the flat tick list, both ways Ask 2
can go) · The grid (a row per quarter; a half of a quartered field is its own row, up to six under a field) · Bill and
PDF · House league practices · House league rule · House league games and words · Asks. Round 1's permit use, rule and
report tabs are ruled and not redrawn. Working words: "Not split", "quarter A", "quarters A–B", "Field 1 in four
quarters", "Field 1 quarters A–B, C and D", "quarter-field slots", "Teams at the same time" (house league).

| # | Ask | Recommended |
|---|---|---|
| 1 | Follow-up: how far parts reach in house league (14 C with Ask 5): **A** house-league time a club schedule hands out, practices and games, the part comes with the slot, house league never splits a field · **B** A + house league's own place pickers offer parts · **C** practices only | A |
| 2 | Follow-up: a field in quarters also used as halves and whole: **A** yes, the fixed pairs A–B and C–D (seven options in the list, up to six grid rows) · **B** whole or quarters only | A |
| 3 | A quarter toward a share and its price: **A** a quarter counts ¼, priced ÷ 4 (the rulings carried through; also how a four-way shared slot counts today, 1 ÷ its teams). Under Evenly a schedule mixing quarters and whole fields leaves the quarter teams short (the drawing's picture: 7U 10 short each, 10 Field 2 slots open, $6,000 of $7,200); By percentage fills it · **B** a quarter counts ½ like a side (fills that picture, but four teams on quarters count twice what four teams sharing the field count) | A |
| 4 | The words for a quarter: **A** the word says the size ("side A", "quarter C", "quarters A–B") · **B** one word, "section" · **C** letters only ("Field 1 A") | A |
| 5 | "Teams at once" beside parts in house league: **A** a part holds one team; Teams at once counts on whole facilities only, with a line when the time has a part (Ask 6 A) · **B** on a split field Teams at once names the parts · **C** a part holds Teams at once too | A |
| 6 | The house-league same-time rule: **A** in Practice time under "Hand it to the teams", naming teams in any division, shown in each division's window; whichever division is handed out matches the other's practices as they stand; R6 on entry; the report is a line per rule in the window's existing notice, before Hand out · **B** a season list in Schedule health's "Adjust the rules" · **C** Practice time, one division only | A |
| 7 | Changing a field's split while a part is booked: **A** locked (free while only whole-field bookings exist) · **B** a change that keeps every booked part goes through (two sides → four quarters, side A becomes quarters A–B) | A |
| 8 | A PDF day too wide for one page (added by `/design`: 13 columns take ~245 of 251 mm; one more split field does not fit, and today the PDF drops the columns that don't fit, `lib/export/pdf.ts:630-640`): **A** split the day into two tables, each field kept with its parts · **B** as it ships | A |

**`/design` (2026-11-25, 11 findings, all applied; listed on the page's Asks tab):** the PDF drawn with no cell lines
(`theme: 'plain'`) and the default slate head, its headings as they really wrap; Practice time drawn as shipped (the
notice's olive ground and bold lead line, `ck.link` for "+ Give U9 more time" and the new door, 650 heads, 52 px time
row); no heading that repeats the rule's door; the Teams list unchanged (`PickField` has no aside or groups, so teams are
named "U9 Orioles" and joined by commas); the R6 refusal as the foot's `DialogReason`; the venue row's phone frame;
grid labels venue-only; round 1 answers written "round 1, 4 B". Kept: the page's name, so the history threads.
**Build notes it raised:** a large house league makes the Teams list long (search is a build question); the house-league
rule's notice is worked out when the window opens, so it reads the other division as it stands.

**Facts round 2 rests on (opened in the code 2026-11-25):**
- **The club schedule PDF prints landscape on US Letter, compact (8 pt), 14 mm margins** (`lib/export/club-schedule-export.ts:84`,
  `lib/export/pdf.ts:463-471`), not A4 portrait as round 1 drew. Thirteen columns (Field 1 whole + four quarters, Field 2
  whole + two sides, Fields 3–6) fit one page; two-word names wrap. Left alone, a quarter's heading reads "Field 1 · 25%"
  (`weightWords`, `lib/club-schedule-document.ts:82`): the build keys the column by field and part, the part on the
  heading's second line, no price word.
- **The bill names a quarter "more" today** (`billTeamCaption`, `lib/club-schedule-words.ts:1337`): a 0.25 slot is neither
  full, half nor shared. Proposed: a "quarter" count ("10 quarter-field slots"), by price as round 1 kept it.
- **A shared slot counts 1 ÷ its teams toward a share** (`lib/club-schedule-engine.ts:262`, `:543`), so four-way sharing
  counts ¼ each: Ask 3 A keeps quarters and four-way sharing alike.
- **House league's Practice time** (`components/admin/kit/club/league/time/PracticeTimeWindow.tsx`, words
  `lib/league-practice-time.ts:293-333`): three native selects (Each practice, Teams at once "1–4 per facility", Practices
  a week); Teams at once is one number per division (`:128`, seats = pieces × teams at once `:181`). No team-level rule
  exists anywhere in house league; Schedule health's "Adjust the rules" holds game rules only.
- **All house-league club time comes from final club-schedule slots** given to a division in House league's time
  (`lib/league-time-server.ts:48-62`); games are one per slot and take its place (`lib/league-game-generator.ts:18`).
- **House league has no game-day reminders and no PDF** (`lib/game-day-reminders.ts` is tournament-only). Its place words
  are "Venue · Facility" on pages and emails, built at read time; the stored place is "Venue — Facility", read back by
  splitting at the LAST " — " (`lib/club-calendar.ts:105-110`), so a part joins with a comma ("Field 1, side A"), never a
  second dash.

#### Census — every reader of a venue facility (Stage 0, 2026-11-25)

Four helper reads, one per area; this session opened every line marked ✓ and the schema in the dev snapshot. Unmarked
rows are helper leads with their line numbers: open them at build. "One place?" = does it assume one facility is one
place at a time. **(A)** = a part is its own `org_venue_facilities` row with a link to its field. **(B)** = a field
carries a number of parts and a booking names which (0 = the whole field). 💲 = a figure a customer is billed or
budgets by. 🛡 = a double-booking guard.

**The schema (dev snapshot, ✓).** `org_venue_facilities` has 8 columns and no parent or parts idea. Eight foreign keys
point at a club facility: `club_schedule_slots.facility_id`, `org_time_block_facilities.facility_id` (PK block +
facility), `org_permit_facility_shares.facility_id` (PK permit + facility; the price share), `rep_team_events`,
`rep_tryout_sessions`, `league_games` and `league_practices` (`.org_venue_facility_id` each), and
`venue_facilities.source_org_facility_id` (a tournament's copy). **The only database floor against a double booking
anywhere is `club_schedule_slots_family_place_start`** (family, venue, coalesce(facility), starts_at): one schedule
family, the same start, the same facility. There is no exclusion constraint on any booking table; every other guard is
in the app.

**A. Venue library and pickers**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| Library read, save, update diff | `app/api/admin/org/venues/route.ts:61`, `:84`, `:177`, `:211` | a venue's facility list | yes, a flat list | parent column; save field then parts; diff a tree | the parts count |
| Duplicate name check | `lib/venue-library.ts:190` (route `:228`) | names in one venue | yes | "North half" under two fields collides: unique per parent | nothing |
| Remove refused while booked | `lib/venue-library-server.ts:186-189` | facility id → bookings | yes | also check its parts | refuse lowering the count below a booked part |
| Remove refused while a permit or schedule holds it | route `:242`, `:244` | id in blocks / slots | yes | include the parts' ids | same, for a part a slot names |
| Rename cascade to upcoming bookings | `lib/venue-library-server.ts:226`, `:235` | id → `field_number` / `location` | yes, one name per id | a field rename must rewrite its parts' bookings too | build the text from name + part |
| Usage per facility ("In use", removable) | `lib/venue-library-server.ts:103-108` | bookings per id | yes | roll parts up to the field | per part, for lowering the count |
| Venue window rows, library table | `VenueLibraryWindows.tsx:292-298`; `app/[orgSlug]/admin/org/venues/page.tsx:58-59` | the facility list | yes | parts appear as extra fields: nest or filter | a parts control per row |
| Pickers for every booking form | `lib/venue-clash-lookup.ts:71`, `:84-86`; `lib/where-field.ts:180`; `components/venue/WhereField.tsx:282` | the facility list | yes | parts offered as fields in every picker (house league, coach events, tryouts) | nothing, unless a picker may book a part |

**B. Permits (the time the club holds)**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| 💲 "No fields listed = every field" ✓ | `lib/permit-time.ts:118-121` (`blockUnits`) | the venue's list | yes | **parts become extra units**: leave them out | nothing |
| The three lists that feed it | `lib/permit-lookup.ts:84-89`; `PermitWindows.tsx:77`; `lib/permit-free-time-server.ts:81` | every facility | yes | each must leave parts out | nothing |
| Two more expansions that skip the shared one | `lib/permit-server.ts:305`; `PermitWindows.tsx:326` | the venue's list | yes | filter each separately | nothing |
| 💲 Held hours ✓ | `lib/permit-time.ts:277` | units × the window | yes, sums per facility | a missed filter doubles Held | nothing (a permit holds whole fields, P2) |
| 💲 An hour of each field ✓ | `lib/permit-time.ts:288`, `:305-315` (`shareOf`, `fieldPrices`) | share per unit; cost ÷ full-field hours | yes | a missed filter lowers every field's hour; a part with no share row is priced Full | nothing |
| 💲 Held · Booked · Unused ✓ | `lib/permit-time.ts:453` | a booking's facility = the unit | yes | a booking on a part misses its field: Booked runs low | a half booking reads as the whole field booked (Booked high) until it unions per part |
| 🛡 Two blocks over one field | `lib/permit-time.ts:543-544` | shared unit ids | yes | a field and its part never overlap: double-held | nothing (permit blocks are whole) |
| The permit's answer ("outside the permit") | `lib/permit-time.ts:126`, `:198-220` | id ∈ units | yes | a part is outside a block that holds its field | nothing |
| 💲 Permit window places, Permits page Used, workbook | `lib/permit-server.ts:212-217`, `:276-305`; `app/[orgSlug]/admin/permits/page.tsx:142`; `lib/permit-use-workbook.ts:57-77` | rows per unit | yes | parts as rows double the totals | nothing |
| 💲 Price rows and sentences | `PermitWindows.tsx:488-504`; `lib/permit-words.ts:259`, `:271-317` | share per facility; "N full fields" | yes | a part gets a price row and counts as a "field" | nothing |
| Field list words ("Fields 1–6") | `lib/permit-words.ts:85` | names | yes | part names break the ranges | nothing |
| Save step and its trigger | mig 322 `org_permit_save` and the block-facility trigger | block facility ids | yes | a part passes the same-venue check | the part on a **schedule's** row (P3) |
| Find the time, free cells ✓ | `lib/permit-free-time.ts:175`, `:192`, `:225-228` | a booking takes its facility | yes | field and halves offered as separate free places at once | a half booking takes the whole field (under-offers) until it learns parts |
| Renew, payload, labels | `app/api/admin/org/permits/route.ts:314-318`; `lib/permit-form.ts:110-149`; `lib/permit-server.ts:137-152`, `:370` | ids, names | yes | works | the part on a schedule's row only |

**C. The club schedule builder**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| Cutting the slots ✓ | `lib/club-schedule-engine.ts:121`, `:134-138` | `blockUnits` | yes | **cuts the field and both halves at one start** | cut N part slots for a split row |
| 🛡 Slot key ✓ | engine `:93`, `:135`; rebuilt `lib/club-schedule-server.ts:312` | venue · facility · start | yes | works, but nothing makes a field and its part exclusive | the part in the key |
| 💲 A slot's weight ✓ | engine `:141` → server `:376-380` → `shareOf`; also keep `:48`, server `:531`, coach `:305`, `[scheduleId]/route.ts:239` | the share row for the id | yes | **a part finds no row: priced as a full field** | the field's share ÷ parts |
| 🛡 Already on the books ✓ | engine `:192` (`heldSlots`) | equal facility id | yes | a field booking holds its parts and the reverse | same facility and (either whole or the same part) |
| 🛡 One seat per slot | engine `:980`, `:987`; `lastPass` `:1069-1101` | the slot key | yes | a field and its parts need one shared seat at a start | same |
| 🛡 Room in a slot ✓ | `lib/club-schedule-settings.ts:184-189` (`slotRoom`) | weight under 1 = one team, never shared | yes | a part's weight decides it | same |
| 🛡 Time added to a schedule ✓ | `lib/club-schedule-family.ts:65` | equal facility id | yes | a field and its part must clash | same facility, overlapping part |
| 🛡 Kept slots ✓ | `lib/club-schedule-keep.ts:197` | facility id (none meets all) | partly | parent and part | a whole-field slot meets every part |
| 🛡 Two rows on one place | `lib/club-schedule-permit-rows.ts:61`, `:91-96` | facility ids | yes | a field row and a part row must clash | nothing |
| Inside the permit ✓ | `lib/club-schedule-permit-rows.ts:173` (`rowOffItsPermit`); `:138-146`; `:196-197` | the permit's units | yes | **a part row is refused** (its permit holds the field); the field reads "left off" | nothing: the field is held, the part is in it |
| 🛡 The database floor ✓ | snapshot `club_schedule_slots_family_place_start`; save lookup mig 494 | coalesce(facility) at one start | yes | a field and its part at one start both pass: needs a trigger with a parent lookup | the part in the index; a whole and a part at one start both pass: needs a one-table trigger |
| Same field each week, moved around | engine `:139`, `:756`, `:801-803`, `:943-951`; keep `:47`; `lib/club-schedule-view.ts:315` | facility id as "the same field" | yes | the two halves are two fields | the halves are one field unless the part is added (decide) |
| 💲 Team results, fair shares | engine `:1362-1374`; `FairShares.tsx:71-72` | facilities used, priced minutes | yes | halves count as two fields | nothing |
| 💲 Bill, corrections, hand-backs ✓ | `lib/club-schedule-bill.ts:105`; `lib/club-schedule-send.ts:421`, `:671-681`, `:715-739`; `lib/club-schedule-coach.ts:305` | weight ÷ teams | n/a | right once a part's weight is right | right once the weight is ÷ parts; hand-back key gains the part |
| 💲 Bill window Full/Half label | `BillWindow.tsx:145-146`, `:204` | weight exactly 1 or 0.5 | yes | half of a "Half cost" field (0.25) is neither | same |
| Grid rows and cells | `lib/club-schedule-view.ts:54-65`, `:182-189`; `ScheduleGrid.tsx:72-75`, `:153` | one row per facility | yes | the field and each part become rows | both halves land in one cell |
| New schedule form | `NewScheduleWindow.tsx:176-177`, `:935-948`, `:1489-1490`, `:1670-1780` | the list; place keys | yes | "every field" pulls parts in; parts hidden (the permit holds the field) | a part picker on a row |
| Settings and gaps "fields for a group" | `lib/club-schedule-settings.ts:378`; server `:1334`; `lib/club-schedule-gaps.ts:115`, `:154`; view `:396-399` | facility ids | yes | a rule on the field must reach its parts | nothing (the part is in its field) |
| Send: the practice it writes | `lib/club-schedule-send.ts:387-393`; mig 326 `:579-581`; `lib/club-slot-event.ts:23-24` | facility id + name → the event | yes | the part's id and name flow through | **the practice needs the part** |
| Generate summary, exports, PDF | `app/api/admin/schedules/generate/route.ts:92`, `:106`; `lib/export/club-schedule-export.ts:53-55`; `lib/club-schedule-document.ts:123-128` ✓, `:160` | facility id, weight, name | yes | parts as columns beside the field | the PDF cell (`:160`) is keyed by facility: one half overwrites the other |

**D. Clash checks and bookings (rep events, tryouts, the coaches portal, the club calendar)**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| 🛡 THE cross-program rule ✓ | `lib/venue-clash.ts:270-276` (`clashKindOf`) | two different ids are never a clash | yes | **Field 1 against its own half reads "no clash": a silent double booking** until it learns the parent | same field and (either whole or the same part); a reader not yet taught calls the two halves a clash |
| Everything that inherits it | `lib/venue-clash.ts:259`, `:284`; `lib/club-calendar.ts:295`; `lib/venue-clash-lookup.ts:390`, `:434`, `:532`, `:542-566` | the rule | inherits | nothing more | proposed bookings carry the part |
| The pool of the club's bookings ✓ | `lib/venue-clash-lookup.ts:258-288` | four tables + tournament games | n/a | the parent with each facility name | **the part on every select** |
| 🛡 Coach live check (event, tryout day) | `app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts:59-67` | the body's facility | inherits | nothing | the part in the body |
| 🛡 Tournament copy → club facility | `lib/venue-clash-lookup.ts:216-221`; `lib/club-calendar.ts:265`; `lib/tournament-venue-copy.ts:82`, `:202` | `source_org_facility_id` | yes, 1:1 | copy each part with its link, or map to the field | nothing (a tournament books whole fields) |
| Words of a clash, calendar words, team ICS | `lib/venue-clash-words.ts:121-131`; `lib/club-calendar-view.ts:378`; `lib/export/team-feed-words.ts:134` | names, stored text | n/a | the part's own name | say the part |

**E. House league**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| 🛡 THE per-program rule ✓ (house league and tournaments both) | `lib/venue-identity.ts:204-219` (`placementsShareSurface`) | equal ids; venue when one side has none | yes | parent and part (silent miss as above) | (facility, part) |
| 🛡 Its callers | `lib/league-schedule-conflict.ts:173`; `lib/league-venue.ts:190`, `:198`; `lib/league-schedule-health.ts:298`; `lib/league-season-calendar.ts:203`; `…/venue-check/route.ts:101`; the refusals in `…/schedule/route.ts:235`, `…/practices/route.ts:144` | the rule | inherits | nothing more | the part on each booking |
| Location words "Venue — Facility" | `lib/league-venue.ts:80` | id + name | yes | the field's name may be lost | a part argument |
| Game and practice writes, edits, "moved?" | `lib/db.ts:2829`, `:2850`, `:2905`, `:2948`; `…/schedule/[gameId]/route.ts:199` | facility id | yes | nothing | write the part; a part change is a move |
| Games generated on club time | `lib/league-generate-server.ts:52`; `lib/league-game-generator.ts:18`; mig 409 `:456` | the slot's facility | yes, "a slot is one facility at one time" | part slots arrive as extra fields | the game inherits the slot's part (`league_games` gains it) |
| Practices handed out on club time | `lib/league-practice-time-server.ts:58`; mig 393 `:411-429` ("teams at once" 1–4) | slot facility; several teams on one slot | partly | nothing | the natural home for a part per team |
| Linking, published changes, telling families, mail, public pages | `lib/league-game-place.ts:23`; `lib/league-game-changes-server.ts:66`; `lib/league-practice-tell.ts:195`; `lib/league-schedule-mail.ts:74`; `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx:104`; `lib/club-games-read.ts:157` | key, id, name | yes | the full name | the part in the key and the words |

**F. Tournaments**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| Copy from the club library (three paths) | `lib/tournament-venue-copy.ts:73-109`, `:145`, `:193` | the venue's facility list | yes | parts copy as extra diamonds; a parent column remapped on `venue_facilities` | nothing |
| 🛡 Generator picks every field by default ✓ | `app/[orgSlug]/admin/tournaments/schedule/Generator.tsx:215-216`; `GeneratorParts.tsx:45`, `:120` | the facility list | yes | **games on the field and its halves at one time** | nothing |
| 🛡 Generator's used-slot guard ✓ | `lib/schedule-generator.ts:430-440` | facility id in the key | yes | nothing stops field + part | nothing |
| 🛡 Overlap guard on every game save | `lib/tournament-overlap-guard.ts:50`, `:62`; `lib/schedule-conflict.ts:274` | `venue_facility_id` | yes | parent-aware | nothing |
| Playoff fit check, bracket picker, lane resolve, timeline, import, counts | `PlayoffGenerator.tsx:156`, `:238`; `BracketBuilder.tsx:277`; `…/schedule-facility-lanes/route.ts:207`; `ScheduleTimeline.tsx:366`; `lib/import/tournament-schedule.ts:381`; `TournamentSetupWizard.tsx:399`; `…/tournament-dashboard/route.ts:215` | the facility list | yes | parts inflate lanes and counts, show as columns and picks | nothing |

**G. The public site and exports**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| Public game label and detail | `lib/venue-label.ts:35`, `:63`; `lib/public-game-detail.ts:64` | the facility name | yes | the field's name with the part's | say the part |
| Exports that read stored text | `lib/export/schedule-calendar.ts:86`, `:109`; `lib/team-calendar.ts:71`; `lib/game-day-reminders.ts:126`; `lib/export/schedule-document.ts:101` (splits at " - ") | `location` text | n/a | nothing | the text carries the part, keeping the separator |
| Tournament CSV, house league CSV/XLSX | `useScheduleExport.ts:63`; house league schedule page `:1152` | names | yes | nothing | the part |

**H. Demo seeds and test fixtures**

| Reader | Where | Reads | One place? | (A) needs | (B) needs |
|---|---|---|---|---|---|
| The dome, Fields 1–6, two at "Half cost" ✓ | `scripts/seed-club-fixture.mjs:1346-1348`, `:1400`; `scripts/lib/prospect-demo-rep.mjs:424`, `:441`; `scripts/lib/dome-practice-split.mjs:14-16` ✓ | facilities; share 0.5 | yes | nothing | nothing |
| Bookings on library facilities | `scripts/seed-club-fixture.mjs:1154`, `:1195`, `:1238`; `scripts/seed-prospect-demo.mjs:291`, `:544` | facility ids | yes | nothing | nothing (whole by default) |
| Copies of the club's facilities | `scripts/seed-on-sale-pictures-extras.mjs:156`, `:184`, `:213` | every facility, with the link | yes | filter or remap parents | nothing |
| Clone seeds that copy whole rows (nine scripts) | `scripts/seed-live-tournament.mjs:191` and eight more (helper list) | every column | yes | a copied parent id points at the source: remap in each | nothing |
| 🛡 Demo sandbox check | `scripts/check-demo-sandbox.mjs:259` | game facility | yes | parent-aware | nothing |

⚠ **The domes' "half fields" are case C, not P2/P3** (✓): Fields 5 and 6 are whole fields the permit pays "Half cost" for;
the PDF already prints "Fields 5–6 are half fields" (`lib/club-schedule-document.ts:128`). A halves demo is new seed
work under either shape.

**Verdict.** Of the 69 rows above (many rows cover several readers), **(A) needs a change in 53 and (B) in 40**.
(B)'s 40 count house league in full (7), so they assume house-league schedules may use halves (open question below).
The count is not what decides it.
What decides it is what happens to a reader a build misses:
- **Under (A), a missed reader is silently wrong.** Two kinds. (1) **Lists:** about a dozen places expand "every field
  at the venue" or list a venue's facilities, and each would count a part as one more field. That doubles a permit's
  Held hours, lowers every field's hourly price, and has the tournament generator put games on a field and its halves
  at once. (2) **Comparisons:** at least ten separate checks say "two different facility ids are no clash". Each
  would let Field 1 and its own half be booked together without a word. There is no shared function to fix once:
  two rule modules, `venue-clash.ts` and `venue-identity.ts`, plus about seven of the builder's own checks.
- **Under (B), a missed reader errs on the safe side.** It sees the half as the whole field: two halves read as a
  clash, free time is under-offered, Booked reads high. Every list, picker, copy and permit figure stays as it is,
  because the field is still one row.
- **Risky under both:** 💲 the slot's weight (a part's price), the bill's Full/Half label, Booked on a permit; 🛡 the
  builder's seat, `heldSlots`, the family and kept-slot checks, and the database floor. Neither shape's index can say
  "a whole field and its half at one start". Both need a trigger.

**"Sharing a facility" and halves give two different bills for the same picture (✓).** The picture is two teams on
Field 1 at 6:00 p.m.:
1. **Each slot's money is the same.** Sharing bills each team the field's weight ÷ 2 (`lib/club-schedule-bill.ts:105`).
   A half bills its own weight, and under (B) that is the field's share ÷ 2. Under (A) a half has no share row and
   bills a **whole field each** (`shareOf` defaults to 1).
2. **The season's money is not the same.** Under "Evenly" and "By percentage" a team's share counts practices. A shared
   slot counts ½ toward each team (`lib/club-schedule-engine.ts:818`). A team alone on a half counts 1, because the
   count ignores weight; a "Half cost" field already counts 1 today. So a team practising on halves reaches its share
   with half as many slots as a team sharing whole fields. **The same picture, run as halves, hands out and bills half
   the time it would as sharing.** This is a rule to settle in the drawing, not a storage question.
3. **The correction's hours figure.** When the club sends changes, a gained shared slot's hours are recorded at the full
   slot (`lib/club-schedule-send.ts:421` records `teamIds: [t]`; `:678`). A gained half records half. The amount is
   right in both cases; the hours shown beside it differ. This exists today for sharing (see §5).
4. **The bill's label.** Full or Half is read from the weight (`BillWindow.tsx:145-146`). A half of a full field reads
   "Half", the same word as a "Half cost" field. A half of a "Half cost" field (0.25) reads neither.

### Stage 3 — Teams at the same time (R1–R10)
No migration expected (the rule is one more entry in the schedule's settings).
- [x] Drawing, round 1 (2026-11-25), drawn with Stage 2 (its tabs 7 and 8): the rule row with its "at the same time /
      never at the same time" choice; the entry-time message (R6); the per-rule report on the draft cards, on the page
      and in the "Open slots and short teams" window, covering sharing (R8); the hand-move warning (R7). Its asks (7, 10–14)
      are under Stage 2, "Drawing, round 1: the asks". **Ruled 2026-11-25** (7 A, 10 A, 11 A, 12 A, 13 A, 14 C).
      Ask 14 C adds the rule inside house league's Practice time window: **drawn in round 2 (2026-11-25)**, tab 7, with its
      home and report as round 2's Ask 6, **ruled 2026-11-25 (A)**.
- [x] House league (round 2 Ask 6 A): the rule in `PracticeTimeWindow.tsx` under "Hand it to the teams"; the planner
      (`planPractices`, `lib/league-practice-time.ts`) places a linked team at its partner's existing start where it can;
      R6 from both divisions' time; one notice line per rule. **Built in Session 3D, 2026-11-27, with mig 560** (the
      stage's one migration, owner-approved; build notes under the build prompt).
- [x] `lib/club-schedule-settings.ts`: the rule's shape, limits and validator beside `sharing`; `rulesOn`, `defaultRules`.
      **Built in Session 3A, 2026-11-27** (build notes under the build prompt).
- [x] `lib/club-schedule-engine.ts`: a per-week step between `needsFor` and `planWeek` that picks starts where every
      member is eligible, free and still owed a slot, with enough free fields in one place, and hands the result to the
      week as kept slots. Linked teams are left out of `lastPass`; `holdable` drops a linked placement whole or not at
      all; "Moved around" moves a group together; `balanceValue` may not split a group across places. **Built in Session
      3B, 2026-11-27** (build notes under the build prompt).
- [x] "Never at the same time": a forbid in the week's placement, checked by `findViolation`. **Built in 3B** (its own
      check, `findApart`, after `findViolation`; it never costs a team time — Ask 10 A).
- [x] The report: per rule, wanted against placed, with the first reason for each miss (a member off or on a game day,
      start and finish times, not enough free fields at one start, a share or weekly cap used up, a field kept for
      another group). A new measure beside the existing ones; `lib/club-schedule-gaps.ts` gains the reason. **Built in 3B.**
- [x] Hand moves (`planMove`, drag and drop) and the page's re-measure check the rule. **Built in Session 3C,
      2026-11-27** (build notes under the build prompt).
- [x] Tests in `tests/unit/club-schedule-engine.test.ts`: a group placed together every week it can be; unequal shares
      stop at the smaller share and say so; an impossible group refused on entry; a run with no such rule unchanged.
      **Built in 3B**, with the sides case, a run with parts and no rule, "never" kept and outranked, sharing's report,
      a game day's reason on the drafts and on the page, Ask 13's sentence and the back-to-back gap.
- [x] **Stage 3 BUILT 2026-11-27, on dev.** Commits: 3A `a9c3c78fc`, 3B `d551299ea`, 3C `c8c4cfb35`, 3D `cc1553955` (with
      its `/simplify` and `/review` fixes; mig 560 applied to dev, prod in MANUAL_PROD_STEPS.json before the promote that
      ships it), the words pass `fc7a74d45`, the guides `42b23b9c1` (club: "Teams at the same time" + the hand-move
      paragraph; house league: "Teams at the same time in Practice time" + the cancelled-practice step). **Walk §587
      PASSED 42 of 42, 2026-11-28** (owner paste-back; its left-out items are in the ledger entry). The close's last step,
      Stage 4's build prompt, is written under Stage 4 (2026-11-28).

#### Stage 3 — the owner calls, in one place (made in the build, not drawn; all fifteen ruled "As built")

Collected 2026-11-27 by the close from the 3A–3D build notes below. **Ruled 2026-11-28: all fifteen as built** (the
owner's §587 paste-back, calls 1–15 matching the rows below).

| # | Session | The call, as built | Why it was built this way |
|---|---|---|---|
| 1 | 3A | A team in a sharing rule can't be in a same-time rule of **either** choice (not only "At the same time") | A sharing pair kept apart by a "never" rule contradicts itself; loosening later is free, tightening later refuses saved schedules |
| 2 | 3A | A team can be in only **one** "at the same time" rule (A+B and B+C must be one rule of three) | 3B's group step needs each group whole and separate |
| 3 | 3A | Two teams can't be both together and apart; "never" rules may overlap freely | A contradiction the drafts can't keep |
| 4 | 3B | A "never" rule never costs a team time: the drafts keep it only when that hands out as much, and the report says when they couldn't | Ask 10 A's rank (the shares come first) |
| 5 | 3B | A placement the drafts dropped is a line on the **draft card**, not a row in Open slots and short teams | The drafts step has no why window, and a saved schedule keeps no record of a drop (it would need a stored field) |
| 6 | 3C | A swap that moves the **other** team out of its group names it ("…so 9U AA and 13U AA are no longer at the same time") | The dragged team isn't the one that breaks the rule |
| 7 | 3C | A hand move that puts a "never" pair together warns the same way (amber, still drops) | R7: warn, never refuse |
| 8 | 3C | **Change team** in a slot's window doesn't warn | It gives a slot to another team rather than moving one; the report counts what it leaves |
| 9 | 3C | The which-weeks menu says **one** sentence (from the first choice that breaks the rule), not one per choice | The notice after the pick says exactly what the chosen weeks broke |
| 10 | 3D | A rule added in a division's Practice time must name one of that division's teams | Otherwise, once saved, it would vanish from that window |
| 11 | 3D | Together = the same start at the same venue; never = overlapping times (stricter than the drawn hint's "never at the same start"; the words pass made the hints say it) | The club's reading, so both portals keep one rule |
| 12 | 3D | A division with no practice time yet refuses nothing; the notice says "…has no practices yet" | R6 can't know a time that isn't there |
| 13 | 3D | A partner's practices are all its live ones, hand-booked included | A hand-booked practice is still where the team is |
| 14 | 3D | A linked team never changes who goes without in a short week; a rule may move a linked team off its usual part and clock | The equal turns come first; Ask 10 A ranks the rule above the conveniences |
| 15 | 3D | The division handed out first can't move the other's practices; the rule takes effect for the second when it is handed out | The ruling's "matches the other's practices as they stand" |

**Accepted in review, not fixed (owner's to overrule):** two divisions handed out within the same second each plan on
the other's old practices (no row is wrong; a rule may be kept less well than the notice said until the next hand-out;
closing it is a migration change); Start next season doesn't copy the rules (by design); a week's "never" forbids come
one per try, and a rule's reasons don't model a practices-a-day limit or no back-to-back days (said as the fact left).

#### Stage 3 build prompt (written 2026-11-27 by the Stage 2 close, from what Stage 2's build changed)

> **Four sessions, in order**, each pasted into a fresh chat (`/clear` first): *"Read and follow
> docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md — Stage 3 build prompt, Session 3A"* (then 3B, 3C, 3D).
> The drawing is the spec: `SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html` (artifact
> https://claude.ai/artifact/YTTYBE67znkupmwLYkLZRR), tabs 7 and 8, and round 2's tab 7 for house league. The rulings:
> §2a R1–R10; round 1 Asks **7 A** (a same-time group may land on two parts of one field: a part is a place, each team
> billed for the place it got), **10 A** (the rule ranks below the hard rules, above the conveniences; prime time with
> the conveniences), **11 A** (a team in a sharing rule and a same-time rule is refused on entry), **12 A** (the hand-move
> warning is the drag tooltip, and the notice after the drop repeats it in the held, wrapping face), **13 A** (name the
> placements a week drops when its tries run out, one sentence in the why window's free group, and fix the back-to-back
> gap with it); round 2 **Ask 6 A** (house league: in Practice time under "Hand it to the teams", naming teams in any
> division, shown in each division's window; whichever division is handed out matches the other's practices as they
> stand; R6 on entry; a line per rule in the window's existing notice, before Hand out). No migration expected (the rule
> is one more entry in the schedule's settings; house league's in its Practice time settings) — if a session finds it
> needs one, it stops and says so.

**Start conditions (every session).** Stage 2 committed and its walk (Owner QA Ledger, the Stage 2 entry) passed or the
owner says go; `git status` first — other sessions share the working copy: never edit a file carrying another session's
uncommitted changes, commit through a private index (`reference_partial_commit_shared_tree.md`), never `git add -A`.
Each session ends with `npm run verify:changed`, `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`), the
focused tests, `/review` offered, a product-owner summary and **commit at the owner's word**.

**What Stage 2 changed that Stage 3 meets (read at HEAD 2026-11-27):**
- **A place is a part.** Slots are cut per part (`cutSlots`, `lib/club-schedule-engine.ts`); a slot's key and `pos`
  carry the mask (`slotPosOf`); `samePlace` / `partsOverlap` (`lib/field-parts.ts`) say side A and side B share no
  ground. So R3's "each on its own field" reads, under Ask 7 A, **each on its own place**: two members on side A and side B
  of one field at one start are together, each billed its part. Count free places at a start by slot (part), never by
  `facilityId` alone — and never a part with the whole field that holds it.
- **Shares are in quarters when parts exist** (`shareTargets`, units; `needsFor` works caps and `toHand` in quarters and
  a lone team's quota as need ÷ `biggest`; `lastPass` counts `slotSize / teams`). A linked placement takes each member's
  own slot size; R4 (a share is the limit) is checked in those units.
- **Sharing never meets a part:** `needsFor`'s sharing-group branch counts only slots of weight ≥ 1, so a part (and a
  "Half cost" field) never hosts a group (round 1 Ask 6 A). Stage 3's group step must not change that.
- **`balanceValue` skips a swap between different slot sizes;** a same-time group must not be split by it (the Stage 3
  checklist above) — and a swap that keeps the group together must also keep each member's size.
- **Unchanged by Stage 2, so Stage 3 builds on the shipped code:** `lib/club-schedule-settings.ts` (`SharingRule`
  `{teamIds, groupIds, atOnce}`, the validator inline in `readScheduleSettings`, `defaultRules`, `rulesOn`),
  `lib/club-schedule-gaps.ts` (`OpenWhy`, `ShortTeam`), `findViolation`, `holdable`, `dropVerdict` and `ruleBroken`
  (`lib/club-schedule-view.ts`; `ruleBroken` checks by `facilityId` — a same-time check there must compare places with
  `samePlace`), `planMove` (the engine; part-aware only through `pos`).
- **House league:** a part holds one team (`atOnceOn` = 1 on a part, `lib/league-practice-time.ts` `planPractices`), and
  the club's sharing rules never name house league (`lib/league-practice-time-server.ts:33`, unchanged). The same-time
  rule there is Practice time's own, like Teams at once. Two teams of one rule on side A and side B at one start are
  together (Ask 7 A read the same way).
- **Words:** one booked place is "Field 1, side A" (a comma; the Stage 2 `/marketing` pass). A report line that names a
  place uses `slotPlaceName` (screens) or `slotPlaceWords` (paper); house league uses `parkFieldWords`. No reader writes
  its own bit arithmetic.

**Session 3A — the rule's shape, on entry.** The rule in `lib/club-schedule-settings.ts` beside `sharing` (R1, R9: "at
the same time" / "never at the same time", teams only, R10), its limits and validator inside `readScheduleSettings`,
`rulesOn` and `defaultRules`; "Add a rule" in New schedule and Settings…; R6 (a group that can never line up, from what
the form holds — game days go to the report, they can't be known there) and Ask 11 A (a team in a sharing rule and a
same-time rule) refused on entry, in the window and on the server. Tests: the validator, the refusals.

**Session 3A build notes (2026-11-27, built; commit at the owner's word).** What 3B, 3C and 3D meet:
- **The shape:** `rules.sameTime: SameTimeRule[]` = `{teamIds, groupIds, when: 'same' | 'never'}` (groups allowed: "the
  same picker as sharing's", s-2). Absent on every older shape and read as `[]`; no migration (the settings JSON).
  `SETTINGS_LIMITS.sameTime` = 20 rules; no team count limit beyond R6's places. `rulesOn` counts each.
- **Two layers of refusal.** The reader (`readScheduleSettings`) checks the SHAPE (teams, When, known teams and groups, a
  ticked team), as sharing's (one `readWho` serves both). Everything that needs names or the time is
  `lib/club-schedule-same-time.ts`: `sameTimeProblems(rules, ticked, slots | null)` answers every rule at once, in the
  rules' order (the window, memoised on the rules, ticks and time); `sameTimeRefusal(settings, teams, slots | null)` is
  its first refusal. The routes ask it once, in `readScheduleRequest` (Generate, Save, a regenerate — wherever the body
  SENDS settings), R6 on `checkTime`'s cut of the sent time (made only when an at-the-same-time rule needs it; a time
  `checkTime` refuses is refused later in its own words). ⚠ **Not in `cutKeeping`** (the /simplify pass put it there and
  /review reverted it, 2026-11-27): that path also serves an edit on the STORED schedule — take a permit off, through
  `requestOnStored` — so a rule saved earlier would have blocked it; and its cut drops the past and the family's places,
  which the window's cut can't see, so window and server disagreed. The order per rule: Ask 11, a team in two
  at-the-same-time rules, two teams together and apart, R6. A rule naming fewer than two ticked teams does nothing,
  anywhere: it refuses nothing, is refused nowhere (the reader keeps a rule with no ticked team, unlike sharing's), and
  reads "not in use" in the window (idle by its members, groups followed).
- **R6's reasons are each true of the whole time** (the /review pass): places, then days, then times, each asked of every
  start; then `noStartFits` (each alone leaves a start, never the same one — not drawn, worded for `/marketing`); then
  the facilities kept for a group, by a matching on augmenting paths (a plain search went factorial on a large group).
- **Owed, not done here: `docs/agents/db/DATA_DICTIONARY.md`'s `club_schedules.settings` entry** should list
  `rules.sameTime: [{ teamIds, groupIds, when: 'same' | 'never' }]` (≤ 20, absent reads as none, still `v: 2`). The file
  carried another session's uncommitted edits on 2026-11-27, so 3A left it alone; 3B adds the line (no schema change, so
  `check:dictionary` stays green either way).
- **One reading of the rules:** `ruleChecks` (`lib/club-schedule-engine.ts`) — days off, start and finish times, facilities
  kept for a group — is what the drafts' `eligible` and R6 both read; `ruleMembers` (`lib/club-schedule-settings.ts`) is
  "who a rule names" for sharing and the same-time rule alike.
- **⚖ Calls made in the build, for the owner (not drawn):** (1) **Ask 11 refuses a sharing team in BOTH choices**, not
  only "At the same time": a sharing pair kept apart by a Never rule contradicts itself, and loosening later costs
  nothing while tightening later would refuse saved schedules. (2) **A team may be in only one at-the-same-time rule**
  (A+B and B+C would be one group of three; the club puts them in one rule) — 3B's group step relies on it: **groups
  are disjoint**. (3) **Two teams may not be both together and apart.** Never rules may overlap freely.
- **R6 reads the drafts' own cut** (the window: `sameTimeSlots` → `cutSlots`, no prime, no prices; the routes: the cut
  itself): one start in one building is
  every slot of the cut at that venue and moment, and the cut never cuts overlapping parts at one start, so a side
  counts as a place (Ask 7 A) with no bit arithmetic of R6's own. It is a funnel — days (weekly and dated days off) →
  start and finish times → enough places → facilities kept for a group (a small matching) — and names the first
  reason that empties it. It knows nothing of game days or bookings (n-1: the report's). It counts a place at a start
  only on dates the block runs, so two blocks in different months never add up to one start's places.
- **The window:** a sixth kind in Add a rule, last ("Teams at the same time"); in the list after sharing; Teams +
  When; the hint by When; a refused rule shows its reason in amber in the hint's place (`.ruleHintWarn`), reads
  "{title}: {short}" closed (the half-filled rule's class), and stops Generate as a half-filled rule does (error line
  + Rules opened). The cut is memoised on the time and only made while an at-the-same-time rule is held. **The live
  count (`previewOnly`) is asked WITHOUT `sameTime`** (`withoutSameTime`): a share is the limit (R4), so the rule moves
  no figure, and a refused rule must not blank the counts and say itself a second time over the teams. If 3B's preview
  ever wants a same-time figure, send the rules and drop the count's refusal display for `bad_rule` instead.
- **For 3B:** the engine reads `settings.rules.sameTime` — members through `ruleMembers` (named, or a group's,
  among the ticked teams); a rule with fewer than two ticked members does nothing; house league is never a member
  (the route refuses it by the same check as every rule).

**Session 3B — the engine and the report.** The per-week step between `needsFor` and `planWeek` (the checklist above:
starts where every member is eligible, free and still owed a slot, with enough free places in one building at one start —
parts counted as places, Ask 7 A); linked teams out of `lastPass`; `holdable` drops a linked placement whole or not at
all; "Moved around" moves a group together; `balanceValue` never splits a group; "never at the same time" as a forbid in
the week's placement, checked by `findViolation`; Ask 10 A's rank. The per-rule report (R2, R8: wanted against placed,
the first reason for each miss, sharing included) on the draft cards, the page and the "Open slots and short teams"
window (`lib/club-schedule-gaps.ts` gains the reason); Ask 13 A's sentence and the back-to-back gap. Tests in
`tests/unit/club-schedule-engine.test.ts` (the checklist's four) plus: a group on side A and side B of one field placed
together; a run with parts and no rule unchanged.

**Session 3B build notes (2026-11-27, built; commit at the owner's word).** What 3C and 3D meet:
- **The group step is `seatGroups`** (`lib/club-schedule-engine.ts`, called in `weekOf` between `needsFor` and `planWeek`).
  Per group (each at-the-same-time rule's ticked members, `sameGroups`; disjoint by 3A's refusals, guarded anyway), the
  week places it together `min(owed)` times — each member's owed slots this week, worked as `placersFor` works a lone
  team's quota — so R4 holds: the bigger share's remainder is placed alone, never matched. A time is one start in one
  building (`venueId|startMs`) with a place per member (`matchPlaces`, exported, augmenting paths; the size its share
  counts in first, then any place it may have). The seats join the week's `kept` (so `planWeek`, `findViolation`,
  `holdable` and `lastPass` treat them as kept slots: `holdable` never drops one) and their units come off `need` and
  `primeNeed`. The start is chosen by the group's own memory (`groupMem`, by start in a building; Moved around penalises
  last week's start), youngest earliest, prime where every member is owed it, `SAME_DAY_COST`, jitter. With no group
  nothing runs and no random number is drawn: a schedule without the rule places exactly as before (tested, sides too).
- **`lastPass` skips linked teams**; `balanceValue` refuses a swap that moves a group's seat to another building
  (same start is already its rule). R6's matching in `lib/club-schedule-same-time.ts` now calls `matchPlaces` too.
- **Never at the same time is `findApart`**, asked only of a placement every hard rule allows; its forbid is
  `placer|t{start}`. ⚖ **Ask 10 A's rank, as built:** the week keeps the best hard-clean placement by units handed out,
  and takes one that keeps the pair apart only when it hands out as much — so a "never" rule never costs a team time; when
  it can't be kept the report says so (`why: 'drafts'`).
- **The report is `ruleReport`** (`lib/club-schedule-gaps.ts`, pure), read by the engine's `measure`, `scheduleGaps`
  (the page and New schedule) alike. Per rule (`RuleKept`): `wanted`, `together`, `misses` (each with its first reason),
  `got` per member, `fewest`, `weekday` (the "on 8 of 10 Sundays" form only when the times are on one weekday, one a
  day). **Same time:** each of the fewest's practices is a time (R4). **Sharing:** each start a team of the rule practices
  is a time, kept when none of them practiced alone then (it is what the bill turns on; found by the dome's day-off test:
  counting the fewest's practices called a rule kept while 11U AA practiced alone twice). **Never:** each start two of
  its teams overlap. Reasons, in order: off (with its note), game, times, then sharing's `part`, kept, places (same time:
  no other free place there then), busy, cap, elsewhere, share; never: hand, drafts.
- **The card:** a sharing rule kept every time stays in the old one line (`kind: 'sharing'`, unchanged); a sharing rule
  that wasn't, and every same-time rule, is a `kind: 'rule'` measure, a line each (`ruleLine`, amber or a check). A
  same-time rule missing a few times costs a draft up to 6 points; sharing costs none (unchanged scores).
- **The page:** `ScheduleView.gameDays` — the game days of a sharing or same-time rule's teams, read only while "never
  on a game day" is on (`engineContext` with those teams; all ticked teams when a rule names a group, then kept to its
  members). The page line gains one sentence (`pageLine`'s `ruleWho`); the window one group per rule not kept
  (`RuleTable`: When · Why). The guard `schedule-parts-walk-faults.test.ts` now pins `teamIds: ruleTeamIds`.
- **Ask 13 A, as built:** `holdable` records each placement it drops (real weeks only); the draft's `kind: 'dropped'`
  measure keeps those whose slot is still open and whose team ended short, with `canTake`. ⚖ **Owner call: it is a line on
  the draft card, not in the window's free group** — the drafts step has no why window, and a saved schedule keeps no
  record of a drop (it would need a stored field: settings JSON or a migration). The back-to-back gap is fixed:
  `scheduleGaps`' `playsThen` reads `noBackToBack`.
- **After `/simplify` and `/review` (2026-11-27):** the report is its own module, `lib/club-schedule-rules-kept.ts`
  (the engine no longer imports the window's words), and reads the rules through `ruleChecks`, now in
  `lib/club-schedule-settings.ts` (with `dayOff`, the record and its note). The card's old joined sharing line
  (`kind: 'sharing'`) is retired: every sharing rule is a `kind: 'rule'` line of its own, kept ones in their old words
  (drawing d-1: "now every sharing rule has a line"). Game days are one question, `gameOn(team, day)`: the drafts' own
  (`Rules.gameOn`), the page's from `ScheduleView.gameDays`, which `readRuleGameDays` reads (games only, three columns; a
  failed read leaves the page whole). The window shows the rules as sections after the groups (`Gaps.rules`), not a
  group kind. The group's memory and cost are a placer's (`habitCost`, `memOf('same:{g}')`, `lastWeek`); `busyFor` is
  the one "free beside this week" check. **Review fixes:** `needsFor` hands a group's members the group's average week
  (in a week that can't seat everyone they were handed alternate weeks and never met); a group takes a prime start only
  while every member is owed prime, spent pick by pick; `balanceValue` keeps a linked team in its building (by team, not
  by seat); `unitsOf` counts a shared seat once; a same-time rule one of whose teams has no practice says so on the card;
  a rule is named as it is counted (its ticked members only); a sharing pool of three names the most telling partner's
  reason; "no back-to-back days" reads as "other" in the window (the rules' door), never "already plays those days".
  Not changed (owner-visible, low): a week's "never" forbids still come one per try; a rule's reasons don't model a
  practices-a-day limit or no back-to-back days (said as the fact left).
- **Owed, still: the dictionary line** for `rules.sameTime` (3A's note) — `DATA_DICTIONARY.md` carried another session's
  uncommitted edits again on 2026-11-27.
- **For 3C:** a hand move re-measures through `scheduleGaps` (the page already does), so the report follows a move with
  no extra work; `dropVerdict` / `ruleBroken` still know nothing of the rule. **For 3D's `/marketing` pass:** every new
  sentence is in `GAP_WORDS` (`ruleSpan`, `ruleHead`, `ruleExplain`, `ruleTable`, `ruleWhy`, `rulePageSentence`,
  `ruleWhen`) and `ruleLine` / `droppedLine` (`lib/club-schedule-words.ts`); "practised" is gated, so they say "practiced".

**Session 3C — hand moves.** `dropVerdict` / `ruleBroken` and `planMove` check the rule (R7, Ask 12 A: the tooltip, and
the notice after the drop repeats it in the held, wrapping face — the notice pill's held face, a Stage 2 build note);
the page's re-measure reads it. Tests.

**Session 3C build notes (2026-11-27, built; commit at the owner's word).** What 3D meets:
- **One check, `rulesBrokenBy`** (`lib/club-schedule-rules-kept.ts`, beside the report so the two read the rule alike):
  the slots as they stand plus a change's edits (`planMove`'s, or one week's), against the same-time rules — together is
  one start in one building (a side counts as a place, Ask 7 A), apart is never overlapping on a day. It names only what
  the change breaks: a group already apart, or a pair already overlapping, is the report's; a week that loses one start
  together but gains another loses nothing. It never refuses (R7: the one refusal stays a team twice at once). Each
  break: the team moved (the one dragged, or the one it swapped with), the others, and each day.
- **The drag's tooltip** (`dropVerdict`, `lib/club-schedule-view.ts`): asked after every hard rule (Ask 10 A: a booking,
  the per-day limit, a day off, start and finish times, a facility kept for others are said first), amber, it still
  drops. `teams` is required (the grid sends `view.teams`), so no reader can skip the rule by leaving it out. The one
  week's edits come from `landingEdits` (`lib/club-schedule-settings.ts`), the same rule `planMove` uses each week, so the
  tooltip and the drop can't disagree about what a move does. Drawn: "13U AA stays at 9:00 a.m., so they are no longer
  at the same time".
- **The notice after the drop** (the page's `pickWeeks`): the moved line, then a sentence per break (`breakNotice`):
  "It is no longer at the same time as 13U AA that Sunday." · "…that Sunday and 3 more." In the notice's new **held
  face** (`NoticePill stay`, `components/admin/kit/club/RepKit.tsx`): the white notice, the sentence wrapping, Undo kept,
  a close button, announced as an alert, and it stays until closed. A move that breaks nothing keeps the shipped fading
  notice. Its Undo stays as long as the notice does, against the version the page holds when it is pressed (the 8-second
  Undo works the same way, for a shorter time).
- **The which-weeks menu** (`WhichWeeks`, the keyboard path's Swap with… and the drop alike) says the tooltip's sentence
  under its head, in the warning ink, from the first scope that would break the rule (asked only as far as that one), and
  the menu is described by it for a screen reader. ⚖ One sentence for the menu, not one per choice: "This week only" may
  break nothing while "Every week" does; the notice after the pick says exactly what the chosen weeks broke.
- **Every reader reads the whole page** (the tooltip, the menu, the notice): a move on an added part (Phase 8) is still
  planned on its own part's slots, but its partner may stand on the schedule's own time, so the check reads every slot
  on the page (`WhichWeeks page={v}`).
- **The page's re-measure** already followed a move through `scheduleGaps` (3B), so the report's line and the Open slots
  window count the break with no change here.
- **⚖ Calls made in the build, for the owner (not drawn):** (1) **a swap that moves the OTHER team out of its group
  names it** — "13U AA stays at 9:00 a.m., so 9U AA and 13U AA are no longer at the same time"; the notice: "9U AA is no
  longer at the same time as 13U AA that Sunday." (2) **"Never at the same time" broken by a hand move warns the same
  way** — tooltip "16U AA practices at 9:00 a.m. too, though a rule keeps them apart"; notice "It is now at the same time
  as 16U AA that Sunday, though a rule keeps them apart." (the report's own "though a rule keeps them apart"). (3)
  **Change team in the slot window does not warn**: it is not a move, it gives a slot to another team; the report
  counts what it leaves. All three are words for 3D's `/marketing` pass (`SAME_TIME_WORDS.tip`, `.after`).
- **Tests:** `tests/unit/club-schedule-view.test.ts`, "a hand move that breaks a same-time rule…" (13): the drawn
  tooltip, same start in the same building, another building, side A and side B, the swap's other team, a group already
  apart, never, the hard rule first, twice-at-once still refused, the drag's edits are the planner's, the notice over
  three weeks and one, a week that gains a start back, the wiring.
- **Owed, still: the dictionary line** for `rules.sameTime` (3A's note) — `DATA_DICTIONARY.md` carried another session's
  uncommitted edits again on 2026-11-27.

**Session 3D — house league, then the stage's close.** The rule in `PracticeTimeWindow.tsx` under "Hand it to the teams"
(round 2 Ask 6 A), `planPractices` places a linked team at its partner's existing start where it can (a part holds one
team: the partner on the other side counts as together), R6 from both divisions' time, one notice line per rule before
Hand out. Then the close: `/simplify` and `/review` on the stage's diff; the ONE `/marketing` pass (the Stage 3 rows of
"Words for /marketing": the rule's names, the report sentences, R6's refusal, house league's door and lines — and, if
the owner wants it, the one next-step line for every cancelled house-league practice in the send's notice, left there by
the Stage 2 pass); `/docs` (the scheduler's rules help and Practice time); the board line; the Stage 3 walk at the
owner's word; Stage 4's build prompt. `/legal` and `/accounting` are not triggered (no new email, nothing new
collected, the bill does not change: R3).

**Session 3D, house league part — built 2026-11-27 (commit at the owner's word); the stage's close still to run.**
- **It needed a migration** (the session stopped and asked, as the prompt says): Practice time's settings are
  `league_practice_time`'s two integers per DIVISION, and Ask 6 A's rule names teams in any division, so it is the
  SEASON's. Owner 2026-11-27: "yes to both, go with your recommendation" — a migration, and **the rules are saved by
  Hand out, in the same step as the practices** (Cancel drops an unsaved rule). `/dba` 2026-11-27 approved a table with
  changes (all applied): **mig 560** `league_practice_rules` (season PK, `same_time` jsonb ≤ 20, `version`), and
  `league_practices_hand_out` dropped and recreated with `p_rules` / `p_rules_version` (default NULL, so the old caller
  and the scripts' checks keep working), service_role only, `search_path` pinned. **Applied to dev 2026-11-27**; prod
  pending (MANUAL_PROD_STEPS.json: apply before the promote that ships the code). Dictionary: the table, and the owed
  `rules.sameTime` line on `club_schedules.settings` (3A–3C's debt, paid).
- **The planner** (`planPractices` step 6, `sameTimeStep`, `lib/league-practice-time.ts`): after the plan has given every
  team its count, a week-by-week climb moves a linked team's practice to another start the week offers (a free seat, or a
  swap) and keeps a move only when the week keeps MORE of the rules; the hand-out's floors hold on every move. The other
  divisions' practices never move. With no rule naming this division, nothing moves and the rows are byte-for-byte the
  old ones (tested). The report (`kept`): same time counts each of the fewest's practices (R4), together = one start at
  one venue; never counts this division's practices overlapping another of the rule's; the commonest reason for the
  misses (before / after / between this division's starts, another venue, a day with no time, or held by another rule).
- **The rules module** `lib/league-practice-rules.ts`: the stored reader (drops a team gone since), the refusals —
  the club's own (`sameTimeProblems`, asked as they are) and R6 from BOTH divisions' time (each division's starts on its
  own settings) — the partners' fingerprint, and every word (`PRACTICE_RULE_WORDS`, all `[marketing]`).
- **The server** reads every division's time and saved settings, the season's teams and rules, and the other teams'
  practices inside this division's dates; a hand-out refuses `rules_changed` (another hand-out saved rules: the window
  takes the saved ones) and `changed` when a named partner's practices moved since the window read them.
- **The window:** the rules under the notice, "+ Add teams at the same time" under them, New schedule's rule row (its
  classes); a line per rule in the existing notice; a rule that can't be saved stops Hand out with an error line and opens.
  **Moved 2026-11-28** (owner, "build all 5", a design critique of the window): the rules and their door now sit **above**
  the result, and a good result is a plain line with a check (boxed only when short). Walk §587's wording says so.
- **⚖ Calls made in the build, for the owner (not drawn):** (1) **a rule added in a division's window must name one of
  its teams** (else, once saved, it would vanish from that window) — amber, "Name at least one U12 team…". (2)
  **Together is the same start at the same venue** (the club's "same building"); **never is overlapping times** (the
  club's), stricter than the drawn hint's "never at the same start". (3) **A division with no practice time yet refuses
  nothing** (R6 can't know it); the notice says "…has no practices yet". (4) **The partner's practices are all its live
  ones, hand-booked too.** (5) **A linked team never changes who goes without** in a short week (the turns stay equal); a
  rule may move a linked team off its usual part and clock (Ask 10 A: the rule ranks above the conveniences). (6)
  **The division handed out first can't move the other's practices**: its rule takes effect for the second division when
  that one is handed out (the ruling's "matches the other's practices as they stand").
- **Tests:** `tests/unit/league-practice-rules.test.ts` (19: the drawing's 6 of 10 and its two sentences, R4 and the
  floors, no rule = no change, never, two of one division, another venue, no practices, R6's faces, the club's refusal,
  another division's rule, the stored reader, the fingerprint); `league-practice-time.test.ts`'s body tests updated.
- **After `/simplify` (the close, 2026-11-27; 3A–3C had each had their own pass, so it read 3D and where 3D meets them):**
  the climb was 2.0 s with 10 rules and 5.5 s with 15 on a 20-team division (measured): a try now rescores only the
  moved teams' rules and works on numbers, writing a moved row back once a week — 0.1–0.2 s, the rows byte-for-byte the
  same on six fixtures (large, short time, sides, rules inside the division). The week list no longer cuts starts for a
  plan with no rule; one `clockOf` serves `partsOf` and `practiceStarts`; one `readRuleShape` serves the body and the
  stored reader. The window plans again only when the rules it plans on change (a half-filled rule's first team doesn't),
  `added` is a flag on the draft, the Teams list is memoised. The server reads the settings once and the partners beside
  the told teams. The rule row's words are New schedule's (`SCHEDULE_SCREEN_WORDS`, one home) and "on 6 of 10 Sundays"
  is the club report's `ruleSpan`. **Not taken:** the club's `ruleReport` for house league's counts (different keys, the
  drawn wording differs); the SQL step's own shape checks (`/dba`-approved defence, already on dev); `notHere` /
  half-filled refused on the server too (a behaviour question for `/review`); the rule row as a shared component with
  New schedule's, and one shared FNV hash (both outside this diff).
- **After `/review` (the close, 2026-11-27; five lenses, 3D only).** Fixed: (1) **a `changed` reload could save stale
  rules over another division's newer save** — the window now sends the version its DRAFTS came from
  (`rulesVersion` state), so a newer save is refused `rules_changed` and the window takes it; (2) **a rule vanished
  mid-edit** when its last team of this division was unticked, and Hand out then deleted it for the season (or saved a
  rule naming none of this division's teams) — a draft is `shown` for its life, so it is held instead; (3) **a "never"
  rule of two teams of this division counted each clash twice** ("on 20 Mondays" of 10) — once per pair now; (4) **a rule
  of two of this division's teams and another division's never lined up** (a move of one of them can't complete the
  time) — the climb also counts a step toward the partner's start, worth less than any time kept, only for such rules
  (two-team rules plan byte-for-byte as before); (5) **"after U12's time ends" said of a practice inside the time** — now
  against the time's end, "between" otherwise; (6) **"Each time" said of 6 of 10** — "On 6 of them"; (7) **"has no
  practices yet" said of two teams that never practice in the same week** — its own sentence (`fewestPractices`);
  (8) **a partner practice that started while the window was open refused the next hand-out** ("Another division's
  practices changed") — the window sends back its read's start (`saw.partnersFrom`) and the hand-out reads from it, held
  to the last day; (9) the window stays busy until a refusal's reload lands; (10) **mig 560 gained `notify pgrst, 'reload
  schema'`** (553's practice; a no-op on the schema, added after the dev apply — MANUAL_PROD_STEPS says so); (11) the
  dictionary's `version` CHECK and first save; the route's header. Tests: 5 new (`the /review fixes`) + the body's
  `partnersFrom`. **Accepted, not fixed (owner's to overrule):** two divisions handed out within the same second each
  plan on the other's old practices (no row is wrong, the floors hold in SQL; a rule may be kept less well than the
  notice said, until the next hand-out) — closing it means a practices counter checked under the season lock, a
  migration change; a runner can name every team in every rule and make the climb slow (own org, privileged); every
  hand-out now waits on the season's lock (by design: rules are the season's); Start next season doesn't copy the rules
  (by design: the dictionary's gotcha 2); the server doesn't refuse `notHere` itself (the window does; a crafted body
  can only save what the same runner could save from the other division's window).
- **Committed 2026-11-27 with the `/simplify` and `/review` fixes** (owner: "yes, commit it and re-apply 560 to dev");
  mig 560 re-applied to dev the same day with its reload line. Steps 1–3 of the close are done.
- **Still to run (the close, at the owner's word):** ~~`/simplify` and `/review` on the stage's diff~~ (done), ~~the ONE
  `/marketing` pass~~ (committed `fc7a74d45` 2026-11-27), ~~`/docs`~~ (committed `42b23b9c1` 2026-11-27), ~~the board
  line and records~~ (2026-11-27; the owner calls in one place under Stage 3's stage list), ~~the Stage 3 walk~~ (§587
  passed 2026-11-28), ~~Stage 4's build prompt~~ (written 2026-11-28, under Stage 4).

#### Stage 3 close prompt (written 2026-11-27 by Session 3D; owner: "give me the prompt to run the sequence")

> Pasted into a fresh chat (`/clear` first): *"Read and follow docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md
> — Stage 3 close prompt"*. Owner's go for the whole sequence is given by pasting it; each step that needs the owner's
> word says so, and the session STOPS there.

**Start.** `git status` first; other sessions share the working copy (never `git add -A`; commit through a private index,
`reference_partial_commit_shared_tree.md`; grep a shared file's staged hunks before committing,
`reference_shared_ledger_truncation.md`). Read the four Session build notes above (3A, 3B, 3C, 3D) — they are the
stage's record. **3D is uncommitted.** Its files, all of them its own:
`supabase/migrations/560_house_league_keeps_its_same_time_rules.sql`, `lib/league-practice-rules.ts`,
`tests/unit/league-practice-rules.test.ts`, `lib/league-practice-time.ts`, `lib/league-practice-time-server.ts`,
`components/admin/kit/club/league/time/PracticeTimeWindow.tsx`, `tests/unit/league-practice-time.test.ts`, this plan.
**3D's hunks only** in three shared files that carry other sessions' edits: `docs/agents/db/DATA_DICTIONARY.md` (the
`league_practice_rules` block and its table marker, the `league_practices_hand_out` mention in "Writes go through", the
`rules.sameTime` sentence on `club_schedules.settings`), `supabase/migrations/MANUAL_PROD_STEPS.json` (the `560_…` entry),
`tests/unit/team-move-coverage.test.ts` (the `league_practice_rules` STAYS line). Schema snapshots: refresh
(`npm run refresh:snapshots`) and include them. Known reds NOT this stage's (2026-11-27): `house-league-gate-guard`
(another session's season and time routes), the schema-parity baseline (every dev-only table awaiting prod), the admin
lettering, index-coverage and dot-join gates (other sessions' files) — say so, don't fix them.

**The sequence, in order:**
1. **`/simplify`** on the stage's diff: 3D's uncommitted files, plus 3A–3C as committed (`git log --oneline -12` for the
   Stage 3 commits; Sessions 3A `a9c3c78fc`, 3B `d551299ea`, 3C `c8c4cfb35`). Apply the fixes; re-run the focused tests
   (`tests/unit/league-practice-rules.test.ts`, `league-practice-time.test.ts`, `club-schedule-same-time.test.ts`,
   `club-schedule-engine.test.ts`, `club-schedule-view.test.ts`).
2. **`/review`** on the same diff; fix what it confirms. Points worth its eye in 3D: the climb's cost on a large division
   (it is a brute-force hill climb per week), the partners' fingerprint vs. a hand-out of the other division in flight,
   the rules lock order in mig 560, and the window's rules state across a `changed` reload.
3. **Commit 3D** (with the simplify/review fixes) at that point — **ask the owner first** ("commit?"), as every session
   did. Message names what changes for a league admin and quotes the owner's words.
4. **The ONE `/marketing` pass** for Stage 3 ("Words for /marketing", the Stage 3 rows): the rule's names and hints in
   New schedule and Settings, R6's refusals and reasons (`SAME_TIME_WORDS`), the report sentences (`GAP_WORDS` rule
   lines, `ruleLine`, `droppedLine`), the hand-move tooltip and notice (`SAME_TIME_WORDS.tip`, `.after`), and house
   league's (`PRACTICE_RULE_WORDS`). Put to the owner: **the one next-step line for every cancelled house-league practice
   in the send's notice** (left by the Stage 2 pass) — yes or no. Present the words; **STOP for the owner's approval**;
   apply them; commit at his word.
5. **`/docs`**: the scheduler's rules help (Teams at the same time, the report lines, the hand-move warning) and house
   league's Practice time article (the rule, the notice line, saved by Hand out). Commit at his word.
6. **Records:** the board line for this project (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, in the same commit as
   the records — it carries other sessions' edits, so your hunk only); this plan's Stage 3 marked built; the 3B/3C/3D
   ⚖ calls listed as owner calls in one place.
7. **The Stage 3 walk** — write it as a checkable Artifact (house rules: 20–50 boxes, one action per step, exact logins
   with `UATPassword2026!`, words traced to the render branch) covering New schedule's rule, the drafts and the report,
   a hand move, and house league's Practice time across two divisions. **Restart the dev server first** (new files and
   shared modules since the last restart). Hand it over; the walk runs at the owner's word.
8. **Stage 4's build prompt** (Like-for-like swaps between coaches: migration first, phone-first drawing in the coaches
   portal, `/legal` before hand-off), written from what Stage 3 changed, under Stage 4 in this plan. Then recommend
   `/clear`.

### Stage 4 — Like-for-like swaps between coaches (T1, T4–T7, T9)
Migration first. No money moves.
- [x] Drawing: the coach seeing the schedule's other teams (T4), proposing, the other coach answering, the club's one
      notice, the per-schedule switch (T7). Phone first: it lives in the coaches portal. **Drawn 2026-11-28 (Session 4A):**
      https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4, source `SCHEDULE_COACH_TRADES_DRAWINGS.html`; results under the
      build prompt ("Session 4A — what was drawn"). **All 13 asks ruled 2026-11-28 as recommended** (owner: "go with
      recommended"); the build is "Stage 4 build prompt, Sessions 4B–4E" below.
- [x] `/dba`, then the migration: a trade record (proposing team, other team, the slots each way, its state) modelled on
      the hand-back record; dictionary + snapshots as in Stage 2. **Session 4B, 2026-11-29:** mig 567, applied to dev at
      the owner's word; see "Session 4B — what was built".
- [x] A coach read of the same schedule's other teams: team name, time and field only. **Session 4C, 2026-11-29** (the pick
      list; see "Session 4C — what was built").
- [x] One locked step on accept: moves each team on the slot, moves each team's practice in place, refuses a team twice
      at once or a field kept for another group (T6), and records the trade so the next Send the changes does not report
      it as an unsent change. **Session 4B, 2026-11-29** (the field kept for a group is the server's check on the pinned
      version; the rest re-checked in the step).
- [x] "Like-for-like" is decided by the bill's own measure (same priced minutes at the same kept rate), not by eye.
      **Session 4B, 2026-11-29**, with Ask 3 B's length, part and teams.
- [x] The notice to the club (the schedule's builders), naming anything T6 lets through. **Session 4D, 2026-11-29**
      (ruled that day: the rules it lists are the same-time rules; see "Session 4D — what was built").
- [x] Permission: T5. Guard that the closed-season rules hold (a trade is an instrument: live season only). **Session 4C,
      2026-11-29** (`resolveClubPractice`, `canManageSchedule`, `clubSchedulerOn`; no year read).
- [x] A slot a club event holds is "a field the club keeps for another group" (T6), as House league's is: never traded
      (Board Ready Stage 5 Part 2, ruling 1, 2026-11-27). **Session 4B** (T8: only a team's practice on a slot the team
      holds is a side, so a slot an event, house league or nobody holds never trades; ticked at the Session 4E close).
- [x] `/legal` check before hand-off: a new notice between coaches and to the club. **Session 4D, 2026-11-29** (the
      club's notice; the coaches' notices were rechecked in Session 4C).

#### Stage 4 build prompt (written 2026-11-28 after walk §587 passed; closes the Stage 3 close's step 8)

> Pasted into a fresh chat (`/clear` first): *"Read and follow
> docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md — Stage 4 build prompt"*. **Pasting it is a go for
> Session 4A (the drawing) only.** No code and no migration until its asks are ruled and the owner gives a build go.

**Start.** `git status` first; other sessions share the working copy (never `git add -A`; commit through a private index,
`reference_partial_commit_shared_tree.md`; grep a shared file's staged hunks before committing). Commit only at the
owner's word. Read §2b (T1–T9, ruled: do not reopen them), this stage's list above, §3's two unruled lines that belong
here (a proposal lapses; families), and Stage 3's calls table. §1 of this plan predates Stages 2 and 3 and club events:
do not build on it.

**What a rep coach will do (the outcome to draw).** See the other teams' times on the same schedule, propose swapping
one of theirs for one of another team's, and the other team's coach accepts or declines. On accept both practices move;
the club gets one notice; no money moves. The club can switch trades off per schedule.

**What the code does today — opened 2026-11-28 (line numbers will drift):**
1. **The club's move cannot be reused as it is.** `club_schedule_edit_slots` (mig 562, from line 371) changes who holds
   a slot, bumps the version and sets `changed_since_sent`; it never touches a coach's practice. Practices move only in
   Send the changes (mig 553, the update from line 123). A trade needs its own locked step that moves holders **and**
   practices together, bumps the version (so the club's open preview and Undo go stale) and leaves `changed_since_sent`
   alone. A trade record by itself does not stop Send reporting anything: Send compares practices with holders.
2. **One practice per team per slot** (unique index, mig 326 line 306). A team with a cancelled or leftover practice on
   the slot it is receiving (it handed it back earlier) makes an in-place move fail. Send treats that as a reinstate.
3. ⚠ **Hand-back records can move money after a "no money" trade.** `measureWithHandBacks`
   (`lib/club-schedule-send.ts`, about line 719) adds a handed-back slot's minutes to a team's measure; a `landed` record
   is skipped only while the team holds that slot. A team that trades away a slot it handed back and got back can be
   counted twice; a team that receives one it once handed back can lose the add-back and be credited. Equal price is not
   enough: the step adjusts those records or refuses. Required test: trade, then an unrelated club change, then Send the
   changes bills only the club's change.
4. **A waiting money-back ask shrinks silently** if one of its slots is traded: accepting it counts only the slots the
   team still holds (mig 330, about line 290).
5. **A new day deletes the families' attendance answers and reminders** (mig 480 trigger), and `arrival_time` is not in
   the practice move, so it would keep the old clock. Everything else on the practice row travels with it.
6. **"A field the club keeps for another group" (T6) is not enforced anywhere on a write.** `keptOut`
   (`lib/club-schedule-settings.ts`, about line 225) is read by the builder and the reports only. The trade must check it.
7. **A regenerate keeps** past slots (`pinnedSlots`, `lib/club-schedule-keep.ts`) and locked, hand-moved or event-held
   ones (`keptAsStored`, `lib/club-schedule-holders.ts` line 83); an unmarked traded slot can be handed out again by the
   next regenerate.
8. **Who, today:** hand back needs the schedule permission (`canManageSchedule`); a money ask also needs money write
   (`app/api/coaches/.../events/[eventId]/hand-back/route.ts`). That is T5's "anyone who can hand a practice back".

**Leads from the helper census (NOT opened; verify before building on each):** coach reads show own slots only; the
season guard for a hand-back is in the route (`lib/club-practice-route.ts`), and a trade must pass it for both teams at
accept time; hand-back and take-back routes may not check the club scheduler's plan gate (if so, report it, and gate the
trade routes); `rulesBrokenBy` (`lib/club-schedule-rules-kept.ts`) can name broken same-time rules but its words assume
one moved team; there is no "over share" figure (derive it); `practiceFigures` (`lib/club-schedule-coach.ts`) prices a
practice from unrounded minutes and the kept rate; an unbilled schedule has no rate, and a permit not yet behind a bill
uses its current price; the builder notice (`tellBuilders`) can reach nobody and sends bell and push only; the other
coach needs a new notice kind, registered in types, labels, categories, icon and the guard tests (an act-on-it kind also
needs a needs-attention resolver); the settings reader drops unknown keys and settings are written only by a save that
re-cuts slots, so the switch may want its own column; added time is a separate schedule row with its own bill and rates;
store the slot id (set null on delete) plus copied times, as the hand-back record does, so a season roll or a removed
slot does not orphan a trade; next free migration was 567 (re-check).

**Session 4A — the drawing and the asks. No code.**
1. Verify the leads the drawing turns on.
2. Draw it phone first, in the Coaches Portal, from the shipped components (Artifact page, `/design` before hand-off,
   no dotted lines in cells or lists): the other teams' times (T4: team name, time and field only); proposing; the other
   coach's notice, answer and refusals; the pending, accepted, declined, withdrawn and lapsed states on both teams'
   events; the club's one notice with what it names (T6); the switch (T7); the computer width where it differs.
3. Put these asks with a recommendation each (none is ruled):
   - What makes two times **like for like**: the same price alone (a longer side can equal a shorter full field), or
     also the same length and the same count toward a team's share.
   - Which times the other coach list shows when the club has **unsent changes** (what the teams were sent, or the
     club's current draft), and whether a slot with an unsent change can be traded.
   - Whether **added time** counts as the same schedule (across it, the rates may differ).
   - A slot in a **waiting money-back ask**, and one with **hand-back history** (facts 3 and 4): refusing adds a blocker
     T6 does not list, so it needs the owner's ruling.
   - How far **"two places at once"** looks: the team's games, events and other schedules, as well as this schedule
     family (today's database check covers the family only).
   - **Families:** whether they are told, and what happens to attendance answers and the arrival time (fact 5).
   - **Lapse and withdraw:** when an unanswered proposal ends; whether a time can be in two open proposals.
   - **After a regenerate:** whether a traded time is kept as a hand move is, and how it reads to the club (fact 7).
   - **The switch:** on or off to start, including on schedules already final; what happens to open proposals when it is
     turned off.
   - **Who hears:** the club when no builder is active; bell and push only, or email too.
4. Run `/legal` on the drawn notices. Words are working words until the stage's one `/marketing` pass.
5. Publish, update this plan and the board line, and **STOP** for the rulings. Record only what is ruled.

#### Session 4A — what was drawn (2026-11-28; the 13 asks RULED the same day, all as recommended: "go with recommended")

Artifact https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4 (source `SCHEDULE_COACH_TRADES_DRAWINGS.html`). Tabs: 1 the
trade · 2 offer a trade (phone: a "Trade this practice" door above Hand back; "Trade for which time?" pick list; "Offer
11U AA this trade?" with this practice / every week and an optional note) · 3 the other coach answers (a Needs
attention notice and its reader; the offer callout on their own practice; Accept as a question window; its refusal
line; the page after) · 4 states and notices (pills, the waiting sentence, the "Traded with" line, who is told what) ·
5 the club (the grid's traded mark, Tools › "Coach trades…" with the switch and a list of trades and open offers, the
builders' notice with "Rules this trade breaks") · 6 computer width · 7 the 13 asks with a recommendation each.

**Asks, as ruled (the letter in brackets):** 1 one practice or every week (A, both) · 2 the pick list shows only times that
could trade (A) · 3 like for like = the bill's measure **and** the same length and kind of place (B) · 4 unsent changes:
list what the teams were sent; a practice with an unsent club change can't trade (A) · 5 added time trades only within
its own bill (A) · 6 a waiting money-back ask refuses until withdrawn; a hand-back taken back trades and its record is
closed; a trade can't give a team a time it handed back and still pays for (A) · 7 two places at once = everything on
the team's schedule (A) · 8 families told as when a coach moves their own practice (A) · 9 an offer ends at its first
practice's start, a club change or the switch going off; one open offer per practice (A) · 10 a traded slot is kept as a
hand move (A) · 11 the switch is off to start everywhere (A) · 12 the club's builders, else every owner and admin; bell
and push only (A) · 13 close the hand-back plan-gate gap in 4B (A).

**Corrections to the build prompt's facts (opened 2026-11-28):**
- **Fact 5 was wrong about answers.** Mig 485 dropped mig 480's trigger ("one attendance record", call C1): a new day
  clears no attendance answers, and the published privacy policy §9 says answers are kept. `arrival_time` is still not
  in Send's practice move (mig 553), so a trade must move it.
- **Fact 2:** the index is `(program_year_id, club_schedule_slot_id)`, with no status filter: one practice per team's
  season per slot, cancelled ones included. The in-place move problem stands.
- **Fact 7:** `keptAsStored` keeps a slot that is locked or `moved_by_hand`; `pinnedSlots` does not look at those flags.
  A trade that sets both (as a hand edit does) survives a regenerate.
- **Leads confirmed:** coaches read only their own team (the venue clash check is the one cross-team read); hand-back and
  take-back check `canManageSchedule` and the season route, and **neither checks `clubSchedulerOn`** (Ask 13);
  `tellBuilders` reaches the schedule's creator, sender and finalizer while still owner or admin, else nobody; the
  settings reader drops unknown keys and settings are written only by a save that re-cuts slots, so the switch takes its
  own column; added time is its own schedule row and bill; there is no "over share" figure; next free migration 567.

**What `/design` changed (17 findings, all applied before publishing):** the club grid redrawn as shipped (a row per
facility, a column per day, Monday first; slot times as ranges; the trade mark where the hand-back ask mark sits);
Accept, Decline, Withdraw and "Turn trades off?" are question windows (small centred cards on a phone); a refusal is the
window's reason line, not a card; the success sentence is said by the page after the window closes; the open offer's
sentence sits at the end of the practice page's body, as a waiting hand-back ask's does; the "Traded with" line uses the
page's moved-note slot; no dotted facts in rows (comma forms, a count over names); month bands; framed door rows; the
reader's own buttons (Open, Close, Delete); table headings at 12px; the switch window has no foot.

**What `/legal` found (applied to the drawing; the build rules go to 4B–4D):**
- MUST: the answers fact above (drawing corrected).
- MUST, a build rule: the public security page (`lib/security-page-words.ts`, the Coach row, also in the Board pack)
  says a coach sees "their own team … and nothing club-wide". T4 makes it untrue where trades are on; change the row in
  the build that ships the pick list: "Their own team in the Coaches Portal. Where the club turns on practice trades, the
  day, time and field of other teams' practices, and nothing else club-wide."
- The note: hint "Say why in a few words. Don't name a child or give health or family details."; helper "11U AA's
  coaches will see this."; read live from the offer, never copied into a notice or push; blanked when the offer closes;
  never in the club's notice, a family message or an email.
- The family message (if Ask 8 A) names only the family's own team's new time and place, and adds "and every week
  after, until {date}" for a weekly trade. CASL: the same class as today's coach-move email; nothing new owed.
- For `/plan`, not legal: `notifyFamiliesOfGameUpdate` also reaches a coach who is a linked parent on the team, so an
  accept could send that coach both "schedule change" and "accepted". Decided in 4C (the build prompt says so).

~~After the rulings (shape only)~~ — superseded by the build prompt below (2026-11-28).

#### Stage 4 build prompt, Sessions 4B–4E (written 2026-11-28 from the Session 4A rulings)

> **Four sessions, in order**, each pasted into a fresh chat (`/clear` first): *"Read and follow
> docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md — Stage 4 build prompt, Session 4B"* (then 4C, 4D, 4E).
> **Pasting a session is the build go for that session only.** The drawing is the spec: `SCHEDULE_COACH_TRADES_DRAWINGS.html`
> (https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4), with the rulings: §2b T1–T9 and the 13 asks of Session 4A, **all
> as recommended** (listed in "Session 4A — what was drawn" above, with its `/design` and `/legal` notes). Where the
> drawing and a ruling disagree, the ruling wins; where a session finds a ruling can't be built as written, it stops and
> says so rather than choosing.

**Start conditions (every session).** `git status` first: other sessions share the working copy. Never edit a file
carrying another session's uncommitted changes; commit through a private index (`reference_partial_commit_shared_tree.md`);
never `git add -A`. The previous session is committed. Each session ends with `npm run verify:changed`, `npm run
typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`), the focused tests, `/review` offered, a product-owner summary and
**commit at the owner's word**. Standing limits: **no money moves** (that is Stage 5): a trade never writes a bill, a
correction, a credit or `club_schedule_sends.team_values`; a slot held by house league, a club event or nobody is never
traded (T8, Board Ready ruling 1); live season only, and no route or page learns to read a year
(`tests/unit/coach-history-endpoint-guard.test.ts`); no new plan gate without `/strategy` (the trade uses the scheduler's
existing gate, `clubSchedulerOn`).

**The rules each session builds to (the rulings, said for the code):**
- **A trade** is one team's practice(s) for another team's practice(s) on the **same schedule row** (Ask 5 A: a schedule
  and its added time never mix). **This practice only**, or **every week** (Ask 1 A): pair *k* is (the offered practice
  + 7k days, the asked practice + 7k days), for each *k* where both teams still hold a live practice at that weekday and
  clock, from the chosen pair to the end of the schedule. A week that can't pair is named before sending and left out;
  at accept, one pair that fails a check refuses the whole trade.
- **Like for like** (Ask 3 B): the two slots of a pair have the same length, the same part of the field (`section_mask`
  weight; a whole field with a whole field, a side with a side), the same number of teams on the slot, and the same
  priced cents at the bill's kept rate (`slotFigure` / `keptRateOf`, `lib/club-schedule-bill.ts`; no second way to price
  a slot). A schedule with no bill compares length, part and teams only.
- **Tradeable** (Asks 2 A, 4 A, 6 A, 7 A, 9 A, T6, T8): a future, live practice of the team's live season whose practice
  still matches its slot (what the team was sent: same slot, time and place, and the team still holds it — a practice
  whose slot has an unsent club change is not tradeable); not in a waiting hand-back ask (case 1: refused until withdrawn);
  not a time the receiving team handed back and is still counted as paying for (case 3, `measureWithHandBacks`'s
  `landed`/`accepted` rows); not in another open trade, on either side; both teams free at the other's time across
  **everything on the team's schedule** (games, tournaments, every practice from any schedule, the team's own events;
  the pair being traded excepted); neither slot on a facility kept for another group for the receiving team (`keptOut`,
  `lib/club-schedule-settings.ts`). Case 2 (a time handed back and taken back) trades, and the old hand-back record is
  closed so the bill never counts it twice.
- **Who** (T5): `canManageSchedule` on the team, through `resolveClubPractice` (the live-season route), for offer,
  withdraw, accept and decline; the club's plan (`clubSchedulerOn`) and the schedule's switch on, at every one of them.
- **Ends** (Ask 9 A): unanswered at the start of the trade's first practice; when the club changes a practice in it (a
  hand edit, a regenerate, Send the changes, a take-off); when the switch goes off. One open trade per practice.
- **On accept:** one locked step swaps the holders, moves each team's practice in place (time, place, slot id, and the
  arrival time keeping its lead; the families' attendance answers stay — mig 485), marks both slots `locked` and
  `moved_by_hand` (Ask 10 A: a regenerate keeps them), bumps the schedule's version, and **leaves `changed_since_sent`
  alone**. The required test: a trade, then an unrelated club change sent, bills only the club's change.
- **Families** (Ask 8 A): each team's connected families get the existing "practice moved" message once for the run, their
  own team's new day, time and place only, "and every week after, until {date}" for a weekly trade (the `/legal` notes).
- **Who hears** (Ask 12 A): coaches who can change their team's schedule, by bell and push; the club's builders, else
  every active owner and admin; never email for these, never the person who acted. **Re-ruled 2026-11-29 for the coaches'
  trade notices** (owner "A", the question under Session 4C): never email unless the coach turns it on.
- **The switch** (Ask 11 A): off to start on every schedule, existing ones included; turning it off ends open trades and
  tells both teams' coaches; trades already made stay.

**Session 4B — the database and the locked step.** Run `/dba` on the shape first, then migration **567** (re-check the
next free number). Proposed shape, for `/dba` to settle:
- `club_schedules.coach_trades_on boolean not null default false` (its own column: the settings reader drops unknown
  keys and settings are written only by a save that re-cuts slots).
- `club_schedule_trades`: schedule, offering team, asked team, `cadence` ('one' | 'weekly'), `state` ('open' | 'accepted'
  | 'declined' | 'withdrawn' | 'ended'), `ended_reason` ('lapsed' | 'club_changed' | 'switched_off'), `note` (≤ 200,
  blanked when the trade closes), offered by / answered by, offered / closed at, `lapses_at`. Modelled on
  `club_schedule_hand_backs` (mig 328).
- `club_schedule_trade_pairs`: the trade, both slot ids (**on delete set null**) and both event ids, the copied start and
  end of each, a flag for open; a partial unique index so a slot is in at most one open pair (as `club_schedule_hand_back_slots`
  allows one waiting row per slot).
- `club_schedule_trade_accept` (and `_offer`, `_withdraw`, `_decline`, `_end`): the accept locks the schedule row, refuses
  when the schedule version moved since the server's checks read it (the TypeScript checks — like for like, `keptOut`,
  the rules a trade breaks — run on a read pinned to that version), re-checks in SQL what SQL can (holders, practices
  matching their slots, the open-pair index, both teams free, `assert_no_team_twice`), and does the swap above. Handle
  fact 2: the receiving team's own cancelled or leftover practice on the slot it receives blocks the in-place move; the
  step refuses it with a reason (do not delete or reuse that row without `/dba`'s word).
- Ending trades when the club changes their practices: amend the club's writers (`club_schedule_edit_slots`, mig 562;
  Send the changes, mig 553; the regenerate and take-off saves) or end on read — `/dba` decides, with the reason recorded.
  Lapsing at the first practice: end on read and in the daily job, so the notice goes out.
- The act-on-it notice kind needs the two `notifications_*_needs_attention_idx` partial indexes rebuilt (latest in mig 542).
- RLS on, service role only. Applied to **dev at the owner's word**; production in `supabase/migrations/MANUAL_PROD_STEPS.json`
  before the promote that ships the code; `docs/agents/db/DATA_DICTIONARY.md` and `npm run refresh:snapshots` in the same
  unit of work. A `.probe/` SQL proof, rolled back, of: accept, each refusal, the one-open-pair index, ending.
- The server library (`lib/club-schedule-trade.ts` or as `/dba` and the shape suggest): the pick list's candidates, the
  weekly pairing, like for like, every check above, and what a trade breaks (from `rulesBrokenBy`,
  `lib/club-schedule-rules-kept.ts`; its words assume one moved team — give the club's notice its own sentences). Tests in
  `tests/unit/`: each tradeable rule, the weekly pairing and its left-out week, like for like (a side never for a whole
  field; a shared slot only for a shared slot), the hand-back cases 1–3, and the required money test.

#### Session 4B — what was built (2026-11-29; the owner: "Yes, apply to dev", commits "two commits", 4A's first)

**The database (mig 567, applied to dev 2026-11-29; production in `MANUAL_PROD_STEPS.json` before the promote that
ships Stage 4's code).** `club_schedules.coach_trades_on` (off everywhere to start); `club_schedule_trades` (one row per
offer: schedule, offering and asked team, `one`/`weekly`, state, `ended_reason`, the note ≤ 200 blanked at every close,
`lapses_at` = the first practice's start); `club_schedule_trade_slots` (one row per practice and side per week, with the
slot SET NULL on delete, the practice as a plain id, the copied times, the teams on the slot, and its figure). The steps:
`club_schedule_trade_offer`, `_withdraw`, `_decline`, `_accept` (the locked step), `club_schedule_trade_sweep`,
`club_schedule_trades_set` (the switch), with `club_schedule_trade_row_stands`, `club_schedule_trade_close` and
`club_trade_arrival`. The two `notifications_*_needs_attention_idx` now carry **`club_schedule_trade_offered`** (4C
registers that exact kind). Proof: `tests/sql/coach-trades-fixture.sql` 8/8 on dev (rolled back) — off to start; the
offer and the one-open index; an old version and the wrong team refused; the accept (holders swapped, each practice moved
in place with its place's words, the arrival keeping its lead, both slots kept as hand moves, version +1,
changed_since_sent untouched, the note blanked; a weekly trade moving every week); busy, a waiting ask (case 1), a time
handed back and still paid for (case 3), a leftover practice (fact 2), each writing nothing; case 2's record closed;
withdraw and decline; the sweep ending a moved practice and a lapse; the switch off ending open trades and keeping
made ones.

**`/dba` rulings (Finding #59, and the migration's header):** (1) rows per practice and side, not a pairs table, so one
partial unique index holds a slot to one open trade on either side; (2) **ending when a practice in a trade changes is
ON READ**, by the sweep, not by amending the seven functions that write slots and practices; the accept re-checks the
same facts under the lock and ends the trade itself; (3) fact 2 is refused (`leftover`), never deleted or reused; (4) a
shared slot is in at most one open trade, whichever of its teams offers.

**The server.** `lib/club-schedule-trade-rules.ts` (pure): like for like, every tradeable rule, the pick list, the
weekly pairing with its left-out weeks, the offer rows, the holder edits and the club notice's own break sentences
(`tradeBreakLines`, working words). `lib/club-schedule-trade.ts`: `readTradeWorld` (one row read once: each slot's figure
by `practiceFigures`' arithmetic, unsent changes by Send's own `diffAgainstSent`, hand-backs, open trades, each team's
other commitments, `keptOut`), `tradeChoices`, `previewTrade`, `offerTrade`, `acceptTrade`, `withdrawTrade`,
`declineTrade`, `sweepTrades`, `setCoachTrades`. Tests: `tests/unit/club-schedule-trade.test.ts` (36; 39 after `/review`), with the
**required money test** through Send the changes' own `planChanges` and `changesMoney`: a trade, then the club adding a
practice for one of the traded teams, bills only that practice; and, with a hand-back record left open, would bill the
traded-away Sunday too (why case 2 closes it).

**Decided here, for 4C to build on (not owner rulings; say so if one should be):**
- `ended_reason = 'club_changed'` also covers a coach changing or cancelling their own practice in the trade (the sweep
  compares state, not who wrote it). The "ended" notice's words must say a practice in it changed, never that the club
  did it.
- The step's `practice_changed`, `lapsed` and `switched_off` answers come back with `ended: true`: the trade is closed
  and its "ended" notice is owed. Every other refusal leaves the trade open.
- A weekly trade lists a week as left out when either team has a practice that week but the two can't pair
  (`missing`, or the rule that refused it); a week where neither has one is no week of the trade.
- `readTradeNote` trims to 200; the step trims again. The note lives only on the trade row.

**Owed by 4C (from 4B's choices):** call `sweepTrades({ orgId, scheduleId })` on every coach read of trades and after
each club writer route (the hand edit, Save, regenerate, take-off, Send the changes, a club event's hold, a hand-back's
answer), and `sweepTrades()` from the daily job beside `sweepHandBacks()` (`app/api/platform-admin/dues-reminders/route.ts`),
each sending the "ended" notices from what it returns. The hand-back and money-ask routes should refuse a practice in an
open trade (today the accept refuses `waiting_ask` instead, which the asked coach would meet late).

**`/review` (2026-11-29, four lenses: the accept, money and hand-backs, the sweep and states, the pure rules), fixed:**
(1) the accept re-checks every week "still as offered" before any other refusal, so a changed practice anywhere in a trade
ends it even behind a week that would refuse (it answered `busy` and left an ended trade open); (2) the receiving team
already holding the slot it would receive is refused `leftover`, in the step and in the rules (the step raised a
duplicate holder row); (3) an offer writes its rows in one order, so two crossing offers meet on one slot and one is
refused, never each waiting on the other; (4) the server's accept goes straight to the step when the switch is off or the
schedule is no longer final (a pair's own refusal answered first); (5) a weekly trade's left-out week names the day the
other team practises when one side has none (it named the earlier of two weekdays, a day with no practice); (6) the
pick list orders by time, not by text; (7) `sweepTrades` takes an org with a schedule. Mig 567 re-applied to dev; the
fixture gained a "nothing written" check on every refusal, changed_since_sent proved left alone ON as well as off, the
place's words told apart, case 3 accepted, case 2 not closing another slot's record, the receiving team already a holder,
the changed practice behind a busy week, and the lapse sweep held to its own club; still 8/8. Unit tests 39 (the clock
change in March 2027, a Tuesday give for a Thursday take with a week of neither, the exact weeks forward, the holder
refusal; two money asserts that could not fail dropped).

**`/review` findings left, for 4C and 4E (not defects of 4B's rules):** an `unsent_change` on a slot of an open trade, a
stale trade's slot refusing a new offer (`in_a_trade`), and a co-team added to a slot all heal only by the sweep 4C runs
on every coach read and after every club writer (as owed above), so that sweep is not optional; the daily sweep runs every
club in one transaction (4C's daily job should loop per club); the refusals drop their `eventId`/`teamId`, which 4C's
words for a weekly trade's failing week will want; a slot's part of the field or permit changing leaves a trade open
until the accept refuses it `not_like_for_like` (the trade row keeps no part); a part schedule and its root locked in
opposite orders by an event hold and an accept is the existing writers' pattern; the money test builds the traded state
by hand, not from `tradeEdits`.

**⚖ Owner question from `/review` (case 2, money):** a time handed back with money back (accepted), given back by the
club, handed back again (landed) and given back again, then traded away: the accept closes the landed record, which
uncovers the older accepted one, and the next Send the changes would bill the trading team one practice it no longer
holds. Rare (four steps on one slot), nothing on production. Two fixes, each changing ruled case 2: **A** (recommended)
the accept also closes the giving team's older records on that slot, so the bill reads exactly as before the trade; **B**
refuse that trade (`handed_back`). Not built until ruled.

**Found and NOT fixed (other sessions' work, reported):** `npm run verify:changed` has four failures, none in this work:
`club_event_addresses` (a table on dev the team-move coverage test doesn't place), `scripts/seed-generate-walk.mjs`
reading `club_schedules` without the parts rule, and two public-page guards on the new club event page
(`app/[orgSlug]/events/[eventSlug]/page.tsx`, `components/public/ClubEventScheduleRow.tsx`).

**Session 4C — the coach's side.** Routes under `app/api/coaches/[orgSlug]/teams/[teamId]/…` through
`resolveClubPractice`, each checking `canManageSchedule`, `clubSchedulerOn` and the switch: the pick list, offer,
withdraw, accept, decline. **Ask 13 A:** add `clubSchedulerOn` to the hand-back and take-back routes in the same session.
Screens, from tabs 2–4 and 6 of the drawing, built from the shipped parts (`ScheduleEventSheet.tsx`, `ClubSlotParts.tsx`,
`ClubSlot.module.css`, `CoachRowList`, `KitDialog` form and question kinds, `NotificationFeedBody`/`NotificationMessage`):
"Trade this practice" above Hand back (only while the switch is on, the practice is ahead and the coach may change the
schedule); the refusal line's second sentence while trades are on; "Trade for which time?" (a phone list under month
bands, a table at 640); "Offer {team} this trade?" with its note hint and helper (the `/legal` words); the offer callout
on the asked team's practice; Accept, Decline and Withdraw as question windows; the refusal as the window's reason line;
the page's sentence after; the "Trade offered" / "Trade offer" pills; the waiting sentence at the body's end; the
"Traded with …" line in the moved-note slot. The notice kinds (offered — act-on-it, with its needs-attention resolver,
`clearSettled` at every ending, and the exact-list test; offered to the team's other coaches; accepted; declined;
withdrawn; ended): every registration place the census lists (types, labels, descriptions, category, section, push
default, icon, the coach preference list, `tests/unit/club-scheduler-guard.test.ts`). The note is read from the trade,
never copied into a notice or push line. Families: the accept calls `notifyFamiliesOfGameUpdate` once per team with the
weekly words; **decide here** whether its coach copy is sent beside the trade notice (today it reaches a coach who is
also a linked parent on the team, opened 2026-11-28, `lib/family-notify.ts` ~line 165), and say so in the summary. The security page's Coach row (`lib/security-page-words.ts`, also in the Board pack)
changes to the `/legal` wording in this session, because this session ships the pick list. `/ux` at 390 on the new
windows. `/legal` recheck of the built words before hand-off.

**Session 4D — the club's side.** Tools › "Coach trades…" (with its hint: "On: 1 trade, 1 open offer" / "Off"), the window
with the shipped `SwitchRow` saved at once, its "Turn trades off?" question, and the Trades and Open offers tables; the
traded slot's mark (the lock plus the two-arrow mark where the hand-back ask's sits), tooltip and slot-window line;
the builders' notice with "Rules this trade breaks" (left out when nothing breaks; never the coaches' note), sent through
`tellBuilders` widened to fall back to every active owner and admin when no builder remains (for a trade only, unless
`/review` says the hand-back's should follow — then report it). `npm run check:layout --changed` on the schedule page.

**Session 4E — the close.** `/simplify`, `/review` (the locked step, the checks, the endings), one `/marketing` pass
over every new sentence (they are working words), `/docs` (the scheduler's and the coach's help articles: turning trades
on, offering, answering, what the club sees), `/legal` recheck if the words pass changed a notice, and the walk (an Owner
QA Ledger entry and a checkable Artifact, named logins, `UATPassword2026!`; a fixture with two teams on one schedule, a
weekly pair with one missing week, a game that blocks, a hand-back taken back). Records: this plan, the board line, the
data dictionary. `/accounting` is not triggered (no money moves); Stage 5 will be.

#### Session 4C — what was built (2026-11-29, on dev; committed 2026-11-29 after `/simplify` and `/review`)

**What a coach sees (only once a club switches trades on, Session 4D; until then every schedule is off and nothing shows).**
On a club practice's page, for whoever can change the team's schedule: **Trade this practice** above Hand back, and the
club's sentence gains "You can trade it with another team on this schedule."; a practice with an unsent club change shows
the door as **The club is changing this practice** (off). **Trade for which time?** lists only the other teams' practices
that could trade (team, day, time and field: T4), under month bands on a phone and as a table (Day · Time · Field · Team)
in the 640 window, with the caption and the count of times that can't; an empty list offers Cancel alone. **Offer {team}
this trade?**: You give / You get, This practice only or Every week (its weeks, and each left-out week named by reason),
the optional note (the `/legal` hint and helper, at most 200), the lead sentence, Send the offer. The asked team's
practice carries the amber **Trade offer** pill and the offer callout (under the when line, above the place) with the note,
"Offered … by …", when it ends, Decline · Accept the trade; the offering team's carries **Trade offered**, the waiting
sentence at the body's end and one door, **Withdraw the offer**. Accept, Decline and Withdraw are question windows; a
refusal is the reason line (the button goes off; closing reads the season again); success closes the sheet and the page
says it once (Hand back's pattern). After a trade: "Traded with {team} on {date}; it was {day, time}." under the place.

**The routes.** `app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts`: GET the pick list (sweeps
first), GET `?take=` the two choices with the weekly run and its left-out weeks, POST the offer, PATCH accept or decline,
DELETE withdraw. Each through `resolveClubPractice` (live season), `canManageSchedule` and `clubSchedulerOn`; the switch is
the steps'. No year is read. **Ask 13 A:** Hand back and Take it back (GET and POST) refuse without `clubSchedulerOn`
(`no_scheduler`); withdrawing a waiting money ask (DELETE) stays open — it is money, not the schedule.

**4B's owed items, all done.** (1) `sweepAndTell` (`lib/club-schedule-trade-coach.ts`): the sweep and its "ended" notices,
never throwing, on every coach read of trades (the schedule read's `coachTradeMarks`, the pick list) and after every club
writer: the schedule PATCH (Save/regenerate/take-off through `keepTime`, a sent part's take-off, the hand edit), Send (the
whole club, for the added parts), a club event's hold (`field-time` PUT and an event made with field time — the hold takes
only open slots, so it should end nothing; swept anyway) and a hand-back's answer (accept and decline). An event's move
(`events/[eventId]` PATCH) is NOT swept: it also takes only open slots, and that file carries another session's
uncommitted work. (2) `sweepTradesDaily` in the daily job beside `sweepHandBacks()`, one club per call, audit-logged,
never failing the dues sweep. (3) `practiceSeries` leaves a practice in an open trade out of a hand-back's reach, and Hand
back and the money ask refuse it (`in_a_trade`: "This practice is in a trade offer. Withdraw it, or answer it, first.").
(4) "Ended" says a practice in it changed, never that the club did (a test holds it). (5) `pairWhy` carries the team and
the time a pair's refusal is about; the accept's reason line names them ("11U AA has something else on Sun, Jan 31.
Decline it, or ask 13U AA for a trade without that week."). (6) The notice kinds, exactly `club_schedule_trade_offered`
(Needs attention; resolver `tradeOffered`; `clearSettled` in accept (and its step's ending), decline, withdraw, sweep and
the switch; the exact-list test now 29 kinds, the index test re-pointed at mig 567) plus `_sent`, `_accepted`,
`_declined`, `_withdrawn`, `_ended` (know), in types, labels, descriptions, push defaults (all on), categories, icons and
the coach preference list; `tests/unit/club-scheduler-guard.test.ts` holds them. (7) **Decided here (Session 4C, not an
owner ruling):** the families' "practice moved" message goes once per team for the run, with ", and every week after,
until {date}" for a weekly trade, and **no bell to anyone the trade's own notices reached** (`skipBellUserIds`): a coach
who is also a linked parent on the team no longer gets the coach copy beside the trade notice. Email to families is
unchanged. (8) The Security page's Coach row: "Their own team in the Coaches Portal. Where the club turns on practice
trades, the team, day, time and field of other teams' practices, and nothing else club-wide" — the `/legal` wording with
"the team" added at the `/legal` recheck (the pick list shows whose each time is).

**Who is told** (Ask 12 A as re-ruled 2026-11-29; bell and push, never email unless the coach turns it on; never the
person who acted):
offered → the asked team's coaches (Needs attention, with facts; the push names teams only) and the offering team's other
coaches; accepted → the offering team's coaches and the asked team's other coaches, then each team's families; declined →
the offering team; withdrawn → the asked team; ended → the offering team, and the asked team too when the club turned
trades off. **The club's notice is Session 4D's** (the accept returns `breaks` for it).

**Where the drawing was not followed, and why.** The ended words ("The club changed one of the practices") — the ruling
wins. The opened offer notice's "Their note" row is left out: a notice's facts are stored, and the note is never copied
(confirmed by the `/legal` recheck). The Accept window's "The 6 families who answered…" count is not built (the sentence
says "Families who answered…"), and its "Your families are told" clause shows only when the team's schedule is open to
families (`/ux`). The sheet's header pill is not built: the list row's pill, the callout and the waiting sentence carry it.

**Checks.** `/ux` at 390 and 640: three fixes applied (the families clause, Cancel alone on an empty pick list, the chosen
row's edge); the pinned phone foot is taller on a tradeable practice (Trade + Hand back + the two-sentence line), as drawn.
`/legal` recheck (`docs/agents/legal/COACH_TRADES_4C_BUILT_REVIEW.md`): no MUST on the words; SHOULD applied (the row names
the team); **MUST, a release condition: "and the club is told" is true only with 4D's notice — never promote 4C without 4D.**
Tests: `tests/unit/club-schedule-trade-coach.test.ts` (new), the needs-attention, scheduler and screens guards; typecheck
clean. `check:layout --changed` NOT run: its signed-in session had expired and four public fixtures were missing (the
repair signs every session out, so it waits for the owner). No migration, no dictionary change.

**What `/simplify` changed (2026-11-29; no behaviour or word changes).** The day, weekday and list wording now comes
from the shared helpers (hand-back and permit words, `addCalendarDays`). The three Accept / Decline / Withdraw windows are
one component, and the two trade-door buttons one. The waiting sentence wears the hand-back ask's own classes. The pick
list's and the weekly choice's shapes are declared once and shared by the route and the screen. The "ended" notices are
read from each trade's record (so a switch-off, whose step returns no club, can be told in 4D), and a refused accept's
names are read only when it fails. The schedule read does less: it reuses `clubSources`, reads a schedule in full only when
it has a practice still to come, looks up names only for open offers, and the offer's two choices read the schedule once.

**What `/review` changed (2026-11-29; four lenses; every fix below confirmed in the code).**
- An answer names the offer the coach is looking at (it answered "whatever is open now": a newer offer could be accepted on
  unseen terms). A weekly offer is refused if its weeks are no longer the ones shown. A "Try again" refusal leaves the
  button on.
- The other team is told a coach's **name only** (offer, callout, waiting line, "Withdrawn by"): the shared namer fell back
  to the email address.
- Ask 4 A's "The club is changing this practice" now shows when the unsent change moved the team off the slot or took the
  slot off (it showed no door).
- Weekly truth: the families' message names the weeks left out and says when some weeks are at a different place; the
  callout, Accept window and notices name every field the run uses, and the Accept window the weeks that don't move.
- A refusal while an offer is still being made no longer says an offer ended; the unbilled caption's grammar; a one-practice
  accepted notice names its day once; the accept toast's double period; a note no longer follows to another team's time, and
  the pick can't change while its weeks are being read.
- Families are told even if a coach notice fails; each team's family bell is skipped only for those told of that team's
  move; the accepting coach gets no "ended" notice for their own tap; one trade's or one club's failure no longer drops the
  rest (daily sweep included); a coach's own hand back and take-back sweep too; the read also sweeps a schedule since
  switched off or reopened.

**Found and not built (none blocks 4C; each needs its own word or a later session).**
1. A season closed with an offer open: the offer waits until it lapses (accept refuses). Needs the database's "still
   stands" check (a migration).
2. A money ask or hand back racing an offer on the same practice, or an ask on a shared slot another team has offered, can
   leave both open; the accept refuses. Needs a database check.
3. On a plan without the scheduler the Hand back and Take it back doors still show and are refused (Ask 13 A closed the
   routes).
4. A coach who is also a parent and has muted the trade notice gets no family bell for that move (the notice sender doesn't
   report who it reached).
5. A practice in an open offer is left out of Hand back's "This & future" and "All" without saying so.
6. For 4E's words pass: the caption's "same … place" (the rule is the same share of a field, not the same field); "N other
   times" counts practices; a refusal can say another team handed a time back.
7. The daily sweep's audit entry reads "Not recorded" for a reason (one line in `lib/platform-audit-reason.ts`, outside
   this session's files).

**⚖ Email — RULED 2026-11-29 (owner: "A").** Ask 12 A had ruled "never email for these", and the coach's "Your club" card
draws an Email switch for the six trade notices (off by default, as every club notice there). The ruling now reads:
**never email unless the coach turns it on**; a coach who does is emailed the title, body and link, never the note.
Nothing in the code changed. Item 7 above (the audit entry's reason) is not built: its file was not approved.

**Left for 4D and 4E.** 4D: the club's notice (and `tellBuilders` widened), the switch window, the slot's mark. 4E: the
words pass over every sentence above, `/review`, `/docs`, the walk. Case 2 (the owner question above) is still unruled and
not built.

#### Session 4D — what was built (2026-11-29, on dev; committed 2026-11-29 after `/simplify` and `/review`)

**What the club sees.** On a schedule's page, **Tools › Coach trades…** with its hint ("On: 1 trade, 1 open offer" / "On" /
"Off"). The window carries the shipped switch row, **Coaches can trade practices**, saved at once; turning it off asks
**Turn trades off?** (open offers end and both teams' coaches are told; trades made stay). Under it, **Trades** (newest
first, who agreed each) and **Open offers** (soonest to end first). A traded time wears the lock and a quiet two-arrow
mark on the grid, its label and tooltip say whom it was traded with, when and whose it was, and the slot window has a
**Traded** row. When two coaches agree a trade the club gets one notice, **{team} and {team} traded practices**: opened,
each team's new time and the time it was, who offered and who accepted (names only), and the rules the trade breaks (left
out when none does). The coaches' note is never read on the club's side.

**Server.** `app/api/admin/schedules/[scheduleId]/trades/route.ts` (GET sweeps, then lists; PATCH `{ on }`), through the
scheduler's gate and the Rep Teams door (asked of the schedule and every added part); an added part's address reads its
schedule's family. The schedule read returns the
Tools hint and each slot's traded mark (an accepted trade, the receiving team still holding the slot; final schedules
only). The coach route's accept calls `tellClubOfTrade` after the coaches' and families' notices, in its own try. The new
kind `club_schedule_traded` is registered in types, labels, description, the Schedules section, push default, category
(know), icon and the scheduler guard; the facts gain **Breaks**. `tellBuilders` takes, for a trade only, a fallback to
every active owner and admin and a Rep Teams filter. Added time made on a schedule with trades on takes the setting. No
money moves, no year is read, no migration.

**Rulings (owner, 2026-11-29, all as recommended).** (1) The club's notice is emailed only if the member turns it on (off
by default), the coaches' rule. (2) "Rules this trade breaks" lists the same-time rules only (the check a hand move uses);
the drawing's "Game day" row was the drawing's error. (3) One switch for the page: it sets the schedule and every added
part; time added later takes the setting. (4) The opened notice uses the shared fact vocabulary (Now, From, Answered by,
Breaks), not the drawing's team-name labels.

**Opened notice laid out again (owner, 2026-11-30: "yes, build all three").** Under **Now** each team is its own block:
team (bold), new day, time and field, then "Was …" in grey (a stored list flag, `stacked`; a notice sent before it keeps
the one-line form). For every opened notification: the date and time sit on their own line under the kind, with no leading
dot, and the label column is 6.25rem so "Answered by" stays on one line.

**Decided here (Session 4D, not owner rulings; say so if one should be).** The Tools hint reads "Off" whatever was made; a
waiting ask's mark wins the slot's corner over the trade mark (the slot window shows both); the Tools item is
computer-only, like every Tools item on this page; the switch can be turned on before Finalize, with the line "Coaches can
offer trades once this schedule is final."; the person who accepted is never told, even if an admin.

**`/ux` (three fixes applied):** Try again on a failed read; the not-final line; the notice reaches only people who can
open Rep Teams. **`/legal`** (`docs/agents/legal/COACH_TRADES_4D_BUILT_REVIEW.md`): no MUST; SHOULD applied (the switch's
hint ends "and the club is told each time"); nothing published changes.

**Release condition: ship 4C and 4D together, mig 567 first.** "And the club is told" is true only with 4D's notice, and
4D shows and switches what 4C built.

**`/simplify` (2026-11-29; quality only, no behaviour or word change).** One words helper for a slot's day and time; the
trades route and the schedule route share one read of the family's schedule (`loadFamilyRoot`); the added-time inherit
moved beside the switch (`inheritCoachTrades`); the traded marks are one read by schedule (checked against the earlier
shape on dev, read-only); the notice reads the owners and admins once.

**`/review` (2026-11-29, high-risk, four lenses; no critical or high; the owner: "yes, fix 1–8").** All eight fixed:
1. The Rep Teams door is asked of every added part, not only the schedule (`familyRepTeamsRefusal`); where it refuses,
   the Tools item is left off.
2. The person who accepted is dropped before the builders' fallback is chosen, so a coach who is the one builder left no
   longer leaves the club unheard.
3. A switch that fails partway still tells the coaches of every offer it ended; added time deleted meanwhile is skipped.
4. After a failed save the window re-reads the switch, and the page re-reads the Tools hint.
5. The page reads On when any of its rows is on, so Off then On repairs added time that differs. The inherit logs a
   refusal.
6. The one-practice notice names both days, the earlier first; a weekly notice starts from the earlier day. No new
   information: the opened notice already shows both times, so `/legal` was not re-run.
7. "Trades are on / off for this schedule." shows in the window, not behind it.
8. Each of the window's two faces names its level, so the keyboard stays inside when one replaces the other (not tried in
   a browser).

Re-check of the fixes only: the changed parts reread, no second reviewer.

**Checks.** Typecheck clean; `tests/unit/club-schedule-trade-club.test.ts` (new) with the scheduler, screens, trade,
trade-coach, needs-attention, notification-facts, security-page, table-recipe and coach-history guards and 15 other tests
that read these files; `lint:focused` clean (one older warning in `lib/types.ts`); `check:spelling` clean. The dev server
was restarted at hand-off (the platform admin sign-in page answers 200; no Supabase `EACCES`). **The schedule page's layout
check is owed to 4E:** the club owner's test sign-in had expired and the owner chose to skip the repair, which signs every
session out. After the `/review` fixes: typecheck clean; 1,261 of 1,262 schedule, notification and window tests pass (the
one failure is the parts guard on another project's `scripts/seed-generate-walk.mjs`); lint, spelling, org-context and
org-slug checks clean for this work.

**Found and not built.**
1. The hand-back and review-reply notices to the club still reach nobody once their builders leave, and their builders path
   doesn't check Rep Teams access. Recommended: the same fallback and filter, as their own small change.
2. Added time made at the same moment the switch is turned can miss the setting. The page then reads On if any row is on,
   and Off then On repairs it. One locked step for the whole page would need a database change.
3. Minor, from `/review`, no fix recommended now: the "Turn trades off?" offer count dates from when the window opened;
   the Tools hint can count an expired offer until the next read; a traded mark can return if the club moves that time away
   and later gives it back; the club notice does not check the plan carries Rep Teams (not established that a trade can
   happen without it); the "note is never read" test does not cover the shared trade read (no leak found).
4. Case 2, the money question under Session 4B, is still unruled (recommended: A).
5. Session 4C's "Found and not built" list is still open.

**Left for 4E (beyond its prompt above).** The words pass also covers 4D's sentences (the club's notice, the window, the
Tools hint, the traded slot's line, the notice's preference label and description). The schedule page's layout check. The
walk covers what no browser has seen: the window and its two faces (the keyboard, the pill inside the window), the grid
mark, the opened notice, and an admin kept out of Rep Teams on a schedule whose added time holds rep teams. `/review` of
Stage 4 starts from 4D's findings above rather than finding them again.

#### Session 4E — the close (2026-11-29, on dev; commit at the owner's word)

**Case 2, RULED 2026-11-29 (owner: "A").** The accept also closes any ACCEPTED hand-back record of the giving team's on
the slot that is older than a landed one (mig 567's step 3; the measure reads only a slot's latest record per team, so
closing the landed one alone uncovered the accepted one and billed the team a practice it traded away). An accepted record
with no landed one after it stays: it is counted before the trade and after. Mig 567 **re-applied to dev at the owner's
word** ("Yes, re-apply to dev"); `tests/sql/coach-trades-fixture.sql` 8/8 (rolled back), now proving the older record closes
and a newer one stays; three money tests in `tests/unit/club-schedule-trade.test.ts` (closed: only the club's change is
billed; left open: the traded-away practice is billed again; before the trade: the landed record stands in front). ⚖ A
consequence, recorded (`/review`, Low): in that four-step case the club's answered money-back row for that ask lists one
practice fewer than its credited amount; the amount is unchanged. Avoiding it needs a column; not built.

**`/simplify` (quality only; four lenses across the 4B/4C/4D seams).** The place words come from the shared
`clubPlaceWords`; the org day from `orgDayKey`; the no-end length from `DEFAULT_BOOKING_MINUTES`; the rule notice's list
from `joinWithAnd`; the unused `readTradeCadence` is used; one `noScheduler` refusal for the hand-back, take-back and trade
routes (`lib/club-practice-route.ts`); the daily sweep calls `sweepAndTell`, which now returns what it ended and whether it
failed; a refused accept reads the trade row alone; the Tools hint counts with two head counts; the club's tables split by
state; the pick list reads the practice's schedule once. **Kept as they were:** the five `clearSettled` calls (the
needs-attention guard reads each ending's own call; a helper hid them from it). **Skipped (reported):** moving the club
writers' sweeps into the shared write functions (one of them, `lib/club-events-server.ts`, carries another session's
uncommitted work; behaviour risk); skipping the sweep when trades are off (a failed switch can leave a stray open offer);
dropping the sweep after a club event's hold; reading an accept's trade once for all three notices; `tellBuilders`' read of
every owner and admin on its common path (a handful of rows); the coach schedule read's extra round trip; the words file's
repeated day-and-time forms (left to the words pass).

**`/review` (high-risk, five lenses: the locked step, the tradeable checks, the endings, security, the seams; 31 findings →
22 after dedup; no Critical or High; one refuted).** Fixed at the owner's word ("fix all five + the proof"):
1. Each team's other commitments were read to `ends_on`T23:59:59**Z**: an evening on the schedule's last day (Toronto is
   4–5 hours behind UTC) was not read, so the pick list offered a time the accept refused. The window now runs to the
   row's last slot or that day, whichever is later, plus a day.
2. An open offer past its first practice's start read as a live "offers to trade" in Needs attention until a sweep; the
   resolver now reads it as lapsed.
3. The Tools hint counted open offers without sweeping (the window sweeps): the page now sweeps when there is an open offer
   to count, then counts again.
4. The accept's TypeScript pre-check returned the first week's refusal before reading every week for a change, so a
   changed practice behind a refusing week left a dead offer open with the wrong reason; every week is now read first, as
   the SQL step does.
5. T4: the weekly preview sent each left-out week's raw reason (another team's game, hand-back, money-back ask). A
   left-out week now carries its team (`TradeWeekLeftOut.teamId`), and `leftOutForCoach` turns a reason about the other
   team into `other_team` ("the other team can’t trade that week").
Plus: the fixture's newer-accepted-record case. Refuted: "a new day deletes the families' answers" (mig 485 dropped mig
480's trigger). **Recorded, not fixed (Low):** an "ended" notice that fails to send is never retried (and the switch-off's
second team shares the first team's try); the daily lapse sweep runs after the dues sweep with no guard of its own; a
decline or withdraw of a lapsed-but-unswept offer records declined/withdrawn, not ended; the club writers' sweeps pass no
actor, so a club admin who is also the offering coach can be told "ended" for their own edit; an open offer blocks the
asked team's hand-back until it ends (an offer can be re-sent to hold it); a weekly offer with no `days` skips the "weeks
you were shown" guard; an event with no end counts as 90 minutes even where the game is longer; a waiting money-back ask
on a shared slot blocks the other team's practice too (as the SQL does); the coach's "Traded with" line stays on a practice
the club later moved while the club's grid mark goes; `p_version` null would skip the version check (never passed null);
a timestamp tie between a landed and an accepted record could leave the accepted one uncovered; a trade-closed landed
record reads as "taken back" in the money person's hand-back notice; the coach practice read runs a sweep and a full
trade read per traded schedule (measure on a big club).

**The words pass (`/marketing`, one pass, 16 changes, owner: "All, short caption").** The pick list caption says the rule
("of the same length, on the same share of a field and shared by as many teams, at the same price") and its count counts
practices ("Not listed: N other practices still to come…", 4C item 6 a and b); the offer callout, its end date, the waiting
sentence (one period after a clock), the Accept window's "Arrival times move with the practices"; left-out weeks say "your
team"; ⚖ T4 (4C item 6 c): the refusals no longer name another team's business ("{team} isn’t free on {day}", "{team}
can’t take that time in a trade", "One of these practices can’t trade right now"); the club's notice says "{n} practices
each"; the switch hint says "trade" and "share of a field" and keeps "and the club is told each time"; "Keep trades on";
two preference descriptions; Needs attention's "This offer is no longer open." Tests re-pointed.

**`/legal` recheck** (`docs/agents/legal/COACH_TRADES_4E_WORDS_RECHECK.md`, includes 4D's two-day one-practice notice): no
MUST; the fix makes the Security page's Coach row true where it was not; **SHOULD applied** (owner "Fix now"): the coach
trade route returns one neutral code (`cant_trade`) for `busy`, `leftover`, `handed_back`, `waiting_ask` and `in_a_trade`,
the words made from the real code first.

**`/docs`.** The coach's article: a new section "Trading a club practice with another team" (`#club-practice-trades`, four
answers, three questions) after the club-practices section, whose hand-back answer gains one line (a practice in an open
offer can't be handed back). ⚠ **The club scheduler's article is OWED** (owner 2026-11-29: "wait for that session"):
`lib/help-content/org.tsx` carries another session's uncommitted photos work, and the start conditions forbid editing it.
Write it in its own commit once that session commits: Tools › Coach trades… (off to start; one switch for the schedule
and its added time; on before Finalize, offers only once final; off ends open offers and tells both teams; trades made
stay), the Trades and Open offers tables, the traded mark and the slot window's Traded row, the one notice (the
schedule's builders, else every owner and admin who can open Rep Teams; never the note; the same-time rules it breaks).

**Layout check: NOT RUN** (owner 2026-11-29: "Skip it, walk covers it"). It could not have seen these screens: its coach
sign-in is `uat-test-org`'s, which has no club schedule, and no screen opens the Coach trades window. Its sign-in had
expired, and the repair signs every session out and resets the two-step account. Owed as its own small change: a club
coach screen (the `repClubCoach` session exists, unused) and the Coach trades window in `scripts/layout-screens.mjs`.

**Checks.** Typecheck clean; lint focused clean; spelling clean; the trade, scheduler, needs-attention, notification and
possessive tests pass (316); the whole suite's four failures are other sessions' (the parts guard on
`scripts/seed-generate-walk.mjs`, `lib/club-events-words.ts`'s possessive, the club home's Open now list, the tryout state);
`verify:changed`'s own focused lint crashed on another session's file set (a missing `react-hooks` plugin) and the dot-join
check flags lines outside this work.

**Release condition (unchanged): 4C and 4D go to production together, after database change 567 (run the EDITED file).**

**Walk §597 PASSED 2026-11-30, 40 of 40** (owner paste-back, no notes). What it left out is listed in its ledger entry.

### Stage 4 follow-up — the pick list when many teams could trade

Raised by the owner 2026-11-30 ("what would this look like if there were 20 other teams I could trade with?"). The
shipped list is one row for every date of every team, with no filter: at 20 teams and 120 times, measured in the drawing,
about 8 windows of scrolling on a computer and 10 screens on a phone; a week at a time, about 2 and 3.
Drawing: `SCHEDULE_COACH_TRADES_LONG_LIST_DRAWINGS.html`, https://claude.ai/artifact/GZTHNQ7ZStqwUUpZ8SX7Cg.

**Ruled (owner, 2026-11-30), all as recommended:**
1. **A long list opens on the week of the coach's practice**, with a Team filter (not on a list of teams).
2. **Picking a team shows all of that team's dates** (not only that week's).
3. **A short list, 15 times or fewer, shows whole**, with no week arrows and no filter.

**Drawn on those tabs, not asked separately:** the week arrows are the schedule calendar's date row (`ScheduleDateNav`)
and the filter is the reports' one-choice pill (`SingleSelectDropdown`, `restQuiet`); your practice, the arrows and the
filter stay put while the list scrolls; day headings replace the Day column in the week view, rows by start time then
team name; the foot names the chosen time only while its row isn't listed; "Schedule" becomes a labelled line in place of
the bold "Times on … you could trade for" (long and short lists); a week with no time says "No times to trade this week."

- [x] Drawing, with the `/design` pass on the rendered pages
- [x] Asks 1–3 ruled
- [x] Build (owner 2026-11-30: "build it now, and rename the test schedules too"), on dev 2026-11-30. No database
      change. `lib/club-schedule-trade-pick.ts` (which rows; tests), `components/coaches/ClubTradePickList.tsx`,
      `ClubTradePill.tsx` (moved, so the list can use the calendar's date row without an import loop), a `pinned` slot on
      the shared window (`KitDialog`, passed through `QuestionShell` with `steady`), the coach's help article's pick step.
      A practice on added time names its schedule and "Time added …" on two lines (the stored name joins them with a dot).
      The trade walk's test schedules and permit lost their dots (renamed in place on dev; §597's ledger entry, walk page
      and fixture match, its step B2 says the two labelled lines).
- [x] Looked at in the real window on dev at 1280 and 390, the long list fed to that browser only (120 rows): week view
      about 2 windows of scrolling on a computer and 3 screens on a phone; scroll reset after a week step fixed there.
- [x] `/simplify`, `/review` and the commit (owner 2026-11-30: "run /simplify and then /review and commit"). Cleanup:
      the window's own level change scrolls a new list to its top; the calendar's week step and date row (a new `ends`
      prop) are reused; rows sorted once, by the route; added time reads its schedule's name instead of cutting it from the
      stored one. Review fixes: Escape with the Team menu open closes the menu, not the window; a pick leaves the keyboard
      on the pill; a refusal clears when the week or team changes; below 360 px the Team pill wraps (it ran off a 320 px
      screen); a practice whose time the club took off, unsent, is refused rather than failing. In the same commit, the
      pick list's practice-to-schedule lookup (two reads: the committed one-read form fails, there being no foreign key).
- [ ] Owner's browser look at a long list (no test data holds more than 15 times)

**Left from the review, not built:** on a phone turned sideways (844 × 390) the pinned lines leave one time visible.
One older behaviour of the window: the Next button becomes Send the offer in place.

- [x] Two older behaviours, fixed after the commit (owner 2026-11-30: "fix the note and the out-of-date list"): a close
      from the list asks first while a typed note is held (the window's shared ask: Keep writing, Discard); a refused
      Next, a "changed" refusal, and the back arrow after a refused send read the list again, and a list the practice is
      refused outright is taken off the screen, the sentence staying. An offer view shows only for the time it was read
      for. Checked in the real window at 1280 and 390, every call answered inside the test browser.

### Stage 5 — Give and take, the bill follows (T2, T3)
Migration only if Stage 4's record needs it.
- [x] Drawing: give and take as a trade with one side empty; what each coach is told it costs before agreeing; the
      paid-in-full case as it reaches the club's money person. **Session 5A, 2026-11-30**; its asks ruled that day.
      ⚠ The build is "Stage 5 build prompt, Sessions 5B–5E" below, which corrects the next line.
- [x] Price the trade for exactly the two teams with the existing arithmetic (`changesMoney`, `billCorrections`,
      `correctionInstallments`) at the kept rates. No second way to price a slot.
- [x] Move the baseline in the same step (`club_schedule_sends.team_values`), with the hand-back add-backs
      (`measureWithHandBacks`), so the club's next Send the changes neither bills nor credits the trade again.
      **A dedicated test:** a trade, then an unrelated club change sent, bills only the club's change.
- [x] T3: the giving team already paid → a request to the club's money person (the shipped path for a loss on a paid
      bill), not an automatic credit.
- [ ] The notice names a team now over or under its share (T6).
- [ ] `/dba` review of the step; `/review` on the money path. **`/dba`: Session 5B, 2026-11-30 (Finding #61).** `/review`: 5E.

#### Session 5A — what was drawn (2026-11-30; the 10 asks RULED the same day, all as recommended)

Artifact https://claude.ai/artifact/J52NB2YB4mZzC4i62DXWpg (source `SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html`). Tabs:
1 the idea · 2 give a practice · 3 the money · 4 the other coach · 5 waiting and after · 6 uneven trade · 7 the club ·
8 asks. Built from the Stage 4 drawing and the shipped trade components; `/design` (19 findings, applied before
publishing) and `/legal` (below) by helpers. **No build go.**

**Ten asks, RULED 2026-11-30 as recommended, the letter in brackets** (owner: "i agree with your recommendations, go
ahead with the build prompt"): 1 what moves: give only, give + uneven trades, or also asking for a
practice (B) · 2 where a give starts: its own door or inside Trade (A) · 3 who, when money moves: schedule + money edit,
also money view, or two people (A) · 4 giver already paid: goes through and the amount waits as owed, the whole give waits
for the money person, or the money person may decline (A) · 5 taker's due date: as Send the changes, or the next date
still ahead, else 14 days (B) · 6 a fully billed budget line: never refuses, or refuses (A) · 7 giver pays while it waits:
goes through, or the offer ends (A) · 8 switch: a second one for gives and uneven trades, or the one switch (A) · 9 where
the taker finds it: a dashed row on its day, or a note on top (A) · 10 families: both teams', or the cancel only (A).
**Drawn as defaults, to be corrected if wrong:** as swaps (one or every week, note, one open offer, same checks, lapse),
**except** a money offer starts on "This practice only"; the taker gets a clean practice; an unbilled schedule moves no
money; one team per offer; a closed fiscal year or no running season refuses.

**Read from the code 2026-11-30 (opened this session unless marked lead):**
- ⚠ **This corrects the "existing arithmetic" line above.** `changesMoney` (`lib/club-schedule-send.ts`) measures each
  touched team's whole **current** schedule, unsent club edits included. A give priced through it would bill or credit
  those edits and move the baseline past them. Price the moved slot(s) only (`slotFigure` at the kept rate), the same
  cents on both sides, and move each team's `team_values` by exactly that; keep the required test (a give, then an
  unrelated club change sent, bills only the club's change).
- `billBlockers` checks a gain against the budget line's room before any credit lands, and `lineAllocatedCents` counts
  billed less credited: a full line refuses a net-zero move, and a paid giver frees no room (Ask 6).
- A send's remainder is written as an `accepted` request (mig 553): the window offers only "Record $X paid", titles it
  "{team} asks the club for $X", and nothing tells the money people.
- `correctionInstallments`: a period already due is due today (Ask 5).
- The credit takes unpaid, unsent payments latest first (`club_credit_apply`, mig 328).
- A give has no practice of the asked team's, and offers are found and answered through that event (lead: the trade
  route and `resolveClubPractice`); the trade SQL requires two sides per week and moves practices by joining them
  (lead: mig 567); the club's list and notice assume both sides (lead). Stage 5 will need a migration (`/dba`).
- Capabilities: assistant default money off; treasurer money write without schedule edit; manager both.
- A retired practice is cancelled if worked on, else deleted (`club_practice_retire`). A coach cancelling a practice
  tells families; adding one tells nobody (Ask 10).
- Pre-existing, fix in this stage: the coach Club tab's "Waiting on the club" counts accepted requests under "not yet
  decided".

**`/legal` on the drawn notices (2026-11-30, helper, no file written): no Terms, Data Terms or Payments Terms line breaks.
Build rules (MUST):** amounts and due dates only to people with that team's money access, checked again on open, never in a
coach's notice title, body, push or email; the same club-money gate on the builders' Bills rows and the Trades "Moved"
column · no list, refusal or "ended" line depends on or names the other team's paid state, balance or date · nothing of the
giver's event follows the practice, and the taker sees nothing on a family schedule or feed before accept · a family
message names only that family's own team's day, time and place, one per team per run, through `sendFamilyEmail`, only
where that schedule is open to families; the "families are told" sentence shows only then · with Ask 1 B the security
page's Coach row (`lib/security-page-words.ts`) changes in the same release: "…the team, day, time and field of other
teams' practices (and, for a coach who sees their team's money, what taking one would change on their own bill), and
nothing else club-wide." · the club notice and the money people's notice ship with the doors · the family schedule-change
preference label (`lib/notification-labels.ts`) gains added practices (lead). **SHOULD:** record who offered and accepted,
when, and the figures each was shown; the note keeps Stage 4's rules.

⚖ **Closed 2026-11-30 (Session 5E, ruling 4: corrected in 2027-01-11).** *Was:* **Pre-existing, not Stage 5's, owner call:** the privacy policy (2027-01-11 §12) says schedule changes for your team
"are sent regardless" of unsubscribe, but the rep family schedule email goes through `sendFamilyEmail`, which suppresses
an unsubscribed address. Narrow the sentence or send them regardless; today's behaviour stays until ruled.

**Words that become false when money moves** (`lib/club-schedule-trade-words.ts`): the offer lead, the callout line, the
accept lead, the club notice body, the pick caption, the club switch hint; the coach help article.

#### Stage 5 build prompt, Sessions 5B–5E (written 2026-11-30 from the Session 5A rulings)

> **Four sessions, in order**, each pasted into a fresh chat (`/clear` first): *"Read and follow
> docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md — Stage 5 build prompt, Session 5B"* (then 5C, 5D, 5E).
> **Pasting a session is the build go for that session only.** The drawing is the spec:
> `SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html` (https://claude.ai/artifact/J52NB2YB4mZzC4i62DXWpg), with the rulings:
> §2b T1–T9 and the 10 asks of Session 5A, **all as recommended**, with that section's code facts and `/legal` rules.
> Where the drawing and a ruling disagree, the ruling wins; where a ruling can't be built as written, stop and say so.
> A surface the drawing does not show is drawn and approved before it is built (Artifact page, `/design` first).

**Start conditions (every session).** `git status` first: other sessions share the working copy. Never edit a file
carrying another session's uncommitted changes; commit through a private index (`reference_partial_commit_shared_tree.md`);
never `git add -A`. The previous session is committed. Read "Session 5A", the Stage 4 rules ("The rules each session
builds to") and "Session 4B" to "Session 4E". Each session ends with `npm run verify:changed`, `npm run typecheck`
(`NODE_OPTIONS=--max-old-space-size=8192`), the focused tests, `/review` offered, a product-owner summary and **commit at
the owner's word**. Standing limits: live season only and no route or page learns to read a year
(`tests/unit/coach-history-endpoint-guard.test.ts`); a slot held by house league, a club event or nobody never moves
(T8); the scheduler's existing plan gate (`clubSchedulerOn`), no new gate without `/strategy`; nothing here touches card
or online payments.

**Two money rules, RULED 2026-11-30 as recommended** (owner: "1 and 2 as recommended"):
- **P1, the due date** (narrows Ask 5 B, whose wording would also have billed a March practice on Feb 1): a practice
  keeps the plan's date for it, as Send the changes does, and **only a date already passed** moves to the next payment
  date still ahead (none ahead: accept day + 14).
- **P2, time never billed** (the club can add time with "Bill the corrections" off): a give or uneven trade never takes
  off a team (credit plus owed back) more than the team's bills from this schedule less what it has already got back or
  asked back (`club_hand_back_room`'s cap); over it, the offer and the accept refuse in words. It cannot catch one free
  practice inside a larger bill (accepted with the rule).

**The rules each session builds to (the rulings, said for the code):**
- **Three kinds of offer.** *Like for like* (Stage 4, unchanged). *Uneven*: any chosen pair that is not like for like
  (length, part, teams or price differ). *Give*: one side empty. No "ask for their practice with nothing back" (Ask 1 B).
  A weekly offer picked from a like pair keeps Stage 4's rule (unalike weeks left out); picked from an uneven pair, every
  week that passes the other checks is in it.
- **Two switches** (Ask 8 A), each working on its own: the existing one allows like for like; a new one, off to start on
  every schedule, allows gives and uneven offers, billed schedule or not. Turning either off ends its open offers and
  tells both teams; trades made stay.
- **Money moves** when the schedule is billed and a team's net difference is not zero. Net each team's difference across
  the offer's weeks.
- **Who** (Ask 3 A): sending or accepting an offer that moves money needs `canManageSchedule` **and** money write on that
  team; one that moves none needs `canManageSchedule`, as today. A coach without money write sees today's like-for-like
  list, no amounts, no give door where a give would move money. Build default for Decline and Withdraw, and for who sees
  the offered row and its notice: the same people who may answer or send that offer.
- **The price** is the moved slot's own figure at the rate the bill keeps (`slotFigure` / `keptRateOf`,
  `lib/club-schedule-bill.ts`; no second way to price a slot): the same cents credited on one side and billed on the
  other. ⚠ **Never `changesMoney` over a team's whole schedule** (it would settle the club's unsent edits). Each team's
  `team_values` moves by exactly those cents; `changed_since_sent` is left alone.
- **The required money tests**, with a rate that does not divide evenly and a team with an unsent club change elsewhere:
  club total billed less credited less owed back is unchanged to the cent; a give, then an unrelated club change sent,
  bills only the club's change (no stray cent from the share rounding in `valuesAfterChanges` — if it can't be exact,
  stop and report); a trade back; the hand-back cases 1–3.
- **The taker's bill:** a new allocation on the schedule's bill line, in the schedule's bill pool, named without a middle
  dot ("{schedule}, traded time {date}"), never a re-spread of an existing bill; a team with no share yet gets its first.
  Its dates by P1 (not the literal Ask 5 B).
- **The cap** (P2): checked at offer and again inside the accept, both teams' side that is credited.
- **The giver's credit:** the schedule's unpaid, unsent payments, latest first (`club_credit_apply`, mig 328); the rest an
  `accepted` request to pay (Ask 4 A): no approve, no decline, only "Record $X paid".
- **The line's room never refuses** a give or uneven trade (Ask 6 A). `club_allocation_create` (mig 326, about line 385)
  refuses `over_line`: the step needs its own way past it that no other caller can use (`/dba`). Check the club's budget
  screens read a line billed over its total correctly. A closed fiscal year (line, bill or off-plan date) and a team with
  no running season still refuse, at offer and at accept, in words.
- **Moved while waiting** (Ask 7 A): the credit/owed-back split is worked at accept and the giver is told what happened.
  The price must equal the one offered: if the schedule was billed, or a figure changed, while the offer waited, it ends.
- **Both or neither:** holders, practices, credit, bill, request, baseline and the record, in one locked step.
- **T4:** no list, refusal, ended line or notice depends on or names the other team's paid state, balance or date.
- **Amounts** only to people with that team's money access (club side: the club's money access), checked again when a
  notice is opened; never in a coach's notice title, body, push or email.
- **The taker gets a clean practice**; nothing of the giver's event follows it, and before accept nothing shows on the
  taker's families' schedule, feeds, attendance or counts. The giver's practice is retired (`club_practice_retire`).
- **Families** (Ask 10 A): the giver's families told it is off (composed from its facts before the step), the taker's that
  a practice was added (a new kind); own team's day, time and place only; once per team per weekly run; through
  `sendFamilyEmail`; only where that schedule is open to families, and the "families are told" sentences show only then.
- **T6:** two blocks only; the club's notice names a team now over or under its share. No such figure exists today: derive
  it from the builder's own share, and if it can't be said honestly, stop and ask.

**Session 5B — the database and the money step.** `/dba` on the shape first; next free migration was **574** (re-check).
- Open mig 567 and `lib/club-schedule-trade*.ts` before designing: leads say the offer step requires two sides per week
  and the accept moves practices by joining them, and offers are found through the asked team's practice
  (`resolveClubPractice`), which a give has none of.
- Proposed, for `/dba`: a `kind` on `club_schedule_trades` and the figures each side was shown; the new switch column;
  amended offer, accept, sweep and switch steps; a **trade source** on `rep_team_payment_requests` and
  `rep_allocation_credits` (today only a hand-back or a send: the one-source check and the guard trigger in mig 328,
  `club_hand_back_room`, `lib/club-money-reads.ts` about lines 191–272, where a credit with no send reads as a
  hand-back), and how the new allocation joins `club_schedule_bill_pool` without moving house league's "new since the last
  send" cutoff (`lastSends`).
- **Leftover practices:** a giver whose retired practice is kept as cancelled could never get that time back (4B refuses a
  `leftover`). `/dba` rules whether the step may bring the cancelled one back; do not delete or reuse it without that.
- The server library and its tests (above). A rolled-back SQL proof on dev of: each kind; each refusal; part paid; paid in
  full; marked sent; no share yet; unbilled; a full line; a closed year; the ending when billed or re-priced while open.
- RLS on, service role only. Dev **at the owner's word**; `supabase/migrations/MANUAL_PROD_STEPS.json`, the dictionary and
  `npm run refresh:snapshots` in the same unit of work.

**Session 5C — the coach's side.** Read "Session 5B — what was built" first: its server (`giveChoices`, `previewGive`,
`offerGive`, `offerTrade` / `acceptTrade` with `canMoney`, the new refusal codes) is what the routes call, and its "Owed to
5C/5D" list is part of this session (the routes pass `canWriteMoney`; the asked team of a give read from the trade row;
words for `kind_off`, `needs_money_access`, `repriced`, `over_cap`, `year_closed`, `not_priced`; a trade's credit worded
from its send's kind). Restart the dev server before the browser checks. First draw what the drawing doesn't: the **computer week and month views** of an
offered practice, and an unbilled schedule's uneven list. Then: the "Give to another team" door and the club's sentence;
the team list (only teams that could take it, with the count left out); the give's offer (starts on "This practice only"
whenever money moves); the uneven list and offer; the taker's dashed colourless row with the "Practice offer" pill and
the page it opens (every day of a weekly give); Decline, Withdraw, waiting and after ("Given to…", "From…" lines); the
money lines in all four bill states; the coach's notices (needs-attention kind, registered with its resolver and the
index list); the Money, Club tab's request name and credit note, and **the "Waiting on the club" caption fix** (accepted
requests read "not yet decided"); the family messages and their preference label; hand-back refused while in an offer.

**Session 5D — the club's side.** Coach trades: the second switch (drawn off), the first switch's hint, the Moved and
Would move columns with who pays (absent without money access); the schedule's slot window and grid mark for a give; the
builders' notice with Bills (money access only) and Shares; **the new money people's notice** when a request is raised
(who: the same people a hand-back ask reaches); the request window's title "The club owes {team} ${amount}", For and
Agreed by (give and trade requests only); Needs attention; the security page's Coach row (`/legal` wording above).
**Also 5D's (added 2026-11-30 from Session 5C):** read "Session 5C — what was built" first, and build its **"Owed to 5D"**
list — the club's notice for a give and an uneven trade that moved money (`tellClubOfTrade` still words them as a swap,
"Nothing either team owes changes", and a give's empty "take" side can make it fail silently), the `club_schedule_traded`
preference description, the club slot window's "Traded with … it was X's" with a give's wording (`tradedSlots`,
`lib/club-schedule-server.ts` — check `git status` first: it carried another session's uncommitted work during 5C), and the
"ended" words when the SECOND switch is turned off (today "The club turned trades off").
**⚖ RULED 2026-11-30 (owner: "yes, add it in 5D") — the money offer nobody can answer.** ⚠ **Built in 5D, REMOVED at the
close** (Session 5E, owner 2026-11-30): it could never be sent, because a head coach holds every access. When an offer that moves money
reaches a team with no coach who may change its money (Ask 3 A: only they may see or answer it), today nobody on that team
is told and it lapses unseen. Build: that team's **head coach** gets a notice that an offer is waiting which needs someone
with the team's money access — **no amount, no date, no note, no team's bill** (the `/legal` rules above), naming only the
offering team and the practice's day; it opens nothing that shows the amount (the head coach without money access still
sees "no longer open" on the offer itself). Decide its notice kind with the needs-attention rules (know vs act) and
register it everywhere a kind is registered; `/legal` reads its words in 5E.

**Session 5E — the close.** `/simplify`; `/review` (high-risk: the money step, who sees amounts, the endings, the seams
with Send the changes, the late bill, hand-backs and year close); one `/marketing` pass; `/docs`: the coach article,
**and the club scheduler's article still owed from Stage 4**; `/legal` recheck of the built words and family messages;
the walk (`/prewalk` only on command); records. **Release condition: 5C and 5D go to production together, after database
change 567 and Stage 5's, in that order.**

#### Session 5B — what was built (2026-11-30; the code on dev, commit at the owner's word; database change 574 written)

**⚖ RULED 2026-11-30 (owner: "Accept the cent"), the money test's stop-and-report.** The give itself is exact (the same
cents off one bill and onto the other; the club's total unchanged to the cent). A LATER Send the changes re-shares the
whole bill by largest remainder (`sharesAtRates`), so a team it re-measures can be billed a cent differently than without
the give — measured on 20,000 made-up schedules (`.probe/s5b/rounding.cjs`): about 1 in 4 for the giver when the club
changes it, about 1 in 9 even for a team not in the give; never more than a cent a team a send, never building up (each
send re-measures from scratch); Send alone is already a cent off a practice's own price about 1 in 4. Send's arithmetic is
not changed. The tests assert exactness at the give and "within one cent" after; a team Send does not re-measure is billed
nothing, exactly.

⚠ **Corrected at the close (Session 5E; owner accepted 2026-11-30).** "Never more than a cent a team a send" holds for a
single practice, **not for a weekly offer**: each week's figure is rounded on its own while Send rounds a team's whole
share once, so the difference can reach about half a cent a week (about 10 cents on a 20-week give). It does not build up
past that: the next send squares each team to its fair share. Accepted as is; rounding a weekly run once would be new
money work.

**The database (mig 574; `/dba` Finding #61, rulings in the migration's header).** The second switch
(`club_schedules.coach_gives_on`, off everywhere); a trade's `kind` (like · uneven · give), the amount both coaches are
shown (`asked_pays_cents`, signed), the billed state at offer, and the trade's money row (`send_id`); `repriced` endings.
**The money rides a `club_schedule_sends` row of kind `trade`** (Option S): its allocation is the billed team's new bill
(so the bill pool and every money reader take it with no change), its `team_values` the baseline moved by exactly the
cents, and the credit and any owed-back request point at it. Send the changes' baseline reader takes it; "Last sent", the
send log and house league's cutoff ignore it; a send claim is never held back by it. The line's room never refuses (a
transaction setting the accept alone sets, wrapping `club_allocation_create`'s unchanged check). A give retires the giver's
practice and writes the taker a clean one (place words only); **its own cancelled practice on that slot comes back**
(Send's own rule; /dba ruling 3), so a giver can be given its time back. The offer and accept check both teams' running
season, the bill's fiscal year and P2's cap (`club_schedule_trade_money_refusal`). The money people's notice kind
(`club_schedule_trade_owed`) is in the needs-attention indexes for 5D. Proof on dev, inside a rolled-back transaction:
`tests/sql/coach-gives-fixture.sql` 12/12 (each kind; each refusal; part paid; paid in full; marked sent; no share yet;
unbilled; a full line; a closed year; ending at accept and in the sweep; a leftover brought back; each switch ending its
own), with two mutations caught (the line's way past, the cap); `tests/sql/coach-trades-fixture.sql` 8/8 on the new
signatures. **Applied to dev 2026-11-30 at the owner's word ("apply 574 to dev")**: both proofs re-run on the applied
change (12/12, 8/8); `check:club-money-atomicity` clean, and with `--mutate` the line-room mutation is caught; one
mutation reports BROKEN ("send the changes: a lost Sunday is credited in the step" — its copy of
`club_schedule_apply_changes` is built with the 11-argument list from before mig 392's `p_league`, so the call is
ambiguous); it predates this work (574 does not touch that step), and the check is report-only, so it is left for its
own fix at the owner's word. Snapshots refreshed. ⚖ Owner 2026-11-30: `/review` of the money step waits for the 5E close.
The dev server was not restarted (no browser step in 5B; 5C restarts it before its own browser checks).

**The server.** `lib/club-schedule-trade-rules.ts`: the three kinds and `TradeAllow` (the two switches and the team's money
write: without it a coach keeps today's like-for-like list), the kind decided by the chosen pair (a weekly offer from an
uneven pair takes every week that passes the other checks), `askedPaysCents`, the give's team list, weeks and offer rows,
and P1's payment dates (`tradeInstallments`). `lib/club-schedule-trade.ts`: both switches and the bill read once
(`billed` = a bill made), `giveChoices`, `previewGive`, `offerGive`, `offerTrade` and `acceptTrade` with the money (the
figures re-read at the pinned version for the step's `repriced` check; P1's dates; the request filed as Send files a lost
practice's), `setCoachGives`; a money offer on a slot whose permit has no kept rate is refused (`not_priced`: a trade
never keeps a permit's first rate). `lib/club-schedule-send.ts`: `lastSends` and `sendLog` as above. Working words in
`TRADE_MONEY_WORDS` and two new reason lines. Tests: `tests/unit/club-schedule-give.test.ts` (44: the kinds and who, the
weeks, what moves, the give's list and weeks, P1, the required money tests through Send's own `planChanges` and
`changesMoney` at a rate that divides nothing evenly with an unsent club change elsewhere — the give, a change to the giver,
an unmoved baseline billing twice, a give back returning to the cent, an uneven trade — and the hand-back cases 1–3).

**Decided here (not owner rulings; say if one should be):**
- A team's baseline after a give never goes below 0 (a rounding cent clamps; /dba said refuse — a refusal over one cent
  would be a coach-facing error nobody could act on, and it sits inside the ruled cent).
- With only the second switch on, a like-for-like pair is not offered (each switch works on its own, read literally).
  **Replaced 2026-12-01** by the owner: the second switch is an add-on to the first ("The second switch is an add-on", below).
- A give's team list is the schedule's ticked teams (so a team with no share yet is among them).
- The bill is named "{schedule}, traded time {date}" with the date as Send names its corrections (ISO); 5E's words pass.

**Owed to 5C/5D (found here):** a trade's credit reads "changes" in `creditsBySplit` (word it from the send's kind); the
readers that take the asked team from `club_schedule_trade_slots.team_id` (`lib/club-schedule-coach.ts`,
`lib/club-schedule-server.ts`) must read a give's from `club_schedule_trades.asked_team_id`; the routes pass `canMoney`
(`canWriteMoney`) and words for the new codes (`kind_off`, `needs_money_access`, `repriced`, `over_cap`, `year_closed`,
`not_priced`); the sweep's `repriced` ending and the switch-off of gives need their notices. **The dictionary is written;
the snapshots refresh after the dev apply.**

**Committed 2026-11-30 as `1f451352c`** (by Session 5C at the owner's word, "Commit 5B here first": 5B had been left
uncommitted, and 5C's files carried its edits).

#### Session 5C — what was built (2026-11-30, on dev; commit at the owner's word)

**Drawn first, APPROVED 2026-11-30 as drawn (owner: "Approved as drawn"; both asks A).** Artifact
https://claude.ai/artifact/L3zGEkXeeB2fY6w5qYZiRP (source `SCHEDULE_GIVE_AND_TAKE_5C_DRAWINGS.html`), `/design` by a helper
(5 MUST, 5 SHOULD, 2 NIT, all applied before publishing): the computer **week** (a dashed chip, the whole edge a 2px amber
dash, no kind's colour, the amber "Practice offer" pill on its time line), the computer **month** (the shipped grid hides
pills, so the chip reads "Offer: 15U AAA", hover "Practice offer from 15U AAA · Field 1"), **Ask 1 A** the touch month's
dashed amber ring, **Ask 2 A** the unbilled uneven list's last column "Compared with yours" in words ("30 min shorter", "Half
a field", "The same"), never an amount.

**What a coach sees (only where the club's second switch is on, Session 5D's window; until then nothing shows).**
- **Give to another team** (Ask 2 A): a third door between Trade and Hand back; the club's sentence reads "You can trade it
  or give it to another team on this schedule." Hidden where a give would move money and the coach lacks the team's money
  write (Ask 3 A). "Give it to which team?" lists only teams that could take it (names only) and how many can't; "Give
  {team} this practice?" — this practice only / every week (starts on "This practice only" whenever money moves), **Your
  bill** in the four bill states (tab 3, worded from a read of the giver's own unpaid, unsent payments in the credit step's
  order — `creditPlan`, mirroring `club_credit_apply`), the note, the lead (the families clause only where the schedule is
  open to families).
- **Uneven trades** (tab 6): the pick list lists uneven rows; with an uneven row it gains a last column — **Your bill**
  (money access, billed) or **Compared with yours** (unbilled). The offer adds Your bill and an honest lead; the callout and
  Accept show the asked team's Your bill and drop "Nothing either team owes changes" where it is no longer true.
- **The taker** (Ask 9 A): a dashed row on its day in the list, week, month and touch month (every week of a weekly give),
  never on the families' schedule, a feed, attendance or a count; it opens the offer window (the giving team's practice,
  the note, Your bill, when it ends, Decline · Take the practice, each asked once more). The Needs attention notice opens
  the same window (`?offer=`).
- **Waiting and after**: "Give offered" pill and sentence with Withdraw; "Given to {team} on {date}." on the giver's
  cancelled practice; "From {team} on {date}; it was theirs." on the taker's new one.
- **Families** (Ask 10 A): the giver's told it's off (composed from the facts read BEFORE the step — a practice nobody
  worked on is deleted by it), the taker's that a practice was added (a new `added` message in the shared family sender,
  `sendFamilyEmail`, only where the schedule is open to families); once per team per weekly run; own team's day, time and
  place only. The family preference description now says "or adds a practice".
- **Money › Club**: a trade's credit reads as the trade's (its send's kind `trade`, so "Practice given to 13U AAA, accepted
  by …", no longer "Moved by the club"); **the "Waiting on the club" caption fix** (accepted requests read "to be paid to
  you"; a mix "2 requests: 1 to be decided, 1 to be paid to you").

**The server.** The trade route passes `canMoney` (`canWriteMoney`) to every step, previews each choice's bill and its
figure (sent back as `cents`; a moved figure is refused `changed`). New: the give route (`events/[eventId]/give`) and the
taker's route (`practice-offers/[tradeId]`, through `resolveClubTeam` — the team's live season without an event; added to
the billing guard's rails). The schedule read carries `practiceOffers`. Words for every 5B code. Notices: a give's own
(`GIVE_NOTICES`), an offer that moves money reaches only coaches with the money write, a `repriced` ending tells both teams.

**Decided here (not owner rulings; say if one should be):**
- **No amount in an opened notice either.** The drawing put "Your bill $108.00 more, Due Feb 1" in the opened notice's facts;
  facts are stored, so "checked again when a notice is opened" (`/legal`) could not hold. The amount is on the offer window,
  read live with the money check; the notice says "Open the offer to take it or decline it."
- **Decline and Withdraw of an offer that moves money need the money write** (the build default: the same people who may
  answer or send it).
- The taker's "offer page" is the portal's question window, not a full practice page (no plan or attendance doors: it isn't
  theirs yet).
- A `repriced` ending is told to both teams (the taker was waiting on it), like a switch-off.

**Owed to 5D (found here):** `tellClubOfTrade` still words a give or uneven trade as a swap ("traded practices… Nothing
either team owes changes") — 5D's builders' notice replaces it for those kinds; `club_schedule_traded`'s preference
description says the same; the club slot window's "Traded with … it was X's" has no give wording
(`lib/club-schedule-server.ts` `tradedSlots`, which carried another session's uncommitted work, so untouched); an
"ended" notice for a switched-off give still says "turned trades off"; the security page's Coach row.

**Owed to 5E:** `/legal` recheck of the family "practice added" message and the give notices; the words pass (every
`GIVE_WORDS`, `BILL_WORDS`, `GIVE_NOTICES` line is working words); `/docs`; the layout check of the dashed chip and the
offer window; `/review`.

**Checks.** Typecheck clean; `tests/unit/club-schedule-give-coach.test.ts` (new, 35) with the trade, give, scheduler,
needs-attention, notification, money and coach-history guards (1,611 of 1,612 across 74 files; the one failure is the parts
guard on another project's `scripts/seed-generate-walk.mjs`); `lint:focused` no errors; spelling clean; `verify:changed`'s
other two failures are `tests/unit/club-photos-sweep.test.ts`, whose files another session has uncommitted. Browser check:
the owner's (the dev server restarted at hand-off).

**`/review` (2026-11-30, owner: "run /review first, then commit"; high-risk, four lenses — correctness, security/privacy,
data/contract, regression; ~40 raw → 4 Medium + 17 Low after dedup; none Critical or High; one refuted).** Fixed:
1. **T4:** a refusal about the OTHER team's P2 cap or closed season (`over_cap`, `season_closed` — a taker's accept could be
   refused on the giver's billed-less-given-back room) now leaves as the neutral `cant_trade`, "One of these practices can't
   trade right now." (`refusalForReader`, all three routes). About the reader's own team, the real words.
2. "This practice only" decides the offer window: a later week that can't go (an unpriced slot) drops only the weekly
   choice, instead of refusing the whole window (give and trade).
3. "Nothing either team owes changes" now keys off the offer moving money (`open.money`), never off the bill line having
   been read.
4. The list's and the touch month's dashed row never drew (`.rowListRow { border: 0 }` won): raised to `.rowListRow.rowListOffer`.
Low, fixed: an accepted uneven money trade's notices reach money-access coaches only; the taker's "until" date is its own
run's; families are told "off" only for a practice the step took off; a weekly offer's bill read once per offer, not per
week; a failed bill read leaves the line out (never a 500 on the offer page or the windows); "Your bill" column only for
the money access (else "Compared with yours", and its caption says "hasn't billed" only when unbilled); two payments due one
day read as one; a re-priced ending asks only the sender to send again; the taker's route checks the offer is its own give
before it sweeps, and answers a coach without money access "no longer open" (no sign the offer exists); org filters on
three id reads; the give window clears its pick after a refusal; the offer window clears its reason when a question is
cancelled; the panel's credit type; `previewGive` refuses while the second switch is off. Refuted: the giver's head
"$432.00 less" when part is owed back — the approved drawing (tab 3 B) reads exactly that.
**Recorded, not fixed:** the club's notice for a give (5D, above); a desk month cell can show offer chips past its three;
`?offer=` (like `?day=`) is read on mount only, so a notice opened while already on the Schedule needs a reload; an offer
that moves money reaches nobody on a team with no money-access coach (Ask 3 A's consequence); the give preview doesn't read
a closed fiscal year (the accept refuses `year_closed`, worded); `readEventFacts` reads by id (its callers pass org-checked
ids); two extra reads per Schedule load for "From {team}" lines even with both switches off. **Layout check: NOT RUN** — its
sign-in had expired and four public fixtures were missing; the repair signs every session out (the owner's call, as in
4E); it has no club-coach screen yet either (4E's owed item). Tests 321/321 across the trade, give, scheduler,
needs-attention, billing-guard and coach-history files; typecheck clean for this work (the one error is the photo session's
uncommitted test). **Committed `336427ecb` 2026-11-30.**

**The recorded items, fixed after (owner 2026-11-30: "fix all the confirmed findings, then commit").** Every confirmed
finding was already in `336427ecb`; of the "recorded, not fixed" list, three were real and are now fixed: (1) **one way to
apply a credit** — the giver's "Your bill" now reads `previewCredit` (Send the changes' and the hand-back answer's), and
5C's own `creditPlan` copy is gone; (2) **a closed fiscal year** — with it, the give and trade windows refuse
`year_closed` before Send, and a weekly choice that would hit one drops out; (3) **the desk month** — an offer leads the
cell and counts in its three; (4) **a notice opened while already on the Schedule** opens the offer (the page follows
`?offer=` from the address, as Lineups and Money do). Checked and **left as they are** (not defects): the two extra reads
for "From {team}" lines (needed after the club turns trades off — trades made stay, and so do their lines); `readEventFacts`
by id (every caller passes an id read under the club). **Still open:** the club's notice for a give (5D); who hears of an
offer that moves money on a team with no money-access coach (an owner call on Ask 3 A's consequence — today nobody, and it
lapses). Tests 326/326; typecheck clean.

#### Session 5D — what was built (2026-11-30; committed `0f7177e64` at the owner's word, after `/review`)

Built to the drawing's tab 7 (no new surface needed drawing). **What the club sees:**
- **Tools › Coach trades…**: the second switch "Coaches can give practices and make uneven trades" (off everywhere, Ask 8 A), saved
  and asked about on its own ("Turn gives and uneven trades off?" counts only its own kinds' open offers); the first switch's
  hint says "same length, share of a field and price". Both tables now list gives ("15U AAA to 13U AAA", "1 given" / "1
  offered", its day) — ⚠ **until now a give was silently dropped from the club's tables** (the row builder needed two sides).
  The **Moved / Would move** column, "$108.00 / 13U AAA pays" or "Nothing", is drawn only for a reader with the club's money
  access; the route sends no figure otherwise. Added time takes both switches from its schedule.
- **The slot window and grid**: a given slot reads "Given / Given by 15U AAA on Jan 5; it was 15U AAA's." (`tradedSlots`
  reads the trade's kind).
- **The builders' notice** (`club_schedule_traded`): a give is "15U AAA gave 13U AAA a practice", Now / From / Answered by;
  an uneven trade that moved money drops "Nothing either team owes changes". **Bills** (the billed team's amount and due
  dates; the credited team's "$X off its bill" and what the club owes back) goes only to a builder who can move the club's
  money (`tellBuilders`' new `moneyFacts`). **Shares** (T6) names each of the two teams now over or under its share, in the
  builder's own measure — Fair shares' "what it has of its share", with a new `over` mirroring the engine's `short`
  ("6 slots, 1 over its share" — no "of N": a share counted in hours is no whole number of slots); gives and uneven trades only (like for like never changes a count). Its preference description
  no longer says nothing owed changes.
- **The money people's notice** (`club_schedule_trade_owed`, act; already in mig 574's indexes): "The club owes 15U AAA
  money / They gave 13U AAA a practice they had paid for", Team / Amount / For, opening the request; to the club's
  Accounting people who may see that team (`clubAccountingUserIds`, the movers a hand-back ask reaches). On the club's
  Accounting preference card; leaves Needs attention when the payment is recorded (`clubApproveRequest` clears it; its
  resolver `tradeOwed`).
- **The request window**: a trade's request is titled "The club owes {team} $X", For "A practice given to 13U AAA" with
  its time and schedule, **Agreed by** both coaches and teams with the day; "Filed by the coach as" is left off (the step
  filed it). `tradesForRequests` reads the trade behind the request's send.
- **Ended words**: a give or uneven offer ended by the second switch says "The club turned off gives and uneven trades";
  the refusal and the settled Needs-attention line are neutral ("this kind of offer").
- **The offer nobody can answer** (ruled 2026-11-30): when an offer that moves money reaches no coach on the asked team,
  its head coach gets `club_schedule_trade_needs_money` (**know**: they can't answer it, so nothing of theirs waits) —
  the offering team and the day, no amount, due date, note or bill; it opens the team's schedule, never the offer. In the
  coach's "Your club" preferences.
- **The security page's Coach row** carries the `/legal` wording ("…and, for a coach who sees their team's money, what
  taking one would change on their own bill…").

**⚖ The money in an opened notice is checked again on read** (the `/legal` MUST, which nothing in the product did before —
facts were gated only by who a notice was sent to): a fact row can be marked `money`; the bell's read
(`withoutMoneyFacts`, `app/api/notifications/route.ts`) drops those rows for a reader who can no longer move that club's
money, failing closed. Facts never travel by email or push (checked: `notify` doesn't read them). Titles and bodies can't
be re-checked and go by email and push, so **no 5D notice carries an amount in its title or body** — the money people's
notice too (its amount is the `money` Amount row; `/review` 5D took it out of the title the build had put it in, as the
hand-back ask's is).

**Decided here (not owner rulings; say if one should be):**
- The money people's notice reaches the club's money people only — not a builder without money access, whom a hand-back
  ask also reaches with a figureless copy: it is an act notice they couldn't act on, and they hear of the give in the
  builders' notice.
- The credited team's Bills line says "$X off its bill", not the drawing's "off its Feb 1 payment" (the step's credit
  return carries no payment dates; reading them would be a second read of `club_credit_apply`'s choice).
- Shares say "slots" (the builder's word on Fair shares and the drafts), not the drawing's "practices".
- The head coach's notice goes when no coach on the asked team may answer the money offer — counting the offering coach
  when they sit on both teams (`/review` 5D: the told-list leaves them out, so it alone would have said "no coach can").

**Checks.** Typecheck clean for this work (the four errors are the paid-events session's tests). New
`tests/unit/club-schedule-give-club.test.ts` (23) with the trade, give, scheduler, needs-attention, notice-facts, engine,
family and coach-history files: 529/529 before the plan-door fix, then the door guard green. `verify:changed`'s remaining
failures are other sessions' (the tax settings route, paid events ×5, a seed script, team-move coverage, two-step
settings). The plan-door guard caught two raw plan reads of mine; both now go through `effectiveOrgFacts*`. Spelling and
`lint:focused` clean. **Shared files with other sessions' uncommitted lines** (commit only this session's hunks):
`lib/club-schedule-server.ts`, `lib/club-schedule-send.ts`, `lib/types.ts`,
`app/api/admin/schedules/[scheduleId]/trades/route.ts` (the season's-own-time session added `familyOf(…, write)` there
during 5D).

**`/review` 5D (2026-11-30, high-risk; lenses correctness, security + money privacy, data/contract + blast radius; 0
Critical, 0 High). Fixed:** (M) the money people's notice title carried the amount — out of the title, into the Amount
row only; (L) the head coach's "nobody can answer" fired when the only coach who could is the offering coach on both
teams; (L) a failed plan read in the builders' notice dropped the plain copy too — now everyone gets the plain copy;
(L) the Shares line's "of N slots" was made up for a share counted in hours — dropped; (L) the owed resolver read a
turned-down request as paid and timed the outcome by `updated_at` — `denied` branch, `reviewed_at`. **Refuted:** the
builders' notice failing can't skip the owed notice (`tellBuilders` catches its own). **Recorded, not fixed:** Shares
names a team over or under NOW, not only by this trade (the builder's measure is the standing count); Shares reads the
trade's schedule, not its family (added time with its own share would read per part); the Bills "due" dates are every
installment on the payer's split in that allocation; the accepting coach who is also an Accounting person gets no owed
notice (whoever acts is never told); reversing the recorded payment owes again with no new bell (as a hand-back request);
the read-time check is the club's money access, not the reader's group limit (only people the send chose hold the row);
the accept now runs the schedule view for Shares (best-effort, latency only).

**Owed to 5E:** `/legal` on the head coach's notice and the money people's notice words; the words pass
(`CLUB_TRADE_WORDS` additions, `CLUB_TRADE_NOTICE_LINES`, `TRADE_OWED_NOTICE`, `TRADE_NEEDS_MONEY_NOTICE`,
`REQUEST_TRADE_WORDS`); `/docs` (the club scheduler's article: the second switch, the Moved column, the request).

#### Session 5E — the close (2026-11-30; committed 2026-12-01; walk §606 next)

**`/simplify` (four lenses over `1f451352c`, `336427ecb`, `4f1f5c821`, `0f7177e64`).** Applied, no change a coach or the
club sees: one gate and one refusal for the three coach routes (`gateTradeRoute`, `refuseTrade`, `lib/club-practice-route.ts`);
`resolveClubPractice` calls `resolveCoachClubTeam` (renamed from `resolveClubTeam`, which shared a name with the admin one);
the Trade and Give windows' two choices come from one read of the schedule (`previewTradeChoices`, `previewGiveChoices`);
P1's dates one way (`billedDates`); `billLineOrNone`; `readSlotPlaces`; one sweep per schedule per Schedule load
(`Sweeps`); offers' bill lines read side by side; `CadenceChoices` and `OfferNote`; `tellTeam`'s `money` required; three
unused word keys and one unused response field removed. **Left:** the owed-back filing rule and the send-kind lists
(`lib/club-schedule-send.ts` carries another session's uncommitted work); decline and withdraw gated in the routes, not the
library; the notice fact flag's name (`money`); a give's empty side typed as present; no stored id for the taker's new
practice (a database change; its "From {team}" line goes if the club moves the time); the two switch functions (a guard
reads each by name); the bell's money filter and settled lines side by side (a guard reads the order).

**`/review` (high-risk; lenses: the money step, the seams with club money, the seams between sessions, security and
privacy, the cleanup's no-change claim). No Critical. Report only; fixes at the owner's word.** The cleanup lens found no
change in normal use (4,001 of 4,001 relevant tests). The money step: the club total holds to the cent in every state; the
line-room bypass, locks, grants and the cap's stacking are sound.

| # | Sev | Where | Finding |
|---|---|---|---|
| R1 | High | `lib/club-schedule-trade-rules.ts:176` | A give back to a team whose worked-on practice stayed as cancelled is refused `leftover`; mig 574 and /dba ruling 3 bring it back. The SQL fixture proved the step directly. Confirmed. |
| R2 | Medium | `lib/club-schedule-trade-coach.ts` `tellGiven` | A weekly give's family messages never pass `otherPlaces`: weeks on another field read as the first week's. Confirmed. |
| R3 | Medium | mig 574 `:292`, `slotFigure` | P2's cap can refuse a give of a team's whole share by a cent or two (per-slot rounding against one share rounding). Owner call. |
| R4 | Medium | `lib/club-hand-back.ts:79` `askFiling` | A team whose only bill on the schedule is a trade's is offered money back, then refused `not_billed` (a Send correction could already do this). Confirmed. |
| R5 | Medium | `lib/club-schedule-send.ts:350` `billBlockers` | After a paid-up giver's give the line is billed over its total; every later Send with a gain is refused until the line is raised. Ask 6 A ruled only that the give never refuses. Confirmed; owner call. |
| R6 | Medium | `lib/club-schedule-coach.ts:353`, hand-back route | A coach without money access pressing Hand back on a practice in a money offer is told to withdraw or answer an offer they may not know of, and can't; where no coach has both permissions it blocks that practice until the offer lapses. |
| R7 | Low | trade route `moneyBlocked`, accept | `needs_money_access` (not `not_open`) tells such a coach a hidden offer exists. |
| R8 | Low | `lib/club-money-words.ts:286-299` | The pay-recorded notice to the coach carries the amount in its title and says "approved your request"; the reversal says "You can file a new request" while the club still owes it. |
| R9 | Low | `ClubGiveParts.tsx`, `ClubTradeParts.tsx` | "Money moves" is read from whether a bill line came back: a failed read, or a first week netting zero, starts on "Every week" without the money lead. |
| R10 | Low | `ScheduleEventSheet.tsx:1625` | A refused offer closes with the practice page unchanged. |
| R11 | Low | `ScheduleCalendarViews.tsx:759` | Computer month: a fourth offer on a day is dropped and not counted. |
| R12 | Low | `RequestWindows.tsx:115` | "The club owes {team} $X" stays after it is paid. |
| R13 | Low | club "Needs you" row, requests export | The accepting coach (often the other team's) reads as who asked. |
| R14 | Low | coach Money › Club panel `:2408` | The money-in choice is live on a send or trade request and refuses in hand-back words (older for Send). |
| R15 | Low | `pairWhy` at accept | A weekly uneven offer netting $0 shows Accept to a coach without money access, which always refuses. |
| R16 | Low | accept `year_closed` | Can depend on the other team's paid state (T4); the offer step doesn't read the credited bills' years. Narrow. |
| R17 | Low | `tradeInstallments` | One week netting negative moves the whole bill to the earliest week's date (P1 reads per practice). |
| R18 | Words | `tradeRefusalWords`, left-out lines | Gives are refused in trade words (to the words pass). |

**Advisory, recorded:** a settled give notice still opens `?offer=`; a credited team's coach payload carries the accepting
coach's user id (no name shown); stored notice facts are readable by their recipient outside the bell's money filter; an
accept the app reads as `started` ahead of the database skips the app-only checks (seconds); a failed shared sweep is not
retried within one Schedule load; two source-reading test pins could be tighter.

**Gate:** typecheck and focused lint clean; trade, scheduler, notice, money and guard tests 3,022 of 3,023 (the one is
another session's `scripts/seed-generate-walk.mjs`); club money atomicity clean; the other red checks are other sessions'
or the pending release, except the dot join at `lib/club-schedule-trade-words.ts` `cellTitle` (words pass).

**Words pass (`/marketing`, one pass, PROPOSED, awaiting the owner's word).** "The club owes {team} money" stays.
Wrong or misleading: (1) `tradeRefusalWords` says "trade" for a give, and tells a taker to ask for a trade; (2) an
unbilled uneven offer tells the side taking on more "Nothing … owes changes" (say "The club hasn’t billed this schedule.
Whoever has each practice when it does pays for it."; show the give's unbilled line to its taker); (3) `givesHint` omits
that the club can end up owing → "A coach can give a practice to another team, or trade for one that isn’t alike. Where the
club has billed the time, any difference moves between the two bills when the other coach agrees, and the club may owe a
team that has already paid. The club is told each time."; (4) a weekly give reads as one practice (`offerLead`,
`sentNotice`, `take`, `takeTitle`, `takeLead`), and declined → "{team} declined your practice offer" / "Your practices
stay as they are."; (5) `TRADE_OWED_NOTICE` body → "{team} gave {other} a practice it had paid or marked as sent." with a
weekly and an uneven form; (6) the request window after payment → "The club paid {team} $X", credited → "The club took $X
off what {team} owes"; (7) weekly money lines say "Practices …"; (8) the accepted preference → "…the practices moved, and
any difference in cost moved between the two bills."; (9) preference labels say "trade or practice offer"; (10) = R2;
(11) Hand back's refusal → "This practice is in an offer, so it can’t be handed back until the offer is answered,
withdrawn or ends." (`/legal`'s one sentence; the coach help quotes the old one); (12) a give's left-out weeks;
(13) giver paid → "Your bill has no payment left to take this off, so the club records paying it back to your team.";
(14) `over_cap` → "This would take more off your bill than this schedule has left to give back, so it can’t go ahead. Ask
the club." Polish: (15) bill name "{schedule}, practice taken Jan 5, 2027" / "practice traded"; (16) head coach body leads
with "No coach on your team can answer it."; (17) month hover and day label use commas, not dots; (18) "On: 1 made, 1 open
offer"; (19) "both teams’ practices move", "fiscal year"; (20) "Given by {team} on {date}.", family preference "A team you
follow as family moves a game or practice, cancels one, puts one back on, or gets a practice from another team."

**`/legal` recheck** (`docs/agents/legal/COACH_GIVE_AND_TAKE_5E_WORDS_RECHECK.md`). **MUST:** the Security page Coach row
→ "Their own team in the Coaches Portal. Where the club lets teams trade or give practices, the team, day, time and field of
other teams' practices, and which teams are free to take one of theirs (and, for a coach who can change their team's money,
what taking or giving one would change on their own bill), and nothing else club-wide"; R2. **SHOULD:** the notices on a
send or trade request say "{club} recorded paying your team" and "{club} undid a payment to your team" ("The club still
owes it."), no amount (R8); words 11; the family preference; privacy §12 (older, open). **NIT:** stored money facts are
checked again in the app only (accept and record); R7; "had paid for" may be "marked sent". No Terms, Data Terms or
Payments Terms line is made untrue.

**⚖ RULED 2026-11-30 (owner: "go with A, apply the words").** (1) A give or uneven offer past what the credited team can
still be given back by rounding alone moves the slightly smaller amount on both bills. (2) Money the club owes back counts
as room on the budget line — **not built yet**, see R5 below. (3) The team
being offered a trade can hand that practice back (or ask money back), which ends the offer; the offering team is refused.
(4) The upcoming Privacy Policy's "sent regardless" sentence corrected.

**Fixed after the ruling.** R1, R2, R4, R6–R15, R16, R18, and R3 as ruled (1): the offered figure trimmed to the
room (at most 1 cent per moved row), the bill, credit and owed-back at that figure. **The baseline** (the first version moved
both teams by the rows' full figure; a re-review proved the payer would then be credited cents it never paid, up to about
10 cents on 20 weeks): **the billed team rises by the money billed, the credited team falls by the rows' full figure**
(floor 0), proven in the tests. Mig 574 edited in place (offer, accept, sweep, a comment) and **re-applied to dev
2026-11-30 at the owner's word** (those statements alone, the file's hashes matched after); fixtures on the applied change
gives 16/16, trades 8/8; club money atomicity clean; snapshots refreshed.
R6 also put the shipped Hand back button on the asked side while an offer is open (not on a drawing). The approved words are
applied; variants worded in the build: the weekly give's "they’re off", "practices taken" / "practices traded" in a weekly
bill's name, the coach's "fiscal year" in the closed-year refusal, and the approved unbilled sentence also in the pick
list's caption and the club's trade notice. Privacy 2027-01-11 §12 corrected (its notice had not been sent; hashes moved in
`lib/legal-documents.ts` and `lib/policy-notice-words.ts`). The coach help article and the club scheduler's article are
both written.

**⚖ RULED 2026-11-30, second (owner: "yes to all four recommendations, apply to dev").** (1) The edited 574 to dev: done,
above. (2) **The "nobody can answer" notice removed** with its preference (a head coach holds both permissions,
`resolveCoachCapabilities`, so it could never be sent). (3) **The weekly rounding difference accepted** and 5B's record
corrected. (4) **Privacy 2027-01-11 §12 narrowed:** "from one organization's emails or from all of them" → "You
unsubscribe from one organization at a time." (no "all" control exists); hashes moved.

**R5 (first ruling 2): NOT BUILT, with the owner.** The other session has committed, so the file is free, but the fix is
wider than the question said: the database holds its own copy of the room check (`club_line_allocated`, mig 328, read by
`club_allocation_create` and by other line steps from migs 317 and 318), so allowing a Send past the line needs a second
database change as well as `billBlockers` / `lineAllocated`, and a choice of whether the line's own "allocated" figure
changes or only what a Send may do. The club help article and its FAQ describe today's behaviour; update them with it.

**Left, recorded:** R5 (above); R17; the advisory items; the Hand back window gives the asked side no warning that it ends
the offer; a money ask's ending reads "a practice in it changed"; the pick list's "Your bill" column is not trimmed.

**Checks after the fixes.** The whole suite ran 20,707 of 20,714 passing with one failure (another session's
`scripts/seed-generate-walk.mjs` parts guard). After the second ruling: 2,278 of 2,285 related tests passing (6 skipped,
the same one failure); the type check's only errors are in another session's files (refund wording, mid-edit); spelling
clean; lint clean; no dot join added by this stage. Dev server restarted 2026-11-30. Layout check not run (its sign-in repair signs every session out, and it has no club-coach screen:
`scripts/layout-screens.mjs` carries another session's work).

**Walk published 2026-11-30:** Owner QA Ledger §606 ([interactive walk](https://claude.ai/artifact/2JRKX1h2hQ4uAGyvwA2baS), 49 steps, one owner call; data `.probe/trades-walk/fixture-s5.mjs`).

**Found preparing the walk.** Fixed: the requests' group line on the coach's Club tab counted an accepted
request as "waiting on a decision" (the tile's caption had been fixed in 5C, not this line); the request window and the
coach's rows cut dates from the UTC text, so an evening acceptance read the next day. **With the owner (walk call 1):**
with only the second switch on, a coach without money access still gets "Trade this practice" on a billed schedule, the
list is empty and its caption describes like-for-like matches (`coachTradeMarks` sets the door whoever is asking;
recommended: no door there, as the Give door). Older, left: after the payment is recorded the request's decision line
reads "Approved … by …".

#### The second switch is an add-on (owner 2026-12-01: "yes, make the add-on change")

Raised from walk §606, walk A: with the first switch off and the second on, a club allowed gives and uneven trades and
refused even ones. This replaces "each switch works on its own" (Ask 8 A's two switches stay).

- **Rule:** gives and uneven trades never count without trades. `readTradeSwitches` (`lib/club-schedule-trade-rules.ts`) is
  the one read of a schedule row; `tradeSwitchSteps` says what a flip sets: trades off turns both off (gives first); trades
  coming on from off never brings gives with it; gives on sets gives only and is refused while trades are off ("Turn on
  trades first.").
- **Window:** the second switch is renamed **Also allow gives and uneven trades**, greyed and unavailable until trades are
  on. "Turn trades off?" counts every open offer and says gives and uneven trades turn off too.
- **No database change.** The database's own steps still read the two columns separately; the app keeps them in step.
- **`/review` (2026-12-01, high-risk, four lenses; fixed before the commit).** A row storing gives on with trades off (old
  rows on dev, or two admins flipping at once) let a free give or uneven offer be accepted past the rule, and left it
  open. The accept now refuses it before the step, and the sweep switches that row's second switch off, ending the offers
  with their notices. Also: gives on no longer writes trades; the club FAQ, the data dictionary and two comments
  corrected; tests added. Left: the database could enforce the rule itself (a constraint or the steps reading both),
  which closes the remaining window between two admins' clicks; and a window left open shows its last-read offer count.
- **Walk §606's owner call (call 1) is closed:** its state can't be reached. A coach without money access can still open an
  empty list where no practice matches like for like, as Stage 4 built it; the caption there is now true.
- Help (coach and club articles) and walk §606 updated with it.

**Walk §606 PASSED 2026-12-01, 50 of 50** (owner paste-back, no notes; detail in the Owner QA Ledger).

**⚖ R5 RULED 2026-12-01 (owner: "A"):** the budget line's own "allocated" figure drops by what the club owes back
(not B, where the figure stays and only Send the changes allows for it). What the build touches is under "R5 (first
ruling 2)" above.

**R5 BUILT 2026-12-01** (owner: "build the budget line fix now"), reviewed and committed the same day ("yes, run
/review then commit").
- **Rule:** a line's Allocated = shares less credits less the requests a hand-back or a send raised (a trade or give is a
  send), filed on the line, `accepted` or `approved`. Paid counts too, or recording the payment would put the line back
  over. Not counted: `pending`, `credited` (the credits say it), `denied`, `reversed`, unlinked.
- **Two copies:** `lineAllocated` (with `loadLineMoneyBack`) and `club_line_allocated` (mig 582, on dev). Every reader of
  the line's figure follows: Budget, its export, the line's window, Budget vs. Actual, Bill from, New allocation, the
  schedule's bill warning, the send blockers, and the database's three room checks. The trade's way past a full line stays
  (its bill is written before its credit and request).
- **Unchanged:** Allocations, From the teams and Collected (as billed); the Teams tab (billed less credits).
- **Help:** the club scheduler's note and FAQ about a line billed over its total replaced; the Budget article.
- **Checks:** unit suite 20,809 of 20,823 (6 skipped; the 8 failures are in club events, payouts, team move, page layout,
  budget words and a seed script); typecheck clean; both SQL fixtures on dev (gives 16/16 with a new line assertion,
  trades 8/8); both club money checks; the walk club's dome line reads 24,300 on screen and in the database. No browser
  walk, no layout check.
- **With the owner:** the line window lists each allocation as billed, so the list can add to more than Allocated (the
  walk club's dome line: 27,108 against 24,300; credits already did this). A quiet line saying why is not drawn.

**`/review` (2026-12-01, high-risk; lenses: money, database and security, knock-on effects, words and tests). No
fault found in the new rule's arithmetic on the normal paths; both copies agree.** Fixed before the commit: the wiring
into the plan, the year and the send's room check is now pinned; the SQL fixture proves paid counts and a waiting or
unlinked request does not (16/16 on dev); three stale comments, the data dictionary, the manual-step note and one
too-narrow help sentence.

| # | Sev | Finding | State |
|---|---|---|---|
| F1 | High | A Send the changes loss has no cap (`club_schedule_apply_changes`, mig 553; every other money-back writer asks `club_hand_back_room`). Time added while **Bill the corrections** was off still joins the baseline, so taking it away later owes the team money it was never billed. Older money fault (on any release carrying 11d); 582 now also takes it off the line, so a line can read below what is billed, even below zero, and be billed past its total. Confirmed by reading; not reproduced. | Ruled A, built (below) |
| F2 | Medium | NEW with 582: a hand-back accept or send loss where nothing is left to credit raises a request on a CLOSED year's line, and that year's Allocated now drops after the close. Applying 582 also restates a closed line already carrying one. Trades refuse a closed year. | Ruled A, built (below) |
| F3 | Low | `club_budget_line_join` (318) does not re-point `club_schedules.bill_line_id`, so after a first-month join a schedule bills off-plan and its money back lowers no line. Older. | Recorded |
| F4 | Low | One send with a gain and a loss on a full line is still refused: the blockers and the step bill before settling the loss. Older. | Recorded |
| F5 | Low | A closed year's line with money still owed reads "the club paid it". | Still reads so for money owed before the close |
| F6 | Low | The Budget's expense band reads "None of it allocated to teams yet" when every allocation is netted to zero. | Recorded |
| F7 | Advisory | "{line} has $X billed to teams" (first-month split refusal) now quotes Allocated, not what was billed. | Recorded |
| F8 | Advisory | The atomicity check's mutation list stops at mig 331 (it mutates 318's `club_allocation_create`, not 574's); the arithmetic check passes no money back. Checks left unchanged. | Recorded |

**⚖ Both calls RULED A and BUILT 2026-12-01** (owner: "A on both, build them"; mig 583, on dev). Uncommitted until his word.
- **Call 1:** a Send the changes loss is held to `club_hand_back_room` (billed less credited, owed back or waiting asks),
  in the preview (`withinTheBill`) and in the step. A team with nothing left gets the schedule change and no money line,
  and no longer holds the send for someone without Accounting.
- **Call 2:** a closed year's line takes off only money owed by the close: a hand-back's from the Accept (its
  `closed_at`), a send's or trade's from the request's `created_at`. Reopening counts it all. Both copies.
- **⚠ Left, told to the owner with the build:** the cap stops a team getting back MORE THAN IT WAS BILLED IN ALL. It does
  not stop every over-credit: billed $600, given $400 unbilled (the setting off), then losing $400 is still owed $400,
  because the unbilled time joins the baseline. Closing it means changing how the baseline remembers unbilled time.
- **Checks:** gives fixture 18/18 (new steps 17, 18), trades 8/8, part send 5/5, bill rates 6/6; both club money checks;
  typecheck; unit suite 20,811 of 20,825 (the same 8 failures elsewhere); the walk club's dome line unchanged on screen
  and in the database; three send previews open (none had a loss, so the app's cap was not exercised on screen). No
  browser walk. `tests/sql/schedule-parts-fixture.sql` (step 5) and `schedule-part-save-fixture.sql` (step 4) fail on
  dev: they call neither changed function and date from 2026-11-17. Not investigated.

#### After §606 — the Coach trades window's lists (built 2026-12-01)

Owner's words on the shipped Made table: a long list "would look crammed … with too much wrapping". Drawn first
([Coach Trades list drawings](https://claude.ai/artifact/CwwWGKRsswK1s199Lg3pYR), long list, long team names), then
**ruled 2026-12-01, "agreed with all 3, go ahead and build it"**:
- **A:** the figure sits on the paying team's line under **Pays** (**Would pay**); no team is named twice.
- **B:** an open offer leads with when it ends; the offered date is no longer shown.
- **C:** the window is **800** wide (the `wide` size).
Built with the drawing's other changes: open offers above made; one line per team; two lines of practices (weekly: "6
Sundays at 9:00 a.m."); the 10 newest made with **Show all**; space above both headings; a phone reads each trade as a
block. One departure: an open give's second line says **Offered** (the drawing showed "Given" before it was). Help
article updated with it. §606's two quotes of the old table stay as walked.

**⚖ A replaced, 2026-12-01 (owner: "yes, make the change").** On the built list the owner read a paying second team's
figure as slipped down into the row's grey line. Now the amount is on the row's first line under **Pays** (**Would
pay**) with the paying team's name under it, so the team is named twice. A phone is unchanged ("pays" beside the team).
**Nothing** sits on the first line too.

### Stage 6 — The Close

**⚖ The four open calls, RULED 2026-12-02** (owner: "i agree with your recommendations, proceed"; each as recommended
in the Stage 6 session's question).
1. **Money limits (on production since 2026-12-01, job 298): reviewed, short.** One short check on dev data: a send with a
   loss on a billed team, then a closed year's line. It goes on the owner's browser checks list; the session does not walk it.
2. **The unbilled-time gap: NOT closed in this project.** A team can still be owed money for unbilled time it loses, up to
   what it was billed in all. Recorded as a known limit. Closing it is a build (a new database column carrying a second,
   billed-only baseline through finalize, late bill, Send the changes and trade accept, plus a backfill decision for
   existing schedules); if a club hits it, it is its own stage. The same root cause bills a team twice when a loss lands
   with the switch off and the time returns with it on.
3. **The budget line's window says why its allocations can add to more than Allocated: yes**, as one quiet sentence under
   the allocation list. Its exact words are not ruled yet (shown to the owner before the build).
4. **A schedule with House league unticked keeps slots that have a saved game or practice: yes.** Today such slots are
   saved empty or dropped, and a saved game loses its slot.

**⚖ Calls 3 and 4 are builds, and the owner ruled where (2026-12-02): "Both here, before the close"** — built in the
Stage 6 session, then `/simplify` and `/review` run over the whole project including them.

**Calls 3 and 4 BUILT 2026-12-02 on dev (owner: "yes to both sentences, build them"; commit at the owner's word).**
- **Call 3:** under "Allocated to teams" in a cost line's window, one quiet sentence — "Allocated is less than these rows
  add up to: it takes off credits and money the club owes back." — shown only when the rows add up to more than the
  line's Allocated (`rowsExceedAllocated`, `lib/club-money-figures.ts`, beside `lineAllocated`; the sentence is
  `ALLOCATED_BELOW_ROWS_WORD`). No database change, no figure changed.
- **Call 4:** a regenerate keeps house league's slots with a saved game or practice whether or not House league is
  ticked (`leagueKeptSlots` and `savedForHouseLeague` lost their tick parameter). With it unticked those slots are no
  team's seat (`outsideKeys`, `lib/club-schedule-keep.ts`, read by the draft, the saved page and the engine; the save
  re-sends their stored holder, so the program row stays and the game keeps its slot). The regenerate question says
  "House league isn’t ticked, but the 3 slots with a saved game or practice stay with it." The drafts list reads
  "Kept as it is" where it would say "Open" (also for a club event's slot); the gap line no longer counts them as open.
  No database change.
- **`/simplify` 2026-12-02** (four lenses, the whole project's seams plus today's diff): applied — one definition of the
  slots no team could hold, the rows-exceed-Allocated check moved beside the other money figures, one `firstNames` and one
  `overlaps`, the engine's `outside` comments. **Left, recorded:** eight loading-speed items on the schedule page and send
  preview (reads that could overlap), a trade-route resolver repeated in three routes, three further small dead exports
  and the repeated capitalise helper — none changes a screen; each touches walked code.
- **`/review` 2026-12-02** (high-risk; lenses: call 4 end to end, the seams with trades, gives and bills, the blast radius
  of the moved code, the two money limits and the add-on switch). **No Critical or High.** Fixed before this record: a
  hand-locked or past (sent schedule) house-league slot was still a team's seat in the draft while the saved page left it
  out; the drafts list called kept slots "Open"; `lib/club-money-figures.ts` had been saved with Windows line endings (the
  whole file showed as changed). **Recorded, not fixed:** (1) the draft and the saved page count a slot of house league's
  with nothing saved on it differently until a regenerate hands it out (the page: no team's seat; the draft: free to
  teams); (2) the draft's "slots" column and the page's can differ for a team limited to parts of a field when a kept whole
  field is outside (the same already held for event slots); (3) the Excel and PDF export of a draft shows a kept slot
  blank; (4) the preview tolerates one cent more over a line's room than the step does; (5) a coach trade's gives switch
  can read On on the Tools page while off on a part (family reading); (6) the two money limits are pinned by
  source-text tests and the SQL fixtures cover only open-year cases (a request created before, at and after a year's
  close, and a team already at room 0, have no fixture); (7) a precision gap of under a millisecond between the screen's
  and the database's reading of a year's close.
- **⚖ RULED 2026-12-02 (owner: "Record as a known limit"):** the waiting-ask overlap. A Send the changes loss is held to
  the team's room, which holds every waiting hand-back at its stored figure. When the same Send removes the very slots a
  waiting ask is about, the ask then lapses and the team is credited that much too little (billed $100 for 10 Sundays,
  a waiting ask for Sundays 1 to 3 at $30, a Send that removes Sundays 1 to 8: $70 credited, the team is short $10, and
  nothing pays it). The opposite of the unbilled-time limit above. Not closed in this project; a database change on live
  money steps, built as its own stage only if a club hits it.
- **`/docs` 2026-12-02:** the club scheduler article (the House league paragraph; the budget FAQ; the trade list's
  "Agreed, or Ends" column, which had a duplicate row naming an "Offered" time the list never shows) and the coach
  article (a club practice's time is no longer "only the club can move"; money back is also held to money already owed
  back and any other ask waiting).
- **`/marketing` 2026-12-02 (ONE pass: Stage 1, the regenerate keep, today's strings; owner: "Yes to all").** Kept as
  built: every Stage 1 and regenerate-keep string except three; "Kept as it is" kept for both of its cases. Changed:
  the permit's dates lines now read "{permit} ends {day}, so the hours stop there." / "{permit} starts {day}, so the hours
  start there."; the save refusal reads "A row is on a facility its permit doesn’t hold. Untick it on that row, or reload
  if the permit changed." Stage 1's and the regenerate keep's owed passes are DONE.
- **`/legal` recheck of the family "practice added" message and the give notices: DONE** — `COACH_GIVE_AND_TAKE_5E_WORDS_RECHECK.md`
  ("Last verified 2026-11-30"), its MUST and SHOULD items applied under the ruling "go with A, apply the words"
  (2026-11-30), in `27957a4a4`. **Layout check of the dashed chip and the offer window: NOT RUN, waived by the owner
  2026-11-29 ("Skip it, walk covers it")**; `scripts/layout-screens.mjs` has no club-coach screen.
- **Stale lines ticked 2026-12-02:** the Words list's "trade proposal, the answer and the club's notice" (settled in the
  4E pass and the 5E pass) and "the per-schedule switch's label" (settled in 4E, then renamed by the add-on ruling).
  Open question "does a trade tell families?" is left open (its Stage 4 ask was not found in the 13 asks).
- **`/demos` dropped (owner's instruction 2026-12-02): both public demos were retired 2026-11-25.**
- **Checks 2026-12-02:** typecheck clean; lint 0 errors (2 warnings of the window's older code); spelling clean; the
  related unit tests pass (keep, holders, parts-walk faults, pick fields, scheduler guard, money one-definition guard);
  the full suite ran 21,071 of 21,080 before the review's fixes, its 3 failures being another session's untracked
  `scripts/seed-milton-followup-extras.mjs` and a game-window guard. Layout check not run; no dev server was started
  for it. No walk of today's builds yet.
- [x] `/simplify`, `/review`, `/docs`, the one `/marketing` pass (Stage 1, the regenerate keep, today's strings).
- [x] The records: walk §616 published 2026-12-02 ([interactive walk](https://claude.ai/artifact/4peuZ9LmuNVAreaTs5CcRG),
      38 boxes, four walks A to D; repository copy `SCHEDULE_FIELDS_CLOSE_STAGE6_WALK.html`; Walk B holds only until
      Saturday, Dec 5, 2026); the board line replaced; the data dictionary needs no change (no column or meaning changed);
      no dev server restart was needed (a server was already running, and nothing added a file the app loads).
- [x] The owner's walk of §616: PASSED 38 of 38 on 2026-12-03 (committed `2020333ff`).
- [ ] Owed: the long Coach trades list (a browser look; no seed script exists: it needs a final
      schedule with trades on, at least 8 rep teams on a weekly practice, 20 or more made trades and 4 open offers, made
      through `lib/club-schedule-trade.ts` from a dev-only script); the owner's word to
      close the project (then the plan and PM brief move to the archive and the TODO line to the completed archive).

## 5. Architectural decisions (open until `/dba` and the drawings)

- **Decision:** the same-time rule lives outside the week's placement flow, as a step before it. **Rationale:** the flow
  places each team separately and cannot express "A at this start only if B is too"; kept slots are already honoured by
  the quota and the violation check.
- **Decision:** a trade is priced by the Send the changes arithmetic, never by new arithmetic. **Rationale:** a sent
  bill's terms never change; one place works out what a slot is worth.
- **Proposed by `/dba` (2026-11-25); RULED by the owner 2026-11-25 (round 1 Ask 1 A): halves are stored as shape
  (B).** ⚠ Ask 4 B (up to four parts) and round 2 Ask 2 A (the halves A–B and C–D of a quartered field, ruled
  2026-11-25) change how a booking names its part: `/dba` re-passes that before the migration (Stage 2). Ask 14 C with
  round 2 Ask 1 A puts `league_games` in scope (the column below is no longer conditional) and house league's practice
  time with it; the part comes with the club slot, house league never splits a field. Round 2 Ask 7 A locks any change
  to a field's split while a part is booked, not only lowering it. A field carries a number of parts; a booking names one part, or 0 for the whole field. **This reverses the
  plan's earlier lean to (A)**, whose reason ("(A) keeps every one-field-one-slot reader working") the census disproves.
  (A) keeps the readers that only carry an id working. It breaks the two kinds that matter: every list of a venue's
  fields and every "same id?" clash comparison, and it breaks them silently (Census, Verdict).
  - **Reasons.** (1) **A reader the build misses fails safe under (B)**: it reads a half as the whole field, so it
    over-reports a clash rather than missing one. Under (A) the same miss double-books, or doubles a permit's Held hours.
    With ten separate clash comparisons and a dozen list expansions, some reader will be missed. (2) **Permits do not
    change.** P2 has the club holding the whole field and case C stays "Half cost", so a permit never names a part.
    Every 💲 permit figure (Held, the hour of a field, the price rows, the workbook) is untouched. Under (A) a part
    row would need a share row or bill as a full field. (3) **Pickers, the tournament copy and generator, the library
    and every count are untouched**, because the field stays one row. (4) **A half's price is derived:** the field's
    share ÷ its parts, at the five places a slot's weight is read (✓ grep: engine `:141`, `lib/club-schedule-keep.ts:48`,
    `lib/club-schedule-coach.ts:305`, `lib/club-schedule-server.ts:531`, `app/api/admin/schedules/[scheduleId]/route.ts:239`).
    The cleanest form is one `weightOf(facility, section, permit)`, so none of the five can forget it. No price is stored twice.
  - **Re-pass (`/dba`, 2026-11-25, after round 2): a booking names its part as a set of quarters, a four-bit mask.
    Proposed, for the migration session; it supersedes the column name, values and floor in the two bullets below
    (the shape (B) and the tables in scope hold).** Logged as Finding #55 in `docs/agents/db/DB_ARCHITECTURE_REVIEW.md`.
    - **The value.** `section_mask smallint NOT NULL DEFAULT 0`, always in quarter units whatever the field's split:
      1 = quarter A, 2 = B, 4 = C, 8 = D. Side A of a two-sided field is 3 (A+B) and side B is 12 (C+D): the same values
      as the halves A–B and C–D of a quartered field, because they are the same ground. 0 is the whole field, never 15
      (one spelling for whole, and every existing row and every untaught reader already reads it). Legal by the field's
      `sections`: 1 → {0}; 2 → {0, 3, 12}; 4 → {0, 1, 2, 4, 8, 3, 12}. B–C (6) is never legal (Ask 2 A's fixed pairs).
    - **Why a mask, not a part number** (0 whole, 1–4 the parts, 5 = A–B, 6 = C–D). With a number, overlap and weight
      are a lookup table every reader must copy, and a reader that copies it wrong double-books. With the mask, overlap
      is one expression, `a = 0 OR b = 0 OR (a & b) <> 0`, and the weight is bits ÷ 4, so a side and a half of a
      quartered field weigh the same by construction (round 1 Ask 3 A and round 2 Ask 3 A agree with no extra rule). A
      value means the same ground whatever `sections` says, so the split lock (Ask 7 A) protects which values are legal,
      never what a stored value means. Were Ask 7 B ever wanted, two sides → four quarters rewrites no booking (3 and 12
      stay legal), and four → two needs only that every booked mask is 3 or 12.
    - **The weight.** One `weightOf(facility, mask, permit)` = the field's share × (mask 0 → 1, else bits ÷ 4) at the five
      weight sites below; a quarter of a "Half cost" field is 0.125. One shared `partsOverlap(a, b)` that every clash
      reader imports; no reader writes its own.
    - **The words** come from (mask, `sections`) at read time: 3 reads "side A" on a two-sided field and "quarters A–B"
      on a quartered one. Nothing stored holds a word.
    - **Columns: the same five tables, renamed** `section_mask` (`facility_section` reads as one part):
      `club_schedule_slots`, `org_time_block_facilities`, `rep_team_events`, `league_practices` and `league_games` (in,
      not conditional: round 2 Ask 1 A). On each a named CHECK `<table>_section_mask_valid`: `section_mask IN
      (0,1,2,3,4,8,12)`; on the four booking tables also `section_mask = 0 OR <its facility column> IS NOT NULL` (a part
      without its field means nothing). `org_venue_facilities.sections`: CHECK `IN (1, 2, 4)`, not 1–4 (thirds cannot be
      written in quarters; if ever wanted, the mask widens to twelfths, an advisory, not this build).
    - **Copied, not derived, downstream.** `rep_team_events`, `league_practices` and `league_games` already copy their
      slot's field (`org_venue_facility_id`); the part is written beside it in the same statement wherever the field is
      copied from a slot (a game reaches its slot through `league_slot_uses.slot_id`, a practice through
      `club_schedule_slot_id`). **Counted 2026-11-25:** on dev every row made from a slot sits on its slot's field
      (385 rep events, 7 house-league practices, 64 house-league games; 0 differ); prod holds none. A house-league hand
      edit that changes a game's or practice's field writes 0 (house league never splits a field, round 2 Ask 1 A).
      Deriving the part through the slot was rejected: every clash reader on these tables compares the field column
      directly and would need a join to learn the part.
    - **The floor becomes a constraint, not a trigger.** `btree_gist` is installed (mig 380; the plan-grant exclusion is
      the precedent). Replace `club_schedule_slots_family_place_start` with an exclusion constraint on
      (`family_id` =, `org_venue_id` =, `coalesce(facility_id, nil uuid)` =, `section_range(section_mask)` &&,
      `tstzrange(starts_at, ends_at, '[)')` &&), where `section_range` is an IMMUTABLE function: 0 → [0,4), 1 → [0,1),
      2 → [1,2), 4 → [2,3), 8 → [3,4), 3 → [0,2), 12 → [2,4). Every legal mask is a run of quarters next to each other,
      which is what lets a range stand in for the bits. It refuses a whole and a part, quarter A beside A–B, and any two
      slots at overlapping times on one place in one family, race-free and with no trigger. **It is stricter than today's
      index** (overlapping times, not an equal start): counted 2026-11-25, 0 overlapping pairs among dev's 1,516 slots;
      prod has none. The migration re-counts both before it adds the constraint.
    - **What stays a trigger:** a mask legal for its field's `sections` (needs the facility row); on
      `org_time_block_facilities`, no part on a permit-owned block and no two overlapping masks of one field in one block
      (its primary key becomes (block, facility, section_mask)); and the split lock: an update of `sections` is refused
      while any of the five tables names a non-zero mask on that field (round 2 Ask 7 A: any change, not only lowering),
      in the route and in a trigger on `org_venue_facilities`.
    - **As built (mig 541, Session 2A, 2026-11-25):** the floor is over live rows only (`WHERE removed_at IS NULL`) and
      `DEFERRABLE INITIALLY DEFERRED`; the split lock counts bookings still to come only (owner ruling 2026-11-25); the
      `ends_at > starts_at` CHECK already existed (`club_schedule_slots_window`). Reasons in Stage 2's 2A line.
    - **Build notes for the migration session.** (1) An exclusion clash raises SQLSTATE `23P01`, not `23505`:
      `lib/club-schedule-server.ts:137` maps only the unique violation to the "changed" refusal, so it must learn the new
      code and constraint name, or a clash shows as a server error. (2) An exclusion constraint checks each row as it is
      written: a save that inserts its new slots before deleting the old ones would now fail where the equal-start index
      let a shifted grid through. Read the save paths' order first; if needed, make the constraint
      `DEFERRABLE INITIALLY IMMEDIATE` and defer it in that one function. (3) Add a named CHECK `ends_at > starts_at` on
      `club_schedule_slots` first (none is in the dev snapshot), because a range whose start is after its end raises an
      error rather than a refusal.
  - **Proposed columns (named for the migration session; not "part", which already means time added to a schedule
    (mig 491) and a house-league time row (`lib/league-time.ts:46`); words for customers go to `/marketing`):**
    `org_venue_facilities.sections smallint NOT NULL DEFAULT 1`, CHECK `org_venue_facilities_sections_range`
    (1 to 4; the product offers 2 unless the drawing rules otherwise). Then
    `facility_section smallint NOT NULL DEFAULT 0` (0 = the whole field), with a named CHECK `>= 0`, on
    `club_schedule_slots`, `org_time_block_facilities` (a schedule's row, P3), `rep_team_events` and
    `league_practices` (the practices Send the changes writes from a slot), and on `league_games` only if
    house-league games may be generated on halves (an ask). A default of 0 means every existing row, and every reader
    not yet taught, reads the whole field. No `org_id` question arises: each column sits on a table already scoped.
  - **Proposed floor.** The unique index becomes (family, venue, coalesce(facility), facility_section, starts_at).
    A trigger on `club_schedule_slots` (one table, no join) refuses a whole-field row and a section row of the same
    field at an overlapping time in one family, and a section above the field's `sections`. A trigger on
    `org_time_block_facilities` refuses a section on a permit-owned block (a permit holds whole fields) and one above
    the count. `org_time_block_facilities`' primary key becomes (block, facility, facility_section). Lowering a field's
    `sections` is refused while anything names a higher one (route and trigger). Across schedules there is no database
    floor today and none is proposed. It stays the app's clash pool, which is Stage 2's owed "sees other schedules"
    item.
  - **What changes under (B).** The 40 census rows marked for (B). The bulk is in the builder: every place key
    (`slotKeyOf`, `pos`, `facKey`, `placeKey`, the grid cells, the PDF cell at `lib/club-schedule-document.ts:160`),
    the weight ÷ parts, the exclusivity guards (`heldSlots`, the seat, `familyClashes`, `slotsWithPinned`), the words,
    and the Send step writing the section onto the practice. Outside the builder: the two clash rules
    (`clashKindOf`, `placementsShareSurface`) compare (facility, section) with 0 meeting every section; the pool
    selects the column; the library gets a parts control and the lower-the-count refusal. Permit use (Booked) and free
    time learn sections, to stop over-counting.
  - **Shape (A) would be the right call only if** halves needed their own names, prices or bookings outside the club
    schedule (a coach booking "the north half" for a team event, a tournament on half a diamond). Then a small child
    table of named sections, still referenced as (field, section), is the step up. It is still not a second facility
    row.
  - **Pre-existing, Low, logged 2026-11-25 as Finding #56:** the correction's hours figure counts a gained shared slot
    at the full slot (`lib/club-schedule-send.ts:421`, `:678`); the amount is right. Fix it in Stage 2 so sharing and
    parts read alike. The ruled shape and the re-pass are Finding #55.
- **No new plan gate proposed.** These live inside the club scheduler and the coaches portal as they are gated today;
  reconcile against `docs/agents/strategy/PLAN_PRICING_FACTS.md` at each build, and route any gate question to `/strategy`.
- **`/accounting` is not triggered:** this is the product's customer bookkeeping, not FieldLogicHQ's own.

## Words for /marketing

> Settled in ONE `/marketing` pass per stage, before the walk. Working words only.

- [x] **Stage 3's words settled 2026-11-27 (the ONE Stage 3 `/marketing` pass; owner: "yes to all, practice time yes,
      line yes with whole division").** 22 of 39 kept as built (every drawn sentence: the names, the When choice, the
      rule row, R6's faces, the drag's tooltip and held notice, `ruleLine` / `droppedLine`, the report's spans and
      headings, the shape refusals). Changed: the club hint "at the same start time at one venue" (was "the same start, in
      the same building": a park is no building, and the code counts a venue); both "never" hints "no two of them practice
      at overlapping times" (the club's adds ", at any venue"; was "never at the same start", narrower than the rule the
      code keeps); the menu line "Teams at the same start time, or kept apart"; a same-time rule with under two ticked
      teams "not in use: it needs two of its teams ticked" (`ruleIdleSameTime`; one ticked team is not "none"); R6
      `tooFewPlaces` "no venue in this schedule's time has {n} … at the same start time", `noStartFits` "no start time …,
      within their start and finish times", `keptApart` "the facilities kept for other teams leave no place for each of
      them at the same start time"; `inSharing` names the rule as the menu does ("“Teams at the same time” rule");
      `togetherAndApart` "in one rule that puts them at the same time and another that keeps them apart"; the why
      window's "They were apart 2 times.", "a team never gets more than its share to match another", "The facilities at
      that start are kept for a group … isn't in", and the never rule's "A rule keeps them apart, so each of these is a
      time it wasn't kept." House league: the same hints; `neverStartTogether` "…never share a start at one venue";
      `badRules` "A rule needs two different teams."; both reload refusals add "Nothing was handed out."; the no-week
      lead-in "On 3 of the 10,"; the drawn "U12's time starts / ends" now "U12's practice time starts / ends" (owner:
      "practice time yes"). **The cancelled-practice next step: YES** (owner, "with whole division"), on the league
      admins' notice only (the club scheduler who sends can't act on it): "Cancelled practices stay cancelled until you
      hand out again. Open the division's Practice time to give those teams new ones: it hands out the whole division
      again." (one: "A cancelled practice stays … give that team a new one …"; several divisions: "Open Practice time for
      each division with a cancelled practice …"), before the games-waiting line when both apply. A notice already
      sent keeps its old words. `/docs` owes the house-league help one sentence on it.
- [x] "Teams at the same time" / "Never at the same time" — the rule's names in "Add a rule" — the club's schedule builder
- [x] The per-rule report sentences (placed together, could not, and each reason) — draft cards and the "why" window
- [x] The entry-time refusal for a group that can never line up — New schedule. Built in 3A as `SAME_TIME_WORDS`
      (`lib/club-schedule-words.ts`): R6's three faces and its six reasons, Ask 11's drawn sentence, the When choice and
      its two hints (s-2's "working words"), and **two refusals the drawing never drew** — "{team} is in two “at the same
      time” rules. Put the teams in one rule, or take it out of one." and "{a} and {b} are in a rule to be at the same time
      and a rule never to be. Take them out of one." — and R6's undrawn seventh reason, "no start has room for all of
      them on a day they’re all free and inside their start and finish times"; and "not in use: none of its teams is
      ticked" now also reads on a rule with ONE ticked team (true of none of the others; worth a look). The reader's shape refusals ("A same-time rule needs its When: …")
      are in `lib/club-schedule-settings.ts`, as sharing's are.
- [x] The trade proposal, the answer and the club's notice — coaches and the schedule's builders (settled in the 4E and 5E passes; ticked 2026-12-02)
- [x] The per-schedule switch's label — the schedule's settings (settled in the 4E pass; renamed "Also allow gives and uneven trades" 2026-12-01; ticked 2026-12-02)
- [x] **Settled 2026-11-27 (the Stage 2 /marketing pass; owner: "Comma for one place").** Every word below kept as
      built, with one change: ONE booked place joins its part with a comma everywhere ("Field 1, side A": the builder's
      grid rows and their tips, the held-by-draft note, house league's Practice time rows now say it as Find the time, the
      calendar, the emails and the PDF already did); a box that lists several ticked places keeps spaces ("Field 1 in two
      sides, Field 2 side A", "Field 1 quarters A–B, C and D"), since commas inside that list would not read.
      The names for a field's parts — the venue list, the schedule's rows, the grid, the PDF. Working words: the "Two sides" tick
      and its locked line, "Field 1 (whole)", "side A", "Field 1 in two sides", "Field 2 side A", the "holds … That time is left out." line,
      the draft line "Whichever is finalized first keeps it", the Split hint's "a half field or one side". Round 2 (Ask 4
      A, ruled 2026-11-25): the select's "Not split" / "Two sides" / "Four quarters" and its locked line, "quarter A", "quarters A–B",
      "Field 1 in four quarters", "Field 1 quarters A–B, C and D", "Quarter A" / "Quarters A–B" grid rows, the PDF's
      two-line part headings, the bill's "quarter-field slots" and "a quarter $20.00"
- [x] **Stage 2's words settled 2026-11-27** (the Stage 3 words in this row — "Teams at the same time", its door, the rule
      sentences, the notice's report lines, R6 — wait for Stage 3's pass). Kept as built; the open sentence **ruled: keep
      "cancelled"** (owner 2026-11-27, as /marketing recommended: it is true, families must not come, and the admin's next
      step is every cancelled practice's; a next-step line for all of them, if wanted, is Stage 3's notice work).
      House league (round 2): the time row's "Field 1 in two sides, Field 3", the line "Field 1's sides hold one team
      each. Teams at once is for whole facilities.", "Teams at the same time" and its door, the rule sentences with
      divisions, the notice's report lines, the R6 refusal — Practice time; a part in every place word (tab 8). Written in
      2E part 2: a practice night's places "Milton Sports Dome · Field 1, side A and side B" (the admin list), Schedule
      health's "Field 1, side A is booked twice …", and a practice Send the changes can't fit on a side reads the send's
      existing "cancelled" (the owner's ruling B option said "1 house-league practice needs a new time": is that wanted?)
- [x] **Settled 2026-11-27**, one change (owner: "waiting to be sent"): a schedule's time given to teams and not yet
      sent reads "6 h on {schedule} waiting to be sent" — it had said "given to teams on {schedule} and not sent", a clause
      the plan never wrote, inside a sentence that says no team has it yet. The Used line, ONE note under the Use band since the 2D design check (Ask 1 A, 2026-11-26): "Of the 52 h unused,
      15 h is held by schedules and no team has it yet: 9 h of open slots on {schedule} and 6 h of house-league time on
      {schedule} not given out." (one schedule: "… held by a schedule …: open slots on {schedule}."); the workbook's note
      says the same
- [x] **Settled 2026-11-27, kept as built.** The drafts step (2D design check Ask 2 A): the card line "4 slots on time the draft {name} holds", and the one notice
      above the cards "Some of this time is also given out by the draft {name}. Whichever schedule is finalized first
      keeps it; the other shows it as a clash."
- [x] **Settled 2026-11-27, kept as built.** Find the time (2D design check F5): the tick-list words on its rows, "Field 1 (whole)" / "Field 1, side B"

## Open questions

- [x] Does drawing start now or does the project wait on the board? The owner started the halves drawing session
      (2026-11-25).
- [x] Stage 0's two confirmations (the sharing rule's silence; the dropped placements). Done 2026-11-25 (Stage 0).
- [x] **Asks the census adds to the halves drawing (2026-11-25):** all put to the owner in the round 1 drawing
      (Stage 2, "Drawing, round 1: the asks", Asks 1–9 and 14) and ruled 2026-11-25.
- [x] **Does Ask 14 C widen Ask 5 to house-league time a club schedule hands out (practices and games)?** **Yes, ruled
      2026-11-25 (round 2 Ask 1 A):** the part comes with the slot; house league never splits a field.
- [x] **On a field in four quarters, may a team also use half of it (two quarters together) and the whole?** **Yes, ruled
      2026-11-25 (round 2 Ask 2 A):** the fixed pairs A–B and C–D; it changes how a booking names its part (`/dba`).
  - The storage shape: (B), as `/dba` proposes in §5, or (A).
  - **Does a practice on half a field count as one practice or half a practice toward a team's share** (under "Evenly"
    and "By percentage")? Today a shared slot counts ½ and a "Half cost" field counts 1. Left as it is, halves hand
    out and bill half the time sharing does for the same picture (Census, the two bills).
  - **A half's price:** the field's price ÷ 2, derived, as (B) proposes. The bill and the schedule should show it,
    and the drawing decides whether a club may change it.
  - **Halves only, or up to four parts?** Do the parts have names ("North half") or numbers? Names push toward a
    small table of named parts (§5's step up).
  - **Words.** "Half field" and "Half cost" already mean a price share (case C), on the bill and the PDF. "Part"
    already means time added to a schedule, and a house-league time row. Halves need words that are neither
    (`/marketing`).
  - **How far halves reach.** Club schedule slots and the practices they make, only (as proposed)? Or also
    house-league games generated on club time, a coach's own event, tryout days, tournaments? Each one widens the
    migration by one table and its readers.
  - **The grid:** one row per field with a split cell, or a row per half.
  - **Permit use:** until permit use learns halves, a half booking shows the whole field as Booked at that time. The
    drawing says what Used shows (already owed, Stage 2).
  - **Three ways to put several teams on one field would exist:** "Sharing a facility" (rep), house league's "teams at
    once" for practices, and halves. The drawing says how they relate.
- [x] Do rows get their own dates on the form (Stage 1's drawing)? **No, not now (S5, 2026-11-25).**
- [x] What does "Sharing a facility" become beside halves (Stage 2's drawing)? **Ruled 2026-11-25 (Ask 6 A):** all three
      kept, counted and billed alike; a side is never shared.
- [ ] Does a trade tell families (Stage 4's drawing)?
- [x] House league: whether the same-time rule and halves apply to a house-league schedule. **Ruled 2026-11-25 (Ask 14
      C): both reach house league** (drawn in round 2; not "unchanged": house league divides its own practice time).
      Coach trades are rep teams only unless ruled wider.

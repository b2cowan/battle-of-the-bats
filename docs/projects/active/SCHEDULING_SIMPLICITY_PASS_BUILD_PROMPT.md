# Scheduling simplicity pass — build prompt, stages 1 to 3 (Sessions A and B)

**The go:** on 2026-12-07 the owner ruled all 14 asks of the simplicity pass as recommended ("i agree with your
recommendations here"), agreed to build stages 1 to 3 as two sessions, and said "commit, then give me the build prompt".
That is the go for what follows, and for nothing past stage 3.

**Plans of record, read before anything else:**
- [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): §2 (the model), §3 (findings, with code
  leads), §5 (stages and sessions), §6 (the 14 rulings), §8 (what the reviews require of a build), §9.
- [SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md): §2.1a (what the pass changes in earlier rulings), §5
  Stage 6 (S6·1 to S6·4a, the house league refusals Session A reworks) and §5 Stage 8, the bullet "Rep home games" (its
  17 rulings, the `/dba` read, the census and one open defect; Session B is that build).
- PM brief: [SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](../archive/SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md).

**Drawings (binding):**
- The hub, https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT, source
  [SCHEDULING_SIMPLICITY_PASS_HUB.html](SCHEDULING_SIMPLICITY_PASS_HUB.html) beside this file. Session A builds **tab 4**
  (the line under the place) and, from **tab 6**, only the switch and its one-time pointer. Session B builds **tab 5** (a
  team's club time). Tab 8 lists every new sentence. The hub's pictures are served by the artifact; the saved HTML keeps
  their alt text.
- The rep home games drawing, https://claude.ai/artifact/6CiCZLMZ7rMXNj8owhFBfN, source
  `SCHEDULING_STAGE8_REP_HOME_GAMES_DRAWINGS.html`, for everything in Session B the hub does not redraw. **Where the two
  disagree, the hub wins:** it is later, and its changes are ruled (§2.1a of the parent plan lists them).

**Legal read on file:** `docs/agents/legal/REP_HOME_GAMES_FAMILIES_TOLD_REVIEW.md` (no MUST), plus the pass's two
conditions (plan §8): rep notices stay on the family sender with its unsubscribe link; a sentence about who is told says
who is notified and never promises delivery.

Two sessions, each in a fresh chat, **A before B, with the owner's walk of A between them**. Session B stands on A's
"whose time is it" answer. Each session builds its whole phase in one pass, obvious polish included (the phone sheet, the
sticky foot, empty and edge states), and opens with a short product-manager summary before any code.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation (the flexible option unless there is a stated reason). **Disagree out loud** and **argue from the code**:
  every `file:line` below is a lead read on 2026-12-07; open it before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths, check whose lines are
  in a shared file (the board JSON, the plans, the ledger, the dictionary) before staging, and ask the owner before any
  commit. No commit footer naming an assistant.
- **No production rows**, counts and schema only. A migration is applied to dev at the owner's word.
- **Words.** Every sentence in the drawings is a placeholder until `/marketing` has read it on the built screen. Times only
  through `formatTime()` ("8:00 a.m."). The sport's own word for a field (Field, Diamond, Court), from the venue. No dotted
  joins in a cell or list row. One lime button per window. **Only someone who can open Permits ever reads the word
  "permit"**; everyone else reads "the club's time". Before adding a word with a known variant, grep for the other one.
- **Nothing a family reads changes** except what Session B's rulings name, and those words go through `/legal` built.
- **No plan gate moves. No permit cost, team share or bill changes** (`/accounting` is not triggered; if a change would
  touch one, stop and say so).
- **Re-read this file before you publish or hand off.** Another session may have edited it.

---

# Session A — Picking a place (stages 1 and 2)

## What the person sees and does differently

- **A coach** adding a game, a practice or a tryout day at a club venue reads, under the place and before saving, at most
  two lines. The first is today's ("Field 1 is booked by 15U AA practice, 9:30–11:00 a.m."), word for word. The second
  appears only where the club has a permit on that field, and says whose time it is in plain words:
  "The club doesn’t have Field 1 at this time. It has it Sundays, 8:00 a.m.–2:00 p.m. You can still add the game.", or
  "The club hasn’t given 15U AAA Field 1 at this time. You can still add the game." The word "permit" is gone. The
  booking saves, as today.
- **A league admin** adding a house league game or practice by hand reads the same sentence ("The club hasn’t given U10
  Diamond A at this time. You can still add the game.") with house league's two doors under it ("See U10’s open times
  there", "Ask the club for this time"), **and the save goes through**. Today that admin is refused, in red, across every
  diamond and every hour of the park while any permit runs there.
- **A club owner or admin** finds one switch in Organization › Settings once the club has a permit: **"Let coaches and
  house league book club time you haven’t given them"**, on by default. Turned off, the same line turns red for a coach
  and a league admin alike ("15U AAA can only use Field 1 at times the club has given it. This isn’t one of them."), the
  save button greys, and the line offers the team's own time on that field that day ("Use 9:30–11:00 a.m."). When the club
  saves its **first** permit it is told once: "Permit added. Coaches and house league can still book on this time, and
  are told it isn’t theirs. Change this in Settings ›". On the club's calendar, a booking made on time the club did not
  give that team carries the mark "Not 15U AAA’s time".
- **A club admin adding a club event** reads who is already on the fields the event takes, before saving, and other
  people booking those fields now see the event. The list in the event window is retitled "Fields for this event".
- **A tournament organizer** placing a game on a club venue is told of a clash before the save, in the shared words.
- **A club with no permit on that field** sees today's form, line for line: only who is already there, never a refusal.
- **A family** sees no change. Owners and admins are never checked, as today.

## The rulings Session A builds (pass ask n; parent plan §2.1a for what each replaces)

1. **Two lines, the same in every booking form, before the save** (asks 3, 4): who is already there (the shipped clash
   sentence, unchanged), then whose time it is. Five forms: coach game/practice, tryout day, house league game/practice
   by hand, club event, tournament game. When the booking already there belongs to the team the club gave that time to,
   only the first line shows (the second would repeat it).
2. **"The club's time" has one definition for everyone** (ask 2): the **field** and the **hours** a permit holds, on the
   dates it runs. This narrows S6·1 (a whole venue, any day, hour or facility, while a permit runs there).
3. **Three states of the second line** on a permitted field: (a) *outside the hours*, or on a permit's date off ("The
   club doesn’t have Field 1 on Oct 12 (Thanksgiving)."): told, **never refused**, hours outside a permit stay unchecked
   (rep ask 17); (b) *inside the hours, time not given to the one booking*: told by default; (c) the same case with the
   club's switch off: refused, the refusal first and in red, the save greyed, the team's own time that day offered when it
   has some (drawn and pinned on tab 4, note 6).
4. **"Given" means on a final club schedule** (rep ask 5): a team's slots, or house league's time, on schedules that are
   final. Nothing in review counts.
5. **One rule for a coach and a league admin** (ask 2): told by default, refused only by the switch. It covers a coach's
   games, practices and tryout days (rep ask 8) and a league admin's games and practices by hand. **Kept:** house league's
   own blocks of time ("Add your own time") still cannot be added on the club's time. The club's owner and admins are
   never checked.
6. **One switch, club-wide, on by default** (ask 2; rep asks 3 and 4): in Organization › Settings, shown to the owner and
   admins once the club has a permit, with the one-time pointer on the first permit's save. The Permits page does not
   change.
7. **Who reads "permit"** (ask 3): someone who can open Permits reads the same plain sentence with a door to the permit
   after it. Nobody else is shown the word, a permit's end date, or "See the permit".
8. **A weekly run is checked date by date**, as the clash line is today; the line names the dates that are not the team's.
9. **A club event's own time joins the one check** (asks 4, 5, first step only): it is seen by the other forms, and its
   form shows who is there before the save. The tick list stays, retitled. The list going away is stage 7 and has no go.
10. **A tournament game asks before the save** (ask 4). Two games of one tournament on one diamond are still refused, in
    the tournament's own sentence.
11. **The club sees what was booked on time it did not give** (ask 9, second choice): the mark "Not 15U AAA’s time" on
    that booking on the club's calendar, visible to people who can open Permits. The mark "Home game on club time" is not
    built.

## What the code does today (leads read 2026-12-07; open each before building on it)

Line numbers are approximate (`~`). A helper read them; the ones marked ✔ were opened again by the session that wrote this
prompt.

- **The shared check.** `components/venue/useClashCheck.ts` (~28-95): live and debounced, before the save;
  `lineIsCurrent` (~74) asks once more when Save is pressed and a second press saves anyway. It never refuses.
- **Coach, game and practice.** `components/coaches/ScheduleEventForm.tsx` (~536-589 ✔) posts to
  `/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes`, which calls `checkClubClashes` (`lib/venue-clash-lookup.ts` ~397)
  and `checkClubPermitsQuietly` (`lib/permit-lookup.ts` ~293 → `checkClubPermits` ~242 → `permitAnswer`,
  `lib/permit-time.ts` ~217). Words: `clashLine` / `seriesSummary` (`lib/venue-clash-words.ts`) and `permitLine` /
  `permitSeriesLine` / `permitDateMark` (`lib/permit-words.ts`). After the save the server reports again
  (`clashesForSavedRepEvents`, ~565, from `events/route.ts` and `events/[eventId]/route.ts`). **Nothing is refused for
  a coach today** except a venue that is not the club's (`lib/rep-event-where.ts` ~72). The check runs for every kind of
  event but an away tournament, once a club venue and a start time are set ✔; with no field picked there is no clash
  line.
- ⚠ **The live check and the save disagree today.** The live route builds every proposed booking as
  `event_type: 'practice'` with no field part (`venue-clashes/route.ts` ~58-61 ✔); the save's report uses the real type
  and part. The new answer must be the same before the save and at it.
- **Tryout day.** `components/rep-teams/TryoutDayCard.tsx` (~237-266), the same route; after the save
  `clashesForSavedTryoutSessions` (~592).
- **House league, by hand.** `useLeagueLine.tsx` (~88-147), used by `GameWindow.tsx` (~218) and `PracticeFormWindow.tsx`
  (~129), posts to `/api/admin/house-league/seasons/[seasonId]/venue-check`. This is the one line that refuses before the
  save. The rule: `placeGame` (`lib/league-game-place.ts` ~38-87 ✔; codes `typed_place`, `outside_time`) and
  `placePractices` (~96-117), both through `placeHeldByPermit` (`lib/permit-lookup.ts` ~277-287; it throws when the read
  fails) → `permitHoldingPlace` (`lib/permit-time.ts` ~284-309 ✔, S6·1: a venue is the club's on every date a permit
  there runs). Saves that call them: games `schedule/route.ts` ~217 and `[gameId]/route.ts` ~183; practices
  `practices/route.ts` ~152-159 and `[practiceId]/route.ts` ~154. Exempt: `placeAnywhere`
  (`lib/house-league-access.ts` ~120: runs the season, season not finished, and either no club scheduler on the plan or
  an owner or admin). Words: `PLACING_WORDS` (`lib/league-schedule-words.ts` ~18-24: `gameOnPermit`, `practiceOnPermit`,
  `typedPlace`; `outsideTime` ~112). "See the permit": `SeePermitDoor` (`useLeagueLine.tsx` ~17, ~140),
  `GameWindow.tsx` ~582, `GenerateDrafts.tsx` ~136. **No SQL function repeats the refusal** (none found; have `/dba`
  confirm against the live definitions).
- **House league's own time** (kept). `lib/league-own-time-server.ts` ~123-124 ✔ (`gives`: own / club / refused), words
  in `lib/league-own-time.ts` (~141-143, ~170), 409 `permit_place`.
- **"Given".** `club_schedules.state = 'final'`; `club_schedule_slots` (live while `removed_at` is null);
  `club_schedule_slot_teams`; `club_schedule_slot_programs` (`program = 'house_league'`); `league_slot_uses` (a
  division's games and practices); house league's own time is a schedule with `league_season_id`. Readers that exist:
  `liveHouseLeagueSlots` / `houseLeagueSlotRows` (`lib/league-time-server.ts` ~56, ~82), `seasonGameSlots` (~162),
  `readScheduleSlotsIn(…, { finalOnly })` (`lib/club-schedule-others-server.ts` ~47). **Nothing lists one rep team's
  given slots**: this session writes it. Decide a column's existence from the snapshots, never from migration files.
- **Organization › Settings.** `app/[orgSlug]/admin/org/settings/page.tsx` → `components/admin/kit/club/SettingsKit.tsx`
  (GET ~121, PATCH `/api/admin/org-settings` ~244). The PATCH lets the owner change anything and an admin only the
  club's-look fields (`route.ts` ~61-71 ✔). A boolean end to end: `organizations.require_score_finalization`
  (`lib/types.ts` ~267, `lib/api-auth.ts` ~85 and ~286, `lib/server-organizations.ts` ~71, `lib/db.ts` ~1800, the route
  ~31, ~55, ~193). A card with its own small route: `TwoStepRequirementCard` and
  `/api/admin/org-settings/two-step/route.ts`.
- **Club events.** `app/api/admin/events/**` calls neither check. An event's **ticked** field time is already in the pool
  the other forms read (`readClubPool`, `lib/venue-clash-lookup.ts` ~298, ~338-347 ✔, through `clubEventBooking`,
  `lib/venue-clash.ts` ~197), shown as "a club event" and never by name (`/legal` 2026-11-28: the pool reaches people who
  cannot open Events; keep that). The event's own typed day and time are in nothing. The list's title is
  `FIELD_TIME_WORDS.title` (`lib/club-event-field-time.ts` ~84 ✔), drawn by `FieldTimeBlock.tsx` (~58) inside
  `EventWindow.tsx` (~367); the list shows only where a permit or a schedule covers the venue that day ✔.
- **Tournament games.** The single-game form learns of a clash from the save's reply (`app/api/admin/games/route.ts`
  ~1600 ✔, `clashReportForTournamentGames`; `tournaments/schedule/page.tsx` ~690-733 → `components/GameWindow.tsx` ~219,
  ~273, ~347). A before-save route exists and only the generators use it:
  `/api/admin/tournaments/[tournamentId]/club-clashes` ✔.
- **The club's calendar.** The day chip `DayMark` and the per-booking `OutsideGlyph`
  (`components/admin/kit/club/ClubCalendarViews.tsx` ~73-95, ~143-201) come from `readDatesOffTaken`
  (`lib/permit-dates-off.ts` ~71) → `calendarOutside` (`lib/permit-dates-off-view.ts` ~123); the booking window's line
  (~355) comes from `checkClubPermitsQuietly` (`lib/club-calendar.ts` ~532). Two rules sit under one word there; this
  session adds its own mark and leaves both.
- **Who can open Permits** decides who reads the word: find the one gate the Permits page and its API use, and use it.

## What to build

### 1. The switch (a migration; `/dba` first)

One new boolean on the club, default **on** (told). The `/dba` read for the rep build already sized it ("one new club
column for Warn/Refuse (default warn), club-wide", parent plan Stage 8); this session widens who it governs, so `/dba`
reads the house league refusal functions as well before the file is written. Take the next free migration number when
you write the file. Data dictionary and both snapshots in the same unit of work (`npm run refresh:snapshots`,
`npm run check:dictionary`). The production step goes in `supabase/migrations/MANUAL_PROD_STEPS.json`, migration before
code.

### 2. One answer to "whose time is it", on the server

One function, beside the clash rule and never inside it, that takes the booker (a rep team, or house league with its
division), a venue, a field, and a list of dates with start and end, and answers per date: *no permit here* / *outside
the club's hours* (with the hours it does have that weekday) / *a date off* (with its name) / *the club's, not given to
you* (with the booker's own time on that field that day, if any) / *yours*. It reads permits as `lib/permit-time.ts`
does and "given" from final club schedules. Every form and every save route uses this one answer; no form works it out
for itself. Session B reads the *yours* answer to turn a practice into a game.

### 3. One words module

The sentences of rulings 3 and 7 in one place, built from that answer: the booker's name (team or division), the field
in the sport's word, the hours through `formatTime()`, the outcome ("You can still add the game / the practice / the
day."), the refusal and its offer. `lib/permit-words.ts`'s quiet line ("Outside the club's permit for …") and the league
admin's permit-naming refusal in `lib/league-schedule-words.ts` are replaced by it; the version with the door to the
permit is what Permits-holders read. The clash words (`lib/venue-clash-words.ts`) are not touched.

### 4. The forms, and the saves behind them

- **Coach, game and practice** (`components/coaches/ScheduleEventForm.tsx`): the second line from the new answer, amber
  when told, red and first when refused, the save greyed on a refusal, "Use 9:30–11:00 a.m." setting the form's times.
  The save route refuses on the server when the switch is off: the form is not the gate.
- **Tryout day** (`components/rep-teams/TryoutDayCard.tsx`): the same line and the same rule; it already runs both checks
  before the save.
- **House league, a game or practice by hand** (`GameWindow.tsx`, `useLeagueLine.tsx`, `lib/league-game-place.ts`): the
  refusal across a whole venue becomes the told line on the permitted field and hours, with the two doors under it; the
  switch off restores a refusal, in the shared sentence. Work through **each** S6 refusal (S6·1, S6·4a and any SQL that
  repeats them) against rulings 2, 3 and 5, and list in the hand-off which became "told", which stayed and why.
  "Add your own time" keeps its refusal on the club's time.
- **Club event** (`app/api/admin/events`, `EventWindow.tsx`): see the open point below before building this part.
- **Tournament game:** the clash asked before the save, shown where the organizer picks the place.
- **Phone:** each form at 390px, the line above the sticky foot, never under it.

### 5. Organization › Settings, and the pointer

A card with the one switch, shown to the owner and admins only once the club has a permit; nothing for a club with none.
The one-time line on the first permit's save, with its door to the setting; it shows once per club and never again.

### 6. The club calendar's mark

"Not 15U AAA’s time" on a booking that sits on the club's time and was not given to that team or to house league, for
people who can open Permits. Do not touch the day chip or the triangles: they are stage 5.

### Open points to settle before the part they touch (each a short owner ask, with a recommendation)

- **A1 · What a club event's "fields" are in this session.** The drawing shows a Fields box on the event form, and its
  note places that box in stage 7. Today an event has a venue and a typed time, and other forms see only its **ticked**
  field time, as "a club event". So ruling 9 is half true already and half impossible without fields. Recommended
  (small, nothing new to learn): this session makes the event form say, before the save, who is on that venue's fields
  at the typed time (the shared clash sentence, one line per field with a booking), and retitles the list. An event with
  no ticked time stays unseen by other forms until stage 7 gives events a Fields box. Say this to the owner in one ask
  before building the event part, because the hub's note reads as both directions now.
- **A2 · A league admin and another division's time.** The club gives house league its time as a whole and the league
  admin divides it. The new rule is about time the club did **not** give house league. Time house league has, in use by
  another division, stays house league's own business with its existing words. Confirm from `placeGame`'s refusal codes
  that the two cases are separable, and say so if they are not.
- **A3 · The refusal's offer.** "Use 9:30–11:00 a.m." needs the booker's own time on that field that day. If a team has
  several, recommend the nearest to what was typed; if none, the sentence stands alone.
- **A4 · Who may change the switch.** The ruling says the card is shown to the owner and admins. The settings save today
  lets an admin change only the club's-look fields. Recommended (flexible): the owner and admins can both change it, as
  both already run permits and schedules, through a small route of its own (the two-step card's pattern) so nothing else
  an admin may change widens. One ask, before the card is built.

## Tests and checks

- **Unit, the answer:** no permit; outside the hours; a date off; inside the hours and not given; given to this team;
  given to house league and asked by a division; a schedule in review does not count; a weekly run with mixed dates.
- **Unit, the words:** each state for a team and for a division, with Field, Diamond and Court; the Permits-holder's
  version; nobody else's sentence contains "permit" (a guard test over the words module).
- **Route tests:** with the switch on, a coach's and a league admin's save on ungiven club time succeeds; with it off,
  both are refused by the server; an owner's is never refused; outside the hours is never refused either way.
- **Existing suites** for the clash check, the league game place and the house league game window pass, changed only
  where a ruling changed the behaviour (say which).
- `npm run verify:changed`; `npm run typecheck` (shared modules change); `npm run check:layout --changed` on the touched
  forms; restart the dev server before the walk.

## Not in Session A

Anything on a practice the club gave (Session B). The calendar's day chip and "On a date off" (stage 5). The schedule
page's top, the Add permit form, a no-permit club's words (stage 5). The retrofit of "who is told" on existing windows and
the one-word-per-act sweep (stage 4). The event tick list going away (stage 7). A coach's "ask the club for time" door.

## Close

`/simplify` (a new shared answer and words module), `/review`, `/design` on each built form at 390px and a desk,
`/marketing` on every new sentence built, `/docs` (the help for adding a game as a coach, the house league schedule,
Organization settings, club events), `/legal` only if a sentence a family reads changed (none should). The owner's walk
as a checkable artifact with a Copy-summary button: 20 to 50 boxes, one action each, exact logins, words traced to the
branch that renders them, the switch walked off and then on from three seats (coach, league admin, club admin) and a
phone. Its section in `docs/projects/active/OWNER_QA_LEDGER.md`. The board line `scheduling-end-to-end` (replace its
text). The plan's §5 (what was built, the commit, the date, the migration number). Ask before any commit.

---

# Session B — A team's club time (stage 3: rep home games, as changed by the pass)

Starts only after the owner has walked Session A.

## What the person sees and does differently

- **A coach** opening a practice the club gave reads "15U AAA’s time from the club" (no schedule name) and has three
  doors: **Make it a home game** (opponent, and the usual game fields; the time and place stay the club's), **Cancel this
  practice** (the Cancel question a coach's own practice already shows, plus one fact: the team keeps the time), and
  **Trade, give or hand back** (one door, then one tap on one of three rows; nothing lime, nothing pre-picked, only
  "Keep it"). Where the club has trades off, that third door is today's plain "Hand back this practice".
- **A home game on club time** has: **Make it a practice again** (offered until it has a score), **Cancel this game**,
  and the plain **Hand back** door. A game is not traded or given (the opponent agreed to this time).
- **A cancelled practice or game** shows **Put it back**, and can still be passed on so the field does not sit empty.
- **Adding a game on the team's own club time** from Add Game: under the place, "This is 15U AAA’s club time. Saving turns
  the practice there into this game.", and the lime button reads "Make it a home game".
- **The coach's list** reads "From the club" on a practice the club gave and on a club event alike.
- **Families** connected to the team are told when a practice becomes a game, when the opponent changes, when it turns
  back, when it is cancelled and when it is put back. Each of those windows says so in its foot, left of the buttons:
  "14 connected families are notified it’s now a home game.", or "No family is notified" when the team's schedule is
  closed to them.
- **The club** sees that team's home game on its calendar and its schedule, on the club's time, with no special mark.
  When the club changes that time the game moves with it; when the club removes the time the game is cancelled, never
  deleted.

## The rulings Session B builds

**⚖ Added 2026-12-08 (plan §6a), over anything below or on the hub:** hours the club doesn't hold say nothing, and there
is no "the permit ended" line. Only a date off is warned. Don't draw or rebuild either retired line.

The 17 rep home games rulings stand as recorded in the parent plan (Stage 8, "Rep home games"), **except**:

| Rep ruling | As changed by the pass |
|---|---|
| 11 · "Call off" for a game or a practice, the time kept | The word is **Cancel this practice / Cancel this game**, undone by **Put it back** (ask 6). The act is as ruled. |
| 12 · Trade and Give only while a practice; a game hands back alone | Unchanged in substance. **Shown as three doors on a practice**, with Trade, Give and Hand back behind the one door "Trade, give or hand back" (ask 6). No act is removed. |
| The strip and the row naming the club's schedule | **"15U AAA’s time from the club"** and **"From the club"** (ask 10). The club still reads the schedule's name on its own calendar. |
| The own-time sentence on Add Game | **"This is 15U AAA’s club time. Saving turns the practice there into this game."** (no schedule name). |
| The mark "Home game on club time" | **Not built** (ask 9). |
| 3, 4, 8, 9 and 17 (the setting, who it governs, hours outside a permit) | **Built in Session A.** Do not rebuild; read its answer. |

And from ask 8: **every new window in this session says who is told, in its foot**, counting connected families and never
promising delivery. Existing windows (Hand back, Take it back) gain theirs in stage 4, not here.

The rest, as ruled, in one line each: time arrives as a practice (1); no "games only" time (2); families are told,
opponent changes too (6); a club change keeps the game, a removal cancels and never deletes (7); a shared slot can become
a game, with a warning (10); turning back is offered until a score (13); adding a game on the team's own time converts
that practice (14); families' answers carry over (15); a past practice can become a game and no family is told (16).

## What the code does today (leads read 2026-12-07; open each before building on it)

Line numbers are approximate (`~`); ✔ = opened again by the session that wrote this prompt. The parent plan's Stage 8
bullet holds the `/dba` read and a census; read it with these.

- **What makes a practice "the club's".** `rep_team_events.club_schedule_slot_id`, through the one predicate
  `isClubSlotEvent` (`lib/club-slot-event.ts` ~13 ✔). `CLUB_OWNED_API_FIELDS` (~21-25 ✔) lists what a coach may not
  write on it: name, start, end, every place field, **status**, opponent, home or away, both scores, result, scrimmage.
  The edit route refuses any of them with a 409 `club_slot` (`app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts`
  ~96-104 ✔) and refuses a delete (~382-387 ✔). `CLUB_SLOT_REFUSALS` (~28-33 ✔) name the club's schedule to the coach
  ("This practice comes from {schedule}, the club’s schedule…"): ask 10 takes the schedule's name out of these too.
- ⚠ **No event's type can be changed today.** The edit route takes no event type at all ✔ (it only reads the stored one,
  for the scrimmage flag). Turning a practice into a game and back is a new capability, not an unlocked field.
- ⚠ **Status is club-owned**, so a coach cannot cancel a club practice today. Cancel and Put it back open it, for the
  club's practices and games only, with the time and place still locked.
- **The window.** `ClubPracticeEnd` (`components/coaches/ClubSlotParts.tsx` ~131 ✔; props `canHandBack`, `onHandBack`,
  `ask`, `askInBody`, `onWithdraw`, `trade`, `waiting`, `onTrade`, `onWithdrawTrade`, `onGive`), mounted at
  `components/coaches/ScheduleEventSheet.tsx` ~1380-1391 ✔. `HandBackQuestion` (`ClubSlotParts.tsx` ~239 ✔),
  `TradeWindow` (`ClubTradeParts`, sheet ~1643), `GiveWindow` (`ClubGiveParts`, sheet ~1648). Trade and Give show only
  where the club has them on; the practice walked on 2026-12-07 offered Hand back alone.
- **The coach's own Cancel**, to reuse: sheet ~1340-1348 ✔ ("Cancel this {word}?", "It stays on the schedule, marked
  Cancelled, and families who follow the team are told it’s off.", and the undo, which reads "Restore this {word}").
- **Words.** `lib/club-schedule-words.ts`: `sourceLine` ~44 ✔ ("From {schedule} · the club’s schedule"), `onlyTheClub`
  ~45 ✔, `sourceLead` / `sourceTail` ~1690 ✔ (the strip).
- **Trading.** `club_schedule_trade_row_stands` requires `event_type = 'practice'` (migration 567 ~164); the live offer
  and accept (migration 574 ~373, ~509) refuse as `practice_changed`. Read the LIVE definitions, not the files.
- **The defect.** `club_practice_worked_on` has one live definition (migration 326 ~517-542). It looks at the coach's own
  fields, the plan, attendance, lineups, tags, awards, expenses, notes, sessions, call-ups, moments and observations,
  and not at opponent, type or score: a retired slot's home game with no lineup counts as untouched and is deleted.
- **Families.** The edit route tells families only for a cancel, a restore, or a changed start or place
  (`notifyFamiliesOfGameUpdate`, route ~330-347 ✔; kinds in `lib/family-notify.ts` ~33; the gate `isVisibleToFamilies`
  ~141). Opponent, home or away, or the end time alone tell nobody today. The club-practice moves: a coach's hand-back
  (`lib/club-schedule-coach.ts` ~371, `tellFamiliesOfPractices`, `lib/club-schedule-family-tell.ts` ~159), the club
  accepting a money ask (`lib/club-hand-back.ts` ~386), take back (~564), a trade accepted
  (`lib/club-schedule-trade-coach.ts` ~230), a give at its accept (~286, ~292).
- **From the parent plan's census:** hand-back with "This and future" or "All" sweeps games; a place closure tells the
  coach to edit a game they cannot edit; the club's calendar folds a slot two teams share into one booking; the word
  "practice" is written throughout.

## What to build

1. **The coach's choice changes the event in place** (`/dba`: nothing new is stored). Two things are new on the server:
   an event's **type can change** (no event can do that today), and a club event's **status, opponent, home or away,
   scores and scrimmage flag** open to its coach. Open exactly those, for an event that came from a club slot, and keep
   every time and place field locked ("Only the club can move or remove this practice." stays true for both, its noun
   following what the coach chose, and without the schedule's name). Decide with `/dba` whether the flip is its own route
   or a guarded field on the edit; either way the server validates the game's fields and refuses the way back once a
   score exists.
2. **The window** (`components/coaches/ScheduleEventSheet.tsx` and its club-practice foot): the three doors on a
   practice, the three on a game, the cancelled state with Put it back and the pass-on door, on a phone and a desk, as
   tab 5 draws each state (today, as ruled, after, after cancelled, after pass, after phone).
3. **The pass-on window:** three rows, each opening the shipped Trade, Give or Hand back window unchanged. On a game, or
   where trades are off, no chooser: the plain Hand back door.
4. **Add Game on the team's own time:** Session A's *yours* answer, the sentence, the lime button's label, and the save
   converting that practice instead of adding a second booking.
5. **Families told:** the notice for a type change, an opponent change, the way back (it names no opponent), a cancel and
   a put-back, through the coach's existing family notice, on the family sender with its unsubscribe link. A past
   practice made a game tells nobody. Answers families already gave carry over.
6. **The club's side:** a change to the slot moves the game, keeping its type and opponent; a removed slot cancels a game
   and never deletes it. **Fix the open defect first:** the function that decides whether a retired slot's event was
   "worked on" ignores opponent, type and score, so a retired slot's home game with no lineup is deleted today's way.
   Hand back with "this and future" or "all" must not sweep a game along with practices. A place closure must not tell a
   coach to edit a game they cannot edit.
7. **The club's calendar and schedule** show the home game as that team's game; a slot two teams share shows the game on
   its own, with the ruled warning to the coach who makes it.
8. **Rows and strip:** "From the club", "15U AAA’s time from the club".

### Open points to settle before the part they touch

- **B1 · What a flip does to a practice plan, attendance and a lineup.** The pass left this to this build. Read what the
  rep drawing says; if it is silent, bring one ask. Recommended (flexible): nothing is deleted by a flip; a practice plan
  and attendance stay with the event and reappear if it turns back; a lineup made for the game is kept the same way.
- **B2 · The pass-on door's label where only two of the three acts are available** (trades on, give off, or the reverse).
  Recommended: the label lists only what is inside.
- **B3 · A family seat for the walk.** On 2026-12-07 no family could sign in on dev (the fixture family's and the Milton
  parent's sign-ins timed out). Check first; if it still fails, say so and prove the notices another way, plainly named.
- **B4 · Two undo words in one sheet.** The coach's own practice undoes a cancel with "Restore this practice"; the pass
  rules "Put it back" for every schedule (ask 7), and the sweep across the other schedules is stage 4, which has no go.
  Recommended: in the coach's sheet both read "Put it back" in this session (one component, one word), and the
  tournament's "Reinstate" and house league's "Put it back on" wait for stage 4. Say it in the hand-off.
- **B5 · A trade offer that is waiting when the practice becomes a game.** A game is not traded or given. Recommended:
  making it a home game withdraws a waiting offer, and the window says so before the save.

**⚖ Ruled 2026-12-08, all as recommended** (owner: "all as recommended, yes to dev"):
- **B1:** nothing is deleted by a change either way. Each side's pieces (a practice plan; a lineup, scouting) are hidden
  while the event is the other kind and come back if it changes again; families' answers carry over (ruling 15).
- **B2:** the door names only what is inside ("Trade or hand back", "Give or hand back"; the club's two switches are
  separate), and the window shows only those rows.
- **B3:** no family login exists on dev (the fixture families are roster addresses only; 2026-12-07's "timeouts" were a
  failed sign-in sitting on the form). The walk uses one of the owner's own linked family aliases if one reaches 15U AAA;
  otherwise one family login is created for an address on 15U AAA's roster, only with the owner's yes.
- **B4:** "Put it back" everywhere in the coach's sheet, the coach's own practices and games included (was "Restore this
  …"). The tournament's "Reinstate" and house league's "Put it back on" wait for stage 4.
- **B5:** making it a home game withdraws a waiting trade or give offer the team made and a waiting hand-back request, and
  declines one another team made for this practice (/dba 2026-12-08); the window says so before the save.
- **Found before building (no ruling needed):** "the team's own time" on Add Game is decided from the final schedule's slots
  themselves, not Session A's permit-based answer (a club can give time with no permit; parent plan §2.2 Q1, ruling 11); a
  "this and future"/"all" hand-back sweeps practices only; a place closure never tells a coach to Edit a game on the club's
  time.
- **The defect:** fixed first, mig 617 (/dba Finding #65), applied to dev 2026-12-08; `tests/sql/club-time-home-game-fixture.sql` 5/5.

**⚖ Ruled 2026-12-08, after the build** (owner: "1. go with recommendation 2. reword it 3. that is fine"):
- **C1 · A cancelled practice can still be passed on** (this prompt's "can still be passed on so the field does not sit
  empty"). The database refuses it today: hand back, a money ask and a trade's row check all require a practice that is
  not cancelled. Ruled: a cancelled practice on the club's time can be **handed back or given**; it is **not traded** (a
  trade swaps two times both teams mean to use). Needs a migration, `/dba` first, applied to dev at the owner's word.
- **C2 · Families are told a game as a game when the club moves it.** Send the changes tells a team's families with one
  "Practice changes" summary; a home game on a moved slot is reworded so it reads as the game it is. Family words:
  through `/legal` built.
- **C3 · A waiting money request blocks the change for a coach without money access** (as built: they are told who can
  withdraw it; nothing is withdrawn for them). Stands.

## Tests and checks

- **Unit:** each flip and its way back; the score gate on turning back; cancel and put back keeping the time; the pass-on
  chooser's rows by what the club allows; a game refuses trade and give; the foot sentence's count and its closed-schedule
  form.
- **SQL fixture** (`tests/sql/`): a retired slot's home game with no lineup is cancelled, not deleted; a slot's change
  moves a game and keeps its type and opponent; "this and future" hand-back leaves a game alone.
- **Notices:** which changes tell families and which do not (a past practice; a schedule closed to families), on the
  family sender.
- `npm run verify:changed`; `npm run typecheck`; `npm run check:layout --changed` on the coach's schedule and the event
  window; restart the dev server before the walk.

## Not in Session B

The switch and the line under the place (Session A). "Who is told" on existing windows and the word sweep across other
schedules (stage 4). The calendar's day chip, the schedule page's top, Add permit (stage 5). The demo club (stage 6).
A Schedules permission and the five unasked walk questions (the parent plan's Stage 8, their own work).

## Close

`/simplify`, `/review`, `/design` on the built window at 390px and a desk, `/marketing` on every new sentence built,
**`/legal` on the built notices and foot sentences before hand-off** (a change to what the product emails people),
`/docs` (the coach's schedule help: a practice from the club, making it a home game, cancelling, passing it on; the club's
help where it says what a coach can do with given time). The owner's walk as a checkable artifact (coach on a phone,
then the club's calendar; exact logins; a Copy-summary button), its ledger section, the board line, the plan's §5 and the
parent plan's Stage 8 record. Ask before any commit.

---

## Fixtures and logins (dev only)

- `uat-rep-club`: owner `uat-club-owner@uat-rep-club.local`, league admin `uat-club-league-admin@uat-rep-club.local`,
  coach of 15U AAA `uat-club-coach-15aaa@uat-rep-club.local`; password `UATPassword2026!`. Lakeshore Dome has a Sunday
  permit on Fields 1 to 6; Kinsmen Park has a Saturday permit with a date off on Dec 12, 2026.
- `qa-families-fixture` (owner `uat-families-owner@qa-families-fixture.local`) is a club with no permits and no venues.
- `uat-rep-only` stops at the "We've published our Terms" screen for its owner and its coach (seeded before the current
  terms version). Re-seeding clears it and signs every fixture out, so it is the owner's call.
- The walk of 2026-12-07 saved nothing; its scripts are in `.probe/simplicity-pass/` (git-ignored).

## Progress (tick as you go)

**Session A**
- [x] Plans, drawings and code leads opened; anything the code disagrees with reported before building
- [x] Open points A1 to A4 answered (owner asks where needed)
- [x] `/dba`; the migration written and applied to dev at the owner's word; dictionary and snapshots
- [x] The one answer and the one words module; the five forms and their saves; the server refuses when the switch is off
- [x] Organization › Settings card and the one-time pointer; the calendar's mark
- [x] Tests and checks
- [x] Close: reviews, help, the walk published and recorded, records, the owner's yes to commit — `/simplify` and `/review` done 2026-12-07 (12 review findings fixed); `/design`, `/marketing`, `/docs` and the records done 2026-12-07 from [SCHEDULING_SIMPLICITY_PASS_SESSION_A_CLOSE_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_SESSION_A_CLOSE_PROMPT.md); walk §640 published (https://claude.ai/artifact/7xSoos23YgEkZZDY48s9s5), **passed 41/41 on 2026-12-08**, its four calls ruled as recommended (the one build, "See the permit" on the house league practice form, done the same day)

**Session B** (after the owner's walk of A)
- [x] Plans, both drawings and code leads opened; open points B1 to B5 answered (2026-12-08, all as recommended)
- [x] The defect fixed first, with its SQL fixture (mig 617 on dev 2026-12-08, fixture 5/5)
- [x] The two flips, cancel and put back, the pass-on door; Add Game on the team's own time (2026-12-08; C1, a cancelled practice passed on, goes to the close)
- [x] Families told (built 2026-12-08; C2 built and `/legal` on the built words done in the close, 2026-12-08)
- [x] The club's side: the slot's change and removal, hand-back sweeps, closures, the calendar and the schedule (2026-12-08)
- [x] Tests and checks (2026-12-08; `/simplify` done)
- [ ] Close: reviews, help, the walk published and recorded, records, the owner's yes to commit — from [SCHEDULING_SIMPLICITY_PASS_SESSION_B_CLOSE_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_SESSION_B_CLOSE_PROMPT.md) — C1 and C2 built, `/review`, `/design`, `/marketing`, `/legal`, `/docs` and the records done 2026-12-08; walk §646 published (https://claude.ai/artifact/Gms3iPDusKVfrqHwa2Yq7y) and closed 2026-12-09 on the owner's word; the owner's yes to commit asked

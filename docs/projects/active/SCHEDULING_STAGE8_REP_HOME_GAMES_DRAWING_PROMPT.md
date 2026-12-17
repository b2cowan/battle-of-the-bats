# Scheduling, end to end — drawing prompt, Stage 8 item: rep home games (ruling 15, widened)

**Where things stand (2026-12-07):** Stages 1 to 7 and Stage 8 item 1 (rep families told of a club practice change) are on
production (job 300). The game length for each division (ruling 13) is complete on the owner's word and waits for the next
release. **Rep home games (ruling 15) has not been drawn.** Nothing is built and no migration is written. **Plan of record:**
[SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md): read ruling 15 (§2, row 15), ask 15a (§2.2), the §2.1 row "Only the
club can move or remove this practice.", walk findings F10, F20 and F21 (§3.2), and §5 Stage 8 "Rep home games" first. **PM brief:**
[SCHEDULING_END_TO_END_PM_BRIEF.md](../archive/SCHEDULING_END_TO_END_PM_BRIEF.md).

**This is a DRAWING session, not a build.** It ends with a `/dba` finding, one drawing (phone and computer) and a list of asks for
the owner, each with a recommendation. The build prompt is written only after he rules them, and agreeing the drawing is not a go to
build (memory: feedback_agreement_is_not_a_build_go).

## What every session here keeps to

- **⚖ Lean flexible (owner ruling 2026-12-07, binding; `AGENCY_RULES.md` and `docs/agents/strategy/BUSINESS_DECISIONS.md`
  2026-12-07).** This item is that rule's first application. Test every restriction you draw against **both ends**: the club that
  allocates every game to permit time, and the club that books freely with no permits entered. The second must see **nothing new
  and nothing taken away**. A restrictive-vs-flexible call is an ask, flexible recommended unless you state a reason.
- **Settled rulings are not re-asked** (the widened ruling 15 below is settled). A ruling the code makes impossible is an owner
  question: stop and say what you found, with a recommendation. **Disagree out loud, argue from the code**: every lead below was read
  on 2026-12-07; open it before you act on it.
- **A deep dive = the walk first, then the drawing** (memory: feedback_deep_dive_is_walk_then_stages): walk today's screens on dev.
- **Drawings are Claude Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, phone and
  computer; the coaches portal is the formatting benchmark; `/design` and `/ux` run on the drawing BEFORE hand-off; every new sentence
  is a placeholder for `/marketing`. One spelling: times read "8:00 a.m."; no dotted joins in a cell or list; one lime per window.
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows**: counts and schema only.
- **Records in the same unit of work:** the board line `scheduling-end-to-end` (replace its text, never add; next step ≤200
  characters; the file is hand-formatted, never re-stringify it) and the plan's §5 Stage 8 "Rep home games" bullet.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## The ruling to draw (settled 2026-12-07; the plan's §5 Stage 8 bullet is the full text)

Strictness follows what the club enters, as ruling 10 already does for house league:

1. **No permits entered:** unchanged. A coach books home and away games freely; clashes are warned.
2. **A permitted field:** a coach's home game there is checked against the time the club gave that team ("this time wasn't given
   to your team"). Warned or refused is **one club setting**; some clubs enter permits only to track use.
3. **Time the club gives a team is field time, not game or practice time** (owner: "to them it is just field time"). The time and
   place stay the club's; what goes on it is the coach's: a practice, or a home game with its opponent, and back again. The club's
   calendar and schedule show it as that team's home game on the club's time.

Away games are on another club's field and stay free. Milton's rep teams use the club's permits (ask 15a), but Milton is one data
point, not the spec.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

**A rep coach** whose club handed out field time opens the team's schedule and sees that time. Today it is always a "Practice" they
cannot relabel. After this, they can make it a home game: pick the opponent, and families see a home game. They can turn it back. The
time and the field still come from the club, and only the club moves them. **A coach booking a home game themselves** on a field the
club holds a permit for, at a time not given to their team, is told so, and either carries on (warn) or cannot save it (refuse),
whichever the club chose. **A coach at a club with no permits entered** sees exactly what they see today. **The club admin** chooses
warn or refuse once, and sees the team's home games on the club calendar and its schedule as home games on club time.

## What the code does today (read 2026-12-07; re-verify before drawing, these are leads)

- **A coach's own game is free.** The Add menu on the team schedule (`app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx`
  ~:886) opens `components/coaches/ScheduleEventForm.tsx`; the POST in `app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts`
  (:196) takes league and tournament games, a weekly series, and a typed place, the team's own place or a club venue. Gate: the
  coach's `canManageSchedule` (:203) only. Home or away is saved (`homeAway`, :216, :306, :355; the form defaults to home).
- **Its checks only warn.** The form's live check and the save's reply read `clashesForSavedRepEvents`
  (`lib/venue-clash-lookup.ts:565`), which reads bookings on club venues only (`.not('org_venue_id','is',null)`, :269). The permit's
  answer (`lib/permit-lookup.ts`, `checkClubPermits`) names only bookings **outside** a permit's hours. Nothing says "inside the permit,
  but not your team's time". A game at a typed place is never checked.
- **The club hands rep teams practices only (F10).** Finalize writes rep teams' slots with the event type hard-coded to `'practice'`
  (`supabase/migrations/326_the_club_hands_out_its_time.sql` ~:579-582; still so after `546_a_practice_is_on_its_slots_part.sql`).
  A rep team's hold (`club_schedule_slot_teams`, mig 326 :225) has no kind; only house league's `league_slot_uses.kind` does.
- **The coach cannot relabel it.** `CLUB_OWNED_API_FIELDS` (`lib/club-slot-event.ts:22-26`) puts `name`, `opponent`, `homeAway`,
  time, place and status on the club's side; the edit route refuses them for a club slot event
  (`app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts` :96-103). The screen says "Only the club can move or remove
  this practice." (`lib/club-schedule-words.ts:45`, and `formFromClubHint` ~:1694). Ruling 15 splits that field list: time and place
  stay the club's, the use (and the game's details) become the coach's.
- **A coach's game on a permitted field is seen, never linked.** The coach's POST never sets `club_schedule_slot_id`. The club
  calendar shows every rep event with opponent and home/away (`lib/club-calendar.ts` ~:167). The club scheduler reads it as a
  booking: `heldSlots` (`lib/club-schedule-engine.ts`) keeps that slot from being handed out, when the game sits on a club facility.
  The permit's Use counts it as Booked (`lib/permit-server.ts`).
- **No strictness setting exists** anywhere for rep teams. House league's strictness is derived (ruling 10; `lib/league-game-place.ts`).
- **Permits already say who holds them:** `org_permits.held_for` ('club', 'rep', 'league', 'team') and `held_for_team_id`
  (`supabase/migrations/322_the_club_holds_its_time.sql` :68-69). Read whether "given to that team" should also count a permit held
  for the team itself, not only time handed out through a club schedule.
- **Families:** a coach's own game change already tells families through `notifyFamiliesOfGameUpdate` (`lib/family-notify.ts:113`);
  Stage 8 item 1 sends a club change's summary (`SCHEDULING_STAGE8_REP_FAMILIES_DRAWINGS.html`, walk §627).
- **After final, a coach's only move on club time is Hand back (F20)**, and a coach cannot see the club's open time (F21); both
  belong to the fields project (`SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`, archived). Do not widen them here; name where they touch.

## What to do (one session, in this order)

1. **`/dba` first.** Where the use of a handed-out slot lives once the coach chooses it (the event row already carries type,
   opponent and home/away: does anything new need storing?); where the club's warn/refuse setting lives and its default; what "time
   given to that team" means as a query (slots handed to the team through a club schedule; a permit held for the team; both); and
   whether a hand back, a club move (Send the changes) or a re-finalize keeps or resets the coach's choice. Counts and schema only.
2. **Walk today's screens on dev**, phone and computer: a coach's team schedule with club-given practices, the event window and its
   pencil form on a club slot event, Add → game on a club venue (the clash and permit lines), the club's Schedules (hand-out, Send the
   changes) and the club calendar. Logins and fixtures: `SCHEDULING_END_TO_END_STAGE7_WALK.html` and
   `SCHEDULING_STAGE8_REP_FAMILIES_WALK.html` (fixture logins use `UATPassword2026!`); confirm a club with permits and rep teams on
   club time, and one with no permits.
3. **Census from code** (not from this list): every reader that assumes a club slot event is a practice (words, icons, attendance,
   practice plans, the families' notice, the club calendar, exports, the coaches portal's practice figures and insights), and what each
   does when it becomes a game.
4. **Draw the end state once, as one set**, phone and computer:
   - the coach's club-given slot: choosing practice or home game, the opponent, turning it back;
   - a coach booking a home game on a permitted field outside their given time, as **warn** and as **refuse**;
   - the same booking at a club with **no permits entered** (unchanged, side by side, to prove it);
   - the club setting (warn or refuse) where it lives;
   - the club calendar and the club's schedule showing the team's home game on club time;
   - what families are told when a practice becomes a game.
5. **Bring the asks**, each with a recommendation (below).
6. **`/legal`:** a practice that becomes a game changes what families are emailed. Read
   `docs/agents/legal/REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md` first; if the coach's existing notice carries it unchanged,
   say so in one line, otherwise run `/legal`. **`/accounting` is not needed** (no billing) unless a field price on the permit is read.

## The asks to bring (from the code census; add the ones the walk finds)

1. **What given time arrives as:** "Practice" as today (no change for clubs already handing out time), or a neutral "Field time"
   until the coach picks. Recommend after the census of what reads it as a practice.
2. **"Games only" time:** can a club ever mark handed-out time for games only (a lit diamond a permit allows only for games)?
   Recommend leaving it out unless a club asks: the flexible default.
3. **The setting's default:** warn (flexible) or refuse. Recommend warn.
4. **Where the setting lives**, and whether it is club-wide or per permit.
5. **What "given to that team" counts:** time handed out through a club schedule, a permit held for the team, or both.
6. **Families told** through the coach's existing notice when a practice becomes a game, or the reverse. Recommend the existing one.
7. **A club move after the coach chose a game** (Send the changes, re-finalize, hand back): the game keeps its opponent and stays a
   game, or resets to the default.
8. **Practices too?** The ruling's check is about home games. Does a coach's own practice on a permitted field outside given time get
   the same warn/refuse? Recommend the same rule, one setting, since the field is the same field; ask.
9. **House league untouched** (its ruling 10 already governs it). Recommend yes.

## Hand-off (what you give the owner)

The `/dba` finding in plain words, the drawing link, the asks with a recommendation each, the `/legal` line, the five cleanup
candidates, and the build-or-not question. **Do not write the build prompt** until he rules.

## Progress (tick as you go)

- [x] `/dba` finding (2026-12-07; in the plan's §5 Stage 8 bullet)
- [x] Walk of today's screens (phone and computer): coach schedule, event window, its form, Add game with the permit line,
  the club's Schedules list, Overview and By team, the club calendar and its event window (2026-12-07, dev; `uat-rep-club`
  with permits, `uat-rep-only` with none). Send the changes not reachable without a saving edit (no unsent changes on dev).
- [x] Census of readers that assume a practice (drawing tab 7)
- [x] Drawing published https://claude.ai/artifact/6CiCZLMZ7rMXNj8owhFBfN (source
  `SCHEDULING_STAGE8_REP_HOME_GAMES_DRAWINGS.html`), `/design` and `/ux` applied, 5 cleanup candidates offered
- [x] `/legal` line: no MUST (`docs/agents/legal/REP_HOME_GAMES_FAMILIES_TOLD_REVIEW.md`)
- [x] Asks handed to the owner (17); plan bullet and board line updated. **Next: his rulings, then the build prompt.**

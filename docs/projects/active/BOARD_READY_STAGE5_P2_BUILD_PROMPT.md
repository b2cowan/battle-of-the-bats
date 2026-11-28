# Board Ready · Stage 5 (Club events) · Part 2: field time from a permit, the calendar, and the schedules

> **Written 2026-11-27** (owner: "yes, write the part 2 build prompt"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P2_BUILD_PROMPT.md`, Session 1."*
> **Three sessions.** Session 1 draws what the drawings leave open and gets it ruled; it builds nothing. Session 2 (a new
> chat) builds field time and the calendar. Session 3 (a new chat) builds the schedule listings, the coaches' row and the
> closed-place list. Session 1's ask 1 may merge Sessions 2 and 3; until it does, keep them apart.
> Plan of record: `BOARD_READY_PLAN.md` §5 Stage 5. **The plan beats this prompt; the code beats the plan.** Where either
> happens, say so.
> Model: Opus (a new slot holder beside rep teams and House league, a migration, the coaches portal).
> **Session 1 DONE 2026-11-27: all 13 asks ruled A** (owner: "all A, as recommended"). The rulings and findings F1–F8 are
> in `BOARD_READY_PLAN.md` under "Part 2 Session 1 drawn"; the drawing is `BOARD_READY_STAGE5_P2_DRAWINGS.html`
> (https://claude.ai/artifact/NJzUZc4saNLcvej5jVnug3). They add to Sessions 2–3:
> - **Session 2:** Cancel and "Put it back" (ruling 11); the field-time rules in rulings 2, 7, 8 and 10; the permit
>   window's "Club events" tag (6); and the test that a schedule save keeps an event's hold (1, F1).
> - **Session 3:** the house league coach's team page and the families' signed-in schedules (5); Close a place's
>   "Not changed here" (12); and no public season row (3).
> **Session 2 BUILT on dev 2026-11-28** (plan, "Part 2 Session 2 BUILT"; walk §589 https://claude.ai/artifact/YXNZM9Ce9DroBYPihnXz4e), committed `8aa7cfc34`, `2b694590c`.
> **Session 3 BUILT on dev 2026-11-28** (plan, "Part 2 Session 3 BUILT"; migration 565; walk §591 https://claude.ai/artifact/G15y2yxeuxCeRnoazQ7xqC). Next: Part 3.

## What a club gets

- **Field time from a permit.** When the event's venue has a permit that day, the event window shows that day's slots.
  Ticking an open one makes the event the slot's holder, shown by name on the schedule. The schedule's "Give it to" list
  gains a Club events group.
- **The club calendar.** Club events become a fourth program, "Club events". Anyone who opens Events gets an "Add an
  event" button on the toolbar. Teams' bookings stay read-only.
- **The schedules** (Session 3). "Also on these schedules" in the event window. A read-only row on each named club
  team's schedule in the coaches portal. The club's events listed in the Close a place window.

Still behind the release hold of Part 1 (ruling 7): open on dev, closed on production and staging, until Part 3.

## Start conditions

1. Read `BOARD_READY_PLAN.md` §5 Stage 5 in full: rounds 1–3, "Before the build, RULED 2026-11-27", Part 1 Session 1's
   rulings and "Part 1 BUILT on dev 2026-11-27" (with Call 1, ruled as built).
2. Part 1 is committed (`3f2967402`, records `114cd3dd1`) and walked (§583, 42 of 42). Read its file list: it is the
   touchpoint list for everything Events already has.
3. **Other sessions, checked on 2026-11-27 (check again; the plan says to, before Part 2):**
   - **Club schedules** (`SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`): Stage 3 Session 3D (house league "Teams at the same
     time", migration **560**) was uncommitted. **Stages 4 (coach trades) and 5 ("give and take, the bill follows") are
     next and change slots, holders and who pays for them**, which is exactly what field time adds to.
   - **Scheduling end to end** (`SCHEDULING_END_TO_END_PLAN.md`): Stage 3 (Generate games, migration **561**) was being
     built; a follow-up on the Permits page, the Schedules page and the house league season pages was staged, not committed.
   - **The venue library** had no unfinished changes, but Scheduling Stage 1's S1·2 (Add permit's "＋ Add a venue") reuses
     Part 1's place picker, so another session may edit it.
   - Migrations 560 and 561 were taken by uncommitted work; the next free number looked like **562**.
   If the build needs a file another session holds uncommitted, stop and ask. Never build an event's slot hold on top of a
   holder model another session is changing in the same days; Session 1's ask 1 settles the order.

## The source of truth

- Round 1, `BOARD_READY_STAGE5_7_EVENTS_CAMPS_DRAWINGS.html` (https://claude.ai/artifact/RdoaEjuySmXcVLyEQc6RtD):
  tab 3 (the window's "Field time from your permit" block, its footer and rules), tab 4 (the calendar before and after,
  the booking window, the phone), tab 9 (field time from the schedule's side: the holder line, "Give it to", handing slots
  back; drawn for a camp, but it is ask 4's schedule side), findings F5 and F8.
- `CLUB_WEBSITE_EVENTS_DRAWINGS.html`: tab 6 (Close a place with a Club events group, E7), tab 10 (E11 in the window, the
  public season row, E12 on the coach's list, and the "Where each kind of event lands" table).
- Part 1's drawing `BOARD_READY_STAGE5_P1_DRAWINGS.html` and the shipped Events screens: the window and the event page
  Part 2 adds to.
- Session 1's drawing, once ruled.

Build to the drawings and rulings. A difference the build needs is drawn and ruled first.

## The rulings this part holds (add nothing to them)

- **2.** The event holds "field time from a permit when the venue has one that day".
- **3.** Shown to: Everyone (public site and calendar) or Club staff (calendar only). No "Our families" yet.
- **4.** An event takes only open time. Its window shows that day's slots on the venue's permit; ticking an open one makes
  the event its holder, shown by name on the schedule as House league is. A slot a team or house league holds shows who
  has it and can't be ticked; the club frees it on the schedule first, as today. The schedule's "Give it to" list gains a
  Club events group.
- **7.** Club events are a fourth program, "Club events", with no colour, said in words as House league is. A white "Add
  an event" on the toolbar, for those who open Events, opens the same window. Clicking an event reads first and its foot
  says "Open the event". Teams' bookings stay read-only. (A champs day as one block is the champs-day slice, not this part.)
- **9.** Events sends no email by itself.
- **19.** "Shown to", "Club events"; "Who it's for" is kept for birth years. The site is the "public site".
- **Split fields (2026-11-27):** an event takes the whole field, offered only when every part is open. Not drawn.
- **E11 (2026-11-25):** "Also on these schedules" in the event window (None · a house league season, all divisions or
  some · rep teams, all or some; nothing ticked by default). It decides where the event is listed, never who may see it.
  An Everyone event for a season is a row in its week on that season's public schedule.
- **E12 (2026-11-25):** a read-only row on the schedule of each club team the event names, in the coaches portal,
  opening the event with "Ask the club"; never on the public team page; the team's families see it only if shown to
  Everyone (a Club staff event stays with the team's staff). Only for a team that belongs to the club.
- **E7:** Close a place lists the club's events at that place, each opening in Events; nothing moves by itself. (Club
  website Stage 2 is closed, so E7 is this part's to build.)
- **E11, E6 and E10 build on the club website's one games read and the house league public rule, never on a copy of
  either** (plan, "Club website Stage 1").
- **Kinds stay Banquet, AGM and Other** (Part 1 ruling 6). Champs day, Clinic and Camp join with their own parts.
- **The hold (Part 1 ruling 7):** Parts 1 and 2 sit behind one release hold. Every new door asks the same plan question
  the hold test already checks.
- **Round 3 ask 43:** an "Only people with the link" event (Part 5) is kept off the calendar feed and the schedules.
  Nothing to build now, but write the listing reads so one rule can leave such an event out later.
- **Gate:** League Plus and both Club bands, as Part 1. No new price, band or key.

## `/legal` rules for this part

`docs/agents/legal/BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md`, plus Part 1's re-check of 2026-11-27.
- A Club staff event never reaches any public page, feed, sitemap, share image or public data, and never reaches a
  family's signed-in pages (E12's staff-only rule: the family pages read the team's schedule).
- The coaches' row shows the event's when, where and the club's lines; nothing about who signed up.
- No email from Events.
- Re-run `/legal` on E12: it is the first time anyone outside the club admin sees an event.

## Not in this part

| Left out | Where it goes |
|---|---|
| Champs day: its season picker, its games, one calendar block, E6, E10 | Its own slice after Part 2 |
| The public event page, the public site's rows, E1–E5, opening Events on production | Part 3 |
| E11's row on the PUBLIC season schedule | Part 3 (Session 1 ruling 3, 2026-11-27) |
| Help articles about the calendar and schedules | Part 3 (they would show on production while held) |
| Price, refund policy, cancelling a paid event | Part 4 |
| "Only people with the link", team offers | Part 5 |
| Camps, sessions, instructors | Stage 7 |
| Family app view; a club event as a sponsor placement | Later |

---

## Session 1: draw what is open, get it ruled, build nothing

One Artifact page, house layout: before/after, true size, desktop and phone, controls drawn from the shipped components,
every highlight clickable, one numbered ask per open point with a recommendation. Run `/design` before hand-off and
`/marketing` on every new word. `/accounting` on ask 6. Record the rulings as ruled in the plan, and give the owner the
plain-language UX summary `AGENCY_RULES.md` requires before Session 2.

Open on 2026-11-27 (nothing found that settles them; check again):

1. **The order beside Club schedules Stages 4 and 5.** An event becomes a third kind of slot holder (today only rep teams
   and House league hold a slot, and the two exclude each other). Club schedules Stages 4 (coach trades) and 5 ("give and
   take, the bill follows") change holders and who pays next. Build field time before them, after them, or agree the
   holder shape with that plan first? Read both plans and their code before recommending. This ask also settles whether
   Sessions 2 and 3 stay apart.
2. **Split fields in the window.** "An event takes the whole field, offered only when every part is open": how a field
   in two sides or four quarters shows in the slot list, what one held part says, and the phone.
3. **E11's public row.** It sits on the public season schedule and opens the event's page, which is Part 3's. Build it in
   Part 2, held and with no door, or move it to Part 3 with the rest of the public site?
4. **The coaches' row words.** E12 drew "From the club · Club event", but the shipped club practice rows rule out a bare
   "From the club" (the coach's Money already says it of money the club pays; P11-03, `ClubSlotParts.tsx`). The club
   website's `/marketing` pass chose "From {Club} ·". Draw and word it; `/marketing` recommends.
5. **What the coach sees, everywhere.** Not drawn: the week and month views, the phone, a house league team's coach,
   the "Ask the club" read window, and the coach's calendar feed.
6. **What a held slot costs, and who.** An event holds permit time no team pays for. Does anything bill, show on the
   permit's cost figures or the club's books? `/accounting` reads it; check what Club schedules Stage 5 plans for the bill.
7. **When the event changes.** Delete, a new date, a new venue or a new time: the slots it held go back as Open (tab 9's
   "handed back by …" line for a camp) or move? What the window and the schedule say.
8. **No schedule yet for that day.** Round 1's tab 3 rule says the permit time is "marked held, and the next schedule
   built leaves it out". No ask ruled it, and it needs a store for time with no slot. Keep it, or offer field time only
   where a schedule exists?
9. **"Add an event" from the calendar.** What it fills in from where it was pressed (a day, a time, a place), and the
   phone's ＋.
10. **The calendar's clash read.** Club events join the overlap check the calendar and the venue library use: does an
    event with no field time (a banquet in a hall) ever clash, and with what?
11. **Cancel.** Part 1 ruled Delete only, with Cancel arriving "with the part that first shows events to people outside
    the admin". E12 does that. Does Cancel arrive here, and what does the coaches' row say for a cancelled event?
12. **A closure that meets an event.** E7 lists events in the Close a place window. Does the event's own page or window
    warn when its place is closed that day?
13. **E11's pickers.** "A house league season, all divisions or some · rep teams, all or some": the controls, a season
    with many divisions, a club with many teams, the phone, and the window footer line.

---

## Session 2: field time and the calendar

### Facts read from the code (a helper's census, 2026-11-27: re-check each before relying on it)

- **Events today:** `club_events` (migration 556) has no field, slot or listing columns. `lib/club-events*.ts`,
  `lib/events-open.ts`, `app/[orgSlug]/admin/events/**`, `app/api/admin/events/**`, `components/admin/kit/club/events/`;
  tests `board-ready-stage5-events.test.ts` and `events-switch-guard.test.ts`.
- **Slots and holders:** `club_schedule_slots` (one row per dated slot per facility, `section_mask` from 541), holders in
  `club_schedule_slot_teams` (rep) and `club_schedule_slot_programs` (`house_league`, migration 392, with the `slot_both`
  triggers that keep the two apart). Writes go through the schedule RPCs (`club_schedule_save`, `club_schedule_edit_slots`,
  `club_schedule_apply_changes`; read their latest migration). `lib/club-schedule-holders.ts` (`holdersOf`,
  `HOUSE_LEAGUE`, `storedHolders`: a holder id beside team ids is the pattern).
- **Free time:** no single "is this slot free" function. Reuse `holdersOf` and `lib/field-parts.ts` (`partsOverlap`, "the
  one overlap test", mask 0 = the whole field; `holdsAll`, `samePlace`), `lib/permit-time.ts` (`blockDates`, `takenAt`),
  `lib/permit-free-time.ts`, `lib/club-schedule-engine.ts` (`heldSlots`). Never a copy. A date off is already dropped by
  `blockDates`.
- **"Give it to":** `components/admin/kit/club/schedules/ScheduleWindows.tsx` and the schedule page
  `app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx`.
- **The calendar:** `app/[orgSlug]/admin/calendar/page.tsx` ("NOTHING HERE WRITES (D3)": this part changes that for club
  events only, so update the comment and its guard), `components/admin/kit/club/ClubCalendarViews.tsx` (the week view is
  shared with the house league season page), `app/api/admin/club-calendar/route.ts`, `lib/club-calendar.ts`
  (`calendarPrograms()` asks `canOpenModule` per program), `lib/club-calendar-view.ts` (`CalendarProgram` has three
  programs; `PROGRAM_WORD`, `PROGRAM_TAG`, `CalendarBooking.door`). The clash read: `lib/venue-clash.ts`
  (`ClashProgram` has no event), `lib/venue-clash-lookup.ts` (`readClubBookings`).
- **The hold:** `canOpenModule(…, 'module_events')` is false wherever the hold is closed; a new door asks the same.

### Order

1. The UX summary and the task list.
2. **Migration first** (number checked again), applied to **dev only** at the owner's yes; dictionary and snapshots; the
   production step in `MANUAL_PROD_STEPS.json`, in order after 556.
3. The event as a slot holder, in the schedule RPCs and every reader of holders (the schedule grid, "Give it to", the
   venue library's booked read, the clash read, the free-time reads, team-move coverage, club deletion).
4. The window's field time block and footer; the calendar's fourth program, toolbar button and read window.
5. Guards and tests (the hold on every new door, holders exclude each other, split fields, a Club staff event on no public
   read), `scripts/layout-screens.mjs` entries.

## Session 3: the schedule listings, the coaches' row, the closed-place list

### Handed over by Session 2 (2026-11-28; re-check each)

- **Session 2 is committed** (`8aa7cfc34` migration 562, `2b694590c` the code). Its walk **§589** may still be open when this
  session starts (owner 2026-11-28: Session 3 runs beside it). **Anything the walk turns up is fixed in THIS chat**, so one chat
  owns the event window at a time; this session's walk re-checks those screens.
- **An event is the third slot holder:** holder id `event:{id}`; every read of a slot's holders selects `HOLDER_EMBEDS` and goes
  through `teamsOnly` / `isTeamHolder` (`lib/club-schedule-holders.ts`). The event's held slots: `readEventFieldTime` and
  `readCalendarEvents` (`lib/club-events-server.ts`, the only file that may read `club_events` besides the venue library).
- **The naming rule (/legal 2026-11-28, `docs/agents/legal/BOARD_READY_STAGE5_P2_S2_BUILD_RECHECK.md`):** an event is NAMED only to
  someone who opens Events; anyone else reads "a club event". E12 is the deliberate exception the rulings make (the coach sees the
  event's name, when, where and the club's lines, nothing about who comes): re-run `/legal` on it, as this prompt says.
- **Cancel exists** (`club_events.cancelled_at`): the coaches' row and the feed show a cancelled event struck through /
  "Cancelled · …" (ruling 11). A Club staff event stays with the team's staff (ruling 5); an "Only people with the link" event
  (Part 5) must be one rule away from leaving every listing read.
- **The event window** now has the Field time section between Where and Shown to; "Also on these schedules" goes between Shown to
  and About it (ruling 13), and its footer line sits under the field-time line ("Takes …"), never joined to it.
- **Migration number:** 562–564 are taken; the next free looked like **565** (check again).
- **Owner calls still open from §589** (none blocks this session): the closed-place line's wording, an event's time on a draft
  schedule, who may free an event's slot, Put it back's words. If call 1 is ruled "say only that it's closed", that line is
  `EVENTS_WORDS.page.closed` and `eventClosedLine` — E7's list doesn't quote it.

### Facts read from the code (re-check)

- **E11 in the window:** a listing store (a season with some divisions, some rep teams) is new; part of Session 2's
  migration or its own.
- **E11's public row** (if ask 3 keeps it in Part 2): `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx`,
  `lib/league-game-changes-server.ts` (`isPublicLeagueSeason`, `publicSeasonGamesBetween`), `lib/league-season-calendar.ts`
  (`seasonWeeks`), `lib/club-games-read.ts`. Only an Everyone event.
- **E12:** the coach schedule page `app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx` and its route
  `app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts`; the club practice rows (`components/coaches/ClubSlotParts.tsx`)
  are the pattern, but an event row is a read-only overlay, not a team event row. Feeds: `lib/coach-calendar-feed.ts`,
  `lib/league-coach-calendar.ts`. Families: `lib/family-team-schedule.ts` reads the team's schedule, so E12's staff-only
  rule lives there too. "Ask the club" words exist in `lib/club-hand-back-words.ts`. The coaches portal's closed-season
  rule (CLAUDE.md) applies: a team with no live season shows no live schedule.
- **E7:** `lib/place-closures-server.ts` (`placeClosureSource`), `lib/place-closure-window*.ts`,
  `components/admin/kit/club/places/ClosePlaceWindow.tsx`: a Club events group that lists and moves nothing.

### Order

1. The UX summary for this session's half.
2. The listing store (if not in Session 2's migration), dev only at the owner's yes.
3. The window's "Also on these schedules"; E12 on the coach's schedule, feed and phone; E7; E11's public row if ruled in.
4. Guards and tests (a Club staff event never on a family read or public read; a team outside the club never listed).

## Standing rules

- Branch `dev`. Explicit paths only. A private index for files other sessions hold. No commit or push without the owner's
  yes; no Co-Authored-By footer.
- `npm run verify:changed` and `npm run typecheck`; type-check a clean checkout before a commit. Restart the dev server
  before the owner tests (new files and shared modules).
- Production: counts and schema only. No demo reseed.
- Record the commit and walk number in the plan, the prompts index row and the board line, in the same commit.

## Closing each build session

`/legal` re-check, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390, a probe, then a checkable Artifact walk
(20–50 boxes, one action each, exact logins with password `UATPassword2026!`: the club owner, the registrar, a person
given Events, and for Session 3 a rep coach and a house league coach of the club; include a plan without Events). `/docs`
only for what shows while held (help that would show on production waits for Part 3). Commit at the owner's yes. Hand
back the commit hashes and the walk number.

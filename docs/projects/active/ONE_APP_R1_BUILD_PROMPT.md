# One app — Release 1: Today, the Inbox, then Schedule

Four pieces, in this order. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session 1 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (Today and the Inbox)
2. "Execute Session 2 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (followers' alerts in the Inbox)
3. "Draw the Schedule screen from docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (drawing only; ends with asks)
4. "Execute Session 3 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (Schedule and the final bottom bar; 3 ruled 2026-12-18; open with the /schedule address ask)
5. "Execute Session 3F of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (four fixes found in Session 3's walk, 2026-12-18; open with the two asks)

**The go:** the owner asked for this prompt on 2026-12-16 after ruling the drawing. Pasting a line is the go for that
piece only. No commit, push or release without the owner's yes.

## Ruled (owner, 2026-12-16; binding)

Drawing: [ONE_APP_R1_TODAY_INBOX_DRAWING.html](ONE_APP_R1_TODAY_INBOX_DRAWING.html)
(<https://claude.ai/artifact/1KeGSMgQZEfM75FnkVxkor>). Where a ruling differs from the drawn recommendation, the ruling wins.

1. The signed-in bar ends as **Today · Schedule · Inbox · Account**. Scores loses its tab to Schedule.
2. The app opens on **Today** for everyone signed in, including someone with one team. The browser keeps landing as now.
3. **Followers' alerts are saved** and listed in the Inbox.
4. The signed-out bar stays **Home · Scores · Sign in**.
5. The red number on Inbox **counts everything unread**, not only what needs you.
6. Two or more hats see **one "Needs you" list**, then what is next by time. Not a block per team or club.

**Until Session 3 the signed-in bar reads Today · Scores · Inbox · Account**, so a release between sessions never shows a
half-built Schedule.

## Read first

`ONE_APP_PLAN.md` §6 and §9; `ONE_APP_PM_BRIEF.md`; `CLAUDE.md`'s season rules; `docs/agents/design/` navigation and
notice standards. The drawing's HTML is the layout; it is hand-drawn in the app's colours, so **build from the shipped
components**, not by copying its markup.

## The map (read 2026-12-16 by a helper: a lead, open the lines before building on it)

- **Bar:** `components/consumer/ConsumerNav.tsx` (`ALL_TABS`, badges keyed by address, signed-out "Sign in" tab), mounted by
  the consumer layout, coach journey chrome, root layout (tournament) and coach portal shell. Warm skin and route sets:
  `lib/consumer-routes.ts`. New top-level addresses also need `lib/reserved-slugs.ts`.
- **Landing:** `lib/auth-destination.ts` (one workspace → straight in), `lib/app-front-door.ts` + `proxy.ts` (the app's `/`),
  `app/page.tsx` (`/?source=pwa`), `lib/login-destination.ts` (after sign-in). Guard: `app-store-no-plans-guard`.
- **Notices:** `lib/notify.ts`, `app/api/notifications/route.ts` (reads **one bell at a time**: a club, or the free coach's),
  `lib/notification-bell-scope.ts`, `lib/needs-attention.ts` (self-clearing), `components/notifications/*` (feed, opened
  notice; `portal` is only `'coach' | 'admin'`), `lib/notification-view.ts`.
- **Followers:** `lib/fan-notify.ts` (push only, nothing stored), `fan_follows`, `lib/follow-feed.ts`, plan gate
  `fan_score_alerts`.
- **"Needs you" and "next":** `lib/coach-next-event.ts`, `lib/coach-team-masthead.ts`, `lib/coach-overview.ts`,
  `lib/lineup-analysis.ts`, `lib/club-team-needs.ts`, `app/api/admin/club-brief`, `app/api/admin/attention-summary`,
  `app/api/admin/tournament-worklist`, `lib/league-morning.ts`, `app/api/official/[orgSlug]/score`. All per club or team.
  `lib/family-home.ts` is the one existing by-person read (families, switched off).
- **Hats:** `getUserAccessContexts` in `lib/user-contexts.ts`; signed-in Home: `app/api/consumer/home`,
  `components/consumer/HomePersonalization.tsx`.
- **"Home" rows in the phone sheets:** `CoachesBottomNav`, `CoachFreeBottomNav`, `AdminKitBottomNav`; order pinned by
  `nav-standard-guard` and two coach bar tests.

## What every session keeps to

- **Nobody sees more than their role already shows.** Today and the Inbox gather what a person can already open, place by
  place, with the same role checks and money-visibility filtering. A person removed from a team or club gets nothing from
  it. A team with no live season adds nothing to Today. Prove it with tests across two clubs and two roles.
- **One rule per fact.** Reuse the read that already decides what needs someone, what is next and what is unread. No second
  copy of those rules for Today.
- **A row only where a read can fill it.** "Families haven't answered" and "dues received" have none: leave them out. List
  anything else drawn that you can't fill.
- **The portals don't change**: their bars, their bells and their counts stay as they are, apart from the door rename below.
- One request fills Today and one fills the Inbox; a phone never fans out per team. Measure with a person in several clubs.
- Phone first, 44px targets, warm and dark, times as `formatTime()` writes them, one spelling per word.
- Writes are awaited (the host drops work left running after a reply).
- Other sessions share this working copy (store-ready may be running): explicit paths only.
- Each session ends with: `/simplify`, `/review`, `/docs`, `npm run typecheck`, `verify:changed`, the layout check on the
  new and touched screens, the board line in the same commit, and a checkable walk (20 to 50 boxes, one action a step,
  exact test logins, Copy summary) at phone width in the browser and on the Android app.

## Session 1 — Today and the Inbox

**Today** (signed-in only)
- "Needs you": one list across every hat, filtered by the person's job, each row opening the exact place and leaving once
  done. Coaches, club admins, organizers, scorekeepers and officials each get what their existing reads already compute.
  Pending invitations are a row here too.
- "Next": the soonest event as a card (time, place, attendance as staff marked it; "not marked", never "hasn't answered",
  while families are off), then the following ones. A live followed game shows its score first.
- "Your teams" / "Your places" / "Following", then the quiet-day state: says nothing needs you, leads with the next thing.
- A search button at the top reaches find (today's Home stays at its address for that).
- **Before removing Home from the signed-in bar, list everything signed-in Home does today** and give each a place on Today
  or through search. Report anything without one and ask; don't drop it.

**Inbox** (signed-in only)
- One list from every club plus the free coach's bell: "Needs you" pinned, then by day; each row names its sender;
  Unread/All, mark all read, and the settings button to the existing alert settings.
- A tapped row opens in place with the existing opened notice and is marked read; going there is a second, named tap.
  Where a notice leads is decided per row by which bell it came from.
- The empty state is the drawn one, without the sentence about followers' alerts being lost if Session 2 has shipped.
- **Badge: every unread notice across all of it** (ruling 5). A "Needs you" notice that has been read but not done stays
  pinned and no longer counts.

**Bar and doors**
- Signed in: Today · Scores · Inbox · Account (interim). Signed out: unchanged. Invitations keep a visible badge (on
  Today, where Home's was).
- **The app** (store app and installed web app) opens on Today for everyone signed in, including after sign-in unless the
  person was heading somewhere specific. **A browser lands as it does now.**
- In the coach and admin phone sheets the "Home" row becomes "Today", and so does any other door that reads "Home" and
  leads to the signed-in Home. Update the pinned tests deliberately.
- Reserve the new addresses, after counting any existing club that already uses them (counts only on production).
- **Desktop is not drawn.** Recommended and buildable: the same four destinations in the top bar, one column of content.
  List it as an owner call in the walk.

## Session 2 — followers' alerts in the Inbox

- **Run `/legal` first**, on what is stored about a follower, for how long, what the Privacy Policy must say, and whether
  a new policy version and notice are needed. Never reuse a served version date.
- **Ask before building:** should an alert be saved for a signed-in follower who has not switched phone alerts on?
  Recommended yes, following their per-team alert choices; otherwise their Inbox stays empty.
- **Ruled (owner 2026-12-18):** yes, save for a signed-in follower with phone alerts off (the account's Scores and News
  switches still apply; they are account-wide, not per team); keep each row **90 days**. `/legal` review:
  [ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md](../../agents/legal/ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md) (7 MUSTs, the policy words).
  A paused account saves nothing, as the staff bell does.
- **Built 2026-12-18** (migs 661 on dev, 662 held for the owner's yes). Walk:
  [ONE_APP_R1_S2_WALK.html](ONE_APP_R1_S2_WALK.html) (<https://claude.ai/artifact/XnvJXHMeBpmNcRyt4QYh7e>), 42 boxes.
  Owner rulings 2026-12-18, all yes: the nightly clean-up job (mig 662, its own commit), the policy words (in the next
  version's draft, OPENING_EMAIL_POLICY_VERSION_DRAFT.md), the table's two access rules (accepted, its own commit).
- Signed-in followers only. Saved for what is already sent: scores, schedule changes, playoffs, champions, announcements,
  under the same plan gate and alert choices as sending.
- **One row per game**: a newer score replaces it and marks it unread again, so a game counts once on the badge.
- **A follower's alert never appears in a portal bell or its count**, even for someone who also runs that club. Decide where
  it is stored with that as the test.
- Account deletion and club deletion remove the rows; the data dictionary and snapshots move in the same commit; migration
  applied to dev and listed as owed for production.

## Schedule drawing (before Session 3)

Phone size, through `/design`, ending in asks with recommendations. It must answer: what Schedule holds for each hat (team
events, followed teams' games, tournament days, club events for staff); filtering by team or person; **where Scores lives
inside Today** now that signed-in people lose that tab; and the desktop version. Leave room for families (release 2)
without drawing their replies as part of this build.

- **Drawn 2026-12-18:** [ONE_APP_R1_SCHEDULE_DRAWING.html](ONE_APP_R1_SCHEDULE_DRAWING.html)
  (<https://claude.ai/artifact/4wEW8mQfNz1TDiZhbR5Dsa>). **Ruled the same day, all eight asks as recommended** (owner: "I
  agree with your recommendations"); written out in words in `memory/design_decisions.md` 2026-12-18 "One app Schedule".

## Session 3 — Schedule and the final bar

Build what was ruled from the Schedule drawing, put Scores where it was ruled, and switch the signed-in bar to
**Today · Schedule · Inbox · Account**. The signed-out bar does not change. A closed season adds nothing.

### Ruled (owner, 2026-12-18; binding)

1. **Club staff** get the club's own events and the tournament days they run, never every booking on the club calendar.
   Which club events follows the person's job, the way Today's club rows already do. The club calendar stays one tap away.
2. **A club team followed from its public page** shows its public schedule: exactly what that public page shows anyone,
   nothing more.
3. **The list only**, on a phone and a computer. No week or month grid, no Export.
4. **Opens on today, twenty at a time** (owner 2026-12-18, after the Session 3 walk; first ruled "four weeks at a time"). A page is the next twenty events from today, wherever they fall, and the rest of the twentieth one's day; the twenty before today are read with it and held for "Show earlier". Each pick in the pill is read for itself, the pill shows no counts, and "Show earlier" / "Show later" appear only when there is more that way (nothing ahead = no button and no message). Reads widen four weeks, four months, a year, only while a page is short.
   One request per window, however many teams and clubs.
5. **One pick-one olive pill** narrows it: "Everything", or one team, club or followed team. It opens a drawer on a phone
   and a menu on a computer, grouped Your teams / Your clubs / Following, each with its count at the row's end. It shows
   only when there is more than one thing to pick, and then reads the picked name.
6. **Scores leaves the bar and keeps its page.** A live followed game stays first on Today (unchanged). A followed
   team's games and results live in Schedule. A "Scores" row at the end of Today's Following opens the Scores page
   unchanged. Signed out, Scores keeps its tab.
7. **One list.** Today's "Next" is the first few rows of Schedule's list (keep live-first and the eight-row cap). House
   league coaches, free coaches and club events come onto Today with it; that closes Session 1's call (e).
8. **No personal calendar feed** this release. Each team keeps its own Subscribe.

### ⚠ Ask before building: the address `/schedule` is taken by an old redirect

`next.config.ts` permanently redirects `/schedule` **on our own hosts** to `/milton-bats/schedule` (pre-multi-tenancy
legacy, beside `/results`, `/rules`, `/news`, `/teams`). Redirects run before pages, so a Schedule page at `/schedule`
would never be reached. Ask the owner, recommending **(A) retire just the `/schedule` redirect** (count first how often
it is hit, if the logs can say; the Milton club's real schedule stays at its own address) over **(B) give the page
another address** (a second word for the same screen). Note a permanent redirect is remembered by browsers that already
followed it; say so in the ask. `schedule` is already in `lib/reserved-slugs.ts`, so no club can hold it.

- **Ruled 2026-12-18: (A), retire the `/schedule` shortcut.** Production's access logs showed no visit to bare `/schedule`
  on either domain in the two weeks before (2026-12-04 to 12-18). The other legacy shortcuts stay.

### Ruled during the build (owner, 2026-12-18)

9. **A club event listed for two of a person's teams, or for their team and their club, is ONE row** naming every team
   ("Hawks U14 and Hawks U11, Team photo day") and shown under each of those picks (C, as recommended; drawn in the
   Schedule drawing's tab "An event on two teams", the asks' question 9). Accepted cost: the drawer's counts can add up to
   more than Everything's. Not A (as first built: once, under the first team only, so the second team's pick hid it) and
   not B (once per team, so Everything listed one event twice). Built the same day (`mergeShared`, `inGroup`).

### What to build

- **One read for one person's schedule** (new; nothing lists a person's whole schedule today). It gathers, with each
  hat's own role checks, what a person can already open, for a four-week window:
  - rep or club coach: the team's events with attendance as marked (the coach schedule's own events read, tournament
    games, the club events listed for the team; `eventHeadcounts`);
  - house league coach: the season's published games and practices (`readCoachFeedEvents`) and its listed club events;
  - free coach: `getBasicCoachTeamEvents` and the team's tournament games;
  - follower of a tournament team: every game of that team in that tournament (not only the next, as the follow feed
    does), with live scores and results; a followed club team: `lib/public-team-schedule.ts`;
  - organizer and scorekeeper: one row per tournament day (name, day, game count, place); no per-game rows (scorekeepers
    and officials are not assigned to games);
  - club staff: ruling 1.
  Reuse the reads that already decide each of these. Today's `readToday` "Next" switches to this read (ruling 7). Measure
  with a person in several clubs; one request per window, no per-team fan-out from the phone.
- **The screen** (`/schedule` or the ruled address; reserve and add to `lib/consumer-routes.ts`): title, the pill (ruling
  5), then one frame with day bands ("Today · Thu, May 20" said in words; a now line when nothing is on today), booking
  rows through the shipped row list (`CoachRowList`/`CoachRow`; the schedule standard C5 to C10): time leads, then who and
  what, then where; state and score at the end (Moved, Postponed, Cancelled struck through and never hidden, Live, and
  Win/Loss/Tie with the score on a followed team's result); attendance shares line two on a phone and takes the row's end
  on a computer; with one team the team's name is left off. Playoffs with no game placed read "To be set".
- **A tapped row** opens a read-first sheet: when, where, state, attendance for a coach, and one named door (the team's
  schedule, or the tournament's game page). No edit, no foot of buttons.
- **Empty:** "Nothing on your schedule" with one door, Find a team.
- **Today:** "Next" gains a "Schedule" link; the "Scores" row under Following (ruling 6).
- **The bar:** Today · Schedule · Inbox · Account with the calendar symbol; update `ConsumerNav`, the badges, and the
  pinned nav tests deliberately. Desktop: the same four in the top bar, the 720-wide column.
- **Families:** leave room (the pill's drawer will gain each child as its first group; rows will name the child in a
  sentence). Draw and build none of it now.

### Keep to

Everything under "What every session keeps to", above. Nobody sees more than their role shows; a removed person gets
nothing; prove it across two clubs and two roles. Times through `formatTime()`, in the event's own zone. Phone first,
44px targets, warm and dark. No dotted cells beyond "Venue · Facility". End with `/simplify`, `/review`, `/docs`,
typecheck, `verify:changed`, `check:layout -- --changed` on Schedule, Today and the bar, the board line in the same
commit, and a checkable walk (browser at phone width and the Android app, exact logins, Copy summary).

## Session 3F — four fixes from Session 3's walk (found by the owner, 2026-12-18)

Found while walking §692 at phone width as `uat-club-coach-15aaa` (two teams, follows UAT Rep Club 15U AAA in the UAT Rep
Club Invitational 2026), looking at Sat, Nov 28. The owner asked for these to be written up on 2026-12-18. The rest is a
defect against what Session 3 says.

**Ruled (owner, 2026-12-18, at the session's start; all as recommended):** Ask 1 = **A** (no count on the row until a player
has an answer; the sheet keeps the full line). Ask 2 = **A** (Show earlier keeps the reader's place). Session 3's call "a coach's
own finished games show no result" = **show it**: a club coach's own games show Win, Loss or Tie with the score from the team's
saved result (End game, or the organizer's result mirrored onto a tournament game); a running score with no result says
nothing; house league coaches stay as they are (their scores come from a different read). **Built 2026-12-18.** Today's lead
card keeps its full attendance line ("0 in, 0 out, 14 not marked"), as Session 1 drew it; only the list's rows lost "Not marked".

### F1 · "Not marked" on every row of a coach's team (ask 1)

What the coach sees: every event of a team they can take attendance for carries a count. Until anyone has marked a player
it reads "Not marked", so in a fixture with no attendance taken, every past game, upcoming game and practice says it. A
count that reads the same on every row says nothing, and on a game weeks gone it nags about attendance nobody will take.
Today's Next reads the same count (ruling 7), so it shows there too.

- Where: `attendanceCount` in `lib/my-schedule-view.ts` returns `SCHEDULE_WORDS.notMarked` when in + out + maybe = 0.
- **Ask 1, recommend A:** (A) the row shows no count until at least one player has an answer; the sheet still reads
  "0 in, 0 out, 14 not marked". (B) keep "Not marked" only on events that haven't started, nothing on past ones. (C) as
  built. A is the quietest and still shows "9 of 14 in" the moment there is something to say.
- Keep "Not marked" as the word wherever it does show (ask 9 of Signed-in family accounts Stage 4b; the sheet's line).

### F2 · The count squeezes the row on a phone (defect)

What the coach sees: on a phone the count sits at the FRONT of the row's first line, before the name, so the name wraps
in a narrow column. Session 3 says "attendance shares line two on a phone".

- Cause: the shared row's phone order (`app/[orgSlug]/coaches/coaches.module.css`, "THE PHONE ORDER, in one place")
  has no number for `.rowListCount`; only the coach portal's `.schedRow` gives it `order: 4; margin-left: auto`. The
  consumer Schedule's rows are not `.schedRow`, so the count takes the default order 0 and leads the row.
- Fix in the one place the phone order is written: give the count its slot on line two (at the right of the time and
  place line), so every row list that passes a count gets it, and check the coach portal schedule is unchanged.
  F1(A) hides most cases, but "9 of 14 in" still has to sit right.

### F3 · The same tournament game is listed twice (defect against ruling 9's intent)

What the coach sees: Nov 28, 9:00 a.m. reads "15U AAA at Milton Mustangs 15U" (Not marked, no score) AND "UAT Rep Club
15U AAA vs Milton Mustangs 15U" (Win 3–2); 2:30 p.m. the same with Oakville Otters. One game, two rows, disagreeing on home
or away ("at" vs "vs") and on whether it has a result. Anyone reads that as two games.

- Cause: a coach who also follows their own team in a tournament gets the team's mirrored event from `repTeam`
  (`key ev:<event id>`) and the public game from `followedTournamentTeams` (`key fg:<game id>:<team id>`). Nothing joins
  them. The followed row always says "vs" (its `what` is always "vs" plus the opponent), whatever home or away the game is.
- The join already exists: the team's event carries `sourceTournamentGameId`, the tournament game it mirrors.
- Fix: ONE row, as ruling 9 does for a shared club event: the coach's row (their team's name, home or away, attendance,
  the team schedule's door), listed under both the team's pick and the followed team's pick. Do it where `mergeShared`
  joins rows, so Everything never lists one game twice. Also check the free coach's tournament games (`fe:` / team
  games) against a follow of the same team.
- **Ties into Session 3's call "a coach's own finished games show no result".** Today the followed copy is the only one
  with Win 3–2. When the two rows become one, decide whether the joined row shows the result; the team's event already
  holds its mirrored score and result. Ask that call together with this fix if it is still open.
- Separately, the followed row's "vs" for an away game: use the game's home/away for the followed team, as the coach
  row's `opponentPhrase` does.

### F4 · Show earlier jumps to the start of the new days (defect; walk step 14 failed) (ask 2)

What the owner saw: tapping "Show earlier" lands at the beginning of the newly loaded weeks. The walk's step 14 says
"Days before today join the list above today, and the page does not jump". The walk described what was meant, not what
was built: nothing in `ScheduleClient` keeps the reader's place. The button is the first item and the new days are
inserted below it, so the browser holds the button where it was and the reader sees four weeks ago.

- **Ask 2, recommend A:** (A) keep the reader where they were: the row that was at the top of the screen stays at the
  same height and the earlier days sit above it, ready to scroll up into. (B) as built: jump to the first of the new days.
  A matches the walk step and means the day just before what you were reading is one short scroll away. B makes you
  scroll back down through four weeks to find your place.
- Fix for A: before the earlier window merges, note the first row on screen and its offset; after it renders, scroll so
  it is back at that offset (a layout effect, so nothing flashes). "Show later" appends below and needs nothing.
- Re-walk step 14 as written.

### Keep to

"What every session keeps to" and Session 3's "Keep to". Tests for each: the count's three states, the phone order
with a count, one row for a mirrored tournament game that is also followed (and two rows when the coach does NOT coach
that team), and the earlier window keeping the anchor row. `check:layout -- --changed` on Schedule and Today at phone
width; the coach portal schedule unchanged. Then re-walk the affected steps of §692's walk (or add them to it) and update
§692.

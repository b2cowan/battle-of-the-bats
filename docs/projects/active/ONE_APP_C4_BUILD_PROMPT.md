# One app — Track C, stage C4 "Fan pages": the build

Four pieces. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session C4-A of docs/projects/active/ONE_APP_C4_BUILD_PROMPT.md" (the game page)
2. "Execute Session C4-B of docs/projects/active/ONE_APP_C4_BUILD_PROMPT.md" (the schedule)
3. "Execute Session C4-C of docs/projects/active/ONE_APP_C4_BUILD_PROMPT.md" (the bracket)
4. "Execute Session C4-D of docs/projects/active/ONE_APP_C4_BUILD_PROMPT.md" (the Overviews, the Teams list, club pages, small text)

**Order:** A, B, C, D, the drawing's order. A is what a score alert opens; B is the most used; C stands alone; D is many
small changes and reuses A's follow hook and B's "is this game on screen" mark.

**The go:** the owner ruled the drawing on 2026-12-30 (all eighteen as recommended) and this brief was written the same day.
**Whether the sessions run now or later was asked that day: check the board line before starting.** Pasting a line is the go
for that piece only. No commit, push or release without his yes.

## Ruled (owner, 2026-12-30; binding)

The table, in the words he ticked: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "C4's asks, ruled 2026-12-30". The decision and
the earlier rulings it changes: `memory/design_decisions.md`, 2026-12-30 "THE FAN PAGES ON A PHONE". Drawing: saved copy
[one-app-c4-drawing/index.html](one-app-c4-drawing/index.html), live at <https://claude.ai/artifact/JJyvBeY42dYFzscyqEt4kU>.
Where a ruling differs from a picture, the ruling wins.

| Session | Questions |
|---|---|
| C4-A | 1 to 5, 17 |
| C4-B | 6, 7, 8 |
| C4-C | 12, 13 |
| C4-D | 9, 10, 11, 14, 15, 16, 18, and the New Year dates |

## What mapping the code found that the drawing did not say

Read 2026-12-30 by helpers; the lines marked ✔ were opened again by the session that wrote this. **The rest are leads: open
the line before building on it.** Each gap below is an ask in its session, with a recommendation.

1. ✔ **The "Earlier today" fold was built once and taken out.** It was walked on 2026-10-29 (ledger §426, 74 of 75) and left in
   `a9619007e` (2026-10-30); `public-tournament-stage3-guard.test.ts:130-133` now forbids it. No reason was found in the
   commit, the ledger or the decisions log. Question 7 brings it back: tell him at the start of C4-B, in case he remembers why.
2. ✔ **The schedule has no "All games".** A stage is pool or playoff, never both, and 2026-07-14 rejected merging them. The
   drawn filter sheet lists "All games" first (C4-B ask 1).
3. **The drawing did not place** the Pool pill, the app's Calendar control, pinned notices, final placings or the amber
   "couldn't refresh" sentence (C4-B asks 2 and 3).
4. **The bracket's "The winner plays the winner of 12:00 p.m."** breaks when two games share a time, a time is not set, or the
   other side is a seed. ✔ It also departs from 2026-07-17's one wording, "Semifinal 1 winner" (C4-C ask 1).
5. **Double elimination:** the losers' rounds feed the Grand Final, so they cannot simply follow it at the end of the row
   (C4-C ask 2). Placement brackets ("5th Place Bracket") were not drawn.
6. ✔ **A running or finished house-league season's row carries Schedule and Standings, not "Season page".** The capture held
   only seasons taking sign-ups, so the ruling as drawn removes two doors he was not shown (C4-D ask 1).
7. **The drawn "Up next" rows have no field.** The page standard's R6 keeps the field there (C4-D ask 2).
8. **Following is one team per tournament on a device;** a signed-in account can hold several (C4-A ask 2).

## What every session keeps to

- **Open with the plain-language summary**, then the session's asks, before any code.
- **Phone width here is 640 and under** ("Phone content", `PHONE_STANDARD.md`). A tablet and a computer keep today's page.
  These pages share one markup at every width and switch at 640, 900, 1024 and 1200 in different places, so each change
  states its width; a change that leaks to a computer is a defect. Where the order changes, **the reading order must match
  what is seen**: do not reorder by CSS alone. No flash of the other layout on load.
- **In the app and in a phone browser alike; only following is app-only** (2026-10-28), which covers the Follow button and
  sheet, "Only my team's games", the star on a bracket and opening on a followed team's division. One detector:
  `lib/app-shell.ts`, `html[data-app-shell]`, and the existing `.appOnly` parts. No second one.
- **Build from the shipped parts:** `ScheduleMatchup` / `PublicGameRow`, `PublicSectionHead`, `PublicDoorRow`,
  `PublicDisclosure`, `DivisionPill` and its sheet, `DirectionsLink`, `ShareScoreButton`, the kit's lists. The drawing's
  markup is a picture. `ScheduleMatchup` and the schedule's stylesheet also serve house league, club pages, archives and the
  admin preview: add a variant, do not change the default.
- **Standing rules:** 44px targets, 16px fields, nothing read under 12px; names wrap, never cut; main button lime, chosen pill
  pale olive; no dotted captions in a row; no place on the schedule's rows (2026-10-29); times on the club's own clock,
  written "8:00 a.m." through `formatTime()`; nothing public names a child beyond today; nothing in the app names a plan.
- **A pinned test moves deliberately**, with the ruling named in it. Never deleted to pass.
- No schema change is expected and no plan gate moves. If one seems needed, stop and say so.
- `TOURNAMENT_FOLLOW_UPS_PLAN.md` (on hold) holds B1, D1, D3, E1 and E2 on these pages: name any you touch, do not absorb them.
- **Each session ends with:** `/simplify` where it added a shared part, `/review`, `/docs`, `npm run typecheck`,
  `npm run verify:changed`, `npm run check:layout -- --changed`, the board line and its `mobile` state in the same commit
  (replace the text), the ledger's next free number, and a checkable walk (20 to 50 boxes, one action a step, exact logins,
  Copy summary) in a phone browser and in the Android app against staging, with a short computer part to show nothing moved.
  Search `list_artifacts` first. Anything built on a default he has not seen is listed there as an owner call.
- Other sessions share this copy: check you are on `dev`, stage explicit paths, ask before any commit or push.
- **Fixtures:** the `pubt-*` and `club-*` entries in `scripts/layout-screens.mjs`. Staging had no cancelled game, no unofficial
  score, no losers' side, tier or third-place bracket when captured: each session seeds the states it changes, on dev.

## Session C4-A — the game page

**Built 2026-12-30** (ledger §744; walk [ONE_APP_C4A_WALK.html](ONE_APP_C4A_WALK.html), https://claude.ai/artifact/Xf5nUX22WB4DCtMVc8rNvU). The four asks below and
three more were ruled as recommended before the build: `memory/design_decisions.md`, "THE GAME PAGE ON A PHONE". The
calendar is a file for now; the walk's first part decides whether `addGameToCalendar` (`lib/game-calendar.ts`) changes to a
Google Calendar page. **For C4-C:** the next game is `winnerNextGame` (`lib/public-game-detail.ts`). **For C4-D:** the follow
row is `FollowRow`, the sign-in note `FollowSignInNote`, and the account offer (`FollowAccountNudge`) still promises score
alerts whatever the event's plan.

**What a fan sees.** Before the game: the time, the date, "Starts in 2 hours", the field and address with a worded Directions
button, then who plays, then Add to calendar, Follow, Share. Once there is a score, the score leads in larger figures with
where the winner goes next; the time and place move under it and the calendar button goes. After the final, Directions goes
too and the winner's name is bold. Follow (app only) opens a sheet: either team, or the tournament. Share sends this game,
and the band's Share is absent on this page.

**Ask before building**
1. **States that were not drawn.** Recommended: a game whose time has passed with no score keeps the time and place first and
   says "No score yet", with no calendar button; an unofficial score is treated as a score, with its line kept; a cancelled
   game shows its state first, with Share only; a game with no time set can still be added, as an all-day entry.
2. **Following the second team on a device that is not signed in** replaces the first (one team per tournament). Recommended:
   allow it, with the sheet saying which team it replaces. A signed-in account keeps both.
3. **Share after there is a score** offers a link or a picture today. Recommended: keep both; before the game it is the link.
4. **The computer page** keeps its present order and symbols. Recommended: yes, as question 1 says.

**First:** on the Android test build, does an `.ics` file add an event? Files there go through a share sheet
(`lib/export/deliver-file.ts`). If it is not one clear step, the app's button opens Google Calendar with the game filled in
(no such link helper exists; `lib/calendar-subscribe.ts` only subscribes). A phone browser keeps the file. If it needs his
phone, build the file route behind one function and put the check first in the walk.

**Map**
- `components/public/PublicGameDetails.tsx` (when and where, then the score card, then the host row); view model
  `lib/public-game-detail.ts` (✔ `getPlayoffStakes` `:20` finds the next game but returns only words); states
  `lib/game-status.ts` (✔ `isGameOverUnscored`; a passed unscored game is still `upcoming` to `publicGameState`).
- "The winner plays in the Championship, 7:46 p.m." needs no new read: every published game is loaded. Return the next game
  from one helper shared with C4-C. ✔ `feedSidesOf` (`lib/playoff-feeds.ts`) covers winners and losers. Mind a cancelled next
  game, one with no time, and a tie. `getPlayoffStakes` also words the Schedule, Playoffs and team pages: do not change it there.
- The refresh signature covers only this game's score and state, so the next game's time would go stale on an open page.
- Follow: `lib/follow.ts` (`useFollowedTeam`, `useFollowedTournament`, `useAccountFollowedTeamIds`), `FollowTournamentLine.tsx`,
  the team star in `PublicTeamPage.tsx`, `UnfollowConfirmSheet`. An undecided side offers no team. On a club's own web address
  the tournament follow is hidden today.
- Share: `ShareScoreButton.tsx` (needs a score today), `lib/share-card.ts`; the band `TournamentBand.tsx` already reads the
  path. Sheets: `components/admin/BottomSheet.tsx` already works inside the public frame, Back included.
- Calendar: `lib/export/ics.ts` (`downloadICSFromInstants`), modelled by `lib/team-calendar.ts`. Use one game-length rule: the
  page and the calendar files disagree today.
- **Two phone guards forbid the worded Directions** (`club-stage4b2b-guard`, `phone-secondary-actions-guard`): add the named
  exception for this page (question 3), leaving every other Directions a symbol. Record it in PH16's row.
- **Tests that move:** `public-tournament-stage3-guard:100-110`, `public-schedule-compact`, `public-page-layout-guard:165`,
  `public-game-detail`, `public-tournament-stage1-frame-guard:366`, `club-share-census`, `deliver-file-guard`. **New:** one per
  moment (before, live, unscored, unofficial, final, cancelled, no place, no time). **Layout:** `pubt-game-live`,
  `pubt-game-pale`; add before, final, and the Follow sheet in the app.
- **Standards:** R6 and the A11 row of `PUBLIC_PAGE_LAYOUT_STANDARD.md` now say "by moment on a phone".

## Session C4-B — the schedule

**What a fan sees.** One row: the day, the division, a filter symbol, search. On game day the page starts at the game being
played, then what is next, then "Earlier today, 6 games" as one line that opens, then the door to the bracket. The day pill
lists All days and each day with its number of games. A game whose time has passed with no score says so.

**Tell him first:** finding 1 above.

**Ask before building**
1. **"All games".** Recommended: on a phone the schedule opens on all of the day's games, and Pool play or Playoffs narrows
   it. A parent then never misses a game because it is on the other half. It sets aside 2026-07-14's "no merged day" on a phone.
2. **The Pool pick and the app's Calendar control.** Recommended: both in the filter sheet, Pool when the chosen division has
   more than one, Calendar beside "Only my team's games".
3. **What else sits above the first game.** Recommended: pinned notices and the amber "couldn't refresh" sentence stay, since
   both appear only when they matter; final placings move below the games.
4. **When nothing is live or still to come today,** folding would leave an empty page. Recommended: the day's games show open.
   A passed game with no score goes under Earlier with its words. No fold on another day, under All days, or while searching.
5. **"No score yet" on a computer's rows.** Recommended: there too, the one exception to "a computer is unchanged": one state,
   one wording.

**Map**
- `components/public/PublicSchedule.tsx`; rules in `lib/public-schedule.ts` (`scheduleInitialSelection`, `scheduleLandingDay`,
  `scheduleGames`, which also feeds Playoffs and Teams: extend, do not change its default). ✔ "Up next" is drawn inline, today
  only. `gameDayLists` (`lib/public-overview.ts`) caps its lists and is not reusable as is.
- The day sheet: `SingleSelectDropdown`'s options take a `detail`, which fits the counts. Undated games appear under every day
  today: leave them out of the counts. The pill reads "Today" or the date.
- A link to one game (`highlightGameId`) must open the fold when its game is inside and keep it open: that bug was found and
  fixed in the first version (`PUBLIC_TOURNAMENT_STAGE3_BUILD_PROMPT.md`, review notes). A game that has just ended is held as
  a card briefly: it enters the fold after that.
- "Updated" sits on the first heading's line; a day with no heading keeps it above the list.
- The bracket door shows only in the Playoffs half today: with All games it needs its own condition.
- "No score yet": `gameRowView` passes nothing for it; `ScheduleMatchup` already accepts it. Use `isGameOverUnscored`.
- Mark each game's element so C4-D's floating score can tell it is on screen (`data-game-id` exists here; the Overview,
  Playoffs and the game page have none).
- **Tests that move:** `public-tournament-stage3-guard:130-136`, `club-website-freshness-line:119-157`,
  `public-schedule-compact:184-187`, `public-schedule`, perhaps `public-tournament-stage5-review` and
  `club-website-stage6d-motion`. **New:** what is in the fold and when it is absent. **Layout:** `pubt-schedule-live`,
  `-many-days` and `-playoffs` click controls that go away on a phone; add a check that this page has one row of controls. The
  admin's site preview draws this page too.

## Session C4-C — the bracket

**What a fan sees.** One round at a time, as full-width games. The row holds the division, a tier when there are tiers, then
the rounds; swipe or tap to change round. It opens on the round being played. Each game says who the winner plays next. A
semifinals-and-final bracket is one page with no round row. "See the whole bracket" opens today's full-screen tree.

**Ask before building**
1. **The words for who is next.** Recommended: name the game, "The winner plays the Quarterfinal 2 winner", with each card
   carrying its own number. The drawn "winner of 12:00 p.m." fails when times match, are missing or move, and the product
   already says "Quarterfinal 2 winner" everywhere else. With nothing linked (a hand-built bracket), the line is absent.
2. **Double elimination.** Recommended: Winners rounds, then Losers rounds, then the Grand Final last, with the "if needed"
   game under it. A consolation side or a placing bracket stays after the Championship, as ruled.
3. **Once the bracket is decided.** Recommended: the champion's card stays at the top and the page opens on the Championship.
   Only the "Live now" and "Up next" game above the bracket goes.
4. **Which brackets take one page.** Recommended: semifinals and a final, with or without a third-place game. Any further side
   brings the round row.

**Map**
- ✔ `components/public/PublicPlayoffs.tsx`; `TieredBracket.tsx`; `components/bracket/PublicBracket.tsx`;
  `lib/public-playoffs.ts` (`publicBracketRounds`, `publicBracketSections`, which also splits by pool). **Order and name rounds
  there, not in `lib/playoff-bracket.ts`:** the admin's bracket and the PDF share that file.
- Next game: the helper from C4-A over `feedSidesOf`. ⚠ It does not read "Winner **of** SF1", which the tree does. Codes repeat
  across tiers: always scope by division and bracket.
- **Full screen cannot be opened from a door today:** its state is private, a hidden parent hides it, small brackets have no
  close button, it has no Back handling, and each tier has its own. Give it a controlled open and a Back step (`useBackStep`).
- Swiping: no shared part exists. Prefer scroll-snap over touch handlers; vertical scrolling must not change the round, and the
  round row stays usable by keyboard and by a screen reader.
- The page's address holds no division or round. The followed team is not known here and a test forbids it
  (`public-tournament-stage4-guard:137`): question 12 rules it in, app only, reading it as the Schedule does.
- ✔ `nextPlayoffGame` picks by division, not tier, and also words the bracket's door elsewhere: keep it.
- Do not draw both layouts and hide one: render tests count the games.
- **Tests that move:** `public-tournament-stage4-guard`, `public-playoffs-render`, `public-schedule-compact:185`. **New: every
  game in the bracket is reachable from the rounds, for every kind** (single, third place, consolation, double, placement,
  tiers, pools; 3, 4, 8 and 16 teams, as `public-playoffs.test.ts` already builds). **Layout:** `pubt-playoffs-live` and
  `-eight` break on a phone; add tiers and double elimination.
- **Standard:** remove the "scrolls sideways on a phone" exception from `PUBLIC_PAGE_LAYOUT_STANDARD.md` (R1, line 39 and the
  exceptions table); a computer keeps it.

## Session C4-D — the Overviews, Teams, club pages, small text

The largest number of screens. **If it outgrows one session, split it here:** the tournament's pages first (live and finished
Overview, floating score, Teams, dates), then the club's (team page, house league) with the family text.

**Ask before building**
1. **Running and finished house-league seasons** carry Schedule and Standings on their row today. The drawing showed only
   seasons taking sign-ups. Recommended: as ruled, one door, once you have confirmed the season's page leads with both. An
   early-bird offer keeps its line, so that row is taller while the offer runs.
2. **The field on the Overview's "Up next" rows.** The drawn row has none. Recommended: keep the field, because "where" is half
   of what a parent asks; two lines at 361 wide, not three.
3. **How a double-elimination or tiered division "finished".** Recommended: the deciding game and the games that fed it, per
   tier; a third-place game is not listed.
4. **The follow offer goes once someone follows,** and with it the Overview's way to stop following and the "Sign in to keep
   it" note. Recommended: stopping lives on All following and the team's page; the note shows on the tap, then goes.
5. **The floating score** already shrinks to a small pill on the Schedule and team pages (2026-07-16). Recommended: hide it
   wherever its game is on screen; when it returns there, it returns as the pill.

**Map**
- **Live Overview:** `components/public/TournamentOverview.tsx` (✔ "Follow" is first; computers go two-column at 1200),
  `lib/public-overview.ts`, `FollowTournamentLine.tsx`. Help says the line sits "at the top" (`lib/help-content/tournaments.tsx`).
- **Finished Overview:** `TournamentHomeContent.tsx`; every game is loaded, so this is a selector over `publicBracketRounds`.
  The bracket's door is false once finished and needs its own condition. With nothing posted, the standings door goes too.
- **Floating score:** `components/public/MyTeamDock.tsx`; needs `data-game-id` on the Overview, Playoffs and the game page.
  Lists refresh, so watch replaced elements; count a game as on screen only above the bottom bar.
- **Teams:** `PublicTeams.tsx`; ✔ `teamRowLine` (`lib/public-teams.ts`) returns one joined string: split it. The coach's name
  stays under the team's. The arrow comes from the shared club kit: remove it here only, with its padding.
- **Dates:** ✔ the band's text comes from `lib/public-frame.ts`; change it there and in `lib/club-home-data.ts`, which must
  agree with it, never in `formatEventDateRange`, which some thirty other places use.
- **Club team page:** `app/[orgSlug]/teams/[teamSlug]/page.tsx`, `lib/club-team-page.ts`, `RepTeamPublicSchedule.tsx`. ⚠ When the
  schedule is not public there is no schedule at all: do not say "No games coming up". `earlier` also counts tournament entries
  and cancelled games, so "17 games" must count what the word says. A closed place gets no Directions. The next game's
  Directions is worded here only if he extends question 3; otherwise it is the symbol.
- **House league:** ✔ `LeagueSeasonRows.tsx` with `publicSeasonLinks`; also drawn on both club homes. One sheet, no widths.
- **Family text:** under 12px in `app/(consumer)/family/family.module.css` (five) and
  `components/family/PlayerRecapView.module.css` (five). The floor is `data-app-floor`; `one-app-c3a-floor.test.ts` lists the
  family page as not yet done: move it, and give the other family pages the attribute. No layout entry covers `/family`: add one.
- **Tests that move:** `public-schedule-compact:85-87`, `public-tournament-stage2-guard`, `public-overview`, `public-teams`,
  `public-tournament-stage5-guard`, `club-stage4b2a` and its guard, `house-league-public-seasons`, `club-time-zone-stage2c`,
  `public-page-layout-guard`. **Layout:** `pubt-overview-after`, `pubt-teams-free`, `club-team`, `club-house-league`,
  `club-home`; add finished with nothing posted.

**When C4-D's walk passes,** the row moves to the `mobile` list's `finished`, and C6 inherits the calendar, share and
directions pieces for Today's next event (question 17).

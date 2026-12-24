# Club Website · the loose ends — build prompt for a fresh session

> **Written 2026-12-21** from a read of every unticked note in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 ("Findings routed, not acted
> on", lines 3905 on) and four in `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`, checked against the code that day. Eighteen finished or
> stale notes were ticked the same day; what is left is below. **Status lives on the board** (project `club-website`), never here.
> Plan of record: [CLUB_WEBSITE_ENHANCEMENTS_PLAN.md](CLUB_WEBSITE_ENHANCEMENTS_PLAN.md). PM brief: the "In plain words" section below.

## In plain words (the PM brief)

**What this fixes.** A set of small and medium gaps found while building and walking the club website since 24 Nov. None blocks
a sale; several make a public page quietly wrong:

- A public tournament page left open **never says its scores are old**, never notices the tournament was taken down, and a club
  home left open past midnight keeps showing yesterday as "Today".
- A rep team's copy of a tournament game can go **stale** on its public team page.
- The **closed-place strip** (a rainout or closure notice) stays up after the club presses Reopen until the visitor reloads, and
  its small line repeats the day.
- A handful of small wording, button and permission mismatches (listed in Session B and C).

**Why it matters.** Families rely on the public scores and notices; a page that is wrong without saying so costs trust faster than
a page that says "last updated 3:42 p.m."

**Customer impact.** Visitors see an honest freshness line and a page that corrects itself; clubs see closure notices that match
what they just did. No plan, price or gate changes.

**Priority.** Session A first (trust in live scores), then B, then C once the owner has answered its asks. D and E are optional.

**Success.** Every item below is either fixed and walked, or recorded as ruled "leave it" in the plan. The §9 list has no unticked
note that is still true.

## Read first, in this order

1. `AGENTS.md` and `AGENCY_RULES.md` (the Next.js here is not the one you know: read the relevant guide in `node_modules/next/dist/docs/`
   before writing code; `proxy.ts`, never a root `middleware.ts`). One branch, `dev`. **Several sessions share this working copy and
   its git index:** stage explicit paths only, and for a file another session has also edited (the QA ledger and the board are
   the usual ones) stage only your own lines, then commit with no path arguments and check `git show --stat HEAD`. **No commit or
   push without the owner's yes for that specific change.**
2. The plan items by line number (they were not renumbered when ticked): 3912, 3974, 3982, 3987, 3993, 4003, 4006, 4008, 4010, 4043,
   4047, 4049, 4052, 4058, 4061, 4063, 4069, 4071, 4074, 4078 in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`; lines 166 in the follow-ups
   plan. Read the whole item, not this summary.
3. **Every file:line below is a lead from a helper read, not evidence.** The main session opened two (the silent failed check in
   `lib/hooks/usePublicTournamentLive.ts:58-69`, and the anonymous read grant on `games` in migration 310). Re-open each before you
   build on it; if one is already fixed, tick the note and say so.

## Rules that bind this work

- **Product-owner voice, plan first.** Before any code: a plain-language summary of what a visitor, a club admin and a coach will see
  differently, and the role differences. That is a blocking step (AGENCY_RULES).
- **Lean flexible; doubtful calls go to the owner** (ruling 2026-12-07). The seven asks below each carry a recommendation; do not
  build one until it is ruled. Build the items with no ask in front of them.
- **One spelling, one clock.** A time a customer reads is built only with `formatTime()` ("8:00 a.m."). Check the spelling gate
  (`npm run check:spelling`); "rainout" is one word.
- **No dotted lines in cells or lists** (facts get columns). **Phone tap floor 44 px.** Build to the shipped component.
- **Anything new and visible gets drawn or approved first** (the freshness cue in Session A is one). Mockups are Claude Artifacts,
  true size, through `/design` before hand-off.
- **Schema = dictionary, same unit of work** if any migration appears; dictionary and snapshots refreshed. Decide whether a column
  exists from the live schema, never from migration files.
- **Tax and policy:** nothing here changes what is collected. If a fix would (for example a per-club setting that stores something new
  about a person), stop and route it through `/legal` before building.
- **AI sessions read production only as counts and schema**, never rows about a person.

## The asks (owner rulings needed before the item is built)

| # | Ask | Recommendation (flexible default) | Blocks |
|---|-----|-----------------------------------|--------|
| 1 | **Club time zone.** Every club reads Eastern times and an Eastern "today" (`lib/timezone.ts:23`, a constant, no per-club column). Add a per-club setting? | Yes, a club setting defaulting to Eastern, so nothing changes for any club until it chooses. Its own piece of work: it touches every date a family reads. | Session E |
| 2 | **The open games read.** Anyone holding the public database key can read every tournament game, unpublished divisions included (`supabase/migrations/310_the_tournament_tables_leave_the_public_key.sql:61-66` grants anonymous column read on `games`; the app's pages never use it). | Close it: the public pages already read through the server, so restrict the anonymous grant to published divisions (or remove it) after `/db` checks nothing in the live feeds relies on it. | Session E |
| 3 | **Calendar feeds carry no closure mark** (`lib/calendar-feed-response.ts`, `lib/club-calendar.ts`); the screens do. | Yes: a closed place's games say so in the feed too, one plain word, same words as the screens. | Session B |
| 4 | **Who can write tournament news.** The screen opens for `post_announcements` but every write needs `create_tournaments` (`app/api/admin/communications/route.ts:116-117` against the post at `:146`). | Whoever can post announcements can write news; creating a tournament keeps its own permission. | Session C |
| 5 | **Bare addresses on our own hosts.** `/news`, `/results`, `/register`, `/rules`, `/teams`, `/admin` forward permanently to one club's tournament (`next.config.ts:151-157`). | Stop forwarding; send a visitor with no club to the FieldLogicHQ home. Check the redirects' reason in the plan first (line 4074): it may be a deliberate demo shortcut. | Session C |
| 6 | **Tab icon on a club's own web address** shows FieldLogicHQ's icon (`app/layout.tsx:79-82` is the only place icons are declared). Plan §2.3: "a small truth fix, the owner's word to build". | Build it: the club's logo when it has one, else today's icon. | Session C |
| 7 | **The freshness cue's look and words** (Session A). | A quiet line, "Updated 3:42 p.m.", always shown on a live page; after two failed checks in a row it adds "Showing the last scores we received. We keep trying." Drawn first. | Session A |

**Ruled 2026-12-21 (owner): asks 3, 4, 5, 6 and 7, each as recommended** (recorded in the plan's §9 items and, for ask 7,
the design decisions log). Asks 1 and 2 **ruled yes 2026-12-23** (plans: [CLUB_TIME_ZONE_PLAN.md](CLUB_TIME_ZONE_PLAN.md), [TOURNAMENT_GAMES_PRIVATE_READ_PLAN.md](TOURNAMENT_GAMES_PRIVATE_READ_PLAN.md)). Session A apart from the freshness line is committed (`aa62f4433`); the
line and Walk A have their own prompt: [CLUB_WEBSITE_FRESHNESS_LINE_BUILD_PROMPT.md](CLUB_WEBSITE_FRESHNESS_LINE_BUILD_PROMPT.md).
Session A's lead 4 (the Schedule's field) is NOT a defect: the owner's 2026-10-29 compact-Schedule ruling removed it.

## Session A — Public pages tell the truth about freshness (do first)

Plan item 3912 (all four parts), 3987, 4010. Leads:

1. **Scores that are old say so.** `lib/hooks/usePublicTournamentLive.ts:58-69`: a failed or empty check returns silently, so offline,
   a server error or a slow host leaves the last scores up with nothing on screen; checks never back off or stop; no public surface
   shows when it last updated. Add the ask-7 cue to the tournament page and the club home's games part
   (`components/public/ClubGamesPart.tsx`). A failed check still "says nothing" to the rhythm (the code comment, G11), but the page
   now knows how long it has been since a good answer.
2. **A takedown reaches an open page.** The same hook has no handling for an unpublished tournament, so an open schedule keeps its
   games forever (`/legal` called it "a takedown that never takes effect"). When the check says the tournament is gone or unpublished,
   the page falls to the same state a fresh visit would show. Test with an open page and an unpublish.
3. **The club home moves to the next day.** `lib/hooks/useClubGamesCheck.ts:54-58` stops when the day's window closes, so a page left
   open past midnight shows yesterday's "Today"; with a host slower than 15 seconds it never updates at all. Re-read at the day
   boundary (the club's own day: see ask 1; until ruled, Eastern as today).
4. **The tournament schedule shows a field on each game** (`components/public/PublicSchedule.tsx:188` passes `null` though the feed
   carries it), and **the house league schedule opens on a division that has games**
   (`app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx:94` falls back to the first division).
5. **A rep team's copied tournament game stays current** (3987). `lib/rep-tournament-game-mirror.ts:288` syncs only from the coach and
   admin events routes and `lib/my-schedule.ts`; nothing re-syncs it for a public team page. Read the plan item for the intended
   remedy (re-sync on read, or on the tournament's own change), pick the smaller one, and say which.

Walk A: a checkable Artifact, one action per step, 20–50 boxes, on UAT Rep Club; steps for each of the five. Include the offline case
(browser offline switch), an unpublish with the page open, and a page left across a changed clock.

## Session B — The closed-place strip and Closed places (after ask 3)

Plan items 4043, 4047 (ask 3), 4049, 4052, 4058, 4061, 4063, 4069, 4071. Leads:

- `components/public/ClubClosureStrip.tsx:48-58` only times out ends; it never re-reads, so a page left open keeps the strip after a
  Reopen. Re-read on a gentle schedule or on focus, never a new polling loop (see the cost rules in `PAGE_LOAD_COST_PLAN.md`).
- `lib/club-notice.ts:207-208` joins strings that each already carry the full date, so the small line repeats the day for a
  several-day closure pressed earlier.
- "Your site doesn't change" (`lib/place-closure-window.ts:746,852`) can be untrue when the same place was closed earlier. **Trace
  the logic first; the helper did not.** If the claim can be false, make the sentence depend on the fact.
- `app/[orgSlug]/admin/permits/venues/page.tsx:113-116` empties the Closed places box when the re-read fails. Keep what was shown
  and say the re-read failed.
- Coach month view: does the month cell or the touch dots show "Needs a new date"
  (`components/coaches/…/ScheduleCalendarViews.tsx` around 381, 546 and 764-860)? If not, add it as the list and week do.
- One primary-button rule for the two results: the close result uses `btn-outline` (`ClosePlaceWindow.tsx:438-439`), the reopen
  result `btn-lime` (`ReopenParts.tsx:115`) for the same "Give them new dates".
- The "Close a place" door (`components/admin/kit/club/ClubHubKit.tsx:329-332`): **measure it on a phone**; the plan's note said 104 × 26 px.
- `leagueClosureReasons` (`lib/place-closures-server.ts:199`) has no caller but its test: wire it where house league games need it, or delete it
  and its test. Say which.

## Session C — Small access and address fixes (after asks 4, 5, 6)

4074 (ask 5), 4078 (ask 4), tab icon (ask 6). Each is small; each needs its own test and a help check (`/docs`) because they
change what a person can do or see. The permission change in ask 4 is an access change: add it to the access-rule checks
(`npm run check:access-rules` or the repo's equivalent; look in `package.json`) and walk it as a limited admin.

## Session D — Tidy-ups with no visible change (any time; none needs an ask)

- Games window ends on the platform default of 90 minutes, not the tournament's own game length (`lib/public-score-check.ts:78`); confirm
  whether per-game `duration_minutes` is filled before changing it.
- The club home reads tournaments and seasons twice per render (`lib/club-home-data.ts:106` and `lib/club-games-read.ts:144-149`).
- The games check route has no rate limit beyond its 5-second edge hold (`app/api/public/club-games/[orgSlug]/route.ts`).
- House league routes with no draft question (3993): `status/[token]/page.tsx`, `lib/club-form-family-route.ts`, and the `register`,
  `friends`, `withdraw-request` and `email-my-link` routes under `app/api/league/[orgSlug]/[seasonSlug]/` were **not checked**. Check each:
  can a visitor reach a draft season's data by token or form? If not, add a test that pins it.
- Stale records: `lib/club-shortcut.ts:19` still says `/teams` waits for "Stage 4b"; `docs/agents/strategy/PRODUCT_ROADMAP.md:65`
  and `:129` and `docs/agents/brand/BRAND_STRATEGY.md:188` still say the Club plan is not on sale (Facts:
  `PLAN_PRICING_FACTS.md:30-32`; route a wording change through `/strategy`, never write a new price or status line yourself).
  `DATA_DICTIONARY.md`: the "rep scores prod-pending" line (3980) was not found; confirm and tick.

## Session E — Decisions and policy (record, then build only what is ruled)

- Ask 1 (time zone) and ask 2 (the open games read): a small plan each, `/db` on ask 2.
- **Policy wording, through `/legal`:** the Terms carry no sealed-record sentence (the Privacy Policy and Data Terms of 2026-12-21
  do); no sentence names our staff taking a trophy down (`CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md:166`); unclear whether a family can
  withdraw consent scopes other than photos (`family_consents`); whether "Email me" is a commercial message and Track P's use of a
  real club's name were "lawyer's eye" flags never recorded as resolved. `/legal` flags; the owner decides.
- Before the first production seal: re-count production's sealed records (counts only).

## Done means

- Each fixed item: a focused test or a guard that fails without the fix; `npm run verify:changed -- <files>`; `npm run typecheck`
  when a shared module or route contract changed; `npm run check:layout -- --changed` on every screen touched (a stage that changes
  a screen runs it before it commits).
- A walk per session (a checkable Artifact, 20–50 boxes, one action per step, exact logins, "Copy summary" button) and a ledger
  section; **the board line replaced, not appended** (next ≤ 200 characters). Search `list_artifacts` by title before making a new walk.
- Tick each note in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 as it is fixed or ruled "leave it", with the date and the reason.
- Offer `/review` once per session of work and `/simplify` if a new shared helper appeared; `/docs` for any change a person sees.
- Restart the dev server only if you add or delete files or touch a shared module (AGENTS.md has the sequence). Do not run a
  whole-product layout sweep on the dev server.

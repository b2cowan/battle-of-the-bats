# Club Website Enhancements — Stage 8 build prompt (The trophy case)

> Written 2026-12-06, after the Stage 8 drawing was redrawn at Milton's scale and all twenty asks were ruled A (the owner's
> Copy-summary paste, no notes; then "commit the records, then write the build prompt"). Records committed `c34877d99`.
> **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **8A** the record and the club's tab: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md — Session 8A"*
> - **8B** the coaches report, the product's offers, the import and the changed notice, and **8C** the public page and News,
>   the same way.
>
> **⚠ Said out loud: the drawing's build tab (tab 10) said two sessions; this prompt says three.** The drawing's "Session 1" holds
> a new table, five admin windows, a spreadsheet importer, a Coaches Portal step and a notification. That is more than one context
> can build and check well. The split follows the drawing's own seams; nothing ruled changes. The session count was never an ask.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`. Read §6 Stage 8, §7 "Stage 8 (Trophy case) … RULED 2026-12-06", the four Stage 8
> Progress entries of 2026-12-06 (Part 1, the walk and census, is the source of every code citation below), and §9 "From the
> Stage 8 walk". Status lives on the board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE8_DRAWINGS.html`, https://claude.ai/artifact/8MvWsnFjJVVRRbG65VSEZN. Tabs: 2
> the computer page, 3 the phone page, 4 importance, 5 News links, 6 coaches report, 7 the club's tab, 8 adding (one, several,
> import), 9 changes, 10 the build's shape and what each review said, 11 the asks. **The drawing's frames are the look; the
> shipped CSS and the shipped admin kit are the truth.** Where they differ, the shipped code wins; say so.
> **The /legal review is binding for the build:** `docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md`, its "MUSTs for a
> build" and its "Redraw (2026-12-06)" section. The redraw drops the photo MUSTs (4-7, 9's photo parts, 11) and amends MUST 18.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
> before you build on a plan claim.** Part 1 found the drawing prompt wrong four times.

## ⛔ Start conditions (every session)

1. The 20 rulings are in plan §7, ticked ("Stage 8 (Trophy case) … RULED 2026-12-06"). If they are not, stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit your lines through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`. The plan, the board, the dictionary,
   `MANUAL_PROD_STEPS.json` and the cleanup queue are shared files: commit only your hunks, then check `git show --stat HEAD`.
   **No commit without the owner's word.** No Co-Authored-By line.
3. **Dev server:** check whether one is already running and healthy before starting one. Start it only with `npm run dev`, with
   network access. Then check that `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200 and the log
   has no Supabase `EACCES` (AGENTS.md "Local Dev Server"). Restart it once near the hand-off, because these sessions add files
   and a migration.
4. **Product Manager UX summary first** (AGENCY_RULES). Before any code, tell the owner in plain words what a club admin, a coach
   and a visitor see and do differently after THIS session, and give the session's plan. Do not write code until you have.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Every fixture, every probe and every walk runs on dev.
6. **Not in Stage 8, however tempting:**
   - **A trophy photo of its own (T11).** The picture lives on the linked News post.
   - **A ranking of teams by medals (T7).**
   - **A star or club-defined level (T3).** The six levels are fixed.
   - **The trophy following a result by itself (T14).**
   - **The two §9 defects (T19).** They go to `/plan`, outside this stage.
   - **Widening our staff's 10-day take-down step (T17).** It is a policy change and needs `/legal`'s wording first; see
     "Follow-through" below.
   - **A plan gate or an upgrade prompt (T18).**
   - **A player, MVP, captain or roster field anywhere.**
   - **"Automatic" in any customer word** (/strategy).
   - **The rep-team rename's history (§9 item 4).** Every trophy keeps the name it was saved with, so the case does not need it.

## What the owner ruled (plan §7, 2026-12-06; build exactly this)

All twenty asks were A. In plain terms:

- **T1 where:** its own public page, **Trophy case**, with one row on About as its door. The page's address is
  `/{club}/trophy-case` (one spelling, T20; `/marketing` may confirm the address in 8C, but it is not re-opened as a question).
- **T2 importance:** every trophy has **a finish × an event level**. The club picks the event's level. Both are fixed choices.
- **T3 levels, six, fixed, in this order:** National, Regional, Provincial, League, Tournament, House league. A club cannot add its own.
- **T4 finishes:** Champions, Second, Third, or another finish in the club's words ("Semi-finalist", "Consolation champions").
- **T5 headline band:** Champions at Provincial and up, newest six, then "All N headline titles".
- **T6 the list opens on this season,** grouped by event level, with Tournament folded after twelve. It has a season picker and
  "Every season".
- **T7 club-level pictures only:** the medal count for the season and "all time" (labelled honestly; see the build rules), and
  titles per season by level. A team's own count shows only inside "By team". There is no team ranking.
- **T8 coaches report:** after an outside tournament ends, the Coaches Portal asks "How did you finish?". The club approves the
  answer before it shows anywhere public.
- **T9 reminders:** one reminder to the coach two days after. The club sees "Waiting on coaches" and can press "Remind the
  coaches".
- **T10 News both ways:**
  - A trophy links to its News post, and the post links back.
  - "Also post it in News" starts a **draft** in a fixed sentence that the club edits.
  - A News post can be added to the trophy case.
- **T11:** no photo on the trophy.
- **T12 the product's own results** are offered in "To approve" beside the coaches' reports, and shown only once added, as a
  saved copy. These are a champion at our own tournament won by a linked own team, and a house league first place.
- **T13 "Add several":** the event once, then each team and its finish.
- **T14 a changed result never moves the site.** The club sees "The standings changed" with Update, Keep and Remove.
- **T15 Import past years:** paste from a spreadsheet, check how we read it, then import.
- **T16 a player's name in the club's words is asked once** in each window and never refused. An import asks once and lists
  each flagged row.
- **T17** widen our staff's 10-day step to cover a child's name in a club's own words. This is a follow-through, not built here.
- **T18** no new gate. **T19** both defects go to `/plan`. **T20** "Trophy case" everywhere; the About row counts titles
  ("214 titles since 2017").

## Findings that are build rules (not asks)

From the Part 1 census and the reviews. Each is checked against the code in the session that builds it.

1. **A trophy is a saved copy, never worked out on a visit.** Every row stores the team name, the age group and the level *as
   they were that year*. A product result is copied when the club approves it, and what it read is kept (`fact_seen`) so the
   club's screen can tell later that it changed. A rep team's rename overwrites `rep_teams.name` on every past season. That is
   exactly why the copy is needed.
2. **"Ours" comes only from the rep-team link** (`lib/club-own-tournament-team.ts:27-31`). A hosted tournament champion is
   offered only when it is the host club's own linked team. Production has 0 links today, so the offer will rarely fire. That is
   expected; do not widen it. Never offer a visiting team to the host club (legal MUST 16). Offer only for a published division
   that is not held back.
3. **The tournament champion is derived on every read** (`lib/champions.ts:87-128`). `champions_crowned_at` is a notification
   guard, not a record. The sealed archive's `winner_team_name` is wrong for this (§9). Offer from `deriveChampions` /
   `deriveTierChampions` on the top tier's decided final. A tied final crowns no one.
4. **House league first place comes from `rankStandings`** (`lib/league-standings.ts:106-181`). It is offered once the season is
   `completed`. A tie gives co-first ("T-1"): offer each tied team, and the club decides. `show_standings` off means no offer.
   A reopened season can change it, which is T14's notice.
5. **An outside tournament (`external_tournament`) has no finish field.** The coach's answer is the only source.
6. **The name check exists:** `nameCheck` in `lib/club-news-desk.ts:237`. Reuse it; do not write a second engine. Who confirmed
   and when follows the mig 588 pattern (`news_posts.names_player_confirmed_by/_at`). Never store the player's name.
7. **The public read goes through the server**, behind the same check as every club page (`lib/public-club-page.ts`,
   `lib/public-club-access.ts`). The table has RLS on and grants to `service_role` only. No anon read.
8. **The About page has no side column at 1280.** The door is one row in its single column (Part 2 found this).
9. **Legal MUSTs that apply throughout** (numbers from the review):
   - 1 and 16: warn and confirm, never refuse.
   - 2 and 12: our logic never writes or offers a name, and no row exists without an admin's confirm.
   - 3: the hint says "we can only check names on your current rosters". Nothing says the check is a guarantee.
   - 10: page title and description are fixed words.
   - 13: no "added by", no typed time and no editor's name in public, a tally, a draft or an export.
   - 14: a delete is gone from the page at once, with no long-lived cache.
   - 15: a sponsor's name in a team name is never matched, linked or counted.
   - 17: the page shows the club's public contact.
   - Amended 18: the coach's question and its one reminder are the only notifications. Nothing is sent when a row is added,
     approved or removed.
   - **"All time" means "since {earliest year in the case}"**, never a claim the club did not make. An unapproved offer is in
     no count.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The plan's Stage 8 Progress entries and the /legal review (both above).
- The News desk, the closest shipped pattern for every window here: `lib/club-news-desk.ts` (save, the name check, post, take
  down, put back), `lib/club-news-server.ts` (the public read), `app/[orgSlug]/admin/public-site/news/page.tsx` and its
  components, and migrations 585 and 588. **The trophy tab follows the News tab's kit, button order and refusal shape; do not
  invent a second admin pattern.**
- The Public site page's tabs: `app/[orgSlug]/admin/public-site/` (layout, News, Photos).
- The About page: `app/[orgSlug]/about/page.tsx`.
- The coach side: the outside tournament's own page in the Coaches Portal (find where an `external_tournament` event is opened;
  `components/coaches/ScheduleEventSheet.tsx` and the team schedule are where to start), and how the coach's bell is written
  (`lib/family-availability-coach-bell.ts`, `lib/coach-names-notify.ts`, `notifications` in `lib/db.ts:3656`).
- `docs/agents/db/DATA_DICTIONARY.md` § `news_posts`, the entry to model the new one on.

---

## Session 8A — the record and the club's tab (T2–T4, T13, T16, T20; drawing tabs 4, 7, 8)

**Goal.** A club admin can keep a trophy case by hand: add one, add several from one weekend, edit, hide and remove. The record
exists and nothing is public yet. The page and the About row are 8C.

**Build.**
1. **Run `/db` on the shape before writing the migration**, starting from its 2026-12-06 recommendation. Check the next free
   number first (609 when this prompt was written; `ls supabase/migrations`).
   - **One table, `club_trophies`.** Columns:
     - `org_id`, `year` (the season's year as the club names it).
     - `team_name`, `age_group`, `team_level`, all **as saved**.
     - `rep_team_id` / `league_team_id`: reference only, SET NULL, never read for the name.
     - `event_name`, `event_level` (the six, a CHECK), `where_text`.
     - `finish` (`champions` / `second` / `third` / `other`) plus `finish_text` (required only with `other`).
     - `news_post_id` (SET NULL).
     - `source`: `typed`, `coach_report`, `our_tournament`, `house_league` or `import`. Add the source ids and `fact_seen` jsonb
       now, even though 8B fills them, so 8B needs no second migration on this table.
     - `state`: `on_site` or `hidden`, with a reason.
     - `created_by`/`_at`, `confirmed_by`/`_at`, `edited_by`/`_at`.
     - `names_player_confirmed_by`/`_at`.
   - **Where a coach's answer lives** (a separate `club_trophy_reports` table, or a state on the same table) is **8B's question.**
     Ask `/db` now so the migration is designed once, but build only what 8A needs. Legal says an offer is not a row: it is in no
     count and no public read. Two tables make that hard to get wrong. The SHOULD to delete a declined or untouched offer after
     12 months is for `/plan`.
   - **Before code:** RLS on, `service_role` grants only, dictionary entry, `npm run refresh:snapshots`, and a
     `MANUAL_PROD_STEPS.json` entry. **Production gets the migration before the code.**
2. **The Trophy case tab** on the Public site page, beside News and Photos, in the shipped admin kit. Owner and club admin only,
   the same roles as News. Not in this session: "To approve" and "Waiting on coaches" are 8B (draw their empty places, or leave
   them out until 8B; say which).
   - **The list** with the same filters the public page will have: season, level, finish, team. Rows are two lines, the second
     at 12 px (/design).
   - **Add a trophy:**
     - Pick a team from the club's teams, which copies the name, age group and level as text only (legal §1), or type a team.
     - Year, event, event level, finish, where.
     - The player-name hint, and on save the `nameCheck` ask once ("Save anyway" confirms). A draft never asks.
   - **Add several (T13):** the event, its level, its year and where once; then a row per team with its finish. One save, one
     name ask covering every flagged row.
   - **Edit, Hide (with a reason), Put back, Remove.** Removal sits at the foot of the window and is confirmed. On a phone the
     window is full screen; Cancel comes before the olive primary.
3. **The words:** every visible string through `/marketing`'s Stage 8 wording, run by `npm run check:spelling`. "Trophy case",
   never "Championships". Never "automatic". Times through `formatTime()`.

**Guards (tests).**
- No column or input named player, MVP, captain or roster (a schema and source scan).
- A typed name matching a rostered player is asked once and never refused. A draft is not asked.
- A row keeps its saved team name after the rep team is renamed.
- The `finish_text` and `event_level` CHECKs hold.
- Only owner and club admin can write.
- No public route reads the table yet (8C adds it to the route lists).

**Close.**
- `/simplify` (new pattern), then `/review`.
- `/design` at 390 and 1280 against tabs 7 and 8.
- `npm run check:layout -- --changed` on the new tab.
- `/legal` (the MUSTs above; report only).
- The walk, handed to the owner and not marked passed. Fixture logins use `UATPassword2026!` and the walk names each login exactly.
- Records: plan Progress, the board line (replace, do not add), and the Owner QA Ledger entry.

---

## The day it was won (owner 2026-12-07, after 8A; mig 611)

The owner asked for it after trying 8A's windows ("yes, build both now"). Built: the year is **typed** (1900 to next year; it was
a long list), and a trophy takes an **optional date** (club_trophies.won_on): the day it was won, a tournament's last day; not
after today; within a calendar year either side of the year, which stays the season. The club's list shows the date where the year
stood. Its order is unchanged. What the next sessions carry:

- **8B:** an approved offer or coach report opens the Add window with the date **already filled** from the source event's last
  day (the club can clear it). The import takes a date column if the paste has one; a row without one is not an error.
- **8C:** **"By team" shows each season in the order it happened** (earliest first; undated trophies after the dated ones, with no
  month made up). **"By season" keeps T6's order** (level, then finish): a date never reorders it.

---

## Session 8B — coaches report, the product's offers, the import, the changed notice (T8, T9, T12, T14–T16; tabs 6, 7, 8, 9)

**Goal.** The case fills itself from the people who know, and the club only says yes. Nothing reaches the site without that yes.

**⚖ No Edit button on a trophy row (owner 2026-12-07; overrules the drawing's tabs 7 and 9).** The whole row opens the trophy and
ends in a chevron, as the club's other tables do (built on 8A's list the same day). The changed notice (item 5) draws no Edit
beside it: its Update, Keep and Remove stay, as decisions, and pressing one must not also open the row. "To approve" (item 3)
is not covered by this ruling: an offer's own choices stay as drawn.

**What 8A leaves for this session (added 2026-12-07, after the walk §634 passed 50 of 50).**
- **A coach's answer is not a `club_trophies` row** (settled in mig 609's header: an offer is in no count and no public read), so
  8B keeps it **in its own table**. That table, plus wherever a dismissal and the one reminder's stamp are remembered, is a **new
  migration**: run `/db` on the shape first and check the next free number (612 when this was added). Same close as 8A's: RLS on,
  `service_role` only, dictionary, snapshots, `MANUAL_PROD_STEPS.json`. Production gets 609, 611 and this one before the code.
- `club_trophies` already holds the 8B sources, their source ids, `fact_seen` and one-per-fact unique indexes. **`fact_seen` keeps
  only team, division and year** (8A's /legal read).
- **The walk's four calls, all keep as built:** an admin with rep teams switched off still sees a rep player's name in the name
  question (so the approve window and the import's ask do too); two admins on one trophy, the last save wins; the Event level
  hint stays; **on a phone the tab keeps its three pills and search**, so don't build a Filters button from the drawing.

**Build.**
1. **The coach's question (T8).**
   - Where it shows: on the outside tournament's shipped page in the Coaches Portal, above its games, once its end date has passed.
   - **Who is asked:** only a team linked to a club (a standalone team has none), and only current staff of that team.
   - **The question:**
     - "How did you finish?" with Champions, Second, Third, Another finish (typed, with the player-name hint), and
       "Skip / nothing to report".
     - Under it, legal's fixed line: "Sent to {Club} for approval; nothing shows publicly until the club says yes."
   - The coach can change the answer until the club approves it. The sender's name is admin-side only.
   - **The coach's level and age group come from the team; the event level is the club's to pick at approval.** Check this
     against the drawing's tab 6 before building, and say so if the drawing has the coach pick it.
2. **The one reminder (T9).** One in-product notification two days after the end date, with fixed words (team, event, "tell us
   how you finished"). Never repeated. It stops at once on an answer or a skip. Email or push goes only through the coach's own
   notification card, which is off by default.
   - **⚠ Do not add a scheduled job without asking.** Something that "runs by itself" is shared automation (AGENCY_RULES). The
     preferred shape needs none: the reminder is raised on read, when the coach's portal or bell loads, stamped once
     (`reminded_at`), the way the coach's bell already folds lines. If that cannot meet "two days after" honestly, STOP and ask
     the owner.
   - **"Remind the coaches"** on the club's side reaches only current staff of the teams with no answer. It never names the late
     coach to other coaches.
3. **"To approve" (T8, T12)** at the top of the Trophy case tab. Each item can be approved (which opens the Add window filled in,
   where the club picks the event level and the name check runs again as the club's confirm), edited then approved, or
   dismissed. Three kinds of item:
   - the coaches' reports;
   - our own tournament's champions won by a linked own team (finding 2);
   - house league first places of a completed season (finding 4).
   - The product's offers are worked out on read and stored only when approved, with `fact_seen`.
   - A dismissal is remembered so the item is not offered again.
4. **"Waiting on coaches" (T9):** outside tournaments that have ended with no answer, by team, with "Remind the coaches".
5. **The changed notice (T14, tab 9).** When a trophy's `fact_seen` no longer matches its source, the club's row shows "The
   standings changed" (or the tournament's equivalent from `/marketing`) with **Update**, **Keep** and **Remove**. Two examples:
   a house league season reopened and its first place moved; a tournament final reverted. Nothing on the public page changes
   until the club presses one. Typed, imported and coach-reported rows never get this notice.
6. **Import past years (T15, T16).**
   - Paste from a spreadsheet → the preview shows how each column was read and which rows are in error (the drawing's 40 rows
     with two errors) → "Import N placings".
   - Plain text only. No HTML. No formula is run. No "players" column is read.
   - **The pasted text is not kept** beyond the preview; only confirmed rows are stored.
   - **One name ask per import, listing each flagged row with its matched text.** Never a blanket "I confirm all".
   - Who confirmed and when, per row. No row is created without the previewed confirm.

**Guards (tests).**
- A standalone team is never asked. A coach of another team is never asked.
- An offer or report is in no count and no public read.
- Exactly one reminder, and none after an answer or a skip.
- The reminder's words carry no link to a plan or a price.
- The product offers no visiting team and no held-back division.
- A tied final crowns no one. A house league tie offers both teams.
- A changed source never alters a saved row by itself.
- The importer stores no pasted text and creates nothing without the confirm.
- The import's name ask lists each flagged row.

**Close.**
- `/review`.
- `/design` (tabs 6 to 9, including the Coaches Portal's warm look).
- `check:layout --changed`.
- `/legal` (the redraw's MUSTs, item by item).
- `/docs`: the Coaches Portal's event help gains "How did you finish?".
- The walk: a coach reports, the club approves; an import of 40 with two errors; a house league season reopened shows the notice.
- Records as in 8A.

---

## Session 8C — the public page, the About row, News both ways (T1, T5–T7, T10, T20; tabs 2, 3, 4, 5)

**Goal.** A visitor sees a club's best titles first and can find any team's year in two taps. A trophy and its story link to
each other.

**⚖ Split by the owner (2026-12-07), and the two "settle before code" answers ruled.** **8C-1** = the public page, the About row,
the held-back words, the Event level hint and the tab's help article; built on dev 2026-12-07, walk §641 passed 31 of 31 on
2026-12-08 (Owner QA Ledger). Its call 1, built the same day: the page has no email line of its
own, and its guard holds that (the club footer is the route to the club).
**8C-2** = News both ways (build item 3), the 12-month clean-up of coach answers (the skipped ones too, ruled at §637 call 3 and
again 2026-12-07; "Put it back" starts a fresh 12 months, settled with `/db`), and the Stage 8 close; its own session, after §641.
Rulings 2026-12-07, all as recommended:
- **By team** groups on the saved team name inside its saved age group: a renamed team reads as two. Only teams with a trophy are
  listed, A to Z, never by a count; inside a team, earliest season first (dated before undated). "By team" opens on every season
  (review fix; on the §641 walk as call 2).
- **About's door:** a case with at least one trophy on the site keeps About open (the home's "About us" row) but never the
  footer's "Contacts and documents", whose words name About's lists. About's row with no title yet counts placings ("12
  placings since 2019"), never "0 titles".
- **The link word** for 8C-2's trophy-to-story link is **"Story"**, as drawn.
- **The filters** are the drawn ones: season, event level, age chips and search. No finish filter.
- **MUST 17** is met by the club footer on every club page (the address with Copy; "Contacts and documents" when About lists who
  to contact). `/legal` 2026-12-07: no new policy version is needed for production; the next version names "results and
  championships" beside standings in Privacy and the Data Terms.

**What 8A and 8B leave for this session (added 2026-12-07, after walk §637 passed 50 of 50).** Last trophy commit: `9224aa72c`.

*Owed to the public page, because it now exists:*
- **Words that were held back.** `lib/club-trophies-words.ts`: restore the drawn empty state ("…and it shows on your site"), turn
  the name question's "will be on your public site" into "is on", and use "site" where the drawing does and the page is meant
  (the comments there mark each). **The coach's fixed line under "How did you finish?" does not change without `/legal`**
  (`lib/trophy-report-words.ts`).
- **The Event level hint must be true** (8A walk call 3): the level now decides the headline band.
- **The tab's help article** is still owed; the "?" points at the site editor's guide (`lib/admin-page-help.ts`).

*Traps in the code:*
- **`tests/unit/club-trophies-guard.test.ts` says nothing public reads the case.** Change it deliberately: name the public reader
  and what it may select. Do not just loosen the list.
- **The public read is its own, narrow one.** Never the desk's (`lib/club-trophies-desk.ts`) and never
  `lib/club-trophy-placings.ts`, which returns hidden rows for the coach's card. Select no `hidden_reason`, no staff column, no
  source id and no `fact_seen`; add the guard. Show only `state = 'on_site'`.
- **A thousand rows needs paging:** one read returns at most 1,000. `trophyRows` in the desk shows the loop.

*State of the club's tab now (built after the 8B walk, so the drawing does not show it):*
- Two views, **In the trophy case** and **Skipped** (Put it back); the shared toolbar line; Import past years and Add several in
  Tools. A removed coach-answer or product trophy waits in Skipped; typed and imported ones are gone for good.
- Ruled keep as built (§637): no count on the Trophy case tab; an archived team's tournament win is not offered; a repeated
  import adds twice.

*Settle before code, and say which way (not ruled):*
- **What "By team" groups on.** Every row keeps the team's name as saved that year, and a rep team's age group and name can
  change between seasons. Check the drawing's tabs 2 to 4, then say whether one team's years are held together or split.

*Shared work and the dev server:*
- Prod order for the trophy case: **609 → 611 → 612 → 614**, then the code. Next free migration number was 615.
- Another session may have files staged in the shared index: check `git diff --staged` before any commit, and never reset it.
- A new export in a `lib/` file can 500 on the running dev server ("is not a function") until it is restarted.
- Fixture: **Kestrel Bay** (`president@` and `rep.coach@kestrel-bay.example.test`), reset with `.probe/trophy-8b/seed.sql` and
  then `.probe/trophy-8c/seed.sql` (1,090 placings, a renamed U13 team, three hidden rows), in that order (8C-1).
  Walk C3 and C6 words from §637 are stale: the coach's closed card now reads the club's finish (`6d4ef5d79`), not re-walked, so
  carry that check into 8C's walk.

**Build.**
1. **`/{club}/trophy-case`.**
   - Behind the public club page check, on the same rules as the club site (finding 7). Add the route to every public-route list
     the earlier stages' guards keep.
   - **Fixed title and description** (MUST 10), with no row's text in either. The share image is the club's own, never a
     post's photo.
   - **The headline band (T5):** Champions at Provincial and up, newest six, then "All N headline titles".
   - **The count and the strip (T7):**
     - The medal count for this season and since the earliest year.
     - Titles per season by level, at club level only.
     - A team's own count only inside "By team".
   - **The list (T6):**
     - It opens on this season, banded by level in T3's order, with Tournament folded after twelve.
     - A season picker and "Every season".
     - Filters by level, finish and team, plus "By season" and "By team".
     - Filters work at 85 rows a season and at a thousand.
   - **The club's public contact** (MUST 17).
   - Hidden rows and unapproved offers never show.
   - A removed row is gone at once (MUST 14; check the page's caching).
2. **The About row (T1, T20).** One row in About's single column: "Trophy case · 214 titles since 2017", linking to the page.
   **An empty case shows nothing on About.**
3. **News both ways (T10).**
   - A trophy row's "Read the story" shows **only while its post is published right now**, checked live. The link uses fixed
     words, never the post's title, excerpt or photo.
   - The post shows a fixed link back to the trophy case.
   - **"Also post it in News"** on the trophy's save starts a News **draft**. The draft is built from the fixed fields only (team,
     age group, level, finish, year). A typed finish or event is added only after it has passed the name check. The wording
     follows the finish ("finished second", "won … in {year}"). The draft is never published by itself, and the News publish-time
     check runs when the club posts.
   - **"Add to the trophy case"** on a News post opens the Add window with the team and year filled where the post knows them.
   - The trophy page never shows or fetches the post's photo.
4. **Clear old coach answers (ruled 2026-12-07: walk §637 call 3, then "yes clear skipped answers too"; /legal's SHOULD,
   "declined or never-actioned").** A coach's answer, with who sent it, is deleted 12 months after:
   - **it was sent,** when the club never acts on it;
   - **it was skipped,** when the club skipped it, a removed coach trophy included (it then leaves the Skipped view).
   A trophy still in the case keeps its answer. A skipped tournament or house league result is not a person's answer: it stays.
   **⚠ Put it back clears the skip date**, so an old answer put back would otherwise be cleared the next night: it must get a
   fresh 12 months. Nothing records that date today; settle it with `/db`.
   It needs a scheduled clean-up: the ruling covers the behavior, and the job
   itself (anything that runs by itself or against production) needs the owner's go **in this session**, in its own commit.
   - **Build it last**, so a "not yet" on the job holds nothing else back. Follow how the photo clear-out is scheduled.
   - **Run `/db` first: empty the answer, don't delete the row.** The same row holds the one reminder's stamp and how the club
     closed it, so deleting it would ask the coach again.

**Guards (tests).**
- The product writes no player's name: the fixed sentences use only team, age, level and event.
- The page ranks no team against another: no sort by count across teams.
- An empty case shows nothing on About.
- "All time" is never printed without its "since" year.
- "Read the story" disappears for a draft, hidden or deleted post.
- The title and description are fixed.
- No photo from a post on the page, its share image or its structured data.
- The public route is behind the club page check and in the route lists.

**Close.**
- `/simplify`, then `/review`.
- `/design` at 390 and 1280 against tabs 2 to 5; it searches `memory/design_decisions.md` for earlier public-list rulings.
- `check:layout --changed`.
- `/legal`.
- `/docs`: the club admin's Public site article gains "Trophy case".
- The walk: it shows in the right band; the filters narrow it; "Add several" adds three teams and all three show; a trophy starts
  a News draft and the post links back; an empty club shows no About row.
- **The close of Stage 8** (tick §6, move the board to Stage 9, add the ledger entry) only on the owner's word.

## Follow-through owed outside these sessions (from the rulings)

- **T17:** `/legal` writes the policy wording that widens our staff's 10-day take-down step to a child's name in a club's own
  words, for News and trophies together, in one dated version. That is a policy change, with its own owner go. It is not part of
  8A to 8C, and none of them may promise it in a help article before it ships.
- **T18:** `/strategy` logs "the trophy case is part of the club website as sold; no new gate; never an upgrade lever".
- **T19:** the §9 Stage 8 items go to `/plan`.

## Done means

- **8A:** the table is on dev with the dictionary and snapshots current. A club admin adds one trophy, several and an edit. The
  name ask works and never refuses. The guards are green and the walk is handed over.
- **8B:**
  - A coach is asked once and reminded once. The club approves reports and the product's offers.
  - An import of 40 rows with two errors imports 38 with one name ask.
  - A changed source shows the notice and moves nothing.
  - The walk is handed over.
- **8C:**
  - The page leads with the headline titles and filters at a thousand rows.
  - About shows the row only when the case has one.
  - News links both ways and the draft is fixed words.
  - The walk is handed over.
- **Nothing in Stage 8:**
  - gates anything;
  - writes a player's name;
  - shows a photo of its own;
  - ranks teams;
  - shows anything public that the club has not approved.

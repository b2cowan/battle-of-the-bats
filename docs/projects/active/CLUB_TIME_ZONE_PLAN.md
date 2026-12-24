# Club time zone — a setting per club, Eastern until a club chooses

**Ruled 2026-12-23 (owner): yes, as recommended** (Club website loose ends, ask 1). Built on nothing yet: this is the plan.
Brief: [CLUB_TIME_ZONE_PM_BRIEF.md](CLUB_TIME_ZONE_PM_BRIEF.md). Origin: [CLUB_WEBSITE_LOOSE_ENDS_BUILD_PROMPT.md](CLUB_WEBSITE_LOOSE_ENDS_BUILD_PROMPT.md) ask 1.

## What is true today (census 2026-12-23, helper read of the code; spot-checked)

- One constant, `ORG_TIME_ZONE = 'America/Toronto'` (`lib/timezone.ts:23`). Its own header says "promote it to a per-org
  column and thread it through" when a non-Ontario club arrives.
- Most zone helpers already take an optional trailing `timeZone` that defaults to the constant (`zonedWallClockToUtc`,
  `utcToZonedInputs`, `wallClockStringToUtc`, `formatInOrgZone`, `tournamentToday`, `tournamentNow`, `timesInZoneSentence`…).
  **Seven helpers take no zone and silently use Toronto:** `orgDayKey`, `orgWeekKey`, `orgMonthKey`,
  `formatOrgShortWeekdayDay`, `formatOrgDayMonth`, `formatStoredDate` (via `orgDayKey`) and `formatRecordDay` (its `today`
  default). These are the real work: `formatStoredDate` has ~247 call sites, `orgDayKey` ~167, `tournamentToday` ~370.
- Spread: club admin ~53 files, admin API ~74, coaches portal ~34 + API ~39, public club pages ~17, consumer Today and its
  routes, calendar feeds, ~20 email/reminder libraries run by 16 cron routes, PDFs and posters.
- **266 client components import the helpers.** A client component has no club in scope; the zone must reach it (see Design 3).
- No zone-like column exists anywhere. Settings live on `organizations` (the tenant row); the settings screen is
  `components/admin/kit/club/SettingsKit`.

### How times are stored decides what "change the zone" means

| Kind | Columns | Changing the zone does |
|---|---|---|
| **Wall clock** (date + time, no zone) | tournament `games`, `club_events`, event sessions, `org_time_blocks`, `game_change_notices.was_time` | Nothing is rewritten; the same "6:00 p.m." is now read in the new zone. |
| **True instants** (timestamptz) | `league_games`, `league_practices`, `rep_team_events`, `club_schedule_slots` | The same instant reads as a different clock time unless rewritten. |
| **Date only** | tournament dates, due dates, received dates | Nothing. Only "today" and "overdue" move. |
| **Day derived at read time** | `paid_at`-type stamps, noon-UTC "day chosen" values | A stamp near midnight can fall on a different day. See Risk 1. |

**Stage 0 done 2026-12-23. Stage 1 built 2026-12-23** (migration 674 on dev; nothing visible; no walk owed): the column, the seven-zone list and `orgTimeZone()`, a zone argument on the seven helpers that had none (default Toronto, so no caller changes), the provider mounted once in the club layout (one place covers public, tournament, admin, coaches and volunteer screens), the club mapper, the guard tests (41), and `npm run check:time-zone` in `verify:changed`. **Two choices differ from the plan's first words:** (1) the check holds only the files a stage LISTS as converted (`scripts/.org-time-zone-converted.json`, empty now) rather than carrying a repo-wide baseline: listing a file is the ratchet, and a baseline of ~1,200 existing calls would only block other sessions; `--report` counts the rest per area. (2) It is wired into `verify:changed` and `package.json`, **not** into `.githooks/pre-commit`, which is watched automation and changes only on the owner's ask.

**Stage 1 reviewed 2026-12-23 (/review, high-risk, three lenses): no Critical or High on the product code.** One High in the new check (it could be blinded by a quote inside a regex or page text, hiding real calls; 29 repo files affected) is fixed: the finder now reads each file with the TypeScript parser, and also catches aliased and namespace imports, optional and non-null calls, a helper passed along by reference, and a zone that is a literal, `null` or the default. `formatRecordDay`'s "today" now follows the zone passed. Recorded for Stage 6: (1) a later zone change can sit in service-worker-cached anonymous club pages until they revalidate; (2) `mapOrg` reads the column from `select('*')`, so a future named-column read of the club would silently read Eastern (add a test then); (3) the tz-data version test fails on any runtime older than 2026a, which is intended. Whole-repo count with the corrected finder: 1,920 zone-less calls.

## Stage 2 split (inventory 2026-12-23, ~130 files)

Stage 2 is too large for one change. Five sub-stages, each independently shippable (a helper that gains a zone keeps its Toronto default for callers not yet converted), each listing the files it converts in `scripts/.org-time-zone-converted.json` in the same change:

| Sub-stage | What | Size |
|---|---|---|
| **2A ✅ built on dev 2026-12-23 (26 files)** | Club home, news, teams, trophy case, tournaments list and the directory; their libraries (`club-shortcut`, `club-home-data`, `club-site-home`, `club-public-teams`, `club-events`, `org-section-availability`, `club-games-*`, `club-news-*`, `club-photo-words`, `preview-ended`) and `ClubGamesPart`, `PublicPostList`, `useClubGamesCheck` | ~30 files, ~55 calls |
| **2B ✅ built on dev 2026-12-23 (36 files)** | Public tournament pages: the layout and share image, `game-status` (the key shared file: 6 tournament, 5 club and 13 other callers), the `public-*` libraries, `tournament-phase`, `registration-state`, `playoff-picture`, the Public* components and the two live hooks | ~20 files, ~30 calls |
| **2C ✅ public half built on dev 2026-12-24 (22 files; 90 in the check)** | The public house league pages (index, season page, sign-up page and route, schedule, standings, status page) and the public tryouts pages with their title; `house-league-season`, `league-registration-state`, `league-early-bird`, `league-game-changes-server`, `league-season-calendar`, `club-tryouts`, `tryout-season`, `calendar-recipe`, `league-signup-status`, `LeagueSeasonRows`, `TryoutDays`, `TryoutLandingView` | ~22 files, ~60 calls |
| **2C-2 ✅ built and reviewed on dev 2026-12-24 (11 files; 101 in the check)** | The signed-in coach league page (`team/[teamId]/page.tsx`, `CoachSchedule`, `CoachScores`, `house-league-coach`, `league-coach-scores`, `league-practice-tell`, `league-practice-time`, the last two shared with admin), `club-photo-answers` (with the status page's photo answers), `tryout-contact-rules`, the photo From picker whole (`PhotoFrom`'s line with `photoFromOptions` and `resolveFrom` in `club-photos-coach`, so its grouping, cut-off and filed day move with its words), `winPictureFacts`'s zone from the news desk; `opening-email-server` moves to Stage 3 (it is an email and its cron) | ~10 files, ~35 calls |
| **2D** | Events, camps, sponsor and pay pages (`club-camp-*`, `club-event-*`, `online-payment-*`, `club-sponsor-*`, `YourEventSignup`, `PayBlock`, `SponsorDealContent`, `TeamPayContent`); the money-word files shared with Stage 3 emails may split off as 2D2 | ~32 files, ~127 calls |
| **2E** | Calendar feeds, PDFs and share images: the coach and league feeds, `club-calendar`, `club-schedule-document`, `permit-use-workbook`, `export/*`, the rules PDF, the three share images with calls, `club-share`, and the defaults that hide a zone (`club-notice` ×3, `team-feed-words` ×2) | ~11 files, ~34 calls |

**Carried from the 2A review (2026-12-23), to land in the sub-stage named:** 2B: `gameStartMs` / `publicGameState` / `tournamentDaySpans` read a tournament game's wall clock as Toronto (`lib/club-games-read.ts` passes the club's day but not its zone); `getRegistrationState` and `tournamentFinished` callers; `PublicPostList` gets its zone from `TournamentOverview`. 2C: `startOfClubDay` / `lastClubTryoutDay` and the public Tryouts page's own day; `leagueCheckWindow` callers (`league/[seasonSlug]/schedule/page.tsx`, `league-game-changes-server.ts`); `wallFor` / `clubWallClock` in `house-league-season.ts`. Admin stage: the staff News desk (`club-news-desk.ts`, `ddmm`, `winPictureFacts`, `readNewsSettings`). **Rule for every sub-stage:** a registered file's own optional `timeZone?` parameters are invisible to the check, so list them in the sub-stage and grep their callers.

**/review of 2B (2026-12-24, high-risk, three lenses: wrong or defaulted zone, hydration and callers, test honesty): one High and two Medium, all fixed.** (1) High: `lib/server-organizations.ts` `mapOrganization` copies fields by hand and never copied `time_zone`, so `getClubBySlug` (the club layout's `OrgTimeZoneProvider`, the share images and the game page's `clubZone`) read every club as Eastern: a non-Eastern club's client parts and two server props would have read Toronto while the rest of the page read the club's zone (a hydration split). Fixed there, and in the same hand copy in `lib/api-auth.ts` (`AuthOrgRow`, every admin route's org; latent, nothing reads it yet). This was Stage 1's gap, not 2B's, found because 2B was the first to depend on it. (2) Medium: `usePublicTournamentLive` now paced by the page's zone while `CoachLiveSchedule`'s "Playing now" stayed on Toronto; and the page's zone is the COACH's club, while a coach's tournament is often another club's. The hook takes an explicit host `timeZone`; `CoachTournamentRecord` reads the host club's `time_zone` (a named column: it joins the migration-674-first rule below) and passes it to the live list and its own "Playing now" chip (the rest of that coach page stays Toronto until the coach screens convert). (3) Medium: the admin tournament preview (`admin/tournaments/preview/...` layout and section page) now passes the club's zone to the band, "finished" and `NewsContent`, so it matches the live pages. Tests: 2B file 18 → 23 (a tz-data guard so an older runtime fails with a clear message; the live check keeps its zone, run against a stubbed document; the three fixes); `public-tournament-stage1-frame-guard` updated for the preview's new call (no assertion loosened). Not fixed, by design: the Branding page's Look preview (`tournament-branding` route, `LookCard`) and `TournamentCreationPreview` read Toronto (admin stage); `entity-follow-status`, `follow-feed`, `my-schedule`, `scores-feed`, `basic-coach-teams` and `RoomWindow` call the 2B rules without a zone (consumer, feeds and platform admin: later stages); the shared check keeps the zone it was opened with (a mid-session zone change waits for a reload; dormant within one club).

**2C public half built on dev 2026-12-24 (22 files added to the check, 90 in all).** The house league index, season page, sign-up page AND the sign-up route (one wall clock, so the form and the server cannot disagree), schedule (its days, its clocks and its "Times in …" sentence), standings, the status page's "moved team on …" day, the club Tryouts page with its own "today" and "last tryouts finished on …", the team tryout pages and their link-preview title. The registration rule's dates take their year from the club's own today (the `nowWall` it is handed). The 2A files that call these rules now pass the club's zone too: Open now, the teams list, news (spots left, open tryouts), the Tryouts tab rule (`anyListedTryout`), the directory's per-zone tryout read and the home's league games read. Carried items done: `startOfClubDay` / `lastClubTryoutDay` / the Tryouts page's day; both `leagueCheckWindow` callers (`publicSeasonCheckWindow` takes the zone); `wallFor` / `clubWallClock` (which lives in `league-registration-state.ts`; `tournamentNow` has no direct caller there). Shared helpers given an optional zone and NOT listed (admin uses them too): `clockOf` (`club-calendar-view`), `scheduleDayLabel` (`family-schedule-format`), `dayAndClockWords` / `eventWhenWords` (`calendar-recipe`, listed), and the photo From line (`fromLine`, which a 2A file owns; `PhotoFrom` reads the provider). Proved: `tests/unit/club-time-zone-stage2c.test.ts` (18 tests at 06:00Z, Toronto Saturday 01:00 and Vancouver Friday 23:00, each with a no-zone-equals-Toronto check; two rules broken on purpose to confirm the tests catch it). **Left on Toronto on purpose:** the 2C-2 coach league page; admin callers of the season and registration rules (season pill, create dialog, the season and registrations pages); `opening-email-server`, `families-email`, `share-kit-server` (emails and the share kit: Stage 3 and 2E); the tryouts share image (2E); the consumer family sign-up page (another session's screens); club events listed inside the league schedule keep Toronto's day (their clock reads the club's zone; the event day is 2D's). **Found, not changed:** the season page's "Already signed up?" line compares the stored-as-typed open time with the real time, so it shows a few hours early (Eastern too); left alone so Eastern clubs read exactly as before.

**/simplify and /review of 2C (high-risk; zone callers, Eastern identical, client and hydration, test honesty; 2026-12-24): no Critical; two Medium and one Low fixed in the product, the tests tightened.** Simplify: each page reads the club's wall clock once and takes its day from it (`today = nowWall.slice(0, 10)`: season page, sign-up page, `withEarlyBird`), `wallFor` reads one clock, the home page and `club-home-data` name the zone once, the sitemap's per-zone day is memoised. Review fixes: the "Email me when it opens" offer (`seasonOpeningPage` / `tryoutOpeningPage` in `opening-email-server`) decided on Toronto's clock while the page around it read the club's, so the offer vanished up to three hours early in Vancouver and lingered after opening in Halifax: both readers now take the club's clock (the opening SENDS and clocks stay Stage 3); the public team page's rep schedule (`RepTeamPublicSchedule`) showed Toronto days and times: it now takes the club's zone (`scheduleTimeLabel` gained one); the fallback home read its "today" before its reads, which could pair a stale day with a fresh clock across midnight: read after them now; the club news core's cache is keyed on the zone too. Reverted: `PhotoFrom`'s line in the club's zone, because the picker's grouping, cut-off and filed day still read Toronto (moved whole to 2C-2). Tests: a Vancouver tryout on its own today, Open now's league row at the 23:30 close, the team schedule's clock, and guards that pin the zone being passed (season rows, Open now and news wall clocks, the tournaments page's day). **Recorded, not changed:** the family app's sign-up page (`buildSignupStatus` with no zone) and `YourSignup`'s year rule are consumer screens (another session's); the sitemap and directory reads split per zone (2A's design; one zone today, so one read); the "Already signed up?" line (above). ⚠ The directory and coach page select `time_zone`: migration 674 must be on production before the promote.

**2C-2 built and reviewed on dev 2026-12-24 (11 more files in the check, 101 in all; nothing visible for an Eastern club).** The house-league coach team page reads the club's clock end to end: the team read carries the club's zone (`CoachTeamCard.timeZone`, from `organizations(slug, name, time_zone)` on the team read), and its practices, games, listed club events, scores, the "families were told" line, the score windows and the "stays until" notice use it; `CoachSchedule` and `CoachScores` take it as a prop (the client `CoachScores` imports `When` / `clockAt`, so server and client draw one zone). The photo From picker moved whole on both sides (coach and club): its options' days, cut-off and default pick (`photoFromOptions`), its line (`PhotoFrom` via the provider), and the filed day (`resolveFrom` through `sendTeamPhoto` and `uploadClubPhoto`, both routes' GET and POST). Also: the tryout contact line's year rule (`TryoutQuestionsCard`), the status page's photo answers, the news desk's win picture day. **/review (high-risk; zone callers, photo picker end to end, Eastern and hydration, test honesty): no Critical, no defect for an Eastern club.** Fixed: a club photo uploaded with no team was still filed under Toronto's day; the test header's claim that the server readers can't be tested (they can, through the test loader): `resolveFrom` is now proved as behaviour (a 06:30Z game refused in Toronto at 11:30 p.m., filed under Friday in Vancouver; "No game" filed under each club's today), guards tie the admin upload's zone to its call and refuse any coach-page `When` / `clockAt` without the zone; the production-steps note for 674 now lists every read that breaks without it (the coach team page, score entry and calendar feed too). **Carried to Stage 4 (recorded, not changed):** every WRITER of a true-instant time still converts what the club types on Toronto's clock (league practices and games: the season practices and schedule routes, `league-practice-series`, `club-schedule-engine`), while 2B, 2C and 2C-2 READ those instants on the club's clock: harmless while every club is Eastern, but **Stage 4 must convert every writer before Stage 6 lets a club choose** (else a Vancouver club's 6:00 p.m. practice would show as 3:00 p.m.); the admin photo answers and written-no dates (`recordClubPhotoAnswer`, `recordWrittenNo`, `teamPhotoAnswers`, `playerPhotoAnswerHistory`, `rosterPhotoAnswers`, `answersNaming`, `writtenNoPlaces`, `noAnswerCounts`, `childrenWhoSaidNo`, and their client date caps) must switch together, server and client, or the "not in the future" check splits; the practice-change family emails (`teamChange` in `league-practice-tell-server`) and `repeatsWords` in `PracticeWindow`; the coach calendar's last-read day. **Recorded, not ours:** the family app's sign-up page passes no zone (another session's screens); a hand-built request can file a photo under a trip that hasn't started (pre-existing, not a zone question).

**Hard cases (no club in scope):** `directory` (lists many clubs: zone per row), `DateInput` (shared with admin: a prop), `export/table` `buildFilename()` (71 calls in 44 files; a filename date is low risk, so off the critical path), `export/pdf` `footerParts` (put the zone on the PDF settings object that 12 files build). **Date formatting the check cannot see** (raw `toLocale…`/`Intl` without a zone): about eight places on the club home, the tournament share image, `RegisterContent` and two team docks; all work on date-only strings anchored at noon, so they should not shift, but 2A and 2B confirm each.

## Stage 0 findings (2026-12-23; dev and prod read as schema and counts only; helper run on its own)

1. **The code survey missed the database: 77 stored functions hard-code `'America/Toronto'`** (`at time zone`). They fall in four groups:
   - **Money landing** (about 45): a payment, refund, dispute, receipt or fee that is booked lands on "the club's day" (`online_payment_*`, `club_camp_payment_*` and `refund_*`, `club_event_payment_*`, `refund_*` and `team_bill_*`, `club_sponsor_card_*`, `tournament_team_payment_*`, `team_payments_refresh`, `bank_check_save`, `club_league_money`). The day is **written into the record when it lands**, so a later zone change does not move an old record; only new landings use the new zone.
   - **Deadlines and sweeps** (about 15): sign-up closes, offer-until, family-until, the camp and event sweeps, `club_camp_due`, `club_event_signups_close_at`.
   - **Wall clock to instant** (about 7): `club_event_starts_at`, `club_camp_session_starts_at`, `club_event_fits_slot`, `club_event_move`, `club_trade_arrival`, `org_place_closure_press`, `league_rainout_press`.
   - **Stay Toronto:** `preview_make_*`, `remove_due_preview`, `save_preview_score` (a preview has no club); `club_league_fee_budget_seed` and `online_payment_stripe_fee_line_take` read UTC on purpose. `club_gst_hst_registered_from` is a club's own registration date and moves with the club.
   Each function that moves looks up its club's zone from `organizations.time_zone`. This is the largest single piece after the screens: **new Stage 3b** (below).
2. **The column is free to add.** `organizations` holds no zone-like column and gives the public key and signed-in sessions no column read (server only), so no grant is needed. `fiscal_first_month` and `birthday_cutoffs` are the pattern; `mapOrg` and the `Organization` type carry it.
3. **True-instant rows a zone change would rewrite** (dev, future rows only): `league_games` 68, `league_practices` 38, `rep_team_events` 209, `club_schedule_slots` 1,114. **Production has none today (0 future rows in all four; 3 clubs)**, so the T-A rewrite has no production data to move yet. It is still built, because the first club to move zone will have a schedule. Also rewritten: `league_games.moved_from`. `rep_team_events.arrival_time` is text (a clock label): relabelled, not rewritten.
4. **`orgDayAsStoredInstant`, flagged by the survey, has no caller outside `lib/timezone.ts`.** Nothing stores a noon-UTC "day chosen" value, so that row of the storage table is empty.
5. **The existing helper converts correctly in all seven zones, as the runtime's own time-zone data defines them** (run on `zonedWallClockToUtc`): a 12:00 wall clock lands on the right UTC hour in January and July for St. John's (half-hour), Halifax, Toronto, Winnipeg, Regina (same hour both months), Edmonton and Vancouver. ⚠ **Correction found building Stage 1 (2026-12-23):** this computer's time-zone data (tz 2026b) has **British Columbia on UTC−7 all year from 2026 — no more clock changes**, so Pacific behaves like Saskatchewan now (an earlier version of this note and of the table below assumed −8 in winter; the owner should confirm the real-world rule). Consequence for rollout: every server and browser must carry data at least this new, or a Vancouver club's winter times convert an hour apart between the two. **Amplify's Node version is not pinned in the repo, so its data version is unknown: Stage 6 gate — read it on the production host before the choice is switched on** (a one-line probe at release). A wall clock inside the spring-forward gap (2:30 a.m., 14 March 2027) resolves one hour early; one inside the fall-back repeat (1:30 a.m., 7 November 2027) resolves to its first occurrence. Same in every zone and same as today: **keep, do not redesign**.

### Per-zone test table (Stage 1 builds the tests from this; each row runs in Toronto and in the zone)

| Zone | Name in the list | Winter | Summer | Daylight saving | Cases |
|---|---|---|---|---|---|
| America/St_Johns | Newfoundland | −3:30 | −2:30 | yes | the half hour; a 12:00 game; "today" near midnight |
| America/Halifax | Atlantic | −4 | −3 | yes | changeover days |
| America/Toronto | Eastern (default) | −5 | −4 | yes | unchanged results on every surface |
| America/Winnipeg | Central | −6 | −5 | yes | changeover days |
| America/Regina | Saskatchewan | −6 | −6 | **none** | a July game reads the same UTC hour as a January one |
| America/Edmonton | Mountain | −7 | −6 | yes | changeover days |
| America/Vancouver | Pacific | −7 | −7 | **none since 2026 (tz 2026b)** | a 9:00 p.m. game that is already "tomorrow" in Toronto; the server's time-zone data must be 2026b or newer |

Changeover days for 2027: **14 March** (clocks forward) and **7 November** (clocks back), in every zone except Saskatchewan and (from 2026) Pacific.

## Design

1. **Column.** `organizations.time_zone text not null default 'America/Toronto'`, checked against a fixed list. Every
   existing club (and team-workspace and preview orgs) stays Eastern. Dictionary + both snapshots in the same unit of work;
   `mapOrg` and the `Organization` type carry it.
2. **The list (Canada only, ruled-as-recommended default):** Newfoundland (St. John's, half-hour offset), Atlantic (Halifax),
   Eastern (Toronto), Central (Winnipeg), **Saskatchewan (Regina, no daylight saving)**, Mountain (Edmonton), Pacific
   (Vancouver). A club outside Canada is not a launch case; adding a zone later is one list entry.
3. **Getting the zone to code.** Server code resolves it once per request/org (`orgTimeZone(org)`), never reads the constant.
   Client components get it from **one provider mounted in each portal layout** (club admin, coaches, public club, house
   league), so 266 files do not each take a new prop. Server and client read the same value, so they cannot disagree after a
   swap (the hydration risk the census flagged).
4. **No-zone helpers get a zone argument** and lose their Toronto default *as each surface is converted*. A new check, a
   ratchet in the style of `check:dates` (baseline file, per-file count, can only go down), fails when a converted file
   calls a helper without a zone. This is what stops the "thirtieth surface forgot" failure.
5. **Cron and email loops resolve the zone per club inside the loop** (16 routes delegate to ~20 libraries; "tomorrow's
   game" for a Vancouver club must not use Toronto's midnight). An email to a person in several clubs uses the **sending
   club's** zone, and says it ("Times in Pacific time" — the sentence already exists).
6. **Stays Toronto on purpose:** platform admin and bookkeeping, plan and billing dates (`lib/plan-config.ts`), the
   FieldLogicHQ home and marketing pages, prospect demos and seeds. ICS files are UTC already; only the human sentence
   ("Times in …") changes.
7. **The setting is the LAST thing switched on.** The column ships early and does nothing; the choice appears in Settings
   only when every surface is converted. Otherwise a club could pick Vancouver and see half the product on Toronto's clock.

## Owner asks — **all ruled yes as recommended, 2026-12-23** (T-A, T-B, T-C, and the money-day warning of Risk 1)

- **T-A · Changing the zone after a club has schedules.** Recommended: **allowed any time**; the window says plainly "Games
  and events keep their clock times (6:00 p.m. stays 6:00 p.m.)" and, in one transaction, rewrites the club's **future**
  true-instant rows from the old zone to the new so the clock hour holds; past rows are not touched. The alternative —
  "only before the first schedule exists" — is simpler but sends a club to us for a rare move, which we do not offer.
- **T-B · Consumer Today (a person in several clubs).** Recommended: **each item in its own club's zone**, grouped under the
  person's *device* day, with the zone named only on an item whose zone differs from the phone's. Alternative: show
  everything in the phone's zone (simple, but a game then reads at a clock time nobody at the field will use).
- **T-C · Who may change it.** Recommended: whoever manages club settings today (owner/admin), nobody else.

## Stages (each ends with the build's own tests, `check:layout --changed` for any screen touched)

| # | Stage | Ships |
|---|---|---|
| 0 | Rulings T-A to T-C; `/db` look at the column and the future-rewrite; per-zone test table (Regina, St. John's, Vancouver, and the two DST changeover days) | Nothing visible |
| 1 | Column, `mapOrg`, `orgTimeZone()`, the layout provider, dictionary + snapshots. Helper signatures take a zone; defaults still Toronto. The ratchet check and its baseline | Nothing visible |
| 2 | **Public club pages, calendar feeds, tournament public pages, PDFs and posters** (what families and strangers read first) | Still nothing visible (every club is Eastern) |
| 3 | **Emails, reminders and the 16 cron routes** | Same |
| 3b | **The 77 database functions** (money landing, deadlines and sweeps, wall clock to instant): one migration per group, each function looks up its club's zone; proved by running each in Toronto (no change) and in a second zone on dev, rolled back | Same |
| 4 | **Club admin, then coaches portal** (screens and write paths: schedule save, events, permits, club notices, sponsorships) | Same |
| 5 | **Consumer Today and its routes** (T-B) | Same |
| 6 | The Settings choice + the change window (T-A), help article, walk with a club set to Pacific, then Newfoundland | **The setting appears** |

Stages 2–5 each prove "no change for an Eastern club" with a test that runs the surface in Toronto and in a fixed second
zone and compares.

## Risks and checks

1. **Money days.** *Narrowed by Stage 0:* a payment, refund or fee gets its day written into the record when it lands (the database functions book it in the club's zone), so changing the zone never moves a record already booked. What can still move is a read-time stamp that shows a day worked out on the screen (a stamp near midnight, read in the new zone) and the overdue test on a due date. As ruled: the change window warns when the club has records stamped within three hours of midnight and lists them; no silent re-statement of a closed year. Our own invoices are not touched (platform dates stay Toronto), so no `/accounting` pass is owed.
2. **Half-converted product.** Mitigated by Design 7 and the ratchet.
3. **Daylight saving.** Regina has none; St. John's is UTC−3:30. Tests include both and the two changeover days per zone.
4. **Dev server and Amplify run in UTC.** Every test sets its own zone; none relies on the machine's.
5. **Spelling and clock words.** "8:00 a.m." via `formatTime()` only; zone names are written once in one list (`check:spelling`).

## Also done in the same unit of work

`DATA_DICTIONARY.md` + `npm run refresh:snapshots`; help articles (Settings, Schedule, Calendar feeds) through `/docs`; the
`lib/timezone.ts` header rewritten (it describes the old promise); Walk with named logins in Stage 6.
Prod: the migration goes with the release that carries Stage 1 (default Eastern, so safe alone); the Settings choice ships
only after Stage 5 is on prod.

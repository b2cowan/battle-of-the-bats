# Club Website Enhancements — Stage 4 build prompt (club News)

> Written 2026-12-01, after the Stage 4 drawing and its rulings (owner: "Stage 4 asks: all as recommended", then "log it
> with strategy, commit, then write the build prompt"). **Five sessions, in order**, each pasted into a fresh chat
> (`/clear` first):
> - **4A** (Opus): *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE4_BUILD_PROMPT.md — Session 4A"*
> - **4B**, **4B close**, **4C**, **4C close** the same way.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (§6 Stage 4 and the standing rules under the ladder; §7's Stage 0 rulings, E1–E4,
> Stage 3's rulings and "Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01"; §9's two Stage 4 findings; §10's Stage 4
> words; the two Stage 4 Progress entries of 2026-12-01: the walk and census, the source of every code citation below,
> and the drawing with its five reviews). Status lives on the board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE4_DRAWINGS.html`, https://claude.ai/artifact/L2aPxJHZhooWHgRHTeccj2.
> Tabs 3–5 are what a visitor sees, 6–8 the club's side, 9 every case where a post can't show, 10 the team page, 11 the
> engineering half. `/legal`'s two reads are `docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md` (before the drawing,
> and its "Finished-drawing read" section). `/strategy`'s ruling is `BUSINESS_DECISIONS.md` 2026-12-01 ("Club News rides
> the public site's plans…"). Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ,
> the code wins — say so out loud before building on it.

## ⛔ Start conditions (every session)

1. The 24 rulings are in plan §7, ticked ("Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01"). If not, stop and tell
   the owner.
2. **Other sessions share this working copy and the dev branch** (at writing: Board Ready Stage 5 Part 4's paid events,
   tournament follow-ups). Commit your lines through a private index (`reference_partial_commit_shared_tree.md` in
   auto-memory), never `git add -A`. The plan, the board, the dictionary, the legal index and `MANUAL_PROD_STEPS.json` are
   shared files: commit only your hunks.
3. **Milton Bats' three answers** (`CLUB_WEBSITE_STAGE0_PROMPT.md`'s feedback slot). Re-read it. If they are in and one
   bears on a ruled ask (most likely who updates the site and how often: N6, N15, N16), tell the owner before building
   that piece. Do not re-rule it.
4. **Stage 3 is on production** (job 298, switch on). Its photo rule, take-downs, clear-out and Answers view are the
   ground this stage stands on: read them as they are in the code, not as Stage 3's drawing said.
5. **Club events (Board Ready Stage 5).** Coming up reads the club's public events as Board Ready built them. If an event
   kind, a cancel state or a public-page rule differs from what the drawing assumed, say so before Session 4C draws on it.

## What the owner ruled (plan §7, 2026-12-01; build exactly this)

**Every ask = A.** In the drawing's wording:

- **What a visitor sees.** **N1** the home's News part holds three rows at most: the soonest coming event if there is one,
  then the newest posts; "All news" opens the News page · **N2** a post about something Open now already shows (tryouts
  open, an event with an open sign-up) is left out of the home's part and stays on the News page; Spots left stays ·
  **N3** the News tab sits second, after Home · **N4** `/{club}/news` is always the club's News page; a door straight onto
  a tournament's news shows only while today is inside its dates; with nothing to show it reads "No news yet." with a
  way home, never "not found" · **N5** tournament news and club news never mix · **N23** the home shows posts from the
  last 60 days only · **N24** no pictures on the home's or the team page's News rows ("4 photos" in the caption);
  pictures on the News page and each post.
- **What the site writes.** **N6** Tryouts open and Spots left post by themselves (on); rep wins wait in Ready to post for
  14 days, with a "Post every win by itself" switch (off), counted from the day it is turned on · **N7** wins from rep
  teams only: a decided result on a public schedule, never a scrimmage or a game copied from a tournament; house league
  scores stay on the home and standings · **N8** Spots left appears at 5 or fewer spots left ("3 spots left in U11"); "U11
  is full. The waitlist is open." at the limit only where the sign-up page has a waitlist; gone when sign-ups close ·
  **N9** automatic posts are never edited (taken down, or the kind turned off); a win takes one optional line of the
  club's own, under the site's headline.
- **The club's posts.** **N10** words and photos can be changed after posting; who and when kept for the club; no public
  "edited" mark · **N11** up to 6 photos · **N12** a post goes up with the photos that can show; a photo held by a blank
  answer joins later; a photo taken down by a recorded No does not rejoin (the club adds it again) · **N13** a post whose
  words name a rostered player: refused while it holds photos (held ones included); without photos, asked once ("Post it
  with a player's name?") · **N14** one link to the club's own Instagram or Facebook post, with an "our own post" tick that
  starts unticked; the photo is optional (a link alone is allowed); only the address is checked; nothing is fetched from
  Meta · **N15** Post now or Save as a draft; no scheduling · **N16** News and Photos writes, posts, edits and takes down;
  only owners and admins turn a kind of automatic post on or off.
- **House league, teams, events.** **N17** house league photos stay out of posts (no house league filing exists; their
  own later stage); a house league post is words, a link, or a photo under no team · **N18** a post lists on a rep team's
  page when it is that team's win or holds that team's photos (a post with two teams' photos lists on both, and leaves a
  team's page when its last photo of that team is gone) · **N19** a cancelled event reads "Cancelled" in Coming up until
  its day, then goes.
- **Plans and policy.** **N20** News rides `module_public_site` (League Plus, Club, Club · Association): no new key, no
  limit on posts, a post adds nothing to the 2,000 photos · **N21** the line "FieldLogicHQ doesn't put ads or its own
  news on your site" ships WITH News, worded by `/marketing` · **N22** `/legal`'s clarifying sentence rides the next
  policy version made for another reason: **no new policy version for News**.

### Findings from the reviews that are now build rules (not asks)

- **The name check** (`/legal` MUST): reads the headline, the details and a win's own line; runs on every save, edits
  included; counts every attached photo, held ones too; matches a rostered player's first and last name, or first name
  and last initial, case- and accent-insensitive; reads **rep AND house league rosters** (the Privacy promise has no
  rep-only edge). It is a best effort and the hint says so in `/legal`'s words: "Don't name a player, and don't point at
  one (a number, "our goalie"). We check your roster for full names; we can't catch a nickname or a first name alone."
  The same check runs over a win's coach-typed opponent and place: a match skips that win (no post), never shows it.
- **The link** (`/legal` SHOULD, adopted): `https` only, exact hosts `instagram.com`/`www.instagram.com` (paths `/p/`,
  `/reel/`) and `facebook.com`/`www.facebook.com` (a post or video path); the query and fragment stripped on save
  (Instagram's Copy link adds a tracking part); fixed link text, "See this post on Instagram" or "See this post on
  Facebook"; `rel="noopener noreferrer"`; Post stays dimmed while a pasted link is wrong. No server call to Meta, ever.
- **Words** (`/marketing`, on the drawing): "Latest news", "No news yet.", "Playing now: scores, schedule and news",
  "Skip this win", "Take it down", "Put it back", "Details", "Automatic" (never "the site") for the poster column,
  "Taken down automatically: the score was changed to 4–7, so it's no longer a win." The parent's line is Stage 3's
  shipped `takeDownAsk` ("Want a photo taken down? Email {club} at {email}"), under every post with a showing photo and
  once under the News page's list.
- **A post that comes down** leaves its address reading "This post is no longer on the site." with a door to News, never
  "not found" (`/ux`). A win that becomes a win again comes back by itself.
- **"4 photos"** counts only photos showing now; a held photo is never counted anywhere public (`/legal`).
- **A club that shows no email for families** shows its posts without their photos (Stage 3's D2), and the club sees
  Stage 3's `noEmail` line.
- **The photo window** lists the posts a photo is in ("In 2 News posts", a door to each), so a club acting on a parent's
  email finds them; taking the photo down takes it out of every post at once.
- **Dates** on Tryouts open and Spots left are the day the site first saw them (the data keeps none); the count is live.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The drawing, all 12 tabs, and both `/legal` reads.
- Stage 3 as shipped: `supabase/migrations/559_a_club_keeps_its_photos_privately.sql` (`photo_may_show` 496-515, the
  placements shape check 357-359, unique indexes 366-369, the guard's insert branch 381-394, `photos_leave_their_places`
  449-455), 566 (the No take-down, 11-14; `photo_staff_take_off` 333), 573 (the clock 48-64), 576, 579 (`photo_place`
  74-77); `lib/club-photos.ts` (`orgMayShowPhotos` 68-72, `photoToServe` 102-114, `photoShowingOn`, `PhotoPlace` 41);
  `lib/club-photos-serve.ts`; `lib/club-photos-club.ts` (366, 382) and `lib/club-photos-coach.ts` (117-118);
  `components/admin/kit/club/photos/ClubPhotoWindows.tsx` (the "Stage 4 adds News" comment, 216-217);
  `lib/club-photo-words.ts`; `tests/unit/club-photos-guard.test.ts`.
- The public club site: `lib/club-site-sections.ts` (83-96), `components/public/ClubSiteHome.tsx`,
  `lib/club-home-data.ts`, `lib/org-public-sections.ts`, `lib/org-section-availability.ts` (144-186),
  `components/public/ClubBar.tsx`, `PublicSectionHead`, the games part (`ClubGamesPart.tsx`, `lib/club-games-read.ts`),
  `lib/club-site-home.ts` (`tournamentHomeStatus` 51-66: **the door's rule is its `'live'`**), `lib/club-shortcut.ts`
  and `app/[orgSlug]/news/page.tsx`, `app/[orgSlug]/events/page.tsx`, the team page `app/[orgSlug]/teams/[teamSlug]/page.tsx`,
  `lib/club-page-meta.ts` and `lib/club-share.ts` (the share card that never holds a photo).
- The facts: `rep_team_events` (`result`, scores, `is_scrimmage`, `source_tournament_game_id`), `lib/family-view.ts`
  (381: the public rep read does not skip scrimmages; 229: the record does), `rep_program_years.tryout_open` with
  `publicTryoutSeasonOf` (`lib/season-live.ts:121-128`), `league_divisions.capacity` and the count the sign-up page
  enforces (`app/[orgSlug]/league/[seasonSlug]/register/page.tsx:78-79`, `lib/league-registration-state.ts`), the club
  events' public reads (`lib/club-event-public-server.ts`, `lib/club-events.ts`).
- The admin kit's form window (`KitDialog`: full screen with ← on a phone, no Cancel in a phone foot) and page tabs; the
  admin's Public site nav (`lib/admin-kit-nav.ts:796-801`); `lib/roles.ts` (19-23, the `news_photos` capability).

## Session 4A — the database and the reads (nothing anyone sees)

1. **The migration**, numbered after the highest in `supabase/migrations/` at commit time (584 when written). From `/db`'s
   read of the drawing:
   - **`news_posts`**: the club; `kind` (club, win, tryouts, spots); `state` (draft, on_site, taken_down, hidden for a
     skipped win or a taken-down automatic post), with `taken_down_reason` (a code: by the club, score no longer a win,
     schedule no longer public, and so on); `headline` (80), `details`, `own_line` (a win's); `link_url` with the "own
     post" tick (time and words' version, the 559:178-183 pattern); one source per automatic kind
     (`source_event_id`, `source_program_year_id`, `source_division_id`, a check that exactly the right one is set, and a
     partial unique index per source so one fact makes one post); `first_seen_at`; `posted_by/at`, `edited_by/at`,
     `taken_down_by/at`. Never a stored "is a win" or "is showable".
   - **`photo_placements` gains `news`**: add `post_id` (foreign key, cascade) and `position`; the place check gains
     `news`; rewrite the shape check (559:357-359) so `news` needs `post_id` and leaves `team_id`/`program_year_id` null
     (team-and-season readers never see it); the existing unique indexes stay scoped to `team_page` and `banner`; a new
     unique index on (`post_id`, `photo_id`) for live rows; the insert guard (559:381-394) learns `news`; decide whether
     `position` joins the update allow-list or a reorder is take-down plus a new row (say which).
   - **`photo_may_show`**: line 506's `(pl.place='banner') = (p.team_id IS NULL)` becomes `pl.place='news' OR (…)`, so
     both team and no-team photos pass in a post; a news placement counts only while its post is `on_site` (a draft's
     photos are never served).
   - **The four traps, fixed in the same migration** (`/db`, verified): `photo_place` (579:74-77) takes down every live
     placement of a photo with no place filter: scope it to `team_page` and `banner`, or choosing a team photo kills its
     News places · `photos_leave_their_places` (559:449-455) takes down every placement on a re-file: fails closed,
     keep it and say so in the dictionary · `photo_staff_take_off` (566:333) takes down one placement per request: our
     staff's take-off takes a photo out of **every** place at once · the readers that keep one placement per photo
     (`club-photos-coach.ts:117-118`, `club-photos-club.ts:366`, `shelfLine` at 382) filter to `team_page` and `banner`
     for their existing lines, and learn the news count for "In N News posts".
   - **A trigger on `rep_team_events`** (score, result, scrimmage, or the schedule's public flag changing): when a posted
     win stops being one, set the post `taken_down` with its reason and take down its news placements, in the database,
     so a no-longer-true post never pins its photos; when it becomes a win again, put the post back (its photos stay as
     the No and take-down rules left them).
   - **`news_settings`**, one row per club: the three switches (tryouts on, spots on, wins post themselves off) and
     `wins_auto_on_at`, so turning the switch on never floods old wins.
   - RLS on, no policies, `REVOKE ALL FROM anon, authenticated`, `GRANT … TO service_role` (559:519-528; the
     migration-grants guard checks it). Functions `SECURITY DEFINER` with a pinned `search_path`, revoked from PUBLIC,
     anon and authenticated, granted to service_role. Allow-list update triggers (559:256-282). A hold-together insert
     trigger: a post's team, game, division, season and photos belong to its club. Index every foreign key.
   In the same unit: `DATA_DICTIONARY.md` entries, `npm run refresh:snapshots`, `check:dictionary`. **Applying to dev
   needs the owner's word in this session**; add the production step to `supabase/migrations/MANUAL_PROD_STEPS.json`.
   `/db` reads the migration before it is applied, with a rolled-back dry run on dev that proves the four traps.
2. **The serving path learns `news`**: `photoToServe` tries `news` when the photo has no team-page or banner place;
   `orgMayShowPhotos` gains a `news` case (`module_public_site`, plus `module_rep_teams` for a team photo); `PhotoPlace`
   and the photo guard test gain `news`. Nothing new at the bucket: private, streamed after the check, `no-store`,
   `noindex`.
3. **The reads, one home each** (pure where they can be): the automatic posts derived at read time (a win from a decided
   rep result on a public schedule, not a scrimmage, not a tournament copy, inside the 14-day Ready window or since
   `wins_auto_on_at`; tryouts from `publicTryoutSeasonOf`; spots from the sign-up page's own count, at 5 or fewer left,
   only where the division has a limit and sign-ups are open), with `first_seen_at` latched by an
   `INSERT … ON CONFLICT DO NOTHING` from the read path (**no nightly job**: that is shared automation and needs the
   owner's word); the club's posts; Coming up from the club's public events; the one list the home, the News page and the
   team page all cut from.
4. **The name check and the link check**, each one pure function with its tests (the rules above), and the fixed
   sentences of the three automatic kinds in one words file with the rest of §10's Stage 4 words.
5. **Guard tests, the database half:** a news placement on a draft never serves; a recorded No takes a post's photo down
   for good; our staff's take-off clears every place; choosing a team photo leaves its News places; a win changed to a
   loss takes the post and its placements down, and a change back restores the post; a scrimmage or a tournament copy
   never makes a win; the automatic sentences have no field a person's name can reach.

## Session 4B — the club's side (Pass 1, nothing new in public)

Build tabs 6–8 of the drawing, from the shipped components (the admin kit's form window and page tabs, the photo window):

1. **Public site › News**, the middle tab between Site editor and Photos, for owners, admins and News and Photos holders.
   Its tab count is the wins in Ready to post. In order: **Ready to post** (rep wins from the last 14 days; a row opens
   Post this win), **On the site** (newest first; Posted; By = a person or "Automatic"; a held photo counted on the row),
   **Drafts and taken down** (a skipped win reads "Skipped" and can be put back while under 14 days old; a post taken
   down automatically says why), then the **Posts the site writes** row. One lime button: Write a post. The two tables
   share one column grid.
2. **The post window** (full screen with ← on a phone, no Cancel in its foot; 560 at a desk): Headline (80, a count),
   Details (optional), the honest hint, Photos (optional, up to 6; Add from Photos opens a second level inside the same
   window, grouped by team and event like Photos to look at, each photo saying whether it can show now, with Upload
   photos at the top through Stage 3's upload), the link (optional; the plain refusal; the tick appears once a link is
   pasted, unticked). Foot: Save as a draft and Post. "1 of 3 photos can't show yet." before Post when one is held.
   Closing with typing in it asks "Keep this as a draft?".
3. **The name check's two faces**: with photos, the callout and a dimmed Post (Save as a draft still works); without
   photos, one question window, "Post it with a player's name?", Go back or Post it anyway.
4. **Posted**: a question window ("Posted", Copy its link, View it). **A post that is up**: the same window, Save
   changes, Take it down (one press, no question). **A post that is down**: Put it back, Delete it (asks once more;
   never deletes its photos). **An automatic post**: read only, "Take it down" removes that one post.
5. **Post this win**: the site's headline locked ("From the game's result. If the score changes, this changes with it;
   if it stops being a win, the post comes down."), Add a line (optional, the name check), the photos sent from that game
   offered first. Foot: Skip this win and Post.
6. **Posts the site writes**: the three switches for owners and admins; read only for a holder, with "An owner or admin
   turns these on or off."
7. **The photo window**: "In a News post" as the third place (it opens Write a post with the photo, or Post this win when
   the photo came from a game the team won); "In N News posts" with a door to each. The member window's News and Photos
   row gains its wider sentence. A coach's team Photos page: "In a News post" under the shipped "On the site" chip.
8. Help drafts for `/docs` in Session 4B close, not here.

## Session 4B close — /simplify, /review, /legal, /marketing, then the commit

`/simplify` (the new reads and windows beside Stage 3's), `/review` (high-risk: database, permissions, a public promise),
`/legal` on the windows' words and the name check, `/marketing` once on every new word. Apply, then commit at the
owner's word. Walk owed: the club's side on dev (a holder and an owner; a win posted from Ready to post; the name check
both ways; a held photo; take down, put back, delete; the photo window's "In N News posts").

## Session 4C — Pass 2: the public places

Build tabs 3–5, 9 and 10 of the drawing:

1. **The home's News part**, third in the moving region after Open now and the games part (A1, A2): three rows from the
   last 60 days, the soonest coming event first, never a post Open now already shows, no pictures, a chevron, "All news"
   in `PublicSectionHead`'s link style. Absent when there is nothing to say.
2. **The News tab**, second after Home, shown when there is a post or a coming event (E2), on both the computer band and
   the phone row.
3. **`/{club}/news`**: the club's News page (replacing `clubShortcutPage('news')`): the tournament door ("Playing now:
   scores, schedule and news", the green live edge) only while `tournamentHomeStatus(...) === 'live'`, opening that
   tournament's news; Coming up (every public event, soonest first; a cancelled one reads "Cancelled" until its day);
   Latest news, ten at a time with "Show older news"; each card one door (no links on the card); the parent's line once
   under the list; "No news yet." with a way home when empty. At 1280 the 535 + 396 split; at 390 one column.
   **Say before changing:** the other shortcuts (`/schedule`, `/results`, `/rules`, `/register`) still forward by the
   `status = 'active'` mark; the same defect, not ruled here. Ask the owner whether they move to the dates rule too.
4. **`/{club}/events`** forwards to the News page (it is "not found" today; E2 puts every public event there).
5. **A post's page** `/{club}/news/{post}`: date, headline (24px title face), every showing photo stacked, details, the
   link, the team or teams it is filed under, the parent's line under a post with a showing photo; its link preview is
   the club's share card with the headline, **never a photo**; a post that is down reads "This post is no longer on the
   site." with a door to News.
6. **A rep team's page**: a News card (newest three, no pictures, "All news") in the side column under the tryout card
   at 1280, after the schedule at 390.
7. **The help that is now untrue**: the shortcut article that says `/news` opens a running tournament
   (`lib/help-content/org.tsx` ~3570) is rewritten in Session 4C close by `/docs`.
8. **Guard tests, the public half:** no post page, row or card renders a photo `photo_may_show` refuses; no post photo in
   a link preview, share card, structured data, sitemap, feed, email, push, calendar, PDF or a resized copy outside the
   checked address; the tournament door reads dates, never the mark; "4 photos" never counts a held photo; a post page
   loads nothing from Meta; the home's part never shows a post Open now shows.
9. **Who confirmed a player's name** (owner 2026-12-02, ruled as recommended; /legal's SHOULD in
   `docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`, last section). Since `13dfbc2d1` a post whose words name a
   rostered player is asked once, never refused, on Post, Save changes, Post this win and Put it back (the `allowName`
   path in `lib/club-news-desk.ts`). Record on the post **who pressed "Post it anyway" and when** — the latest confirm
   replaces the earlier one; **never copy the player's name** (it is already in the words). The club reads it in the
   post's window, a quiet line under the "On the site since…" line: *"Names a player: confirmed by {person} on {day}."*
   Same readers as the window (owners, admins, the News and Photos holder); never public; deleted with the post. Needs a
   new migration (two columns on `news_posts`, after this session's mig 587) with the dictionary and snapshots, and it
   rides the same promote. /legal: no new policy version (Privacy's "records of changes made in an organization's space"
   covers it). Set it only on a save that passed a real name hit with `allowName === true`; a guard test holds that.

## Session 4C close — /simplify, /review, /legal, /docs, /marketing, /design, the walks

`/simplify`, `/review`, `/legal` on the public pages (the parent's line, the preview card, the link), `/docs` (a News
article: the ten-second post, photos, the link, the automatic kinds, taking down; the Photos article gains "In a News
post"; the shortcut article rewritten; search words), `/marketing` once (with N21's line and the free Tournament card's
"Public news posts" collision, both to land with the release), `/design` against the drawing at true size. Publish the
walks to the Owner QA Ledger (each step one action, exact logins, `UATPassword2026!`). Demos are curated with `/demos`
afterwards, never as a build step.

**Carry-in from Session 4C (built and committed `584eb23bb`, 2026-12-02; plan Progress "Stage 4 Session 4C built on dev"):**

1. **Restart the dev server first** (new pages and shared modules); nobody has looked at 4C in a browser yet, and
   `check:layout --changed` has not run on the home, the News page, a post's page, a rep team's page or `/events`.
2. **Two owner rulings of 2026-12-02 are built and need walking:** *Edit it* on a club post the club took down (it reopens
   as a draft with its photos and keeps its first posted day; migration 587, on dev, production pending in
   `MANUAL_PROD_STEPS.json` after 585); and the short addresses (`/schedule`, `/results`, `/rules`, `/register`,
   `/standings`, `/teams` while it forwards) stop forwarding once the tournament's last day has passed. `/news` is the
   club's page wherever the plan carries the public site.
3. **`/legal`** reads the public pages against the 2026-12-02 version (do NOT draft one): the preview's fixed description
   "News from {club}." (never the post's words), `noindex` on a post's page, the parent's line and its email subject "A photo
   in a News post", the plain outbound link (`rel="noopener noreferrer"`), the `photosStay` line, and "This post is no longer
   on the site." for a post that came down. ⚠ The hard limit above saying alt text is "Photo" plus the headline is
   **superseded** by the 2026-12-02 name ruling: a post page's photo alt is the fixed `NEWS_PHOTO_ALT` ("Club photo"), and
   a guard holds it. Fix that hard-limit line while you are here.
4. **`/design`** at true size, and four calls 4C made where the drawing was silent or the house rule won: a post's reading
   column is the house prose measure (720) not the drawing's 640 (the layout guard refuses a page's own cap); dates read
   "Sat, Nov 28" (the year only when not this year's); "4 photos" shows only at two or more; a cancelled Coming up row reads
   "Cancelled · …" struck through until its day; the News tab also shows for a tournament door alone.
5. **`/marketing`** gets these new strings with N21's line and the Tournament card collision: "News from {club}.", "A photo
   in a News post", "Edit it", "Back in Drafts. It isn’t on the site until you post it." (each marked "(new, /marketing)" in
   `lib/club-news-words.ts`).
6. **`/docs`**: the shortcut article (`lib/help-content/org.tsx` ~3574) is now untrue on both counts (`/news`, and the
   last day); Edit it joins the News article.
7. **Not this session's, leave it alone:** another session's uncommitted change in `NewsWindows.tsx` moves Take it down
   into the window's foot beside Save changes (owner, `memory/design_decisions.md` 2026-12-02). The walk reads the
   working copy, so trace its words to whatever renders there. Three full-suite failures (`admin-record-delete`,
   `club-schedule-parts`, `stripe-mode`) are other sessions' uncommitted files.
8. Walk data: `node .probe/news-4b-walk/setup.cjs --news` (Marten Lake, dev only) covers posts and photos; a tournament
   door needs a tournament marked running with today inside its dates, and the short-address end needs one whose last day
   has passed. Add both to the setup rather than asking the owner to make them.

## Hard limits (every session)

- No AI-written words; no post, photo or caption sent to an AI service (the Data Terms). Automatic posts are fixed
  sentences over the club's own data.
- No child named anywhere public: the name check on every save; automatic posts carry no name, number or one player's
  feat; a photo's alt text is the fixed `NEWS_PHOTO_ALT` ("Club photo"), never the headline (a club's own words may name a
  player since the 2026-12-02 ruling, and a guard holds this); file names are ours.
- No player photo in posters, share images, link previews, downloads, emails or push. Nothing is emailed about posts
  (a corrected score included); statuses live on the screen of the person they are for.
- Photos only through Stage 3's private, checked route; never a public bucket, a signed link or an image-resizer copy.
- No call to Meta from our server or a visitor's browser; a link is a plain link.
- Times only "8:00 a.m." through `formatTime()`; dates through the project's date helpers. No motion. No follow, alert,
  share, comment or like.
- Words from §10; anything new goes to `/marketing` in one pass before the walk.
- No commit without the owner's word; no push.

## Release order (for `/release`; no dates)

1. The migration on production (4A), after Stage 3's migrations, before any code that reads it.
2. **Pass 1's code (the club's side) and Pass 2's code (the public places) in ONE promote** (owner ruling 2026-12-01, Session
   4B: Pass 1 alone would show clubs "On the site", "Posted" and a coach's "In a News post" for posts no family can see),
   with `/marketing`'s N21 line and the Tournament card's words in the same promote.
3. (Folded into 2.)
   **A minor Privacy Policy and Data Terms version goes live on production BEFORE this promote** (owner 2026-12-02,
   replacing N22's "no new version": it carries `/legal`'s clarifying sentence and the 2026-12-02 name ruling's rewritten
   sentences, one version). No notice email; no new switch (N20): photos in posts already sit behind
   `CLUB_PHOTOS_ENABLED`. **⚠ DONE 2026-12-02 (`13dfbc2d1`): that version exists — Terms, Privacy Policy and Data Terms
   2026-12-02, owner-approved, frozen and registered, also carrying the event page's migration 586 sentences. Do NOT draft
   another; `/legal` in 4C close only checks the public pages against it.** Dated its own day, so it is in force from
   any later promote day (the release may rename it to that day).

## Done means

Pass 1 and Pass 2 built to the drawing, every ruling above held, the four placement traps fixed and proved, the guard
tests in place, the help and words settled, the walks passed. Records: the plan's Progress and §6, §10 if words
changed, the PM brief if scope moved, the board line (phase and next), the Owner QA Ledger.

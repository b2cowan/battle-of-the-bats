# Club Website Enhancements — Plan

> **Status:** on the board (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, project `club-website`). Never restated here.
> **Created:** 2026-11-24 (owner: "log this as a project called Club Website Enhancements")
> **Branch:** dev
> **Production:** Stages 1 and 2 and Track P on prod 2026-11-27 (`fd6d17f7e`, job 296), with their migrations; dated
> entries below that say production waits for the release were written before it. The location fix (`9e751cbcb`) and
> Stage 3 (club photos, switched on) on prod 2026-12-01 (`15eee28dc`, job 298), with migrations up to 583.
> **PM brief:** [CLUB_WEBSITE_ENHANCEMENTS_PM_BRIEF.md](CLUB_WEBSITE_ENHANCEMENTS_PM_BRIEF.md)
> **Where the stages stand (trued 2026-12-08):** Stages 0 to 6, Stage 8 and Track P are done; Stage 7 closed without a
> build. On production: Stages 1 to 5, scores 6A to 6C and the Instagram post (2026-12-06, job 300), the Stage 8 trophy
> case (2026-12-09, job 302), scores 6D (2026-12-16, job 305), and Stage 9, the share kit, with “Email me when it opens”
> switched on (2026-12-21, job 306; Privacy and Data Terms version 2026-12-21). Open: the Instagram add-on’s stricter frame
> setting (built on dev 2026-12-21, re-walk §710 passed; ships with the next release), and the loose-ends list in §9 (build prompt written 2026-12-21). §6’s ticks follow this. **Stage 0's 26 asks were RULED 2026-11-24** (§7; A on 25,
> and A12 the middle path after `/legal`; C8 softened).
> The end state is drawn ([CLUB_WEBSITE_STAGE0_DRAWINGS.html](CLUB_WEBSITE_STAGE0_DRAWINGS.html)). The stage ladder in
> §6 is ACCEPTED as drawn (C4 = A).
> **An eleventh idea was added after the drawings were published** (the club's own feed: photos and wins from coaches,
> and Instagram; Milton Bats' meeting, 2026-11-24). It is in §5 and §5.1, PROPOSED, and it is **drawn as tab 11 of the
> drawings** (republished 2026-11-24, version 2), with ten asks of its own. The page holds 26 asks, ruled 2026-11-24.
> **Club events drawn into the end state 2026-11-25** (the owner split events work with Board Ready on 11-24; handover
> [CLUB_WEBSITE_EVENTS_HANDOVER_PROMPT.md](CLUB_WEBSITE_EVENTS_HANDOVER_PROMPT.md)). Drawn on its own page,
> [CLUB_WEBSITE_EVENTS_DRAWINGS.html](CLUB_WEBSITE_EVENTS_DRAWINGS.html) = https://claude.ai/artifact/QVdzG948rq23zPAxMUFhRk,
> with nine asks E1–E9, **all ruled A 2026-11-25** (§7). `/design` ran before publish (12 findings, all applied).
> Read it before Stage 1's drawing session.

## 1. Goal

A club's public website that a family has a reason to open every week and that a club president wants the first time
they see it. Two tests, both the owner's (2026-11-24): real-world function that offers true value, and a demo public
site that immediately impresses a new club owner.

The owner's standing instruction for this project (2026-11-24): **"do this right the first time and not have to
continue to add on later because we rushed."** Every stage below is shaped by that sentence.

## 2. What the evaluation found (2026-11-24)

Read from the code by four helper censuses, with the lines the conclusions turn on re-opened by the session. Items
marked ◦ are helper findings that were NOT re-opened; a build session re-checks them before relying on them.

### 2.1 What a club gets today

- **Look:** logo, colours "From your logo", nine presets or two own colours, three type looks, a banner photo, the
  club's own web address (`app/[orgSlug]/admin/public-site/`).
- **Club pages:** home (`components/public/ClubSiteHome.tsx`: Open now, Teams, House league, Tournaments, About, a
  sponsor strip), About (contacts, document links, FAQ, sponsor list), rep team pages (published schedule, calendar
  subscribe ◦, coach names by policy), tryouts with sign-up, house league season pages (sign-up, schedule, standings),
  one notice banner (`ClubNoticeBanner.tsx`).
- **Tournament pages:** scores refresh every 30 seconds on game days ◦ (`lib/hooks/usePublicTournamentLive.ts`),
  brackets, champions, directions, score share images, the installable app with following and alerts (app only).
- **Privacy:** no player is named on any public surface, by design.

### 2.2 The three findings that matter more than any missing feature

1. **The site only changes when something opens.** Nothing on the club home moves between registration windows: no
   news, no photos, no club-wide results. `/{org}/news` only forwards to a running tournament and is "not found"
   otherwise (`lib/club-shortcut.ts:26-38`, verified).
2. **The shop window shows none of it.** The no-login tournament demo is seeded with the platform look and no logo
   (`scripts/seed-demo-tournament.mjs:124`, verified), no sponsors, photos or news ◦. The coach demo has no public side
   ◦. There is no club or house-league demo (IDEAS_BACKLOG "From the on-sale pages audience review"). The Clubs
   marketing page never pitches the club site ◦.
3. **Two demo lines overclaim.** The fan-side demo banner says "A real tournament, running right now"
   (`lib/sandbox-chrome.ts:352`) and `/demos` says "running right now" and "one running live right now"
   (`app/demos/page.tsx:44,53`). The demo has been a fixed daily snapshot where nothing is ever live since the owner's
   2026-09-02 ruling (`lib/demo-tournament.ts:12-67`). Routed to `/marketing` as a finding; not changed.

### 2.3 Gaps

| Area | Gap | Evidence |
|---|---|---|
| Content | No club news; no photo gallery; no custom pages; documents are links only ◦; contacts are a role and an email ◦ | `lib/club-shortcut.ts`; helper greps empty for news/blog/gallery/custom page |
| Social and photos | The club's Instagram, Facebook and X are footer links only ◦; no page shows a post from them. No photo of a team or an event exists anywhere in the product. A coach can hand the club money and schedule items and nothing else ◦. Only the owner or an admin may change the site. | `lib/db.ts:1347-1348` (the link fields, verified); `components/public/ClubFooter.tsx:59-70` ◦; `lib/public-site-rules.ts:17`, verified; §5.1 |
| Phones | The banner photo is left out on phones | `lib/public-site-words.ts:85` ("Phones leave it out"), verified |
| Game day | No field or rainout status; no club-wide "tonight"; house league pages do not refresh ◦ | helper greps empty for rainout/field status/weather |
| Sponsors | Every tile the same size; a team's sponsor shows on About only; no evidence of what a placement earned | `components/public/ClubSponsors.tsx:14-21,58-61`, verified |
| Promotion | No QR code, poster or social image for the club site ◦; no "tell me when registration opens" ◦ | QR exists only in the tournament staff kit and the rules PDF ◦ |
| Identity | On a club's own web address the browser tab shows FieldLogicHQ's icon | `app/layout.tsx:78-81`; no icon declared under `app/[orgSlug]`, verified |

### 2.4 Already planned elsewhere (not this project's to build twice)

- Club events and camps: Board Ready Stages 5 and 7 own everything a person DOES with an event (the club side, sign-ups,
  the sign-up path, and the one rule for what is public: shown to Everyone = public, Club staff never, gone the day
  after it ends). **This project owns everything that SHOWS events to the public** (owner's split, 2026-11-24,
  `BOARD_READY_PLAN.md` §5 Stage 5 "SPLIT"): where they sit on the home, the News page, each event's page, the champs
  day's public page, events in Close a place, event sponsor places. Board Ready's 8A (an Events tab) is withdrawn to
  here. Every sign-up gets a shareable link (ruled in Board Ready, 2026-11-24). Ruled 2026-11-25: §7 E1–E9, all A;
  Board Ready Stage 5 builds the event page and the Open now row to the events drawing (E5).
- Sponsors on tournament pages: the Public tournament pages project (drawing can start).
- Families paying online (Stage 12) and the signed-in family app: built, switched off.
- Every tournament game on a real venue: `TOURNAMENT_REAL_VENUES_ONLY_PLAN.md` (field status leans on it, §5 idea 3).
- **How rep teams are grouped** (levels, then age groups, then teams; who runs each level): the Team structure project,
  `TEAM_STRUCTURE_PLAN.md` (owner 2026-11-24). The public Teams page, the home's Teams section and Tryouts are drawn
  from **its** Stage 0 end state, as a fixed input. Stage 0 here does not invent a team layout of its own, and it does
  not read levels or ages out of team names. **Drawn 2026-12-08 at that project's Stage 4 gate**
  (https://claude.ai/artifact/2HG1xkvStaEkXU4TTr56vr; its §6 Stage 4 holds the asks): this plan's tab 13 placeholders are
  superseded by it, and its ask S4-1, RULED A 2026-12-08, makes the home's Teams section one line per level, replacing DC-01's tiles (Team structure plan §7b).

## 3. Rulings that bound every idea here

Read each ruling's REASON before leaning on it or proposing to re-open it. BD = `docs/agents/strategy/BUSINESS_DECISIONS.md`.

- **Nothing that names a child leaves the signed-in product.** Public sharing is deferred, not cancelled, and needs a
  new entry plus a consent model (BD 2026-08-01, line 3755, verified). Rules out public player stats, trading cards and
  an alumni wall as drawn in the backlog.
- **No pitch-by-pitch stats, no play-by-play** (same entry).
- **Following and alerts live in the installed app only** (owner 2026-10-27/28, `PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md`).
- **No new sent links to families beyond Your sign-up and unsubscribe** (BD 2026-10-29, narrowed 2026-10-31). Public
  pages are tournaments, team public pages, and what a club itself marks public: its seasons and tryouts, its news, and
  its events shown to Everyone, a champs day's games among them. The public team page is games only; practices are
  never public. *(Reworded 2026-11-25 with E1–E4's rulings; the line before quoted BD 10-29 as first written.)*
- **No follower tier, no "share one link", no page for one game** (BD 2026-09-12 line 2864 and 2026-09-20 line 2801,
  verified). Marketing may never say "follow the team" or "share a game".
- **Club pages advertise nothing of ours** beyond a quiet credit (BD 2026-10-19 ◦).
- **Sponsors: one list per club, each sponsor says where it shows; same-size tiles, no tiers** (Stage 4d Ask 17,
  2026-10-19; `ClubSponsors.tsx:20`).
- **A club's information is never given to an AI service** (the Data Terms' promise, AGENCY_RULES). Anything
  "written by the site" in ideas 2 and 4 is written from fixed sentence patterns over the club's own data.
- **Marketing claims only what ships** (BD ◦). The demo and any picture of these ideas follow the product.
- **The demo comes after the Canadian launch** (owner 2026-11-17; no club demo for launch, 2026-11-18). Idea 1 asks the
  owner to move this; see §7.
- **A demo sandbox is never live** (owner 2026-09-02). That ruling is about a read-only sandbox faking a scoreboard. A
  writable prospect world where a real score is entered is a different thing; say which one is meant.

## 4. Why this is not ten features

Drawn one at a time with no shared picture, the ideas collide. Seven shared foundations sit under the ten:

| Foundation | What it is | Ideas resting on it |
|---|---|---|
| F1 The home's moving part | One region of the club home that holds "what is happening": games, results, field status, news, events. "Open now" is locked first today (2026-10-19). | 2, 3, 4, Board Ready's club events |
| F2 The club's games, read once | One read of the club's games today and this week across rep teams (only those whose schedule is public), published house league divisions and the club's tournaments. Must honour every publish and visibility rule (the Stage 0 D1 lesson: a draft schedule reached families). | 2, 3, 6, 9 |
| F3 Places | A field can only be closed if games and permits point at the same real field. | 3, 6 |
| F4 Photos and consent | Whose picture may be shown, asked at registration, before any photo surface. | 7, 4, 8, 11 |
| F5 Sponsor places | Where a sponsor can show and what gets counted. | 5, 6, 10 |
| F6 How fast a score arrives | Today 30 seconds. The live bracket's faster path rests on an open database read that already has a `/db` follow-up owed. | 9, 2, 6 |
| F7 A club made before it buys | The prospect world: today by hand, two named clubs, on dev. | 1 |
| F8 The club's photo shelf (PROPOSED 2026-11-24, with idea 11) | ONE place a club's pictures live, each one knowing who sent it, which team and event it belongs to, whether it may be shown, and where it shows. Today every picture has its own upload and its own rules (logo, banner, sponsor logo, team crest), and none is a photo of people. Without it, ideas 4, 7, 8 and 10 each build their own photo upload. | 11, 7, 4, 8, 10 |

## 5. The ten ideas

Order = the session's recommendation. The owner sets the order.

| # | Idea | What a visitor sees | Rests on | Touches | Open before drawing |
|---|---|---|---|---|---|
| 1 | Your club, already built | Before a meeting: the prospect's name and logo make a full site in their colours with their teams, a tournament in flight and sponsors. In the room they scan a code and their club opens on their phone; "claim it" starts the trial. | F7 | `scripts/seed-prospect-demo.mjs` ◦ (allow-list of two clubs), Milton demo world, the start flow | The demo ruling (§7 C3). `/legal`: a real club's name and logo on a page they did not make (unlisted, never indexed, clearly ours). Where it runs (today dev only). |
| 2 | Game day on the club home | When games are on, the home leads with tonight's games and the weekend's results across rep, house league and tournaments. Built from scores already entered. | F1, F2, F6 | `ClubSiteHome.tsx`, house league pages (no refresh today) | Which rep teams count (public schedules only). What the home shows on a day with no games. |
| 3 | Field status board | One tap closes a field; the home and every affected game say so. | F1, F2, F3 | notice banner, game rows on every public page, permits, real-venues project | Who may close a field. Whether closing a field cancels, or only flags, its games. Backlog "Storm Mode" is the tournament half. |
| 4 | The club writes its own news | The site posts when a team wins, tryouts open or a division is nearly full; an admin can add a post with a photo. | F1, F4 | `/{org}/news` forward (printed links and QR codes rely on it), tournament news | The sentence patterns (no AI). What `/{org}/news` does once a club has its own news AND a running tournament. |
| 5 | A site that pays for itself | Sponsors on game-day surfaces and score share images; a season report of views and taps per sponsor. | F5 | Sponsorships (Board Ready Stage 6), `ClubSponsors.tsx`, share images | Tiers (§7 C1). `/legal` + privacy policy: counting views. `/strategy`: the gate. |
| 6 | The Big Board | One tap puts live scores, up-next times and rotating sponsors on a TV. Backlog shortlisted. | F2, F3, F5, F6 | tournament pages, house league nights | No sign-in on the display: what it may show. `/strategy`: the gate. |
| 7 | Give the site a face | The banner photo on phones, a team photo per team page, albums per event. | F4 | `LookPanel.tsx`, team pages, custom sign-up forms | `/legal`: children's photos and the consent question. Reverses the 2026-10-19 "phones leave it out". |
| 8 | Trophy case and club history | Every championship the club's teams have won, year by year, team level only. | (F4 for photos) | archives, finished house league seasons, tournament champions | What counts as a win the club did not host. Entered by hand, or only what the product recorded. |
| 9 | Scores that land in a second | A score entered on a phone flips on the public page almost at once; standings rows slide. Backlog "Motion Pack" and "The Bracket Draws Itself". | F6 | every public score surface | The `/db` follow-up on the open games read comes FIRST. |
| 10 | Fence poster and share kit | A printable QR poster, a "registration is open" social image, "tell me when registration opens". | F5 | staff kit QR, share images, registration pages | `/legal`: anti-spam consent for the email sign-up. |
| 11 | The club's own feed (added 2026-11-24 from Milton Bats' meeting; PROPOSED, not drawn) | A coach sends photos from a phone after a win or a tournament trip. They reach the club already filed by team, event and date. An admin picks what shows: the home's News, the team's page, a Photos page. A post the club already made on Instagram or Facebook shows by pasting its link. | F8, F4, F1 | Coaches Portal (no way to hand the club content today), who may change the site, idea 4's News, idea 7's photos, the footer's social links | Calls C5–C9 (§7). `/legal` before it is drawn. Full write-up: §5.1. |

**Left out, and why:** public player stats, trading cards, the alumni wall (the 2026-08-01 child ruling); following or
alerts in a browser (ruled app only); AI-written recaps (the Data Terms); a merch store, French and volunteer sign-up
(real gaps, none decides a purchase; volunteer sign-up belongs in the signed-in app).

### 5.1 Idea 11 in full — the club's own feed (PROPOSED 2026-11-24; nothing ruled, nothing drawn)

**What the club said** (Milton Bats, in the 2026-11-24 demo, as the owner reported it): scores and schedules for every
rep team and for house league are welcome, and the organization also wants to promote its wins, tournament trips and
the like through its site. It already uses the large social platforms, Instagram among them. The owner's question:
what are the options for an enhanced social feed; how do items posted by coaches and club admins get organized and
categorized; a drop location for media, or an easy way to embed Instagram; where the images go; how they are
collected, collated and selected for the site.

**The session's reading (not the owner's words):** this is not an eleventh feature beside the others. It is ideas 4
(news) and 7 (photos) asked for by a real club, plus three things neither idea had: **more hands** (coaches, not only
an admin), **one place to gather** (the shelf, F8) and **a pick step** between what is sent and what the public sees.
One club is one data point (the Stage 0 prompt's rule): it tests the end state, it does not redraw the product.

**What exists today** (helper census 2026-11-24; ◦ = not re-opened by the session):
- Pictures the product stores are all marks, never people: club logo, banner, sponsor logos, tournament logo, a
  coach's team crest ◦. No team photo, no event photo, no player photo ◦.
- Each has its own upload and its own rules. The sponsor logo is opened and re-saved, which drops a phone's hidden
  data (`lib/sponsor-logo-image.ts:31-35`, verified). **The banner photo is stored exactly as sent**
  (`app/api/admin/org-hero-banner/route.ts:60-68`, verified), and the club and tournament logos the same ◦; see §9.
- The club's Instagram, Facebook, X and website addresses are held (`lib/db.ts:1347-1348`, verified) and shown as
  footer links ◦. No YouTube or TikTok ◦. Nothing from another site is shown inside any public page ◦.
- Tournament news is a title and words, no picture, and belongs to one tournament ◦. There is no club news (§2.2).
- A coach can upload a team crest and private player documents. A coach can hand the club money requests and
  schedule hand-backs, and no content ◦.
- Only the owner or an admin may change the public site (`lib/public-site-rules.ts:17`, verified). There is no
  narrower "can post, nothing else" permission ◦.
- No photo consent is asked anywhere (Progress item 6; `family_consents` holds three other scopes ◦).
- Backlog ideas this touches, all still New: Memory Lane (staff, and parents if the coach opts in, drop photos into a
  season timeline), the Season Reel (a video sized for Instagram), the Alumni Wall (`IDEAS_BACKLOG.md:41,44,48`, verified).

**What Instagram allows a site like ours** (web research 2026-11-24 from Meta's developer pages; re-check before a
build, this has changed three times in two years):
- **One post at a time, no approval.** Since 2026-06-15 Meta's embed for a single public Instagram, Facebook or Threads
  post needs no Meta app, no key and no review. The caption can be left off. Private accounts and accounts that turned
  embedding off do not work. The embed loads Instagram's own script in each visitor's browser, so Meta sees the visit
  (secondary source; what it sets in the browser was NOT confirmed).
- **A club's whole feed: no official widget exists.** Reading an account's recent posts needs the account to be a
  professional one (Business or Creator; a personal account cannot be read since 2024-12-04), the club to connect it,
  and FieldLogicHQ to pass Meta's app review AND business verification before any club but ourselves can connect. The
  connection lapses after 60 days unless renewed; a lapsed one needs the club to connect again. Picture addresses from
  Meta should be treated as temporary, so a picture chosen for the site would be copied to our own shelf.
- **Posting TO Instagram from us:** possible for professional accounts, behind the same review plus a publishing
  permission; about 100 posts a day.
- **Third-party feed widgets** (Elfsight, Smash Balloon, Behold and others) do the whole-feed job by having the
  account owner connect through them. Competitors lean on these (TeamSnap and LeagueApps point clubs at such plugins;
  SportsEngine shows single posts only; TeamLinkt lets any team member add to an album and mark a photo public).
  Secondary sources, partly confirmed.
- Meta's terms have no rule against showing a connected account's own posts on its own website; they do require
  deleting the data when the club disconnects or asks.

**Showing ONE post from a pasted link, in detail** (owner's follow-up question 2026-11-24; second research pass the
same day, Meta's developer pages; "confirmed" = read on Meta's own page, "not confirmed" = Meta's pages are silent):
- **Yes, Instagram offers it, officially.** Meta's oEmbed service takes a post's address and returns the block that
  shows it. Since 2026-06-15 it needs no Meta app, no key and no review (confirmed: Meta's 2026-06-15 developer blog
  and its Instagram oEmbed page). Facebook posts and videos are named in the same announcement; their options were
  not read.
- **What shows:** photo posts, carousels, videos and Reels from a public account, with the account's name and a link
  to it. Not Stories. Not a private or age-restricted account, nor one that turned embedding off (confirmed). Whether
  a carousel swipes and a Reel plays in place: not confirmed.
- **Options we would use:** caption off (Meta's reference lists a hide-caption setting; whether it works on the
  no-key service is not confirmed), width between 320 and 658 px, so it fits a 390 px phone (confirmed). The height
  is not known until it loads, so the page keeps a space for it.
- **What a build is:** a paste field; a check at save time that Meta will show the post, with a plain refusal when it
  will not; the post's address kept, not a copy of its picture; a holder on the page that loads Instagram's script
  only when the post is shown.
- **What can go wrong later:** the post is deleted or the account goes private, and the embed goes blank. Meta does
  not say how that looks or whether it can be detected. A build re-checks kept links and hides a dead one.
- **Rules Meta sets:** use it only to show the content; no analytics on it; its platform terms apply (confirmed).
  Nothing found on pasting someone else's post or on posts that show children: our rule, not Meta's.
- **The visitor:** the embed's script comes from Instagram, so Instagram learns that a browser opened the club's
  page. What it stores in a signed-out visitor's browser is NOT confirmed by Meta or a regulator (one consent-tool
  vendor lists a two-year Facebook identifier). This is why the drawing shows the post behind a "Show this Instagram
  post" tap (option B1) as well as loading at once (B2); `/legal` in §9.
- **Not confirmed, to settle in a build spike:** the no-key service's request limit (the keyed one is 1,000 an
  hour), whether the returned block may be kept, and which outside hosts a page must allow.

**The options:**

| | Option | What it takes from the club | What it costs us | Verdict |
|---|---|---|---|---|
| A | Links to their social accounts | Nothing | Shipped (footer) | Stays. Not a feed. |
| B | Paste one post's link (Instagram or Facebook); it shows in News | A copy and a paste per post | Small; no approval from Meta | **Recommended, as the Instagram answer for now.** The admin chooses each one; caption off by default. |
| C | Connect the club's Instagram; its posts arrive on the shelf to be picked | A professional account, connecting it, re-connecting when it lapses | Meta's review and business verification; a connection to keep alive per club | **Parked** until a second club asks. Arrives ON the shelf, so nothing built before it is redone. |
| D | The club's photo shelf, fed by coaches, picked by the club | A coach's ten seconds after a game; an admin's pick | The real build: F8, F4, a coach's send, a club's inbox | **Recommended, as the spine.** The only option that works for a club with no Instagram, and the only one our consent rule can govern. |
| E | Made-for-Instagram pictures OUT: a win or a result as a ready image to download and post | One download | Small; score share images already exist | **Recommended**, with idea 10's share kit. Publishing straight to Instagram is parked with C. |
| F | A third-party feed widget on the club's page | An account with that company | Their script and their name on a club page | **No.** A club page advertises nothing of ours, let alone a stranger's; no consent rule reaches it. |

**How D files itself (why the product is better placed than a shared folder):** the schedule already knows which team
played where and what the score was. A coach sends from a game, a tournament or the team's home, so each photo arrives
with its team, its event, its date and its sender and nobody types a label. The club's side is one inbox ("Photos to
look at") grouped by team and event; each group says whether it may be shown (C8) and the admin picks where: a News
post, the team's page, a Photos page that filters by team and by event. One optional label is added at the pick, from
a short fixed list (a win, a tournament trip, a team photo, a club event, a thank-you to a sponsor). The coach sees
what became of what they sent ("On the site" or "Not used"); a coach who never hears back stops sending.
A win post is composed from what the product holds (the team, the tournament, the score) in fixed sentence patterns,
with the picked photo; no AI (§3).

**Where the pictures live:** in the club's own space in our storage, beside its logo and banner. Every picture is
opened and re-saved at web sizes on arrival, which also removes a phone's hidden location data (the sponsor logo
already works this way). No original is kept beyond one large web size. No video is stored: a video is a link to where
the club already posted it. A storage allowance per club is a `/strategy` call (C9). A build checks that a phone's
HEIC photos can be read.

**What it changes in the other ideas:** idea 7's team photo, banner and albums and idea 4's news photo stop being four
uploads and become four places a shelf picture can show. Idea 8's trophy case can show the shelf's photo of the win.
Idea 10's share kit gains E. The record of "who sent it" is kept from the start so that a parent can become a sender
later (the backlog's Memory Lane, inside the signed-in family app) without the shelf being rebuilt.

**Not in this idea:** a parent uploading from a public page (no new no-login family doors, §3); comments, likes or
follows on the club site (following is the installed app's, §3); the club site as a place a coach publishes with no
club pick, unless C6 rules otherwise; a standalone coach's team with no club (it has no club site).

## 6. Stage ladder (ACCEPTED 2026-11-24: C4 = A, with idea 11 widening Stages 3, 4 and 9)

Sequenced by dependency and rework risk. No timing. Every stage after Stage 0 is one deep dive at a time:
its own drawing session from real captures → `/ux` and `/design` before hand-off → the owner's asks ruled → a build
prompt → the build → `/simplify`, `/review`, `/legal` or `/accounting` where its change calls for them, `/docs` → one walk.

- [x] **Stage 0 — The walk and the end state, in one publish.** *(Done 2026-11-24: walked, drawn, 26 asks ruled; ticked 2026-12-02.)* Today's club site captured on a phone and a computer
  for a dressed club; the census questions in §8 answered from code; **every club page drawn once as it stands when all
  ten ideas are in** (phone first, frames, not finished drawings); this ladder; the owner calls in §7. Nothing built.
  The point: ideas 2, 3 and 4 all want the top of the home page, and 5, 6 and 10 all want the sponsors. Deciding the
  shared page once is what stops the add-on-later problem.
- [x] **Stage 1 — The home's moving part, with Game day as its first tenant (idea 2; F1, F2).** First because it needs
  no new typing from a volunteer, so it proves the frame on real data. The one read of the club's games is built so
  Stage 6 can change how fast it arrives without touching a page.
  *(Corrected by Stage 0: Open now stays first, capped at two rows; the games part sits after it, titled "Today" or
  "Latest results"; house league pages get the 30-second refresh here.)*
  *(Drawn 2026-11-25; its 11 asks G1–G11 ruled the same day, all as recommended (§7). Build order as drawn: the public
  rep page's running-score defect ("T 4–2") first → the one games read with its guards → the home's games part.
  Build prompt: [CLUB_WEBSITE_STAGE1_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE1_BUILD_PROMPT.md), sessions 1A and 1B.)*
  *(Club events, E1/E5/E6 ruled 2026-11-25: an event with an open sign-up is an Open now row; a champs day is one Today
  row opening its page, its games left out of Today's own rows, and the champs page's games join here.)*
  *(Club events on the schedules, E10/E11 ruled 2026-11-25: a "Champs day" band over that day's games on its season's
  schedule, in every division tab that plays that day, opening the champs page, kept the day after with no door; an
  Everyone event that names a season is a row in its week on that season's public schedule.)*
  *(Session 1A, 2026-11-25: the rep running-score fix committed `45bb8676f`; Pass 1 — the one house league rule, the
  one games read and its guards — built and reviewed (Progress). Club events do not exist in code yet, so Stage 1 builds
  the PLACE for a champs day (first in Today's order, G4) and none of its rows: **E6** (a champs day as one Today row,
  its games left out of Today's own rows), **E10** (the "Champs day" band on the season's schedule) and **E11**'s schedule
  row ride with whichever of this stage and Board Ready Stage 5 lands second. Stage 1 lands first, so they ride with
  Board Ready Stage 5, which builds them on the one games read and the house league rule (its split record says so).)*
  *(Session 1B and its close, 2026-11-25: Pass 2 built (the home's games part, the rows, the house league pages'
  30-second refresh, "Games today", the site editor's rep line, the failure line), `/simplify`, `/review`, `/marketing`,
  `/docs` and `/design` run and applied (Progress). Walk published:
  [CLUB_WEBSITE_STAGE1_WALK.html](CLUB_WEBSITE_STAGE1_WALK.html), https://claude.ai/artifact/SYSsX7HKAXMVLno4UeVZo7
  (29 steps, Owner QA Ledger §567), committed `d574a5f9b`. **Walk closed 2026-11-25** (owner: "walk b was done, we
  can hold d until our push to staging, close this walk for now"): A, B and C passed (B with a score note); D, the
  staging edge check (§9), is held until the push to staging. Detail in §567.)*
- [x] **Stage 2 — Field status (idea 3; F3).** **CLOSED 2026-11-27 on the owner's word** ("commit and close"). Second tenant. *(Corrected by Stage 0: it is today's Rainout widened to
  a place ("Close a place"), not a third tool; tournament games ride their own Rain delay, so it does NOT wait on the
  real-venues project. It needs only a count of typed-only games first, dev, counts only.)*
  *(Club events, E7: the window also lists the club's events at that place, each opening in Events.)*
  *(Drawing prompt written 2026-11-25: [CLUB_WEBSITE_STAGE2_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE2_DRAWING_PROMPT.md) —
  the walk and the typed-only count, then the drawing finishing Stage 0's tabs 10, 4 and 2 and the events drawing's
  tab 6, with `/legal` (emails) and `/strategy` (the Rainout is Tournament Plus today) heard before the asks.)*
  *(Drawn 2026-11-25: [CLUB_WEBSITE_STAGE2_DRAWINGS.html](CLUB_WEBSITE_STAGE2_DRAWINGS.html),
  https://claude.ai/artifact/N332KzJg8NgFJb4oZvJhwM; 17 asks K1–K17 **ruled 2026-11-25, all A** (§7). Build prompt
  written 2026-11-25: [CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md), three sessions: 2A
  the migration and the press (nothing anyone sees), 2B the window, the result and Reopen, 2C what families and coaches
  see, then the close.)*
  *(Session 2A built 2026-11-25: migration 539 (applied to dev at the owner's word), the press, Reopen, "Link both" not
  news, the reads; /review run and applied. Progress 2026-11-25 "Stage 2 Session 2A". Next: 2B.)*
  *(Session 2B built 2026-11-25: the window, the result, Reopen, the rep coach email, the Rain delay hand-off, the places
  gate, the Rainout button opening it, "Rainout" one word; /billing, /strategy, /legal heard; /review run and applied.
  Progress 2026-11-25 "Stage 2 Session 2B". Commit at the owner's word. Next: 2C.)*
  *(Session 2C built 2026-11-26: the strip on every club page, the rep mark on the five surfaces, "Needs a new date" on
  top of the public house league schedule for a week, the help, the walk's day; /simplify, /review, /docs, /marketing,
  /design, /legal run and applied. Walk §573 published. Progress 2026-11-26 "Stage 2 Session 2C". Commit at the
  owner's word; the stage closes when the walk passes and the owner says so.)*
  *(**Walk §573 passed 2026-11-26, 34 of 34.** 2C committed `016a939fc`. The stage stays unticked until the owner says
  so; the follow-up, Session 2D, is committed (`c3f999420`) and walked (§577, 45 of 45).)*
  *(**Closed 2026-11-27.** The closed-places summary (§7) is built, committed and walked: Session A §578, 36 of 36;
  Session B with reopen several §579, 49 of 49. Its open follow-ups stay in §9 and close nothing. Production got its
  database changes 2026-11-27 (job 296).)*
- [x] **Stage 3 — The site's face (idea 7; F4).** *(Built, walked and on production 2026-12-01, job 298, photos switched on; ticked 2026-12-02 on the owner's "tidy the plan ticks".)* `/legal` and the consent question first. Before news, so a news post
  is built with its photo from the start. *(Club events, E9: the one photo question is this stage's; camps ask it in
  the same words. P1–P5 ruled 2026-11-25: optional, blank = No; one Yes names the website and the club's own social
  pages; camp and team answers separate; changeable after the lock while Your sign-up works; fixed, versioned words.)*
  *(Drawing prompt written 2026-11-27: [CLUB_WEBSITE_STAGE3_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE3_DRAWING_PROMPT.md) —
  `/legal` and `/strategy` heard first, the walk and the census, then the drawing finishing Stage 0's tab 11 and idea
  7's frames, with three tensions to settle: what shows publicly before News, "albums per event" against A15, and the
  "News and Photos" permission ahead of Team structure.)*
  *(The three tensions ruled 2026-11-27 as recommended: two passes, drawn to A15, the permission drawn here (§7). Drawn
  2026-11-27: [CLUB_WEBSITE_STAGE3_DRAWINGS.html](CLUB_WEBSITE_STAGE3_DRAWINGS.html),
  https://claude.ai/artifact/5Ru27Gr32MnaQ5vde4BGuH; `/marketing`, `/legal`, `/ux`, `/db` and `/design` run and applied;
  25 asks **ruled 2026-11-27, all as recommended** (A9 = B: the banner on phones too; §7). Build prompt written
  2026-11-27: [CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md), six sessions: 3A the policy
  wording (drafts for the owner), 3B the database, private storage and the one rule, 3C the family's question, 3D the
  coach's send, 3E the club's side, 3F the public places and the close.)*
  *(3A done 2026-11-27: the three versions' words owner-approved, the Terms change minor; held unfrozen until the notice
  email exists. **Added by `/plan` 2026-11-27: Session 3A2, the policy notice** (Privacy §13 owes account holders an
  email before a new use takes effect, and the product has none): a version can be frozen with a future effective date,
  read at its own address and take effect on that date by itself; one email to every account holder, sent by the owner's
  press in platform admin, at least 30 days before. Runs beside 3B. **The photo switch also waits for the clear-out
  schedule** (3F), or the 90-day promise can fall due with nothing running. Both are in the build prompt's release
  order.)*
- [x] **Stage 4 — News (idea 4). CLOSED 2026-12-08 on the owner’s word.** *(Built and walked: 4B §612 49/49, 4C §615 49/49, five calls ruled 2026-12-02. **On production 2026-12-06** (promote job 300, prod HEAD `9732d5f72`, migrations 584–604 applied; the release-history record).)* Third tenant: the automatic posts and the admin's own. *(Club events, E1–E3: the
  home's "Coming up" rows, the News page opening with "Coming up", the News tab shown for a coming event alone; no
  Events tab.)*
  *(Drawn 2026-12-01: [CLUB_WEBSITE_STAGE4_DRAWINGS.html](CLUB_WEBSITE_STAGE4_DRAWINGS.html),
  https://claude.ai/artifact/L2aPxJHZhooWHgRHTeccj2 (tab 12, paste-back); `/legal` and `/strategy` heard first; `/ux`, `/db`,
  `/legal`, `/marketing` and `/design` read the page and were applied before publish. 24 asks N1–N24 **ruled 2026-12-01,
  all as recommended** (§7). Build prompt written 2026-12-01:
  [CLUB_WEBSITE_STAGE4_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE4_BUILD_PROMPT.md), five sessions: 4A the database and the
  reads (with `/db`'s four placement traps), 4B the club's side (Pass 1, nothing new in public), 4B close, 4C the public
  places (Pass 2), 4C close. **4A built 2026-12-01** (mig 585 on dev; Progress). Next: 4B.)* Two
  passes as Stage 3 (Pass 1 nothing new in public). Milton's answers were not in when drawn.)*
- [x] **Stage 5 — Sponsors that prove themselves (idea 5; F5).** *(Closed 2026-12-04: Sessions 5A–5D built, walks §619 and §622 passed. **On production 2026-12-06** (promote job 300; migrations 587, 588, 591, 593, 595 among 584–604).)* *(Drawing prompt written 2026-12-02:
  [CLUB_WEBSITE_STAGE5_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE5_DRAWING_PROMPT.md); its census found no view or click counter and
  no sponsor report anywhere, a placement with an end date and no start or season, and no sponsor on an event page yet.)*
  Club surfaces and the report. Sponsors on tournament
  pages stay with the Public tournament pages project; the two drawings are read side by side. *(Club events, E8: an
  event is a sponsor place, a line on its page, counted in the season report.)* *(**Drawn 2026-12-02**, with `/ux`,
  `/design`, `/db`, `/marketing` and `/legal` read on it and `/strategy` heard: [CLUB_WEBSITE_STAGE5_DRAWINGS.html](CLUB_WEBSITE_STAGE5_DRAWINGS.html),
  published https://claude.ai/artifact/DdBrezb7KNaB8pvXMD1mK2. Recommended: two passes, counting first (Pass 1 shows nothing
  new in public), report after. **Asks S1–S18 ruled 2026-12-03, all as recommended (§7); build prompt written
  ([CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md)); Session 5A built on dev 2026-12-03 (migration 591,
  the counting route; nothing anyone sees), 5B next.** Progress block, 2026-12-02 "Part 2" and 2026-12-03 "Session 5A".)*
- [x] **Stage 6 — Scores that land faster (idea 9; F6). CLOSED 2026-12-08 on the owner’s word.** *(Corrected by Stage 0 Part 1: NOT a wait on `/db` — the
  old fast path was deleted. It is a choice: a faster check while a game is live, recommended because it adds no
  exposure, or instant updates over the open games read, only after `/db` says what that read exposes. It can run any
  time after Stage 1.)* *(Status 2026-12-06: 6A–6C (`43c4937fa`, `2e03047ef`) **on production 2026-12-06** (job 300); 6D committed `bf27c71ac` after that promote, on production 2026-12-16 (job 305). Walks §629 and §631 closed.)* The motion (rows slide when a final lands) is applied once to every score surface that exists. *(The champs page counts as one.)*
- [x] **Stage 7 — The Big Board (idea 6). CLOSED 2026-12-06 WITHOUT A BUILD, on the owner's word** ("honestly I can't see much
  value in this big board, you can close this part of the project"). Walked, drawn and heard the same day (Progress 2026-12-06, Parts 1
  to 3); its 17 asks B1–B17 were never ruled and are void. The census supports the call: most tournament games carry no running score,
  so a board is mostly the schedule laid out by field. Three defects the walk found stand on their own and are routed in §9.
- [x] **Stage 8 — Trophy case (idea 8).** Independent; placed late only because nothing waits on it. **CLOSED 2026-12-08
  (owner: "close stage 8"): sessions 8A, 8B, 8C-1 and 8C-2 built, walks §634, §637, §641 and §642 passed. On dev; production
  gets migrations 609, 611, 612, 614, 615 and 616 before the code. Follow-ups: `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`.** *(Drawing prompt
  written 2026-12-06: `CLUB_WEBSITE_STAGE8_DRAWING_PROMPT.md`. Walked and drawn 2026-12-06 (Progress; A and B both drawn); no club has a
  recorded own-team championship today, so the case is typed by hand. Redrawn the same day at Milton's scale (coaches report, the club approves); 20 asks T1–T20 RULED all A the same day (§7). Build prompt written 2026-12-06: `CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md`, three sessions 8A–8C.)*
- [x] **Stage 9 — Share kit (idea 10). CLOSED 2026-12-18 on the owner’s word** (sessions 9A–9E built and walked: §687, §689, §690, §693, §694; on prod 2026-12-21, job 306, with Privacy and Data Terms version 2026-12-21). Last, so the poster and the social images carry the finished pages. *(**Drawn 2026-12-16** (no build): [CLUB_WEBSITE_STAGE9_DRAWINGS.html](CLUB_WEBSITE_STAGE9_DRAWINGS.html) = https://claude.ai/artifact/4bdSc811LsNupvBT2rvZvm, through /strategy, /legal and /design. Census first: link previews (1200 × 630), the tournament game's square score picture and the house league "Opens {day}" state already exist and are not redrawn. Three corrections to the 24 Nov drawing: the "Registration opens" date is the season's existing **Form opens** (no new field); tryouts have **no opening date**, so their email goes the moment sign-ups are opened and their poster says "coming" without a date; the downloaded picture is portrait, not link-preview wide. Ten asks open (shape; plans; the email against its conditions; count-only waiting list; poster sponsors; credit line; which results; the coach's tryout door; standalone teams; a parent's own take-off). /legal: conditions hold, with drawn fixes (the email's "Sent through FieldLogicHQ" line, a stated 3-year proof clock, an admin "Remove an address", button hidden until the club has a mailing address and contact email, one email per address even after a retry) and a minor dated Privacy + Data Terms version naming this list before the first production use. /strategy: rides the existing modules, no new key; the standalone Premium team's public tryout page can carry its poster and picture; nothing logged until ruled. **RULED 2026-12-16, all ten A** (§7). Build prompt [CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md), four sessions 9A–9D; 9B's scheduled job needs the owner's word in that session.)*
- [ ] **Stage 4 add-on — a club's own Instagram post shown in place, behind a tap (idea 4, option B revisited).** *(RULED 2026-12-04, owner: "proceed as recommended". It REVERSES the 2026-11-24 middle path (the club's own picture plus a plain link) for Instagram; Facebook later, with its own review.)* A pasted Instagram post link shows on that News post's own page behind a per-post "Show this Instagram post" button: nothing loads from Instagram until the tap, then Instagram's own box shows inside the page, the plain "See this post on Instagram" link always stays beneath, and the box appears only on the post's own page (never a card, preview, share image, email, push, calendar or PDF). No call to Meta from our server, nothing of Meta's stored, no count of taps. Why: the club does not post twice, and Instagram holds the pictures and video (the product has no video today). `/legal` done 2026-12-04 (`docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md`): lawful only with the tap and a new dated Privacy version (the "no tracking cookies" promise is scoped to our own pages, with one bullet for the embed), a subprocessor-page bullet, one Data Terms and one Terms sentence, and the A16 confirm returning in the add window; one rule everywhere, no Québec setting; 11 MUSTs. **Four owner calls RULED 2026-12-04, as recommended:** no account-holder email while production has no customers (yes if any exists on the day it goes live); a new dated Privacy version, not a re-freeze of the unserved 2026-12-02 one; the second confirmation is its own box; caption hidden by default if the spike proves it works, shown otherwise. **Drawn 2026-12-04** (`CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html`, through /design, /ux and /marketing). **Calls 5 to 8 RULED 2026-12-04, all A ("5 A · 6 A · 7 A · 8 A"):** (5) the add window has "Check how it looks", which loads Instagram's box in the admin's own browser on their tap, with the same notice line, and becomes "Check again" once loaded; (6) an Instagram link shows the "Show this Instagram post" button only when BOTH boxes are ticked; without them the post still saves and shows today's plain link, and the window's foot says so beside Post (the shipped tick is not enforced today; this is the first thing that reads it); the second box and the preview are for Instagram links only, and a Facebook link stays a plain link with one quiet line; (7) the shipped "Want a photo taken down?" line also shows under a post that shows an Instagram post; (8) the News card is unchanged: never Instagram's picture or the link, while a post that also carries the club's own photos keeps its own first photo on the card. The panel sits above the plain link with the notice above the button at every width; the notice stays above the box after the tap; a failed load says "Instagram didn't load here" and brings the button back. **/legal checked calls 5 to 8 on 2026-12-04: all fine** (addendum in `CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md`). It added MUST 12 (the page decides at render whether the button shows, from stored records of BOTH confirmations, the second with its own date and words version; a post saved before the build, or with one box, never gets the button) and MUST 13 (the take-down line shows only where the button is offered or the club's own photos show; no families' email means no button, as with photos). The window's notice says "you opened it"; the tick's small line is trimmed to "Only link to your own posts." for Instagram links only. The new Privacy and subprocessor wording also covers the admin's "Check how it looks". **Call 9 RULED 2026-12-04 (owner, against /legal's recommendation): our staff's 10-day take-down step DOES cover an Instagram post shown on a news post.** If a family writes to us and the club has not acted within 10 days, our staff switch off that post's Instagram box on the club's page (the plain link may stay); we cannot remove anything from Instagram, and the policy says so. Why: the page is ours, and without it a family has no remedy on a page we serve. /legal redrafts its Privacy sentence (its addendum's "our 10-day step for photos does not cover it" is superseded) and the build adds the staff switch. **/legal redrafted call 9 on 2026-12-04** (addendum (b) in the review): new Privacy, Data Terms and Terms sentences, and MUST 14, the staff switch-off is sticky (only our staff can turn it back on; re-ticking or re-saving does nothing; SHOULD: it follows the Instagram address within the club, so a re-post of the same link stays off). **Build spike run 2026-12-04** (results in the review's "Build spike" section; throwaway page in `.probe/ig-spike/`; the owner checked it on their phone: all fine): the box builds from the address alone for `/p/` and `/reel/`; **leaving the caption out hides it, so the caption is hidden** (drawing tab 5 marked); a Reel plays in place with sound and a carousel swipes; nothing loads before the tap; a dead post or a blocked Instagram shows nothing visible on its own, so the build shows "Instagram didn't load here" after 10 seconds. **Two owner rulings from the spike, 2026-12-04:** (a) **frame only:** the build adds Instagram's own post frame itself and never loads Instagram's script, because that script cannot be unloaded and listens for our page's errors, so MUST 5 could not be kept (cost: the frame's address is not documented by Meta; if it changes, boxes fall back to "didn't load here" and the plain link); (b) **accept and tidy** the address form Instagram's web pages now use (`instagram.com/{account}/p/{code}/`) to `/p/{code}/` at save (today it is refused, and unchanged it would build an empty box). Two drawing notes corrected on tab 2: the box shrinks to fit a 320 phone (it does not scroll inside itself), and leaving the page removes the frame. Build prompt: [CLUB_WEBSITE_INSTAGRAM_EMBED_BUILD_PROMPT.md](CLUB_WEBSITE_INSTAGRAM_EMBED_BUILD_PROMPT.md). **Built on dev 2026-12-04 (one session, from the build prompt):** the address tidy; migration 601 (dev only: the second box's date and words version on `news_posts`, and `news_instagram_staff_requests`, our staff's told → switched off → switched back on record keyed by club and Instagram code); the render-time decision (`lib/club-news-instagram.ts`, both boxes on `instagram-embed 2026-12-04`, staff switch, policy switch, families' email); the panel and "Check how it looks" (frame only, `lib/use-instagram-frame.tsx`); the staff door on the club record's Access tab, beside the photo door; the club's told notice on its News tab and in the post's window (new words through /marketing); a Report-Only `frame-src 'self' https://www.instagram.com` (census: no other outside frame); the build guards (`tests/unit/club-news-instagram-guard.test.ts`); new dated Privacy, Data Terms, Terms and Subprocessors versions `2026-12-05` (PROVISIONAL, renamed to the promote day with `INSTAGRAM_POLICY_VERSION`); help. Said out loud at the build: the policy switch follows the photo switch (a test key, dev and staging, is on at once; production waits for the versions); the club is told on its own screens like photos, and nobody is emailed (/legal's lawyer's-eye (6) suggested emailing the owners: an owner call). Walk and records: the QA ledger. Nothing committed until the owner's word. **Status 2026-12-06: committed `a6a245d23`, walk §625 passed 35/35, ON PRODUCTION 2026-12-06** (job 300; migration 601 among 584–604; the four policy versions renamed to 2026-12-06 before production served them). **Still owed after going live:** the stricter frame setting (§625 call 4, a ruled follow-up; no commit for it on the live branch) and a re-walk of the box. **BUILT ON DEV 2026-12-21 (committed `0f72b6078`; re-walk §710 passed 19 of 19, 2026-12-21):** the frame carries a browser sandbox (`allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation`; no top navigation, modals or forms). Measured against Instagram's real box first (`.probe/ig-spike/probe5-sandbox.cjs`): with no sandbox a script inside the frame moved the club's page away; with it the page stays, and the photo, carousel and Reel size and play as before and a link inside still opens a new tab. `allow-same-origin` is required (without it every box stays 2 px tall), and a guard test now holds the flag list. Prod: ships with the next release; no migration, no policy change.
- [x] **Track P — Your club, already built (idea 1; F7).** A separate track with its own drawing session. It shows
  whatever the site is, so it depends on no stage and gets better with each one. Starts on the owner's word (§7 C3).
  *(Drawn 2026-11-25; its 16 asks T1–T16 ruled the same day, all as recommended (§7). Build order as drawn: the
  preview marker and its build check → Prospect clubs + Make one → the marking → the room → the claim → the removal.
  Build prompt: [CLUB_WEBSITE_TRACK_P_BUILD_PROMPT.md](CLUB_WEBSITE_TRACK_P_BUILD_PROMPT.md), sessions P1–P4.)*
  *(**Closed 2026-11-26** on the owner's word: all four sessions committed, P2–P4 walked (§571, §575; P2's walk
  passed 37 of 37). Live on production 2026-11-27 (job 296).)*

**What idea 11 would do to this ladder (PROPOSED 2026-11-24; the stages above are unchanged until the owner rules):**
it adds no stage, it widens two and moves nothing ahead of Stage 1.
- **Stage 3 becomes "the photo shelf, then the site's face"** (F8 and F4 first, idea 7's surfaces as their first
  users). The coach's send and the club's inbox and pick arrive here. This is the rework guard: built as drawn before
  idea 11, Stage 3 would have made a banner upload, a team photo upload and an album upload, and the feed would have
  been a fourth.
- **Stage 4 (News) gains the feed's public half:** a post carries shelf photos, the win post is composed from the
  score, and a pasted Instagram or Facebook link shows as a post (option B).
- **Stage 9 (share kit) gains option E.**
- **Parked, no stage:** connecting an Instagram account (C) and posting to Instagram from the product.
- **Where it sits, said plainly (owner asked 2026-11-24, "I don't see idea 11 in the ladder"):** no stage of its own.
  Stage 3 = the shelf, the family's question, the coach's send, the club's pick (now the largest stage; its own
  drawing session decides one build pass or two). Stage 4 = the public half, where a club first sees the win post and
  an Instagram post. Stage 9 = the made-for-Instagram image. The Instagram post cannot ship ahead of Stage 3: it meets
  the same published promise as a photo. Stages 3 and 4 depend on Stage 1 only, so they could run before Stage 2 with
  no rework; that is option C on ask C4, and the session's recommendation stays field status second. The drawings'
  Ladder tab now names idea 11 in rows 3, 4 and 9 and in a note above the table (version 3).
- **Drawn 2026-11-24** as tab 11 of the Stage 0 page, after `/legal`, with `/ux`, `/design` and `/marketing` on the
  drawing (Progress). It changes the shape of ask A8 (C8 widens it).

**Standing rules for every build stage:** a migration is the first task, with `docs/agents/db/DATA_DICTIONARY.md` and
`npm run refresh:snapshots` in the same unit of work; the plan gate goes to `/strategy` and `PLAN_PRICING_FACTS.md`
before any gate is written (the club site rides the public site module today: League Plus and Club; team pages are
Club); a stage that changes what is collected about people, shown about them or emailed runs `/legal` before hand-off;
the demos follow the product and are curated with `/demos`, never as a build step.

## 7. Owner calls open

- [x] **Poster choices (Stage 9 follow-up) — 7 asks, drawn 2026-12-18; RULED 2026-12-18, all as recommended** (owner: *"proceed
  with your recommendations"*; page [CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html](CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html),
  https://claude.ai/artifact/MybH6d8D2AzpeVgCknkWvh). The owner's screenshot showed a big white gap on the poster; the gap was the
  window's hand-made preview (headline 44 pt on one line), not the PDF (68 pt, two lines, about half an inch above the code).
  **Ask 1** fix the preview now as a defect: it draws the PDF's own layout, so the two cannot disagree. **Ask 2** making room: the
  code steps down from 3 in to 2½ in first, then the words shrink but never below a readable floor (headline 54 pt, facts 22 pt,
  description 18 pt); past that the divisions share one summary line ("Four divisions, born 2011 to 2018"), then the description
  is cut to one line; the window says what gave way. A one-fact poster stays the shipped poster. **Ask 3** ticked at first:
  price, season dates and divisions; description unticked; early bird ticked while one runs. **Ask 4** divisions one line each,
  name and birth years in two columns; one summary line when they won't fit at a readable size. **Ask 5** the ticks and the
  club's own line are kept with the season. **Ask 6** sponsors ticked by default and may be unticked (changes q5's "always").
  **Ask 7** the choices change the poster only; the picture stays as shipped. Also ruled by the owner the same day: the club
  may type one line of its own (90 characters), printed as typed, never checked or refused; we never add a player's name or
  photo ourselves. Offered: only what the season page shows (price, season dates, divisions with birth years, the
  description); the window copies the coach's Preview development handout (choices left, paper right) with a Poster/Picture
  switch at the top, and opens on Picture on a phone. **Not decided, moved to the ideas list 2026-12-18 (owner):** the tryout poster's list (draw it, checked
  against the tryout page, before building; [IDEAS_BACKLOG.md](../IDEAS_BACKLOG.md) "Club website: the share kit"). **Ask 1 built 2026-12-18** (preview drawn from the PDF's plan); **the choices window built 2026-12-18** (session 9E, mig 664 on dev; walked §693, 25 of 25). Build prompt: [CLUB_WEBSITE_POSTER_CHOICES_BUILD_PROMPT.md](CLUB_WEBSITE_POSTER_CHOICES_BUILD_PROMPT.md) (session 9E, before 9D).
- [x] **Stage 9 (Share kit) — 10 asks q1–q10, drawn 2026-12-16; RULED 2026-12-16, all A** (owner: *"i agree with your
  recommendations in the drawings, get me the build prompt"*; page [CLUB_WEBSITE_STAGE9_DRAWINGS.html](CLUB_WEBSITE_STAGE9_DRAWINGS.html),
  https://claude.ai/artifact/4bdSc811LsNupvBT2rvZvm, tab 6). **q1** every picture this stage makes is portrait 1080 × 1350 (the
  1200 × 630 link preview stays automatic); **q2** part of the club website as sold, no new key: house league items on League Plus,
  Club and Club · Association; tryout items and the rep-win picture on Club and Club · Association; the championship picture rides the
  trophy case; a standalone Premium team's public tryout page carries its poster and picture; tournament plans out of scope; **q3**
  /legal's fixes as drawn, and a dated Privacy + Data Terms version before the first production use; **q4** the admin sees a count
  of waiting addresses only, never names or an export; **q5** poster sponsors = those the page the code opens already shows, first
  three, no foot when none; sponsors may be unticked (2026-12-18); **q6** the plain "Made with FieldLogicHQ" credit (never a link or code), on the poster under the tiles;
  **q7** pictures for a rep team's News win and any trophy case row only (no losses, no house league results); **q8** a club team's
  coach also gets "Poster and picture" from Tryouts › Set up; **q9** no "Email me" for a standalone coach's team in this stage;
  **q10** a parent's own "Take my address off" on the same card. **/legal's suggested policy sentences** (MUST 13 of the build
  prompt): Privacy §5 "A club's public page can let a visitor leave an email address to be told once when sign-ups open. We keep the
  address, the time, the words shown and the page, for the club."; Privacy §9 and Data Terms §11 "These are deleted 3 years after the
  email goes, or 60 days after the expected date (a tryout list: once the last tryout day passes) if it never does. An unsubscribe
  entry stays while the organization exists." Build prompt: [CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md)
  (sessions 9A–9D). /strategy logged q2 and q6 the same day (BUSINESS_DECISIONS 2026-12-16 "The share kit is part of the club website as sold…"; PLAN_PRICING_FACTS updated).
  **Session 9A walked 2026-12-17, 24 of 24 (ledger §687); both walk calls ruled A:** a taken-off or removed address stays off
  that club's "Email me" lists for good, the same answer either way (9B and later sessions keep it); the words the drawing
  didn't cover stand as built. Consent words shortened by the owner the same day
  ([OPENING_EMAIL_CONSENT_WORDS.md](../../agents/legal/OPENING_EMAIL_CONSENT_WORDS.md)).
  **Session 9B built on dev 2026-12-17, walked 33 of 33 the same day (§689; both calls ruled A: an admin "could not be sent"
  count, and a by-hand data copy includes the waiting addresses; the count built 17 Dec, the data-copy ruling is a procedure item):** the email (tryout at Open sign-ups, season by a 5-minute job; owner
  yes to one job every 5 minutes), the unsubscribe and the deletion clocks; migrations 657 and 658 on dev. Owner ruling the same
  day: a parent's earlier family-email unsubscribe does not block this email; FieldLogicHQ's own list still does. Production
  waits on the dated Privacy and Data Terms version (/legal's draft; its own owner go). What 9C inherits: the build prompt's
  "9B built" section.
  **Session 9C built on dev 2026-12-18, walked 31 of 31 the same day (§690; both calls ruled A: the switcher rows for the two walk
  seasons recorded as the known false alarm, and the season poster keeps the season name with no age span).** Sponsors per option
  B (the season's own, first three). Poster choices (9E) followed the same day, walked §693 25/25.
  **Session 9D (the win picture) built on dev 2026-12-18 (`5b603234a`, no migration), walked 26 of 26 the same day (§694; call 1
  ruled A: a trophy whose saved words name a player keeps getting no picture, and the block says why).** Every Stage 9 session is
  now built and walked, and on prod 2026-12-21 (job 306, with Privacy and Data Terms version 2026-12-21). Still open from
  9D: the News page's own tables run 16 px past the screen at 768. **Stage 9 CLOSED 2026-12-18 on the owner's word** ("commit
  and close stage 9").

- [x] **Stage 8 (Trophy case) — 20 asks T1–T20, REDRAWN 2026-12-06 at the owner's word; RULED 2026-12-06, all A, by the owner's Copy-summary paste (no notes)** (page:
  [CLUB_WEBSITE_STAGE8_DRAWINGS.html](CLUB_WEBSITE_STAGE8_DRAWINGS.html), https://claude.ai/artifact/8MvWsnFjJVVRRbG65VSEZN, tab 11
  with Copy summary; replaces the first drawing's T1–T15, which were never ruled). Owner's brief: both first shapes were weak for a club
  like Milton (~20 rep/select teams placing several times a year); show importance, navigate many teams and levels, pictures and News
  links, more for the admin. Recommendation A on each: **T1** its own page from an About row (the About section is gone at this scale);
  **T2** importance = finish × event level (the club picks the level); **T3** six fixed levels (National, Regional, Provincial, League,
  Tournament, House league); **T4** Champions, Second, Third or another finish in the club's words; **T5** headline band = champions at
  provincial and up, newest six; **T6** the list opens on this season, banded by level, tournaments folded after twelve; **T7** club-level
  pictures only (medal count, titles per season by level), no team ranking; **T8** coaches report ("How did you finish?" after an outside
  tournament), the club approves; **T9** one reminder two days after, plus "Waiting on coaches"; **T10** News both ways, "Also post it in
  News" starts a fixed-sentence draft; **T11** no trophy photo, the picture lives on the linked News post; **T12** our own wins offered in
  "To approve"; **T13** "Add several" from one tournament; **T14** a changed result never moves the site by itself; **T15** import past
  years from a spreadsheet; **T16** a player's name asked once (an import lists each flagged row); **T17** widen our staff's 10-day step to
  a child's name in a club's words; **T18** part of the club site as sold, no new gate; **T19** the two defects to /plan; **T20** "Trophy
  case" everywhere.
- [x] **Stage 7 (The Big Board) — 17 asks B1–B17, DRAWN 2026-12-06; VOID the same day: the owner closed Stage 7 without ruling them**
  (§6). Kept below as drawn, for the record only; nothing here is a ruling (page:
  [CLUB_WEBSITE_STAGE7_DRAWINGS.html](CLUB_WEBSITE_STAGE7_DRAWINGS.html), https://claude.ai/artifact/QXAcevAvhmDdBQPhn8A3cb, tab 12
  with Copy summary). Recommendation A on each: **B1** free on every plan, a sponsor only where today's sponsor rules allow (tournament
  from Tournament Plus up; club board from club places), a free board wears the free credit · **B2** no "biggest moments", no staff mode
  in v1 · **B3** a plain address (`/{club}/board` forwarding to the running tournament, `/{club}/{tournament}/board`), shown on the
  tournament's Public site page as a door with a code for a tablet; one press for full screen · **B4** one tournament, all its fields ·
  **B5** the clock always; "Updated 2:14 p.m."; amber "As of 2:10 p.m." at 2 minutes (scores and Live now pills stay); "Reconnecting"
  replaces the fields at 5; cleared on a takedown, re-checked every 5 minutes; back at once with changed rows ringing · **B6** the field
  board while a game is on or the next is within 45 minutes, else "Back at 1:00 p.m." with each field's next game; "First games at
  9:00 a.m."; "That's all for today / Back tomorrow at …"; "Thanks for coming" after the last day · **B7** sponsors counted once per load
  like any page (no new policy words; the board its own surface if `/db` agrees; never reloads itself) · **B8** four fields a page, 20 s
  a page; sponsor tiles four at a time, 15 s; the ticker's 0.8 s fade, none under reduced motion · **B9** an 8 px drift, 1 px a minute ·
  **B10** (push-back on "double scale") names 48–50 px, scores 64, pills 34, Up next names 36; double scale for small words; the promise
  "readable from the stands" · **B11** a long name steps down to 40 px, then keeps the first word and as much of the end as fits,
  measured, everywhere · **B12** the notice as a yellow band across the top; the sponsor band steps aside · **B13** split the build:
  pass 1 one tournament with the honest stale state, pass 2 the club's board and the house league night · **B14** fix the silent stale
  state on the board now, route the rest to `/plan` · **B15** the notice editor says it also shows on the board · **B16** rule now that a
  club-wide board is a view of pages already public, not a new door · **B17** no product noun: "Show your games on a TV" ("Field screen"
  if a name is ever needed; "Big Board" stays the plan's name). Recommended order: B1, B2, B4, B13, then B5, B6, B10, B11, B12, then the rest.

- [x] **Stage 6 (Scores that land faster) — 11 asks S1–S11, DRAWN 2026-12-04, RULED 2026-12-05: all eleven A, as recommended, no notes** (owner: "i agree with your recommendations"). Build prompt written 2026-12-05 at the owner's request: `CLUB_WEBSITE_STAGE6_BUILD_PROMPT.md` (four sessions: 6A the save's whole-platform read, 6B the cheaper check, 6C one shared check at 15 s plus the refreshes and the wider window, 6D the motion); nothing is built. Drawings: https://claude.ai/artifact/Uz5ysuszP2McAo6hzCcWvS (9 tabs; asks on tab 9 with a paste-back line). What A means on each: **S1** speed: faster checking while a game is live (the nudge as a later pass only if real crowds need it; a hosted push service and scores over the open feed are not wanted). **S2** interval: 15 s while a game is live, 60 s on an event day between games, everyone the same. **S3** build order: make each check cheaper first (remember the organization and tournament list a few seconds; a quick check of 3 or 4 tiny reads), then one shared check, then the interval (pushes back on the plan's "merge the three checks first": that saves only the installed app). **S4** no plan gate (`/strategy`). **S5** motion first pass: the quiet set (the Final pill settles, a ring on the club home's Final, standings wash + arrow, bracket slot wash, a steady ring for reduced motion), no slides. **S6** a standings row on a phone: stays put with a wash and an arrow (a calm slide only when safe is drawn as B; pushes back on idea 9's "rows slide"). **S7** widen the games check's close in the same build (stay on until every game today has its result, capped at 2 hours past the last scheduled end). **S8** a corrected (lower) score swaps at once and rings, no new word. **S9** a lost connection stays silent as G11 ruled (the "Last checked" line is B, reopens G11). **S10** add a refresh to the champions page, the Tournament Overview and the desktop My Team card in pass 1. **S11** fix the save's whole-platform games read on its own, first (prod 53 of the 1,000-row limit; nothing skipped today). Two passes: 1 = speed, nothing new on a page; 2 = motion. A walk on two real phones follows each pass.
- [x] **Stage 6 Session 6C calls, RULED 2026-12-06 (walk §629 passed; all four as recommended; Progress "Session 6C built").**
  (1) "Between games" read per game on tournament pages (the prompt's one window per day checked every 15 s through a gap):
  keep. (2) The club home keeps one window per day (no slow pace, only on or off): keep. (3) The director's screens check
  every 15 s whenever open, even before the event: keep. (4) The club home's edge hold 5 s, not 20 (more edge-to-origin
  reads): keep, and watch after release. Ruled already in this session: the Scores and Following tabs and the coaches'
  live schedule join the 15 s rule (owner, "All three join").
- [x] **Stage 5 Session 5B asks, RULED 2026-12-03 (both as recommended).** (1) **Where the privacy sentence goes:** folded into
  the not-yet-served privacy version 2026-12-02 (provisional; the release dates it its promote day), re-frozen with the sponsor
  counts sentence — one release, one version (owner 2026-11-30). (2) **How "a signed-in admin's page sends nothing" (S4) is
  known:** the club's admin MARKS the browser it is opened in (browser storage, never a cookie, never sent); that club's public
  pages in a marked browser send nothing. Known limits, said in the help: the mark stays after signing out, and a club's own web
  address is another site it does not reach. *(Said out loud: the build prompt's "the `siteEdit` pattern" does not tell a public
  page who is looking — it only marks rows for the editor's preview; no public club page reads the sign-in.)*
- [x] **Stage 5 asks S1–S18, RULED 2026-12-03 ("Stage 5 asks: all as recommended", every ask option A).** Build prompt written:
  [CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md) (5A database and counting route, 5B the page sends,
  privacy sentence and one admin line = Pass 1 ends, 5C the Report tab and one-page report, 5D event line and logo fallback);
  `/strategy` entry logged ("2026-12-03 — The sponsor report rides Sponsorships…", Decided). Nothing built. The page's Asks tab held each
  with a recommendation as option A;
  S1–S9 are needed before counting starts (Pass 1), S10–S18 can wait for Pass 2. In one line: S1 two passes, counting first;
  **S2 record page opens, "seen" (the sponsor area scrolled into view) and clicks from day one, because what a count means
  cannot change once counting starts**; S3 the link stays direct; S4 previews and a signed-in admin's page send nothing; S5 no
  off switch; S6 plain counts, no rates; S7 no new start-date field; S8 one privacy sentence as a minor version, no notice
  email; S9 words as drawn; S10 by fiscal year; S11 a Report tab on Sponsorships; S12 a printed or saved one-page report per
  sponsor, product sends nothing; S13 event page line; **S14 a team's sponsor stays on About (a team page can show the team
  photo, and the photo answer promises it is never used on a sponsor place)**; S15 same plans as Sponsorships, never a gate;
  S16 tournament-only organizers not in this stage; S17 Milton Bats' treasurer question, build as is; S18 delivery line on the
  sponsor's page not included.
- [x] **C0 — The approach. RULED 2026-11-24:** the whole-site pass goes first, started "with what we have proposed",
  and Milton Bats' feedback is added later (the owner's words: "can we start the site pass with what we havce proposed
  and add their feedback later?"). Kick-off prompt: [CLUB_WEBSITE_STAGE0_PROMPT.md](CLUB_WEBSITE_STAGE0_PROMPT.md); its
  feedback slot is where the meeting's answers go, and the asks are not ruled until that slot has been looked at.
  The rest of §6's ladder (the order after Stage 0) is still PROPOSED.
- [x] **Stage 0's 26 asks — RULED 2026-11-24 by the owner's paste-back** (before Milton's three answers reached the
  prompt's feedback slot; the owner's call, so C0's "not ruled until that slot has been looked at" is spent). The
  recommended option on 25; **A12 is B**. The wording ruled is the drawings' Asks tab (tab 16). His words where he
  added any are quoted; what they ask for is in brackets.
  - **A1–A5, A7, A10, A11: A** as recommended (fixed home order; one region in two parts; a running tournament as one
    row; one Close a place window over the Rainout; rep games marked, coach emailed; `/{club}/news` = News with a door
    to a live tournament; "Email me when it opens" to CASL, no confirmation email; trophy case = recorded rows plus
    rows the club adds, marked).
  - **A6: A** — *"we already are working on stopping this from happening in tournaments, can we ensure that all
    schedules that enter locations populate official venues? not necessarily in this project but something to work on
    separately so we don't have to worry about exceptions like this."* [Recorded against the `real-venues` project as a
    request to widen it from tournament games to every schedule (house league, rep, tournament); not this project's
    work. A6 = A stays the interim answer until that ships.]
  - **A8: A** — *"can you confirm with legal about the stance here? how do apps like instagram and facebook get away
    from posting whatever anyone wants to post and we are so restricted? its hard to show images of teams at a diamond
    without potentially having someone else in the background. these are public parks"* [→ `/legal`.]
  - **A9: A** — *"I would be interested to see the drawings of both, so when we get to this phase show both in the
    drawings before I confirm."* [Stage 3's drawing session draws the banner on a phone AND without it; A9 is
    confirmed there.]
  - **A12: B** (it loads at once; the privacy policy and the outside-services list are reworded first) — *"i want to
    have /legal review and let me know the ramifications of this decision. clearly loading at once is the better user
    experience, and the loading of images is left to discretion of the club, it is a hard thing for us to have to
    police. also it looks like so many products offer this like instagram and twitter and facebook"* [→ `/legal`: the
    ramifications.] **⟶ CHANGED 2026-11-24 to the middle path** after `/legal`'s answer (owner: "take the middle
    path"): the club's own picture shows at once from our copy of it, with "See this post on Instagram" as a plain
    link. Nothing is sent to Meta unless the visitor taps the link, so Privacy §4 and the subprocessor list stay true
    as written and the same page works for a Québec club. The picture goes through the photo rule like any shelf
    photo, which also settles A16 for these posts. Instagram's own box (likes, comments) does not show. The admin
    picks the picture as well as pasting the link (the coach has usually already sent it). Stage 4 draws the add
    window again around this; whether the link alone (no picture) is ever allowed is for that drawing.
    `docs/agents/legal/CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md`.
  - **A16: A** — *"similar thought to A12, would like to hear the legal logic behind such restrictions."* [→ `/legal`.]
  - **A13: A** — *"don't the clubs have their own terms and conditions that they need to follow? why are we policing
    things like this?"* [→ `/legal`.]
  - **C5, C6, C7, C8, A14, A15, C9: A** as recommended (one Instagram post at a time from a pasted link, connecting an
    account parked; coaches send, the club picks; one "News and Photos" permission, drawn with Team structure; A8's
    rule widens to any photo filed under a team; asked every season; a post is the unit, no Photos page; no video
    stored, unused photos removed after 12 months, allowance and gate to `/strategy`).
    **C8 SOFTENED 2026-11-24** after `/legal`'s answer to A8 (owner: "yes soften it"): "only that team in the photo"
    becomes **"the players in it are from this team; anyone else is in the background, not the subject"**. The
    coach's tick on the send window reads that way. A recognizable child from another team as a subject still does
    not show (we hold no answer for them).
  - **C1: A** (same-size tiles, lead with the season report) · **C2: A** (no public house league team page) ·
    **C3a: A** (Track P runs alongside the stages, starting now) · **C3b: A** (a prospect's club is made on production,
    unlisted, marked as our preview, removed 30 days after the meeting unless claimed in place) · **C4: A** (the
    ladder's order as recommended, field status second).
- [x] **C1 — Sponsor tiers. RULED A 2026-11-24** (above). Idea 5 is stronger with larger tiles for bigger sponsors; same-size tiles is the
  2026-10-19 ruling. Recommendation: keep the ruling, lead with the report.
- [x] **C2 — House league team pages. RULED A 2026-11-24.** A public games-only page per team is where a team's sponsor would show. On
  2026-11-22 the owner kept a team's sponsor on About only ("there is no public team page").
- [x] **C3 — The demo ruling. RULED 2026-11-24: C3a A, C3b A.** Idea 1 puts a club demo ahead of "the demo comes after launch". Recommendation: move
  it up as Track P; it is the only item that changes a prospect's first minute. *(Stage 0 split it: **C3a** move it up,
  yes/no; **C3b** where a prospect's club lives: on production, unlisted and claimed in place (recommended), or on dev
  with a copy into production at claim.)*
- [x] **C4 — The order of the ten. RULED A 2026-11-24.** §5's order is a recommendation; the corrected ladder is on the drawings' Ladder tab.
- [x] **Stage 0 shape asks, A1–A11** (RULED 2026-11-24, all A; see the first item of this section): A1 the
  home's order (fixed: Open now capped at two rows → games → News); A2 one region in two parts; A3 a running tournament
  as one row; A4 one Close a place act over the Rainout; A5 rep games marked, not moved; A6 typed-place games listed
  unticked; A7 `/{club}/news` = the club's News page with a door to a live tournament; A8 a player photo only while
  everyone in it has said yes; A9 the banner stays computer-only (keeps 2026-10-20); A10 "Email me when it opens"
  built to CASL, no confirmation email; A11 the trophy case holds recorded rows plus rows the club adds, marked.
- [x] **Idea 11's ten asks are on the drawings' Asks tab** (tab 16, group "The club's feed"), RULED 2026-11-24, A
  each time except A12 (B): C5, A12, A16, C6, C7, C8, A13, A14, A15, C9. The wording there is the current one; the five
  calls below are as first written and are kept for the reasoning.
- [x] **Idea 11's calls, C5–C9** (added 2026-11-24; RULED A 2026-11-24, in tab 16's wording):
  - **C5 — Instagram on a club's page: how far.** Recommended: paste one post's link, chosen by the admin, shown in
    News with the caption off (§5.1 option B); connecting an account parked until a second club asks; no third-party
    widget. A pasted post is the club's own publication on Instagram, shown on a site that promises no child is named,
    which is why the caption is off by default; `/legal` reads it, with Meta's script loading for every visitor.
  - **C6 — Who sends, and who publishes.** Recommended: any coach or team staff sends for their own team; nothing
    reaches the public until the club picks it; the sender sees what became of it. The other option: a coach publishes
    to their own team's page with no club pick.
  - **C7 — A "can post, nothing else" permission.** Today only the owner or an admin may change the site. A club's
    social volunteer is usually neither. Recommended: yes, one narrow permission for news and photos, drawn with the
    Team structure project's people work so there is one set of permissions.
  - **C8 — A recognizable child in a win photo.** Stage 0's `/legal` read says a news photo shows no recognizable
    player; the photo this club is asking to post is exactly that. Recommended: ask A8's rule widens to every photo
    filed under a team (it shows only while everyone on that team's roster has said yes; a missing answer is no;
    withdrawal hides it at once), and a photo filed under no team shows no recognizable player. `/legal` before it is
    drawn. **The rep door comes first** (§9): rep teams are the ones with wins and trips, and if a rep family has no
    place to answer the question, no rep photo ever shows.
  - **C9 — How much a club may keep, and video.** Recommended: no video is stored (a link to where it was posted);
    a storage allowance and the gate are `/strategy` calls against `PLAN_PRICING_FACTS.md`.

- [x] **Club events in the end state, E1–E9 — RULED 2026-11-25 (owner pasted "E1: A … E9: A", all nine as
  recommended).** Wording as on the events drawing's Asks tab
  ([CLUB_WEBSITE_EVENTS_DRAWINGS.html](CLUB_WEBSITE_EVENTS_DRAWINGS.html), tab 10). Each is option A:
  - **E1** an event on the home: one row per event, an Open now row while its sign-up is open, otherwise a "Coming
    up" row in the home's News part; never both.
  - **E2** the News page opens with "Coming up" (every public event), then the posts; the News tab shows when there
    is a post OR a coming event.
  - **E3** no Events tab (the phone row already scrolls past its fifth tab; News makes six); Board Ready 8A stays withdrawn.
  - **E4** one page per public event, lighting News; its address is the shareable sign-up link; after the event an
    old link reads "This event has ended" with a door on.
  - **E5** if Board Ready Stage 5 ships first, it builds the event page and the Open now row to this drawing; events
    with nothing to sign up for travel by link until Stage 4; a champs day's games join its page with Stage 1.
  - **E6** a champs day is one Today row opening the champs page (A3's pattern); the day after, one Latest results row
    opening the season's schedule for that day.
  - **E7** Close a place lists the club's events at that place, each opening in Events; nothing moves by itself.
  - **E8** an event is a sponsor place: a line on its page, counted in the season report.
  - **E9** this project's Stage 3 owns the one photo question; camps and clinics ask it in place of Board Ready's
    12A; a photo filed under a camp follows the team rule; `/legal` settles required versus optional. **Owner
    2026-11-25: "legal now".** `/legal` answered the same day
    ([CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md](../../agents/legal/CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md)):
    optional, neither picked, blank = No (reverses the Stage 0 drawing's required mark); its five owner calls are
    P1–P5 on the events drawing's asks tab, **RULED 2026-11-25: all five A, as recommended, no notes** (owner
    paste-back: P1 A · P2 A · P3 A · P4 A · P5 A). In the asks' own words:
    - **P1** optional: two choices, neither picked, a blank answer counts as No (the Stage 0 drawing's required
      mark is corrected under it).
    - **P2** one Yes covers the club's public website AND its own social media pages, both named in the question;
      never posters, share images, sponsor places or downloads.
    - **P3** a camp Yes and a team Yes are separate answers, each read only for its own program, and only for
      accepted sign-ups.
    - **P4** the photo answer stays changeable after the answers-closed lock for as long as Your sign-up works; the
      website hides the photo at once and the club takes down its own posts; a club may record a written change,
      marked "recorded by the club".
      *(2026-11-29: the Terms duty behind "the club takes down its own posts" was removed; photo drawing review §14.)*
    - **P5** fixed words, versioned with each answer; a club can't edit them.

- [x] **Club events on the schedules people read (owner question 2026-11-25; drawn the same day as tab 10 of the
  events drawing; asks E10–E12 RULED 2026-11-25: all three A, as recommended, no notes** (owner paste-back: E10 A ·
  E11 A · E12 A)**).** Owner: *"will we
  be able to link club events with certain calendars like house league and rep schedules? there might be an internal
  banquet for all rep teams, or champs day is a part of house league so users will want to see that all in the same
  schedule. has that been ironed out?"* **Settled already** (Board Ready §5 Stage 5 rulings 3, 5, 7 and 10): the club
  calendar carries club events as a fourth program; a champs day names a house-league season and gathers that day's
  games under it, one block that opens to them; the family app (built with it) lists coming events below the family's
  teams and says when their child plays. **Not settled:**
  - (a) *A champs day on the house-league season's own public schedule.* Its games are there already, with no word that
    the day is champs day and no door to its page. This project's (what shows events); fits Stage 1, which already
    gives the house league pages their refresh.
  - (b) *An event for part of the club* (every rep team; one house-league division). "Shown to" is Everyone or Club
    staff, with "Our families" only once the family app is on; "Who it's for" holds birth years for camps. An internal
    rep banquet today is Club staff plus a Communications message. Board Ready's (it owns who an event is for).
  - (c) *A club event on a club rep team's schedule* (the public team page is games only, §3; the coach's own schedule
    is the coach's, D3 and the coach books ruling). Neither project has it; an owner call.
  Owner 2026-11-25: "yes draw the tab now". Recommended A each time, and ruled A each time the same day:
  - **E10** (a), this project's: a band over a champs day's games on its season's schedule, in every division tab that
    plays that day ("Champs day", its name and place), opening the champs page; it stays the day after with no door.
    Into Stage 1's page.
  - **E11** (b), Board Ready's to record: "Also on these schedules" in its event window (None · a house league season,
    all divisions or some · rep teams, all or some). It decides where the event is listed, never who may see it
    ("Shown to" still does). An Everyone event for a season is a row in its week on that season's public schedule.
  - **E12** (c), owner call: a read-only row on each named club team's schedule in the coaches portal, "From the club ·
    Club event" (the pattern of the club's practices, Club Tier 11a, the shipped exception to D3), opening the event
    with "Ask the club"; never on the public team page; the team's families see it only if shown to Everyone or, with
    the family app, Our families. Built by Board Ready Stage 5 beside the calendar.
  Code facts the drawing rests on: the public house league schedule groups by week with a Today line and has no
  whole-day label (rainouts never show there); the coach's schedule shows club practices "From {schedule} · the club’s
  schedule"; the signed-in family pages read the team's schedule (so E12 needs its staff-only rule); the club calendar
  has three programs today and no club-level kind.

- [x] **Track P — 16 asks T1–T16, RULED 2026-11-25: all sixteen A, as recommended, no notes** (owner paste-back:
  T1 A · T2 A · T3 A · T4 A · T5 A · T6 A · T7 A · T8 A · T14 A · T9 A · T10 A · T15 A · T16 A · T11 A · T12 A ·
  T13 A). Two things the A answers do not settle, said on the asks themselves: **T11** rules the behaviour (removed by
  itself nightly); the production job is shared automation and is built only on the owner's word in the session that
  builds it. **T13** is ruled, but its one email cannot send until the mailing address below exists.
  Drawn 2026-11-25. Page: [CLUB_WEBSITE_TRACK_P_DRAWINGS.html](CLUB_WEBSITE_TRACK_P_DRAWINGS.html),
  published https://claude.ai/artifact/Tx3So1rUqL6shn7CzM93Zr, tab 9 with a paste-back. (Named T, not P, because the
  events drawing's photo calls are P1–P5.) Ruled A on each: T1 one preview marker read by every count, list,
  search and email, held by a build check · T2 the owner only makes one · T3 the public site only, no people · T4 one
  fixed sample, every name made up · T5 one tournament game live at the meeting time, the owner types its score · T6 5
  open at once · T7 the claim code on the room card, never emailed · T8 keeps name, address, logo, colours, sport and
  line; clears all sample in one all-or-nothing step · T14 cleared at the press · T15 masked claimant + undo until a
  plan starts · T16 the Terms §3 paragraph and Privacy sentence ride the next Terms version · T9 exactly Start a club's
  plans, trial and checkout · T10 a customer from the claim day · T11 removed by itself nightly (a new production job,
  the owner's word in that session) · T12 "This preview has ended" for 90 days, then not-found · T13 one email, to the
  person met only. Recommended build order: T1's marker → Prospect clubs + Make one → the marking → the room → the
  claim → the removal. **Owed from the owner, not an ask:** a mailing address (`FIELDLOGICHQ_SELLER_MAILING_ADDRESS`
  is `''` by his 2026-11-17 ruling); T13's email cannot send without one.
- [x] **Stage 2 (Close a place) — 17 asks K1–K17, RULED 2026-11-25: all seventeen A, as recommended, no notes**
  (owner: "Agree with all recommendations. Can you make the build prompt?"). K11 is A, not B: Reopen does NOT put back
  the games that haven't started. Drawn 2026-11-25. Page:
  [CLUB_WEBSITE_STAGE2_DRAWINGS.html](CLUB_WEBSITE_STAGE2_DRAWINGS.html), https://claude.ai/artifact/N332KzJg8NgFJb4oZvJhwM
  (tab 10, paste-back). Build prompt: [CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md). Ruled A
  on each, in its wording: **K1** the Rainout's people (owner, admin, house league admin) close and
  reopen; others' programs show as counts with no door · **K2** a whole place or one diamond · **K3** Day + Until; the
  strip from the press ("closed tomorrow"), gone by itself after Until · **K4** one strip box, a line per place, then the
  club's own notice · **K5** a closure sends at once (no hold) · **K6** scored games never listed; a started game listed
  unticked, "Started at 9:00 a.m." · **K7** typed places found by the place's name inside the text, any case; unticked;
  "Link both" tells no family · **K8** no wait on R4; a no-places state opens the Venue library · **K9** the rep mark on
  the coach's schedule and game sheet, the public team page, the family schedule and the home; cleared by the coach's
  move or cancel, or Reopen · **K10** the coach email in /legal's fixed words, at the press, "{Club} via FieldLogicHQ",
  admin reply-to; no head coach = other coaches, none = the result says so · **K17** "Needs a new date" at the top of
  the public schedule while it holds a game postponed in the last 7 days (every Rainout) · **K12** no strip on a
  tournament's pages · **K13** every tournament playing that day listed; the Rain delay opens on that day with the
  place's diamonds · **K11** Reopen: strip and marks down, one line to each marked game's coach, games stay waiting
  (B adds "put back the games that haven't started") · **K16** the strip in fixed words only · **K14** League Plus,
  Club, Club · Association on the places gate, no new key, replaces the Rainout everywhere · **K15** the house league
  "Rainout" button opens Close a place on that season's places that day; "Rainout" one word everywhere. Milton's
  three answers were not in when drawn.
  - **K15 amended, owner 2026-11-26** ("not a huge fan of the format of this link … why is it called rainout in house
    league and close a place in the dashboard and venue library?", then "go ahead and build it"): the house league button
    is named **"Close a place"**, keeps its rain-cloud icon and still opens on that season's places that day. All three
    buttons (house league schedule, Venue library, Overview) read the same words with the same icon. On the Overview the
    underlined link beside This morning is now an outlined button at the right end of the page's first heading (The club
    today; This morning for those without that band), and it opens the window on the Overview. "Rainout" stays one word
    where it still appears (the older held Rainout's banner, help search words).
  - **K3's two lists became calendars, owner 2026-11-26** ("we don't need a time follow up, just do the calendar
    swap"): Day and Until are the product's date field, with the same limits and defaults; the second is labelled **"Until
    the end of"**. A closure stays whole days; part-of-a-day closing is not wanted. Then, "yes" the same day: while Until
    matches the Day, changing the Day moves both; a longer range the admin picked keeps its last day while the new Day
    allows it.
- [x] **Stage 2 follow-up (close several places in one press) — 8 asks M1–M8, RULED 2026-11-26: all eight A** (owner:
  "all A, go ahead and get the build prompt"). Raised by the owner on the built window ("should this not be multi select
  for the parks?", then "did we cover the scenario if 2 out of 3 diamonds at a park are closed?"). Drawn 2026-11-26.
  Page: [CLUB_WEBSITE_STAGE2_PLACES_DRAWINGS.html](CLUB_WEBSITE_STAGE2_PLACES_DRAWINGS.html),
  https://claude.ai/artifact/6DBZd4dZaLwLMBnJA4TYps. Build prompt (Session 2D):
  [CLUB_WEBSITE_STAGE2_PLACES_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE2_PLACES_BUILD_PROMPT.md). Ruled A on each, in its
  wording: **M1** a dropdown with ticks, and a row under it for each chosen park · **M2** from the schedule, the season's
  parks already chosen, removed with ✕ · **M3** from the Venue library, nothing chosen · **M4** Day and Until above the
  parks · **M5** All our fields replaces the parks with one line and locks the other ticks; removing it brings them back ·
  **M6** the limit of 10 stays and the dropdown says so · **M7** on a phone, a bottom drawer with large rows and Done, for
  places and diamonds · **M8** several diamonds at one park ticked and closed in one press (a small database change).
  **M8 replaces K2's "two diamonds = two closures".**
  - [x] **D1, RULED 2026-11-26: A** (owner: "D1 A, add it to the prompt"): a ticked game with no diamond recorded, when
    two or more of that park's diamonds close, keeps its mark until every one is reopened, and the words name the park.
    (B was: the first diamond owns it, as today.)
  - [x] **Session 2D BUILT and committed 2026-11-26; walk §577 passed the same day, 45 of 45.** The owner said yes to the
    recommendation the build session put before code ("yes to the recommendation, go ahead"): D1 by **marking every
    matching closure** (mig 549: one mark row per closure the game is at; nothing written at Reopen), and the surfaces
    the drawing did not show: the result "2 diamonds at Lions Park closed" and "Reopen them"; Reopen counts only the marks
    that come off and adds "1 rep game stays marked while Diamond 1 at Lions Park is still closed…"; the Venue library
    keeps a row per diamond; the Overview's **Places closed counts parks** ("2 diamonds at Lions Park"); Changes to send's
    waiting banners unchanged; the Rain delay line and the rep email say the park ("2 diamonds at Lions Park"), the
    email lists a D1 game once, and the last reopen says "the diamonds at Lions Park that were closed" reopened (/legal 2026-11-26, its words; passed otherwise). Mig 549 proved by a rolled-back dev dry
    run (T1–T16, 35 of 35), then **applied to dev 2026-11-26** at the owner's word ("apply 549 to dev"), twice, read back,
    35 of 35 on the applied schema; snapshots refreshed. Found in the build: the house league "Place closed" reason read
    (`leagueClosureReasons`) has no caller, so D1's words have no house league surface to change. Two defects fixed with
    it (an empty choice left the old games and an enabled button; a day the season uses no place left the old day's
    parks). **⚠ Open for the owner (raised before code, not decided):** two SEPARATE presses on two diamonds of one park
    behave differently from one press — the second lists the no-diamond game again, unticked, and covers it only if
    ticked again (its coach then gets a second email); left unticked, reopening the first diamond clears the mark and
    tells the coach, though the other is still closed. **RULED 2026-11-26** (owner: "i agree with the
    recommendations"), as recommended: two separate presses behave as one press does. The game stays marked until both
    diamonds reopen, with no second email. Not built.
    **Close-out, 2026-11-26** (owner: "give me the prompt for simplify, review, design, publish the walk then commit"):
    **/simplify** applied (one title in the phone drawer, one home for the 10-entry limit, the window's reads no longer
    load the closed rows, dead helpers removed). **/review** (high-risk, five readers) applied: only the admin's own
    ticks are remembered (the window's own tick had been carried, so narrowing a park left a "maybe" game ticked); one
    cancellable re-read after a refusal; **Reopen now reads whom to tell after the stamp and claims a game's marks
    together** (two diamonds reopened at once had told nobody; Reopen pressed again on an earlier diamond emailed twice),
    pinned by `place-closure-reopen-told.test.ts`; a closure past its last day holds nothing; the Reopen window, the
    Rain delay line (several parks: "Their diamonds") and the help's one-email sentence corrected. **/design** against the
    drawing applied (the open Places list was cut off in the short window; a "Typed" line under a game picked from the
    library). Mig 549 unchanged. Left, for the owner to know: a typed rep game naming two closed parks is marked by both
    (changing it edits 549); a tournament's Rain delay picks every diamond linked to the park (older: diamonds link to a
    park only); Close and Reopen check the role, not a person's module switches (older); a mixed Reopen email names the
    one diamond (built so); past four lines the strip's "And N more places" counts diamonds; `leagueClosureReasons` has
    never had a caller and can be deleted in a later tidy-up; the house league band heading in the window wraps (older).
    **Walk §577** published (five walks, 45 steps; the seed's new `--places-walk`):
    https://claude.ai/artifact/NSxAyvXrBcjaDXcsNxNSXr.
    **Window polish, 2026-11-26** (owner, from the running window: "let's just make the modal the same height", then
    "go ahead and build it" on the row suggestion): at a desk the window holds one height while it is filled in; each
    game's row now has **Game · Time · Place** columns (division under the teams, the day and "Started" under the time,
    the diamond under the park) in place of the drawing's one dotted line (note 6 and tab 2); a group heading runs
    across the table, which closes the wrapping band heading above. Then "Tick it to call it off mid-game." came
    off a started game's row (owner: "the \"started\" is enough to know it is mid game"). **/simplify and /review run
    and applied 2026-11-26** (owner: "go ahead with simplify, review and commit"): top-aligned rows are the table's own
    setting; under "All our fields" a game at a hand-typed place shows what was typed, where Place was blank; the help's
    search words lost the removed sentence. Left as built: on a phone the park name is not bold and the typed line and
    "who is emailed" note are one ink step fainter than before.
  - [x] **Closed places, summarized — 6 asks S1–S6, RULED 2026-11-26: all six A** (owner: "I agree with your
    recommendations, get me the build prompt"). Raised by the owner on the running site ("can the site warnings be
    smarter and better at summarizing?", "same problem in the admin", "draw it up"). Build prompt:
    [CLUB_WEBSITE_STAGE2_SUMMARY_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE2_SUMMARY_BUILD_PROMPT.md). Page:
    [CLUB_WEBSITE_STAGE2_SUMMARY_DRAWINGS.html](CLUB_WEBSITE_STAGE2_SUMMARY_DRAWINGS.html),
    https://claude.ai/artifact/WAAu5RtuYUsZw95GGjBXoh (tab 7). **S1** a wider closure speaks for a narrower one on the
    site · **S2** one day heading, a row per park · **S3** long lists open in place · **S4** one Venue library box, a
    row per park and dates · **S5** reopen a park's diamonds in one press, one email per coach · **S6** reopening all
    fields offers the ones closed on their own (A on each). S1/S2 replace **K4**'s line per place; S4
    replaces 2D's row per diamond. S5/S6 are new server behaviour; any combined coach email goes to `/legal`
    before the build. **Defects found, in the code and not pressed:** Reopen says "Your site stops saying it's closed"
    (and then "no longer says") while another closure still shows it; reopening all fields never names closures that
    stay; the Venue library tags a park "Closed today" when only a diamond is closed; "And N more places" counts
    diamonds and has no way to see them.
    **⚠ The same build also carries the two Close a place changes ruled 2026-11-26** (owner, to putting them in it:
    "yes go for it"); the build prompt must include both: (1) **the no-places window offers "All our fields"** to owners
    and admins, and to the house league admin from the schedule's button (§9, C), and opens without shrinking; (2) **two
    separate presses on two diamonds of one park behave as one press** (the Session 2D item above): a game with no
    diamond recorded stays marked until both reopen, with no second email to its coach.
    - [x] **Session A (S1–S3, T1) BUILT 2026-11-26, committed `c69281249` + `ea0ce27d3`; walk §578 passed
      2026-11-27, 36 of 36** (owner: "Build it as written",
      on the gate's four proposals). The club site: a wider closure (every place; a whole park over its diamonds, by the place id) speaks
      for a narrower one with the same days; one day heading and a row per park ("Lions Park: Diamond 1 and Diamond 2",
      "all diamonds" only when every facility is a diamond, else the name alone); past five rows four show and "Show N
      more places" opens the rest; the small line counts what shows. The Close a place window previews the strip itself
      (what shows plus the choice; "until the end of {day}" only when every row ends then) and says "Your site won’t
      change. It already says …" when a wider closure, or the same place pressed again, already says it; the result
      reads the same. T1: with no places, the window offers one unticked "All our fields" row to an owner or an admin,
      and to a house league admin from a season's schedule; the server decides (the frame's offer and the press ask one
      rule, which also checks the season is the club's own). The cover rule is one pure home for Session B. Help: the
      close-a-place "Your site" entry, the All our fields step, the league-admin FAQ, search words. Design log S1–S6.
      /simplify, /review (fixes: a failed "all diamonds" read no longer hides the strip; the same place pressed again
      reads "won't change"), /legal (no MUST-FIX, review file updated), /design (one fix: the preview wears the club's
      face) run. **Owner calls from /review:** the season a house league admin names is checked only to be the club's
      own, not live; a club whose places are all archived counts as having none. **Both RULED 2026-11-27, as
      recommended** (owner: "go ahead"): a finished season no longer counts (built and committed the same day: the season
      must be the club's own and not finished, as on the screen); archived places stay as they are. Walk: Owner QA Ledger §578
      (https://claude.ai/artifact/75dUJv6ekaeV2ZH2YJLRtR, 36 steps, `CLUB_WEBSITE_STAGE2_SUMMARY_A_WALK.html`).
    - [x] **Session B (S4–S6, T2) BUILT 2026-11-26, committed 2026-11-27; walk §579 passed 2026-11-27, 49 of 49**
      (owner: "Build as you've written", on the gate). The Venue library:
      one "Closed places" box, a row per park and dates over two plain lines (the later dots ruling replaces the drawn
      dotted titles), each game counted once; with all fields showing, the others sit under it behind a tinted band; a
      venue tag reads "Closed today" only for a whole park or all fields, else "N diamonds closed today". Reopen: a park's
      diamonds ticked in one window (one press, one email per team per coach); a covered closure asks "Remove … own
      closure?" and says the place stays closed; a wider row names what stays closed on its own with one unticked "as
      well"; every site sentence is the strip itself minus what is chosen. T2: a rep game a showing closure already marks
      is listed "Already marked", never ticked, and marked again with its coach already told (mig 551). Gate rulings
      beyond the drawing: T2 covers ANY already-marked game, not only the no-diamond one; a park's diamond nests under its
      whole-park closure when there is no all-fields closure and the days overlap; no migration for S5 (so a part failure
      tells the coaches of what did reopen and names what didn't). /legal passed the combined reopen email (MUST-FIX
      built: the game's own place is named while something inside stays closed). /simplify and /review applied (12 defects
      fixed). /design (2026-11-26), applied: the windows never say the site goes quiet while another closure still shows;
      a part failure's result reads the site over what did reopen and is titled "Partly reopened"; "1 coach was emailed";
      one postponed game speaks of "its families"; the covered window and its result say nothing about new dates (as
      drawn); two closures of all fields read "this closure of all our fields"; the ticks are the send windows' rows; the
      band is tinted; the button reads "Reopening…"; two presses in one minute read as one time.
      **Left:** rare races (a team place renamed mid-press fails the press; a second press stamps a game "told" when the
      first press's email failed, and that first press's retry tells the coach); the phone's "Not changed here" count
      omits already-marked games; the counts blink while a new tick is read. **RULED 2026-11-27** (owner: "go ahead", on the recommendation): an
      "Already marked" row no longer repeats the heading's words and shows the game's time on its own line (with its day
      on a several-day closure). Walk: Owner QA Ledger §579
      (https://claude.ai/artifact/P6x4zBKVSqSZFa58WscZZ7, rewritten 2026-11-27 for reopen several: 49 steps, `CLUB_WEBSITE_STAGE2_SUMMARY_B_WALK.html`); §578's Reopen steps rewritten for the new windows. Mig 551 is on dev (applied 2026-11-27, owner "apply the db step"; the rolled-back
      check passes 38 of 38) and goes on prod after 549, before the promote.
    - [x] **Reopen several, from the running box — BUILT and committed 2026-11-27; walked in §579 (walk D), passed
      2026-11-27** (owner: "why can't I reopen on one
      click? … would like the option to easily reopen 1 or many. also need the option to reopen something I set to be
      closed tomorrow", then "build it as sketched"). The Venue library box: a heading per day, soonest first; a tick per
      row and per day heading when two or more rows show (nothing ticked to start); "Reopen N places" in the box's
      heading. One ticked row opens that row's window, two or more one new window (what reopens, what the site will say,
      one email per team's coach). The venue table adds "Closed tomorrow". No new server behaviour, email words or
      database step (the one-set reopen door of S5 serves it). Replaces S4's order and its days on every row. **Two fixes
      the owner added (“go ahead”):** a new closure shows straight after its press (the two “showing” reads no longer
      compare its start with the web server's clock, which on dev ran 0.7 s behind); the by-venue permit read works again
      (unnamed join, ambiguous since mig 487 — **production carries the same failure**: venue windows' permits, Outside
      the permit lines and the permit form's day check say nothing there until this ships). /simplify, then /review (high
      tier, four lenses) applied: a row never sits under a wider closure that starts later; with something staying closed
      the several window asks “Reopen what you ticked?” and counts nothing; “Stays closed” gets a line per reason; over
      100 closures says to tick fewer; ticks clear when the box re-reads; day headings and row buttons read correctly to a
      screen reader; the coach's reopen email no longer names a park as reopened while a diamond there is closed on a
      listed day (/legal file updated). **Left (older):** “your site doesn’t change” can be untrue when the same place was
      pressed twice for different days; a failed re-read empties the box; the venue window's permit rows are dot-joined
      (visible again now the read works).
- [x] **Stage 1 (game day on the club home) — 11 asks G1–G11, RULED 2026-11-25: all eleven A, as recommended, no
  notes** (owner paste-back: G1 A · G2 A · G3 A · G4 A · G5 A · G6 A · G7 A · G8 A · G9 A · G10 A · G11 A). G6 is A,
  not D: no "Updated" time line. Drawn 2026-11-25. Page:
  [CLUB_WEBSITE_STAGE1_DRAWINGS.html](CLUB_WEBSITE_STAGE1_DRAWINGS.html), published
  https://claude.ai/artifact/Y8yvdP4H5dzAhDiEtG6TdL (tab 9, paste-back). Ruled A on each, in its wording:
  **G1** no look-ahead on a day with no games (the part is absent) · **G2** Latest results holds today and two days ·
  **G3** no filter chips in Stage 1 · **G4** four rows a band in a stated order (tournament or champs day first, then
  time, then house league by division from the youngest, then rep, then place), the rest open in place, a link to the
  season's own schedule when a band is capped · **G5** a rep team's away games show · **G6** schedule, standings and
  season page check every 30 seconds from half an hour before the day's first game to the end of the last window, the
  home's games part the same (D = A plus an "Updated 10:15 a.m." line) · **G7** one live rule for all three programs
  (house league "Score after the game", then "No score yet" in Latest results; rep the coach's running score), the rep
  "T 4–2" defect fixed first · **G8** stacked rows in the 540 column on a computer (the prompt asked for one-line; the
  layout standard's R6 says stacked under 600 px) · **G9** the Tournaments card says "Games today", not "Live now" ·
  **G10** no change to who makes a rep team public; the site editor says how many show · **G11** a failed first read
  shows "Games can't be shown right now…" with a link and Try again, all or nothing; a failed check says nothing.
  Milton's three answers were still not in when he ruled (the asks tab said so). E10 (a champs day band on the season's schedule) is
  drawn on tab 5 at its recommended A and is ruled on the events drawing, not here (ruled A there, 2026-11-25).
- [x] **Stage 3's three tensions and the location fix — RULED 2026-11-27, as recommended** (owner: "as recommended, and yes
  build the location fix first"), on the Part 1 walk's findings (Progress 2026-11-27):
  - **T1 what shows publicly:** Stage 3 builds in **two passes**. Pass 1 shows nothing new in public: the new Privacy
    Policy and Data Terms wording, the shelf, the family's question, the rep door, the coach's send, the club's pick and
    take-down. Pass 2: the first public places, a rep team page's team photo and the banner. **The rep door:** the photo
    question is asked on the rep tryout form, plus a written yes the club records itself (P4's "recorded by the club"),
    until the guardian tier is switched on.
  - **T2 albums per event:** drawn to A15 (a post is the unit, no Photos page). What idea 7 loses is a gallery a visitor
    browses; the event grouping lives on in the club's "Photos to look at" and in a News post holding several photos from
    one event (Stage 4).
  - **T3 the "News and Photos" permission:** drawn in this stage, as one club-site permission beside the coach's existing
    grants, a shape Team structure absorbs (its model is a level limit, a different axis). The board's "finishes after
    Team structure" stands.
  - **The location-data fix (§9) is built first, on its own.** Built 2026-11-27 (Progress); committed `9e751cbcb` 2026-11-27 (owner: "yes commit the location fix").
- [x] **Stage 3 (photos) — 25 asks, RULED 2026-11-27: all as recommended** (owner: "Stage 3 asks: all as
  recommended"): **A9 = B** (the banner shows on phones too, as a 130px band; this replaces A9 = A of 2026-11-24), the
  other 24 = A, in the wording below. Drawn 2026-11-27. Page:
  [CLUB_WEBSITE_STAGE3_DRAWINGS.html](CLUB_WEBSITE_STAGE3_DRAWINGS.html),
  https://claude.ai/artifact/5Ru27Gr32MnaQ5vde4BGuH (tab 12, paste-back). Recommended A on each
  except **A9 = B**. Milton's three answers were not in when drawn. In the page's wording, recommendation first:
  - *The site's face:* **A9** the banner on a phone: B a 130px band on phones too (recommended now; A keeps phones
    leaving it out, ruled 2026-11-24 "before I confirm") · **F1** the team photo under the team's name on a phone, top
    of the side column on a computer · **F2** only a photo filed under no team (nobody recognizable) may be the banner ·
    **F3** one team photo per team per season.
  - *The family's question:* **W5** families who signed up before the question answer on Your sign-up; we send nothing
    · **H1** the house league card goes on the form in Pass 1 (B: hold it until News).
  - *The rep door:* **R1** the tryout answer counts if the player is accepted onto that team; owners and admins record a
    written answer or a written change ("Copy the question", "Recorded by {name} on {date}"); the News and Photos holder
    sees but does not record (legal S2) · **R2** the Answers view lists rep teams only in Stage 3 · **R3** a rep family
    changes its answer by writing to the club, which records it (B, a change link in the tryout confirmation email,
    would reopen BD 2026-10-29's "no new sent links").
  - *Sending and choosing:* **W1** the club says who is in a photo at the pick: the whole team, call-ups included,
    counts until someone unticks a player who isn't in it (every untick keeps who and when) · **W2** every staff member
    sends by default, a "Send photos to the club" row on the staff sheet the head coach can turn off · **W3** four
    labels (A team photo, A win, A tournament trip, A club event; Stage 0's "a thank-you to a sponsor" dropped, P2) ·
    **W4** waiting photos show by the sidebar count and oldest first; nothing emailed.
  - *Take-down:* **D1** the club deletes or keeps; the team's coaches take off but can't put back (it lands in the club's
    Photos as "needs your decision"); a parent emails the club or changes their own answer · **D2** the parent's line
    under every team photo with the club's email; a club that shows no families' email shows no photos.
  - *Storage (/strategy; not Stage 2's S1–S6):* **S1** the shelf rides the public site's plans, no new key · **S2** team
    page photos on Club and Club · Association only · **S3** 2,000 photos per club on every plan · **S4** full refuses new
    photos with a plain line and never removes one that shows; a lapsed plan keeps the 12-month clock.
  - *Legal:* **Q1** new Privacy, Data Terms and Terms versions with the Privacy §13 email before any photo shows; photo
    features behind a switch until then · **Q2** private storage, served after a check on every request · **Q3** a photo
    held by a No clears after 90 days · **Q4** adults are background only unless they chose to show themselves · **Q5**
    owners, admins and News and Photos see which player holds a photo back (legal accepted the widening from "admin
    only" on the finished drawing) · **Q6** a parent who writes to us: forwarded, and our staff take the photo off if the
    club hasn't acted in 10 days.
- [x] **Stage 3 Session 3E (the club's side) — 14 asks, RULED 2026-11-28: all as recommended** (owner: "Stage 3E asks:
  all as recommended"). Drawn 2026-11-28 at the build prompt's gate (the Answers list and recording at 390, the Q6 door),
  read by /design and /legal (§12 of `docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md`) and corrected before
  the owner saw it. Page: [CLUB_WEBSITE_STAGE3E_DRAWINGS.html](CLUB_WEBSITE_STAGE3E_DRAWINGS.html),
  https://claude.ai/artifact/Y4BFCvBZm3KuM9kgsHfEyJ (tab 5). All A:
  - *The Answers list:* **A1** a phone row is the name with "{date} · {how it came}" under it, no answer chip (the band
    says it) · **A2** one team at a time, picked with the olive team pill whose menu gives each team's no-answer count,
    opening on the team looked at last · **A3** the computer table drops its Answer column (Player, How it came, Date) ·
    **A4** a no-answer player's line is one the record can back: "Left blank on the tryout form", "No tryout this season"
    or "Call-up" (the roster stores a returning player and a coach's add the same way, `source = admin_manual`).
  - *Recording:* **A5** an optional email box ("Leave it blank for a paper answer"), keeping Privacy's "name and email"
    sentence true · **A6** neither answer picked to start; the foot says what's missing (narrowed 2026-12-01, owner: the line never lists the tick, whose box sits right above it; it is grey, not amber) · **A7** "Copy the question" copies
    a roster question line ("Photos that include your child, on the {team} for {year}"), the approved paragraph, the
    optional paragraph /legal requires ("This is optional. If you don't reply, or you reply No, photos that include your
    child won't be shown. It makes no difference to your child's place on the team. You can change your answer any time by
    writing to {Club}.") and a reply line, all stored with the question's version; /marketing reads the new words once
    before the walk · **T1** the tryout note becomes "The coaches and evaluators never see it while the team is being
    picked.", in the question's words (a new version) and the matching Privacy line (2027-01-11, unserved), sha and notice
    key moved together.
  - *Our staff's take-down (Q6):* **Q6e** the club is told on its own Photos screen (a notice at the top of To look at,
    counted in the sidebar); nobody is emailed, so Privacy's "Nobody is emailed about photos … not the club" stands
    unchanged · **Q6a** a red rare door at the end of the club record's Access tab, only for a club with photos on its site
    · **Q6b** two steps: telling the club starts the clock, the take-off opens after the 10th day · **Q6c** a "This can't
    wait: we were told a child's safety is at risk" tick tells the club and takes it off at once (Terms §11) · **Q6d** the
    club keeps or deletes it and can't put it back; its line says to contact us if a mistake; our staff can put it back from
    the Story · **Q6f** a photo our staff took off clears after 90 days, like a No: the Privacy §9 line gains "or a parent
    asked us to take it down" (unserved, sha and notice key moved together).
- [x] **Stage 3 Session 3F-2 (items 4b and 4c) — 9 asks, RULED 2026-11-30: all as recommended** (owner: "Stage 3F-2 asks:
  B1 A · B2 A · B3 A · B4 A · C1 A · C2 A · C3 A · C4 A · L1 A"). Drawn 2026-11-30 at the build prompt's gate, read by /design
  (twelve fixes) and /legal (two MUST-FIX, three SHOULD) and corrected before the owner saw it. Page:
  [CLUB_WEBSITE_STAGE3F2_DRAWINGS.html](CLUB_WEBSITE_STAGE3F2_DRAWINGS.html), https://claude.ai/artifact/C4fCoGv7minNchaujb3Ee1
  (tab 7). All A:
  - *4b, a written No for a player who has left or a past season:* **B1** one door row under the Answers list, "Record a
    written No for a player not listed here", owners and admins only, opening a search across every rep roster the club has
    had · **B2** one No covers every team and season the player has had with the club, the working season included · **B3**
    No only (a Yes stays on the family's card or that team's Answers) · **B4** the clocks as the policy says: a photo the No
    takes off clears 90 days later, the others keep their 12 months.
  - *4c, the untick after the pick:* **C1** a quiet "Untick a player who isn't in it" under the photo window's new "Holding it
    back" list raises "Who isn't in this photo?" · **C2** it lists only the players holding the photo back · **C3** the photo
    keeps who it counted, so a player whose roster place was deleted is named ("No longer on the roster") and unticked by name
    · **C4** the same people as the pick: owners, admins and the News and Photos holder (the build prompt's "owners and admins
    only" for this door was overruled).
  - *The policy words:* **L1** the upcoming Privacy Policy §5 and §9 and the Data Terms change before they are served, as
    /legal worded them (the sentence the club confirmed for a written request; "if they gave one" for the email; "or the club
    says that player isn't in it" beside a family's yes again). Registry sha and notice key moved together.
- [x] **Stage 3 item 4h (a written No for a child whose only roster place was removed) — 5 asks, RULED 2026-11-30: all as
  recommended** (owner: "i agree with your recommendations"). Drawn 2026-11-30 at the build prompt's gate, read by /design (ten
  fixes) and /legal (one MUST-FIX, five SHOULD, one owner question = N4) and corrected before the owner saw it. Page:
  [CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html](CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html), https://claude.ai/artifact/Tuc1gkNZJuk2rtTmEJuEub
  (tab 6). All A:
  - **N1** the written-No search also finds a child a photo still counts after their roster place was removed (named from the
    club's record of the child, "(removed from the roster)"); a child in no photo isn't listed, and the no-match line says why.
  - **N2** a No recorded for such a child is kept on the child's own record and covers only the photos still counting them
    through a removed place; it is never read as a season's answer (a new team place starts blank) and has no on-screen withdrawal.
  - **N3** found while drawing: today a club-recorded No on a call-up's place is deleted when the coach removes the call-up (a
    tryout place's answers already survive on the tryout). Ruled: the No moves onto the child's record as the place goes;
    nothing changes for the coach (B, a refusal on the coach's Remove, was rejected).
  - **N4** a No kept on the child is deleted with the last photo it covers, or with the child's record or the club.
  - **L1** the upcoming Privacy Policy 2027-01-11 changes in place before it is served, as /legal worded it: the answer-keeping
    sentence gains the child-record exception (deleted with the last of those photos), and "record … a written request" is
    narrowed to "for a player on one of its teams or counted in one of its photos". Registry sha and notice key move together.
- [x] **Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01: all as recommended** (owner: "Stage 4 asks: all as
  recommended"; Milton's answers were not in). Drawn 2026-12-01. Page:
  [CLUB_WEBSITE_STAGE4_DRAWINGS.html](CLUB_WEBSITE_STAGE4_DRAWINGS.html), https://claude.ai/artifact/L2aPxJHZhooWHgRHTeccj2
  (tab 12; the page's wording is the current one). A on each:
  - *What a visitor sees:* **N1** the home's News part holds three rows (the soonest coming event, then the newest posts)
    · **N2** a post Open now already shows (tryouts open, an event with an open sign-up) is left out of the home's part,
    still on the News page; Spots left stays · **N3** the News tab second, after Home · **N4** `/{club}/news` is always the
    club's News page; a door straight onto a tournament's news only while today is inside its dates; "No news yet." when
    empty, never "not found" (B forwards to its news while it plays; C keeps today's forward) · **N5** tournament news and
    club news never mixed · **N23** the home shows posts from the last 60 days · **N24** no pictures on the home's or the
    team page's News rows ("4 photos" in the caption).
  - *What the site writes:* **N6** Tryouts open and Spots left post by themselves; rep wins wait in Ready to post for 14
    days, with a "post every win by itself" switch (off) · **N7** wins from rep teams only (decided result, public schedule,
    no scrimmage, no tournament copy) · **N8** Spots left appears at 5 or fewer spots left · **N9** automatic posts never
    edited (taken down, or the kind turned off); a win takes one optional line of the club's own.
  - *The club's posts:* **N10** words and photos can be changed after posting, no public "edited" mark · **N11** up to 6
    photos · **N12** a post goes up with the photos that can show; a blank answer's photo joins later (a recorded No's
    does not: the club adds it again) · **N13** a rostered player's name: refused with photos, asked once without
    (⚠ SUPERSEDED 2026-12-02 — asked once in both cases, never refused; see "Stage 4 — a player's name in a club's own
    post" below) · **N14**
    one link to the club's own Instagram or Facebook post, "our own post" tick, photo optional (A12's last question: a
    link alone is allowed), no call to Meta · **N15** post now or draft, no scheduling · **N16** News and Photos writes and
    takes down; only owners and admins turn the automatic kinds on or off.
  - *House league, teams, events:* **N17** house league photos stay out of posts (their own later stage) · **N18** a post
    lists on a rep team's page when it is that team's win or holds its photos · **N19** a cancelled event reads
    "Cancelled" in Coming up until its day.
  - *Plans and policy:* **N20** News rides the public site (League Plus, Club, Club · Association), no key, no limits, a
    post adds nothing to the 2,000 photos · **N21** ratify "FieldLogicHQ doesn't put ads or its own news on your site"
    (narrowed by /legal from BD 2026-10-19's proposed line) · **N22** /legal's clarifying sentence rides the next version
    made for another reason.
- [x] **Stage 4 Session 4B — two owner questions from 4A's close, and the release order, RULED 2026-12-01** (owner, in the
  4B session):
  - *A win from a team whose season is closed:* **it still posts** (NOT /legal's recommendation to follow the schedule's
    live-season rule). Why: the turn from a finished season to next season's tryouts can be a week, and a club may want to
    post the recently finished season's championship. No change to `news_win_fails` or `newsWinFails`.
  - *A team photo in a post after its team is archived or its season closes:* **kept while the post stands** (/legal's
    recommendation), and the post window says so: "Photos in a post stay while the post is up."
  - *Release order:* **Pass 1 (the club's side) and Pass 2 (the public places) go to production together** — Pass 1 alone
    would show clubs an "On the site" list, a "Posted" window and a coach's "In a News post" for posts no family can see.
  - Still open, asked before Session 4C: whether /legal's clarifying sentence (Data Terms :38 / Privacy :244) ships before
    the "Post it anyway" door goes public (the 2026-12-01 legal read's item 4). (Overtaken 2026-12-02: the ruling below
    rewrites those sentences in a new version.)
- [x] **Stage 4 — a player's name in a club's own post, RULED 2026-12-02** (owner; replaces N13 and reverses /legal's
  MUST 2 in `docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`):
  - *The rule:* a club-written post whose words name a player on the club's roster is **asked once ("Post it anyway"),
    never refused, with or without photos**. With photos, the question says so in stronger words (a name beside a photo).
  - *Why:* FieldLogicHQ is the platform, and a club has every right to its own words on its own site. We warn and inform;
    we do not police what a club types, and we do not promise what only the club controls. The roster check is
    best-effort (it misses a nickname or a first name alone), so "a name is never shown with a photo" was a promise our
    own logic could not keep.
  - *What we still promise, because our own logic does it:* an automatic post never carries a name (team, opponent,
    score, date); a photo's description and file name never carry one; no share image, link preview or download of a
    player photo. Unchanged.
  - *The words that change:* the family photo question ("On the website a name is never shown with a photo") and the
    Privacy Policy and Data Terms sentences that promise no name on a public page, in a NEW version (the 2026-12-01
    version is served and frozen). The owner's premise: no family on production has answered the photo question, so no
    consent was given under the old words.
  - *Built 2026-12-02 (same day, owner "build it now"; closed through /review):* the refusal, the read-time hide on public
    pages and the take-down on opening News are gone; the confirm names the photo count ("next to 3 photos", /legal MUST
    2); Put it back asks the same question (/legal MUST 1 — first built without it, put back by /review because the
    approved policies say "asked to confirm before the post goes up"); a photo's alt text is fixed ("Club photo"), never
    the headline (/review: the headline could now carry a name). Family photo question moved to /legal's words (question
    version 2026-12-02). Security page and the board answer now say "FieldLogicHQ itself never puts…". Guards:
    `club-news-guard`, `club-photos-guard`, `security-page`.
  - *Follow-ups RULED 2026-12-02 (owner, as recommended):* **(a) record who pressed "Post it anyway" and when — yes**
    (/legal SHOULD; the club's own record if a family asks; not built yet). **(b) a post's headline stays its page title
    in link previews** — the club's own words, consistent with the ruling; no change. **(c) QA walk C stays marked
    complete** (owner: he checks this fix himself; the walk is not rewritten).
  - *Policy version, done 2026-12-02 (owner approved /legal's words, event page sentences included):* Terms, Privacy
    Policy and Data Terms frozen as version 2026-12-02 (one version for this ruling and the event page's migration 586);
    the photo and Events policy dates moved to it. No notice email (owner: no families or paying customers on
    production). Production counts 2026-12-02: 0 photo answers, 0 photos, 0 notices ever sent. News, this version and
    migration 586 ship in one release. Record: `docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md` last section.
- [x] **Stage 4 — the two questions from Session 4B's close, RULED 2026-12-02** (owner, "Both as recommended", after walk
  §612 passed 49 of 49):
  - *Q-C, may a taken-down post be edited:* **yes: a down club post reopens as a draft.** Editing a club post that is
    down saves it as a draft (it does not go back up by itself; the club presses Post). An automatic post stays never
    edited (N9); a skipped or taken-down win keeps Put it back only. Built in Session 4C (it ships in the same promote).
    **Needs a database change, owner yes 2026-12-02** (4A's `news_posts_allow_list` refused "a post that went up never
    becomes a draft again", and a down post's photos are parked with `taken_down_source 'post'`): a down club post the club
    took down reopens as a draft with the photos that left with it back in it (a draft's photos are never served), the day
    it first went up kept.
  - *The other shortcut addresses* (`/schedule`, `/results`, `/rules`, `/register`, `/standings`, `/teams` while it forwards;
    asked by the build prompt before 4C): **they keep forwarding while the tournament is marked running, but stop once its
    last day has passed** (owner 2026-12-02, as recommended). A printed schedule QR code still works before day one; a
    finished tournament left marked running no longer catches them. `/news` is the club's page (N4) and reads dates only.
  - *The clarifying sentence:* **it rides a minor policy version, live BEFORE News goes public.** This replaces N22's
    "rides the next version made for another reason". The same new version carries the 2026-12-02 name ruling's rewritten
    sentences, so it is one version, not two. **That version already exists** (Terms, Privacy Policy and Data Terms
    2026-12-02, frozen in `13dfbc2d1`): `/legal` in Session 4C close only checks the public pages against it, and the
    release order puts it on production before the promote that opens News.

## Progress

- 2026-11-24 — Logged. Roadmap rows added and shown on the Milton deck (slide 13) and the public roadmap drawing; the
  owner confirmed the same day that the game day line stays at "Q2 2027 · targeted" on the slide ("those are all
  settled"; the session's reading of his answer, the roadmap's Ruled column is left blank until he places the row in
  his own words). Stage 0 kick-off prompt written; the owner is asking Milton three questions in the meeting (in the
  prompt's feedback slot). Nothing drawn, nothing built.
- 2026-11-24 — **Stage 0 Part 1 done (the walk and the census). Nothing drawn yet; Part 2 next.** Captures at true size
  (390 and 1280, DPR 1) in `docs/projects/active/club-website-stage0/`: `today/` and `gameday/` = Kestrel Bay on dev
  (the extras seed run at 09:55 Toronto for a live Fall Classic), `milton-staging/` = Milton's public pages on staging
  (the notice-up state; the only fixture with sponsors). Script `.probe/club-website-stage0/capture.mjs` (read-only).
  **States that could not be staged:** a true quiet day (Kestrel's 2026 house league is open until Dec 25; its home is
  otherwise the quiet day — Teams, House league, a finished tournament, About); a rep team page WITH its public schedule
  (no team on dev is both "public link" and has games: 2 public-link teams, 0 games; Kestrel's team is not public, and
  Milton's team pages are broken, below). Part 2 draws those from the shipped component and says so on the page.
  **What the walk found, in the order it changes the work:**
  1. *On game day the home does not change.* Kestrel with two games live: the only difference is a green "Live now" chip
     on the fourth card down. Milton's home is 3,076 px on a phone, and 20 team rows in one list are most of it
     (Team structure's Stage 0 has not run, so the Teams section is a placeholder frame in Part 2).
  2. *F2 does not exist publicly, and the nearest thing must not be reused.* `readClubCalendar` (`lib/club-calendar.ts:128`)
     reads rep, house league and tournament games club-wide, but for staff, with NONE of the publish rules. The public
     rules live per program: rep = `getPublicTeamSchedule` (`lib/public-team-schedule.ts:29-38`, one team at a time,
     guard test `club-stage6d-feeds-guard`); house league = season not draft + `schedule_published_at` + unsent changes
     held back (`lib/league-game-changes-server.ts:143-151`, but standings and the season page repeat it inline);
     tournaments = status active/completed + division published (`lib/public-games.ts:19-28`, the literal repeated in 6
     files). Stage 1's read must CALL these, never copy them. A rep team's draft season counting as live
     (`lib/family-view.ts:233`) is the 2026-09-28 ruling (`lib/season-live.ts`), not a leak: a rep game is public the
     moment it is typed, if the team is set to "public link". Few are, so rep games will be thin on the home.
  3. *F3 is closer than the plan assumed, and it collides with something built.* Permits always point at a real place
     (`org_time_blocks.org_venue_id` NOT NULL); house league and rep games can (pick from the library, or type a name:
     `lib/league-venue.ts:60-66`); tournament games reach the club's place only through an import link. The rep public
     page shows the typed copy. **House league already has a Rainout** (`league_rainouts`: a whole day called off,
     matched on the place NAME) and tournaments a Rain delay by venue. Field status must be drawn as the same act as
     those, not a third one beside them. A count of typed-only games is owed before Stage 2 (dev, counts only).
  4. *F6's premise is gone.* The live bracket's faster path (`LogicSyncBracket`) was deleted and a test stops it coming
     back (`tests/unit/public-tournament-stage4-guard.test.ts:151`). Pages poll every 30 seconds, pausing when the tab
     is hidden; house league pages do not refresh at all. The open read is still there (`games_anon_read USING true`,
     27 columns granted, DATA_DICTIONARY.md:1194; line 1195 still names the deleted reader). Stage 6 is a choice
     (faster polling, which adds no exposure, or a realtime path that leans on the open read), not a wait on `/db`.
  5. *F7: "claim it" cannot work from today's seed.* Four guards hold it, not one: dev host only, the config slug, a
     marker on the organization, a dry-run (`scripts/seed-prospect-demo.mjs:54-59,84-88,135-138`). Staging reads the dev
     database, so a prospect's world lives on dev and a real sign-up happens on production: no collision, and no way to
     claim. Track P is a copy-into-production step or a prospect world on production; that is C3's real shape.
  6. *F4 is empty:* no photo or media consent anywhere, no team photo, and the phone banner is hidden by CSS
     (`ClubSiteHome.module.css:9-11`). *F5:* sponsors show in three places (home strip, About, "Sponsored by" on house
     league schedule and standings); none on rep, tryout, tournament or share images; nothing is counted.
  7. *◦ items re-checked:* calendar subscribe TRUE (public-link teams only); tournament demo has no sponsors/news TRUE;
     coach demo not public TRUE; Clubs page never pitches the site PARTLY (one passing line); documents are links and
     contacts role + email TRUE; QR only in the staff kit and rules PDF TRUE, but club share-preview images DO exist
     (home, team, tryout); no house league public team page TRUE (the `/league/.../team/` page is the coach's, signed in);
     BRAND_STRATEGY and PRODUCT_ROADMAP still read as if Club is not on sale TRUE; `lib/club-shortcut.ts:14-15` stale TRUE.
  8. *Notice:* `org_site_notices` has a posted and an end time, no start (shows the moment it is posted).
- 2026-11-24 — **Stage 0 Part 2 + Part 3 done: the end state is published, the asks wait.** Drawings:
  [CLUB_WEBSITE_STAGE0_DRAWINGS.html](CLUB_WEBSITE_STAGE0_DRAWINGS.html), published as
  https://claude.ai/artifact/QuKPkzWBcLFLxgreaLVzvB (15 tabs: walk, home in five states + computer, rep team page,
  house league, news, sponsors, trophy case, Big Board, share kit, admin doors, Track P, Teams placeholders,
  foundations, ladder, 16 asks with a paste-back). New capture: Milton U15 Rep Purple on staging
  (`milton-staging/teams__u15-rep-purple.*.png`); its schedule is `families` with 0 games (dev, counts only), so the
  page has no Schedule section and the frame draws it from `RepTeamPublicSchedule`. The broken `u15-rep%20purple`
  captures were removed. **Milton's feedback slot was still empty at publish;** the asks tab carries the prompt's line.
  `/ux`, `/design`, `/legal` (three items) and `/marketing` (one words pass) ran before the owner saw it; what changed:
  1. *The home's order is FIXED* (A1 recommendation changed after `/ux`, from "Today lifts above Open now on game
     days"): notice slot → Open now capped at two rows + "N more" → the games part ("Today" / "Latest results") →
     News → Teams…; a dashed 844 px line on every phone frame shows the first live game still in the first screen
     with four things open.
  2. *Field status = "Close a place"*: today's Rainout window widened to a place, with Until (the notice's Ends
     choices), Reopen, a result line; house league postponed/cancelled as built, rep games MARKED for the coach,
     tournament games handed to the Rain delay, typed-place games listed unticked with "link both". The strip rides
     the notice slot; no closure news post while it is up.
  3. *Words (`/marketing`)*: "This week" → "News"; "Lions Park closed · waits for a new date" everywhere;
     "{Division} has N spots left" (never "nearly full"); "Registration opens {date}" only from a typed date; no
     pills under a heading that already says it (`PublicGameRow` rule); sponsor report "Page opens · Clicked ·
     Counting since"; "Close a place". Settled for the drawings; each stage still runs its own `/marketing` pass (§10).
  4. *`/design`*: bands are rows inside one list; Postponed is the shipped pill (no amber edge); type scale 12–24;
     60 px link rows; computer one-line game row; the Big Board named as an exception (club fill as ground, white
     cards, ×2 scale); the phone banner made an ask (A9) because it reverses 2026-10-20.
  5. *`/legal`*: team photo consent belongs to the people IN the photo (roster kept at save, checked every time the
     page is served, a missing answer = no, withdrawal hides at once); news photos show no recognizable player; no
     player photo in posters, share images or previews. Sponsor counts: no consent needed if nothing about a visitor
     is kept (no IP, no hashed id, apart from hosting logs, no analytics vendor) + one privacy-policy sentence.
     "Email me when it opens" is a CASL commercial message sent by the CLUB: name + mailing address + withdrawal in
     the consent sentence, an unsubscribe even for one email, records 3 years. Track P: visible "Prepared by
     FieldLogicHQ for {club}. Not their site yet.", noindex, their own published logo only, fictional sponsors.
  Nothing built, nothing ruled, nothing committed.
- 2026-11-24 — **Idea 11 added from Milton Bats' meeting (the club's own feed). PROPOSED; not drawn, not ruled.** The
  owner brought one piece of feedback from the demo: the club wants to promote wins and tournament trips through its
  site, already uses Instagram, and asked how items from coaches and admins would be gathered, sorted and chosen. Two
  helper reads ran (what the product holds for pictures and posts; what Meta allows today) and the lines the
  conclusions turn on were re-opened. Recorded: the gap row in §2.3, foundation F8 in §4, idea 11 in §5 with the full
  write-up in §5.1 (six options, D + B + E recommended, C parked, F refused), the ladder note in §6, calls C5–C9 in
  §7, two findings in §9, and the feedback itself in the kick-off prompt's slot. **The three questions the owner was
  asking in the room are still unanswered in that slot.** The drawings do not show idea 11; drawing it in comes before
  the asks are ruled, on the owner's word.
- 2026-11-24 — **Idea 11 read by `/legal`, then drawn into the Stage 0 page as tab 11 (owner: "yes, run /legal first
  then draw it in"). Republished, version 2, same address. Nothing built, nothing ruled, nothing committed.**
  1. *`/legal` first* (topic `docs/agents/legal/MINORS_IMAGES_AND_CLUB_FEED.md`; primary sources and our own published
     texts): a child's photo is sensitive information; the family's yes is its own question, neither answer chosen for
     them, never a condition of signing up (OPC finding #2025-005, read twice); the club is the publisher and we host;
     **the published Privacy Policy and Data Terms both say children's information "is never shown on public pages", so
     a new version of each comes before any player photo is public**; an Instagram post should load on the visitor's
     tap, which keeps "no tracking cookies" true as written; four product findings routed in §9.
  2. *The owner's follow-up (one Instagram post from a link):* yes, Instagram offers it officially, with no approval
     from Meta since 2026-06-15. Detail and what is not confirmed: §5.1.
  3. *The tab, five steps:* a coach's Send to the club (phone; a Photos / A link switch; the coach says who is in the
     photos); the club's Photos shelf and the pick (two decisions; Take down on everything posted); the public side
     (News with pictures, one post with stacked photos, a team's own posts); an Instagram post (the add window, the
     post behind "Show this post", Instagram's own box marked as not ours); a family's yes (the question, the club's
     answers list with Change and Record an answer, where it is asked).
  4. *What the reviews changed:* `/ux` (12 findings): Photos and A link are one switch, the note folds away, "Waiting"
     says who it waits on, the coach and not the admin says who is in a photo, the club gets Take down and Change, and
     an Instagram post that shows players became its own ask (A16). `/design` (12): the pick lost three fields
     including the typed Kind, photos stack with no dots, phone links are 44 px, Instagram's box is dashed and
     labelled, the answers table is 800 wide with an action column. `/marketing` (18 strings): "Sending publishes
     nothing", "Nothing is public yet", the family's question now says "Anyone can see them". One local look at the
     rendered page before and one after the redraw; no overflow at 1400 or 400 px, no script error, 26 asks render.
  5. *Recommendations that changed from §5.1 as first written:* no separate Photos page (a post is the unit; photos
     live in News, the home page and their team's page; ask A15); no typed category at all (team, event, date and
     sender arrive with the photo); the window names Instagram only until Stage 4 confirms Facebook's options.
  6. *The ten asks on tab 11:* C5 Instagram, how far · A12 how an Instagram post loads (a tap, recommended) · A16 an
     Instagram post that shows players · C6 who sends and who publishes · C7 a seat that can post and nothing else ·
     C8 a recognizable child in a win photo · A13 where a rep family's answer comes from · A14 how long a yes lasts ·
     A15 where photos live on the site · C9 what a club keeps. Tabs after 10 moved down one (Track P is 12, Asks is 16).
- 2026-11-24 — **Stage 0's 26 asks RULED by the owner's paste-back** (§7: A on 25, B on A12). A6's request (every
  schedule saves a real place) recorded on the `real-venues` project as R4, not scoped. **`/legal` answered the four
  "why" questions** (`docs/agents/legal/CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md`); no ruling changed. Two things come
  back to the owner:
  1. *Open call, recommended:* C8's "only that team in the photo" softens to "the players in it are from this team;
     anyone else is in the background, not the subject". It answers the public-park point without weakening the rule.
  2. *For A12 (B stands):* before Stage 4 ships, Privacy §4's cookie sentence and the subprocessor list's "not on this
     list" gain an Instagram line (most likely a material change); build B with a setting, because a Québec club will
     need the tap. **A middle path was offered, not ruled:** the club's own picture shown at once from our copy, with
     "See this post on Instagram" as a link. It is as fast, sends nothing to Meta, and puts the post under our photo
     rule (which also settles A16).
  A13 and A16 unchanged; the logic is in the review. Nothing built, nothing committed.
- 2026-11-24 — **The owner ruled both `/legal` calls: "yes soften it, take the middle path, commit".** C8 softened and
  A12 changed from B to the middle path; both recorded in §7.
- 2026-11-25 — **Two drawing prompts written (owner: "yes write both prompts"), to run side by side:**
  [CLUB_WEBSITE_TRACK_P_DRAWING_PROMPT.md](CLUB_WEBSITE_TRACK_P_DRAWING_PROMPT.md) (half census, half drawing: making a
  preview on production, every production surface that counts, lists or emails an organization, the claim, the 30-day
  removal) and [CLUB_WEBSITE_STAGE1_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE1_DRAWING_PROMPT.md) (finishes tab 2's frame;
  traces the one games read to each program's own publish rule; draws to E1–E9's recommendations, marked, if they are
  still unruled). Order recommended to the owner: Track P first because Club is on sale and it is the only item aimed at
  a club signing up; Stage 1 first instead if no prospect meeting is near. **Track P's sequencing note:** Club went on
  sale on 2026-11-23, so C3a reverses nothing; it orders Track P beside the stages (BUSINESS_DECISIONS 2026-11-24, as
  corrected the same day). Prompts for Stages 2–9 are written one at a time, just before each session.
- 2026-11-25 — **Club events drawn into the end state (handover from the Board Ready Stages 5 + 7 session). Nine asks
  E1–E9 wait; nothing built, nothing ruled.** Drawn on a page of its own
  ([CLUB_WEBSITE_EVENTS_DRAWINGS.html](CLUB_WEBSITE_EVENTS_DRAWINGS.html)) so the ruled Stage 0 page is not reopened.
  It uses the same stylesheet and script, Kestrel Bay as the club, and a June weekday, champs day and the day after.
  Read from code and records on the way (the lines re-opened by the session):
  1. *The shareable sign-up link is already ruled* (Board Ready plan, §5 Stage 5, "yes to the shareable link"). The
     handover's question 2 said it was not, so E5 builds on it.
  2. *The phone tab row scrolls sideways* (`components/public/OrgSectionTabs.tsx` header: Tournaments, fifth, is past
     the edge at 390 px). News makes six tabs and an Events tab seven. This is E3's main reason.
  3. *Open now's rows are "you can sign up now", nearest deadline first* (`ClubSiteHome.tsx`). An event's open sign-up
     is that kind of row. It is E1's reason for one row per event, in the place that matches what a family can do.
  4. *§3's "no new no-login family doors" line quotes BD 2026-10-29 as first written.* BD 2026-10-31 narrowed point 4 to
     "no new SENT links beyond pay and unsubscribe". The reworded line is on the drawing's tab 9, and it goes into §3
     when E1–E4 are ruled. Board Ready's Your sign-up is the pay-link pattern that 10-31 kept, so there is no conflict.
  5. *Board Ready's drawing, two small drifts, for that project:* its camp page shows "17 left" and "Full" where its
     ask 19 rules "17 spots left" and "Full · waitlist open". Its camp form also puts the photo question ahead of the
     guardian line, which its 12A says comes first.
  6. *Champs day scores expose nothing new:* `show_standings` (mig 423) hides only the table, so a game's score is
     already on the public schedule.
  Written down with no ask (tab 9): the champs page reads through the one house league public-games rule
  (whichever of Stage 1 and the champs page builds first pulls it into one place, with a guard test); the 30-second
  refresh and Stage 6's motion count the champs page; the staff-calendar guard names the event and champs pages.
- 2026-11-25 — **Schedules tab drawn and `/legal` read the photo question (owner: "yes draw the tab now, legal now,
  commit").** The E1–E9 records were committed first (f53441db4). Tab 10 of the events drawing draws the three
  schedule gaps (E10–E12, §7); the asks tab now holds E10–E12 and `/legal`'s P1–P5, and the ruled E1–E9 tags are grey
  marks. `/legal`'s review is `docs/agents/legal/CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md`: optional (blank = No), one
  Yes names the website and the club's own social pages, camp and team answers separate, changeable after the lock,
  fixed words; the camp form puts the guardian line first and ships with no photo question if Board Ready Stage 7
  builds before this project's Stage 3. `/design` ran on tab 10 before publish. Nothing built.
- 2026-11-25 — **E10–E12 and P1–P5 ruled, all A, no notes** (owner pasted "E10: A … P5: A"). §7 ticked and each ask
  recorded in its own words; Stage 1 names E10/E11, Stage 3 names P1–P5. E11 and E12 recorded on Board Ready's side
  (its Stage 5 builds both); the drawing's asks tab shows them as ruled; `/legal`'s review and index note the five
  calls ruled. Nothing built.
- 2026-11-25 — **From Board Ready Stage 5 round 3 (team sign-ups), ruled 43A:** "Only people with the link" is a third
  "Who it's for" choice on a club event. Such an event is kept off the site, the calendar feed, News, Open now,
  schedules and search, so this project's listing pieces (E4 and E5's Open now and Coming up rows, E10 to E12's schedule
  rows) leave it out. Recorded in full in `BOARD_READY_PLAN.md` §5 Stage 5. Nothing built.
- 2026-11-25 — **Club events E1–E9 ruled, all A** (owner pasted "E1: A … E9: A"). §7 ticked; §3's no-login line
  reworded to tab 9's text; each stage line in §6 now names its events piece (Stage 1 E1/E5/E6, Stage 2 E7, Stage 3
  E9, Stage 4 E1–E3, Stage 5 E8, Stage 6 the champs page); one line added to Board Ready's Stage 5 split record. Still
  open: whether `/legal` reads E9 now or when Stage 3 is drawn. In the same message the owner asked whether club
  events reach the house league and rep schedules; logged in §7 as a new open item (a)–(c), not drawn.
- 2026-11-25 — **Stage 1 Part 1 done (the walk and the census). Nothing drawn yet; Part 2 next.** Prompt:
  [CLUB_WEBSITE_STAGE1_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE1_DRAWING_PROMPT.md). Milton's three answers are still not in
  (Stage 0 prompt's slot); the meeting note "glad of scores and schedules for ALL rep teams" is tested in item 2. E1–E9
  still unruled: Part 2 draws to their A, marked.
  **Captures.** Stage 0's `today/`, `gameday/` and `milton-staging/` are reused: no commit has touched the club home, its
  CSS, the house league public pages or the game row since they were taken (11-24). New, true size (390 and 1280, DPR 1),
  in `docs/projects/active/club-website-stage1/today/`: the Kestrel home on a Wednesday with nothing on (the quiet
  day), the 2026 House League season page, and its schedule and standings on U11, a published division with two
  Saturdays of games behind it and the rest to come (`.probe/club-website-stage1/capture.mjs`, read-only). The schedule's
  bare address opens on U7, an unpublished division ("U7's schedule is coming"), so `?d=` picks U11. **What the house
  league schedule already does that the games part should match:** a "Today · Wed, Nov 25" marker in the week list,
  "Times in Eastern time.", past weeks folded behind "Show 6 earlier weeks". A mid-game house league page looks the same
  as any other: there is no live state (item 3).
  **What the census found, in the order it changes the work:**
  1. *The house league rule is split, so it must become one before the home may read it.* `publicSeasonGames`
     (`lib/league-game-changes-server.ts:143-151`) applies "published division" and "as families last heard it"
     (`asLastSent`, :56-65, a pure function over any set of games), but **not "season not draft"**: every caller checks
     that inline (schedule `page.tsx:75`, season `page.tsx:30,76`, standings `:29,60`, register, status, the league
     index :41, the home `app/[orgSlug]/page.tsx:125`, `lib/club-home-data.ts:84,148`, `lib/club-public-teams.ts:85`).
     Standings and the season page repeat "published division" inline (season :103, :220-221; standings :66, :96) and
     read `computeStandings` raw. Publication is per DIVISION; draft is per SEASON. Stage 1's first build task: one
     house league public-games rule holding all three, called by the schedule, the season page, standings, the champs
     page (E5/E6) and the home's read. This is the "whichever builds first pulls it into one place" line above.
  2. *Rep: one rule, one team at a time, and few teams pass it.* `getPublicTeamSchedule` (`lib/public-team-schedule.ts:29-38`)
     passes `public_link` only (`lib/family-access.ts:243-245`), the club not cancelled, the family layer on, and a live
     season (active OR draft, the 2026-09-28 ruling). "Families only" never reaches a public page: the rule returns null
     at :34 and the team page draws no schedule (`lib/club-team-page.ts:31-32`). A passing team costs about four reads in
     sequence and reads its whole season (no date window); non-public teams cost nothing (filtered from one
     `getRepTeams` read). Away games are included (`homeAway` home/away/neutral; no place id on the public view, so "at
     our field" is only `homeAway`). A rep team's mirrored tournament game (`source_tournament_game_id`,
     `lib/rep-tournament-game-mirror.ts:36-38`) duplicates the club's own tournament game; the staff calendar removes it
     (`lib/club-calendar.ts:336`) and the new read must too. **Dev: 71 rep teams, 2 `public_link`; Kestrel and Milton
     have 0** (Milton's 20 are all `families`). So Milton's "scores for all rep teams" is NOT what Stage 1 gives them
     unless each coach sets the team to a public link. That is a fact for the asks, not a reason to widen the rule.
  3. *Live and final are three different things.* Tournament: live is derived, never stored (`lib/game-status.ts:52-67`,
     start to start + length + 30 minutes; final = completed/forfeit; `submitted` reads Final or "Unofficial"). House
     league: **no live state anywhere public** (status scheduled/completed/cancelled/postponed; completed = both scores
     in); a coach's score is the score. Rep: no status but scheduled/cancelled, `result` win/loss/tie is the final;
     the coach's Game-Day console saves a running score "quietly" with `result` left empty
     (`app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts:105-112,228-237`). So a rep "live" exists in
     fact (a score, no result, inside the game window) and is drawable. **Defect found on the way (§9):** today's
     public rep page and the family schedule read any score as a finished game (`lib/family-view.ts:117-119`) and print
     "T 4–2" for a running score (`lib/family-schedule-format.ts:48-51`). Postponed exists for house league only.
  4. *Tournaments: no single public-games helper.* The full gate is status active/completed (`isPublicTournamentStatus`,
     `lib/public-pages.ts:43-45`; the literal repeated in 14 more files), published division (`readPublicGames` /
     `onlyPublishedGames`, `lib/public-games.ts:19-47`), the organizer's Schedule page switch (round-robin games drop when
     it is off, `lib/public-tournament-data.ts:221-222`), the club not cancelled, and a crossover opponent from a held-back
     division blanked (:191-195). **Counts for a tournament's row exist only in pieces:** live = `gameDayLists(...).live`
     (`lib/public-overview.ts:22-38`), played = `playedCounts` (`lib/event-recap.ts:127-142`); "N on now · N today" is
     computed inline in the share image only (`opengraph-image.tsx:81-95`). The home's chip today says "Live now" all day
     from the dates alone (`lib/club-site-home.ts:51-66`), between games too.
  5. *There is no club time zone.* No column on organizations, tournaments, seasons or places; every helper defaults to
     `ORG_TIME_ZONE = 'America/Toronto'` (`lib/timezone.ts:23`, its own note says "promote to a per-org column"), and
     tournament setup writes Toronto (`app/api/admin/setup-tournament/route.ts:119`). So "a game in a different zone"
     cannot happen today, and **every club outside Eastern time reads Eastern times and an Eastern "today"** (§9; not
     this project's to fix, but Stage 1's "today" and "the day after" use the shared helpers so they follow when it is).
  6. *Nothing guards the staff calendar from a public page.* No test stops a public file importing `readClubCalendar`
     (the 13c guard only covers `lib/club-band-read.ts`). Guard the build adds: (a) the new read's imports `deepEqual` a
     fixed list (the three program rules, `public-club-access`, `timezone`, types); (b) no `.from('games'|'league_games'|
     'rep_team_events')` in it; (c) each rule is called and no `'public_link'`, `=== 'published'` or
     `schedulePublishedAt` literal appears; (d) no file under `components/public`, `app/[orgSlug]` (not admin) or
     `app/api/public` imports `lib/club-calendar'` (anchor on the quote: the league schedule imports the pure
     `club-calendar-view`); (e) the home calls it once, behind the `teams` and `league` site switches
     (`lib/public-club-access.ts:32-33`) and the home's section toggles. Copies `club-stage6d-feeds-guard` and
     `public-games-guard`.
  7. *A busy Saturday on dev is tournament-shaped.* Busiest mixed day: Milton 2026-11-21, 21 games (3 house league in 2
     divisions, 0 rep, 18 in one tournament, which A3 makes ONE row). No dev club has more than 6 house league games in
     a day or more than 2 rep games; the busiest single day anywhere is 100 tournament games across 7 tournaments (a
     test fixture, 7 rows under A3). So "N more" on a real club is driven by house league divisions (a Milton-sized
     club runs ~10), drawn from that, not from dev. Kestrel's extras seed puts only its Fall Classic on "today" (14
     games, 2 live for ~85 minutes after the run); house league dates are fixed Saturdays.
  8. *Refresh and cost.* Nothing caches across requests: every club page and the `[orgSlug]` layout are
     `force-dynamic`, no `unstable_cache`, no `revalidateTag` anywhere, no score save invalidates anything, no
     `Cache-Control` on public pages. The tournament hook polls a narrow JSON route every 30 seconds, paused when hidden
     (`lib/hooks/usePublicTournamentLive.ts:36,53`), about 9–13 queries a tick. House league pages never refresh; a
     whole-page refresh would be ~15–18 queries a tick per open tab (layout ~9 + page), a narrow games endpoint ~3–4.
     The home renders in ~17–21 queries today and reads no games. **So:** the games part and the house league refresh
     each poll a narrow endpoint, never a page refresh; the games part refreshes only while a game is in its window; a
     cache is a short time limit (15–30 seconds, a final shows at most that late) unless a tag cache is built with
     invalidation at the ~5 score-save points, which needs a check that Amplify shares the data cache across
     instances. **Found on the way (§9):** the tournament schedule page runs up to three identical polls per tick (the
     page, the My Team dock and the ticker do not share), ~27–39 queries every 30 seconds per tab.
- 2026-11-25 — **Track P Part 1 done (the census). Nothing drawn, nothing built; Part 2 waits on the owner.** Four
  helper reads; every line below re-opened by the session. Prompt: `CLUB_WEBSITE_TRACK_P_DRAWING_PROMPT.md`.
  1. *The seed is not a preview and must not become one.* It makes the club as `plan_id 'club'` +
     `subscription_status 'active'` with no Stripe row (`scripts/seed-prospect-demo.mjs:215-220`), which every gate and
     count reads as a paying Club (`lib/plan-config.ts:308` isFreePlan is tournament-only; gates read plan + status +
     add-ons). It makes fictional CHILDREN with birthdates, guardians, emergency contacts and two medical notes
     (`scripts/lib/prospect-demo-rep.mjs:328-335`, families `scripts/lib/prospect-demo-world.mjs:104-138`); none of
     that reaches a public page. Eight of its sign-ins are the owner's own Gmail `+` aliases, so deliverable
     (`scripts/prospect-demo.milton.config.mjs:32,43-50,197-198`); the rest are `.local`. Its logo is a stock mark, not
     the club's published one (`seed-prospect-demo.mjs:225-243`). No live game: past = completed, the tournament
     finished the Saturday before (`prospect-demo-rep.mjs:725,778`). Stage 0's guard lines corrected: `:54-60`,
     `:84-88`, `:136-139`, dry run `:174-193`. Its uncommitted change (team tiles carry the club logo,
     `prospect-demo-rep.mjs:285-307`) belongs to another session.
  2. *Nothing can make a club with no owner, and staff cannot own one.* The only creation route needs a signed-in,
     Terms-accepted, non-staff user with no other real club and no live invite (`app/api/org/create/route.ts:51-90`);
     platform admin has no create route. There is no preview state: no `trial_ends_at` (the trial is Stripe's,
     `app/api/billing/create-checkout/route.ts:411`), and free time is the wrong tool: it is a customer grant with an
     end date (Free time list, reminders, re-close), and a WHOLE-PLAN grant refuses checkout for that plan or lower
     (`create-checkout/route.ts:175-181`, `below_free_plan`; a section grant does not; corrected by `/billing` the same day).
  3. *THERE IS NO ONE MARKER.* Demos are left out by a code list (`lib/demo-org.ts:102-118`) read through five
     predicates wired in by hand; public lists by two database flags (`lib/directory.ts:142-147,390-399`);
     `is_test_organization` is read only by two-step; email skips only `.local` (`lib/email.ts:78-80,129`).
     **Reads nothing today, so a preview would be counted, listed or reached:** platform admin Orgs list
     (`app/platform-admin/orgs/page.tsx:17-24`), bulk operations, the email opt-out page, Plans & pricing org impact,
     online payments health, plan-ending / sent-log / watching-Stripe, and inside Business numbers the people,
     registrations, accounting and subscription-event figures (`lib/platform-metrics.ts:176-217`) and
     `platform_events`. **Search:** noindex, robots and sitemap exclude the demo list only (`app/[orgSlug]/layout.tsx:67-69`,
     `lib/robots-rules.ts:38`, `app/sitemap.ts:41-52`); a preview is indexed. **Public lists:** the seed sets
     `is_discoverable false` and the tournament's `list_in_directory false` (`prospect-demo-rep.mjs:731`), but both are
     switches anyone signed into the club can turn on. **Email:** `sendEmail` (~75 callers) has no organization check;
     only `sendMarketingEmail` (two callers) and `notify`/`fan-notify` check the demo list. What actually silences the
     demos is the write block (`proxy.ts:62-73`). **Clean already:** Owner Bookkeeping (real Stripe invoices only), the
     Morning Brief and board (no org reads), `npm run health`, `check:demos`, the installable app (no org list).
     **The real finding:** the demo list means two things at once, "not a customer, silent, unindexed" (a preview needs
     all of it) and "read-only shared sandbox with a banner and a no-login door" (a preview must have none of it).
     Adding a preview to it is wrong; one preview marker read by every surface above, held by a guard test, is the shape.
  4. *The claim.* Terms are per person, accepted at sign-up and re-checked at checkout (`legal_acceptances`,
     `app/api/auth/signup/route.ts:209`, `create-checkout/route.ts:108`). Checkout is owner-only and makes the Stripe
     customer then, from the owner's email (`create-checkout/route.ts:104,385`), so a preview that never checked out
     has nothing to re-tie. The only owner hand-over is platform admin's transfer, and it needs the person to be a
     member already (`transfer-ownership/route.ts:48-53`); a club invite cannot give owner. A claimer who already
     belongs to another real club is refused (`lib/org-membership-policy.ts:46`). So "Claim it" is a new door, not a
     reuse. The seed's reset (`seed-prospect-demo.mjs:289-323`) is the nearest thing to "clear the sample", and it keeps
     the org row, site content, venues and sponsors and leaves sponsorship offers it cannot delete (`prospect-demo-rep.mjs:208-211`).
  5. *The removal.* Nothing scheduled deletes or expires an organization (pg_cron jobs listed; none touch orgs). The
     owner's deletion request deletes nothing (`app/api/admin/org/request-deletion/route.ts:37`). Platform admin delete
     removes the org, its files and optionally the Stripe customer (`orgs/[id]/delete/route.ts:131-332`). A deleted
     club's address shows the generic "We can't find that page" (`app/[orgSlug]/layout.tsx:102`, `app/not-found.tsx:15`);
     "This club's site isn't available" needs the row kept (`components/public/ClubNotFound.tsx:44`). A removal "done
     by itself" is a new production job: shared automation, the owner's word in that session (AGENCY_RULES).
  6. *A live score.* "Live now" is the clock, not a button: a game is live from its start to its length + 30 minutes
     unless completed or cancelled (`lib/game-status.ts:52-67`). The demos are deliberately never live (snapshot,
     `lib/demo-tournament.ts:33-51`, nightly re-anchor). On the club HOME, "Live now" is only a chip on the tournament
     card, judged by its dates (`app/[orgSlug]/page.tsx:199-203`); tab 12's home score is Stage 1's, not today's. A
     score needs a signed-in scorer with a role in the club (`app/api/scorekeeper/[orgSlug]/score/route.ts:23-34`).
     Since the meeting time is known when the preview is made, one game set at that hour is honestly live in the room
     with no shifting; who types the score is the open part (staff cannot hold a seat as owner; a scorer seat is untested).
- 2026-11-25 — **Track P Parts 2 and 3 done: the drawings are published, 16 asks wait (§7, T1–T16). Nothing built,
  nothing ruled, nothing committed.** [CLUB_WEBSITE_TRACK_P_DRAWINGS.html](CLUB_WEBSITE_TRACK_P_DRAWINGS.html),
  https://claude.ai/artifact/Tx3So1rUqL6shn7CzM93Zr (9 tabs: the census with every surface and how a preview stays
  out; Prospect clubs (computer, phone, empty); Make one (filled, refused, making); into the room (the owner's phone
  window with QR, code, live score, Email the link; the printed card); the marking (home, the live tournament,
  computer, a closed Register); the claim (code, account + Terms, the claim, plan, landing, kept and gone, six failure
  frames); after 30 days; a forwarded link and the one email; asks + order). Captures of today beside it in
  `club-website-trackp/` (Start a club account step and the setup landing, from `.probe/club-on-sale/s2/shots/`).
  Read on the way: **the live game must be a tournament game** (only tournament pages show a live card and refresh;
  house league pages never refresh); today's Start a club is Account · Club · Plan with the Terms tick at step 1 and
  the plan step's trial line from `lib/plan-trial-line.ts:27`; a new club lands on "Set up your club".
  What the reviews changed:
  1. *`/ux` (12):* the claim says the claimer becomes the owner and the site stays off until a plan; the code page has
     a way back and "For the club's board"; "Lost the card"; lockout and ended-mid-claim frames; making + its failure;
     the room window gains Copy link, New code, Mark final, a save failure, Email the link; the closed Register says
     to ask the club; counts split open/claimed/removed. Its "when is the sample cleared" became T14. A "keep 30 more
     days" button was NOT added: it would change the ruled 30-day rule.
  2. *`/billing`:* a preview runs on a marker folded in at the entitlement door that grants only the site parts it
     shows, `plan_id` left at the free start, cleared in the claim's own write; never `club`+`active`, never free
     time (a whole-plan grant refuses checkout; any grant is a customer grant). The claim writes `start_plan` and
     re-checks the door and the one-club rule. A claimed club is a customer from `claimed_at`, not `created_at`
     (`platform-metrics.ts:279-284`). Words and prices match the Facts doc; the Club · Association card was redrawn
     to the shipped one. `/accounting` is not needed unless T9 C.
  3. *`/design`:* the room window's lone Remove now ends the body (rare-door ruling); × gets a 44 px area; the band
     drops to 13 px and gains a hairline; the computer frame uses the 960 column; 44 px Register links, Sign in and
     Menu; the list toolbar is count left, Search and the action right; the door bar drawn from the shipped header;
     the QR gets a print quiet zone; the code avoids 0, O, 1 and I.
  4. *`/legal`* ([CLUB_WEBSITE_TRACK_P_REVIEW.md](../../agents/legal/CLUB_WEBSITE_TRACK_P_REVIEW.md)): its claim
     paragraph and tick wording; "already claimed" asserts nothing; "Sample" in the event names; a footer removal
     route; no ages in the club's line; **no robots.txt line per preview** (public, it would list our prospects; noindex
     + header instead); share images, posters and the calendar feed refused; closed forms hold server-side; the make
     window refuses Québec and needs a web address as the logo source; the email's CASL wording and a consent record
     (date, role, send; no name), the unsubscribe keyed to the address; the ended page for 90 days. Its calls became
     T15 and T16; the mailing address is owed.
  5. *`/marketing` (one pass, 16 strings):* "Registration isn't open on this preview"; "we" not "FieldLogicHQ" on our
     own pages; "Your club's site, already built"; "Removal date" and "Comes down"; "Sample House League 2027". Kept
     against it: the preview home still shows registration open, as their own site would.
- 2026-11-25 — **Track P's 16 asks ruled: all A, as recommended, no notes (§7).** Nothing built, nothing committed by
  the ruling. Still open: the owner's mailing address (T13's email waits on it) and, at build time, the owner's word on
  the nightly removal job (T11).
- 2026-11-25 — **Stage 1 Parts 2 and 3 done: the drawings are published, 11 asks wait (§7, G1–G11). Nothing built,
  nothing committed.** Page [CLUB_WEBSITE_STAGE1_DRAWINGS.html](CLUB_WEBSITE_STAGE1_DRAWINGS.html) (published
  https://claude.ai/artifact/Y8yvdP4H5dzAhDiEtG6TdL), generated by `.probe/club-website-stage1/build.cjs` (the house
  stylesheet copied from the events drawing; edit the generator, not the HTML). Tabs: the walk · the home in eleven
  states (quiet day, house league only, + a public rep team, + a running tournament, early morning, evening, rained
  out, no public rep teams, the day after, a Milton-sized busy Saturday shut and opened, the computer at 1280 in A and
  B) · twelve row kinds · the filter chips · the house league schedule and standings refreshing, and E10's champs band
  · empty and failure · the one games read with file and line · the build's shape · the asks. Every phone frame's
  first game row starts between 377 and 505 px (measured; the fold is 843). E1 and E6 are drawn as ruled.
  **Reviews before hand-off, all applied:**
  1. *`/ux` (15 findings):* the home showed games from Kestrel's unpublished U9 and U13 divisions (the drawing broke
     its own rule; now only U11 and U15, which are published); a stated sort order; a house league game whose window
     ended with no score (it stays in Latest results, never vanishes); house league live wording that promises no
     running score; the check starts half an hour before the first game; a failure line with a link, Try again, and an
     all-or-nothing read; a season-schedule link on a busy day; postponed, cancelled and moved games in their own band,
     a rainout collapsed to one row; early-morning and evening states. Not taken, with the reason on the page: a
     chevron on game rows (R5's registered exception: the whole game row is the link); "sign in to see your team's"
     for rep families (the signed-in family app is switched off); an "Updated" time line (offered as G6 · D).
  2. *`/db` (verdict: the three rules alone do not stop an unpublished game):* a rep team's copied tournament game can
     be stale and cannot be told apart, so the home drops every copy; the rep rule has no site or plan check, so the
     read asks it per program; tournament games pass the shipped public-game and held-back-opponent steps and the read
     returns its own short list of fields; the house league "today" window is applied after the unsent-changes view;
     a tournament with its Schedule page off has NO row (the shipped scores feed's rule; tab 7 had said playoff games
     stay, which is the bracket page only). Costs corrected: rep is 5 reads per team (100 for 20 Public teams), so a
     batch version inside the rep rule's module; a "today" version inside the house league rule's module; the check
     is held at the edge 15–30 seconds with no serve-stale, never a tag cache (nothing shows the host shares it).
     Two pre-existing findings to §9: the open games read (yes, it exposes unpublished divisions to anyone with the
     public key) and the stale copied game on a rep team's own page.
  3. *`/marketing` (one pass plus a follow-up for the words `/ux` added):* §10.
  4. *`/design` (13 findings):* a live tournament row wears the green live edge, not the club colour, and a finished
     one none; tags and the first-screen line moved off text; Directions is the shipped Navigation icon on a phone and
     the labelled small button on a computer; the "score lands" row keeps its time and place with the pill top-right;
     option B's one-line row redrawn on the shipped grid (field centred under the teams); unchanged parts redrawn to
     match the captures (diamond logo, card chevrons, the early-bird line, all eight standings columns with dots);
     one line under a tournament row; rejected chips drawn at 44 px; the Families team drawn as a visible absence.
  `/legal` not owed: no person is shown. **Build shape (tab 8):** the rep "T 4–2" fix first on its own; then Pass 1 (no
  visible change: the one house league rule with its draft check moved in, the batch and "today" versions, the one
  read, the live rule, the check request, the guards) and Pass 2 (Open now's cap, the games part, the house league
  refresh, the card's word, the failure line, the editor's rep line; then `/simplify`, `/review`, `/docs`, one walk).
  The walk needs house league games and a Public rep team on today's date in a seed (a walk task, not a demo step).
- 2026-11-25 — **Stage 1's 11 asks ruled: all A, as recommended, no notes (§7).** G6 is A, so no "Updated" time line.
  Nothing built, nothing committed by the ruling. Milton's three answers were still not in when he ruled. Records
  committed `2ce4cc003` with Track P's. Build prompt written the same day:
  [CLUB_WEBSITE_STAGE1_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE1_BUILD_PROMPT.md), two sessions (1A the defect + Pass 1,
  1B Pass 2 + the close). It says club events do not exist in code yet, so E6/E10/E11's rows are not built in Stage 1.
- 2026-11-25 — **Track P build prompt written** (owner: "yes write the track p build prompt"):
  [CLUB_WEBSITE_TRACK_P_BUILD_PROMPT.md](CLUB_WEBSITE_TRACK_P_BUILD_PROMPT.md), four sessions in the drawing's order:
  P1 the preview marker and its build check, alone; P2 Prospect clubs, Make one, the sample and the marking; P3 the
  room and the claim; P4 the removal, the ended page and the one email (the nightly job asked for in P4 itself).
  Runs beside Stage 1; the one shared screen is the public club frame. No real preview on production before P4's
  removal is live there, or the owner removes each by hand.
- 2026-11-25 — **Stage 1 Session 1A: the running-score fix committed, Pass 1 built and reviewed.** Start conditions held
  (G1–G11 ticked; Milton's three answers still not in; no migration). **Part 0 committed `45bb8676f`** (owner "yes
  commit"): one live rule (`lib/club-game-live.ts`, the tournament's window: start to scheduled end, or start plus the
  booking length, plus 30 minutes, ended by the final) on the public rep team page and the family schedule; a coach's
  running score reads "Live now" over "4–2", End game reads W/L/T as before, a score whose game was never ended reads
  "4–2" with no letter once its window has passed (the season record counts results only), a game copied from a
  tournament is never live there. **Pass 1** (nothing a visitor sees): the house league public rule is
  `isPublicLeagueSeason` / `isDivisionSchedulePublic` inside `lib/league-game-changes-server.ts`, asked by the nine
  public pages and routes and the two home readers (none tests "draft" or `schedulePublishedAt` itself), with a window
  version applied after the as-last-sent view (`lastSentInWindow`, pure, pinned with a moved game; a sent move is found
  by the day it left, `moved_from`); the rep batch `getPublicTeamGamesBetween` (three reads for every Public team);
  the tournament part `publicTournamentGamesBetween` through the `scores` section's own gates; the one read
  `lib/club-games-read.ts` (its own fields, all or nothing); the games-only check `GET /api/public/club-games/{club}`
  (no query string, held at the edge 20 s, no serve-stale, never held on a refusal or a failure); the live rule for house
  league and the check window (G6, G7). Guards: `club-website-stage1-reads-guard` (all nine of tab 7's, plus all or
  nothing), `club-stage6d-feeds-guard` 1c (the batch), `public-games-guard` (the read joined its surfaces). `/review`
  (four lenses) confirmed and fixed two Highs before hand-off: shared readers returned an empty list on a failed read
  (now strict on the home's path only), and the club travelled in the query string (now in the path). Found on the way,
  §9: the season status page and several sign-up routes ask no draft question; whether the edge honours `s-maxage`.
- 2026-11-25 — **Track P Session P1 built: the preview marker and its build check (T1). Nothing a visitor sees; nothing
  makes a preview yet.** Migration **535** (`organizations.is_preview` + `organization_previews`, kept after a claim and
  after a removal, no FK on purpose; a trigger keeps the marker, a removed club stamps `removed_at`; a row for a club
  with people is refused) **applied to dev 2026-11-25 at the owner's word** ("Apply 535 to dev now"), twice; triggers
  probed rolled back; production pending on the steps list, ORDER before the promote that ships P1 (without the column
  the sender refuses every club's mail). `/db` reshaped it before writing (the record must outlive the club; no stored
  removal date; no stored plan; creation is ONE database step, P2's). The rule is `lib/preview-org.ts` +
  `lib/preview-org-server.ts` (fail closed). **What reads it:** the door folds `PREVIEW_SECTIONS` (site, house league,
  rep teams) onto the free plan, never a plan or free time; the three org mappers (`isPreview`, discoverable false);
  Business numbers (the shared not-a-customer set, plus registrations, accounting entries, retention and subscription
  events, which also counted the demos until now), Renewals, Clubs & portals, Bulk changes (page and a refusal), Plans
  & pricing, Find (still finds one, labelled "Preview club"), the lead picker, Leads (accounts, sign-ups, offers, link),
  Free time (list and a give refusal), Online payments, Stripe watch, the email opt-out list; the directory
  (`getUnlistedOrgIds`, `scopeFollowableOrgs`: /discover, /scores, search, follows, every sitemap) and the coach link
  finder; the org layout's "don't index". **Silent:** `sendEmail` now REQUIRES `orgId` (`null` = our own mail), so ~45
  sends were given their club; it refuses a preview's mail before any log row, failing closed; the batch and template
  senders too; `notify`, fan alerts, the marketing sender, the coach notices and `writePlatformEvent` refuse a preview.
  Error alerts stay on. **`/billing`:** the fold is clean (no billing action reads it; `PREVIEW_SECTIONS` is the set the
  public pages gate on; sample sponsors need none); applied: the preview read fails closed on the SNAPSHOT only (Today
  and the menu counts warn and go on, the club list still drops previews by its own column), and the console's plan and
  sections writers refuse a preview. For P2: the sections open the public sign-up pages, so P2's closed forms are what
  keep people out (T3); a free-plan preview shows no tournament branding or tournament-place sponsors (a design call,
  never a fake plan). **`/db` after the build and `/review` (four lenses), all applied:** the database now holds T3 and
  "never billed" itself (PV001 on the marker however it is written and on an undone claim, PV002 a real club, PV003
  nobody joins an open preview, PV004 the record stays with its club, a row lock against the join race, a CHECK that a
  preview holds no Stripe ids, a 5-second lock wait), each probed rolled back on dev; **a High fixed:** a failed preview
  read on a REAL club returned `skipped`, which several senders count as delivered, so it is now `provider_error` (failed,
  retryable) and only a preview is `skipped`; only a "not a preview" answer is remembered, so a club the moment it is
  claimed sends its welcome. For P2/P3: the public sign-up, tryout and registration POSTs must refuse a preview (the
  sections open them; the database's "no people" covers members only); make the club with the marker set in one step;
  a preview must hold no dues (the dues sweep would report failures daily); fan follows and the scores feed read clubs
  by id (a preview is never followable through search, but a direct follow should refuse one). Pre-existing, seen on
  the way: two dues routes stamp "reminder sent" whatever the send answered. **Build check:** `tests/unit/preview-org-guard.test.ts` (every platform-wide `organizations`
  list or count decided as `rule`/`clean`; the other-table surfaces; the sender shape; indexing; alerts; the door).
  **Shared frame with Stage 1:** P1 changed only the "don't index" line of `app/[orgSlug]/layout.tsx`; the home stays
  Stage 1's. **Owner ruling 2026-11-25 ("go with your header recommendation"): no `X-Robots-Tag` response header.**
  `proxy.ts` never sees a public club page, and putting every public visit through it for a database lookup would repeat
  the page's own tag; instead the "don't index" page tag on every page, and **P2 refuses every non-page route** a preview
  could serve (share images, posters, the calendar feed, PDFs), so nothing is left for a header to cover. **Left to P2 on purpose:** share
  images, posters, the calendar feed and every form refusing a preview (no preview can exist before P2).
- 2026-11-25 — **Stage 1 Session 1B built Pass 2 and ran the close; the walk waits for the owner.** Start conditions
  held (Pass 1 `b2233a3c9`, Part 0 `45bb8676f`; Milton's three answers still not in; no migration). **Built:** the pure
  view `lib/club-games-home.ts` (title, bands, G4's order and caps, the tournament row's words, the rainout fold, the
  "N more" words, the season-schedule door); the part `components/public/ClubGamesPart.tsx` (failure line + Try again,
  G11); the one "N more / Show fewer" row (`ClubMoreRow`) used by Open now (capped at two) and every band; the
  30-second check `lib/hooks/useClubGamesCheck.ts` on `useVisiblePoll` (paused when hidden, checks at once on return,
  15-second timeout, past the close it checks until it has seen an answer made after the close); the house league
  pages' `LeagueScoresRefresher` (a server re-render only when the season's games changed, plus one on the first check
  if it is newer than the render); the schedule's live row (edge, pill, "Score after the game"; live beats Moved while
  on); "Games today" on the Tournaments card (G9); the site editor's rep line under Home page sections (G10;
  `countPublicRepTeams`, the home's own Public rule); the seed's sections b and d. **Build calls** (none re-rules an
  ask): the season-schedule door shows whenever any band on a game day is capped, so the evening frame gains it; a
  tournament between rounds sits in Later today; Open now's "N more open now" opens in place; a rep game past its
  window with a score and no End game is its score alone in Latest results; a house league game with no score shows
  "No score yet" on its day only. **The close:** the walk's day re-seeded; **`/marketing`** (one pass; about 30 strings
  matched §10) changed four: a tournament past its last window with nothing entered reads "5 games today · no results
  yet" (not "0 of 5 games final"); between rounds with some finals it reads "14 of 22 games final"; the editor line
  gains "Both rep teams show their games on your site." and, for a one-team club with it not Public, "Your rep team's
  games aren't on your site yet."; the failure line for a club with no house league link reads "Games can't be shown
  right now. Each team's page still has them." **`/docs`:** a new club-site topic "What your home page shows on a game
  day" (`public-site-editor-game-day`), the house league "who sees standings" topic gains the 30-second update and "Live
  now", and the coach's Public setting says it also puts the team's games on the club home. **`/design`** (phone 390,
  computer 1280): first live game inside a phone's first screen, stacked rows in the 540 column, the green live edge
  (`--club-ok`), bands, rows and the live place strip all as drawn; **one defect fixed:** on a computer the schedule's
  live row printed "Score after the game" over the place (both in grid row 2) — it now sits under the place, as Moved's
  line does. Typecheck clean; `check:spelling` green; 397 help and club-site tests pass. **Walk:**
  [CLUB_WEBSITE_STAGE1_WALK.html](CLUB_WEBSITE_STAGE1_WALK.html), https://claude.ai/artifact/SYSsX7HKAXMVLno4UeVZo7,
  Owner QA Ledger §567 (29 steps; walk D is the staging edge-hold check from §9). **Committed 2026-11-25 at the owner's
  word ("yes commit now"), ahead of the walk,** through a private index: the seed's and the help guides' "E-transfer"
  spelling edits, the ledger's other lines and Track P P2's plan and board entries are other sessions' and stayed out.
- 2026-11-25 — **Stage 1 closed: the walk passed A, B and C (§567); Stage 1 ticked.** Walk D (does the staging edge
  hold the games check, §9) is held until the push to staging (owner: "close this walk for now"). Next on this ladder:
  Stage 2 (field status), which starts with its count of typed-only games (dev, counts only) and its drawing session;
  Track P continues with Session P3 beside it. *(2026-11-26: the owner marked §567 complete and successful, walk D
  included; no step results were pasted for D.)*
- 2026-11-25 — **Track P Session P2 built: Prospect clubs, Make one, the sample and the marking (T2–T6; drawing tabs 2,
  3, 5).** Nothing committed at writing; the owner's word commits it through a private index. **Migration 536**
  (`organization_previews.sport` + `.province_code`, and `make_preview_club(...)`, the ONE creation step, SECURITY
  DEFINER, service role only) **applied to dev 2026-11-25 at the owner's word** ("Apply it to dev now"), re-applied
  after review; production on the steps list, ORDER after 535. In one transaction it makes the club with `is_preview` in
  its own insert (never a customer first; free start, `is_discoverable false`), its record, its site words, and the fixed
  sample (T4): "Sample House League {year}" open until Mar 31 (3 divisions × 4 teams), 4 rep teams in a "Rep" group
  ("{first word} U11 Comets"…; "St. Mary's" keeps its "St."), "Sample Indoor Classic" on the meeting day with its
  listing switch OFF and its first game at the meeting time (T5, live by the clock), opponents from invented towns
  (/marketing found Fenwick and Pelham are real), 3 sponsors named "(sample)"; no member, no team contact, no
  registration, no dues (T3). Refusals re-checked under one advisory lock: PV010 five open (T6), PV011 a club of that
  name, PV015 a preview of that name, PV012 the address, PV013 Québec, PV014 the meeting outside the next 60 days.
  Probed on dev: a rolled-back make (every row as above), PV011/PV013/PV014 live, then one real make ("Probe Valley
  Softball") whose pages were fetched and then deleted (the sample went with it; the record stayed, stamped Removed, and
  the walk shows it). **Who owns which part of the shared frame:** P2 owns the band line in `app/[orgSlug]/layout.tsx`,
  the title template and description there, and the footer line in `ClubFrame`/`ClubFooter`; Stage 1 owns the home
  (`ClubSiteHome.tsx`, untouched here).
  **What was built:** Prospect clubs (`app/platform-admin/prospect-clubs/`; owner only by the ONE owner allowlist,
  re-exported as `lib/platform-owner.ts`, menu entry after Leads; table → cards at 640, count line, Search, empty state;
  claimed rows open Clubs & portals, open rows open the club's site in a new tab until P3's room window); the make window
  (`MakeClubWindow.tsx`; every refusal in place; colours read from the logo in the browser; "Nothing was made. Try
  again." reported to Errors); the route (`app/api/platform-admin/prospect-clubs/route.ts` → `lib/prospect-clubs-server.ts`:
  owner gate, the logo's bytes sniffed, upload to `org-logos/{id}/logo.{ext}`, the one step, the logo taken back out on a
  refusal and kept when a lost answer turns out to have made the club). **The marking:** `PreviewBand` above the club's
  bar on every page under the org layout (tournament pages too), not pinned; the footer line with a mail link to the
  removal route (`previewFoot`, also at the foot of pages without the club frame); "(preview)" in every title and share
  title and the band's words as the description (club pages, the org template, the tournament layout, a game page); the
  "Built on FieldLogicHQ" credit shown on a preview though it is on the free start. **Closed on the server:**
  `lib/preview-write-refusal.ts` in every public write (the house league sign-up and its five sibling routes, the family
  form door, the tryout sign-up, tournament registration, both pay links, the sponsor link door, tournament and team
  follows), before the body is read where the route knows the club first; the house league and tryout Register pages
  show "Registration isn't open on this preview" (`PreviewClosedForm`); the tournament Register page already forwards a
  free-plan club to the event. **Refused files:** club, team and tryout share images fall back to the plain card;
  tournament, game and team share images draw none; the team calendar feed, the rules PDF and the form's documents.
  **Build check:** `tests/unit/preview-club-p2-guard.test.ts` (every public write route in the visitor-facing folders
  refuses, goes through a door that does, or says why it cannot be reached; the files; the marking; the creation step;
  the list and window rules as behaviour). **Reviews, all applied:** `/marketing` (14 strings; kept as drawn: the
  "Preview" pill and the plain "Rep" heading, T4's "team rows carry no tag"); `/design` (no must-fix; phone cards, 44 px
  Change buttons, the meeting field's error, the close-only cap window, quieter removed rows, the band's 16 px inset,
  the handshake icon, the mail link); `/review` (no high; the lost-answer logo, the `*` wildcard in a name pre-check
  removed in favour of PV011/PV015, the owner-allowlist coupling noted in `lib/bookkeeping-access.ts`). `/docs`: none
  needed, a platform-admin-only page has no customer help. **Deliberate departures from the drawing, said to the
  owner:** no "Claim it" on the band until P3 builds its page; logos PNG/JPG/WebP, not SVG (a public bucket); after
  Make the window closes with a link instead of opening the room window (P3). **⚠ Before the first real preview on
  production, P4's removal must be live there, or the owner removes each one by hand (Find → the club → Delete).** Walk:
  [CLUB_WEBSITE_TRACK_P_P2_WALK.html](CLUB_WEBSITE_TRACK_P_P2_WALK.html), https://claude.ai/artifact/GE3Toi49EBuJbdUVUGXrZp
  (3 walks, 37 steps). Pre-existing, seen on the way: `app/api/public/stats` reads a tournament by id without its club.
- 2026-11-25 — **Stage 2 Part 1 done (the walk and the census, from code). Nothing drawn, nothing built.** Milton's three
  answers are still not in (`CLUB_WEBSITE_STAGE0_PROMPT.md` slot: "not in yet"). Counts: `.probe/club-website-stage2/`
  (`counts.sql`, `run.mjs`; production read as counts only, grouped by an anonymous index). Captures: see the capture
  line at the end of this entry. **Two corrections to the drawing prompt, from the code:** the Rainout's emails carry NO
  unsubscribe (they are service notices, `lib/league-schedule-mail.ts:5,316` → `lib/family-email.ts:270-273`); and a
  house league game DOES carry its diamond (`league_games.org_venue_facility_id`, on prod; DATA_DICTIONARY.md:8719 still
  says "dev-only"), the Rainout just never filters on it. **What the walk found, in the order it changes the work:**
  1. *Matching by place barely works, so A6's "typed by hand" group is the main path, not the edge.* Production has
     **0 places and 0 diamonds** in any club's list (6 organizations, none a paying club); all 134 rep events there are
     typed or blank, and no tournament diamond is linked to a club place. Dev: house league 107 of 120 games point at a
     real place (5 typed-only, all past, one fixture club); rep games 12 of 203 do (111 typed-only; the coach demo club
     alone has 13 upcoming / 47 past); tournament diamonds linked **2 of 62** (both Kestrel's). Of 116 typed-only games on
     dev, **5 match a place's name exactly**: typed text carries the diamond ("Riverdale Park — Diamond 2" 31 times), so
     a whole-name match misses it. The Rainout today matches the display string exactly, case and all
     (`lib/league-rainout.ts:106`), never sends the place to the server (route :58-71) and stores none
     (migration 427:36-51). A third place system also exists: `rep_team_events.place_id` (the team's own places).
  2. *Tournament games reach the club's place only through a linked diamond* (`diamonds.source_org_venue_id`, set only
     by importing from the Venue library, `lib/tournament-venue-copy.ts:91-118`). So the hand-off finds nothing for most
     tournaments. And the Rain delay cannot be opened pre-filled: `?tool=rain-delay` opens it
     (`schedule/page.tsx:259-272`), but there is no day or field input, and its Field filter takes ONE diamond
     (`ShiftDayModal.tsx:118-137`). Its families hear through a pinned post on the public schedule and push (fans on
     Tournament Plus, staff and coaches); it sends no email (`ShiftDayModal.tsx:277-294`).
  3. *A held Rainout is invisible to the public* (`lib/league-game-changes-server.ts:147-177`): with "Email now" off, the
     games stay "on" on every public page until the changes are sent. A closure strip written at once over a held
     Rainout would say "closed" above a schedule that says "playing". One act cannot offer hold the way the Rainout does
     without the strip waiting too.
  4. *A game being played is called off with the rest.* Neither tool has a live state: both take every `scheduled` game
     on the day, so a noon closure postpones the 11:00 a.m. game mid-play; a scored game (`completed`, or the
     tournament's `submitted`/`completed`/`forfeit`) is never offered (Rainout: `lib/league-rainout-server.ts:27`,
     migration 427:119; Rain delay: `ShiftDayModal.tsx:109`, migration 178). Already postponed or cancelled: never
     listed. Both refuse the whole press if a game changed since the window opened (migration 427:121-122).
  5. *The notice holds one line at a time, now, with no place.* `org_site_notices` (migration 343:83-96): no start time,
     no place, no link; "showing" = newest not ended (`lib/db.ts:1420-1431`), and posting a new one ends the old
     (`lib/db.ts:1440-1463`). So a closure strip would end the club's own notice; two closed places = the second
     replaces the first; tomorrow's closure cannot be set tonight. Ends: "Tonight", "Tomorrow night", "Pick a date and
     time" (`lib/public-site-words.ts:167-174`). It shows on club and team pages and house league pages, **not on a
     tournament's pages** (`lib/consumer-routes.ts:66-71`, `components/public/ClubFrame.tsx:73`), and carries no link.
  6. *The home's band knows only a status, for today.* "Not being played today" takes today's postponed, cancelled and
     moved rows (`lib/club-games-home.ts:207`); more than 3 in one season fold to "N house league games postponed" with
     "{season} · {place if all at one} · from {time}" (:166-191). It cannot tell a closure from a coach's cancel, and a
     closure for tomorrow reaches only the notice slot. Rep has no postponed state; a cancelled tournament game is
     dropped (`lib/club-games-read.ts:186,218`). The home has no News section yet (`lib/club-site-sections.ts:75`).
  7. *Rep games have nowhere to put a mark.* `rep_team_events.status` is `scheduled|cancelled` only (migration 135:14);
     no note or flag column. The Coaches Portal already has the idioms to reuse: the "Moved" chip ("The organizer moved
     this game", `components/coaches/ScheduleCalendarViews.tsx:261-263`), `ClubSourceNote` and the amber "Hand-back
     asked" pill (`components/coaches/ClubSlotParts.tsx:57-80`). The only club-to-coach email today is the club schedule
     send (`lib/club-schedule-send.ts:1107,1194`, practices only, the platform sender with the admin as reply-to).
  8. *Four different role sets.* Rainout: owner, admin, league admin (`lib/house-league-access.ts:47,104-113`). Rain
     delay: `update_schedule` = owner, admin, staff, staff only on assigned tournaments (`app/api/admin/games/route.ts:1048`,
     `lib/api-auth.ts:460-465`). Notice: owner, admin (`lib/public-site-builder.ts:36`). Places: owner, admin, league
     admin, or `create_tournaments` (`lib/venue-library.ts:27-31`). There is no tournament-admin or rep-registrar role.
     Two shipped patterns show a person what other programs hold without a door: the club calendar's clash line
     (`lib/club-calendar-view.ts:278-290`) and the Venue library's "Booked by" (`lib/venue-library.ts:89-105`).
  9. *Two gates already disagree.* Rainout and Rain delay: `bulk_reschedule` = Tournament Plus (`lib/plan-features.ts:107`).
     The club's places: League, Club, Club · Association only (`hasOrgVenueLibrary`, :174-176). A club-wide closure is
     built on places, so it cannot reach a Tournament Plus club. For `/strategy`.
  10. *Sends on a busy Saturday (dev, counts only).* The busiest upcoming mixed day is Milton Sat Dec 5: 3 house league
      games in 2 divisions + 2 rep games. Closing the whole day: **54 family emails, 6 coaches copied, 1 rep head coach**.
      The busiest place that day (Sam Sherritt Park): 34 families, 4 coaches. A ceiling by a few (bad addresses drop at
      send). `league_rainouts`: 0 rows on dev and prod. Dev data is thin; a real Milton Saturday would be larger.
  11. *Put back.* The Rainout's "Put all back" works only while every change is still held and no game changed since
      (migration 427:145-191); once sent: "These changes were already sent, so they can't be put back." Stage 0's Reopen
      words already say this. The Rain delay has its own undo (`bulk-restore`, `games/route.ts:1231-1305`).
  12. *Club events do not exist in code* (no table, no admin screen). E7 rides with whichever of this stage and Board
      Ready Stage 5 lands second, as E6 and E10 do.
  **What a build would need that does not exist (for `/db`):** a closure record (place, optional diamond, first day,
  until, postpone or cancel, the families' line, who, Reopen who/when); the Rainout's record gaining its closure and
  place (one per season per day, so a closure "Until" Sunday is several); a mark on a rep event (status cannot carry it);
  the notice gaining a start time and a link to its closure, or the strip read from closures rather than notices (which
  also lets two places show); the Rain delay taking a day and a set of diamonds (code, no migration). Stale dictionary
  lines for the same unit: DATA_DICTIONARY.md:8146 and :8692 (house league "postponed" called dead; the Rainout and
  Postpone write it, and migration 411's time move does too) and :8719 (the diamond column called dev-only).
  **Spelling (§9):** "Rainout" on the house league button, window and help (`lib/league-rainout.ts:163-164,291`;
  `lib/help-content/house-league.tsx:969-1077`); "rain-out" in coach copy (`coaches.tsx:1403,1409`, the announcements
  page :61, the team page :1022, `RepAnnouncementEditor.tsx:291`); "rained out" in help titles and release notes.
  **Captures** (390 and 1280, DPR 1, Kestrel Bay on dev, 2026-11-25): `docs/projects/active/club-website-stage2/today/`
  (41 files; scripts `.probe/club-website-stage2/`): the house league admin schedule, the Rainout window (whole, and
  with Email unticked), its held result and its put-back question, the public schedule (U11), standings, season page,
  the club home, the rep team page (u13-ospreys), the tournament Rain delay open (not pressed), the Venue library, and a
  rep coach's schedule, event sheet and game page. The result was made by a held Rainout on Sat Nov 28 (3 games,
  postponed, no email) and put straight back, twice; checked after: the 3 games are `scheduled` with only `updated_at`
  changed, no change rows or email log for the season, 2 `league_rainouts` rows left stamped put back. The notice-up home
  is Stage 0's Milton staging capture (the notice frame has not changed since). Window seen: the place picker lists
  whole places ("Alder Fields", "Harbourview Park"); the diamond shows only on each game's line.
- 2026-11-25 — **Stage 2 Part 2 drawn and published (Close a place). Nothing built, nothing ruled, nothing committed.**
  Page: [CLUB_WEBSITE_STAGE2_DRAWINGS.html](CLUB_WEBSITE_STAGE2_DRAWINGS.html), https://claude.ai/artifact/N332KzJg8NgFJb4oZvJhwM
  (built by `.probe/club-website-stage2/build.cjs`; 10 tabs; 17 asks K1–K17 with a paste-back, listed in §7). Kestrel Bay,
  Sat, Nov 28, phone first (390) and computer (640 kit dialog, 1280 home), before = Part 1's captures. Milton's three
  answers still not in (the asks tab says so). **Heard before the asks:** `/strategy` (K14: League Plus, Club, Club ·
  Association on the places gate, no new key, Close a place replaces the Rainout everywhere; verified Tournament Plus has
  no house league, `lib/plan-config.ts:35-39,83,96-98`; drift flagged, not fixed: `PLAN_PRICING_FACTS.md:128` still calls
  the Rainout "not built"); `/legal` (the rep coach's email is most likely not commercial, no unsubscribe, must carry the
  club, who sent it, why, a reply line, no link or offer, sender "{Club} via FieldLogicHQ", admin reply-to; families'
  emails unchanged on the Rainout's path; the strip fixed words only; verified `lib/family-email.ts:270-273`, Privacy
  2026-11-24 §12; review `docs/agents/legal/CLUB_WEBSITE_STAGE2_CLOSE_A_PLACE_REVIEW.md` + its index row, written by that
  pass, uncommitted); `/db` (the build's shape on tab 9: a closure record, each Rainout linked to its closure, the rep mark
  as its own record beside the game so two closures never overwrite each other; one press that locks every division
  first and undoes everything on any refusal (migration 427's refusals are returned, not raised); the strip read from
  closures, the notice untouched; **"Link both" is not harmless today**: a newly linked place counts as a moved game and
  would email families, `lib/league-game-changes.ts` `placeDiffers` compares ids (verified), so the change log must learn
  it; dictionary lines stale at DATA_DICTIONARY.md:8146, :8692, and :8717/:8720/:8723 + :9000/:9003 ("dev-only")).
  **What the drawing recommends** (each an ask): the Rainout's people close and reopen (K1); a place or one diamond (K2);
  Day + Until, the strip from the press ("closed tomorrow (Sat, Nov 28)"), ending by itself (K3); one strip box, a line
  per place, before the club's own notice (K4); no hold, it sends at once (K5); a started game listed unticked (K6);
  typed games found by name inside the typed text, "Link both" silent (K7); no wait on R4, a no-places state (K8); the
  rep mark on the coach's schedule and game sheet and on public team pages, family schedule and the home's band (K9);
  the coach email in /legal's words (K10); Reopen takes down the strip and marks, emails the coach one line, games stay
  waiting (K11); no strip on tournament pages (K12); the Rain delay opens on that day and those diamonds (K13); the gate
  (K14); the house league "Rainout" button opens on that season's places, "Rainout" one word (K15); the strip carries no
  admin words (K16); "Needs a new date" at the top of the public schedule while it holds a game postponed this week
  (K17, every Rainout). **Reviews applied:** `/ux` (4 must-fix: button count = the summary; typed games left unticked get
  an amber result row; Reopen gets a result with "Give them new dates" and a coach line; the Rainout button opens on the
  season's places, not the whole club — K15 reframed; plus the phone window folds decided groups, "Place closed" rows
  say why, K11 gains the "put back unstarted" option, K17 labelled as every Rainout, no-head-coach case); `/design` (7
  must-fix: the view switch at 44 px on a phone, group headers in the display face, the partial tick, w-typed's count,
  the coach chips and the club source note redrawn as shipped (`coaches.module.css:6457,6481,3327`), 44 px links and
  Reopen); `/marketing` (one pass: the coach email subject/body/foot in the shipped group-email lines, "From {Club} ·" not
  a bare "From the club" (`ClubSlotParts.tsx:9`), "Needs a new date" not "New date needed", the rep row's line = Stage
  0's "Lions Park closed · waits for a new date", "Diamond 2 at Lions Park is closed today.", "closed tomorrow (Sat, Nov
  28)"; picks **"Rainout"**: 6 coach strings say "rain-out" (`coaches/teams/[teamId]/announcements/page.tsx:61,86`,
  `coaches/teams/[teamId]/page.tsx:1022`, `RepAnnouncementEditor.tsx:291`, `help-content/coaches.tsx:1403,1409`); "Rained
  out" titles are a different word; the spelling check has no rule for it, adding one is the owner's call).
  **Recommended order after ruling:** the migration (with the dictionary and snapshots) → Pass 1, the window and the
  press → Pass 2, what people see (tab 9).
- 2026-11-25 — **Stage 2 ruled and its build prompt written. Nothing built.** The owner: "Agree with all
  recommendations. Can you make the build prompt?" — K1–K17 all A (§7). Prompt:
  [CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md), three sessions (2A the migration and the
  press, 2B the window and Reopen, 2C what people see and the close). Read as part of K15 and K14, and named to the owner
  at hand-off: K15's "one word everywhere" adds a "Rainout" rule to `check:spelling` (not watched automation;
  AGENCY_RULES needs a ruling to widen it, and this is it); K14 is a gate change, so `/strategy` logs it and fixes
  `PLAN_PRICING_FACTS.md:128` in the gate's commit (2B).
- 2026-11-25 — **Stage 2 Session 2A built (the database half of Close a place; nothing anyone sees).** Start conditions
  held (K1–K17 ticked; Milton's answers still "not in yet"; club events still not in code, so E7 waits for 2B's check).
  **Landed:** migration `539_a_closed_place_closes_for_every_program.sql` — `org_place_closures` (one row per closed place
  per press: place / one diamond / every place, by id and name, Day and Until, shows from the press to midnight after
  Until, postpone or cancel, the families' line, who closed and reopened), `league_rainouts.closure_id` + `org_venue_id`
  (one Rainout row per closure, season and day; unique, the retry guard), `rep_event_closure_marks` (the mark beside the
  game, its time and place when marked; "the coach moved it" is read); `org_place_closure_press` (one step: places held,
  divisions locked in id order, rows locked, every refusal before the first write, a retried press key replays) and
  `org_place_closure_reopen` (stamps only; no game moves, K11 A); the recorder learns "Link both" is not news, ONLY while
  the press's transaction-local `league.quiet_link` is on around its own link step. Server: `lib/place-closures.ts` (the
  one matching rule mirrored, the mark rule, the strip's place-words-only shape) and `lib/place-closures-server.ts` (the
  press and Reopen wrappers; `closuresShowing`, `standingRepMarks(orgId, ids)`, `leagueClosureReasons(orgId, ids)`,
  `placeClosureSource` for 2B's window: house league, rep, tournaments K13, practices). The send's net effect reads the
  quiet link from the gap it leaves between held rows (`quietLinkOf` in `lib/league-game-changes.ts`), so the claim, the
  email's Now and its "Was" all agree, with no extra read. **How rep's own places are read (the prompt's "say how"):** a
  team place (`rep_team_events.place_id` → `rep_team_places.name`) is typed text — searched beside the game's own typed
  place, "maybe" at most, never ticked. **Proof:** `scripts/club-website-stage2-closure-check.sql` (rolled back, dev):
  T1–T15, 31 checks, all pass on the applied schema — all or nothing across two seasons, a retry runs once, "Link both"
  records no row while any other writer's link still does, the strip's window, a second closure keeps the first mark,
  Reopen moves nothing, draft / finished / another club / a gone game, one diamond, two places, the matching cases.
  Unit: `tests/unit/place-closures.test.ts`, `tests/unit/place-closures-guard.test.ts` (83 with the change-log and Rainout
  suites, all pass); typecheck and focused lint clean. Dictionary: both tables, the two columns, and the stale lines
  (house league "postponed" called dead; the place columns called dev-only — on production, schema read 2026-11-25).
  Production step: `MANUAL_PROD_STEPS.json` 539, pending (safe to apply ahead of the code: nothing turns the quiet link on).
  **/review (four lenses) found no Critical or High; applied:** the quiet rule had been on for EVERY writer (the club
  schedule's time move keeps old typed text, so a real move to a place whose name sat inside it would have gone
  unheard) — now the press's switch only; the email's "Was" line would have called a quietly linked game's place
  changed — the net now carries the place with the link; places held FOR SHARE first (a rename or delete mid-press);
  "finished" read after the locks; rep rows locked only when games (a practice id could have taken a lock in the club
  schedule's opposite order); a game gone since named as changed, not "not found"; a link must be on and unscored; the
  two id readers fenced by club; more lock errors read as "try again"; the window read refuses a place twice; indexes on
  the mark's team and the Rainout's place. **Accepted, recorded:** Undo of an OLDER held change unlinks a quietly linked
  game (families' place unchanged); a malformed id is a 500, not a refusal (2B's route validates, as the Rainout's does);
  a typed game naming two closed places is filed under the first. **For the owner (named, not ruled):** once a typed
  game is linked, family pages label it with the place's name ("Lions Park"), not the typed words ("Lions Park —
  Diamond 2") — how every linked game reads today; and a tournament diamond links to a place, never one diamond, so a
  one-diamond closure lists the tournament by its place. **For 2B:** make a press key per window open; the route maps
  refusals to words and validates ids.
- 2026-11-25 — **Stage 2 Session 2B built (the window, the result and Reopen; families' pages unchanged until 2C).** Start
  conditions held (2A committed `7d8c0d984` and reviewed; Milton's answers still "not in yet"; **club events still not in
  code**, so the window's events group is not built and E7 rides with whichever of club events and this lands second, as
  E6 and E10 do). **Landed:** `lib/place-closure-window.ts` (pure: K1's `canClosePlace` / `seesEveryProgram`, the ticks,
  the counts — the Rainout's arithmetic, one email per family per division —, "Link both"'s targets, the strip preview,
  every word as `CLOSE_WORDS`), `lib/place-closure-window-server.ts` (the frame, the window's read over 2A's
  `placeClosureSource` with names, families as team sets and each rep team's reach; a house league admin gets rep as ids
  and times only; the sends after the press per season through the Rainout's own `sendRainout`; the rep coach email with
  its marks CLAIMED first; the Venue library's closed rows; Reopen's emails, claimed on `reopen_told_at`),
  `lib/place-closure-mail-words.ts` + `lib/place-closure-mail.ts` (K10, /legal's skeleton on the shipped group-email lines,
  kind `place_closure_coach`, From "{Club} via FieldLogicHQ", reply-to the pressing admin; no address → not sent, said in
  the result), routes `app/api/admin/org/place-closures/` (GET frame / read / a season's places; POST the press, then the
  sends) and `[closureId]` (Reopen), `components/admin/kit/club/places/ClosePlaceWindow.tsx` + `ReopenPlaceWindow.tsx`;
  doors: the Venue library's toolbar, the closed row at its top with Reopen, "Closed today" on the place's row, the
  Overview's "Close a place" beside This morning (`?close=1`) and a "Places closed" card while one shows, and the house
  league schedule's Rainout button (K15, on that season's places on the window's days, opening on its next day with games
  as the Rainout did). The Rain delay opens on the closure's day with the place's diamonds picked and one amber line (K13;
  `?day=&diamonds=&closed=`, the first open of the visit only). The shared `FormTable` gained an optional phone `fold`.
  **K5's evidence (the prompt's "say which"):** a held Rainout can still exist — every one made by the old window with
  "Email the families now" unticked, and a closure division whose send failed. So **Put all back is KEPT for an old held
  Rainout and RETIRED for a closure's** (the banner retries the send, says "A closed place on …", and the route refuses
  `back` for a closure record). **The one-season Rainout window and its press route are retired** (nothing opens them;
  its server read went with them). **K14:** the places gate on every route (404 below League Plus), the held Rainout's
  route moved onto it too (/billing: one gate, not an accident of the plan ladder); `/strategy` logged the decision in
  `BUSINESS_DECISIONS.md` and trued `PLAN_PRICING_FACTS.md:128`; no key, no price, `plan-config.ts` untouched. **K15:**
  `check:spelling` rule `rainout-one-word` (`\b[Rr]ain[- ]outs?\b`); the six coach strings changed; the help's hidden
  search synonyms keep "rain out" with `spelling-ok`, as `canceled` does. **/legal (shipped words):** holds; applied: an
  admin with no name on file → "Reply to this email to reach the admin at {Club} who sent it." / "Not right for you? Reply
  and tell them." (never "reach {Club}": the reply reaches the admin); the rep row says who is really emailed (its head
  coach, its coaches when it has none, or nobody). **/review (four lenses) applied:** a house league admin's press answer
  carried rep team names (now counts only, server side), their rep games are re-checked on the server against what the
  window offers; a retried press with a CHANGED selection after a lost answer would have replayed the first (the key now
  follows what is pressed); coach and Reopen emails claimed before sending (no double email on a retry); one season's
  failed send no longer hides the others ("Some house league emails didn't go"); Reopen's "still need new dates" counts
  postponed games only; the Rainout door followed TODAY's places after the Day changed (now the window's days); "Link
  both" counted a draft division's game; a re-read after a refusal kept a game ticked that had since started (K6); the
  Overview's door vanished for a house league admin and a League Plus club without rep teams; the "past" refusal ran
  before the replay check; the window promised "its coaches are emailed" for staff with no address. **Accepted,
  recorded:** an opponent typed like a web address may be auto-linked by a mail app (the email writes no link);
  a crafted `closed=` link can word the Rain delay's amber line (admin-only, escaped); a replay by another admin of the
  same club runs the owed sends with their reply-to; multi-day closures say "that day" for the tournament and practice
  counts and open the Rain delay on the first day. **Proof:** typecheck clean; 169 unit tests across the closure, Rainout
  and guard suites (new: `place-closure-window.test.ts`, `place-closure-window-route.test.ts`); `check:spelling` green;
  focused lint warnings only. The full suite's other failures are other sessions' files (named in the hand-off).
  `check:layout --changed` widened to the whole product (shared files) and does not run on the dev server: **skipped**,
  owed at the release sweep. **For 2C:** the help still describes the old Rainout window ("Email the families now", "Put
  all back") in `lib/help-content/house-league.tsx` (the Rainout article and its "by mistake" FAQ) — 2C's `/docs` pass;
  the old window's pure plan (`rainDays`, `rainList`, `rainSummary`, …) is now used only by its tests — 2C's `/simplify`.
  **For the owner (named, not ruled):** see §9's no-places item.
- 2026-11-25 — **Track P Session P3 built: the room and the claim (T5, T7–T10, T14–T16; drawing tabs 4, 6, 8). Walk
  published; nothing committed at writing.** Start condition held (P2 committed `74a7365c3`, walk closed `98cc31e3c`).
  **Migration 540** (`organization_previews.claim_code`, `preview_claim_tries`, the append-only `preview_claim_records`,
  the sample as reusable steps, and the room's and the claim's one-step functions, refusals PV020–PV027; see
  DATA_DICTIONARY) **applied to dev 2026-11-25 at the owner's word** ("Apply 540 to dev now"), re-applied after /legal and
  /review; production on the steps list, ORDER after 535 and 536. `/db` reviewed the shape before apply (one must-fix: the
  undo's "nothing added" check became a fail-closed scan of every club-owned table; lock order, guards on the sample steps,
  an advisory lock on the code door, the code only while open, all applied). **Who owns the shared frame:** P3 changed only
  the band line in `app/[orgSlug]/layout.tsx` (the band gains Claim it); the home stays Stage 1's.
  **What was built:** the room window (`app/platform-admin/prospect-clubs/RoomWindow.tsx`; opens from an open row and right
  after Make): QR (medium correction, wide quiet border) and the code, Copy link, full screen, the room card PDF (half
  letter, `lib/preview-room-card.ts`), New code, Let them try again after five wrong codes; the live game's score and Mark
  final (asks first) through `save_preview_score` (a save writes `submitted`, live by the clock; final `completed`); the
  save-failure line keeping the numbers; Change the meeting (the whole sample made again on the new day, the removal date
  with it); Email the link shown and refused while the mailing address is blank (nothing stored); Remove now through
  platform admin's own Delete. The claim (`app/(consumer)/start/claim/[slug]/`, `app/api/start/claim/…`): the code page
  first (our look), a 24-hour pass bound to the club and its current code carrying the claim through Start a club's own
  account step (its Terms tick unchanged) and its confirm email, the claim step (Stays/Cleared, /legal's paragraph, the
  authority tick), every failure frame; the claim route holds every Start a club rule (Terms first, one club, invitation,
  portal, Club on sale) and the one database step clears the sample, the marker and the tries, seats the owner, records the
  plan they came for (`club`), restamps `organizations.created_at` to the claim (T10 in every count) and keeps the paragraph
  with the tick in the record. Then today's plan step, trial and checkout, unchanged (probed: Club and Club · Association,
  90 days). Set up your club shows the "is yours" line for a claimed club. Prospect clubs: the claimed row's "{day} · Club, on
  trial" and the masked claimant; its window offers Undo the claim (T15) until a plan or checkout. One help line on Start a
  club (`recipe-set-up-your-club-t-next`). **Build calls, said to the owner:** Remove now types back the web address, as
  Delete does (the drawing said the name); Undo is narrower than "until a plan starts" (no checkout, no rename, nobody else,
  nothing added); step 4 of the checklist is not drawn ticked (its done rule needs a contact email); a forwarded link's code
  page keeps "For the club's board"; the room card sits outside the export engine's check (an owner-only staff card).
  **Reviews, all applied:** `/legal` (the record keeps the paragraph, the prune on every visit, the email help, "Not now"
  24 hours, the card's headline "A site for your club, already built", Terms linked in the tick, no fixed visitor salt;
  appended to its Track P review); `/billing` (no must-fix; T9 word for word, `/accounting` not needed; the claim forgets
  the start door; Undo hidden once checkout started; the cache forgets an undone club); `/design` (six must-fix: tokens in
  the room styles, the shared date field, the window closable while loading, the red code error, the card's long address
  and fitted logo; the card's type to the drawn sizes and centred, 44 px doors, the full-screen close hint, notices that
  clear); `/review` (no high; two medium: a claimer whose answer was lost goes on to the plan step instead of "already
  claimed", and one account cannot claim two clubs at once, PV027); `/docs` (the one line). **Proof:** typecheck clean (the
  one error is another session's test); 243 tests across the P3/P2/P1 guards, the Terms census and gates, sign-in
  destinations, the console colour guard and the window-foot guard; `check:spelling`, `check:dictionary` green; a
  rolled-back SQL probe of every function; page fetches (band, code page, codes, account step, forged pass, ended); a
  signed-in claim through the real routes (Terms first, the plan offer, the undo). **Accepted, recorded:** anyone can rest
  a club's door for an hour with five wrong codes (T7 as ruled; Let them try again is the remedy); an undo keeps the
  claimant's edits to the site words and logo. **Owed to P4:** the ended page on the club's own address (90 days), the one
  email and its consent record (and /legal's tick wording and roles for it), the removal. **⚠ Before the first real preview
  on production, P4's removal must be live there, or the owner removes each one by hand (Prospect clubs › the room window ›
  Remove now).** Walk: [CLUB_WEBSITE_TRACK_P_P3_WALK.html](CLUB_WEBSITE_TRACK_P_P3_WALK.html),
  https://claude.ai/artifact/4VxedNNBxzvLdKUToKKtV9, Owner QA Ledger §571 (3 walks, 47 steps).
  **Room window relaid out (owner, 2026-11-26, during the walk; replaces the drawn order):** code, Meeting, live game,
  Email the link (now a titled box, with Their role its own field), then the removal date and Remove now (the record
  Delete's look, no rule above it); the score is locked until the start; doubled spacing fixed. Walk A steps 7, 8, 10,
  13 and 19 reworded and republished.
- 2026-11-26 — **Stage 2 Session 2C built (what families and coaches see, the help, the walk). Nothing committed at
  writing.** Start condition held (2B committed `26f69ab8e`). **Landed:** the strip (K3, K4, K12, K16) on `stripSentence`,
  not a second sentence: `closureStrip` (`lib/club-notice.ts`) over `closuresShowing`, read by the club frame on every
  club page and only while the club site is on, never on a tournament's (the frame's own `wearsClubFrame`); at most four
  lines ("And N more places are closed." past four), the small line "Posted 7:10 a.m. by the club" (two times, or "by the
  club" for three or more) with " · ends tonight" only when every line does; it carries place words, days and two
  instants only, and takes an ended line down at its end time without a reload (`ClubClosureStrip`, no motion, no
  control), above the club notice. The rep mark (K9) on the five surfaces: the entry carries it (`FamilyScheduleEntry.mark`,
  read by `getFamilyTeamView` for its waiting games only, after the rule that made the view public), so the public team
  page, the club home's games part, the family schedule and the family home's Up next all read one field; a played,
  live or scored game shows its score, never the mark (`markShown`); the coach's schedule route returns the marks for
  the "Needs a new date" chip (list and week) and the amber note on the game's sheet. K17: `postponedLately` puts
  "Needs a new date" first on the public house league schedule for seven days after a postponement is SENT (the change
  rows' `sent_at`; nothing records the postponing itself). The old window's pure plan retired from
  `lib/league-rainout.ts` (`/simplify`: only its tests read it). The walk's day: `--closure-walk` on the extras seed
  (Lions Park, three house league games, one typed; the Ospreys' game; a Fall Classic game; daytime guard).
  **Heard:** `/simplify` (the mark onto the entry; one rule for played-anyway); `/review`, four lenses, high-risk (8
  fixed: played-anyway, the coach word, the extra read narrowed to waiting games, K17 chunked, the strip timer on the
  real clock, the empty "From ·", the dictionary; 4 rejected with reasons; footer in the hand-off); `/docs` (a "Close a
  place" topic in the club's guide, the Venue library's closed row, the house league Rainout article and its "by
  mistake" FAQ rewritten to point at it, the coach's "When the club closes a field", a role-path link, the popular
  "fields are closed tonight" answer pointing at Close a place); `/marketing` (§10, the 2B list settled with 2C's words;
  one proposal not applied with reason); `/design` at 390 and 1280 (the coach's week chip wrapped; the mark line made
  the row's second line under the title and the pill, after it wrapped to three lines beside the pill on a phone; four
  findings to §9); `/legal` (holds; the help now says the mark shows on the team page and the club home only when the
  team's schedule is Public). **Proof:** typecheck clean in scope; the closure, Rainout, guard and help suites green
  (`place-closures-2c.test.ts` new, 22 tests); `check:spelling` green; focused lint warnings only; the full suite's
  other failures are other sessions' files. `check:layout --changed` not run (§9). **Walk:** Owner QA Ledger §573,
  four walks, 34 steps. **For the owner:** §9's no-places call is still open; nothing was built for it.
- 2026-11-26 — **Track P Session P3 closed: the walk passed 47 of 47 (§571; A 19, B 16, C 12; no notes).** It saw the
  sample game go live at the meeting time, the check P2's walk missed. Committed `15da5e57a`, with the walk's two layout
  fixes `efb7df706` and `317704c69`. Track P's last session is P4 (the removal, the ended page, the one email); the
  nightly job still needs the owner's word in that session, and the email waits on the mailing address.
- 2026-11-26 — **Track P Session P4 built: the removal, the ended page and the one email (T11–T13; drawing tab 7).
  Committed `d3d1bcc5e`, the nightly job `0142cdf23` (2026-11-26, ahead of the walk).** Start condition held (P3 committed `15da5e57a`, walk passed §571). **Owner rulings in
  the session (asked before building, as the prompt required):** the nightly removal job **yes** (shared automation; its
  own commit, AGENCY_RULES 2026-09-26; T11 B's by-hand list NOT built); Today's **"Removal overdue (N)"** line yes (a
  missed or refused removal shows until it is gone); the address stop honoured by **every** FieldLogicHQ promotional send
  yes. **Migrations 547** (`remove_due_preview`, the removal record written by the removal stamp, `preview_email_consents`,
  `email_address_stops`, `purge_preview_email_consents`) **and 548** (the `preview-removal-nightly` schedule, 08:05 UTC)
  **applied to dev 2026-11-26 at the owner's word**; production on the steps list, ORDER 547 → the code → 548 (⚠ without
  547 every promotional email is suppressed: the stop is read fail-closed). **Who owns the shared frame:** P4 changed only
  the not-found branch of `app/[orgSlug]/layout.tsx` (and its metadata's): a missing club asks for a removed preview
  first; the home and the band are untouched. **Built:** the removal (`lib/preview-removal-server.ts`): every unclaimed
  preview past its day goes through ONE database step that takes the claim's own locks in the claim's order and re-checks
  "a preview, unclaimed, not removed, due" before Delete's own pre-cascade list and the club (a build check holds the two
  lists equal), then the stored files by Delete's same calls; files of previews removed in the last 7 days are cleared
  again; nothing emails the club. The route `app/api/platform-admin/preview-removal-nightly` (receipt-carrying, `run_jobs`
  by hand). **The removal record** is written by the removal stamp itself, so Remove now and Delete write it too (how:
  `day_30` | `removed_now`); no person. **The ended page** (`components/public/PreviewEnded.tsx`, our system-screen family)
  on the club's address and every page under it, and the claim page, /legal rec. 7's words, for 90 days, then the ordinary
  not-found; never the meeting, maker or logo; a live club always wins. **Today:** owner-only Growth rows "Removed
  tomorrow" and "Removal overdue". **The one email:** `lib/preview-link-email.ts` (/legal rec. 5 word for word; cannot be
  built without a mailing address) and its send (refuses on the address FIRST, keeping nothing; an officer's role, none
  pre-picked, no "Other"; not before the meeting day; the address stop; the consent record before the send; one per
  preview; our own mail); the room window's Email the link now posts and shows the one email once it has gone. **The
  unsubscribe** follows the address (its own token family and table), and `sendMarketingEmail` reads it fail-closed.
  **Build calls, said to the owner:** the removal runs early on the removal day (3:05 a.m. Toronto in winter), so a
  Tue, Dec 8 meeting comes down on Thu, Jan 7, the day every surface names; an undone claim past day 30 is removed that
  night (T11 as ruled); the deep tournament address of an ended preview keeps the tab title "Tournament" (the page itself
  is right). **Reviews, all applied:** `/db` before apply (no must-fix: one lock order with claim/undo/move; the only
  NO ACTION key into organizations is the facilities, whose own children go first); `/legal` (recs 5 and 7 and finding 4
  met; a build check that every sender of our unsubscribe link reads the stop; no Privacy/Terms change now, **the
  Privacy prospect sentence must be PUBLISHED before the mailing address is set**; appended to its Track P review);
  `/design` (the 404's own broken-link tile, the help as its quieter note line, the claim page's ended frame on the same
  system screen inline, its tab title, the send result as the kit's good notice); `/marketing` (the before-the-meeting
  line, `removeBody` in the ended page's nouns with the 90 days from its one constant, the two Today clear labels; spelling
  green); `/docs` (one sentence on Start a club's claim line; Prospect clubs stays owner-only with no help);
  `/review`, four lenses, high-risk (7 fixed: a consent row stranded by a request that died, a key reused after a
  refusal, an unset mail service using up the one email, the send allowed before the meeting's start, the claim page
  "ended" over a club that took the address, a silent recurring refusal now alerts, the ended read cached per request;
  2 refuted; accepted: a 200 with noindex, the small table's index, the domain release before the re-check (a preview
  has none), the sent-email log's 90 days of the address for staff, Remove now's record naming "platform-admin" beside
  Delete's own row, "stays up until" the removal day). **Proof:** typecheck clean in scope (the one error file is another session's test); the P4 guard (28) with
  the P1–P3 guards, the receipt, unsubscribe, email-kind and help suites; `check:dictionary` green; `.probe/p4-prove.mjs`
  on dev 18/18 (only the due preview removed with its sample and logo; the record; the ended page; the not-due one, a
  claimed club and a real club refused by the step itself; a second run removes nothing; the key without a receipt runs
  nothing; a by-hand delete writes `removed_now`); `.probe/p4-unsub-prove.mjs` 7/7. **Found, Track P's own from P3 (not
  in P4's lines, a small follow-up):** the grants guard fails on mig 540's `preview_claim_tries` (no UPDATE grant, by
  design); `club-share-census` (the room window's copy link reads `window.location.origin`, not the club's public origin);
  `legal-links-surfaces-guard` (the claim page's refused frame opts `StartFoot` into the legal line outside the census);
  `plan-reader-door-guard` (`lib/preview-claim-server.ts` reads a plan raw). **⚠ Before the first real
  preview on production,** 547 + the code + 548 must be live there, or the owner removes each one by hand. **The email
  stays refused until the mailing address is set, and the Privacy prospect sentence (/legal's P4 review) must be
  PUBLISHED before that.** Walk: [CLUB_WEBSITE_TRACK_P_P4_WALK.html](CLUB_WEBSITE_TRACK_P_P4_WALK.html),
  https://claude.ai/artifact/FEDVf85o1pc1j81gBQgzJB, Owner QA Ledger §575 (3 walks, 33 steps; the helper
  `.probe/p4-walk.mjs`, dev only, makes a preview due and runs the removal by hand).
  **`/simplify` before the commit (2026-11-26, four reviewers).** Applied: Delete’s file step is one shared helper
  (`lib/org-files-purge-server.ts`) that Delete and the removal both call; one day label (`previewDayLabel`, built like the
  removal date); the claim page’s ended frame is drawn by the ended page’s own component; the room window’s reads run
  together; unused state removed; the P4 guard reads source through the shared test helpers. No behaviour change, so no
  second `/review`. Proof after: typecheck and the guards (the one failure is P3’s known grants finding), spelling,
  dictionary, `.probe/p4-prove.mjs` 18/18, `.probe/p4-unsub-prove.mjs` 7/7. Seen and left: Today’s two owner rows are not
  in the shared waiting list; Delete’s record row and address release are still written twice; a preview’s files are
  cleared a second time in the run that removed it. The schema snapshots stay for the release (they carry other
  sessions’ migrations too).

- 2026-11-26 — **Stage 2 follow-up drawn and ruled (nothing built).** The owner found that Close a place takes one park,
  or all of the season's, so two of three needs two runs; then the same for two of three diamonds. Drawn in three
  versions (an always-open tick list; the owner's dropdown with chosen rows; ticked diamonds), M1–M8 ruled all A (§7),
  design check applied. Census from code for the build: the press and its window read both refuse the same park twice,
  and one guard test reads the press from mig 539's file only. Session 2D's prompt written; D1 ruled A the same day.
- 2026-11-26 — **Track P Session P4 closed: the walk passed 33 of 33 (§575; A 18, B 9, C 6; no notes).** Every session of
  Track P's build is committed, and the three with something to see (P2, P3, P4) are walked. Still owed before the first
  real preview on production: 547, the code and 548 live there. Before the email can send: the Privacy prospect
  sentence published, then the mailing address set. The four guards listed under P4's build entry (grants, club share
  census, legal-line surfaces, plan-reader door) were rerun after the pass and all four still fail.
- 2026-11-26 — **Track P closed (owner: "go ahead with 1-3").** The four failing guards pass again (`cf85bc916`): the
  claim page joined the legal-line census, the room window's link the club share census, the claim step's plan read the
  plan door's list; migration 540 carries the grants guard's own comment for the wrong-code table's narrow grant (the
  guard and the database unchanged). The plan door guard also named two files that were not Track P's: the tournament
  card-payment yes/no now asks the door whether the organization is canceled (the one behaviour change), and the guard
  reads CRLF files correctly. **Carried to the release:** 547 → the code → 548 on production before the first real
  preview; the Privacy prospect sentence published, then the mailing address set, before the email can send.
- 2026-11-26 — **Close a place walked: 34 of 34 (§573; A 15, B 7, C 5, D 7; no notes).** The house league admin's and
  the president's window, what families see on a computer and a phone, the coach's new date, and Reopen. B1–B3 and the
  opening note were reworded the same day (two teams are called Ospreys). Stage 2 is not ticked: that waits on the
  owner's word; Session 2D (several places in one press, committed `c3f999420`) has its own walk, §577, still to be done.
- 2026-11-26 — **Several places in one press walked: 45 of 45 (§577; A 9, B 8, C 10, D 8, E 10; no notes).** Choosing
  places on a computer and in the phone drawers, two of three diamonds with a rep game that has no diamond, Reopen one
  diamond then the other, and two parks from the house league schedule. The call on two separate presses (§7, Session
  2D) and §9's no-places call were both ruled later the same day, as recommended; neither is built. Stage 2 is not
  ticked: that waits on the owner's word.
- 2026-11-27 — **Stage 3 Part 1 done (the walk and the census). Nothing drawn, built or committed; Part 2 next.**
  Prompt: [CLUB_WEBSITE_STAGE3_DRAWING_PROMPT.md](CLUB_WEBSITE_STAGE3_DRAWING_PROMPT.md). Helpers' claims spot-checked
  on the lines marked "verified".
  1. *Captures* (390 and 1280, DPR 1, Kestrel Bay on dev): `docs/projects/active/club-website-stage3/today/` (20 files;
     scripts `.probe/club-website-stage3/`, read-only): club home, the U13 Ospreys public page, the house league season,
     the site editor's Look panel, the house league sign-up form (whole), the tryouts list and a closed tryout form, a
     coach's team home, a live game and a finished game's sheet. **Kestrel Bay has no banner on dev**, so the banner on a
     phone cannot be captured there; Part 2 draws it from Stage 0's Milton staging capture or by hand. **No rep tryout is
     open on dev**, so the open tryout form was not captured. Earlier counterparts: Stage 2 `club-home`, `rep-public`,
     `hl-public-season`; the Look panel, the sign-up form and the coach screens are new.
  2. *Every picture upload today.* Banner: owner or admin, public bucket `org-assets`, stored exactly as sent, public
     address, 4 MB, JPG/PNG/WebP by declared type (`app/api/admin/org-hero-banner/route.ts:64-74`, verified; limits
     `lib/org-image-limits.ts:7-10`, verified). **Remove only clears the column; the file stays public**
     (`route.ts:95-98`, verified). Club logo, tournament logo and the platform's preview-club logo: stored as sent in the
     public `org-logos` bucket (`org-logo/route.ts:46-53`, `tournament-logo/route.ts:52-56`,
     `lib/prospect-clubs-server.ts:82-91`). Sponsor logo (both doors): re-saved as a PNG, data dropped
     (`lib/sponsor-logo-image.ts:21-35`). Team crest: a 256 px data cell, re-encoded twice, served to team members only.
     Rules-screen files: public `resources` bucket, as sent. Every private family/permit/player file: private buckets,
     signed links (`.../roster/[playerId]/documents/[docId]/route.ts:53`), the pattern a hidden photo can use. Replacing
     a picture under another file type leaves the old file public. Dev: 1 club with a banner, 5 with a logo, 24
     tournament logos, 3 sponsor logos, 20 crests; 17 stored objects across the two public buckets.
  3. *Consent today.* House league: required document ticks (versioned, undo within 2 minutes only,
     `lib/club-form-family.ts:333-343`) plus an optional club-email box (exact words kept, no version). Rep tryout form:
     three boxes stored as yes/no with no words (`components/rep-teams/TryoutRegisterForm.tsx:300-367`). Guardian tier's
     "Before you join": versioned words (`lib/family-guardian-consent.ts:21,26`). **No photo question anywhere** (the
     sign-up capture shows the waiver and the email box only). **No consent can be withdrawn:** `family_consents.withdrawn_at`
     is read in three places and written nowhere (verified by grep); leaving a team ends the link and stamps nothing.
     Dev: 16 consent rows, 0 withdrawn.
  4. *The rep door.* **None.** The guardian tier is off unless `GUARDIAN_TIER_ENABLED` is the literal 'true'
     (`lib/family-guardian.ts:40`, verified); it is set on local dev only and has never been set on production. The one
     rep family form is the public tryout sign-up, which asks no photo question, and a returning player who never tries
     out (or one a coach typed in) has no answer anywhere. With no door, no rep photo ever shows.
  5. *Who may change the site; what a coach can hand the club.* Owner or admin only (`lib/public-site-rules.ts:17`,
     verified; `CLUB_LOOK_ROLES` in `lib/public-site-builder.ts:36`). A coach hands the club practices (hand-back, money
     back) and payment requests, never content. A send could start at the team home
     (`app/[orgSlug]/coaches/teams/[teamId]/page.tsx`), the game screen (`game/[eventId]`), the finished game's sheet and
     a tournament (`tournaments/[registrationId]`). Team staff and their per-assistant grants live on
     `rep_team_staff_memberships` (`lib/coach-capabilities.ts:~30-50,241`); a "photos" grant would be one more key.
     House league coaches are a different record (`league_team_coaches`, some with no account) with no Coaches Portal
     team home, and house league has no public team page (C2), so **a house league coach's photo has nowhere to show in
     Stage 3**. **Team structure** (board `team-structure`, Planning): not drawn, not ruled; its proposed model is a level
     limit (AD-2), a different axis from a "News and Photos" permission, which is a club-site capability.
  6. *Pictures in practice.* sharp 0.35.3 (libvips 8.18.3) **cannot read an iPhone's HEIC** (its HEIF input is AVIF
     only); nothing converts it. Picture inputs accept JPG/PNG/WebP only (`LookPanel.tsx:40`), and Safari should hand over
     a converted JPEG, which keeps its location data (not tested). No body-size setting; the proxy buffers 10 MB.
     Production builds with webpack for sharp. `prepareSponsorLogo` is the reuse point, but it is wired to a PNG logo
     box; a shared re-save (turn, resize, strip, choose format) is the build's helper.
  7. *Where a photo could leak.* The banner shows on the club home only (`components/public/ClubSiteHome.tsx:218`) and
     the tournament-only org home; it is in no share card, email or PDF. Share cards use the logo and are guard-tested
     "never a player" (`lib/club-share.ts`); a team page's card is a text card. The logo reaches emails, PDFs and share
     cards. Manifest, sitemap and calendar feeds carry no club picture. A team photo would leak only if wired into
     metadata, so the build's guard test names it.
  8. *What a build needs (for `/db`).* No media table exists. Needed: a photo record (club, team, season, optional game
     or tournament event from `rep_team_events`/`rep_team_tournament_registrations`, date, sender's staff membership,
     private storage path, state, who picked it and when, the 12-month clock); who is in it (photo to
     `rep_roster_players`); where it shows (team page, banner); the photo answers per sign-up with the words' version and
     who recorded them; a withdrawal written for the first time. Storage private, served through a route that checks the
     rule on every request.
  9. *§9's four findings.* (a) No withdrawal: **true** for the consent record (a document tick has a 2-minute undo;
     nothing else). (b) No take-down: **true**. (c) Location data in the banner and logos: **true**, all three plus the
     preview-club logo; existing files would need a one-off re-save. (d) The help text: **true**,
     `lib/help-content/house-league.tsx:335` ("a waiver, a code of conduct and a photo release. Every document is
     required."), keywords at :266-267 and :1389. **Recommended: build the location-data fix first, on its own; it needs the
     owner's word.**
  **Heard before drawing.** `/legal` (`docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md`, written this
  session): no re-verify trigger has fired; the 2026-11-27 approval (the `2026-11-28` files, registered but uncommitted)
  changes **nothing** for photos. Blocking sentences in that version: Privacy `privacy/2026-11-28.md:244` and Data Terms
  §12 :141 ("never shown on public pages"), Privacy :180 and Data Terms :38 (no "roster" on a public page; a team photo
  arguably is one), verified for the Privacy lines. Draft replacement wording and six owner questions are in the review
  file (Q1 the new versions ship before any photo shows, photo features behind a switch until then; Q2 private storage
  behind a rule-checking route; Q3 how long a photo is kept after a No; Q4 adults as subjects; Q5 who sees which player
  blocks a photo; Q6 a parent who writes to us). `/strategy` on C9 (a recommendation, not logged): the shelf rides
  `module_public_site` (League Plus, Club, Club · Association; `lib/plan-config.ts:97,121,146`, verified), no new key;
  a team page photo is Club-only because only rep teams have a public page (`module_rep_teams` :124,149); 2,000 photos
  per club on every plan, counted in photos; full refuses new sends with a plain line and never removes anything in use;
  a lapsed plan keeps the 12-month rule. Asks S1–S4 for the drawing. Milton's three answers: still not in.
- 2026-11-27 — **The owner ruled T1–T3 as recommended and said build the location fix first (§7). The location-data
  fix is built; nothing committed.** One re-save every public picture now goes through, `lib/org-image-resave.ts` (the
  bytes decide the type, the phone's turn is applied, the picture is fitted to a box, no metadata is written): the club
  banner (2560 × 1600 box), the club logo and the tournament logo (2048 square), a preview club's logo, and a rules-screen
  JPG/PNG/WebP (2560 square; **a widening the owner was told about before the build**: those are public phone photos
  too); the sponsor logo now calls the same re-save. Each stores under the picture's real format and removes the same
  name in the other two formats; **Remove banner now deletes the file** (it only cleared the column before); the banner
  address gains the logos' `?v=` stamp. The logos' stored shape is read from the re-saved picture. A refusal shows the
  sponsor logo's words. One-time pass for pictures stored before: `scripts/resave-org-images.mjs` (dry run on dev by
  default; `--write`; `--prod --write` **only at the promote with the owner's yes**): re-saves in place, same name and
  type, only what still carries metadata, and removes banner and logo files nothing points at. Checked: the new
  `tests/unit/org-image-resave.test.ts` and the affected suites (401 tests) pass, `tsc` and eslint clean; on dev the pass
  re-saved a planted GPS photo (upright, fitted, no metadata) and removed a planted unused banner, then found nothing on a
  second run; dev had nothing real to clean (5 pictures, none with metadata). Through the running app as Kestrel Bay's
  president: a GPS-tagged sideways banner was stored clean and upright, a TIFF called a PNG was refused, and Remove left
  no file (`.probe/club-website-stage3/banner-route-check.mjs`; Kestrel ends with no banner, as it began). The logo upload
  was not exercised in the app (it would replace Kestrel's stock logo); its route is pinned by the guard test.
  **Not changed, said plainly:** the storage service caches a public picture, so a just-removed or just-replaced picture
  can still open from that cache for a short while; HEIC is still unreadable (Stage 3's build).
- 2026-11-27 — **Stage 3 Part 2 drawn and Part 3's reviews run; published; 25 asks waiting. Nothing built or
  committed.** Page: [CLUB_WEBSITE_STAGE3_DRAWINGS.html](CLUB_WEBSITE_STAGE3_DRAWINGS.html),
  https://claude.ai/artifact/5Ru27Gr32MnaQ5vde4BGuH (12 tabs: start here, the family's question, the rep door, changing
  the answer, the coach's send, Photos to look at, who may pick, the site's face, take-down, every case, the build's
  shape, asks with a paste-back). Today's captures sit beside the drawings; the banner on a phone is drawn by hand (no
  banner on Kestrel dev, none on Milton's staging capture either); the open tryout form is drawn from its code.
  Changes from Stage 0's tab 11, each following a ruling: the coach no longer picks who is in a photo (the club does at
  the pick, W1); the question is optional (P1); no News post (Stage 4's); the sender's tick reads C8's softened words; a
  coach never learns why a photo is held (one cause-free "Held · The club is holding this photo").
  Shape as drawn: the family's question is its own card after Documents and agreement (one question per child, the fixed
  words once at the card's top); the tryout form gets its own optional card saying the answer has no effect on selection;
  rep families change by writing to the club, which records it (R3); Photos is a second tab on the Public site page (not
  a new sidebar row), with one view switch To look at · Answers · On the site; Answers is a table; "News and Photos" is a
  setting folded under Public site in the member window (sees answers by name, does not record them); a coach's send
  comes from the glance row, a game's "On this event" list and a tournament's header; "Send photos to the club" is a
  standard staff-sheet switch; delete lives at the bottom of a photo's own window, never on a row.
  **Reviews, all applied before publishing:** `/marketing` (one words pass: the fixed words gained "One Yes covers
  both" and "downloads", "Not used" became "Pass on", the video line no longer points coaches at the club's own page);
  `/legal` (MUST-FIX all applied: the tryout card, "on the website a name is never shown", the saved line stops
  promising the club's behaviour, Record a change, "nobody can be recognized: no player, no other child, no adult"; its
  verdict recorded as §8 of `docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md`; it accepted Q5's widening
  to the News and Photos holder on two conditions, both drawn; no recommended letter changed); `/ux` (the coach chips
  leaked a family's No by inference on a two-player photo, fixed; rep families had no way to change, now R3; sending,
  part-failure and the phone tournament door drawn; a coach's take-off reaches the club as "needs your decision"; the
  held photo's own actions); `/db` (answers get their own append-only record keyed to the sign-up, tryout or roster
  place, never `org_children` and not `family_consents`; photos stream through one checking route with no signed links;
  a removed roster player keeps holding photos back; a new season starts with no answers; the clear-out job copies the
  form-files sweep and needs the owner's word; deletion requests and exports learn the answers); `/design` (the rail
  draws Photos as a Public site tab, one lime per screen, delete off rows, Answers as a table, RepChip words, the shipped
  staff-sheet switches and member-window fold, KitDialog widths, the team page on the capture's geometry).
  **Left for the build prompt, not drawn:** the photo answer must not reach the evaluators' scorecards (guard test
  named); the platform-admin door for Q6's staff take-down; the CDN's handling of "do not store" to be checked at build;
  a rep coach given News and Photos sees every team's answers (help article). Milton's three answers: still not in.
- 2026-11-27 — **The location-data fix committed** (`9e751cbcb`, owner: "yes commit the location fix"), on its own,
  after its three test files passed again (45 tests). Its one-time pass over stored pictures runs on production at the
  promote, with the owner's yes.
- 2026-11-27 — **Stage 3 build prompt written** (owner: "write the Stage 3 build prompt"):
  [CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md). Six sessions; 3A (the policy wording) goes
  first because answers only come in at sign-up and the question cannot go live until the new wording is served. The
  reviews' findings are written in as build rules (the coach's one cause-free "Held", the tryout answer kept from
  evaluators, the holder sees but does not record, the no-team tick, the clock). Three things the build must draw before
  code (none was drawn): the Answers table and Record a written answer on a phone, and the platform-admin door for Q6.
  Owner's-word points named: the new policy versions, applying the migration to dev, the clear-out schedule, the
  location fix's production pass, any commit.
- 2026-11-27 — **The owner ruled Stage 3's 25 asks, all as recommended** ("Stage 3 asks: all as recommended"): A9 = B,
  the rest A (§7). The page's Asks tab now says so. Next: the build prompt. S1–S4 (the shelf on the public site's plans,
  team photos Club-only, 2,000 photos a club, full refuses new photos) are plan and gate facts for `/strategy` to log
  and to reconcile with `PLAN_PRICING_FACTS.md` before any gate is written.
- 2026-11-27 — **Stage 3 Session 3A: the three policy drafts written; waiting for the owner's approval of the words.
  Nothing frozen, nothing built, nothing committed.** Start conditions read: the 25 rulings are ticked; Milton's answers
  are not in; `GUARDIAN_TIER_ENABLED` is unset on production (the Amplify `master` branch; `true` only on the `dev`
  branch, staging), so R3 stands. `/legal` drafted Privacy (PH1–PH7), Data Terms (DH1–DH4) and Terms (TH1) from the
  2026-11-28 texts in `docs/agents/legal/drafts/` (`PRIVACY_POLICY.md`, `DATA_TERMS_FOR_ORGANIZATIONS.md`,
  `TERMS_OF_SERVICE.md`); `draftPath` set for Terms and Privacy so the dev preview reads them (the Terms draft carries
  §20's product words from `b891e6bbb` so the two §20 tests have their source; the legal tests pass, 269/274 with 5
  skipped by design). Side by side for the owner: https://claude.ai/artifact/EGiWGkKbCc5NScnBrzhjG3. **Findings:**
  (1) **No policy-change email exists** (no version has ever sent one; each was judged minor). Photos are a new use under
  Privacy §13, so the email is owed before the versions are current: **its build is a Stage 3 item for `/plan`**
  (closest pattern: the Payments Terms notice job; the registry's deferred `upcoming` field so the new text is readable
  before it is current). (2) **The clear-out must be scheduled before the photo switch goes on**, or PH5's 90-day
  promise can fall due with nothing running (the prompt puts the schedule in 3F on the owner's word). (3) A rep coach
  given News and Photos sees every team's answers (3E item 7), so "coaches never see" was reworded to "coaching a team
  never shows a coach an answer". (4) PH6 ("it no longer opens, even for someone who saved its web address") depends on
  3B's finding on the host's cache and `no-store`. (5) The Terms change is recommended minor under §18 (owner call).
  Owner calls open: approve the words; TH1 minor or significant; the clear-out before the switch.
- 2026-11-27 — **The owner approved the three versions' words and ruled the Terms change minor** ("words approved, Terms
  minor, run /plan for the email"). **Not frozen, on purpose:** freezing moves `current`, and the next promote (the
  sponsorship release is ahead) would serve the photo text before the §13 email; the drafts are marked approved and
  the freeze moves to 3A2. **`/plan` added Session 3A2, the policy notice** (build prompt): a version frozen with a
  future effective date, read at its own address and in force on that date by itself (ask A, recommended; B a second
  promote); one email to every account holder on the owner's press in platform admin, a record per account so nobody
  gets it twice, at least 30 days before; then the freeze. It runs beside 3B. The release order now holds the photo
  switch until the versions are current **and** the clear-out schedule exists. Widening recorded, not scoped: the Data
  Terms §6 new-company email to owners has no code either; 3A2's send is built so that audience is a small later
  change. Nothing built.
- 2026-11-27 — **The owner ruled 3A2's ask A** ("commit, and 3A2 is A"): the new versions take effect by themselves on
  the date the notice email names (`current` computed from the registered dates), not on a promote that day. 3A's
  drafts, the records and 3A2 committed on the same word.
- 2026-11-27 — **Stage 3 Session 3A2 built: the policy notice; committed.** Start conditions held (25 rulings ticked;
  Milton's answers not in, none bears on 3A2; `GUARDIAN_TIER_ENABLED` unset on production). **Two owner rulings this
  session** (asked before building, all as recommended): (1) **a missed send** — the send page shows "Send by" and refuses
  once fewer than 30 days remain; an UPCOMING version may then move LATER (never earlier, never onto a served date), which
  is a new notice, so everyone is emailed the new date (the registry's rename rule narrowed for not-yet-in-force versions
  only); (2) **the date is set at the release**: the three versions are frozen under the PROVISIONAL date 2027-01-11, and
  the release that first carries them renames them to that promote day + 35 days before production serves them.
  Dev apply of mig 558 on the owner's "yes, apply to dev". **Built:** the version in force is computed from the Toronto day
  (no stored `current`); an upcoming version is served at its own address with "Takes effect {date}", the page in force
  carries "A new version takes effect on {date}. Read it.", and the dated Terms, Privacy and Data Terms pages are now
  dynamic (they were prerendered, which would have frozen "upcoming" at build time). The three approved drafts are frozen
  word for word as `lib/legal-documents/{privacy,terms,data-terms}/2027-01-11.md` (diffed against 2026-11-28: only PH1–PH7,
  TH1, DH1–DH4), registered, `draftPath` null, drafts deleted (their owner-only tails carried into
  `PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md`). **Records › Policy notice** in platform admin (Super admin, `run_jobs`,
  fresh sign-in): what the notice names, the count, Sent, Still to send, Send by; one press sends paced batches until
  nobody is left. Mig 558: `policy_notice_sends` (one row per account per notice, keyed by the date) and
  `policy_notice_audience()` (confirmed, live, not staff, not an account whose every active club is a test club or a
  preview; dev: 115 accounts, 84 of them reserved test addresses the send drops). The email: `/legal` then `/marketing`,
  one pass (CASL: a notice, not a commercial message; the identification line, no unsubscribe; replies to privacy@); a
  new logged email kind, "Policy change notice". Guard tests: `tests/unit/policy-notice.test.ts`. **The owner approved
  the email's words** ("words approved, run /simplify then /review then commit"). `/simplify` (the "what is new" sentence
  keyed by the texts it announces, so the next policy change cannot carry the photo sentence; shared helpers) and `/review`
  (a long send asks for the sign-in again instead of stopping; a refused address is not retried first on every press; the
  audience reads to an empty page; a stale claim is taken by age, not by matching its timestamp) run and applied. **Owed:**
  a browser look. **A new rule for 3B/3C** (`/legal`, from the email's
  words "The photo features stay off until after {date}"): the photo switch may not go on before the day after the
  versions' date — a guard test with the switch. The send's date and count go in the notes file when it is pressed.
- 2026-11-27 — **Stage 3 Session 3B built: the database, private storage and the one rule; nothing anyone sees;
  applied to dev and committed 2026-11-27 at the owner's word** ("yes, apply 559 to dev and commit"). Start conditions held (25 rulings ticked; Milton's answers not in; `GUARDIAN_TIER_ENABLED`
  has no value on production per amplify.yml's record). **Mig 559** (558 went to 3A2): `photo_answers` (append-only, one
  subject of three, `seq` orders a subject's rows, roster-place rows club-recorded and written only), `photos` (team +
  season or neither; no team ⇒ the nobody-recognizable tick; a game gives the season; frozen at send; `removed` keeps the
  row for the coach's chip and queues the file), `photo_subjects` (SET NULL holds; one final untick), `photo_placements`
  (one live team photo per team and season, one live banner; `taken_down_source` club | platform for Q6),
  `photo_storage_removals` (the 518 pattern), the private bucket `club-photos`, and the data half of the rule
  `photo_may_show` + `photo_effective_answer` (R1: a tryout answer counts only for the same team and season). The member
  capability `news_photos` (owner + admin default). The server half and the route: `lib/club-photos.ts`
  (`orgMayShowPhotos`, `photoToServe`, `photoShowingOn`, `savePhotoFile` — zero cache time), `/api/public/club-photos/{id}`
  (streams; one not-found; `no-store`, `noindex`), the switch `lib/club-photos-switch.ts`, the words' one home
  `lib/club-photo-words.ts`, the answers module `lib/club-photo-answers.ts`. **Calls made where the spec was silent (said to
  the owner before building):** "the club shows a families' email" = the public site's contact email (no such setting
  exists; it is the address D2's line quotes); the switch is an env var (`CLUB_PHOTOS_ENABLED`, no amplify.yml line yet —
  the switch-on release adds it) AND, on a live key, the photo versions in force AND the day after their date (3A2's
  /legal rule), waived on a test key so 3C–3E can be tried on dev and staging; `PHOTO_POLICY_VERSION` names 3A2's
  provisional 2027-01-11 and a guard fails if the release renames the versions without it; the 90-day clock is worked out
  by 3F from the answers, not stored twice; a team photo with nobody left ticked holds (`/db`'s tighter option). **`/db`
  read it before apply** (a fresh agent): three blockers fixed — every guard trigger refused the FK SET NULL that a user's
  deletion makes (answers, subjects, placements); missing cascade indexes added; a no-team photo may carry no staff place.
  **CDN (asked):** staging's CloudFront passes `Cache-Control: no-store` through and does not cache it (`X-Cache: Miss`
  on repeat requests to a no-store route). **Guards:** `tests/unit/club-photos-guard.test.ts` (switch, one not-found,
  only the rule touches the bucket / placements / `photo_may_show`, no signed link, no coach surface reaches the answers
  through any import, the words pinned to their versions), `role-defaults-guard` (news_photos), `roster-delete-guard`
  (two tables explained), `org-storage-purge` (the bucket listed); the database half `tests/sql/club-photos-fixture.sql`
  (14 rules, run on dev after apply). Typecheck clean; the 11 other unit failures are other sessions' work in progress.
  **On dev:** mig 559 applied; the fixture 14/14; snapshots refreshed (the snapshot files are left for the next commit
  that carries them, as they also hold 556's and 558's uncommitted tables); `check:dictionary` OK. Committed BEFORE 3A2:
  the guard that the switch's date is a registered version is enforced from the moment 3A2's versions are registered. Not for 3B (recorded for the
  sessions that need it): a live placement on a photo that is passed, removed or re-filed keeps its slot until the app
  takes it down in the same write (3E); HEIC from a phone is refused by the re-save helper (3D decides).
  **`/simplify` then `/review`, 2026-11-27 (owner: "run /simplify then /review on 3B"), mig 559 re-applied to dev, fixture
  18/18.** /simplify: the update guards became ALLOW-lists (a later column is frozen by default) with one shared rule for a
  link going to NULL; the club-side check reads the club once by id with the door's grants (`effectiveOrgFactsForId`), its
  three reads and the rule's two halves run side by side, once per club per render; the shared `isUuid`, `isPreviewRow`
  and the test toolkit's `filesUnder` / `reachableFrom` replace copies. Skipped: dropping `photo_placements.place`
  (derivable today, but Stage 4's news posts may add a place) and the copied `org_id`s (the Answers view reads by club).
  /review (four lenses; nothing Critical): **fixed** — a recorded No could be lost when a coach undoes and redoes a tryout
  acceptance (the roster place's rows cascaded and the tryout's older Yes counted again): a club record for a roster
  place that came from this season's tryout now lands ON THE TRYOUT, and the effective answer is the LATEST row of both
  sources; a photo that is passed, removed or re-filed now leaves its places by itself (`photos_leave_their_places`, the
  one-photo slot frees) and a re-file unticks its players; the team-move guard records the five tables as staying (a
  Coaches Portal has no photo shelf; consent to one club never travels); the answer types forbid a family row on a
  roster place and clip names and emails; `discardPhotoFile` for an upload whose row failed; a failed file read is
  logged; an index on the removal queue; the guard now keeps every photo table inside the photo modules and forbids
  `next/image` for a club photo (its optimizer keeps a copy for hours, past a No — **3C and every later page use a plain
  `<img>`**). **For 3E:** a club can't yet grant "News and Photos" (no toggle in Manage member or row in the role guide;
  the member API already accepts the key). **For after 3A2 commits:** the switch's day-after test should pass its date to
  `pageVersionInForce(page, today)` (3A2's signature), so one clock decides.
- 2026-11-27 — **Stage 3 Session 3C built: the family's photo question (Pass 1, behind the switch); committed
  2026-11-27 (owner: "yes, run /simplify then /review then docs then commit"), after 3B's review fixes in their own commit.** Start conditions held (25 rulings ticked; Milton's answers not in;
  `GUARDIAN_TIER_ENABLED` absent on production per the 11-22 release record; **no camp sign-ups exist** — mig 556 has
  events of kind `camp` but no sign-up table — so **the camp card rides with whichever of camps' sign-ups and this
  stage lands second**; no camp form invented). Built to tabs 2–4: (1) the words' one home gained the card's own lines
  (`photoSignupFoot`, `photoTryoutFoot`, `PHOTO_YOUR_SIGNUP`, `photoSavedLine`), the versioned question untouched (pin
  unchanged); (2) `components/public/PhotoQuestionCard.tsx`, the kit's shipped Yes/No (neither picked, "Clear my answer")
  with the fixed words once at the top; on the house league form after "Documents and agreement", one question per child
  who will be signed up; the register route writes each placed child's answer through the answers module after
  placement (fail-closed: a failed row stays blank); (3) Your sign-up's Photos block on both pages (emailed link and the
  signed-in app; `yourSignupPhotos`) with its own route `photo-answer` — never the teams-made lock (/db trap 4); (4) the
  tryout form's card after "Before you submit", written into `photo_answers` on the tryout subject, never on the
  tryout row; (5) help: the "photo release" document suggestion and its search words removed, a staff line about the
  Photos block added. **Calls made where the spec was silent (said to the owner before building):** "Clear my answer"
  needs no schema change — it exists only before an answer is saved; a stored answer is changed, never cleared (a No
  counts the same; /legal: don't build a clear); the question is asked only when `photoQuestionContact` says so (switch
  on, `module_public_site`, a families' email — never ask for consent the family can't change), test clubs included so
  it is tried on Kestrel Bay; the club's FULL name in the words (no short name exists; the drawing abbreviated it).
  **`/marketing` (one pass):** "any answer" (not "either") for several children; the tryout foot names only the email
  ("…email {email} and the club will record the change."); "recorded by the club on {date}"; help "right away".
  **`/legal` build read (§9 of `CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md`), three MUST-FIX, all applied:** a family's
  own answer keeps NO email (the frozen Privacy keeps one only for a written answer); the answer stays changeable for as
  long as Your sign-up works, the season's end included (the build had closed it at the season's end — that was this
  session's own addition, against P4/c1 and the Privacy's "at any time"); the saved line is scoped to the season and no
  longer says "and the club has been told" ("Saved. For the {season}, {club}'s website stops showing photos that include
  {child} right away. …") — a house league No does not hold the same child's rep photos. Also applied: no "Clear my
  answer" in Your sign-up's editor. **Owed to 3E (switch-on gates, from /legal's SHOULDs):** "Record a change" must exist
  before the switch goes on (the tryout foot promises it); a coach who also holds News and Photos must not see a
  tryout-form answer before the player is on the roster (else "the coaches and evaluators never see it" is untrue).
  **Owed to Stage 4:** a house league family whose Your sign-up link has stopped working (30 days after the season)
  changes its answer by writing to the club, and the Answers view is rep only (R2) — harmless while house league photos
  have no public place, but Stage 4's news must give the club a way to record it. **Owner/`/legal` questions recorded,
  not acted on:** the frozen Privacy `2027-01-11` §(What a photo never carries) says "A player's name is never shown with
  a photo" — /legal suggests "on the club's website" to match the form (a frozen version: a change is the owner's call);
  /legal's SHOULD to hold the house league card until a place exists contradicts ruled H1, which stands; lawyer's-eye
  flags: the latest answer wins, so a second guardian with the link can flip a No; the question says "your child" (adult
  players). **Guards:** `club-photos-guard` 31/31 (adds: no evaluator scorecard, club tryout list or tryout screen
  reaches the answers; every writer and page asks `photoQuestionContact`; the photo route never takes the lock or the
  season-end; a family row keeps no email; the saved line names the season). Typecheck clean; the 56 unit files that read
  the touched files pass (1,712); spelling and dot-join checks clean. Dev: `CLUB_PHOTOS_ENABLED=true` added to
  `.env.local` (Kestrel Bay: Club plan, families' email set). No migration. Walk owed.
  **`/simplify`, `/review`, `/docs` (2026-11-27).** /simplify: the "is it asked here" check moved INTO the one family write
  (`appendFamilyPhotoAnswers` asks `photoQuestionContact` itself and answers 'saved' | 'closed' | 'failed'), so all three
  routes write through it and none can forget the check (the guard now asserts that structurally, on comment-stripped
  code); the card split into the one-question `PhotoQuestionField` (Your sign-up's editor uses it, no `bare` mode) and
  the form card; Your sign-up reads `liveRow` and the answers module's type, reuses the form's Change/Save/Cancel words,
  skips the read while the switch is off. Skipped: a slimmer opener for the photo route (`openFamilyForm` also reads the
  form and the teams-made state; a change to shared infrastructure), batching a family's rows into one insert (each child
  fails on its own today), passing the page's contact into the check. /review (four lenses, nothing above Low): fixed — a
  `null` body is a 400, not a 500; Save is off while the pick equals the stored answer (else a club-recorded written answer
  was re-stamped "you answered today"); the block lays its saves over the server's read (a refresh from the page's other
  editors showed stale rows); the saved line builds the possessive through `possessive()` (the possessive guard). Owner
  notes, unchanged: a photo write that fails or finds the question closed is silent on the form (fail-closed, the foot
  says a blank counts as No; a tryout family has no Your sign-up to see it — 3E's Photos screen is where the club sees
  answers); no per-child cap on Your sign-up's appends (throttled; 3E to decide). /docs: the tryout consent FAQ
  (`faq-tryout-consent`, rep teams guide) names the optional photo card, kept apart from the application, the list, the
  export, the scorecards and the evaluators. Guard 31/31; 101 related unit files pass (2,292); full unit run 19,705 pass. **Walk:** Owner QA Ledger §586 ([CLUB_WEBSITE_STAGE3_3C_WALK.html](CLUB_WEBSITE_STAGE3_3C_WALK.html), 34 steps, published 2026-11-27). **PASSED 34 of 34 on 2026-11-27** (owner paste-back, no notes); the walk's Calls 1 and 2 were put to the owner and both ruled the same day as recommended, built and committed apart from these records ("yes, go ahead with both and commit"): **Call 1**, the tryout question names the season's YEAR ("…if they make the {team} for 2026", as tab 3 drew it), the type now refusing a season's name, so 3E's "Copy the question" takes the year too; the question's template and version are unchanged. A season that spans two years shows its one recorded year. **Call 2**, the upcoming Privacy Policy's line now opens "On the club's website" (`/legal` review §10), changed in place before production and before the notice.

- 2026-11-28 — **Stage 3 Session 3D built: the coach's send (Pass 1, behind the switch); committed 2026-11-28 after
  /simplify and /review (below).** Start conditions held (25 rulings ticked; Milton's answers not in; `GUARDIAN_TIER_ENABLED` unset on
  production per the release record). **Seven calls where the drawing or the code disagreed with the plan, put to the owner
  before building and ruled as recommended** ("yes, all seven as recommended", 2026-11-27): (1) the board is six ranked tiles
  by design (`BOARD_SLOT_COUNT`) and Photos would be the one dropped, so the Photos row sits APART from the six, always last
  (inside the phone's frame of rows as drawn; one slim row under the cards on a computer); (2) "the club is told when storage
  is full" needs a record: **mig 563** `photo_send_refusals` (562 was taken by club events mid-session); (3) HEIC: the
  installed sharp reads HEIF only for AVIF (no libde265), so the one re-save gains a WebAssembly libheif decoder
  (`heic-decode` → `libheif-js`, LGPL-3.0, server only; `serverExternalPackages`), behind `acceptHeic` which only the
  photo shelf passes; (4) one photo per request (the 10 MB request limit; makes "Sending 3 of 4…" and "Try again sends only
  the 2" true), a photo over 9 MB shrunk in the browser first; (5) the Photos page lists every photo filed under the team this
  season; (6) "From, picked for you": the door's game or tournament, else today's game or the latest in 7 days, else "No
  game"; (7) the doors show only where the family question is asked (`photoQuestionContact`) — the Team plan carries no
  `module_public_site`, which is what keeps a coach's own team shut (guarded). **Built to tab 5:** `lib/club-photos-coach.ts`
  (shelf, list with chips, send, full-shelf record, take-off, the coach's own photo read, From options with name-free labels
  "{opponent} game" / the tournament's name / "No game"), `lib/club-photos-coach-chip.ts` (the chip from state, placement and
  the rule's yes/no only), `photosShowingNow` in the rule's home, the words in `lib/club-photo-words.ts`
  (`COACH_PHOTO_WORDS`), four routes under `/api/coaches/{org}/teams/{team}/photos`, the team's Photos page, the send
  window (KitDialog form, full screen on a phone, 44px removes, "+ Add more photos", up to 20, the required tick, part failure
  and Try again, the full-storage line keeping the picks, the toast), a game's "On this event" Photos row (league and
  tournament games, played, not cancelled), "Send photos" in a tournament record's header (plain; full width on a phone), the
  staff sheet's "Send photos to the club" switch (`sendPhotos`, on in every preset, not Sensitive, not a staff-list chip).
  **Found while building:** games are stored as `league_game` / `tournament_game`, never `game` — the first filter would
  have offered no game anywhere. **Reviews:** `/db` read mig 563 before apply (no blockers; should-fixes applied: a seen mark,
  the shared null rule, a created_at index, the writer clamps 1–20, is best-effort and writes one row per coach and team per ten
  minutes; team-move coverage lists it); `/marketing` one pass (two real bugs fixed: "0 of 1 photo sent" / "The 0 that
  arrived" now read "That photo didn't send." / "Nothing has reached the club yet."; "Photos from your team"; "Staff page");
  `/legal` build read = §11 of `CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md` (its MUST-FIX was the migration's `AS $`,
  fixed). **Owner rulings 2026-11-28** ("i agree with your recommendations, go ahead"): mig 563 applied to dev (fixture 19/19);
  **the switch decides SEEING as well as sending** — the team's Photos page, its count, each photo and a take-off need it (a
  helper or treasurer whose switch is off sees none of the team's photos; the head coach always holds it); the upcoming
  Privacy and Terms (2027-01-11) now say the sender "took the photos or may send them, and the players in them are from the
  team", and Privacy §9 gains the full-storage record's **90 days** (sha256 moved in the registry and the notice's key; the
  notice is not sent). Not taken: /legal S2 (take-off only while showing): a protective one-way act stays open on any placed
  photo. **Owed to 3F:** prune `photo_send_refusals` at 90 days with the clear-out (the switch already waits for its
  schedule); sweep bucket files with no row; `event_label` never public. **Owed to 3E:** the club's callout reads the
  refusals and marks them seen. **Proved on dev:** the HEIC probe (`.probe/club-photos-3d/prove-heic.mts`: a tiled "heic"
  image decoded and fitted to 2560, JPEG out with no EXIF/ICC/XMP) and the route probe (`.probe/club-photos-3d/routes.mjs`,
  as Kestrel Bay's rep coach: JPEG and HEIC sent, a bad file 422, no tick 400, the list grouped with chips, a photo streamed
  `no-store` + `noindex` with no EXIF, take-off of an unplaced photo and another team's photo both not found; cleaned up).
  **Guards:** `club-photos-guard` (a coach module never reads an answer, subject or player; the chip rule; the switch on
  send, list, photo and take-off; the tick's version and our file name; a full shelf refuses and records; Coaches Portal pages
  never reach the answers), `org-image-resave` (HEIC by its bytes, only the shelf asks, the decoder never in a browser
  file), `coach-schedule-sheet-guard` (Photos last), `coach-page-actions-guard` (the Photos page; the tournament header's
  one action, hidden on a phone), `coach-staff-kinds`, `coach-overview`, `team-move-coverage`; SQL fixture 19/19.
  Typecheck clean on these files; full unit run 19,770 (the 4 failures left are other sessions' work in progress). Dev
  server restarted (new package, config line, new files). **Not proved:** a local production build with the decoder
  external (the dev server loads it); a real iPhone photo (the walk sends one from the owner's phone). **Walk:** Owner QA Ledger §590 ([CLUB_WEBSITE_STAGE3_3D_WALK.html](CLUB_WEBSITE_STAGE3_3D_WALK.html), https://claude.ai/artifact/VMJhGJbXhXyqSNGfv283Lm; walks A–F, 41 steps; three owner calls; published 2026-11-28; the assistant login made by `.probe/club-photos-3d/run-fixture.cjs`).
  **✅ Walk §590 PASSED 2026-11-29, 41 of 41** (owner paste-back, no notes), the iPhone-format file and a photo from the
  owner's iPhone included, on the dev server. The local production build with the decoder external is still not proved.
  **Calls ruled 2026-11-29, all three A as recommended, as built** (owner: "A, A, A, commit"): 1A the send switch stays with
  the other standard switches; 2A the 2,000 photos stay per club; 3A two sends at once passing 2,000 by a few is accepted.
  **`/simplify` then `/review`, then committed (owner 2026-11-28: "yes, run /simplify then /review then commit").** /simplify
  (four lenses): the browser now draws every photo at the club's 2560 web size before it goes (5–8x fewer bytes over a field's
  signal); the Photos grid shows a 480 preview made as it is served, never kept; HEIC sniffing reuses the stricter shared
  `isHeic` (lib/document-upload.ts: a generic HEIF holding an AVIF is not an iPhone photo); the HEIC path decodes to pixels
  and joins the one fit-and-encode path (a JPEG lays transparency on white); one home each for "No game", the 20-a-send cap
  and the size limit; `photoEventDate`, `pluralize`, `COACH_GAME_EVENT_TYPES`, `CoachNotOnTeam`, `CoachFigureRow` and
  `CoachLoadError` reused; the client reads the server's types; a game's Photos row rides the door model
  (`ScheduleDrawerDoors.photos`), the shelf read only for a played game; the tournament door is passed only to a switch holder.
  Skipped: caching coach previews (no-store is the privacy rule), one read of the club's facts per request (shared rule), a
  route-opening helper. /review (high-risk, four lenses; no cross-team or cross-club leak, no answer, name or reason to a
  coach): **fixed** — Try again could store a photo twice (each photo now carries its own id, which becomes the photo's id;
  one already with the club is answered "sent"; proved on dev); the counts across Try again rounds; a full shelf now keeps
  Try again (S4 "send these again"); a sign-in that lapsed, a closed season or a refused From stop the batch with a reason;
  the list read placements by team and season (an id list overflowed past a few hundred photos); "picked for you" prefers
  a game already under way; the door's own game or tournament is always offered; a future game is refused; labels clipped
  without splitting an emoji and never blank; an oversize body refused before it is read; HEIC decodes one at a time per
  server; a take-off that fails or finds the photo already off says so; a refresh after a send never replaces the page with
  the load error; the glance count re-reads after a send or take-off; the staff sheet's lint (refs read during render).
  **High, routed:** the upcoming Privacy §9 promises the full-shelf record goes at 90 days and nothing deletes it yet — added
  to Session 3F's clear-out in the build prompt (the switch already waits for that schedule). **Advisory, not changed (owner
  may rule):** "Send photos to the club" is a standard grant, so a manager who manages staff can turn it back on for a helper
  the head coach turned off, and a role change resets it to the role's preset (as every grant does); the 2,000 limit is
  club-wide (one team can fill it); a count-then-insert can pass 2,000 by a few at once. Rendered check not run (another
  session's shared stylesheet widened it to every screen, and its sign-in sessions had expired).
- 2026-11-28 — **Session 3E, the drawing step (no code).** Drew the build prompt's gate: the Answers list at 390 (with the
  team pill's sheet, the new-season line and the computer table without its Answer column), Record a written answer and
  Record a change at 390, the News and Photos holder's read-only window, the text "Copy the question" copies, and the Q6
  door in the console (two steps) with the club's two phone states after it. /design ran first (5 must-fix, 9 should-fix,
  all applied: 44px view switch, red rare-door links, the take-off in red, the refusal as a foot line, the record window's
  sentence and starred Why, the tinted team pill, date-led captions, alphabetical rows). /legal read it (§12 of the photo
  review file): its first MUST-FIX found that the approved Privacy 2027-01-11 :427 says nobody, the club included, is
  emailed about photos, so a hand-sent staff email was replaced by an on-screen notice (Q6e). Found from the code: the
  roster cannot tell a returning player from a coach's add (A4); a call-up always arrives with no answer (the question
  names one team); nothing records a parent writing to us (Q6b); the approved Privacy promises the written answer's email
  (A5). The owner ruled all 14 asks as recommended the same day (§7). For the build: T1 and Q6f each move an unserved
  legal text (new question version; Privacy :195 and §9), with the sha in the registry and the notice key moved in the
  same unit; the photo placement already carries `taken_down_source = 'platform'` for Q6, and the "club told" record is new.
  Generator `.probe/club-website-stage3e/build.cjs`. Nothing committed.
- 2026-11-28 — **Session 3E built: the club's side (Pass 1, behind the switch); NOT committed; mig 566 applied to dev 2026-11-28 at the owner's word ("apply 566"), twice, fixture 21/21.** Start
  conditions held (Milton's answers not in; `GUARDIAN_TIER_ENABLED` unset on production per the release record; camp sign-ups
  were settled in 3C). **Five calls made where the drawing is silent or the code disagreed, said to the owner before code:**
  (1) Pass 1 can put no photo on a page (k5), so On the site's take-down, Choose it again and our staff's door act on
  placements 3F makes — proved only with a test placement on dev; (2) kept and passed photos have no home in the three views
  as drawn, but the drawing's own lines say "clear some under On the site" and "photos you passed on can be deleted from On
  the site", so **On the site lists every photo the club holds that isn't waiting**, each with its chip (On the site · Held ·
  Kept · Passed on) and clear date; (3) **a recorded No takes the photos it holds down as a stored fact** (the rule alone
  would put one back by itself on a later Yes, against approved Privacy §9) — mig 566's trigger, for every writer, with the
  90-day clock; (4) the club's own upload: under no team it is Kept at once (nobody is in it), under a team it waits in To look
  at for the pick and carries the sender's tick (mig 566 makes the sender's tick a team photo's only); (5) "needs your
  decision": a coach's take-off offers Choose it again · Keep it in Photos · Delete, ours Keep it · Delete.
  **Built:** mig **566** (`photo_placements.taken_down_source` + `answer` and `taken_down_answer_id`; trigger
  `photo_answers_no_takes_photos_down`; `photos.sender_tick_*` a team photo's; `photo_staff_requests`; `photo_choose`,
  `photo_place`, `photo_staff_take_off`), the dictionary and the production step; `lib/club-photos-club.ts` (the inbox, the
  pick, the shelf, a photo's window, take-down, Choose it again, keep, delete, upload), `lib/club-photos-access.ts` (opens
  Photos = News and Photos on the site's plan; records = owner or admin), `lib/club-photos-route.ts` (the one door: the
  switch, then that), the answers module's club half (`photoRoster`, `teamPhotoAnswers`, `playerPhotoAnswerHistory` with the
  guardian's contact only for a recorder, `recordClubPhotoAnswer`, `answersNaming`), five routes under `/api/admin/photos`,
  the Photos tab (`/public-site/photos`: the view switch, To look at, Look at these, Answers with the team pill and the three
  windows, On the site, a photo's window with its take-down and delete questions, Upload photos), the Public site's tab row
  and the sidebar count (the club brief's `clubPhotos`, present only where the routes open), "News and Photos" folded under
  Public site in the member window, and our staff's door on the club record's Access tab (`lib/club-photos-staff.ts`, two
  routes, `PhotoTakedownWindow.tsx`, three Story entries; Put it back is in the same window, not on the Story row — the
  Story's shared put-back route was left alone). **Words:** the question's version moved to **2026-11-28** (T1's note "…while
  the team is being picked" and A7's roster question with /legal's optional paragraph and the reply line, stored with the
  answer); upcoming Privacy 2027-01-11 :196 (T1) and §9 (Q6f, written as its own sentence because the "unless the club
  chooses it again" clause can't apply to a photo the club may never put back), sha moved in the registry and the notice
  key together. The club's screen words in `CLUB_PHOTO_WORDS`. **Guards:** `club-photos-guard` 55/55 (the door on every club
  route, recording owners and admins only, no contact for the holder, the roster only, T1 and Q6f texts, the No trigger, Q6d,
  who and when, the photo route's one answer, plain `<img>` and no email, the upload ticks); nav, page help, role defaults,
  legal registry and notice tests pass. Typecheck clean on these files.

- 2026-11-29 — **Session 3E closed: /simplify, /review, /docs, /marketing; mig 566 changed and re-applied to dev at the
  owner's word; fixture 21/21.** **Owner rulings at the close:** (a) /legal §13's MUST-FIX applied (the upcoming Privacy
  Photos paragraph now covers the club's own upload; sha and notice key moved together); (b) the staff window's urgent
  button stays red and its titles keep the club's full name; (c) **a held photo is never put on a page** ("Fix, button
  explains": Choose it again stays, and says "It can go back once everyone in it has said yes."; our put-back is refused the
  same way); (d) **a photo we told a club about can be kept or deleted, never put back by the club**; (e) a written No for a
  departed player or a past season is built **before the switch goes on** (build prompt 3F item 4b); (f) the blank line
  reads **"No answer from the tryout"** (it replaces A4's "Left blank on the tryout form": nothing records whether a tryout
  asked). **/simplify:** the 10 days in their own module (our staff's door no longer loads the answers, guarded); the
  no-answer counts read in one pass; the sidebar's count and To look at read one list; the pick and the web-size copy
  shared by both upload doors; the brief says `sitePhotos` itself; the computer Answers table on the club's table kit.
  **/review (five lenses), fixed:** photo_place now refuses 'held' and 'told' under the photo's lock and restarts a
  replaced photo's 12 months; a failed urgent take-off is undone and said (it read as done, with no retry for 10 days);
  reads past 1,000 rows and past 200 unsettled rows; one inbox group per season; a coach's take-off keeps its actor on our
  door; passes in slices; the window's handled-elsewhere refusals; the record link opens the player; the upload's From
  list; a failed team switch; the Photos page and the editor while the brief is out; the Photos tab's count on the editor.
  The full test run, never run by the build, found five guards to teach the second tab, a browser date box in the staff
  window and photo_staff_requests unclassified for a team move. **/docs:** three club articles (`club-site-photos`,
  `-answers`, `-take-down`), the Photos "?" points at them; "Sending photos to your club" was not written by 3D and goes
  to 3F. **/marketing:** applied; the roster question and the console window unchanged (A7: no new question version).
  **Left open:** a photo counting a player whose roster place was deleted can never be put back, because no screen unticks
  after the pick (3F item 4c); the access-change email can say "no longer open Public site" to a News and Photos holder who
  keeps the Photos tab; the Overview's Public site card shows the waiting count in place of Online/Offline; one hard-coded
  colour in 3D's coach photo stylesheet; the rendered layout check was not run.

- 2026-11-29 — **Session 3E walk published (Owner QA Ledger §595, https://claude.ai/artifact/SUZu6Sf6DpqGLS3zdxAZ4Z); a fault in the commit found and fixed.**
  Preparing the walk's data showed that `answersForPlaces` read `rep_tryout_registrations.created_at`, which does not exist
  (the column is `submitted_at`): Answers, To look at, Look at these and recording failed for any team with a tryout-sourced
  player. /review and every source scan passed it. Fixed; `club-photos-guard` now holds each photo select list to the dev
  snapshot (proved to fail with the fault put back), and every 3E route was called on dev as each walk account. Found for 3F:
  a no-team photo's window line starts in lower case ("sent by …"); the delete question says "The coach who sent it sees
  “Removed”." for the club's own upload too; the show rule does not read the club site's Online/Offline setting.

- 2026-11-29 — **The To look at intro line changed from the drawing (owner: "yes, make all three").** It now reads
  "Nothing shows on your site until you choose it, and a photo shows only while everyone in it has said yes." (the
  sentence about coaches sending from their phones is gone), in the drawing's body size and muted grey, balanced over its
  lines. The storage count is its own quiet line under the list, left off at the limit, where the full-storage notice
  already says it.

- 2026-11-29 — **The hold wording changed from the drawing: each reason is said once (owner: "yes, build it as
  described").** Look at these: one player reads as a sentence; several are grouped ("Can’t show yet. No answer on
  file: A, B and C. Said no: D."); more than three under one reason are counted, with "They’re listed first." Players
  holding a photo back now sort to the top of the tick list on a computer too, and each photo's list starts at the top.
  A held photo's window groups the same way but always names everyone, because it has no list. The record link is
  "Record {first}’s written answer" (it shows only to someone who may record). On a phone, "Your name and the time are
  kept with each untick." now shows under the list. Help line updated; `club-photo-hold-words.test.ts`. Walk §595's
  steps that quote the old amber sentence and link read the old words.

- 2026-11-29 — **The photo "From" dropdown became a picked row and a season list (owner: "yes, draw it for phone and
  computer, with both fixes", then "A1 A, A2 A, build it now", then "run /simplify then /review then commit").** Drawing:
  [PHOTO_FROM_PICKER_DRAWINGS.html](PHOTO_FROM_PICKER_DRAWINGS.html) (https://claude.ai/artifact/S9hi4gYWTvtxPXAyGTiuRo).
  The coach's send and the club's upload show the picked game or tournament with its date and time and **Change**, which
  turns the same window into the season's list ("No game" first, games and tournaments by date under month headings, a
  search past 8). Fixed: only the 60 latest games were read, and last season's tournaments could be listed and accepted.
  A1 A: practices are not listed. A2 A: Send waits while the list loads; a failed or 15-second load says so and the photos
  can go under No game. A door whose game or tournament isn't offered opens on No game. The shared window now stands its
  "Close without saving?" ask down when the level changes. Replaces tab 5's From select and its dotted choice. Owed: the
  owner's browser check (the dev team had no tournament to mix in or leave out).

- 2026-11-29 — **A photo's window holds its acts in the foot (owner: "yes, make the change").** A departure from the
  drawing (tab 9, d3): Choose it again, Keep it in Photos and Take it down moved from under the picture to the foot, the
  waiting sentence and refusals to the foot's left; Delete this photo still ends the body. A photo with none of those
  acts has no foot (owner: "yes, remove the lone Close bar"). Design log 2026-11-29. Walk
  §595's window steps (E and F) rewritten and republished to the same address, step numbers unchanged.

- 2026-11-29 — **Walk §595 of Session 3E passed, 50 of 50, and its two calls are ruled A, as recommended** (owner
  paste-back, no notes). **1A:** the Overview's Public site card shows both, Online or Offline and the waiting number
  (as built, the number takes the chip's place). **2A:** fixed in 3F, the access-change email says the site editor is
  gone and Photos stays. Both are build prompt 3F items 4d and 4e; call 1 named no session, and it is listed there
  beside call 2.

- 2026-11-30 — **The coach's Photos page: the "cleared after 12 months" line moved under the Sent to the club card (owner,
  from a screenshot: "this highlighted part doesn't line up very well"; then "commit it").** The approved drawing puts it
  under the card and the build had put it inside, where the list pulled it up over the last row.

- 2026-11-29 — **A club's own social posts are outside FieldLogicHQ (owner "yes"; recorded here 2026-11-30).** The upcoming
  Terms §4 drop the duty to take them down and say we don't control them and aren't responsible for them; the upcoming
  Privacy §5 says to ask the club to have one removed; the Photos screen and help say "yours to take down". The family's
  question is unchanged. Record: `docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md` §14.

- 2026-11-30 — **The four changes since Session 3E reviewed (`/review`, four lenses) and committed (`da8e4ff8d`); no serious
  finding.** Old records of the social-post duty marked and the release record completed. Two minor findings added to
  build prompt 3F (items 4f, 4g). Left as built (owner took the recommendation): when a held photo is refused, the
  sentence already at the window's foot only turns red.

- 2026-11-30 — **Session 3F, part 1 built on dev and committed the same day (owner "yes, commit it"): the public places, the pick's place, the leak guards, the
  clear-out route and items 4d–4g.** Start conditions held (Milton's answers not in; `GUARDIAN_TIER_ENABLED` carried as
  unset on production from the 3E record, not re-read: Amplify's env is not readable from here). **Found from the code
  and said before building:** the pick put nothing on a page (`photo_choose` only kept), so 3F also built the drawing's
  "Where it shows" (tab 6, k5). **Three calls ruled by the owner the same day (all as recommended):** (1) at the pick, "The
  {team}'s team photo" is greyed with "It can go on the team page once everyone in it has said yes." while anyone ticked
  holds it (a held photo is never placed, 2026-11-29); it is kept, and its window later offers **Put it on the team page**;
  (2) a banner uploaded before photos keeps showing, phones too, until the club chooses one from Photos or removes it, and
  either retires it (file and address); (3) with the photo switch off, the site editor's banner and the home are exactly
  as today (public upload, computers only). **Built:** the pick's place (the team photo replaces the one there now, which
  goes back to Kept; "Replaces…" shows only when there is one); Put it on the team page in a kept team photo's window (the
  same one door, `photo_place`); the team page's photo (live season, F1 under the name on a phone and top of the side
  column at a desk, the take-down line with the club's name and a mailto whose subject is "{team} team photo", alt "Team
  photo", absent when it may not show, the page's card unchanged); the banner from Photos in the site editor (Choose from
  Photos: only no-team photos, the computer and phone crop previews; Upload a photo: into Photos under no team with the
  tick, then the banner; Remove) through `org-hero-banner` with the switch on; the home's banner through the photo rule
  and the 130 px phone band (A9 B, same crop as the desk strip); **the photo rule now reads the site's Online/Offline switch
  and a cancelled club** (found preparing walk §595). **Items:** 4d the Overview card shows Online/Offline and the waiting
  number; 4e the access email says "You can no longer open the site editor. You can still open Photos, under Public site."
  (and "You can now open Photos…" if it was newly given) — words owed to /marketing; 4f each photo in Look at these starts
  at its top (the window's level is the photo); 4g no "Sam L.."; also the no-team window line's capital and the delete
  question's "The coach who sent it sees Removed" only for a coach's photo. **The clear-out (item 4):** route
  `/api/platform-admin/club-photos-sweep` (scheduled call or `run_jobs`, counts-only audit): photos past `clear_after` with
  no live placement are DELETED (not marked removed: the file is queued by `photo_row_gone`, and a removed row would sit
  forever); removed rows past their clock go too; refusals at 90 days; the removal queue drained; stray bucket files older
  than 24 hours with no row. An open staff request does not stop a clear (its 90 days are the Privacy §9 promise). **No
  schedule exists:** it is its own migration, on the owner's word; until then nothing clears. **Guards:** club-photos-guard
  210/210 (3F places, the leak half over every share card, sitemap, robots, manifest, calendar feed, PDF, email and push
  module, no AI service reaching a photo module, no face detection), the sweep's 17, hold words, member access, hub card;
  488 across the touched files; typecheck clean (8 GB heap); lint 0 errors. **Not done in part 1:** 4b and 4c (each drawn
  first, then built; the switch waits on 4b), the clear-out's schedule, the close (/simplify, /review, /legal, /docs incl.
  "Sending photos to your club" and the banner entry, /marketing, /design), the walks, a dev restart (new files).
- 2026-11-30 — **Session 3F schedule: the clear-out runs every night on dev (mig 571).** The owner pasted the session
  (shared automation: the owner's word in this conversation) and chose the time, "4:13 a.m. (Recommended)": `club-photos-sweep`
  at `13 9 * * *` GMT, 4:13 a.m. Toronto in winter and 5:13 in summer, between the 08:55 and 09:25 GMT nightly jobs on a
  minute no other job uses. **Run once by hand on dev first** (uat-platform, `run_jobs`): 0 photos cleared (none of dev's
  18 is past its clock), 1 queued file removed (an already-removed photo's), 17 bucket files scanned, 0 strays, 0 refusals,
  0 failed, so nothing a walk needs was touched. **Applied to dev** (cron job 24, read back active). Dev's scheduler
  calls the staging site, which does not carry `15db723c0` yet: each night is a harmless 404 there until dev is pushed.
  **Production:** `MANUAL_PROD_STEPS.json` pending, ordered after 559, 563, 566 and the 3F code serving; it is a switch
  condition (Release order 5). **Found and reported, not changed** (shared automation): `npm run check:automation` does not
  watch migrations, so a new schedule never appears there (the prompt said it would); and dev has no
  `club-form-files-sweep` job (mig 516), which production has.

- 2026-11-30 — **Session 3F-2: items 4b and 4c drawn, ruled (all nine A) and built on dev; mig 572 applied to dev
  2026-11-30; the commit waits on the owner's word.** Start conditions held (Milton's answers not in; `GUARDIAN_TIER_ENABLED` carried as unset
  on production from the 3E record). **Found from the code and said before building:** an answer belongs to one team place,
  and only the screen kept a left or past place out (the database already took a No on any place); "a player who has left the
  team" in the code meant only a *deleted* roster place (a removed call-up, an undone tryout acceptance), whose photo forgot
  who it counted; the 90-day clock is about a photo *taken off* the site (Privacy §9); an untick is final; the pick lets the
  News and Photos holder untick, which the prompt's "owners and admins only" for 4c would have contradicted (C4).
  **⚠ One claim in the drawing was wrong and is corrected in the build:** tab 3 said the pick's "Record Leo's written answer"
  link dead-ends for a player who has left. It can't: the pick lists only players on the roster now. The real dead end is a
  photo still waiting from a season that has rolled over (Answers lists the working season only); for that photo the link
  reads "Record {first}'s written No" and opens the new window on that player, and Answers opens it too when the player isn't
  on its list. **Built:** mig 572 (`photo_subjects.child_id`, FK `org_children` SET NULL, filled by the guard and backfilled;
  `photo_untick`; `photo_record_written_no`, one transaction over every place of the child, photos locked first in id order);
  the Answers door and `WrittenNoWindow` (search, picked row with Change, what the No covers with photo counts, the record, the
  reopened history; owners and admins only, route `/api/admin/photos/written-no`); the photo window's "Holding it back" list
  (named, with why; "Left the team" beside the reason; the nameless line for a place deleted before 572) and "Who isn't in
  this photo?" (raised form, amber line per unticked player in /legal's words, "An untick can't be undone." in the foot, the
  window's own pill after); the foot's "once nobody is holding it back". **L1:** Privacy 2027-01-11 §5 and §9 and Data Terms
  2027-01-11 changed in place; registry sha and notice key moved. **Found by the full test run:** a child join must carry every table
  with a foreign key to `org_children`, so 572 also re-creates `org_children_join` (from 485, one added step: the absorbed
  child's photo subjects follow the kept child, under two transaction-local settings the guard reads); the fixture then caught
  the guard letting a swap through on an unknown (an unset setting), fixed by making each allowance a strict yes or no; 572
  re-applied to dev twice. **Checks:** `tests/sql/club-photos-fixture.sql` 23/23 on dev (new 18, 19, the join included);
  the four child-join fixtures pass (12/12, 15, 13/13, 4/4); `club-photos-guard` gains seven 3F-2 tests; the full unit run
  20,418 of 20,428 before the join fix, its one 3F-2 failure then fixed (261/261 on the files it touches); typecheck clean;
  lint clean on the new code (three older warnings in the photo screens left). **Failing, not from 3F-2 (left for their
  owners):** from 3F part 1 (`15db723c0`), the plan-reader door guard (`lib/club-photos.ts` reads the plan around the door) and
  the public page layout guard (the home's banner and column) — owed to the 3F close; another session's
  `scripts/seed-generate-walk.mjs` (schedule parts); and the admin/public lettering, index-coverage, CSS-selector, dot-join and
  schema-parity gates, each naming other work in the tree. Data dictionary, snapshots and
  `MANUAL_PROD_STEPS.json` (572 after 566). **Owed:** the commit (owner's word), then the 3F close (`/simplify`, `/review`,
  `/legal` on the built words, `/docs` for 4b/4c, `/marketing` on the new words, `/design` against the 3F-2 drawing) and the
  walks; nothing tried in a browser yet.

- 2026-11-30 — **Session 3F close, steps 1–7 done on dev and committed (owner "1A · 2A · 3A · 4A · commit"); the walks are
  next.** **/simplify:** applied (one banner filter, one body for the two window placings, one set of written-answer fields,
  dead words and exports gone, one read on a page with no photo). **/review** (four reviewers, then one on the database fix):
  **Critical, confirmed and fixed:** a photo on a page for over a year was deleted by that night's clear-out after a family's
  No or our staff's take-off (mig 566's `LEAST`). **Rulings the same day: "1A · 2A · 3A · 4A"** — 1A the database fix,
  written and applied to dev (**mig 573**: the clock moves with the placement; a split keeps a photo's child); 2A a written No
  also takes down photos counting the child through a removed roster place, shown as "Said no"; 3A a season closing or a team
  archived returns the team photo to Photos with its 12 months (not on a new season's insert: a failed roll loses nothing);
  4A the banner is chosen and uploaded only with News and Photos, a line says so, Remove stays, and the Look row names a
  Photos banner. Also fixed: the clear-out's queue delete in short lists; the written No's search (curly apostrophes, a
  common first word); a photo with nobody counted offers nothing and says why; no team-page choice for a past season; the
  pick's written-No link opens on its own window, and the door shows with no team in season; a double-tapped banner upload;
  the "Replaces" line on the next photo; a billing grant keeps a club's photos showing. **/legal** (review file §15): three
  faults against Privacy §5/§9 were these; **two owner questions open** (a placed photo that isn't showing never clears; a
  child whose only roster place was removed can't have a written No). **/docs:** a coach article "Sending photos to your
  club" and four new or changed club articles. **/marketing:** ten truth fixes applied; the second access-email line kept
  pending the owner. **/design:** the chooser's selection outline named a colour that doesn't exist; the untick list shown
  whole; choices show event and date; the field's picture full width. **Checks:** `club-photos-fixture.sql` 27/27 on dev and
  the four child-join fixtures; the two guards part 1 broke pass; full test run 20,439 of 20,447, the two failures other
  sessions' (the schedule parts seed script; the house-league email log reader); typecheck clean. **Not done:** nothing tried
  in a browser, the layout check, the dev restart, the walks.
  **The close's second set, ruled the same day, all as recommended** ("1A · 2A · 3A · 4A"): **1A** the unserved Privacy §9
  and Data Terms say a photo placed on a page is kept while it stays on that page, even while it isn't showing (amends S4's
  lapsed-plan clock; Business Decisions 2026-11-27 annotated; sha and notice key moved) · **2A** the written No for a child
  whose only roster place was removed is designed before photos are switched on (build prompt item 4h) · **3A** the access
  email keeps "You can now open Photos, under Public site." · **4A** the banner chooser's computer preview is the home
  page's own crop.

- 2026-11-30 — **Session 3F close, step 8: dev server restarted and the walk published (Owner QA Ledger §601, https://claude.ai/artifact/2rqbyFWqSdLieuBtTs91iv).**
  Four walks, 49 steps, on a new dev club (Marten Lake, `.probe/club-photos-3f/setup.cjs`); every screen read on dev as each
  walk account and all steps checked against the code. **Found by reading the code, not fixed, put to the owner as the walk's
  call 2:** the written-No window keeps name, email and date after Change (`WrittenNoWindow` `backToFind`); "What this No
  covers" can promise a 12-month date for a placed-but-not-showing photo the No deletes at 90 days (`clubWrittenNoPlayer`
  `clearsLast`); a held photo's Put it on the team page / Choose it again only reddens the foot line, which stays after an
  untick (`PhotoWindow` `error` is not cleared). Call 1: a replaced team photo reads "the club took it down" (`photo_place`
  records it as the club's take-down).

- 2026-11-30 — **Item 4h drawn and ruled (all five A, §7); not built.** Drawing
  [CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html](CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html) (generator `.probe/club-website-4h/`, reads the
  3F-2 page's CSS and script, never edits it). **Found from the code:** only two actions delete a roster place, both a coach's
  (removing a call-up with no games; undoing a tryout acceptance with nothing attached, whose guard list doesn't include photo
  subjects or answers); `photo_answers.roster_player_id` cascades, so a call-up's club-recorded No is lost with the place
  (tryout places are safe through 559's move to the registration) and the untick warning then says "no answer on file";
  every step of the written No (search, read, record, `photo_record_written_no`, `childrenWhoSaidNo`) starts from roster
  places. The nameless pre-572 line is dev-only (559 is pending on production, so no photo exists there before 572). /legal
  read: Privacy 2027-01-11 :382-384 says answers are deleted with their place, which N2/N3 break (L1). Build steps: the build
  prompt's item 4h.

- 2026-11-30 — **Item 4h built on dev (Session 4h); commit and walk owed.** **Mig 576** (applied to dev; `MANUAL_PROD_STEPS.json`
  after 573): `photo_answers.child_id` (FK `org_children` CASCADE) as a fourth subject, only a club No; a BEFORE DELETE trigger on
  `rep_roster_players` copies a removed place's club No onto the child while a photo still counts them (not a tryout place, not
  when the team, season, child or club goes in the same statement) and re-points every placement the place's Nos took down;
  `photo_record_written_no` no longer returns early without places; `photo_child_nos_tidy` (N4) run by the nightly clear-out and
  the club's Delete; `org_children_join` carries the rows. **Reads and words:** the search finds a child through a photo's
  subjects (named from `org_children`, "(removed from the roster)"), level 2 lists those photos by team and season, the
  placeless player line, tick line and opened-again line as drawn, the hold caption "Said no · No longer on the roster"; one
  undrawn line for a child with places AND removed-place photos (`writtenNoTickSmallBoth`, found by /review, read by /legal and
  /marketing). **L1:** Privacy 2027-01-11 §5/§9 changed in place; registry sha and notice key moved together. **Checks:**
  `club-photos-fixture.sql` 32/32 on dev (steps 24–28 new, 22 updated), `club-photos-guard` (a 4h block), the sweep test, the
  child-join guard; child-join-split 12/12, child-match-rejections 4/4, child-health 12/12; `org-children-fixture` fails on dev
  DATA (the club it picks holds 11 child records with nothing attached before it writes anything; not this change); typecheck
  clean for this diff; `verify:changed` 20,543 pass, 2 failing in other sessions' files. **/review** (high-risk, four lenses):
  no Critical or High; applied: the search no longer caps on every child the club has, a team/season deletion copies nothing,
  every take-down named by the place's Nos is re-pointed, an account mid-deletion is not pointed at, the child row is held
  (KEY SHARE) while a written No names it, the both-kinds tick line. **/legal** §17: no MUST-FIX; one owner question (§5 lets
  owners and admins record a written request "for a player on one of its teams", but only rep rosters have a door: narrow to
  rep teams, or accept that a house-league parent answers on Your sign-up); **ruled the same day: narrowed to rep teams** (owner: "yes, narrow it to rep teams and commit"; Privacy 2027-01-11 §5 "for a player on one of its rep teams or counted in one of its photos", sha and notice key moved). **/marketing:** no change. **/docs:** the written-No
  article and the holding definitions updated. **Not done:** the walk; nothing tried in a browser; the layout check.

- 2026-11-30 — **Item 4h's walk published (Owner QA Ledger §602, https://claude.ai/artifact/JQ5zTWspxDG2jrLgrp6nVY).** Walks A–C, 32 steps, two calls. The Marten
  Lake setup gained `--4h` (a coach seat, two more U19 call-ups, a removed call-up in no photo); without it it is §601's start.
  Rehearsed on dev through the product's functions and checked against the code. **Found at publishing and put to the owner
  as the calls:** 1 `WrittenNoWindow` writes `writtenNoStays` with `day()`, so a date a year out has no year · 2 a coach's call-up
  Remove nulls the photo subject's place, which holds the photo whatever the answer (`photo_may_show`), taking an on-page photo
  off under a confirm that reads "nothing is affected"; a new Yes does not release it.

- 2026-11-30 — **At the pick, every "No answer on file" player records from their own row (owner, from a screenshot on walk
  §601: "why if there are multiple no answers on file do we force the user to only be able to update the first one?", then
  "go ahead and build it" and "run /review and commit").** The build had one link in the amber note, to the first blank
  player (only the one-player case was drawn). It also left the pick for Answers, losing the unsaved unticks, label and
  place, and did not come back; a phone had no door at all. Now: **Record answer** (a rolled-over season: **Record a No**)
  beside each blank player, owners and admins, computer and phone; the same record window opens raised over the pick;
  saving returns to the pick with its choices kept, re-reads the roster and says the result there. The note's link and
  the Answers view's open-on-a-player path are gone. No server change. Walk §601's steps (A2–A5, C9–C10) rewritten and
  republished at the same address, numbers unchanged; §595 passed on the old words and is not rewritten. `/review`: two
  lenses, fixed — keyboard focus fell to the page after a save (the next Escape closed the pick), a failed re-read left
  the old roster actionable (now off, with **Try again**), a long one-word name now wraps; a guard added. Not tried in a
  browser by us.

- 2026-11-30 — **Team page photo size fixed (owner, from a screenshot on walk §601: "it seems quite big"; then "build A
  with the height limit").** F1 drew only a team with a schedule; with none, the page had no side column and the photo ran
  the full 960px. Now, from 1,024px with no schedule, the photo takes the schedule's place (main column, about 535px) with
  Tryouts, Coaches and About beside it. At every width the photo is at most 420px tall, shown whole: a tall one is
  narrower and centred, and one smaller than its column is no longer stretched. Phone order unchanged. Guard updated. Not
  tried in a browser by us.

- 2026-11-30 — **Walk §601 of Session 3F passed, 49 of 49, and its two calls are ruled A, as recommended** (owner
  paste-back, no notes). **Owed before photos are switched on, not built:** 1A a replaced team photo's window says it was
  replaced by another team photo, with no social media line (today `photo_place` records it as the club's take-down);
  2A all three faults found at publishing: the written-No window keeps name, email and date after Change
  (`WrittenNoWindow` `backToFind`); "What this No covers" can promise a 12-month date for a placed-but-not-showing photo
  the No deletes at 90 days (`clubWrittenNoPlayer` `clearsLast`); a held photo's Put it on the team page / Choose it
  again only reddens the foot line, which stays after an untick (`PhotoWindow` `error` is not cleared).

- 2026-11-30 — **Walk §602 of Session 4h passed, 32 of 32, and its two calls are ruled A, as recommended** (owner
  paste-back, no notes). **Ruled, not built:** 1A the written-No window's next-year date gets its year, before photos are
  switched on (`WrittenNoWindow` writes `writtenNoStays` with `day()`); 2A the coach's call-up Remove question
  (`app/[orgSlug]/coaches/teams/[teamId]/roster/page.tsx`, "nothing is affected") reads "They have not played a game, so no
  game record changes. You can call them up again any time.", the photo is still held and the coach is still not told why.

- 2026-11-30 — **The §601 and §602 fixes built on dev** (owner: "commit the records and build all six fixes now"). **Mig 579**
  (applied to dev; `MANUAL_PROD_STEPS.json` after 573): `photo_place` records the photo it moves out of a slot as
  `replaced`, so the window says "it was replaced by another team photo" with no social media line; a photo our staff told
  the club about keeps the told sentence, social line included; our console still reads it as the club's take-down. **A
  replaced banner says "it was replaced by another banner photo"**, the same way (ruled the same day, owner: "yes to the
  banner"). Written-No window: **picking another player** after Change starts name, email and date blank (the tick clears on
  Change, as before); a placed photo that isn't showing is dated 90 days out; the clear date says its year. A photo window's refused-placing line goes when a player is unticked. The coach's call-up Remove sentence as
  ruled. **Checks:** photo and policy tests 271/271, `club-photos-fixture.sql` 33/33 on dev (step 29 new), typecheck clean;
  full test run 20,637 of 20,644 with 1 failure, another session's (`seed-generate-walk.mjs`); the gates failing in
  `verify:changed` list no file of this change. /legal §18: no must-fix, no policy change. Help articles: no change needed.
  Not tried in a browser.
  **/review** (high-risk, four lenses): no Critical, High or Medium. Applied: the first build blanked the record on any Back,
  the phone's too, with no question (now cleared at the pick of another player); a stale comment; the dictionary's value
  list; the database test covers a replaced banner. **Owner question:** a replaced photo whose player's family says No
  later keeps the replaced words, so no social media line (rec: add the line when someone in it has said No). **Recorded,
  older than this change, not fixed:** the written-No window's Change works while the record is saving; a refused placing's
  line can stay after a refused or already-done untick; "It comes back only if you choose it again" shows where Choose it
  again isn't offered (a past season, everyone unticked).
- 2026-11-30 — **The social media line returns after a No, and walk §605 published**
  (https://claude.ai/artifact/WQrP3gy6c9WzPTdBtcYKcx; owner: "yes add the line back, then write the short walk"). A replaced **team**
  photo carries the social media sentence again once a player counted in it says No, a past season's included; nobody is
  listed who wasn't already. Walks A–D, 31 steps, no calls; the Marten Lake setup gained `--fixes`. Rehearsed on dev,
  screens read on the server, steps checked against the code by a second reader. Photo and policy tests 271/271, typecheck
  clean. /legal §18 addendum: no change to the policy. **Owed:** the walk's pass.
- 2026-12-01 — **Walk §605 passed, 31 of 31** (owner paste-back, no notes; walks A–D). With it every §601 and §602 fix is
  walked. Steps A6, A7, B4 and B11 were rewritten the same day for the foot line (§7 A6, narrowed). The walk's "Left out"
  items stay unwalked.
- 2026-12-01 — **Stage 4 (News) Part 0 and Part 1: the walk and the census** (`CLUB_WEBSITE_STAGE4_DRAWING_PROMPT.md`).
  Nothing built. Six helper censuses and one capture run; every conclusion below that a decision turns on was re-opened by
  the session (◦ = helper finding not re-opened). **Milton's three answers are still "(not in yet)"**; drawn anyway.
  **Said out loud — the prompt is stale on Instagram:** it asks for the post "behind its Show this post tap" and Meta's
  script for every visitor; §7 A12 was CHANGED 2026-11-24 to the middle path (the club's own shelf picture + a plain
  "See this post on Instagram" link, nothing loaded from Meta). The plan wins; the drawing draws the middle path.
  - **Captures** (true size, DPR 1, 390 and 1280; `.probe/club-website-stage4/`): home, `/kestrel-bay/news`, the
    tournament's news page, U13 Ospreys' team page, the site editor, Photos › To look at, the photo window. **Not
    capturable without changing data:** a team page with a photo (no placement on dev for Kestrel) and a running
    tournament (Kestrel's only tournament ended 2026-11-27). Admin captures are viewport height (the admin scrolls inside).
  - **`/news` (Owed 2), verified:** `lib/club-shortcut.ts:26-38` forwards (307 ◦, Next's default) to the club's tournament
    whose `status = 'active'` (`lib/db.ts:1616-1619`, first by year, dates never read), else the club's "not found". Nothing
    closes a tournament when its dates pass ◦, so **Kestrel's `/news` still lands on the Fall Classic, whose own header
    says "Finished"** (capture `news-390.png`); the home's Tournaments card also says "Finished" (it reads dates). Bare
    `/news` on OUR hosts forwards permanently to `/milton-bats/news` (`next.config.ts:122`, a pre-multi-tenancy leftover; §9).
    Nothing else in the product links the club-level `/news` ◦ (fan push links the tournament's own `/news`).
  - **Every place text is published today** ◦ (helper, file:line in its report): tournament news (`announcements`:
    title, body, pinned, divisions, soft delete + restore, no picture, no draft, page `/{org}/{t}/news`, tab hides when
    empty; screen opens on `post_announcements` but every write needs `create_tournaments` — a mismatch, §9); the notice
    strip (`org_site_notices`, owner/admin, one at a time, no address); the closed-place strip (fixed words only); About,
    tagline, contacts, documents, FAQ (`org_public_site_content`, owner/admin, `/{org}/about`); a house league season's
    description; a tryout's description; a rep team's "About the team"; a club event's About (`club_events.about`, its own
    page `/{org}/events/{slug}`; `/{org}/events` is "not found" until News lists events).
  - **The home and tabs today:** Open now → the games part ("Today" / "Latest results", absent otherwise) → Teams, House
    league, Tournaments, About (`lib/club-site-sections.ts:83-96`) → sponsors. **No News section or hook; no "Coming up";
    events show only as Open now rows while a sign-up is open.** Tabs: Home, Teams, Tryouts, House league, Tournaments,
    each shown only when it has content ◦ (`lib/org-section-availability.ts:144-186`); no News tab. Footer social links:
    Instagram, Facebook, X, Website ◦.
  - **Each automatic post's fact (item 3):** **a win** — rep (`rep_team_events.result`, final only when "End game" saves
    a result; a score with no result is "final" on the home but not decided) and house league (`league_games` completed +
    both scores); both corrected **in place with no history** ◦, so a win post is derived from the game at read time,
    never stored as text. The one games read (`lib/club-games-read.ts`) only spans today and two days back, so a post
    needs its own read on the same publish rules. **Scrimmages:** the public rep read does not filter them
    (`lib/family-view.ts:381` maps every row; only the record at :229 skips them) — fine on a schedule, but a win post
    must skip them. A tournament the club hosts: champions derived, `champions_crowned_at` stamped once ◦. **A win at an
    outside tournament has no fact** (a coach-typed `external_tournament` event, outside the read) — a club-written post
    only. **Tryouts open** — one switch, `rep_program_years.tryout_open`, no opened-at date ◦; Open now already shows it.
    **Nearly full** — `league_divisions.capacity` (blank = no limit) against active + pending sign-ups, already public on
    the season page ("N / capacity spots filled") ◦; no threshold exists anywhere. Dev counts: 4 rep games with a result
    in 60 days (3 wins), 26 house league games final (20 decided), 41 of 54 divisions with a capacity, 4 divisions at ≥80%
    and not full, 4 tryouts open.
  - **Who may write (item 4):** the `news_photos` capability ("News and Photos") exists, on for owner and admin, grantable
    per member, and today opens only the Photos tab (`lib/roles.ts:19-23`). The site editor itself is owner/admin only.
  - **Stage 3 as shipped, verified:** places are `team_page | banner` only; the photo window's choices are "the team's
    photo" and "Keep it for later", with the comment "Stage 4 adds News" (`ClubPhotoWindows.tsx:216-217`). A photo is filed
    under a REP team or no team; `photo_effective_answer` reads roster places and same-season tryouts only
    (`559:476-492`). **So a house league photo cannot exist on the shelf, and a house league answer holds nothing today**
    (Owed 1 is narrower than the prompt says: not "record the answer first" but "house league photos don't exist").
    Coaches see Awaiting / Kept / On the site / Held / Taken off / Passed on / Removed ◦ (no "Not used").
  - **Leaks (item 6):** link previews use the photo-free share card; the guard test bars the photo route from OG, sitemap,
    calendar, PDF, email and push ◦; every photo byte route checks on each request, `no-store`, `noindex` ◦. A post page
    joins that guard.
  - **Instagram (item 5, Meta's pages + live tokenless calls):** the no-key oEmbed exists (1,000/hour/endpoint), but Meta
    says it is "only meant to be used for embedding" and bars other uses of its content; it no longer returns the author's
    name; a deleted, private or embeds-off post all read as one "Media Not Found". **So: no Meta call at all** — the paste
    is checked for an instagram.com or facebook.com post address only, and the club ticks "this is our own post".
  - **`/legal`** (`docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`): **no new policy version needed** (the 2026-12-01
    versions are in force; none is pending, `lib/legal-documents.ts:95,106` verified). MUST: automatic posts are a fixed
    pattern (team, event or opponent, score, date), never a name, number or one-player feat; a club post WITH a photo is
    refused when its words match a roster player's name (best effort, said so); no player photo in any preview, feed,
    email, push, calendar or cached copy; the Instagram link is a plain link; house league photos stay out; a win post
    follows the live game and disappears if it stops being a win; "nearly full" states the true number, no urgency words.
    SHOULD: link-alone allowed with the "own post" tick; automatic posts hide/off only, never edited; Unpublish in one
    step; a post's photo stays while the post stands. Owner questions Q2–Q5 go on the asks tab.
  - **`/strategy`:** News rides `module_public_site` (League Plus, Club, Club · Association), no key, no limit; a post
    adds nothing to the 2,000 photos (S3). Name collision: the free Tournament card's "Public news posts" means
    tournament news → `/marketing`. BD 2026-10-19's proposed "No ads, no vendor news, ever" waits for this stage → an ask.
  - **For `/db` (item 7):** a post record (club, kind = club / win / tryouts / nearly-full / instagram, state, who and
    when, the source fact's id for an automatic post, the pasted address), a post-photo join honouring
    `photo_may_show`, a `news` place on `photo_placements` (or the join instead), and the "Coming up" read over
    `club_events`. No edit history exists anywhere to reuse.
- 2026-12-01 — **Stage 4 (News) Part 2 and Part 3: drawn, read by five reviewers, published** (owner: "go ahead and
  draw"). Page: [CLUB_WEBSITE_STAGE4_DRAWINGS.html](CLUB_WEBSITE_STAGE4_DRAWINGS.html),
  https://claude.ai/artifact/L2aPxJHZhooWHgRHTeccj2, 12 tabs, 24 asks (§7). Captures beside it in
  `club-website-stage4/today/` (no capture showing a child is used: the dev photo window and shelf show one). Nothing built.
  - **`/ux`** (15 findings, applied): the name check widened (N13); a taken-down post's address says so ("never not
    found"); the tournament door opens its news directly (and N4 gained B: forward to its news while it plays); the
    windows a flow needs were added (Posted with Copy its link, a post that is down with Put it back and Delete, an
    automatic post's own window, Upload photos in the picker, "In 2 News posts" on the photo window); Post waits while a
    pasted link is wrong; one verb (take down), "Automatic" for the site; a 60-day limit on the home (N23); Spots left by
    count, not share (N8); one door per card (links on the post's page); a multi-team post lists on both teams.
  - **`/legal`** (finished-drawing read, §"Finished-drawing read" of `CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`; five MUST-FIX
    applied): the hint is honest about the check ("We check your roster for full names; we can't catch a nickname or a
    first name alone"); the check reads headline, details and a win's line, on every save, counting held photos, first and
    last name or first name and last initial, **rep and house league rosters**; the shipped parent's line
    (`takeDownAsk`); Facebook links read "See this post on Facebook"; the tracking part of a pasted link is stripped; the
    tick starts unticked; a coach-typed opponent or place matching a roster name skips the post. Owner questions became
    N13 (warn without photos) and N21 (narrowed).
  - **`/db`**: extend `photo_placements` with place `news` + `post_id` + position, so every existing take-down (the No
    trigger, coach and staff take-offs, the clock, the sweep) covers post photos; **four traps for the build**:
    `photo_place` (579:74-77) takes down every placement of a photo with no place filter (would kill its News places);
    `photos_leave_their_places` (559:449-455) on a re-file; readers that keep one placement per photo
    (`club-photos-coach.ts:117-118`, `club-photos-club.ts:366,382`); `photo_staff_take_off` (566:333) takes one placement
    per request. `photoToServe` and `orgMayShowPhotos` learn `news`; a draft's photos never served; truth derived at read
    time, with `first_seen_at` latched for tryouts/spots dates, a trigger on `rep_team_events` that takes a no-longer-win
    post and its placements down, and a small per-club settings table (`win_auto_on_at`). After a recorded No a post
    photo does not rejoin (566:11-14): the drawing says so.
  - **`/marketing`** (17 word changes, applied; one misread corrected: the win's extra line is the club's own): "Latest
    news", "Playing now", "No news yet.", "Skip this win", "Details", "3 spots left in U11", "Taken down automatically:
    the score was changed to 4–7, so it's no longer a win", the permission row's sentence. Pricing-card collision → §10.
  - **`/design`** (12 findings, applied): phone windows with ← and no Cancel (`KitDialog` form), Add photos as a second
    level inside the window and Posted as a question window (no admin sheets), the 535 + 396 split at 1280, the post title
    24px with no back link, the shipped row size and drawn chevron, the shipped section link, stand-ins dimmed and
    labelled, the green live edge on the tournament door, no date tile (no shipped one), aligned admin tables, beige count
    pills, readable tags in dark mode. Its call to drop pictures from the home's rows is asked as N24, drawn at A.
  - Also fixed while drawing: Dec 6 and Dec 13, 2026 are Sundays (dates moved). **Cleanup offer:** the queue's first
    five are all still linked from live notes (design decisions log, a memory note, the coach portal ledger); keep
    recommended.
- 2026-12-01 — **Stage 4 Session 4A built (the database and the reads; nothing anyone sees).** Mig **585**
  (`585_a_club_posts_its_news.sql`) applied to **dev** at the owner's word in the session; production is a release step
  (`MANUAL_PROD_STEPS.json`, pending, before Pass 1's code). Proved on dev: `tests/sql/club-news-fixture.sql` 15/15, Stage 3's
  `club-photos-fixture.sql` 33/33 with 585; `/db` read it before apply (apply after fixes; its four fixes are in).
  - **The record:** `news_settings` (three switches, `wins_auto_on_at`) and `news_posts` (kinds club/win/tryouts/spots;
    one source per automatic kind, one post per fact; no stored sentence). A post's photos are `photo_placements` with
    place `news` (post, position 1–6, six at most), so Stage 3's rule and every take-down decide them; a draft's photos are
    never served. A win follows its game in the database (score, result, scrimmage, copy, cancel, schedule visibility,
    archiving): down with its photos, back by itself when it is a win again.
  - **Said out loud, where the build differs from the prompt:** (1) the prompt's separate `hidden` state is folded into
    `taken_down` with a reason (`skipped`, `club`, `not_a_win`, `not_public`); (2) the per-source unique indexes are PLAIN,
    not partial (the read path's latch needs an index the API can name; NULLs never collide); (3) more readers assumed one
    place per photo than the prompt named — our staff's door would have failed outright on a photo both on a team page and
    in a post (`tellClub`'s single read), and the staff put-back, the club's written-No preview and a coach's take-off
    also changed (a coach's take-off now reaches the photo's post places, as the drawing's "every take-down" says);
    (4) `position` is updated in place, never a take-down plus a new row; (5) deleting a post is refused while any staff
    request is pinned in it, and any post that goes takes its photos down first so each keeps its 12 months.
  - **Owner ruling 2026-12-01 (in the session, asked): the nightly clear-out ignores drafts** — only a photo on the site
    (team page, banner or a post that is up) is safe from its clock; a draft's photo may leave the draft. Its own commit.
  - **The app half:** `lib/club-news-rules.ts` (link check, name check over rep AND house league rosters, the win rule's
    twin of `news_win_fails`, the 14- and 60-day windows, Spots at 5 or fewer, the home/News page/team cuts),
    `lib/club-news-words.ts` (every Stage 4 sentence; new ones marked for `/marketing`: "1 spot left", the reasons a win
    came down other than the score, "A photo in a News post" in our staff's door, the alt text "Photo: {headline}"),
    `lib/club-news-server.ts` (the one list, first-seen latched from the read, no nightly job), `lib/club-photos-news.ts`
    (post photos and doors), `readComingUpEvents` added to the events door (named in its listing guard). Tests:
    `club-news-rules.test.ts`, `club-news-guard.test.ts`.
  - **For Session 4B:** a Tryouts open post's door is the club's Tryouts page and a Spots left post's is the season's
    sign-up page; a win with no typed opponent is never offered (unworded). Next: Session 4B, the club's side.
  - **/review at close (2026-12-01, high tier; 3 lenses; fixes applied, fixtures 15/15 and 33/33 re-proved on dev):**
    fixed — a rostered child's full name written as a possessive ("Maya Patel's goal") slipped the name check (`nameWords`
    joined the apostrophe); the check now also sees through zero-width characters, "Last, First" and one word of a long last
    name; a news place could have a NULL position (CHECK hole) and `post` could be a banner's take-down source; a plain
    UPDATE could put a loss back up as a win (now refused in the update trigger); the read path wrote every open
    tryout/division on every public read (now only a fact with no row yet); a News read could pass the request-size limit
    with many posts (photo read sliced at 150); a coach's take-off showed twice in the club's To look at and a written No
    counted a photo twice (counted by photo); `?shown=abc` emptied the page; "1 of 1 photos", "A and B and C", and a false
    "score was changed" reason; our staff's door and Story worded a News place as a team page; one guard test read none of a
    builder's parameters. **Carried to Session 4B (found real, reachable only once a club can put a photo in a post):** the
    club's photo window and inbox for a photo whose only place is a post (no Keep/Take-down, shelf line, withdrawn-answer
    callout); a staff request pinned to a photo's team-page place while its post copy stays public after that place goes down
    (decide liveness by any live place); the coach's own list and Take it off for a photo that is only in a post; the club's
    Take-down and staff Take-off copy saying where it came down from; `news_photo_place` letting a no-team photo without its
    "no one recognizable" tick take one of six slots; `homeNewsCut` offering a cancelled or already-begun event as the
    "soonest"; the News read loads whole rosters and all of a club's posts each request, so cache it before the public pages
    ship. **Owner questions (not decided):** (1) a win from a team whose season is closed — it still posts; does the News
    follow the schedule's live-season rule? (2) a team photo in a post stays public after its team is archived or its season
    closes — by design or not? **Both RULED 2026-12-01 in Session 4B (§7): (1) it still posts; (2) kept while the post stands.**
- 2026-12-01 — **Stage 4 Session 4B built (the club's side; nothing new in public).** Its commit hash is added here when
  the owner says commit. No
  database change (585 untouched; its fixtures stand as proved). Typecheck clean; the News, photo, brief and share-census unit
  tests 313/313 + 9/9; spelling clean; lint 0 errors on the touched files. Probed on dev as uat-rep-club's owner: the page, Add
  from Photos and the brief's count read 200; one club post's whole life (draft → post with a pasted Instagram link, its
  tracking part stripped → a page link refused → save → take down → put back → delete) and the name check over a real rep
  and house league name (asked once without photos, any case; "Post it anyway"; a draft with a name saves) — every probe post
  deleted. Probes: `.probe/news-4b-*.mjs`. Dev server restarted (new files, shared modules).
  - **Built:** Public site › News (`app/[orgSlug]/admin/public-site/news`, `components/admin/kit/club/news/`), the middle tab,
    for the Photos tab's own people behind its own door; its count is the wins in Ready to post, and the sidebar's Public site
    count is Photos' plus News' (the brief's new `clubNews`, read through the cached News). Ready to post · On the site (one
    column grid at a desk, rows on a phone) · Drafts and taken down (Draft, Skipped while under 14 days, Taken down, why a win
    came down) · Posts the site writes. The post window (new / draft / up / down / automatic), Add from Photos as a second
    level in the same window (team and event bands, "Can show" / "Held: 3 haven't said yes" / can't go in), Upload photos over
    it (Stage 3's upload, now `raised`), the link check live, the own-post tick once a link is pasted, "1 of 3 photos can't show
    yet.", "Keep this as a draft?" on close, Posted (Copy its link / View it on the club's own address), Post this win (the
    game's photos ticked on the window, "N more photos from this game wait in Photos"), Skip, Take it down (one press), Put
    it back, Delete (asks once). The club's side's reads and writes: `lib/club-news-desk.ts`; the route `app/api/admin/news`.
  - **The carry-ins, each answered:** (1) the club's photo window, shelf line and withdrawn callout read a photo's post
    places (`rowPlaces`: a live page place, else a place in a post that is up, else the latest way it came off); Keep and
    Take down are offered for a photo only in a post; Choose it again and Put it on the team page read the page place only;
    the window lists "In N News posts" with a door to each. (2) a staff request lasts while ANY place of its photo is live, in
    the club's inbox and our staff's door, and says where it is up now. (3) the coach's list, glance count and Take it off see
    a photo that is only in a post that is up ("In a News post"). (4) the club's Take down, our staff's Take-off and a coach's
    take-off say "and out of every News post" where true; the staff notice names a post photo as one, never "the banner".
    (5) **said out loud: nothing to fix** — `photos_no_team_is_unrecognizable` (559:196) refuses a no-team photo without its
    tick, so none can take a slot; a guard test now holds it. (6) the refusal names the player only to a seat that can read
    that roster — **said out loud: every News writer can already read every rep roster by name through Photos' pick (the member
    window says so), so a rep match is named; a house league match only to a seat that opens house league; anyone else reads
    "This post names a player on your roster."** The check runs at every save over every typed field, a win's own line
    included; a post up with photos is re-checked at read (the public read never shows it; the club's read takes it down,
    "Taken down automatically: it has photos, and its words name a player on your roster."). (7) `homeNewsCut`'s soonest
    event skips a cancelled one and one already under way; `ComingUpCut` is now `{id, startsOn, cancelled}`, the events
    door's own shape. (8) the public News read is cached per club and day for 60 s (`unstable_cache`, tag
    `club-news:{org}`; `cache components` is off in this repo, so not `'use cache'`), every club write forgets it at once
    (`revalidateTag(…, { expire: 0 })`), photos are never cached; the club's screens read uncached. (9) one helper,
    `onePlacePerPhoto` (lib/club-photos.ts), replaces the three copies.
  - **Said out loud, where the build differs from the drawing:** the kit's form window is 520 at a desk (no 560); the switch
    reads "Spots left" (the drawing's "Spots filled" disagreed with N8); the pick's "In a News post" hint is generic (the pick
    doesn't know whether a game was won until News reads it); News follows the photo switch (the same door as Photos) rather
    than standing without it. Words the drawing names but doesn't draw are written and marked "(new, /marketing)" in
    `lib/club-news-words.ts` and `lib/club-photo-words.ts`.
  - **Not verified:** the screens in a browser (the owner's), `check:layout --changed`. `verify:changed` stops on two other
    sessions' untracked seed scripts (the Stripe-prefix and schedule-parts guards), not this work.
  - **Next:** Session 4B close (/simplify, /review, /legal on the windows' words and the name check, /marketing on every new
    word), then the commit at the owner's word.
- 2026-12-02 — **Stage 4 Session 4B closed** (/simplify, /review, /legal, /marketing run and applied; not committed). Typecheck
  clean; the five News and photo unit files 300/300; spelling clean; lint 0 errors. `verify:changed` is red only on two other
  sessions' untracked seed scripts (Stripe-prefix and schedule-parts guards). Not run: `check:layout`, any browser.
  - **/simplify, applied:** dead words and aliases out; one `nameGate` for the three saves' name rule; one `postsUp` reading of
    "this post is on the site" (club and coach readers); one `siteTabMarks` for the Public site tabs' counts; the roster read once
    per News read; Copy link uses the shared hook. **Skipped on purpose:** merging the two post windows' photo-picking machinery
    (large, not checkable without a browser); a database verdict for the picker's "may this show" (needs a migration); a "name"
    take-down reason (migration); opening one post without the full News read.
  - **/review, applied:** the post window no longer reloads (and wipes typing) on every parent render; Choose it again / Put it on
    the team page now settle a coach's take-off of the photo's post places (it stayed in To look at with nothing to press);
    Put it back refuses a post that would return with photos naming a player BEFORE it goes up (backstop kept); a skipped win's
    14-day put-back is held by the server, not only the button; an edit keeps the "own post" tick's time and version; a staff
    put-back into an up post forgets the cached News; the staff door pages its live places and chunks its team lookup.
    **Carried, not fixed:** a down club post or win with a name can't be edited (owner question Q-C below); a failed first save can
    leave an orphan draft, and the window has no Delete for a draft; photos refused at save are dropped without a word to the
    writer; opening a window runs the whole News read; the brief waits on a possibly cold News read once a minute per club; the
    recheck that takes a post down is inferred from a null taker (a deleted account would mislabel it).
  - **/legal** (`CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`, "Session 4B close"): no MUST-FIX. Applied: a refusal names only a player who
    is on a roster now (a released or past place still holds the post back, unnamed); the name match folds ø/æ/ł/ß and reads an
    apostrophe name either way; Put it back's refusal no longer says "take the name out". The photo route need not consult the
    name state (**4C rule:** every public place reads posts only through the one checked read; a post hidden by the check reads
    as gone). **Owner questions:** Q-C may a taken-down post be edited (recommend: reopens as a draft)? And, from 4A, does the
    clarifying sentence ride a minor policy version before News goes public (recommend yes)?
  - **/marketing**, applied: Ready to post reads true while "Post every win by itself" is on (new lines, picked by the switch);
    the home-page, Posted, delete-refusal, link-refusal, toast and switch lines made true; "social media pages" one spelling.
    Left for 4C close: N21's line and the Tournament card's "Public news posts". `photosStay` ("Photos in a post stay while the post
    is up") is /legal's ruled line and is not literally true once a take-down happens: ask /legal at 4C whether it ends "…unless
    the photo is taken down."
  - **Next:** the owner's word to commit 4B, the two answers above, the club-side walk (a holder and an owner; a win posted from
    Ready to post; the name check both ways; a held photo; take down, put back, delete; "In N News posts"), then Session 4C.

- 2026-12-02 — **Add photos picker rebuilt as one searchable grid** (owner, from a screenshot: "very empty… 750 games"; drawing https://claude.ai/artifact/H8xxLvGQpp7qfi85KLYR9i; asks A1–A6 all as recommended). Was one block per game; now one grid newest
  first, each tile naming its team and game, Search + a Team pill (counts), 40 at a time with Show more, chosen photos kept across
  every change, the server finding and paging (pick states read for the page only). New `lib/club-news-pick.ts`, route params
  `q`, `team`, `skip`, `offset`, the shelf query rewritten; unit tests `tests/unit/club-news-pick.test.ts`. Typecheck clean (needs an
  8 GB heap: the default 4 GB runs out), spelling, dot-join and CSS-purity guards green. **Not run:** the shelf query against data (no
  TypeScript runner here); the owner's browser walk is the first run. Decision logged in `memory/design_decisions.md` (2026-12-02).
  Closed through /simplify (the page logic moved into the pure, tested `pickPage`; the ledgers' search rule reused) and /review (four
  lenses; applied: Show more can no longer land on a different search, the picker never shows a stale grid, a photo carried into a post
  is read for its state up front, no duplicate adds, a deleted team is one "No team", the unused email lookup dropped). Left as known,
  Low: ticked photos a filter hides still count toward the limit; "no photos" shows when the post already holds every photo.
  Committed `3cb53fcca` (2026-12-02), only the picker's hunks of `NewsWindows.tsx`, `lib/club-news-words.ts` and the News route.

- 2026-12-02 — **Stage 4 Session 4C built on dev (Pass 2, the public places); 4C close next.** Walk §612 (4B) passed
  49/49 first; the owner ruled 4B's two questions as recommended and the shortcut question (§7 "the two questions from Session
  4B's close"). Built to the drawing's tabs 3–5, 9, 10:
  - **The home's News part** (third, fixed under Open now and the games part; `clubHomeSectionsFor` 'news'): `homeNewsCut` over
    `readClubNews`, never both with Open now (its open events and the tryout SEASONS it shows; the cut's `tryoutTeamId` became
    `tryoutSeasonId`, because Open now names a tryout by its season and `ClubTryoutTeam` carries no team id); rows have no picture,
    the caption "Sat, Nov 28 · 4 photos" only when two or more show (`newsRowCaption`).
  - **The News tab** second after Home (`orgSectionsFor` ranks it -1), shown while there is a post, a Coming up event or a tournament
    door (`newsTabShows`, the cached core only, then the tournament read only if the core is empty).
  - **`/{club}/news`** is the club's page wherever the plan carries the public site (`clubNewsAddress`, like `/teams`; any other org
    keeps the forward): the tournament door by DATES (`newsDoorOf`: status active and `tournamentHomeStatus` 'live'; its News page,
    or its Overview when the organizer hid News), Coming up (every Everyone event not over; "Cancelled · …" until its day; the row's
    caption `comingUpWhen`, so `ComingUpEvent` gained `when`), Latest news ten at a time (`?shown=`), the parent's line once under the
    list; "No news yet." with a way home, "No club news yet." beside a door. Desk: the shared `.cols` split; phone: door and Coming
    up first.
  - **A post's page** `/{club}/news/{post}` (`readClubNewsPost`: the cached core and the fresh photo rule, like `readClubNews`): date,
    headline, the showing photos stacked (plain `<img>` through `photoSrc`), the words, the automatic post's door or the club's link
    (plain, `rel="noopener noreferrer"`), "Filed under" chips, the parent's line; `noindex`; the club's share card with a FIXED
    description (`newsShareDescription`, never the club's words, which may name a player since 12-02). A post that went up and is
    not up reads "This post is no longer on the site." (only `posted_at` set: a draft or a skipped win is "not found").
  - **`/{club}/events`** forwards to the News page. **A rep team's page**: a News card (newest three, "All news", the parent's line),
    after the schedule on a phone and under the tryout part at a desk (new grid area `news`).
  - **The short addresses** stop forwarding once the tournament's last day has passed (`shortcutEnded`, owner 12-02).
  - **Q-C, a down club post reopens as a draft:** migration **587** (applied to dev 2026-12-02 after a rolled-back dry run;
    `MANUAL_PROD_STEPS.json` entry; dictionary updated): `news_posts_allow_list` lets a club post the CLUB took down back to a draft,
    `news_post_reopen` restores the photos that left with it (put back's own test). The window's down club post gains **Edit it**; a
    re-posted draft keeps its first day (`saveClubPost` sets `posted_at` only when empty). Fixtures: `tests/sql/club-news-reopen-fixture.sql`
    3/3, `club-news-fixture.sql` 15/15, `club-photos-fixture.sql` 33/33 after 587.
  - **Deviation from the drawing, for /design at close:** the post page's reading column is the house prose measure (720, PublicParts
    `.prose`; the layout guard refuses a page's own 640 cap), not the drawing's 640.
  - **Tests:** new `tests/unit/club-news-public.test.ts` (23: the door by dates, the short-address end, the words, where News stands,
    and the public guards: one checked read, photos only through the checked address, no photo or name in a preview, `noindex`, no
    feed or card route, nothing from Meta, a card is one door, the reopen wiring); `club-stage4a-guard` (`/news` pinned like `/teams`),
    `public-page-layout-guard` (the two pages registered; `/events` a redirect), `public-tournament-stage2-guard` (News parts inside the
    club frame; the home's events read held once). Typecheck clean; the 11 touched guard files 548/548 and the full suite green except
    3 failures in other sessions' uncommitted files (two seed scripts, `KitDialog.module.css`).
  - **New words for /marketing at close:** "News from {club}." (the preview description), "A photo in a News post" (the parent's email
    subject), "Edit it", "Back in Drafts. It isn't on the site until you post it."; plus N21's line and the Tournament card's "Public news
    posts" (both already owed). **For /legal at close:** the preview's fixed description, the post page's `noindex`, `photosStay` (12-02
    carry), and the public pages read against the 2026-12-02 policy version (already frozen, `13dfbc2d1`; do not draft another). **For /docs:** the shortcut article
    (`lib/help-content/org.tsx` ~3574) is now untrue on both counts (`/news`, and the last day).
  - **Not run:** a browser (the dev server needs a restart for the new files before any walk); `check:layout`.

- 2026-12-02 — **Stage 4 Session 4C close, on dev (reviews done, walk §615 written; committed `9917039f9` 2026-12-02).** Dev server restarted first (up 200);
  `check:layout` on `club-home`, `club-team`, `pubt-news-pale` clean (no club News screen is registered: the design read recommends
  `club-news`, `club-news-empty`, `club-news-post`, which need a post seeded into `scripts/seed-club-fixture.mjs` first, owner's call).
  - **Item 9 (who confirmed a name) BUILT, which 4C had not:** migration **588** (two columns on `news_posts`, `names_player_confirmed_by/at`,
    a CHECK, an index, `news_posts_allow_list` re-created with both free; **dry-run 4/4 then applied to dev 2026-12-02 on the owner's word**;
    `MANUAL_PROD_STEPS.json` entry after 587, before the promote; dictionary and snapshots refreshed; fixture `tests/sql/club-news-confirm-fixture.sql`;
    the 585/587/photos fixtures still 15/15, 3/3, 33/33). `nameGate` now ALWAYS reads the roster and returns `{ok:true, confirm}`: a confirm is
    recorded only on a real hit with "Post it anyway" (never on the word alone); a checked save with no hit clears both columns (the line says "Names a
    player", so it must not outlive the name; a small step beyond "latest replaces earlier", said out loud); a draft save leaves them and a draft's window
    shows no line. Written on Post, Save changes, Post this win, the win's own-line save and Put it back (before the post goes up, while it is
    still down, so a failed write never leaves a post up with no record). Read only by the club's window (`readDeskPost`, never the cached public core);
    guard tests hold both.
  - **/simplify** (4 reviewers): applied the shared event-day label, the shared `newsParagraphs`, `tournamentHomeStatus` through `shortcutEnded` (one
    last-day rule), one `NamesConfirmedLine`, the team page's News gate through `clubNewsAddress`, the contact address through the same shape check on every
    page (the team page's looser check could have shown a take-down line that went nowhere), the News pages reading the request-cached site row.
    **Skipped, reported:** a shared `PublicDoorRow` for the News rows (needs the component to take a name class and keeps the list roles), caching
    `cachedNewsCore` and the tournament door per request (the `org` object has no stable key: a keyed helper is a small follow-up), cutting photo reads to
    the rows drawn, the `/events` double resolve, `newsHasSomething`'s shared predicate, the Open now covers object.
  - **/review** (high-risk; four lenses; no Critical or High): applied (1) Put it back writes the record first; (2) a club post reopened as a draft read
    "no longer on the site" instead of not found (`readClubNewsPost` now needs `state = taken_down`); (3) the short addresses forward to the first tournament
    marked running that has NOT ended (an old one left running used to hide a live one); (4) drafts show no "Names a player" line. Recorded, not changed:
    the migration must precede the code (a database without 588 fails every club post write and window read: the prod step says so); a cancelled
    multi-day event reads "Cancelled" until its last day; the cached public core holds user ids and draft headlines it never renders; a hidden win's photo
    route (4B close item 4); an automatic win that comes back by itself is not asked about a name that joined the roster since; core data stays cached 60 s
    after an event write.
  - **/legal** (`CLUB_WEBSITE_STAGE4_SESSION4C_CLOSE_REVIEW.md`): no MUST-FIX, no new version, no notice; mig 588's record is covered by Privacy :44;
    **one owner call: a post page's `<title>`/og:title carries the club's headline** (lawful, no promise broken; recommended a fixed title for a post with a
    confirmed-name record, or for all posts). **/marketing:** the reopen toast now reads "Reopened as a draft. It isn’t on the site until you post it."; the
    others kept; N21's line sits in the "Posts the site writes" window; **the free Tournament card's "Public news posts" wants "Event announcements"
    (`components/PricingSection.tsx:67`, `lib/plan-billing-profile.ts:161`, `PRICING_PAGE_COPY.md:778`): a packaging word, routed to `/strategy`, not edited.**
    **/docs:** a new club article "News on your club's site" (`club-site-news`, 8 sub-topics, 4 FAQs, a step in the first-day path, a "?" drawer topic
    for the News tab), "In a News post" in the club Photos article and the coach's Photos help, the shortcut article rewritten. **/design** (read at true size,
    1280 and 390, seeded dev posts): matches the drawing (535 + 397 split, orders, door, down and draft states); fixed the parent's email link press (44 px) and
    three off-step type sizes; kept the 720 measure, 24 px headline, "Sat, Nov 28", the two-or-more photo caption, the struck "Cancelled · …" row; owner
    call: the News card's parent's line repeats the team photo's on a team page.
  - **Tests:** typecheck clean; `npm test` 21,064 of 21,067, the three failures other sessions' uncommitted files (the game window's door row, the
    schedule-parts guard, a seed script's key-prefix guard); the News guards 113/113 after the fixes.
  - **Owner calls, all with a recommendation, none a gate:** the preview title; the News card's repeat of the parent's line; the Tournament card's words
    (`/strategy`); "until its day" for a cancelled multi-day event; whether a returning win is asked about a new roster name.

- 2026-12-02 — **Stage 4 Session 4C close: walk §615 PASSED 49/49, the five calls ruled.** (1) Keep the headline as the post
  page's title, tab and shared link (the owner's own pick over the recommended fixed title; `/legal` read it as lawful, so no
  change). (2) The News card on a rep team's page drops its "Want a photo taken down?" line while the team photo's is on the page
  (one condition in `app/[orgSlug]/teams/[teamSlug]/page.tsx`; a team with no photo, or no families' email, keeps the card's
  line). (3) "Event announcements" for the free Tournament card's "Public news posts" goes to `/strategy` (three places, not
  edited). (4) A cancelled multi-day event reads "Cancelled" until its last day, as built. (5) A returning automatic win is not
  asked about a newly joined name, as built. Left to do: the `/strategy` word change; promote Pass 1 and 2 together.

- 2026-12-02 — **Stage 5 (Sponsors that prove themselves) Part 1: the walk and the census** (`CLUB_WEBSITE_STAGE5_DRAWING_PROMPT.md`;
  four helpers, then the lines below opened by the main session; counts from dev only, production not touched). Nothing built,
  nothing drawn yet. **Where the code differs from the prompt, the code wins:**
  - **Migration 538 is NOT held.** `MANUAL_PROD_STEPS.json:966` records it applied to prod and dev on 2026-11-27 (the "HELD" header
    in the .sql file is stale). Nothing reads the old column (`tests/unit/club-stage4d-guard.test.ts:44-54` asserts it). The
    build's "removal of the held old-column drop" is therefore void; the only residue is that 525 cannot be re-run as written.
  - **The place list has four kinds and no event kind.** `club_sponsor_places.kind` and the packages' `place_kind` are both CHECKed
    to `club|division|team|tournament` (mig 525:82, :123). E8 ("an event is a sponsor place") needs a migration to widen both,
    plus `ClubEventPageView.tsx:19`'s comment ("Sponsored by is E8's") is the only trace of it on the event page. No team,
    tournament schedule or bracket page shows a sponsor (zero matches under `app/[orgSlug]/teams`, `[tournamentSlug]`, `events`).
  - **No start date, tier or season anywhere** on sponsors, places, packages or deals (`club_sponsor_places`: `ends_on`, `source`,
    `deal_id`, `created_at`, `updated_at`). **A start can be read from `created_at`, with limits (corrects the helper's "delete
    and re-insert"):** saving a sponsor updates its places by id and creates only new ones (`lib/club-sponsorships-server.ts:147-170`),
    so `created_at` holds across saves. But every place that came over from the old list carries migration 525's date, a deal's
    place is born when the deal is paid or its logo line is ticked (`dealPlaceUp`, `lib/club-sponsorship-deals.ts:183`), and a place
    changed to another division keeps its old date. Good enough to say "shown since" for new places; not honest for the old ones.
  - **The sponsor link is a plain outbound link** (`ClubSponsors.tsx:28-37`, opened and read: `target="_blank"`,
    `rel="noopener noreferrer sponsored"`, a screen-reader "opens in a new tab"). No hop, no redirect route, no beacon; the only
    beacons in the product are the Discover nav click (CloudWatch only, nothing stored) and error capture. No analytics package.
    The only event store is `platform_events`, read by platform admin. **Counting: nothing, confirmed.**
  - **What decides what shows** (`lib/club-sponsorships.ts:113`, `placeShowing` = no end date or today ≤ end date, last day
    inclusive; read in `lib/club-sponsorships-server.ts:352-389`): club home 20 at most; About every sponsor with a place showing
    (no cap; a tournament place counts only on a plan with the branding gate); a division's "Sponsored by" line, no cap; the
    tournament Overview 20 at most, only on a plan with the branding gate, links removed in the organizer's preview. **A sponsor can
    therefore hold a place that shows nowhere** (ended; a tournament place on a plan without the branding gate; a team place that
    About shows but nothing else does). **Corrected after the captures: the admin's Sponsors tab already says so** — a "Not showing"
    group with "Ended · last day was {date}" or "Not showing anywhere yet", and a foot line "Showing 2 of 20 places on your home
    page" (`admin-sponsors-1280.png`, opened). So the drawing's "sponsors that show nowhere" is an existing group to keep and
    extend, not a new screen. Dev has 10 showing and 7 not showing on `uat-rep-club`.
  - **Captures, true size, DPR 1, 390 and 1280, dev `uat-rep-club`** (`.probe/club-website-stage5/`, full-page plus a scrolled
    shot where the strip is): `home`, `about`, `division-schedule` (U9 Rookie), `tournament` (Overview), `event-page`,
    `admin-deals`, `admin-sponsors`, `admin-deal`. Read: the home strip at 390 is two tiles (one logo tile, one logo-plus-name
    tile); About six; the division line is plain text "Sponsored by Walk Dental" (no logo, no link); the tournament strip seven
    (four logos, three text tiles); the event page none; Deals shows the 2026–27 fiscal-year band, four deals $2,700.00, columns
    Business · Package · Shows on · Amount · Items done. **A defect found on the way, not this stage's:** the division schedule
    page logs a React hydration warning at both sizes ("a p cannot be a descendant of a p/div" and a script-tag warning);
    `ClubSponsoredBy` renders a `<p>` that may hold a link/div — to route to `/debug`, not fixed here. Not captured: a team place,
    an event place (neither exists), a logo that fails to load, a sponsor on a preview club (to be staged for the drawing).
  - **Gate:** `module_sponsorships` is carried by League Plus, Club and Club Large only (`lib/plan-config.ts:103, :130, :158`);
    `SPONSORSHIPS_OPEN` is true. Tournament-side sponsors use the branding gate (`advanced_tournament_branding`, Tournament Plus
    and up). The deal list is by fiscal year (`fiscalYearOf(offeredOn)`, `lib/club-fiscal-year.ts:180`; the Year pill shared with the
    money tabs, `app/api/admin/sponsorships/deals/route.ts:54`); a deal holds its package place through its offered fiscal year,
    then only while its end date is ahead.
  - **Legal, from the files (the formal `/legal` hearing is Part 2):** the policy in force (2026-12-02) says nothing about counting
    opens or clicks. It does promise "no third-party analytics" and "no advertising or tracking cookies" (Privacy §3 line 46,
    §4 line 60, both opened), which a bare tally with no vendor, cookie, IP or id does not break. Stage 0's `/legal` line ("no
    consent if nothing about a visitor is kept, plus one privacy-policy sentence"; plan line 1061) has **no topic file behind it**,
    and the sentence is not drafted. New versions need no fixed lead (registry: zero days, owner 2026-11-30; the 30 days sit in
    Terms §18 for reduced rights and Data Terms §6 for a new company), and the email goes only for a new use. A hop or a beacon
    adds a request at our host, so it lands in the 90-day server logs (§4) like every page request: true, but the sentence must
    not say "nothing is logged". Nothing in any policy says what a report handed to a sponsor may carry.
  - **Rulings already in the way of nothing, and one wording clash:** C1/C2/E8 stand. **The club side's word is "fiscal year"**
    (AGENCY_RULES spelling gate; coaches keep "season"), so a club-side "season report" is a word the build's spelling check
    would not forbid but the owner's own rule points away from. The Stage 0 words list says "Page opens · Clicked · Counting since".
  - **Public tournament pages ruled sponsors Overview-only** (asks all A 2026-11-27, `PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md` §7a
    lines 285-325; "any tournament page other than the Overview" is out of scope in its build prompt). Their strip counts through the
    same component, so the report can count a tournament's strip without redrawing it. Board Ready's Stage 6 drawings already
    rule that a team place shows as a line under the team's name (ask 1), against C2 and the code (About only); the code is the
    truth today.
  - **Dev fixtures (counts only):** no dev club has all four kinds. `uat-rep-club` has club 3, division 1, tournament 9, no team,
    two ended; `milton-bats` club 3, tournament 3 (nothing ended, six places with no end date), deals offered 1 and paid 4;
    `dev-club-org` club 6 with 32 deals. Club events exist on all three, none can hold a sponsor yet.
  - **What the product already knows, as a report (no counting):** where each sponsor shows and until when (live, from places);
    the deal, package, price and fiscal year (live, from deals); money paid, invoiced, refunded (live); and the delivery checklist
    "x of y delivered" (computed, never stored; the strongest fact held). Missing: since when (see above) and any visitor figure.
    **Read plainly, a facts-only report is a delivery receipt, "we did what we sold you". It does not answer "what did my name
    earn?", which needs opens and clicks.**
  - **What counting would add, and the shape recommended for the drawing to test:** a daily tally per sponsor, per surface and per
    kind (open or click), nothing else, so no visitor can be told apart. Opens from a small client-side send after the page
    loads (a server tally on every page load would count crawlers and link previews and would add a write to the busiest public
    pages; and `after()` is known to drop on Amplify, `reference_next_after_amplify.md`). Clicks from the same kind of send on the
    link, leaving the link itself direct (a redirect hop adds a way to fail and a second request; the visitor must always
    reach the sponsor). Costs to say plainly: crawlers and ad-blockers distort a small number; a club of 40 families gives a
    sponsor single-digit clicks, so the report shows plain counts with "Counting since {date}", no rates and no zero without a
    date. **"Counting since" is the scarce thing, not the report screen: a sponsor's renewal proof only exists for the time
    counting was on, so the recommendation to test is counting first, report screen after.**
  - **What "season" is, per place** (to draw, not yet ruled): a club place has none (the club's fiscal year); a division's
    and a team's is its league season's own dates; a tournament's is the tournament's dates; an event's is the event's date.
    A club that runs a house league, rep teams and tournaments at once has no single season; the one frame all of them share is
    the **fiscal year** already on the Deals tab, so the report is by fiscal year with each sponsor's own run inside it.
    A join the build would need: place → division → league season, team → its season, tournament, club event; all of it a read.
  - **What a build would need that does not exist (for `/db`):** widen both place-kind CHECKs for events (E8); a daily tally table
    (sponsor, surface, target, day, kind, n; no visitor column; the guard test that no column can hold one); an own-send route
    for both kinds and what it does to a bot or an unknown sponsor; whether the public club pages are cached (no cache setting
    found under `app/[orgSlug]` pages, but not measured); a start date on a place if one is wanted beyond `created_at`; the
    report read; the privacy sentence and a new policy version (`/legal`); no migration to drop the old column (void).
  - **Not done in Part 1, by design:** no formal `/legal`, `/strategy`, `/ux`, `/design`, `/db` or `/marketing` read yet (they read
    the drawing, Part 2/3); Milton Bats' three answers are still not in (CLUB_WEBSITE_STAGE0_PROMPT.md:31 "(not in yet)"), so
    "does the treasurer own the sponsor list" goes on the asks tab. Coaches' team sponsor money not touched.

- 2026-12-02 — **Stage 5 (Sponsors that prove themselves) Part 2 and 3: the drawing, the hearings and the five reviews**
  ([CLUB_WEBSITE_STAGE5_DRAWINGS.html](CLUB_WEBSITE_STAGE5_DRAWINGS.html); published https://claude.ai/artifact/DdBrezb7KNaB8pvXMD1mK2;
  captures copied to `club-website-stage5-shots/` beside it). 12 tabs (start, today, count or not, where a sponsor shows, the
  click, the report, the sponsor's page, the club's side, when a sponsor can't show, heard first, the build's shape, asks),
  phone first then computer at true size. Nothing built, no commit. **Corrections the reviews made, where the code or the
  record won:**
  - **A team page exists and can show the team photo** (`app/[orgSlug]/teams/[teamSlug]/page.tsx:110,143`), and the photo
    answer every family gives says photos are "never used on posters, sponsor places, share images or downloads"
    (`lib/club-photo-words.ts:41`, opened). A "Sponsored by" line on that page collides with the promise, and answers already
    given cannot be re-worded. **S14's recommendation therefore keeps a team's sponsor on About** (opened by the main session;
    `/legal` found it). The code comment in `ClubSponsors.tsx:61-63` that says there is no public team page is stale.
  - **The meaning of a count cannot change after counting starts** (`/ux`), and the strip is the last thing on the home page,
    so a count of loads reads as "people saw my logo". S2 records page opens, "seen" (scrolled into view, once per load) and
    clicks from day one; the report shows page opens and clicks until the owner rules.
  - **Opens are shared by everyone on a strip**, so the band has no page-open total and a row says its opens are shared.
  - **`/db`, from the real schema:** the packages table is `club_sponsorship_packages`; THREE place-kind checks need widening for
    events (places, packages, deals), not two; `targetsBelong` (`lib/club-sponsorships-server.ts:100-116`) never checks an event
    target, a cross-club hole until fixed; `targetExists` (`sponsor-deal-view.ts:156`) would read an event deal as gone; a deal's
    place is deleted and remade when the deal goes down and up (`club-sponsorship-deals-server.ts:610-621`), so `created_at`
    restarts and "since" is only honest with a go-live row per club (`club_sponsor_counting`) plus S7 B for moved or reopened
    places; the existing no-login limiter (`lib/no-login-token.ts`) keys on a hash of the visitor's address and must NOT be reused;
    the write is a service-role-only database function that stamps the day in Toronto time and fans one page open out to every
    sponsor showing there; the tournament strip is plan-gated, so the route applies the same gate. Sketch in the review, not applied.
  - **`/legal`:** the policy promises "no advertising or tracking cookies" and "no third-party analytics", which a first-party
    tally does not break, but it never says visits are counted. One sentence in Privacy §4 plus a retention line, a MINOR new version
    named for the promote day, no §13 notice email (an anonymous tally is not a new use; the one existing notice sentence is keyed
    to photos and events). Claims to a sponsor were tightened ("runs low, never high" was false; "not audited, provided as counted";
    "pages that named you"). The small note is described truthfully (host logs still hold an address for 90 days, error reports 30).
    A topic file was written: `docs/agents/legal/SPONSOR_VISIT_COUNTING.md`. Lawyer's eye advisable, not a gate.
  - **`/strategy`:** the report rides `module_sponsorships` (League Plus, Club, Club · Association) and the public site, no new key;
    a count is never a gate. "Never an upgrade lever" is logged per feature (League Plus versus Club), not as one club-site line.
    One entry to log as Proposed after S15; not logged yet.
  - **`/design`:** the proposed event page is the real capture with one line inserted; admin frames use chrome cropped from the
    real captures; phone figures are rows; shipped icons; the `.by` line's 13 px is off the type scale (set to 14 in Pass 2).
  - **`/marketing`:** words in §10 above.
  **Recommendation drawn and tested:** COUNT FIRST, REPORT AFTER; both options drawn (B is the facts-only report: three of four
  rows cannot say "since"). Pass 1 (counting, privacy sentence, one quiet Sponsors-tab line with clicks so far) shows nothing new
  in public; Pass 2 is the Report tab, the sponsor's one-page report (print or save, the product emails nothing), the event line
  and the empty and before-counting states. **Heads-up routed, not fixed:** the division schedule page's React structure warning
  (`ClubSponsoredBy`) goes to `/debug`. **Not done:** no build, no migration, no policy file; the new privacy version waits on the
  owner's S8 and a `/marketing` read; Milton Bats' answers still not in (S17). Records updated: this block, §7, §10, the ladder line, the
  board line and the PM brief.

- 2026-12-03 — **Stage 5 asks S1–S18 RULED, all as recommended; build prompt written.** Owner: "Stage 5 asks: all as recommended,
  go ahead and write the build prompt". Ruled as drawn, adding nothing: S2 records page opens, "seen" and clicks from day one;
  S14 a team's sponsor stays on About; S17 built as is while Milton Bats' answers are not in. **`/strategy` logged** "2026-12-03 —
  The sponsor report rides Sponsorships and the public site with no new key…" as **Decided** (the drawing said "Proposed"
  while S15 waited; the owner's ruling makes it Decided). **Build prompt:** [CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md](CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md),
  four sessions: 5A the tally, the go-live row and the counting route (migration first, nothing anyone sees); 5B the page
  sends, the privacy minor version (ask the owner the promote day before naming the file), one quiet Sponsors-tab line — **Pass 1
  ends here**; 5C the Report tab and the one-page report; 5D the event place (three place-kind CHECKs and the `targetsBelong`
  hole), the event page line, the failed-logo fallback. **Not done:** nothing built, no migration, no policy file, no commit;
  the privacy version waits on the promote day and a `/marketing` read; migration numbering starts after 590.

- 2026-12-03 — **Stage 5 Session 5A built: the tally and the counting route (nothing anyone sees).** Mig
  `591_a_sponsor_is_counted.sql` (`club_sponsor_counts`, seven columns, no visitor column; `club_sponsor_counting`; the
  SECURITY DEFINER `club_sponsor_count`, fan-out for open/seen, one sponsor for a click, Toronto day, silent 0 otherwise),
  **applied to dev 2026-12-03 at the owner's yes**; production step `pending` in `MANUAL_PROD_STEPS.json` (before 5B's promote).
  `/db` read it first: verdict apply, rolled-back dry run 48/48; kept as `tests/sql/club-sponsor-count-fixture.sql` (12/12 on dev).
  Route `app/api/public/sponsor-count` (POST, always 204, OPTIONS 405; reads only the browser type, for the robot test; no
  cookie, address or log line). Helpers `lib/club-sponsor-counting.ts` (note body and parser, once-per-load gate, robot test);
  guard `tests/unit/club-sponsor-counting-guard.test.ts` (27). **Owner ruling (Session 5A ask): no ceiling** on counts —
  without an address a ceiling cannot tell a busy day from a forged one, and the footnote says the counts are not audited.
  **Said out loud, code over plan:** the public pages carry no Sponsorships plan check (a sponsor shows wherever a place is
  live; the only plan rule is the tournament gate), so "a page the club does not have" = each page's own door
  (`resolvePublicClub` for home/About/league; club not cancelled + tournament active or completed for the strip); the
  tournament gate is asked in the app (`tournamentSponsorsShow`) and passed to the function, so the plan table keeps one
  home; a 21st club sponsor is not on the home strip and is not credited there (it is on About). **`/review` 2026-12-03**
  (four lenses, nothing Critical/High/Medium survived) applied: a body declared over 2,048 bytes is refused unread (the
  route's one other header read); the robot test no longer drops a Cubot phone (`(?<!cu)bot\b`); the function waits at
  most 2 s for a row lock and turns a lock wait or a sponsor deleted mid-note into a silent 0 (re-applied to dev, fixture
  12/12 again); the production verify now also checks the service role's execute, RLS, select-only and the unique key.
  **Carried forward:** 5B — the "seen" gate must survive React strict mode and a client navigation (a `useRef`-style gate,
  keyed by surface and target, not a closure made in an effect); 5B's privacy sentence must be scoped to what the product
  keeps, since the host's and the database provider's access logs see an address (→ `/legal`); 5C — a count row's
  `target_id` has no foreign key, so a deleted division or tournament leaves rows the report must handle as unnamed (or
  drop). Accepted as known: any site can send a note (counts are not audited), Opera Mini and agents without "Mozilla/"
  are not counted. **Not done:** no page sends (5B), no commit (owner's word).

- 2026-12-03 — **Stage 5 Session 5B built: the page sends, the privacy sentence, the quiet admin line (Pass 1 ends here).**
  Two asks ruled as recommended (§7 "Session 5B asks"): the privacy sentence FOLDED into the unserved 2026-12-02 version, and
  a signed-in admin's own visits left out by MARKING THE BROWSER. **Said out loud, code over prompt:** the prompt's "`siteEdit`
  pattern" tells a public page nothing about who is looking (it only marks rows for the editor's preview); no public club page
  reads the sign-in. **Built:** `components/public/SponsorCountSender.tsx` (a client leaf inside the three shipped sponsor
  components, which stay server-rendered; open once per page load, "seen" by an IntersectionObserver, a click on
  `a[data-sponsor]`; both gates in refs keyed by the page; sent with `credentials: 'omit'`, no referrer, `keepalive`, failure
  swallowed, no beacon); four places pass `count` (home via `ClubSiteHome`, About, a division's line on schedule and standings,
  a tournament's Overview strip unless `isPreview`); the editor's preview passes none; `components/admin/ClubStaffBrowserMark.tsx`
  (mounted by the club admin layout, writes `flhq.clubStaff.<slug>` in localStorage; the sender returns before anything in a
  marked browser). The link is unchanged except `data-sponsor`. Sponsors tab foot line: "Counting started {date}. {n} clicks
  so far[ this fiscal year]." / "No clicks yet" / "Counting starts with the next visit to your site." (`/marketing` confirmed),
  read by `lib/club-sponsor-counting-server.ts` inside the Sponsorships read (a failed read = no line, never a failed tab).
  Privacy 2026-12-02 re-frozen (new sha256): §4 "Sponsor counts" bullet and the browser-storage note, §5 and §9 sponsor
  sentences (`/legal` OK, its storage words applied; `/marketing` words: "page opens, coming into view, clicks"). Stale
  `ClubSponsoredBy` comment fixed. Guard: `tests/unit/club-sponsor-counting-pages-guard.test.ts`. **`/simplify`** applied (the
  counting read joins the tab's other reads; no beacon fallback; the fiscal-year flag on the server). **`/review`** (high-risk,
  four lenses) applied: a failed counting read no longer fails the tab; the note takes every saveable club address (one ending
  in a hyphen was never counted); "seen" gated like "open" so a router that keeps hidden pages (Activity) cannot re-send it.
  **Carried to 5C:** the click total and the report's totals as ONE database sum (today the line pages every click row of the
  year; a row can be read twice mid-read); the 5C footnote must say counts can be raised as well as lowered (anyone can send a
  note; owner ruled no ceiling); the 5A route's size cap trusts the declared length (a chunked body is read whole; the
  platform's limit bounds it). **Known, accepted:** the browser mark does not reach a club's own web address, stays after
  sign-out, and restarts after a club renames its address; a demo club's pages count like any. **Not done:** `check:layout` on
  the Sponsors tab (the club-owner fixture login is expired; refreshing it signs every session out — owner's OK); dev server
  restart before browser testing; the walk; no commit (owner's word). **Promote:** mig 591 to production BEFORE the promote,
  in the same release as the 2026-12-02 version (renamed to the promote day); confirm production has not served 2026-12-02
  first; counting begins with the first visit after it.

- 2026-12-03 — **Stage 5 Session 5C built: the Report tab and the sponsor's one page (Pass 2, first half).** Owner "go ahead"
  to the plan and to applying mig 593 on dev. **Built:** mig `593_a_sponsor_report_sums_its_counts.sql` (function only:
  `club_sponsor_count_totals(org, first, last)`, read-only SQL, SECURITY INVOKER, EXECUTE to service_role; per sponsor and
  page: opens, clicks, first/last day, `shared` by a window count per page and day — /db's rewrite of a join), **applied to dev
  2026-12-03** (rolled-back dry run 6/6, then fixture `tests/sql/club-sponsor-count-totals-fixture.sql` 6/6 and 591's 12/12),
  production step `pending` in `MANUAL_PROD_STEPS.json` (after 591, before 5C's promote). The 5B carry closed: the Sponsors-tab
  click total and the report read ONE database sum, paged (PostgREST's 1,000-row cap, /review). Rules `lib/club-sponsor-report.ts`
  (groups Counted/Not counted, S7 "Counting since" never later than the first counted day, shared flag, the dash's reasons,
  states, the Year pill's years, the sponsor page's lines and range), read `lib/club-sponsor-counting-server.ts`, routes
  `app/api/admin/sponsorships/report` and `report/[sponsorId]` (GET only, `requireSponsorships`), screens `ReportScreen`,
  `SponsorReportScreen` (record page "← Report │ business", `sponsorshipsReportSponsorId`), the Report tab between Sponsors
  and Setup (S11). The printed page is the shipped `PrintedPage` frame, split into an exported `PaperSheet` so the on-screen
  preview IS the printed frame (+ paper table styles in `PrintedPage.module.css`). Sponsors tab: a sponsor up only on tournament
  pages its plan does not show reads "Tournament pages don’t show sponsors on your plan" (shared rule `placeShowsNow` /
  `showsOnlyWhereHidden` in `lib/club-sponsorships.ts`). **Said out loud:** (1) every plan with Sponsorships shows sponsors on
  tournament pages today (League Plus and up pass the Tournament Plus gate), so that reason and the report's "Not showing
  anywhere yet" can't fire on a plan sold today — kept as a one-rule safeguard; (2) the phone shows the same letter page that
  prints, not the drawing's shorter phone preview; (3) no club logo/tagline header on the paper (the shipped frame has none);
  (4) the byline contact is Setup's contact for sponsors, else the club's public contact (the offer email's address);
  (5) counts on a since-deleted division or tournament stay on the report as "a … page since removed". **Reviews:** `/legal`
  (MUST applied: the paper's "nothing earlier was counted" names the CLUB's start day — false in a later fiscal year before;
  "Counted by the club’s website, which runs on FieldLogicHQ"; "no promise that they are complete or exact"; club-side footnote
  says what the staff browser mark does not reach and that nothing caps a count; "No website address to click"), `/marketing`
  (words; "Counting starts the next time one of your pages is opened" replaces "…next visit to your site"), `/simplify` (four
  lenses applied: one showing rule, `PaperSheet`, shared callout, `useRead` in api.ts, readSponsors reused), `/review`
  (high-risk, four lenses; applied: a remade place no longer moves "Counting since" past its first counted day, a future year
  and a finished year with nothing counted say so, "yet" only while more can come, an ended placement's page is counted to its
  last day, the rpc read paged, line keys, the dead `?year=` dropped from row links). Guards `club-sponsor-report.test.ts`,
  `club-sponsor-report-guard.test.ts`. **Close:** `/docs` (a "Sponsor report" article, the Report tab's help link, "five tabs",
  the new counting-starts words; Setup's lock line says the contact prints on each sponsor report); `/design` at 390 and 1280 on
  dev counts (50 notes through the real route): MUST fixed — the printed cells were white on white (a global `td` colour beat the
  paper's ink; `.table td` carries it), phone rows crushed the name (the figure column is a fixed 7.5rem and wraps its reason);
  SHOULD fixed — no mid-cell breaks in Shows on / Counting since, bullets on the notes, the note above the paper capped at letter
  width; "Counted on {day}" when the range is one day. Dev server restarted 2026-12-03 (200, no EACCES). **Walk:** §619 (5B and 5C, 44 boxes),
  https://claude.ai/artifact/3q8H8avg913QtW3FraRE1P. Committed `5ca3e7e25` 2026-12-03 at the owner's word. **Promote:** 591 then 593 to production before the promote that carries 5B and 5C.
- 2026-12-03 — **Walk §619 passed 44 of 44; nothing failed.** The owner's three calls, all as recommended: (1) the "Tournament pages
  don’t show sponsors on your plan" reason stays as a safeguard; (2) the phone shows the same letter page that prints (no shorter
  phone page); (3) the paper has no club logo for now (revisit with 5D's logo fallback if wanted). 5B and 5C are closed on dev; 5D is next.
- 2026-12-04 — **Stage 5 Session 5D built on dev: a sponsor on an event page, the failed-logo fallback, the 14 px line.** Migration 595
  (applied to dev at the owner's yes; production step `pending` in `MANUAL_PROD_STEPS.json`, after 591 and 593): the three place-kind
  CHECKs and `club_sponsor_counts_surface_check` take `event`; `club_sponsor_count` learns the event page (the club's, shown to everyone,
  not cancelled, not over: `ends_on` inclusive); trigger `club_sponsor_places_event_gone`. Rolled-back dev tests: `club-sponsor-event-fixture.sql`
  8/8, and 591's and 593's fixtures still pass (591's two checks that assumed an empty tally were scoped to its own two clubs, since dev
  now holds walk counts). **The tenant hole is closed first:** `targetsBelong` never checked an event target; it now asks the events
  module (org-scoped) and refuses a short count. `targetExists` reads an event through `eventExists`, so a deal on an event is not read as gone.
  Decisions taken in the build (all recorded in the walk): **an event place makes the sponsor show on About, as a division's place does**
  (the shipped rule, SQL and TypeScript kept in step); the picker lists only events shown to everyone, and an ended or cancelled one is
  listed greyed out, never offered for a new place (no server refusal, unlike a finished tournament); the line shows on a COMING event only
  (not cancelled, not ended) and is counted only there; no plan gate (the page's own Events rule is the gate). The line sits under the place
  card, above the sign-up box, as drawn. `SponsorLogo` (a small client leaf) swaps a failed logo for the sponsor's name; the line's wrapper is
  now a `div` (it held a `div` inside a `p`); `.by` is 14 px. The 5C possessive (`Open {name}’s report`) now goes through `possessive()`.
  Help: places list, "Do sponsors get counted?" and the package picker name events. /legal: no new version (the privacy sentence says "a
  club's page that shows a sponsor"; an event page shows no photo). Guards updated: counting pages (five places send), stage 4d (event view
  imports the sponsor parts; `sponsorsByTarget`; the logo through `SponsorLogo`). **Close-out 2026-12-04:** `/design` at 390 and 1280 (measured, plus the layout check on the touched screens): the event page, the wrapped line, a sponsor with no logo, a failed logo and a cancelled event are clean; one SHOULD fixed, an ended or cancelled event a sponsor already holds now reads ", ended" or ", cancelled" in the picker and every place caption (a finished tournament says ", finished"). `/simplify`: `eventExists` (an unscoped read of another club's events) replaced by the org-scoped `readEventNames` and `targetExists` now takes the club; `SponsorLogo` one prop; `eventDates` reuses `tournamentDates`; "coming" is `publicEventState`'s one rule; the override margin no longer depends on stylesheet order. `/review` (high-risk, four lenses): no Critical, High or Medium; fixed, a sponsor holding one event twice (a typed place and a deal's) showed twice; dictionary's package `place_kind` now lists `event`. **Recorded, not fixed:** (a) an event place with no last day keeps the sponsor on About after the event ends (the owner's call 5; a division's place does the same); (b) a place on an event later switched to Club staff reads "An event" in lists (rare; the page and count already drop it); (c) `readPlaceNames` (names-only reads: the Report's captions, a tournament's section) cannot tell an ended event from a coming one, so says ", cancelled" only; (d) a deal on a deleted event keeps its row and `syncDealPlace` can recreate a place on a dead target (shared with every kind); (e) `readPlaceTargets` pages every event the club has had on each admin read (a narrow reader is the cheaper form); (f) the club's own sponsor window shows the browser's broken-picture frame for a failed logo, deliberately, so the club can see it; (g) `offer-again`'s event and tournament blocks are near twins and could fold into one. **Walk:** §622 (40 boxes), https://claude.ai/artifact/BM1PTm81EnzCoUdfCgAMP3.
- 2026-12-04 — **Walk §622 PASSED 40 of 40; Stage 5 closed on dev.** Owner's five calls: 1 to 4 kept as recommended (an event place also shows the sponsor on About; the picker offers only coming events and the server does not refuse a hand-made request for an ended one; the line is on a coming event only and counted only there; the line sits above the sign-up box). **Call 5 applied after the walk:** picking an event (the Sponsors window's "Shows on", Offer a deal, Change this deal) fills in the event's own last day, so the sponsor leaves About by itself; a day the club typed, or a package's own last day, is never overwritten; the club can still clear it (`endsOnAfterPick` in `places.ts`, unit test in `club-sponsor-event-place.test.ts`). The recorded item (a) above is closed for new picks; a place made before this change keeps its empty day. **`/simplify` over the whole Stage 5 sponsors diff and `/review` of the new change (2026-12-04):** applied, the Deals screen's callout reuses `SponsorshipsCallout`, the fill-in helper takes event ids (no key strings at the callers), and a guard pins that 595's function keeps 591's "through its last day" rule (4 predicates). **Recorded, not built (screens already walked):** (1) one place-kind table for the pickers, `findTarget`, Offer again and the deal windows (`event` is one more arm in about six ternaries); (2) a narrow events read for the picker instead of paging every event with 27 columns (also item (e) above); `deals/[dealId]` PATCH could use `readPlaceNames` for its one target; (3) the one-sponsor report reads the whole club's report then keeps one sponsor; (4) `sponsorsByTarget` is two reads where the tournament read is one embedded read; (5) `readCountingLine` pages every total to keep one sum (a sum-only RPC); (6) each logo is its own client island (one per-area error listener would do); (7) `eventSponsorsFor` leaves the "coming only" rule to its one caller; (8) four copies of the year-day formatter, a `countOrDash` in the report screens, the counting file's own UUID and slug patterns. **Found, not from this change:** `npm run verify:changed` fails `table-recipe-guard` because 5C's printed sponsor page (`PrintedPage.module.css` `.table` 13 px, `th` 11 px) mints sizes outside the type ladder; it needs a table-exception register row or the ladder sizes (a design call, owed). **Still to do:** promote order 587, 588, 591, 593, 595.
- 2026-12-04 — **Stage 6 (Scores that land faster), Part 1 walk and census — from code; nothing built, nothing drawn.** Prompt: `CLUB_WEBSITE_STAGE6_DRAWING_PROMPT.md`. Helpers read; the cited lines below were opened by the main session for the load-bearing claims (marked ✔).
  **MEASURED the same day on dev (added after the first pass; a helper ran it, the main session read the captures and checked the numbers against the code):** fixture `live-demo` re-seeded (dev only), 390 x 844, scale 1, probes in `.probe/stage6-*.mjs`. **Latency, coach's Save to a second browser on the schedule page (8 trials, spread across the poll cycle): 4.3 s fastest, median 10.2 s, 25.0 s slowest**; it is the rest of the poll cycle (about 30.6 s minus where in the cycle the save landed) plus the poll's own answer (median ~0.5 s in the browser, 0.32 s from the command line, a 10 KB answer). A score taken back (revert) shown 0.5 s after a poll took 29.6 to 30.2 s to show, all 8 times. **Poll cadence: one open tab asks every 30.6 s (about 2 a minute), first ask 30.6 s after load.** **Hidden tab: no requests at all while hidden; on return one request 3 ms later and the score showed 0.5 s after that (a catch-up works).** **The save itself: a completing admin save 0.88 to 1.0 s (n=6) and 0.94 to 1.95 s (n=8, median 1.19 s); a revert 0.52 to 0.64 s.** So on dev the save is about 1 s against a 4 to 25 s wait: the poll dominates, the save does not (the platform-wide games read inside the save is a risk of silent failure, not a dev-speed problem). **No Cache-Control and no ETag on the poll answer (confirmed).** Surprises: (1) two identical schedule-preview requests fire within 1 ms of each other at every page load. Probably dev's strict-mode double run (Next's default; `reactStrictMode` is not set in `next.config.ts`), NOT verified on a production build; (2) a revert of a completed semifinal does NOT take the winner back out of the next round (the final kept its teams), so "a game that goes back to not started" must be drawn from the public side as a score disappearing while the bracket keeps its teams; (3) after a hidden tab returns, the next regular ask came 20.9 s later, not 30 (catch-up does not restart the timer; inferred from timings only). **Not measured:** a held (submitted, not finalised) save (needs the org's finalisation switch on, a settings change not made here), a cold compile, the coach's own screen updating after saving, the club home (the dev test club's site is switched off). Captures (`scratchpad/stage6/`): 01 schedule (Playoffs view, a final 13-2 and 9-6), 01b the moment SF2 landed 10-6 (a blue ring, digit mid-roll), 01c 2.5 s later, 02 standings, 03 a game's own page. **What the standings capture shows: the table scrolls sideways inside its card with the Team column pinned at the left and the points column cut off at the right edge at 390 px. A row that changes rank here is a row in a table that is already wider than the screen: the slide question is real, not hypothetical.** The "Final · Halton Hawks 7-3 Bears" strip above the standings is the ticker (already in the census; plain text scores, fades between games). The crowd size for the cost table is still an assumption; the platform-counts query is at the end.
  **1. Scoreboard of today.** Two shared reads. **R-T** `GET /api/public/tournament-data` is `force-dynamic` with NO Cache-Control, so every check is a full uncached read of about 8 to 13 queries ✔ (`app/api/public/tournament-data/route.ts:8,46`). **R-C** `GET /api/public/club-games/{club}` is held at the edge `s-maxage=20` ✔ (`route.ts:24`), but staging's CloudFront was seen passing `no-store` through and §9 says whether the edge honours `s-maxage` was never verified, so the 20 seconds is an upper bound that may not apply. Every poll is 30 s, pauses on a hidden tab and catches up when it returns (`usePublicTournamentLive.ts:36,53,62-66` ✔; `useClubGamesCheck.ts` on `useVisiblePoll` ✔). Reduced motion is one global rule collapsing every animation to ~0 (`app/globals.css:2634-2642`); only the ticker has its own check.
  | Surface | Reads / refresh | Moves today | Does not move |
  |---|---|---|---|
  | Club home games part | R-C, 30 s inside the day's window, redraws in place | score roll (`RollingNumber`, 380 ms) | Live to Final to Coming: row remounts in another band, no roll; no wash |
  | Tournament schedule | R-T schedule-preview, 30 s while the event is active | row ring `scoreFlip` 1.6 s, score roll | Live to Final swap (different component, remounts); the Live/Final word changes only on a poll |
  | Tournament standings | R-T standings-preview, 30 s; `router.refresh` only when the shell changes | a ▲/▼ glyph for 2.4 s | no rank slide, no number roll; rows just reorder |
  | Bracket (`/playoffs`) | R-T playoffs, 30 s | score roll | slot filling, team names, "next game", champion banner |
  | Game's own page | server render + 30 s check, then a full re-render when the game changed (second read) | score roll | status pill, "Final" |
  | Public team page | its own read `/api/public/team-profile`, 30 s, **polls even outside the event's dates** | score roll | no wash |
  | My Team dock (installed app only) | R-T schedule-preview, 30 s | score roll, entry, live dot | Next to Live flip |
  | Desktop My Team rail card (app only) | one read on load, **never refreshes** | nothing | everything; stale after load |
  | Ticker (some pages only) | R-T schedule-preview, 30 s | 800 ms text fade, "New" tag; honours reduced motion itself | scores are plain text |
  | House league schedule / standings / season | R-C via `LeagueScoresRefresher`, 30 s inside the season's window; server re-render only when its games changed | scores roll after the re-render | standings reorder: nothing |
  | **Champions page, Tournament Overview, league team page, rep team page on the club site** | **no refresh at all** | nothing | everything |
  Every moving score uses ONE primitive, `RollingNumber` (users: `PublicGameRow`, `MyTeamDock`, `CoachLiveSchedule`, and through `ScheduleMatchup` every other public score surface). Separate from it: the schedule's row ring, the standings glyph and the ticker fade. **The plan's house-league "no refresh" is stale: it landed** (guard `club-website-stage1-pass2-guard.test.ts:40-58`). **The champs page was ruled a score surface for the refresh and the motion (tab 9), but today it has no refresh: that is a build gap, not a done thing.**
  **2. Latency (from code).** Nothing caches a tournament read, so a saved score is readable by the next request the instant the write lands. The wait is the poll: a visitor sees it on average half an interval later (15 s now, worst 30 s) plus about a second to fetch. A hidden tab shows nothing until it is visible again, then catches up at once. The first tick lands one interval after load, not on load. **Club home and house league: worst case 20 s edge hold + 30 s poll** if the edge honours the hold. Two things sit ahead of the poll: a tournament that is not marked active (or outside its dates) is never polled at all, and the house league check window (below).
  **Save time (the coach's own screen):** an admin save is 8 to 12 sequential round trips (auth, load game, tournament, lock, notice read, finalisation, UPDATE, advancement) ✔. Winner advancement runs INSIDE the save: the public sees the new score once the UPDATE lands, and the bracket slots a few round trips later. **Defect found, routed not fixed:** when a game completes, the save reads **every game on the platform** (`getGames(undefined, ...)` selects all rows, no tournament filter ✔ `lib/db.ts:1036-1038`, `:914-918`) just to `.find()` the one game. If the hosted row limit (default 1,000) applies, a busy platform's game can be missing from that result and bracket advancement is silently skipped. Unverified on prod (no row count or setting read). To `/db` and `/plan`. Not a Stage 6 build item, but it is the thing that makes "the bracket draws itself" late or wrong.
  **3. What faster checking costs (per tab, per hour, one schedule-preview read about 9 queries).** 30 s: 120 checks, ~1,080 queries. 15 s: 240, ~2,160. 10 s: 360, ~3,240. For an assumed 100 tabs open at once: ~30, ~60, ~90 queries a second. **The merge matters much less than the plan assumed.** The duplicate schedule read exists only where the installed app's dock sits beside another schedule-preview reader: schedule page 2 (page + dock), game page 2, standings/teams/playoffs/champions pages 3 in the app (own section + ticker + dock, two identical). A browser visitor has no dock: schedule page 1, standings 2 DIFFERENT sections. So merging saves nothing for a browser and 1 of 2 or 3 reads in the app. It is a fair clean-up; it is not the first piece. **The first piece is making each check cheaper**: today a check runs three serial lookups (organization, tournaments, contact email) before the five parallel reads, and the games check's cheap shape (one read, 20 s hold) has no tournament twin. A "changed since" marker (one tiny read; fetch the full page only when it moved) would cut a check from ~9 queries to 1. Whether `games` carries a change time is for `/db`.
  **4. The instant options.** (a) **Realtime over the open read** (`postgres_changes` on `games`): `games` is already in the realtime publication (mig 130) and 27 of 30 columns are readable by anyone with the public key (mig 310; confirmed, dev and prod snapshots agree); `games_anon_read USING (true)`. A subscriber sees every tournament's games, **including unpublished divisions and draft schedules, and scores still awaiting approval (`status = 'submitted'`)**, live. The ordinary public read filters those (`onlyPublishedGames`); the open grant does not. That REST exposure exists today for anyone who has the key; a channel adds a live feed of it. Withheld columns (scorer email/user, notes) are said not to ride the payload, **asserted in the repo, not demonstrated**. Recommend NO. (b) **A "check now" nudge carrying no score**: a broadcast message on a per-tournament channel, after the save, that only says "something changed", and the page still reads through the ordinary read. A visitor learns nothing they cannot read today. It adds a standing connection per open tab (Supabase caps these by plan; the number is for `/db` to read from the account) and a new failure path that must fall back to ordinary checking. The save would have to send it inside the request (Amplify has no after()/waitUntil bridge: `lib/no-tell-floor.ts:6`). No new supplier (Supabase is already named). A real option, second pass at most. (c) **A hosted push service**: a new supplier that sees every visitor; Privacy and the subprocessor list must name it first. Recommend NO. No public page uses a browser database connection today, and Stage 1's guard forbids it on the club home; staff pages (scorekeeper, admin live log, chat, unread badges) do.
  **5. Where "feels fast" breaks.** (i) The poll gate: a tournament not set to active is never polled. (ii) The house league window: the check closes at the last game's scheduled end + 30 minutes (`lib/club-game-live.ts:22-30,85-94` ✔; the club home feeds a tournament's last game start + 90 + 30 with no per-game length, `lib/club-games-read.ts:245-251`). House league scores arrive after the game, usually after that close, and a page then keeps its last frame until reload. A tournament's long final is not hit (those pages poll all event days). (iii) The admin side: the admin Results, board and check-in screens poll at 30 s (`useVisiblePoll`), so a second director's board can lag up to 30 s; the saver's own screen and a same-browser "See it live" strip are fed by an in-browser event (`flhq:score-published`), which does not reach other devices. NOT yet checked: whether the coach's own screen updates from the save's answer. That belongs to the measurement owed above.
  **6. Motion inventory (what a visitor would notice, what moves today).** Score: rolls (everywhere except the dock's rail card, champs, overview, league team and rep pages). Status Live to Final: never animates (the live card and the row are different components). Standings rank: nothing (a glyph on tournament standings only; league standings nothing). Bracket slot: nothing. "Next game" line: nothing. The standings table scrolls sideways at 390 px with its Team column pinned (see the capture), so a rank slide there needs its own answer in the drawing.
  **7. What a build needs that does not exist.** One shared check hook for tournament pages (the page, dock, ticker and team page each own a timer; the team page polls outside the event dates; two clock timers are not paused when hidden). A changed-since marker. A guard on the tournament hook's interval (none exists; only the club check, team page and game refresher are pinned). A visibility rule already exists and can be reused. A test that every score surface reads through the one check. Windows: the club check's close widened, or no close while a game is unfinished.
  **Platform counts (owed, counts only):** `select date_trunc('hour', bucket_start) h, sum(call_count) from request_metrics_rollup where env='production' and route='/api/public/tournament-data' and bucket_start >= '<event day start>' and bucket_start < '<event day end>' group by 1 order by 1;` (use `/api/public/club-games/[orgSlug]` for the club home). Platform-wide, approximate (an in-memory counter flushed on later requests), no per-tournament split, and a tab left open is ~2 calls a minute. There is no page-view table.
  **Where the plan was wrong (code wins):** (a) "three polls per tick" is the installed-app worst case, not every visitor; (b) "house league pages do not refresh" is stale; (c) §5 idea 9's "`/db` follow-up comes FIRST" is overturned by Stage 0, as §6 already says; (d) the champs page has no refresh to speed up.
  **Reviews heard 2026-12-04 (Part 2), and what they corrected in Part 1 above.**
  **`/strategy`: NO gate.** Same speed for every plan. The pricing facts list "the public site with live scores" under free and the log (2026-10-12) calls live scores the free plan's shop window; "being informed is not gated at all" (2026-07-27); a slower free page would read as holding information back (2026-10-11); a gate would add a plan lookup to the cheapest path. Fan alerts stay Tournament Plus (2026-07-14), untouched. No ruling on score speed exists. What would change it: measured crowds near a database ceiling, and even then a narrower fast check before a paid tier. Follow-through even with no gate: three help lines say "30 seconds" (house league help, the tournament director's Results and Check-in help) and change with pass 1 (`/docs`).
  **`/db` (tested on dev with the anon key; production counts only):** (1) **The open read is narrower than the §9 note feared.** 27 of 30 `games` columns are readable by anyone holding the public key (dev 757 games across 49 tournaments, including 139 in unpublished divisions and all 5 `submitted`); but the same key has NO grants on `divisions`, `teams` or `tournaments`, so a stranger gets bare ids, scores, times and places, cannot tell which are held back and cannot name a team. Production holds 53 games, all in completed tournaments, none in unpublished divisions. **This corrects my Part 1 line "a subscriber sees every tournament's games including unpublished divisions and draft schedules": true of the rows, but bare, unnamed ids.** (2) **A realtime feed adds no new columns:** tested, `new` and `old` carry the 27 granted columns and none of the three withheld (notes, submitter id and email), so the repo's claim is demonstrated. An UNFILTERED anon subscription also works (a stranger can watch the whole platform's feed; the same exposure as direct reads today). Because the feed carries ids only, a page cannot draw itself from it (names and the published gate need the ordinary read): it can only be a nudge. (3) **Nudge, two builds:** (a) the existing `postgres_changes` feed for the tournament with the payload ignored: nothing to build in the database, cannot be forged, already works for anon; (b) a private Broadcast channel the server posts to: needs a migration (an anon read policy on `realtime.messages`, no insert policy), UNTESTED, and a public channel (tested) lets any visitor send fake nudges. Either way every open tab re-reads at once: add a random 0 to 2 s delay and a few seconds of shared caching (the edge's honouring of the hold still unproved). Realtime limits from the Management API: production 10,000 concurrent, 2,500 events/s; dev 200 concurrent, 100 events/s. A hidden tab keeps its socket but its heartbeat can lapse; drop the connection when hidden over a minute and do one catch-up read on return; the 30 s poll stays as the fallback. (4) **The cheap "changed since" check: `games` has no `updated_at` and no trigger (nor do teams, divisions, tournaments);** only `score_submitted_at` exists (indexed, null on 58 of 467 scored dev games and 0 of 53 on prod). A max of it misses reschedules, bracket advancement, cancels, deletes. The honest signal is a fingerprint of the games' visible columns plus the divisions' publish state, team status and news: **three or four tiny reads, not one** (my Part 1 "~1 query" was too optimistic), no migration; one RPC returning count plus md5 would need a migration later. The expensive part today is the round trips (8 to 13), not the rows (about 0.3 ms in the database). The organization, its whole tournament list (every year) and the contact chain (1 to 3 calls ending in an Auth admin read) run serially before the parallel reads, and nothing is cached: the best candidates for a short in-process cache. (5) **The platform-wide `getGames` risk is confirmed, and not live on production:** PostgREST max rows is 1,000 on dev and prod (tested: an unbounded service-key read of a 186,506-row table returned exactly 1,000); `lib/db.ts:1038` is the only `getGames(undefined, ...)`; it orders oldest first, so past 1,000 games the NEWEST drop out and `.find()` returns nothing, silently skipping bracket advancement. Production 53 games (5%), dev 757 (76%). Fix before the platform grows into it: fetch the one game by id. To `/plan`. (6) **Dictionary lines, corrected text given by `/db` (plan line numbers had drifted; the dictionary is not edited here):** the `games` "Who reads it" bullet (now ~:1358) names the deleted `LogicSyncBracket`: replace with "the scorekeeper board (realtime UPDATE by `tournament_id`) and the admin live rail (UPDATE on `games`); the public pages do NOT use realtime, they poll `/api/public/tournament-data` every 30 s through the published-division gate; realtime delivers only the 27 granted columns (tested 2026-12-04); anyone holding the public key can read and subscribe to every tournament's games as bare ids, scores and times"; the rep-scores "mig 158 DEV-ONLY / PROD-PENDING" note (now ~:4075) is on prod (prod has `team_score`/`opponent_score` and no `home_score`/`away_score`, 2026-12-04): drop the pending wording and the two old anchors; the house league "postponed called dead" line is NOT stale (the current text at ~:9223 and ~:9851 is right); and three `chat_reminder_*` lines (~:1117, 1120, 1124, mig 206) also say prod-pending though they are on prod (migs 320 and 327 at ~:1361 and ~:1365 not checked). **One no-op write was made on dev** (`update games set notes = notes` on one game) so the realtime test had an event to catch; nothing changed.
  **`/design` on the drawing (2026-12-04): 26 findings, 2 MUST + the SHOULDs applied, republished as one page.** Applied: the product frames use the shipped tokens and type (score is 20 px Barlow Condensed, names 16 px/500, ground #F6F5F2, dim ink #6F675B), a game not yet played shows its time at the right with no pill, the live card has its 3 px green edge, the standings arrow moved into the cell's top-right corner (today it sits before the name and the table grew 16 px in measurement) and the wash derives from the club's accent, reduced motion removes the pill's colour ease and the slot's fade, the standings Play remounts, frames are true size at 390 with the page gutter, 44 px tap targets, the sticky bar is tabs only, plain-language wording. **Over-claim removed:** "the pill settles in place" is not free: in the shipped code a live game is a standalone card and a final is a row in the day's list, so the Final settle needs one piece kept mounted through the change (named in the build tab). **Not done:** `memory/design_decisions.md` (1.5 MB) was not searched for earlier club-site motion rulings; the build prompt's `/design` pass should do that.
  **What these change in the asks:** the instant options collapse to "faster checking now" and "a nudge later" (the feed cannot carry scores); the cheaper check is real but 3 to 4 reads; the cost estimate for 15 s with the cheaper check is about 1,100 reads per tab-hour, about today's load at twice the speed (assumes about 15 score changes an hour across a tournament); the save's whole-platform read is a fix before the platform passes 1,000 games, not an emergency.
- 2026-12-05 — **Stage 6 Session 6A built on dev: a score save reads the one game it wrote, not every game on the platform
  (S11; nothing anyone sees).** `updateGame` now reads the saved game through a new `getGameById` (an `id` filter, the
  same client and options, the same mapping, now shared as `mapGameRow`); the write, the advance and the seed refill are
  unchanged. **Corrects the build prompt:** the whole-platform read ran on EVERY save that carries both scores (a live
  score, a score held for approval, a taken-back score), not only a completed or forfeit save; it advanced only on a
  final, so the cost was wider than the risk. **Census:** that was the only `getGames` call with no tournament in the
  repo; the advancer's own re-read of a moved game (`advancePlayoffs`, the `moved` read) is tournament-scoped and was
  left as it is. **Test** `tests/unit/club-website-stage6a-save-reads-one-game.test.ts` (4): it loads the real
  `lib/db.ts` against a fake database that caps an unfiltered read at 1,000 rows, oldest first, with the scored
  semifinal at row 1,199; the winner reaches the Final, the read is by id, no unfiltered games read, a live score reads
  one game and writes nothing else. **Measured on dev** (`.probe/stage6a-save.mjs`, a copy of `stage6-save.mjs` that
  looks the semifinal ids up; the old fixed ids were gone because the `live-demo` tournament had been removed, re-seeded
  twice): a completing save 0.93 to 1.34 s over seven tries (baseline 0.9 to 1.9 s), and the Final's side filled by the
  winner on all seven. **Dictionary (the `/db` text from the reviews entry above):** the `games` "Who reads it" bullet,
  the rep scores mig 158 note (its two old-name anchors removed; prod has only `team_score`/`opponent_score`, checked in
  the prod snapshot) and the three `chat_reminder_*` lines (mig 206 on prod, in the snapshot); the house league
  "postponed" line untouched. `check:dictionary` passes; no snapshot refresh (no schema fact changed). **Checks:** the
  unit suite 21,706 pass, 4 fail, all in other sessions' uncommitted files (the game window's doors, a Milton seed
  script twice, the printed page's table sizes); my two files lint with no errors; the later chain's failures are other
  sessions' too; `tsc --noEmit` clean (it needed an 8 GB heap: the default ran out of memory).
- 2026-12-05 — **Stage 6 Session 6B committed 43c4937fa: a cheaper check (S3 first half; nothing anyone sees).** **The mechanism
  changed from the build prompt's, with the owner's yes** ("go ahead", 2026-12-05, after the push-back and `/db`'s sign-off):
  no separate quick-check section and no second fetch. **The summary is the public answer itself:** the route
  (`app/api/public/tournament-data/route.ts`) hashes the exact JSON a stranger receives (sha1, a strong `ETag`), answers
  `304` with no body when `If-None-Match` matches, and sends `Cache-Control: no-store` on every answer, refusals included.
  Because the hash is of the public bytes, a held-back division, team, opponent or notice cannot move it (proven, below),
  and every visible change does; a narrow fingerprint would still have read games, teams and divisions (saving at most the
  venues read) and every column it skipped would have been a stale page. No new section, no new query parameter, the
  whitelist unchanged. **The tab** (`lib/public-tournament-client.ts`, the one function every reader goes through, its
  signature unchanged) holds the last answer per address, sends its tag, and on a 304 hands back the SAME object, so every
  caller gets exactly what an unchanged 30 s check always gave it; readers asking at once share one request, never one
  older than 15 s (a stalled request must not freeze the next check — found at `/review`). **The 5-second memory**
  (`PUBLIC_CHECK_REMEMBER_MS`, private to `lib/public-tournament-data.ts`, per server instance, ONLY for the HTTP check via
  `{ remembered: true }`; pages the server builds read fresh so an organizer sees a saved setting at once): the club by
  slug (a missing club never kept), its public tournament list (read strictly: a failed read rejects, is never kept, and the
  check answers 500 rather than a 404), the public contact. Timed from the read's start; a running read is shared. Games,
  teams, divisions' publish state, venues and news are read fresh every check. ⚠ The list carries the WHOLE tournament
  row, so a Schedule page switched off, coach names hidden, or the invite-only flag also take up to 5 s + one check (within
  the ruling; said to the owner). **Contact fails closed** (owner yes, same answer; new `lib/public-contact-email.ts`, used
  by the feed AND the public frame's footer, `lib/public-frame-server.ts`): found at `/db` — the old public lookup turned a
  failed read into the club's address even when the organizer had hidden the contact. Now the chain is read strictly; on a
  throw it is read once more plainly, and if the show/hide switch comes back the allowed fallbacks apply as before (a
  contact member whose login is gone still shows the typed or club address — found at `/review`), otherwise no contact.
  **Pushed back, not built:** the first summary from the server render (only Playoffs and the game page render server data;
  one full answer per page open is not worth threading a tag through them). **Reads per check** (unit test, fake database
  counting calls; the contact is 1 to 3 round trips): schedule 8 cold → 5 warm, standings and playoffs 7 → 4, teams 6 → 3,
  all warm reads in parallel; the cold serial start (3 to 6 round trips) goes only when a tournament gets more than one
  check per 5 s on a server, so a lone visitor saves bytes and phone work, a crowd saves reads. A truly tiny check needs a
  "last changed" mark on games (a migration; not proposed). **Tests:** `tests/unit/club-website-stage6b-check.test.ts`
  (99): through the REAL route and feed, eight held-back changes × four sections leave the tag still, and every `/db` blind
  spot moves it (a correction, reschedule, cancel, delete, a bracket slot filled, publish, unpublish, a team renamed or
  withdrawn, news, a venue or field renamed, the event renamed); 304 / weak tag / tag list / stale tag / `*`; refusals
  never held and never 304; the memory's limit, its expiry, fresh reads for server pages, draft gone within 5 s, publish
  state never remembered, failures never kept; the contact's three failure cases; the tab's held answer, a failure keeping
  it, a stripped tag, a stalled request, shared requests; the live hook hands EVERY answer to its page; no reader changes
  the shared answer in place. `public-feed-privacy.test.ts` updated (the fake contact chain; the route passes the memory
  flag). **Found and fixed at `/simplify`:** my first build skipped an unchanged answer in the live hook, which would have
  frozen the schedule, standings, playoffs and teams pages' clocks (upcoming → live, the up-next marker) until a score
  changed; reverted, and guarded. **Measured on dev** (`.probe/stage6-latency.mjs`, `stage6-hidden.mjs`, new
  `stage6b-quiet.mjs`; the three old probes now look the semifinal ids up through `liveDemoIds()` in `stage6-lib.mjs`):
  a fingerprint is steady for unchanged data on all four sections, and a repeat check is 304 with 0 bytes against about
  10 KB; two quiet tabs over 125 s: after the page loads (3 full answers, 5 before requests were shared) every check was a
  304; a hidden tab makes no requests and its catch-up showed the score in 1.7 s; latency (eight tries on the final code, the interval still 30 s): every score showed 0.3 to 0.7 s after the first check following its save — send to seen 4.5 s fastest, 17.6 s median, 27.3 s slowest, set only by where in the 30 s cycle each save fell (baseline 4.3 / 10.2 / 25.0; the median moved with the random save times, not the check). Not slower. **Not proven:**
  whether Amplify/CloudFront passes `If-None-Match` through — if it strips it, every check is a full answer, exactly as
  before (6C's walk, on staging). **Reviews:** `/db` signed off with conditions before code and confirmed the final shape;
  `/simplify` (4 lenses) and `/review` (high-risk, 4 lenses) as above; also noted, not changed: expired memory entries are
  replaced rather than swept (bounded by real clubs), the in-place-change guard is a pattern sweep, a derived "play left
  after the crown" flag rides the 5 s list but never reaches the public answer. **Follow-up for `/plan`:** the COACH
  audience's contact lookup (`resolveTournamentContactEmail(…, 'coach')`, `lib/db.ts`, nine callers, Reply-To and the
  coach portal) still turns a failed read into the owner's address while the organizer has coach contact switched off —
  the same bug; not changed here (another session is editing `lib/db.ts`). **Checks:** 6B and privacy tests 160 pass; the
  public and club-website suites 1,425 pass; the full unit suite 21,801 pass, 10 fail, all in other sessions' files; my
  files lint clean; `tsc --noEmit` clean; the `verify:changed` chain's red checks (lint in another session's account page,
  type ladders, schema parity, manual prod steps, index coverage, CSS selectors, dot joins) name none of my files.
- 2026-12-05 — **Stage 6 Session 6C built on dev, committed 2e03047ef: one shared check, 15 seconds, the refreshes, the wider close (S1–S4, S7,
  S10; Pass 1 ends here, walk §629 owed).** **One home for the numbers:** `lib/public-score-check.ts` (`LIVE_MS` 15 s,
  `IDLE_MS` 60 s, `BEFORE_EVENT_MS` 2 min for the coaches portal before the event, `FOLLOWING_IDLE_MS` 5 min for the
  installed app's Scores and Following tabs); `GAME_DAY_POLL_MS` and every caller's `intervalMs`/`pollIntervalMs` are
  gone; `tests/unit/club-website-stage6c-check.test.ts` pins the numbers and fails a surface that keeps its own.
  **⚠ Four corrections to this plan and the build prompt, said to the owner:** (1) **"Between games" is per game**: the
  ruling reads "15 s while a game is live, 60 s on an event day between games", and the prompt's one window per day
  checked every 15 s through a three-hour semifinal-to-final gap (found measuring); tournament pages are fast from 30
  minutes before ANY game to the end of its own window, and S7 holds a game still owed its result fast to two hours past
  ITS end; the club home and house league keep one window per day (they have no slow pace, only on or off, Stage 1 G6),
  widened to two hours past the day's last scheduled end while a game owes its result (the ruling's words); (2) **the
  census missed three surfaces** with their own timers: the installed app's Scores and Following tabs and the coaches
  portal's live schedule; the owner chose "all three join" (15 s live; 5 min and 2 min idle kept); (3) the desktop My Team
  card renders only in the installed app (`PublicAppOnly`), not a desktop browser; (4) the team page reads
  `/api/public/team-profile`, not the tournament feed, so it cannot share the request — it shares the CHECK and re-reads its
  profile only when its own games, its division's games and teams, the divisions or the event's settings change.
  **Built:** the shared check (`usePublicTournamentLive`: one timer per tab per org/tournament/section; every answer to
  every part; hidden = no timer, return = one catch-up; the next check set before the request and again from the answer;
  stops for good once the event is over or unpublished; a late, older answer is dropped; one part failing never starves
  the others); the dock, results strip, game page, team page (now only during the event; it read all year), rail card and
  coaches' live schedule on it; display clocks (dock, strip, countdown, the coaches' minute clock) pause while hidden
  (`useVisibleClock`); S10 refreshes on the Overview and the Champions recap (`TournamentScoresRefresher` /
  `useRefreshOnChange`, mounted only while the event is on and the Schedule page is on; the server signs its own read in
  the check's exact shape, `serverScoresSignature`, so an open page is never re-read for nothing; the recap only on a
  playoff game) and the rail card; S7 in `lib/club-games-read.ts` (each tournament game's own length now, not the booking
  length) and the house league windows; the club home's edge hold `s-maxage` 20 → 5 after staging proved the edge honours
  it (same `Date`, rising `Age` on repeat requests); the admin board, Results and Check-in at 15 s (`useVisiblePoll`);
  `isTournamentInProgress` moved to `lib/tournament-phase.ts` (server-safe; `lib/follow.ts` re-exports it); four help
  lines say 15 seconds (house league, the club public site, tournament Check-in and Results, with their search words).
  **Measured on dev** (`.probe/stage6-latency.mjs`, 10 tries, a game live; the first semifinal moved to start 20 minutes
  earlier for the run, then put back): send to seen **1.1 s fastest, 7.8 s median, 11.9 s slowest**; the ten reverts,
  each saved 0.4 s after a check (the worst moment), 15.3 to 15.5 s — against the baseline 4.3 / 10.2 / 25.0 s at a 30.6 s
  check. **One request per 15.4 s** live (24 in 5.9 min), **per 60.5 s** between games (`.probe/stage6c-cadence.mjs`), **none
  while hidden** and the score shown 0.4 s after return (`stage6-hidden.mjs`); repeat checks answer 304. **Database reads
  for one open Schedule tab** (worked from the 6B per-check count, not counted live: a lone tab at 15 s never hits the
  5-second memory, 8 reads per check): about 16 a minute at the old 30 s, about **31 a minute** while a game is live, about
  **8** between games, **0** hidden. Staging: the 6B tag (`If-None-Match`) is not on staging yet (6B unpushed), so "a quiet
  tab's checks come back 304 on the real hosting" stays a walk step (G1). **Reviews:** `/simplify` (4 lenses; applied:
  one refresh hook for the game page, Overview and Champions; per-game window built from the one window rule; spans passed
  straight, no ISO round trip; the server signature in the check's shape — it re-rendered twice per change before; the
  recap scoped to playoff games; the team page scoped to its own games; the rail card no re-render on an unchanged answer;
  a check that stops after the event); `/review` high-risk (4 lenses; applied: the Scores and Following tabs really ran
  every 30 s — timed from the answer, every other tick read "too soon"; a late older answer dropped; one failing part
  isolated; the team page's "change arrived mid-read" re-read and a 15 s give-up; the event's own finalization rule;
  privacy lens clean). **Left as notes:** a final running past midnight on the last day stops refreshing at midnight (as
  before); a desktop card opened the day before the event starts refreshing only after a reload; the director's screens
  check every 15 s even weeks before the event; the club home's 5 s hold means more edge-to-origin reads — watch after
  release; `layout.tsx`'s inline in-progress copy could now import the shared one. **Checks:** typecheck and lint clean;
  1,111 related tests pass; the full suite's 9 failures are all other sessions' files (sponsorship picker, fee records, a
  seed script, a printed-page style, team-move coverage); spelling clean; `check:layout` not run (nothing visible).
  `/legal`: not applicable (no new service, nothing stored about a visitor, no new words). No migration.

- 2026-12-06 — **Stage 6 Session 6D built on dev: the quiet motion (S5, S6, S8; Pass 2; walk §631 owed).** **Said to the owner before
  building:** (1) the changed-game ring existed on the tournament Schedule ONLY (the prompt's "every surface that rings" was one
  surface); the club home and the bracket got a ring for the first time, as the drawing says; (2) the Final settle is NOT a
  grouping rewrite: a live game is its own top-level block and a final goes inside the shared row group, so the flip unmounted the
  card (verified in `PublicSchedule.tsx`); the fix holds a game the visitor watched end as its card for as long as the ring lasts
  (1.6 s, 3 s under reduced motion), then lets it fall into the list (`justEndedGameIds`, `settling`); the cost is one re-frame
  when the hold ends, and about 11 px less height on a phone the moment it ends (a Final row drops its start-time line); (3) the
  wash colour is ONE declared role, `--club-edge-wash` (the club's edge at 15% over the card) in `ClubFrame.module.css`, because the
  drawing's `#fff` would fail the token check and `ClubGamesPart.module.css` may not name `--club-edge` (a guard), so the club home's ring
  is a shared class in the Schedule sheet. **Built:** `lib/public-motion.ts` (the numbers and the one reduced-motion check),
  `usePublicMarks` (one timer per surface; a mark holds for its length or the steady 3 s, then drops at once); `RollingNumber` rolls UP
  only and swaps instantly on a lower number or under reduced motion (shared by the dock and the coaches' live schedule, so they follow);
  `SettlingStatusPill` (the pill eases green to grey and settles once, only when the same pill changes while watched, or a row lands as a
  Final; never on a page that opens on one); the Schedule's ring on `usePublicMarks` with a steady twin (it had `animation: none`, no
  marker); the live card's `settled` face (Final pill, winner bold, green edge fades) on the same mounted card; the club home's row ring
  (inset outline: an inset shadow is painted over by a row's own ground) and landing pill; standings: the ▲ / ▼ is out of the flow in the cell's
  top-right corner and the moved row tints 1.6 s (3 s steady under reduced motion; no transform, no transition); the bracket's slot wash
  and 0.2 s name fade, and a ring on a match whose score changed. **Measured on dev** (`.probe/stage6d-motion.mjs`,
  `stage6d-standings.mjs`, `stage6d-hold-shot.mjs`): up rolls and rings 1.6 s; DOWN rings with NO roll; a game ending keeps the same card
  element, Final + bold winner + pill settle + ring, joins the list 1.6 s later; reduced motion: ring held 3.0 s, no roll, pill animation
  off, the filled slot a steady tint; the table is 230 / 196 px tall with and without the arrow and the name does not move. Tab return
  unchanged (`stage6-hidden.mjs`). **Checks:** typecheck and lint clean; `club-website-stage6d-motion.test.ts` (21 checks at the build, 23 after the reviews) and 241 related tests;
  two older guards updated for behaviour-preserving changes (the 6B clock-read pattern `setClock(now)`; the pill's file imports nothing from
  the game row, as the Stage 2 shared-parts rule requires); spelling and tokens clean. **Not run, said plainly:** `check:layout` (it counted
  other sessions' uncommitted shared files as "touched", asked for a 384-screen sweep, and needs sign-ins that re-signing would clear for every
  session). **`/simplify`, `/review`, `/design` run 2026-12-06, before the commit:** simplify: the status pill is now a render-time latch (no
  timer or hook on every pill), the bracket uses one marker set, `clear` and `WASH_MS` removed; review (high-risk): one real bug fixed (a
  score corrected down inside 0.38 s of a roll left `RollingNumber` stuck rolling: the early-return branch now also `setRolling(false)`),
  a no-score game is never held (`justEndedGameIds`), a game that ends by its time window alone now rings; the other attacks held (newest
  `onData` always called, two games ending in one answer, hidden tab, standings two changes inside 2.4 s unreachable at the 15 s pace,
  bracket division switch, club home first read, keys stable across Live to Final); design at 390 and 1280 (screens in `.probe/design6d/`; no
  ruling contradicted): the standings ▲ / ▼ sat on the last letters of a long team name on a phone, now `top: 0; right: 4px; 0.625rem`
  in the cell's 8 px top padding (walk step C4 updated, page and repository copy); left as notes: the winner moves to the first line when
  the held card joins the list (inside call 1), a red club's wash reads pink, the club home's first-row ring corners are shaved by the
  frame's rounding, the bracket wash sits close to the placeholder text above. The guard test is 23 checks. `/legal`: not applicable (no service, nothing stored, no words). `/docs`: no help
  article describes motion. No migration. **Left as notes:** the Playoffs page's "Live now" section has no settle (a game that ends just leaves
  it); undoing a bracket advance when a result is taken back is still the separate question found in Part 1 (dev's Final keeps a slot a
  reverted semifinal filled until the demo is re-seeded). Four calls on the walk's last card.

- 2026-12-06 — **Stage 7 (The Big Board) Part 1: the walk and the census — from code and measured on dev; nothing drawn, nothing built.**
  Prompt: `CLUB_WEBSITE_STAGE7_DRAWING_PROMPT.md`. Four helpers read and measured; the main session opened the lines each load-bearing
  claim turns on (✔). Probes `.probe/stage7-{a,b,c,setup}.mjs`, logs `.probe/out/`, captures `scratchpad/stage7/` (session scratch, not kept).
  **⚠ Where the prompt and plan are wrong (code wins), said before drawing:**
  (a) **"The shared games read was built for this" is true only for the club's own games.** Stage 1's read (R-C, `/api/public/club-games`)
  carries a tournament as ONE count line per day (`ClubTournamentDay`: games, live, final, first, last ✔ `lib/club-games-read.ts:91-100`), never
  its games. A board for a tournament stands on the tournament feed (R-T, `/api/public/tournament-data`), the one read every tournament score
  surface already uses since 6C. So "one games read" means R-T for a tournament board and R-C for a house league / rep board; a CLUB-WIDE board
  with a tournament on would need both, or R-C taught to carry tournament rows. That is the real question behind "one read", and it argues for
  a first pass on one tournament.
  (b) **"Live scores" is mostly not what a tournament has.** A live tournament game shows a running score only if one is entered while it is on;
  the score screens save a RESULT (`submitTournamentScore`; scorekeeper route ✔), which with finalization off makes the game `completed`, and
  `isGameLive` is false for a completed game ✔ (`lib/game-status.ts:59`), so it flips straight to Final. Measured: a live game reads "Live now ·
  No score yet" until the result, then Final (4-2 submitted, no live phase). With finalization on, a submitted score shows in the live card until
  the window ends ✔ (`:102-104`). House league has no running score by design ("Score after the game"). Only a rep game (the coach's console)
  carries a running score. So a board is chiefly **who is on each field now, who is next and when, and results as they land**; drawing it as a
  wall of ticking scores would draw a product that does not exist.
  (c) **A stale board is today's behaviour on every public page, not a new risk.** Measured on dev (below): offline, a 500, a 20 s stall and the
  route's own 404 refusal all leave the old scores standing with NOTHING on screen; checks never back off and never stop. No "last updated"
  time exists on any public surface (grep). ✔ `lib/hooks/usePublicTournamentLive.ts:58-69`: the next check is set before the request, a failed
  or null answer returns silently. A tournament unpublished mid-day (404) is therefore polled forever at its last pace with its last scores up.
  **1. What a TV shows today (true size, deviceScaleFactor 1; `live-demo` and Kestrel Bay on dev).** Type on all three: score 20 px (club home, rep
  card only) or 24 px (tournament, house league), names 16 px, time 14 px, status 12 px. Width: 960 px column; at 1920 half the screen is empty
  (club home, house league), 35% (tournament, with its 248 px rail); at 1280, 256 px / 41 px. Above the fold: club home 3 games at 1080 (2 at 800),
  "Later today" and "Latest results" below the fold (page 2,874 px tall); tournament 3 of 3, no tap needed; **house league opens on its first
  division (U7 · coming, no games) and needs a tap to show anything; past weeks fold**. 16 px names are unreadable at thirty feet; the 24 px
  score is roughly a quarter of what a TV needs. No surface groups games by field: the tournament schedule groups by date then time
  (`lib/public-schedule.ts:86-87`), house league by week, the club home by band then time. **The tournament schedule shows no field at all:
  its live card is handed `null` for the field ✔ (`components/public/PublicSchedule.tsx:188`) and its rows carry the division only**, though the
  feed carries each game's field (`location`, `venueFacilityId` → `venues[].facilities[]`, sent on `schedule-preview`).
  **2. The data, field by field** (have / derive / missing; every row passes the public rules unless said):
  | What the board shows | Tournament board (R-T) | House league / rep board (R-C) | Public rule it passes |
  |---|---|---|---|
  | Team names | have | have | published divisions only (`onlyPublishedGames`, `public-games-guard.test.ts`); HL: season not draft, division published, games as last sent; rep: only `public_link` teams (`club-website-stage1-reads-guard.test.ts`) |
  | Live score | have where entered (rare, see b) | rep: have (coach's running score); HL: none by design | as above |
  | Final score | have | have (`decided` separates a saved result) | as above |
  | Field name per game | **derive** (in the feed, shown nowhere) | have ("Park · Field 1, side A") | public on every row today |
  | Up next, and when | derive (the "Up next" rule exists on the schedule, today only, once, `PublicSchedule.tsx:198-219`) | derive (bands "Later today") | — |
  | Delay notice | have: the organizer's PINNED notices ride `schedule-preview` (`publicNotices`, News page on, none aimed at a held-back division ✔ `lib/public-tournament-shape.ts:129-137`); the Rain delay tool moves times, and whether it pins its message is NOT confirmed; there is no per-game "delayed" state | **missing from the read:** the club notice banner and the closed-places strip are drawn by the server once (`lib/club-frame-data.ts`, `ClubClosureStrip`), never polled: an open page never learns of a new closure or notice | the club's own words |
  | Closed field on a game | n/a (Close a place never touches tournament games) | rep rows: `placeClosed` mark; HL rows read only as postponed/cancelled (the closure reason exists, nothing calls `leagueClosureReasons`) | — |
  | Sponsor | have the record; tournament places show only on the Overview strip, Tournament Plus gate (`lib/club-sponsorships.ts:179-182`) | club places (home strip, 20 max) | same-size tiles, logo or name only |
  | A player's name | none: neither read carries one | none | ruled out (§3) |
  | A coach's name | `PublicTeam.coach` blanked unless the organizer shows coach names | none | the organizer's switch |
  | Tournament games on a club-wide board | — | **missing** (counts only, see a) | — |
  Visibility notes: an invite-only tournament is NOT hidden publicly (it turns off Register only), so a board for one shows what its schedule
  already shows; a Schedule page switched off sends no games to the board either. **Nothing on the board needs a rule the public pages lack.**
  **3. What stays on all day (measured).** Real time, 30 min, both pages open together: polls every 15.0 s (117 and 120), every tournament repeat a
  304; heap 11 → 13.6 MB (tournament) and 11.7 → 14.4 MB (club), rising in the first ~10 min then flat; DOM nodes and listeners flat; one timer.
  Simulated 12 h (Playwright clock, 15 s steps, a real request per step): heap 10.8 / 12.8 / 13.0 / 13.0 MB at 0/4/8/12 h; nodes and listeners
  flat; **no leak, no stacking timer, no token**; the client's per-address answer cache has no expiry but holds one entry per address (small for one
  board). Tournament, one-day event: 240 checks an hour while games are on, 60 between, **the last check at midnight on the end date, and it never
  restarts without a reload**. Multi-day event: **60 checks an hour all night**, back to 15 s at the first game's window the next morning, no reload
  needed (✔ `lib/public-score-check.ts:106-117`). **Club home: stops checking once its window closes (last end + up to 2 h for an owed result)
  and never moves to the next day: a page left on overnight shows yesterday's "Today" until reloaded** (one simulated observation plus the code;
  the server's clock cannot be faked). Club answer ~7 KB (1.1 KB compressed) and every check a full 200; tournament ~10 KB, 304s empty. The hidden-
  tab rule does nothing for a TV (always visible); a tablet whose screen sleeps does count as hidden and catches up on wake.
  **4. When the data stops (measured, both pages).** Offline 3 min, a 500, the route's own 404 refusal: no visible change, no error, no time; the
  old scores stay; recovery by itself at the next check (first good answer 6 to 15 s after the fault lifts). A 20 s slow host: the tournament page
  updates 20 s late; **the club home never updates at all** (its check gives up at 15 s, so every check dies; cadence becomes 30 s). The only thing
  that moved during a fault was clock-driven (a card turned "Live now" at its start time with the data dead). Only a failed FIRST read says anything
  (club home: "Games can't be shown right now…" with Try again; tournament schedule: "The schedule could not be loaded. Please refresh to try
  again."). What the board should do instead is Part 2's first drawing.
  **5. How a person opens it.** Addresses are words: `/{club}/{tournament}/schedule` from the event's name (editable, guessable), `/{club}/league/
  {season}/schedule?d={division id}`, and `/{club}/schedule` forwards to the club's running tournament (printed QR codes rely on it). **No public
  page has a QR code today:** the staff kit (`/{club}/admin/tournaments/staff-kit`, organizers only, hidden without the Tournament Plus volunteers
  area) prints QRs for the scorekeeper and check-in screens, both signed in, with the `qrcode` library. Token patterns exist (the sponsor deal's
  signed link; Your sign-up's signed link; stored 32-byte tokens) but **a board that shows only what the schedule shows needs no secret**: a token
  would hide nothing a stranger cannot read at the schedule's own address. A secret matters only if a staff mode exists.
  **6. Which games, in what order (from the code's real states).** Tournament: opens on the first date on or after today; Live now cards, "Up next"
  before the first unstarted game (today only), the rest by time; after the last game no "Up next", the day reads all final until midnight, then
  the next event day; no field grouping. Club home: title "Today" (anything today) or "Latest results" (a final in the last two days) or gone; bands
  Live now → Later today → Latest results → Not being played today, 4 rows a band then "3 more live now"; two games ending together are two rows
  sorted by start, division, place. House league: one division at a time, by week; no "tonight" view and no "finished for the night" state. A
  24-game, four-field day therefore has NO existing view that answers "what is on Field 3 now and next": the board's field-by-field layout is new
  derivation over the same read, not new data.
  **7. What a build needs that does not exist.** A board route per tournament (and later per club); field-by-field grouping derived from the feed's
  field; a staleness clock from the last good answer (new; nothing tracks it); a stop on a 404/refusal (today polled forever); for the club board,
  a day roll-over (the check stops at the window and never re-opens) and the notice and closures carried in a polled read; a sponsor showing rule
  for the board (no "board" place; a page open all day counts ONE `open` and ONE `seen` per load ✔ `components/public/SponsorCountSender.tsx:41,53`,
  so a rotation is not counted per turn today); a legibility check (no type above 28 px exists in the layout standard; the Big Board needs its
  registered exception, `PUBLIC_PAGE_LAYOUT_STANDARD.md` "Exceptions"); guard tests: the board reads only R-T (or R-C), shows no field a public page
  would not, honours reduced motion (reuse `lib/public-motion.ts`, `usePublicMarks`, `RollingNumber`), and has the stale state. `/db`: no new read
  for a one-tournament board (R-T carries field names); a club-wide board with tournaments widens R-C (a `/db` question then, not now).
  **Rulings found:** no §7 ruling names the Big Board, a TV or sponsor rotation; the only `/design` line is the round-1 exception (club fill as
  ground, white cards, double scale). No existing kiosk, TV or full-screen public view; `useScreenWakeLock` exists (coach game console only).
  **Dev data touched (restored or re-seeded):** `live-demo` re-seeded canonical; Kestrel Bay re-seeded by `seed-on-sale-pictures-extras.mjs`
  (its game-day rows now anchor to this session's afternoon); one `league_games` row set 3-2 and put back. Nothing on production.
- 2026-12-06 — **Stage 7 (The Big Board) Parts 2 and 3: drawn, heard, reviewed, published; 17 asks wait (§7, B1–B17). Nothing built,
  nothing committed.** Owner: "go ahead with Part 2". Page: [CLUB_WEBSITE_STAGE7_DRAWINGS.html](CLUB_WEBSITE_STAGE7_DRAWINGS.html),
  https://claude.ai/artifact/QXAcevAvhmDdBQPhn8A3cb (12 tabs; boards at true size 1920 × 1080 and 1280 × 800 with a Fit switch; Motion
  switch; Copy summary with one box per option, `callsSummary()` inside `allSummary()` checked before publish). Drawn: the data-stops states
  first (Fresh, Late at 2 min, Reconnecting at 5, Back, Taken down), the board with a game on (TV, tablet, a free tournament, a light club
  colour), busy (two games ending together, a long name, 12–10), quiet (first games, a long gap, the day over, the last day over), the
  notice and a closed field, a score landing frame by frame and reduced motion, the door and the TV's first open, a house league night,
  the burn-in drift, the build's shape. **Heard before drawing:** `/strategy` (no gate: the board shows nothing the free public schedule
  does not, BD 2026-07-27 and 2026-10-12; sponsors follow today's gate, tournament places from Tournament Plus up; a free board wears the
  free credit; a staff mode behind a secret link is the no-login door BD 2026-10-29 refused; do not sell "live scores on the big screen";
  have the owner rule that a club-wide board is a view, not a new door, before pass 2). `/legal` (review
  `docs/agents/legal/CLUB_WEBSITE_STAGE7_BIG_BOARD_REVIEW.md`, indexed): no new policy version for v1 if the board is the public feed
  enlarged; MUST NOT a player's name/number/photo, anything stored about the screen; count once per load (option A), never "people, views,
  reach or impressions"; no self-reload; logos from our storage; clear the games on an unpublish (today a takedown never reaches an open
  page); not an emergency alert. `/db`: not called, no new read for pass 1 (the tournament feed carries the field); pass 2 widens the
  club's read and hears `/db` then. **Reviews on the drawing, applied before publish:** `/marketing` (one pass): "Up next" not "Next" (the
  shipped word), "As of 2:10 p.m." not "Last update", "This screen will update when the connection returns." (no promise of scores),
  "That's all for today", "Our sponsors", "Games here are postponed.", "No more games today", "Press OK or tap for full screen", the
  shipped "Powered by FieldLogicHQ" without its link; "Board" already means the admin's setup checklist and "Scoreboard" promises scores,
  so the door says "Show your games on a TV" (ask B17). `/design` (4 MUST, all fixed): stacked scores collided (now a score column, 64 px in
  56 px lines); the middle cut was hand-typed and the Up next column cut at the end (now a measured cut everywhere; a stylesheet can only cut
  at the end, so the build needs it in code); the club colour was one flat colour (now the four ruled roles, a yellow club drawn, the Late
  chip and notice band outlined dark); the drift drawing showed a seam (the page behind is painted in the fill). SHOULDs applied: pill 34 px
  under the field name, Up next names 36 px, "No score yet" 32 px dark ink, tablet floor 18 px in dark ink, quiet lists full width at 40 px,
  the Late chip holds its box, the door redrawn from the shipped door recipe with an Offline state and the club's own address. **Corrected
  by `/design`:** the B10 push-back's "26 feet" is the rule of thumb's best case; glare roughly halves it, so the promise is "readable from
  the stands". **Said to the owner:** the "double scale" ruling reads to about 17 feet on a 55-inch TV; the drawing sets the must-reads
  larger and asks (B10). No PM brief change: scope moves only if B13 is ruled.
- 2026-12-06 — **Stage 7 CLOSED without a build, on the owner's word** ("honestly I can't see much value in this big board, you can close
  this part of the project"). B1–B17 void, nothing ruled. Agreed, not argued: the walk had already found most tournament games show no
  running score, so a board is mostly the schedule laid out by field. Kept from the work: the walk's defects that stand without a board
  (§9, routed to `/plan`); the `/legal` review stays on file. The drawing page stays as the record of a closed idea. IDEAS_BACKLOG "The
  Big Board" → Passed. The board line's roadmap row drops "a scoreboard for the park"; so does `PRODUCT_ROADMAP.md` (owner: "yes drop the scoreboard from the roadmap";
  `/strategy` logged it in `BUSINESS_DECISIONS.md` 2026-12-06). Still to `/marketing`: the Milton prep page and the Milton
  deck's website slide say "a scoreboard for the park" / "a scoreboard for a screen at the park".
- 2026-12-06 — **Stage 8 (Trophy case) Part 1: the walk and the census, from code and counted on dev and production (counts only);
  nothing drawn, nothing built.** Prompt: `CLUB_WEBSITE_STAGE8_DRAWING_PROMPT.md`. Five helpers read and counted; the main session opened
  the lines each load-bearing claim turns on (✔). Captures `.probe/stage8-shots.mjs` → `scratchpad/stage8/` (session scratch, not kept);
  counts `.probe/stage8-counts/`.
  **⚠ Where the prompt is wrong (code wins), said before drawing:**
  (a) **"A division won at a tournament the club ran has a fact" is true of the DIVISION, not of the CLUB.** The champion is a tournament
  team; it is the club's own only through a rep-team link (`rep_team_tournament_registrations`, made by "Add our teams", a coach portal's
  own team or the manual "Link to rep team"; ours = link org, rep team org and host org all one club ✔ `lib/club-own-tournament-team.ts:27-31`).
  A team typed in with "Add team" is never ours; a house league team can never be. **Measured: Milton Bats' own U15 Rep Purple won Battle of
  the Bats on dev (the page says so), and the product does not know it is theirs: 0 of 23 decided finals on dev and 0 of 4 on production
  were won by a linked own team; production has 0 links at all.**
  (b) **`champions_crowned_at` is a notification guard, not a record.** Stamped once, never cleared (`lib/champions-notify.ts:82-88`); a
  revert sets the final back to scheduled and the champion simply vanishes, re-derived every read ✔ (`lib/champions.ts:87-128`). The
  only stored winner is the SEALED archive (`tournament_archives.winner_team_name`, Tournament Plus), and it is wrong for a trophy case
  (and wrong today, §9): one winner per tournament, the first `FIN` final found in any division, GF/GF2 and tiers ignored, a tied final
  to the home team (`>=`) ✔ (`app/api/admin/seal-tournament/route.ts:169-176`).
  (c) **A photo's consent never "lapses".** `photo_may_show` asks the photo's OWN season's roster places (`photo_effective_answer`, same
  team and season ✔ 585:319-342); next season's answers sit on new roster places and never touch it. A 2024 win photo with every answer
  Yes shows in 2027 unless someone says No (append-only; takes it down for good, 90-day deletion) or the club writes a No for a child
  (reaches every season). Only TEAM-PAGE photos come down at season end (`photo_team_pages_follow_the_season` ✔ 573:79-95). A news
  photo has no season limit. So "a photo whose answers have lapsed stops showing" needs a rule that does not exist (ask).
  (d) **Rep teams win no championship the product can see.** `rep_team_events.result` is one game's win/loss/tie; an outside tournament
  (`external_tournament`) holds name, dates, venue, links, notes, and **no finish field at all** ✔ (dev snapshot columns). A
  `tournament_game` win cannot be told from pool play without joining back to the host's games. So every rep trophy is typed by hand.
  **1. What a visitor sees today (Milton Bats on dev, 390 and 1280, true size).** Home: nothing of a past win (a finished tournament
  stays 30 days as a "Finished" card, no champion). About: nothing (one column: about text, contacts, documents, FAQ, sponsors; no
  side column at 1280). **The finished tournament's own page** is the one place: a "Champions" block and tab, one row per division
  ("U15 · Milton Bats U15 Rep Purple · Beat Cedar Line Storm 6–2 in the championship"). **The club's Tournaments page already has
  "Past tournaments" with a CHAMPION column — and it reads "—" for Battle of the Bats**, because only a sealed tournament carries one
  (§9). A closed house league season: "This season has concluded", "Final standings" per division; the winner is the table's top
  row, no "champion" word anywhere; reached only through House league → Past seasons.
  **2. Every kind of win:**
  | Win | Source | Fact or typed | Final when | Changed afterwards by | Public today | Mark |
  |---|---|---|---|---|---|---|
  | Hosted tournament division, won by OUR team | top tier's decided final (GF2→GF→FIN); ours only via the rep-team link | fact, recomputed each read | the final decided (forfeit counts; a tied final crowns no one) | a revert or a score edit; reopening a sealed one is refused | the tournament's page | **derived**, and "ours" mostly **missing** |
  | Hosted tournament, a placing (runner-up, bronze) | final's loser; a `P3` game exists but no one computes its winner | runner-up derived, bronze none | as above | as above | runner-up on the champion row | runner-up **derived**, bronze **missing** |
  | House league first place | `rankStandings` over completed games with both scores (`lib/league-standings.ts:106-181`) | fact, recomputed each read | season `completed` (`finished_at`) | reopening the season (owner/admin/league admin) unlocks score edits; no old score kept; `show_standings` off hides it | "Final standings" top row | **derived**; ties give co-first ("T-1") ✔ :165-176 |
  | House league playoff or cup | none (no playoff, champion or final anywhere in `league_*`) | — | — | — | — | **missing** |
  | Rep team, outside tournament (most rep trophies) | coach's `external_tournament` event: no finish field | — | — | — | — | **missing** → typed |
  | Rep team, provincial or league title, a cup | nothing | — | — | — | — | **missing** → typed |
  | Rep team, a hosted platform tournament won | the host's final; the rep side only mirrors games (`source_tournament_game_id`) | fact at the host | as hosted | as hosted | the host's page | **derived** at the host |
  Public rules: rep past seasons are never public (`LIVE_SEASON_STATUSES` draft/active; DC-07); a house league season is public once not
  draft; a tournament site only while active or completed (archived = no site). Scrimmages: still dropped from public entries
  (`lib/family-view.ts:381`), moot for a case that takes no rep game as a championship.
  **3. The count (dev rows; production counts only, by anonymized club).** Own-team hosted championships: **0 on dev, 0 on production.**
  House league first places: **4 divisions on dev** (2 fixture clubs: Kestrel Bay, Milton Bats), **0 on production** (no house league
  season exists there). Outside tournaments: 1 row on dev, 1 on production, neither with any result. Sealed archives with a winner: 1 on
  dev, 0 on production. Production is 4 clubs, 1 with tournaments, 1 with any rep games, one season of history. **Honest answer: a real
  club's case today is entirely typed by hand, apart from house league first places, which only exist where a club runs house league
  in the product and keeps standings.** This argues for the smaller version first (a club-typed Championships block on About) and
  makes the recorded half a question of whether house league first place is a "championship" at all.
  **4. A team's name over time.** Tournament: copied onto that tournament's team row at registration, a true snapshot. House league: one
  `league_teams` row per season; "Start next season" copies with new ids; a rename is refused once the season is finished (a reopened season
  would allow one). **Rep: ONE `rep_teams.name`, overwritten by a rename** (club: `app/api/admin/rep-teams/teams/[teamId]/route.ts:114-120`
  ✔, logged as `renamedFrom` in the change log only; standalone: `rename_team_workspace`, mig 517); every read takes today's name (news ✔
  `lib/club-news-server.ts:193,202`). A `/db` finding, but it does not reach a case whose rep rows are all typed: **every trophy row keeps
  the name it was saved with**, the typed ones as typed, the recorded ones copied from their source at the moment they qualify.
  **5. A result that changes.** Tournament revert: the champion vanishes from its page at once; the stamp stays. House league score after
  close: refused until the season is reopened, then edited in place with no history. Season reopened: standings live again. **On the case**
  (a recorded row needs a table anyway, because typed rows do): the closest shipped pattern is the automatic win post (585): a stored row
  per fact, words derived, taken down by itself with a reason when the fact fails and put back when it holds again, a club's own
  take-down left alone (`news_win_settle` / `news_post_put_back`). A trophy row can follow it, with the change shown to the admin.
  **6. The photo of the win.** The shelf's label list already has "A win" (`photos.label`, 559:188). Only REP photos exist (`photos.team_id`
  → `rep_teams`): **a house league win can never have a photo.** A trophy place would be a new `photo_placements.place` (the 585 template:
  CHECKs, shape, guard branch, `photo_may_show` clause, the No trigger, the sweep). The 12-month removal only clears a photo with no LIVE
  placement, so a trophy placement keeps its photo for as long as the row is up, unless the new place gets a clock of its own.
  **7. What a build would need that does not exist:** a trophy table (club, year/season label, team name as saved, title in the club's words,
  source kind and id for a recorded row, typed-by and when, hidden/taken-down with a reason); its public read on the same rules as the club
  site; the owner/admin door on the Public site page; the follow-the-fact triggers if recorded rows are kept; a new photo place and its
  clock (if the photo is kept); guards: no product-written player name, a lapsed or withdrawn photo stops showing, a row's name is the
  name it was saved with, a typed row is marked. Two defects found on the way, routed in §9: the sealed archive's single champion, and the
  Past tournaments "Champion" column blank for a finished, crowned tournament.
- 2026-12-06 — **Stage 8 Parts 2 and 3: drawn, heard, reviewed, published; 15 asks wait (§7, T1–T15). Nothing built, nothing committed.**
  After Part 1 the owner asked whether a club's own titles ("2026 U11 Provincial champions") are covered (yes: they are most of the case
  in either shape) and asked to see A and B drawn. Page `CLUB_WEBSITE_STAGE8_DRAWINGS.html` (https://claude.ai/artifact/8MvWsnFjJVVRRbG65VSEZN):
  the walk, A vs B at 390 and 1280, 23 rows / two / none, the rows, the photo and its No, a changed result, the club's Trophy case tab
  (offers, list, add / edit / remove / name ask, the phone window), a renamed team, the build's shape, the asks. **Heard:** /strategy (rides
  `module_public_site`, no key, never an upgrade lever; tournament-only organizers get nothing new; prefers A; no copy may say "automatic");
  /legal (`docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md`: text rows need no new policy version; the photo needs a time limit, its
  own dated version and a sentence in the family's question; 18 MUSTs; three owner calls = T8, its limit, T14); /db (one `club_trophies`
  table, typed or recorded with `fact_seen` at confirm, snapshot not follow-the-fact, service-role read behind the public club page check,
  a photo place needs its own door and the sweep's on-site join; next migration 609); /design (rows to two lines with a 12 px second line,
  year bands on B, the shipped admin kit's button order, removal at the window's foot, a full-screen phone window, a back link on B);
  /marketing (all words; its "Championships" became T15). **Said out loud:** the computer About has no side column (the prompt's door
  "in the side column" does not exist); a photo's yes never lapses (T8); A11 is bent twice (T4, T5) and the owner rules it.
- 2026-12-06 — **Stage 8 REDRAWN at the owner's word** ("they both seem pretty weak"; Milton has ~20 rep/select teams placing in several
  tournaments a year). Agreed and widened: at ~85 placings a season a free-text list cannot rank or filter, so every trophy now records
  finish × event level and the team brings its age group and level; and because no product fact covers outside wins, coaches report the
  finish and the club approves (reverses the first drawing's "typed only" T3). Same page, republished: real-scale working pages (computer
  and phone), importance, News both ways, the coach's question, the club's tab (To approve, Waiting on coaches), Add / Add several /
  Import past years, changes. /legal addendum "Redraw (2026-12-06)" in the review (coach name admin-side only; the reminder is not a CEM,
  once, in-product; draft from fixed words matching the finish; an import's name ask lists each row; no retained paste; the News photo route
  reopens nothing). /design and words reviewed the redraw; fixes applied. Build shape now two sessions (record + club side + coach step;
  public page + News links). 20 asks T1–T20 (§7).
- 2026-12-06 — **Stage 8's 20 asks RULED, all A** (the owner's Copy-summary paste, no notes). Follow-through owed, not done here: T17
  (widen our staff's 10-day take-down step to a child's name in a club's own words, News and trophies) needs /legal's policy wording; T18
  (part of the club site, no new gate) is for /strategy to log; T19's two defects are already in §9 for /plan. Next: the build prompt
  (two sessions). Nothing built, nothing committed.
- 2026-12-06 — **Stage 8 Session 8A built on dev: the trophy case, the club's side** (Public site › Trophy case, owners and club
  admins only). Migration 609 (`club_trophies`, a saved copy per placing; RLS on, server only) applied to dev 2026-12-06, prod pending
  in `MANUAL_PROD_STEPS.json` (before the code). Add one, Add several, Edit, Hide with a reason, Put it back, Remove; the name check
  (moved to `lib/club-name-check.ts`, shared with News) covers every typed word, a typed age group and level included, and Put back
  re-asks every word. Close done: `/simplify`; `/review` (14 fixes); `/design` at 1280 and 390 (8 fixes); `/legal` report-only (all
  8A MUSTs met; the name question now says the case *will* be public); `check:layout` on the two new screens (registered in
  `scripts/layout-screens.mjs`). Walk §634 handed over, not passed; four owner calls on it. **For 8C:** restore the drawn empty state
  and turn "will be on your public site" into "is on"; the help article for the tab (the "?" points at the site editor's guide
  until then); keep `hidden_reason` off every public read (add the guard), and 8B keeps `fact_seen` to team, division and year.
- 2026-12-07 — **Session 8A walk §634 PASSED 50 of 50, no notes; its four calls RULED, each keep as built:** (1) an admin with rep teams
  switched off still sees a rep player's name in the name question, as News does; (2) last save wins on one trophy, as News; (3) the
  Event level hint stays now (**8C must make it true**); (4) the phone keeps three pills and the search: the drawing's Filters button
  is not built, so don't restore it from the drawing. Next: Session 8B.
- 2026-12-07 — **Stage 8 Session 8B built on dev: coaches report, the product's own results, the changed notice, the import**
  (T8, T9, T12, T14–T16; the drawing's tabs 6–9). Owner rulings the same day: the one reminder is a bell notice raised when the team's
  schedule is read, no scheduled job; Add it is one press, as drawn; this season only (the reminder 2–14 days after the last day,
  offers for results in the last 365 days, so shipping sends no backlog). Migration 612 (`club_trophy_reports`, one row per outside
  tournament; `club_trophy_offer_skips`; `club_trophies.fact_seen`'s closed shape; RLS on, server only) applied to dev, prod pending in
  `MANUAL_PROD_STEPS.json` after 609 and 611, before the code. Coach side: "How did you finish?" on an ended outside tournament's sheet
  (club teams only, the team's current staff only; /legal's fixed line under it). Club side: To approve (coaches' answers, our own
  tournament's champion once the public sees it crowned, a completed house league season's first place to a seat that opens house
  league), Waiting on coaches (Remind at most once a day; Add it yourself), the changed notice (Update / Keep / Remove, Remove asks
  first), Import past years (paste never kept, a player column left out and said, a formula held back, one name question by line).
  Close done: `/review` high-risk (13 fixed; deferred: an archived team's tournament win isn't offered, a repeated import adds twice,
  code before 612 fails the desk, held by the deploy order); `/design` (fixes applied; departures: no tab count, the Waiting lead
  omits the reminder sentence, "trophy case" for "site" until 8C); `check:layout` passed (four screens, three widths); `/legal`
  report-only, every applicable MUST passes, the help's reminder sentence corrected; `/docs` (coaches' help, "How did you finish?").
  Walk §637 handed over (44 boxes, five owner calls), not passed; fixture Kestrel Bay, `.probe/trophy-8b/seed.sql`. **Open for the
  owner:** /legal's SHOULD to clear an unacted coach answer after 12 months (needs a scheduled clean-up; recommended with 8C). Next:
  the walk, then Session 8C.
- 2026-12-07 — **The coach's closed card reads the club's trophy case** (owner: "build the card fix now"). Ruled after the owner
  saw "added this one itself" with no finish: once the club has closed a tournament, the card shows the finish the club's trophy
  holds ("added it to its trophy case"), however it got there, following a later edit. No trophy (skipped, or removed): the
  coach's own answer, "has seen your answer". Neither: no card. This replaces "added this one itself" (the 8B walk's C6). A
  trophy hidden from the website still reads. Migration 614 (a `typed` row may carry `source_event_id`, so "Add it yourself"
  keeps its tournament) applied to dev, prod pending in `MANUAL_PROD_STEPS.json` before the code; earlier "Add it yourself" rows
  have no link and no backfill. `/review` (2026-12-07): "Add it yourself" links and closes only with the tournament's OWN team
  (the window can pick another, which is then an ordinary add). The 8B walk's C3 and C6 expect the old words. **Not built, not ruled:** the ordinary Add window doesn't ask which tournament a trophy is for, so
  a trophy added there leaves the coach's question open and can be offered a second time.
- 2026-12-07 — **A skip can be undone; the list's toolbar is the standard one** (owner, asked mid-walk at B3: "after I skip it
  there is no way to revert that decision?"; then "description is enough to build, go ahead"). The list gains two views,
  **In the trophy case** and **Skipped**, each counted in the picked season (Toolbar Rules, Rule 6). Skipped holds what the club
  skipped from To approve (a coach's answer, or one of the product's own results, including one removed after adding), read the
  way To approve read it, plus "Skipped by …, date" and **Put it back**, which returns it to To approve and nothing more: a coach's
  answer reopens (so the coach may change it again), a product result forgets its skip. Only what would be offered today shows; a
  result that no longer holds is not offered back. The toolbar moves onto the shared line: the season as the olive pick on the
  left, then the views; Search, then Level and Finish as tick filters (one Filter on a phone, which replaces 8A's phone ruling of
  three pills and a search), on the right; "Showing N of M" goes (the pills carry the counts). **Ruled with it (owner, asked):**
  the tab's buttons stay in its own row at the top (Rule 3: where the Public site keeps them), Tools (⋯) then the lime Add;
  Import past years and Add several moved into Tools. No migration. The 8B walk gains part F (6 boxes); B3 and E1 updated.
- 2026-12-07 — **Walk §637 passed 50 of 50, no notes; the five calls ruled, all as recommended** (owner paste-back): (1) no count on
  the Trophy case tab; (2) an archived team's tournament win stays un-offered; (3) **a coach's answer the club never acts on, and
  who sent it, is cleared after 12 months, built with Session 8C** (it needs a scheduled clean-up, so the 8C session asks for the
  owner's go on the schedule itself); (4) the import window gains "Put the headings in the first row." (added on dev the same day);
  (5) a repeated import stays as built. The coach's closed card, changed mid-walk, was not re-walked (C3, C6 expect the old words).
  Next: Session 8C.
- 2026-12-07 — **`/review` of the Skipped view and toolbar (high-risk, four lenses; no Critical or High), fixes applied after the walk:**
  a save or import shows the case, not Skipped; Skipped rows say when the trophy was won; a failed Put it back or Skip says it
  failed rather than "this one changed"; an empty season says "No trophies this season." instead of blaming the filters; an answer
  keeps its season's year once that season closes; To approve and Skipped split one read of the product's results. Left as is: a
  failed read of the product's results shows none (so Put it back can answer "changed"); the skipped lists are not paged; an item
  skipped and later typed by hand can be added twice; the Skipped table's width at tablet size is unchecked. **Open for the owner:**
  removing a trophy that came from a coach's answer leaves it in neither To approve nor Skipped (a product result goes to Skipped).
- 2026-12-07 — **A removed coach trophy waits in Skipped** (owner: "yes put removed coach trophies in Skipped, then commit"; answers
  the open question above). Removing it marks the coach's answer skipped (before the delete), so the coach reads it as seen; Put it
  back returns the answer to To approve as the coach sent it (the club's edits to the removed trophy are not kept) and the coach may
  change it again. The remove window says "You can put it back from Skipped." for these. Typed and imported trophies are still gone
  for good. No migration, no backfill (dev only; the trophy case is not on production). Round trip checked on Kestrel Bay.
- 2026-12-07 — **The 12-month clean-up covers skipped coach answers too** (owner: "yes clear skipped answers too"): an answer never
  acted on is cleared 12 months after it was sent, a skipped one (a removed coach trophy included) 12 months after the skip. This
  widens §637 call 3 to /legal's full SHOULD. Built with Session 8C; detail in the build prompt's 8C item 4.
- 2026-12-07 — **Session 8C split by the owner, and 8C-1 built on dev: the club's public Trophy case** (walk §641 owed). The page
  `/{club}/trophy-case`, reached only from a row on About: headline titles, the club's record (medals and a bar per season, "since
  {first year}"), every placing opening on this season, banded by level, Tournaments folding after 12 (6 on a phone), season,
  level, age and search filters, By season / By team. Its own narrow public read (on-site rows only, no staff column, no cache).
  Rulings (owner, all as recommended): By team splits a renamed team; a case opens About but not the footer's "Contacts and
  documents"; About's row with no title counts placings; "Story" is 8C-2's link word; the drawn filters only. The held-back admin
  words now say "your site", the Event level hint names the page, and a help article backs the tab's "?". No migration. Close:
  `/simplify`, `/review` (7 fixed), `/design` (2 applied), `check:layout` on the admin screens, `/legal` (every MUST passes;
  MUST 17 met by the club footer; no new policy version needed), `/docs`. 8C-2 next: News both ways, the 12-month clean-up, the
  Stage 8 close.
- 2026-12-08 — **Walk §641 (8C-1, the public page) passed 31 of 31**, no notes. Five calls ruled, all as recommended: the page's
  own email line was dropped the same day (the club footer carries the address); By team opens on every season; the phone row's "team ·
  finish" stays as drawn; a very large case loads whole; a club that lists no contact shows nothing.
- 2026-12-08 — **Walk §642 (8C-2, News both ways) passed 45 of 45**, no notes. Four calls ruled as recommended: the 12-month
  sentence rides the next dated Privacy policy and Data Terms; T17 and the four Stage 8 walk findings planned
  (`CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`); T18 logged in the business decisions log. **Stage 8 closed the same day** (owner: "close stage 8"; §6).
- 2026-12-08 — **Stages 4 (News) and 6 (Scores) closed** (owner: "close stages 4 and 6"). The Instagram add-on stays open
  (stricter frame setting, §625 call 4; re-walk of the box). 6D rides the next promote.

## 8. Census questions for Stage 0 (answer from code, not from this plan)

Answered 2026-11-24 (Stage 0 Part 1); evidence in the Progress block.
- [x] Do house league and rep team games point at a real field record, or a typed name? **Either:** a picked place is a
  real link; a typed name is allowed by design in both. Permits always link. See Progress item 3.
- [x] Which rep team schedules are public today, and how does the home learn that without leaking a private one? **Only
  "public link" teams**, decided in one helper per team; the home must call it (and the house league and tournament
  rules), never the staff calendar read. Item 2.
- [x] What does a club with nothing open and no games see on the home today, on a phone? Teams, House league (a "past
  seasons" door if none is live), Tournaments (finished in the last 30 days), About, sponsors. Item 1; Kestrel `today/`.
- [x] Re-check every ◦ item in §2 that the stage being drawn leans on. Item 7.
- [x] Is the prospect seed's allow-list the only thing holding it to two clubs, and what does it write that a real
  club's sign-up would collide with? **No, four guards; nothing collides, because it runs on dev only.** Item 5.

## 9. Findings routed, not acted on

- [x] *(Ticked 2026-12-21: the public demos were retired, so no live-claim line is left.)* `/marketing`: the two "running right now" demo lines (§2.2 item 3).
- [x] *(Ticked 2026-12-23, loose ends Session C: built, owner T1 A / T2 A / T3 A. A club's own address shows its logo on a small white rounded square when the logo is 3 : 4 to 4 : 3, its site is open and it is not a preview, else FieldLogicHQ's icon; the home-screen tile stays ours. Drawing https://claude.ai/artifact/XQuQqRbRk4uXHxSCdSXCY8)* The browser-tab icon on a club's own web address (§2.3 Identity): a small truth fix, the owner's word to build.
  **RULED 2026-12-21 (loose ends ask 6): build it** — the club's logo when it has one, else today's icon; the installed
  app's icon is not part of it. Loose ends Session C.
- [ ] Stale records met on the way: `BRAND_STRATEGY.md` and `PRODUCT_ROADMAP.md` still read as if Club is not on sale ◦;
  `lib/club-shortcut.ts:15` still says `/teams` forwards "until Stage 4b" though the club Teams page exists ◦.
- [x] *(Ticked 2026-12-21: the backlog entry already points here.)* IDEAS_BACKLOG "Public Site Offering Evaluation" now points here.
- [x] *(Ticked 2026-12-21: all four parts built in loose ends Session A, `aa62f4433` and the freshness line (`91281abc8`); part 4's field half left by the 2026-10-29 ruling; Walk A, ledger §712, owed.)* **From the Stage 7 walk (2026-12-06; the Big Board closed, these stand without it), for `/plan`:** (1) **a public page never says its
  scores are old**: offline, a server error, a slow host or an unpublished tournament all leave the last scores up with nothing on screen,
  checks never back off or stop, and no public surface shows when it last updated (`lib/hooks/usePublicTournamentLive.ts:58-69`); (2)
  **a takedown never reaches an open page**: an unpublished tournament's open schedule keeps its games forever (`/legal`, Stage 7 review:
  "a takedown that never takes effect"); (3) **the club home never moves to the next day**: its check stops when the day's window closes,
  so a page left open shows yesterday's "Today" until reloaded, and with a slow host (over 15 s) it never updates at all; (4) smaller:
  **the tournament schedule shows no field on any game**, though the feed carries it (`components/public/PublicSchedule.tsx:188` passes
  `null`), and the house league schedule opens on its first division even when that one has no games.
  **Loose ends Session A, built 2026-12-21 (walk owed):** (2) the check now tells a take-down (the route's 404) from a
  failure; a public page reloads once (at most once in 10 minutes per address) and shows what a fresh visit would; the
  coaches portal's live schedule just stops. (1) failures back off (twice the pace from the second in a row, capped at
  two minutes) and the check keeps when it last had a good answer; **the visible freshness line: drawn and RULED
  2026-12-21 (ask 7, all five recommendations;** design decisions log 2026-12-21; build prompt
  `CLUB_WEBSITE_FRESHNESS_LINE_BUILD_PROMPT.md`) **and built 2026-12-21** (`91281abc8`): "Updated 3:42 p.m." on the tournament
  Schedule (under the day buttons) and the club home's games heading, amber with "Showing the last scores we received.
  We keep trying." from the second failed check in a row (`lib/public-freshness.ts`, the shared check's status
  listener; tests `club-website-freshness-line.test.ts`). (3) the club home reads once when the club day turns (Eastern until ask 1), on a day with no games too, and
  one check now waits 30 seconds, so a host slower than the tick still lands. (4) the house league schedule opens on
  the first published division with games. **The tournament Schedule's missing field is NOT a defect:** the owner ruled
  on 2026-10-29 that location and map actions leave the whole Schedule list at every width (`memory/design_decisions.md`
  "Compact public Schedule"; pinned by `public-tournament-stage3-guard.test.ts`); a build reverted on finding it. Put
  back to the owner as a question (loose ends, 2026-12-21), not built. Tests: `club-website-loose-ends-a.test.ts`,
  `club-website-stage6c-check.test.ts`.
- [x] **From the Stage 8 walk (2026-12-06; stand with or without a trophy case): PLANNED 2026-12-08** (walk §642 call 4; `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md` phases A–C, with T17 as phase D). As found: (1) **a sealed tournament names one
  champion, and can name the wrong one**: sealing stores one winner per tournament from the first `FIN` final it finds in ANY division,
  ignores GF/GF2 and tiers, and gives a tied final to the home team (`>=`) (`app/api/admin/seal-tournament/route.ts:169-176`); the club's
  public Past tournaments list and the archive page show it as "Champion"; (2) **Past tournaments shows "—" under Champion for a finished
  tournament that crowned champions** (only a sealed one carries a name; `app/[orgSlug]/tournaments/page.tsx:69-75`), seen on Milton Bats'
  Battle of the Bats with two champions; (3) **the product cannot tell the host club's own team won its tournament unless someone linked it**
  (Milton Bats U15 Rep Purple won Battle of the Bats on dev; no link; production has no links at all), which also starves any "our teams"
  surface; (4) for `/db`: **a rep team's rename rewrites its name on every past season** (one `rep_teams.name`; old results read today's
  name), unlike tournament and house league teams.
- [x] **Milton's rep team pages were all "not found" on staging (found 2026-11-24).** `scripts/lib/prospect-demo-rep.mjs:54`
  built the web address with `/s+/g` where it meant `/\s+/g`, so "U11 Select Purple" became `u11--elect purple`,
  spaces included. **Fixed and re-seeded 2026-11-24 on the owner's word** (`npm run demo:milton`): addresses now read
  `u11-select-purple`; the team pages and their tryout pages answer 200 on staging. Team ids are derived from the address,
  so each team's Coaches Portal link changed once (the dressed team is now `45f793be-…`); no run sheet, QR card or walk
  holds a team id. Uncommitted.
- [x] *(Ticked 2026-12-21: the forward stops once the tournament's last day has passed.)* `/{club}/news` forwards to the club's latest tournament even after it finished (Kestrel, 4 days after its Fall
  Classic ended). Part 2's news frame answers this.
- [ ] `/legal` (Stage 0 read, 2026-11-24): the published **Data Terms §4 and Privacy §5** say no "roster" is shown on a
  public page; a team photo arguably is one. Before Stage 3 builds, the wording gains "a photo your organization
  chooses to publish is its own publication; we never add a name to it", and Privacy §5/§9 gain uploaded photos and the
  consent answers; Privacy §4 gains one sentence for sponsor counts (Stage 5). A `/legal` topic file on minors' images
  is owed (none exists). Lawyer's eye flagged: minors' images and withdrawal, whether "Email me when it opens" is a
  commercial message, Track P's use of a real club's name and logo.
- [x] *(Ticked 2026-12-21: the rep tryout form carries the photo question, so it no longer waits on the guardian tier.)* A rep team's family sign-up may sit behind the guardian tier (switched off). If so, the photo consent question
  has no rep door and a rep team photo never shows until it is on. Stage 3 checks.
- [x] *(Ticked 2026-12-21: banner photos are re-saved without their location data.)* **A banner photo is published exactly as it was uploaded (found 2026-11-24, idea 11's census).** The banner
  upload stores the file as sent (`app/api/admin/org-hero-banner/route.ts:60-68`, verified), so a photo taken on a
  phone can carry its hidden location and device data onto a public address. The club logo and tournament logo are
  stored the same way ◦. The sponsor logo already re-saves and drops it (`lib/sponsor-logo-image.ts:31-35`). A small
  privacy fix that does not wait on this project; the owner's word to build. F8 makes re-saving the rule for every picture.
  **Built 2026-11-27 on the owner's word** (Progress, "the location-data fix"); **committed `9e751cbcb` 2026-11-27**;
  ticked when the production pass has run (at the promote, with the owner's yes).
- [x] `/legal` read idea 11 before it was drawn (2026-11-24): topic file
  `docs/agents/legal/MINORS_IMAGES_AND_CLUB_FEED.md`. What it set for the drawing: the photo question is its own
  yes or no, neither chosen for the family, never a condition of signing up (OPC finding #2025-005); the all-yes rule
  reads only the players the club says are in the photo; asked each season; a photo under no team shows no
  recognizable player; an Instagram post loads on the visitor's tap; caption off by default; a coach sends a link, the
  club publishes it; pictures re-saved without location data; one line on the public page for a parent who wants a
  photo down. **Before any player photo is public:** the published Privacy Policy and Data Terms both say children's
  information "is never shown on public pages"; a new version of each, most likely a material change, comes first.
- [ ] **Four product findings from that read, for `/plan`:** a family cannot change or withdraw any consent answer in
  the product and no code records a withdrawal; a parent has no way to ask for a photo to come down, and staff have no
  take-down; the banner and logos carry location data (the entry above); the house league help text suggests a
  required "photo release" document, the pattern the regulator found against.
- [x] DATA_DICTIONARY.md:1195 names the deleted `LogicSyncBracket` as a reader of the open games read; `/db` to correct,
  and to say whether `USING true` lets anyone read games in an unpublished division (Progress item 4). **Closed
  2026-12-05 (Stage 6 Session 6A):** `/db` answered on 2026-12-04 (bare ids, scores and times; no grants on the tables
  that name or gate them) and the bullet now carries its text.
- [x] *(Ticked 2026-12-21: a live score shows without a result letter.)* **A rep team's running score reads as a finished tie (found 2026-11-25, Stage 1 Part 1 item 3; a live defect
  today, not this project's).** The coach's Game-Day console saves the running score with no result; the public team
  page (public-link teams) and the family schedule treat any score as a finished game and print "T 4–2" until End
  game. `lib/family-view.ts:117-119`, `lib/family-schedule-format.ts:48-51`. To `/plan`: read "score, no result, inside
  the game window" as live (or say nothing) on both. Stage 1's rep rows use the same rule, so the fix comes first or
  with it.
- [ ] **No club time zone (Stage 1 Part 1 item 5).** Every club reads Eastern times and an Eastern "today"
  (`lib/timezone.ts:23`). A launch-wide fact for a club west of Ontario; to `/plan` (and `/strategy` if a western club
  is in the launch). Not Stage 1's work; Stage 1 uses the shared helpers so it follows.
- [x] *(Ticked 2026-12-21: one shared check per tab replaced the separate timers.)* **The tournament schedule polls up to three times per tick (Stage 1 Part 1 item 8).** The page, the My Team dock
  and the ticker each fetch the same section every 30 seconds. To `/db` or `/plan` with Stage 6, which touches the same
  hooks.
- [ ] Stale dictionary lines met on the way, for `/db`: DATA_DICTIONARY.md:3369 (rep scores "prod-pending", they are on
  prod) and :8098 (house league "postponed" called dead; rainouts and Postpone write it).
- [ ] **The open games read, answered (`/db`, Stage 1 review, 2026-11-25; pre-existing, not Stage 1's).** Yes: anyone
  holding the public key can read every tournament game straight from the database, unpublished divisions included
  (`games` is the only game table with anonymous SELECT, 27 of 30 columns; `league_games`, `rep_team_events` and the
  house league tables have none). The app's pages never do; Stage 1 adds no such path and its guard forbids a browser
  database client or live channel on the home. To `/plan`. (The item above about line 1195 stays for the dictionary fix.)
  Loose ends ask 2 (2026-12-21): recommended closing it after `/db` checks nothing live relies on it; Session E, awaiting
  the owner's word.
- [x] *(Ticked 2026-12-21: re-sync on read built in loose ends Session A, `aa62f4433`; Walk A section G, ledger §712, owed.)* **A rep team's copied tournament game goes stale on its public page (`/db`, 2026-11-25; pre-existing).** The copy
  is made from published divisions only, but re-synced only when a coach or admin opens the team's events
  (`lib/rep-tournament-game-mirror.ts:288`, callers `app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts:86` and the
  admin events route); an organizer's later unpublish, time change or score stays on a Public team's page until then,
  and the public view has no field telling a copy from a typed game. Stage 1 drops every copied game from the home. To
  `/plan` for the team page itself. **Loose ends Session A, built 2026-12-21 (walk owed): re-sync on read**, the smaller
  remedy: the families' and visitors' team read (`getFamilyTeamView`: the Public team page, the family app's team, the
  family calendar feed) runs the same debounced reconcile the coach's events read runs, before it reads. Syncing on each
  tournament write would touch every score, schedule and publish path.
- [ ] **Some house league routes ask no draft question (Stage 1 Pass 1, 2026-11-25; pre-existing).** The public
  status page by link (`app/[orgSlug]/league/[seasonSlug]/status/[token]/page.tsx`) and the sign-up routes
  (`register`, `friends`, `withdraw-request`, `email-my-link`, `form/files/[fileId]`, `lib/club-form-family-route.ts`)
  load a season without asking `isPublicLeagueSeason`. Each needs a token or a form a draft season never hands out, so
  it may be fine; nobody has checked. Pass 1 left them alone (not Stage 1's). To `/plan`.
- [x] *(Ticked 2026-12-21: proved on staging 2026-12-05; the edge hold is 5 seconds.)* **Does the edge honour `s-maxage`? (Stage 1, 2026-11-25.)** The games check sends `public, max-age=0,
  s-maxage=20` and puts the club in its path, so an edge keyed on the path alone cannot mix two clubs; nothing in the
  repo shows whether Amplify's edge holds it at all (the calendar feed's comment is the same open question). Stage 1's
  walk checks it on staging (two requests within 20 s, the second's age header). If it does not hold, every 30-second
  check is a full read: the cost tab 7 priced, not a defect.
- [ ] **The games check's window ends on the platform's game length for a tournament's last game (Stage 1, 2026-11-25).**
  A tournament game's own length is the tournament's; the read counts it with the default 90 minutes plus 30, so a long
  final can stop the home's checks before it ends (the tournament's own pages keep checking). Low; Stage 6 can widen it.
- [ ] **The home reads tournaments and seasons twice per render (Stage 1 Session 1B, 2026-11-25).** Its own loader and
  the one games read each read them. Database load, not latency; fixing it changes the reviewed read. Low.
- [ ] **The games check has no rate limit (Stage 1, 2026-11-25).** Pass 1's route; cost only, and the edge hold (above)
  softens it if it holds.
- [ ] **A tab left open past midnight keeps yesterday's "Today" until reload (Stage 1, 2026-11-25).** Likewise a
  tournament awaiting a score confirmation, or with untimed games, can sit in Later today after its games. Low.
  **The midnight half built 2026-12-21 (loose ends Session A, with 3912 part 3; Walk A section E, ledger §712, owed).**
  The "Later today" half stands, so this stays open.
- [x] *(Ticked 2026-12-21: stale record of a skipped run; the release sweep covers it.)* **`check:layout --changed` was not run for Stage 1 (2026-11-25).** Another session's edit to
  `app/[orgSlug]/layout.tsx` widened it to 371 screens, and its sign-in and fixtures have lapsed; the repair signs
  everyone out, so it needs the owner's yes. `/design` checked the Stage 1 screens by capture instead.
- [x] *(Ticked 2026-12-21: one spelling, enforced by the spelling check.)* **"Rainout" and "rain-out" both reach customers (found by `/marketing`, 2026-11-25; not Stage 1's).** The house
  league button says "Rainout" (`lib/league-rainout.ts`); coach copy says "rain-out" (the announcements page and the
  team overview). One spelling per the binding rule; to `/marketing` to pick, then `check:spelling` to hold it.
- [x] *(Ticked 2026-12-21: the plan's words win; only the old drawing differs.)* **The drawing's tab 8 word list says "Rep · {team}" where plan §10 and the code say "Rep" / "Rep · away"
  (2026-11-25).** The plan wins (the team line already names the team, G5); the drawing's list is stale on that one line.

- [x] **`PLAN_PRICING_FACTS.md:128` still says the Rainout is "not built" and must not be advertised (found by
  `/strategy`, Stage 2 drawing, 2026-11-25).** It ships today (the routes gate on `bulk_reschedule`). To `/strategy`;
  K14's ruling corrects it in the same unit if Close a place replaces the Rainout. *(Trued by `/strategy` in Session 2B,
  2026-11-25, with the decision logged in `BUSINESS_DECISIONS.md`.)*
- [x] **A club with no places: the Rainout button now opens "Your club has no places yet" (found building Session 2B,
  2026-11-25; an OWNER CALL, named, not ruled).** K8 (a club with no places opens the Venue library) and K15 (the Rainout
  button opens Close a place) together mean a house league whose games carry only typed places — every club on
  production today has no places — can no longer call off a rainy day from the schedule until it adds its places. Today's
  Rainout does it with typed places. An owner or admin can still close "All our fields" (it needs no place) once the club
  has one place; a house league admin cannot (K1/K15). Built as ruled. Options for the owner: (A) as built; (B) the
  no-places state also offers "All our fields" to an owner or admin; (C) B, and a house league admin may close every
  place from the Rainout button only. Pre-customer, so the reach today is the demos and any trial club.
  **RULED 2026-11-26** (owner: "i agree with the recommendations"), as recommended: the no-places window offers **"All
  our fields"**, settled before the release. Not built. **Who may use it, RULED 2026-11-26: C** (owner: "go with your
  recommendation"): owners and admins, and the house league admin too from the schedule's button. Put to the owner with
  its cost: in a club with no places they could then close fields for every program, which they cannot where places are
  listed. Built with the summary build (§7, "Closed places, summarized"). Settle with the same build (found by /review,
  2026-11-26): at a desk this window opens at the form's one height and then shrinks to the small card. *(Built with Session A, T1, and walked: §578, walk E, 2026-11-27.)*
- [x] **The old Rainout's help is stale until 2C's `/docs` pass (Session 2B, 2026-11-25).** `lib/help-content/house-league.tsx`'s
  Rainout article and its "I pressed Rainout by mistake" FAQ still describe "Email the families now" and "Put all back".
  2C rewrites them to point at the new "Close a place" topic (build prompt 2C step 6). *(Done in 2C, 2026-11-26: both
  rewritten; Put all back is described only for an older held Rainout; the club's guide gained the topic.)*
- [x] *(Ticked 2026-12-21, loose ends Session B: wired: the calendar feeds read it for a postponed house league game (ask 3); the club home keeps its plain "Postponed" as drawn, owner 2026-12-21)* **A server read for house league games' closure words is built and unused (Session 2C, 2026-11-26).**
  `leagueClosureReasons` (`lib/place-closures-server.ts`, 2B) has no caller: the drawing's club home shows a closed
  place's house league games as a plain "Postponed", which is what ships. Remove it, or give it a surface, in a later
  stage. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: built: a closed place's rep game leads with "Needs a new date · " in the coach feed and "Place closed · " in the family and public feeds, a postponed house league game keeps "Postponed · " and names the place)* **Calendar feeds don't carry the rep mark (Session 2C, 2026-11-26).** K9's five surfaces are the screens; a
  subscribed calendar keeps the game at its time until the coach moves it. Named, not ruled. Low. **RULED 2026-12-21
  (loose ends ask 3): mark it** — a closed place's games say so in every feed (coach, house league coach, family, public
  team), in the screens' words; the time stays until someone moves the game. Loose ends Session B.
- [x] *(Ticked 2026-12-21, loose ends Session B: a club page left open asks again when the visitor comes back after a minute away, and the notice's End now rides the same read, owner 2026-12-21)* **A page left open keeps the strip after a Reopen until it reloads (Session 2C, 2026-11-26).** The strip takes
  an ended line down by itself at its end time, but a Reopen is only seen on the next load, as the club notice's
  End now is. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: two presses on one earlier day say the day once)* **The strip's small line repeats the day for a several-day closure pressed earlier (`/marketing`, 2C,
  2026-11-26).** "Posted Fri, Nov 27 at 7:10 a.m. and Fri, Nov 27 at 9:05 a.m. by the club": honest and rare; saying the
  day once is a code change. Low.
- [x] *(Ticked 2026-12-21: stale record of a skipped run; the release sweep covers it.)* **`check:layout --changed` was not run for Stage 2 (Sessions 2B and 2C).** Shared files widen it to the whole
  product, which doesn't run on the dev server. `/design` checked the stage's screens by capture at 390 and 1280
  instead; the release sweep owes the rest.
- [x] *(Ticked 2026-12-21: the door is now an outlined button with the 44 px phone floor, `ClubHubKit.tsx:330`,
  `ClubHub.module.css:21`; Session B measures it on a phone in its walk.)* **The Overview's "Close a place" door is under the phone tap floor (`/design`, 2C, 2026-11-26).** 104 × 26 px:
  it is the club kit's shared text link (`ck.link`, `ClubHubKit.tsx`), the same height as the Overview's other text
  links ("Continue setup", 19 px). A kit-wide fix, not this stage's. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: green on both results, owner 2026-12-21 (the drawing itself differed between the two))* **"Give them new dates" is a secondary button on the close result and the primary green on the Reopen result
  (`/design`, 2C, 2026-11-26).** Check against the drawing's tab 3 and settle one. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: RULED option A on both, owner 2026-12-21, and built: an amber outline on the desk chip with the week's hover words, a ring on the phone dot, and "needs a new date" in the cell's spoken name)* **The coach's month view shows no "Needs a new date" chip (`/design`, 2C, 2026-11-26).** The list and the week
  show it, and the game's sheet carries the note; the month cell is a dot-and-title cell with no chips today. Named, not
  ruled. Low. **Drawn 2026-12-21 (loose ends Session B) and ruled A on both:** the desk month cell deliberately shows
  no state word of any kind, so the outline is its first exception. https://claude.ai/artifact/Q3vgepHBALT7gjs72Fq6Yq
- [x] *(Ticked 2026-12-21: left out by design and pinned by tests.)* **The family app's mark has not been seen in a browser (2C, 2026-11-26).** No made-up family follows the U13
  Ospreys, so neither `/design` nor the walk can reach it; tests pin its words and its rule. A fixture guardian on the
  Ospreys would let a later walk see it. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: real: the same place pressed for a longer stretch shows both lines, so the Reopen window now says what the site will say and keeps "doesn't change" only where the site truly doesn't)* **"Your site doesn't change" can be untrue (Session B and reopen several, 2026-11-27).** When the same place was
  pressed twice for different days. Named, not ruled. Low.
- [x] *(Ticked 2026-12-21, loose ends Session B: the box keeps the last list and says it didn't refresh, with Try again)* **A failed re-read empties the "Closed places" box (reopen several, 2026-11-27).** Low.
- [x] *(Ticked 2026-12-21: the venue is now its own page and its permit rows are not dot-joined.)* **The venue window's permit rows are dot-joined (found 2026-11-27).** Against the no-dots ruling, and visible
  again now the by-venue permit read works. Low.
- [x] *(Ticked 2026-12-23, loose ends Session C: the six bare addresses on our own hosts now go to the FieldLogicHQ home, not permanent. They were a 2026-05-02 pre-multi-tenancy leftover, not a demo shortcut, and nothing in the product links to them. A browser that learned the old permanent redirect keeps it until its cache clears.)* **Bare `/news` (and `/schedule`, `/results`, `/rules`, `/teams`, `/register`, `/admin`) on OUR hosts forward
  permanently to Milton Bats (found 2026-12-01, Stage 4 walk).** `next.config.ts:118-125`, pre-multi-tenancy leftovers:
  fieldlogichq's own `/news` opens one real club's tournament news. Not this project's; route to `/plan`. Low, but a
  browser that learned the 308 keeps it. **RULED 2026-12-21 (loose ends ask 5): stop forwarding** — a visitor with no
  club lands on the FieldLogicHQ home (`/schedule` was already removed 2026-12-18). Loose ends Session C.
- [x] *(Ticked 2026-12-23, loose ends Session C: built. Post announcements covers writing, editing, pinning, removing and restoring site news; emailing teams stays with Send email communications; the composer hides what a member may not do. Owner: site news only.)* **Tournament news: the screen opens on `post_announcements`, every write needs `create_tournaments` (found
  2026-12-01 ◦, `app/api/admin/communications/route.ts:116-117,146`).** A member granted only "post announcements" can
  open the screen and save nothing. Not re-opened by the session; a build re-checks it. Low. **Re-checked and RULED
  2026-12-21 (loose ends ask 4): whoever can post announcements can write tournament news**; creating a tournament keeps
  its own permission. An access change: access-rule checks and a limited-admin walk. Loose ends Session C.

## 10. Words for /marketing

> Customer-visible wording written during a build, settled in ONE `/marketing` pass per stage, before the walk.
- [x] *(Ticked 2026-12-21: the words were applied and S9 was ruled "words as drawn".)* **Stage 5 (drawing, 2026-12-02), read by `/marketing` once and applied on the page** (rulings on S9 still open). Kept:
  "Page opens", "Clicked", "Counting since" (Stage 0), "Not counted", "Nothing was counted in this fiscal year", "No page
  opens yet", "Where your name showed" is now "Pages that named you". Changed: the group "Counting" is "Counted"; "crawlers"
  is "search-engine robots"; the footnote now reads "…the same person opening a page twice counts twice… Each sponsor on a
  page gets that page's full count of page opens… Search-engine robots, ad blockers and repeat visits can change the numbers.
  The counts are not audited and are provided as counted."; the Sponsors tab line is a full sentence ("Page opens and clicks
  have been counted since {date}: {n} clicks so far. The Report tab comes next."); the "not showing" reason for a tournament
  place is "The tournament's plan does not include sponsors on its page" (a /marketing pass words it in the build).
- [x] **Stage 4 (drawing, 2026-12-01), read by `/marketing` once and applied on the page** (the drawing's words are the
  current ones; the build's own pass still runs before the walk). Settled on the drawing: "News", "All news", "Latest
  news", "Show older news", "No news yet.", "Playing now: scores, schedule and news", "Ready to post", "On the site",
  "Drafts and taken down", "Posts the site writes", "Write a post", "Post this win", "Skip this win", "Take it down",
  "Put it back", "Details", "Add from Photos", "Upload photos", "In a News post", "Automatic"; the automatic sentences
  (tab 7); the hint and refusals as `/legal` worded them. **Routed, not ours to change here:** the free Tournament card's
  "Public news posts" (`components/PricingSection.tsx:67`, `PRICING_PAGE_COPY.md` ~778) reads as club News once News
  ships; `/marketing` proposes "Tournament news posts on your public event site", and line 63's "live scores families can
  follow" → "can check" (the follow rule). Lands before News ships, with `/strategy`.
- [x] **Stage 1 (drawing, 2026-11-25), settled by `/marketing` in one pass plus a follow-up for the words the `/ux`
  review added.** Already settled by Stage 0: "Today", "Latest results", "Live now", "N more open now". Kept: "Later
  today" (not "Up next": the band holds the whole rest of the day), "N more live now" / "N more later today" / "N more
  results" with singulars "1 more live now" / "1 more later today" / "1 more result", "Show fewer" (no second line),
  "No score yet" (tournament live rows, and a house league game whose window ended with no score), "Score after the
  game" (a live house league row: there is no running score), "22 games today · first at 8:00 a.m.", context lines
  "House league · U11", "Rep", "Rep · away", "N house league games postponed" (cancelled; "not being played" for a mix;
  singular "1 house league game postponed"), "Moved to Sat, Dec 5" (the Moved pill alone when no date is set), "{season}
  schedule" / "Today, by division", failure title "Games" + "Games can't be shown right now. The house league schedule
  and each team's page still have them." + "Try again". Changed: "N games on now" → **"N live now"**; "22 finals today"
  → **"22 games today · all final"** ("20 of 22 games final" when some were called off; "finals" means championship
  games on tournament pages); "38 finals" → **"38 results"**; the Tournaments card's "Today" → **"Games today"**;
  "Called off" → **"Not being played today"**; the site editor line → **"3 of 20 rep teams show their games on your
  site. Each team's coach chooses this in Schedule visibility."** with "1 of 20 … shows its games", "All 20 …", "No rep
  team shows its games on your site yet." The coach setting is **Schedule visibility: Staff only · Families · Public**
  ("public link" is code only). Option only (G6 · D): "Updated 10:15 a.m." = the last successful check, unchanged by a
  failed one. Run `npm run check:spelling` after the build.
- [x] **Stage 1 (build close, 2026-11-25), settled by `/marketing` in one pass over the shipped words.** About 30 strings
  match the list above. Added for states the drawing did not word: a tournament past its last window with nothing
  entered **"5 games today · no results yet"**; between rounds with some finals **"14 of 22 games final"** (none final:
  "22 games today"); the editor line's **"Both rep teams show their games on your site."**, **"Your rep team shows its
  games on your site."** and **"Your rep team's games aren't on your site yet."**; the failure line for a club with no
  house league link **"Games can't be shown right now. Each team's page still has them."** Kept as ruled: "Each team's
  coach chooses this in Schedule visibility." (`/marketing` floated adding "(Public shows games on your site)"; not
  applied, the ruled words stand). `check:spelling` green.

- [x] **Stage 2 (drawing, 2026-11-25), settled by `/marketing` in one pass.** The full list is the drawing's tab 9
  ("Words"). Changed by the pass: the coach email's subject "Lions Park is closed: U13 Ospreys game needs a new date",
  its body ending "Give it a new date, or cancel it.", its foot in the shipped group-email lines ("{Name} ({role},
  {Club}) sent this. You get it because you're head coach of {Team}. Reply to this email to reach {Name}. Not right for
  you? Reply and tell {Name}."); the coach sheet "From {Club} · Lions Park closed on Sat, Nov 28. Give this game a new
  date with Edit, or cancel it." (never a bare "From the club"); the coach pill **"Needs a new date"**; the public rep
  line Stage 0's **"Lions Park closed · waits for a new date"** under the "Place closed" pill; "Diamond 2 at Lions Park is
  closed today."; "Lions Park is closed tomorrow (Sat, Nov 28)."; "…they still show as scheduled."; "The U13 Ospreys have
  no coach to email, so let the team know yourself." Kept: "Close a place", "Not now" (shipped in 8 files), "Reopen",
  "Place closed", "Closed", "Closed today", "All our fields are closed today." **"Rainout"** one word (6 coach strings
  to change at build). The Reopen line to the coach is a full coach email (same sender, reason and reply lines).
- [x] **Stage 2 (build, Sessions 2B + 2C), settled by `/marketing` in one pass, 2026-11-26.** Everything listed below
  is KEPT except: "The closure didn't reach us…" → **"We couldn't tell if the closure went through. Check your connection,
  then press again: it closes once, however many times you press."** (a lost answer can follow a closure that was made);
  "Don't link them" → **"Don't link"** (the label says "Link it to…" for one game); Reopen's "its head coach gets one line"
  / "their head coaches…" / "The {Team}'s head coach was emailed." → **"coach" / "coaches"** (with no head coach on file
  the Reopen email goes to the team's other coaches; the close side already says this through who is reached); the coach
  chip's hover title → **"The club closed this place. Give the game a new date."** 2C's own words KEPT: "And N more places
  are closed." (N is always 2 or more), "Posted 7:10 a.m. by the club" / "Posted 7:10 a.m. and 9:05 a.m. by the club" /
  "Posted by the club" with " · ends tonight" / " · both end tonight" / " · all end tonight", "All our fields closed ·
  waits for a new date". The help copy for Close a place got three voice fixes (Reopen takes the strip off the site, not
  "it all"; the tool tells the site, house league families and rep coaches, not "everyone"; the coach's email comes from
  the club, not "as the head coach") and one consistency fix ("the day's email limit", not a hard-coded "3 a day").
  **Not applied, with reason:** `/marketing` proposed rewording the window's malformed-request answer "The request was
  not understood"; it is the house string across eight routes and only a broken request meets it, so it stays one
  string. Noted, not changed: a several-day closure pressed on an earlier day words its small line "Posted Fri, Nov 27 at
  7:10 a.m. and Fri, Nov 27 at 9:05 a.m. by the club" (honest, rare; saying the day once is a code change for later).
  `check:spelling` green.
- [x] **Stage 2 (build, Session 2B, 2026-11-25): words the drawing did not word, for 2C's `/marketing` pass** (all in
  `CLOSE_WORDS`, `lib/place-closure-window.ts`, and `COACH_MAIL`, `lib/place-closure-mail-words.ts`): the refusals
  ("Some games changed while the window was open. Nothing was changed. Look again.", "That day has passed…", the draft,
  finished and not-found lines, "The closure didn't reach us. Check your connection, then press again: it closes once,
  however many times you press."); "Link it to …" / "Link all N to …" and, once chosen, "N are linked to Lions Park when you
  close. Families aren't told." with "Don't link them"; "Closing…"; "Close all our fields"; "Rep · N games · marked for its
  coach" and "It is marked for its coach when you close." (a house league admin's count); the rep row for a team with no
  head coach ("Marked, not moved. Its coaches are emailed (it has no head coach on file) and set the new date.") or no
  coach ("… It has no coach to email, so let the team know yourself."); "N practices at Lions Park that day aren't
  changed here."; the result's "Those families were already emailed. Nothing more was sent.", "Some house league emails
  didn't go: their changes are waiting in Changes to send.", "The {Team}'s coaches weren't emailed, so let the team know
  yourself.", "{Tournament} plays today." + "… If it plays at Lions Park, open its Rain delay.", "This closure was already
  made. Nothing more was sent."; Reopen's "N rep games lose their marks…", "N coaches were emailed."; the Venue library's
  row line for several days ("Sat, Nov 28 to Sun, Nov 29 · closed 7:10 a.m. by Dana Reyes · 4 postponed"); the Overview's
  **"Places closed"** card with "Lions Park · reopen from the Venue library" (the drawing names this line, never words
  it); the banner "A closed place on Sat, Nov 28: 4 games postponed, waiting to be sent." and the refusal "These games are
  from a closed place, so they can't be put back. Send them, or give each a new date."; the Rain delay's "{Club} closed
  Lions Park on Sat, Nov 28. Its diamonds are picked below."; the coach email for two games ("Your 2 games there need new
  dates: … Give each a new date, or cancel it."), with no head coach ("You get it because you coach {Team} and it has no
  head coach on file."), with a nameless admin ("Reply to this email to reach the admin at {Club} who sent it." / "Not
  right for you? Reply and tell them.", /legal), and Reopen's subject "{Place} reopened: {Team} game wasn't moved".
  Drawn words changed at build: the multi-day site preview reads "… at once, until the end of Sun, Nov 29." (the drawing's
  "It comes down by itself at midnight Sunday."); the computer table keeps the Rainout's "Time and place" column (the
  tournament and events rows the drawing dropped it for sit outside the table); a multi-day closure lists its games with
  their day in one group per program (the drawing groups by day).
- [x] **Stage 3 (drawing, 2026-11-27), settled by `/marketing` in one pass, then `/legal`'s MUST-FIX wording.** The
  fixed, versioned question words (P5): "{Club} may show photos that include your child, such as team, game and event
  photos, on its website and on its own social media pages. One Yes covers both, and anyone can see them. On the website
  a name is never shown with a photo, and photos are never used on posters, sponsor places, share images or downloads.
  {Club} looks after its own social media posts. Once a photo is public, copies other people save can't be taken back."
  Question "Photos that include {child}, for the {season}" (camp: "at {camp}"; tryout: "Photos that include this player,
  if they make the {team} for {year}" plus "Your answer has no effect on whether this player makes the team. The coaches
  and evaluators never see it."); choices "Yes, {Club} may show them" / "No, please don't"; "A blank answer counts as
  No."; card heading "Photos · optional". Your sign-up: "No answer yet, so it counts as No", saved line "Saved. {Club}'s
  website stops showing photos that include {child} right away, and the club has been told. Posts {Club} already made on
  its own social media pages are the club's to take down. To ask for one, email {email}." Sender's tick: "I took these
  or may send them. The players in them are from this team; anyone else is in the background, not the subject."
  Sender chips (RepChip): Awaiting the club · Kept · On the site · Held ("Not on the site right now. The club is holding
  this photo.") · Taken off · Passed on · Removed. Club: "Pass on all N", "Pass on this one", "Choose this photo",
  "Keep it for later", labels A team photo / A win / A tournament trip / A club event, "Nobody in these photos can be
  recognized: no player, no other child, no adult.", "Record a written answer", "Record a change", "Recorded by {name}",
  "Copy the question", take-down "Want a photo taken down? Email {Club} at {email}". States: "{Club}'s photo storage is
  full (2,000 photos)…", "{file} can't be read, so it won't be sent…", "Videos can't be sent here.", "Clears {date}
  unless it's on the site". Run `npm run check:spelling` after the build; re-run `/marketing` on the shipped words.

## 11. Architectural decisions

- **Decision:** nothing in this project names a child on a public page. **Rationale:** BD 2026-08-01; re-opening it is
  a `/strategy` entry with a consent model, never a side effect of a stage here.
- **Decision:** "the site writes it" means fixed sentence patterns over the club's own data. **Rationale:** the Data
  Terms' promise that a club's information is never given to an AI service.
- **Decision:** the ten ideas share one drawn end state before any one is built. **Rationale:** the owner's
  2026-11-24 instruction; §4.

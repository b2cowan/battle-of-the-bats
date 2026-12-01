# Public tournament pages — the redesign plan

> **Closed by the owner 2026-11-30** (Public tournament pages). What was still open: `../active/TOURNAMENT_FOLLOW_UPS_PLAN.md`.

**Status:** on the board (Owner Morning Brief).
**History (not kept current): Stages 0–6 implemented; Stage 5 owner walk §432 passed 2026-10-31 (60/60 checked, O1–O3 optional and
skipped; both desktop layouts approved as built). Stage 6 manual review completed and owner walk §435 PASSED 68/68
2026-11-01 (Stage 6 closed). Stage 7 (the pay page) committed 2026-11-01 and owner walk §440 PASSED 34/34 the same
day (Stage 7 closed). Stage 1a drawn and ruled 2026-11-02 (§4a); built in four parts, walk §448 published 2026-11-03. All 17 design asks
were ruled 2026-10-27 (§10). Stage 5's eight review corrections remain recorded in §13.**
Logged
2026-10-24 by the owner while walking Club Tier Stage 4d. Codex wrote a first-pass review the same day
(`PUBLIC_TOURNAMENT_SITE_REVIEW_FINDINGS.md` + `_DRAWINGS.html`); this plan is the Claude second review. It keeps
what Codex got right, corrects what the code contradicts, and sets the stage ladder.

- **Hub (the mockups, the walk, the asks):** `PUBLIC_TOURNAMENT_SITE_REVIEW_HUB.html`, published as a Claude Artifact.
- **PM brief:** `PUBLIC_TOURNAMENT_SITE_REVIEW_PM_BRIEF.md`.
- Not a gate on Club Tier. Ask A (the club's Tournaments tab) is Club Tier Stage 4f, committed `f818df35e`
  2026-10-25, and is treated here as existing.

---

## 1. What the owner asked for (record, unchanged)

1. **A review of the public tournament sites**, content and flow.
2. **Mainly: simplify the phone experience.** Text-heavy areas first. "Simplify" does not mean "remove".
3. **Sponsor sections on tournament pages**, as the club now has (Stage 4d).
4. **Tournament → club link as advertising for the club** (Ask B). Ruled 2026-10-24: Ask A (the Tournaments tab
   in the club's top row) is Club Tier Stage 4f; Ask B stays here.
5. Logged finding 2026-10-25 (Club Tier 12a walk E4): the team pay page's date/countdown line printed over the
   page heading, and the tournament sidebar sits beside a payment page.

## 2. What the walk found (Claude, from Codex's captures + the code)

Measured on the demo at 390px (captures in `.probe/public-tournament-review/`, gitignored):

| # | Finding | Evidence | Severity |
|---|---|---|---|
| W1 | **On game day the next scheduled game is about 1,950px down the phone home** (≈2,070px with the demo tour bar). Above it, in order: header, tabs, ticker, follow/share, Live now, "Tournament Day / What To Check Now" + a Full Schedule button, a "Follow your team" card inside a card, four Latest Finals cards, an Event Snapshot of four rows that repeats the sections around it. | capture `riverdale-minor-ball_summer-classic_390.png`; `TournamentHomeContent` render order | Blocks the job |
| W2 | **Empty parts render as large cards.** Before the event, "No announcements yet" and "No upcoming games yet" are each an icon, kicker, title, paragraph and button, about 700px together, and then a "Full Schedule" button leads to an empty schedule. The club frame's rule is the opposite: a part with nothing to show is absent. | `invitational_390.png` | Slows the job |
| W3 | **The same moment has four names.** "Game day" (phone header chip), "In progress" (desktop chip), "Tournament Day" (home heading), and "Live" on the club home for any active tournament, including one three weeks away. The club's 4f Tournaments tab already uses Live now · This weekend · Registration open · Finished. | captures + `app/[orgSlug]/page.tsx:225` | Slows the job; a one-spelling bug |
| W4 | **"Hard on the eyes" is mostly type and ground.** IBM Plex Mono in capitals for the org line, the dates, every tab label, the ticker, buttons and table numbers (38 rules in the schedule styles alone); a near-black ground with lime and 40–60% white text; cards inside cards. These pages are read outdoors, in daylight, on a phone. | spec extraction; Public Face Warm Q6 audit row | Slows the job |
| W5 | **Repetition:** the ticker and Live now show the same two games one above the other; the bottom "Explore" row of buttons repeats the tab row (Rules is already a tab); the Event Snapshot repeats Upcoming and Results. | captures; `TournamentTopTabs` order | Slows the job |
| W6 | **Desktop:** the giant centred hero repeats the name the side rail already shows, and the rail's panel stops partway down the page. | `riverdale-minor-ball_summer-classic_1440.png` | Cosmetic |

### Defects found under the redesign (Stage 0: these are bugs, not design)

| # | Defect | Cause in code | Note |
|---|---|---|---|
| D1 | **A schedule the organizer has not published still reaches families.** The Overview lists every game; the schedule page shows "coming soon"; the team page says 0-0-0 and "No games scheduled yet". | Home reads `getGames(..., {admin:true})` with no publish check (`TournamentHomeContent.tsx:51`); the schedule and scores feeds send every game to the browser and the page hides them (`lib/public-tournament-data.ts:174-189`); the team profile gates on the server (`app/api/public/team-profile/route.ts:57`). The demo seed never sets `scheduleVisibility`, so it defaults to unpublished. | **Codex called this a fixture problem. It is not:** any customer with an unpublished division gets it. The publish gate belongs on the server, in every public read (home, schedule, scores ticker, team profile). Then fix the demo seed. |
| D2 | A game that is live by the clock but has no score prints a lone "–". | `TournamentHomeContent.tsx:322` prints raw nulls | Show "No score yet". |
| D3 | The club home (fallback list for an org with no club site) labels every active tournament "Live", even one weeks away. | `app/[orgSlug]/page.tsx:225-227` hard-codes it; the date-aware chip exists in `lib/club-site-home.ts:33-56` | Use the 4f chip words. |
| D4 | "First pitch in 20 days" is written for one sport. | `TournamentNavStatus.tsx:80`, `TournamentHomeContent.tsx:483, :977`, `Countdown.tsx` | Sport-neutral rule: "Starts in 20 days" / "First game in 20 days". |
| D5 | The standings table pins Team only; the 2026-06-01 ruling pins Team left and PTS right. | spec extraction, `standings.module.css` | Drift from a ruling; fix with Stage 4. |
| D6 | The pay page overlap: **the fix is committed** (`ced733337`, 2026-10-27, a page offset in `TeamPayContent.tsx`), not only in the working copy as Codex wrote. The page still renders inside the full tournament layout (rail, ticker, my-team dock). | `pay/[token]/page.tsx` has no layout of its own | The overlap needs a walk with a real token; the shell is Stage 1. |

## 3. Codex's review: where it holds and where it does not

**Holds (adopted):** the core problem is chrome and repetition before the useful content, not missing information;
keep the event's own structure (header, tabs, the global phone bar, the dock), do not copy the club frame wholesale
(Codex's Direction B, rejected); standings stays a table; the pay link opens a focused page; a club sponsor is not
automatically a tournament sponsor; the host link appears only when a real club page exists; nothing is removed
outright.

**Does not hold:**
1. **D1 is a real defect** (above), and it is the most important thing the review turned up.
2. **The light ground is not "superseding an old dark-ground handoff". It reverses two standing rulings**, and the
   owner should rule it knowingly: Tournament Nav Unification (2026-07-20) says "do not warm-theme tournament pages",
   and Club Tier Stage 4 Ask 1 kept tournament pages "the venue", as a family "would walk into a venue". This plan
   recommends the reversal on merit (§4), but as an explicit ask.
3. **"Warm paper" is a third ground.** Continuity with the club means the club frame's own ground, cards, ink and
   colour roles, not the marketing palette (`#F8F4ED`), which the club pages do not use either.
4. **Codex's drawn header loses the organizer.** A paper header with a small mark gives the organizer's colour almost
   nothing to do, which weakens TH-1 ("the organizer's brand wins"). The venue feeling was always the organizer's
   colour and name, not the darkness. This plan keeps it as a colour band.
5. **The host card at the end of the Overview is the right idea, but too small an answer.** On game day few scroll
   that far, and "Visit the club" is a back link with a bigger button. §6 widens it.
6. **"One sponsor list per tournament, managed separately"** makes a club enter the same business twice. §7.
7. **Empty parts:** Codex shrank the empty cards but kept placeholders ("Games are being scheduled / Check back
   soon"). The club rule is that an empty part is absent.

## 4. The recommendation: the venue keeps its colours, on the club's daylight ground

**One sentence:** a tournament page becomes the organizer's colour band over the club frame's light ground, with the
club's type, the club's white tab row, and the club's footer shape; its own pages, tabs and game-day tools stay.

- **Ground and cards:** the club frame's tokens exactly: ground `#F6F5F2`, white cards with a 1px hairline, ink
  `#1F1B16`, no shadows, no tints. Same tokens, so club → tournament is one place.
- **The band (replaces today's event header):** the club bar's shape, 72px on a phone, logo 44px (or initials when the
  plan allows a mark and there is no logo), the event name in the title face (2 lines max), one line under it: dates
  and the state chip. The band scrolls away; the white tab row (44px) pins, as on the club site.
- **Colour roles:** the organizer's colour goes through the same derivation as the club's (`clubColourRoles`): fill,
  text on fill, ink (4.5 : 1), edge (3 : 1), accent as decoration only. Which colour a club's tournament wears is
  §4a; a standalone paid organizer uses its saved tournament colour; **a free event gets a neutral ink band
  (`#1F1B16`, white text) and no mark**, which keeps the rule that a free event carries no host logo or custom colour.
  Nothing depends on a club existing.
- **Type:** Barlow Condensed 700 for titles, Inter for everything else, sentence case. **No typewriter face.** Scores
  and table numbers use tabular figures (big scores in the title face). This reverses the G4 label system (uppercase
  mono kickers) for public tournament pages; Public Face Warm Q6 ruled that the type is this project's to decide.
- **The organizer's Dark / Light switch goes away** (it is a Tournament Plus option today). That is the cost.

**Why, on merit:**
- These pages are read outdoors in daylight on phones: dark text on a light ground holds up in sun; 40–60% white on
  near-black does not.
- The reason the venue rule exists ("you step into the tournament's own page") is kept by the band: the organizer's
  colour, name and logo are the first 72px.
- The club and its tournament stop looking like two products, which is the continuity ask.
- It removes the separate light-mode token set and the "lift toward white" colour recipe, so tournaments and clubs share
  one colour system.

**What the owner gives up:** the dramatic dark game-day look and the organizer's dark option. If the owner wants that
kept, the fallback is option B in Ask 1 (light by default, dark still offered).

## 4a. Who owns the look: a club's tournaments vs a standalone organizer's (Stage 1a)

Added 2026-10-27 at the owner's question ("can clubs enforce club branding on their tournaments, make it optional?").
Round 1 had assumed it in one line. Census of the code and both admin screens (captures in `.probe/branding-flow/`):

**Today.** The club sets Logo, Colours, Type and Banner on its Public site editor (`LookPanel`, owner or admin; the
public site exists on League Plus, Club and Club · Association). Each tournament has its own Branding page, also titled
"Public site" (owner, admin, or a coach granted the tournament via `manage_branding`): Logo, App icon, Theme
(presets, custom, Dark/Light), Hero banner, Font, Card style. The read rule is already "the tournament's own, else the
club's" for colours, logo, banner and card style (`lib/public-tournament-theme.ts:21-58`, layout :154, :262). There is no
host field, no club policy, and nothing on either screen tells the club its tournaments inherit. Standalone tiers brand
per event by a ruled business decision ("tournament tiers are not orgs-with-a-brand", `BUSINESS_DECISIONS.md:2300`).

**Defects found:**
- **D7, inheritance locks itself off.** The Branding page drafts an unset theme as `'platform'` (`branding/page.tsx:95`)
  and every autosave sends the whole draft (`bodyOf` :109-125), so any save, even a Pages switch, writes
  `theme_preset='platform'` and the club's colours stop applying. The Theme card also shows the platform swatch as
  chosen when nothing is. Stage 0: write theme fields only when the theme changed.
- **D8.** `theme_font` is saved but never read publicly; the org font always applies.
- **D9.** `app_name` is saved but shown nowhere (install prompt and iOS name are fixed); G1 in
  `PLAN_PRICING_FACTS.md` may give it a job.
- **D10.** The tournament share image reads the tournament's raw theme with no org fallback and no plan check.
- Tournament emails (registration, acceptance, payment, schedule) use the plain platform envelope; the club's own
  family emails wear its band (`lib/email-club-identity.ts`).

**Recommendation:**
1. **A club rule, one new row on the club's Public site, "Tournaments"**, built like "Coaches on team pages"
   (`lib/coach-names-policy.ts`), drawn with its shipped parts (BuilderRow, the SendRows radio list, KitDialog
   question): *Club's look by default* (a tournament may choose its own) or *Always the club's look*. It is applied at
   read time and **never writes a tournament's own saved look**; switching back restores each one. *Always* asks first
   when tournaments have their own look today, naming them; the choice does not move until confirmed.
2. **Under the default**, the tournament's Theme card gets a real first choice, "The club's colours", chosen when
   nothing is saved, with a live band preview. Its swatches become the club Look card's control made shared (two-tone,
   double ring), so both screens pick colour the same way. Logo and Hero banner show "The club's logo / banner".
3. **Under "Always"**, the tournament's colour, type, banner and card-style cards give way to one plain lock line, with
   "Change the club's look" only for those who may (absent, not greyed), and the **logo stays the tournament's**
   (recommended; Ask 10).
4. **Standalone (Tournament Plus):** unchanged per-event control, on the club's picker with the preview. Free: the
   existing lock line.
5. **Type:** tournaments use the club's three type looks; the font list goes (it does nothing today). **Card style goes**
   (dark-ground era; the club frame has one card): listed as content that goes. **App name** hidden until it has a job.
6. **Emails and link previews** wear the page's look (club band, event colours, or platform for free). Later stage.
7. **Changing the club's look later** changes every tournament that follows the club, finished ones included; one with
   its own look keeps it.
8. **Hosted by** shows on every club tournament whichever rule applies.
9. **Naming:** the club's "Public site" and a tournament's "Public site" are different screens with one name; a
   `/marketing` question.

**Verified against the code 2026-11-02 (Claude, before drawing), and what it changed.** D7 holds on save but not on
screen (an unset theme still shows the FieldLogicHQ swatch as chosen). D8, D9 hold. D10 is wider: all three share
images (event, team, game) use the tournament's own colour only. New: the Stage 1 band ignores the club's type look
(always Classic); card style still applies under the frame; the frame shows no banner anywhere, so the Hero banner card
would do nothing after Stage 8; the Branding page has no band preview (the separate admin preview shows saved state);
**Tournament Plus reads an organization look it has no screen for** (both reads fall back to the org's colours and
logo; Settings' "Open Public site" door opens to a load failure on that plan); the editor's Home page row already has a
"Tournaments" switch (Stage 4f), so a row of that name collides; Ask 13 differs from the coach-names row's owner-only
gate; "League Plus" is the `league` plan. **Owner rulings 2026-11-02, before the drawing (all as recommended):** the
Hero banner goes; Tournament Plus wears its own look, else the plain FieldLogicHQ look (the leftover org look kept, not
read) and the dead door is hidden; the share images move into 1a (emails stay later, Ask 12). **Drawn 2026-11-02**
(https://claude.ai/artifact/CLC89sru73hTn3hmAXQ46H, source `PUBLIC_TOURNAMENT_STAGE1A_DRAWINGS.html`, /design before
hand-off); **its six asks RULED 2026-11-02, all A:** (1) the rule is a "Tournaments" part at the end of the club's
**Look** row, not its own row; (2) the question before *Always* names ≤ 3 tournaments with their own colours, "(on
now)" first, finished counted, one sentence; (3) a preview of the real band on the tournament's Look card (reverses the
2026-10-10 "drawn mock went" ruling; it must be the shipped component); (4) the club's two-tone, double-ring swatches on
both screens, hex fields for Custom on both; (5) own colours bring the three type looks, starting on the club's;
(6) the card is called **Look**, first after Pages. Build prompt: `PUBLIC_TOURNAMENT_STAGE1A_BUILD_PROMPT.md`.

## 5. The Overview (end state, both states)

**Game day, phone, top to bottom:** band → tabs (pinned) → *My team* (one line when not following: "Follow a team to
see its next game here"; when following: next game, time, field, Directions) → **Live now** (one card per game: teams,
scores, field, Directions) → **Up next** (the schedule's row recipe, 4 rows, "Full schedule") → **Latest results** (3
rows, "All results") → **News** (only when there is any) → **the host card** → **Sponsors** (only when there are any)
→ **footer** → the global phone bar.

- The ticker does **not** show on the Overview (Live now is the fuller copy of the same thing); it stays on every other
  tab.
- **Goes from the Overview, and where each fact still lives:** Event Snapshot (registration → absent once closed;
  today's count → Up next; results → Latest results; field → every game row and the footer); "Tournament Day / What
  To Check Now" heading; the Explore button row (every page is a tab, and the footer lists them); empty News / Upcoming
  cards (absent). The org eyebrow moves from the band to the host card and the footer on a phone, and to the band's
  right side on a desk.
- Measured in the drawing: the first Up next row starts at about 600px (from about 1,950px).

**Before the event:** band (chip "Registration open") → **Register card** (starts date and countdown, "11 of 16 team
spots taken" from data, *Register a team*, one line about the free Coaches Portal) → **facts list** (Divisions,
Where + Directions, Schedule: "Posted before the event" while unpublished, Rules) → **host card** (higher, because
attention is free before the event) → News if any → Sponsors → footer.

**After the event:** champions first (Champions recap), then final standings door, host card, sponsors, footer.

**Every other page (round 2, 2026-10-27):** the whole-screen end state for Schedule (+ its options sheet and a
1280px desk frame), a game's page, Standings, Playoffs, Teams (360px, long name), a team's page, News, Rules (free
event), Register (open + closed) and Champions (pale colour) is drawn on the hub's **Every page** tab, before and
after, with one measured number per page. All drawings are the **phone-browser** view (no app bar; Sign in in the band,
the club bar's plain word); the end-state tab adds one inside-the-app Overview with the bar. What the census of the
shipped pages changed in the drawings, and what the drawings decide:
- **Schedule:** two control rows (division dropdown + the shipped "My games" pill; the shipped Pool play / Playoffs
  sliding track on light + search symbol + the calendar symbol), the shipped day chips, today's finished games folded
  into one "Earlier today" row (new), the live game as a Live now card, rows in the Overview recipe. **No field or
  team filter exists today and none is added. No options sheet:** after the owner's notes (below) it would hold only
  List/Bracket, which goes with the bracket to Playoffs (Ask 15); the Playoffs half lists the playoff games and ends
  with a door to the bracket. The year picker has been switched off on public pages since 2026-06-03 and stays off.
- **Compact Schedule (owner approved and requested build 2026-10-29):** the previous phone row’s 84 px
  time gutter, separate score stack and separate Directions line waste width/height and let wrapped names lose their
  score alignment. At the owner's request, `PUBLIC_TOURNAMENT_COMPACT_GAME_ROWS_DRAWINGS.html` was revised to put time
  top left, division/pool below it, and Final / Live now / Unofficial / Cancelled at the top right. The list has no
  location or maps action; the game page supplies both. Full-width paired team/score lines keep 16 px full names, with
  each score aligned to its own name’s first baseline. Live now retains its green rule. The revised ordinary sample is
  107–108 px at 360/390 in the prototype, with five complete games visible at the screenshot’s scroll position. The
  preview Schedule implements this for regular and live games, sharing one paired team/score presenter. Desktop keeps
  its one-line arrangement, with no location/maps on the list. The Overview, game-page Directions and switch-off body
  keep their existing behaviour. This replaces the original Schedule row/Directions/status-position recipe above;
  verification is recorded in the Stage 3 build prompt and the PM brief carries the outcome/success criteria.
- **Owner direction 2026-10-27 (on round 2): alerts only inside the installed app.** No alerts control on a public page
  opened in a browser, phone or desk (the schedule's Alerts pill, the team page's bell). This replaces, for browsers,
  the Rain Delay A2 placement of the fan bell "on every public tab, mobile + desktop" (`memory/design_decisions.md`).
  Cost named: Android browsers can receive alerts without installing; under this direction those parents install the
  app to get them, which fits §10a ("installing becomes the reason for the bar").
- **A game's page:** when/where + Directions (primary, worded) first; "Final" stops being a round name (today a
  "Final" chip sits beside "Live" on a game in play); no ticker.
- **Standings:** table first, Team + PTS pinned (D5), legend + tie-breakers behind a tap; **the bracket moves to
  Playoffs** (today it lives on Standings, and opens *above* the table once the playoffs start; Playoffs has no bracket
  drawing). Ask 15.
- **Tabs follow content (Ask 14):** News/Rules hidden when empty (today they always show, with an empty card);
  Register a tab while open and Champions a tab from the first title (**neither is a tab today**).
- **Rules:** tap-open sections; the phone drops the jump chips because the closed list is the index (differs from the
  session brief; each section keeps its own link). Desk keeps the chips.
- **The ticker** also leaves the Schedule and a game's page (Ask 17).
- Measured (drawn): Schedule first game row 394px (today: no games, D1); Directions on a game 303px (≈730); Standings
  first row 310px (≈735); next playoff game 270px (≈1,190); Teams 4 of 8 on the first screen at 360px (3 at 390px);
  a team's next game 352px (today none, D1); newest news post 181px; Rules 7 of 9 section names with one open;
  Register form 392px; first champion 136px. The hub prints these from the drawings.

## 6. Ask B: the club as advertising (widened)

The owner's point is that strangers should **find the club**. A link back is not that. What a club can honestly offer a
visiting parent is **what is open right now**: a tryout, a house-league sign-up, the club's teams. The club home
already leads with that list (Stage 4 Ask 3).

**Recommendation, three places, all absent when the organizer has no public club page:**
1. **The host card on the Overview**: club logo tile and name, "Open now at Riverdale: U13 tryouts · House league
   sign-up" (from the club home's own open-now list, nothing typed for it), and a *Visit the club* button. Game day:
   after the results. Before and after the event: right after the register card or the champions.
2. **The footer on every tournament page**: "Hosted by Riverdale Minor Ball Association" with a link. This is the
   continuity piece: the club's footer and the tournament's footer look alike.
3. **Desktop band**: "Hosted by {club} ›" on the band's right side.

A tournament-only organizer (no club site) gets the footer line as plain text and no card. An org with two or more
tournaments but no club site keeps today's link to its tournament list. When the open-now list is empty, the card
reads "Riverdale Minor Ball Association runs teams and programs all year" and the button.

## 7. Sponsors

> **Owner's note with Ask 5 (2026-10-27):** "this applies similar logic to branding, organization can put their sponsors
> there or let their tournament organizers put their own. Tournament organizers not linked to club get their own
> sponsors section." The drawing of that choice (where the organization's choice lives, what a tournament organizer
> sees under each) belongs to Stage 7 and is not drawn yet; the plan gate is still `/strategy`'s.

- **One list per organization, and each sponsor says where it shows:** the club site, and/or chosen tournaments.
  Today's list is the club's (`org_public_site_content.sponsors`, at most 20, no tiers, ended ones hidden). A club adds a
  business once and ticks the tournaments it backs; a tournament-only organizer uses the same list for its events only.
- **Where:** a Sponsors strip at the foot of the tournament Overview, above the footer: the club strip itself (2 tiles a
  row on a phone, equal size, no tiers). Overview only, as the club shows sponsors on its home only.
- **Which plans:** an owner + `/strategy` call. Today a free event cannot show its own host's logo; showing sponsors'
  logos there would look inconsistent. **Lean: sponsors follow the Tournament Plus branding gate**; on a free event the
  editor shows them locked with the plan that includes them. No pricing restated here: see
  `docs/agents/strategy/PLAN_PRICING_FACTS.md`.
- **Needs new work:** where-it-shows on each sponsor, the editor control, an org with no club site getting a sponsor
  list, and the Overview strip.

### 7a. The drawing's rulings (owner 2026-11-27: "I agree with your recommendations", all nine A)

Drawn 2026-11-27 after `/design` (https://claude.ai/artifact/SQ1tENdWT4PD4H3zGA21gP, source
`PUBLIC_TOURNAMENT_SPONSORS_DRAWINGS.html`), from what ships: the club's one sponsor list in Sponsorships, where a
tournament is already one of a sponsor's places (Board Ready Stage 6 asks 1A, 2A, 11A). The rulings, as ruled:
1. **Who puts sponsors on a club's tournament (A):** the per-person control that already decides who changes a
   tournament's public site decides its sponsors too, renamed **"Manage tournament branding and sponsors"**. The owner
   and admins have it on; a staff member starts with it off; it reaches only the tournaments that person opens. **No
   club-wide rule.** This replaces the drawing-prompt's question A (a choice modelled on the look rule): the club makes
   the choice one person at a time, with the control it already has.
2. **A tournament-only organization's list (A):** a **Sponsors** page beside Tournaments in its organization screens,
   the club's Sponsors list and window with only its tournaments to pick in "Shows on"; no deals, packages or invoices
   (display only, as ruled 2026-11-10). Tournament Plus only; on the free plan the page is absent.
3. **What the tournament's card may change on a business already in the list (A):** this tournament's last day, or
   take it off this tournament ("Take it off this tournament"; the business stays in the list). Name, logo and link stay
   with Sponsorships, **except** a business whose only place is this tournament and that has no deal, which stays fully
   changeable from the card. A deal's place is changed only on the deal.
4. **The free-plan lock (A):** the Public site page keeps its own **Sponsors** section, holding one shipped lock line
   ("Your sponsors' logos at the foot of the Overview" + the Tournament Plus chip), under the look's lock line.
5. **Where the strip sits on a computer (A):** full width under both Overview columns, the page's last thing above the
   footer, on every moment (before, game day, after). On a phone it follows the side column's last part.
6. **A tournament's limit (A):** **20**, the club home strip's limit, refused with the home's words ("This tournament
   shows 20 sponsors at most. Remove one, or give one a last day, first."). Ruling 11A (20 is the home's limit only) did
   not have a tournament strip in front of it; this extends the same limit to the same strip.
7. **A finished tournament (A):** its sponsors stay on its Overview until their last day, or for good with none; new
   places can't pick it; the club's list says "finished" ("Spring Classic 2025, finished · no last day").
8. **The club's list at a dozen tournaments (A):** a sponsor with three or more places reads "4 places" in the Sponsors
   tab (one or two keep their names: "The club and Spring Classic 2026"); each place stays its own row in the window.
   Each tournament in the "Shows on" picker gets its dates on the grey line. (Fixes today's dotted caption, which breaks
   the 2026-11-26 list standard.)
9. **The words (A):** one page. The business reads "Your logo on our website (the tournament's page)"; the club's hint
   reads "At the foot of the tournament's Overview, from the day the deal is paid until its last day."; the deal page
   "The tournament's page, until {date}". `/marketing` confirms every new string after the build.

Fixed whatever was ruled (the drawing's last tab): the strip is the club home's own (heading "Sponsors", equal tiles, a
logo contained, the name as text without one, the whole tile a link in a new tab, two a row on a phone, no tiers); absent
when nothing is showing; the Tournament Plus branding gate; a paid tournament deal puts its logo up by itself; the admin
preview shows the strip with its links off. `/legal`: nothing new is collected from a business; a tournament-only
organization now keeps a business's name, logo and link as a club does, so the build checks the privacy policy's
wording covers it. Build prompt: `PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md`.

## 8. The pay page

A focused page: a slim band (the organizer's colour, event name, no tabs), no side rail, ticker, my-team dock, follow
nudge or demo pitch, then the existing pay block unchanged, then the footer without the page list. The overlap fix is
committed (D6); it gets walked with a real token in the same walk.

## 9. Stage ladder

**Structure accepted by the owner 2026-10-27.** All asks are ruled, so no stage waits on a ruling except where named.
Sequenced by dependency and rework risk, never by date.

**Two rules for the whole ladder:**
- **Everything from Stage 1 on is built behind a preview switch** (on for the owner, dev and a preview link; off for
  customers and the public demo) and turned on for everyone once, in the last stage. Why: every page today is built
  from dark-ground colours (light text, lime, faint white borders), so the light frame cannot ship alone without a
  half-converted public site, demo included, for as long as the pages take.
- **One page group at a time, walked before the next starts.** Each stage: a build prompt written from the drawings
  (the whole-screen drawings are the spec; a close-up drawing only for a control the owner has not seen up close) →
  the build, in session-sized chunks with a `/clear` between them → `/review` → a QA walk → the owner walks it on
  the preview → the next stage. Pages that share a rule move together (the bracket move; the tab rule).

| Stage | Covers | Ships to customers | State |
|---|---|---|---|
| **0 · Trust fixes** | D1 publish gate on the server in every public read + demo seed; D2 "No score yet"; D3 the club fallback chip; D4 "Starts in"; D7 the Branding page writes the theme only when it changed | **Yes, on its own** (no visual change) | **Go (Ask 7).** Build prompt: `PUBLIC_TOURNAMENT_STAGE0_BUILD_PROMPT.md` (two sessions). **Part 1 (D1) committed `7e5a6eff0` + `bf95ebacd` 2026-10-27**, /review done, walk §406 ✅ 14/14 2026-10-27; prod impact read-only 2026-10-27: no customer event (only the demo). **Part 2 (D2–D4, D7) committed `f8525e019` 2026-10-27**, /review done (its three missed live-score surfaces fixed in the same commit), walk §407 ✅ closed on the owner’s word 2026-10-27 (C4 + D2–D6 not exercised on dev); prod read-only 2026-10-27: 0 of 6 tournaments on branding plans carry an accidental platform theme. **Stage 0 is built; next = the Stage 1 build prompt.** **Follow-up (owner 2026-10-27, its own step):** the database still lets the public key read every game, and the live bracket refresh relies on it — a permission change with `/db`, planned separately |
| **1 · The frame + readable baseline** | Ground, band, tab row, type, colour roles (club / paid standalone / free), state words, footer with host line, the app bar by where a page is opened (Sign in in the band in a browser), desk band + rail on light; **every page's current content made readable on light, no layout change**; the preview switch itself. **The ticker:** restyled here (shared chrome), and the owner's Ask 17 note is due here: propose better versions (e.g. a soft scoreboard) before building it | Behind the switch | Ruled (Asks 1, 2, 8, 16, 17). **Build prompt written 2026-10-27:** `PUBLIC_TOURNAMENT_STAGE1_BUILD_PROMPT.md` (four sessions; Part 2 draws the ticker options for a ruling before Part 4 builds it). **Part 1 (the switch, the frame on a phone) committed `21dac8e87` 2026-10-28. Part 2 (the desk, the footer, the admin preview) committed `b7639fe83` 2026-10-28**; ticker options drawn 2026-10-28 (https://claude.ai/artifact/8rt2PdvZEV617tdrDDG35H); **ticker RULED 2026-10-28: F's behaviour in D's look, an × only** (build prompt Part 4 step 2). **Part 3 (the readable baseline A: Overview, Schedule, a game, My Team, Register) committed `d2b80b61a` 2026-10-28. Part 4 build (the ruled ticker; readable baseline B: Standings, Playoffs, Teams, a team, News, Rules, Champions) committed `e01043e2c` 2026-10-28**, owner checked on dev. **`/simplify` committed `03edd08d0`, `/review` committed `5dbf3cd91` + `27de6a895` 2026-10-28. Walk §417 written 2026-10-28** (https://claude.ai/artifact/73Yqc3B8Wg5UuQWLSzTpEh), **walked 40 of 40 PASS 2026-10-28** (D3 the installed app and E5 the pay page were optional and skipped; the pay page is walked at Stage 7). **Stage 1 is built and walked.** "Live now" after a champion is crowned: ruled 2026-10-28 to change, placed in Stage 2. Next: Stage 2's build prompt (the Overview) or Stage 1a's (who owns the look), owner's choice |
| **2 · The Overview** | Game day, before, after; absent beats empty; ticker off; host card. **Builds the shared parts** later pages reuse: the game row, the Live now card, the tap-open row, the door row. **The band stops saying "Live now" once a champion is crowned** (owner, 2026-10-28; found by Stage 1's /review: the club's one status rule ignores the crown, so the last day still reads "Live now" after the final). **RULED 2026-10-28: the word is Finished, and the club home and the club's Tournaments tab move with it** (one rule: the word and the Current/Past sorting together) | Behind the switch, **except the crowned word on the club home, the club's Tournaments tab and the org fallback list, which ships with Part 1** (owner, 2026-10-28) | Ruled (Asks 3, 4, and the crowned word). **Build prompt written 2026-10-28:** `PUBLIC_TOURNAMENT_STAGE2_BUILD_PROMPT.md` (four sessions; Part 1 asks the owner the two "Live now" questions, builds the moment helper and the shared parts; Parts 2–3 the three moments and the host card; Part 4 review + walk). **Part 1 committed `c42a38cd2` 2026-10-28:** the crowned word; the moment helper (today's Overview finished rule, exactly, pinned by a case table and a guard on the old copy); the shared game row (scheduled and finished faces, desk one-line form from 1,024 px), Live now card (reuses the club pages' DirectionsLink), section heading (the drawing's "Full schedule" / "All results" are heading links, not door rows) and door row; the club's Open now list moved unchanged into one shaper the host card shares, with a host-card read that asks the access question itself (uncached per request, like the club home: deadlines turn over at the club's midnight); fixtures add Cedar Valley (before, registration open) and Pinecrest (crowned on its last day). **The tap-open row is not built: no Stage 2 frame draws one; Stage 4 (tie-breakers) builds it.** Edge recorded: a game rescheduled after the final keeps the body on game day while the crown makes the band say Finished (the layout's crowned rule already disagreed the same way). **Follow-up: the finished rule is still copied in six places** — the layout's `effectivelyFinished`, `lib/entity-follow-status.ts`, `isTournamentInProgress` (live polling: Schedule, Standings, Teams, `usePublicTournamentLive`), Standings' status-only `isCompletedTournament`; rewiring them to `lib/tournament-moment.ts` is its own reviewed change, not Stage 2's. **Following RULED 2026-10-28 (owner, on the two-option drawing https://claude.ai/artifact/MrhxuF7RtD7nLUCK8iCEFE, which it supersedes): following lives in the installed app only, never a browser; the Overview carries "Follow this tournament" and nothing else (no follow-a-team line, nothing in the band); a team is followed on its own page** (§10a). **Part 2 committed `705c63cdf` 2026-10-28:** game day on a phone, the frame-on Overview as a new body (Live now, a "Playoff picture" door while the bracket is set in place of the undrawn "The Bracket Is Set" hero, Up next 4, Latest results 3 with "All results" opening the Schedule, News only when any, "Follow this tournament" inside the app only); a held-back schedule on game day with nothing to list says so in one sentence rather than a blank page; the ticker off the Overview by its own page list (Stage 3 edits it); the follow strip and the new line share one behaviour. Delivers the band-crowding ruling's held Q2 (Share once: the band's Share on every page, the Overview's first row Follow alone). Owner checked on the fixtures; measured at 360/390: first Up next row 467 px with one game live and the playoff door (272 px with nothing live; ≈1,950 today) **Part 3 committed `f5c90ce11` 2026-10-28:** before the event (one Register card: start, countdown, "10 of 16 team spots taken · U11 and U13", the button, the free Coaches Portal line; then the facts list, the host card, News), after it (the champions first, a Final standings door, the host card; no News), the host card on all three moments (the club's logo tile and name, its own Open now list, Visit the club; absent when the organizer has no public club page; plain text in the admin preview), and the desk's two columns from 1,024 px. Calls: the spots count is accepted teams (the old rule) and follows the Teams page's visibility, capacity never private; with sign-ups off or closed the card keeps the start and countdown with no button; the Portal line says "Just following along? You don't need an account" (no ☆ promise in a browser); after the event the band's Share replaces "Share results"; a round robin with no champion gets a Game results door. The tap-open row stays unbuilt (Stage 4). Measured on the fixtures at 360/390/1280: no sideways scroll, no tap under 44 px. **Part 4 committed `059590351` 2026-10-28** (/simplify and /review done; no Critical or High found). Fixed in it: the club's Tournaments-tab availability check now honours the crown (a club with Past tournaments off could be shown an empty tab that opened not-found), and a tournament with no start date shows its games on game day instead of a Register card. **Walk §423 written 2026-10-28** (https://claude.ai/artifact/5G6UycK8BorJYqMQjvejox; 49 steps in 11 parts; fixtures Cedar Valley, Pinecrest, Lakeshore and `.probe/stage2walk/walk.mjs withhold \| unwithhold \| crown \| uncrown \| closesite \| opensite \| show`). **Owner calls recorded, not decided:** (1) the Register card says "Starts {the event's start day}" but counts down to the first game, which can be later (showing the first game's day made Hamilton-Wentworth read "Starts Sun, Nov 1" under a band that says Oct 30 – Nov 1, so it was reverted); (2) an invite-only event with a public Teams page showed an accepted-team count on the old Overview and shows none on the Register card; (3) the crown stamp is set when every playoff game that exists is terminal and one division has a decided final, so a game added or rescheduled afterwards leaves the band on Finished while the body is game day (the layout's crowned rule disagreed the same way); (4) "N of C team spots taken" counts accepted teams (the old rule) while the Register button counts pending teams too, so a nearly full division can read "14 of 16" beside "Join the waitlist". **Calls RULED 2026-11-19 (owner, all four as recommended, "build them"):** (1) the Register card says **"First game {day}"** when the first timed game (the countdown's target) is on a later day than the start, and "Starts {day}" otherwise (the 10-28 attempt printed the first game's day after the word "Starts", which read wrong under the band's dates; the new word says what the day is); (2) an invite-only event with a public Teams page lists **"Teams · N teams"** in the facts, after Divisions, a door to the Teams page (none at zero); (3) **the band follows the body:** a crowned tournament with a game still to play (any division's game still scheduled) reads Live now, not Finished, on the band, the club home, the club's Tournaments page and tab, the tournament shell and the rules PDF; the stamp is never written (it guards the champions alert), the tournament loaders read it with one games read asked only of a crowned active tournament; past its last day or completed by the organizer it is Finished as before; (4) "N of C team spots taken" counts **every registration that is not rejected** (what turns the button into "Join the waitlist"), never past the total; with no capacity the line still says "N teams accepted". Built the same day, reviewed and committed 2026-11-20 (the review's one point, left as is: the Branding page's Look card preview still reads Finished in this edge case, because the admin tournament list loads its own way); unit tests and guards pass (586 + the status test), typecheck clean on these files, lint 0 errors, spelling clean. No browser check yet; the dev server needs a restart first (shared loaders changed). **Browser check ✅ 2026-11-20 (owner): all four calls; they go out with the next release.** **Stage 8 debt:** the champions recap is still duplicated (the new body, the old banner, the Champions page); the host card's club reads are uncached per request; five moment flags are returned for Stage 3 and read only by tests. **Stage 2 is built; walk §423 owed.** Next: Stage 3 (`PUBLIC_TOURNAMENT_STAGE3_BUILD_PROMPT.md`, written 2026-10-28) |
| **3 · Schedule + a game's page** | Two control rows; day chips; finished games fold; the Playoffs half; no ticker; where/when + Directions first on a game | Behind the switch | Ruled (Ask 17). **Build prompt written 2026-10-28:** `PUBLIC_TOURNAMENT_STAGE3_BUILD_PROMPT.md` (four sessions; Part 1 asks the owner four open questions: My games in a browser, "All divisions", the bracket door's target while the bracket is still on Standings, the bracket slot words; and draws the states the hub skipped: the pinned notice, Cancelled, Unofficial, Notes, stakes variants, no map link, a held-back schedule). **Part 1 committed `dda844ef3` 2026-10-29:** owner rulings: My games + the calendar symbol installed app only, All divisions first, the bracket door points at Standings ("On the Standings tab") until Stage 4, "Semifinal 1 winner" words, the "Updated" line on the live card dropped; the states drawing ruled as recommended (https://claude.ai/artifact/Uva6kyqJLZFzVTwP2GKQwE); the switch plumbing, the extended shared game row and the ticker off the Schedule built. The prompt carries the rulings and a Part 2 kick-off. **Part 2 committed `68acfe331` 2026-10-29:** the switch-on phone Schedule and admin preview branch; two control rows, day chips, confirmed finals fold, live cards in time order, shared status rows, pinned notices, search, deep links and live replacement. Placement standings stay above playoff games; the bracket door follows the ruled Standings target. Tests and owner fixture checks are recorded in the build prompt. **Part 3 + Part 4's `/simplify` and `/review` fixes committed `5f2e3a81a` 2026-10-29:** preview game page leads with when/where and primary Directions, then the score and facts; desktop Schedule controls and rows share one line from 1024 px; the game page puts facts in a second column. Shared stakes matching is exact within a division/bracket for new pages; the old body retains its text. The new game refresher detects derived live-state changes and removal from the public feed as well as score edits. Added reversible Lakeshore fixtures and four layout states. Validation and owner fixture checks are recorded in the build prompt. **`/simplify` and `/review` (four lenses) done 2026-10-29; four real defects fixed in the same commit:** Earlier today re-closed itself 2.6 s after a deep link opened it, "Up next" printed on every date and above past unscored games, pool playoff headings repeated per time slot, the day strip's active chip was not centred on first load; the switch-off Schedule and game page proved unchanged. Accepted limits (30-second clock, out-of-order polls) are listed in the build prompt's "Part 4 progress". **Walk §426 written 2026-10-29** (https://claude.ai/artifact/AsXYKM4Zn7SaquC4UtEo3F; 75 steps in 13 parts, including the deep-link step that watches Earlier today stay open); **walked ✅ 74 of 75 on 2026-10-29** (A11, L1, L2 optional, skipped; E1, the game-page stop check, unticked with E2–E10 passing; no defect, no owner call). Stage 3 closed. Next after it: Stage 4 (Standings + Playoffs, where the bracket lands and the door is re-pointed in one edit) or Stage 1a (who owns the look) |
| **4 · Standings + Playoffs** | Team + PTS pinned (D5); legend and tie-breakers behind a tap; **the bracket moves to Playoffs** (one stage, so it is never on both or neither); next game first; "How seeding works" behind a tap | Behind the switch | Ruled (Ask 15); owner accepted the five Part 1 recommendations and the drawing revised with Claude. **Parts 1–3 implemented 2026-10-29/30:** pinned phone Standings, filtered feeds, next game/champion first, the bracket on Playoffs, both doors moved together, remembered division and desktop from 1,024 px. **Part 4 manual cleanup/review completed 2026-10-30:** Fit corrected on phones, unused filter wrapper removed, all-held-back fixtures added; 452 focused tests, lint and standard full-project typecheck pass. Part 3 measured 27 layout pairs; Part 4 checked Fit/full-screen/readable names at 360/390/1280. **Owner walk §428 prepared:** PUBLIC_TOURNAMENT_STAGE4_WALK.html (59 steps, 14 parts), **Walked ✅ 59 of 59 on 2026-10-30 (§428):** every part PASS; I2 (desktop arrangement) ruled "Approved as built"; M1/M2 optional skipped; Part K ticked 3/3 with no verdict chosen. Stage 4 closed; commit of its working-tree delta owed. The existing demo import failure prevents a demo verdict. Details and review anchor: PUBLIC_TOURNAMENT_STAGE4_BUILD_PROMPT.md, Parts 1–4 execution. Next after the walk: Stage 5 (Teams/following) or Stage 1a (look ownership), owner’s choice. |
| **5 · Teams + a team's page** | Grouped rows, next game first; following and Calendar inside the installed app only | Behind the switch | **Parts 1–3 implemented 2026-10-30; cleanup and review 2026-10-31. Owner walk §432 PASS 60/60 checked on 2026-10-31**, optional O1–O3 skipped; both desktop layouts explicitly approved as built. The separate team Share was removed on the owner's direction. **Eight review findings corrected 2026-10-31**; implementation and verification are in §13 below and the ledger. The minimal held-back direct-link exception is preserved. **Follow-up retained:** a visible failed-refresh sign remains outside Stage 5 as ruled. |
| **6 · News, Rules, Register, Champions** | **Tabs follow what there is** (one rule, one stage); rules as tap-open sections; register card + the form unchanged; the champions recap | Behind the switch | Ruled (Ask 14). **Build prompt written 2026-10-31:** `PUBLIC_TOURNAMENT_STAGE6_BUILD_PROMPT.md` (four sessions). **Its two open calls ruled 2026-10-31 (both as recommended):** the Champions tab/page wait for the whole tournament to be Finished, matching the Overview's existing `PublicChampions` trigger; the Register tab disappears the moment there is no live Register/waitlist button. **Part 1 handoff checked and Part 2 implemented 2026-10-31:** News retains its body; Rules uses one-open sections, desktop chips/dialogs, section links and a final resources section. Verification and the pending owner phone check are recorded in the build prompt's Part 2 execution. **Part 3 implemented 2026-10-31:** Register CTA/tab behaviour verified without editing its body; Champions adopts the shared cards, result doors and Share results, with inert admin-preview doors. The inherited tournament share image now follows the finished/results gates under the preview switch. Marked Stage 6 clones cover completed, partial, held-back and registration states; measurements also corrected preview-only free-event promotion geometry. Verification and the retained Register inline-link limitation are in the build prompt. **Part 4 completed 2026-10-31:** manual cleanup and full Stage 6 review corrected first-paint rail disagreement, re-withholding after a crown, the empty-unpublished-division gate, and stale Register input. Shared tab facts now have one helper; redundant context fields were removed. 315 tests, full typecheck, focused lint/static checks and eight final layout pairs pass. **Owner walk §435 published privately:** [66 steps / 16 parts](https://fieldlogichq-stage6-owner-walk.b2cowan.chatgpt.site), source `PUBLIC_TOURNAMENT_STAGE6_WALK.html`; review `PUBLIC_TOURNAMENT_STAGE6_REVIEW.md`. **Owner walk §435 (amended to 68 steps, five walks) PASSED 68/68 on 2026-11-01 — Stage 6 closed.** Implementation committed `295ebce8a` 2026-10-31 (all parts combined). Next build: Stage 7 or Stage 1a, owner’s choice. |
| **7 · The pay page** | The focused page (§8); walk the 10-25 overlap fix with a real link | Behind the switch, **except Part 1 step 0** (the installed app stops keeping an offline copy of a pay page: ships on its own, on the owner’s yes) | Ruled (Ask 6). **Build prompt written 2026-11-01:** `PUBLIC_TOURNAMENT_STAGE7_BUILD_PROMPT.md` (two sessions; Part 1 draws the states the hub skipped with six asks A1–A6 and builds a real-link fixture; the focused page branches per chrome piece through one path rule, routes not moved). **Part 1 built 2026-11-01:** step 0 (the offline-copy fix) built on the owner’s yes and committed on its own 2026-11-01; the states drawing published after `/design` (https://claude.ai/artifact/Hag6q9kkPzHiYKkRh1A1fS), **eight asks A1–A8 RULED 2026-11-01, all as recommended** (the review added A7 title size → 20 px and A8 the Refund policy link’s 44 px tap height); the real-link fixture (`--pay-page`) and the focused-page rule built. Detail: the build prompt’s Part 1 execution block. **Part 2 built 2026-11-01; Parts 1–2 committed 2026-11-01 (step 0 its own commit first):** the focused page to the ruled drawing (slim band, short footer, one gate for every piece that goes away, “Team payment” heading at 20 px, the A1 contact line, A2 broken link, A6 one 640 px column, A8 tap height); measured on every fixture state at 360/390/1280 (no sideways scroll, no tap under 44, band 52 + 3, first Pay button above the fold at 390); `/review` found the offline-copy fix missed a club’s own web address, fixed in step 0; layout check entry `pubt-pay-focused`. **Walk §440** (https://claude.ai/artifact/4ioawHQVFheWCkR76LpRCd) **PASSED 34/34 2026-11-01** (J1 optional reset skipped; a real test-card payment through Confirming to the receipt) — **Stage 7 closed.** Detail: the build prompt’s Part 2 execution block and ledger §440 |
| **8 · On for everyone** | Remove the switch and the dark-ground code it kept alive; `/docs` (the help guides mention the dark/light switch and the public pages); `/demos` (the demo's story); one release | **Yes** | — |
| **9 · The game-order rule** | A game cannot start before a game it depends on, and the tournament schedule editor **blocks the save** (owner, 2026-10-29: found on the phone Schedule, where a Championship read between two Semifinals; the Stage 3 test seed is already fixed, real organizers are not covered). Enforced on the server for every door that sets a time (edit, bracket editor, drag, bulk move, generator); the editor names both games. Work is admin-side, not a public page, so it is last and does not wait on the switch | **Yes** (its own release, or with Stage 8) | Ruled (block, not warn). **Investigated 2026-11-18** (plan *Findings*: the dependency is text, not a link; the order check ran on the server only for the rain delay, scoped wrong; every door listed). **Drawn 2026-11-18** (https://claude.ai/artifact/E1VdDfwpmfEiiR3Re3pPQM, source `BRACKET_GAME_ORDER_RULE_DRAWINGS.html`, after `/design`): **all twelve asks RULED 2026-11-18, as recommended**: "after" = after the earlier game ends; only a save that creates a new problem is refused; the timeline refuses while dragging; both games wear an "Out of order" chip drawn like a double-booked pair; pool play counts, division-wide; a changed default length is refused; a multi-bracket division's pickers name the bracket; scripts and the demo's refresh are not held, a build check keeps every writer behind the rule. **Build prompt written 2026-11-18:** `PUBLIC_TOURNAMENT_STAGE9_BUILD_PROMPT.md` (three sessions: the rule on the server; the screens; review + walk). **Built 2026-11-18 to 19 in three parts:** Part 1 the rule on the server (`459fefc4b`: one pure rule, every door refuses, a build check keeps every writer behind it; 22 of 22 direct-request checks on dev); Part 2 the screens (`975661b1e`: the "Out of order" chip on both games, the health row, the Filter row, the drag and move-sheet refusals, the game window's red lines, the bracket editor's split, the rain delay, the length windows, layout entries, help). **Part 3, 2026-11-19:** `/simplify` and `/review` (four lenses) ran; two real defects fixed (the event default-length refusal never reached its red line; putting a cancelled game back through the scoring screen skipped the rule), and the bracket editor now judges pool play and a new game's length as the server does, the playoff generator ends pool play by each pool game's own length; the layout check measured ten schedule screens at 361, 768 and 1440 with no new findings (the move-order entry had never opened until its clock and tap were fixed); the walk is published (QA ledger §544, 50 steps in 8 walks, 3 calls for the owner: https://claude.ai/artifact/4ivXmnzL9yYjGhPejxhE8Q); the Part 3 fixes are committed `8fa4fe00c` (2026-11-19, on the owner's word). **Owner walk owed.** Open, each its own item (listed in §544): double-elimination names that collide, the day missing from some "way out" sentences, the event settings Save not all-or-nothing, scoring a Grand Final can reinstate a cancelled second final, oddly written dates and times sent directly are read as no date, the build check's gaps. No migration, no switch; its own release. Plan + rulings: `BRACKET_GAME_ORDER_RULE_PLAN.md`, brief `BRACKET_GAME_ORDER_RULE_PM_BRIEF.md` |
| **10 · Printable rules (PDF)** | A "Download rules" button on the public Rules page (the owner marked its place on a screenshot 2026-11-01: the right end of the "subject to change" line) and a branded, print-ready PDF of the same published rules, for people attending who want paper or an offline copy. **Built 2026-11-18 (see State).** The drawing covers: the page itself (letter size, still readable in black and white), the tournament's or club's branding by the Stage 1a rule, the header and footer, each section with its icon and its numbered rules, how a long section runs onto a second page, the downloads list (printed as readable text, not bare links), and a "rules as of {date}" stamp with the live page's address, because rules change after printing. | **Yes.** Stage 8 has shipped, so there is no preview switch: the numbers and the download reach customers on the release that carries them (every public tournament page with a Rules page changes). No migration | **Added 2026-11-01 (owner). Drawn 2026-11-18** (https://claude.ai/artifact/9XhPUDPn9BZ7XipjVAym67, source `PUBLIC_TOURNAMENT_STAGE10_RULES_PDF_DRAWINGS.html`; round 2 after `/design`): **all twelve asks RULED 2026-11-18, as recommended:** A1 the file prints what the page shows (narrowed to U11: every division's rules plus U11's, U11 in the header, the desk button "Download U11 rules"); A2 numbers on the page AND in the file (section number on each row and window title, 3.1 on points, following the organizer's order); A3 the stamp is the download time on the tournament's clock + the "subject to change" sentence + the live address, no new data; A4 a code on page one only, ~2 cm, opening the Rules page on every division; A5 the kit's 8 mm colour bar + headings in the colour, a colour too pale for type (under 4.5:1 on white) prints its headings black, rules black; A6 the kit's built-in face; A7 a link prints its address, an uploaded file says "A file on the Rules page" and points at the code; A8 the public download only; A9 "U13 only" beside a division-kept heading, in the file only; A10 on a phone the bare download symbol at the note's first-line end, read aloud "Download the rules as a PDF"; A11 the shared footer untouched (its ISO date is a TODO chore for every PDF); A12 the division bar as it ships (the *Later · Light-frame touch-ups* row). **Build prompt written 2026-11-18:** `PUBLIC_TOURNAMENT_STAGE10_BUILD_PROMPT.md` (three sessions: the file and its public route; the page; review + walk). Its Part 1 step 0 holds two owner calls the drawing did not ask: **G1** does a free tournament get the download (every PDF today sits behind the paid `pdf_exports` feature; a gate, so `/strategy` logs it) and **G2** what the numbers count (recommended: the whole published book, so a narrowed page keeps the same numbers). The drawing corrected three premises of this row: the page's points are bullets, not numbered (A2); nothing records when a rule last changed, so the stamp can only be the download time (A3); and "club look or the tournament's own" is already ruled by Stage 1a, so A5 asks only how much colour prints. `/design` added A10 (a phone's second action is the bare symbol, standard R11 exception), A11 (the kit footer prints an ISO date) and A12 (the division bar's old styling). Needs: Stage 6's Rules page (built) and Stage 1a's look rule for which branding prints. **Asks the drawing puts to the owner:** (1) the whole rulebook or "just my division's" (the page already filters sections by division); (2) club look or the tournament's own; (3) whether the date stamp and a QR code to the live page print; (4) public Rules page only, or also an organizer's copy for the umpires' binder. **Standing constraints (not asks):** the file reads through the same publish gates as the page (a Rules page that is off, or a section held back, never prints: Stage 0's D1 lesson, a new public read must not be a side door); the existing PDF documents' pipeline and its `check:pdf` gate are reused rather than a second PDF tool; the drawing goes through `/design` and is shown as a Claude Artifact. **Built 2026-11-18:** Part 1 (the file, its public address, the shared band's long-name wrap, the PDF check's new document) committed `c186ef351`; Part 2 (the numbered page, the download button and the phone's bare symbol, help) committed `0f8e84659`; Part 3 (`/simplify`; the four-lens `/review`, whose fixes are listed in the ledger section; the layout entries `pubt-rules-open` and `pubt-rules-narrowed`; the fixtures `.probe/s10-rules-walk-fixture.mjs`; the walk) written 2026-11-18 and committed with this row. **Walk §542 published (https://claude.ai/artifact/A8MSGvJPWYMdYj1Ud6Mfqn), 8 walks, 49 steps, owner walk owed.** Departures from the drawing, recorded: no "Preparing…" state or failure line (a plain link cannot know when a file arrives); the phone symbol stays inside the column. The review fixed: a failed divisions read printing a held-back section (now a 503), emoji and non-Western letters garbling a whole line, a bad logo staying missing, the phone's offline cache keeping a copy. Open to the owner: the shared per-visitor limit a caller can dodge, the page's own failed-read behaviour, the old "Division:" bar's two low-contrast spots (A12). |
| *Side · 1a Who owns the look* | §4a: the club rule (a part in the club's Look row), the tournament's Look card under each case with a real band preview, type looks on the band, card style / Dark/Light / font / banner / app name go, Tournament Plus plain, the share images, the dead Settings door; D7's screen half, D8–D10. Starts after Stage 1 (its preview uses the new band) | Behind the switch, **except** the share images (fetched without the switch; ruled into 1a 2026-11-02) and the Settings door fix, which ship with the stage | Ruled (Asks 9–13; 3 asks + the drawing's 6 asks 2026-11-02, all as recommended, §4a). **Drawn 2026-11-02** (https://claude.ai/artifact/CLC89sru73hTn3hmAXQ46H). **Build prompt written 2026-11-02:** `PUBLIC_TOURNAMENT_STAGE1A_BUILD_PROMPT.md` (four sessions: the rule and the read; the club side; the tournament side; review + walk). **Built:** Part 1 `4c2efbce6`, Parts 2 + 3 `cb9e17d3b` (2026-11-03); Part 4 `/simplify` + `/review` done 2026-11-03; **owner walk §448 published 2026-11-03, owed** (https://claude.ai/artifact/TvSWNwXPmJgZ7jviS5pdys). Owner calls and prod counts owed: see the build prompt's Part 4 record |
| *Side · Sponsors* | §7 + the owner's Ask 5 note (organization's sponsors or the organizers' own, like branding); the plan gate is `/strategy`'s first. Any time after Stage 2 | With Stage 8 | Ruled (Ask 5); the choice is not drawn; gate owed (tied to Board Ready Stage 6 on 2026-11-10). Design kickoff prompt written 2026-11-20: `PUBLIC_TOURNAMENT_SPONSORS_DESIGN_PROMPT.md`, **on hold (owner 2026-11-20): waits for Board Ready Stage 6, the club's sponsorships**, which decides the gate and where a sponsor's logo shows. **Unblocked 2026-11-22 (Stage 6 asks 1A, 2A, 11A); drawn 2026-11-27 from the shipped sponsor list (a tournament is one of a sponsor's places), after `/design`** (https://claude.ai/artifact/SQ1tENdWT4PD4H3zGA21gP, source `PUBLIC_TOURNAMENT_SPONSORS_DRAWINGS.html`): **all nine asks RULED 2026-11-27, as recommended (A)** (§7a). Build prompt written 2026-11-27: `PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md` (four sessions). **Part 1 (the strip on the Overview), Part 2 (the tournament's Sponsors section on its Public site page) and Part 3 (a tournament-only organization's Sponsors page) built, reviewed and committed on dev 2026-11-27** (`/simplify` + `/review` each; the walk fixtures, the access rule and the commits are recorded in the build prompt). **Part 4 built, reviewed and committed on dev 2026-11-27:** step 0 (a failed read of a person's tournament limits fails closed, owner ruling 2026-11-27) committed `d3ba26c88`; the club's list at scale (rulings 7–9), the `/marketing` pass and the four guides committed with this row; owner walk ledger §585 (https://claude.ai/artifact/2FEGjxq7p2NEzUNjocfEpq) **PASSED 46 of 46 on 2026-11-27**; the deal windows' tournament dates (the walk's call 1, ruled A) built on dev 2026-11-28, looked at and marked complete by the owner 2026-11-30; `check:layout` on the Sponsors screens run 2026-11-28, the sponsor window's two entries committed `78302a6b7`, sign-ins repaired, all seven screens re-run, the window's two tap-size findings (add a place, the "Deal" link) fixed and re-run clean (results in the build prompt's Part 4 notes) |
| *Later · Emails and link previews* | Ask 12: they wear the page's look | Own release | Ruled (Ask 12). Share images shipped with Stage 1a. **Emails drawn 2026-11-28 after a code census, `/legal` (`docs/agents/legal/CASL_TOURNAMENT_EMAIL_LOOK.md`) and `/design`** (https://claude.ai/artifact/XoAHFvBHaZPk8NtaJaeH7C, source `PUBLIC_TOURNAMENT_EMAIL_LOOK_DRAWINGS.html`): **all 11 asks RULED 2026-11-28, as recommended (A)** (owner: "yes to all 11"; recorded in `memory/design_decisions.md`); the look's build waits for its own go; **build prompt written 2026-11-28: `PUBLIC_TOURNAMENT_EMAIL_LOOK_BUILD_PROMPT.md` (three sessions; its one owner call RULED 2026-11-28: a Tournament Plus event with no colours wears the page's navy band, A)**; ask 9 (the promotion out) built on dev the same day (both blocks and their links gone from the results email; guard `tests/unit/tournament-results-email-no-promotion.test.ts`). **Built: Parts 1–2 committed `2ccdb39a1` (2026-11-28); Part 3 (the reply line, the words, the close) in the commit that carries this line (2026-11-29).** Part 3's two owner rulings (2026-11-29): replies follow the settings page (the chosen contact, else the owner, the dropdown's default; switch off → the public contact, else no one), and with no contact the accepted and declined emails name none. Walk §596: https://claude.ai/artifact/S18Aehdizp9V6bwdbDidNG (`PUBLIC_TOURNAMENT_EMAIL_LOOK_WALK.html`), **PASSED 38 of 38 on 2026-11-30** (the ledger §596 lists what it left out). Found before drawing: the emails follow the page's band by its own rule (a club tournament with its own colours wears them, not "the club's band" as Ask 12 was summarized); the team fee receipt, refund and pay links already wear the organization's saved look with no plan check or club rule (a Tournament Plus event's receipt wears the look ruled never shown, 2026-11-02); **`/legal` MUST-FIX, live, independent of the look: the results-finalized email's two FieldLogicHQ promotions (`lib/email.ts:850-859`) are most likely a promotional email with no unsubscribe, against the Data Terms and Privacy Policy (ask 9)** |
| *Later · Light-frame touch-ups* | Pieces the light frame kept in their older styling, ruled to wait rather than ride another stage: the Rules page's "Division:" bar (small pills, shared with other public pages; Stage 10 A12, owner 2026-11-18) | Own release | Listed 2026-11-18; not drawn |

After each built stage: `/review`, then a QA walk; `/docs` and `/demos` run once, at Stage 8 (the public pages do
not change for customers before then), except Stage 0, which checks the help guides for the countdown words.

## 10. Asks for the owner (ranked by how much they change)

> **RULED 2026-10-27 (owner, paste-back from the hub): every ask 1–17 as recommended**, with two notes, verbatim in
> substance: **Ask 5** — sponsors follow branding's logic: the organization can put its sponsors on its tournaments or
> let its tournament organizers put their own; an organizer not linked to a club gets its own sponsors section (§7).
> **Ask 17** — when the ticker's stage comes, propose better versions of it, visually or functionally ("maybe like a
> soft flashing scoreboard"); something to review for enhancement. Logged in `memory/design_decisions.md` 2026-10-27
> with the rulings this reverses (Nav Unification, Stage 4 Ask 1, G4, Stage 4 Ask 8's tournament half, the Rain Delay
> A2 bell for browsers). The options below are kept as the record of what was offered.
>
> **Options reviewed 2026-10-28:** revised proposal recommends a quiet 44 px followed-team score line on tournament pages (D); zero strip with a live-count tab badge and optional installed-app score alerts is the no-space alternative (E). F (today's results fading in one at a time) was added after it. **Ruled 2026-10-28: F's behaviour in D's look, an × only** (build prompt Part 4 step 2). See `PUBLIC_TOURNAMENT_TICKER_OPTIONS.html`.

1. **The ground.** A) Light for every tournament, the organizer's colour as the band; the dark/light switch goes
   *(recommended)*. B) Light by default, dark still offered to paid organizers. C) Keep dark; fix only order and type.
   Reverses Nav Unification's "do not warm-theme tournament pages" and Stage 4 Ask 1's venue carve-out (its reason is
   kept by the band).
2. **The type.** Retire the uppercase typewriter labels on public tournament pages; club type everywhere
   *(recommended)*. Reverses G4 for these pages.
3. **The Overview order** in §5, the ticker leaving the Overview, and empty parts absent *(recommended)*.
4. **Ask B as §6:** host card with the club's open-now list + footer line + desk band link *(recommended)*, or
   Codex's card at the foot only.
5. **Sponsors:** one list with where-it-shows *(recommended)* vs a separate tournament list; and the plan gate, routed
   to `/strategy`.
6. **The pay page** as a focused page *(recommended)*.
7. **Stage 0 goes now**, ahead of the design rulings, because D1 shows families a draft schedule *(recommended)*.
8. **One set of state words:** the 4f chips (Live now · This weekend · Registration open · Finished) on the band, the
   club home and the club's Tournaments tab *(recommended)*.
9. **The club's rule for its tournaments** (§4a): a two-choice club setting, default "the club's look unless a
   tournament chooses its own" *(recommended)*; or always the club's; or no club rule.
10. **Under enforcement, the event logo stays the tournament's** *(recommended)*, or the club's logo too.
11. **Retire what doesn't fit or does nothing:** club type looks for tournaments, Card style goes, App name hidden
    *(recommended)*.
12. **Emails and link previews wear the page's look**, a later stage *(recommended)*.
13. **Who sets the rule:** the owner and admins who edit the club's Look *(recommended)*, or the owner only.
14. **Tabs follow what there is** (round 2): News and Rules hidden while empty; Register a tab while registration is
    open; Champions a tab from the first title, second after Overview *(recommended)*; or only hide News/Rules; or
    today's tabs.
15. **Where the bracket lives** (round 2): on Playoffs under the next game, Standings ends with a door to it
    *(recommended)*; or always below the Standings table behind a tap; or as today (above the table once playoffs start).
16. **The web app opened in a phone browser** (§10a): nothing extra, the page behaves like a website and back returns
    *(recommended)*; or a thin "Back to FieldLogicHQ" line; or keep the app bar when opened from the web app.
17. **The ticker** (round 2): also off the Schedule and a game's page, kept on Standings, Playoffs, Teams, team pages,
    News, Rules *(recommended)*; or off the Overview only (round 1); or everywhere.

## 10a. Raised by the owner 2026-10-27, after round 1

- **The end state covers only the Overview.** Round 1 drew the Overview (game day, before, desk) and the frame. The
  end state should show **every public page as a whole screen**, before and after, so the cumulative result can be
  judged before any stage is ruled: Schedule, game detail, Standings, Playoffs, Teams, team page, News, Rules,
  Register, Champions, pay. Detailed controls stay with their stages (3–6). **Drawn 2026-10-27 (round 2), hub tab
  "Every page"; see §5.**
- **The app's phone bar on club and team pages (proposed follow-on, not ruled).** Tournament pages keep the platform
  phone bar (Home · Scores · Sign in signed out; Home · Scores · Account signed in; Chat hidden while paused). Club pages
  dropped it (Stage 4 Ask 8), so a parent on a team page has no bar. The owner's direction: this is where parents sign in,
  see their kids' schedules, follow teams and tournaments, and later talk to the coach. Claude's read: the real question
  is **where a parent lives on a phone**, not one footer.
  - *Claude's first proposal (withdrawn the same day):* no bar for strangers on club pages, the family bar for
    signed-in visitors. **The owner's objection holds:** a stranger who arrives from the app loses the way back, and
    club → tournament (both public pages of one club) would make the bar appear and vanish, which is the very
    discontinuity this project removes.
  - **Owner's refinement, same day — DIRECTION ACCEPTED by the owner 2026-10-27 ("I think this is the right
    direction"); the sub-points below are not ruled: the bar follows WHERE the page is opened, not which page it is.** In a phone browser, club and tournament pages are a website: no app bar on either (consistent between
    them; Stage 4 Ask 8's reason holds). Opened inside the installed app (today the installed FieldLogicHQ web app;
    later the store apps), every page has the app bar. Claude's read: workable and better than both earlier shapes.
    Technically, an installed web app can be recognized by the page itself as it first draws (the "standalone" display
    mode), so there is no flicker; a store app identifies itself when it opens pages. Nothing detects it today: new work,
    small. What it changes and leaves open:
    - It **also takes the bar off tournament pages in a browser**, the half of Ask 8 that kept it ("where Scores is the
      point"). Sign in then moves into the band, as on club pages; the tournament's own scores are on its Overview.
    - **The web app opened in a phone browser** (Discover, Scores, Account) keeps its bar; tapping into a club or
      tournament page from there leaves it, and the browser's back is the way home. Accepted as a website's normal
      behaviour, or the owner may want a "back to the app" line in that case.
    - **A club's own web address (Stage 4e)** is a different address from the app, so inside the installed app a club
      page must open on the app's address to stay in the app; the club's own domain is the website.
    - **Installing becomes the reason for the bar**, so the install prompt's place and words matter more (and stay out of
      the next-game and payment jobs).
    - Owner walk needs both: a phone browser and the installed app.
  - *Superseded intermediate proposal:* one bar on every public page (club, team, tournament), the same
    tabs everywhere, changing only with signed in vs out. Signed out: the way back to the app, Scores, Sign in. Signed
    in: the family's own home (kids' schedules), Following, Chat when it returns, Account.
  - **Two things to settle with it.** (1) It reverses Stage 4 **Ask 8** (no platform phone bar on club pages) and, if the
    first tab opens Discover, **Ask 2** (no Discover on club pages). Their reason was that a club's paid site sends nobody
    to our directory; that is a positioning call (is the club site the club's own website, or the door into the
    family app?), worth logging with `/strategy`. (2) **The first tab cannot be called "Home" on a club page**: the club's
    tab row already has a Home that means the club. Name it for what it opens; words to `/marketing`.
  - Height: band 72 + rule and tabs 48 + bar 64 = 184px at rest on a 667px phone, the same as tournament pages and
    inside the Nav Unification budget. *(Under the accepted direction, in a phone browser: band 72 + rule and tabs 48 =
    120px at rest, 48px pinned; inside the app add the 64px bar. Drawn round 2: the browser Sign in is the club bar's
    plain word at the band's right end; inside the app the band drops it because the bar carries it.)*
  - **Not a dependency of this project:** Stage 1 draws the bar as a shared slot, so a later change to its tabs costs
    no rework here.
- **Following lives in the installed app only (RULED by the owner 2026-10-28, at Stage 2 Part 2):** *"following should
  only be on the app version, not web or mobile web … we can remove following a team from the front page and just put
  the follow this tournament there with nothing in the header, follow a team can be on the specific team pages only. We
  don't need too many stars scattered around our app."* Built on the Overview in Stage 2 Part 2. **Carried to later
  stages (not yet built):** in a browser the follow controls on the Teams list, the Schedule's team picker, a game's
  star, the team page and the My-team bar go (Stage 3: Schedule and a game; Stage 5: Teams and a team's page); the team
  page keeps following a team inside the app. **Open for Stage 3:** the Schedule's *My games* switch (in its drawing)
  needs a followed team, so it has nothing to show in a browser. **Open with Ask 16:** nothing tells a browser visitor
  that following exists in the app. Families who followed from a browser keep the follow on the device; nothing is
  deleted.
- **Review the app's own phone pages (Home/Discover, Scores, Following, Account) against the product's formatting**
  (owner note, after this project). Recommended to run as part of the family-bar project above, since the bar decides
  what those pages are.

## 11. Needs new work

- Server-side publish gate across the public reads (Stage 0).
- Tournament colour roles from `clubColourRoles` for a tournament's own saved colour; the neutral free band.
- The band component for tournaments (the club bar's shape with event content) and a pinned white tab row.
- A tournament footer (event contact, page list, host line, credit).
- The host card's open-now list for a tournament page (reuse the club home's query).
- Sponsors: where-it-shows, editor control, an org without a club site, the Overview strip.
- A focused layout for `pay/[token]`.
- Fixtures: a free standalone event, a paid standalone with a custom colour, a pale colour, a long name, a long
  schedule, an empty event.

## 12. Engineer pointers

Layout `app/[orgSlug]/[tournamentSlug]/layout.tsx` (dark default at :125, rail :321, ticker :323, dock :343);
`components/public/TournamentHomeContent.tsx`, `ScheduleContent.tsx`, `StandingsContent.tsx`,
`TournamentTopTabs.tsx`, `ScoreTicker.tsx`, `MyTeamDock.tsx`, `TournamentNavStatus.tsx`, `Navbar.tsx` (event header);
`lib/public-tournament-theme.ts`, `lib/themes.ts` (`ensureLightTint`), `lib/tournament-branding.ts`;
club frame `components/public/ClubFrame*.tsx|css`, `ClubBar`, `ClubFooter`, `ClubSponsors`, `OrgSectionTabs`,
`lib/club-colour-roles.ts`, `lib/club-site-home.ts`; host link `lib/module-entitlements.ts:109-136`; sponsors
`supabase/migrations/353_the_clubs_sponsors.sql`; global phone bar `components/consumer/ConsumerNav.tsx:455-462`.
Rulings: `memory/design_decisions.md` 2026-06-01 mobile remediation, TH-1, G3/G4, Nav Unification (2026-07-20),
The Flip amendment, Stage 4 Ask 1 / Ask 8.

## 13. Stage 5 acceptance and review corrections · 2026-10-31

The owner returned §432 PASS with 60 of 60 checked. Optional installed-app steps O1–O3 were skipped; K1 Teams
desktop and K2 team-page desktop were explicitly approved as built. On the same date the owner requested that
all eight outstanding review findings be resolved. The original walk acceptance is separate from these corrections.

| Finding | Correction |
| --- | --- |
| 1 · Missing start time crashes sorting | Future-game and result sorting accepts database-null start times; an untimed game reads Time TBD. |
| 2 · Combined-pool playoff spot | Preview profiles use `standingsAdvancing`, the same ordered, per-pool/combined cut as Standings, with its visibility and played-game checks. |
| 3 · Standings off still exposes records on Teams | The preview hand-off removes the standings rows; Teams omits record/place and returns to alphabetical ordering. Schedule visibility is honoured too. |
| 4 · Qualified team falsely finished | Unfilled, undecided playoff slots produce a pending moment: the Teams row says next game to be confirmed; the team page omits No more games. Unknown advancement is treated conservatively, without promising qualification. |
| 5 · One/deleted pool disagrees with list groups | One pool ranks the whole division; a deleted/unassigned pool ranks Awaiting assignment. Subtitles and the standings door no longer name a nonexistent group. |
| 6 · Stored browser follow affects competition pages | Schedule and Standings disable follow hydration/subscriptions outside the installed app. Schedule's synchronous initial selector is also gated. Stored follows and explicit division preferences are retained. |
| 7 · Held-back opponent doors and share image | Published competition feeds and profile games blank nonpublic side IDs. Preview Schedule and game refreshes use the filtered feed; game-page/score-share names and team links check the published divisions. The bracket passes those divisions through. A held-back team uses the generic share image while preview is on. The approved minimal direct-link exception is retained. |
| 8 · Clock waits for network | A separate local timeout wakes at kickoff and live-window end using each game's resolved duration. It also catches up on visibility changes, independently of the unchanged 30-second profile poll. |

The separate team Share remains removed on the owner's 2026-10-31 direction. The runner-up keeps its drawn
state without the extra No more games line. Development fixtures were left as the walk left them.

Verification and the required dev-server restart are recorded in `OWNER_QA_LEDGER.md` §432. Browser verification
of these corrections remains owner-owned; the original 60-step walk result is not represented as a new walk.
The next main build is Stage 6; Stage 1a remains the permitted alternative.

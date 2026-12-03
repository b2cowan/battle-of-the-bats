# FieldLogicHQ — Pricing Page Copy

**Status:** Live — Phase 2/3 audit amendments applied 2026-05-27  
**Original draft:** 2026-05-12  
**Last updated:** 2026-05-27  
**Supersedes:** Previous three-tier + module add-on strategy (initial draft, no longer on disk)

> ### ⚠ History — Founding Season closed 2026-10-26 and removed from the product 2026-11-20; not live copy
> ### ⛔ THE FOUNDING SEASON OFFER IS CLOSED 2026-10-26 (`BUSINESS_DECISIONS.md` 2026-10-26, "The Founding Season offer closes early")
> The sign-up window ended at the **end of October 25, 2026**. Every Founding Season line in this document is **history**.
> Do not put any of it on a surface again: no "free through", no "$0", no "sign up by", no "2027 season free". New
> sign-ups see list prices, and Premium has **no trial**. The live site already shows its closed state (walked in §150).
> The `/pricing` FAQ dropped the Founding question rather than answering it. **Removed 2026-11-20** (`BUSINESS_DECISIONS.md` 2026-11-19, owner; plan `FREE_LEAGUE_AND_FOUNDING_REMOVAL_PLAN.md`): the billing page's free-season words, the lock lines' `Free for you
> through {date}` and the `founding_*` emails are gone with the code. The three accounts that held the comp now carry ordinary
> staff-given free time through September 30, 2027, and read as any free-time account does (the free-time words, not the Founding canon).

> ### ⚠ AMENDMENT 2026-12-02 — the free Tournament card's "Public news posts" is now "Event announcements" (owner, `BUSINESS_DECISIONS.md` 2026-12-02, Decided)
> A name only: the same public news page on the event's site, nothing added or removed. It ends the clash with club News
> (League Plus and both Club plans). Live in the Tournament card's list and the billing page's plan list ("Event announcements and basic team email").
> ⚠ **Watch (flagged to the owner, word kept as ruled):** the Tournament Plus card says "targeted announcements" (the email tool) and the free
> card's next line is "Basic team/contact email", so "announcements" now names two different things within a few lines. The pricing page's compact list is
> the same list (`PricingSection.tsx`), so no other surface repeats the old words (searched 2026-12-02: home page, `/for-tournament-organizers`,
> `/pricing`, README: none).

> ### ⚠ AMENDMENT 2026-11-19 — "free" comes off the coach MARKETING doors (`BUSINESS_DECISIONS.md` 2026-11-19, "'Coach a team' opens the PAID Premium Coaches Portal sign-up…", owner, Decided)
> "Coach a team" opens the **paid Premium** sign-up (chooser card, Get started menu, coach demo button), and a coach gets the
> free Basic Coaches Portal **by registering a team for a tournament**. So **no coach marketing surface says "free"**
> (home coach cards and the "One platform. Every role." line, /for-coaches, the /pricing coach card and FAQs, the chooser,
> the menu), and **/pricing's coaches band shows Premium only, with no Basic strip**. **Door-from-a-tournament copy keeps
> "free".** Where this document states a live coach line with "free", it is **superseded by this note until `/marketing`
> rewrites it**: the "standalone free teams" definition below (Basic = the free floor for tournament participants; **standalone
> free teams are no longer promoted**), the homepage coach badge `Free to start · no credit card` (**now `Available now`**,
> W41's paid-plan word), and the live credit-card FAQ answer in Section 9 (**drop "The Basic Coaches Portal is free with no
> time limit too."**). The Basic Coaches Portal itself, its name and its free status are unchanged. The historical amendment
> blocks further down (e.g. the 2026-07-26 two-family framing) are history and are not rewritten.
> **OPEN (owner, not decided):** the tournament page's "Set up your team — free" banner and the coach hub's "Start a free team
> home" button open the paid checkout today; copy for them waits on the owner's ruling.

---

### 🆕 The on-sale pages, S3b: the selling sections, the home page's "old way" cards and "module" off the marketing pages — RULED 2026-11-20 (owner: *"accept"*, all five calls as recommended; `/marketing` batch pass; plan `CLUB_ON_SALE_PAGES_PLAN.md` §S3b, mockup `HOME_REPLACES_CARDS_MOCKUP.html`, source words `CLUB_ON_SALE_COPY.md` §M). No price, trial length, tax word or team count is typed: each comes from `PLAN_CONFIG` / `lib/plan-trial-line.ts`. **Supersedes** W65, W66, W69, W70 answer 6 and W71 in `CLUB_ON_SALE_COPY.md` where they differ, and every "module" word below where it describes what a customer buys.

**Home, "What it actually replaces"** (both states; eyebrow **"The old way"**, heading kept). The tag names today's habit; the body is the habit, then what takes its place. Cards 1–4 show on their own plan's live gate; cards 5 and 6 only while League Plus or Club is open (card 6 when **either** is). Order with all six: 1 · 5 · 2 · 6 · 3 · 4.

| # | Tag | Body |
|---|---|---|
| 1 | **The phone call after every game** | Coaches crowd the scorekeeper's table to ask who plays next, and parents text you for the score. Enter it once, and the event page's scores, standings and bracket update on their own while the games are on. |
| 2 | **The registration inbox** | Teams email their entry, you copy it into a spreadsheet, and you chase fees one reply at a time. With Tournament Plus, teams register on your event page instead. You approve them, record what's been paid, and remind every team that still owes in one step. |
| 3 | **The group text** | The roster is in a group text, the lineup in a notes app, and the team's fees in someone's head. The Premium Coaches Portal keeps all three in one place and emails your families from it, whether or not your club uses FieldLogicHQ. |
| 4 | **The tryout clipboard** | Paper score sheets, a name on every page, and a late night adding it up. Check players in on your phone, give helpers a link to score on bib numbers without signing up, and watch the ranking build as scores come in. |
| 5 | **The registrar's spreadsheet** | Registration is a form, the answers land in a spreadsheet, and "she wants to play with Maya" gets matched by eye. Families register on your season page and get an email back. Friend requests reach you as suggestions to confirm before the draft. |
| 6 | **The permit in an email thread** | The field permit is a PDF in someone's inbox, and the mix-up turns up at 8:00 a.m. on a Saturday. Keep each permit's field, days and hours in one place, and a game set outside them gets a note as you schedule it. |

⚠ **Never** "Names stay hidden until you choose to show them" on card 4 (blind is the helper's, the head coach sees every name: owner 2026-08-26). Never "the moment you enter them" on card 1 (the pages refresh on a timer). Card 6's last clause is cut back if the game screen does not show the note.

**"Module" leaves the marketing pages** (the pricing promise "No modules to buy separately" makes the word read as an add-on):

| Where | Words |
|---|---|
| Home, how-it-works step 1 (closed) | …League Plus and Club can be added when they open. |
| /for-clubs heading over the four cards (and the plan article's steps headline) | **Four jobs. One platform.** |
| /for-clubs line under it | Club is the complete operating system for established clubs: every program, every role, one sign-in. |
| /for-clubs note under the cards | Club includes house league in full. If your club runs a house league alongside rep teams, you don't need League Plus as well. |
| /for-clubs card 02 (plan article) | …season-wide parent messaging. Club includes all of it, with no separate plan to buy. |
| Club "Included" list (page + in-product plan panel) | **Accounting: the club's ledger and expense tracking** · **Rep teams: tryout registration and roster management** |

**/for-clubs card 03** (plan article): title **"Coaches run their team. You run the club."** Body: **"Every coach gets a Premium Coaches Portal for roster, lineups, documents and team budget. You see each team's roster, schedule and results, what it owes the club, and the cash it holds. Lineups and the team's own books stay with the coach."** Never "org-wide visibility" (the club sees ONE cash figure per team: owner 2026-11-06).

**Home, the same claim fixed:** the Club tagline **"The board runs the club. Coaches run their own teams."**; the Club bullet **"Each team's roster, schedule and results, and what it owes the club"**; the coach-band line **"…The board sees every team's roster, schedule and results. Coaches run the rest."**

**W65 · /for-clubs hero:** **"Coaches run their team. You run the club."** / **"One place for house league, rep teams, tournaments and the club's books. Coaches run their own teams; the board handles registration and the club's money."**

**W66 · /for-clubs "old way" cards** (tag style, one family with the home cards; the tryouts card is out):

| Tag | Body |
|---|---|
| **The treasurer's three spreadsheets** | Team dues in one, club fees in another, the bank statement in a third, and a best guess when the board asks where the money went. One ledger and a budget checked against what was actually spent give the next treasurer an answer. |
| **The registrar's inbox** | Registration is a form and an inbox: confirmations by hand, a spreadsheet to cross-check, the same email all month. Families register on your club's page, and you accept players, run the waitlist and email every family from one screen. |
| **The coaches' group chat** | Rosters live in personal phones and lineups in notes apps, and you hear how a team is doing when a coach mentions it at the AGM. Each coach gets a Premium Coaches Portal, and you can read every team's roster, schedule and results. |
| **The contact list in someone's Drive** | The contact list is in a personal Drive and the roster in someone's spreadsheet, so next year's board starts from nothing. Here the books, the families and last season's setup belong to the club, and the next volunteer picks up from there. |

**W67 · the pictures and their words** (owner re-ruling 2026-11-21, replacing the 2026-11-20 screenshots and their caption "These are the product's own screens…"): each card carries an **old way → answer drawing**, and **no line sits under the cards**. The owner's pick for that line, "Walk the real screens in the demo.", was subject to the `/marketing` and `/legal` reads, and both cut it: the two demos are a tournament and a coach's season, so nobody can walk a house league or the club's books. It comes back only with a demo that shows those screens. The words inside the drawings (old way → answer · the quiet line), as read by `/marketing` and `/legal` the same day:
- /for-clubs 01 **A PAPER BRACKET → THE LIVE BRACKET** · "scores as they go in" (a person enters a score; never "as the games end")
- /for-clubs 02 **THREE TOOLS → ONE SEASON** · "registration to standings" · rows **REGISTRATION · DRAFT · GAMES · STANDINGS** (enrolment is "registration", never "sign-up")
- /for-clubs 03 **ASK EVERY COACH → EVERY TEAM** · "roster · results · owing" · the old-way bubbles "roster?" and "paid yet?"
- /for-clubs 04 **THREE SHEETS → ONE LEDGER** · "checked against the bank statement" (never a bare "the bank": there is no bank connection)
- /for-leagues 01 **AN INBOX → ONE LIST** · "approve · waitlist · decline" (the pitch deck's drawing, unchanged)
- /for-leagues 02 **A PRINTED LIST → THE DRAFT** · "pick order or a draw"
- /for-leagues 03 **DONE BY HAND → THE STANDINGS** · "updated with every score"
- /for-leagues 04 **REPLY-ALL → ONE MESSAGE** · "from one screen" (never "to every family": a family that opted out of club email is skipped)

No drawing names a plan, a price or a person. **Open owner question from the same reads:** /for-leagues card 04's own title, "Tell every parent in one message.", and its body's "every registered family" over-claim in the same way the cut sub-line did; the card words were out of scope for the picture change and are unchanged.

**W69 · "What each person at your club gets"** (both states): President **"One place for the whole club."** / "House league, rep teams, tournaments and the books behind one sign-in. Give each board member their role, and take it back when someone steps down." · Treasurer and Registrar as in `CLUB_ON_SALE_COPY.md` W69 · Coaches **"A Premium Coaches Portal for every coach."** / **"Roster, lineups, schedule and team budget for every team you give a portal, with no per-team fee. The team's books stay with the coach."** · under the cards **"Taking this to a board meeting? The plans and prices are on one page."** link **"See every plan and price"** (no "trial": the section shows while closed).

**/pricing, the closed Club door (built in S3b, the same claim as card 03; owner call C1 of walk §552):** "…Coaches manage their teams; you see each team's roster, schedule and results without the constant check-ins." (was "you get the visibility…").

**W70 · Questions a board asks:** answers 1–5 as in `CLUB_ON_SALE_COPY.md` W70, except answer 4 reads **"…and if you cancel, we don't refund the unused part."** (`/legal` 2026-11-20: the Terms refund the unused part when WE end a plan), and its closing **", or ask us for a full copy"** shows only once the data terms page is published. The section renders only while the legal pages are published. /pricing shows answers 1–4 under the heading **"Switching, your board and your families' information"**, between **"Plans and billing"** and **"Getting started"**. Answer 6 (open only), /for-clubs: **"Club is {annual} a year or {monthly} a month, {plusTax}. It covers up to {Club team limit} teams with a Premium Coaches Portal, with no per-team fee, and house league teams are unlimited. Club · Association covers up to {Club · Association team limit}."** /for-leagues answer 6 unchanged.

**W71 · paths between audiences:** /for-coaches card **"Is your club considering the Club plan?"**, link **"Copy a link for your club"**, then **"Link copied. Send it to your club's board."** · /for-tournament-organizers **"Already running tournaments here? Start League Plus from Plan & billing. Your events, teams and staff stay where they are."** (Club the same) — **in code** (On-sale pages S4 Part 4, 2026-11-22; `lib/plan-cross-sell-words.ts`): the last line of the League Plus and Club cross-sell cards, each only while its plan is open AND the move from Tournament Plus onto it exists (the guard test takes the move away and the line goes); "Plan & billing" is the link, through the plan's start door (a signed-in owner lands on their Plan & billing, a visitor gets the door's sign-in).

---

### 🆕 The Club team limit — the unit is "teams with a Premium Coaches Portal", and house league is unlimited — RULED 2026-11-19 (owner: *"I agree with your recommendations"*; `/marketing` main session; decision logged in `BUSINESS_DECISIONS.md` 2026-11-19). **Supersedes** every bare "Up to 15 teams" / "16 to 30 teams" / "How many teams does your club run?" below.

**The rule.** A label never defines the limit. The limit counts **the teams a club gives a Premium Coaches Portal**, whatever the club calls them (rep, select, all-star, travel, development; every type counts the same). **Not counted:** house league teams (unlimited on Club and Club · Association), teams entered in the club's own tournaments, archived teams. The list of labels appears once, beside the definition, never as the definition. "Rep teams" stays as the module's name in a feature list ("Tournaments, house league, rep teams and accounting"); it is never the unit of the limit.

| Surface | Words |
|---|---|
| Plan step heading (Club door) | **How many teams will have a Premium Coaches Portal?** |
| Line under it | **Rep, select, all-star: whatever your club calls them. House league teams are unlimited.** |
| Club card | **Premium Coaches Portal for every coach on up to 15 teams, no per-team fee** · **Unlimited house league teams** |
| Club · Association card | **Premium Coaches Portal for every coach on 16 to 30 teams — no per-team fee** (house league carries from "Everything in Club"; "— no per-team fee" added 2026-11-20 to match the Club card) |
| Pricing and billing lists (no Association card beside them) | **Premium Coaches Portal for every coach on up to 15 teams, or up to 30 on Club · Association — no per-team fee** · **Unlimited house league teams** |
| FAQ ("How does the team limit on Club work?") and the for-clubs page | **The limit counts the teams you give a Premium Coaches Portal, whatever you call them: rep, select, all-star, travel. House league teams are unlimited. Archived teams and teams entered in your tournaments aren't counted.** |
| Start door (Start a club) | **…Choose Club or Club · Association by how many teams will have a Premium Coaches Portal. House league teams are unlimited.** |

**⚠ "Unlimited" is a promise.** Revisit before any house league size-based price, player meter or fair-use cap. (The free League floor, which capped at 8 teams per season, was retired 2026-11-19, so house league is unlimited on every plan that carries it.) **Do not** write "unlimited" about tournament teams or anything else: only house league was verified.

---

### 🆕 The on-sale pages, Part 0 (the S1 words) — RULED 2026-11-18 (owner: *"I agree with all 33 recommendations"*; `/marketing` main session; source of record `docs/projects/active/CLUB_ON_SALE_COPY.md`, plan `CLUB_ON_SALE_PAGES_PLAN.md`, build `CLUB_ON_SALE_S1_BUILD_PROMPT.md`). No prices, no trial lengths: every number is read from `PLAN_CONFIG` / checkout. **Not built** until S1.

This section carries what S1 ships: the words that are **wrong today while a plan is closed** (the copy doc's "Closed words that change" table), the three Facts-true fixes (W72, W73, W74), and the trial sentence family. The **open-state** words (the Club · Association card, the bands, the starts, "How the trial works"…) stay in `CLUB_ON_SALE_COPY.md` until S2 and S3 write them here. Placeholders: `{closedPlansLine}` = `closedProgramPlansSentence(gating)`; `{interestLine}` = `GATED_PLAN_INTEREST_LINE`; `{plusTax}` = `BILLING_TAX_WORDS.plusTax`. Each plan reads its **own** live switch; a page naming two plans shows a plan's closed words only while that plan is closed.

**1. The trial sentence is one family, four plans (Asks 7, 8, 31).** The sentence under "The Club trial sentence" below is now League Plus's, Club · Association's and **Tournament Plus's** as well as Club's, each with its own length passed to the one function (`clubTrialLine(trialDays)`; `/billing` gives it a plan-neutral name), never typed. It carries the tax clause for all four. The canon rule "no trial-length language" names the sentence as its one exception (see the SUPERSEDED block in the Amendments).

> **Tournament Plus — the sentence (new, 2026-11-18, Ask 31 "say the trial"):** the same words as the family's, with Tournament Plus's length: **{N}-day trial — you add a payment method at checkout, and you’re first charged, plus applicable taxes, when the trial ends.**
> **Button: `Start Tournament Plus`** (W73; replaces `Start Tournament Plus free` and `Start Free — No Credit Card`). No "free", no fine print under it. Under the price: `{plusTax}` (already there).
> **Where:** the Tournament → Tournament Plus bridge card on `/pricing` (the sentence is the card's last line, above the button) and the Tournament Plus plan card on `/for-tournament-organizers` (under the price and tax line, above the button). In both views of the billing toggle (the annual "save two months" line does not replace it). Only where a trial applies: a returning customer gets none (checkout decides). The free Tournament card keeps `Start free` and "No credit card required"; they are about Tournament only.
> **Why the tax clause is in:** it is one function. A Tournament Plus-only variant would be a second sentence, which the canon forbids, and the reason for the clause (the tax first appears on the first charge) is true of every plan whose checkout runs Stripe Tax. The owner's Ask 8 names "all three plans"; Tournament Plus is the fourth through the same function, and is flagged for his confirmation, not re-opened.
> **Why the button does not say "trial":** W73 ruled `Start Tournament Plus`; the terms live in the sentence beside it (the 2026-08-07 precedent), which is present in both views. The other three buttons say "Start your {Plan} trial". If the owner wants one family, `Start your Tournament Plus trial` is a one-word swap and fits a full-width card.
> **Flagged (a consequence, not ruled):** the FAQ answers that list the trial sentence per plan ("How does billing work?", "Do I need a credit card to get started?", "How do I buy…", W15/W16/W18) name League Plus, Club and Club · Association. Tournament Plus takes a payment method too, so those answers read false for it unless it joins them: **"Tournament Plus: {the sentence}"**. Confirm with the owner before S3 builds those answers.

**2. Closed-state words S1 changes (each plan's own switch).**

| Surface (W-id) | Closed words (today's words that break the canon or Facts are replaced) |
|---|---|
| The strip of plans not open (W6) | Tag: **Coming soon** for either plan (League Plus too, from 2026-11-20 — see the closed-plan words block below); with both closed there is one group tag, **Coming soon**, and no per-plan status after the names (they would only repeat it). Closing line `{interestLine}` (was "Express interest to be notified when self-serve checkout opens."). Button label unchanged. |
| `/pricing` hero (W8) | **Tournament, Tournament Plus, and the Premium Coaches Portal are available now. Tournament is free, with no credit card required. {closedPlansLine}** (same shape without the Coaches Portal when Premium is closed). Retires "start free, no credit card required" over Tournament Plus and "while we finish those workflows". |
| `/pricing` "Available now" intro (W10) | **Organization plans for tournaments and operations, plus the standalone Premium Coaches Portal for coaches. {closedPlansLine}** (retires "early interest"). |
| `/pricing` League Plus bridge, last sentence (W11) | **League Plus is coming soon — it isn't open for sign-up yet. {interestLine}** Button label stays. *(Amended 2026-11-20: was "League Plus is built, but not open for sign-up.")* |
| `/pricing` Club bridge, last sentence (W12) | **Club is coming soon — it isn't open for sign-up yet. {interestLine}** Button label stays. |
| `/pricing` "what they cover" section (W13) | Body: **League Plus and Club are shown here so you can see what they cover.** Last paragraph: **If you want either plan, start on a live tournament plan now, or tell us you're interested. Tick the box on the form if you'd like an email when it opens.** Third card: **Share your details and which plans you want — no commitment. Tick the box on the form if you'd like an email when they open.** (Both changed 2026-11-19 with the interest line, owner ruling: no email is promised to a visitor who leaves the updates box unticked.) Middle card keeps `{closedPlansLine}`; eyebrow follows W6. |
| FAQ "Is the platform only for tournaments?" (W14) | Replace "…are the next parts of the platform. They're shown here so your organization can plan ahead." with **League Plus and Club — covering house league seasons, rep team management, and accounting — are shown here so your organization can plan ahead. {closedPlansLine}** |
| FAQ "Can I buy League Plus, Club, or the Coaches Portal today?" (W15) | Last clause becomes **{closedPlansLine} {interestLine}** (retires "plan ahead and express interest"). |
| `/pricing` bottom call to action (W21) | Lead ends **{closedPlansLine} {interestLine}** (was "…Express interest to be notified."). Buttons and the small line stay. |
| The "bring your team in" promise (W22; `/pricing` coach FAQs, `/for-coaches`, `/for-clubs` W29, `/for-leagues` W35) | **If your organization moves to Club later, you won't be charged for the portal again.** (Ask 13; the full "…bring your team in with everything you've built" returns only when the coach-into-Club move is on production and proved.) `/for-clubs` coaches cross-sell, closed: "…When you move to Club, a coach with a standalone portal won't be charged for it again, and the portal is included in your plan from then on." |
| `/for-clubs` hero note (W23) | **Coming soon — it isn't open for sign-up yet. Tournament, Tournament Plus, and the Premium Coaches Portal are live today.** (retires "Club is in development"). |
| `/for-clubs` plan section intro (W25) | **Club is coming soon — it isn't open for sign-up yet. {interestLine}** (retires "finishing its final workflows"). |
| `/for-clubs` and `/for-leagues` bottom bands (W30, W36) | Lead **{interestLine} Running a tournament now? Start free today.** Buttons unchanged. |
| `/for-leagues` Coaches Portal cross-sell (W35) | The link is **See the Coaches Portal** (to `/for-coaches`) whenever Premium is open; bring-in sentence per W22's closed words. |
| Home "What's included" lead (W39) | **Tournament organizers and coaches can start today — free, no credit card required. {closedPlansLine}** (Premium closed: "The Coaches Portal is coming soon. {closedPlansLine}"). |
| Home module cards' tag (W40) | **Club · Coming soon** and **League Plus · Coming soon** (retires "In development"; League Plus's was "Not open yet" until 2026-11-20). |
| `/start` page description (W43) | **Tell us your job and get started — run a tournament or coach a team.** |
| `/start/club` while Club is closed (W50) | Heading **Explore Club**; sub **Club — coming soon**; body **Club brings everything together for multi-team organizations — house league, rep teams, accounting, and a Premium Coaches Portal for your whole coaching staff. Club is coming soon — it isn't open for sign-up yet. {interestLine}** Button **Express interest in Club**; link "See what Club includes →" unchanged. The "We set up Club with you / Talk to us about Club" page is gone (2026-11-18 ruling). |
| `/start/league` while League Plus is closed and the free-floor flag is off (W54) | Sub **League Plus — coming soon**; body **League Plus runs your full house league season — registration, draft, scheduling, standings, and parent communications in one dashboard. League Plus is coming soon — it isn't open for sign-up yet. {interestLine}** *(Amended 2026-11-20: was "League Plus — not open yet" / "…is built, but not open for sign-up.")* Button **Express interest in League Plus**; link **See how League Plus works →**. |
| The interest form (W56; never "early access" where a customer reads it) | Window kicker **Express interest** · intro **Share a few details and we'll let you know when your plan opens.** · saved, with updates **We've saved your request. When the plans you picked open, we'll write to {email}.** · saved, no updates **We've saved your request. You won't get an email when it opens, as you asked.** · close label **Close the form** · submit and trigger **Express interest** · option **Coaches Portal** (was "Coach portal"). Unchanged on purpose: the heading and the consent checkbox's words (a CASL consent: changing them is `/legal`'s). The consent box opens **unticked** (Ask 6, `/legal`). |
| The footer (W63, both states) | A new column **Built for**: **Tournament organizers**, **House leagues**, **Clubs**, **Coaches** (the four persona pages). The "Get started" column's existing "Coaches" link becomes **Coaches Portal** (two "Coaches" links with two destinations would clash). ⚠ **That column was replaced 2026-11-19 (owner):** it is now **Account** — **Get started** (the chooser) and **Sign in**; signed in, **Open app** and **Your account**. The footer holds no sign-up door per product, so "Coaches Portal" and "Start free" are gone from it. The three new labels have not had a `/marketing` pass. |

**3. Search titles and descriptions (W64; ≤ 45 characters each title, the site adds " | FieldLogicHQ"; true in both states, none names availability).**

| Page | Title | Description |
|---|---|---|
| `/for-leagues` | **House league registration and scheduling** | **Run your house league season in one place: online registration, the draft, the schedule, standings and emails to every family. Built for volunteer boards.** |
| `/for-clubs` | **Club management: house league, rep teams** | **One place for a volunteer board: house league, rep teams, tournaments and the club's accounting, with a Premium Coaches Portal for every coach.** |
| `/pricing` | **Plans and prices** | **Prices for tournaments, house leagues, clubs and coaches, in CAD. Tournament is free.** |

**4. Three lines that are not true today (W72, W73, W74; both states).**
- **W72, `/pricing` FAQ, three answers that claim customers we do not have** (`/legal`: the most urgent S1 item, on the live page now; nothing has been sold). *"Is this too complex…"*: **No. FieldLogicHQ is built for associations where the 'tech person' is whoever stepped up at the last AGM. It follows the jobs your board already does: scheduling, registration, score entry and emails, without the spreadsheets and email chains. You don't need to configure anything complicated to get started.** *"What if we get stuck?"*: the "Most organizations are running their first tournament within an afternoon…" sentence is removed, the rest stays. *"Can I use FieldLogicHQ for multiple sports?"*: **Yes, for softball and baseball. You choose the sport for each tournament, season and team, and scoring and standings follow it. If you run more than one club or association, each one is set up separately.** ⚠ **Corrected from the ruled draft, which said "softball, baseball, hockey and soccer":** the product offers softball and baseball only (`lib/sports.ts` `OFFERED_SPORT_IDS`; multi-sport is paused, owner 2026-06-24, "so we never advertise a sport we don't support yet"). Hockey and soccer exist in the code as packs but no picker offers them. Never name a sport the pickers do not offer.
- **W73, two "free" labels over a paid plan** (`/legal`: high risk, the buyer is often an individual). The `/for-coaches` Premium card's **"Free right now"** tag is removed (the price line and "Start now" already say it). **`Start Tournament Plus free`** becomes **`Start Tournament Plus`** on the `/pricing` bridge and the `/for-tournament-organizers` plan card, with the trial sentence beside it (section 1).
- **W74, `/for-leagues`, one clock:** "…until someone called you at 8am on a Saturday." becomes **"…at 8:00 a.m. on a Saturday."** (the one-clock rule, `formatTime()`).

---

### 🆕 "plus applicable taxes" on every public price — SETTLED 2026-11-05 (`/marketing`, GST/HST Stage 2 Part 4 follow-up; owner T4 "Prices are plus applicable taxes", 2026-10-31)

One phrase, never typed: `BILLING_TAX_WORDS.plusTax` ("plus applicable taxes") beside a price, `pricesPlusTax` ("Prices are plus
applicable taxes.") as a sentence. A build test fails on a typed copy in app/, components/ or lib/. **Where it goes:** a quiet line
under the price on every paid, on-sale card (home page and `/pricing` cards through `PricingSection`'s `plusTax`; the Tournament Plus
block on `/for-tournament-organizers`; the Premium Coaches Portal block and its fact list on `/for-coaches` while checkout is open); on
the "Tournament Plus — $39/mo" chips of `/for-clubs` and `/for-leagues`; on the Premium price in the `/pricing` FAQ (the price now
reads from the plan config, not a typed "$29"); and the one sentence in the `/pricing` "How does billing work?" answer. **Where it
does not:** a free price, a "Free through …" / "Normally $X" price beside it (the Founding Season panel, the promo branches), and a
gated plan (League Plus and Club, both "Coming soon") — a price that cannot be bought yet is not yet a charge. Buttons keep
their short price. When League Plus or Club goes on sale, its block takes the line in the same unit of work.

### ⚰ RETIRED 2026-11-19 — The free League plan runs one season at a time — the refusal words (history)

**Retired with the free League** (owner ruling 2026-11-19, `BUSINESS_DECISIONS.md` top entry; removal plan
`FREE_LEAGUE_AND_FOUNDING_REMOVAL_PLAN.md` Stage 1): no plan caps house league, so none of these words appears anywhere in
the product. Kept below as the record of what was approved; do not reuse them.

Approved 2026-11-04 (owner: *"go with your recommendations"*; `/marketing`, House League 9f words pass, per `BUSINESS_DECISIONS.md` 2026-11-04 "House League 9f·5"). No prices. Built in 9f-1; no customer ever read them (the floor was never on production).

Source of record with placements: `docs/projects/active/HOUSE_LEAGUE_STAGE9F_COPY.md` §6 and §14. The rule: a getting-ready,
registration-open/closed or running season holds the one season; a finished one holds nothing. Retires "Your free League plan
includes one active season" (it counted finished seasons while saying "active"). No pricing-page line moves: the free League floor
is not on `/pricing`, and "1 season" in `PLAN_PRICING_FACTS.md` is unchanged.

| Where | Words |
|---|---|
| Refusal window title (Create season) | One season at a time on your free plan |
| Body, holder running or open | Your free League plan runs one season at a time, and {Fall Ball 2027} holds it. Once you complete it, you can start the next. It stays on your site. League Plus runs several seasons and age groups side by side. |
| Body, holder getting ready | Your free League plan runs one season at a time, and {Draft Test 2028} holds it while it’s getting ready. League Plus runs several seasons and age groups side by side. |
| Body, fallback (no single holder) | Your free League plan runs one season at a time, and a finished one stays on your site. Complete your current season to start the next. League Plus runs several seasons and age groups side by side. |
| Create route's error text | Your free League plan runs one season at a time, and a finished one stays on your site. Complete your current season to start the next, or upgrade to League Plus to run several seasons. |
| Reopen window (Reopen button absent, only Close) | Your free League plan runs one season at a time, and {Fall Ball 2027} isn’t finished. Complete it first, then you can reopen this one. · (getting ready) …and {Draft Test 2028} is still getting ready. · League Plus runs several seasons and age groups side by side. |
| Reopen route's error text | Your free League plan runs one season at a time. Complete your current season before you reopen this one. |

---

### 🆕 The free Tournament plan on every page — the invite-only event, said everywhere — APPROVED 2026-10-16 (owner: all 43 as recommended, on the free tier hub's Words tab; `/marketing`, the free tournament tier's R9 repositioning after the build `d82c4118`). No prices.

Written from `PLAN_PRICING_FACTS.md`'s "As built 2026-10-16" free list. Supersedes, for the free plan, Section 4's CARD 1, the
2026-10-12 section's "Left alone, on purpose" items (the "free tier"/"starter" naming breaks and the Premium card's
"tournament slot") and the Founding Season canon's organizer-page and `/start` lines named below (dates and prices still computed).

**The rules.** (1) A list beside the word Free is the free list; registration appears only in a sentence that names
Tournament Plus, or in the segment's promise on a page that sells both plans. (2) Say what free is first: an invite-only
event — you add the teams, build the schedule, post live scores — never Tournament Plus with pieces missing. (3) Registration,
fees and payments lead Tournament Plus; check-in and volunteers follow. The Premium Coaches Portal says it includes one
hosted tournament. (4) "You record what each team has paid": the platform never takes the money.

**The brand promise.** Segment 1's "From first team registration to final standings" is Tournament Plus's story; it stays
the organizer page's headline. The free plan's line: **"Host an invite-only event free: add your teams, build the schedule,
post live scores."** Short form under a free badge: **"From your team list to final standings"** (true on both plans).

| Where | Now |
|---|---|
| Plan cards (home, `/pricing`, onboarding), Tournament | tagline "An invite-only event: you add the teams, build the schedule, and post live scores and results — free, with no time limit." · list leads "You add every team — each coach claims it from an email invitation"; "Basic standard team registration" and "Waitlist management and team status tracking" out; "A public event site with live scores families can follow" in · short list "You add the teams — coaches claim them by email" replaces "Basic team registration" |
| Plan cards, Tournament Plus | tagline "For events teams register for — public registration, payment tracking, check-in, and volunteers — plus automation, branding, reporting, and repeat-event tools." · list adds, after "Everything in Tournament": "Public registration — teams register on your site, and you approve, waitlist, or decline" · "Fees and payment tracking — you record what each team has paid" · "Check-in on game day"; "Advanced payment tracking and post-tournament reporting" → "Post-tournament reporting" · short list: Everything in Tournament · Public registration and payment tracking · Check-in and unlimited volunteers · Round-robin and playoff generators · Unlimited tournaments and staff seats |
| Plan cards, Premium Coaches Portal | adds "Host one tournament at a time — you invite the teams" |
| Home page | Tournament card and "Running a tournament?" card: "From your team list to final standings — …" (strip line "Team list to final standings, without the spreadsheets.") |
| `/pricing` | "I run tournaments." → "From your team list to final standings — free to start, no spreadsheets required." · bridge headline "Opening your event to registration?" with the body leading on registration, check-in and volunteers, then the repeat-event tools (generators named) · staff FAQ: "…volunteers who score games or work the gate never count as seats. The free Tournament plan includes {seatLimit} staff seats, yours included: the people who run the event and enter its scores." · "Available now": "Tournament is free for an invite-only event — no credit card, no time limit. Tournament Plus adds public registration and payment tracking, check-in and volunteers, the round-robin and playoff generators, sealed archives, branding, and reporting." |
| `/for-tournament-organizers` | meta "…Start free with an invite-only event — no credit card required." · hero sub "Add your teams or open registration, build your schedule, run the bracket, and post live scores — all in one place." · plan intro "Tournament is free for an invite-only event: you add the teams. Tournament Plus is for events teams register for, with entry fees you track, and for organizers running more than one event at a time." · free tagline "Everything you need for an invite-only event — you add the teams, then scheduling, brackets, and live results." · free list leads with the invitation line, adds the public-site line, seats "{seatLimit} staff / admin seats — the people who run the event and enter its scores" · Plus tagline "For events teams register for — public registration, fees and payment tracking, check-in, and volunteers — and for organizers running more than one event a year." · Founding Season eyebrow "Taking registrations, or running more than one event in {year}?", body "Public registration and payment tracking, auto-scheduling, communications, and archives for every event you run through {date} — normally {price}/month…" |
| The Tournament Plus article (the organizer page's Plus card = the in-product panel every padlock opens) | leads "Public registration — …" · "Fees and payment tracking — you record what each team has paid" · "Check-in and unlimited volunteers on game day"; "Post-tournament reporting" · billing question "Ready to open your event to registration?" / "With Tournament Plus, teams register on your public site; you approve them, record who has paid, and check them in on game day — and the round-robin and playoff generators build the schedule." |
| `/for-coaches` | Tournament card "Tournament is free to start — you add the teams, then brackets, scheduling, and live scores for your round robin, exhibition weekend, or local event. …" · Premium list adds "Host one tournament at a time — an invite-only round robin or exhibition weekend, with PDF schedules and results" |
| `/coaches/start` (Premium sign-up) | "…Plus one hosted tournament at a time when your team wants more games." · step 3 "Host an invite-only round robin or exhibition weekend when nearby teams want more games." |
| `/start`, the header menu, `/start/tournament` | "Create a tournament free — your teams, schedule, brackets, and a public site. Tournament Plus, with public registration, is free through {date}. No credit card." (window closed: "… a public site. No credit card.") · "Teams, schedule, brackets, and a public site — free to start." · "…dashboard with teams, schedule, brackets, and a public site ready to set up." |
| Onboarding's plan choice | "Begin free with an invite-only event, where you add the teams, or choose Tournament Plus if {org} needs public registration, payment tracking, automation, branding, or repeat-event tools." · window: "Start free with an invite-only event, where you add the teams, or choose Tournament Plus for public registration, payment tracking, automation, branding, and repeat-event tools." · window, call 43 (S4 Part 4, in code 2026-11-22): after that sentence, "Running more than tournaments? League Plus adds house league seasons, and Club adds rep teams and the club’s books." naming only OPEN plans the organization can REACH (owner 2026-11-22, "only plans it can reach"): a free Tournament organization starts either, a Tournament Plus one moves where the move table goes; a League Plus owner (the only one who opens this window today) reads today's sentence alone |
| Plan & billing | Tournament: "Free for an invite-only event: you add every team, and each coach claims it by email." · list leads with the invitation line, the two registration lines out, the public-site line in · "You're on the free Tournament plan: an invite-only event. Upgrade when teams should register for your event, or when you need payment tracking, check-in, volunteers, branding, or repeat-event tools." · Tournament Plus: "Events teams register for: public registration, payment tracking, check-in, volunteers, automation, branding, and reporting." · list "Public registration — the review queue, waitlist, questions, file uploads, and exports" · "Fees and payment tracking, and check-in" · "Unlimited staff seats and volunteers" · Premium: "…plus one hosted tournament at a time." · "One hosted tournament at a time — invite-only, with PDF exports" · "Your team tools are active, and you can host one tournament at a time." |
| The Tournament Plus email (a week after choosing free) | heading "What Tournament Plus adds"; list leads "Public registration — teams register on your site, and you approve, waitlist, or decline" · "Fees and payment tracking, with payment reminders" · "Check-in and unlimited volunteers on game day"; then unlimited tournaments, "The round-robin and playoff generators", branding · the monthly price read from the plan settings |
| The welcome on choosing Tournament Plus | "Public registration, fees, and payment tracking" · "Check-in and unlimited volunteers" · "Unlimited tournaments and the round-robin generator" · the playoff generator · "Custom registration fields and exports" · branding · archives |
| Brand canon | `BRAND_STRATEGY.md` Segment 1 (the promise + the free line + the rule) and the plans table; `BRAND_FOUNDATIONS.md`'s two outreach templates: "…— free to start, with registration on Tournament Plus." |

**Left as they are, checked:** the free event banner and the coach portal's "Run your own event" (true); the home card's
12 Oct list (true); the organizer page's headline and "How it works" (Tournament Plus's story on a page selling both); the
walkthrough and pitch slides (no plan named, 2026-08-21; three slides now show Tournament Plus tools — a `/demos` call if
ever); the tournament demo's "start your own tournament — it's free" (true; noted for `/demos`). **Closed the same day**
(owner: "update those 2 open items to your recommendations"): `BRAND_FOUNDATIONS.md`'s elevator pitch now carries the
Founding Season offer line *(history — closed 2026-10-26, removed from `BRAND_FOUNDATIONS.md` as live copy 2026-11-20)* ("…Tournament Plus is free through September 30, 2027 when you sign up by December 31, 2026.",
was "through the end of 2026"); every "carries over (automatically)" bridge line in both brand docs (six) now follows "The
coach bridge, said truthfully"; `/for-coaches`' Tournament card ends "Your club doesn't need to be on FieldLogicHQ." (was
"No org account required" — a Tournament sign-up creates an organization).

**Release-note line (for `/release`):** The free Tournament plan is now an invite-only event: you add every team, and each
coach claims it from an email invitation. The schedule, bracket, live scores and public site work as before. Public
registration, fees and payment tracking, check-in and volunteers come with Tournament Plus. A Premium Coaches Portal's
hosted tournament works the same way, with PDFs.

---

### 🆕 The free Tournament plan's invite-only event — the in-product words — APPROVED FOR THE BUILD 2026-10-16 (`/marketing`; placements are the owner's rulings, `FREE_TOURNAMENT_TIER_REVIEW_PLAN.md` §6, §11, §12; the build prompt's "words for /marketing" list). No prices.

Apostrophes are typographic (’), as in `lib/registration-words.ts` and `lib/communication-words.ts`. Times are "8:00 a.m."; dates come from the
formatters; `{slots}` are filled by code. **A lock line = padlock + these words + the chip "Tournament Plus"; no price, no sentence.**
**Naming:** no product sentence says "free plan" or "free tier" (the canon names the plan; "on your plan" is the only plan-pointing phrase, and
only where the limit is the point). Paid events keep today's words everywhere a line below says so.

1. **Lock lines:** Export the team list · Excel and CSV · Reuse a past tournament’s setup · Email the teams when you publish the schedule ·
   Email every team a game-day reminder · Email every team the final results · ~~Your logo, theme, banner and fonts on this site~~ → **Your logo, colours and type on this site** (record fix 2026-11-04, `/strategy` Stage 8 Part 5d drift check: the old line went with the Branding page's old cards, Part 4b; the current words are `LOCK_WORDS.brandingLook`, approved in Public tournament pages Stage 1a) ·
   Choose which teams get it · Reopen registration · Record payments.
2. ~~**Founding Season:**~~ *(history — removed 2026-11-20; no lock line carries a free-time second line any more)* second line under a lock line, quiet grey, no full stop: `Free for you through {date}`. Tools-menu foot (once):
   `Tournament Plus is free for you through {date}.` ({date} = "September 30, 2027", from the plan-config constant.)
3. **Event settings:** ~~Coach emails summary on free: `No auto emails` (three lock lines)~~ — retired 2026-10-16: the owner removed the Coach emails card on free during the walk (nothing in it applies; the schedule email keeps its lock in the Publish window). Contact summary: `Contact public` / `Contact hidden`.
4. **Composer:** `To each team’s coach` · `On your plan: up to 100 people a send and 10 emails a day for this event.` ·
   `This event has sent its 10 emails for today. You can email the teams again after {when}.` ({when} = "3:40 p.m." today, or "3:40 p.m. tomorrow") ·
   `That’s {n} people; one email reaches up to 100 on your plan.`
5. **Add team:** title and button `Add team`. Under Email: existing account `This coach is on FieldLogicHQ. They’ll find the team in their Coaches Portal once they claim it.` ·
   new coach `When you invite them, this email becomes their sign-in and the team lands in a free Coaches Portal.` ·
   no email `Without an email, this team’s coach can’t claim it. You can add one later on the team’s record.` Checkbox: `Email the coach an invitation to claim this team`.
6. **The team record:** `Added` · `Resend the invitation` · toast `Invitation sent to {email}.` (a record with no email: `Add the coach’s email first.`).
7. **Teams list:** `No email`.
8. **New tournament, reuse step:** `You add each team yourself, and its coach gets an email to claim it.`
9. **Board:** the card is `Teams` (was Registration); its row `8 teams · 2 pools` (`1 team · 1 pool`; no pools: `8 teams`).
10. **Divisions on a free event (no spots):** per division `8 teams`; screen foot `18 teams`.
11. **R2:** `Registration closed on {date}, when this organization’s Tournament Plus ended. Teams already in stay.` Dateless:
    `Registration closed when this organization’s Tournament Plus ended. Teams already in stay.`
12. **The invitation email** (an invite-only event; paid events keep "Team Registered"): subject `Claim {team} for {tournament}` · heading `Claim your team` ·
    body `The organizer of {tournament} has added {team} to the {division} division and invited you to claim it.` · details block headed `Team details`
    (Team · Coach · Division · Tournament; no payment line) · claim box headed `Claim your team`: `Claiming puts the team in your free FieldLogicHQ Coaches Portal, where you’ll see the schedule once it’s published, scores as they come in, and announcements from the organizer.` ·
    button `Claim your team →`. The old footer link ("status & updates") is dropped: the button is the one link.
13. **Phone tab:** `Messages`.
14. **Claim refusal (every plan):** `{team} is already in this tournament{ as “X”} ({division} · {status}), so this entry can’t be linked to it. Ask the organizer to remove the extra entry.`
    Greyed card keeps today’s words: `Already registered as “X” · U12 · Accepted`.
15. **Server refusals for hidden areas:** registration submit `This tournament isn’t taking registrations.` · any other hidden write (check-in, volunteer invite, payment edit, accept/decline) `That isn’t part of this event on your plan.`

---

### 🆕 Today's false free-plan claims, corrected — WRITTEN 2026-10-12 (`/marketing`; the free tournament tier review's R9 fix-now, `BUSINESS_DECISIONS.md` 2026-10-12 hand-off; owner: *"include the two emails"*)

Describes **today's** product, ahead of the invite-only build. Checked against the free inclusion list in
`PLAN_PRICING_FACTS.md` (today's list), never against another card.

| Where | Was | Now |
|---|---|---|
| Home page, Tournament card (under "Tournament · Free to start") | Custom team registration with waitlist management · The round-robin generator, across your fields and time slots · Single and double-elimination brackets · Live score entry — standings update the moment you save · Tournament archives — every past event preserved | **Pools and a schedule you build game by game, across your fields** · Single and double-elimination brackets · Live score entry — standings update the moment you save · **A public event site with live scores families can follow** · **Announcements to every team in one send** |
| `/pricing` Tournament Plus card (full list) | Full branding control — no FieldLogicHQ badge | **Full branding control — no acquisition banner, just a quiet “Built on FieldLogicHQ” footer credit** (the Tournament Plus article's 2026-08-20 words, one wording on both) |
| Billing page, Premium Coaches Portal card | 3 staff / coach seats | **Unlimited coaching staff · 3 staff / admin seats on your tournament** |
| *(History — the Founding Season emails were removed 2026-11-20.)* Founding Season welcome email, "What's included now" | Full branding control — no FieldLogicHQ badge | the `/pricing` card's line above |
| Tournament Plus upsell email (a week after choosing free), "What you're missing on the free plan" | Unlimited tournaments (free plan is limited to one) · Custom registration fields, exports, and payment tracking · Full branding control — no FieldLogicHQ badge · "it unlocks the tools" | **Unlimited tournaments — the free plan runs one at a time** · **Custom registration fields, the registration export, and payment reminders** · the `/pricing` card's branding line · **"it adds the tools"** |
| `/pricing`, "Available now" (both variants) | Tournament Plus adds registration control, schedule automation, brackets, archives, branding, and reporting. | Tournament Plus adds registration control, **the round-robin and playoff generators, sealed archives**, branding, and reporting. ("Bracket" is the free tool's word, 2026-10-09.) |

**Why the home page card's new lines were chosen:** each is free today **and** stays free after the invite-only build
(the schedule and bracket by hand, results, the public site with following, announcements to every team), so the
build's own `/marketing` pass does not have to chase this card. Registration, today's biggest free tool, is left to
the tagline ("From team registration to final standings"), which the build rewrites anyway. Same reasoning in the
upsell email: free has payment tracking and the schedule/results export today, so the email names what free lacks
both now and after the build (payment reminders, the registration export).

**Left alone, on purpose:** "unlimited volunteers" as a Tournament Plus line (true at the build, per the hand-off);
the Premium card's "One free-tier tournament slot…" (the build says the portal includes one hosted event); the
"free plan" / "free tier" / "starter" naming breaks across the FAQ, billing and help (a wording pass, not a false
claim; help answers are `/docs`'s).

---

### 🆕 House league's family email, said as it ships — CORRECTED 2026-10-11 (`/marketing`, owner: *"go ahead"*; closes the 2026-09-25 hand-off in `BUSINESS_DECISIONS.md`)

**What ships (read from the code 2026-10-11):** registration emails go out on their own (received, accepted, waitlisted,
declined, off the waitlist), and an admin writes one message that reaches every registered family. **Nothing emails
families when a game moves, is postponed, or standings change.** "Automated parent notifications — no manual emails"
claimed the second kind; it was never built.

**The canon is the League article's 2026-08-20 words: "season-wide parent messaging".** Applied everywhere the claim
stood: the homepage's League Plus card ("Season-wide parent messaging — one screen, every registered family") and its
persona card; the Club article's House League card; `/for-tournament-organizers`' house-league cross-sell; `/pricing`
(twice); and `/platform/house-league` — its feature card renamed **Parent Messaging**: "Registration emails go out on
their own — received, accepted, waitlisted. For everything else, write one message and every registered family gets it.
No more reply-all chains." Left as is: the retired Club spotlight campaign email (it can't be sent; its copy lives in a
reseed migration).

---

### 🆕 Permits on the plan pages — APPROVED 2026-10-11 (owner: *"approved"*; `/marketing` draft, per `BUSINESS_DECISIONS.md` 2026-10-11 "Permits ride with the Venue library") — **ships at the Club release, never before**

One line, **identical** in the **Included** list of `/for-clubs` and `/for-leagues` (`lib/plan-article-content.ts`,
`club.features` and `league.features`), so permits read the same on League Plus and Club and never as a reason to move
between them:

> Venue library with permits — the field and dome time you hold, how much of it you actually use, and a note on any booking outside it

- "a note" is deliberate: the line under a booking form is quiet and never blocks a save — don't strengthen it to "a
  warning" or "flags".
- Not on the Tournament plans or the standalone Premium Coaches Portal (neither carries the Venue library). The pricing comparison table it once named was removed 2026-09-13.
- **Apply at the Club release** (the release runbook), not before: League Plus is parked and Club isn't on sale.
- The homepage's closing "field bookings" stays as written — ruled pain-framing (it lists the customer's own work),
  `/marketing` 2026-10-11.

---

### 🆕 The two schedule tools' names — WRITTEN 2026-10-09 (`/marketing`, Tournament admin redesign Stage 3 build, Precondition 2; the owner's A34 as amended 2026-10-09: a door names the tool it opens)

The product calls its two paid schedule tools **Round-robin generator** and **Playoff generator**; the free hand-built
bracket keeps **Build bracket**. "Bracket" stays the free tool's word, so a locked "bracket generator" never reads as a
second, paid way to make a bracket. Every customer surface uses the same two names (supersedes the lines below that say
"Automated schedule generation", "Bracket generator", "playoff bracket builder" — Section 4's card lists, Section 5's
table, Section 8's gate banner):

| Where | Was | Now |
|---|---|---|
| Comparison table, Tournaments & Scheduling | Manual scheduling | **Games and brackets built by hand** (✓ on every plan, unchanged) |
| Comparison table | Automated schedule generation | **Round-robin generator** |
| Comparison table | Bracket generator | **Playoff generator** |
| Card lists, billing page, plan article | "Automated schedule generation" + "Bracket generator" / "…and playoff bracket builder" | **Round-robin and playoff generators** |
| Gate banner (Section 8, "bracket generator") | Bracket generation is a Tournament Plus feature… | **The playoff generator is on Tournament Plus.** (the in-app message reads its sentence from `lib/plan-features.ts`) |
| Platform page cards | Schedule Generator / Bracket Generator | **Round-Robin Generator** / **Playoff Generator** (that page's heading case), descriptions in the build |
| Plan emails' list | "Single & double-elimination bracket builder" · "Automated schedule generation across fields & time slots" | "The playoff generator, for single and double elimination" · "The round-robin generator, across your fields and time slots" |
| Plan emails' heading | What you've unlocked / What's now unlocked | **What's included now** ("unlock" is on the never-use list) |

No plan, price, gate or inclusion moved: the names only. Outcome lines that describe a result rather than name a tool
("Auto-generated schedules and standings" on the home page) are kept.

---

### 🆕 FOUNDING SEASON 2027 — offer copy APPROVED 2026-09-07 (owner, on mockup sheet `61a78f09`; built on `dev` 2026-09-07)

> ⚠ **History — Founding Season closed 2026-10-26 and removed from the product 2026-11-20; not live copy.** Kept as the record of what was said, never to be reused.

> ⛔ **CLOSED 2026-10-26 (`BUSINESS_DECISIONS.md` 2026-10-26, "The Founding Season offer closes early").** History, not live copy. See the notice at the top of this document.


**Every Founding Season sentence on the pages now comes from ONE canon and is single-sourced in
code.** The canon is `docs/projects/active/FOUNDING_SEASON_2027_OFFER_COPY.md` (the surface-by-surface
Current/Proposed record, with the flags raised); the words themselves are DERIVED from the two date
constants in `lib/plan-config.ts` (`FOUNDING_SEASON_SIGNUP_CLOSE`, `FOUNDING_SEASON_END`) through the
labels and helpers there (`FOUNDING_SEASON_END_LABEL`, `foundingSeasonOfferLine()`,
`FOUNDING_SEASON_AFTER_LINE`, …) and pinned by `tests/unit/founding-season-dates.test.ts`. **Do not
hand-type a Founding Season date or the offer sentence again** — that is how two dozen "Jan 1, 2027"s
came to exist. The rules that govern the words (§1 of the canon): the headline is the promise
("Your 2027 season, free."), "Founding Season" is the eyebrow; one offer sentence verbatim; always
"normally $X/month"; always the after line; dates in full, one way; sport-neutral (never "summer");
never "trial" / "limited time" / exclamation marks. Every Founding Season line and FAQ in the body
sections below that names December 31, 2026 or January 2027 is **superseded on the dates** by the
canon; the mechanics they describe are unchanged. The **post-window state** (from January 1, 2027) is
also written in the canon (§9) and in code — nothing to write on the day.

### 🆕 Closed-plan availability words — WRITTEN 2026-09-28 (`/marketing`, per `BUSINESS_DECISIONS.md` 2026-09-28 "The in-app billing shelf stops promising League Plus…"; owner: *"this is fine, proceed"*)

**One tag and one sentence per closed plan, on every surface.** Single-sourced in `lib/plan-config.ts`
(`gatedPlanTag()`, `gatedPlanSentence()`, `gatedPlanNote()`, `GATED_PLAN_INTEREST_LINE`,
`closedProgramPlansSentence()`) and pinned by `tests/unit/gated-plan-availability-copy.test.ts` — call
them; never retype a status. Shown only when the **live** gate says the plan is closed.

> ### ⚠ AMENDMENT 2026-11-20 — League Plus wears "Coming soon" too (owner 2026-11-19, `CLUB_ON_SALE_PAGES_PLAN.md` S3 "League Plus's closed words")
> League Plus goes on sale with Club (`BUSINESS_DECISIONS.md` 2026-11-06), so its 2026-09-28 "parked" words ("Not open yet", "built, but
> not open for sign-up", and `/for-leagues`' "Tell us your league is waiting — it is the clearest signal we have for when to open it")
> are **retired**. Until the flip it reads exactly as Club does. Written by `/marketing` 2026-11-20; build in S3.
> Still true: no date, no "early access", no "in development", no "soon" with a promise attached ("opens this fall").

| | Tag | Sentence | Line under a button |
|---|---|---|---|
| **League Plus** (was parked; same words as Club from 2026-11-20) | **Coming soon** | League Plus is coming soon — it isn't open for sign-up yet. | Not open for sign-up yet. |
| **Club** (a release is under way) | **Coming soon** | Club is coming soon — it isn't open for sign-up yet. | Not open for sign-up yet. |
| Both closed, one sentence (read from the gate; each half drops out when its plan opens) | — | Club and League Plus are coming soon. (One closed: "Club is coming soon." / "League Plus is coming soon.") | — |
| `/for-leagues` hero note and plan-section intro, closed | — | Hero: **Coming soon — it isn't open for sign-up yet.** then the live-plans sentence (the `/for-clubs` shape; the tag already says the plan, so the hero never repeats it). Plan intro: **League Plus is coming soon — it isn't open for sign-up yet. {interestLine}** | — |
| Group tag over the closed strip / "what they cover" section, both closed | **Coming soon** (was "Not open yet") | — | — |
| Beside an interest door (replaces "Join early access for launch updates"); also the interest window's intro | — | Tell us you're interested. Tick the box on the form if you'd like an email when it opens. (owner ruling 2026-11-19, `/legal`'s sentence) | — |

- **Never "early access"** where a customer reads it — the programme was withdrawn 2026-07-28. (The
  platform admin's own lead pipeline keeps the name; it is internal.)
- **Never "final refinement", "being refined" or "being finished" for League Plus** — the
  2026-08-20 `/for-leagues` ruling, extended to every surface. *(⚖ Amended 2026-11-20: the bare tag "Coming soon" is now League Plus's too,
  since it sells with Club; "soon" never carries a date or a promise, for either plan.)*
- **Where it applies (applied 2026-09-28):** the org billing page's shelf and its "See what's included"
  panel (also tournament Settings → Plan & subscription); `/pricing` (plan cards, the footnote strip
  heading **"Coming soon"** (**amended 2026-11-18, W6: each plan in the strip carries its own tag; one group tag only when both are closed; amended 2026-11-20: both tags are now "Coming soon", so the group tag is too**), the League Plus and Club sections, the upgrade cards, the FAQ, the
  closing line); the homepage (pricing intro, persona badges `<tag> · express interest`); `/for-leagues`;
  `/start/league`; `/platform/house-league`; the admin home's locked-programs note (heading **"In
  League Plus and Club"**).
- **League Plus description on `/pricing`:** "House league seasons, registration, and a public site for
  your league." — the tag carries the status, so the description only describes.
- ⚠ **Not changed, noted:** the homepage module cards' "In development" and roadmap strip "On the
  roadmap" (order words, not a promise of timing); the billing page's Club trial line ("Early-access
  trial details collected in Stripe"), which shows only once Club is open and is replaced by the Club
  trial sentence at Club Stage 1b.

### 🆕 The Club trial sentence — WRITTEN 2026-09-25 (`/marketing`, per `BUSINESS_DECISIONS.md` 2026-09-25 "The 90-day Club trial collects a card at checkout")

**The sentence — one, verbatim, on every surface that offers a trial (Club, Club · Association, League Plus, Tournament Plus):**
> **{N}-day trial — you add a payment method at checkout, and you’re first charged, plus applicable taxes, when the trial ends.**

> **AMENDED 2026-11-18 (owner, on-sale pages Asks 7, 8 and 31; `/marketing`; Part 0 above).** The sentence is now the whole
> family's, not Club's: League Plus, Club · Association and Tournament Plus say it with their own length. The tax clause
> ("plus applicable taxes", `BILLING_TAX_WORDS.plusTax`) joined it (Ask 8, option b) because the first charge is where the tax
> first appears; the tax line under each price stays too. Original wording (2026-09-25) had no tax clause and a typed length.

> **T1, 2026-11-16 (`/marketing`, owner ruling "Payment method" wording everywhere, Plan & billing plan T1):** "a card" became
> "a payment method" — checkout collects a payment method and is not changed to force cards — and the apostrophe is curly.
> Facts and order unchanged; the billing page's trial line now calls `clubTrialLine()` too.

- **Where (amended 2026-11-18):** the pricing card's note for **Club, Club · Association, League Plus and Tournament Plus**
  (`/pricing`, homepage, onboarding chooser; the Tournament Plus bridge card on `/pricing` and its plan card on
  `/for-tournament-organizers`), the `/for-clubs` and `/for-leagues` plan cards and heroes, each plan's start door, the billing
  page's trial line, checkout (Stripe's message beside the button), the plan FAQ answers that name a trial, and (Ask 27) the
  "How the trial works" section. Single-sourced in code as `clubTrialLine()` in `lib/plan-config.ts` (it takes the length as
  an argument; a plan-neutral name is `/billing`'s) — call it; never retype it. The number is derived, not typed: pass the
  trial length checkout will use (the platform-admin override when set), so the words cannot disagree with Stripe.
- **Only where a trial applies.** A paying org moving to a paid plan gets no second trial (2026-09-25,
  paid→paid moves; checkout withholds it from a returning customer), so the billing page shows this line to a free org buying
  and never on the move window. Public pages cannot know the visitor, so they say it; checkout is the arbiter. Same sentence
  for every plan that carries it; a variant for one plan is a second sentence and is not allowed.
- **Why these words:** the payment method and the charge are both stated as facts, so the line cannot be
  read as "free". "Nothing is charged until the trial ends" was **rejected** — it is "free until"
  framing by another name, which Club may not carry (2026-09-25, no Founding offer for Club), and a
  skimmer stops at "nothing is charged". "At checkout" rather than "up front", which reads as
  "pay up front". No "free", no "no commitment". Cancelling is not in the sentence: the page's
  trust line ("No contracts — cancel anytime") already says it, and one sentence carries one fact.
  **"…plus applicable taxes…" (2026-11-18, Ask 8 b):** `/accounting` and `/legal` both recommended it; the first charge is
  the one a buyer meets after a trial, so the tax belongs there too. It is the same words as the line under the price, never
  retyped.
- **Club card button:** **`Start your Club trial`** (was `Start free — no credit card required`,
  false on both counts). The terms live in the note, not the button — the 2026-08-07 precedent. **Same shape for the
  family (2026-11-18):** `Start your League Plus trial`, `Start your Club · Association trial` (fallback `Start your trial`
  if `/design` says the long one does not fit). **Tournament Plus's button is `Start Tournament Plus`** (W73), not a trial
  button: the sentence sits beside it all the same, so the terms are never missing.
- **Replaced:** "No credit card required" on the Club card (price note + button); the billing
  page's "Early-access trial details collected in Stripe" (Stage 1b applies it there).
- ⚠ **Placement owed at Stage 1b (not copy):** on the pricing card's annual view the "save two
  months" line replaces the note, so the trial sentence disappears there. The Stage 1b card redraw
  must show it in both views.

### 🆕 Homepage persona cards + entry-point copy — APPROVED 2026-08-07 (built on `dev`, owner QA pending)

Ruling behind it: `BUSINESS_DECISIONS.md` 2026-08-07 — **the homepage states availability and the
absence of a payment barrier, never the promo calendar.** No price and no Founding Season date
appears on a persona card; the $29/$39 anchors stay on the persona pages and this page.

**Homepage — Coaches Portal persona badge**
- **Was:** `Coming soon · express interest` (greyed) — wrong from 2026-07-24, when the Premium
  Coaches Portal went live on production, until this fix.
- **Now:** **`Free to start · no credit card`** — word-for-word the Tournament badge, because the
  two carry the same offer terms and should read as a matched pair.
- ⚠ The badge is **derived from the plan gate**, not written down. The gated wording stays as the
  fallback. Do not "simplify" this to a constant — the constant is what broke it.
- **Rejected:** `Free until Jan 1, 2027 · then $29/mo` (overstates the cost — a free Basic Coaches
  Portal exists and never expires; and a price on the top-of-funnel surface trades against the
  Founding Season's ratified goal of feedback volume, not revenue). Also rejected:
  `Free to start · no org needed` — duplicates the card body and breaks the pairing.
- **Never** put a `then $X` badge on the **Tournament** card: that plan is free permanently
  (`monthlyPrice: 0, trialDays: 0`), so a future price there would be false.

**Persona-page primary button — both pages**
- **Was:** `Start Free — No Credit Card` (tournament) / `Start free` (coaches).
- **Now:** **`Start free`** on both, and `Start free →` on both plan cards. One product should not
  read as two. The credit-card objection is answered by the hero sub-line and the trust list — it
  left the button, not the page.
- ~~Out of scope, unchanged: `/pricing`'s Tournament → Tournament Plus bridge still says
  `Start Free — No Credit Card`~~ — **superseded 2026-11-18:** that bridge button, and the Tournament Plus plan card on
  `/for-tournament-organizers`, say **`Start Tournament Plus`** (no "free"; the live code already moved to
  `Start Tournament Plus free`, which was also untrue — checkout takes a payment method and starts a trial). The trial
  sentence sits beside the button (Part 0 above). The footer no longer carries a "Start free" link (owner 2026-11-19): its one door is **Get started**, to the chooser.

**`/start` chooser — the invitation aside** (demoted from a card to a below-the-rule aside)
> **Joining a club or team you were invited to?**
> Create an account with the email address the invitation was sent to — it'll be waiting for you.
> **Accept an invitation →**
- "Club or team", never "organization" — our word, not a volunteer's.
- ⚠ The email sentence is load-bearing: matching the address the invitation was sent to is what
  surfaces it, and *"which email do I use?"* is the question that otherwise becomes a support
  message. **This line may get quieter; it must never get shorter.**
- The link states the outcome (`Accept an invitation`) while the body states the mechanic. The
  literal alternative (`Create an account`) was considered and rejected for burying the reason.

---

## ⚠️ AMENDMENTS — Phase 1 + Phase 2/3 Brand Audit (applied 2026-05-27)

The sections below document all copy changes applied to the live pages after the brand strategy audit. Where original draft copy in this document conflicts with an amendment, the amendment wins. The live page files are always the authoritative state; this document records the approved intent.

> ### ⛔ SUPERSEDED — all "Free Trial" copy in this document (added 2026-06-08)
> Every "14-Day Free Trial" / "Start Free Trial" badge, CTA, FAQ answer, and trial-length row in the body sections below (Section 4 cards, Section 9 FAQ, the Comparison/Availability tables, etc.) is **superseded and must not be used.** Two changes overrode the original trial model:
> 1. ⛔ *(Offer closed 2026-10-26; history.)* **Founding Season comp** — paid tiers are **free through Dec 31, 2026, no credit card** (no clock, no card-at-signup). Use "Free through Dec 31, 2026 · no credit card required" framing.
> 2. **Free-floor model** — each operator type starts on a **free-forever scoped floor** (Free Tournament / Free Basic Coaches Portal; the Free League Starter floor was retired 2026-11-19), not a time-limited trial. Conversion is driven by scope/scale walls, not a trial expiry. See `docs/projects/archive/FREE_TIER_COACHES_UNIFIED_PLAN.md`.
>
> Do **not** reintroduce trial-length language (14/30/90-day) anywhere in live copy. The body trial sections are retained below only as historical record.
>
> **⚠ One exception, 2026-09-25 (widened 2026-11-18): the trial sentence.** Club, **Club · Association, League Plus and Tournament Plus** each have a trial that takes a payment method at checkout (none has a free floor or a Founding offer on the door that sells it), so a trial is named on purpose, in **one sentence** ("The Club trial sentence" in this document, now the family's), with the plan's own length passed in, never typed. Where it may stand: the places listed under that sentence, and the "How the trial works" section (Ask 27, `/for-clubs` and `/for-leagues`; its steps type no length). Nowhere else, in any other wording. The rule above still holds for every other place and plan (Tournament and the Premium Coaches Portal have no trial). Owner rulings 2026-11-18, on-sale pages Asks 7, 27 and 31; the old line that Tournament Plus "advertises no trial" is retired by Ask 31.

> ### 🔁 RENAME — "League Starter"/"League" → "League"/"League Plus" (applied 2026-06-13)
> ⚰ **2026-11-19: the free "League" floor described here is retired** (owner ruling, `BUSINESS_DECISIONS.md` top entry). There is no free League; **League Plus** is the only League plan. The paragraph below is the 2026-06-13 record.
> The $89 paid tier is now **"League Plus"** on the live pages (was "League"). A new **free "League"** house-league floor (1 season / 1 division / 8 teams; internal `free_floor='league_starter'`, capped beta) sits below it, mirroring Tournament (free) / Tournament Plus (paid). **Read every "League" in the body sections below as "League Plus"** unless it clearly means the free floor or the **"House League"** module. Internal keys are unchanged (`plan_id='league'`, Stripe). The free "League" **public pricing card** is held for the Free-Tier Phase-9 launch — until then the live pricing page shows "League Plus" as the $89 tier and does not advertise the free "League". Never write "League Starter"/"Starter" in customer copy. Full inventory + rules: `docs/projects/archive/LEAGUE_REBRAND_PLAN.md`.

> ### 🏷️ NAMING CANON — the coach product (reaffirmed 2026-06-17)
> Per the Brand Strategy **Coaches Portal Unification Addendum (2026-05-25)**, the coach product is **one customer-facing product: "Coaches Portal"**, with two access tiers:
> - **Basic Coaches Portal** — the free floor (tournament participants + standalone free teams).
> - **Premium Coaches Portal** — the paid tier (standalone $29/mo, org-billed, or Club coaches).
>
> In all customer-facing copy use **"Premium Coaches Portal"** (Premium as a prefix, mirroring "Basic Coaches Portal") and **"Coaches Portal"** for the product. **Do NOT write** "Coaches Portal Premium", "Coach Portal" (singular), "Team plan", "Team subscription", or "standalone Team". In-product upsell that *links to info* should send to `/for-coaches` (the explainer) with an info-first CTA ("See everything it includes →"), not "express interest" — the express-interest ask lives on `/for-coaches` itself.

### 🆕 Pricing & packaging amendments — 2026-06-22 strategy ratification (APPROVED — apply to live pages with the Club Repackaging build)

Owner-ratified from the 2026-06-22 pricing & product review. **Canonical numbers/names live in `docs/agents/strategy/PLAN_PRICING_FACTS.md` — this doc references, it does not restate.**

**Status (2026-06-22, dev/unpushed):** the **officials-don't-count** copy (pricing FAQ, comparison table, members page) and the **free-email-limit** copy (in-app help) already shipped with billing **Group A**. The **Club band** copy below (cards, comparison rows, coach bridge) still waits for the **Club Repackaging** build (`docs/projects/archive/CLUB_REPACKAGING_PLAN.md`); apply it there.

**Club → two capacity bands (per-team "$19/additional team" meter retired):**
- **Club** — whole coaching staff included, up to 15 teams. **Club · Association** — 15–30 teams (custom above 30). Never write "Club Large" in customer copy.
- ~~Public framing while Club is still early-access: "Club — from $219/mo." Do not publish firm band prices until the early-access cohort opens (they recalibrate Q1 2027).~~ **Stale 2026-11-18 (owner: open launch, no early-access cohort; the programme was withdrawn 2026-07-28).** When a Club plan is open its band price is published from `PLAN_CONFIG` on its own card; while closed there is no price (a price that cannot be bought is not yet a charge, 2026-11-05). Prices are never typed here: `PLAN_PRICING_FACTS.md` is the record. The "$179" Club card and the "$179" rows in Sections 4 and the Appendix below are history, and the on-sale card words are Part 0 above.
- Card 4 feature line — was "Coaches Portal — 3 team accounts included; additional accounts at $19/mo" → **"Premium Coaches Portal for your whole coaching staff — every team included, no per-team fee."**
- Comparison table — remove the per-team add-on row; add **"Premium Coaches Portal — whole coaching staff … Club ✓ (every team included)"** and **"Teams included … Up to 15 (Club) · up to 30 (Club · Association)."** No "$19/additional" anywhere.

**/for-clubs "what you pay":** "one predictable price for your whole club, by size — up to 15 teams, or up to 30 on Club · Association. Every team you run gets the full Premium Coaches Portal: rosters, lineups, budgets, schedules, and documents. No per-team fees, no 'select team' discount tier — every team counts the same, because every team gets the same tools."

**Coach pricing bridge (Segment 4) — the "$19/mo, $10 less than standalone" line is retired:**
- ⚠ **Superseded 2026-09-29 — see the amendment "The coach bridge, said truthfully" at the end:** the "carries over … automatically" wording below is retired.
- Coach-facing: "Start independently with the standalone Premium Coaches Portal at $29/month — everything you need to run your team, whether or not your organization is on FieldLogicHQ. When your org joins Club, your portal is **included** in their plan: your account carries over and you stop paying the standalone rate."
- Club-facing: "Club includes the Premium Coaches Portal for your **whole coaching staff** — every coach, every team, no per-team fee. Coaches already on the standalone portal? Their account carries over and rolls into your Club plan automatically."

**Free tier — "announcements free, communications workflow paid":**
- Free Tournament card — "Basic team/contact email" → **"Basic team announcements — one message to all your teams."**
- Tournament Plus card — "Email announcements and communications" → **"Communications workflow — templates, send scheduling, delivery tracking, and audience segmentation."**
- Comparison "Communications": **"Basic all-team announcement"** ✓ all tiers; **"Templates, scheduling, delivery tracking & segmentation"** — / ✓ / ✓ / ✓.

**Officials/scorekeepers off the free 3-seat count:**
- Comparison "Staff & Access" Officials row — Tournament "Counted toward limit" → **"Not counted"**; paid plans = Unlimited.
- FAQ "Is there a limit on staff accounts?" — replace the "officials count toward that limit on the free tier" sentence with: **"The free Tournament tier includes 3 staff seats. Officials and scorekeepers don't count against it — bring as many as your event needs. Paid plans have no staff seat limit at all."**
- Appendix officials row → "Not counted."
- **Amended 2026-10-07 (`/marketing`, Tournament admin redesign Stage 6): one name for one role — "volunteers".** The product's role is now **Volunteer** (it was "Scorekeeper", and the pricing page called the same people "officials" — a word a sports reader takes for referees, whom no plan seats). The FAQ sentence now reads: **"…add as many admins, schedulers, and volunteers as you need. The free Tournament tier includes 3 staff seats as a soft limit, but volunteers who score games or work the gate don't count against it — bring as many as your event needs."** The Tournament Plus card bullets and its "Running more than one tournament a year?" body say **"unlimited volunteers"**. No seat rule, gate or price changed (the exemption is `officialsFreeSeats`, untouched). The comparison row's label follows the same word wherever it is rendered.

**League naming (ratified 2026-06-22):** the $89 tier is **League Plus**; the free "League" floor stays held for its own launch. No new public change beyond keeping the page on "League Plus."

**Acquisition emphasis (persona pages / positioning):** lead Club and `/for-clubs` acquisition messaging toward the **mid-size dual-stream club (~8–14 teams)** — numerous, self-serve-able, sits in the lower band. Focus, not exclusion.

### 🆕 Coaches Portal "Explore" page upsell — APPROVED 2026-06-25 (build-ready)

In-app copy for the **free standalone-coach** Explore page (the rediscovery home for a free team, e.g. `/coaches/team/[id]/explore`). Replaces the single quiet org-only nudge with **two ranked messages**. Owner-approved 2026-06-25 via `/marketing`; price verified against `docs/agents/strategy/PLAN_PRICING_FACTS.md` (no drift), features verified against the live in-product upsell vocabulary (ScopeShelf / ScopeCeilingInterest). Naming canon: **Premium Coaches Portal** (never "Coach Premium" / "Coaches Portal Premium" / "Team plan").

**Intro line** — scope "free" to the cards so it doesn't fight the paid block: "…Turn on what's useful for your team — and ignore what isn't. **These are all free.**" *(was "It's all free.")*

**PRIMARY block — upgrade THIS team (prominent, elevated card):**
- Eyebrow: **PREMIUM COACHES PORTAL**
- Heading: **Ready for the full toolkit?**
- Body: "Upgrading keeps everything you've already entered — your roster, schedule and fees come straight across, nothing to re-type. Premium adds the tools for running a whole season:"
- Features (verified — matches in-product vocabulary): **Game lineups · Attendance tracking · Team documents · Dues schedules & automatic reminders · A season budget · Carry your roster into next season**
- Reassurance: "Everything above stays free."
- Price: **$29/month per team** *(monthly only — owner choice; no annual line on this surface)*
- CTA: **"Upgrade to Premium →"** when the team-plan checkout gate is open (dev / post-launch → `/coaches/start`) / **"See everything it includes →"** when gated (prod pre-launch → `/for-coaches`).

> **Canon extension (owner decision 2026-06-25):** "Carry your roster into next season" (season rollover) is newly added to the approved Premium upsell vocabulary — it was NOT previously in the ScopeShelf/ScopeCeilingInterest set. **Fundraisers and payables remain intentionally OUT** of the upsell vocabulary (real features, not part of the pitch).

**SECONDARY line — whole org (quieter, demoted, links `/pricing`):**
- "**Running a whole club or league?** FieldLogicHQ runs the entire organization — every team's rosters and schedules, your accounting, a public website for your members, and full tournament management with automated scheduling and brackets." → CTA "See organization plans →"
- Accuracy note: public website = League and up, accounting = Club; listed as general organization capabilities, **not** attributed to a specific price.

### Phase 1 amendments (applied 2026-05-27)
- `/for-tournament-organizers` planNote → "Free through Dec 31, 2026 — Founding Season · $390/year from Jan 2027"; CTA → "Start Free — No Credit Card →"
- `/pricing` Bridge 1 CTA → "Start Free — No Credit Card" (not "Start Free Trial")
- `/pricing` trust signal → "Tournament is free" (not "Tournament is the free plan")
- `app/page.tsx` — "Club" capitalized in Step 01 How It Works desc
- `/for-leagues` + `/for-clubs` — "Plans can change at any time" → "Upgrade or downgrade at any time"
- `/for-leagues` plan section sub → "League is opening soon. Express interest to be notified when self-serve checkout opens for your organization."
- `/for-coaches` ctaSub → "No commitment required."
- `/for-coaches` cross-sell Q → "Is your organization on FieldLogicHQ yet?"
- `lib/plan-config.ts` `tournament_plus.seatLimit` corrected 10 → 5 (also fixed in ComparisonTable, PLUS_FEATURES, pricing bridge body)

### Phase 2 amendments (applied 2026-05-27)
- `app/page.tsx` Step 03 desc → "Enter scores from the field, publish results, and keep your tournament history on record — every event your org has run, in one place." (removed roadmap hedge)
- `/for-leagues` "How it works" H2 → "Registration to final standings — four steps." (was duplicate of H1)
- `/for-leagues` Coaches Portal cross-sell body → "A complete workspace for one rep team — roster, lineups, budget, schedule, and documents. No org account needed. And when your organization joins FieldLogicHQ, their workspace carries over automatically."
- `/for-coaches` plan section sub → "One team, one tournament at a time — roster, lineups, budget, schedule, and documents, all in one place. Standalone, or as part of a Club subscription when your org joins."
- `/pricing` trust signals → "Tournament is free — no credit card required" + "Upgrade or downgrade at any time"
- `/pricing` Coaches Portal callout body → added bridge sentence: "When your org joins Club, your workspace carries over automatically."
- `/pricing` FAQ "What happens when my free trial ends?" → replaced with "What happens after the Founding Season offer ends?" (see Section 9 below for approved answer)
- `/pricing` FAQ "Do I need a credit card?" → updated to reflect Founding Season (no card required for Tournament Plus through Dec 31, 2026)
- `/pricing` "Express interest" stat body → removed "notification queue" language

### Phase 4 amendments (applied 2026-05-28)
- Seat limits removed from all paid plans (Tournament Plus, League, Club). Free Tournament tier retains 3-seat limit as soft abuse guard only.
- `lib/plan-config.ts` — `tournament_plus.seatLimit` and `league.seatLimit` set to 9999 (Unlimited)
- All pricing copy updated: Tournament Plus and League now show "Unlimited staff / admin seats" everywhere
- Comparison table Staff & Access row: Plus "5" → "Unlimited", League "10" → "Unlimited"
- Appendix quick-reference table updated accordingly
- FAQ "Are officials counted against my seat limit?" replaced with "Is there a limit on how many staff accounts I can have?" — answer clarifies unlimited on all paid plans, 3-seat soft limit on free tier only
- In-app upgrade banner for seat limit now applies to free Tournament tier only
- Members page: removed "Tournament Plus staffing pattern" note referencing 10-seat allowance

### Phase 3 amendments (applied 2026-05-27)
- `/pricing` segment picker expanded from 3 → 4 cards: "League or club leader" split into "House league administrator" and "Club executive" as separate cards
- `/pricing` upgrade bridge labels: "Tournament Plus → League" changed to "House league administrators"; "League → Club" changed to "Club executives"; body copy rewritten to remove tier-ladder framing and explicitly state no prior plan is required
- `/pricing` ComparisonTable Availability section: "Free trial / 14 days" row → "Founding Season offer / Free through Dec 31, 2026"; "Payment details at signup" for Tournament Plus → "No (Founding Season)"

### Sections in this document that are superseded by amendments
- **Section 2 Trust Signals** — see amendment above for current approved copy
- **Section 4 Card 2** — badge and CTA use "Founding Season" not "14-Day Free Trial"; see amendments
- **Section 6 Upgrade Bridges** — Bridge 2 and Bridge 3 labels and body copy are superseded; see amendments
- **Section 9 FAQ** — "What happens when my free trial ends?" and "Do I need a credit card?" are superseded; see Section 9 LIVE FAQ below
- **Appendix tournament slots** — Tournament Plus tournament slots are unlimited (9999), not 3; config was corrected

### ⏰ Post-Founding Season update checklist (before Jan 1, 2027)

> ⛔ **Overtaken 2026-10-26.** The offer closed early. The live pages took their built closed state (no callout, list prices, no Founding FAQ, the credit-card FAQ rewritten), so this checklist is history. `trialDays` stays as configured (Premium 0). The Founding history in this doc is **marked closed, not deleted**.

When December 31, 2026 passes, update the following before January billing activates:
- [ ] Hero sub — remove "no credit card required" from Tournament Plus mention
- [ ] Founding Season callout card on homepage and pricing page — remove or replace
- [ ] FAQ "What happens after the Founding Season offer ends?" — replace with cancellation FAQ
- [ ] FAQ "Do I need a credit card?" — update Tournament Plus answer
- [ ] ComparisonTable Availability section — update "Founding Season offer" row and "Payment details at signup"
- [ ] `lib/plan-config.ts` — review `trialDays` for `tournament_plus` before Stripe billing goes live
- [ ] Update this document to remove all Founding Season references

---

## SECTION 9 — LIVE FAQ (authoritative — supersedes original Section 9)

The following are the approved live FAQ answers as of 2026-05-27. The original Section 9 below retains useful framing guidance but the specific answers here take precedence.

> ⛔ *Both answers below are history (offer CLOSED 2026-10-26 (`BUSINESS_DECISIONS.md` 2026-10-26, "The Founding Season offer closes early")). The live `/pricing` page no longer has the first question, and its credit-card answer reads: "No. Tournament is free — no credit card, no time limit. The Basic Coaches Portal is free with no time limit too. Paid plans use secure Stripe Checkout."*

**Q: What happens after the Founding Season offer ends?**  
A: Tournament Plus is free through December 31, 2026 for organizations that sign up during the founding season — no credit card required. Starting January 2027, the standard rate of $39/month applies. We'll send a reminder before the offer closes. Your data and settings stay in place regardless of what you choose at renewal.

**Q: Do I need a credit card to get started?**  
A: No. Tournament is free — no credit card, no time limit. During the Founding Season (through December 31, 2026), Tournament Plus is also free with no payment details required. Starting January 2027, paid plans use secure Stripe Checkout.

*All other FAQ answers in original Section 9 remain approved and current.*

---

## Structural Notes

The new pricing model bundles all modules into four named plans. There are no à la carte module add-ons. Plans are named after organizational roles, not SaaS seniority tiers. This document contains all copy needed to build the pricing page.

---

## 1. PAGE LAYOUT (recommended structure, top to bottom)

```
[1] PAGE HERO — headline, subheadline, trust signals
[2] BILLING TOGGLE — Monthly | Annual (save ~2 months)
[3] PRICING CARDS — 4 plans, horizontal row
[4] FEATURE COMPARISON TABLE — full breakdown
[5] UPGRADE BRIDGE — 3 short "why upgrade" callout blocks
[6] MOST POPULAR CALLOUT — Club deep-dive justification
[7] TESTIMONIAL STRIP — 4 cards, one per plan
[8] FAQ — volunteer-org-first, 8 questions
[9] BOTTOM CTA — "Start Free" + "Talk to us"
```

---

## 2. PAGE HERO

### Primary Headline (H1)
> Plans that match how your organization actually operates.

### Alternative Headlines
> Simple, honest pricing for people who run community sport.

> From your first tournament to your full club — one platform that grows with you.

### Subheadline (shown below H1)
> Pick the plan that fits where you are today. No modules to buy separately. No seat surprises. No contract required.

### Alternative Subheadlines
> Every plan is built around what your organization needs to run — not arbitrary usage limits.

> FieldLogicHQ handles the admin. You handle the sport.

### Trust Signals (icon row beneath hero, 3–4 items)
- Canadian organization, Canadian pricing (CAD)
- No contracts — cancel anytime
- Plan-specific paid trials: 14 days for Tournament Plus, 30 days for League, 90 days for Club early adopters
- Plans can be changed at any time

---

## 3. BILLING TOGGLE

```
[ Monthly ]   [ Annual — Save 2 Months ]
```

**Toggle label copy options:**
- Annual (Save ~2 Months Free)
- Annual Billing — Pay for 10, Get 12
- Switch to Annual — You Save on Every Plan

**Tooltip/note on annual:**
> Annual plans are billed once per year. You can switch back to monthly at renewal. No penalty for upgrading mid-year.

---

## 4. PRICING CARDS

Layout: four equal-width cards in a horizontal row. Club card is visually elevated (border highlight, "Most Popular" badge). Cards include: plan name, subtitle, price, CTA, feature list, and a brief "not included" callout at the bottom of lower-tier cards.

---

### CARD 1 — TOURNAMENT (Free)

**Plan Name:** Tournament

**Subtitle/tagline:**
> Everything you need to run a basic tournament.

**Price Display:**

| Billing | Display |
|---------|---------|
| Monthly | Free |
| Annual | Free |

**CTA Button:**
> Get Started Free

**Feature List:**
- Manual tournament scheduling
- Basic standard team registration
- Waitlist management and team status tracking
- Score entry and results
- Standings
- Venue management
- Event announcements *(was "Public news posts" — owner 2026-12-02, `BUSINESS_DECISIONS.md` "The free Tournament plan's 'Public news posts' line is renamed 'Event announcements'"; same inclusion. Club News is a different inclusion on League Plus and both Club plans.)*
- Basic team/contact email
- Default FieldLogicHQ styling
- 3 staff / admin seats
- 1 tournament at a time *(was "1 tournament slot" — /marketing 2026-10-10, with one at a time built: a finished event no longer holds the slot; the count is unchanged. Single-sourced in `components/PricingSection.tsx`, both the full and the compact list.)*

**"What's next" upgrade nudge (bottom of card):**
> Need automated scheduling or bracket tools? → Tournament Plus

---

### CARD 2 — TOURNAMENT PLUS ($39 / $390)

**Plan Name:** Tournament Plus

**Subtitle/tagline:**
> Professional tournament management without the league complexity.

**Price Display:**

| Billing | Display |
|---------|---------|
| Monthly | $39 CAD / month |
| Annual | $390 CAD / year *(you save $78 — 2 months free)* |

**Badge:** 14-Day Free Trial

**CTA Button:**
> Start Free Trial

**Feature List:**
- Everything in Tournament
- Automated schedule generation
- Bracket generator
- Email announcements and communications
- Tournament archives and history
- Unlimited tournament slots
- Unlimited staff / admin seats
- Unlimited officials seats

**"Not included" callout:**
> This plan is built for tournament organizers who don't need league or club features. House league, accounting, and rep team management are not included — by design.

**"What's next" upgrade nudge:**
> Running a public-facing league or registrations? → League

---

### CARD 3 — LEAGUE ($89 / $890)

**Plan Name:** League

**Subtitle/tagline:**
> Manage your league, registrations, and public presence — all in one place.

**Price Display:**

| Billing | Display |
|---------|---------|
| Monthly | $89 CAD / month |
| Annual | $890 CAD / year *(you save $178 — 2 months free)* |

**Badge:** 14-Day Free Trial

**CTA Button:**
> Start Free Trial

**Feature List:**
- Everything in Tournament Plus
- Public organization page (branded, tournament-listed)
- House League — registration, divisions, seasons, and standings
- League-scoped communications
- Advanced member roles and permissions

**"What's next" upgrade nudge:**
> Managing finances, tryouts, or competitive teams? → Club

---

### CARD 4 — CLUB ($179 / $1,790) ⭐ Most Popular

> ⛔ **Repriced 2026-06-22 (Club Repackaging) — this card body is historical.** Club is now banded: **Club from $219/mo** (up to 15 teams) and **Club · Association** (15–30 teams). The Premium Coaches Portal is included for the **whole coaching staff — every team, no per-team fee**; the "$19/mo additional accounts" line below is **retired**. See the 2026-06-22 amendment at the top of this doc + `docs/agents/strategy/PLAN_PRICING_FACTS.md` (canonical). Public framing while early-access: "Club — from $219/mo"; do not publish the firm Club · Association band price until the cohort opens.

**Plan Name:** Club

**Badge:** Most Popular

**Subtitle/tagline:**
> The complete operating system for your sports organization.

**Price Display:**

| Billing | Display |
|---------|---------|
| Monthly | $179 CAD / month |
| Annual | $1,790 CAD / year *(you save $358 — 2 months free)* |

**Badge:** 14-Day Free Trial

**CTA Button:**
> Start Free Trial

**Feature List:**
- Everything in League
- Accounting — club ledger, budget vs. actual, and costs split across teams, with coach reminders *(was: "org ledger, invoicing, expense tracking, and payment reconciliation" — neither invoicing nor reconciliation exists; changed 2026-10-19, BUSINESS_DECISIONS "Marketing claims only what ships". Bank reconciliation returned 2026-11-07 after the BC9 walks (§481, §482) passed — see the next bullet.)*
- Bank reconciliation — check each statement against your books and find what’s missing *(added 2026-11-07, `/marketing` BC9b R-c: the Club Bank tab does exactly this. The Club plan panel adds “Type in a bank statement’s balance and see whether your books agree; when they don’t, it helps you find the difference.”; the billing page’s Club “What’s included” list says “Bank statement checks against your books” (the published article variant is frozen by the 2026-10-28 owner baseline and is unchanged); the Accounting module-catalog line says “bank statement checks”; the onboarding accounting step no longer says “track invoices”. Ships in the same promote as the Bank tab’s migrations. Help articles keep “reconciliation” in search words only, never a heading.)*
- Rep teams — tryouts, rosters, player documents, and season history
- Premium Coaches Portal for your whole coaching staff — every team included, no per-team fee *(was: "3 team accounts; additional at $19/mo" — retired 2026-06-22)*

**"Why most popular" blurb (shown within or beneath the card):**
> Most organizations choose Club because of what they stop doing: hunting down payments, managing tryouts over email, tracking team money in spreadsheets. Club eliminates the manual work that takes up treasurer and executive time all season. If your organization runs rep teams or manages money, it pays for itself quickly.

---

## 5. FEATURE COMPARISON TABLE

> ⚠ **RETIRED 2026-09-07 — owner ruling, `BUSINESS_DECISIONS.md` 2026-09-07.** The comparison table no longer renders on `/pricing`: it compared two live plans against two parked ones and had no column for the Premium Coaches Portal. **The plan cards are the comparison.** The rows below are kept as the historical inclusion record only; do not restore the table without a new ruling.

Full breakdown, grouped by category. Shown below the pricing cards with a "Compare all plans" toggle or section anchor.

### Table Headers

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|

---

### Category: Tournaments & Scheduling

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Non-archived tournament slots | 1 | Unlimited | Unlimited | Unlimited |
| Manual scheduling | ✓ | ✓ | ✓ | ✓ |
| Automated schedule generation | — | ✓ | ✓ | ✓ |
| Bracket generator | — | ✓ | ✓ | ✓ |
| Tournament archives and history | — | ✓ | ✓ | ✓ |
| Field and diamond management | ✓ | ✓ | ✓ | ✓ |
| Score entry | ✓ | ✓ | ✓ | ✓ |
| Standings | ✓ | ✓ | ✓ | ✓ |

---

### Category: Staff & Access

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Staff / admin seats | 3 | Unlimited | Unlimited | Unlimited |
| Officials seats | Counted toward limit | Unlimited | Unlimited | Unlimited |
| Advanced member roles and permissions | — | — | ✓ | ✓ |

---

### Category: Communications

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Email announcements | — | ✓ | ✓ | ✓ |
| League-scoped communications | — | — | ✓ | ✓ |

---

### Category: Public Presence

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Public organization page | — | — | ✓ | ✓ |
| Branded tournament listing | — | — | ✓ | ✓ |

---

### Category: House League

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| House League module | — | — | ✓ | ✓ |
| Player registration workflows | — | — | ✓ | ✓ |
| Season and division management | — | — | ✓ | ✓ |
| League scheduling and standings | — | — | ✓ | ✓ |

---

### Category: Accounting

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Accounting module | — | — | — | ✓ |
| Organization ledger | — | — | — | ✓ |
| Costs split across teams, with reminders | — | — | — | ✓ |
| Budget vs. actual | — | — | — | ✓ |
| Expense tracking | — | — | — | ✓ |

---

### Category: Rep teams

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Rep teams module | — | — | — | ✓ |
| Tryout registration | — | — | — | ✓ |
| Roster management | — | — | — | ✓ |
| Player document management | — | — | — | ✓ |
| Coaches portal | — | — | — | ✓ |
| Team financial management | — | — | — | ✓ |

---

### Category: Free Trial

| Feature | Tournament | Tournament Plus | League | Club |
|---------|-----------|-----------------|--------|------|
| Trial length | — | 14 days | 30 days | 90 days |
| Payment details at signup | — | ✓ | ✓ | ✓ |

---

## 6. UPGRADE BRIDGE CALLOUTS

Three short blocks, placed between cards or after the comparison table. Each makes the upgrade case in plain language.

---

### Tournament → Tournament Plus

**Headline:**
> Ready to stop building schedules by hand?

**Body:**
> Tournament Plus gives you automated scheduling, bracket generation, and email communications. For organizations running more than one event a year, the time saved on schedule builds alone is worth the upgrade.

**CTA:** Start Free Trial

---

### Tournament Plus → League

**Headline:**
> Running a public-facing organization?

**Body:**
> League adds a branded public page for your organization, a full house league module with registration and season management, and the advanced permissions your registrar and division coordinators need. One platform for everything members interact with.

**CTA:** Start Free Trial

---

### League → Club

**Headline:**
> Still managing rep team finances in spreadsheets?

**Body:**
> Club adds full accounting and rep team management — the two things that consume the most volunteer time in any organization. A club ledger with budget vs. actual, club costs split across teams with reminders, tryout coordination, roster management, player documents, and a coaches portal are all included. Most Club organizations recover that time within the first season.

**CTA:** Start Free Trial

---

## 7. MOST POPULAR CALLOUT SECTION (Club deep-dive)

This is a standalone section below the pricing cards — a brief feature callout block that explains why Club earns the "Most Popular" designation despite being the highest-priced plan.

**Section Headline:**
> Why most clubs choose the Club plan

**Section Subheadline:**
> It's not about features. It's about time.

**Body:**
> The two tools that Club adds — accounting and rep team management — are where sports organizations lose the most time every season. Chasing payments. Reconciling who owes what. Coordinating tryouts over email. Keeping track of player documents. Sending rosters to coaches who then manage their own spreadsheets.
>
> Club centralizes all of it. Treasurers get a real ledger. Team managers stop chasing paper. Coaches have their own portal. And the executive doesn't spend Sunday nights in a spreadsheet.
>
> That's why it's the most popular plan — not because organizations want the most features, but because they want their volunteer hours back.

**Icon callouts (3-column layout):**

| Icon | Label | Microcopy |
|------|-------|-----------|
| ⏱ | Hours recovered every season | Accounting and rep team tools eliminate the manual coordination that costs volunteer orgs most of their time |
| 📋 | One place for everything | Rosters, finances, documents, schedules, and communications — no more fragmented tools |
| 👥 | Built for the whole org | Treasurers, coaches, registrars, and executives each get the access they need without stepping on each other |

---

## 8. UPGRADE-ORIENTED MICROCOPY

Short text fragments for use in banners, tooltips, and inline upgrade prompts throughout the platform.

### In-app upgrade banners (by feature gate)

**When a user hits the 1-tournament limit (Tournament plan):**
> Running more than one event? Tournament Plus removes the single-tournament limit — run as many as you need.

**When a user tries to add a 4th staff member (Tournament free plan):**
> You've reached the 3-seat staff limit on the free Tournament plan. Upgrade to Tournament Plus for unlimited staff seats.

**When a user accesses a gated feature (communications):**
> Email announcements are included on Tournament Plus and above. Upgrade to reach your participants directly from FieldLogicHQ.

**When a user accesses a gated feature (bracket generator):**
> Bracket generation is a Tournament Plus feature. Your current plan supports manual scheduling.

**When a user accesses a gated feature (public site):**
> A public organization page is included on League and above — give your members a place to find your schedule, results, and registration.

**When a user accesses a gated feature (house league):**
> House League management is included on the League plan. Upgrade to run registrations, manage divisions, and publish standings publicly.

**When a user accesses a gated feature (accounting):**
> The Accounting module is included on the Club plan. Keep the club's ledger, check spending against your budget, and split club costs across teams in one place.

**When a user accesses a gated feature (rep teams):**
> Rep Team management is included on the Club plan — tryouts, rosters, documents, and a coaches portal, all connected.

### Billing page plan comparison microcopy

**Below plan name on billing page (current plan card):**
- Tournament: You're on the free plan. Upgrade anytime — no credit card required until you're ready.
- Tournament Plus: You're on Tournament Plus. Running a league or registration workflow? League unlocks those tools.
- League: You're on League. Need accounting or rep team tools? Club is the complete platform.

### Billing page upgrade card copy — question → action pattern (approved 2026-05-28)

Feature lists have been removed from upgrade cards. Each card now shows a self-identifying question, a one-sentence value line, and a link to open the plan article panel. The upgrade button is separate and stays visible for users who don't need convincing.

**Tournament Plus card:**
- Question: "Ready to stop building your schedule by hand?"
- Sub: "Tournament Plus handles schedule generation, brackets, and email communications — so you're not starting from scratch for every event."
- Link: "See what Tournament Plus includes →"

**League card:**
- Question: "Does your organization run a year-round league, or need a public-facing presence?"
- Sub: "League adds player registration, house league season management, a public org page, and automated parent notifications."
- Link: "See what League includes →"

**Club card:**
- Question: "Coordinating rep teams or managing org finances outside the platform?"
- Sub: "Club adds full accounting and rep team management — the two tools that take the most time from any volunteer organization."
- Link: "See what Club includes →"

**Article panel:** Clicking "See what [Plan] includes →" opens a right-side slide-out panel rendering the same content used by `/for-tournament-organizers`, `/for-leagues`, and `/for-clubs`. Content is sourced from `lib/plan-article-content.ts` — updating that file propagates to both the public pages and the billing panel.

### Annual upsell (on billing page, monthly subscribers)
> Switch to annual billing and get two months free. No other changes to your plan — cancel anytime at renewal.

---

## 9. FAQ SECTION

### Section Headline
> Questions? We've got answers.

### Section Subheadline
> Especially for volunteer-run organizations — we know the questions.

---

### Volunteer Organization FAQ (featured, appears first)

**Q: Is this too complex for a volunteer-run organization?**

> No — and we built it with volunteer-run orgs specifically in mind. FieldLogicHQ is used by associations where the "tech person" is whoever stepped up at the last AGM. The platform is designed around tasks that your team already does (scheduling, communications, score entry, registration) — just without the spreadsheets and email chains. You don't need to configure anything complicated to get started. Most organizations are running their first tournament within an afternoon of signing up. If you get stuck, the documentation covers every feature in plain language, and Club plan subscribers get direct support access.

---

### General FAQ

**Q: How does billing work?**

> Paid plans are billed monthly or annually in Canadian dollars. Monthly billing renews automatically each month. Annual billing is charged once per year — you pay for 10 months and get 12, which works out to roughly 2 months free. You can switch between monthly and annual at any renewal date. No contracts, no penalties.

**Q: What happens when my free trial ends?**

> At the end of your trial, your plan continues at the regular rate for the plan and billing period you selected. Tournament Plus trials run 14 days, League trials run 30 days, and Club early-adopter trials run 90 days. We'll send reminders before your trial ends. If you decide not to continue, you can cancel before the trial period closes and you won't be charged. Your data stays available for 90 days after cancellation in case you change your mind.

**Q: Can I change plans later?**

> Yes, at any time. If you upgrade mid-month, the new features are available immediately and billing adjusts pro-rata. If you downgrade, the change takes effect at your next billing date. There's no lock-in. Organizations often start on Tournament, try the platform, and upgrade as their needs grow — that's exactly how the plans are designed.

**Q: Do I need a credit card to get started?**

> No card is required for the free Tournament plan. Paid plan trials use secure Stripe Checkout and collect payment details at signup, with the first payment charged automatically only after the trial ends.

**Q: What if we get stuck?**

> FieldLogicHQ is designed to be self-serve — every workflow is built to be completed without needing to contact anyone. Documentation covers every feature in plain language, written for administrators who aren't technical. In practice, most organizations are fully operational after an afternoon of setup. If something isn't clear, the documentation is the first place to look, and it's updated as the platform evolves.

**Q: Can I use FieldLogicHQ for multiple sports?**

> Yes. The platform is sport-agnostic — it's used by softball associations, hockey organizations, soccer leagues, and baseball clubs. You configure your organization around your sport: field naming, team structures, scoring, and season setup all work across sports. If you run multiple associations, each one is managed as its own organization within the platform.

**Q: Is there a limit on how many staff accounts I can have?**

> Not on any paid plan. Tournament Plus, League, and Club all include unlimited staff seats — add as many admins, schedulers, and scorekeepers as you need. The free Tournament tier includes 3 staff seats as a soft limit. On the free tier, officials count toward that limit; on all paid plans there is no staff seat limit at all.

**Q: Is there a setup fee or onboarding cost?**

> No. There are no setup fees, implementation costs, or onboarding charges. You sign up, create your organization, and start using the platform. The documentation covers every setup step, including first-season configuration, accounting setup, and rep team structure.

---

## 10. TESTIMONIAL THEMES (copy directions — one per plan)

These are intended as guidance for sourcing real testimonials or writing representative ones. Do not publish these as real quotes.

---

**Tournament plan testimonial direction:**

*Profile:* A first-time tournament organizer — a parent volunteer, minor sports coordinator, or new committee member who has never managed an event digitally before. They were expecting a learning curve and were surprised by how quickly they got started. The copy should focus on ease of setup, not features. The emotional payoff is confidence: "I actually knew what I was doing."

*Theme:* "I ran my first tournament in two days and didn't need help from anyone."

---

**Tournament Plus testimonial direction:**

*Profile:* A tournament director or organization that runs 3–5 events per year across multiple age divisions. They used to spend hours building schedules in Excel. The copy should be about time savings and professionalism — they now look like they have a dedicated operations team, even though it's still just 2 people. The emotional payoff is relief and scale.

*Theme:* "What used to take a full weekend now takes a couple of hours."

---

**League testimonial direction:**

*Profile:* A recreational league registrar or operations lead. They replaced a combination of a WordPress site, Google Forms for registration, and email blasts to division coordinators. Everything was disconnected. The copy should focus on consolidation — one login, everything in one place, members can actually find information. The emotional payoff is order and legitimacy.

*Theme:* "Our members can actually find everything now. It looks like a real league."

---

**Club testimonial direction:**

*Profile:* A club executive or treasurer of a competitive sports organization — softball association, hockey club, soccer club. The copy should focus on the accounting and rep team tools specifically. Before Club, they were managing rep team finances in spreadsheets, coordinating tryouts over email, and spending significant time tracking which families owed what. The emotional payoff is recovered time — hours per week that now go somewhere useful.

*Theme:* "I used to spend every Sunday night in a spreadsheet. That's done."

---

## 11. VISUAL HIERARCHY RECOMMENDATIONS

**Page flow priority:** Hero → Toggle → Cards → Comparison Table → FAQ → Bottom CTA

**Club card visual treatment:**
- Elevated appearance: slightly taller card, subtle drop shadow or border highlight in brand accent color
- "Most Popular" badge: top-right badge, solid accent color background, white text
- The badge should read "Most Popular" — not "Best Value" or "Recommended." Most Popular is a fact claim; the other two are opinions that invite skepticism.
- The card body copy (the "why most popular" blurb) should appear inline on the card or immediately adjacent — don't make users scroll to justify the choice

**Annual billing toggle:**
- Default state should be Annual (not Monthly) — it shows the better value and anchors the user's expectations higher. Monthly toggle should still be one click away.
- Show savings clearly on annual view: add "Save $X" or "2 months free" beneath each paid plan price on annual toggle

**Feature comparison table:**
- Group by category (as structured above) — don't flatten into a single alphabetical list
- Use ✓ for included, — (en dash) for not included. Avoid ✗ — it feels punitive. The dash is neutral and the card copy already handles the "not included" framing for lower tiers.
- Sticky header row on scroll
- Highlight the Club column with the same accent treatment as the pricing card

**Upgrade bridge callouts:**
- Place between the comparison table and the FAQ
- Style as a 3-column feature callout row, not a plain text block
- Each callout should have an icon or visual to break up the text

---

## 12. FRICTION-REDUCTION SUGGESTIONS

**Pricing anxiety:**
- The "no credit card required" signal should appear near each CTA button — not just in the FAQ. Repeat it visually where decisions happen.
- Add the "cancel anytime" reassurance inline on the paid plan cards, not just in the FAQ
- Show "CAD" clearly and early — Canadian orgs are accustomed to seeing USD pricing on US SaaS tools and calculating conversion in their heads. Making CAD explicit immediately removes that friction.

**Feature comprehension:**
- Avoid feature jargon in the card lists. "Bracket generator" is fine. "Automated schedule generation" is fine. Don't write "advanced scheduling engine" or "dynamic bracket management" — plain language wins.
- For the comparison table, consider adding a one-line description below each category header so users understand what they're evaluating without needing to click into docs.

**Plan selection confidence:**
- The subtitles (one-line tagline per plan) do the heaviest lifting for self-selection. Keep them visible at all times — don't collapse them on mobile.
- Consider adding a "Not sure which plan is right?" link that anchors to the FAQ or surfaces a 3-question self-selection tool.

**Mobile layout:**
- On mobile, default to showing the Club card first (since it's Most Popular) rather than left-to-right ordering, which would show Tournament first and require the user to swipe to reach the recommended plan.
- Make the billing toggle persistent (sticky) so users can switch between monthly and annual pricing while scrolling through plans.

**Trust signals:**
- Add a "Used by Canadian sports organizations in [sport], [sport], and [sport]" signal beneath the hero — specificity builds trust better than generic "trusted by X organizations."
- If you have org logo permission from any current customers, a small logo strip near the bottom of the page outperforms any written testimonial for purchase confidence.

**CTA text:**
- "Get Started Free" for Tournament — zero friction
- "Start Free Trial" for all paid plans — sets expectation (trial, not commitment)
- Bottom-of-page secondary CTA: "Have questions? Talk to us." — provides an escape valve for orgs that need reassurance before signing up

---

## 13. BOTTOM CTA SECTION

**Primary CTA:**
> Start running your organization on FieldLogicHQ.

**Subtext:**
> Free plan available. Paid trials collect payment details up front and charge only after the trial. Cancel anytime.

**Button 1 (primary):**
> Get Started Free

**Button 2 (secondary):**
> Have questions? Talk to us.

**Supporting copy below buttons:**
> All plans are billed in CAD. No contracts. No setup fees.

---

## APPENDIX: PRICING QUICK REFERENCE

> ⛔ **Superseded as a source of truth.** Canonical plan names / prices / capacity now live in `docs/agents/strategy/PLAN_PRICING_FACTS.md` — do not cite the numbers below. The table is historical (pre-2026-06-22 Club repackaging): the "$89 League" is now **League Plus**, and Club is now banded (**Club** ≤15 / **Club · Association** 15–30). Reference the Facts doc instead.

| | Tournament | Tournament Plus | League | Club |
|---|---|---|---|---|
| Monthly | Free | $39 | $89 | $179 |
| Annual | Free | $390 | $890 | $1,790 |
| Annual savings | — | $78 (~2 months) | $178 (~2 months) | $358 (~2 months) |
| Staff seats | 3 | Unlimited | Unlimited | Unlimited |
| Officials seats | Counted toward 3-seat limit | Unlimited | Unlimited | Unlimited |
| Non-archived tournament slots | 1 | Unlimited | Unlimited | Unlimited |
| Automated scheduling | — | ✓ | ✓ | ✓ |
| Bracket generator | — | ✓ | ✓ | ✓ |
| Communications | — | ✓ | ✓ | ✓ |
| Tournament archives | — | ✓ | ✓ | ✓ |
| Public organization page | — | — | ✓ | ✓ |
| House League module | — | — | ✓ | ✓ |
| Accounting module | — | — | — | ✓ |
| Rep teams module | — | — | — | ✓ |
| Unlimited staff seats | — | ✓ | ✓ | ✓ |
| Free trial | — | 14 days | 30 days | 90 days |

---

## AMENDMENT — Two-family coach framing: "tournament companion vs team operations HQ" (applied 2026-07-26)

Executes the 2026-07-25 strategy handoff (BUSINESS_DECISIONS.md two-family ruling; shipped with free-portal A2 re-chrome). The tier language is now live copy: the FREE Coaches Portal = the coach's **companion for the tournaments they enter**; the **Premium Coaches Portal = the team's operations HQ** for the whole season. No price, plan-name, capacity, or gate change; Founding Season lines ("free until Jan 1, 2027, then $29/month") and "your free tools stay free" kept verbatim.

**Applied copy (live files are authoritative; this records approved intent):**
- **/for-coaches hero sub:** "Every coach on FieldLogicHQ starts with the free Coaches Portal — a companion for the tournaments you enter. The Premium Coaches Portal turns it into your team's operations HQ: roster, lineups, budget, schedule, and documents for the whole season. No org account needed, and your workspace carries over if your organization joins later."
- **/for-coaches plan section sub:** "Your free portal follows your tournaments. Premium is the operations HQ for the whole season — roster, lineups, budget, schedule, and documents in one place. Standalone, or included with Club when your org joins."
- **/for-coaches plan tagline + /pricing coaches callout body:** "The operations HQ for one rep team — roster, lineups, budget, documents, and schedule…" (replaces "The full coaching workspace…" / "A standalone workspace…").
- **/pricing coach segment card:** "Your free Coaches Portal follows every tournament you enter. Premium is the operations HQ for one competitive team — roster, lineups, budget, and schedule. No org account needed."
- **In-portal upsells:** Explore premium block body now reads "…Premium turns this portal into your team's operations HQ, with the tools for running a whole season:"; afterglow upgrade panel reads "…the Premium Coaches Portal — your season operations HQ: lineups, attendance, documents, dues automation, and a season budget." (ScopeShelf one-liners deliberately left quiet — no framing bloat on the smallest surfaces.)

**Drift fix in the same pass (reconciled to PLAN_PRICING_FACTS.md — Premium Coaches Portal is LIVE, self-serve, $0 comp during Founding Season):** the /pricing page's static coach copy still said "coming soon / can't buy" in four places while the checkout was open. The coach segment card, hero sub, and the three coach-touching FAQs now flip with the team checkout gate (live copy + real /coaches/start link when open; the old express-interest copy only when gated). The page metadata description is now availability-agnostic so it can never drift again. League Plus / Club "coming soon" copy untouched (still correct).

---

## AMENDMENT — In-portal Premium bridges, free Coaches Portal (applied 2026-07-27, B3)

Free Coach Portal Experience **Phase B3**. Records the in-product upsell copy that ships with it. **No price, plan-name, capacity, or gate change** — every price/date line still reads from the existing Founding Season promo gate, and all four surfaces reconcile to `docs/agents/strategy/PLAN_PRICING_FACTS.md` (Premium Coaches Portal $29/mo · $290/yr, $0 until 2027-01-01).

**The binding constraint this copy works inside — the pressure ladder** (`FREE_TIER_STRATEGY_PLAN.md` D5): in-portal surfaces before and during a tournament stay **pitch-free**; the single earned ask is the post-event afterglow. Team-tools pages (roster / schedule / fees / announcements / Explore / Overview) carry the quiet info-first ScopeShelf as a standing exception. B3 adds nothing to the pre-event or game-day tournament record. **Owner call 2026-07-27 (◆L1): the plan's proposed multi-game-day lineup callout was DROPPED rather than excepted** — the ladder stands.

**New / changed copy:**
- **Afterglow lead (post-event tournament record, free tier only):** "That's the first line of {Team}'s season history." — falls back to "That's a wrap for {Team}." when no completed scores exist. Supporting line: "Your Coaches Portal stays free between tournaments — but the record, who played and who earned an award go with the event unless you keep them." **Deliberately does NOT restate the win-loss record** (the hero result card directly above owns that number).
- **Afterglow upgrade panel** (`ScopeCeilingInterest`, checkout-open branch) retitled to the moment rather than the toolkit: eyebrow "Premium Coaches Portal" / heading **"Keep the season, not just the weekend"** / body "Season history across every event, playing time, attendance and team awards — plus lineups, dues automation, documents and a season budget." Promo/price sentence unchanged. (Supersedes the 2026-07-26 "…your season operations HQ: lineups, attendance, documents, dues automation, and a season budget" wording **for this panel only**; the Explore block keeps "Ready for the full toolkit?" + the operations-HQ framing.)
- **Team Tournaments list shelf** (NEW surface, `ScopeShelf section="tournaments"`, renders only at 2+ entries): "Second event, same roster. Premium carries your roster, staff and results from one tournament to the next — and into next season — instead of starting from a blank list each time." + the standard "Your free tools stay free" / promo / CTA lines.
- **Fees shelf lead** (NEW, renders only at 5+ players owing): "{N} players still owe — that's {N} reminders to send by hand." A statement of the coach's own numbers, not a claim about the product.
- **Explore capability list** gains **"Assistant coaches with their own sign-in"** (verified: the Premium portal's Staff section is head-coach-gated only, no plan gate — accurate for the standalone $29 portal, not a Club-only capability). The free `basic_coach_*` model has no assistant-coach concept at all, so this is the only place a free coach can learn it exists.

**Feature-vocabulary additions to the approved list** (previously: game lineups · attendance · team documents · dues schedules & reminders · season budget · carry your roster into next season): **assistant coaches with their own sign-in**, **season history across every event**, **playing time**, **team awards**. All four verified against shipped Premium surfaces (Staff; Insights → Results / Playing time / Attendance / Awards).

---

## AMENDMENT — Demo-door lines on the pricing surfaces (applied 2026-08-10)

> **Superseded 2026-11-25:** both public demos are retired and these lines are gone from the pages. The "Not ready?" line now
> points at the 90-second walkthroughs (`RETIRE_PUBLIC_DEMOS_PLAN.md`, "Words for /marketing").

Records the demo-adjacent copy that shipped with the door placements (design ruling 2026-08-10;
BUSINESS_DECISIONS.md "THE DOORS ARE OPEN"). No price, plan-name, capacity, or gate change.

**New copy (marketing pricing surfaces only, rendered only while the demo doors are on):**
- **Under the Tournament Plus card's CTA:** "Not ready? See a live tournament first →"
- **Under the Premium Coaches Portal card's CTA:** "Not ready? See a coach's season first →"
  — text-weight lines BELOW the buy CTA, never buttons; product-specific wording is deliberate
  here (both doors share one screen) and deliberately NOT used in the homepage hero, where the
  twin doors share the ratified "See it live — no sign-up" label and the card titles disambiguate.
- **Club segment card** (the "What does your role look like?" picker): CTA is now
  **"See what Club includes"** and NAVIGATES to /for-clubs — the express-interest form waits
  there, one scroll below the "Both halves are live today" demo block. (Route-to-proof ruling;
  League Plus's segment card deliberately stays "Express interest in League Plus" — no demo
  exists for it, and a door pattern must never promise one.)

**Voice-pass fixes in the same session:** the /for-coaches door note reads "Walk a full season —
tryout day to season's end" (dropped an ambiguous "real team's"); the /for-clubs block body reads
"tournaments and the Premium Coaches Portal" (dropped "the tournament platform"); the 2026-08-10
changelog demo line broadened to "homepage, product pages, and pricing."

---

## AMENDMENT — The coach bridge, said truthfully (applied 2026-09-29, /marketing)

Executes the `BUSINESS_DECISIONS.md` 2026-09-28 "coach bridge" handoff (Club readiness Stage 2,
session 2 — the move built and committed `b2b87429`, not released). **These words ship in the same
release as the move** — before it, production still runs the old partial transfer, so no surface
may promise more than the release delivers.

> **Applied to the closed state 2026-11-18 (owner, on-sale pages Ask 13; Part 0 at the top):** until the coach-into-Club move is on
> production and proved, every "bring your team in with everything you've built" sentence reads **"you won't be charged for the
> portal again"** instead (the money rule below, which is the one fact Facts allows). The full sentence returns only with the move.

**The rule for every bridge sentence:**
- **Never "automatically", never "carries over".** A coach's team moves into a club when the club
  brings it in and **both sides say yes** — a request and an answer, not a background event.
- **Name Club.** Only a Club (the plan with Rep teams) can bring a team in. "When your organization
  joins FieldLogicHQ" is false for a league or tournament organization.
- **What moves: "everything you've built"** (the product's own sentence lists it: seasons, roster,
  schedule and results, practices, lineups, attendance, awards, development, tryouts, documents,
  money records, and the staff).
- **Money, coach-facing: "you won't be charged for your own portal again"** — never a refund, a
  credit, proration or money back (owner ruling 2026-09-28; build-enforced on the product's words).
  Club-facing: "included in your plan", never a price.

**Applied copy (live files are authoritative; this records approved intent):**
- **/for-coaches hero (both variants):** "…No organization account needed, and if your organization
  moves to Club, it can bring your team in with everything you've built." · **meta description:**
  "…No org account needed, and if your organization moves to Club, it can bring your team in."
- **/for-clubs, "Do coaches need access before Club opens?":** "The Coaches Portal is also available
  standalone — coaches can start on their own today. When you move to Club, you can bring each
  coach's team in with everything they've built, and it's included in your plan from then on."
- **/for-leagues, Coaches Portal card:** "…No org account needed. And if your organization moves to
  Club, it can bring each coach's team in with everything they've built."
- **/pricing, "What if I only manage one competitive team?" (both variants):** "…If your
  organization moves to Club later, it can bring your team in with everything you've built."
- **Coach sign-up, "Club-ready when your org joins":** "If your organization moves to Club, it can
  bring your team in with everything you've built — and you won't be charged for your own portal
  again." ("your roster, budget and documents stay yours" retired — after a move the club holds them.)
- **Unchanged, already right:** the /for-coaches bridge card (rewritten 2026-08-20: both sides
  approve, "you stop paying the standalone rate").

**The in-product words** (one module, `lib/team-move-words.ts`, guarded by
`tests/unit/team-move-words.test.ts`): page names **ruled as drawn** — the club's **"Bring in a
coach's team"** (names the act; never reuses "Coaches Portal", which the club's own coaches use) and
the coach's **"Join a club"**. Voice pass: the coach's-plan line reads "…won't be charged for their
own Coaches Portal again. **Billing for it stops** the moment the move completes." ("It stops" could
read as the portal stopping); a club at its cap is "it", never "they"; a comma in "From then on, the
club starts and closes its seasons."

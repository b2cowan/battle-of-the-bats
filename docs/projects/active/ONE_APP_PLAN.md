# One app: families, fans and staff, in the app stores — Strategy and plan

> **Status:** on the board (`one-app`). **The owner ruled all twelve asks on 2026-12-11** (§10): eleven as recommended
> (option A), and Ask 9 as B (the app starts under his own name). Logged in the decisions log the same day (four entries
> dated 2026-12-11). The Android half of Stage A1 ran 2026-12-11/12 (§9). **Ruled 2026-12-12: Android first, in full; the iPhone half waits** (§9).
> **Evaluated 2026-12-19 as two paths** (§9): the store path's gaps, and **Track C, "feels like an app"**, with its first
> stage drawn. Owner page: https://claude.ai/artifact/Eq9vvEJtdwb8xJtzJgxZXX. **The owner ruled 23 of its 28 questions the
> same day** (§9, "Track C rulings"). The five store questions (S1 to S5) are open. Track C's first
> session, C1-A (the app's own top bar), was built and its walk passed 43 of 43 on 2026-12-19 (§702). C1-B (tournament and
> club pages inside the app: no website footer, the app's bar on club pages) was built 2026-12-19, its four asks ruled as
> recommended, and its walk passed 30 of 30 the same day, all four owner calls "As built" (§704).
> **Created:** 2026-12-11 · **Branch:** dev
> **PM brief:** [ONE_APP_PM_BRIEF.md](ONE_APP_PM_BRIEF.md)
> **Owner page (the app drawn, the ladder, the asks):** source [ONE_APP_STRATEGY_PAGE.html](ONE_APP_STRATEGY_PAGE.html), published as a Claude Artifact (link in the board line's files and in §15).
> **What this plan is:** a program over existing projects. It decides the shape of the app and the order of work. It does
> not restate another plan's stage list: where a stage already has a home (signed-in family accounts, online payments,
> Messages), this plan points there.

## 1. Goal

One FieldLogicHQ app that a parent, a fan, a coach or a club volunteer finds in the App Store or Google Play, opens, and
gets everything that belongs to them: every child, every team, every club, every tournament, behind one sign-in. The
plan goes from today's product (a complete staff product on phones, a public tournament site, and a family area that is
built and switched off) to that app in stages that each ship something whole.

## 2. The argument in one page

1. **A store app is the right call, for a reason that did not exist in July.** The 2026-07-28 entry that set a native app
   aside rested on "nothing in the brief is currently unreachable on the web app" (`BUSINESS_DECISIONS.md:4385`). That
   was true for organizers, coaches and fans. It is not true for families: on an iPhone a web app can only buzz a parent
   after they add it to the home screen by hand, and the family notifier says in its own header that a family "cannot be
   promised a push notification yet" (`lib/family-notify.ts:14-17`). Parents also look for a team app in the store,
   which is where TeamSnap and TeamLinkt are. The reason behind the July entry has stopped applying to the audience this
   plan is about.
2. **The store app should be the product we have, in a native shell. It should not be a second product.** Every screen
   stays a web screen in the one codebase. The shell adds only what a browser cannot do: dependable push, links that
   open the app, the store listing, and later the lock-screen scoreboard. A rewrite of the family screens would give a
   one-person team two products and two release trains, which is the cost the July entry was right to refuse.
3. **The container is the small part. What a parent finds inside is the large part.** Wrapped as it stands today, the app
   would give a parent almost nothing: the family area answers "not found" until a server switch is on
   (`lib/family-guardian.ts:40`), families get email only, there is no inbox for them to read, chat is paused, and there
   is no place to see what they owe. A store listing does not fix any of that. TeamSnap's rebuilt app shipped with
   pieces missing and its reviews show what that costs (§5).
4. **So: two tracks.** Track A builds the container and gets through the stores' long lead times (a business entity,
   developer accounts, review). Track B builds what is inside, one release at a time, starting with the part that is
   finished today (tournament followers and staff) and then families.
5. **Where we can beat the incumbents is narrow and real** (§7): free to families with no ads; one app for every child,
   club and tournament; alerts that arrive and are few; two households done properly; money a parent can read; a club
   that runs the same product on a desk and a phone. Most of these are positions the product already holds on paper
   (no per-family fee, "the game weekend never sells", families told only for real changes). The app is where a family
   feels them.

## 3. What exists today (read in the code, 2026-12-11)

| Area | State | Evidence |
|---|---|---|
| One installable web app: manifest, service worker, offline copies of public tournament pages, install prompts (Android prompt, iPhone hint, a "Get the app" QR page) | Built | `app/manifest.json/route.ts`, `public/sw.js`, `components/InstallAppPrompt.tsx`, `app/(consumer)/account/get-the-app/page.tsx` |
| The app's own shell for a visitor: Home (the directory), Scores, Following, Account; the Chat tab is hidden by the pause | Built | `app/(consumer)/layout.tsx`, `components/consumer/ConsumerNav.tsx:45-48` |
| Web push for staff (registrations, payments, scores, roster, tryouts and more) with per-person bell / push / email settings | Built | `lib/notify.ts`, `lib/notification-labels.ts`, `/account/notifications` |
| Web push for fans: signed-in followers of an event on Tournament Plus or higher | Built | `lib/fan-notify.ts` |
| Push for families | None by design, until delivery is proved on real phones | `lib/family-notify.ts:14-17` |
| Following a team or tournament with no account, kept on the device | Built | `app/api/consumer/follows/route.ts` |
| Public tournament site: schedule, standings, playoffs, results, teams, news, rules, a live "my team" dock | Built | `app/[orgSlug]/[tournamentSlug]/*`, `components/public/MyTeamDock.tsx` |
| Registering a team and paying its fee (card or Canadian bank debit, Stripe) | Built | `app/api/register/route.ts`, `app/api/pay/team/[token]` |
| Score entry from a phone: scorekeeper volunteers, officials, admins, rep coaches (game-day console), house league coaches | Built | `app/api/scorekeeper/…`, `lib/coach-game-day.ts` |
| Signed-in family area: accept the invitation, a child's team schedule with Up next, In / Late / Maybe / Out, one personal calendar feed, "Your sign-up", the season recap, who is connected to the child; several children across teams and clubs on one account | Built, switched off | `app/(consumer)/family/*`, `lib/family-guardian.ts:40` (`GUARDIAN_TIER_ENABLED`), cap of 2 guardians per child `:43` |
| A bell or inbox a family can read inside the app | Bell rows are written; no bell is mounted in the family shell | `lib/family-notify.ts`, `app/(consumer)/layout.tsx` |
| Chat | Paused by one switch. When it ran it was organizers and coaches only; families were never in it | `lib/chat-pause.ts:27` |
| Coach announcements to families | Email only | `lib/rep-team-announcements.ts` |
| Family payments: house league fees, club events, tournament team fees, sponsorships, from an emailed or on-page link; no saved cards | Built | `lib/stripe-connect.ts:138-166`, `app/api/pay/{league,team}/[token]` |
| Rep team dues: installments tracked by the coach, reminders by email | Built, with no online pay path found | `app/api/coaches/…/dues/*` |
| Calendar feeds: family, coach, house league coach, a team's public feed | Built | `app/api/family/calendar/[token]`, `app/api/calendar/*` |
| Coaches Portal on a phone: bottom bar, More sheet, one sheet frame; roster, lineups, schedule, practices, attendance, game day, money, tryouts, awards, photos, documents, staff | Built | `components/coaches/CoachesBottomNav.tsx`, `components/coaches/SheetFrame.tsx` |
| Club and tournament admin on a phone: a phone bar and More; every module opens | Built; some screens are trimmed on a phone and none has been judged as a phone task | `components/admin/kit/AdminKitBottomNav.tsx` |
| Accounts: email and password, optional two-step sign-in; one person may hold several hats across organizations; a parent is a person, never an organization member | Built | `lib/auth.ts`, `lib/user-contexts.ts:46-53` |
| A native shell, a store listing, links that open an app, a token sign-in for apps | None | no `android/`, `ios/`, `.well-known/` files; `package.json` |
| Text messages (SMS) | None, and no ruling either way | — |
| Player (child or teen) accounts | None; an account holder must be 18 or older | `lib/legal-documents/terms/2026-11-28.md:28` |

"A solid mobile framework for staff" is accurate: the installed app, staff push, the bell, the coach and admin phone
bars, the sheet frame, and the scorekeeper, official and check-in screens. The family and fan side has the foundations
(accounts, the family area, follows) and stops there.

## 4. Standing decisions: what this plan keeps, and what it asks to change

Past decisions are read here for their reasons. Where the reason still holds, the plan keeps the decision. Where the
reason has stopped applying, the plan says so and raises an ask.

**Kept (the reason still holds):**

| Decision | Where | Why it still holds |
|---|---|---|
| One app, one listing, one identity; never an app per tournament or per club | `BUSINESS_DECISIONS.md:4660`, `:4696` | Store rules forbid the alternative, and one app for every child and club is the main advantage over the incumbents |
| Everyone signs in for anything private; public means tournaments and team public pages | `:1865` | A no-login door is a second identity system |
| A family gets its account when the child is placed on a team; the emailed "Your sign-up" page stays; RSVPs are answered in the app | `:1675` | Sign-up must stay free of friction. Ask 8 adds a voluntary earlier door, which the ruling did not cover |
| Fans follow and watch with no account; alerts are what signing in gets | `:4649` | One store of alert settings; the reason is about not having two, and a store app does not change that |
| No per-family fee, no new price | `PLAN_PRICING_FACTS.md:134`, `:236` | Charging parents for basics is the most resented thing in this market (§5) |
| No adult-to-player private messages; players are never members; two adult staff in a family room; a family's reply reaches staff only | `:2480-2486`, `:4682` | Canadian safeguarding guidance; also what the stores expect of an app with minors' families in it |
| No child holds a login | consent draft; Terms 18+ | Unchanged. Teen accounts are a separate legal question (§11) |
| Nothing that names a child leaves the signed-in product | `:4291` | Unchanged |
| Alerts never carry a sales pitch; the game weekend never sells | `:4460`, `:4481` | This becomes a public promise in Ask 4 |

**Asked to change (the reason has moved):**

| Decision | What changes | Ask |
|---|---|---|
| 2026-07-28 "Native mobile app: KILLED… the installed web app is the mobile strategy" (`:4382`) and the 2026-07-11 store-wrap triggers, Android first (`:4696`) | The store app goes ahead now, as the one app in a native shell on both stores. Still no second codebase, which is what the July entry was protecting | 1 |
| Family notifications are bell and email only (`lib/family-notify.ts`) | Families get push once delivery is proved on real phones in the shell | part of 1 and 3 |
| Chat is paused; its return for families "needs counsel sign-off and its own new entry" (`:2483`), while 2026-11-04 removed lawyer gates | Messages is scheduled as its own release, with a `/legal` review in place of a counsel gate | 6 |
| The family layer rides the Premium Coaches Portal and Club (`PLAN_PRICING_FACTS.md:134`); house league families on League Plus reach it through Stage 4a and no pricing line says so | The family app is included wherever the club or coach already pays for the team | 5 |
| Fan push is a Tournament Plus feature in full (`:4671`); "the phone buzz is the paid part" (`:4460`) | "Your game moved or was cancelled" buzzes for free; scores and bracket moments stay Tournament Plus | 7 |

**Records that disagree with each other (found while reading; none is changed here):**

- Push delivery on production is recorded as confirmed (`BUSINESS_DECISIONS.md:4385`, 2026-07-28), as never confirmed on
  Android (`:2491`, 2026-10-18), and as unconfirmed (`PUSH_DELIVERY_TEST_PLAN.md:3`). Stage A1 settles it on real phones.
  **A1 Android, 2026-12-12:** alerts do arrive on an Android phone and open the right screen (the device test, and a
  follower score alert sent through a long-running server), but staging never sent the follower score alert because
  our hosting drops work started after the reply (§9, A1 results, gap 1). So "confirmed on production" holds for the
  device test, and is very likely wrong for score alerts. The decisions-log lines change only through `/strategy`.
- "Following is the installed app only" (owner 2026-10-28, `memory/design_decisions.md:718`) is in the design log and
  not in the business decisions log, which still describes following in a browser (`:4566`).
- The board's family-accounts line lists "the published privacy page" as owed. A privacy page exists in the product
  (`app/legal/privacy/page.tsx`). Check which is true before the family switch-on.
- The archived unified-app plan's family phases (an approval queue, five family accounts per player, an account at
  registration) are superseded by the coach-only invitation, two per child, and the account at placement.

## 5. The market (researched 2026-12-11; sources in §16)

Confidence marks: **[V]** read on the vendor's or the store's own page; **[S]** a search summary or third party;
**[?]** unverified or conflicting. No Reddit threads could be read; complaint evidence is store and review-site text.
Re-verify any price before quoting it outside this plan.

| App | What a family gets | Who pays, and how families are charged | What reviewers resent |
|---|---|---|---|
| **TeamSnap** (classic) | Schedule, availability, chat, assignments (snacks, volunteers), photos, payments | Team or club plan; free tier with ads; **each parent** can pay to remove ads (TeamSnap+ in-app purchases from $1.99 to $79.99) [V] | "The ads are so invasive", "a spam machine" [V]; a parent who paid still sees ads for the paid tier [S] |
| **TeamSnap ONE** (rebuilt, launched 2025-11-18) | One schedule across teams, chat, free live streaming with an $799 camera, calendar sync; replays behind TeamSnap+ [V] | Club pays, quote only; families join **by invitation only** [V] | Features missing at launch (group email, volunteer sign-up, later restored); no computer use; one contact per child, "useless for divorced families"; parents missing chat messages [V/S] |
| **SportsEngine** (sold to PlayMetrics, closed 2026-05-01) | Schedule, chat, payments; separate tournament app (Tourney) | Organization pays; consumer app free with ads [S] | Chat alerts unreliable; only the registering parent has full access; sign-in again on nearly every open [S] |
| **GameChanger** | Schedules, messaging, scores free; streaming and stats | Parents pay: Plus $39.99/yr, Premium $99.99/yr, Family $179.99/yr [V] | Ads inside the paid tier; box scores behind a paywall [S] |
| **Spond** | Schedule, RSVP, chat, payments | Free; earns from payment fees (CAD $1.00 + 3.29%) [V] | Notification floods and late alerts; parent and child profile confusion; everyone in a group can see a member's information [S] |
| **Heja** | Schedule, chat | Free with ads; parents pay to remove ads and to sync a calendar [V/S] | Ads; calendar sync behind a paywall [S] |
| **TeamLinkt** (Canadian) | Team app, registration, payments | A $0 core tier; paid bundles for website, installments, scheduling [V] | not researched in depth |
| **RAMP** (Canadian) | Team app with calendar, attendance, live updates | Organization pays [S] | "glitchy", weak notifications [S] |
| Tournament apps (Tourney, Exposure, GotSport) | Schedules, brackets, alerts | Free, some with paid ad removal [S] | Alerts late; cannot follow one team across tournaments and seasons; two apps (GotSport) [S] |

**What a family assumes any such app does on day one:** a schedule that keeps itself current and syncs to their
calendar; one-tap "is my child coming"; messages and alerts that arrive; every child and team in one view; paying a fee
by card with a receipt; live scores; free for the parent; snack and volunteer duty sign-up.

**Where the incumbents are weak, with what we already hold:**

| Flank | Evidence | Our position today |
|---|---|---|
| Ads and per-parent fees while the club already pays | TeamSnap, Heja, SportsEngine, GameChanger | No per-family fee is the standing pricing fact; no ads anywhere in the product |
| Several apps for one family (team app, tournament app, a second club's app) | TeamSnap Tournaments, SportsEngine Tourney, GotSport's two apps | One app, one identity is ruled; the family area already merges children across teams and clubs |
| Alerts that fail or flood | SportsEngine, Spond, TeamSnap ONE | "Families are told only for real changes" is built (commit `9e5ecf0b4`); delivery itself is unproved (Stage A1) |
| Two households | TeamSnap ONE (one contact per child), SportsEngine (shared login) | Two guardians per child, each with their own sign-in, is built |
| Parents can use it only by invitation | TeamSnap ONE | Tournaments and club pages are open to anyone; Ask 8 extends this to a parent with a sign-up |
| Money a parent cannot read (fees unclear, slow refunds) | Spond, SportsEngine, TeamSnap ONE (no published rates) | The payments standard under way (`ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md`) rules refunds, fee wording and receipts |
| Phone-only admin, or web-only admin | TeamSnap ONE removed the web portal | The same product on a desk and a phone |
| An ownership change (SportsEngine, May 2026) and a forced rebuild (TeamSnap ONE) | §16 | Clubs are shopping. This is a sales point for `/marketing`, held until the app is real |

**Mistakes not to copy:** charging a parent to remove ads; shipping a rebuild with pieces missing; invitation-only
families; one registering parent "owning" the children; showing every member's contact details to the whole group;
splitting fans, families and tournaments into separate apps; quote-only pricing.

## 6. The app, as a person meets it

The owner page draws these. This section is the written record.

### 6.1 The shape

- **One app, one sign-in.** What it shows follows what the product already knows about the person: a follow, a child
  placed on a team, a coaching role, a club role, a volunteer job.
- **It opens on Today.** One screen that answers "what is next, and what is waiting for me" across every hat: tonight's
  game for one child, tomorrow's practice for another, a followed tournament that is live, a fee that is due, a coach's
  lineup to set, a registrar's three sign-ups to review. A person with one hat sees a short, calm screen.
- **The bar (a proposal; the R1 drawing rules it against the nav standard).** Signed in: Today · Schedule · Inbox ·
  Account. Not signed in: Home (find a tournament or club) · Scores · Following · Sign in, which is close to today's bar.
- **A workspace keeps its own bar.** A coach's team and a club's admin keep the phone bars they have today. They open
  from a Today card or from Account, and there is one clear way back. Nothing about the coach or admin navigation is
  rebuilt for the app.
- **One inbox per person** (ruled as E4): alerts, announcements, and later messages, from every team and club, with the
  sender's name on each.
- **Alerts are few and each one is for something to act on.** A change of time, place or date; a cancellation; a
  closure; a request for an answer; money due. One optional summary the evening before a day with events. A final score
  tells no family (ruled 2026-10-06). Each child and each team can be quietened separately.

### 6.2 Someone who downloads it and has no account

They can find a tournament or a club by name or by scanning the QR code at the field, read the schedule, scores,
standings and brackets, and follow a team. Following needs no account. Signing in is offered at the moment it earns
something: alerts for the followed team. A parent who has a sign-up with a club can prove their email and see it
(Ask 8).

### 6.3 A tournament follower and a team registering

- Follows a team; Today shows that team's next game or its live score; the bracket moves as results arrive.
- Alerts: "your game moved or was cancelled" for everyone (Ask 7); scores and bracket moments on Tournament Plus events.
- A coach registering a team does it inside the app (the same pages), pays the fee by card or bank debit, and from then
  on is a coach in the app.
- Later (R7): the live score on the lock screen for a game the person chose to watch.

### 6.4 A house league parent

- **Before a team exists:** the emailed "Your sign-up" page, as ruled. With Ask 8, the same page inside the app for a
  parent who signs in.
- **Once the child is placed:** the placement email is the invitation. In the app: the team's schedule (practices
  included), In / Late / Maybe / Out for each event, changes and cancellations as alerts, the coach's announcements,
  the place with directions, what to bring, the calendar feed, what is owed and a way to pay it, and the season recap
  at the end.
- **Two households:** each guardian has their own sign-in, their own alert settings, and sees who else is connected.
- **Several children, several clubs:** one Today, one Schedule, one Inbox.
- **Re-registration:** when next season opens, an alert and a sign-up that is already filled in (the family accounts
  plan's Stage 5).

### 6.5 A rep family

Everything a house league parent has, and what a rep season adds:

- Dues and installments: what is owed, what is paid, the next date, pay online (R4; depends on the payments standard).
- Tournament weekends: when the tournament is run on FieldLogicHQ, the team's games, results and bracket path appear in
  the family's schedule with no one typing them (R7).
- The coach's game-day console already produces a live score; families see it (R2 for the score on Today, R7 for the
  lock screen).
- Awards, the season recap and the trophy case (built on the coach and club side; the family view is R6).
- The child's goals and skills, when the coach chooses to share them; a child is never ranked against another (R6).
- Tryouts: the sign-up and its result in the same place as a house league sign-up.
- Volunteer duties, rides and photos (R6).

### 6.6 A coach

The Coaches Portal as built. The app adds: alerts that arrive on an iPhone without the home-screen step; a Today card
for what needs the coach (who is out tonight, a lineup to set, a payment that came in); and, with R3, messages to
families under the safeguards. A coach who is also a parent sees both on one Today.

### 6.7 A club owner, admin, registrar or treasurer

Clubs are run by volunteers between other things, so the plan does not aim for "everything on a phone". It aims for the
moments an admin is on a phone to be excellent, and for the rest to read well and say plainly where editing happens:

- **Phone-first:** review and approve sign-ups, refunds and coach requests, straight from the alert; close a place for
  weather and tell every affected family at once; send an announcement; see who has paid; today's registrations and
  money in; a score dispute; tournament day (the phase bar exists).
- **Phone-OK:** look anything up; small edits.
- **Desk:** building a schedule, setting up a season, the books. On a phone these read well and name the desk for
  editing. A door that cannot work on a phone is not shown on one.

Stage R5 starts with an audit that sorts every admin task into those three groups.

### 6.8 Scorekeepers, officials, check-in volunteers

As built, inside the same app, opened from the QR code or link they are given today.

## 7. What we offer that they do not

Each line is marked: **Built**, **Built, off** (switched off), **Partly**, or **New**.

**The promises (positions the product already holds; the app makes them visible):**

1. **Free for families. No ads. Nothing a parent must pay to unlock.** Partly: the pricing fact exists; a public promise
   is Ask 4.
2. **One app for every child, every club and every tournament.** Built, off, for children and clubs; Built for
   tournaments.
3. **Told only when you must act, and told reliably.** Partly: the rules exist; delivery and the per-child controls are
   R1 and R2.
4. **Two households, each with their own sign-in.** Built, off.
5. **The club owns its families' information; it is not sold, not used for ads, and not given to an AI service.** Built
   as policy (the Data Terms). This rules out AI features over family data, on purpose.
6. **Coaches cannot message a child privately; a parent's reply goes to the coaching staff.** Ruled; built with R3.

**Things nobody in §5 was found doing (ideas, each needs its own drawing and ruling):**

| # | Idea | State | Release |
|---|---|---|---|
| 1 | **The evening-before brief.** One alert per family the night before: every child, time, place, arrival time, uniform colour | New (the facts exist on the event) | R2 |
| 2 | **Close a place, and everyone knows in a minute.** The club's closure reaches every affected family and coach as an alert, and their schedules change | Partly (Close a place is built and emails) | R2 / R5 |
| 3 | **The event card answers "where do I go".** Place, field, directions, arrival time, uniform, what to bring, the family's duty | Partly | R2 |
| 4 | **"I have sent an e-Transfer."** A parent says so in the app; the club confirms; both see the same state. Canadian clubs live on e-Transfers | Partly (the claim exists for event bills) | R4 |
| 5 | **A lock-screen scoreboard, free.** The live score a coach or scorekeeper is already entering, on the lock screen of anyone who chose that game | New (needs native work) | R7 |
| 6 | **Tournament weekends fill themselves in.** A rep team in a FieldLogicHQ tournament gets its games, results and "what we need to advance" in the family schedule | New; only a product that runs both sides can do it | R7 |
| 7 | **Bring your other teams' calendars.** A parent adds the calendar address of a child's team that uses another app, so our Schedule is the family's whole week | New | R7 |
| 8 | **Rides.** "Need a ride / can drive" on an event, seen by that team's connected adults only | New; needs a `/legal` read | R6 |
| 9 | **Duties.** Snack, scorekeeping, field set-up, tournament volunteer hours: a sign-up sheet on the event | New for teams (volunteers exist for tournaments) | R6 |
| 10 | **Your child's season, kept.** Recap, awards, photos, and the coach's shared goals, for the parent of that child only | Partly (recap built; awards and goals built on the coach side) | R6 |
| 11 | **The club in your pocket.** News, events with sign-up and pay, sponsors with reach the club can show a sponsor, "registration opens Monday" | Partly (all built on the club site) | R6 |
| 12 | **Approve from the alert.** A registrar approves a sign-up from the notification itself | New (needs the shell) | R5 |
| 13 | **Offline at the field.** The next two days of a signed-in person's schedule kept on the phone and wiped at sign-out | New; must be squared with the "no private copies" rule (`INSTALLED_APP_PRIVATE_COPIES_PLAN.md`) | A1 decides |

## 8. How it ships: the container

### 8.1 The options

| | Installed web app only (today) | **The product in a native shell (recommended)** | Rewrite the family screens natively |
|---|---|---|---|
| In the stores | No | Yes, one listing each | Yes |
| Push on an iPhone | Only after a manual add to the home screen | Standard permission, no extra step | Standard |
| Screens | One codebase | One codebase; the shell adds push, links, sign-in comfort, later lock-screen pieces | Two codebases for every family screen |
| Feature releases | Web only | Web only; a store release only when the shell itself changes | Two release trains |
| Size of the work | — | Weeks, plus the stores' lead times | Many months, then permanent double work |
| Main risk | Parents never install it; alerts unreliable | Apple can reject an app that is "a repackaged website" (guideline 4.2) | Capacity |

### 8.2 Recommendation

A Capacitor-style shell for iPhone and Android together, one listing in each store, the existing web product inside.
The 2026-07-11 sequence was Android first as a Trusted Web Activity and iPhone later; building the iPhone shell makes the
same shell serve Android, and iPhone is where the installed web app is weakest, so the plan recommends both together and
leaves the final choice to the spike (A1). **Settled 2026-12-12 after A1's Android half: one shell for both stores, ruled
by the owner** (§9, "A1 results, Android").

**The 4.2 risk and how the plan answers it.** Apple's rule asks that an app "elevate" itself beyond a website. Reports of
rejected wrapped apps exist [S]. The answers, in order: (1) the first things a reviewer meets are native — the bar,
alerts, the sign-in — with an offline "next up" screen; (2) no browser chrome; (3) the review notes list the native
features; (4) if a pure shell is refused, the fallback is a small native front (Today, Schedule, Inbox) that reads the
existing server, with every deeper screen still web; (5) Android ships regardless, and the installed web app stays for
anyone on a browser. The spike (A1) proves the shell works; it cannot show whether Apple accepts it.

**The size of the risk (checked 2026-12-11; the odds are this plan's judgment, not a statistic).**
- *A rejection on the first try: likely.* About a quarter of all submissions to Apple are rejected (1.93 million of
  7.77 million in 2024 [S]) and most are fixed and approved. A new account with a wrapped app should expect one.
- *A plain wrapper refused for good as "a repackaged website": a real minority, roughly one in four to one in three.*
  Developers of wrapped apps report reviewers judging push, location and sharing "not a robust enough experience" on
  their own [S, anecdotal]. Apple publishes no list of what is enough. So the native front (the bar, and Today, Schedule
  and Inbox as real app screens) is **budgeted as likely**, not held as a remote fallback.
- *Kept out of Apple's store even with that native front: low.* The app then passes the test being applied, and the
  category is full of apps that do the same job.
- **Only a real submission answers the question.** That is a reason for R1 to be small and to go first (Ask 3).
- *Removed after approval: lower, and mostly in our own hands.* Apple usually acts at the next update's review (the
  update is refused, the live app stays) or with a notice and a deadline. The ways in: (1) a price, an upgrade button or
  a link to buy our plans showing inside the app — a routine web release could do this with no store review, hence the
  guard in A2; (2) messages without report and block (R3); (3) a lapsed yearly membership, which takes the app down until
  renewed, sometimes for weeks [S]; (4) falling behind the yearly toolkit rule (§8.4); (5) a later reviewer raising 4.2
  on an update of an approved app, which developers do report [S].
- *What a refusal or removal costs.* New iPhone installs from the store stop until it is fixed. People who have the app
  keep it, Android and the web are untouched, and product releases continue because they travel over the web.

**Technical points for the spike to settle** (the plan does not assume the answers):
- Bundled front with web views of the live product, against loading the live site directly. A server-rendered product
  cannot be bundled whole.
- Sign-in: the existing cookie session inside the shell's web view, kept across launches; whether a token sign-in is
  needed at all.
- Push: device tokens (APNs, FCM) as a third delivery path beside web push in `lib/notify.ts`; web push stays for
  browsers and desktop.
- Links: `apple-app-site-association` and `assetlinks.json`, so an emailed link or a field QR opens the app at the right
  screen, or the store if the app is absent. Both `/{org}/…` and a club's own web address must work.
- The Stripe pay page inside the shell, with Apple Pay and Google Pay.
- The coach and admin phone bars inside the shell (safe areas, the back gesture).
- What may be kept on the phone for a signed-in person (idea 13).

### 8.3 Store rules that shape the product (research, to be confirmed by `/legal` and `/accounting`; not a legal answer)

| Rule | Consequence |
|---|---|
| Fees for real-world services may be taken by card (Apple 3.1.3(e) [V]) | A family paying a club's registration, dues or a tournament fee stays on Stripe, in the app. No store commission |
| Software subscriptions sold to individuals must use the store's own purchase system (Apple 3.1.1 [V]); outside the US, an app may not link out to another way to buy | **FieldLogicHQ's own plans are not sold inside the app.** No prices, no upgrade buttons, no "buy on our website" links. Plans are bought on the web; the app reflects what a club or coach has. Lock lines and the billing pages need a store-app reading (Stage A2), enforced by a guard test the way the chat pause is |
| An app that creates accounts must let a person delete theirs in the app (5.1.1(v) [V]) | The deletion request built in Settings (2026-11-20) must be reachable for every kind of account, family and fan included |
| An app with messages between people needs filtering, reporting, blocking and a published contact (1.2 [V]) | These are build items of R3, beside the safeguards already ruled |
| Sign in with Apple is required only when another third-party sign-in is offered (4.8 [V]) | Email and password alone needs nothing. Adding one-tap sign-in later brings this with it |
| Push may not be required to use the app, and no marketing by push without opt-in (4.5.4, 5.1.2 [V]) | Matches "alerts never carry a sales pitch" |
| Apple's Kids Category bans links out and purchases [V] | Do not join it. The app is for adults (18+ accounts) |
| US state app-store age laws (Utah, Louisiana, Texas) apply to US users [V/S] | Launch on the Canadian storefront only; the US storefront belongs to the US launch project |
| Privacy labels (Apple) and the Data safety form (Google) must match what the app collects | A `/legal` item of A2 |
| French for Quebec | Not researched. A `/legal` and `/strategy` question before any Quebec club (§11) |

### 8.4 What the owner must set up (long lead; nothing else can do these)

- **A legal entity.** The business is a sole proprietorship today (`docs/agents/legal/LEGAL_INDEX.md` L14 lists
  incorporation as an open legal question). Apple's organization account needs a legal entity and a D-U-N-S number; an
  individual account lists the developer's **personal legal name** as the seller on the store page. Google's
  organization account also needs a D-U-N-S number; a new personal account must first run a closed test with 12 testers
  for 14 days [V]. The seller name on the listing therefore depends on incorporation. The business name registered with
  ServiceOntario (L13) does not change this: Apple does not accept a trade name for an organization account (§10, Ask 9).
  **Ruled 2026-12-11 (Ask 9, option B): the app starts under the owner's own name**, so no entity is needed for any
  stage here, and Google's closed test for a new personal account becomes a step with its own lead time before the
  first public Android release. Incorporation stays its own question: `/legal` (L14) and `/accounting` (the
  incorporation cutover in the revenue backlog).
- **Developer accounts.** Apple (US$99 a year [V]), Google Play (US$25 once [V]). D-U-N-S requests can take up to
  30 days [V].
- **A Mac** or a cloud build service for the iPhone build (not priced; A1 chooses).

**What the stores cost (checked 2026-12-11).** The two account fees above are the only fees the stores charge for a free
app. No commission is owed on what a family pays a club (a real-world service, 3.1.3(e)), and none on our own plans
while they are not sold in the app (Ask 11). The larger costs are not store fees (registering a company is not one of
them: Ask 9 is ruled B): the build itself, including the native front; and **yearly upkeep** — both stores
require a build on a recent toolkit before they accept an update (Apple: the current year's toolkit since 2026-04-28;
Google: within one year of the latest Android release, or the app stops being offered to newer phones) [V], so the app
needs at least one store release a year even when the shell has not changed. How the fees are booked is `/accounting`'s
read in A0.

## 9. The ladder

Order is by dependency and by what avoids rework. Sizes are relative (S, M, L), not dates. The owner sets priority as
the project goes; R3 to R6 are independent of each other after R2.

### Track A — the container

| Stage | What it delivers | Depends on | Size |
|---|---|---|---|
| **A0 · Decide and prepare** | The asks ruled; `/strategy` logs the entry that replaces 2026-07-28 and the triggers; `/legal` reads the store duties (privacy labels, age rating, children, French) and `/accounting` reads our own sales in an app and store fees; the owner opens the two developer accounts under his own name (Ask 9, ruled B; no entity is needed first) | — | S (the owner's steps have the lead time) |
| **A1 · Prove the shell on two real phones** | One iPhone and one Android, internal testers only: sign-in holds; an alert arrives; a link opens the right screen; an offline start; the pay page with a wallet; the coach and admin bars behave. Output: the build recipe, the answer to the 4.2 question as far as a test build can give it, and the push records put right. **Run in two halves, Android first** (needs no Apple account and no Mac, and rehearses the iPhone's kind of container): build prompt [ONE_APP_A1_ANDROID_BUILD_PROMPT.md](ONE_APP_A1_ANDROID_BUILD_PROMPT.md), written 2026-12-11; the iPhone half's prompt is written when that half closes | A0's ruling on Ask 1 (ruled 2026-12-11) | M |
| **A2 · Store-ready** | Account deletion for every account; "our plans are not sold here" with its guard; the alert-permission screen; links; store listing words and pictures (`/marketing`, `/design`); privacy labels, data safety, age rating; reviewer accounts; the family tier's `/legal` items that the stores also ask about | A1; the developer accounts | M |
| **A3 · The release train** | A store release as a step of `/release`: when one is needed (only when the shell changes), how it is tested, what reaches users without one | A2 | S |

### Track B — what is inside

| Release | Name | What a person gets | Built on | Depends on | Plans | Size |
|---|---|---|---|---|---|---|
| **R1** | **Game day** (the first store release) | Find a tournament or club, follow a team, alerts that arrive; coaches, admins, scorekeepers and officials in the same app; Today (first version); the Inbox for everyone; the app's own pages (Home, Scores, Following, Account) reviewed on a phone | The consumer shell, follows, fan and staff push, both portals | A2 | Following free everywhere; score alerts Tournament Plus (Ask 7 for the free part) | M |
| **R2** | **My child's team** | Families switched on for house league and rep: schedule, In / Late / Maybe / Out, alerts, the Inbox, the coach's announcements in the app, the evening-before brief, the event card, several children on one Today, calendar feed, recap; a parent's help pages | `SIGNED_IN_FAMILY_ACCOUNTS_PLAN.md` (Stages 4c and 4d become part of this release), the one attendance record | A1 (push proved); the consent wording approved; the owner's switch-on | Ask 5 | L |
| **R3** | **Messages** | Announcements with replies; a family's reply reaches the coaching staff; staff rooms return inside the same inbox; report, block and the club's record | `CHAT_EVALUATION.md` (E1–E6 ruled); the paused chat's rooms and tables | R2; a new decision entry; `/legal` | Ask 6 names the plans | L |
| **R4** | **Money in the app** | "What we owe" for the whole family; pay by card, bank debit or wallet; installments and their reminders; receipts; rep dues online; "I have sent an e-Transfer" | `ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md`, `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md` | R2; the payments standard's stages | No new gate: rides the plan that carries each payment today | M |
| **R5** | **The club on a phone** | The phone audit (**Staff on a phone since 2026-12-24**; this release keeps the items after it); an admin's Today (sign-ups, money in, requests, closures); approve from the alert; close a place and tell everyone; send an announcement; tournament day | The admin phone bar; Close a place; Communications | R1 (the shell, for alert actions). Independent of R2–R4 and can move earlier | Every plan | M |
| **R6** | **Team life** | Duties and volunteer sign-up; rides; family photos; the child's season kept (recap, awards, shared goals); the club in the app (news, events, sponsors, registration opening, the pre-filled next season) | Coach awards and goals, club photos, club events, sponsors, family accounts Stage 5 | R2; each piece needs its own drawing | The plans that carry each piece today | L, in pieces |
| **R7** | **Only an app can** | The lock-screen scoreboard; a "next game" widget; tournament weekends that fill themselves in; other teams' calendars | The game-day console, the tournament data | R1; native work in the shell | Lock-screen scores follow the alerts gate | M, in pieces |

**Every release, before it is built:** its own drawing session at true phone size, drawn from the shipped components and
run through `/design`; its asks ruled; then a build prompt. Each ends with `/simplify`, `/review`, `/docs`, the layout
check on the screens it touched, and a checkable walk. A release that changes what is collected about people, what they
are told or what they are emailed runs `/legal` before hand-off; one that changes what we charge or collect runs
`/accounting`.

**R1 drawing, Today and the Inbox (2026-12-16):** [ONE_APP_R1_TODAY_INBOX_DRAWING.html](ONE_APP_R1_TODAY_INBOX_DRAWING.html),
also at https://claude.ai/artifact/1KeGSMgQZEfM75FnkVxkor. **All six asks ruled by the owner the same day:**
1. Signed-in bar: **Today · Schedule · Inbox · Account** (B). Schedule and a new home for Scores must be drawn and ruled before that bar can be built.
2. The app opens on **Today** for everyone signed in; the browser keeps landing as now.
3. **Keep followers' alerts** in the Inbox. They are not stored today, so `/legal` reviews it before it is built.
4. Visitors' bar unchanged: Home · Scores · Sign in.
5. The red number on Inbox **counts everything unread**.
6. **One "Needs you" list**, then what is next.

**Build prompt** (written 2026-12-16): [ONE_APP_R1_BUILD_PROMPT.md](ONE_APP_R1_BUILD_PROMPT.md), three build sessions and a Schedule drawing before the third.

**Session 1 · Today and the Inbox — built on dev 2026-12-17, walked and passed 31/31 the same day (§688, [ONE_APP_R1_S1_WALK.html](ONE_APP_R1_S1_WALK.html)).** What it does: the signed-in bar reads Today · Scores · Inbox · Account (Scores becomes Schedule in Session 3); the store app and the installed web app open on Today; the coach, free-coach and admin phone sheets' Home door reads Today. Today = one request: "Needs you" (pending invitations; each club's This-morning counts by its own role gate; an organizer's events to finalize and teams to review; a scorekeeper's games to score; a coach's lineup and attendance on game day), then Next (a live followed game first, the coach's next events with attendance as marked, today's tournament days, followed games), then Your places and Following (Home's own cards, including lapsed and hidden workspaces). The Inbox = every club bell the person holds plus the free coach's bell, each row naming its sender, Needs attention pinned, opened in place. Proof: two-club, two-role tests (tests/unit/one-app-today.test.ts, one-app-inbox.test.ts), all 24,016 unit tests, layout check clean on both screens and the four phone sheets. Measured on dev, a coach in four clubs: Today about 1.3 to 1.6 s, the Inbox 0.35 to 0.9 s.

Session 1 calls, **all ruled "As built" by the owner 2026-12-17** (the walk's calls 7 to 10, from the review, included): (a) the tray glyph is now both the support console's Today and the app's Inbox (built as drawn); (b) one Following section instead of the drawing's Your teams + Following; (c) desktop shows the same four destinations in the top bar, one column; (d) the Inbox's pinned zone keeps the portals' word "Needs attention" while Today says "Needs you"; (e) not on Today because no phone door or no read fills it: house-league asks for time (New schedule is computer-only), a date off a permit, places closed, a house-league coach's and a free coach's next games; (f) a club bell route never checked membership (found while building; the Inbox checks it; the portal bells still do not).

**Session 2 · Followers' alerts in the Inbox — built on dev 2026-12-18 (`497da74d7`), walked and passed 42/42 the same day (§691, [ONE_APP_R1_S2_WALK.html](ONE_APP_R1_S2_WALK.html)).** A signed-in follower's game alerts and a tournament's announcements are kept in their Inbox (one row per game, unread again on a new score; 90 days), under the account's Game alerts and News switches and the same plan gate as sending, with phone alerts on or off. Never in a club's bell or its count. Both owner calls ruled "As built" (the organizer who writes an announcement and staff who turned it off; an edited announcement stays read).

**Schedule drawing — drawn and ruled 2026-12-18, all eight asks as recommended (Session 3 in the build prompt carries them):** [ONE_APP_R1_SCHEDULE_DRAWING.html](ONE_APP_R1_SCHEDULE_DRAWING.html) (https://claude.ai/artifact/4wEW8mQfNz1TDiZhbR5Dsa), eight asks with recommendations; the summary is in the build prompt.

**Session 3 · Schedule and the final bar — built on dev 2026-12-18, walked and passed 2026-12-19 (§692, [ONE_APP_R1_S3_WALK.html](ONE_APP_R1_S3_WALK.html)).** A signed-in person's Schedule: one list by day of everything they can already open (their teams of every kind, their club's own events for staff whose job opens Events, tournament days they run or score, the teams they follow), twenty events at a time, one Show pill. Today's Next is the top of that list. The signed-in bar is Today · Schedule · Inbox · Account; Scores is a row at the end of Today's Following. Two more rulings the same day: the old /schedule shortcut is retired, and one event on two teams is one row (ask 9, drawn on the Schedule drawing's last tab). The walk's seven owner calls were all ruled "As built" (four Session 3F fixes landed during the walk).

Read in the code while drawing: Today can't yet show families who haven't answered or dues received, so neither is in release 1's Today.

**Database work** is named in each release's own build prompt, migration first, with the data dictionary and snapshots
in the same unit of work. This plan adds no schema.

### Track C — feels like an app (RULED 2026-12-19, 23 of 28 questions; C1-A and C1-B built and walked 2026-12-19, C1-C walked 2026-12-21, C2-A built 2026-12-21; C2-C, the buzz, ruled and built 2026-12-23 as shell build 8: the phone's own confirm buzz, not the official plugin, which ignores Touch feedback on Android; see the brief's C2-C section)

**Why it exists.** The owner asked on 2026-12-19 for the project to be read as two paths, inside this project and not as
a new one: (1) what it takes to be in the stores, and (2) what makes the app "a true phone app experience … not just a
mobile version of a web page", for fans and for coaches and admins alike. Path 1 is Track A plus "Store path: gaps found"
below. Path 2 is this track.

**Owner page** (the walk, the rules, the ladder, Stage C1 drawn at true size, 28 questions with a Copy summary):
https://claude.ai/artifact/Eq9vvEJtdwb8xJtzJgxZXX. Saved copy of the page as served:
[one-app-evaluation/index.html](one-app-evaluation/index.html) (with its two stylesheets, its script and 38 pictures).
The instrument and the full capture set are local, not in git: `.probe/one-app-eval/` (`capture.mjs` takes the captures,
`summarize.mjs` the census, `compose.mjs` the after pictures, `build.mjs` joins `page/parts/` into the page, `check.mjs`
is the browser check). To revise the page, edit the parts there, rebuild, check, republish, and copy the result over the
saved copy.

**How it was measured.** 440 screens: every non-marketing, non-platform entry of `scripts/layout-screens.mjs` plus the
app's own pages for each kind of person. Captured on staging at 412×880 with the app's user-agent marker, signed in fresh
by password as each fixture person, and measured in the browser (bars, tap targets, type, fields, tables, back control,
dialogs, load time). Five area reviews graded the captures against the paid coach portal; their strongest claims were
checked against the pictures and the code before being written here.

| Surface | Screens | Tap target under 44px (screens) | Fields under 16px (screens / with fields) | Tables wider than the screen | Top of the screen |
|---|---|---|---|---|---|
| The app's own pages | 46 | 18 | 0 / 7 | 0 | 48px logo strip, the page name in the page. **0 of 46 have a back control** |
| Sign-in | 16 | 0 | 0 / 8 | 0 | The same strip |
| Tournament pages (fan) | 28 | 10 | 0 / 15 | 0 | 120px band and tabs; the website footer shows in the app |
| Club pages (fan) | 17 | 0 | 1 / 2 | 0 | 120px band and tabs; **no bottom bar** |
| Coach portal (paid) | 125 | 25 | 61 / 62 | 12 | 53px title bar; a back control on 52 |
| Coach portal (free) | 12 | 1 | 1 / 2 | 0 | 89px; the page name is a 10.4px label on 8 |
| Club admin | 149 | 16 | 55 / 59 | 12 | 51px (117px with a place's name and tabs) |
| Tournament admin | 42 | 4 | 13 / 14 | 2 | 53px; the 43px "teams to review" strip on 35 |
| Game-day volunteers | 5 | 3 | 3 / 3 | 0 | Logo and organization; a third bar style |

No screen scrolls sideways. Read in the code the same day: one `loading.tsx` in the whole app
(`app/(consumer)/family/loading.tsx`); `TodayClient`, `ScheduleClient` and `InboxClient` have no refresh on focus or
visibility; `components/admin/BottomSheet.tsx` (seven callers) is outside the shared Back stack
(`components/coaches/useBackStep.ts`), which most sheets and windows already use; there is no floating toast, though
there is one ruled notice line (`components/shared/PageNotice.tsx`) and one ruled loading line
(`components/shared/LoadingState.tsx`), neither of which the app's own pages use throughout; the root
`viewport` in `app/layout.tsx` has no `viewportFit: 'cover'`; the stylesheets hold 1,172 `:hover` rules against 43
`:active`; the shell has no haptics plugin and no pull to refresh. The 16px field rule in the design log covers consumer
surfaces at ≤640 only: the portals' `.form-input` is 15px and coach forms measure 14px. ⚠ Not a finding: a date shown as
`2026-06-14` in a date field is how the capture browser draws a native date input.

**Grades** (A = reads as a native app; C = a web page that fits; D = a desk page on a phone). The app's own pages: A- for
Schedule and the Account home, B for Today and Inbox, C for Discover, Scores, Following and the account sub-pages.
Sign-in: B-. Tournament pages: B+ teams, B schedule, C game page, overview and bracket. Club pages: B lists, C home,
tryouts and house league. Coach portal: A schedule, practice and run mode; B roster; C+ money tables and Insights; D
Documents and Help. Free coach: C+. Club admin: A- Accounting and Calendar; B+ Families; B rep teams; C+ house league;
C Help, Setup and the public site's look. Tournament admin: A- Dashboard; B schedule tools; C settings; D bracket
editor. Volunteers: A- check-in, B+ scorekeeper.

**Ten standing rules** for anything shown inside the app (each stage adds the sweep check for its own rule). ⚠ The
rules were not put to the owner as a list. Each is in force only as far as an answered question carries it; the
questions that carry it are in brackets, and a rule with none is still a proposal for its stage's brief to raise:

1. One frame: a top bar that names the place; on the app's own first-level pages the logo mark beside the name; a back
   arrow in its place one level down; no website footer. [A1, A3, E1, P1 to P5: ruled in full]
2. Many bars, one style: each workspace keeps its destinations; every bar looks and highlights the same way. [A1 keeps
   the destinations; A3 rules the one style for the volunteer screens only]
3. At most one row of controls above the first row of content. [B1 and C1, for those screens]
4. A row is a door: the whole row opens; at most one worded action on it; a table only where its columns fit. [B1, D1,
   D3, E1, P6, for those screens]
5. Every screen answers at once: its frame at the moment of the tap, and fresh on return. (First written as "grey
   placeholders" and "pull to refresh": the product has one ruled loading line, so both are asks in C2's brief.) [No question of its own:
   L1 rules when stage C2 runs, and C2's brief puts its contents to the owner]
6. Touch first: press feedback, 44px targets, 16px fields on a phone, a keyboard that matches the field. [H1 rules the
   16px fields; 44px was already a rule; the rest is C2's brief]
7. An empty screen offers the next step. [B2: ruled]
8. Desk work stays reachable and says "Best on a computer". [F1: ruled, with its list of jobs below]
9. The phone's own tools are one tap away where they save a step: share, calendar, maps. [P3, for the game page]
10. App words: nothing in the app says "click", "sidebar", "new tab" or "scan with your phone". [P5, for Help topics
    about a computer-only control]

| Stage | What a person notices | Covers | Size | Depends on |
|---|---|---|---|---|
| **C1 · One frame** | Every screen says where you are and how to go back; nothing looks like a website | The app's own pages (name in the bar, back arrow); tournament and club pages in the app (no footer; the app's bar on club pages, which is TFU D1); Help, Setup and first-run pages; the free coach header; volunteer screens; the Tournaments list keeps the club's bar (an ask: never put to the owner, and a test pins today's behaviour); the review strip on Dashboard and Teams only; a way back to Today | M | Its drawing ruled (the owner page's tab 5) |
| **C2 · Behaves like an app** | Screens appear at once, are fresh on return, react to a press, never zoom | The one loading line at the moment of the tap, on every bar destination, answered on the phone (C2-A, ruled 2026-12-21); fresh on return after a minute (pull to refresh: not now, ruled 2026-12-21); press states and haptics; the last sheets outside the shared Back stack; the shared notice line on the app's own pages; 16px fields on a phone; `enterkeyhint` and `inputmode`; computer-only help topics; app words (an ask); the iPhone's full screen (`viewport-fit`, safe areas) with the iPhone half | M | Nothing; can run beside C1 |
| **C3 · The app's own pages** | A new fan's first five minutes | Discover, Scores, Following; empty screens; account sub-pages (Help is one row, Get the app shows a code to scan, Plans is two paragraphs); Inbox rows; sign-in; the 8.6px type on Today's place cards | M | C1; its own drawing. **This is the review R1's row promises ("the app's own pages … reviewed on a phone") and TFU D2.** **Drawn and ruled 2026-12-23 (all 15 as recommended; "C3's asks, ruled" below):** https://claude.ai/artifact/RmzL6buVymRF5rMwrqvhwH, saved copy [one-app-c3-drawing/index.html](one-app-c3-drawing/index.html); build brief [ONE_APP_C3_BUILD_PROMPT.md](ONE_APP_C3_BUILD_PROMPT.md) (recaptured on staging that day; four corrections to the evaluation on its first tab; ladder C3-A to C3-D on its last) |
| **C4 · Fan pages** | Following a tournament or a club from the stands | The schedule opens on today or the next game; the game page (score first; directions, calendar, follow, share); the overview of a live and a finished event; the bracket by round; native pickers as chips or a sheet; the club team page; the house-league cards whose chevron wraps. **Drawn and ruled 2026-12-30 (all 18 as recommended; "C4's asks, ruled" below):** https://claude.ai/artifact/JJyvBeY42dYFzscyqEt4kU, saved copy [one-app-c4-drawing/index.html](one-app-c4-drawing/index.html) (drawing brief [ONE_APP_C4_DESIGN_PROMPT.md](ONE_APP_C4_DESIGN_PROMPT.md)); build brief [ONE_APP_C4_BUILD_PROMPT.md](ONE_APP_C4_BUILD_PROMPT.md), ladder C4-A to C4-D. The recapture found four of these done or untrue: the schedule already opens on today, the time and the score are the same size on a game page, no browsing page uses a phone picker, and the chevron was fixed 2026-12-21 | M | C1; its own drawing |
| **C5 · Staff phone jobs** | **Moved 2026-12-24** (owner, Ask 1 of Staff on a phone Session 0): planned and built in [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md), its stages S2 to S9 | Nothing here. House league is still first (L2), and P6 and F1 below are that project's inputs | | |
| **C6 · Only an app can (the small ones)** | The phone's own tools, one tap away | Share, add to calendar and directions on a game and on Today's next event; the icon's badge; long-press shortcuts; "match my phone" for Appearance; a rate-the-app prompt; the last Today and Schedule readable with no signal | S each | C2; the shell. R7 keeps the large pieces |
| **C7 · Scoring and the gate with no signal** (ruled in by G2, against the recommendation) | A volunteer keeps scoring and checking teams in when the diamond has no signal | Taps are kept on the phone and sent when the signal returns, with a visible "waiting to send" | L | C2; its own design session, done: drawn and ruled 2026-12-30, all sixteen as recommended, below (prompt: [ONE_APP_C7_DESIGN_PROMPT.md](ONE_APP_C7_DESIGN_PROMPT.md); [the drawing](https://claude.ai/artifact/AotXfD4Pn3jaxfJLMFtaWA)). The build is row 6 of the order below. **It reads Staff on a phone's Stage 1 rulings** (the arrow back to Today, the Today row and the tablet bar on these two screens, 2026-12-24): each leaves a screen that will work with no signal for one that will not |
| **C8 · One navigation for everyone** (added by the owner 2026-12-22) | **Moved 2026-12-24** (owner, Ask 1): it is Stage 1 of [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md), drawn and ruled the same day (that plan's §2.4: the staff tools' bar, Account sheet, arrow back to Today and the 900 switch; the 2026-12-22 carry-ins and A3's amendment stand) | Nothing here. The app's own pages keep their navigation from C1 and C3 | | **The camps gate went with it:** camps must not open on production (camps Session 6) with the instructor still stuck on My sessions in the app |

**How the tracks meet (by dependency, not by date). Ruled by L1: C1 and C2 come before the first public release, and can
run while the store steps and the 14-day test are under way.** Session A of the store-ready brief; C1 and C2; Session B,
the closed test and the production access application; C3 before or during the test; the iPhone half after Android is public (C2's
iPhone items first); then C4 to C6 in the owner's order (**set 2026-12-30: C4 and C6 now come before the Android launch, see the next section**). Nearly all of Track C reaches phones through the live site with
no store upload; haptics, the icon badge and shortcuts are the parts that need one.

**From Staff on a phone's floor, 2026-12-30:** chat's typed fields (search, message, poll, a new room) are now 16px on a phone and a tablet, for
families as well. Still under 16px, and this project's: the discover search, a family's answers, the follow-an-account nudge and the
house-league coach's fallback box; the check `staff-phone-floor` names each, so drop its line there when it is fixed.

**C5 and C8 left this track on 2026-12-24** (owner, Ask 1 of Staff on a phone Session 0). The split and what each project
sequences around (camps, C3-D's notification rows against the coach Notifications bar, C7 against the staff tools' frame,
the iPhone half against one build of the top bar) are in [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md) §2.5,
**accepted by the owner the same day**: C3-D runs before that project's Session S1-C; C7's design session reads its
Stage 1 rulings first; the iPhone half comes after its Stage 1 (one build of the top bar); camps do not open on
production before its Session S1-A.

**⚠ What this track does not do.** It does not merge bars: §6.1's "a workspace keeps its own bar" stands, and the
navigation-frame unification parked on 2026-11-05 stays parked. C1 proposes the header recipe only, and question A1 puts
exactly that to the owner, and he ruled it (Reshape). Scoring and check-in with no signal is not part of C6: it is
stage C7, ruled in by G2.

**Track C rulings, 2026-12-19.** The owner pasted the page's summary back: 23 of 28 answered. Every answer is the
recommended one except G2. The words below are the option he ticked, as the page worded it. A ruling is not a go to
build: each stage still gets its own brief, and B1, C2, C7 and each piece of C5 their own drawing first.

| | The question | Ruled |
|---|---|---|
| A1 | The top of every screen in the app | **Reshape.** One recipe everywhere: the page name in the bar, a small line under it for where you are, a back arrow one level down. Bars keep their destinations |
| A2 | Getting back to Today from the coach portal or an admin area | **Reshape.** When you arrived from Today, the bar shows a back arrow that returns there |
| A3 | The scorekeeper and gate screens | **Reshape.** The same top bar recipe (the page name, the event under it) and the same bar style as everywhere else. Score, Gate and Account stay. **Amended 2026-12-22 (owner):** the shared Account sheet gains a Today row (scorekeeper, gate and camp instructor), and the camp instructor gets the same bottom bar (My sessions and Account); staff tools match the coach and admin navigation unless a stated reason says otherwise. Reverses ledger §706 call 4. Detail in memory/design_decisions.md 2026-12-22 |
| B1 | Discover, Scores and Following | **Reshape.** What you follow comes first; the whole card opens the tournament; filters fold into one row. Drawn in its own session |
| B2 | Screens with nothing to show yet | **Reshape.** One sentence and one next step ("Find a team to follow") |
| C1 | Where a tournament's schedule opens | **Reshape.** It opens on today, or the next game when today has none, with one row of controls |
| C2 | The playoff bracket on a phone | **Reshape.** One round at a time, as cards, with the tree kept for wide screens. Drawn in its own session |
| D1 | Budget and Budget vs. Actual below the figures band (coach) | **Reshape.** One row per category showing planned, actual and the difference, opening to its lines. The ruled band stays as it is |
| D2 | Tab rows that run off the edge (Money 7, Insights 8, club Accounting 9, a house-league season 7) | **Reshape.** Keep the row, and add a "jump to" sheet that lists every tab, opened from the row's end |
| D3 | The roster's List view | **Reshape.** Rows like the Depth chart view: number, name, position; the whole row opens the player |
| E1 | The free coach portal's header and lists | **Reshape.** The paid portal's header (name in the bar, team under it) and its rows for figures and lists |
| F1 | Desk jobs on a phone | **Reshape.** They stay reachable, carry one quiet line, "Best on a computer", and are not redrawn for a phone. The jobs: building a budget; Budget vs. Actual by line; the ledger; generating a schedule; the draft; permits; the public site's look; document templates; merging duplicates; the audit log |
| G1 | The "teams to review" strip above the bar | **Reshape.** Dashboard and Teams only. The badge on More keeps counting everywhere. ⚠ That second sentence was the page's and is wrong: the count is on the bar's Teams tab while registration is open, and on nothing once Teams moves under More (the brief's correction 2 and its ask) |
| G2 | The scorekeeper and gate with no signal | **Reshape now** (the recommendation was "not yet"). Taps are kept on the phone and sent when the signal returns, with a visible "waiting to send" |
| H1 | Field text in the coach portal and the admin areas on a phone | **Reshape.** 16px on a phone everywhere; computers keep today's size |
| L1 | When C1 and C2 happen | **Before the first public release.** They can run while the store steps and the 14-day test are under way |
| L2 | Which piece of C5 is first | **House league.** Approving a sign-up is the registrar's main phone job and its weakest screen |
| P1 | The top of Today, Schedule, Inbox, Account, Discover and Scores | **The logo mark at the left, then the page name**, on every one (detail below) |
| P2 | Pages one level down in the app | **A back arrow and the page name in the bar.** The arrow is 18px in a 44px target with the rule beside it, the coach portal's bar; the large heading goes and the card no longer repeats the page's name |
| P3 | The game page, the screen an alert opens | **As drawn.** In C1 the website's footer is not shown in the app; its one real door, the host club, stays as a row. In C4 and C6, drawn again then: the score leads (today the time is largest on a finished game), a place row with Directions, and three worded actions (Add to calendar, Follow, Share) |
| P4 | A club's pages inside the app | **The app's bar for everyone.** Signed out it is Home, Scores, Sign in; signed in it is Today, Schedule, Inbox, Account. "Sign in" leaves the club's band. **Inside the app only: this narrows the 2026-10-19 ruling that a club's pages take no platform bar, which still holds in a browser.** The website footer is not shown; the club's contact details and documents stay as the last rows of its Home |
| P5 | Help, Setup and first-run pages inside a workspace | **The frame, and phone topics only.** A title bar with a back arrow; the workspace's bar stays (coach Help and admin Help both drop it today); a topic about a computer-only control is not offered on a phone |
| P6 | House league sign-ups on a phone (a direction for C5, not built from this picture) | **As drawn.** One 64px row per sign-up in one frame (today about 225px): the name and one quiet line, Approve at the right, and the row opens the sign-up, where the "…" menu's actions and the sign-up date are. Approve one at a time on a phone; ticking several at once stays on a computer |

**Three things the rulings carry with them.**
- **A1 rules the header half of the navigation-frame question parked on 2026-11-05.** Nothing merges two bars; the rest
  of that question stays parked.
- **G2 goes ahead against the recommendation, so its open design question goes with it.** Two volunteers can score the
  same game while both have no signal, and a held tap can arrive after someone else corrected the score. What the product
  does then is an owner ask in C7's design session; nothing is built before it is answered.
- **F1's list is the page's sort of staff jobs.** The other two columns were: phone first (approve a sign-up; close a
  place and tell everyone; look up a family and message them; the calendar; who has paid and what is waiting; payment
  requests; members) and fine on a phone (rep team roster, schedule and coaches; tryouts; sponsors; a notice or a photo
  on the public site; teams and payouts in Accounting; the Tournaments list).

**Build brief for C1 and C2:** [ONE_APP_C1_C2_BUILD_PROMPT.md](ONE_APP_C1_C2_BUILD_PROMPT.md), six sessions, written
2026-12-19 on the owner's word. It opens with **five corrections to this evaluation** found while mapping the code (the
2026-10-19 ruling behind the club pages' missing bar; where the review strip's count really shows; admin Help's missing
bar; the one ruled loading line and notice line; the shared Back stack). The lines above carry them. The owner page
carries a corrections note on its first tab.

**C1-B's asks, ruled 2026-12-19 (owner, at the session's start; all four as recommended).** Mapping the footers found that a
phone reaches a tournament's contact address only through its footer (Rules shows it only with rules, News only with no
posts, the Overview never), that the game page had no host row to keep, and that a club's address and social links had
left its Home because the footer carried them. `/legal` found no exposure in hiding either footer (neither carries a
policy link; the addresses are the club's and organizer's own). Ruled: (1) the tournament's address is the Overview's last
rows inside the app; (2) the host row is on the game page **and** the Overview; (3) inside the app the club band drops its
account menu too at phone width, as the tournament band does (a coach's teams are Today's cards; the staff door stays);
(4) **the installed web app counts as inside the app**, the rule the tournament pages' bar already kept. Detail and what
was built: the build brief's C1-B section.

**C3's asks, ruled 2026-12-23 (owner pasted the drawing's summary back: all fifteen as recommended).** The words below are
the option he ticked, as the page worded it. Corrections the drawing made to the evaluation, recorded with them: Help,
Appearance and Get the app are computer-only pages (the side list hides below 1,024px), so only Get the app's direct link
is a phone defect; "Plans inside the app" was already ruled on 2026-12-14 (plan as a fact, no link) and was not asked
again; lighting "Sign in" while signing in is correct; nine targets on these screens were under 44px, not 18. Found and
ruled here: Today contradicted Schedule and Scores about a game whose time had passed with no score (question 5).

| | The question | Ruled |
|---|---|---|
| 1 | Home and Discover | **Reshape as drawn.** Search, one control row (Upcoming &amp; live chip opening a sheet, Filters, the count), tournaments as rows; the whole row opens |
| 2 | The grid and list switch on a phone | **Rows only on a phone.** The switch stays on a computer |
| 3 | Today for a signed-in fan who follows nothing | **A.** One sentence and "Find a team to follow"; the Scores row stays below with no heading |
| 4 | Empty sections on Today for a fan | **Reshape as drawn.** Needs you is not shown to a person with no team, club or workspace; Next up is one quiet line. **Amended 2026-12-24, below the table** |
| 5 | A followed game whose time has passed with no score | **"Score not in yet"** on Today, Discover, Scores and Following |
| 6 | Scores for a follower | **Reshape as drawn.** One 44px switch, Your events as rows, the Schedule's row under Today and Earlier |
| 7 | One wording for the next step | **"Find a team to follow", everywhere.** One main button (ruled ink; lime since the owner's 2026-12-24 ruling); Scores drops its second button |
| 8 | Score alerts on All following | **A Score alerts row** opening Notification settings |
| 9 | Inbox rows | **Reshape as drawn.** Line icons in one tile, a chevron on every row, two lines of body, Done as the one worded action. *Changed 2026-12-30: no chevron, and edge to edge at 640 and under* |
| 10 | The long Needs attention list | **Three, then Show all** |
| 11 | Sign in and Create account headings | **The name once, in the bar** |
| 12 | A 12px floor on the app's own pages | **12px floor; the bar's line stays 11px** (the shared bar is not touched) |
| 13 | Notification settings | **Reshape as drawn.** Rows that are switches, one true sentence, one main button (ruled ink; lime since the owner's 2026-12-24 ruling), 16px margin |
| 14 | Get the app, reached by a link inside the app | **Send it to Account** (a browser keeps the page) |
| 15 | Two-step set-up inside the app | **The key first** (copy it, open the authenticator app); the code below |

**Question 4 amended (owner, 2026-12-24, looking at a follower's quiet-day Today).** No empty section on Today for anyone:
staff and families too, not only fans. Needs you is shown only when something needs the person. With nothing this week,
Next up shows the next event beyond it, with its date. With nothing ahead at all, one line, "Nothing coming up", with the
Schedule link beside it. "Nothing needs you today." and "No more games this week." both go. Built in C3-C; the table and
the build notes are in [ONE_APP_C3_BUILD_PROMPT.md](ONE_APP_C3_BUILD_PROMPT.md).

**C4's asks, ruled 2026-12-30 (owner pasted the drawing's summary back: all eighteen as recommended, no notes).** The words
below are the option he ticked, as the page worded it, with what the drawing shows written out. Phone widths only: a
computer is unchanged. A ruling is not a go to build. **Where a line changes an earlier ruling it says which.**

| | The question | Ruled |
|---|---|---|
| 1 | Where these changes show | **Every phone, in the app and in a browser.** Only Follow stays in the app |
| 2 | What leads the game page | **By moment, as drawn.** Time and place before the game; the score once there is one. *Settles P3 (2026-12-19, the score leads) against the layout standard's A11 (2026-11-04, when and where first)* |
| 3 | Three actions with their words | **Symbol and word, as drawn:** Add to calendar, Follow, Share. *This page's exception to PH16, with its reason: on this page they are what the visitor came to do, and a star alone does not say who it follows.* Add to calendar goes once the game has started; Directions goes once it is final |
| 4 | What Follow does on a game | **A sheet that asks who:** either team, or the tournament. It reads Following once one is followed. App only. *Adds one place to 2026-10-28's "a team is followed on its own page"* |
| 5 | One Share on the game page | **One Share, for this game.** The band's goes on this page only. Before the game it sends the time and place; after, the score. *Narrows 2026-10-28's "the band's Share stays on every page"* |
| 6 | The schedule's one row of controls | **Day and division as pills, the rest behind a symbol.** The day sheet lists All days first, each day with its number of games; the filter sheet holds Pool play or Playoffs and only my team's games, and its symbol shows a dot when one is set; search is a symbol. *On a phone this replaces 2026-07-14's day buttons, All chip and Pool play / Playoffs switch as things standing on the page; each stays, one tap in* |
| 7 | Where the schedule opens on game day | **On the live or next game, earlier games folded below.** No jumping: the page starts there |
| 8 | A passed game with no score, on the schedule | **"No score yet"** |
| 9 | The live Overview's order | **As drawn:** live, what is next as short rows, the offer to follow, results. No offer to someone who already follows the tournament or a team in it |
| 10 | The floating score of a followed team | **Hide it while that game is on the page.** It returns when the game is scrolled away, or the tab changes |
| 11 | The finished Overview | **As drawn:** the champions, how each division with a champion finished (the final and the semifinals), Final standings and the bracket as doors, the host. No offer to follow a finished event. With nothing posted: "This tournament has finished. No results were posted." and a door to the schedule |
| 12 | The bracket on a phone | **As drawn.** Opens on the round being played; swipe or tap for the others; small brackets (semifinals and a final) on one page. Each card says who the winner plays next. Named tiers are a pill beside the division; a third-place game sits under the Championship; a consolation or losers' side adds its rounds at the end of the row, under its own name; a followed team wears its star and the page opens on its division |
| 13 | The whole bracket, one tap away on a phone | **Keep a door to it:** today's full-screen tree. *Widens C2's "the tree kept for wide screens"* |
| 14 | A club team's page | **As drawn:** the next game first with its field and Directions, the next few, then the earlier games folded, newest first (open by itself under "No games coming up"). A closed tryout is one line below the schedule; an open one keeps the top |
| 15 | House-league rows | **As drawn:** one row and one height per season, the status a line under the name, the row opens the season, Register the one worded action and only when open |
| 16 | The Teams list | **As drawn:** the record and the place stand at the right; a third line only for the live game or the next one; no arrow; the star stays. *Drops the row's "No more games" line, an earlier ruling: the option to keep it was offered* |
| 17 | Who builds share, calendar and directions | **This stage does the whole game page.** C6 puts the same tools on Today's next event, and does what needs the app itself |
| 18 | Two leftovers | **Leave the forms; fix the small text here.** The registration and sponsor forms keep the phone's own picker; the signed-in family pages' small text is fixed in the last session |

Said on the page as settled, with no answer asked: dates that cross New Year read "Dec 27 – Jan 2" in the band; no back arrow
on a tournament's pages; no place on the schedule's rows (2026-10-29). To test first: Add to calendar inside the Android app;
if a calendar file fails there, the button opens Google Calendar with the game filled in.

**Open: the five store questions, none answered** (the recommended answer in brackets). S1 Google's "Contains ads" [No,
with `/legal` confirming]; S2 iPhone only or iPad too [iPhone only]; S3 when to open the Apple account [now]; S4 a "you
must update" switch in the first public build [yes]; S5 crash reports at launch [Google's console only].

**C7's asks, ruled 2026-12-30 (owner pasted the drawing's summary back: all sixteen as recommended, no notes).** [The
drawing](https://claude.ai/artifact/AotXfD4Pn3jaxfJLMFtaWA), saved copy [one-app-c7-drawing/index.html](one-app-c7-drawing/index.html). A ruling is not a go to build.
The standing rule under all of it: nothing says "saved" or "sent" until the club has it.

| | The question | Ruled |
|---|---|---|
| 1 | How much works with no signal | **B: the screen also opens with no signal.** A short list of that day's games or teams is kept until the day ends. *An exception to "no signed-in page is kept on the phone": the list, never the page.* Accepted with it: a volunteer removed during the day could still read those team names until the day ends |
| 2 | How "Waiting to send" looks | **As drawn:** one box in the top row that is empty today, plus an amber mark on each game or team. Nothing moves when the signal comes and goes. The box appears when a send or a refresh fails, not from the phone's own signal reading |
| 3 | Two different scores for one game | **The first one stands, and the organizer chooses.** Both are shown on Results; the volunteer is told the organizer has them |
| 4 | A held score for a settled game | **Final with different numbers: the organizer gets both. Cancelled, forfeit or a finished tournament: not used.** The volunteer is told either way; matching numbers read as sent |
| 5 | What may wait at the gate | **Checked in, No-show and Undo only.** Mark paid and Save roster say they need a signal |
| 6 | Two gate taps for one team | **The later tap stands,** by when it was tapped, not when it arrived. Two check-ins keep the earlier time |
| 7 | The time a late one shows | **When it was tapped, with when it arrived beside it,** the second time only when it is more than 5 minutes later |
| 8 | Alerts from late ones | **A late score alerts followers once; a no-show undone while waiting alerts nobody.** Repeats never alert |
| 9 | How long something may wait | **3 days,** then it is deleted and the person is shown what was not sent |
| 10 | Sign out with something waiting and no signal | **Ask first, then delete,** in a small question that names what would be lost. With a signal it sends, then signs out, with no question |
| 11 | A second volunteer on the same phone | **Sent only as the person who entered it.** The second person sees a count, not the scores |
| 12 | The arrow and Today with no signal | **Stay here, and say why.** With a signal both work as ruled 2026-12-24 |
| 13 | A phone's browser, or only the app | **Both,** the same screens and rules |
| 14 | The same thing elsewhere | **Not now** (house league coach scores, tryout check-in, camp attendance). Built once, so they can join later |
| 15 | One sentence in the privacy policy | **Add it when the kept list goes live** (C7-D), in the policy's next version: "If you score games or check teams in, your phone may keep that day's list, and anything not yet sent for up to 3 days, so it works with a weak signal. Both are removed when you sign out." No member agrees again |
| 16 | The five faults that are true today | **Build that session first, on its own** (C7-A) |

Said on the page as settled, with no answer asked: never kept on the phone are rosters, birth dates, contacts, money owed and
notes; the list is wiped at sign-out, when someone else signs in, at the end of the day and when access is refused; a repeat of
the same tap answers "sent" with no second alert; only the last change to a waiting score is sent; a held score for a game whose
teams have changed goes to the organizer and is never applied; the phone sends how long ago the tap was and the club's clock
works out when; the organizer's own Check-in waits and marks the same way while open, but does not open with no signal.

**The five faults (C7-A), three of them with a signal too:** Mark paid shows "Paid at the gate" and Save roster shows
"Confirmed" when neither was recorded; the check-in route ignores a failed write and answers as if it worked; a lost reply turns
a scorekeeper's own final score into an error; the scorekeeper route accepts a score into a completed tournament (the admin
routes refuse it). C7-A also puts a 10-second limit on "Saving…", which today never gives up. **All five closed by C7-A, 2026-12-30.**

**C7-A's three asks, ruled 2026-12-30 (owner, all as recommended):** (1) someone else scores the same game while the sheet is
open: both scores are shown, with "Keep that score" and "Use mine", while it waits for review; once final, only the organizer
changes it. (2) A finished tournament's games stay listed on Field scores, closed, with the reason, for a volunteer assigned to
it; Today stops counting them. (3) A refresh with no signal keeps the day's games under a line saying how old they are.

**Build order (C7-A built 2026-12-30, walk §746; its brief: [ONE_APP_C7_BUILD_PROMPT.md](ONE_APP_C7_BUILD_PROMPT.md), 2026-12-30):** **C7-A** the save
tells the truth (no database step: mapping the code for the brief found the receipts table can wait for C7-B) → **C7-B** the
organizer's side: two scores on Results, the late mark, the notice → **C7-C** waiting to send (walked on the Pixel in airplane
mode) → **C7-D** the screen opens with no signal, with the privacy sentence. The organizer can settle two scores before a phone
can cause them. **S8** is drawn with C7-C and settles three things: the top row the signal box takes, the game card and team row
with a waiting mark, and the date field, which with no signal can only show the kept day. It also settles where the third fact
on those rows goes (the drawing shows two at most).

**For the build brief, from the session's `/db` and `/legal` reads.** From C7-B, a small receipts table keyed by a tap id. In C7-A,
one conditional update that checks what the phone last saw (status, both scores, the two teams; for the gate, the status and its time): today the game update filters on the id alone, so the last one wins
silently. A repeat returns before any notice goes out; followers' alerts, the staff score notice and the no-show alert have no
guard against a repeat today. Taps are tied to the account id and only named fields are stored, because the gate's own reply also
carries payments and notes. **Not proven:** how often Android drops the page between games, and that the Android app opens a kept
screen from cold (no phone was connected 2026-12-30): the first things to try in C7-C and C7-D. Background sending is not
available inside the Android app or on an iPhone, so sending happens while the app is open. The test shell has Android's own
backup switched on; the store build should switch it off (Session A).

**P1 in full.** It was redrawn the same day on the owner's question ("for our first level should we at least keep our FL
logo in the top right?"). The first drawing had the page name only. The picture then had a switch for three placements
and the question four answers: the mark at the left then the name (recommended, **and ruled**); the mark at the top
right, after the page's own button; the name only; leave as built. Reasons for the left: the right of the bar is where each page's own
button is (search on Today, the gear on Inbox, Help in the coach portal), and the left slot is otherwise empty at the
first level and holds the back arrow one level down, so the corner shows the level. The mark is today's olive mark at
22px without the name, not a button, on the app's own first-level pages only; workspace bars are unchanged.
⚠ `docs/agents/brand/VISUAL_IDENTITY.md` (the lockup, P9) says the bare mark belongs to the lockup and stands alone
only on its olive tile (the tab, the phone icon, the share card). The page said a tick for a mark answer also rules a
new use of the bare mark, and he ticked one: **the bare mark may stand without the name in the app's own top bar.** That
document carries a note of the ruling. The build draws it through `BrandLockup` (every screen draws the name with that
one component, and `tests/unit/public-face-s4-identity.test.ts` fails on a hand-drawn copy).

### The order of what is left, with Staff on a phone (accepted by the owner 2026-12-30)

One order for both projects; this table is its only full copy. It is an order, not a go: each row still starts on the
owner's word, and each new screen is drawn and ruled before it is built. **Status stays on the board**, in its `mobile` list: a
session that moves a row sets that row's state there in the same commit, and the Mobile tab of the Owner Morning Brief shows
it (owner, 2026-12-30). The tab reads this table, so keep the stage names and the "Starts after" words as they are: `Nothing`,
`Row n`, `Rows n, n`, `Best after rows n`, `You`, `Other work`, split by semicolons. The store steps block only
rows 9 to 11 and what follows a public Android app, never the other rows.

| # | Stage | Project | Starts after | Depends on |
|---|---|---|---|---|
| 1 | One build of the phone top bar (S1-E) | Staff | Nothing | S1-C (walked 2026-12-30). Built and walked 2026-12-30: every workspace, the staff tools and the app's own pages draw one row (`components/shared/PageBar`), and every workspace pads it with one declaration (`--page-bar-pad`, `app/globals.css`) that already holds the safe areas (nothing today: the page does not reach under the notch yet). Left for the iPhone half: turn that on, and add the top inset to the heights declared for the first paint (`--coach-bar-h`, the free portal's `.mhead`, `--dayof-bar-h`) |
| 2 | Fan pages (C4) | One app | Nothing | Nothing open (C1 is done) |
| 3 | Scoring and the gate with no signal (C7): the design session | One app | Nothing | Nothing open (C2 and Stage 1's rulings are done) |
| 4 | The floor | Staff | Nothing | Nothing open; one small drawing of "Best on a computer" |
| 5 | House league (S2) | Staff | Row 4 | Its drawing may start once row 4 is ruled |
| 6 | Scoring and the gate with no signal (C7): the build | One app | Row 3 | Row 3 |
| 7 | The volunteers' own screens (S8) | Staff | Row 3 | Row 3; best built with row 6 |
| 8 | What only an app can do, the small ones (C6) | One app | Nothing | Nothing open (C2 is done). The icon's count and the shortcuts need a new shell build, so they go in before the first store upload |
| 9 | Store-ready Session A, the app itself (A2) | One app | You | The owner's app ID, name, icon and store alert project. Its loose ends and untried phone checks may be split off and run earlier |
| 10 | Store-ready Session B, the store front (A2) | One app | Row 9; you | Row 9; the owner's Play account |
| 11 | The release train (A3) | One app | Row 10 | Row 10 |
| 12 | Coaches (S9) | Staff | Row 4 | Row 4 |
| 13 | My child's team (R2) | One app | Other work; you | One Guardians section and where a parent lands (family accounts 4c and 4d, both to be drawn); the consent wording; the owner's switch-on |
| 14 | The iPhone half | One app | Rows 1, 10; you | Row 1; Android public; the Apple account; a Mac or a build service |
| 15 | Families and people (S3) | Staff | Row 4 | Row 4 |
| 16 | The club's day (S4) | Staff | Row 4 | Row 4 |
| 17 | Club money (S5) | Staff | Row 4 | Row 4 |
| 18 | The club on a phone (R5) | One app | Best after rows 5, 15, 16, 17 | R1 (done); best after rows 5 and 15 to 17, whose screens an alert opens |
| 19 | Rep teams for the club (S6), then tournament staff (S7) | Staff | Row 4 | Row 4 |
| 20 | Messages (R3), then Money in the app (R4) | One app | Row 13 | Row 13; R3 also needs `/legal` and a new decision entry |
| 21 | Team life (R6), then only an app can (R7) | One app | Row 13 | R6 needs row 13; R7 needs R1 and the shell |
| 22 | Help, Setup and first run (S10), then the close-out (S11) | Staff | Rows 1, 4, 5, 7, 12, 15, 16, 17, 19 | Every other Staff on a phone stage |

**Side by side:** one Staff on a phone stage and one One app stage at a time. Rows 1, 6 and 7 are the exception: they touch
the same bars or the same two screens. Rows 9 and 10 may move up whenever the owner's store steps are done.

**What this changes in earlier rulings:** C4 and C6 come before the Android launch, not after the iPhone half (fans are who
the first release is for, and part of C6 needs a store upload); S8 moves up from near the end, so the volunteers' screens
are redone once. The rest of L1's order (2026-12-24) stands.

### Store path: gaps found 2026-12-19 (Path 1)

**The shell, read the same day** (`C:\flhq-app\cap`): Capacitor 9.2, compile and target SDK 37, minimum SDK 26, no
native libraries of its own, plugins `android`, `browser`, `core`, `filesystem`, `push-notifications`, `share`. It is
ahead of Google's requirement for a new app (target API 36 since 2026-08-31), so edge-to-edge and the predictive Back
gesture were already in force during the three Pixel walks. It is still the test build (test ID, staging address,
`allowBackup="true"`), as Session A records.

**Rules re-read on the stores' own pages on 2026-12-19** (re-read each one on the day its step is done): Google's closed
test is 12 testers for 14 days in a row, then a written **production access application** (how testers were found, what
they used and said, what changed; usually a week or less; Google can ask for more testing, which restarts the 14 days);
the 16 KB page-size rule blocks updates from 2027-02-01 for apps that fail it (no native code here, so one check of the
upload file); developer verification asks for the app's ID to be registered in the Play console (no Canadian date,
worldwide in 2027); a trader declaration is due 2027-02-01 and may put a seller's contact details on the listing; a
memory-use requirement is due 2027-02-15. Google's ads declaration covers ad-service ads, ads dressed as content and
house ads, and says the label "isn't meant to cover … other kinds of commercial content". Apple: builds need Xcode 26
or later; a privacy manifest; five age-rating tiers; guideline 4.2's wording is unchanged. Sources are linked on the
owner page's tab 2.

**Gaps (none had a home in this plan or the store-ready brief):**

1. **The production access application** after the 14-day test, and collecting testers' feedback during the test to
   answer it.
2. **Release 1 on the live site before testers open the store build** (the store build opens the live site).
3. **A "you must update" switch** in the first public build (question S4). Without it an old shell can never be retired.
4. **The launcher icon as an adaptive icon with a themed layer**, beside the 512px listing icon. `/design`.
5. **Crash and freeze reports** (question S5).
6. **Stage A3 has nothing written:** when a store upload is needed, how it is tested, the yearly toolkit rebuild.
7. **People who installed the web app from a browser:** telling them to switch, a store badge on our web pages, and
   hiding "Get the app" (a code to scan) inside the app.
8. **Google's new rules above:** verification, the trader declaration (**what contact details an individual must show
   is a `/legal` question before the form is filled**), the memory-use requirement, and the one check for 16 KB.
9. **Two records that disagree with the product:** `docs/agents/legal/drafts/STORE_FORMS_ANSWER_SHEET.md` still says
   the account-deletion path is to be decided though Close my account is live; and the owner steps page recommends
   "Contains ads: Yes, to be safe" while the sheet and the public promise say no ads (question S1).

**The iPhone half's missing items** (it still waits, as ruled): iPhone only or iPad too (S2); the Apple account and
holding the name (S3); a Mac with the current Xcode or a cloud build service (Capacitor 9 needs the newest); the privacy
manifest, privacy labels, age rating and the encryption answer; a reviewer sign-in and a note on what the app does beyond
the website; `viewport-fit` and safe areas (C2). Checked and not needed: Sign in with Apple (no third-party sign-in
exists in the code). **For the iPhone, Track C is part of the answer to 4.2**, not a separate path.

### A1 results, Android (Pixel 9, Android 17, 2026-12-11 and 12-12)

Two test apps opened staging on the owner's Pixel 9: **Candidate 1**, the Chrome-based container (Trusted Web Activity,
`com.fieldlogichq.app.twatest`), and **Candidate 2**, the WebView wrapper (Capacitor 9.2, `com.fieldlogichq.app.captest`).
Logins: club admin `uat-club-owner@uat-rep-club.local`, rep coach `uat-club-coach-15aaa@uat-rep-club.local`, the owner's
own `+hladmin` staging account as the follower, `uat-owner@uat-test-org.local` scoring from the computer. Candidate 1 ran
under Chrome's link-verification testing switch, because staging cannot serve the link file until `dev` is reconciled
(43 local commits not on GitHub, 12 the other way, on 12-12); every check that needs Android to verify an emailed link
waits on that push. Recipe, versions and steps: `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md`. The owner's phone walk:
[ONE_APP_A1_ANDROID_WALK.html](ONE_APP_A1_ANDROID_WALK.html) (ledger §664, artifact
https://claude.ai/artifact/Ua9MbWA4ep52f2GR7tVFFB). The iPhone half: [ONE_APP_A1_IPHONE_BUILD_PROMPT.md](ONE_APP_A1_IPHONE_BUILD_PROMPT.md).

| Test | Candidate 1 · Chrome-based | Candidate 2 · WebView |
|---|---|---|
| A · looks like an app | **Pass.** No bar, warm status bar once verified, launch screen; the product reads it as installed: app bottom bar, follow stars, no install prompt | **Fail.** No bar, but a flat grey status bar; the product reads a browser: no app bar, follow stars hidden, "Open app" shown twice on the home page |
| A · entry address | **Pass.** Enters at `/?source=pwa`: a signed-in person lands in their workspace, anyone else in the directory | **Fail as built, one-line fix.** `/?source=app` opened the **marketing home with plans and prices** inside the app; with `/?source=pwa` (build 2) the coach went straight to the team |
| A · Back | **Pass** on a sheet that catches Back (the schedule's game sheet closed, the page stayed). The coach's **More sheet** does not catch Back (product gap, same in a browser) | **Fail.** Back with a sheet open **closed the app**: the wrapper's core has no Back handling and the App plugin is not in the test build |
| A · keyboard, bars, notch | The field typed in stays visible (sign-in); phone bars sit above the gesture bar. The long form and landscape: walk | Same; status bar unthemed |
| B · sign-in holds | **Pass:** sign-out (to the directory, session gone, the server drops the phone's alert rows), a second person, a force-stop of the app and Chrome, an install over it. Shares Chrome's sign-in and password manager | **Pass** after the session has been written down: a force-stop ~15 s after sign-in signed the coach out (cookies not yet flushed); after a minute it held, and through two installs over it. Separate from Chrome |
| B · restart, next day, two-step code, emailed reset / invite / join | Walk (his PIN and inbox) | Walk |
| C · alerts | **Pass on the phone.** "Test this device" and a real follower score alert arrive with the app closed, filed under the store app, and a tap opens that game **inside the app**. **But staging drops follower score alerts** (see the gaps). An installed copy of the old web app takes every alert in its place | **Pass with native work.** No browser alerts ("This browser can't receive notifications"); a one-off native alert arrives with the app closed and a tap opens the right screen; it lands in Android's catch-all channel; nothing asks for the permission |
| D · links | Unverified today: an emailed link opens full Chrome. Verified: **not run, waiting on staging** | Same |
| D · a club's own address | Its link file is answered as a club page and 404s. An Android app's verified addresses are fixed when it is built, so club addresses can never be covered: they stay in the browser, and every email that should open the app links to our main address | Same |
| D · links out | Directions open Google Maps; a sponsor opens a browser window over the app; Back returns | Directions: Maps; a sponsor opens full Chrome; Back returns |
| E · pay page | **Pass.** Stripe opens inside the app with a slim outside-address bar; Link offered; a test card paid and the payer came back **inside the app** to "You're signed up". No Google Pay button: this phone has no card in Google Wallet (walk on a phone that has one) | As built, Stripe opened **full Chrome** and the payer ended there, outside the app. Allowed inside (build 3): card paid and returned inside, but **no wallet, no Link, no address bar** |
| F · files and device | **Pass:** PDF and spreadsheet save to Downloads; Android's photo picker; email, maps, Google Calendar subscribe. Camera, share, copy, print, phone links: walk | **Fail on downloads** (a tap does nothing); photo picker, email, maps pass; calendar not finished |
| G · no signal | **Pass:** our branded "You're offline" page (also shown once when Chrome's networking stuck); no signed-in page served from the phone | **Fail:** the wrapper's own error page, not ours |
| H · bars | Fixed above the gesture bar, portrait. Landscape, long lists, sheets with the keyboard up: walk | Same |
| I · a web release reaches the app | Nothing in either container keeps a copy of the product: both load staging live, and an install over the app kept the person signed in. A visible staging change: waits on the push | Same |
| J · speed (cold, phone's clock) | App start 0.63–0.74 s (Chrome starting), the same as the installed web app (0.59–0.72 s); the page costs the same in both | App start 0.19–0.25 s, about 0.45 s faster |
| K · what stays | While signed in, the saved copies hold no signed-in page or data (program code only). Sign-out ends the session. Uninstall: walk; Chrome keeps its own site data, because it belongs to Chrome | Same while signed in; uninstall removes everything |

**Ruled 2026-12-12 (owner: "yes, one shell for both"): one shell for both stores, the WebView kind (Capacitor).** On
Android alone the Chrome-based container won this test: it keeps everything a browser gives the product for free
(alerts through today's delivery, downloads, wallets and Link, the password manager, our offline page), the product
already treats it as installed, and Back and sign-in behave. But that answers a narrower question than the one that
matters. The iPhone can only use a WebView, so every WebView gap below must be fixed for it anyway; the wrapper builds
the iPhone and Android apps from one project, so those fixes become the Android app too, leaving small Android-only
items (Google Pay switched on, a download handler, alert channels). Two shells would mean two ways of recognising the
app, two sets of link, pay and download behaviour, two walks for every shell change, and the native pieces this plan
budgets (Today, Schedule and Inbox as real screens against guideline 4.2; later the lock-screen scoreboard) built twice
or missing on Android. **The Chrome-based result is kept as the yardstick** for what working looks like on a phone, and
as an **optional Android head start**: shipped first, it could later become the shared shell through an ordinary update
under the same app ID and signing key, at the cost of running two shells meanwhile. Not chosen; only if an early
Android release matters. Either way, plan for phones that still have the old installed web app, which takes the
alerts in the store app's place.

**Ruled 2026-12-12 (owner: "focus on getting the webview app working as we need it to on the android devices … prove
out a great app experience on the $25 lifetime android app store first … we don't have any active users"): Android
first, in full; the iPhone half moves behind it.** The WebView shell is taken to a store-ready standard and proved on
Google Play's closed test before any iPhone work. Every WebView failure in the table above is fixed in the shared shell,
so the iPhone inherits the fixes. The iPhone half's build prompt stays written and is not dropped. R1 ships on Android
first; "R1 goes first to get Apple's answer" (§8.2) now applies to the later iPhone submission.
- **What Android cannot answer, unchanged (§8.2):** Apple's 4.2 review, Apple Pay in Apple's window, alerts on an
  iPhone, Stripe's guidance on paying inside an iPhone web view.
- **The pay page** opens in the phone's secure in-app browser (a Chrome Custom Tab on Android), never in the app's own
  web view; the iPhone reuses the pattern. The return link must use our main address (club addresses cannot be verified).
- **Proposed, not yet ruled:** one small iPhone check (an Apple account, US$99 a year) once the Android shell is solid
  and before the native front (Today, Schedule, Inbox) is built. Those screens exist to answer Apple's 4.2; Android does
  not need them, and written as native Android code they would not carry to the iPhone.
- **Long lead:** Google's closed test (12 testers for 14 days, §8.4) before the first public Android release. Open the
  Play account early and decide who the 12 are. **Owner, 2026-12-16: the 14 days start when he feels the app is
  ready; there is no hurry.**
- **Order of Android sessions (proposed; session 1's build prompt is
  [ONE_APP_ANDROID_S1_BUILD_PROMPT.md](ONE_APP_ANDROID_S1_BUILD_PROMPT.md), written 2026-12-12; the app's code goes in its
  own private repository, ruled 2026-12-12):** (1) the app behaves like an app: opening screen, installed layout, no plans or
  prices, Back, sign-in held; (2) alerts (needs the dropped-sends fix, board "dropped-sends"; build prompt [ONE_APP_ANDROID_S2_BUILD_PROMPT.md](ONE_APP_ANDROID_S2_BUILD_PROMPT.md), written 2026-12-15); (3) pay page, files,
  branded offline page (build prompt [ONE_APP_ANDROID_S3_BUILD_PROMPT.md](ONE_APP_ANDROID_S3_BUILD_PROMPT.md), written 2026-12-16); then A2's Android items. The container code lives at `C:\flhq-app` in its own repository, with a
  private remote `flhq-app` under the owner's account (ruled 2026-12-12; session 1 results below).

**What the iPhone half must cover, from Candidate 2's failures** (the iPhone's container is a WebView): the entry
address; the product reading the app's own marker (the user agent ends `FieldLogicHQApp/…`) to give the installed layout,
following, no install prompts and no plans or prices; native alerts with a delivery path for the phone's token, a
permission screen and channels; Back (the swipe) and the bridge on a remote address (`server.url`, which the wrapper's
documents still call "not intended for production"; no supported alternative exists, and review guideline 4.2 is the
risk); the session written down after sign-in; a branded offline page; downloads through the share sheet; the pay page
in the system's in-app browser returning by a verified link (Stripe says paying inside an iPhone web view is unlikely to
pass review, and Apple Pay is switched off in a web view that injects script, which the bridge does); calendar
subscribe; photo pickers and the camera.

**What this half cannot answer:** whether Apple accepts the app; whether alerts arrive on an iPhone; how an iPhone's
wrapper keeps a session; Apple Pay.

**Product gaps found (none built here):**

1. ⚠ **Work started after the reply is dropped on our hosting, on production too.** The follower score alert is sent
   without being waited for; on staging it never left (twice, the device's last-used time never moved), while the
   identical save through a long-running local server reached the phone in a second. The same pattern sits at 3 fan,
   19 staff and 4 email call sites (staging's score saves left no staff bell notices either); family alerts are all
   waited for. A release fix, ahead of the app: routed 2026-12-12 to [HOSTING_DROPPED_SENDS_FIX_PLAN.md](HOSTING_DROPPED_SENDS_FIX_PLAN.md).
2. Undoing a playoff score leaves the winner placed in the next game (seen on the U13 final; put back by hand on dev). A release fix: Phase 4 of the same plan.
3. The coach's More sheet does not close on Back. Phone polish, a release.
4. The product does not read the app's marker (user agent) — store-ready.
5. The marketing home, with plans and prices, is reachable inside the app; the sign-in page offers "Get started" — store-ready (the A2 "our plans are not sold here" guard).
6. A delivery path for native alert tokens, a permission screen and Android channels (WebView container) — store-ready.
7. Branded offline page, downloads, session flush and Back in a WebView container — store-ready.
8. The link file on `www` (the bare address redirects there) and on staging — store-ready; club addresses stay in the browser.
9. People with the installed web app: the store app must take over its alerts (words and a check) — store-ready.

**What the app collects from a phone as tested** (for the store privacy forms; input to `/legal`): the alert address
(a Chrome push subscription, or for a WebView the Firebase registration token and Firebase installation ID), stored
against the signed-in account and removed at sign-out; the sign-in session cookie; files only when the person saves one;
photos only when the person picks them. No location, contacts or camera use; no analytics added by either container.
Nothing was collected from anyone but the owner.

### Session 1 results, Android: the app behaves like an app (Pixel 9, 2026-12-12)

Candidate 2 only (the WebView shell, version 4, `FieldLogicHQApp/0.4`), installed **over** the test app and run over
the cable against the local dev server (owner's answer 4); the Chrome-based app and the A1 phone settings were left as
they were (the A1 morning clean-up is still his). Build prompt:
[ONE_APP_ANDROID_S1_BUILD_PROMPT.md](ONE_APP_ANDROID_S1_BUILD_PROMPT.md). The owner's walk: [ONE_APP_ANDROID_S1_WALK.html](ONE_APP_ANDROID_S1_WALK.html) (ledger §669, artifact https://claude.ai/artifact/EaRfjgC5pR3ZQNp56wHTid). The app's code now has its own repository at
`C:\flhq-app` (recipe §"Where the code lives"). Rulings taken at the start (all five as recommended): inside the app
"Get started" becomes **"Create an account"** (the family sign-up only; clubs and coaches start on the web); the admin
and coach billing pages are **left for A2** and named in the build check; the app repo's first commit is local, then
a private remote, each asked; testing over the cable.

| Test | A1 · WebView | Session 1 · WebView |
|---|---|---|
| A · opening screen | **Fail.** `/?source=app` opened the marketing home | **Pass.** Signed out: the directory. The coach: straight to the team. The club owner: the club's admin home. Also after a force-stop and an install over the app |
| A · looks like an app | **Fail.** Grey status bar; no app bar, follow stars hidden, "Open app" twice | **Pass.** Tournament app bar shown, browser-only strip gone; follow stars show and a tap follows (standings mark the followed row); no install prompt, no "Open app", no "Powered by" badge |
| A · status bar | Flat grey | **Pass.** Takes the page's colour: the public site, the account, the coach and admin portals in warm (cream, dark icons); the admin portal in dark (near-black, white icons), and the Dark/Warm switch on the account page changes it at once, with no reload. The coach portal in dark: walk. Two product notes below |
| A · notch, gesture bar | Pass | **Pass** (every screenshot: nothing under the status bar or the gesture bar) |
| A · keyboard over a long form, landscape | Walk | **Not run** (the keyboard offers his own saved details; rotation is a phone setting): walk |
| A · no plans or prices | **Fail** | **Pass.** Typed into the app, `/pricing`, `/pricing?plan=club`, `/start`, `/for-clubs`, `/for-coaches/walkthrough`, `/coaches/start`, `/pitch`: every one lands on the front door (the directory, signed out). The same through the app's own page moves (`/pricing`, `/for-leagues`, `/start`). No plan link on the directory, sign-in, account, a tournament, What's new or chat; sign-in reads "New here? Create an account". A tap on an emailed or sponsor link: walk |
| B · Back | **Fail.** Back with a sheet open closed the app | **Pass, one gap.** The schedule's game sheet, the coach More sheet and the admin More sheet close on Back and the page stays; a page opened from the tab bar goes back; on the opening screen Back puts the app away. **Gap:** a window with no Back handling ("Unfollow team?") is left behind with its page: Back goes to the previous page |
| B · sign-in holds | Pass only after a minute (a force-stop ~15 s after sign-in signed the coach out) | **Pass.** Force-stop the moment the coach's page appeared: still signed in. A few minutes later: held. Install over the app: held. Sign-out from More, then the club owner: clean |
| Regression · Chrome-based app | — | **Not run:** it loads staging, which does not have these changes (waits on the push); the app itself was not touched |
| Regression · Chrome | — | **Pass by address check** (a browser still gets every plan page and the home page, unchanged); on the phone and on the desktop at phone width (More sheet closes on Back): walk |
| C–K (alerts, links, pay page, files, offline page, speed, what stays) | as above | **Session 2 or 3**, unchanged |

**What changed, in words:** the product recognises the app by its marker and treats it as installed (the same layout
the Chrome-based app gets). Opening the app always goes through the front door. Inside the app, every page that sells a
plan sends the person back to the front door, and the links to them (the marketing header and footer, the account's
Pricing link and Start menu, the "start a tournament" lines, the "Powered by" badge, the Tournament Plus banner, What's
new's closing call) are not shown; browsers see the product unchanged. A build check fails when a new plan door is
reachable from the app. The coach, free-coach and admin More sheets close on Back, in a browser too. The shell handles
Back itself (sheet, then page, then away), writes the sign-in down after every page change and when the app is put
away, and colours the status bar from the page.

**Found on the way (pushback for the record):**
- The wrapper's official Back plugin (`@capacitor/app` 9.0.2) **swallows Back on the top screen** unless the page runs
  code for it; it was not used. The shell's own Back keeps the product free of shell code.
- The wrapper's built-in bar handling repaints the bar colour on a rotation; the shell re-applies its colour after it.
- The shared comment-stripper behind dozens of build checks skips real code after a comment that mentions a path
  ending `/*` (seen in the install prompt, about 90 lines). Checks resting on it can pass when they should fail. Not
  changed here (shared); routed as a finding.

**Still open after session 1:**
1. **The A2 surfaces still show plans inside the app,** named in the build check: the admin and coach Plan & billing
   pages and plan panels, upgrade windows and lock lines, the free coach portal's Premium teasers and explore
   catalogue, the scope shelf, the tournament-record plan lines, the help page's export-by-plan table. Plan names also
   appear as labels built from data the check cannot see (the directory's workspace card reads "Club subscription").
   **The app is not fit for Google's closed test until A2 closes these.**
   **A2 built 2026-12-14 on dev** (prompt [ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md](ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md),
   Part B1), on the owner's ruling that day: **plan as a fact, no link** — inside the app Plan & billing shows the plan's
   name, status and paid-through date and "Your plan and billing are managed on the web", with no price, button or link;
   lock lines say "Not included in your current plan" and open nothing; the team-cap window offers Archive only;
   onboarding's plan step is one plain line; the free coach portal's Premium teasers, Explore's Premium block and the
   pitch banners are hidden. Decided in the phone from its own user agent (never by the server), so the offline helper
   (item 5) cannot reopen them; a stylesheet safety net hides any link that asks for a plan's panel or leads to a hidden
   page. The build check's "not gated yet" list is empty and gone. **Help articles:** ruled and built 2026-12-14 ("hide
   the buying instructions, keep the plan facts"; ledger §676): one setting hides a section, a sub-topic or a question in the
   app, the "?" on Plan & billing and the help home's two plan quick links are gone there, a locked "I want to…" shortcut
   says "Not included in your current plan", and a build check holds it. **Both walks passed 2026-12-14** (§674 50 of 50; §676
   12 of 12). Ruled with them: plan words in server messages a screen shows are left; the search lines that read as an upgrade,
   the topics hidden whole and the plan facts that say "upgrade" or "reactivate" stay as built. Item 5 below is answered.
   **After the walks:** eight states the walk could not reach still pointed at a plan and were fixed for the app (ledger §674);
   the build check does not read the word files under `lib/`, so widening it is owed before the closed test.
2. Windows and sheets with no Back handling (a census, none fixed here): "Unfollow team?", the account menu sheet, the
   Start, Workspaces and Flip pills, the schedule's month-day sheet, "Download app", the team setup chip and the portal
   tour, Help, the chat emoji picker, the admin bottom sheets (check-in board, registrations, move), and the small
   pickers (export, division, business, place, the schedule's add menu, help tips). Settings rolls its own history.
3. Tournament pages leave the status bar the warm cream above the club's coloured band (the page does not give the phone
   the club's colour); the dark portals give the phone pure black while their header is navy. Product colour choices,
   not the shell.
4. ~~Inside the app the follow alerts switch reads "not supported"~~: built in session 2 (below); phone checks pending.
5. **The site's offline helper (service worker) is untested inside the app, and it decides whether the plan pages stay
   shut on staging and live.** **Answered 2026-12-14 on staging (walk §674 G, 8 of 8): the helper does not reopen them.** The dev server runs without it, so every check above ran without it. Live, it sits in front
   of every page and re-asks the server itself; if the WebView sends that request without the app's marker, the plan
   pages open in the app again. Test on the phone against staging (or by switching it on by hand); if the marker is
   lost, the remedy is not to switch the helper on inside the app (the shell has its own offline page, and a WebView
   has no browser alerts for it to carry). Also staging: the CDN ignores "varies by", so `private, no-store` alone
   keeps the app's redirect out of it, and every hidden plan page must stay a live (never cached) page (all are today;
   the proxy says so).
6. Test-build-only items to take out for the store build: the local-server permission (plain `http` to the computer),
   the inspector, the alert token and opened links written to the phone's log, and the phone's cloud backup and
   phone-to-phone transfer carrying the signed-in session (exclude the WebView's storage). The signing password
   should reach only the signing step in the build script.
7. Shell defects for the next shell build (review, 2026-12-13): Back while offline returns to the failed page, which
   fails again (the offline page adds a history step), so Back never puts the app away; any server error, a missing
   page included, shows the offline page; Android's back-to-home preview never shows (the shell always claims Back;
   claim it only when the page can go back); a rebuilt or relaunched app replays the link it was first opened with;
   the bar colour reads a transparent or modern-format colour as black and ignores a dark-mode colour; the payment
   pages get the full shell bridge. A link that opens a new window from a sheet (What's new, Download app) may race
   the sheet's Back step inside the WebView: check on the phone.
8. Marketing pages reached inside the app (What's new, legal) keep a blank strip at the foot where the hidden
   marketing tab bar was, and have no way back but the wordmark and Back. Shared page spacing; left as it is.

**What the iPhone will need that this session fixed only on Android:** the Back handling (the swipe and the page's own
steps; there is no Back button), writing the sign-in down (iPhone WebViews keep cookies differently), the status-bar
colour from the page (a native piece per platform), and the local-server permission for testing. The product side (the
marker, the front door, no plans, the build check, Back on the More sheets) is shared and needs nothing more.

### Session 2 results, Android: alerts reach the phone (built 2026-12-15 on dev; phone checks run, a few rows still open)

Build prompt: [ONE_APP_ANDROID_S2_BUILD_PROMPT.md](ONE_APP_ANDROID_S2_BUILD_PROMPT.md). Rulings taken at the start (all four as recommended): two Android alert groups, **Scores** and **Your team and club**; for people who also have the browser copy, one plain line on the permission screen and in Help, no automatic removal; our permission screen only when a person taps (the follow star's alerts switch, Account › Notifications, the admin banner), plus the existing one-time nudge after a first follow, never at launch; a tap while signed out behaves as a web alert does (a score alert's game page is public and opens at once; staff pages send to sign-in).

**What was built**
- **Database:** `native_push_devices` (mig 649, applied to **dev** 2026-12-15, **not production**): one row per phone per signed-in person, Firebase token unique (a phone that another person signs in on moves to them), installation id, model label, app version; RLS on, service role only. Dictionary, snapshots, `ACCOUNT_ALERT_ADDRESS_TABLES` and the close-plan verdict map all name it.
- **Sender:** `lib/native-push.ts`, beside `lib/web-push.ts`: FCM HTTP v1 with a service-account key from the server environment value `FCM_SERVICE_ACCOUNT_JSON` (the key file's text, or base64 of it); same payload shape as the web path (title, body, `data.link`), high priority, the group named, 24 h life, 5 s time-box; "no longer registered" and "invalid token" answers surface as 410 so every existing delete-the-dead-address branch handles them; no key = a quiet no-op, reported once. `lib/native-push-send.ts` holds the database half (load phones, mark used, remove dead, remove one phone and ask Firebase to delete its installation).
- **Wired into every send:** staff notices (`notify()`, group "Your team and club"; family alerts travel the same road), followers' score alerts (merged into the same batch, group "Scores", sent only when the key is set), "Test this device" (a phone row can be tested; results in the app's words). A person with a browser row and a phone row is sent both. All awaited; the dropped-sends guard passes with no allowlist change.
- **Routes:** `POST/DELETE /api/notifications/push/native` (signed in, own row, a refreshed token replaces the phone's old one); the devices list returns phones beside browsers; the unsubscribe route removes a phone by token.
- **Page side:** `lib/native-push-client.ts` reads `window.Capacitor.Plugins` (the shell's bridge on our remote page, the same way the status-bar colour reaches the shell). `lib/push-client.ts` stays the browser's and calls in only inside the app; new `isAlertsSupported()`, `isAlertsBlocked()`, `isAlertsPermitted()` replaced the `isPushSupported()` checks on the follow switch, the nudge, the admin banner, the device tester and the notification settings (their "n/a"). `NativeAlertsWindow` is the permission screen (the shared question window, worn in the screen's theme): ask → Android's box → register; "Not now" and one refusal leave the switch off with one line; a permanent refusal says so and offers the phone's settings. Sign-out removes the phone's row and deletes its token before the session ends.
- **Close my account (§9.3):** the table is in the removal; Firebase's installation delete runs first, best-effort, then every row goes. Sign-out and "Turn off" ask Firebase to delete the installation too. Firebase clears a deleted installation within 180 days (its privacy page).
- **Shell (v6, `FieldLogicHQApp/0.6`, `C:\flhq-app`):** new `AlertsPlugin` (the two groups created at launch, installation id, the phone's notification settings, model; refuses any page that is not our own address), `POST_NOTIFICATIONS` declared, default group and small icon in the manifest, the token no longer written to the log. The wrapper's push plugin supplies the permission request, token, refresh event and token delete as shipped.

**Proved without the phone (2026-12-15)**
- 7 sender tests (payload, groups, dead-token reading, no key or token in an error), 8 page-flow tests (our screen first and only when Android would ask; Not now, one refusal, permanent refusal, already allowed, sign-out, outside the app), 8 wiring tests; the close-account, alert-address, dropped-sends and app-store guards pass; typecheck clean.
- The product's own sender, run against the test Firebase project, was **accepted by Firebase** for the A1 phone's token. The shell's new alert groups exist on the phone (checked with the phone's own notification list).
- Firebase's installation delete: the address is the one Firebase's Admin SDK uses (**Firebase documents only the SDK call, not this address**); proved on the phone with a real id (see the phone table).

**Phone checks, Pixel 9 (2026-12-15, the app against the dev server, the test Firebase project; phone unlocked for the second half of the session)**

| Row | Result |
|---|---|
| Permission: our screen first, only when a person taps | **Pass.** Text as ruled, with the Google line and the browser-copy line. Android's box appears only after Continue |
| "Not now" | **Pass.** Nothing saved (0 rows); one line on how to turn alerts on later |
| Refuse Android's box once | **Pass.** Same as "Not now" |
| Refuse twice | **Pass.** The "Alerts are turned off in this phone's settings" screen; "Open phone settings" opened this app's own notification page; switching alerts on there and coming back **registered the phone by itself** (row: Pixel 9 · app, version 0.6, installation id) |
| Defect found and fixed: that self-registration left the settings panel saying "No devices registered" | **Fixed** (the panel now listens for the phone registering); re-checked after a reload: "Pixel 9 · app — This device" |
| Test this device, app open | **Pass.** Arrived in the tray under "Your team and club", the right title and text |
| Delivery, app closed (process ended, not force-stopped, screen on) | **Pass.** Final-score alert under "Scores"; "playoffs are set" under "Scores" (the follower alert) and under "Your team and club" (the staff notice), as the web sends both today. The app's background process wakes to take the alert |
| Tap, cold | **Pass.** Opened the game page the alert named (an earlier miss was a tap on the wrong row of a stacked group) |
| Tap, warm | **Pass.** Same process, the right game page |
| Tap, signed out | **Pass.** A score alert's game page opens with no sign-in wall |
| Sign-out | **Pass.** The phone's row is gone (1 → 0); Firebase then answers the old address "no longer valid" and nothing arrives |
| Sign back in | **Pass.** The phone registers itself again with no tap (alerts already allowed) |
| Second person on the same phone | **Pass.** The row belongs to the second person; the first no longer has one |
| Firebase installation delete with a real id | **Accepted** — and Google's own admin library then says "failed to find the installation" for that id, so the address is right. ⚠ **The old token kept delivering for at least 45 s after the delete** (two alerts arrived): the delete does not stop a token at once. What ends alerts is our own row going plus the app deleting its token; the installation delete is the clean-up behind them |
| A fresh install (app data cleared) | Permission is back to "not asked" (granted = false); the ask screen path as above |

**Second unlocked session (same day), more rows:**

| Row | Result |
|---|---|
| Fresh install, then Turn on → our screen → Continue → Allow | **Pass.** Registered (row for the rep coach). A second row, left from before the app's data was cleared, stays until a send to it fails: the **no age sweep** gap in the legal list, seen live. Since 2026-12-24 it also goes when the same person's phone of the same name registers and Firebase says the old install is gone |
| Tap with another screen open (app showing Notification settings) | **Pass.** Opened the game page named in the alert |
| Android's own notification settings | **Pass.** "Scores" and "Your team and club", each with its own switch. Android lists them under its own heading "Other" (a channel group would name them; not done) |
| Delivery with the phone **locked** (screen off, keyguard up, app closed) | **Pass.** The alert posted and the lock screen showed the FieldLogicHQ small icon. The alert's words stayed hidden behind the lock (the phone's own private-content setting), which is Android's default for a private alert |
| Close my account, a throwaway user made on dev with one phone row | **Pass.** The close answered 200 and the phone row went (1 → 0). The made-up installation id was refused by Firebase's delete and the close still completed, as designed |
| Chrome on the phone | **Pass (limited).** No app bridge exists there, so the in-app route cannot run; the page shows its normal signed-out view. A signed-in browser alert still needs the owner's walk |

**Design pass (same day):** `/design` on the two permission windows found them on the shared question-window rules; three changes were made (the line after "Not now" is a quiet note, not the red error; the ask window's first paragraph is shorter; the browser tip is a small caption) and re-checked on the phone. The owner's walk (39 boxes, Pixel 9 + computer, dev copy): <https://claude.ai/artifact/UDTrk5a7ArVVig28m1DzxL>.

**Still not run:** one person with both a browser and a phone row getting each alert once (covered by the dispatch tests and the walk, not by a live browser subscription); the installed web app; the permission screen through `/design`. Not this session's: pay page, downloads, offline page (session 3).

**Found by the /legal review (apply or decide)**

**Ruled by the owner 2026-12-16 and built** (his words: "yes if a user is signed out on that device it should remove the alerts", "yes neutral text", "sure" to a per-person phone cap): (a) a staff or family notice that names a person, carries typed words or a person's money shows a plain line on the app's phone alert (`lib/phone-alert-words.ts`, one entry per notice kind, the build fails on an undecided new kind); the bell, email and browser alerts are unchanged; followers' score, schedule and announcement alerts keep their words, and family game updates keep the opponent and place. (b) "Sign out other devices", a password change or reset, and a platform ban remove the other devices' alert addresses, phone and browser. (c) Ten phones per person, the longest unused dropped. Item 1 below is answered by (a); both store-app drafts carry the new sentences.

**Sign out is this device only (owner ruled 2026-12-16, "yes, make Sign out only sign out this device"; built):** it was ending every session while removing only one device's alerts. Ending the others is "Sign out everywhere else" or a password change.

**Second review, same day (fixed):** every door that ends every session removes every device's alerts (support's Sign out everywhere, a two-step reset, a platform ban, which now also ends the sessions, and the backup-code reset); a calendar entry with no opponent reaches the phone as "Game", "Practice" or "Team event" (a coach's typed entry name can name a child); two refund notices about one payer's money are plain; the app waits for its own alert address before signing the others out. In-app failure words approved by the owner the same day. **Not re-walked on a phone.**
1. ⚠ **OWNER QUESTION — an alert can name a child.** The house-league desk's "New sign-up: {child's name}" notice and chat notices (sender's name plus the first 140 characters of a message) go through `notify()`, so they now reach staff phones through Google's service, readable by it (a browser's push is encrypted for the device). The standing rule is that nothing naming a child leaves the signed-in product (`BUSINESS_DECISIONS.md` about `:4544`). Recommended: **neutral text on the phone for any notice that names a person** (needs a census of the 69 `notify({` call sites, a `/plan` item), or widen the Data Terms and Privacy wording. Nothing reaches a real phone from production until the owner steps below, so it is not live harm today.
2. The unpublished drafts (`docs/agents/legal/drafts/`) need: the sentence "a follower without an account holds only the address" cut (phones are signed-in only); the model name, app version and times added to the data list; "180 days runs from Firebase accepting our request"; rows also leave when Firebase says the phone is gone, and there is **no age sweep** (an uninstalled phone keeps its row until a send fails, or, since 2026-12-24, until the person registers a phone of the same name and Firebase says the old one is gone; a `last_used_at` sweep is an open item); the Data Terms draft's "only to deliver the alert" widened, since 2026-12-24 Google is also asked whether an address still works; the delete-failure wording ("we ask Google; if that fails we still remove the address from our side"). The permission screen now also says each alert's text passes through Google's service.
3. CASL: nothing new beyond the web-push position.

**What must happen before an alert reaches a real phone from production (each an owner or release step):** the dropped-sends fix promoted; migration 649 applied to production; `FCM_SERVICE_ACCOUNT_JSON` set on staging and on production (the real project's key); the privacy version, the Data Terms line and the subprocessor row published; Firebase's terms accepted and dated in the console and data sharing switched off; the store build made on the real Firebase project (the test app uses `flhq-app-test`); Firebase Analytics confirmed absent from the built app.

**What the iPhone will need that was done only on Android:** the Android channels and `POST_NOTIFICATIONS` (iPhone has its own permission and no groups), `AlertsPlugin` (installation id, settings), the token path through Firebase (an `ios` row and an Apple key uploaded to Firebase; `platform` and the single sender door are ready), the foreground-banner behaviour, and the sign-out token delete. The page code, routes, table, words and close-account removal are shared.

### Session 3 results, Android: paying, files and no connection (built 2026-12-16; staging checks run on the Pixel 9)

Build prompt: [ONE_APP_ANDROID_S3_BUILD_PROMPT.md](ONE_APP_ANDROID_S3_BUILD_PROMPT.md). Rulings taken at the start (all four as recommended): files go to the phone's **share sheet**; print uses **Android's own print screen**; the Stripe payout and dashboard doors open in the **secure tab** and the page refreshes when it closes; on "Plans you pay for" the app **hides "Invoices and card" and "Stop renewing"** and says "Your plan and billing are managed on the web".

**What was built** (web: commit `fe98c5c81`, pushed 2026-12-16, on staging from Amplify job 472; shell: build 7, `FieldLogicHQApp/0.7`, `C:\flhq-app`; the container recipe has the detail)
- **Paying:** every Stripe door (event, team, house-league and sponsor Checkout; payouts; the dispute page; Bookkeeping's Stripe links) opens in a Chrome Custom Tab inside the app and returns into it; outside the app nothing changes. The shell's `allowNavigation` for Stripe is gone, so Stripe's page no longer gets the app's bridge. A guard test fails a new bare Stripe navigation.
- **Files:** every made file (CSV, spreadsheet, calendar, every PDF, share cards, the preview-room card) is handed to the share sheet in the app and downloads as before elsewhere; the shell also catches a WebView download and our storage file links. A guard test fails a new bare download. No new Android permission.
- **Print:** Android's print screen. **Offline:** the shell's own page wears our look, its bars painted cream with dark icons.
- **Words:** `/marketing` kept every new string (the offline page, "That file couldn't be opened on this phone. Try again.", "Your plan and billing are managed on the web").

**Phone checks, Pixel 9 (2026-12-16, build 7 against staging unless noted)**

| Row | Result |
|---|---|
| No connection at a cold start | **Pass.** Our page; Try again opens the app once the connection is back. Defect found and fixed: the status icons were white on cream (the bar script does not run there); the shell now paints the bars itself |
| No connection mid-use | **Pass.** The product's own offline page. ⚠ Back from it put the app away 2 times in 5 (3 later runs passed); likely timing, left to watch |
| Payouts, "Open Stripe" | **Pass.** Stripe's dashboard (sandbox) in the secure tab, our cream toolbar; closing it returns to Settings and reloads |
| Event pay, test card | **Pass.** Back in the app on "You're signed up", Paid, with a reference |
| Leave without paying: the tab's X, Stripe's back arrow, the phone's Back | **Pass** each: "Nothing was charged" |
| App killed during payment, then paid | **Pass.** The app relaunched onto the paid page |
| Bank debit (sandbox) | **Pass.** "You're signed up. Your payment is clearing" |
| Session 2's open rows (local server, the club owner): Sign out on the computer | **Pass.** The phone stayed signed in and still got an alert |
| Sign out everywhere else | **Pass.** The phone was signed out and its alert address removed (browser row too) |
| A house-league sign-up alert | **Pass.** "New sign-up" / "Open the app to see it." under "Your team and club"; it names no one |
| A schedule change (a coach hands back, then takes back, one practice) | **Pass.** Both alerts under "Your team and club" |

**Not tried on the phone:** the team, house-league and sponsor pay doors (same code path as the event door); the share sheet from each export; camera and file pickers; phone-number links. The owner's walk (27 boxes, 2 calls; ledger §685) covers the offline page, event pay, leaving, payouts, a calendar file, a team document and print: [ONE_APP_ANDROID_S3_WALK.html](ONE_APP_ANDROID_S3_WALK.html), <https://claude.ai/artifact/ThmPQDNodHp1UPYN8FKUSP>.

**Owner’s walk ✅ PASSED 2026-12-16, 27 of 27.** Call 1 ruled **change it** (built the same day: Back from the paid page goes to the event page, `lib/event-paid-back.ts`; in a browser on a club’s own web address it behaves as before; a phone check is owed once it is on staging). Call 2 ruled **as built** (no privacy sentence about files kept on the phone).

**Seen, not fixed (for `/plan`):** the bank-debit return page's lower line says "Your sign-up is paid" while the payment is clearing; the payouts link's spoken name still says "opens in a new tab".

**Found by `/legal` (2026-12-16):** no gate, no new Data safety row. (1) A handed-over file stays in the app's private storage until the first launch after a day; never promise a clock. Optional sentence for the store-app Privacy draft §4 (owner question). (2) The shell's file-sharing paths are still the template's and include all external storage; narrow to the hand-over folder before the first Play upload (owner question; a recipe note). (3) The in-app Close my account screen should tell a payer what happens to a plan they pay for, since "Stop renewing" is web-only (for the close-my-account project). (4) Note on the store check that the Share and Filesystem plugins brought no new SDK.

**Test data left on dev (all on test clubs):** six event sign-ups on "Card walk banquet 4" (Dev Club Org); Dev Club Org's payments terms agreed during the check (an accidental tap; the owner said keep it); a house-league sign-up "Alertkid Sthree" in R3 Walk (uat-rep-club); the club owner's "House league registration" phone alert switched on.

**What the iPhone will need that was done only on Android:** the file hand-over in the shell (download catch, storage links, the cache and its clean-up), native print, and the offline page's bar paint. The page side (secure tab, share sheet through the plugins, the hidden plan doors) is shared.

## 10. Asks (all twelve ruled 2026-12-11: eleven as A, Ask 9 as B)

**Ruled by the owner on 2026-12-11, in his words: "I agree with the 12 recommendations."** Every ask in the table was
ruled as option A; Ask 9 was then ruled B the same day (next paragraph). On Ask 9 he added: "our company is already registered in Canada, its a sole proprietership but the
business name is registered" (the ServiceOntario registration, `docs/agents/legal/LEGAL_INDEX.md` L13).

**Ask 9, checked the same day, put back to him, and ruled B.** Apple enrols a sole proprietor as an individual, shows that
person's legal name as the seller, and does not accept a registered business name for an organization account ("we do not
accept DBAs, fictitious businesses, trade names") [V, Apple's enrolment and D-U-N-S help, §16]. So the App Store listing
reads FieldLogicHQ only once the business is incorporated, which is what option A says. Put back to the owner on
2026-12-11 as: incorporate before the first public iPhone release (A), or start under his own name (B). **Ruled the
same day, in his words: "I am fine starting under my own name."** So the app is named FieldLogicHQ, the seller line on
the iPhone listing is his personal legal name, and incorporation gates no stage and no store release. The ask as put to
him said an individual account shows a personal legal name and that he had asked before that his name not be
published. Apple converts an individual account to an organization account on request, so the seller line can become
the company's if he incorporates later. Google lets a personal account choose a developer name that
differs from the legal name [V]; whether the legal name also shows on the listing was not settled by that day's reading
(`/legal`, A0).

**Logged by `/strategy` on 2026-12-11** (on the owner's "yes"), as four entries in `BUSINESS_DECISIONS.md`: the store app
(asks 1, 2, 3, 9, 10, 11, 12; supersedes 2026-07-28 and the 2026-07-11 triggers), families (asks 4, 5, 8), Messages
(ask 6) and the moved-or-cancelled alert (ask 7). `PLAN_PRICING_FACTS.md` carries asks 5 and 7 as decided, not built.
No plan configuration value moved: neither gate is a plan key today, so `/billing` changes the checks when each is built.
**A ruling is not a go to build.** Since then Android A1, A2’s account and plans work and sessions 1 to 3 have been built and walked (§9). **Next for Android: store-ready**, two sessions in [ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md](ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md) (written 2026-12-16), with the owner’s own steps on [ONE_APP_STORE_OWNER_STEPS.html](ONE_APP_STORE_OWNER_STEPS.html).

**A0's legal and accounting reads, ruled 2026-12-14** (owner: "I agree with your recommendations"; logged by `/strategy` as
one entry in `BUSINESS_DECISIONS.md`; the reads: [APP_STORE_DUTIES_STAGE_A0.md](../../agents/legal/APP_STORE_DUTIES_STAGE_A0.md),
[APP_STORE_ACCOUNTS_AND_FEES.md](../../agents/accounting/APP_STORE_ACCOUNTS_AND_FEES.md)):
the owner's legal name may show on both stores for Android closed testing (revisit before a public iPhone listing);
a minimal "close my account" is built **before the first Google Play closed-test upload**; "not offered in Québec" at the
first open release, no French build then; teenage followers accepted with 18+ as the only gate (no age check, no Kids
Category or Families); payment information declared conservatively and the forms cover everything a signed-in person
reaches, not only the shell; Ask 11 stays A and the A2 guard also covers a single coach's plan on the iPhone (Apple
3.1.3(c) and (f)). **Open, not ruled:** alerts that name a child (R2; the standing rule is at `BUSINESS_DECISIONS.md:4544`);
moving the Apple account to an organization account at incorporation; who reads each store fee's billing entity once
the first receipts arrive. **Shell fixes built 2026-12-14** (version 5, not yet installed on the Pixel 9): see the recipe.

| # | Ask | Options | Recommendation and reason |
|---|---|---|---|
| 1 | How the app is built | **A** today's product in a native shell, both stores, one codebase · **B** stay an installed web app, no store · **C** rewrite the family screens natively | **A.** It reaches the stores and fixes iPhone alerts without creating a second product. Replaces the 2026-07-28 entry and the store-wrap triggers |
| 2 | One app or two | **A** one app for everyone; what it shows follows the person · **B** a family and fan app, and a separate staff app | **A.** A coach is often a parent; two apps is the pattern families resent; store rules favour one listing |
| 3 | What the first store release holds | **A** Game day: followers and staff, which is finished today; families arrive in the next release · **B** hold the store until families are ready | **A.** It proves the container and the alerts on a finished experience, and tournament weekends are when people install. The listing makes no family promise until R2 |
| 4 | A public promise to families | **A** "Free for families. No ads. Nothing to unlock." stated publicly · **B** keep it as an internal pricing fact | **A.** It is already the pricing fact and it is the incumbents' sorest point. Logged by `/strategy`, worded by `/marketing` |
| 5 | Which plans include the family app | **A** every plan under which the club or coach already runs the team: League Plus (house league), Club and Club · Association, the Premium Coaches Portal · **B** Club and the Premium Coaches Portal only, as the pricing facts read today | **A.** The 2026-10-29 direction names the house league parent first, and Stage 4a already connects house league children. `/strategy` and `/billing` reconcile the Facts doc |
| 6 | Messages | **A** schedule it as release R3 in the ruled shape (announcements with replies, the safeguards), with a `/legal` review in place of the counsel sign-off, on the same plans as Ask 5 · **B** leave messaging paused with no place in the plan | **A.** It is what the 2026-10-29 direction says the account is for, and what families assume. Needs its own decision entry |
| 7 | Alerts at an event on the free plan | **A** "your game moved or was cancelled" buzzes for every follower; scores and bracket moments stay Tournament Plus · **B** every buzz stays Tournament Plus, as today | **A.** A missed change of time is what a parent blames the app for, and store reviews follow. A pricing change: `/strategy`, then `/billing` |
| 8 | A parent who downloads the app before their child has a team | **A** they may sign in by proving the email on their sign-up, and see and pay that sign-up in the app · **B** the app tells them the club will invite them; the emailed page stays the only door | **A.** Nobody is forced to make an account at sign-up, which is what the 2026-10-31 ruling protects, and a parent who chose to download the app is not turned away |
| 9 | The seller's name on the store page | **A** incorporate first, so the listing reads FieldLogicHQ · **B** list under the owner's personal name to start sooner | **A**, through `/legal` and `/accounting`. The owner has asked before that his name not be published. **Ruled B, 2026-12-11** (above the table) |
| 10 | Which countries' stores | **A** Canada only until the US launch · **B** Canada and the US | **A.** Matches Canada first, and keeps the US state age laws out of scope |
| 11 | Where the staff's plan is bought | **A** on the web only; the app shows what a club or coach has and sells nothing · **B** also sell the Premium Coaches Portal as a store purchase (the store keeps a share) | **A** for now. `/accounting` reads B before it is ever proposed |
| 12 | Text messages (SMS) | **A** none; push and email only · **B** add SMS for urgent changes | **A.** Push covers the urgent case once it is proved; SMS adds a cost per message and its own consent rules |

## 11. Open questions, routed

- **`/legal`:** store privacy labels and the Data safety form; the age rating answers; whether Quebec needs French before
  a Quebec club can use the app; what may be kept on a signed-in person's phone; rides (adults sharing a child's
  whereabouts); a third and fourth guardian for blended families (the cap is 2); teen player accounts (not in this
  plan); the guardian consent wording v0.3; whether US children's rules reach us before the US launch.
- **`/accounting`:** our own plans and an app (Ask 11); store fees if anything is ever sold through a store; whether a
  store listing changes where we are seen to sell.
- **`/strategy`:** the entry replacing 2026-07-28; Asks 4, 5, 6, 7; the organization-bought fan pass stays Proposed.
- **`/marketing`:** nothing may promise an app or a family sign-in until the owner says so (`BUSINESS_DECISIONS.md:1889`,
  `:4389`). The store listing and the "get the app" words are written at A2.
- **Payments project:** saved cards are ruled out today; whether installments want an automatic payment is that
  project's question.
- **One-tap sign-in (Apple, Google):** less friction at the field; brings Sign in with Apple with it. Not proposed now.

## 12. How this plan sits over the others

| Project (board id) | Relation |
|---|---|
| Signed-in family accounts (`family-accounts`) | The home of R2's family work. Its Stage 4c (one Guardians section) and 4d (where a parent lands) are drawn as part of R2; 4d's answer is Today |
| Online payments, one standard; Families pay online | R4 builds on them and adds no payment rule |
| Messages (no plan yet; `CHAT_EVALUATION.md`) | R3 is that project. Its plan is written when Ask 6 is ruled |
| Tournament follow-up fixes (`TOURNAMENT_FOLLOW_UPS_PLAN.md`) | Holds "review the app's own phone pages" and "no top bar on club pages in the installed app"; both fold into R1's drawing |
| Coaches portal tap targets; Tryouts from a phone | Coach phone work continues there; R1 does not reopen it |
| `PUSH_DELIVERY_TEST_PLAN.md` | Run as part of A1 |
| US launch | Owns the US storefront (Ask 10) |
| Archived: `UNIFIED_APP_CONSUMER_LAYER_PLAN.md` (Phases 0–3 built; 4–5 superseded; 6 was the store wrap), `MOBILE_APP_STRATEGY_PM_BRIEF.md` (the native companion, set aside 2026-07-28) | History. This plan replaces Phase 6 and does not revive the companion app |

## 13. Risks

1. **Apple refuses a wrapped app, or objects on a later update.** Sized in §8.2. A1 proves the shell works; only the
   first real submission (R1) shows whether Apple accepts it, which is why R1 is small and goes first.
2. **A thin family experience in the store.** R1's listing makes no family promise; a club's families are switched on
   only when R2 is whole.
3. **Alerts fail or flood.** Delivery is proved in A1; the "only what you must act on" rule and the per-child controls
   are part of R2, not an afterthought.
4. **Safeguarding in messages.** The ruled safeguards and the stores' rules are R3's first build items; `/legal` reads
   the release.
5. **Our own sales inside an app.** Ask 11 and the A2 guard.
6. **A second release train for one person.** One codebase; a store release only when the shell changes; A3 makes it a
   checklist.
7. **The seller's name.** Settled by Ask 9 (ruled B: the owner's own name), so incorporation has no lead time here.
   What remains is Google's closed test for a new personal account (12 testers for 14 days, §8.4) before the first
   public Android release.
8. **Work in flight elsewhere** (payments, family accounts): R2 and R4 wait on them by design.
9. **Privacy on the phone.** What the shell keeps is decided in A1 with `/legal`, against the private-copies rule.

## 14. Words for /marketing

> Customer-visible wording written during the build, settled in one `/marketing` pass per stage, before the walk.

- [ ] None yet. Standing restraint: no surface promises an app, a family sign-in or chat until the owner says so.

## 15. Records

- Owner page (Artifact): https://claude.ai/artifact/JEuoLLPty16hTTUzKnWpVJ (first published 2026-12-11; republish the same
  page from `ONE_APP_STRATEGY_PAGE.html`). Its check script: `.probe/one-app-page-check.cjs`.
- `/design` pass on the drawn screens, 2026-12-11, applied before the first publish: real switches for the alert
  settings; an admin's waiting jobs as door rows with the amber count; facts as caption lines, not chips; "In ✓";
  the calendar as its own card; dates and people made to agree across screens; 44px tap areas on links.
- Left for the release drawings (from that pass): whether a person whose only hat is staff opens on Today or straight
  into their workspace as now (R1); Directions as a symbol or a text link in the family pages (R2).
- Decisions log: the twelve rulings are logged in `BUSINESS_DECISIONS.md` as four entries dated 2026-12-11 (§10), with
  the older entries they replace or narrow marked in place (2026-07-28, 2026-07-27, 2026-07-11 G2 and G5, 2026-07-06,
  2026-08-01 twice, 2026-10-18, 2026-10-29, 2026-10-31). `PLAN_PRICING_FACTS.md` carries asks 5 and 7 as decided, not built.

## 16. Sources (research of 2026-12-11)

TeamSnap: store listing https://apps.apple.com/ca/app/teamsnap/id393048976 · TeamSnap ONE listing
https://apps.apple.com/us/app/teamsnap-one/id6670517733 · parents page https://www.teamsnap.com/teams/parents · pricing
https://www.teamsnap.com/pricing · TeamSnap+ https://helpme.teamsnap.com/article/1847-teamsnap-plus-subscription-overview ·
launch https://www.prnewswire.com/news-releases/teamsnap-unveils-teamsnap-one-a-next-generation-platform-poised-to-redefine-the-future-of-youth-sports-technology-302617954.html
SportsEngine sale: https://youthsportsbusinessreport.com/playmetrics-acquires-sportsengine-from-versant-in-youth-sports-software-consolidation/
GameChanger: https://gc.com/pricing/perfect-plan-finder · Spond fees:
https://help.spond.com/app/en/articles/118091-payments-costs-in-the-spond-app · Heja: https://help.heja.io/en/articles/9236458-ads-on-heja ·
TeamLinkt: https://teamlinkt.com/pricing · RAMP: https://apps.apple.com/ca/app/ramp-team-app/id6572310186
Apple review guidelines: https://developer.apple.com/app-store/review/guidelines/ · Apple enrolment:
https://developer.apple.com/programs/enroll/ · Apple age-law notes: https://developer.apple.com/news?id=f5zj08ey
Web push on iPhone: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ ·
https://webkit.org/blog/16535/meet-declarative-web-push/
Google Play: testing rule https://support.google.com/googleplay/android-developer/answer/14151465 · D-U-N-S
https://support.google.com/googleplay/android-developer/answer/13628312 · Trusted Web Activity
https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2 · Live Updates
https://developer.android.com/develop/ui/views/notifications/live-update
Reports of wrapped apps refused under 4.2 (anecdotal): https://developer.apple.com/forums/thread/812889 ·
https://developer.apple.com/forums/thread/835422 · a first 4.2 objection after two years of approvals
https://forum.ionicframework.com/t/app-store-rejection-4-2-design-minimum-functionality-my-first-after-2-years-of-ionic/200908
Ask 9 (who can be the seller): Apple enrolment help https://developer.apple.com/support/enrollment/ · Apple D-U-N-S help
https://developer.apple.com/support/d-u-n-s/ · Google account types
https://support.google.com/googleplay/android-developer/answer/13634885
Apple's 2024 review figures (as reported): https://www.macrumors.com/2025/05/30/app-store-2024-transparency-report/ ·
https://9to5mac.com/2025/05/30/apple-shares-full-app-store-transparency-report-for-2024/
Store upkeep and fees: Apple toolkit rule https://developer.apple.com/support/upcoming-requirements/ · Apple's removal of
out-of-date apps https://developer.apple.com/support/app-store-improvements · the June 2026 guideline change
https://techcrunch.com/2026/06/09/apple-says-it-may-remove-apps-from-the-app-store-if-they-dont-attract-users/ · Google
Play fee https://support.google.com/googleplay/android-developer/answer/6112435 · Google target level
https://developer.android.com/google/play/requirements/target-sdk · lapsed membership (anecdotal)
https://developer.apple.com/forums/thread/853288

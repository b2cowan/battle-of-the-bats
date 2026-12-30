# FieldLogicHQ — Business Decisions Log

**Canonical, binding record of durable business decisions** (pricing, packaging, positioning, GTM/segment focus, monetization, commercially-driven roadmap sequencing). Maintained by the `/strategy` agent. Newest first.

**Status legend:** `Decided` (ratified by the owner) · `Proposed` (recommended, awaiting ratification) · `Superseded by [#]` · `Reversed`.

**How this file is used:** `/strategy` reads it on every invocation — entries marked `Decided` are binding across all chats unless explicitly superseded. Customer-facing changes carry a **Handoff** to `/marketing` (copy), `/billing` (gates), and/or `/plan` (build). Do not delete history — supersede.

---

### 2026-12-30 — Practice plans reach house league coaches on every plan with house league; the club's practice library gets a place of its own, opened by house league OR rep teams; coaches may share library items with each other; the no-shareable-link rule is narrowed to its reason (Decided, one point Proposed; Practice plans: libraries, sharing and house league)
**Status:** **Decided** (owner, 2026-12-30, on the practice plans review's 52 ideas and eleven questions: *"i want you to
pursue all of the items and i agree with all recommendations"*). **Point 6 is Proposed, not Decided.** Nothing is built.
**Decision:**
1. **Practice plans for house league coaches ride house league as a whole: League Plus, Club and Club · Association,
   identically. Never an upgrade lever** (the 2026-11-02 game-day rule). A house league coach may **read, print, run and
   adjust a copy** of the club's plan on their own team page. They get **no blank-page planner** (that would turn the team
   page into the paid portal) and **no Coaches Portal** (House League ruling 9c·1, 2026-10-26, unchanged).
2. **The club's practice library (drills, circuits, plan templates, focus tags) leaves the Rep teams admin area for a place
   of its own, opened by house league OR rep teams** (so League Plus, Club, Club · Association), **with its own per-member
   access** so a club can hand it to a coaching director. ⚠ **Honest consequence:** the 2026-08-01 entry called a club-wide
   drill library *"a genuine reason Club sits above League on the ladder"*. That no longer holds as written: a League Plus
   club can now write club practice content for its house league coaches. What stays Club-only is the rep-team side: each
   rep team's own library and planner, the Coaches Portal, and club items in a rep coach's picker.
3. **Sharing practice content between coaches carries no gate, key or price.** Inside a club, coach to coach is **on by
   default, with a club switch to turn it off** (a club setting, not a plan gate). Between clubs and standalone coaches,
   **any coach whose team has the practice planner** (a Premium Coaches Portal team or a club's own team) **can send and
   receive**. What travels is a **library item only** (a drill, circuit or template), as **a copy with credit**; the
   sender sees exactly what will go; the receiver **signs in first and sees nothing before sign-in**. **No export or
   import file.**
4. **The no-shareable-link rule (2026-08-03, "permanent") is narrowed to its reason.** Its reason: a link to a practice is
   a page naming children beside a date, a start time and a street address. It **still holds, unchanged, for a dated
   practice and for anything a family could open.** It does **not** cover a library item, which has no people, date or
   place in it, and which opens only after sign-in under point 3.
5. **No starter drills written by us: reaffirmed** (2026-08-01). Recorded honestly: the sport-neutrality reason is weaker
   now that the product knows each team's sport; the ruling stands anyway (a new coach's library fills from the outline,
   the club's kit and items other coaches share). Allowed, each by its own reason: **a video link a coach types onto a
   drill** (we host nothing); **a drawn diagram, later** (uploads stay out, because a photo of a practice shows children);
   **pasting lines** into a plan (no file import); **example words in an empty tag box** (nothing is created until the
   coach types).
6. **PROPOSED, not Decided: a share link that brings a new coach in.** The owner said pursue it. What a coach with no
   account is offered when they open a share link (a trial? which plan? anything at all?) is **not ruled**, and is decided
   here before Stage 6 is drawn.
7. **A library stays the TEAM's, not the coach's,** with ways to copy between teams. It outlasts a coach who leaves; the
   coach takes a copy.
**Rationale:** "Plan choice follows what an organization runs, never a feature an upgrade unlocks" (2026-10-08), a rule the
2026-08-01 ladder argument predates. House league has no plan below League Plus, so a practice plan held back from a house
league coach would be held back from every house league customer. The lean-flexible ruling (2026-12-07): no legal, money or
data reason restricts sharing a people-free item between signed-in coaches, and the club keeps the one switch a club might
want. The link rule keeps its whole safety reason and loses only the cases that reason never reached.
⚠ **Pre-revenue hypothesis:** League Plus and Club have not been sold; no customer has asked for any of this.
**Affects:** `PLAN_PRICING_FACTS.md` (two inclusion lines, one change-log line, the reconcile note; updated the same day).
**No price, band, limit or SKU.** `lib/plan-config.ts` and `lib/plan-features.ts` are untouched today (verified 2026-12-30:
`module_house_league` on `league`, `club`, `club_large`; `module_rep_teams` on `club`, `club_large`). At build: Stage 4 moves
the library's door off the rep-teams module (today `app/[orgSlug]/admin/rep-teams/shared-library/page.tsx` needs
`module_rep_teams`, and holds drills only). A per-member access has so far needed a module of its own (the Sponsorships,
Events and People precedent), so **one new module entitlement on the same three plans is likely, with no price**.
Positioning: the club practice library is something League Plus and Club both carry, never a reason to move between them.
**Where the record lives:** `docs/projects/active/PRACTICE_PLANS_LIBRARIES_SHARING_PLAN.md` §2 (the eleven rulings), §2.1
(the earlier positions these change, each with its reason), §5 (the nine stages); the review page
https://claude.ai/artifact/1otoqYbzhaEEdD4kFjtnXe.
**Handoff:**
```
HANDOFF → /marketing
- Nothing to claim until each stage is on production. Then: the club practice library is on League Plus and both Club
  bands, never presented as a reason to move up (this replaces the 2026-08-01 note that the Club story may add "a shared
  drill library"). Never imply drills, drill videos or diagrams supplied or hosted by FieldLogicHQ. Never imply a dated
  practice can be sent by link, or that families or players see drills.
HANDOFF → /billing
- Stage 4: the gate for the club practice library's own place (house league OR rep teams) and its per-member access;
  expect one module entitlement on league, club, club_large, no price. Stage 5: a house league coach's plan rides
  module_house_league, no key. Stage 6: no sharing key; the club's off-switch is a club setting.
HANDOFF → /legal
- Before Stages 3, 5 and 6 are drawn: a coach-typed link on a drill; what a house league coach reads; items and a
  sender's credit travelling between clubs.
HANDOFF → /strategy (owner)
- Point 6's offer, before Stage 6 is drawn.
HANDOFF → /plan
- Nothing: the plan and brief are written.
```
**Supersedes:** nothing in full. **Narrows:** "2026-08-01 — The drill library ships PER-TEAM and CLUB-WIDE together" (its
ladder argument and its "rides the existing org rep-teams admin area" line; both scopes, live-season only, pull-forward and
no seeded drills all stand) and the standing no-shareable-link item in "2026-08-03 — A HELPER is a non-coach adult on the
coaching staff" (scope only). Both carry a dated note. **Relates to:** 2026-11-02 (house league game day), 2026-10-08 and
2026-10-11 (plan choice follows what an organization runs), 2026-12-07 (lean flexible).

### 2026-12-16 — The share kit is part of the club website as sold: no new key, never an upgrade lever; club-made posters and pictures carry the plain "Made with FieldLogicHQ" credit and never a link, address, code or offer (Decided; Club website Stage 9, asks q2 and q6)
**Status:** **Decided** (owner, 2026-12-16: Stage 9's ten asks all A, *"yes log them"* for q2 and q6).
**Decision:**
1. **The share kit rides the modules that already exist. No new feature key, price, band, limit or SKU; never an upgrade
   lever.** House league items (the fence poster, the portrait picture, "Email me when it opens") follow `module_public_site` +
   `module_house_league` (League Plus, Club, Club · Association). Tryout items and the rep-win picture follow
   `module_rep_teams` (Club, Club · Association). The championship picture rides the trophy case (`module_public_site`).
   A **standalone Premium Coaches Portal team's** public tryout page carries its poster and picture (the public-page door lets
   a team workspace through for team pages, `lib/public-club-access.ts` :101; the team's rep entitlement is per team). **"Email me
   when it opens" for a standalone team is not in this stage.** **Tournament plans are out of scope** (they keep the built score
   picture).
2. **Club-made posters and pictures carry the plain credit "Made with FieldLogicHQ"** — never a link, web address, QR code or
   offer (the rule in `lib/share-picture-look.ts`, from the Data Terms' "never used to advertise"). On the poster it is one small
   line under the sponsor tiles. **No plan turns the credit off.** It is not the tournament score picture's "Live results on
   FieldLogicHQ" offer-style line, which stays as built.
**Rationale:** the lean-flexible ruling (2026-12-07) — no stated reason to restrict (no legal, money or data reason).
Precedent: News (2026-12-01), the photo shelf (2026-11-27) and the trophy case (2026-12-08) ride the public site with no key.
The credit is the one honest mark of where the picture came from, kept plain so it never reads as FieldLogicHQ advertising on a
club's own material.
**Affects:** nothing to change in code or plan config. `lib/plan-config.ts` does not change: `module_public_site` and
`module_house_league` sit on `league`, `club` and `club_large`; `module_rep_teams` on `club` and `club_large`; the `team` plan
carries `CORE_MODULES` only, its rep team per team (`team_entitlements`) (verified 2026-12-16). `PLAN_PRICING_FACTS.md` updated
the same day.
**Where the record lives:** `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 "Stage 9 (Share kit) … RULED 2026-12-16" (asks q2, q6);
drawing https://claude.ai/artifact/4bdSc811LsNupvBT2rvZvm; build prompt `CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md`.
**Handoff:**
```
HANDOFF → /marketing
- Nothing to claim until the share kit is on production. With its release: the poster and pictures are part of the club
  website on the plans that carry the item, never presented as a reason to move up; the credit line is not copy to vary.
HANDOFF → /billing, /plan
- Nothing (no key, no gate). /plan: Stage 9's sessions 9A-9D already hold the build.
```
**Supersedes:** nothing.

### 2026-12-14 — A handed-over coach team is never a second free trial; the person who paid keeps their invoices and card and can stop renewing, but cannot keep the plan (Decided; Close my account Stage 3, S3-6 and S3-7)
**Status:** **Decided** (owner, 2026-12-14: S3-6 asks 1 to 4 and S3-7 *"as recommended"*). **Built on dev 2026-12-14,
committed `05eb78386`.** Plan of record: `docs/projects/archive/CLOSE_MY_ACCOUNT_PLAN.md` §16.
**Decision:**
1. **No trial on a coach team that was already paid for.** When a new owner takes up the plan of a team handed to them
   (by its owner, or by support's Make owner), their checkout carries no trial: they are charged from day one. It sits
   beside the two standing no-trial rules (Keep Premium, and a customer that ever held a subscription). **Today it changes
   nothing a coach sees:** the Premium Coaches Portal has had no trial since 2026-10-26 (`trialDays: 0`). It is the
   standing rule if a coach-team trial or promotion ever returns. Clubs' trials are untouched.
2. **The person who paid for a handed-over team keeps their own billing record.** Account › Plans you pay for (shown only
   to such a person) lists the team, opens a narrower Stripe page on their own customer (invoices, card, billing name,
   email and tax ID; no cancel, no plan change), and offers **Stop renewing**: the plan ends at its paid-through date, no
   refund, and the team's owners are emailed.
3. **The payer cannot keep the plan renewing themselves, and the new owner cannot renew it on the payer's card.** A
   stop is undone only by support, at the payer's request (the window says so).
**Rationale:** the trial is for trying the product, and a team already paid for has; a hand-over must not become a way
to get a free month. The payer's card and invoices are theirs (our Terms promise invoices stay available), but the team
now belongs to someone else, so the payer may limit their own spend and nothing more.
**Affects:** team checkout (built); Account (built); support console (built); Terms (one §3 sentence proposed by /legal
for the next version, owner question, not ruled); no pricing page, plan card or `PLAN_PRICING_FACTS.md` line (checked
2026-12-14: the facts doc already records the coach plan as "no trial"; no drift).
**Handoff:** none to /marketing or /billing (built and reviewed: `/billing` found no must-fix). /docs for the new
Account page. Owner questions open in plan §16: the §3 Terms sentence; renewal and failed-payment notices to a payer who
is not an owner; whether Stripe's own Renew button undoes a payer's stop (test-mode check in Stage 7).
**Supersedes:** none.

### 2026-12-14 — Store app, Stage A0 reads ruled: legal name on the stores for Android testing, a minimal "close my account" before the first upload, "not offered in Québec", 18+ with no age check, payment information declared conservatively, and the "plans not sold here" guard covers a single coach (Decided; One app, A0 legal and accounting reads)
**Status:** **Decided** (owner, 2026-12-14: *"I agree with your recommendations"*, then *"go ahead with 1"*, which was
recording them) for items 1 to 6. Items 7 to 9 are **open owner questions, not ruled.** Nothing is built: the
"close my account" build has no plan or drawing yet.
**Decision:**
1. **The owner's legal name may show on both stores for Android closed testing** (Google shows the legal name, country
   and developer email; Apple shows the legal name as the seller). Extends Ask 9, ruled B on 2026-12-11. **Revisit
   before a public iPhone listing.** Use the support address as the developer email; file the trademark before any
   public listing.
2. **A minimal "close my account" is built before the first Google Play closed-test upload.** Both stores require a
   person to delete their account from inside the app (Apple: in the app, not email-only; Google: in the app plus a
   public web page that takes the request), and Privacy §11 already promises it while the product cannot do it for
   anyone but an organization (a club's deletion request). A club owner closing their own account must not silently
   close the club: that screen needs its own rule, drawn with the owner.
3. **The app is "not offered in Québec" at the first open release,** said in the listing; French is not built for it.
   Closed testing is invitation-only and carries no exposure.
4. **Teenage followers are accepted; the target audience is stated as 18 and over and is the only gate.** No age check,
   and the app stays out of Apple's Kids Category and Google's Families programme.
5. **The store privacy forms declare payment information conservatively,** and cover everything a signed-in person
   reaches in the product (names, emails, children's dates of birth, medical notes, waivers, photos, payments, error
   logs), not only what the shell collects. Not shared, no tracking, encrypted in transit.
6. **Ask 11 stays A (plans are sold on the web only; the app sells nothing), and the A2 "plans not sold here" guard also
   covers a single coach's plan on the iPhone** (Apple 3.1.3(c): clubs and organizations are protected; a single-user
   sale is not, and rests on 3.1.3(f), a free companion to a paid web tool with no purchase and no call to action).
   Apple's reading is settled only by a real review (a stage R1 submission) or a Developer Support answer.
7. **Open, not ruled: alerts that name a child (R2).** The standing rule is that nothing that names a child leaves the
   signed-in product (`BUSINESS_DECISIONS.md:4544`; the legal read cited `:4291` in error). A family alert naming a
   child would reach a lock screen and travel through Google or Apple. Needs its own ruling before R2.
8. **Open, not ruled: move the Apple account to an organization account at incorporation (L14)?** Fees paid before then
   stay the owner's own expense.
9. **Open, not ruled: who looks up Apple's and Google's billing entities in CRA's registries once the first receipts
   arrive** (to mark each "Normal" or "Simplified" for the GST/HST claim). Owner step before paying: put the GST/HST
   number in each account's tax profile.
**Rationale:** The two A0 reads (`docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md`,
`docs/agents/accounting/APP_STORE_ACCOUNTS_AND_FEES.md`, both 2026-12-14). Account deletion is a store requirement and an
existing policy promise, so it is the one A2 item with a long lead; the flexible default was taken on each call
(accept teenage followers, no Québec build, no extra gates). Québec statutes could not be fetched during the legal read:
its Québec findings are pointers, not verified.
**Affects:** the app plan (Ask 9 and Ask 11 notes, A2 scope), the privacy policy and Terms (name the app and Firebase;
native alerts are not "encrypted so only your device can read it"), the Data Terms (Firebase as a supplier), the
store listings and forms, and the A2 guard test.
**Handoff:**
HANDOFF → /plan
- Close my account: plan and PM brief, the club-owner rule, the public request page, a drawing session before any build
- A2 plans-not-sold-here cleanup, including the single-coach case
HANDOFF → /legal
- Draft the privacy and Terms update (app, Firebase, native alerts row, subprocessor row) on the owner's word
HANDOFF → /marketing
- The listing says "not offered in Québec"; no promise of an app or family sign-in until the owner says so
HANDOFF → /accounting
- First receipts: read the billing entity and tax of each store fee; record Normal or Simplified
**Supersedes:** nothing. Extends 2026-12-11 (asks 9 and 11) and 2026-12-12 (Android first).

### 2026-12-12 — The store app ships Android first, in full; the iPhone half waits behind it. The app's code lives in its own private repository (Decided; One app, sequencing)
**Status:** **Decided** (owner, 2026-12-12) for items 1 and 2. Items 3 to 5 are **Proposed**, not ruled. Logged the same
day on his "yes, log it". **Not yet built beyond the Android test:** the first Android build session has a prompt
(`docs/projects/active/ONE_APP_ANDROID_S1_BUILD_PROMPT.md`), and pasting it is the go for that session only.
**Decision:**
1. **Android first, in full (Decided).** The store app is taken to a store-ready standard and proved on Google Play before
   any iPhone work starts. In his words: *"focus on getting the webview app working as we need it to on the android
   devices, then that should make adding it to the ios app store as turn key as we can make it. I'd rather prove out a
   great app experience on the $25 lifetime android app store first than have an ok app in both stores and build it up
   from there, we don't have any active users at the moment anyways."* The shell stays the one WebView shell for both
   stores (Capacitor), ruled earlier the same day after the Android test ("yes, one shell for both"; plan §9, which is
   the record of that call because the log had no entry for it). Every WebView failure the Android test found is fixed
   in the shared shell so the iPhone inherits it. **The iPhone half is moved behind Android, not dropped:** its build
   prompt stays written.
2. **The app's code lives in its own private repository (Decided),** not inside the product repository. Recommended
   shape, to be confirmed when it is created: the first commit made locally in place, then a private remote under the
   owner's own account (name proposed: `flhq-app`). Signing keys, the alert service's key and settings file never enter
   any repository.
3. **Proposed, not decided: one small iPhone check** (an Apple developer account, US$99 a year) once the Android shell is
   solid and **before** any native front (Today, Schedule, Inbox) is built. Those screens exist to answer Apple's
   "repackaged website" rule (guideline 4.2); Android does not need them, and written as native Android code they would
   not carry across to the iPhone. Android cannot answer Apple's review, Apple Pay in Apple's window, alerts on an
   iPhone, or Stripe's guidance on paying inside an iPhone web view.
4. **Proposed, not decided: the order of the Android sessions:** (1) the app behaves like an app (opening screen,
   installed layout, no plans or prices on the doors a person enters by, Back, sign-in held, status bar); (2) alerts,
   after the dropped-sends fix (board project `dropped-sends`); (3) the pay page, files and the branded offline page.
5. **Proposed, not decided: the pay page opens in the phone's secure in-app browser** (a Chrome Custom Tab on Android),
   never in the app's own web view, so wallets, Link and the address bar work; the iPhone reuses the pattern. The return
   link uses our main address (a club's own address cannot be verified for the app).
**Rationale:** there are no active users, so nothing is lost by shipping to one store first; Android needs no Apple
account, no Mac and carries no review risk of Apple's kind; the Google Play account is a one-time US$25; and one shell
means the fixes carry across. The honest limit: the iPhone is **not** fully turnkey, because the four iPhone-only
unknowns above stay open until a real iPhone is tried, which is why item 3 is proposed. Evidence: plan §9, "A1 results,
Android".
**Consequences to carry:**
- **R1 "Game day" ships on Android first.** The plan's reason for keeping R1 small and first, "to get Apple's answer"
  (plan §8.2, §13 risk 1), now applies to the later iPhone submission.
- **Google's closed test is the long-lead item.** A new personal Play account must run a closed test with **12 testers
  for 14 days** before the first public Android release (plan §8.4). The owner opens the Play account early and decides
  who the 12 are.
- **The app is not fit for the closed test until the store-ready stage (A2) closes the admin and coach billing
  surfaces** inside it (Plan & billing pages, upgrade panels, lock lines, the free coach portal's Premium teasers).
  Session 1 closes only the doors a person enters by, and holds the rest in a named allowlist of the guard test.
**Affects:** roadmap and sequencing of board project `one-app`; the plan's §9 ladder and §13; `/release` (a store release
is a step, only when the shell changes). **No price, plan name, band, limit or SKU moves** and `lib/plan-config.ts` does
not change for it.
**Handoff:**
```
HANDOFF → /plan
- Done: plan §9 carries the ruling; session 1 build prompt written (not yet pasted). Write session 2 (alerts) and session
  3 (pay page, files, offline page) prompts only when the owner asks. The iPhone half's prompt waits.
HANDOFF → /billing (the plan's store-ready stage, A2)
- The in-app reading of every billing surface must close before the Google closed test starts. Held by the build check
  that session 1 adds.
HANDOFF → /legal (the plan's store-ready stage)
- Google's Data safety form and the privacy answers for the Android app first; Apple's labels later. No change to the
  seller-name ruling (own name, Ask 9).
HANDOFF → /marketing
- Nothing yet. No surface promises an app until the owner says so; store listing words are written at the store-ready
  stage, for Google Play first.
OWNER STEPS
- Open the Google Play developer account (US$25 once) and choose the 12 closed-test testers. Create the private
  repository for the app's code when the session asks.
```
**Supersedes:** narrows the 2026-12-11 "The store app goes ahead" entry on **sequencing only** (it did not say both stores
together, but the plan recommended it): see the in-place note there. It also narrows the 2026-07-11 G5 entry's triggers
only in the sense that "Android first, one listing" returns, for a different reason (no active users and one shared
shell, not a Trusted Web Activity); the 2026-12-11 entry had set G5's triggers aside.

### 2026-12-11 — The store app goes ahead: today's product in a native wrapper, one app for everyone, both stores, Canada only; nothing of ours is sold inside it (Decided; One app, asks 1, 2, 3, 9, 10, 11, 12)
**Status:** **Decided** (owner, 2026-12-11, on the twelve asks of `docs/projects/active/ONE_APP_PLAN.md` §10, each ruled
as recommended: *"I agree with the 12 recommendations."* Logged the same day on his "yes".) **Ask 9 was then ruled B the
same day** (item 4): the app starts under the owner's own name. **Not yet built, and no stage has a go:** a ruling is not
a go to build. **Sequencing narrowed 2026-12-12:** the stores go **Android first, in full**, with the iPhone half behind
it, not both together; see the 2026-12-12 entry above. Nothing else in this entry changes.
**Decision:**
1. **How it is built (ask 1).** FieldLogicHQ goes into the App Store and Google Play as **today's product inside a native
   wrapper**: one codebase, every screen still a web screen, the wrapper adding only what a browser cannot do (alerts that
   arrive on an iPhone, links that open the app, the store listing, later lock-screen pieces). **No native rewrite and no
   second product.** Three real app screens (Today, Schedule, Inbox) are budgeted as likely, because Apple can refuse a
   plain wrapper (plan §8.2).
2. **One app for everyone (ask 2):** families, fans, coaches, club staff and volunteers. What it shows follows the person.
   No separate staff app. (Reconfirms G1, 2026-07-11.)
3. **The first store release is "Game day" (ask 3):** followers and staff, which is finished today. Families arrive in the
   next release, and the listing makes no family promise before then.
4. **The seller's name (ask 9): the app starts under the owner's own name (option B).** He first agreed recommendation A
   (incorporate first so the listing reads FieldLogicHQ) and added that the business name is registered (a sole
   proprietorship; `LEGAL_INDEX.md` L13). Checked the same day: Apple enrols a sole proprietor as an individual, shows
   that person's legal name as the seller, and does not accept a registered business name. Put back to him as:
   incorporate before the first public iPhone release, or start under his own name. **Ruled 2026-12-11, in his words:
   "I am fine starting under my own name."** So incorporation gates no stage and no store release. The app is still named
   FieldLogicHQ; the seller line on the iPhone listing is his personal legal name until the business is incorporated,
   when Apple converts the account on request. The ask as put to him said that an individual account shows a personal
   legal name and that he had asked before that his name not be published. Whether to incorporate stays its own open
   question (`LEGAL_INDEX.md` L14), no longer tied to the app.
5. **Canadian storefronts only (ask 10)** until the US launch.
6. **Our own plans are bought on the web only (ask 11).** The app shows what a club or coach has and sells nothing: no
   prices, no upgrade buttons, no links to buy. Money a family pays a club stays on card inside the app.
7. **No text messages (ask 12).** Alerts and email only.
**Rationale:** the 2026-07-28 entry set a store app aside because "nothing in the brief is currently unreachable on the
web app". That stopped being true for families: the family notifier cannot promise an alert on a phone, an iPhone web app
can alert only after a manual add to the home screen, and parents look for a team app in the store. What 2026-07-28
protected (one codebase, no second release train for one person) is kept by the wrapper. Item 6 follows the stores' rule
that software subscriptions sold inside an app go through the store's own purchase system. Full argument, the market
read, the Apple risk and the store costs: plan §2, §5, §8.
**Affects:** roadmap (board project `one-app`: a container track and seven releases); `/release` (a store release becomes a
step, needed only when the wrapper changes); every lock line, upgrade button, price and billing page as seen inside the
store app (item 6). **No price, plan name, band, limit or SKU moves in this entry** and `lib/plan-config.ts` does not
change for it. The two gate changes ruled the same day are the entries below.
**Handoff:**
```
HANDOFF → /plan
- Done: ONE_APP_PLAN.md + ONE_APP_PM_BRIEF.md (committed 67f39d244). No stage starts until the owner says so.
HANDOFF → /legal (the plan's first stage)
- Store duties: privacy labels, Google's data safety form, age rating, French for Quebec, what may be kept on a signed-in
  phone. L14 (incorporation) now also decides the seller's name on the listing.
HANDOFF → /accounting (the plan's first stage)
- Store fees as expenses; the incorporation cutover. Selling a plan through a store (ask 11's option B) is not proposed
  and is read here before it ever is.
HANDOFF → /billing (the plan's store-ready stage)
- Inside the store app nothing sells our plans. Every lock line, upgrade button, price and billing page needs an in-app
  reading, held by a build check.
HANDOFF → /marketing
- No surface promises an app until the owner says so. "Install to your home screen" stays the message until then. Store
  listing and "get the app" words are written at the store-ready stage.
```
**Supersedes:** 2026-07-28 "Native mobile app: KILLED" (in full). 2026-07-11 G5 "Store-wrap on pre-agreed triggers;
Android first, one listing": the triggers and "Android first" (one listing, never per tournament or per organization,
STANDS). **Relates to:** 2026-07-11 G1 (reconfirmed); 2026-10-29 end state (how the app is built is now answered).

### 2026-12-11 — Families pay nothing and see no ads, said publicly; the family app rides every plan a team already runs under; a parent may sign in early by proving their sign-up email (Decided; One app, asks 4, 5, 8)
**Status:** **Decided** (owner, 2026-12-11, One app asks 4, 5 and 8 ruled as recommended; same ruling and words as the
store app entry above). **The family side is built and switched off; nothing here switches it on.**
**Decision:**
1. **A public promise (ask 4): "Free for families. No ads. Nothing to unlock."** It may be stated publicly, in
   `/marketing`'s words, once the family app is real ("Marketing claims only what ships", 2026-10-19). It binds
   packaging: no family ever pays FieldLogicHQ, sees an advertisement, or meets a locked feature. (Fees a family pays
   its club are the club's, not ours.)
2. **Plans (ask 5): the family app is included on every plan a team already runs under.** House league teams: **League
   Plus, Club and Club · Association.** Rep teams: **Club, Club · Association, and a standalone team on the Premium
   Coaches Portal.** A team on the Basic (free) Coaches Portal still gets none of it; that stays the reason for Premium.
   **No new SKU, price, band, key, and no per-family fee.**
3. **Early sign-in (ask 8).** A parent who downloads the app before their child has a team may sign in by proving the
   email on their sign-up, and see and pay that sign-up in the app. Nobody is made to create an account at sign-up; the
   emailed "Your sign-up" page stays the permanent door; the invitation at placement stays how families are connected.
**Rationale:** charging parents, and showing them ads while the club already pays, is the most resented thing in this
market (plan §5), and no per-family fee was already the standing fact. The 2026-10-29 direction names the house league
parent first, and house league families were being connected (family accounts Stage 4a) while the pricing record still
read "Premium Coaches Portal / Club". A parent who chose to download the app should not be turned away for lack of a team.
**Affects:** `PLAN_PRICING_FACTS.md` (the family layer line now names League Plus for house league teams; the promise
recorded). **`lib/plan-config.ts` and `lib/plan-features.ts` do not change, and no code check changes:** read 2026-12-11,
a rep team's family pages need the team's Premium entitlement or a club's own team (`isFamilyLayerEnabled`,
`lib/family-access.ts`), and a house league team's family pages check only that the club is not cancelled and the season
is live (`leagueSchedule`, `lib/family-team-schedule.ts`), so League Plus already passes. This ruling makes the record
match the product. Item 3 is new work (plan release 2). The org-bought "fan pass" stays Proposed and must not charge a family.
**Handoff:**
```
HANDOFF → /billing
- Nothing to change today. At the family switch-on (plan release 2): confirm the checks above still read this way and
  run the drift check.
HANDOFF → /marketing (when the owner says the family app may be spoken of)
- The promise in item 1, in brand voice, on the store listing and the family-facing pages. Until then the standing
  restraint holds: no surface promises a family sign-in or an app.
HANDOFF → /legal (plan release 2)
- Item 3: proving an email to reach a sign-up that names a child; the guardian consent wording (L5) before switch-on.
HANDOFF → /docs (plan release 2)
- The two coach help lines that call family access a Premium feature stay true for rep teams; house league help states
  no plan and needs a parent's pages.
```
**Supersedes:** 2026-08-01 "The family layer is PREMIUM-ONLY…", ruling 1, widened to house league teams on League Plus
(its other standing parts unchanged). **Amends:** 2026-10-31 "A family gets an account when their child is PLACED ON A
TEAM…" (adds the voluntary earlier door; nothing else). **Relates to:** 2026-07-11 G4 (no per-family fee, reconfirmed).

### 2026-12-11 — Messages returns with families, as the app's third release, on a /legal read in place of counsel sign-off (Decided; One app, ask 6)
**Status:** **Decided** (owner, 2026-12-11, One app ask 6 ruled as recommended; same ruling and words as the entry above).
**Not yet built. Chat stays paused until this release ships.**
**Decision:**
1. **Messaging returns, with families, as "Messages"**: the third release of the One app plan, after "Game day" and
   "My child's team". This is the "own new entry" that 2026-10-18 E3 required.
2. **In the shape ruled 2026-10-18 (E2 to E5), unchanged:** announcements with replies; a family's reply reaches the
   coaching staff only; no adult-to-player private messages; players are never members; at least two adult staff in a
   family room; the club sees the room and keeps the record; one inbox per person.
3. **A `/legal` review of the release replaces the counsel sign-off** E3 asked for, in line with 2026-11-04 "No lawyer is a
   launch gate".
4. **Plans: the same plans as the family app** (the entry above, "Families pay nothing and see no ads…"), which widens
   E3's "in the Club tier".
**Not ruled (raised with the owner 2026-12-11, no answer):** whether a coach or club may switch a team's conversation so
every parent sees every reply. It belongs to this release's drawing; until ruled, item 2 holds.
**Rationale:** the 2026-10-29 direction names messaging as what a family account is for, and it is what a family assumes
a team app does. The safeguards that made family chat too risky to ship on 2026-08-01 are the ruled shape here, and the
stores require report, block and a published contact for any app with messages between people (build items of the release).
**Affects:** roadmap (One app release 3). `PLAN_PRICING_FACTS.md`: chat stays paused on every plan and the keys
`tournament_chat` and `coach_peer_chat` stay as they are; **no gate value moves today.** The plans in item 4 become gate
values when the release is built.
**Handoff:**
```
HANDOFF → /plan (when the owner starts this release)
- Its own drawing first, from CHAT_EVALUATION.md and the paused chat's rooms; report, block and the club's record are
  first build items.
HANDOFF → /legal
- Reads the release before hand-off: messages among adults about children, the record a club keeps, CASL for what is
  sent, and the stores' rules for messages between people.
HANDOFF → /billing (at the build)
- Gate Messages for families on the family app's plans; reconcile PLAN_PRICING_FACTS.md and lib/plan-config.ts together.
HANDOFF → /marketing
- The 2026-10-18 rule stands until this ships: no surface lists chat or messages as an inclusion or implies it is coming.
```
**Supersedes:** 2026-08-01 "FAMILY CHAT IS CUT", ruling 1, to this extent only (an open family group chat is still
neither ruled nor built). **Amends:** 2026-10-18 "In-app chat PAUSES…" E3 (the counsel sign-off and the Club-tier limit).

### 2026-12-11 — A moved or cancelled game alerts every signed-in follower on any plan; scores, bracket alerts and day-of messages stay Tournament Plus (Decided; One app, ask 7)
**Status:** **Decided** (owner, 2026-12-11, One app ask 7 ruled as recommended; same ruling and words as the store app
entry above). **Not yet built:** today the product sends a follower nothing from an event on the free Tournament plan.
**Decision:**
1. **When a game a person follows changes its date, time or place, or is cancelled, they get the alert on their phone on
   every plan**, the free Tournament plan included.
2. **Everything else in follower alerts stays Tournament Plus:** live and final scores, bracket moments, and the
   organizer's day-of messages.
3. **Unchanged:** an alert needs a signed-in account and following needs none (2026-07-14); the organizer's bulk Rain
   delay tool stays Tournament Plus (2026-07-07); the alert carries no ask and the game weekend never sells (2026-07-27).
**Rationale:** a missed change of time is the thing a parent blames the app for, and in a store that becomes the review.
The 2026-07-27 line "knowing your game moved is free; the phone buzz is the paid part" held while the product was a web
page a coach opened; in an app people download in order to be told, an event that says nothing reads as the app failing.
Scores and brackets remain the organizer's reason to choose Tournament Plus.
**Affects:** gating of follower alerts. As built (read 2026-12-11): the schedule-change send to a team's followers exists
and passes through the same plan check as score alerts (`fan_score_alerts` at `tournament_plus`, `lib/plan-features.ts`;
`lib/fan-notify.ts`), so a free event sends nothing. The change is to that one send, not to the key: **`fan_score_alerts`
keeps its value and `lib/plan-config.ts` does not change.** `PLAN_PRICING_FACTS.md` carries the ruling as decided, not
built, from today. The follow screen's "alerts not offered by this event" line (G2) and the free Tournament card's
inclusions change with the build. No price, plan name, band or SKU.
**Handoff:**
```
HANDOFF → /billing (with the app's first release, or earlier if the owner asks; it does not need the store app)
- Let the schedule-change send reach signed-in followers on every plan; leave scores, bracket alerts and day-of messages
  on fan_score_alerts. True the Facts doc line to built and run the drift check in the same unit of work.
HANDOFF → /marketing (at the build)
- The free Tournament card and the follow screen's line say what a free event's followers are told. Never an upgrade
  prompt aimed at a follower or a coach.
HANDOFF → /docs (at the build)
- The follower-alerts help sections.
```
**Supersedes (for the moved-or-cancelled alert only):** 2026-07-27 "Knowing your game moved is FREE; the phone buzz is the
paid part" (part 1's push clause, part 2's gate); 2026-07-11 G2 and 2026-07-06 "Fan tournament-message push gates at
Tournament Plus" (their schedule-change half). Each otherwise stands.

### 2026-12-08 — The trophy case is part of the club website as sold: no new gate, and never an upgrade lever (Decided; Club website Stage 8, ask T18)
**Status:** **Decided** (owner, 2026-12-06, Stage 8's 20 asks all A; logged 2026-12-08 at walk §642 call 3, "Log it").
**Decision:**
1. **The trophy case is part of the club website** and rides the public site module (`module_public_site`): **League Plus, Club
   and Club · Association.** **No new feature key, price, band, limit or SKU.**
2. **Never an upgrade lever.** It is not a reason offered for moving from League Plus to Club.
3. **Tournament-only organizers get nothing new.**
**Rationale:** it is the club site's own content, like News (2026-12-01, N20) and the photo shelf (2026-11-27). The option
passed over was a Club-plan extra (ask T18's option B).
**Affects:** nothing to change. `lib/plan-config.ts` does not change: `module_public_site` already sits on `league`, `club` and
`club_large` (verified 2026-12-08).
**Where the record lives:** `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 "Stage 8 (Trophy case)"; drawing
`CLUB_WEBSITE_STAGE8_DRAWINGS.html`, ask T18.
**Handoff:**
```
HANDOFF → /marketing
- Nothing to claim while the trophy case is not on production. With its release: it is part of the club site on League Plus
  and both Club plans, never presented as a reason to move up.
HANDOFF → /billing, /plan
- Nothing.
```
**Supersedes:** nothing.

### 2026-12-07 — Broad functionality, minimal limits: the flexible option by default, doubtful calls to the owner (Decided; standing product rule)
**Status:** **Decided** (owner, 2026-12-07, standing: *"in general I want our app to apply broad functionality with minimal
limitations as different clubs and orgs operate differently, so we want to accommodate many use cases. when there is ever a
decision to be made, we typically want to lean towards the more flexible option unless we have a good reason to do so
otherwise. when in doubt, bring decisions like this to me and I will opine."*)
**Decision:**
1. **The product serves the range of how clubs and organizations run, not one club's way.** A real customer's answer (Milton,
   for example) is one data point, not the spec.
2. **When a product decision is open, the default is the more flexible option.** A restriction needs a stated reason. Reasons
   that already qualify: a commercial plan gate (the Plan & Pricing Facts), a legal or privacy rule (`/legal`), money and
   tax correctness (`/accounting`), and data integrity (a write the server must refuse).
3. **Where a club's strictness differs, it follows what the club enters rather than a fixed rule** (no permits entered = free;
   permits entered = checked). A choice that remains becomes a club setting with the flexible default.
4. **A doubtful flexible-vs-restrictive call goes to the owner as an ask**, with the flexible option recommended unless
   there is a stated reason. Never settled quietly in favour of the restriction.
**How it relates to the existing rules (no conflict, recorded so no session reads one as overriding the other):**
- **Plan gating is untouched.** A gate is a commercial limit on *which plan* has a feature, decided in this log and the Facts
  doc. This rule is about *what a feature lets a club do* once it has it. Nothing here opens a gate, and no gate is "too
  restrictive" under this rule.
- **"One way to do a thing" rules stand** (design log 2026-10-08 "one way to say where"; Scheduling ruling 11 "one way to
  build, not two"). Those keep the *interface* consistent (one form, one door). This rule widens *what clubs can do*. Several
  ways for clubs to work, one consistent way to do each, and no second screen for the same job.
- **Standing protections stay good reasons**: the end-state "everyone signs in, no no-login stopgaps" ruling, the coaches
  portal's one-page closed season, and the privacy decisions. Flexibility never reopens them by itself; that needs the owner.
**First application:** Scheduling end to end ruling 15 (rep home games), widened the same day: time a club gives a rep team
is field time (the coach decides practice or home game); a home game on a permitted field is checked against the team's
given time, warned or refused by one club setting; a club with no permits entered is unchanged. Plan
`docs/projects/archive/SCHEDULING_END_TO_END_PLAN.md` §5 Stage 8 "Rep home games" (committed `b98ebfa2e`).
**Affects:** how every drawing, plan and ask is framed (`/plan`, `/design`, `/ux`). No price, gate, band, limit or SKU.
`lib/plan-config.ts` does not change.
**Handoff:**
```
HANDOFF → /plan, /design, /ux (on their next drawing or plan, no sweep of past work)
- Test each new restriction against both ends: the club that allocates strictly through permits and the club that books
  freely with nothing entered. Put a remaining restrictive-vs-flexible call to the owner as an ask, flexible recommended.
DONE 2026-12-07 (owner: "yes, add it")
- A pointer to this entry in AGENCY_RULES.md "Workflow Requirements", so sessions that never open this log apply it.
HANDOFF → /marketing
- None now. "Fits how your club already runs" may be a positioning line later; it is not decided, and no copy changes.
HANDOFF → /billing
- None.
```
**Supersedes:** nothing. Past rulings that chose a restriction stand; they are reopened only when the owner asks.

### 2026-12-06 — The Big Board (a public scoreboard screen for the park) is off the roadmap, closed without a build (Decided; Club website Stage 7)
**Status:** **Decided** (owner, 2026-12-06: "honestly I can't see much value in this big board, you can close this part of the project"; "yes drop the scoreboard from the roadmap").
**Decision:**
1. **Club Website Stage 7, "The Big Board"** (a TV or tablet screen at the field showing the day's games) is closed without a build. It was walked and drawn the same day, then dropped.
2. **"A scoreboard for the park" leaves the roadmap.** The H2 2027 Club line is now "Sponsors on game day with a season report". The season report, the poster and the share kit are unchanged.
3. **No gate, key, price, band or limit moves**; the Big Board never had one. `lib/plan-config.ts` does not change.
**Rationale:** the walk showed most tournament games carry no running score (a score screen saves a result, which flips the game straight to Final), so the board would mostly be the schedule laid out by field; the owner judged that not worth a build. The 2026-12-03 sponsors entry (S15) is unaffected: it never depended on a screen.
**Affects:** roadmap (`PRODUCT_ROADMAP.md`, the Club product row and the H2 2027 line); the prospect-facing roadmap wording that still says "a scoreboard for the park" (see Handoff).
**Where the record lives:** plan `docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §6 Stage 7 and Progress; `docs/projects/IDEAS_BACKLOG.md` ("The Big Board", Passed 2026-12-06); the drawings `CLUB_WEBSITE_STAGE7_DRAWINGS.html` and the legal note `docs/agents/legal/CLUB_WEBSITE_STAGE7_BIG_BOARD_REVIEW.md` are history; board row for project club-website already reads "Sponsors on game day with a season report".
**Handoff:**
```
HANDOFF → /marketing
- Milton presentation prep (MILTON_PRESENTATION_PREP.html:495) and the deck slide (MILTON_PRESENTATION_DECK/slides/website.html:20 and :25): the right-column roadmap text still promises "a scoreboard for the park" / "a scoreboard for a screen at the park"; drop that clause before either is shown again.
- BOARD_READY_ROADMAP_BOARD_VERSION_DRAWINGS.html:310 is a historical drawing of the board's roadmap; leave unless the board version is re-issued.
HANDOFF → /billing, /plan
- Nothing.
```
**Supersedes:** nothing. (Idea "The Big Board" in the backlog is Passed, not Superseded.)

### 2026-12-03 — The sponsor report rides Sponsorships and the public site with no new key; counts are never a gate and never an upgrade lever (Decided; Club website Stage 5, asks S1–S18)
**Status:** **Decided** (owner, 2026-12-03, "Stage 5 asks: all as recommended": S1–S18, each option A). S15 was drawn with
"/strategy logs the entry as Proposed" while it waited for the owner; it is logged **Decided** now because the owner ruled it.
**Decision:**
1. **S15 · The sponsor counts and report ride `module_sponsorships` (League Plus, Club, Club · Association) and the public
   site plans.** No new feature key, price, band, limit or SKU. `lib/plan-config.ts` does not change.
2. **A count is never a gate.** No feature, limit or upsell turns on how many opens or clicks a sponsor has.
3. **"Never an upgrade lever" is held per feature**, not as one club-site line: counting and the report are the same on League
   Plus and both Club bands, and no copy presents them as a reason to move from League Plus to Club.
4. **A tournament-only organizer** (S16) is counted on their tournament's strip but gets no report; the report lives in the
   club's Sponsorships. The Public tournament pages project may show them a small total later.
**Rationale:** counting is what makes a sponsor's renewal provable, and a club's own sponsor data should not be locked behind a
higher plan than the sponsor list itself; a new key would price a feature before any club has used it. Plan of record:
`CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7; the drawing https://claude.ai/artifact/DdBrezb7KNaB8pvXMD1mK2.
**Affects:** the Sponsorships help and the Plans page copy only if either mentions sponsor numbers; the Facts doc needs no change
(no plan, price or gate moved).
**Handoff:**
```
HANDOFF → /marketing
- Word the Stage 5 customer words once (the privacy sentence, the Report tab, the footnote, "Counted" and "Not counted"); say
  nothing on the Plans page that sells counting as a League Plus to Club reason.
HANDOFF → /billing
- Nothing: no gate, key, price or limit. Confirm module_sponsorships stays the only gate the Report tab and counting read.
HANDOFF → /plan
- The four build sessions are written: CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md.
```
**Supersedes:** nothing.

### 2026-12-02 — The free Tournament plan's "Public news posts" line is renamed "Event announcements", so it is not read as club News (Decided; Club website Stage 4, walk §615 call 3)
**Status:** **Decided** (owner, 2026-12-02, walk §615 call 3, "Send 'Event announcements' to /strategy"). A name change only.
**Decision:**
1. **The inclusion the free Tournament plan lists as "Public news posts" is named "Event announcements".** It is the same
   thing as before: the tournament's own public news page on its event site. **Nothing is added or taken away, and no gate,
   key, price, band, limit or SKU moves.** `lib/plan-config.ts` and `lib/plan-features.ts` do not change.
2. **Club News (2026-12-01, N20) is a different inclusion** on League Plus and both Club bands. Once club News is public,
   "news posts" on the free card reads as if the Tournament plan carries it; this ends that.
3. **The combined line in the billing profile ("Public news posts and basic team email") takes the same word**, leaving the
   rest of the line as it is.
**Rationale:** the 2026-12-01 entry routed this name collision to `/marketing` "before News ships"; the owner has now chosen the
word, so `/marketing` executes rather than chooses. **Watch, not a block:** "announcements" also names the free plan's
email feature on the same card (the all-team announcement, capped 100 recipients a send; "Basic team/contact email"), so a
reader could take "Event announcements" for email. `/marketing` should check the card reads cleanly with both and, if it does
not, say so back to the owner; the choice of word stays the owner's.
**Affects:** the free Tournament card (`components/PricingSection.tsx:67`), the billing page's plan profile
(`lib/plan-billing-profile.ts:161`), the copy canon (`docs/agents/brand/PRICING_PAGE_COPY.md:778`), and the Facts doc's Club
News bullet and checklist (updated today). Archived plans, drawings and the old review hub that quote the old words are history,
not edited.
**Handoff:**
```
HANDOFF → /marketing
- Rename the free Tournament card's "Public news posts" to "Event announcements" in all three places above (the card's list, the
  billing profile's combined line, the copy canon), and note the change in the canon's amendment log. Read the card once with
  "Basic team/contact email" under it; flag back if the two "announcements"/email words blur.
HANDOFF → /billing
- Nothing: no gate, key, price or limit. Only confirm lib/plan-billing-profile.ts is a display list (it is read by the billing
  page, not by a gate) and run tests/unit/plan-pricing-facts-agreement.test.ts after the edit.
HANDOFF → /plan
- Nothing.
```
**Supersedes:** nothing. Settles the name collision left open by "2026-12-01 — Club News rides the public site's plans…".

### 2026-12-01 — Club News rides the public site's plans with no new key and no limit on posts; the positioning line is ratified in a narrowed form: "FieldLogicHQ doesn't put ads or its own news on your site" (Decided; Club website Stage 4, asks N20 and N21)
**Status:** **Decided** (owner, 2026-12-01, "Stage 4 asks: all as recommended": N20 and N21, each option A, within the 24 Stage 4
rulings N1–N24). N21 ratifies the **Proposed** positioning line in "2026-10-19 — Marketing claims only what ships…" point 3, in
the narrowed form below, and supersedes that Proposed line.
**Decision:**
1. **N20 · News rides the public site module** (`module_public_site`): **League Plus, Club and Club · Association.** **No new
   feature key, no price, band or SKU.** **No limit on posts.** **A post adds nothing to the 2,000-photo allowance** (S3, "2026-11-27
   — The club's photo shelf…"); a photo in a post counts against the shelf like any other photo. Consistent with S2 of that entry:
   League Plus gets "News photos with Stage 4", and a team page's team photo stays Club and Club · Association only.
2. **N21 · The positioning line is ratified in the narrowed form `/legal` gave:** "**FieldLogicHQ doesn't put ads or its own news
   on your site.**" `/marketing` words it; **it ships with News, not before** ("Marketing claims only what ships", 2026-10-19).
   Why narrowed: as first written ("No ads, no vendor news, ever, on your club's site") it collides with the club's own sponsor
   logos and the "Built on FieldLogicHQ" credit on its site, and "ever" is a promise the Terms do not make.
**Rationale:** News is the club site's own content like its pages and photos, so it rides the gate the site already has; a new
key or a post limit would price a feature before any club has used it, and a post limit adds a number to explain with no cost
behind it (storage is the photo allowance's job, and posts are text). The narrowed line keeps the one thing a club can verify
(we put nothing of ours on its site) and drops what its own sponsors and our credit would contradict. Source:
`CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 "Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01"; drawing
https://claude.ai/artifact/L2aPxJHZhooWHgRHTeccj2; `/legal` review `docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`.
**Affects:** gates (built with the Stage 4 build, not now: News checks the public site's entitlement; no key); positioning (the
ratified line, held until News ships); `PLAN_PRICING_FACTS.md` (an inclusion line, added the same day); help articles when News
ships. `lib/plan-config.ts` does **not** change: `module_public_site` already sits on `league`, `club` and `club_large`
(verified 2026-12-01).
**Handoff:**
```
HANDOFF → /marketing
- Nothing to claim now (nothing ships). WITH the News release: word the ratified line, "FieldLogicHQ doesn't put ads or its own
  news on your site", and say News is part of the club site on League Plus and both Club plans; never present it as a reason
  to move from League Plus to Club.
- BEFORE News ships, resolve the name collision: the free Tournament card's "Public news posts" (components/PricingSection.tsx:67,
  and docs/agents/brand/PRICING_PAGE_COPY.md ~778) is the tournament's own announcements, not club News; reword one so a
  buyer does not read the free card as carrying club News.
HANDOFF → /billing
- Nothing (no gate, key or price). In the Stage 4 build: News checks module_public_site; reconcile against
  PLAN_PRICING_FACTS.md before the gate is written.
HANDOFF → /plan
- The Stage 4 build prompt carries N20 and N21 as written here.
```
**Supersedes:** the **Proposed** positioning line in "2026-10-19 — Marketing claims only what ships…" point 3 (superseded by this
entry's N21, narrowed). Relates to 2026-11-27 (S2, S3).

### 2026-11-30 — A card payment that lands after the 30-minute held spot has gone is refunded in full automatically, and FieldLogicHQ returns its own application fee on that refund; the club carries only Stripe's cost (Decided; Board Ready Stage 5 Part 4 Session 1, ask 13)
**Status:** **Decided** (owner, 2026-11-30, "all as recommended": ask 13, within the Session 1 rulings; the pricing call ask 13
routed here).
**Decision:**
1. **When a family's card payment for a paid club event lands after its 30-minute held spot has already gone, FieldLogicHQ
   refunds the payment in full, automatically.** The family gets back the whole total, any card-fee line included.
2. **On that refund FieldLogicHQ returns its OWN application fee (our margin)**, because the failure is our hold's, not the
   club's or the family's. **The club still carries Stripe's own processing cost:** Stripe does not return its fee on a refund,
   and a direct-charge refund is debited from the club's Stripe account (Stripe's refund page, read 2026-11-30).
3. **This is the one case that differs from an ordinary club cancel or withdrawal refund**, where neither our fee nor Stripe's
   is returned (R1). A returned bank debit already returns our fee through its own path; that is unchanged.
4. **It depends on two things:** the per-payment fee record with its credit record for fees we return (ruling 12 below), and a
   sentence in the new Payments Terms version that names event tickets (`/legal`), saying that this one case is different from
   "neither part refunded on a club refund".
**Related, ruling 12 (same session, same date):** the per-payment fee record must exist **before the first club connects
payouts on production**, for every kind of online payment (house league, tournament teams, sponsorships, camps and the new
`event` kind). Built under Club Stage 12. Paid events never open before it, and until it exists the owner holds the first real
club's connection.
**Rationale:** the held spot is our mechanism, so its failure is ours to absorb as far as our own take goes; asking the club to
lose both our margin and Stripe's cost on a payment it did nothing to cause would be hard to defend, while asking us to also
cover Stripe's cost would turn a rare timing edge into a standing liability on money we do not hold. Keeping the club on
Stripe's cost only is the narrowest honest line. Cost to us is one application fee per late payment, a hypothesis to watch once
paid events run. Source: `docs/projects/active/BOARD_READY_PLAN.md` Stage 5, "Part 4 Session 1 drawn 2026-11-30", rulings 12 and
13; `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md` (asks 7 and 12);
`docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`.
**Affects:** payments terms (one sentence, `/legal`); the per-payment fee record and its credit record (build, ruling 12); the
late-payment refund path in the paid-events build (Session 5, not now). **No price, rate, band or gate changes:**
`PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` need no edit (our application fee stays "the processing fee less Stripe's
standard cost"; this only says when we give one back). No customer copy beyond the Terms sentence and the club-facing refund
wording the build carries.
**Handoff:**
```
HANDOFF → /legal
- The new Payments Terms version (names event tickets and camps): add the sentence that a card payment landing after its
  held spot has gone is refunded in full, that FieldLogicHQ returns its own fee on it, and that the club bears Stripe's cost;
  and that this differs from the club-cancel rule. Same version carries the club-as-seller sentence (ruling 11).
HANDOFF → /plan
- Session 5 build prompt carries the automatic full refund + our-fee return, reading the credit record from ruling 12.
- Ruling 12's fee record (with credit record, `event` kind) sequenced under Club Stage 12 before the first production payout
  connection; the owner holds that connection until then.
HANDOFF → /billing
- Nothing (no gate, key or price).
HANDOFF → /marketing
- Nothing to sell. Do not advertise "we refund late payments" as a feature; the Terms sentence and refund wording carry it.
```
**Supersedes:** nothing.

### 2026-11-27 — The club's photo shelf rides the public site's plans with no new key; a team page photo is Club-only; 2,000 photos per club on every plan; a full shelf refuses new photos and never removes one that shows (Decided; Club website Stage 3, asks S1–S4)
**Status:** **Decided** (owner, 2026-11-27, "Stage 3 asks: all as recommended": S1–S4, each option A, within the 25 Stage 3
rulings). Closes the open item routed here on 2026-11-24 (C9 = A, "a per-club storage allowance for the photo shelf, and its
plan gate").
**Decision:**
1. **S1 · The photo shelf rides the public site's plans:** League Plus, Club and Club · Association (`module_public_site`).
   **No new feature key, no price, band or SKU.** The family's photo question, the club's Photos tab, the pick, take-down and
   the "News and Photos" member setting all sit inside it.
2. **S2 · A rep team page's team photo is on Club and Club · Association only**, because only rep teams have a public page and
   rep teams are on the Club bands (`module_rep_teams`). League Plus gets the banner from the shelf now and News photos with
   Stage 4. **Not an upgrade lever:** it follows what an organization runs (the standing rule), and no copy sells it as a
   League Plus → Club reason.
3. **S3 · 2,000 photos per club, on every plan that carries the shelf**, counted in photos (what a club understands), not in
   storage size (ours to watch). One number, no per-plan ladder.
4. **S4 · When the shelf is full, new photos are refused with a plain line** (the coach's send and the club's upload), the club
   is told on its Photos tab, and **nothing showing on the site is ever removed to make room**. A lapsed plan keeps the
   12-month clear-out: photos stop showing with the rest of the public site, nothing new comes in, and unused photos still
   clear, so nothing is kept forever.
   **Amended 2026-11-30** (owner, the Stage 3F close, call 1 A): a photo placed on a page is kept while it stays on that
   page, even while it isn't showing, a lapsed plan included. The 12-month clear-out runs for photos not placed on a page.
**Rationale:** the shelf is the club site's own storage, like the banner it now feeds, so it rides the gate the site already
has; a separate add-on would price a privacy-heavy feature before any club has used it. A single count keeps the promise easy
to state and the cost bounded (photos are re-saved at one web size, no originals, no video; the 12-month clear-out keeps the
shelf turning over). Refusing rather than auto-deleting keeps a club's chosen photos safe and keeps the clear-out the only
thing that removes an unused one. Pre-revenue: 2,000 is a hypothesis to revisit with real usage, not a measured figure.
Source: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 "Stage 3 (photos) — 25 asks, RULED 2026-11-27" and Progress 2026-11-27
(Part 1's `/strategy` read); drawings `CLUB_WEBSITE_STAGE3_DRAWINGS.html` tab 12.
**Affects:** gates (built with the Stage 3 build, not now: the shelf checks the public site's entitlement, the team photo
place also checks rep teams, the 2,000 count is a server check); `PLAN_PRICING_FACTS.md` (an inclusion line and a change-log
item, added the same day); help articles (the allowance and the full-shelf behaviour). `lib/plan-config.ts` does **not**
change: both modules already sit on the right plans (verified 2026-11-27).
**Handoff:**
```
HANDOFF → /billing
- Nothing now. In the Stage 3 build: no new key; the shelf, the pick and the banner chooser check module_public_site; the
  team photo place also checks module_rep_teams; the 2,000 allowance is enforced on the server at send and upload.
  Reconcile against PLAN_PRICING_FACTS.md before the gate is written.
HANDOFF → /marketing
- Nothing to sell now (nothing ships; claim only what ships). When Stage 3 ships: photos are part of the club site on League
  Plus and both Club plans; never present the team photo as a reason to move from League Plus to Club.
HANDOFF → /plan
- The Stage 3 build prompt carries S1–S4 as written here.
```
**Supersedes:** nothing. **Closes:** the "Open item routed here, NOT decided (same rulings, C9 = A)" note under 2026-11-24.

### 2026-11-25 — "Close a place" is on League Plus, Club and Club · Association through the Venue library's places gate, replaces the house league Rainout everywhere, and is no upgrade lever (Decided; Club website Stage 2, ask K14)
**Status:** **Decided** (owner, 2026-11-25, "Agree with all recommendations": K14, option A, within the K1–K17 rulings, all A).
**Decision:**
1. **Close a place is on League Plus, Club and Club · Association**, through the existing places gate, the Venue library's gate (`hasOrgVenueLibrary`). **No new feature key, no price change.**
2. **It replaces the house league Rainout everywhere.** The Rainout's old gate was `bulk_reschedule` (Tournament Plus on paper). Tournament Plus has no house league, so that gate already meant League Plus and up: **nobody loses anything.**
3. **The rep mark and the rep coach email appear only where rep teams exist**, which is the Club bands.
4. **Not an upgrade lever** between League Plus and Club (2026-10-08, 2026-10-11, 2026-11-02).
**Rationale:** the places gate is the one gate every place-shaped feature already rides (venues, permits, the club calendar). Source: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 (K1–K17) and `CLUB_WEBSITE_STAGE2_BUILD_PROMPT.md` ("K14 is a gate change").
**Affects:** gates (the house league Rainout's server check moves from `bulk_reschedule` to the places gate when Close a place replaces it); `PLAN_PRICING_FACTS.md` (the 2026-11-02 house league game day line, trued the same day). The tournament's own Rain delay keeps `bulk_reschedule` (Tournament Plus), unchanged. `lib/plan-config.ts` and `lib/plan-features.ts` need no edit for the plan set (no key, no price).
**Handoff:**
```
HANDOFF → /billing
- Stage 2B: Close a place's server routes check `hasOrgVenueLibrary`; the Rainout's `bulk_reschedule` check goes away with the Rainout. No new key.
HANDOFF → /marketing
- Nothing to sell: never present Close a place as a League Plus → Club reason. Lock lines, if any, name "League Plus and Club" like every other gate line.
```
**Supersedes:** the Rainout-gate part of "House League 9e (standings, coach scores, rainout) carries no gate of its own" (2026-11-02), point 3 only (the Rainout reusing `bulk_reschedule`). Its standings and coach-score rulings, and its "never an upgrade lever" rule, stand.

### 2026-11-25 — Both public demos are RETIRED: no more no-login "See it live" sandboxes; proof before buying is the screenshots and walkthroughs, and a prospect sees the product with us (Decided)
**Status:** **Decided** (owner, 2026-11-25: asked "can we just get rid of them?", was shown the trade-off and the one partial
option worth arguing for (keep the coach demo alone as Club's shop window), and ruled *"Remove both, run /strategy to log it"*).
**Decision:**
1. **Both public demo sandboxes are retired**: the tournament demo (Riverdale Minor Ball Association) and the coach demo (the
   Riverdale Ridge team). Nothing is kept as a partial demo: no coach-only demo and no club demo. The club demo that the
   2026-11-18 entry left unscheduled is also not coming.
2. **Every public door to them is removed**, not left to redirect: the "See it live" buttons on the home page, the persona pages
   and the pricing cards, the footer's "Live demos" link, the `/demos` page, and every line that promises a running demo (the
   prospect pitch page's "The demo is running right now", and the walkthroughs' closing text and search description). A door that
   quietly lands somewhere else is the same bug as a dead link.
3. **Proof before buying is now** the product screenshots already on the marketing pages and the walkthrough pages (self-serve),
   plus the accompanied path: the pitch deck, a prospect's own club preview (Track P, 2026-11-24) and a prospect demo world built
   for a meeting (Milton). **The self-serve plans stay self-serve.** Club, Club · Association and League Plus are still bought
   at checkout with no invitation step (2026-11-18 ruling 1 is unchanged). Only the "walk it first, alone" step is gone.
4. **The removal is one unit**: the doors first (hidden in a way that can be undone), then the words, then the demo machinery
   itself (its code, seeds, checks, nightly jobs, the two shared demo accounts and the demo data). The demo check in the release
   runbook and the `/demos` command retire with it.
**Rationale:**
- **The premise of the open door is gone.** The 2026-08-02 ruling rested on Tournament Plus being free until 2027-01-01 (its
  ruling 2), and its ruling 5 required the question to be "re-asked, not assumed" when that ended. The Founding Season was
  removed on 2026-11-19. This is that re-ask, and the answer is no.
- **The cost is real and recurring.** About a dozen sign-in and session defects since August came from one shared account
  being signed into by every visitor: the session leaking onto the marketing bar, the sign-in screen, `/discover`, the account
  menu and the phone sheets; a sign-out that ejected every visitor; two-step setup that would sign everyone out; an anonymous
  session reaching billing; and on 2026-11-22, production signing pricing-page visitors into the coach demo just by scrolling,
  which took two hotfixes (the repo's first cherry-pick hotfix). Before the September decoupling, about 9% of all commits were
  demo upkeep. Since then, no full `/demos` curation pass has run, so the demos were already drifting behind the product.
- **There is no evidence they sell.** No usage was measured, by design (2026-08-02: "we will never know who used the demo
  unless they convert"). No coach or club has signed up since the doors opened on 2026-08-10. The one real prospect meeting
  (Milton, 2026-11-24) used a world built for that club, not the demos.
**Trade-off accepted, said plainly:** the product no longer has a "try it yourself before anyone talks to you" path. A
stranger sees screenshots and walkthroughs; seeing the live product means a conversation with us. **Pre-revenue realism:**
this is a judgement without data either way. If the open launch shows visitors stalling at "I want to see it first", the
answer is a new decision here, not a quiet revival of the sandboxes. A second cost: the marketing and help screenshots were
taken inside the demos and **cannot be retaken once they are gone**, so the next re-shoot needs another source (a dev fixture
or a prospect world).
**Not a replacement, said plainly:** a prospect preview is made by the owner, for a meeting, and shows only a club's public
website. It does not do the demos' job and needs no change because of this ruling.
**Affects:** GTM (the funnel's only no-contact proof path is withdrawn); positioning (the "it is running right now" claim,
2026-08-02 ruling 3, is no longer made); every public page with a demo door; the prospect pitch page; the walkthroughs; the
release runbook and its morning-after demo check; the `/demos` agent; CLAUDE.md's demo-sandbox section; the board. **No price,
plan name, capacity band, SKU, trial, inclusion or gate moves.** Drift check: `lib/plan-config.ts` and `lib/plan-features.ts`
are untouched (the demo orgs were comped, never a plan). In `PLAN_PRICING_FACTS.md`, the "Demo" step of the new-plan checklist
is retired in this entry; its line listing "the coach demo" among the coach marketing doors goes when that door does.
`BRAND_STRATEGY.md`, `memory/project_pricing_strategy.md` and `memory/project_free_tier_strategy.md` say nothing about the demos.
**Handoff:**
HANDOFF → `/marketing`: re-word every surface that promises a live demo, so that no line points at a demo or claims one is
running. On the home page persona cards, the three persona pages (organizers, coaches, clubs, including the `/for-clubs`
"Both halves are live today" block), the pricing cards' "Not ready? See … first" lines and the footer, the job is to cut the
door and decide whether a screenshot or walkthrough link takes its place or nothing does. The prospect pitch page's "a live
demo behind every one of them" and "The demo is running right now" need re-wording for a deck that is now shown with us in the
room, and so do the walkthroughs' "The demo is running right now…" ending and their "Walk the live demo yourself" search
description. Constraint: never imply a free trial of the live product exists without signing up. **Then `/docs`:** the help
articles that name "a demo club" as a reason a button is absent.
HANDOFF → `/plan`: the removal project, as one plan and PM brief. Its order:
- **(1) Doors off**, in a way that can be undone. The doors' switch is one setting, but the `/demos` page and the pitch-page
  words ignore it, so this step needs a small change.
- **(2) The words**, from `/marketing` above.
- **(3) The machinery**: the demo code paths in sign-in, the request layer and the write guards (the source of the session
  defects); the seeds and checkers; the build's re-seed step; the two nightly jobs (they need a new migration to unschedule
  them); the two shared demo accounts; the demo data on dev and production; the tour anchors; the demo unit tests.
- **(4) The records**: the release runbook's demo check, the `/demos` command, CLAUDE.md's demo-sandbox section, and the board.
- Watch for: the platform-admin delete refuses demo clubs on purpose; the production demo check goes red the moment the data is
  gone, so retire it first; one UAT test uses a tour anchor as its selector; the screenshot and help-shot capture tools point at
  demo pages; and the reserved slugs should stay reserved.
HANDOFF → `/billing`: none. The demo orgs' Tournament Plus comp (2026-08-02 D2) ends with their data; no plan, key or gate is
involved.
HANDOFF → `/demos`: no further passes. The command is retired by the removal plan (step 4). Its pass log stays as history.
HANDOFF → owner: the board's "After the Canadian launch" goal still says it holds "marketing, the demo, and product work the
launch does not need" (from 2026-11-17). "The demo" in that line no longer exists; reword it when convenient.
**Supersedes:**
- **2026-08-02 — The product demo is UNGATED at the door** (all five rulings and D1–D4).
- **2026-08-10 — THE DOORS ARE OPEN** (both demos public on production, and the door placements).
- **2026-08-11 — `/demos` ships as a single shareable demo address.**
- **2026-08-28 — The demo tour becomes DOORS, not narration**, the part where "the demo carries it for a stranger". The deck
  keeps its role for accompanied prospects.
- **2026-11-18 — The Club release is an OPEN launch**, ruling 2 only ("the shop window for Club at launch is the coach demo").
  Ruling 1, the open self-serve launch, stands.
- The 2026-08-07 Proposed entry was already superseded by 2026-08-10.
**Relates to:** 2026-11-24 Track P (the prospect's own club preview; unchanged); the 2026-09-13 demo decoupling (its five
measures retire with the machinery); 2026-11-19 Founding Season removal (which removed ruling 2's premise).

### 2026-11-25 — A tournament's "Who can enter" (Anyone · Not listed · By invitation) adds NO plan gate; it rides the keys that exist (Decided)
**Status:** **Decided** (owner, 2026-11-25, Board Ready Stage 5 round 3 paste-back, ruling **48A**: "Handed to the
tournament side as one item; /strategy confirms it changes no plan gate"; placed the same day as a stage of the
`tournament-settings` project at the owner's word). This entry is that confirmation.
**Decision:** A new per-tournament "Who can enter" choice (Anyone · Not listed · By invitation) is **not** a packaging
change. No new gate key, no price, plan name, inclusion list or capacity moves. Each answer is built from what a plan
already has:
- **Who may register themselves is still `open_registration` (Tournament Plus and up).** The new choice never grants it.
  On a plan without it (the free Tournament plan, a Premium coach's event), every answer stays the invite-only event: the
  host adds every team and the coach claims it. There the choice only decides whether the event is listed.
- **"By invitation"** is the shipped Add team window and "Claim your team" email, on every plan today. On a plan with
  open registration, choosing it turns public registration off for that one event. Choosing to sell less is not a paid
  feature.
- **"Not listed"** extends the directory opt-out that is already on every plan (2026-07-22, "Tournaments are DISCOVERABLE
  BY DEFAULT (opt-out)": "Available on all plans (no tier gate)") to the club site and search. On Tournament Plus, a
  shared link that anyone can register through is still `open_registration`. The Powered-by badge stays on an unlisted
  event's public pages, so the free plan's acquisition surface keeps the reach it has from every link that is passed on.
**Rationale:** The value a plan sells is who can register and what the event runs (payments, the waitlist, volunteers),
not whether the event is advertised. Hiding an event was never gated. Gating it now would charge for privacy and break the
2026-07-22 ruling. Keying "who registers" to the existing `open_registration` key means the drawing needs no new rule and
the free plan's invite-only event (2026-10-12) is unchanged.
**Affects:** The tournament settings drawing and build (`TOURNAMENT_PLAN_MISSING_SETTINGS_PLAN.md`, its Stage for "Who
can enter"); the directory and club-site listing for tournaments. **No price, plan-name, tier, inclusion or gate change;
`PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` unchanged.**
**Handoff:**
HANDOFF → `/billing` — none (no key added or moved). The build reads `open_registration` exactly as
`lib/invite-only-event.ts` does today.
HANDOFF → `/marketing` — none now. If a card or page ever names "invite-only" as a free-plan limit, it stays true: on free,
the host still adds every team.
HANDOFF → `/plan` — the "Who can enter" stage of `tournament-settings` is drawn in its own session, with this mapping as a
binding input. `/legal`'s rule from the Board Ready drawing holds: only one link per team may say "By invitation".
**Supersedes:** nothing. Consistent with 2026-07-22 (directory opt-out on every plan) and 2026-10-12 (the free plan is
the invite-only event).

### 2026-11-24 — A prospect's own club website (Track P) starts now, in parallel with the website stages, and is made on production as a marked preview (Decided)
**Status:** **Decided** (owner, 2026-11-24, Club Website Enhancements Stage 0 paste-back: **C3a: A**, **C3b: A**; logged on his
"yes run /strategy" the same day). Ruling recorded in `docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7 (commit
`9584bc034`). **Corrected the same day (owner: "club has already launched"):** Club went on sale on production on
2026-11-23 (release job 293), so the "after the launch" sequencing this was first logged as reversing was already met.
C3a's real effect is the order inside the Club Website project, not a change to the launch rule.
**Decision:**
1. **C3a, Track P moves up.** "Track P runs alongside the stages, starting now." Track P is the plan's idea 1: before a first
   sales meeting, FieldLogicHQ builds the prospect club's own website on the product, so the prospect's first minute is their
   own club, not a fictional one. It does not wait for the website stages (it shows whatever the site is when it is made).
2. **C3b, where a prospect's club lives: production.** It is made on production, **unlisted**, marked as a preview by us
   (Stage 0 `/legal`: a visible "Prepared by FieldLogicHQ for {club}. Not their site yet.", noindex, only the club's own
   published logo, fictional sponsors). It is **removed 30 days after the meeting unless it is claimed in place**: the club
   signs up into the club we built, with no copying from dev.
**Not ruled, said plainly:** what a claim costs (the plan, the trial, the checkout) and whether a claimed preview counts as a sale in any report are open.
**Rationale:** the plan's reason, which the owner accepted: Track P is the only item in the project that changes a prospect's
first minute, and the Milton Bats meeting showed what a club's own site is worth in the room. Production because claiming needs
the prospect's club and the real sign-up in the same database. The seed's four guards (dev host only and the rest,
`scripts/seed-prospect-demo.mjs`) mean a dev-built world can never be claimed. **Pre-revenue realism:** a preview made
before a meeting is effort spent per prospect with no payment. The 30-day removal caps how many unclaimed previews production
carries, and how many it shows in a count.
**Affects:** roadmap sequencing inside Club Website (Track P no longer waits behind Stages 1–9);
production's counts and reports (a preview club is a real organization row on production with no customer behind it); the
sales motion (`MILTON_*` prep and any later first meeting); the shared demos (Track P is not the Riverdale sandboxes, which
are unchanged); the claim path (a real sign-up that accepts the Terms on a club we built).
**Handoff:**
HANDOFF → `/plan`
- Track P's own drawing session, as the plan's §6 says (Stage 0 drew its frame on tab 12). It must settle: how a preview is
  made on production without the seed's dev-only guards being weakened; the marking; the 30-day removal, done by itself;
  the claim in place (who signs up, what they accept, what we built that they keep or discard); and **every production count
  or report that must leave a preview out** (platform admin metrics, the owner's Bookkeeping, the board, the health check,
  any "clubs on the plan" figure). A preview that a report counts as a customer is a defect.
HANDOFF → `/legal`
- The claim: Terms acceptance on a club someone else built, who is accountable for what was published before the claim, and
  the removal record. The preview's marking is already reviewed (Stage 0); re-read it against the build.
HANDOFF → `/billing`
- No gate moves. At the drawing: what a preview runs on (no subscription; a preview state, not a free plan) and what the claim
  starts (the normal checkout and trial for the plan the club picks). Reconcile against `PLAN_PRICING_FACTS.md` before anything
  is written.
HANDOFF → `/marketing`
- The words of the preview's marking and of the claim offer, and the sales-meeting story ("here is your club, already built").
  Both wait for the drawing. No pricing-page or public-page change now.
HANDOFF → `/demos`
- None now. The shared sandboxes stay as they are; if Track P reuses their seed content, the drawing says so.
**Open item routed here, NOT decided (same rulings, C9 = A):** a per-club storage allowance for the photo shelf, and its plan
gate. The owner ruled the shape (no video is stored, only a link; a photo nobody used is removed 12 months after it was sent)
and sent the allowance and the gate to `/strategy`. To be decided before the Club Website Stage 3 (photo shelf) build prompt,
against `PLAN_PRICING_FACTS.md`; the club site rides the public-site module today (League Plus and Club).
**⟶ Decided 2026-11-27** (S1–S4, see the entry of that date at the top: the public site's plans, no new key; team photo
Club-only; 2,000 photos per club; full refuses, never removes what shows).
**Supersedes:** nothing. (First logged as superseding part of 2026-11-17; withdrawn the same day, because Club was already on
sale, so "the demo after the launch" was satisfied, not reversed.) **Relates to:** 2026-11-17 Canada first; 2026-11-18 "no club
demo for launch" (the shared club sandbox it meant is a separate curation project, still unscheduled).

### 2026-11-24 — The window to take your data when a club leaves is 90 days, one number for a lapsed plan and a closed account (Decided)
**Status:** **Decided** (owner, 2026-11-24, in the Milton Bats deck review: *"lets go with 90"*, with `/legal` and `/strategy` asked to opine).
**Decision:** A club that closes its account has **90 days** to take everything with it, unless it asks us to delete sooner; then it
is deleted. The same 90 days the published Terms (§9) and Data Terms (§11) already keep a club's information after a plan ends. The
deck card and the public roadmap drawing now read "90 days to take everything with you". A Premium Coaches Portal keeps its 365
days (Terms §9); this decision is about a club.
**Rationale:** One number a board can compare across the deck and the Terms without finding a contradiction, and the same number
for both ways a club can leave. `/legal` (2026-11-24 note in `MILTON_PRESENTATION_SECURITY_BRIEF_REVIEW.md`): consistent with the
published documents; still a Q1 2027 commitment, not a present fact (no closure step and no automatic deletion exist today).
Commercially 90 costs thirty more days of storing a leaving club's data, which is negligible, and it gives a club that closes at
season's end time to settle money and pull records before deleting. The cost of the shorter 60 was a second retention number to
explain. The one privacy argument for the shorter window is covered by "unless you ask us to delete it sooner".
**Affects:** Q1 2027 closure and export build; the Terms and Data Terms version that carries the commitment; the public roadmap
drawing; the Milton prep page; the Milton deck (done).
**Handoff:**
HANDOFF → /plan
- Q1 2027 closure build: a closure step, the 90-day window, automatic deletion at its end (Terms §9 says "may delete"; the commitment
  says "is deleted"), the owner's download kept working during the window (Terms §9 says download "before your plan ends"), and a
  written request pending at day 90 holding the deletion until the 30-day copy is delivered.
HANDOFF → /legal
- The Q1 Terms version: the exceptions (our own tax records, the record of what the owners agreed to, the record of the deletion,
  backups gone within 7 days) beside the 90 days, and the changed "download before your plan ends" sentence.
HANDOFF → /marketing
- Milton prep page: rows that still say 60 days (the Security tab's owner-call row and the commitments table).
**Open owner calls (not ruled; recommendations only):**
1. Does the Q1 "take all of it" download include uploaded documents? Recommended **yes**: uploaded files have no backup, so a
   deleted file cannot be restored, and "all of it" is not true otherwise. If no, the words "with its uploaded documents" come off
   the card and the drawing first.
2. Milton early-access terms, if any are offered. Recommended: no term longer than a plan's own billing period, no minimum
   commitment, and any price or term offered logged here as its own decision before it is put in writing. "No long contracts" is
   true today of every plan on sale; it stops being true the day a multi-year commitment or a commitment-for-discount is offered.
   No pricing or packaging guard is needed beyond that.
**Supersedes:** the 2026-11-16 ruling (owner: *"I agree with 60 days"*, recorded in `PRODUCT_ROADMAP.md`, "Export window on closure:
60 days"). The 60 was never a separate entry in this log.

### 2026-11-23 — Online payments switch on with "Families and teams pay it" as the default; the surcharge question is an accepted risk, not a reason to flip it (Decided)
**Status:** **Decided** (owner, 2026-11-23 evening, Stripe Connect live-setup session: *"for who pays the processing fee go
with your recommendation"*, the recommendation being that the families-pay default stays; reconfirmed 2026-11-24 when the
owner asked for it to be logged). Reaffirms "2026-10-25 — Who pays the processing fee is the club's choice" for the live
switch-on; supersedes nothing.
**Decision:** On production, a club taking online payments (families' registrations, teams' entry fees) starts on
**"Families and teams pay it"** (Tournament Plus: "Teams pay it"): our processing fee is added to what the payer owes and
shown before paying. The club can pick **"The club pays it"** in "Before you set up payouts" or change it later; a change
applies to payments started from then on. The sponsorship card fee keeps its own separate default ("The club pays it",
2026-11-22). No price, rate, plan, gate or code change: the product already ships this default.
**What was declined:** the legal topic `docs/agents/legal/CARD_SURCHARGE_PAYER_FEE.md` (legal index, the passed-on fee vs
the surcharge rules) recommended asking Stripe in writing whether a passed-on fee is a credit-card surcharge and making
"The club pays it" the default meanwhile. The owner kept payer-pays and has not asked Stripe.
**Accepted risk, not resolved:** our card rate is above the 2.4% Canadian surcharge cap, and the fee is higher for a card
than for a bank debit. If the fee counts as a surcharge, the cap, notice and disclosure rules apply and Québec bans it.
Under the published Payments Terms that exposure is the club's as merchant of record, per the earlier rulings (2026-10-25,
2026-11-22). A Québec club cannot connect today (a Québec billing address is refused). Re-open on: a card network, Stripe or
a regulator raising it; a club asking; the first Québec club.
**Rationale:** a default the club can switch in one choice keeps the club whole by default, which is the 2026-10-25 reason,
and the surcharge question is unsettled law the club carries, not a defect in the product. Flipping the default before the
first club would trade a speculative exposure for a certain cut in every club's takings.
**Affects:** nothing to build or rewrite. The board's open fee question is closed by this entry; the legal topic's
recommendation is answered (declined).
**Handoff:**
```
HANDOFF → /legal
- CARD_SURCHARGE_PAYER_FEE.md + its LEGAL_INDEX row: note the owner kept payer-pays (this entry), the Stripe written ask is
  not being made, and the re-open triggers above. No document change.
HANDOFF → the board (OWNER_BRIEF_PROJECTS.json): close the fee-default question on the online-payments line, in the same
  commit as other work on that line (another session holds uncommitted edits there).
```

### 2026-11-23 — The billing webhook's written event list is 20, not 17 (Decided; Stripe checklist call R2)
**Status:** **Decided** (owner, 2026-11-23, Stripe checklist call R2, answered "Yes": "update the list to 20 events, drop the stale notes and the logo warning, stop accepting the prefix, and route the 17-to-20 correction to the strategy agent"). This entry records only the 17-to-20 correction; the other parts of R2 are code and ops items (see Handoff).
**Decision:** The target for the **billing webhook endpoint** (`www.fieldlogichq.ca/api/billing/webhook`) is **20 events**: the 17 the 2026-11-06 entry listed (the original seven; the four dispute and refund events; `payment_method.attached` and `.detached`; `invoice.paid`, `.voided`, `.marked_uncollectible`, `.finalized`) **plus the three credit-note events, `credit_note.created`, `.updated` and `.voided`**. The three were left out of the written list although the code already acts on them (GST/HST Stage 3, the tax record on a credit note); the "Drift found" note in `STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md` flagged it on 2026-11-17 and the owner added them to both endpoints on 2026-11-07 per the setup guide.
**Live state, as the owner's checklist recorded it (not re-read by this session):** the checklist's C2 to C5 added the four dispute and refund events, the two card-on-file events, the four invoice events and the three credit-note events to the live endpoint, and C10 (Claude reads the live paste against the target) is ticked. 7 + 4 + 2 + 4 + 3 = 20. The live audit output itself was not in front of this session.
**One reason in the 2026-11-06 entry is stale, the count is not:** it says the four `invoice.*` events "carry a club's own Stripe-fees invoice". That invoice was retired 2026-11-18 (Stripe-owned pricing Stage 4). The four events stay because they feed the tax record and the purchase email (the audit script's own comment already says so). The list is still 20.
**History:** the 2026-11-06 entries ("the 17 events the audit lists", "Webhook event list CORRECTED to 17") are left as written; this entry supersedes the count only.
**Rationale:** a target that omits events the code acts on makes the audit pass an endpoint that would silently drop credit-note tax records; one number, 20, must match the audit, the setup guide and the live endpoint.
**Affects:** the audit script's expected list; the Stripe setup guide; the test-to-live reconciliation prompt; the Stage 0 prompt's note. **No price, plan name, band, gate or limit moves.**
**Handoff:**
```
HANDOFF → /plan (or the session the owner names; the audit script and the Stripe checklist are the owner's call, not strategy's)
- scripts/audit-stripe-billing.mjs: EXPECTED_WEBHOOK_EVENTS to the 20 (add the three credit_note events); R2's other parts are
  there too: drop the stale notes and the logo warning, stop accepting the "FieldLogicHQ - " product-name prefix. The audit is
  report-only and runs against live Stripe: check whether it is on the watched-automation list before editing.
- Say "20 events" in: docs/agents/ops/stripe-setup-guide.md (~L288 says 17), docs/projects/active/STRIPE_TEST_LIVE_RECONCILIATION_SESSION_PROMPT.md (~L20),
  PLANS_PRICING_STAGE0_BUILD_PROMPT.md (~L733) and STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md (~L83), which already note the omission.
HANDOFF → /billing, /marketing, /accounting: nothing.
```
**Supersedes:** the count "17" in 2026-11-06 "Stripe set-up order" (its webhook target line and its "CORRECTED to 17" result); nothing else in that entry.

---

### 2026-11-22 — Sponsors on a TOURNAMENT follow the Tournament Plus branding gate (Decided; Board Ready Stage 6 ask 2)
**Status:** **Decided** (owner, 2026-11-22: Stage 6 drawing round 1, ask 2 = A, as recommended, in the all-15 paste-back).
**Not built.** Closes the "owed tournament sponsor-display gate" left open in 2026-10-27 (one sponsor list per org) and
2026-11-10 "Board Ready: no new price, band or key" (`BOARD_READY_PLAN.md` §9).
**Decision:**
1. **Tournament Plus and up show sponsors on a tournament** (Tournament Plus, League Plus, both Club bands).
2. **Below it, Sponsors is shown locked** in the event editor, naming Tournament Plus (a lock line, not hidden), the same
   treatment as advanced branding's other lock lines on free.
3. **Tournament-only organizers get display only** (the 2026-11-10 ruling stands): on Tournament Plus a sponsor is typed onto
   the tournament; deals, packages, invoices and the sponsor link are the club's Sponsorships place, League Plus and both Club
   bands (2026-11-10, unchanged). On those plans a tournament is one kind of a sponsor's place (Stage 6 ask 1).
4. **No new key:** the gate is the existing `advanced_tournament_branding` (`FEATURE_MIN_PLAN` = `tournament_plus`). A
   free event that can't show its host's logo doesn't show a sponsor's.
**Consequence of reusing the key (follows from it, not separately ruled):** the Premium Coaches Portal (`team`, rank 0) holds
no grant of that key, so a Premium coach's own event shows Sponsors locked like a free event. Granting it would be a new
decision.
**Rationale:** one plan line for "your brand and your partners' brands on a tournament" is simpler to sell and to explain than
two; it reuses a gate that already exists; and the free tier's floor (the event works, the look is ours) stays intact.
**Affects:** the tournament sponsors drawing (public tournament pages, unblocked by this ruling) and its build; the event
editor's lock line; `PLAN_PRICING_FACTS.md` Board Ready line (its "owed" clause closes). **No price, plan name, band, key or
`lib/plan-config.ts` change.**
**Handoff:**
```
HANDOFF → /plan
- PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md (sponsors) + the tournament sponsors drawing prompt: gate = advanced_tournament_branding;
  locked lock line on free; Tournament Plus = typed display only; League Plus and up = the tournament place from Stage 6.
HANDOFF → /billing (at build time)
- Gate the tournament sponsor display and its editor card on advanced_tournament_branding (server and screen); the lock line's
  plan name comes from the plan copy helper, never a hard-coded name.
HANDOFF → /marketing (at build time)
- The lock line's words, and whether Tournament Plus's plan card mentions sponsors on the tournament page.
```
**Relates to:** 2026-11-03 "Tournament branding is a logo, colours and type"; 2026-11-10 Board Ready gates; 2026-11-22 card
fee (ask 3). Stage 6 ask 12's per-member Sponsorships access (owner note) is a product access rule, not a plan gate, so it is
recorded in `BOARD_READY_PLAN.md` §5 Stage 6, not here.
**Supersedes:** nothing.

---

### 2026-11-22 — Who pays the card fee on a sponsor's card payment is the club's OWN choice, separate from registrations: "The club pays it" by default (Decided; Board Ready Stage 6 ask 3)
**Status:** **Decided** (owner, 2026-11-22: *"separate switch now, default club pays, record it"*, choosing between a separate
switch now and club-pays-only for now, after the owner first asked whether sponsorships could reuse the registration setting
and `/strategy`'s main-chat answer recommended against reusing it). **Not built** — it is built in Stage 6, not deferred.
Closes the item left open in 2026-11-10 "Board Ready: no new price, band or key" and in `BOARD_READY_PLAN.md` §9.
**Decision:**
1. **A separate club-wide choice for sponsorships**, on the same Payouts card as the 2026-10-25 registration choice:
   **"The club pays it" (the default)** or **"The sponsor pays it"**. The registration choice ("Families pay it" default /
   "The club pays it") is unchanged and **does not govern sponsorships**; neither choice reads the other.
2. **The club pays it:** the sponsor pays the invoice to the cent, with no fee shown. The processing fee comes out of the
   payment and lands in the club's books as a "Payment processing" cost (never a reduction of sponsorship income), as on
   the registration side.
3. **The sponsor pays it:** the invoice and the pay page show the processing fee as its own line before the sponsor pays,
   and the **club's GST/HST applies to that line** (tax follows the underlying supply; `/accounting`
   `BOARD_READY_STAGE6_SPONSOR_PAYMENT_FEE_REVIEW.md`, citing GI-200). The product computes the tax on the fee line and
   prints it on the invoice. Whether the charged fee line is grossed up so the club still nets its full invoice after Stripe's
   percentage on the larger charge is a build detail for `/plan`, not ruled here.
4. **Same rates either way** (card 3.5% + $1.50; `PLAN_PRICING_FACTS.md`). FieldLogicHQ's application fee, its tax base and
   place of supply are unchanged (2026-11-17 R1/R3). Only who pays moves.
5. **Offline payment** ("we'll send a cheque or e-transfer") carries no fee, as everywhere else.
**Rationale:** a club that lets families pay the fee on a $150 registration has not decided to add $41 to a business's
$1,130 invoice, so inheriting the registration default would pass the fee to most clubs' sponsors by accident. A business
pays an invoice: a charge that differs from the invoice is a defect a bookkeeper sees, and a passed-on fee line on a taxable
sponsorship carries the club's HST, which a (usually exempt) children's registration rarely does. The card networks'
surcharge cap (2.4% in Canada; this fee is about 3.6% of a $1,130 invoice) stays the club's own responsibility under the
2026-11-17 ruling, which is why passing it on is offered as a choice and is not the default.
**Affects:** Stage 6 build (the second choice on the Payouts card, the fee line and its tax on the sponsor invoice and pay
page, the Payment processing cost line); the Payments Terms draft (who pays on a sponsorship); `PLAN_PRICING_FACTS.md` Board
Ready line (its "Open" closes). **No price, rate, plan name, band, feature key or gate value moves.** No `lib/plan-config.ts`
change.
**Handoff:**
```
HANDOFF → /plan
- BOARD_READY_PLAN.md Stage 6: build the sponsorship choice (default club pays) on the Payouts card; the sponsor-pays fee
  line, its GST/HST, and how it prints on the invoice and the pay page; decide whether the fee line is grossed up.
  (§9's "Open" line and a Stage 6 checkbox were pointed at this entry on 2026-11-22.)
- The Stage 6 drawing (BOARD_READY_STAGE6_SPONSORSHIPS_DRAWINGS.html): mark ask 3 ruled; F10's "the club pays it" note
  becomes "the club's default; the club may switch to the sponsor pays it", and the pay-page "Includes a processing fee"
  line is drawn for the sponsor-pays case.
- The drawing prompt's ask 2 (sponsor display on tournaments) is still open and is not touched by this entry.
HANDOFF → /legal
- Payments Terms draft §3 and §9 name sponsorships; §4 says the organization chooses who pays the fee on a sponsorship
  payment, the organization by default. The drawing's F12 proposal ("always paid by your organization") is SUPERSEDED by
  this ruling. Check the sponsor-pays fee line's disclosure against the surcharge rules as the club's exposure.
HANDOFF → /accounting
- None new: the review already covers both cases (our fee, base and tax unchanged). Its recommendation 2 (store who paid
  the fee on the payment record) now has two real values on sponsorships.
HANDOFF → /billing
- None: no gate; the choice rides the existing online-payments gate.
HANDOFF → /marketing
- None now. The setting's words and the fee-line words are written at the Stage 6 build.
```
**Relates to:** 2026-10-25 "Who pays the processing fee is the club's choice" (the registration choice; unchanged);
2026-11-17 Stripe-owned pricing (rates and our take unchanged); 2026-11-10 Board Ready gates (its open item closes).
**Supersedes:** nothing.

---

### 2026-11-21 — Tournament Plus moves UP to League Plus on its own subscription; EVERY move up is refused while the last payment is failing (Decided; on-sale pages S4 calls 39 and 46)
**Status:** Decided (owner, 2026-11-21: S4's calls 35–46 "accept" as recommended; call 46's scope ruled at the start of the Part 2 build, "every move up"; the window's credit and charge lines ruled "go with your recommendations" the same day). Built and committed `dba4cd104` (S4 Part 2), plan `CLUB_ON_SALE_PAGES_PLAN.md` S4.
**Decision:**
1. **Tournament Plus → League Plus is a paid→paid move up** (call 39): the shipped move-up rule of 2026-09-25, unchanged: on the one existing subscription, prorated today from Stripe's own preview (the new plan for the rest of the period less a credit for the unused current plan, with tax), then League Plus's price from renewal; same billing cycle; **no second trial**; a move during a trial charges nothing today and keeps the trial's end. The move window shows Stripe's credit and charge as two lines above the tax and Due today (as a Premium coach's window already did; `/accounting`). **League Plus moves to no other plan at launch** (League Plus → Club after launch, walk §550 C1), so a Tournament Plus organization that moves up has no step back to Tournament Plus — only cancel.
2. **Every move UP is refused while the last payment is failing** (call 46, scope "every move up"): Tournament Plus → League Plus, Club or Club · Association; Club → Club · Association; Premium → Club as before. Past due on our record OR Stripe's; refused before any figure is shown and before any charge, with the payment-method door. A move DOWN (Club · Association → Club) is not refused — it charges nothing today. Access is unaffected: "past-due keeps working" (2026-08-06, a cancelled subscription stops working) still holds; only a new charge is refused.
**Rationale:** (1) Without the move, a paying Tournament Plus organization could not buy League Plus by any path (checkout refuses a second subscription; the move table had no row — dev probe 2026-11-20), so the on-sale pages' "start League Plus from Plan & billing" line would have promised a dead end. Reusing the shipped rule keeps one thing to explain and one invoice shape `/accounting` already read. (2) Don't add a charge to a card that is failing; one rule for every move up keeps two rows on one page from behaving differently (the old "Premium only" limit existed only because a portal's flip refuses an unsettled subscription).
**Affects:** plan config (one move-table row; no price, band, SKU, trial or gate value moves); Plan & billing's Change plan table (a "Move to League Plus" row; "Coming soon" / "Contact us" while closed); the move window's words and figures; `/pricing`'s open-state "Can I change plans later?" answer; help (`lib/help-content/org.tsx`, "Moving between paid plans"); `PLAN_PRICING_FACTS.md` "Paid→paid moves" line (widened in `dba4cd104`).
**Handoff:**
HANDOFF → `/marketing` — done in S4 Part 2 (the three first sentences, the hint's "No second trial.", the failing-payment sentence, the `/pricing` answer, the move's legal-pages sentence). Next: W71's "/for-tournament-organizers" line ships in S4 Part 4 behind a test that it cannot render without this move.
HANDOFF → `/billing` — done (move-table row, the shared failing-payment rule, the move and preview legal-pages refusal). Live-Stripe check before the flip: a `subscription_update` invoice carries our GST/HST number (`STRIPE_TAX_SETUP.md`).
HANDOFF → `/plan` — none; S4 Parts 3–4 in the plan.
**Amends:** 2026-09-25 — Moves between PAID plans (its up-move list gains Tournament Plus → League Plus; nothing else changes). **Relates to:** 2026-11-19 free League retired (League Plus is the only league plan).

---

### 2026-11-20 — The Premium Coaches Portal has NO board seats: the team staff page is the one home for people; any existing board member is converted to team staff (Decided)
**Status:** **Decided** (owner, 2026-11-20, on the three questions put by `/strategy`: board seats **"Withdraw entirely"**;
existing holders **"Convert them to team staff"**; the seats line **"Yes, line leaves; cap stays unused"**). The *rule* for
what a converted person keeps is **NOT ruled** (below).
**Decision:**
1. **Admin and Staff are no longer offered on a workspace on the Premium Coaches Portal plan (`team`).** No rename and
   no replacement seat: a renamed seat with nothing to spend it on is the same drawer. People in a Premium workspace are
   added on the **team staff page**, and the one included tournament is run through its **Run tournaments** switch
   (all-or-nothing, as ruled 2026-09-13). Applies only to workspaces on the Premium plan; a club-linked team's board
   roles belong to the club and are untouched.
2. **A Premium workspace that already has an Admin or Staff member, or later gets one (a platform-admin ownership
   transfer demotes the old owner to Admin today), has that person CONVERTED to team staff.** Measured 2026-11-20 (counts
   only): the one production Premium workspace has 1 owner and 5 coaches, all active, no Admin or Staff, no pending
   invite; nobody is converted today. **Not ruled, owed to `/plan`:** which staff kind each converted person becomes, what
   they keep, and how the ownership-transfer path behaves. No rule is recorded here on purpose.
3. **"Seats" leaves the Premium plan's customer surfaces.** The billing page stops showing "N of 3 staff seats" (the
   owner counted as a seat, so it would read 1 of 3 with nothing to spend). The `team` plan's seat-limit value **stays in
   the plan settings, unused**; it is not zeroed, and the platform-admin plan editor is untouched.
4. **No price, plan name, capacity band, SKU, feature key or gate value moves.** Coaching staff stay unlimited and never
   count as seats (2026-09-13).
**Rationale:** ruling 1R (2026-11-20, `RETIRE_OLD_TOURNAMENT_ONLY_NAV_PLAN.md`) gives a Premium workspace one home for
people; keeping a second, board-shaped door to the same tournament is the "2 places to manage users" the owner called bad
UX. In code, "Run tournaments" already carries scoring, check-in, creating tournaments and branding, which is more than a
Staff seat, and the 2026-09-13 ruling ("no finer tournament-staff permissions in the coach portal, on purpose") makes the
seat the one place that rule leaked. The only product that sold seats here was the free tournament plan's shape, inherited
by Premium on 2026-08-10. **Cost accepted knowingly:** a non-coach helper (a parent running the scoreboard) can no longer
get a narrow Staff seat; they join the team staff as a Helper with Run tournaments on, which gives them the whole
tournament bundle and a sign-in on the team (practice plan, players' names and numbers). Nobody pays through Stripe on
Premium today (the one holder is on free time), so no paying customer loses a thing; this is the cheapest moment to make
the change.
**Affects:** the Premium billing page (usage meter), who the invite and role dropdowns offer on a Premium workspace, the
Facts doc (Premium seats bullet and the free-plan inclusion line that says it "applies to a Premium Coaches Portal's
included event"), in-app help (below). **No public pricing or marketing copy for Premium mentions seats** (verified by
census 2026-11-20), so no marketing page loses a line.
**Handoff:**
HANDOFF → `/billing`: stop offering Admin and Staff on `team`; drop the staff-seat meter from the Premium billing profile
(tests pin it: the billing-profile and billing-admin-door tests, the org seat-count test); the seat check remains as a
backstop for anyone converted late.
HANDOFF → `/plan`: (a) the conversion rule (kind, what each keeps) and the ownership-transfer path, **owner calls to put
to him, not defaults**; (b) the one Facts-doc line above, and the 1R build items that follow from this (the people page for
Premium goes away with the tournament side's Staff & access).
HANDOFF → `/docs`: the Premium help that sends the owner to "Staff & access" for tournament staff (the Run tournaments FAQ
and article); the scoring help ("you and up to two staff enter the scores") and the Members help ("paid plans have
unlimited staff seats", already wrong for Premium) each need a Premium-true wording.
HANDOFF → `/marketing`: the /pricing seats FAQ says seats are "not on any paid plan" and omits Premium; true it in the next
wording pass (the free plan's three seats stay as they are).
HANDOFF → `/legal`, `/accounting`: none; nothing collected, emailed, charged or agreed changes.
**Supersedes:** 2026-08-10 "Premium Coaches Portal seats clarified" **point 1 only** (the 3-seat cap on `team` "stands", scoped
to the bundled tournament-admin side; its coaching-staff-unlimited clause and points 2 and 3 are untouched), and, for Premium
only, the "3 staff seats unchanged" clause of 2026-10-12 "The free Tournament plan is the INVITE-ONLY event" (the free plan keeps its three seats; a
Premium event no longer mirrors them).

---

### 2026-11-19 — "Coach a team" opens the PAID Premium Coaches Portal sign-up; "free" comes off every coach marketing door, except the doors that come from a tournament (Decided)
**Status:** **Decided** (owner, 2026-11-19: *"I agree with A except for the doors from a tournament, so places like public
tournament pages keep theirs because the 'free coach portal' is the one user set up when they join tournaments"*). One
related point is **OPEN** (below); it is not decided.
**Decision:** (option A, with the owner's exception)
1. **New coaches can no longer start a free team home from a marketing door.** "Coach a team" opens the **paid Premium
   Coaches Portal** sign-up everywhere a marketing surface offers it: the Get started chooser card, the top bar's Get
   started menu, and the coach demo's start button. A coach gets the free (Basic) Coaches Portal **by registering a team for
   a tournament**.
2. **"Free" comes off every coach marketing surface:** the homepage's two coach cards (the badge becomes "Available now",
   W41's paid-plan word) and its "One platform. Every role." line, /for-coaches, the /pricing coach card and its FAQs, the
   chooser and the menu. **/pricing's coaches band no longer shows the free Basic Coaches Portal beside Premium.**
3. **The exception:** a door that comes **from a tournament** (the public tournament pages' coach banner and the
   tournament-side coach doors) **keeps its "free" wording**, because the free portal is the one a coach gets from
   tournaments.
4. **Unchanged:** the Basic Coaches Portal is **not removed**. No price, plan name, capacity band, feature key or gate value
   moves. The `/start/team` page still exists by direct URL; it is simply no longer promoted from the marketing doors.
**Rationale:** since the Founding Season closed (2026-10-26) the Premium Coaches Portal has no trial and is paid at
sign-up. The homepage coach card said "Free to start · no credit card" but led to a page that sells only the $29 plan. The
owner found that inaccurate: a card that says free must lead to something free.
**OPEN (asked of the owner 2026-11-19, NOT decided):** the public tournament page's banner for coaches says "Set up your
team — free" but its button opens the paid Premium checkout (`/coaches/start`); the same is true of the signed-in coach
hub's "Start a free team home" button for a tournament-only coach. Either point those buttons at the free team setup (the
exception above then holds true) or drop "free" from them. Until ruled, that wording is a known inaccuracy.
**Affects:** the home page, /for-coaches, /pricing (coach card, coaches band, FAQs including the credit-card answer), the
Get started chooser and menu, the coach demo's start button; positioning only. **No price, plan name, band, feature key or
gate.** `PLAN_PRICING_FACTS.md` (naming canon) and the on-sale plan and copy docs carry amendment notes.
**Handoff:** HANDOFF → `/marketing`: re-word the surfaces in point 2 (badge "Available now"; no "free" on a coach marketing
surface; the credit-card FAQ loses its "Basic Coaches Portal is free" sentence; Band 3 loses the Basic strip; W59 door 3 and
W60 card 3 per `CLUB_ON_SALE_COPY.md`); and word the OPEN tournament-door question once the owner rules. HANDOFF → `/docs`:
any help article that tells a coach to "start a free team home" from Get started (the tournament path is unchanged).
HANDOFF → `/plan`: none new beyond the S3 surfaces already in `CLUB_ON_SALE_PAGES_PLAN.md` (amended there). HANDOFF →
`/billing`: none; no gate moves.
**Supersedes (in part):** 2026-11-18 "On-sale pages: the plan grid and the home page sort by AUDIENCE…" (Ask 21) and the
Basic strip on /pricing (Ask 34): **only** the clause that the coaches band shows the free Basic Coaches Portal beside
Premium. The three-band grouping and everything else in that entry stand. Also narrows the 2026-08-07 homepage rule that
the persona cards "state availability and the absence of a payment barrier": the coach card can no longer state a free start.

---

### 2026-11-19 — The free League plan is RETIRED for good, and the Founding Season is REMOVED from the product; its three holders keep their promise as ordinary free time (Decided)
**Status:** **Decided** (owner, 2026-11-19: *"we need to remove the free league plan as an option, we are not offering it…
also remove anything related to the founding season"*; on the holders: **"Keep promise as free time"**).
**Decision:**
1. **The free League plan does not exist.** No free house-league floor, no "League (free)", no 1 season / 1 division / 8
   teams caps, no free start form. House league is sold only on **League Plus, Club and Club · Association**. This
   answers the 2026-11-06 open question ("whether the free League floor should exist at all"): it should not. Measured
   2026-11-19 (counts only): **0** production organizations ever held the free floor; it was switched off in production
   and on in local dev only. Nothing in Stripe and nothing on a marketing page sells it.
2. **The Founding Season is removed from the product entirely:** its pages, banners, FAQ answers, lock lines, emails,
   the 2027 card window and next-season plan choice, the comp hand-out (which could still grant a comp to an account
   that began signing up before the close) and its platform-admin desk.
3. **The promise to the accounts already holding it is KEPT, on the ordinary staff-given free time** (the kept feature):
   each holder gets free time on its plan **through September 30, 2027**, the date it was sold. The holder still on the
   free Tournament plan (it was promised Tournament Plus at $0 on upgrade until December 31, 2026) gets **Tournament
   Plus free time through September 30, 2027**. Measured 2026-11-19 (counts only): **3** production holders (one
   Tournament Plus club, one free Tournament club, one Premium coach); no production account pays through Stripe; one
   Founding welcome email was sent.
4. **Not decided here:** renaming League Plus now that there is no free League beneath it. That is a separate
   `/strategy` call (it touches Stripe product names and every page); **Proposed** only, owner to rule.
**Rationale:** the free League was never going to be offered and its remains confused this very session (it wrongly
made "unlimited house league teams" untrue for an account that began on it and later paid). The Founding offer closed
2026-10-26; keeping its machinery alive for three accounts costs every billing, pricing and email change a branch, when
the kept free-time feature can carry the same promise.
**Affects:** start pages, sign-in routing, onboarding, house league caps and refusals, the billing page, lock lines,
pricing / home / for-coaches / for-tournament-organizers pages, sign-up, emails, platform admin (clubs list, free time,
renewals, email dashboard, business numbers), help content, the `organizations.free_floor` column, tests, the Facts doc
(League row, Promotions), `PRICING_PAGE_COPY.md` Founding canon. **No price, no plan, no Stripe object.**
**Handoff:** HANDOFF → `/plan`: `docs/projects/active/FREE_LEAGUE_AND_FOUNDING_REMOVAL_PLAN.md` (+ PM brief), built after
On-sale pages S2 commits (its uncommitted files overlap). HANDOFF → `/legal`: review the holders' move to free time
and every customer-facing removal before handoff. HANDOFF → `/marketing`: none new (removal only); the Founding canon
in `PRICING_PAGE_COPY.md` is marked history. HANDOFF → `/billing`: the holders' conversion and the end of the comp
paths. HANDOFF → `/docs`: the free League help article and every Founding help line.
**Supersedes:** 2026-11-06 "League Plus goes on sale…" — **only** its open free-floor clause; 2026-10-26 "The Founding
Season offer closes early" — its clause that each holder keeps the season **through the Founding machinery** (the
date and the promise stand, carried by free time); 2026-07-28 "League is parked" — **only** for the free floor (League
Plus's evaluation stands).

---

### 2026-11-19 — The Club team limit counts teams that get a Premium Coaches Portal, whatever the club calls them; house league teams are UNLIMITED (Decided)
**Status:** **Decided** (owner, 2026-11-19, accepting the `/marketing` recommendation: "I agree with your recommendations").
**Decision:**
1. **What the limit counts.** The 15 (Club) and 30 (Club · Association) team limits count **the teams a club gives a Premium
   Coaches Portal**: every team set up under Rep teams and not archived. **Every team type counts equally** (rep, select,
   all-star, travel, development; whatever the club calls them, which is already the rule in the Facts doc, now stated for
   customers). **Not counted:** house league teams, teams entered in the club's own tournaments, and archived teams.
2. **House league teams are UNLIMITED on Club and Club · Association** (as they already are on League Plus). Verified in
   code 2026-11-19: only the free League floor caps house league (8 teams per season); every paid plan is uncapped, and the
   Club count reads Rep teams only. This is a **newly stated inclusion, not a new behaviour**: no gate, price, band size or
   plan name moves.
3. **A label never defines the limit.** No customer surface defines the unit by a team label (a list of examples may appear
   once, beside the definition, never as the definition). The unit is "teams with a Premium Coaches Portal".
4. **Words accepted for the surfaces** (written by `/marketing`, recorded in `PRICING_PAGE_COPY.md`): plan-step heading
   *How many teams will have a Premium Coaches Portal?*, with the line *Rep, select, all-star: whatever your club calls them.
   House league teams are unlimited.*; Club bullets *Premium Coaches Portal for every coach on up to 15 teams, no per-team
   fee* and *Unlimited house league teams*; Club · Association bullet *Premium Coaches Portal for every coach on 16 to 30
   teams*; FAQ and for-clubs line *The limit counts the teams you give a Premium Coaches Portal, whatever you call them: rep,
   select, all-star, travel. House league teams are unlimited. Archived teams and teams entered in your tournaments aren't
   counted.*
**Rationale:** the old card asked "How many teams does your club run?" and said "Up to 15 teams" with no unit, so a president
adding up house league teams would think they needed the upper band, and a club that says "select" or "all-star" could not
tell "rep teams" applied to it. Defining the limit by what the club gets (a portal per team) is true to how the product
counts, survives any club's vocabulary, and survives a future team type. Stating house league as unlimited turns the
exclusion into a reason to buy, and it is already true.
**⚠ Risk, recorded on purpose:** "unlimited" is a promise that is hard to retract. **Revisit this entry before any house
league size-based price, player-count meter or fair-use cap is proposed**, and before the free League floor's future is
ruled (it caps at 8, which is the contrast the Club card now draws).
**Affects:** the plan step and its paid-plan twin, the pricing cards, the pricing FAQ, the for-clubs page, the start door,
the billing plan profile; the Facts doc (capacity cells and the Club-teams line); positioning only. **No price, band, gate or
plan name.**
**Handoff:** HANDOFF → `/marketing`: wording is settled (above); record it in `PRICING_PAGE_COPY.md` and apply it to every
surface in one pass (one-spelling rule). HANDOFF → `/billing`: none; no gate or limit value moves. HANDOFF → `/plan`: none.
HANDOFF → `/docs`: the in-app Rep teams and billing help articles say "every team, no per-team fee" and may need the unit
and the house league line.
**Supersedes:** nothing. Refines the Facts doc's "all team types count equally" line and the 2026-06-22 Club repackaging copy
("up to 15 teams"), which stay true.

---

### 2026-11-18 — On-sale pages: the plan grid and the home page sort by AUDIENCE, in three bands (Decided; Asks 21 to 23)
**Status:** **Decided** (owner, 2026-11-18, on the drawings' "Your calls" paste-back: "I agree with all 33 recommendations").
Plan of record: `CLUB_ON_SALE_PAGES_PLAN.md` "Owner asks"; drawings `CLUB_ON_SALE_PAGES_DRAWINGS.html` (`const ASKS=`).
**Decision:**
1. **/pricing groups the plans in three audience bands** (Ask 21): *Running a tournament* · *Running a league or a club* ·
   *Coaching one team*. League Plus, Club and Club · Association sit together in the middle band, each labelled by what a
   club runs ("A house league" · "A club with rep teams · up to 15 teams" · "A club with 16 to 30 teams"), **not as steps**
   (League Plus and Club stay peers, `BRAND_STRATEGY.md` §7). The coaches band shows the free Basic Coaches Portal beside
   Premium. The League Plus and Club bridge cards under the grid go (their band says it). Replaces the old Ask 4 (a grid in two rows).
   **⚠ Amended by 2026-11-19 "'Coach a team' opens the PAID Premium Coaches Portal sign-up…": the coaches band no longer shows the free Basic Coaches Portal beside Premium.**
2. **The role picker has the same three doors**, each jumping to its band (Ask 22). The four-door picker stays while League
   Plus and Club are closed.
3. **The home page is a router, not a second price list** (Ask 23): three audience doors (the middle one links to both the
   Leagues and the Clubs page), all four roles as full cards, and three short price rows in place of the six plan cards. The
   full plan cards live on /pricing only.
**Rationale:** the owner's own point that a league board and a club board are the same buyer (a volunteer board), and that
the old two rows grouped plans by price. Full reasoning in the plan's "Audience review".
**Supersedes (in part):** the 2026-08-08 "Marketing surfaces: LIVE PRODUCTS LEAD…" ruling in the design log
(`memory/design_decisions.md`), **only** its rule-1 clauses on the pricing-grid layout (homepage and /pricing), the
/pricing segment-picker order, and the home page's hero and modules as live-card-plus-strip. (The marketing-nav order clause
is superseded by Ask 25, also ruled in the same paste-back and not logged as its own decision here.) **That ruling's rule 2
STANDS: no marketing surface hand-writes whether a product is available; every availability statement reads the plan-gating
map.** Unchanged: the 2026-08-07 "no price on a persona door" ruling (Ask 24 = A, not logged here).
**Affects:** /pricing, home page, role picker; positioning; no price, plan name, band or gate.
**Handoff:** HANDOFF → `/plan`: build in S3 (`CLUB_ON_SALE_PAGES_PLAN.md`). HANDOFF → `/marketing`: the band headings,
labels and door copy (W58 to W62 of `CLUB_ON_SALE_COPY.md`). HANDOFF → `/design`: the 2026-08-08 design-log entry is
`/design`'s file; a pointer to this entry is owed there (not edited by `/strategy`).

---

### 2026-11-18 — Club LEADS the pricing page from the gate flip: the one lime button and the olive edge move from Tournament Plus to Club; never "Most popular" (Decided; Ask 32 B)
**Status:** **Decided** (owner, 2026-11-18, "I agree with all 33 recommendations"; option **B**).
**Decision:** From the Club gate flip, Club takes /pricing's one lime button and olive edge from Tournament Plus. Until the
flip, Tournament Plus keeps them. The badge words "Most popular" are never used (a statement about customers we do not yet have).
**Rationale:** the brand rule that Club leads once it is on sale; Tournament Plus held it only as "the top-revenue plan you
can buy" (May 2026).
**Affects:** /pricing plan cards (gate-aware, no redeploy). No price, name or gate.
**Handoff:** HANDOFF → `/plan`: part of S3 (the lead follows the gate). HANDOFF → `/design`: one lime per view is read per screenful (Ask 34, ruled).
**Supersedes:** the May 2026 "Tournament Plus is the lead card" posture, from the flip only.

---

### 2026-11-18 — Trial words on the plan pages: League Plus says its trial like Club; the tax sits inside the sentence; Tournament Plus's trial is said, not switched off (Decided; Asks 7, 8, 31)
**Status:** **Decided** (owner, 2026-11-18, "I agree with all 33 recommendations"; Ask 8 option **(b)**).
**Decision:**
1. **League Plus** states its trial in **Club's sentence, word for word, with League Plus's own length** (Ask 7). The copy
   rule that names Club as the only plan stating a trial length now names League Plus and Club · Association too.
2. **The tax goes inside the trial sentence** (Ask 8, option b): "…and you're first charged, plus applicable taxes, when the
   trial ends." for all three plans (League Plus, Club, Club · Association), with the tax line **still** under each price.
   **The price and the tax also join the trial-ending email.** (`/accounting` and `/legal` both recommended (b).)
3. **Tournament Plus's trial is said on the page as Club's is, not switched off** (Ask 31, the trial half). Checkout already
   gives it a trial and takes a payment method; two live "free" lines are fixed at the next promote (ruled in the same ask, not
   re-logged here).
**Noted, not ruled:** Ask 8 names three plans and Ask 31 says only "the one trial sentence with Tournament Plus's own
length". `/marketing`'s canon of the same day (`PRICING_PAGE_COPY.md`, Part 0) carries the tax clause on all four plans; that
is a reading of the one-sentence rule, not a separate owner word. It follows from "one sentence", so it stands unless the
owner says otherwise.
**Rationale:** a buyer who adds a payment method should read what is charged and when; one sentence everywhere keeps it true.
**Affects:** pricing and persona copy, the trial-ending email, `lib/plan-config.ts`'s `clubTrialLine()` (today without the tax
words), `PLAN_PRICING_FACTS.md` (trial lines recorded 2026-11-18). No price, band or trial length moves.
**Handoff:** HANDOFF → `/marketing`: the sentence (from `clubTrialLine()`'s one source) with each plan's own length; canon in `PRICING_PAGE_COPY.md`.
HANDOFF → `/billing`: the trial-ending email gains price and tax; confirm production sends it (Ask 27). HANDOFF → `/accounting`: placement review is done; no further.

---

### 2026-11-18 — The availability line and the over-30 quote line (Decided; Asks 9 and 10)
**Status:** **Decided** (owner, 2026-11-18, "I agree with all 33 recommendations").
**Decision:**
1. **Availability (Ask 9):** "Available to organizations in Canada, outside Québec for now. Prices are in Canadian dollars."
   It sits under the plan grids, on step 1 of both starts, and in the FAQ; it also qualifies "Every plan is available now".
2. **More than 30 teams (Ask 10):** "More than 30 teams? Email {support email} for a custom quote." (the support address,
   `support@fieldlogichq.ca`, read from `lib/fieldlogichq-contact.ts`.) **A quiet line, never "talk to us"**: recorded so it
   is not read as the struck "talk to us / we set up Club with you" framing (the open-launch ruling, 2026-11-18, "no 'talk to us' framing survives the flip"); the over-30 custom quote
   itself is the standing "custom > 30" fact in `PLAN_PRICING_FACTS.md`.
**Affects:** /pricing, both start screens, the pricing FAQ. No price, band or gate.
**Handoff:** HANDOFF → `/marketing`: place the two lines as drawn (W-numbers in `CLUB_ON_SALE_COPY.md`). HANDOFF → `/legal`: the availability line is the Québec/CAD statement `/legal` reviewed.

---

### 2026-11-18 — The selling sections (S3b) do not hold the gate flip (Decided; Ask 30)
**Status:** **Decided** (owner, 2026-11-18, "I agree with all 33 recommendations").
**Decision:** The on-sale build is split by rework risk: **S3** carries what it rebuilds anyway, once, in its final shape (the
bands, the picker, the home page, nav and footer, search titles, the trial steps). **S3b** carries the selling sections
(pictures, the board section, the questions, the rebalanced Clubs page, the paths between audiences). **S3b does not hold the
flip; it can ship before it or after it**, in line with the owner's 2026-11-17 ruling that marketing comes after the launch.
**Affects:** roadmap sequencing of the Club release. **Handoff:** HANDOFF → `/plan` (stage order in `CLUB_ON_SALE_PAGES_PLAN.md`).

---

### 2026-11-18 — The accountant question on our payment fee (D1) is taken AFTER online payments switch on (Decided)
**Status:** **Decided** (owner, 2026-11-18: "I will take the accountant question after"). Amends **R2** of 2026-11-17
"Stripe-owned pricing" (timing only).
**Decision:** Whether our online-payment fee is a taxable supply or an exempt financial service (D1) goes to the owner's
accountant **after** online payments switch on, no longer before. Nothing else in the 2026-11-17 entry moves: **R1 stands**
(the GST/HST on our fee is included in it and paid out of our share; no tax line at checkout, no tax bill to clubs), the
family-facing rates are unchanged, and the accountant is still not a gate on building or launching (T6, 2026-10-31).
**Rationale:** the owner's call; R1 already fixes what teams, families and clubs see whatever the answer is, so the answer
changes only what we owe ourselves.
**Noted, not ruled:** until the answer comes, R1 is the working position (we absorb the tax if there is any); an "exempt"
answer would mean none was ever owed. The per-fee tax record GST/HST Stage 5 builds is not touched by this timing change.
**Affects:** the board's "Families pay online" owner steps; the R2 line in `STRIPE_OWNED_PRICING_PLAN.md`. No price, gate,
copy or code.
**Handoff:** none (no customer-facing surface, gate or build moves).
**Supersedes:** R2's "before online payments switch on" in 2026-11-17 "Stripe-owned pricing" (R1 and R3 stand).

---

### 2026-11-18 — The public "Download rules" PDF is on EVERY plan, the free Tournament plan included; it is an attendee's copy, not an organizer's PDF export (Decided)
**Status:** **Decided** (owner, 2026-11-18, Public tournament pages Stage 10 build session, G1: "Every plan", as recommended).
**Decision:** The printable rules file a visitor downloads from a tournament's public Rules page (Stage 10) is offered on
**every plan**, including the free **Tournament** plan. It is **not** behind `pdf_exports`, and it gets **no gate of its own**.
On a free event it prints the free look (the 2026-10-16 ruling: no host logo, no host colour) and the shared footer's
"Generated by FieldLogicHQ". `pdf_exports` keeps meaning what it meant: the **organizer's and coach's** PDF exports
(schedule, results, registrations, every coach PDF), still a lock line on free.
**Rationale:** The file repeats what the free public Rules page already shows, for the families and coaches attending, who
are not the buyer. "Being informed is not gated at all", with no upgrade prompt aimed at a non-buyer (2026-07-27), and
holding a reader's own information back as an upgrade lever "would read as hostage-taking" (2026-10-11, calendar feeds).
The 2026-10-12 free-plan ruling's lock line "PDF exports" named a tool *a free organizer reaches for*; an attendee's
download was never ruled. Commercially, a free event's file carries the FieldLogicHQ credit into every family's hands,
the same role as the free plan's Powered-by badge ("live scores are the free plan's shop window"). Trade-off accepted:
a free organizer sees "PDFs" locked on their own screens while their families can download the rules.
**Affects:** packaging (the free plan's inclusions); `PLAN_PRICING_FACTS.md` (the free list and its lock-line "PDFs"
now name the exception); the help article's "PDF needs a paid plan" warning. **No price, plan name, gate key or gate value
moves**; `lib/plan-config.ts` and `lib/plan-features.ts` untouched.
**Handoff:**
HANDOFF → `/plan` — none; the build is `PUBLIC_TOURNAMENT_STAGE10_BUILD_PROMPT.md` (G1 ruled there). Part 2 updates the
help's PDF warning to name the one exception.
HANDOFF → `/marketing` — no surface changes now. If the free plan's inclusion list on the pricing card or
`/for-tournament-organizers` is ever extended, a printable rules page for families is a fair line; nothing is owed.
HANDOFF → `/billing` — none (no gate key changes).

### 2026-11-18 — The Club release is an OPEN launch: any club may buy Club, Club · Association or League Plus at the flip, with no invitation step; no club demo for launch (Decided)
**Status:** **Decided** (owner, 2026-11-18, the Club readiness Stage 8 writing session: "open", and "no club demo is fine for launch"). **Ruling 2 superseded by 2026-11-25 — Both public demos are RETIRED** (there is no coach demo to be Club's shop window, and no club demo is coming); ruling 1 stands.
**Decision:**
1. **Open, not invite-only.** From the gate flip, any club can self-serve buy **Club**, **Club · Association** or **League
   Plus** at list price through Stripe checkout (Club and Club · Association with their 90-day trial, card collected; League
   Plus with its trial, as configured). No invitation list, no approval step, no cap on how many clubs.
2. **No club demo for launch.** The two sandboxes stay as they are; the shop window for Club at launch is the coach demo
   (a coach's season inside a club-plan org). Only "not for launch" was ruled; when a club demo comes is not.
**Rationale:** Club and Club · Association were already Decided self-serve at the release (2026-09-25) and League Plus goes on
sale with it (2026-11-06); the only open question was whether an invitation step should sit in front of checkout. An open
launch is the faster path to the evidence the 2026-07-28 entry said the top of the ladder lacks (willingness to pay at
$219 / $379 / $89 has never met a paying club). The club demo is a curation project of its own (an admin-role shared demo
account, a seed, a checker, tour beats), not launch work. **Pre-revenue realism:** the release is no longer "5–10 founder-
managed clubs", so support load is uncapped by design; the owner remains the only responder.
**Affects:** GTM / launch posture; the support posture; the gate-flip runbook; the public Club and League Plus pages (no
"we set up Club with you" or "talk to us" framing survives the flip). **No price, plan name, capacity band, SKU, trial
length or gate value moves.** Drift check (applicable items): `lib/plan-config.ts` and `lib/plan-features.ts` untouched;
`PLAN_PRICING_FACTS.md` already records Club, Club · Association and League Plus as self-serve at the release (its
"Purchasable today?" column changes at the flip, not now); `BRAND_STRATEGY.md`, `memory/project_pricing_strategy.md` and
README state no Club cohort or invitation rule (the only "invite-only" in them is the free Tournament plan's event, unrelated).
**Divergences found, all already routed in `docs/agents/ops/CLUB_GATE_FLIP_RUNBOOK.md` Step 0:** `/start/club` says "Club has
no self-serve free path … We set up Club with you directly … Talk to us about Club"; `/for-clubs` and `/pricing` frame Club
as interest capture; `PRICING_PAGE_COPY.md` ~378 holds band prices "until the early-access cohort opens". The readiness
plan's §10 Q1 and Stage 11 Ask 5 reasoned from the invite-only posture (history, not re-opened).
**Handoff:**
HANDOFF → `/plan` — the Step 0 "on-sale pages" build in `CLUB_GATE_FLIP_RUNBOOK.md`: a real self-serve Club and League Plus
start (replacing the consultative `/start/club`), a Club · Association card, every Club / League Plus page reading the live gate.
HANDOFF → `/marketing` — the words for that build: Club and League Plus sold as buyable at the flip, with no managed-onboarding
or "we'll reach out" promise; the `/for-clubs` coach-demo block re-worded to say honestly it is a coach's season inside a club.
HANDOFF → `/billing` — no action now; at the flip, all three plans go `live` together (runbook Steps 3–4).
HANDOFF → ops — `docs/agents/ops/CLUB_SUPPORT_AND_ROLLBACK_RUNBOOK.md` already assumes an open launch; revisit a service-notice
door to every club owner and the outside uptime monitor before ~20 paying clubs.
HANDOFF → `/demos` — no club demo at launch; when one comes is open (the 2026-11-06 summary-layer entry's handoff is the natural
moment, not ruled).
**Supersedes:** **2026-07-28 — League & Club: the managed early-access cohort is WITHDRAWN**, part 4 only ("the cohort shape is
preserved as an input": 5–10 Club / 10–15 League, invite-only, founder-managed, under comp) — the shape does not carry into the
Club release. Its "under comp" half was already superseded for Club by 2026-09-25 (no Founding Season offer on Club).
**Relates to:** 2026-09-25 Club · Association purchasable at the Club release; 2026-11-06 League Plus on sale with the Club
release; 2026-11-06 Club's headline promise (the summary layer follows the release).

---

### 2026-11-17 — Stripe-owned pricing: each club's Stripe account pays Stripe's own fees and we keep only our margin; the family-facing rates stay; the GST/HST on our fee is INSIDE it (Decided; not built)
**Status:** **Decided** (owner, 2026-11-17). R1–R3 in the GST/HST Stage 5 kickoff conversation; the test-mode trial's
**GO** and the rate design **A** ("agree with your recommendation") in the Stripe-owned pricing Stage 1 session the same
day. Plan of record `docs/projects/active/STRIPE_OWNED_PRICING_PLAN.md` (Stage 1 results there; full probe record
`.probe/sop/RESULTS.md`). Not built: Stage 2 builds it.
**Decision:**
1. **R1 — The GST/HST on our online-payment fee is included in the fee and paid out of our share.** No tax line at checkout,
   no monthly tax bill to clubs. By the club's billing address (T3 stands: the fee is our charge to the club); a US club 0%.
   Revisit tax-on-top later only if Stripe can add it at payment time, with the terms changed then.
2. **R2 — Whether our fee is a taxable supply or an exempt financial service (D1) goes to the owner's accountant before
   online payments switch on.** *(Timing amended 2026-11-18: after switch-on, see the entry above.)* Not a gate on building (no professional is a gate, 2026-10-31 / 2026-11-04).
3. **R3 — Move to Stripe-owned pricing before launch.** Every club account is created with Stripe collecting its own fees
   from the club (`fees_collector: stripe`) and Stripe covering losses the club cannot (`losses_collector: stripe`).
   Test-mode trial GO on the evidence: every Stripe cost (processing, $15 card dispute, $5 debit dispute, foreign card)
   landed on the club's balance at the time; the platform received only its application fee; a payout cost nobody anything;
   a negative balance sat on the club's account, never ours.
4. **Rate design A — the family-facing rates do not move** (card **3.5% + $1.50**, bank debit **2.5% + $1.00**, on the base,
   as 2026-07-28). **Our application fee = that fee less Stripe's standard Canadian cost for the payment** (card 2.9% +
   $0.30 on the whole charge; pre-authorized debit 1% + $0.40, capped at $5 — Stripe's published prices, a new figure held
   beside the rates). On a domestic card or debit the club nets the full base, as today; a foreign card or currency
   conversion leaves it Stripe's extra less. The club-pays setting (2026-10-25) is unchanged: the fee comes out of the
   payment, Stripe's cost is on the base.
   What we keep after the tax inside our fee (families pay; Ontario / 15% province): card $100 → $1.46 / $1.43, $400 →
   $2.79 / $2.74, $800 → $4.55 / $4.47, $1,000 → $5.43 / $5.34; bank $100 → $1.82 / $1.79, $1,000 → $18.58 / $18.26.
   (Today's model at $1,000 by card, Ontario: about −$0.81.)
**Rationale:** under today's model, card payments lose money above about $640 in Ontario once the tax is inside the fee
(R1), and the monthly Stripe-fee invoice is the "you owe us more" bill R1 objects to. Under Stripe-owned pricing every card
payment earns, the tax base is our margin only, and Stripe's costs never pass through our books. Now is the cheapest
moment: the setting is immutable per account and production has no payout accounts. Option B (show families "Stripe's
processing + our fee") was rejected: a labelled processing line sharpens the card-surcharge question and shows a guess as a
fact (a foreign card costs more). Option C (families pay only our margin, the club absorbs Stripe's cost) was rejected for
Canada: every club nets ~3.35% less, breaking the 2026-07-28 promise; it remains the natural shape for the US schedule.
**Noted, not ruled:** the card margin (~0.5% + $1.15) is thin next to bank debit's (Stripe caps PAD at $5); the 2026-07-28
rates are an anchor that recalibrates on real rail-mix data, so no re-price now. Stripe offers platforms in this model a
revenue share on activation targets — ask Stripe before launch.
**Affects:** `PLAN_PRICING_FACTS.md` facilitated-payments line (application fee = margin; the tax rider; the foreign-card,
returned-debit and dispute riders; "the club nets the full fee" gains "less Stripe's extra on a foreign card or
conversion"); `lib/plan-config.ts` (Stripe's standard cost beside `ONLINE_PAYMENT_RATES`; `FOREIGN_CARD_EXTRA_BPS` retires in
Stage 4); `lib/online-payment-fee.ts`; `lib/stripe-connect.ts` account creation; payments terms §4/§5; GST/HST Stage 5
(reshaped). No price page, plan card, gate, band or SKU moves.
**Handoff:**
```
HANDOFF → /plan     Stage 2 build prompt (accounts + the fee), written in the Stage 1 session; Stages 3–5 per the plan
HANDOFF → /accounting  tax base = our application fee only, tax inside by club province, US 0%; tax point = fee taken;
                    accountant question list (D1 first); RECOVERED_STRIPE_FEES_TAX.md retires in Stage 4
HANDOFF → /legal    PAYMENTS_TERMS §4 (our fee becomes margin), §5 ("Stripe charges your organization directly"); money-services position
HANDOFF → /marketing   Stage 5 only: Payouts card and Before-window words, help articles; no pricing-page change (rates unchanged)
HANDOFF → /billing  none (no gate or plan moves)
```
**Supersedes:** **T2** of 2026-10-31 "FieldLogicHQ charges its own sales tax…" **for the online-payment fee** (tax on top →
tax inside). Amends 2026-07-28 facilitated payments ("the application fee is the whole all-in fee" → margin only; the
family-facing rates stand) and makes the 2026-10-26 / 2026-10-27 riders (returned debit, card dispute and foreign-card fees
billed by our invoice) redundant once Stage 4 retires them; until then they stand for today's accounts. Sits beside the
2026-10-31 US rulings U1/U2 (US clubs pay Stripe directly; the US margin amounts are still owed).

### 2026-11-17 — Launch in Canada first, the US after; the Canadian launch = a club can onboard, with marketing and the demo after it (Decided)
**Status:** **Decided** (owner, 2026-11-17, One Board Session 1; logged on his yes in One Board Session 2 the same day).
**Decision:**
1. **Canada first.** FieldLogicHQ launches in Canada first; the US launch comes after the Canadian launch.
2. **What "the Canadian launch" means: functionally able to onboard a club.** A Canadian club can sign up, pay us on Stripe,
   connect its own Stripe so families pay online, and open a house league or a tournament. **Marketing and the demo come
   after it**; neither is part of the launch.
**Rationale:** one definition of done for the launch, so every project can be sorted into "needed to onboard a club" or "after".
**Related, same day (recorded in `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` §7, not a separate entry):** four Club pieces move to
after the launch and the Club release no longer waits for them: coaches entering their own team's permits, Stage 13f–13h,
saving a bank check to finish later, and each team's own amount across several permits.
**Affects:** roadmap sequencing; the board's goals ("Canadian launch" done-when, "After the Canadian launch", "US launch") in
`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, where each project's status lives.
**Handoff:** none owed now. The board already sorts projects by these goals; marketing and demo work wait for the launch.
**Supersedes:** nothing. It sequences, and does not reverse, 2026-10-31 "FieldLogicHQ charges its own sales tax…" (US customers
in scope by design).

### 2026-11-16 — An invoice left unpaid when a plan ends early is FORGIVEN by default, not chased (Decided; the live Stripe setting is owed)
**Status:** **Decided** (owner, 2026-11-16, Plan & billing Stage 5 Part B session: "i would probably forgive, its no cost to us
and would be more cost to chase", then "i agree with your recommendations"). **Nothing built or set yet** — the live Stripe
dashboard setting is the owner's to apply (below).
**Decision:** The case: a renewal payment fails, Stripe's retries fail, and Stripe ends the subscription (Plans end at renewal
Stage 3 finding F2; the invoice stays open). That leftover invoice is **forgiven by default, never chased.**
1. **A standing rule, not case by case.** The live Stripe setting marks a past-due invoice **uncollectible at 30 days**: one
   account-wide switch, set by the owner in the Stripe dashboard (Billing settings, revenue recovery). **"Cancel the
   subscription" stays the action after the final retry** (it is what ends the plan; the 2026-08-06 dunning-window rule is
   unchanged).
2. **A club that comes back starts fresh.** It does not have to pay the forgiven invoice before reactivating.
3. **Exception:** an operator may chase one specific invoice by hand when there is a reason (abuse, a repeat). That is a
   judgment on the one invoice, not a different rule.
4. **Tax, so the cost is small and not zero** (`docs/agents/accounting/UNPAID_SUBSCRIPTION_INVOICES.md`, `/accounting`
   2026-11-05): GST/HST is owed on the **invoice date** even if the invoice is never paid. Each uncollectible invoice is a
   **bad-debt write-off**, with the tax claimed back on **line 107** of that period's return. FieldLogicHQ fronts the tax until
   that return and does one bookkeeping entry per invoice. **A professional confirms the return method before the first
   bad-debt adjustment** (flagged, not a gate; owner ruling 2026-11-04).
5. **Customer words stay neutral.** While retries run, the past-due window says the payment "is still due". **After the end, no
   sentence claims anything is owed or forgiven**, so the product never promises collection or a waiver it has not decided to
   keep for every case.
**Unverified (not decided around):** that Stripe lets a club with an uncollectible invoice start a **new** subscription without
settling it. The "starts fresh" promise depends on it; check it in **test mode** before it is relied on. If Stripe blocks it,
this entry's point 2 needs a rework (for example, voiding the invoice at reactivation), brought back to `/strategy`.
**Rationale:** Chasing a small unpaid renewal costs more than the invoice is worth; the club has already lost the plan, and a
returning club is worth more than the old amount. The tax cost is real but small and recoverable (point 4). Source and
numbers: `UNPAID_SUBSCRIPTION_INVOICES.md`; the case and its history: `docs/projects/active/PLAN_ENDS_AT_RENEWAL_PLAN.md`
(Stage 3 F2; Stage 5 list).
**Affects:** Stripe live account setting · Terms §8 failed-payment paragraph · the owner's Bookkeeping (a bad-debt line) ·
customer wording around a past-due or ended plan. **No price, plan, band, SKU or gate change**; `PLAN_PRICING_FACTS.md` and
`lib/plan-config.ts` untouched (billing policy, not packaging).
**Handoff:**
```
HANDOFF → /plan
- PLAN_ENDS_AT_RENEWAL_PLAN.md Stage 5: the owner sets the live "mark uncollectible at 30 days" setting (keep "cancel the
  subscription" after the final retry) and reads it back; add the test-mode check that a club with an uncollectible invoice can
  start a new subscription. Stage 4's past-due words follow point 5.
- Owner Bookkeeping's future Stripe-income stage: carry the uncollectible event as a bad-debt line (GST/HST line 107).
HANDOFF → /legal
- Check Terms §8's failed-payment paragraph (docs/agents/legal/drafts/TERMS_OF_SERVICE.md) does not promise collection and
  does not promise forgiveness; it must hold under "forgiven by default, an operator may chase one".
HANDOFF → /accounting
- Re-verify UNPAID_SUBSCRIPTION_INVOICES.md before the first bad-debt adjustment; the return method is a professional's call.
HANDOFF → /marketing
- Past-due and ended-plan wording: "is still due" while retries run; nothing after the end says owed or forgiven.
```
**Supersedes:** nothing. **Relates to:** 2026-08-06 "A cancelled subscription STOPS WORKING, immediately" (the dunning window is
the only grace; unchanged); 2026-10-31 "A cancel or a downgrade takes effect on the RENEWAL DATE" (the ending this entry
covers is the involuntary one).

---

### 2026-11-10 — Board Ready: no new price, band or key; security work is on every plan; Stages 1–7 ride League Plus and both Club bands (Decided; planned, nothing built)
**Status:** **Decided** (owner, 2026-11-10, "agreed", answering the gate recommendation in `docs/projects/active/BOARD_READY_PLAN.md`
§9 "Gates"). **Planned, nothing built.** ~~One item still OPEN: who pays the card fee on a sponsor payment.~~ **Closed
2026-11-22:** see "Who pays the card fee on a sponsor's card payment is the club's OWN choice" (the club pays by default).
**Decision:**
1. **No new price, band or key** for the Board Ready project.
2. **Stage 0 is on every plan and never gated** (security fixes, for example two-step sign-in and the contact-email fix; the
   board security pack and a public Security page). A security fix sold as an upgrade is a trust defect.
3. **Stages 1–7 ride League Plus and both Club bands** (friend requests, group email to coaches, people and documents with
   expiry, custom forms, club events, sponsorships, camps and clinics), following the "plan choice follows what an
   organization runs, never an upgrade lever" rulings (2026-10-08 scheduler, 2026-10-11 permits). The three-plan set already
   exists in code (the venue-library check), and `/billing` reuses it.
4. **Stage 4 forms** reuse the existing custom-questions gate (Tournament Plus and up; League Plus and both Club bands pass by
   rank). The "I have read" consent tick is **never gated**.
5. **Stage 6 sponsorships:** sponsor *display* stays with the public site module. The owed tournament sponsor-display gate
   (see 2026-10-27 "One sponsor list per organization") is decided **together with Stage 6**, not now. Tournament-only
   organizers get display only.
**Was open, ruled 2026-11-22:** who pays the card fee on a sponsor payment. The families-pay default (2026-10-25) does not fit a
business, so sponsorships get their own club-wide choice, "The club pays it" by default (entry 2026-11-22 above).
**Rationale:** `BOARD_READY_PLAN.md` §9 "Gates". Plan choice follows what an organization runs, not a feature an upgrade unlocks.
**Affects:** gates (Stage 1–7 builds); `PLAN_PRICING_FACTS.md` (inclusions line added 2026-11-10). No pricing copy, no
`lib/plan-config.ts` change.
**Handoff:**
```
HANDOFF → /billing
- At each stage's build: reuse the existing three-plan check (League Plus + both Club bands); Stage 4 forms reuse the
  custom-questions gate; Stage 0 and the consent tick are never gated. No new key.
HANDOFF → /plan
- BOARD_READY_PLAN.md §9: gates recorded as ruled 2026-11-10; the sponsor card-fee question and the Stage 6 tournament
  sponsor-display gate stay open owner questions.
HANDOFF → /marketing
- Nothing now. No upsell may present any Stage 1–7 item as a League Plus → Club reason.
```
**Supersedes:** nothing. **Relates to:** 2026-10-08 scheduler; 2026-10-11 permits; 2026-10-27 one sponsor list per organization.

---

### 2026-11-08 — Not offered in Québec for now; checkout declines a Québec billing address (Decided)
**Status:** **Decided** (owner, 2026-11-08, GST/HST Stage 6 owner sheet, O4 = A, as recommended).
**Decision:** FieldLogicHQ is **not currently offered to customers in Québec**. The Terms of Service say so, and the product
makes it true: **checkout declines a Québec billing address** with a plain line. Any existing Québec account (none known) is left
alone. Canada outside Québec stays the market; the US stays as already logged (once the US work is done).
**Rationale:** Québec's Law 25 (privacy) and its French-language rules for standard-form contracts apply from the **first** Québec
customer — French Terms, privacy policy and checkout, plus Law 25's own duties. No Québec customer is on record, and nothing has
been sold anywhere. Saying "not offered" in the Terms while checkout still accepts a Québec address would be a policy the product
does not keep, so the refusal is part of the decision, not a follow-up. Full reasoning: `docs/projects/active/GST_HST_STAGE6_TERMS_PLAN.md`
§3 (ruled block) and backlog L7 in `docs/agents/legal/LEGAL_INDEX.md`.
**Revisit when:** a Québec club or coach asks to buy — that is the trigger to scope L7 (French documents, Law 25) as its own
project, not a reason to sell quietly before it is done.
**Affects:** Terms §1/§2 wording · checkout (the billing-address step) · any sales or demo conversation with a Québec prospect.
Not pricing, plans or gates.
**Handoff:**
```
HANDOFF → /legal
- Stage 6 step 6.1: Terms v0.2 states "not currently offered in Québec" (O4).
HANDOFF → /plan (already in the plan)
- Stage 6 step 6.4: checkout declines a Québec billing address, with a plain line.
HANDOFF → /marketing
- No customer copy promises "across Canada" today (checked 2026-11-08). When marketing next writes a coverage line, it
  must not claim Québec; no rewrite owed now.
```
**Supersedes:** nothing.

---

### 2026-11-06 — Club's headline promise to a president: ONE PLACE THAT PULLS THE WHOLE CLUB TOGETHER; it FOLLOWS the Club release, League Plus carries it too, and the coach's books stay the team's (all Decided)
**Status:** **Decided** for the direction (owner, 2026-11-06, Club Tier Stage 13 expanded: "yes that should be our direction,
record it"). **Open questions 1–3 below RULED by the owner the same day** (see "Ruled"). One item still open: each team's
tournament list (below).
**Decision:** The Club plan is sold to a club president on one promise: **the whole club, synthesized and summarized in one
place** — money, permits and free time, teams, schedules and what is at risk — so the president does not have to assemble
it. The owner's words: *"this summary level reporting and views will be key to sell to club presidents who have to deal with
so much information that they want the ability to have that synthesized and summarized with minimal effort on their part."*
This sharpens the Club segment's existing line in `docs/agents/brand/BRAND_STRATEGY.md` ("the president gets control and
visibility; the coach gets independence and tools") — visibility becomes the headline; it replaces nothing.
**Rationale:** Walked on real screens the same day (journey O6, `docs/projects/active/CLUB_TIER_STAGE13_NAVIGATION_JOURNEYS_PLAN.md`):
the club Overview answers none of ten president questions directly. The finances and this week are one click below it
(Accounting overview, Calendar) with nothing pointing there; free time across permits, what is at risk, players against last
season, and the dome and house league season together are assembled by hand or absent; which tournaments each team entered
is not answerable from the club; each team's budget against spending is withheld by a standing ruling (D1, Ask 4e). The
pieces mostly exist; the synthesis does not. That synthesis is the thing a president buys.
**Open (not decided here):**
1. **Sequencing:** do the missing summary pieces (a free-time view across permits, a club player count against last season,
   each team's tournaments, a whole-club board summary) **gate the Club release**, or follow it? Surfacing what already exists
   onto the Overview is navigation and rides Club Tier Stage 13's ladder either way.
2. **Packaging:** is the summary layer Club-only, or does League Plus (house-league-only clubs, also sold to a president)
   carry the house league half of it?
3. **The team-books boundary (D1, Ask 4e):** a president seeing each team's budget against spending re-opens D1, which keeps
   the coach's books the team's own (the club sees one cash figure). Counterweight to weigh with it: the brand's own promise
   that "the coach gets independence". Each team's tournament list has no ruling behind it — a separate, simpler question.

**Ruled (owner, 2026-11-06, same session):**
1. **It follows the Club release** — it does not gate it. Owner: "it can follow the club release". Surfacing what exists
   onto the Overview still rides Club Tier Stage 13.
2. **League Plus carries it too**, for what a house-league-only club runs. Owner: "i would think that would be good for league
   plus too". Which pieces apply on League Plus is the summary-layer plan's to draw.
3. **D1 is NOT re-opened.** Owner: "disregard this, i was misinterpreted, the club visibility into coaches account is at a good
   place right now, we want to maintain that independence." "Where is each coach with their budget" means **each team's
   standing with the CLUB** — allocated, collected, outstanding, overdue, and the one "Held by the team" cash figure — which
   the club already sees (Accounting › Teams); the summary surfaces that. The coach's own budget and spending stay the
   team's. Reinforces the brand's "the coach gets independence and tools".
**Still open:** each team's **tournament list** (owner's original question "what tournaments are each coach signed up for?").
It lives in each coach's portal, like their books. Asked of the owner whether ruling 3's independence covers it too.
**Affects:** positioning (Club persona, pricing card, `/for-clubs`), roadmap (a summary-layer plan; possibly the Club
release's scope), the demo sandbox's story, Club Tier Stage 13's hub (the president's view is its first tab).
**Handoff:**
```
HANDOFF → /plan: a plan + PM brief for the club's summary layer (a free-time view across permits, a club player count
  against last season, a whole-club board summary, each team's standing with the club on the president's front page, and
  each team's tournaments only if the owner says yes), drawn from O6's walk file. It is sequenced AFTER the Club release
  (ruling 1) and draws the League Plus version too (ruling 2). Coordinate with Club Tier Stage 13 so the Overview's
  navigation half isn't built twice. Never a view into a coach's own books (ruling 3).
HANDOFF → /marketing: record the sharpened Club promise in the brand canon now; change NO customer copy until the summary
  layer exists — a pricing card must not promise a view the product doesn't have (the policy-vs-product rule). When it
  ships: the Club pricing card and /for-clubs lead with the president's view.
HANDOFF → /demos: when the summary layer ships, the demo club's tour opens on it (a release-cycle decision for /demos).
HANDOFF → /strategy (owner): each team's tournament list — does ruling 3's independence cover it?
```
**Supersedes:** nothing.

---

### 2026-11-06 — League Plus goes on sale at the same time as the Club release; whether the free League floor should exist at all is OPEN, leaning remove
**⚠ Free-floor clause SUPERSEDED by 2026-11-19 "The free League plan is RETIRED for good…"** (the timing ruling stands).
**Status:** **Decided** for the timing (owner, 2026-11-06, in the Stripe set-up session: "league plus will go on sale at the same time as the club release since all of its functionality will be available"). **Proposed / open** for the free floor (owner: "we will need to talk about the need for the free league, i am thinking we don't need it and just keep the paid offering"): not ruled; no change is made to the floor.
**Decision:** League Plus ($89 / $890, unchanged) is purchasable from the Club release, not before and not separately from it. The free League floor (1 season / 1 division / 8 teams, internal key `league_starter`) stays as it is until its own conversation; the owner's lean is to drop it and keep the paid offering only.
**Rationale:** The "parked pending a full capability evaluation" status of 2026-07-28 rested on League not yet being complete; the owner's view is that its functionality will all be available at the Club release, so it ships with Club.
**Affects:** plan gating (League Plus's gate flips with the Club release runbook), pricing and persona copy, the Stripe target (League Plus's prices stay active), and, if the floor is dropped, the free-plan inclusions, the pricing page and the League signup path.
**Handoff:**
```
HANDOFF → /billing: League Plus joins the Club release runbook's gate flip (Stage 8 of the Club readiness plan); nothing changes now.
HANDOFF → /marketing: League Plus pricing and persona pages move from early-access to on-sale wording at the release, not before.
HANDOFF → /strategy (owner conversation, not yet scheduled): the free League floor: keep or remove. If removed, a decision entry with what happens to any existing free League workspace.
```
**Supersedes:** **narrows** "2026-07-28 — League & Club: the managed early-access cohort is WITHDRAWN; League is parked pending a full capability evaluation" for League Plus's timing only. The floor's parking stays until ruled.

---

### 2026-11-06 — Stripe set-up order: write the target, clean TEST, make LIVE match, then test end to end; done before Club goes on sale, with a first-paying-customer tripwire (Decided; the target list itself is Proposed)
**Status:** **Decided** for the order, the deadline and the tripwire (owner, 2026-11-06, in the Plans & pricing Stage 0 session, agreeing with Claude's recommendation: "agree with your recommendations"). **The target list below: CONFIRMED by the owner 2026-11-06** (prices and amounts "match"; League Plus stays active; names accepted; retired products to be deleted, see the rows; League Plus's timing is the entry just above). Still owed before the cleanup: the owner's live audit result (the Nov 5 read output is not in the repo), and a production check that nobody is on the retired products (see the retired row).
**Decision:**
1. **Order.** (a) Write the target down; (b) clean the Stripe TEST sandbox until it equals the target (no old plans or prices, everything named as expected, every webhook carrying the expected events); (c) confirm test with the read-only audit; (d) the owner makes LIVE match, in the Stripe dashboard (Claude never changes a Stripe setting); (e) end-to-end testing, including the first live "Payment method & invoices" press and a live purchase, then cancel and refund. This replaces handling the four live webhook events (O3), the first live portal press (O6) and the Nov 5 findings one at a time.
2. **Deadline: all of it is done before Club goes on sale** (the owner's own 2026-11-03 line), not "when these projects are done".
3. **Tripwire: the first real paying customer on a live subscription pulls O3 and O6 forward**, ahead of the rest. Coaches Portal and Tournament Plus already sell on production, so without it a real customer's first portal press shows "Billing portal is not configured" and a live dispute is not recorded by us (Stripe still emails the account owner).
4. **Which side is right (Proposed): the live Stripe account is right, the audit's expected list is stale.** Read from the code: `scripts/audit-stripe-billing.mjs` still expects Club at $179 / $1,790, has no Club · Association slot, and expects "team add-on" ($29 / $290) and "Additional Rep Team" ($19 / $190) to be active. Each is superseded by a logged decision: Club repriced to $219 / $2,190 and the upper band $379 / $3,790, both bands' live Stripe prices wired 2026-06-24 (Facts doc, plans table; `lib/plan-config.ts`); the per-team meter and the org-billed team add-on are retired ("2026-06-22 — Coaches Portal: include the whole coaching staff in Club; retire the per-team meter"; the webhook keeps a legacy branch only so an existing add-on subscription still resolves). **So inactive team add-on and rep-team products are the correct live state, and live Club prices at $219 / $2,190 are correct.** The audit is what changes.
**The target (Proposed), reconciled to the Facts doc and `lib/plan-config.ts`; amounts in CAD, tax-exclusive, one product per plan with a monthly and a yearly price:**

| Plan | Monthly | Yearly | State in Stripe |
|---|---|---|---|
| Tournament Plus | $39 | $390 | active |
| Premium Coaches Portal (internal key `team`) | $29 | $290 | active |
| League Plus | $89 | $890 | active (goes on sale WITH the Club release, owner 2026-11-06; the gate stays off until then) |
| Club | $219 | $2,190 | active |
| Club · Association (internal key `club_large`) | $379 | $3,790 | active |
| Org-billed team add-on ($29 / $290), Additional Rep Team ($19 / $190) | | | **gone: deleted in Stripe (test and live), their slot rows removed** (owner 2026-11-06: nobody is or ever was on them in production, and they predate the final product shelf; starting fresh is cleaner). **Condition:** a production check confirms zero use first (no workspace on the add-on billing mode, no subscription on either price); where Stripe refuses a delete because a price was used, it is archived instead. Retiring the legacy add-on code in the billing webhook is a separate, later clean-up. |
| Free plans (Tournament, League floor) | | | **no product, no price** |

   - **Names a customer reads** (on Checkout, invoices, receipts and the portal) must follow the naming canon: "Premium Coaches Portal", never "Coaches Portal Premium" (the audit's accepted-name list currently allows it), "League Plus" (the audit expects "League"), "Club · Association". The exact product names are `/marketing`'s to write. Any product still named from the old list is renamed, not recreated.
   - **Price slots:** each plan and cycle in `stripe_prices` points at exactly one active price of that amount and interval; the test environment's slots at test prices, production's at live prices; lookup keys are NOT part of the target (owner 2026-11-06: the app never reads them, and Stripe would not keep them when the owner tried to set them; the audit no longer checks them).
   - **Webhooks (billing endpoint, www host):** the 17 events the audit lists (corrected 2026-11-06 from eleven; see the audit results below; **now 20, with the three credit-note events, see 2026-11-23**), one enabled endpoint, no stale or duplicate endpoints. The two Connect endpoints for family payments get their own written list in the same pass (their events are not in this record).
   - **Rows the target OWES, filled in when their own work lands** (owner 2026-11-06: they belong in the target, and this is where they are tracked, not a separate list): tax settings and a tax code on each product (GST/HST Stage 2, `/accounting`); any USD price (none decided); the written event list for the two Connect (family payments) endpoints. The cleanup does not start until the tax rows are filled, which is why it follows the tax work.
   - **One name everywhere (owner 2026-11-06, "the more important thing"):** a plan has one name across the portals, marketing, the help and Stripe. The plan's label in `lib/plan-config.ts` is the source, and the audit script reads the expected Stripe product name from it, so a rename there is caught in Stripe.
**First audit results, 2026-11-06 (owner ran live; Claude ran the test sandbox, read-only):**
   - **Live: prices are right.** All five paid plans' ten prices are active and match the target (Club $219 / $2,190, Club · Association $379 / $3,790); no stray active prices; the billing endpoint is enabled; charges, payouts and branding are fine. **Four things to fix in live:** (1) the billing endpoint lacks the four dispute and refund events (O3); (2) the Premium Coaches Portal product is named "FieldLogicHQ - Coaches Portal Premium", the name the canon forbids, and it is shown to buyers (this plan already sells); (3) our price book's own label for it reads "FieldLogicHQ - Team" and for League "FieldLogicHQ — League" (a staff-screen label, same one-name rule); (4) Club and Club · Association prices have no lookup key (a tidy-up the app does not read). Plus: the four retired prices are still active, and the portal settings do not exist in live yet (O6).
   - **Production zero-use check: nobody is on the retired products** (0 workspaces on the add-on billing mode); the four live slot rows still point at the four retired prices. The Stripe dashboard's own subscription count on those two products is still to be eyeballed before deleting.
   - **Webhook event list CORRECTED to 17** (the original seven, the four dispute/refund events, `payment_method.attached` / `.detached`, which keep a customer's card on file, and `invoice.paid` / `.voided` / `.marked_uncollectible` / `.finalized`, which carry a club's own Stripe-fees invoice; the first list, and the audit's, left the last six out; the setup guide's Step 5 already had them). Live therefore lacks those six as well as the four dispute/refund events: **ten events to add in live**. Test matches the 17 and also sends `invoice.payment_action_required`, which the guide does not list (harmless; the audit flags it as an extra). *(An earlier note of the same day called the invoice events unhandled; wrong, the webhook routes any invoice event carrying the fee-invoice marker.)*
   - **Live has ONE webhook endpoint (billing).** Test also has the Connect (family payments) endpoint, with 12 events: that is the written template for the live Connect endpoint, which is created when family payments go live, not before.
   - **Test sandbox has a real defect: the League YEARLY slot points at a MONTHLY price** (the audit's only test-side price failure); test also has the old "Team" and "League" product names and the four retired prices active (blank lookup keys were also reported then; that check was removed the same day).
**Rationale:** Test and live are two separate Stripe accounts that have drifted for weeks (many changes in test only, per the owner's 2026-11-03 ask). Fixing live pieces one at a time against an audit that is itself out of date would copy the drift into live. Cleaning the cheap, reversible environment first and then mirroring it is lower risk, and doing the end-to-end tests last means they run once, against the final set-up. The deadline is tied to Club going on sale because that is when the retired products and the Club prices start to matter; the tripwire exists because the "no customers yet" assumption is the only thing making the delay safe.
**Affects:** the Stripe test-to-live reconciliation (R) in `STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md`; Stage 0's O3, O6 and O12/O13 in `PLANS_PRICING_STAGE0_BUILD_PROMPT.md`; the audit script's expected list; no price, plan name, band, gate or limit moves, and `lib/plan-config.ts` is untouched.
**Handoff:**
```
HANDOFF → owner: confirm the target above (or correct it). To close the live question, run the read-only live audit (node scripts/audit-stripe-billing.mjs, live keys) and paste the result; Claude does not read live Stripe.
DONE 2026-11-06 (owner's go, in conversation): the audit script's expected list now matches the target (Club $219/$2,190, Club · Association $379/$3,790 added, add-on and rep team checked as ARCHIVED, canon product names, the eleven events), plus two cleanup finders (active prices no slot uses; every other webhook endpoint listed) and a --webhook-url option for auditing the test sandbox. Report-only; not committed yet. Its product-name list is the one place to change when /marketing's names are final.
HANDOFF → /marketing: nothing owed on Stripe product names: the owner accepted the plan labels (Tournament Plus, Premium Coaches Portal, League Plus, Club, Club · Association) on 2026-11-06 and wants ONE name across portals, marketing, help and Stripe. /marketing's job is to catch any surface still using another name.
HANDOFF → /accounting: product tax codes in the target once GST/HST Stage 2 is built.
HANDOFF → /billing: nothing now (no gate or price config moves).
```
**Supersedes:** nothing. **Narrows** the Stripe plan's item R (adds its order, deadline and tripwire) and Stage 0's O3 / O6 (they ride R).

---

### 2026-11-06 — A parent account is a person, not an organization member (Decided)
**Status:** **Decided** (owner, 2026-11-04, Club Tier Stage 14 drawings, Ask 14, ruled A "as recommended": "Rule P3 yes: a parent account is a person, kept clear of the one-home-organization rules"; logged here 2026-11-06). Records the ruling on **P3** of "2026-10-29 — The end state is an app where everyone signs in"; nothing else in that entry is ruled by this.
**Decision:** A parent account is a **person**, not a member of an organization. It stays clear of the one-home-organization rules, so a parent can hold children at two clubs, or at a club and a standalone team, without those rules colliding.
**Rationale:** The child record belongs to the club; the parent does not. Raised on the Stage 14 drawings (Ask 14, `CLUB_TIER_STAGE14_DRAWINGS.html`) because the parent link now hangs on the child and would otherwise collide with the one-home rule. Built that way in Stage 14 S6 (the parent link points at the child, mig 445; owner walk §467 passed 2026-11-05); S6 does not make the link depend on an org membership.
**Affects:** roadmap only. The guardian tier stays switched off; no plan, price, gate or capacity band moves. Signed-in family accounts Stage 4 inherits the rule.
**Handoff:**
```
HANDOFF → /plan: Signed-in family accounts Stage 4 (the invitation at team placement) designs a parent sign-in as a person, with no organization membership and no one-home-organization check.
HANDOFF → /marketing, /billing, /docs: nothing — no customer copy, gate or help article changes with this ruling.
```
**Supersedes:** nothing. **Narrows** "2026-10-29 — The end state is an app where everyone signs in": its **P3** moves from Proposed to Decided here. **P1, P2, P4, P5, P6 and the Open list stay as they were** (P2 is reinforced by the 11-04 entry; P4 was removed by "No lawyer is a launch gate").

---

### 2026-11-04 — No lawyer is a launch gate: the two Canadian-counsel gates (online payments in production, the guardian tier) are removed (Decided)
**Status:** **Decided** (owner, 2026-11-04, in the session that built the `/legal` agent: "you can remove the canadian lawyer
gates as well, we can deal with that later").
**Decision:**
1. **Online payments in production no longer wait on counsel's sign-off** (the RPAA / FINTRAC / payments-terms brief).
2. **The guardian tier no longer waits on the PIPEDA / CASL counsel review.**
   The subscription Terms of Service (GST/HST plan Stage 6) no longer wait on a lawyer either: `/legal` drafts them and the
   owner approves them.
3. With the 2026-10-31 entry (T6 accountant, U5 US lawyer), **no professional review holds a launch.** Legal review is
   deferred, not cancelled: the questions stay open in the `/legal` backlog (`docs/agents/legal/LEGAL_INDEX.md` L3–L6).
**Not changed by this ruling (facts, checked 2026-11-04):** both features are still **off**. Live payments are locked in
code and the guardian tier by a setting; nothing was switched on. Each still shows placeholder wording — the payments
terms clubs agree to ("counsel to write") and the guardian consent text ("pending counsel review") — so each needs real
wording (`/legal` drafts it) and an owner decision to switch on. Public copy still promises payment collection only once it
ships (2026-10-19 "Marketing claims only what ships"), now that the counsel gate no longer supplies that reason.
**Rationale:** owner's call — pre-revenue, nothing sold; the review can come later.
**Exposure the owner carries (from `/legal`, not ruled):** whether FieldLogicHQ must register as a payment service provider
under the federal retail payments law is unresearched and carries statutory penalties; `/legal` suggested researching it
(backlog L4) before payments go live in production.
**Supersedes:** the counsel-gate clauses only (every other part of these entries stands) in: 2026-10-31 family account at
team placement (HANDOFF → COUNSEL); 2026-10-29 end state (P4 critical path); 2026-10-27 out-of-country card; 2026-10-26 comp
covers subscription only; 2026-10-26 returned bank debit; 2026-10-25 who pays the processing fee; 2026-10-19 Club release
(counsel sign-off as the release gate); 2026-09-12 family link and follower tier removed; 2026-08-01 family chat cut
(guardian switch turned on by a counsel entry); 2026-07-28 facilitated payments (counsel as the hard launch gate). Also the
note on 2026-10-31 T6 that "does not change the separate lawyer gate".
**Handoff:**
```
HANDOFF → /plan
- Gate statements in active plans marked superseded 2026-11-04 (GST/HST, Stage 12 payments, Club readiness, signed-in family,
  facilitated payments scoping, Chunk D counsel packet).
HANDOFF → /legal
- Draft the real payments terms (L3) and guardian consent wording (L5) — each switch now waits on them, not on a lawyer.
HANDOFF → /billing
- Nothing to flip. The live-payments lock and the guardian setting stay off until the owner switches them on.
```

---

### 2026-11-04 — Bank reconciliation rides Accounting (Club) and the Premium Coaches Portal's Ledger (everywhere); no new key, no add-on (Decided)
**Status:** **Decided** (owner, 2026-11-04, Bank reconciliation ask **B11 = A**, pasted back with no notes; option A was `/strategy`'s proposal the same day). **Not built:** the project is planned, drawn and its drawings approved (R0, 2026-11-04); build stages R1–R7 follow. Plan of record `docs/projects/active/BANK_RECONCILIATION_PLAN.md` §4 B11.
**Decision:**
1. **Club side: part of Accounting** (Club and Club · Association, `module_accounting`). No new feature key, no add-on, the same per-person Accounting access.
2. **Coach side: the Premium Coaches Portal, everywhere** (standalone Premium and Club-included alike), riding the Ledger. No new key. The Basic (free) portal stays on its fee list, **with no tease**.
3. **The Club plan's difference is the club-wide view** of every team's "bank checked through" mark (Teams tab), not whether a team can check.
4. No price, plan name, band, SKU or `lib/plan-config.ts` change.
**Rationale:** a bank check is part of keeping the books, so it belongs where the books already are. Gating the coach half to Club-included teams only would take a core money job away from the paid standalone portal, which was sold on money, and would sharpen the open Premium → Club price-step concern (2026-10-30).
**Affects:** packaging (one more inclusion each for Accounting and the Premium portal's Ledger); `PLAN_PRICING_FACTS.md` (coach Ledger inclusions bullet added, a gap found, not drift; change-log line added); marketing truth (below).
**Marketing truth (2026-10-19 entry, still binding):** "payment reconciliation" / "bank reconciliation" stays off all Club copy until the project's owner walk (R7) passes. Checked 2026-11-04: the pricing copy appendix and pricing section carry no such claim. Three overclaims found by the plan (§2) are **still live** and are routed below.
**Handoff:**
```
HANDOFF → /marketing
- At R7 (after the walk passes): "bank reconciliation" back into the Club copy (pricing section, Club plan article, homepage,
  in-app plan list, PRICING_PAGE_COPY.md); the coach Premium list may name it then too. Never on the Basic portal (no tease).
- Now, independent of this project (they break the 2026-10-19 rule today): onboarding "track invoices"; the marketing email
  default "team invoicing"; the module catalog's "reconciliation workflows" (check first whether the feature matrix reading it
  is public).
- The plan §5 word drafts and the "reconciliation" collision on the coach Money hub, once per build stage.
HANDOFF → /billing
- Nothing to flip: the Bank tab is gated by the existing Accounting module and the coach Bank view by the existing Ledger
  (Premium) entitlement, server side. Confirm both at R2/R5; absent, never disabled, on Basic.
HANDOFF → /plan
- BANK_RECONCILIATION_PLAN.md §4 B11: logged 2026-11-04.
```
**Supersedes:** nothing. **Relates to:** 2026-10-19 "Marketing claims only what ships"; 2026-10-30 Premium → Club in place.

---

### 2026-11-04 — House League 9f: Start next season rides house league as a whole; the parked free League floor is excluded, as the tournament's Reuse this setup is (Decided)
**Status:** **Decided** (owner, 2026-11-04: "i accept the proposal"; recommended by `/strategy` the same day on House League 9f·16, which the owner had flagged for `/strategy`). **Not yet built:** the 9f-2 build gates nothing beyond house league itself today, so the server-side check below is owed to `/billing`.
**The question:** is *Start next season* a paid-plan feature? It is the "Start from" choice in the New season window. It copies a season's settings, age groups with born years moved up, team names and colours, and practice settings. It never copies families, money, ratings, games or club time.
**Recommendation:**
1. **It rides house league as a whole: League Plus, Club and Club · Association, identically.** No new price, band, SKU or plan name.
2. **Never an upgrade lever between League Plus and Club**, the same as the scheduler (2026-10-08), permits (2026-10-11) and game day (2026-11-02). No copy may offer it as a reason to move up.
3. **No new feature key: it reuses `tournament_cloning`**, the key behind the tournament's *Reuse this setup*. That key sits at `tournament_plus`, and League Plus and both Club bands pass it by the rank ladder (its own upgrade line already names "League Plus, and Club"). This is the same move as the rainout reusing `bulk_reschedule` (2026-11-02).
4. **The free League floor (held, flag off) is excluded by that key**, because it sits on `plan_id='tournament'`. That matches the tournament's own line: the free Tournament organizer may start next year (2026-10-10, one at a time) but not from last year's setup, which is a Tournament Plus convenience. Under 9f·5 (logged below), a free League organizer may also start next season once the old one is finished. They type it in themselves.
**Rationale:** the copy is a convenience for a *returning* organizer. It is not the tool that runs a season, so the line the tournament side already draws between free and paid fits it exactly. Withholding it from League Plus would make the paid house-league plan feel half-built at the one moment a club comes back every year. ⚠ **Pre-revenue hypothesis:** League Plus is parked (2026-07-28) and has never been sold. The free-floor half matters only if the floor un-parks.
**The tradeoff:** the free floor's job is acquisition, and a returning free organizer re-typing four age groups is friction at the very moment they decide to stay. The other way (include it on the free floor) is defensible. It would break the symmetry with the tournament's Reuse this setup, which the owner has kept at Plus. Rule it at floor un-park if not before.
**Affects:** the 9f-2 build (one server-side check reusing an existing key); `PLAN_PRICING_FACTS.md` only once ruled.
**Handoff (ruled 2026-11-04; the check and the Facts line are owed):**
```
HANDOFF → /billing
- 9f-2: the Start from route and window check `tournament_cloning` server side (absent for a plan without it, never disabled). No new key. Facts doc inclusions line + drift check in the same unit of work.
HANDOFF → /marketing
- Nothing now. At floor un-park: the `tournament_cloning` upgrade line reads for a tournament; reword it for a house league. Never present Start next season as a League Plus → Club reason.
HANDOFF → /plan
- HOUSE_LEAGUE_STAGE9_PLAN.md §0j 9f·16: ruling recorded 2026-11-04.
```
**Supersedes:** nothing. **Relates to:** 2026-11-02 game day (same shape); 2026-10-10 one at a time (Reuse this setup stays Plus); free League floor (Proposed, held).

---

### 2026-11-04 — House League 9f·5: on the free League floor, a FINISHED season no longer holds the one season (one at a time, as the tournament)
**Status:** **Decided** (owner, 2026-11-04, House League 9f paste-back, 9f·5: *"Yes: getting-ready, open and running seasons hold the one slot; a finished season holds nothing; Reopen checks the same limit (as the tournament ruled 2026-10-10)."*). **Built `9e6795518` (9f-1), 2026-11-03** on dev: `lib/league-season-slot.ts` is the one count, read by Create season, the Reopen window and the status PATCH; the refusal words are the 9f copy §6; help synced; `PLAN_PRICING_FACTS.md` line 118 updated (`013cb7ad0`). The handoffs below are done. Owner walk §449 owed. **Dormant:** the free League floor is held with its flag off, parked since 2026-07-28. No organization meets this rule today.
**Decision:**
- On the free League floor (`league_starter`, "1 season"), only a **getting-ready** (draft), **registration open / closed** or **running** (active) season holds the one season. A **finished** season (completed, or archived until 9f-1 retires Archive) holds nothing.
- **Reopen** (finished → running) is refused at the limit, in words, before the tap, like the tournament's Reopen.
- Last year's season stays listed and readable: admin shelf, switcher, public Past seasons (9f·15). A free club starts next year without taking anything down.
- **Unchanged:** the count ("1 season / 1 division / 8 teams"), every price, plan name, band, SKU and feature key. `lib/plan-config.ts` values do not move.
**Rationale:** the 2026-10-10 tournament reasoning, applied to house league. Today's rule never forced an upgrade: a free club could always archive and carry on free. Its only real effect was that the club paid for next year with a hidden step, and the refusal misdescribed it ("one active season" while counting finished ones). 9f-1 retires Archive (9f·4), so without this change a free club would have **no way at all** to start a second season. **Tradeoff, as on the tournament side:** it gives up the one upgrade prompt that fires by itself for a returning free club. Pre-revenue hypothesis; revisit with the first real season's conversion data.
**Affects:** the free-floor season count and its refusal; Reopen's limit check (it has none today); `PLAN_PRICING_FACTS.md`'s free-floor line (updated this session: Decided, not built).
**Handoff:**
```
HANDOFF → /billing
- 9f-1: the free-floor season count = draft + registration_open + registration_closed + active (not completed, not archived), at season create AND at the status change into a live state (Reopen). Refusal words come from the 9f /marketing pass. Facts doc line to "built" + drift check in the same unit of work. No plan-config value moves.
HANDOFF → /marketing
- The 9f words pass: the free floor's refusal (it must stop saying "active" while counting finished seasons, and say Complete frees the season). Dormant copy while the floor is parked; write it, ship it with 9f-1.
HANDOFF → /docs
- At 9f-1, only if a house-league help answer says archiving frees the free season (check, don't assume).
HANDOFF → /plan
- Done: HOUSE_LEAGUE_STAGE9_PLAN.md §0j records 9f·5 as ruled (2026-11-04).
```
**Supersedes:** nothing (the free floor's occupancy was never logged). **Relates to:** 2026-10-10 one at a time (the tournament precedent); 2026-07-28 League park (the floor stays held, flag off; nothing here un-parks it).

---

### 2026-11-03 — Promotions stay record-only: a promotion in Plans & pricing gives no customer a discount, and its coupon is never created in Stripe (Plans & pricing Stage 1, Part 1, option A)
**Status:** **Decided** (owner, 2026-11-03, Plans & pricing Stage 1 Part 1, option A). The screen's wording and a build guard were made the same day (`tests/unit/promotions-record-only-guard.test.ts`).
**Decision:** Promotions stay **record-only**. A promotion in Plans & pricing gives no customer a discount, and its coupon is never created in Stripe. **Enforcing promotions is a future stage of its own**, taken only after a ruling on how a discount stacks with operator free time, Founding Season comps and the Club trial, and then an `/accounting` review. **Founding Season, operator free time and the Club trial are not promotions.**
**Rationale:** a staff member could set a promotion to Active and believe customers were getting a discount; no checkout reads the table. The owner chose to make the screen impossible to misread rather than to build enforcement now. Enforcement is not a small change: it needs a stacking rule against three mechanisms that already give money away, and a change to what FieldLogicHQ charges goes through `/accounting`.
**Affects:** the Promotions section of the staff Plans & pricing screen and its help article (wording only, done); no checkout, price, plan name, band, gate or Stripe configuration.
**Handoff:** none outstanding. If enforcement is ever wanted: `/strategy` for the stacking rule, `/accounting`, then `/plan` for a stage of its own (`STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md`, "Promotions: record vs enforce", option C), editing the guard test in the same change.
**Supersedes:** nothing. **Relates to:** 2026-10-31 "How a price change reaches customers", item 5 ("Promotions are labelled record only"), which it makes a standing ruling rather than a label; 2026-09-07 Founding Season 2027 (not a promotion in this sense).

---

### 2026-11-03 — Tournament branding is a logo, colours and type: the home-screen icon is always FieldLogicHQ's; the custom app name and the tournament hero banner are retired (Public tournament pages Stage 8)
**Status:** Decided (owner, 2026-11-03; the icon in the owner's words: "always use the FieldLogicHQ logo"; Stage 8 plan asks A to D "agreed")
**Decision:**
1. **The installed-app / "Add to Home Screen" icon is ALWAYS the FieldLogicHQ logo** for every plan, a tournament's pages included. Checked in the code the same day: the installed app's manifest has been FieldLogicHQ-only since the 2026-07-11 ruling (the per-tournament manifest is a redirect), so the only thing this removes is the per-tournament **iPhone** icon (an `apple-icon` route that still composited a tournament's or organization's logo) and its settings: **App name, icon colour, logo size**. No public page reads the app name.
2. **The custom app name is retired** (the 2026-07-11 ruling kept it as part of a "branded space"). **The tournament hero banner is retired** (the new public look never shows it). **Dark/Light, card style and a per-tournament font list are retired** (the Look card's colour and type replace them; Stage 1a Asks 9 to 13, ruled 2026-10-27 and 2026-11-02 in the public-tournament plan, already moved them there).
3. **What Tournament Plus branding is after this:** the tournament's logo, its colours and its type (the Look card), shown in the tournament's own space inside the one app, plus the QR/link on-ramp. **No price, tier, capacity or feature-key change** (`advanced_tournament_branding` keeps its key and its plan).
4. **The dead columns are NOT dropped at the flip** (stop reading and writing them; drop later through `/db`, which owns the irreversible step). **The icon change ships WITH the Stage 8 flip release**, not on its own.
**Rationale:** the product is now one branded ecosystem where one app reaches many teams and tournaments, not a stand-alone tournament builder: the icon on the phone is the platform's, the tournament's brand lives inside it. This finishes what 2026-07-11 started (its icon half was never completed for iOS, and its "keeps custom name and hero" half is what this reverses). A control that saves a setting nothing shows is a dead control. Plan: `docs/projects/active/PUBLIC_TOURNAMENT_STAGE8_PLAN.md` (§2, §6).
**Affects:** the Branding page (the App icon card, App name and Hero banner go), the Branding API, the iOS icon route, the in-app help guides, the Plan & pricing facts line for the 2026-07-11 reframe, and the lock line on the Branding page. Roadmap: Stage 8's Parts 1, 4 and 5.
**Drift check at logging (2026-11-03):** (a) `PLAN_PRICING_FACTS.md` line "Tournament branding reframe (unified app, G1)" still promised **custom appName**: corrected in the same unit of work. (b) `lib/invite-only-words.ts` `LOCK_WORDS.branding` ("Your logo, theme, banner and fonts on this site") is the OLD-look lock line; `brandingLook` ("Your logo, colours and type") is already the new one: the old one goes with Stage 8 Part 4, no copy change before. (c) `lib/plan-config.ts`, `lib/plan-features.ts`, `PRICING_PAGE_COPY.md` and the pricing page carry no icon, app-name, banner or font promise: no drift. (d) The in-app help (`lib/help-content/tournaments.tsx`) still describes the branded icon, app name, hero banner, font and card style, and `org.tsx` says each tournament picks its own card style: real drift, fixed by `/docs` at Stage 8 Part 5, not before (it is accurate until the flip ships). (e) `lib/release-notes.ts` entries are history: untouched. (f) Entries 2026-10-12 ("fonts, theme and the app icon") and 2026-07-11 are history: left as written, the 2026-07-11 status carries a pointer here.
**Drift check at Stage 8 Part 5d (2026-11-04, `/strategy`):** (b) **closed:** `LOCK_WORDS.branding` is deleted (Part 4b, `72cd94a46`). `brandingLook` ("Your logo, colours and type on this site") is the only branding lock, read only by the tournament's Public site page. One record still quoted the old line, `PRICING_PAGE_COPY.md`'s free-plan lock-line list: struck through with a pointer to the current words (a record fix, no new copy). (d) **closed by Part 5c:** the Branding, "Built on", app-icon (now "No: always FieldLogicHQ's", anchor kept) and public-site-preview guides, the Rules & resources Layout line, the setup wizard's two "Branding" pointers (the page's menu name is **Public site**) and `org.tsx`'s card-style line all describe logo, colours and type. A build guard keeps the old promises out (`public-tournament-stage8-branding-page.test.ts`). `PLAN_PRICING_FACTS.md` "Tournament branding reframe": "not yet built" → built on `dev` with its anchors; release state points at the release-history record. (c) re-checked: `plan-config.ts`, `plan-features.ts` and the pricing page carry no icon, app-name, banner or font promise. **No price, plan, gate or feature key moved.**
**Handoff:**
```
HANDOFF → /docs (Stage 8 Part 5c, with the flip)
- Branding + "public site preview" guides: remove the branded icon FAQ, the App icon / App name / Hero banner / Font / Card style / Dark-Light paragraphs; describe the Look card (logo, colours, type) and "your own branded space in the app + your own QR/link, never your own app"; the club guide's "each tournament picks its own card style" line goes.
HANDOFF → /marketing
- Nothing now: no customer-facing marketing copy promises the icon or app name (checked). If a persona or pricing page is later written for Tournament Plus branding, it says logo, colours and type, never an icon or an app name.
HANDOFF → /billing
- None: no gate, price or feature-key change.
HANDOFF → /plan
- Stage 8 plan Part 5: record this entry as the authority for the icon and the retired controls; Part 5d is this logging.
HANDOFF → /db (later, not at the flip)
- Drop `icon_bg_color`, `app_name`, `app_icon_scale`, `color_mode`, `theme_card_style` and the tournament hero banner column once nothing reads them; the dictionary keeps them until then.
```
**Supersedes:** **in part** the 2026-07-11 "Unified app RATIFIED … per-tournament branded app icons RETIRED (G1)" entry: its "keeps theming, hero, custom name" is narrowed to logo, colours and type; everything else in it stands.

### 2026-11-02 — House League 9e (standings, coach scores, rainout) carries no gate of its own: it rides house league as a whole (Decided)
**Status:** **Decided** (owner, 2026-11-02, in chat: "accepted" to the recommendation below, as written; the same reply confirmed the family email's unreviewed club line is OK). Nothing built. Points 3–4's free-floor consequence takes effect only if the free League floor un-parks (still held, flag off), as with the scheduler (2026-10-08).
**The question, re-framed:** 9e·15 asked for "plan-gating like the tournament's Rain delay (Tournament Plus)". That rule draws a line between the *free Tournament plan* and *Tournament Plus*. House league has no free tier on sale: its lowest paid plan is **League Plus**, and the existing rain-delay key (`bulk_reschedule`, `tournament_plus`) already passes League Plus, Club and Club · Association on the rank ladder. So on every plan that can be sold today the answer is "included"; the only live question is the held free League floor.
**Decision:**
1. **Standings (the sport's table, the per-division Show standings switch, the coach's one-line standing), coach score entry/reporting, and the Rainout button all ride house league as a whole: League Plus, Club and Club · Association, identically.** No new feature key, no price, band or SKU change.
2. **Never an upgrade lever between League Plus and Club** — same rule as the scheduler (2026-10-08) and permits (2026-10-11), and the brand tier rule ("League is a peer of Club, not a stepping stone"). No copy may offer any of the three as a reason to move up.
3. **The Rainout button reuses the existing `bulk_reschedule` key** rather than inventing a house-league one. Paid plans pass it by the ladder; a free League floor org sits on `plan_id='tournament'` (rank 0) and is excluded for free, matching the tournament's line ("free keeps one-at-a-time edits; only the bulk convenience is paid", 2026-07-07). Standings and coach scores stay **included on the floor** — a season that cannot show a table or record a score is not "a first house-league season".
4. **Free League floor stays Proposed/held (flag off).** Nothing here un-parks it. At un-park, `/marketing` fixes the upsell line for `bulk_reschedule` (it names Tournament Plus) and the owner confirms point 3.
**Rationale:** Plan choice follows what an organization runs, not a feature an upgrade unlocks (2026-10-08). All three features are core to *running* a season, so withholding them from the paid house-league plan would only make League Plus feel half-built. Rainout is the one bulk convenience with a precedent line, and reusing its key keeps tournament and league consistent with zero new gating code. ⚠ **Pre-revenue hypothesis:** League Plus has never been sold (parked 2026-07-28); no customer has asked about any of this.
**Affects:** the 9e-2 (rainout) and 9e-3 (coach scores) builds — **no plan, lock or upgrade wording in either**; `PLAN_PRICING_FACTS.md` inclusions line added 2026-11-02.
**Handoff:**
```
HANDOFF → /billing
- Rainout route checks `bulk_reschedule` (server side, like every gate); standings and coach-score routes check house league only. No new key. Facts doc inclusions line DONE 2026-11-02; drift check at the 9e-2 build.
HANDOFF → /marketing
- Nothing now. At floor un-park: reword the `bulk_reschedule` upsell for a house league; never present standings/scores/rainout as a League Plus → Club reason.
HANDOFF → /plan
- HOUSE_LEAGUE_STAGE9_PLAN.md §0i: 9e·15 recorded as ruled (done 2026-11-02).
```
**Supersedes:** nothing. **Relates to:** 2026-10-08 scheduler; 2026-10-11 permits; 2026-07-28 League & Club park; free League floor (Proposed, held).

---

### 2026-10-31 — Subscriptions do not wait for family payments: the "launch together" rule is dropped; Coaches Portal and Tournament Plus stay on sale and any tax owed before tax is built comes out of the owner's own revenue (Decided)
**Status:** **Decided** (owner, 2026-10-31, in chat: "agreed except tournament plus and coaches portal are already on sale, if anyone
signs up before we add tax on top I will just pay it out of my revenue so it is not a blocker"). Closes sequence item
"launch together" on https://claude.ai/artifact/Kua6RAqMA7ChA7QBTNE63a.
**Decision:**
1. **No subscription is held back for family payments.** The Revenue readiness rule of 2026-10-23 — "this launch requires BOTH
   Gate A (subscriptions) and Gate B (registration payments)", read as no Canadian subscription on sale until family payments
   work — no longer stands. Gate A and Gate B stay separate verification gates; neither holds the other's sales.
2. **Coaches Portal and Tournament Plus are already on sale in production and stay on sale.** If someone buys before tax is
   built, FieldLogicHQ owes the tax on that sale and the owner pays it out of their own revenue. The owner judged the amount
   small; it blocks nothing in the billing, tax or pricing work.
3. **A plan that depends on family payments is held by its own plan** — today that is Club (online payments and Stage 12) —
   not by a company-wide rule.
4. **For a plan not yet on sale, correct tax, a buyer location and the Terms remain the gate** (GST/HST Stages 1–3 and 6).
   Item 2 is an exception for the two plans already selling, not a loosening of that gate.
**Rationale:** the old rule predates the owner's own launch of the two coach-side plans and contradicted production. Neither
plan involves family payments, so holding them protected nothing. Club is already gated by its own readiness plan. Any tax
owed on a pre-tax sale is small while there is little revenue.
**Affects:** Revenue readiness plan §7 and header; GST/HST plan §5; the sequence index (step 6 now means "Club on sale"
rather than "first sale"). No price, plan or gate changes.
**Handoff:**
```
HANDOFF → /plan
- Revenue readiness plan: drop "launch together" (done in this session); keep Gates A and B as separate verification gates
HANDOFF → /billing: nothing — no gate moves.
HANDOFF → /marketing: nothing.
```
**Supersedes:** the "this launch requires BOTH A and B" line in "Revenue readiness — Canada-wide CAD launch" §7 (2026-10-23).
Does not touch: the Oct 31 sales-tax entry (tax is still charged from the first sale once built; item 2 only covers the gap
before it is built).

---

### 2026-10-31 — How a price change reaches customers: amounts stay in code, current customers move at their next renewal after an emailed notice, new customers switch on the notice day, and tax is in place before the first notice (Decided)
**Status:** **Decided** (owner, 2026-10-31). Paste-back of all 19 asks from round 2 of the Stage 10 drawings
(https://claude.ai/artifact/MiNmwvyFX75jwmJoa2rdNm, tab 11), every recommended option kept. The owner first asked for "all
of your recommendations for now", walked the redraw, then pasted it back unchanged; that paste-back is the confirmation.
Asks 4, 5, 7-10, 12-15 and 17-19 are product and console design, recorded in
`docs/projects/active/STAGE10_PLANS_PRICING_THIRD_PASS_GAPS.md` §8, not here. The 10-30 drawing rulings (Ask 1 = A,
notification and release dates set by the owner, no proration, notices send themselves) were never logged and are folded in
below. **Planned, nothing built.** Of the 10-30 building gate, the Stripe walks are met (the owner closed all of them
2026-10-31, Owner QA Ledger §419; Walks 4 and 6 skipped unwalked). Plan & billing Stage 5 is still owed.
**Decision:**
1. **Amounts stay in code (Ask 1).** `lib/plan-config.ts` and `PLAN_PRICING_FACTS.md` remain the source of every price.
   The console checks that Stripe and the running app agree; it never sets a price. **This answers the 10-30 entry's open
   question "should prices become data": no.**
2. **Current customers move at their first renewal after the notice (Ask 2), with no proration.** The owner sets the
   notification date and the release date. A bill before the release date stays at the old price; an annual renewal before
   it keeps the old price for that year.
3. **The notice is our own email to the customer's billing owner (Ask 3).** If delivery fails, that customer's move is
   held until it is delivered. Nobody pays a new price without a delivered notice.
4. **New customers switch to the new price on the notification date, and the notices go out only once checkout sells it
   (Ask 11).** This replaces the 10-30 chat ruling that checkout switched on the release date, because between the two dates
   current customers could be charged more than the pricing page shows. A current customer who changes plan or moves to
   annual after the notice pays the new price for the plan they move to.
5. **Promotions are labelled "record only" (Ask 6).** They do nothing at checkout today, and no promotion is sold as a
   discount until a checkout path applies it.
6. **Sales tax is in place before the first price notice or branded invoice (Ask 16).** What the tax is was decided the same
   day (entry above: prices "plus applicable taxes", Stripe Tax). This ruling sets the **order**: Stripe Tax is live before
   any customer gets a price notice or one of our invoices, so a notice never states a price the next bill contradicts.
**Open:**
- **Whether Billing may stop a price move.** Left unticked; until ruled, only the Super admin can stop one.
- **The two numbers.** The 30-day reminder and the 25% "large increase" warning were set in the drawing, not by the owner.
  He did not change them on the paste-back, so they are working defaults to confirm at build.
- **Founding holders.** Drawn as held out of a move while their free time runs (to 2027-09-30); not ruled on its own.
**Rationale:** "every failure falls toward the old price". A late step, a failed email or a stopped change leaves the
customer at the price they last saw. Moving checkout to the notice day closes the only window in which a current customer
could pay more than the pricing page shows. Nobody pays today, so the cheapest time to fix the policy is now.
**Affects:** roadmap (the Stage 0 fixes, now twelve, and Stripe Tax come before any price-change workflow); the customer
notice, reminder and correction emails; how promotions are shown in the console. **No price, plan name, capacity band or
gate changes;** the Facts doc stays the source.
**Handoff:**
```
HANDOFF → /marketing (at build): write the price-change notice, the reminder before a customer's first new-price bill, and
  the correction email. Each states the new price "plus applicable taxes", the date it applies, and the plan it covers.
  Drafts for the wording exist on drawings tab 4; they are not copy.
HANDOFF → /billing (at build): none now. Later: checkout switches on the notification date; a price move is only ever
  scheduled by the owner's button after delivery; a failed notice holds that customer's move.
HANDOFF → /plan: STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md records the rulings and the order: Stage 0 (12 fixes) and the GST/HST
  plan's Stripe Tax stage before the price-change workflow. Done 2026-10-31.
```
**Supersedes:** the 10-30 chat ruling that new customers switch on the release date (not logged). Answers the "Open" line of
"2026-10-30 — Plans & pricing and 'Stripe from our own admin' become ONE program".

### 2026-10-31 — FieldLogicHQ charges its own sales tax: prices "plus applicable taxes", tax on top of the payment fee charged to the club, Stripe Tax; US customers come into scope for every product, with US clubs paying Stripe's fees themselves (Decided)
**Status:** **Decided** (owner, 2026-10-31). Rulings T1–T7 by paste-back from the decision page
https://claude.ai/artifact/Si21JDJNyhQLFjmaS9Wy3t (7/7); rulings U1–U5 and the US follow-up in chat the same day ("I agree
with all of your recommendations"; U4 and U5 as below). Plan: `docs/projects/active/GST_HST_COLLECTION_PLAN.md` §3 and §4
Stage 8a; research `docs/agents/accounting/` (index `ACCOUNTING_INDEX.md`). **Progress 2026-11-05:** T4's words are built — in the product (`2cbfac7f6`) and on the public pages (`0dca09019`), so the
HANDOFF → /marketing first bullet below is done; they must reach production with the Stage 2 promote, not before. Tax on every
charging path is committed (`0e5aef0d1`). Facts doc updated the same day; T2 + T4 are THIS entry (already logged, not owed).
Starting fact:
FieldLogicHQ is **registered for GST/HST** (number received the week of 2026-10-24) and has never sold anything.
**Decision:**
1. **Prices are tax-exclusive — "plus applicable taxes" (T4).** Every list price in the Facts doc stays as it is; sales
   tax is added at checkout by the buyer's location (13/14/15% HST or 5% GST by province, provincial tax where
   FieldLogicHQ is registered, 0% for a verified US buyer).
2. ⚠ **Superseded 2026-11-17 for the online-payment fee by R1** (entry "Stripe-owned pricing…" above): the GST/HST is
   now INSIDE our fee, paid out of our share, no tax bill to clubs; T3 stands.
   ~~**GST/HST is charged on top of the online-payment fee, to the club (T2).** Published rates unchanged; tax added on top;~~
   US clubs 0%. If counsel later rules the fee an exempt financial service, stop charging it.
3. **The fee is always legally FieldLogicHQ's charge to the club (T3).** "Family pays" means the club passes its own cost
   on to its families as the club's charge. The lawyer writes it into the payments terms.
4. **Stripe Tax calculates FieldLogicHQ's tax (T5).**
5. **The accountant is not a launch gate (T6).** The question package is prepared; FieldLogicHQ charges what the research
   supports and settles any difference at tax time.
6. **Proof for charging a US buyer 0% (T7):** a US address, a required declaration, and one outside-Canada sign (card
   country or Stripe-verified payout country).
7. **US customers are in scope for every product, coach Premium included (T1 + follow-up)**, opening together once the US
   tax and payments work in the plan is done. Owner: *"I don't want to sell tournament or club subscriptions that can't
   take payments to American clubs, that weakens our product offer."*
8. **US clubs pay Stripe's fees directly (U1)**, so Stripe files the US 1099-K forms; FieldLogicHQ keeps only its own fee.
   **A separate, margin-only US fee schedule is therefore needed — its amounts are NOT decided** (open follow-up below).
9. **No fee added on top for US families (U2)** — the US club pays it, or builds it into its registration price.
10. **US bank debit (ACH) is included (U3).**
11. **All 50 states and DC open at once, no waitlist (U4)**, watched by a per-state tracker in platform admin (US sales and
    number of payments by state, alerting well before any state threshold). US territories get their own check later.
12. **No US lawyer before launch (U5)**; one is brought in on a tracker alert, a Stripe or regulator enquiry, or if Stripe
    cannot file the 1099-Ks for our US clubs.
**Open follow-ups (not decided here):** the US fee amounts (8); USD list prices (until decided, nothing in this entry
changes the CAD catalog — revenue plan D03/D04 stay open).
**Rationale:** registration means tax on every sale from the first, and nobody has paid yet, so location, evidence,
invoices and terms are cheapest to get right now. Tax inside today's fee would turn an $800 card payment into a loss
(~$3.14 margin → ~−$0.25); on top keeps the rates and the margin. Charging the fee to the club makes tax depend only on
the club's address. For US clubs, platform-paid Stripe fees would make FieldLogicHQ the 1099-K filer (US EIN, per-form
penalties), and a 3.5% + $1.50 card fee added on top likely breaches the 3% US surcharge cap — U1 and U2 remove both.
Early revenue is small, so professional fees wait until sales justify them (T6, U5).
**Affects:** Facts doc (tax-exclusive rider; the facilitated-payments line's GST/HST and US riders) · checkout and
invoices (plan Stages 1–3) · pricing/persona copy · Club Stage 12 (Ask 8 re-ruled; US accounts) · the payments terms ·
platform admin (state tracker, tax on the Money tab) · Bookkeeping (sales-side GST/HST) · revenue readiness plan scope.
**Handoff:**
```
HANDOFF → /marketing (ship WITH plan Stage 2, when tax is actually charged — not before)
- /pricing, /for-clubs, /for-leagues, /for-tournament-organizers, /for-coaches, PricingSection, plan panels: every price
  gains "plus applicable taxes" beside today's "billed in CAD" wording
- Checkout/plan-change words: show the tax by name and the total before paying
- Payments set-up / Payouts card / receipts: say the fee carries GST/HST on top (Stage 5), and for US clubs that the
  club pays the fee (no family line)
- Later, at US launch: US-facing wording on the persona pages (no USD prices are decided)
HANDOFF → /billing
- Stripe Tax registration (Canada, normal GST/HST), tax-exclusive prices, automatic tax on every checkout path (plan Stage 2)
- US connected accounts with the club paying Stripe's fees; no fee-on-top for US families; ACH for US clubs (plan Stage 8b)
HANDOFF → /strategy (next session)
- Set the margin-only US fee schedule (U1) and decide USD list prices or not (D03/D04)
HANDOFF → /plan
- The build lives in GST_HST_COLLECTION_PLAN.md; Club Stage 12 plan to record Ask 8 re-ruled and the US account model
```
**Supersedes:** points 1 and 3 of "2026-10-26 — GST/HST on the processing fee is paused…" (point 1's reason, not
registered, no longer holds; point 3's separate US review is done inside the GST/HST plan); the US lines of the
2026-10-23 revenue-readiness scope ("U.S. paid software subscriptions … are expansion work").

---

### 2026-10-31 — A family gets an account when their child is PLACED ON A TEAM, not at sign-up; the emailed "Your sign-up" pay link stays as the permanent pre-team door; no other links are sent to families (Decided)
**Status:** **Decided — amended 2026-12-11** (a parent who chooses to may sign in BEFORE placement by proving the email on their sign-up; nothing else here changes; see "2026-12-11 — Families pay nothing and see no ads…") (owner, 2026-10-31, answering the signed-in family census, `docs/projects/active/SIGNED_IN_FAMILY_CENSUS.md` §0, and then the journeys page `docs/projects/active/SIGNED_IN_FAMILY_JOURNEYS.html`; its artifact was deleted 2026-12-24). Owner words: *"they only need the account once they are confirmed on the team, and that account is used for accessing things like schedule and team chat. registering alone shouldn't create the account"*; on paying from an emailed link, *"that would be ideal if we could keep this functionality"*; on calendar feeds, *"inside the signed in app is good, i meant we don't need to send links"*. Every recommendation was accepted in two steps: *"i agree with your recommendations"*, then *"i agree with all of your recommendations, proceed"*. **Planned, nothing built.**
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **No account at sign-up.** A house-league or tryout sign-up never creates an account and never asks for a password.
2. **An account at team placement.** House league's "confirmed" means **placed on a team**, not accepted. The placement email *is* the account invitation, so there is one invitation and never a separate "create an account" email. The account is what holds the schedule (practices included), team chat, In / Out / Maybe replies and an in-app calendar feed.
3. **The emailed "Your sign-up" page stays permanently.** This is status, pay and withdraw from the emailed link, and it is the family's door before a team exists, and the grandparent's door after. It is hardened, not retired:
   - first names only;
   - the link ends when the season ends;
   - the club can reset one family's link;
   - no pay link when nothing is owed;
   - "Email me my link" replaces the email-and-reference lookup, so the reference becomes only a number to quote to the club;
   - the unsubscribe secret gets a fix so it cannot fall back to a fixed value.

   **One page, two ways in:** the same page also appears inside the app.
4. **No other links are sent to families.** The pay link and unsubscribe stay. RSVP by email is out; parents reply in the app. A calendar feed made **inside** the signed-in app is allowed; what is ruled out is *sending* one.
5. **Doors that stay without a sign-in:**
   - the tryout volunteer scorer's 48-hour link;
   - a tournament team's pay link, because the payer is a coach or manager and tournaments stay public;
   - tournament parents and fans, who never need an account (offered only so follows and alerts carry across devices).
6. **Tournament coaches keep getting their account at registration.** This is already built, and it is deliberately a different moment from parents, because the account holds the coach's team across every tournament.
7. **An optional second guardian email** on the house-league form, so both parents receive the team invitation.
8. **Tidy up tournament registration now, as its own small piece:**
   - one email instead of two;
   - an honest finish screen;
   - no email address carried in portal links;
   - a throttle on the form.
9. **Delete the dormant tournament-team claim link.** Nothing sends it, and it is a coach door, not a family door.
10. **A signed-in returning parent gets next season's form filled in.** This waits on Stage 14 (one player across seasons).

**Rationale:**
- **The rule:** an account arrives when there is something in it for the family, which is a team with a schedule and a chat. Before that, an account is a password to forget.
- **Why the pay link survives the 10-29 direction:** that direction's real target was links that would have to be kept alive or killed (a calendar link sitting in a phone). A pay link has a natural end (paid, or season over), and it is the one door a payer without an account needs.
- **Why now:** pre-customer, so the hardening and the tournament tidy-up cost nothing to migrate.

**Known cost, not hidden:** a family whose child is never placed (waitlisted or declined) never gets an account, and only ever has the emailed page. That is accepted, because they have nothing to sign in to.
**Affects:**
- the house-league and tryout sign-up forms, the house-league status / pay / withdraw page, the placement email, the unsubscribe link;
- the tournament registration form, its emails and its finish screen;
- the dormant claim link;
- the Club readiness end-state stage and Stage 14.

**No price, plan name, capacity band, SKU or gate moved; `lib/plan-config.ts` and `PLAN_PRICING_FACTS.md` untouched.** Which plan the family app belongs to remains **open** (10-29).
**Handoff:**
```
HANDOFF → /plan: write SIGNED_IN_FAMILY_ACCOUNTS_PLAN.md + PM brief, stages sequenced by dependency — (1) harden the "Your sign-up" door + unsubscribe secret; (2) tournament registration tidy-up + throttle + delete the claim link; (3) second guardian email; (4) the invitation at team placement + "Your sign-up" inside the app (needs the guardian tier, which needs counsel); (5) pre-filled next season (needs Stage 14).
HANDOFF → COUNSEL (still the gate, unchanged from 10-29 P4): the guardian tier (a parent connected to one child) stays switched off until the PIPEDA / CASL review; stages 4–5 cannot open before it.
HANDOFF → /marketing (with each stage, not before): the "Your sign-up" name in every family email, the placement-email invitation, the tournament registration emails and finish screen.
HANDOFF → /docs (with each stage): family-facing and registrar help articles, keywords/searchText.
HANDOFF → /billing: nothing — no gate moves.
```
**Supersedes:** nothing. **Amends** 2026-10-29 "The end state is an app where everyone signs in": its point 4 ("no no-login family doors") is narrowed to **no new SENT links beyond pay and unsubscribe**. Its P1 is refined to the same effect. Its **P2** (Stage 14 is a prerequisite) is now reinforced by point 10, and its **P4** (counsel gates the app) is unchanged. **P3, P5, P6 and the Open list stay as they were**: not ruled here.

---

### 2026-10-31 — A cancel or a downgrade takes effect on the RENEWAL DATE: nothing a customer paid for is taken away early, no refund, no proration credit (Decided)
**Status:** **Decided** (owner, 2026-10-31, from Support Console Stage 2 walk item D3 — *"i think we need to end the subscription on the renewal date which i think is standard for subscription products, especially given there is no refund. they paid ahead for the time so we cancel automatically on their renewal date after they are cancelled either by us or themselves"*; every recommendation below accepted in the same conversation: *"i agree with your recommendations"*, *"downgrade to free should have the same behavior"*, *"yes include that piece of work"*). **Planned, nothing built.** The one open item is a Stripe Dashboard setting (below).
**Decision:**
1. **Cancel — by the owner OR by us — ends the plan on the renewal date**, not at the click. Full access until then (site, payments, tools, tournament creation, the higher plan's limits); then it ends by itself and the existing retention (tournaments kept N days **counted from the end date**), suspension, closing of the pay pages and the "cancelled" email run **then**.
2. **Downgrade to free** — same: the plan steps down on the renewal date; the tournaments the owner chose to keep at the click are the ones kept.
3. **Downgrade to a lower paid plan** — same: steps down on the renewal date, **no proration credit**. *(Corrected the same day after the `/billing` review: the product's screens already do exactly this — the 2026-09-25 paid→paid rule, a Stripe schedule at renewal. Only an old server route still has an immediate paid branch that no screen offers; it gets closed. The earlier wording here said the app dropped the plan at once — true only of that unreachable branch.)* **Upgrades stay immediate** with the proration preview (2026-09-25).
4. **Keep my plan** — a pending cancel or downgrade can be undone in one click, owner and operator, until the date. The "this cannot be put back" wording of the operator Cancel window applies only once the plan has actually ended.
5. **End now** — a secondary, **platform-admin-only** door that keeps today's immediate cancel (abuse, fraud, chargeback). Never the default, never offered to owners, reason required.
6. **Unchanged, deliberately:** the next-season choice (a Founding Season placeholder subscription that charges nothing, replaced when the account chooses again — no paid period exists to honour); operator plan moves and free-time grants (instant by design); checkout, upgrades, reactivation. An account with **no real Stripe subscription** (comped, Founding Season, mock) has no renewal date, so its cancel still ends at once and says so.
7. **"No refund" means no AUTOMATIC refund or credit** — it does not remove the support console's refund door (2026-10-26, Super admin and Billing, to the card only).
**Rationale:** the customer paid ahead and there is no refund, so ending access at the click takes away time they bought — the first thing a customer or a card dispute would point at — and ending at renewal is what a subscription customer expects. It also gives a reversal window (a pending cancel is one click from undone), which an immediate cancel can never have. The paid→paid down-move was already ruled "at renewal, no credit" for Club · Association → Club (2026-09-25); this is the same fairness principle applied to every down-move and to cancelling. Pre-revenue realism: no paying customer exists to migrate, so this is cheapest to build now. **Known cost, not hidden:** an annual customer who cancels in month two stays live for ten more months (accepted — it is what they paid for; no early-termination door is planned).
**Affects:** the owner Cancel and Downgrade windows and routes, the operator Cancel window, the billing page (an "Ends on / Moves to … on {date}" state), the Stripe webhook, three emails, billing and platform-admin help articles, the Support Console walk row D3, platform churn dating. **No price, plan name, capacity band, SKU, feature key or gate value moves; `lib/plan-config.ts` and `lib/plan-features.ts` untouched.**
**Handoff:**
```
HANDOFF → /plan: DONE 2026-10-31 — PLAN_ENDS_AT_RENEWAL_PLAN.md + PM brief + Stage 1 build prompt (docs/projects/active/); three stages: (1) cancel at renewal, both doors; (2) downgrades; (3) words, emails, help, walk.
HANDOFF → /billing: gate review RUN 2026-10-31 before Stage 1; its verified findings are folded into PLAN_ENDS_AT_RENEWAL_PLAN.md and the Stage 1 prompt — then build Stages 1–2. Entitlements keep reading the plan the club is on right now; a pending change must write nothing to plan_id / subscription_status until the date.
HANDOFF → /marketing (Stage 3, not before the build): the cancel and downgrade windows, the "ends on" and "moves to … on" band, three emails (ends-on, ended, downgrade scheduled), help and any pricing-FAQ / terms line that says WHEN a cancel takes effect or promises a refund or credit.
HANDOFF → /docs (Stage 3): billing and platform-admin help articles and their keywords/searchText.
HANDOFF → OWNER: in the Stripe Dashboard (test AND live mode) set the customer portal's cancellation to "at end of billing period" — the code cannot see it; if it is immediate a customer can still cut themselves off early through the portal.
HANDOFF → /strategy (self): DONE 2026-10-31 — Facts doc reconcile line + bullet added; drift check run.
```
**Supersedes:** nothing. **Extends** 2026-09-25 "Moves between PAID plans" (its down-at-renewal, no-credit rule for Club · Association → Club now covers every down-move and cancel). **Relates to:** 2026-09-28 coach bridge (**unchanged and not reopened**: the coach's own subscription still stops at once with no refund when the coach joins a club — a MOVE into a club that carries them, not a loss of access; whether the paid-ahead time deserves the same treatment there is a separate question for the owner), 2026-09-24 (a cancelled Premium portal is kept 365 days "however the subscription ended" — the clock now starts at the end date), 2026-10-26 refunds from the support console, 2026-10-29 Plan & billing is the owner's alone (cancel and downgrade stay owner-only).

---

### 2026-10-30 — A Premium coach's own workspace BECOMES the club, in place; the money rules for that move (Decided)
**Status:** **Decided** (owner, 2026-10-30, in the plan-and-billing session). Point 1 in the owner's words: a coach who runs a club starts on the Coaches Portal and later buys the whole product; they go from standalone coach to club owner who is also head coach of their existing team, which is now club-owned; *"I don't think we need to change the state of the coaches one team portal"*. **Points 2–5 ratified the same day** (*"i approve the proposed money rules"*) after the `/billing` feasibility read. Nothing designed or built.
**Decision:**
1. **(Decided) The workspace becomes the club in place.** The coach's team does not move, is not copied and is not re-parented. The coach stays owner and head coach. This is a second door beside the 2026-09-28 coach bridge, which stands unchanged: the bridge is for joining SOMEONE ELSE'S club.
2. **The price is Club's ordinary price.** No intermediate plan, no discount, no bridge price. Club already includes every coaching staff's Premium portal, so the ladder is Premium → Club; a middle rung would be a new SKU priced before Club has sold once.
3. **A paying coach: the one subscription changes now.** The 2026-09-25 up-move: Stripe's proration preview before confirming (it offsets the first charge with the unused Premium time), the coach's billing interval kept, **no second trial**.
4. **A coach on Founding free time (or staff-given Premium free time) has no subscription, so this is an ordinary Club checkout** with Club's 90-day trial and a card collected at checkout (the 2026-09-25 rules for a move from a free or unpaid plan). The Premium free days **end at the upgrade and do not carry** (the same rule as Keep Premium, 2026-10-28), and the Founding comp never reaches a Club (2026-09-25).
5. **Words.** This is not the bridge: the bridge's "won't be charged again, never a refund" words rule governs the bridge's surfaces only. This move shows the coach what is charged today (the Stage 1b move-window pattern).
6. **Not ruled, not to be built on the way past:** a way back down from Club to Premium; Club · Association (reached afterwards by the existing band move).
**Rationale:** the owner's story is a club-running coach, and the product they are buying is the club product, so the step from Premium is what Club costs, not a gap to fill. Club includes every staff portal, so separate Premium portals cost more than Club from about eight teams up; below that, the extra is the club tools (families, accounting, house league, public site). Pre-revenue realism: Club's price is a target that has not been sold, so any softer rung would be a guess stacked on a guess. **The real case is the free-time coach:** until Founding Season ends (September 30, 2027) almost every Premium coach is on free time, so most upgrades are a plain start-paying step, not a swap. **Known cost, not hidden:** a paying coach gets no trial but a free-time coach does, because one is a move between paid plans and the other starts a subscription. Defensible by the 2026-09-25 rule, and worth the owner knowing.
**Affects:** the Premium coach's Change plan slot, the Club upgrade path (server and screens), checkout and the proration preview, the Founding-comp end-of-free-days rule. **No price, plan name, capacity band, SKU or gate moved; `lib/plan-config.ts` and `PLAN_PRICING_FACTS.md` untouched** (the Facts doc gains a bullet when points 2–6 are ratified).
**Handoff:**
```
HANDOFF → /billing: FEASIBILITY DONE 2026-10-30 (read from the code, nothing built). Exists: the up-move machinery (preview, interval kept, no second trial), an ordinary Club checkout with the 90-day trial and a card for a coach with no subscription, and the Founding comp ending automatically on any move onto Club. To build: Premium as a source plan in the move rules; ending STAFF-GIVEN free time at the upgrade (the comp is already revoked, staff free time is not; reuse Keep Premium's grant-ending); and the WORKSPACE FLIP below. Not checked: that Club's monthly and annual Stripe prices exist in the database (Club is not on sale, so no exposure).
HANDOFF → /billing, THE LARGE ITEM: the workspace is permanently tagged as a coach portal (set at creation, never changed; about 70 places read it), and its workspace and entitlement billing records stay on the Coaches Portal kind. The upgrade must flip the tag and reset those records in the same step; otherwise the club still behaves as a portal, and a later Club cancellation would run the Coaches Portal cancellation treatment and email. Its own build stage, with a test that no portal-only behaviour survives on an upgraded club.
HANDOFF → /design: the drawing session, money screens from points 3–4 (a paying coach's preview; a free-time coach's start-paying step).
HANDOFF → /plan: DONE 2026-10-30 — the stage is added to PLAN_AND_BILLING_ONE_EXPERIENCE_PLAN.md (Stage 4b); a build plan + PM brief follow the drawing session.
HANDOFF → /marketing: nothing now; do not advertise the path before it exists.
HANDOFF → /strategy (self): DONE 2026-10-30 — Facts doc bullet and reconcile line added; drift check run.
```
**Supersedes:** nothing. **Settles** Part 1 and the money questions left open by the entry below. **Relates to:** 2026-09-28 coach bridge (unchanged), 2026-09-25 paid→paid moves and trial rules, 2026-10-28 Keep Premium.

---

### 2026-10-30 — A Premium coach gets a clear, minimal-step path to upgrade to Club, with the subscription and payments changing accordingly (direction; the shape is open)
**Status:** **Decided — the direction** (owner, 2026-10-30, answering open question B of `PLAN_AND_BILLING_ONE_EXPERIENCE_PLAN.md`: *"there should be a clear path for a premium coach to upgrade to club and their subscription/payments change accordingly. it should be smooth and with minimal steps"*). **Nothing designed or built.** Everything under "Open" is not decided.
**Decision:**
1. A coach on a standalone Premium Coaches Portal can **upgrade to Club through a clear path in the product**, not by contacting us.
2. **The subscription and payments change with it**: the coach is not left to cancel one plan and buy another by hand.
3. The path is **smooth, with as few steps as possible**.
4. It sits in the Plan & billing project: drawn first in an owner design session, sequenced after Stage 4 and before the Stage 5 help rewrite, so the help describes it once. The real move ships when Club opens for sale (the same posture the owner ruled for Plus → Club).
**Rationale:** the owner's call that a growing coach should not hit a dead end on the plan page. Today a Premium coach's Change plan slot holds only "Part of a club?" (join an existing club), and the Plus → Club move has no screen.
**Open (not decided):** *(first bullet settled and the rest proposed by the entry above, 2026-10-30)*
- **Which move this is.** The owner's words read as the coach's one-team portal **becoming a club they run**. The 2026-09-28 coach bridge (a coach's team joins an **existing** club) is a different move and **stands unchanged, not superseded**. Confirm which is meant, or both, in the drawing session.
- **What happens to the team's data, the old subscription and the first charge**, and whether the 2026-09-28 rule (the coach's own subscription stops at once, no refund, no proration, every word says only "won't be charged again") extends to this move or this move earns different billing words.
- **How a move between two different subscription kinds works.** The 2026-09-25 paid→paid rules (up happens now on the one subscription with a proration preview; no second trial) were written for moves within a club's plans.
- **The price step between Premium and Club** (see `PLAN_PRICING_FACTS.md`). It is a large step for a one-team coach. Whether to leave it, soften it or add a step between is a pricing decision for `/strategy` and is **not taken here**.
**Affects:** the Plan & billing Change plan slot for a Premium coach, the Club upgrade server path, help and pricing copy once built. **No price, plan name, capacity band, SKU or gate moves; `lib/plan-config.ts` and `PLAN_PRICING_FACTS.md` untouched** (drift check: nothing to reconcile).
**Handoff:**
```
HANDOFF → /plan: DONE 2026-10-30 — recorded as the answer to §6 B and sequenced in PLAN_AND_BILLING_ONE_EXPERIENCE_PLAN.md; a build plan + PM brief follows the drawing session.
HANDOFF → /design: an owner mockup session for the path, led by the "becomes a club vs joins a club" question and the first-charge moment.
HANDOFF → /billing: nothing until the shape is ruled. When it is: the cross-subscription move, proration and the interaction with the 2026-09-25 move rules.
HANDOFF → /marketing: nothing now. Do not advertise an upgrade path before it exists; copy follows the build.
HANDOFF → /strategy (this agent): take the Premium → Club price-step question as its own decision when the owner wants it.
```
**Supersedes:** nothing. Extends the 2026-09-28 coach bridge and the 2026-09-25 paid→paid moves; neither is changed.

---

### 2026-10-30 — Our own branded invoices, and Stripe run from our own platform admin: direction decided, planning owed after the Plan & billing project and Stripe walks 1–9
**Status:** **Decided — direction only, with a planning session owed** (owner, 2026-10-30). **Nothing designed or built.** No design detail below is ruled.
**Decision (the owner's direction, as said):**
1. **Invoices:** an in-app invoice list of **our own custom invoices with our own branding**. From Stripe we take only the **facts** we need (status, amounts, dates, real payments, renewal dates and whatever else an invoice needs). They might be generated on the fly, for a payment, a month or a date range. This **replaces** the earlier "no in-app invoice list, out of scope" posture of the Plan & billing plan.
2. **Stripe from our own admin:** build in the **platform admin** the routine Stripe work as workflows that make sense to us, so the team stops navigating Stripe's dashboards by hand. The owner's examples: rename a plan, change a price with an effective date and an automatic customer email and apply it on that date, update trial periods, and pull invoice data. The first step is to understand what in Stripe we use or plan to use.
3. **The two are planned together** (the owner said they could combine).
4. **Timing:** the planning session starts **at the end of the Plan & billing project and after Stripe end-to-end walks 1–9 are done.**
**Rationale:** Stripe's dashboards hold far more than the team uses and are hard to navigate; customers should read our brand and wording. Recorded in `STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md`, where the owner's asks and Claude's suggestions are kept apart.
**Open (not decided; the planning session's first questions):** what the document is called and what it must show, including whether subscriptions carry GST/HST and our registration number; who sees invoices; on-demand shape and history; which Stripe actions come first; whether prices become data with effective dates; the grandfathering rule; customer-notice lead time (check Canadian consumer rules); overlap with the Stripe price-configuration validation and the Billing and Accounting Coherence items.
**Affects:** the platform admin, Plan & billing (an Invoices place), the billing webhook (a local record of billing facts), and, if prices become data, how `PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` stay the single source. **No price, plan, band or gate moves today.**
**Handoff:**
```
HANDOFF → /plan: DONE 2026-10-30 — STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md + PM brief written as a stub; planning session owed per the timing above.
HANDOFF → /billing: nothing now. At planning: webhook coverage, test clocks, the price book.
HANDOFF → /marketing: none. No customer copy until built.
HANDOFF → /strategy: re-check on starting the planning session whether the "prices become data" change touches the one-source-of-truth pricing rule, and run the Facts-doc drift check then.
```
**Supersedes:** the Plan & billing plan's open question C posture ("no in-app invoice list; out of scope unless the owner asks"). No business-decisions entry superseded.

---

### 2026-10-30 — Plans & pricing and "Stripe from our own admin" become ONE program: design after Support console Stage 4b, building after the Stripe walks; no second approver, every change logged
**Status:** **Decided** (owner, 2026-10-30, in chat) for the four points below. The shape in "Proposed" is mine and **not ruled**. Plan: `STRIPE_FROM_OUR_OWN_ADMIN_PLAN.md` (+ its PM brief); the old Support console Stage 10 (Plans & pricing) is folded into it.
**Decision:**
1. **One program,** combining Stage 10 (change what we sell without a developer and without surprising a customer) with the Stripe-from-our-admin effort (own invoices, Stripe run from the platform admin).
2. **Design starts after Support console Stage 4b is finished; building waits for the Stripe end-to-end walks 1 to 9** (and Plan & billing Stages 3 to 5). ↳ **2026-10-31: the walks part is met** (all closed by the owner, Owner QA Ledger §419 ✅; Walks 4 and 6 skipped unwalked).
3. **No second approver for this first go.** The owner is the only admin. Whoever may change anything changes it on their own, and **every change is logged: who did what, when and why.**
4. **The opening design session is a full review of how staff manage plans and pricing**: many real jobs walked end to end, ending in simple paths per role. The 2026-10-27 ruling stands: **no full plan builder**; adding a plan stays a code change with a build-enforced checklist.
**Proposed (not ruled):** two tracks (customer invoices; staff plans-and-pricing) with the review covering staff only; a preview, a waiting period and a one-click stop before a price change applies; which role may do which job (no "marketing" role exists today); build order read-only billing and invoices, then trial and credit tools, then renames, then dated price changes last.
**Open (needs `/strategy` once drawn):** whether prices become data with effective dates (reverses code + the facts document as the source), the policy for existing customers (keep the old price or not, how much notice), and what a customer's notice must say. ↳ **All three answered 2026-10-31** ("How a price change reaches customers…"): amounts stay in code, current customers move at their next renewal after a delivered notice, and the notice is our own email to the billing owner.
**Rationale:** both efforts need the same foundation (prices as dated data, our own record of Stripe facts, Stripe write access, test clocks), and no customer pays today, so deciding the existing-customer policy now is cheapest. A second approver is unreachable for a one-person team; the audit history is the control.
**Affects:** roadmap order after Stage 4b. **No price, plan name, capacity band or gate changes;** `PLAN_PRICING_FACTS.md` untouched.
**Handoff:**
```
HANDOFF → /plan: nothing new; both plan files and the Stage 10 row already carry the combination.
HANDOFF → /billing, /marketing: none until the design session draws something.
```
**Supersedes:** nothing. Replaces the "second admin's approval" in the Stripe plan's notes and Stage 10's "place in the order is not ruled".

---

### 2026-10-30 — Coaches Portal free time, walked: the gives stay capped from the first give, a Super admin may still delete a portal on free time, and paying early ends the free days left (accepted as built)
**Status:** **Decided** (owner, 2026-10-30, accepting every call of walks B §415 and C §416 as built; the §415 boxes were first left blank by accident, then accepted in chat after the three real questions were put to him by name). Not released. Plan: `PLATFORM_ADMIN_SUPPORT_CONSOLE_PLAN.md` (Stage 4b).
**Decision:**
1. **The cap is measured from the first give, for everyone.** Support and Billing up to 90 days, Super admin up to 6 months, counted from the day free time was first given to that portal. A later give more than 6 months after the first is therefore impossible, Super admin included.
2. **A Super admin can still delete a portal while it is on free time.** Left as built; no refusal added. (Resolves the first item of the 10-28 entry's "Open" list. The plan's threat T17, "no door deletes a portal", is not enforced on that door.)
3. **Paying during free time ends the free days still left; the first charge is not held back.** Keep Premium buys on the same portal with no trial and no carry-over of unused free days (confirms the 10-28 entry's point 4).
4. **A portal-only bulk batch is recorded as "Failed 0 / n"** (all three bulk actions skip portals and say so after, not before). Accepted wording.
**Rationale:** the owner accepted these as built after walking them end to end; none moves a price, plan, band or gate. Free time is not an offer, so these are operator-side rules, not packaging.
**Affects:** staff's Give window and Put it back, the Super admin's delete door, the coach's Keep Premium checkout. **No price, plan name, capacity band or gate changes:** `PLAN_PRICING_FACTS.md` carries the caps and the no-carry-over line and its drift check was run today.
**Still open (not asked, not decided):** who sees the Overview Keep Premium button (head coach versus the portal's owner), and whether Keep Premium should outlive the 30 days after the end.
**Handoff:**
```
HANDOFF → /billing: done today, no gate or config change.
HANDOFF → /marketing: none; free time is never advertised. One nit for a copy pass: the last-day band title reads "Your free time ends today." where the agreed words are "runs through", never "ends on".
```
**Supersedes:** nothing. Resolves the first "Open" item of 2026-10-28.

---

### 2026-10-29 — The end state is an app where everyone signs in; public means tournaments and team public pages only; no stop-gap no-login family doors (direction logged; the rest is Proposed or open)
**Status:** **Decided — the owner's direction only** (said in the House League 9d-3 session, 2026-10-29, after the drawings were published). **Amended by 2026-10-31 "A family gets an account when their child is PLACED ON A TEAM…"** (point 4 narrowed: the emailed pay link and unsubscribe stay; no other links are sent). Everything past that direction is split below into **Proposed** (my recommendations, awaiting the owner) and **Open** (not decided at all). Nothing in the Proposed or Open lists is binding.
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**How the app is built was answered 2026-12-11:** today's product in a native wrapper, in both stores — see "2026-12-11 — The store app goes ahead…".
**Decision (the owner's direction, as said):**
1. The end state of the product is a **mobile app**. Parents, coaches, admins and treasurers all have **email-and-password sign-ins**.
2. **Public means tournaments and team public pages only.** Whether a team page carries only games stays the standing games-only ruling and is not reopened here.
3. A house-league parent signs in with their email and is **linked to their child**, as in TeamSnap or TeamLinkt. The **team schedule (practices included), chat and so on live there**, so parents and coaches have a private place to communicate.
4. **No stop-gap of secret calendar links** or other no-login family doors. The owner does not want a path that would be reversed. The product is not live and has no customers, so there is no rush.
**What this changes today:** the House League 9d-3 family calendar link is **withdrawn** (asks 9d3·2 and 9d3·8, shown as withdrawn on the published drawings; no frame was redrawn as a replacement). The first practice notice, the hand-out-again rule and the coach's own Subscribe stand. The notice goes to the guardian email on the registration, which is the key the app would link a parent to a child by, so nothing in its recipient logic needs reversing. This fits the 2026-09-12 ruling that removed the team family link; it does not touch the family layer's counsel switch.
**Proposed (my recommendations; awaiting the owner, none ruled):**
- **P1.** A rule that **no new family-facing feature works without a sign-in**, except public tournaments and team public pages. Audit planned stages for any no-login family door. (A census of existing ones is parked in `SIGNED_IN_FAMILY_CENSUS_PROMPT.md`.)
- **P2.** **Stage 14, "one player across seasons", becomes a prerequisite of the app.** A parent-to-child link has to hang on a durable child record, not on a per-season registration row.
- **P3.** **Parent accounts are people, not organization members.** Keep them clear of the one-home-organization rules. **Ruled yes 2026-11-04 (Stage 14 Ask 14); see "2026-11-06 — A parent account is a person".**
- **P4.** **Counsel is on the critical path.** The guardian tier (a parent connected to one specific child) is built and switched off pending the PIPEDA and CASL review; the app cannot open before that review.
- **P5.** **The installed web app first, store packaging later.** This is what the 2026-07-28 and 2026-07-11 entries already say; see the flag below.
- **P6.** **A named end-state stage in the Club readiness plan, decisions first,** so the open questions below are answered before anything is built.
**Open — not decided at all:**
- **Native app or installed web app.** ⚠ **Flag against a standing Decided entry:** 2026-07-28 *killed* the native companion app and made the installed web app "the mobile strategy, full stop", to be revisited only by a new decision entry. "A mobile app" in the owner's direction is therefore read here as **consistent with the installed web app and not as a reversal**. If the owner means a native build, that needs its own entry that supersedes 2026-07-28 (and 2026-07-11's store-wrap triggers govern any store presence). Not decided; do not treat this entry as that decision.
- **What a parent sees** in the app, and what the app **shares with the public site**.
- **Which plan the app belongs to.** Not decided here. Plan names, prices, capacity bands and gates live only in `docs/agents/strategy/PLAN_PRICING_FACTS.md`; nothing in this entry restates or changes one.
**Rationale (owner):** a no-login link is a second identity system. Once it sits in a parent's calendar it has to be kept alive or killed, and nobody can show a family its link again without a sign-in. The product is pre-customer, so the right order is to decide the end state first and build toward it, not to ship doors that would be reversed.
**Affects:** roadmap sequencing for every house-league and rep family-facing feature (no new no-login family door is proposed); Stage 14 and the Club readiness plan ordering (if P2 and P6 are accepted); the 9d-3 scope (family link withdrawn). **No price, plan name, capacity band or gate changes.** `PLAN_PRICING_FACTS.md` is untouched.
**Handoff:**
HANDOFF → `/plan` — **only if the owner asks:** add a named end-state stage and a decisions-first stage to `CLUB_TIER_PRODUCTION_READINESS_PLAN.md`, and place Stage 14 before the app. **That plan was not edited in this session.**
HANDOFF → `/marketing` — none now. No customer copy promises an app or a family sign-in; **do not introduce any** (consistent with the 2026-07-28 handoff).
HANDOFF → `/billing` — none. Which plan the app belongs to is an open question, not a gate to implement.
**Relates to:** 2026-07-28 Native mobile app KILLED (not superseded by this entry; see the flag); 2026-07-11 Unified app RATIFIED and Store-wrap triggers; 2026-09-12 the team family link and the follower tier removed; the guardian tier's counsel hold (2026-08-01 and 2026-09-12).
**Supersedes:** nothing.

---

### 2026-10-29 — Plan & billing is the OWNER's alone: it cannot be delegated to a member; this reverses the 2026-10-28 "billing can be delegated" ruling
**Status:** **Decided** (owner, 2026-10-29). **Committed on dev `8d579da29`; not released.** Delegation was never on
production (last promote 2026-10-27, `269969f58`), so no member loses access. Plan:
`PLAN_AND_BILLING_ONE_EXPERIENCE_PLAN.md`, ruling 5.
**Decision:**
1. **Only the organization's owner can see or change Plan & billing**: checkout, plan moves, payment method and invoices,
   cancel, reactivation. No role holds it by default and **no one can grant it**: there is no "Plan & billing" switch in
   Members → Manage, and a grant is refused. A member who is not the owner sees the locked card.
2. **Stripe's customer portal keeps cancel and plan change OFF in both modes** (test and live), so the one door the
   in-app rule cannot reach is closed too.
3. This also folds in the narrower same-day ruling that cancel and downgrade stay the owner's alone: it is now true of the
   whole page, not two buttons.
**Rationale (owner):** it is used infrequently, it is the owner's responsibility, it simplifies the app, and it lowers
risk around real money. Every door a delegate could reach touches a charge or a subscription.
**Affects:** Members → Manage and the access-change email · the Plan & billing screens on every plan · the Stripe
setup guide · in-app help about who can manage billing. **No price, plan name, capacity band or gate changes:**
`PLAN_PRICING_FACTS.md` is untouched (it never carried the delegation rule; a drift check on 2026-10-29 found no claim
in it that a delegate, treasurer or billing manager handles billing).
**Not ruled here (flagged, not recorded as decided):** the build also makes `org_settings` override-proof for every
non-owner, which goes one step past "billing". The owner's words named Plan & billing only; confirm that wider reach is
wanted (it is the review's question 2), or narrow it.
**Handoff:**
```
HANDOFF → /docs (drift found 2026-10-29, help still reads as if a non-owner could act): the owner role table's row label
  "Plan & billing (default access)" (implies non-default access exists); the cancelled-subscription and reactivation
  articles that say "an admin who opens the admin area lands there" with no owner caveat in the searchable text; the
  coach FAQ "club's subscription has ended" that sends the coach to "your club administrator" (the owner is the one who
  can fix it).
HANDOFF → /marketing: no customer or marketing copy claims a treasurer, admin or billing manager handles billing. The
  locked card's title "Billing access required" (and the same words on the tournament settings card) implies access can
  be granted; suggest "Owner only", matching the Web address card. Wording is /marketing's; the swap is /billing's.
HANDOFF → /billing: nothing to flip, the capability is gone, not gated. The Stripe setup guide's test checklist still
  tells a tester to cancel inside Stripe's portal, which that same guide now says is OFF. The owner confirms the portal
  setting in both modes.
HANDOFF → /plan: later sections of the Plan & billing plan still carry the old delegation text unmarked ("billing
  delegates may upgrade"); add a "superseded 2026-10-29" marker beside them. The older standalone-team-workspace memory
  note says org owners/admins complete a team add-on checkout; check the route before treating it as a conflict.
HANDOFF → /plan: done (plan ruling 5 carries the reversal and the superseded text as record).
```
**Supersedes:** the 2026-10-28 ruling "billing can be delegated through the `billing` capability" (plan ruling 5; a plan
record, never a log entry here), and the earlier same-day 2026-10-29 "cancel and downgrade stay the owner's alone"
narrowing, which this widens.

---

### 2026-10-28 — Free time that staff gave a Coaches Portal is told to the coach BEFORE it ends (the band and two emails); this reverses "no email"; Keep Premium buys on the same portal, with no trial on top
**Status:** **Decided** (owner, 2026-10-28, "go with b": the Overview band AND the email reminders). **Built on dev, uncommitted
when logged; walks owed; not released.** Plan: `PLATFORM_ADMIN_SUPPORT_CONSOLE_PLAN.md` (Stage 4b, Parts 5 + 6 and the
reminders).
**Decision:**
1. **The coach is told before the end, in two places.** In the last 14 days of free time staff gave a Coaches Portal, the
   Premium Overview shows an amber band (the head coach also gets an outlined Keep Premium button), and the portal's owner
   gets **one email 14 days and one 3 days before the last free day**, each sent once per end by a daily job. Moving the end
   re-arms both. Nothing is sent to a portal that already pays, to a Founding or comped portal (those cannot be given free
   time), to a demo coach, or to anyone but the portal's owner.
2. **This reverses Stage 4b's Q7, "in the product only, no email".**
3. **The words:** the day is the last free day, "runs through" it, never "ends on". No price, nothing is deleted, and the
   coach is never told who gave the time or why.
4. **Keep Premium attaches the purchase to the SAME portal** (before or after the last free day), so the coach ends on one
   portal with everything they made. Buying ends any free days still left (they do not carry over: the copy table's
   D-2/D-5 words, built that way). It never takes the Founding path. **No Stripe trial is added on top of free time**
   (applied in the 2026-10-28 review: the coach already had Premium free, so a trial would only push the first charge out).
**Rationale:** a coach who loses track of the date must not find out afterwards. The ending is the one moment free time
costs the customer something, and an unannounced ending reads as a trap, not a gift. The cost is two short emails a year
per given portal. The reminders add no price, plan or gate.
**Affects:** the coach's Overview and Plan & billing screens · the owner's email (new logged kind "Free time ending") · a
new daily job (migration 408; production still needs migration 407 first) · the staff-side Story and audit log. No price,
plan or gate change: `PLAN_PRICING_FACTS.md` untouched.
**Open, not decided here (owner rulings still to make):** whether a Super admin may delete a portal while free time is
running; who sees the Overview Keep Premium button (head coach versus the portal's owner); whether Keep Premium should
outlive the 30 days after the end.
**Handoff:**
```
HANDOFF → /docs: the coach's help for the Overview band and the two emails; staff help for the daily job and the Story.
HANDOFF → /marketing + /billing: read the two emails' copy (subject, lead, body, button) in lib/portal-free-time.ts
  (portalEndingEmailWords) against the brand voice and the no-price, no-"lose" rule; /billing confirms Keep Premium's
  no-trial checkout.
HANDOFF → /plan: nothing new; the plan's Stage 4b record carries the build. Walks and the production steps (mig 407, then
  408 after the code is serving) are the owner's.
```
**Supersedes:** Stage 4b Q7 ("in the product only, no email"; plan record, not a log entry).

---

### 2026-10-27 — One sponsor list per organization; each sponsor says where it shows; a club sponsor is not automatically a tournament sponsor (Decided; logged 2026-11-10)
**Status:** **Decided** (owner, 2026-10-27, Public tournament pages Ask 5, ruled as recommended with the owner's note below).
**Logged 2026-11-10 (truth-up, found missing by the Board Ready gate review).** The plan gate for tournament sponsor display
is **owed** (see "Not decided").
**Decision:**
1. **One sponsor list per organization, and each sponsor says where it shows:** the club site, and/or chosen tournaments. A
   club adds a business once and ticks the tournaments it backs; a tournament-only organizer uses the same list for its
   events only. (A separate per-tournament list was the rejected alternative: it makes a club enter the same business twice.)
2. **A club sponsor is not automatically a tournament sponsor.**
3. **Owner's note, 2026-10-27:** sponsors follow branding's logic. The organization can put its sponsors on its tournaments
   or let its tournament organizers put their own; a tournament organizer not linked to a club gets its own sponsors section.
**Not decided (stays as the sources mark it):**
- **Which plans show tournament sponsors:** "an owner + `/strategy` call". The plan only **leans** to following the Tournament
  Plus branding gate (a free event cannot show even its own host's logo), with a free event's editor showing sponsors locked.
  **Owed.** Per 2026-11-10 it is decided together with Board Ready Stage 6.
- The drawing of the choice (where the organization's choice lives, what a tournament organizer sees) is not drawn yet.
**Rationale:** `docs/projects/active/PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md` §7 (and the §10 Ask 5 ruling); `memory/design_decisions.md`
2026-10-27 "Public tournament pages: all seventeen asks ruled as recommended".
**Affects:** roadmap (the "Side · Sponsors" item of the public tournament pages ladder); gates (owed).
**Handoff:**
```
HANDOFF → /plan
- Public tournament pages "Side · Sponsors": where-it-shows on each sponsor, the editor control, an org with no club site
  getting a sponsor list, the Overview strip; the plan gate stays owed to /strategy and rides Board Ready Stage 6.
```
**Supersedes:** nothing. **Relates to:** 2026-11-10 Board Ready gates.

---

### 2026-10-27 — A card from outside the club's country: the club is billed Stripe's extra cost, never the family; comped clubs get their own invoice for Stripe fees
**Status:** **Decided** (owner, 2026-10-27, Club Tier Stage 12d, round 3). **Decided, not built**: the 12d-1 build carries
it. Online payments stay off in production until counsel signs off.
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **Stripe's extra cost on a card issued outside the club's country is billed to the club** (customer words: "outside your country", owner 2026-10-27, since clubs may be US-based later), as one more line on the same bill as the
   dispute and returned-debit fees, from Stripe's own figure, every club included. **The family is never charged more:**
   no surcharge, no card-first pay step. This supersedes point 2 of the 2026-10-26 GST/HST entry below.
2. **The payments terms must say these charges are possible.** Owner: *"this is not something we should cover and they
   should understand there could be additional charges if they run a tournament and host a team from another country. In
   fact, I believe this assumption is common, let's just make sure our terms explain that these additional charges are
   possible."*
3. **A club with no subscription invoice to ride on (comped, free) gets its own invoice for its Stripe fees, paid
   through Stripe and tracked in platform admin like other payments.** An unpaid one shows there; nothing switches off by
   itself.
**Rationale:** the foreign-card extra arrives only after the card is entered. Stripe bills it to the platform, never the
cardholder, and the hosted pay page fixes the price before the card is typed. Charging the family would mean a new pay
step plus the card networks' surcharge rules (and Quebec's ban). Billing the club gets the same money back with neither
problem, and follows the 2026-10-26 rule that every Stripe fee a club's payments cause is the club's.
**Affects:** the Facts doc facilitated-payments riders (the foreign-card rider changes; counsel's surcharge question no
longer covers a charge by card country) · the 12d-1 build (one more fee kind; the standalone invoice) · counsel's terms
brief (plan §6) · help.
**Handoff:**
```
HANDOFF → /plan: done (CLUB_TIER_STAGE12D1_BUILD_PROMPT.md carries all three points).
HANDOFF → counsel (owner step, plan §6): the terms name the Stripe costs billed to the club, comped and free included.
HANDOFF → /marketing: the invoice line and help sentences for the foreign-card cost (in CLUB_TIER_STAGE12D_COPY.md).
```
**Supersedes:** point 2 of "2026-10-26 — GST/HST on the processing fee is paused; a card from outside Canada is charged
more (gated)…".

---

### 2026-10-26 — A comp covers the subscription only: every Stripe fee a club causes is the club's, comped or not; card dispute fees are invoiced like the returned bank debit fee
**Status:** **Decided** (owner, 2026-10-26, Club Tier Stage 12d asks 1 + the follow-up, two rounds the same day). **Decided,
not built**: the 12d build carries it. Online payments stay off in production until counsel signs off, so no club is billed
by it yet.
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **A comp (the Founding Season 2027 comp, operator free time, any free plan) covers the FieldLogicHQ subscription and
   nothing else.** Owner: *"comped clubs do not get any reprieve on Stripe fees in any capacity, we are only comping their
   subscription."*
2. **A card dispute's Stripe fees are the club's**, billed to the club, **free and comped clubs included**: Stripe's fee when
   a dispute arrives (never returned) and its fee when the club answers (Stripe returns that one on a win, and it then comes
   off the club's bill). The amount is Stripe's own figure at the time, never typed. The family is never charged.
3. **The CA$5 returned or reversed bank debit fee is billed to comped and free clubs too**, which supersedes point 3 of the
   entry below. Points 1, 2 and 4 of that entry stand.
**Rationale:** owner: *"we especially don't want to give free clubs incentive to rack up many $15 charges on us with no
ability for us to recoup since we are comping them."* Stripe bills every dispute fee to the platform on these direct
charges (fees_collector = application), so an exempt club's disputes are a cost FieldLogicHQ can't recover. The comp was
sold as a free subscription; Stripe's per-event fees were never part of it. Research: `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md`
§0 state (12d) and the 12d drawings' D3 page.
**Affects:** the Facts doc facilitated-payments line · `lib/platform-debit-fee.ts` (today stamps a comped club
`exempt_reason = 'comped'` and a club with no subscription `no_subscription`: both must bill) · the club's FieldLogicHQ
invoicing (a comped club has no subscription invoice until its comp ends, so it needs its own invoice) · in-app help (three
articles say a comped club isn't billed) · no pricing-page fact (facilitated payments are not on it yet).
**Handoff:**
```
HANDOFF → /plan (the 12d build prompt)
- Remove the comped / no-subscription exemption; bill a club with no live subscription on a standalone invoice; decide what
  an unpaid one does (default to propose: it shows on the platform team's Online payments view; nothing switches off by
  itself). Card dispute fees ride the same mechanism, from Stripe's figure, with the won answering fee credited back.
HANDOFF → /docs (in the same build, never before it: today's help is true to today's code)
- house-league.tsx (the bank-debit article), org.tsx (Payouts article + its searchText), tournaments.tsx (the bank-debit
  note + searchText): "a club on a complimentary plan isn't billed" comes out; dispute fees are explained the same way.
HANDOFF → /marketing
- The dispute-fee invoice line and the help sentences: read plainly, not as a penalty; a comped club's owner should not
  read it as the comp being withdrawn ("your subscription stays free; Stripe's fees are passed on").
- Founding Season surfaces: check nothing sold the comp as covering payment fees (owed; not checked in this session).
```
**Supersedes:** point 3 only of "2026-10-26 — A returned or reversed bank debit's CA$5 is the club's… a free or comped club
is not billed".

---

### 2026-10-26 — GST/HST on the processing fee is paused; a card from outside Canada is charged more (gated); US clubs get their own review
**Status:** **Decided; point 2 SUPERSEDED 2026-10-27** by "A card from outside the club's country: the club is billed…" above (the
club pays Stripe's extra, never the family; its gates below no longer apply). **Points 1 and 3 SUPERSEDED 2026-10-31** by
"FieldLogicHQ charges its own sales tax…" (FieldLogicHQ is now registered: tax goes on top of the fee; the US review is done).
**Decision:**
1. **No GST/HST on the online-payment processing fee for now.** FieldLogicHQ is pre-revenue and well below the $30,000
   small-supplier threshold. Nothing changes on the pay button, the receipt, the Payouts card or the set-up window. The
   accountant questions stay drafted (12d drawings, D1) for when it's reopened.
2. **A card issued outside Canada is charged more** than the published card rate, to cover Stripe's extra percentage for
   international cards (+0.8% read 2026-10-26, which FieldLogicHQ otherwise pays out of the fee). The amount is computed
   from Stripe's figure, never typed in copy.
3. **Clubs located in the US (USD cards paying USD clubs) get their own review** before any takes payments: the account
   set-up, fee treatment and tax would differ. Task list line added 2026-10-26.
**Rationale:** at today's rates an $800 card payment leaves FieldLogicHQ about $3.14 after Stripe's costs, and a foreign
card's extra turns it to about −$3.50 (computed on the 12d drawings' D2 page from `lib/plan-config.ts`). Tax inside the fee
would take it to about −$0.25, which is why the question matters once FieldLogicHQ is registered.
**Revisit trigger (recommended by the session, NOT ruled):** the threshold counts the whole processing fee FieldLogicHQ
takes, not its margin after Stripe, so fee revenue alone reaches $30,000 at roughly $850,000 of card payments. Reopen
D1 before then.
**Affects:** the Facts doc facilitated-payments line (two riders close, one becomes a gated decision) · the pay flow (point 2
needs the card known before the total is shown, which Stripe's hosted Checkout doesn't do) · counsel's memo.
**Handoff:**
```
GATES on point 2 (each must pass before it is built; if either fails, the fallback is to absorb the cost and count it)
- /billing: confirm in Stripe's current docs that the extra can be added after the card is entered on our flow. Stripe's
  surcharge feature (read 2026-10-26) is a public preview, Canada credit cards only, max 2.4%, "consistently across card
  networks or card products", and not in hosted Checkout.
- counsel: the card-surcharge question already owed (a card-only family fee may be a surcharge under the card networks'
  Canadian rules) now also covers a charge by card country, and the Quebec position.
HANDOFF → /plan
- The 12d build prompt leaves point 2 out of the main build; it becomes its own part once the gates pass.
HANDOFF → /marketing (when point 2 is built)
- The family's words for the extra, shown before they confirm; never a typed figure.
```
**Supersedes:** nothing; it settles two riders of "2026-07-28 — Facilitated payments…" (the GST/HST display and the
international-card surcharge-or-absorb policy).

---

### 2026-10-26 — A returned or reversed bank debit's CA$5 is the club's, billed on its next FieldLogicHQ invoice; a free or comped club is not billed
**Status:** **Decided; point 3 SUPERSEDED 2026-10-26** by "A comp covers the subscription only…" above (comped and free
clubs are billed too); **point 4 SUPERSEDED 2026-10-27** (owner ruling 3, Stage 12d-1: a returned debit is billed at
Stripe's own figure read from the platform's balance, as a reversed one is, and nothing when Stripe charged nothing; the
constant is gone; built on dev 2026-10-27, Part 5b). (owner, 2026-10-26, at the Club Tier Stage 12c build start — answer 2 in the stage plan §0k, after
the research on how Stripe charges it; the option chosen was *"Invoice line; comped clubs exempt"*). **Built on dev 2026-10-26
(Stage 12c Part 6a)**; deployment state lives in the release-history record. Online payments stay off in production until
counsel signs off, so no club is billed by it yet.
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **Stripe's CA$5.00 fee for each bank debit that fails or is disputed is the club's cost, not FieldLogicHQ's.** It covers a
   debit the bank returns while it clears and one reversed after it cleared (a dispute on a bank-debit charge).
2. **How it is recovered:** each one is recorded against the club and billed as a **"Returned bank debit" line on the club's
   next FieldLogicHQ invoice.** The family is never charged for it.
3. **A club with no live paid subscription is not billed.** That covers a comped club (the Founding Season 2027 comp) and
   operator free time. FieldLogicHQ absorbs the fee until the club pays us.
4. **The figure is a constant, printed from one place:** `RETURNED_BANK_DEBIT_FEE_CENTS` (500) in `lib/plan-config.ts`,
   held to the Facts doc by a unit test. No surface types it.
**Rationale:** Stripe puts payment-failure and dispute fees on the platform on these direct charges (fees_collector =
application), and the fee payer can't be set per fee. A debit from the club's own account isn't available while Stripe
carries losses, and Stripe's cost pass-through is a private preview that doesn't name this fee. The invoice line is the
one recovery path open today. The cost follows the club's own collection choice, and exempting comped clubs keeps the
comp promise ("free as sold"). Research and options: `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md` §0k.
**Affects:** the Facts doc facilitated-payments line (already records it) · `lib/plan-config.ts` (the constant) · the club's
FieldLogicHQ invoice (a new line kind) · in-app help (Payouts and bank debit articles say a returned debit is billed to the
club, no figure) · no pricing-page fact (facilitated payments are not on the pricing page yet).
**Handoff:**
```
HANDOFF → /marketing
- The invoice line's wording ("Returned bank debit · date") and the help sentences that explain it: confirm they read
  plainly to a club treasurer and don't sound like a penalty.
- When facilitated payments reach the pricing page or a sales surface: say a returned bank debit's fee is billed to the
  club, print the figure from the constant, never typed.
HANDOFF → /billing
- Nothing to build (built in 12c). Before any billing release: the unbilled-fee list is the support console's follow-up;
  a failed invoice line is not retried by itself.
OPEN QUESTION (not a decision)
- Ask Stripe whether the pre-authorized-debit failure fee is pass-through eligible. If it is, pass-through replaces the
  invoice line and this entry is superseded.
```
**Supersedes:** nothing. It completes the 2026-07-28 facilitated-payments entry, which named the rates but not who carries a
failed debit's fee.

---

### 2026-10-26 — The Founding Season offer closes early (end of October 25, 2026); every account already in keeps its free season through September 30, 2027 exactly as sold; a new Premium coach pays at sign-up
**⚠ SUPERSEDED IN PART by 2026-11-19 "…the Founding Season is REMOVED from the product":** the holders keep the date
and the promise, carried by ordinary free time; the Founding machinery (card window, 2028 choice, send book) goes.
**Status:** **Decided** (owner, 2026-10-26 — *"given we are almost at November and no coach has signed on, I think we can go
ahead and remove all founding season marketing and functionality"*; then, on the three choices put to him, **"Close the
offer, honour existing"** and **"No trial, pay at signup"**). **Built on dev 2026-10-26, same session**; deployment state
lives in the release-history record.
**Decision:**
1. **The sign-up window closes at the end of October 25, 2026 (Eastern)** instead of December 31, 2026
   (`FOUNDING_SEASON_SIGNUP_CLOSE` 2026-10-26T04:00Z, was 2027-01-01T05:00Z). Every offer surface takes the closed state it
   already had, walked in the §150 rehearsal: no homepage panel, no "$0 through" price, no sign-up pills, no persona-page or
   onboarding offer. New organizations and new Premium Coaches Portals pay the **list price through Stripe**.
2. **Every account already holding the comp keeps it through September 30, 2027, exactly as sold** (`FOUNDING_SEASON_END`
   unchanged), with everything that serves it: the billing page's free-season block, the June 2027 card window, the 2028
   plan choice, the platform-admin Founding view and desk, and the `founding_*` send book. 2026-10-12 point 5 stands for
   them. The account-first eligibility rule (2026-10-18/19) keeps working against the new close: an account made by it,
   whose start sign-up came for an organization or a portal, still gets the comp when it creates it. **"As sold"
   includes the holder's own deadline** (found by `/review` the same day, and built to the ruling, not a new one). A
   holder on the free plan was told *"the free season is yours if you upgrade by December 31"*, so it keeps Tournament
   Plus at $0 on any upgrade until the end of December 31, 2026. The lock lines, the plan panel and Plan & billing show
   the checkout's own answer. **A comped Premium portal that was cancelled reactivates on its comp, not at $29.**
   Without that, the paid path charged the coach and could not restore the portal.
3. **The offer's marketing comes off the site.** The pricing FAQ drops the Founding Season question after the close rather
   than answering "can I still get it?". The three live campaigns that sell the offer are **retired**:
   `spotlight_coaches_org`, `spotlight_coaches_coach` and `spotlight_full_picture`, with their copy kept verbatim as the
   database rows hold it, the same as the retired Club spotlights.
4. **No Premium trial is added.** A new Premium Coaches Portal pays $29/month or $290/year at checkout. (The premise that
   coaches "still have their trial period" was wrong: `trialDays` for `team` is 0, and the comp was the only free period a
   coach ever had.)
5. **Removing the Founding machinery from the code is deferred** until the last comp ends. Most of it exists to serve the
   accounts point 2 honours.
**Rationale:** the offer had run since July (Premium) and September (the dates) without a coach taking it, and it was
blocking real Stripe purchases on dev, so the §384 walk could not buy Tournament Plus. Closing the window costs nothing
already promised. Ripping the functionality out would either strand the three real accounts on the comp (nothing ends it,
and a comped account has nothing it can buy) or quietly break "the offer stays exactly as sold". Pre-revenue: this tests
whether list-price self-serve converts with no promotion.
**Affects:** `lib/plan-config.ts` (the close instant); the `/pricing` FAQ; the campaign registry (three retired); every offer
surface (by the existing window check, no code change); `PLAN_PRICING_FACTS.md` (Promotions, the two "$0" cells, the
Premium "purchasable" cell); `memory/project_pricing_strategy.md` (nothing to change, it points at the Facts doc). **No
price, name, band, SKU, feature key or gate value moved.** Coach checkout now runs the paid $29 Stripe path in production.
**Handoff:**
HANDOFF → `/release` — at the next promote: confirm Amplify carries no `NEXT_PUBLIC_FOUNDING_SEASON_SIGNUP_CLOSE` override,
and that the Premium Coaches Portal's live Stripe prices are wired and buyable (until now production only ever ran the $0
comp path for coaches). No data migration ships with this.
HANDOFF → `/marketing` — `PRICING_PAGE_COPY.md` (31 Founding Season mentions) describes an open offer. Mark it closed and stop
it reading as live copy; no customer surface needs new words, because the closed state is already written.
HANDOFF → `/docs` — none for customers (no customer help article sells the offer); the platform-admin articles on the
Founding desk stay true while comps run.
HANDOFF → `/plan` — the Founding Season plan records the early close and moves the code removal behind the last comp's end
(October 1, 2027).
**Supersedes:** 2026-09-07 Founding Season 2027, on the **sign-up close date only** (December 31, 2026 → October 25, 2026);
its end date, its September ask and "no second promotion" all stand. **Refines:** 2026-10-18 eligibility (the rule is
unchanged; the close it reads moved).

---

### 2026-10-26 — Refunds of a club's FieldLogicHQ subscription charges are made from the support console, by Super admin and Billing, back to the card only
**Status:** **Decided** (owner, 2026-10-26: Support console Stage 3 drawings, Q1–Q3, every recommended box ticked —
https://claude.ai/artifact/FdTWB58ne1jgsBXSwutdLX; recorded in `memory/design_decisions.md` 2026-10-26 and the plan
`PLATFORM_ADMIN_SUPPORT_CONSOLE_PLAN.md` "Owner rulings 2026-10-26"). The owner confirmed at the build gate that Stripe's
**Refunds** customer email is **on in production**. **Built and committed on dev 2026-10-26** (`270211ca0` · `4bfc9ca41` · `6c6d0da7e` · `d77ee9da9` · `e764efd90` · docs `bc9616345`); deployment state lives in the release-history record.
**Decision:**
1. **Who:** Super admin and Billing refund a club's subscription charge from its Money tab. Support reads Stripe's side and
   hands a refund on. No other role refunds.
2. **Never your own club** (the wide check: a member, a pending invite, a coach on one of its teams, an owner or billing
   owner of a Coaches Portal it pays for, or the staff email is the club owner's or the Stripe customer's). Free time
   adopts the same check.
3. **No dollar cap.** A charge **older than 6 months**, or a **sixth refund by one person in 24 hours**, needs a Super admin.
4. **All or part**, several parts up to the charge; **only to the original card** (the only destination Stripe offers).
5. **The customer hears through Stripe's own refund receipt; no email from us.**
6. **Credits and balances stay in Stripe** (kickoff Q7, 2026-10-24).
**Rationale:** a refund can only return a customer's own money to the card it came from, never more than they paid, so the
risk is revenue given back without cause, not money taken: the useful limits are who, never your own club, and being seen
(every refund is on the club's Story with the staff member's reason, and in the audit log), plus a daily brake for a stolen
or misused Billing login. The drawings' reasons beside Q1–Q3.
**Affects:** support console only (Money tab, refund window, Story, audit log). **No price, plan, packaging or gate moves;
`PLAN_PRICING_FACTS.md` needs nothing.**
**Handoff:** none to `/marketing` or `/billing` (no customer-facing promise changes; the customer's only new touchpoint is
Stripe's own receipt). Release step: the owner's Stripe Refunds email stays on in production.

### 2026-10-25 — Operator free time: staff may give a club a plan, sections or a billing status for a while, with no price and no card
**Status:** **Decided** (owner, 2026-10-25: the eleven Stage 4 drawing rulings, every recommended box ticked, and the four
build-gate calls; plan `PLATFORM_ADMIN_SUPPORT_CONSOLE_PLAN.md` "Owner rulings … (Stage 4 drawings)" and "Stage 4 build
gate"). **Built on dev, committed `6c8f8fb89` · `5353f2cf3` · `e9bb0b059` · `a26ec5165`; walk §379 owed; not released.**
**Decision:**
1. **Free time is an operator grant above a club's own plan.** It gives a whole plan (Tournament Plus, Club, Club ·
   Association; League is not given), one or more sections the plan lacks, or a billing status that reads as active, free
   through a **last free day**. Every part of the product treats the club as on that plan until that day, and on its own
   plan the moment after, with nothing scheduled and nothing charged. It has **no price, no card and no invoice**, and the
   owner is not emailed.
2. **Who and how long:** Super admin up to **12 months** from today, Billing up to **6**, always with an end date and a
   reason; never to a club the staff member belongs to. No other role can give it.
3. **What refuses it:** a plan is refused while Stripe charges the club for a plan (they would pay for one and use another),
   when the club already has a plan given (change its end date instead), and when it is already on the top plan; sections
   and billing status remain available. A **Coaches Portal** gets none in Stage 4 (the door is absent), and a **public demo
   club** gets none.
4. **Change the end date, End it now, Put it back** exist on a running grant; **comp period** is no longer given from the
   console or Bulk changes (it never gave a club anything). Founding Season is read as free time but is not moved until its
   own turn-off decision, and cannot be ended in bulk.
5. **Billing reads the plan the club PAYS for, always** (checkout, moves, downgrades, cancel, next-season choice, plan
   events); access reads the plan the club is on right now. Revenue metrics, the Founding email audience and "card payment
   failed" read the stored plan on purpose: free time is never revenue.
6. **Tournament fees post to the club's Accounting book during free time** (the fee book follows access).
7. **The customer sees one phrase everywhere: "Free through {last free day}"** (amber in the last 14 days; "Free time ended"
   for 30 days after). Never a price, never the reason, never who gave it. Staff see it on the club's record, a Free time
   list (Everyone · Founding Season · Given by staff) and Today's "Free time ending" (14 days, counted by club).
**Rationale:** Support needs a safe, visible, self-ending way to keep or open up a club (pilots, make-goods, grace periods)
that does not rewrite the billing record, cannot be forgotten (it ends by itself), and cannot leak into revenue or bills.
**Affects:** `PLAN_PRICING_FACTS.md` (one inclusions line; no price, name, band, SKU or gate value moved); in-app help (done in
the finish pass); no pricing-page copy (free time is not an offer and is never advertised).
**Handoff:** none outstanding to `/marketing` (customer strings were signed off at the build gate). `/billing`: the finish
review's findings are recorded in the Stage 4 plan.
**Open, Proposed (NOT decided):** (a) a club could take up to 12 months of free Club and then the full 90-day Club trial;
moot until Club is on sale, decide before it is. (b) Free time for a Premium Coaches Portal (S4b) is a recommendation only.

### 2026-10-25 — Who pays the processing fee is the club's choice: families pay by default, a club may pay it itself
**Status:** **Decided** (owner, 2026-10-25, Club Tier Stage 12 Ask A14, ruled as recommended in the drawing round at
https://claude.ai/artifact/X7quYgnDpiWV9Dh76TYm57; the owner raised the question on 2026-10-24: *"is it too
complicated to allow the club to choose where the fee comes off of?"*). Not built — Stage 12a builds it.
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **One club-wide choice on the Payouts card:** "Families pay it" (the default) or "The club pays it". It is not per
   program or per event.
2. **Families pay it:** unchanged from 2026-07-28. The fee is added to what the family pays and shown before paying; the
   club nets the full fee.
3. **The club pays it:** families pay the registration or entry fee alone, with no fee shown. The processing fee comes
   out of each payment and appears in the club's books as a "Payment processing" cost (never a reduction of fee revenue).
4. **Same rates either way** (`PLAN_PRICING_FACTS.md`); only who pays moves. FieldLogicHQ's take is unchanged.
5. The club is told the rates and makes this choice in "Before you set up payouts", before Stripe's onboarding (which
   never shows our fee). It can change it later; a change applies to payments started from then on.
**Rationale:** Clubs differ: some price the fee into their registration and don't want a second number at checkout. It
is cheap to build (one setting, a pay block without the fee, one cost line). It is also the ready fallback if counsel
finds that a fee the family pays only when paying by card is a card surcharge under the card networks' Canadian rules
(capped, notice and disclosure required, not allowed in Quebec). That question has been added to counsel's list; the
2026-07-28 counsel memo did not ask it.
**Affects:** `PLAN_PRICING_FACTS.md` facilitated-payments line (rider "org-absorb override" closed; "organizer always
nets the full fee" now holds while families pay); Stage 12 plan (§0b A14, 12a). No price, name, band, SKU or feature key.
**Handoff:**
HANDOFF → `/plan` — ✅ in place: rides the Stage 12a build prompt (the setting, the "Before you set up payouts" window,
the cost line).
HANDOFF → `/billing` — none: the gate is unchanged (one key, every paid org plan); the rates are read from
`lib/plan-config.ts` when 12a is built.
HANDOFF → `/marketing` — none yet: no copy promises payment collection until it is built and counsel has signed off
(2026-07-28 rule). When copy is written, it must not say "families always pay the fee" or "the club always nets the full
fee".
**Supersedes:** amends "2026-07-28 — Facilitated payments…" (family-pays becomes the default of a choice, not the only
mode) and point 2's "the club nets the full fee" in "2026-10-19 — The Club release has NO date…" (true while families
pay).

---

### 2026-10-19 — The Club release has NO date and includes payments processing (house-league registration is a payments flow) and a club's own web address (Stage 4e)
**Status:** **Decided** (owner, 2026-10-19, in the Club Tier Stage 4 session — *"I am not married to any specific dates but will release when the product is fully ready, and that includes payments processing. the release will depend on all of these being complete"*; and on the own address: *"yes include web address with your recommendation"*). **Which plans carry the own web address = Decided the same day** (owner picked "Every plan with a public site", 2026-10-19).
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **No date.** The first Club production release ships when every stage of the Club Tier readiness plan is complete or cancelled by the owner — nothing else sets its timing. The 2026-06-22 "target H1 2027 launch" and the 2026-07-28 "launch H1 2027, after the Jan 2027 billing cliff… launching earlier requires amending this entry" no longer govern it.
2. **Payments processing is inside the release.** Facilitated payments (the 2026-07-28 model, unchanged: direct charges on the club's own Stripe Express account, the club nets the full fee, family-pays cards 3.5% + $1.50 / bank debit 2.5% + $1.00, all paid org tiers) must be built and live before the Club release. **House-league registration is a payments flow**, beside tournament registration (it was never named before); its flow questions sit in the Club plan's Stage 9 note. **Counsel sign-off remains the launch gate** for payments, and so now for the release.
3. **A club's own web address is inside the release** as Club Tier Stage 4e: true hosting on the club's domain (the club owner connects it once in Settings; the club's public pages, shared links, previews and sitemap use it; sign-in and the admin stay on FieldLogicHQ), after a hosting spike. **Not** masking/framing. Domain forwarding (a registrar redirect) is documented in help now as the no-build interim.
4. **Decided — packaging of the own web address:** included, at no extra charge, in **every plan that carries the public site** (League Plus, Club, Club · Association), riding the same gate as the public site and org branding (2026-07-31: org branding is a League/Club benefit). Not a paid add-on: every documented competitor includes it in the plan that carries the site (TeamSnap's business websites, SportsEngine, PlayHQ at A$35/mo with the domain optional, and TeamLinkt on its FREE Core plan), so charging extra would be a switching blocker we invent ourselves. (Offered and not chosen: Club and Club · Association only; a paid add-on.)
**Rationale:** Ten real club sites reviewed 2026-10-19 (Stage 4 drawings, "Ten club sites"): 8 of 10 run on their own domain (the 2 that do not are on free or low-end tools); 6 of 10 were confirmed taking card payment at house-league sign-up and none was found offline-only. A club leaving TeamSnap, SportsEngine or RAMP would otherwise give up both its address (printed on flyers, jerseys, social bios, ranked in search) and online payment — the two most concrete switching costs found. A fixed date would ship the release without one of them.
**Affects:** roadmap (Club release scope and timing); packaging (the own web address rides the public-site gate); `PLAN_PRICING_FACTS.md` (the facilitated-payments line loses "launch H1 2027 — binding"; a new not-yet-built line for the own web address); the Club plan (§7, Stage 4e, Stage 9 note — already recorded there 2026-10-19).
**Handoff:**
HANDOFF → `/plan` — ✅ DONE 2026-10-19 (Club Tier Stage 12 planned: 12a foundation, 12b house league, 12c tournaments, 12d hardening; 4e placed in the ladder): fold facilitated payments into the Club Tier plan as release work (a stage or a linked plan): the house-league flow plus the tournament flow from `FACILITATED_PAYMENTS_SCOPING_PLAN.md`, counsel as its gate; Stage 4e gets its spike-first build prompt with the Stage 4 prompts.
HANDOFF → `/billing` — the own web address rides the existing public-site gate (`module_public_site`: League Plus, Club, Club · Association) — no new plan key, no price change; facilitated payments stays all paid org tiers.
HANDOFF → `/marketing` — none yet: no copy promises payment collection or own domains until each is built (the 2026-07-28 counsel rule stands).
**Supersedes:** the sequencing clause only of "2026-06-22 — Monetization: facilitated payments are the real size-scaler" and of "2026-07-28 — Facilitated payments: the Q4 scoping questions…" (point 6). Extends "2026-10-16 — The Club production release waits for EVERYTHING…" (adds payments processing and Stage 4e to its "inside, by name" list).

---

### 2026-10-19 — A club's own public pages advertise nothing at any width: no Discover or Pricing, and the platform's phone bar leaves them
**Status:** **Decided** (owner, 2026-10-19 — Club Tier Stage 4 Asks 7 and 8, "as recommended", from the drawings at https://claude.ai/artifact/QhdgL1QnfRndu4ZAoTB67k).
**Decision:**
1. A club's own public pages (home, Teams, a team, a tryout, the club Tryouts page, house league, past tournaments, About) show **no Discover and no Pricing at any width** — desktop included. The club's branded header carries Sign in.
2. **The FieldLogicHQ phone bar (Home · Scores · Sign in) is removed from a club's own pages.** Tournament pages keep it, where Scores is the point.
3. Unchanged: the quiet "Built on FieldLogicHQ" credit in the club's footer (2026-07-30) stays; prospects on FieldLogicHQ-owned surfaces still see Pricing and Run a Tournament (2026-08-01 point 1).
**Rationale:** the 2026-08-01 rule's own sentence is "customers' branded pages advertise nothing"; desktop had kept Pricing and Discover. On a phone the bar's "Home" goes to FieldLogicHQ's directory while the club's own Home tab sits at the top (two Homes, one leaves the club), and it covers about 72 px of every phone screen. Ten real club sites showed vendor chrome and ads on a club's page (TeamLinkt, Spordle, SportsEngine) as a recurring failure, not a norm to follow.
**Affects:** navigation chrome on org public pages only (the build is Stage 4b). No price, plan, gate or SKU change — `PLAN_PRICING_FACTS.md` untouched.
**Handoff:**
HANDOFF → `/plan` — rides the Stage 4b build prompt (already scoped there).
HANDOFF → `/marketing` — none.
**Supersedes:** amends "2026-08-01 — Acquisition chrome is for PROSPECTS…" point 2 (phone-only Pricing shed → every width, Discover too) and "2026-08-01 — How much FieldLogicHQ sits on a customer's public org pages…" D1 (the app frame is removed from a club's own pages; this IS the re-opening its binding follow-on anticipated, decided the other way for club pages).

---

### 2026-10-19 — Marketing claims only what ships: Club's "invoicing" and "payment reconciliation" come off until built; "no ads on your site" is a Proposed line
**Status:** **Decided** — the truth rule and the routing (owner, 2026-10-19, Club Tier Stage 4 Ask 11 "route as listed", which made the accounting wording a /strategy call). **Proposed** — the positioning line in point 3 (**superseded 2026-12-01** by "Club News rides the public site's plans…", N21, narrowed).
**Decision:**
1. **"Invoicing" / "team invoicing" and "payment reconciliation" do not appear in Club copy until each exists.** Checked 2026-10-19: false today. The club can allocate a cost to teams and send reminders (Allocations), approve coaches' payment requests and keep the ledger, budget and budget-vs-actual — but it sends no invoice and reconciles nothing. Reconciliation becomes claimable when bank reconciliation (inside the release, not yet planned) ships; invoicing only if team billing is built (facilitated payments could carry it) or the product's allocations are described as what they are.
2. **"Field bookings"** on the homepage stays (true since permits shipped 2026-10-13). The For clubs page leaves "Coming soon" at Stage 8.
3. **Proposed positioning line** (⟶ **superseded 2026-12-01**, see the top entry "Club News rides the public site's plans…", N21): "No ads, no vendor news, ever, on your club's site" — true of our public pages today; worth saying only once Stage 4 makes the site worth choosing. Ten-site evidence: TeamLinkt runs ads on its clubs' sites, Spordle shows its own news and a 116-partner consent wall.
**Rationale:** the Club Tier plan's own audit (2026-09-25) lists "No invoicing, no reconciliation" and the claims are still live on the pricing section, plan articles and homepage while Club is not yet on sale; a buyer who reads them and finds neither is lost at the first demo.
**Affects:** customer copy (pricing section Club card and comparison line, Club plan article, homepage Club tier line). No price, plan or gate change.
**Handoff:**
HANDOFF → `/marketing` — ✅ DONE 2026-10-19 (same session, uncommitted; the in-app help's plan list fixed too, and the copy record's Accounting upsell line): rewrite the four Club accounting lines to what exists (ledger, budgets, budget vs actual, team allocations with reminders, coaches' payment requests), keeping the room to add reconciliation when it ships; the same claims in the copy appendix `docs/agents/brand/PRICING_PAGE_COPY.md` (the Club accounting bullet, the "Team invoicing" and "Payment reconciliation" comparison rows, and the closing Club paragraph — found by the 2026-10-19 drift check); hold the "no ads" line until Stage 4 is built and the owner ratifies it.
**Supersedes:** nothing; executes the Club Tier plan's F10 / Stage 8 marketing-truth item.

---

### 2026-10-19 — No household money: Club Tier Stage 5d is cancelled (no sibling discount, financial assistance, household payment plan or sibling credit move)
**Status:** **Decided** (owner, 2026-10-19, in the session that asked what 5d was waiting on: *"we do not need to
overcomplicate this financial aspect of our product for things like financial assistance, sibling discounts, payments
plans, etc. teams can lower fees for players, typically for house leagues players just all pay the same fee and don't
any fancy accounting around it."* Recording it here was offered and accepted in the same session.)

**Decision:** Stage 5d of `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` ("household money", from the Families Book's P3) is
**cancelled in full**, the owner's "Cancel all four" under Stage 5 Ask 21:
- no sibling discount, no financial assistance, no household payment plan, no moving a credit between siblings;
- no "confirm this household" step either: it existed only to gate those four money features. Whether two rows are the
  same child stays with 5b's duplicate review, which is unchanged.

The product's answer to a family who needs help is the one it already has. **A rep team lowers one player's dues, or sets
that player an installment schedule, in the team's own book** (the coach's per-player credit and schedule). **House league
is one flat fee, paid or not.** Under the 2026-10-16 entry below, a cancelled item leaves the Club release, so Stage 5
(Families) now ends at 5c.

**Rationale:** clubs in this segment don't account for these things. House-league families all pay the same fee, and a rep
team handles a hardship case by lowering that one player's fee, which the coach can already do. The four features would
have added complexity and broken an existing ruling. For a rep child, a club-side discount or plan means the club writing
into the team's book, which Stage 5c Ask 26 (2026-10-19) ruled against. For a house-league child there's no credit or
schedule to write into. And every feature would have moved real money on an inferred sibling relationship (Families Book
§8.5). Pre-revenue, with no customer asking for any of it, cutting it costs nothing. **The two `/strategy` questions the
5d drawing prompt was waiting on are now moot:** who funds a sibling discount, and whether League Plus gets household
money.

**Affects:** roadmap only. The Club plan's Stage 5 ladder and D9, the Club PM brief, the Families Book plan's P3 (its first
four items), the 5c/5d drawing prompt's Part B, TODO, and the Club hub's Stage 5 Decisions. **No price, plan, band, SKU,
gate or customer copy changes:** a search of the product, help content and plan config found no surface promising any of
the four.

**Handoff:**
```
HANDOFF → /plan       — done in this session: 5d marked cancelled in the Club plan, PM brief, Families Book plan,
                        the 5c/5d prompt (Part B retired) and TODO.
HANDOFF → /marketing  — standing rule: no surface lists a sibling discount, financial assistance or a household
                        payment plan as a club feature. A per-player fee reduction on a rep team is the true claim.
HANDOFF → /billing    — none.
```
**Supersedes:** nothing in this log. It closes the Families Book plan's P3 household-money items, which were blocked on
§8.5 and never logged as decisions. **Relates to:** 2026-10-16 "The Club production release waits for EVERYTHING… an item
leaves it only when the owner cancels it" (this is such a cancellation).

---

### 2026-10-18 — Founding Season eligibility is the ACCOUNT's sign-up date: an account made by December 31, 2026 keeps the offer for the organization it came to start, even when that organization is created after the close
**Status:** **Decided** (owner, 2026-10-18 — Account-First Sign-up ask A5, *"Count from the day the account was made
(recommended)"*, pasted back from the hub https://claude.ai/artifact/PY5MgHrj9kjY6tCRPi7oLx). Edges (a) and (b) below
**Decided 2026-10-19** as recommended, with a third point (c) ruled the same day (owner, in the Part 2 build session).
Delivered by Account-First Sign-up Part 2 (organizations, leagues, the plan step) and Part 3 (Premium) — the plan records
the build state.

**Decision:** Account-first sign-up (owner direction 2026-10-18) makes the account first and the organization after the
email link, so the two can now fall on different days. **An organization created after the link is eligible for the
Founding Season comp when the ACCOUNT was created before `FOUNDING_SEASON_SIGNUP_CLOSE` (end of December 31, 2026,
Eastern)** — not only when the window is still open at the moment the organization is created. The comp's end date is
unchanged and the same for everyone (`FOUNDING_SEASON_END`, September 30, 2027), so finishing late gains nothing extra.
Scope and price are unchanged: Tournament Plus (+ the Premium Coaches Portal, edge b); Club still carries no offer
(2026-09-25 stands).

**Edges (Decided 2026-10-19, owner — each as recommended):**
- **(a) Which creation counts after the close — only the one the account came to start** (Run a tournament → its
  organization; Start a league → its league). Every other account made by the close (fans, parents, free-team coaches,
  invited staff) follows the closed window when it starts an organization in 2027. Owner's answer: *"Only the start they
  came for (Recommended)"*. Asked with the build session's correction on the record: the stated risk ("any number of
  organizations") is already blocked — an account can self-serve only one real organization (single-org, 2026-06-19) —
  so the edge's real effect is on that other population. Because the remembered door is the account holder's to edit,
  the build saves a **locked copy** of the door that only the server can write, and the offer reads that.
- **(b) The same rule for the Premium Coaches Portal — yes** (*"Same rule for Premium (Recommended)"*). An account made by
  the close through Coach Premium (or its claim link) keeps the free Premium Coaches Portal when it finishes setup after
  the close. Built in Part 3.
- **(c) The plan step after the close honours it — $0 on the first plan choice** (*"$0 on its first plan choice
  (Recommended)"*). Raised by the build session: the comp written when an organization is made is a marker; Tournament
  Plus becomes free when it is picked on the plan step, which read the window alone — so a January organization would
  have been charged $39. After the close, an organization that got the comp when it was made picks Tournament Plus at $0
  **on its first plan choice only**; one that chose free and upgrades later pays the list price, as "the free season is
  yours if you upgrade by December 31" already says.

**Rationale:** Every offer surface already says *"free through September 30, 2027 when you **sign up** by December 31,
2026"* (pricing FAQ and cards, `/for-coaches`, the offer bar, `lib/plan-config.ts` offer sentence). Under account-first,
signing up IS creating the account. Checking the window only at organization creation would break that promise for
anyone who signs up on December 31 and confirms or names their organization on January 2. Today the two moments are the
same click, which is why the rule never had to be written down.

**Affects:** the comp-granting paths (today: the organization sign-up `app/api/auth/signup/route.ts` L326, the signed-in
add-organization route `app/api/org/create/route.ts` L127, `app/api/league/create/route.ts` L191, the onboarding plan
route, `app/api/billing/create-checkout`, and the Premium setup `app/api/billing/create-team-checkout` L124) ·
`PLAN_PRICING_FACTS.md` Promotions (eligibility sentence added) · no customer copy · no price, plan, band or SKU.

**Handoff:**
```
HANDOFF → /plan       — done: ACCOUNT_FIRST_SIGNUP_PLAN.md § Rulings A5; Part 2 moves the comp to the step-2
                        organization create, keyed on the account's creation date; Part 3 the same for Premium (if b).
HANDOFF → /billing    — review the comp-granting change inside the build: one shared eligibility check for all
                        six granting paths; the Club exclusion (2026-09-25) must survive the move.
HANDOFF → /marketing  — none: "when you sign up by December 31, 2026" stays true, and is what this protects.
HANDOFF → owner       — done 2026-10-19: edges (a) and (b) ratified, (c) ruled.
```
**Refines:** 2026-09-07 Founding Season 2027, part 2 ("every comp-granting path keys off the signup window") — the
window is now read against the account's creation for the start sign-up's own creation. **Supersedes:** nothing.

### 2026-10-18 — In-app chat PAUSES; messaging returns later as announcements with replies, for families
**Status:** **Decided** (owner, 2026-10-18: the six asks of `docs/projects/active/CHAT_EVALUATION.md`, E1–E6, all ruled
as recommended, pasted from the Chat hub https://claude.ai/artifact/HsTsarRgc4fxjtLZ8Z3DVQ). **Not yet built.**
**Amended 2026-12-11:** E3's "counsel sign-off and its own new entry" is answered by "2026-12-11 — Messages returns with
families…" (a `/legal` read in place of counsel; the plans widen beyond the Club tier). The pause (E1) stands until that
release ships.

**Decision:**
1. **E1 · Chat pauses now.** Every chat door is hidden on every surface: the consumer app's Chat tab (and the global
   nav on public tournament pages), both Coaches Portals' Chat item, the tournament admin's Chat. **Rooms and messages
   are kept** (reversible; nothing is deleted). Organizers reach coaches through Messages (Communications), as they
   already do on events without chat.
2. **E2 · When messaging returns, it is "Messages", not chat:** announcements that reach every member (push where it
   works, email everywhere else, the sender sees who has seen it), with replies; conversation optional per room; the
   audience always comes from what the product already knows (a registration, a roster, a coaching role, a club
   membership).
3. **E3 · Families are the reason to bring it back,** in the Club tier, on Canadian safeguarding rules (no adult–player
   one-to-one messages; players under 19 never members, families are; at least two adult staff in any family room; a
   family's reply reaches the staff only; the club sees the room and keeps the record). **This entry does NOT reverse
   the 2026-08-01 family-chat cut:** returning with families needs counsel sign-off and its own new entry.
4. **E4 · One inbox per person; every portal a door into it;** rooms named for who they reach and where they belong.
5. **E5 · Who gets messaging:** organizers and coaches; families and club admins later; house-league coaches once
   they have accounts; never players, fans, registrars, treasurers or officials.
6. **E6 · While paused, the email tools stay as they are** (Communications, Email families, the club's household and
   season emails). Folding them into one Messages screen is the first step of E2's project, not part of the pause.

**Rationale:** the evaluation (`CHAT_EVALUATION.md`, with the measured walk of 2026-10-18 behind it). Chat as built is
staff-only; it reaches people outside the app only by web push (an iPhone needs the app on the home screen; Android
delivery in production has never been confirmed; no email, no bell); the email tools already reach the same audiences;
the product is pre-revenue and no plan card sells chat, so pausing costs no customer anything. The valuable version
(families, announcements, email reach, safeguarding) is a different product that polishing today's chat would not
reach. Competitors converge on parent-inclusive team rooms plus announcements with email fallback; Canadian guidance
(CAC Rule of Two, UCCMS 2025) bans private adult–minor contact, not team messaging.

**Affects:** consumer and portal navigation (the bars lose Chat while paused); `PLAN_PRICING_FACTS.md` (chat paused on
every plan; the keys `tournament_chat` and `coach_peer_chat` stay for the return; no price, band, SKU or key value
moved); customer copy that promises chat; help content; roadmap (the Chat Consistency plan is shelved; messaging is
sequenced into the Club tier's family work).

**Handoff:**
HANDOFF → `/plan` — the pause's build prompt (this session, 2026-10-18): hide every door, retire chat copy and the
signed-out preview, decide what an old chat address shows, keep rooms and messages, update the tests that assert chat
doors. Then `/docs`.
HANDOFF → `/marketing` — at the pause build: the `/pricing` FAQ's free-portal line ("…and team chat in one place"), the
sign-up reminder email's "a group chat is waiting", the coaches-portal tour card, and a What's New line saying chat is
paused. Standing rule while paused: **no surface may list chat as an inclusion or imply it is coming**; "scattered group
chats" stays usable as pain framing.
HANDOFF → `/billing` — none: no gate value moves. If the pause build chooses to switch chat off through the plan keys
rather than the doors, that is a `/billing` change and `PLAN_PRICING_FACTS.md` moves in the same unit of work.
HANDOFF → `/docs` — the three chat articles and the passing mentions, at the pause build.

**Supersedes (in part):** 2026-07-18 "Logged-out Chat surface = static illustrative preview only" (the permanent Chat
tab, while paused); 2026-07-20 "Global app nav persists on public tournament pages at EVERY tier" (the nav persists,
without Chat, while paused); 2026-10-15 "The free Coaches Portal wears the paid portal's shell" (Chat leaves its left
menu and phone bar, while paused). **Relates to:** 2026-08-01 "FAMILY CHAT IS CUT" (stands).

---

### 2026-10-16 — No grandfathering for the invite-only event: every free and coach event follows the new rules from the build
**Status:** **Decided** (owner, 2026-10-16, at the free tournament tier build start: *"there shouldn't be any free tier
events in prod at this moment so this should not be a concern"*).
**Decision:** point 6 of "The free Tournament plan is the INVITE-ONLY event" (2026-10-12) is dropped. No stamp, no
migration, no "older events keep today's tools": every free and Premium-coach event follows the invite-only rules from
the build. One data rule survives: an event that already holds registration-era records (fees set, waiting or declined
teams) keeps them readable.
**Rationale:** production check the same day (read-only): one free organization and one Premium coach organization, no
event on the free plan, the coach's one event an empty draft. Nobody has anything to lose; a grandfathering mechanism
would be permanent code for zero customers. The promote re-counts production first, since a free sign-up could start an
event before then.
**Affects:** plan config / gates (nothing extra to build); help and marketing copy (no "events made before..." caveat).
**Handoff:** none beyond the 2026-10-12 entry's. Release step: re-count free-plan events on production before the promote.
**Supersedes:** point 6 of "The free Tournament plan is the INVITE-ONLY event" (2026-10-12), only that point.

---

### 2026-10-16 — The Club production release waits for EVERYTHING in the Club Tier readiness plan; an item leaves it only when the owner cancels it
**Status:** ⚠ **Extended 2026-10-19:** payments processing and a club's own web address (Stage 4e) are inside, and the release has no date ("The Club release has NO date…"). · **Decided** (owner, 2026-10-10 and 2026-10-12; logged here 2026-10-16, late. It was recorded in the Club plan
on 2026-10-12 but never in this log). The League Plus consequence below is **Proposed**.

**Decision:**
1. The first Club production release (the Stage 8 go/no-go of `CLUB_TIER_PRODUCTION_READINESS_PLAN.md`) comes only when
   every stage in that plan is complete or cancelled by the owner. Owner, 2026-10-10: *"the club release will only happen
   when all of this work is either complete or deemed cancelled by me"*. Owner, 2026-10-12: *"everything is inside the
   club release, those will be done months before we are ready to release club anyways"*.
2. **Inside, by name**, including the work that was planned outside it until 2026-10-12:
   - Stage 9, house league, with the scheduler's house-league half (11b);
   - the Families redesign (D9's P3, previously "after release");
   - bank reconciliation, both portals (not yet planned);
   - the calendar feeds (6d; its Ask 6 "does not hold the release" is superseded) and the event form's corrections
     (6e);
   - the coach Schedule deep dive's merged work, including the coach portal's Tournaments with Stage 7.
3. **Proposed — League Plus goes on sale at the Club release.** Stage 9 carries League Plus's un-park (D11), so with Stage 9
   inside the Club release, League Plus is ready the same day. Recommended: one launch, under the release's invite-only,
   founder-managed posture. Not ratified: D11 says League Plus is logged "when Stage 9 opens", and that stays its decision
   point.

**Rationale:** the owner's release posture since 2026-09-25 is completeness over speed (*"we are not rushing to
production"*). The 2026-10-08 entry made the release wait for the scheduler; this one closes the list, so no session can
recommend that a stage "doesn't hold the release" again. The 6d session did exactly that on 2026-10-11, because this
rule existed only in a chat. **Pre-revenue realism:** no club is waiting, and the owner judges the extra stages will land
months before the club go-to-market is ready, so the cost is scope, not lost revenue.

**Affects:** the Club plan's §3 exit definition, §5 D9, §6 (Stage 9's heading, 6d, 6e), §7 and the §9 release checklist
(all updated 2026-10-12); the PM brief; the permits and scheduler plan (11b now holds the release). **No price, plan, gate,
SKU or copy change.**

**Handoff:**
HANDOFF → `/plan` — none; the plan carries it (2026-10-12).
HANDOFF → `/marketing` — none until the release. Nothing advertises a Club or League Plus launch date.
HANDOFF → `/billing` — none.
HANDOFF → `/strategy` — confirm the League Plus point (3) when Stage 9 opens (D11).

**Extends:** 2026-10-08 "The Club production release ALSO waits for the club scheduler (Stage 11)" and 2026-09-25
"Permits & bookings are IN the Club tier, and the Club production release WAITS for them"; both stand.

---

### 2026-10-16 — The automatic game-day reminder to coaches stays a Tournament Plus email (A46)
**Status:** **Decided** (owner, 2026-10-16; ratifies the shipped behaviour).

**Decision:** the coaches' game-day reminder, scheduled when a division is published with "Email the teams" and the
event's game-day coach email on, stays **Tournament Plus only** (`schedule_notification`). The free Tournament plan
gets no automatic reminder. A free host can still send every team an announcement by hand. No change to the product: the
Publish window already says the reminder sentence only when it will be scheduled (tournament redesign Stage 3, F73).

**Rationale:** an automatic, scheduled email is the paid side of the 2026-06-22 split ("announcements free,
communications workflow paid"). It matches the 2026-10-12 free tier ruling, which put the publish email on Tournament
Plus. Routed here as A46 by the tournament admin redesign (ruled 2026-10-09; its close-out §12.3).

**Affects:** the Facts doc's email section (this session). No gate, copy or price change.

**Handoff:** none. (Separate and still open: the redesign follow-ups' owner call on whether a published move or a rain
delay should re-time reminders the teams were never sent. That is product behaviour, not packaging.)

---

### 2026-10-16 — The Facts doc's email table follows the product: starter templates and the delivered / failed count are free (F44)
**Status:** **Decided** (owner, 2026-10-16).

**Decision:** correct the Facts doc to what every plan has today:
- **Free (Tournament):** the all-team announcement (with the 100-recipient, 10-a-day guard), the composer's **starter
  templates** ("Start from"), and each email's **delivered / failed count** on the Communications list.
- **Tournament Plus:** targeting by division, status or payment; no send caps; fan push; the publish email and the
  game-day reminder.
- **Send-scheduling does not exist** (nothing to gate until built).

No product change.

**Rationale:** the 2026-06-22 table listed templates and delivery tracking under Plus as a design, but the product never
gated them, and no live plan card claims they are Plus (the free card says "Basic team/contact email", the Plus card
"targeted announcements"). Gating them now would make a free host blind to emails that failed, a real cost for no
upgrade value. The drift was found by the tournament redesign (§3 F44; close-out §12.3).

**Affects:** `PLAN_PRICING_FACTS.md`'s email section (this session). No gate, live copy or price change.

**Handoff:**
HANDOFF → `/marketing` — `PRICING_PAGE_COPY.md`'s 2026-06-22 lines that put "templates, send scheduling, delivery
tracking" on the Plus card and comparison are stale canon. Mark them superseded by this entry; no live surface changes.

**Supersedes (in part):** 2026-06-22 "Fix the free-tier email-gate contradiction": its templates and delivery-tracking
row only. The split's framing and the free guard stand.

---

### 2026-10-16 — A free event's public pages keep no host logo: the logo stays inside Tournament Plus branding (J1-053)
**Status:** **Decided** (owner, 2026-10-16; ratifies the shipped behaviour and the 2026-10-12 lock list).

**Decision:** the event and organization logo on a tournament's public pages stays **Tournament Plus** (with colours,
fonts, theme and the app icon). A free event's pages carry the Powered-by badge and banner, as ruled 2026-10-12. J1-053
("let the org logo render free") is **declined**.

**Rationale:** the owner kept branding as one Plus line in the 2026-10-12 free tier ruling, and chose to keep it whole
rather than free the logo alone. The recommendation (free the logo, for the host's credibility with invited families) was
put and not taken.

**Affects:** nothing; no change. J1-053 (`JOURNEY_J1_TOURNAMENT_ORGANIZER.md`) closes as declined.

**Handoff:** none.

---

### 2026-10-15 — The free Coaches Portal wears the paid portal's shell at every width; the value ladder is the season, not the chrome (amends the 2026-07-25 two-family model)
**Status:** **Decided.** Parts 1–2 by the owner's rulings of 2026-10-13 and 2026-10-15 (logged here late — neither was
logged when ruled). Parts 3–5 were Proposed on 2026-10-15 and **accepted by the owner 2026-10-16** ("Accept all three").
**Superseded in part by 2026-10-18 "In-app chat PAUSES"**: Chat leaves the free portal's left menu and its phone bar
(Overview · Tournaments · More) while chat is paused; the rest stands.

**Decision:**
1. **Decided 2026-10-13 — on a computer** the free Coaches Portal wears the paid portal's top strip (wordmark ·
   "Coaches Portal" · bell · account menu · Workspaces), with Chat and Help in its left menu; the fan app's Home ·
   Scores · Chat · Account links leave it. Owner: *"the account dropdown and notifications bell should be the same for
   free tier coaches, changing the format of this header does not make sense to me"*. Built and committed `ad0267e4`.
2. **Decided 2026-10-15 — on a phone** the free portal takes the paid shape: a bottom bar of **Overview · Tournaments ·
   Chat · More**; the top section tabs retire; a tool the coach turns on joins More. Owner: *"I'm kind of thinking we
   need to make it more like the premium portal with using the nav at the bottom and not the main page nav, so have
   overview, tournaments, chat and more. when they add the basic modules we just add them to more"*, then *"looks
   good"* on the redraw. Build prompt `docs/projects/active/FREE_COACH_HEADER_PARITY_PHONE_BUILD_PROMPT.md`; design log
   2026-10-13 and 2026-10-15.
3. **Decided 2026-10-16 — what survives of 2026-07-25.** **Tournament-weekend parity stands and is now total:** one shared
   tournament-record surface; the tiers differ in season tools, never in the tournament experience, and now not in the
   chrome either. Premium keeps its operator shape (the shape both tiers now share). The platform still has two
   families: **fans** (the consumer app) and **operators** (admins and every coach, free or paid). A free coach still
   uses the fan app outside the portal (Home, Scores, a tournament's public pages), exactly as a paid coach does. The
   light-touch Premium roadmap is unchanged.
4. **Decided 2026-10-16 — the value ladder is the season, not the shell.** Retire the 2026-07-25 clause *"the shell difference IS
   the value ladder"* and *"the same class of workspace the leagues run on"* as a Premium differentiator. **Keep the
   tier language as a statement of scope:** free = the coach's **companion for the tournaments they enter**; Premium =
   the team's **operations HQ for the whole season**. Both remain true. They must never again be illustrated by a
   different look ("a real workspace", "the sidebar", "the full workspace" as the reason to upgrade).
5. **Decided 2026-10-16 — the in-product ask stays where it is.** The 2026-07-27 pressure ladder is untouched: the afterglow
   remains the one earned ask; the new More sheet carries no Premium pitch (its Explore tile is the existing door, whose
   Premium block is unchanged).

**Rationale:** One coach can run a free team and a paid team at once; the same control in two shapes and two places
was the owner's objection on 10-13, and finishing it on the phone makes the free portal one product at every width
(after 10-13 the computer was operator-shaped and only the phone was consumer-chromed). It also restores the brand
canon: the Coaches Portal Unification addendum (2026-05-25, `BRAND_STRATEGY.md`) already calls Basic and Premium one
product in "the same portal", which the July split had cut across. **Pre-revenue realism:** "the shell is the ladder"
was a hypothesis never tested on customers (Premium checkout opened at $0 under Founding Season); the season-scope
ladder is what the live copy already sells (the afterglow's "Keep the season, not just the weekend", `/for-coaches`'
"operations HQ for the whole season"). Dropping the chrome difference loses a hypothesised upsell cue, not a measured
one. **Cost accepted:** the free portal no longer shows Premium's shape as "something better"; the upsell rests on the
season tools a coach can see (Explore, the scope shelves, the afterglow).

**Affects:** the free portal's navigation at both widths; positioning rationale. **No price, plan name, capacity band,
gate, SKU or packaging change** — reconciled against `PLAN_PRICING_FACTS.md`, no drift. **Live copy checked
2026-10-15:** `/for-coaches` (hero and plan section), the `/pricing` coach card and callout, and the in-portal upsells
(Explore's Premium block, the afterglow panel) describe scope, not look; none promises Premium a different shell. No copy
change is needed.

**Handoff:**
HANDOFF → `/marketing` — no live copy changes. Add one canon rule to `PRICING_PAGE_COPY.md` (under its 2026-07-26
two-family amendment): the companion / operations-HQ framing describes **scope only**; never cite the look, the sidebar
or "a real/full workspace" as Premium's difference. The five surfaces that amendment lists stay as they are.
HANDOFF → `/docs` — carried by the phone build (`FREE_COACH_HEADER_PARITY_PHONE_BUILD_PROMPT.md` Part 7): the coaches
guide's phone navigation, `faq-coach-nav-moved`, `faq-coach-free-bell`.
HANDOFF → `/plan` — none; the build prompt exists. `FREE_COACH_PORTAL_EXPERIENCE_PLAN.md` Phase A2 carries the
"superseded" note for both widths.
HANDOFF → `/billing` — none (no gate or price change).
HANDOFF → `/design` — done (design log 2026-10-13 and 2026-10-15).

**Supersedes (in part):** 2026-07-25 "Two-family experience model" — the Basic portal's CONSUMER-family chrome (A2.1
the global consumer bottom nav, A2.4 the top section tabs, the consumer top bar) and the clause "the shell difference IS
the value ladder". **Kept:** tournament-weekend parity, Premium's operator shape, the light-touch Premium roadmap, the
tier language as a statement of scope (parts 3–5 accepted by the owner 2026-10-16).

---

### 2026-10-12 — The free Tournament plan is the INVITE-ONLY event: open registration, payments and volunteers are Tournament Plus, and a Premium coach's event follows free
**Status:** **Decided** (owner, 2026-10-12 — the free tournament tier review's answer sheet, every question answered the
same day on hub https://claude.ai/artifact/VEXd9cimTQaSN9jmXfK6hU, then three follow-ups in chat; logged at the review
session's hand-off). **Built 2026-10-16** (the free tournament tier build; its commit and release are recorded in the
release record). The owner's build-start rulings that day refine it: **point 6 was NOT built** (no grandfathering, see
"2026-10-16 — No grandfathering" above), one team one entry applies at the coach's claim on every plan, no spots on
free, and the coach event has no volunteers (`FREE_TOURNAMENT_TIER_REVIEW_PLAN.md` §12). Plan
`docs/projects/active/FREE_TOURNAMENT_TIER_REVIEW_PLAN.md` §6 (R1–R10 and the area table) + PM brief.

**Decision:**
1. **The free Tournament plan runs invite-only events.** The host adds the teams; each coach gets an invitation email
   and claims their team. **Not on free:** the public registration form and page, the review queue (accept, decline,
   pending), the waitlist, fees and payment tracking (the Fees & payments card, Mark paid, amounts paid), the payment
   tools, check-in and the gate job, **the Staff kit and every volunteer job (scorekeeper and gate)**, and Tournament
   Chat. **Any event style** (round robin with playoffs, bracket only, exhibition); **no size cap** on teams, divisions
   or days. **Still free:** Add team (with or without the coach's email), Add my team, pools, roster requests, the
   schedule and the playoff bracket by hand, publishing, results (entered by the host and up to two staff seats),
   announcements to every team (the 100-recipient / 10-a-day guard stays, now shown before Send), Excel/CSV of the
   schedule and results, and the public site with live scores, following, the app, and the Powered-by badge and banner.
   One event at a time (2026-10-10) and the 3 staff seats are unchanged.
2. **Open events are Tournament Plus:** public registration, the review queue, the waitlist (collection and
   automation), fees and payment tracking, check-in, the Staff kit and volunteers, on top of everything Plus already
   carries.
3. **How a free organizer meets a paid tool: lock where they reach for it, hide whole areas an invite-only event never
   uses.** One lock shape (the padlock line with the plan's name, opening the Tournament Plus panel); never a wall
   reached from the nav; never a control that works and then refuses. Lock lines: targeting and fan push, the Teams
   export, spreadsheet imports, the generators, the rain delay, the publish email, Summary, Reuse, sealed archives,
   advanced branding (one line, not six cards), more events at once, PDF exports. Hidden: everything point 1 lists as
   not on free.
4. **A Premium Coaches Portal's hosted event follows the free plan, whatever free becomes,** keeping its existing
   grants (PDF exports, PDF settings) and nothing more. **Its public pages carry the free Powered-by badge and sign-up
   banner**, not the paid "Built on FieldLogicHQ" credit.
5. **Founding Season: the offer stays exactly as sold.** On 2027-10-01 an organization that doesn't pay keeps
   everything it built: finished events stay online with their records; on an event still open, public registration
   closes, teams already in stay, recorded payments stay readable but not editable, and the Plus tools lock. A Founding
   Season organization still on the free plan sees its locks say Tournament Plus is free for it through September 30,
   2027. Carrying out the turn-off is the Founding Season plan's Phase 3.
6. **Events created before the build keep today's tools until they finish;** new events follow the new rules.
   *(Not built; reversed by the owner at the build start, 2026-10-16 — see "No grandfathering".)*
7. **Marketing:** free is sold as the invite-only plan; registration, fees and payments lead Tournament Plus; the
   Premium Coaches Portal says it includes one hosted event. **Today's false claims are fixed now**, ahead of the build.
   **The Facts doc carries the free plan's inclusion list** as the one source every card copies.
8. **No price, plan name, capacity band, slot count, seat count or SKU moves.**

**Rationale:** the review (code, production, captures) found today's free plan is a full open-event product —
registration, review, waitlist, payment tracking, the Staff kit and volunteers were all free, and only the tools around
them were paid — while the owner expects free to serve small exhibition events, coaches included. Production on
2026-10-12: three real accounts, all Founding Season; **no free event has ever run**; the one real small event (9 and 12
teams, one division) ran **open registration on Tournament Plus**. So the line between the two customers is **how teams
get in**, not size or format: it gives Plus a plain story (teams register and pay → Plus) and keeps free clean, and it
costs no existing customer anything. **The review recommended keeping scorekeeping volunteers on free** (live scores are
the free plan's shop window); **the owner ruled all volunteers to Plus** — tradeoff accepted: on a free event live scores
depend on the host and up to two staff entering them. The coach's event follows free because the portal is sold for
"scrimmages or local events" and a richer coach event would undercut the $39 plan for once-a-year hosts; its badge
follows free too, trading a paying customer's "your event, not ours" feel for acquisition presence. **Pre-revenue
hypothesis:** revisit after the first season of free sign-ups — do invite-only hosts upgrade when they want registration,
or leave?

**Affects:** `lib/plan-features.ts` and `lib/plan-config.ts` at the build (new Plus gates for registration, payment
tracking, check-in and volunteers; `bulk_registration_actions` and `waitlist_collection` move off the free rank; the
`team` grants unchanged; the coach event's public presentation; `officialsFreeSeats` becomes moot on `tournament` and
`team`; keys with no product removed); `PLAN_PRICING_FACTS.md` (the free inclusion list — added this session as Decided,
not built; trued at the build); every surface in the review's claims inventory (plan F02, F16); in-app help; the demos'
narration; `BRAND_STRATEGY.md`'s Segment 1 promise and tier line.

**Handoff:**
HANDOFF → `/marketing` — **NOW** (describes today's product, before the build):
- the home page's Tournament card lists three Tournament Plus tools under "Free to start" (custom team registration,
  the round-robin generator, tournament archives): remove or re-attribute them;
- the Tournament Plus card says "no FieldLogicHQ badge": paid pages carry the quiet credit (2026-07-30);
- the billing page gives the Premium Coaches Portal "3 staff / coach seats": coaching staff are unlimited, and only
  the event's admin side has three seats (2026-08-10, 2026-09-13).
Same pass, if `/marketing` agrees (review F16): the FAQ lists "brackets" as a Plus addition (hand-built brackets are
free); "free plan", "free tier" and "starter" break the naming canon. Leave "unlimited volunteers" alone until the build
makes it a real Plus benefit.
✅ **Done 2026-10-12 (`/marketing`):** all three, plus the same badge line in the two plan emails (owner: include
them), the upsell email's "limited to one" and "payment tracking", and `/pricing`'s "brackets". The naming-canon
breaks were left: a wording pass, not a false claim. Words: `PRICING_PAGE_COPY.md`, "Today's false free-plan claims,
corrected". No price, name, band, gate or inclusion moved.
**AT THE BUILD, never before:** reposition the free card, `/for-tournament-organizers`, `/start`, the `/for-coaches`
cross-sell, the home page, and the organizer article ("You review applications, approve teams, record what has been
paid…") around the invite-only event; the brand's Segment 1 promise ("From first team registration to final
standings") becomes Tournament Plus's; the Premium Coaches Portal card says it includes one hosted event; "volunteers are
free and unlimited" leaves the free surfaces.
HANDOFF → `/billing` — at the build: the gates in points 1–3, server-enforced through one lock component; the `team`
plan following free with only its PDF grants; the coach event's public presentation (free badge and banner); events
created before the build keeping today's tools (point 6); the Founding Season lock words (point 5); remove
`online_tournament_payments`, `bulk_operational_workbook` and the never-checked free keys (review F14). True the Facts
doc to built and run its drift check in the same unit of work.
HANDOFF → `/docs` — at the build: every help answer that gives free registration, payment tracking, the waitlist,
check-in or volunteers (e.g. `registrations-and-teams`, the seats/volunteers answers, the Staff kit articles), and the
email limit shown before Send.
HANDOFF → `/demos` — next curation after the build: the tournament demo runs on Tournament Plus (unaffected); check any
free-plan narration.
HANDOFF → `/plan` — this project (`FREE_TOURNAMENT_TIER_REVIEW_PLAN.md`): mockups, then the build after the redesign's
close-out.
HANDOFF → the Founding Season plan's Phase 3 — carries out the 2027-10-01 turn-off under point 5's rule.

**Supersedes / amends:**
- **2026-06-22 "Exclude officials/scorekeepers from the free-tier 3-seat count"** and **2026-08-10 point 2** (the
  exemption extended to the portal): **overtaken by scope at the build** — neither the free plan nor a coach's event has
  volunteers; the exemption stands on every paid plan. Not reversed.
- **2026-07-30 "Paid-tier public tournament pages carry a subtle Built on credit": amended** — one named exception: a
  Premium Coaches Portal's hosted event carries the free badge and banner.
- **2026-06-22 "Fix the free-tier email-gate contradiction":** unchanged in substance (free announcements with the
  guard); the guard is now shown before Send.
- **The 2026-06 free-tier strategy's Tournament floor** (`FREE_TIER_STRATEGY_PLAN.md`: "tournament core is universal",
  manual fee tracking free) — a plan, not a log entry — **no longer holds for the Tournament floor.**
- Unchanged: 2026-10-10 (one at a time), 2026-09-07 (Founding Season), 2026-09-13 (the coach's event is delegable).

---

### 2026-10-11 — Calendar feeds ride the screens they live on: a coach's with the Coaches Portal schedule, the team's public feed with Public link; the club admin's deferred
**Status:** **Decided** (owner, 2026-10-11 — Club readiness **Stage 6d, Ask 11**, ratified with all twelve asks: *"yes fold
it into the hub and write the build prompt"*, after asking what live feeds cost to serve and whether they beat the in-app
calendar; logged on the owner's *"sure run strategy"*). **Not built** — `CLUB_TIER_STAGE6D_BUILD_PROMPT.md` (its
precondition 2 checks for this entry). Hub https://claude.ai/artifact/K4MPu4ni53Ct7yrDcmWJd9 → Stage 6d (v91).

**Decision:**
1. **A coach's own calendar feed** (a personal, resettable subscription to their team's live-season schedule: every
   event, the tryout days they run, the organizer's games) is part of the **coaches-portal Schedule**: every coach with
   schedule access on a **Premium Coaches Portal** team or a **Club / Club · Association** team. **Not the Basic (free)
   Coaches Portal** (org-less, its own schedule). **No feature key:** the gate is architectural, as for the roster export
   (2026-08-23) — the Schedule is reachable only through a rep-team staff membership, which exists only on those plans.
2. **The team's public calendar feed** (Subscribe on the team's public page; no account, no secret) **rides Public link**
   schedule visibility, a family-layer setting — so Premium Coaches Portal / Club, unchanged from 2026-08-01 and
   2026-09-12. It reaches families only where a coach chooses Public link (no team on either database has, 2026-10-11).
3. **The club admin's personal club-calendar feed: Decided, DEFERRED** from the first build (few readers; the costliest
   read to serve). When built it rides the **club calendar: League Plus and both Club bands**, the Venue library's plans;
   never an upgrade lever between them.
4. **The per-family feed:** unchanged — Premium / Club, reachable only by a connected guardian; the guardian tier stays
   off pending PIPEDA/CASL counsel.
5. **No price, plan name, band, SKU or feature key;** `lib/plan-config.ts` and `lib/plan-features.ts` untouched. (The
   `ical_export` key — free on every plan — covers the tournament's calendar downloads and is not involved.)

**⚠ Corrected while logging (the ruling's wording, not its intent):** the hub's Ask 11 row and the build prompt said the
coach's feed reaches "teams inside League Plus or Club". **League Plus carries no rep teams** (`module_rep_teams` is on
the Club bands only, `lib/plan-config.ts`; house-league coaches hold no accounts), so it has no coach Schedule to ride.
The ruling — "ride the coach's Schedule" — lands on Premium + the Club bands exactly. The hub row, the readiness plan and
the build prompt are trued in the same unit of work; no packaging moved.

**Rationale:** a feed carries a screen's schedule into the reader's own calendar; it is not a product of its own. Gating
it apart would charge a coach twice for one schedule, and holding a coach's own team schedule out of their own calendar
as an upgrade lever would read as hostage-taking. Commercially it adds daily, coach-facing value to the Premium Coaches
Portal now — the 2026-09-12 entry noted the family layer has **no live parent-facing piece** until counsel; the public
feed is a parent-visible piece available today wherever a coach shares the schedule publicly. ⚠ **Pre-revenue and
dormant:** no feed link has ever been made on either database. **Cost posture** (it shaped the scope): about 40,000
calendar checks a day at 5,000 subscriptions (estimated from the code, not measured), held down by the controls Stage 6d
ruled — the public feed cached, a four-hour refresh hint, the last read recorded once a day, no write on a good read.
No pricing consequence; revisit only if feeds become a measurable hosting line in the stack-health numbers.

**Affects:** `PLAN_PRICING_FACTS.md` (a Calendar feeds inclusions bullet, the family-layer bullet, the change log and the
reconcile line — this session); the 6d build; `/for-coaches` and the comparison table **only when it ships**.

**Handoff:**
HANDOFF → `/billing` — at 6d's build: no new key. Verify the coach's feed re-checks, on every read, the staff membership
(active, not revoked), the schedule capability, the team's entitlement and a club that hasn't cancelled; and that the
public feed, the page's schedule and its Subscribe button read **one** predicate (Public link + the family-layer
entitlement + not cancelled). True the Facts line to built and run the drift check in the same unit of work.
HANDOFF → `/marketing` — at ship only, never before: the Premium Coaches Portal's inclusions (and Club's whole-staff
portals) may name a calendar subscription in the same terms on `/for-coaches`, `/for-clubs` and the comparison table;
nothing may promise "instant" or "live" (calendar apps check on their own schedule; Google can take up to a day). No live
marketing surface mentions calendar subscriptions today (checked 2026-10-11). The one stale customer line is in-app help
(`faq-exports-update`: "planned for a future release") — the 6d build's `/docs` pass rewrites it.
HANDOFF → `/plan` — done: `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` §6 Stage 6d (ratified) and the build prompt.

**Supersedes:** none. **Refines:** 2026-08-01 (the family layer named the per-family feed only) — the coach's and the
public feeds now sit beside it.

---

### 2026-10-11 — Coaches will enter their own team's permits, and the club will see them (direction only)
**Status:** **Proposed** — direction, not packaging. The owner, in the Stage 10a build session (answering who reads a
permit): *"we will need to leave this open to allowing coaches to enter their own permits as well. while the club will
often take care of the larger permit items (i.e. a season diamond schedule, off season dome training, etc.) often coaches
on the side get permits for supplemental events for their team (their own gym practices, exhibition games, etc.). the
club should have visibility into permits the coaches got so they can see where they can get permits for their other
teams and also as a way to verify the coaches are getting the permits they should be getting."* Recorded as plan §6
**Ask 28 — OPEN, its own drawing** (`CLUB_PERMITS_AND_SCHEDULER_PLAN.md`). Nothing built for it; 10a leaves the record
shaped so it can be added (a holder column, and a block place that may be a team's own place).

**Direction (not ruled):** a team-held permit is the SAME record as the club's (one model of the club's time), entered
by the team's coach; the club reads the teams' permits (where its other teams could get time; whether a team holds what
it should); a team permit's money is the TEAM's (its own budget and ledger — the club never writes a team's book, D1).

**Explicitly NOT ruled (decide at its drawing, here):** (1) **whether a standalone Premium Coaches Portal team gets
permits at all** — 2026-10-11 "Permits ride with the Venue library" carries permits on League Plus and both Club bands
only, so a standalone team would be a packaging change; (2) whether a club team's coach-entered permit needs the club's
plan to carry permits (it rides the club's Venue library) or the team's own entitlement; (3) whether the club can edit or
only read a team's permit.

**Rationale:** coaches already rent their own gym time and exhibition dates, and the club can't see any of it today — the
same "is this time ours?" question 10a answers for the club, asked from the team's side. Pre-revenue: no customer data;
the shape follows the owner's description of how clubs work, not a measured demand.

**Affects:** nothing today — no price, band, SKU, feature key or gate moves. At its drawing: possibly the Premium Coaches
Portal's inclusions and the Facts doc.

**Handoff:**
HANDOFF → `/plan` — Ask 28 gets its own drawing session after 11a (the plan's §6 Ask 28 holds the recommended shape).
HANDOFF → `/strategy` — at that drawing: rule (1)–(3) above before any gate is built; log it here.
HANDOFF → `/marketing` — none until ruled; nothing may advertise coach-entered permits.

**Relates to:** 2026-10-11 "Permits ride with the Venue library" (below); 2026-09-25 "Permits & bookings are IN the Club
tier".

---

### 2026-10-11 — Permits ride with the Venue library: League Plus and BOTH Club bands, never an upgrade lever
**Status:** **Decided** (owner, 2026-10-11 — Club readiness Stages 10 + 11, **Ask 4**, ratified with all twenty-seven asks
"as recommended": *"looks great, go ahead and write the build prompt based on your recommendations"*; logged on the owner's
*"go ahead and run strategy"*). **Built on dev 2026-10-11** — Stage 10a, committed `e56f4748` (rulings) · `6b636d6e`
(the build, mig 322 on the dev database) · `7503485e` (/design) · `b3fe456e` (/marketing words). Released with the Club
release (deployment state's one home is the release-history record).

**Decision:**
1. **Permits & bookings are carried by League Plus (`league`), Club (`club`) and Club · Association (`club_large`)** —
   the same three plans as the Venue library and the club scheduler. Not the Tournament plans, not the standalone Premium
   Coaches Portal, not the free League floor (it sits on the Tournament plan, so the Venue library's gate already
   excludes it).
2. **Never an upgrade lever between League Plus and Club** — identical on both, and no copy may present permits as a
   reason to move from one to the other (the 2026-10-08 scheduler posture, and the brand canon's tier rules).
3. **Still a Club release gate** — unchanged from 2026-09-25.
4. **No price, band, SKU or plan-name change, and no new feature key:** permits live inside the Venue library and ride
   its existing gate (`hasOrgVenueLibrary`: `league`, `club`, `club_large`). The Facts doc's "no feature key" stays true.

**Rationale:** a permit and a schedule are **one model of the club's time** (Stage 11 Ask 2, 2026-10-08): the scheduler's
first move is *Start from a permit*. With the scheduler already ruled onto League Plus, a League Plus scheduler with no
permit to start from would be half a tool. A house league holds a town's diamond permit as surely as a rep club does, so
the 2026-10-08 reasoning applies word for word: plan choice follows what an organization runs, never a tool an upgrade
unlocks. ⚠ **Pre-revenue hypothesis, and partly dormant:** League Plus is parked and has never been sold (2026-07-28), so
the League side takes effect only when house league un-parks (Stage 9). No customer holds a venue or a permit on
production today (Stage 10 survey, 2026-10-10).

**Also recorded (build order, not a business decision):** the owner moved the scheduler's dependency the same day — the
scheduler (Stage 11a) waits for **permits only**, no longer for the calendar feeds (Stage 6d). The feed reads the
schedule's practices whenever it is built, so it never constrained the scheduler. 6d is designed and built on its own.
Whether 6d holds the release stays as the readiness plan has it (recommended no, not ruled). The 2026-10-08 chain
(6 → 10 + 11 → 8) is otherwise unchanged.

**Affects:** `PLAN_PRICING_FACTS.md` (the permits inclusions bullet and its change-log line, this session);
`memory/project_pricing_strategy.md` (its release-posture line, this session); Stage 10a's build; `/for-clubs`,
`/for-leagues` and the comparison table **only when it ships**.

**Handoff:**
HANDOFF → `/billing` — at 10a's build: no new key. Verify every permit door and route — the Permits view, a permit's
window, Add permit, the venue window's Permits section, the budget line's "Pays for", the use export, the quiet line's
permit read — checks `hasOrgVenueLibrary` on the server, not just in the page. True the Facts line to "built" and run the
drift check in the same unit of work.
  ↳ **Verified 2026-10-11 (drift check, after the build):** no key added; `lib/plan-config.ts` and `lib/plan-features.ts`
  untouched by all four commits; `hasOrgVenueLibrary` still passes `league`, `club`, `club_large`. **Gated on the
  server:** the permits route (every read and every write — the Permits view, a permit's window, Add permit, Renew,
  Delete, the budget line's "Pays for", Add permit's budget lines), the document route, the Venue library's own read (the
  venue window's Permits section); the use export rides the window's read; the club calendar is refused on the Tournament
  plans. A coach never reads a permit; a permit's money reads only to those who hold the club's Accounting (stripped on the
  server). ~~OPEN — the quiet line's permit read is NOT plan-gated~~ → **closed the same day (owner: "go ahead"):** the
  permit read checks the club's plan itself, so every check and every save reply answers only on League Plus or a Club
  band — a club that downgrades keeps its permits but reads no line; a guard holds it. (The coach's live check was already
  covered: choosing a club venue is refused off those plans.) The CLASH check had the same shape (its save-reply and
  house-league paths leaned on their callers) — **closed the same day by `/billing` (owner: "go ahead")**: it now checks
  the plan itself too, so the Facts doc's Venue library line ("every door reads it, the server routes included") holds
  without exception; a guard holds both. Facts line trued the same day.
HANDOFF → `/marketing` — at ship only, never before: name permits on `/for-clubs` **and** `/for-leagues` in the same terms
(the 2026-09-25 hand-off said `/for-clubs` alone), with no "upgrade to Club" framing; the comparison table shows them on
League Plus and Club alike. ⚠ **Drift found while logging:** the homepage's closing section still lists "field bookings"
(`app/page.tsx:601`). The 2026-09-25 entry ruled it a claim to remove until permits ship, and that hand-off never landed.
Read in place, it describes the customer's own work ("You're managing … field bookings, and a treasurer who tracks dues in
a spreadsheet"), not a feature. `/marketing` decides: remove it now as ruled, or rule it pain-framing and keep it.
Reported, not changed. It becomes true either way at 10a's release.
  ↳ **/marketing, 2026-10-11 (after the build):** (a) the in-product permit words signed off (`b3fe456e` — the quiet line
  is "Outside the club's permit for …"); (b) the homepage's "field bookings" **ruled pain-framing and KEPT** — it lists the
  customer's own jobs, not a feature. This supersedes 2026-09-25's "remove until permits ship" for that one sentence, on
  the authority this entry delegated; (c) the `/for-clubs` + `/for-leagues` "Included" line **DRAFTED, identical on
  both pages — **APPROVED by the owner 2026-10-11** ("approved"; canon: `PRICING_PAGE_COPY.md` top section), **ships at the
  Club release**, never as an upgrade reason. The comparison-table clause is moot: the pricing comparison table was removed
  2026-09-13.
HANDOFF → `/plan` — done: `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` §6 Ask 4 (ratified), and the permits build prompt.

**Supersedes:** the plan scope of **2026-09-25 "Permits & bookings are IN the Club tier"** (Club only → League Plus and
both Club bands). Its release gate and the rest of it stand. **Resolves** the open point in 2026-10-08's "Relates to"
("whether permits also reach League Plus is NOT ruled here").

---

### 2026-10-10 — One at a time: on a one-slot plan, a FINISHED event no longer holds the slot
**Status:** **Decided** (owner, 2026-10-10, at the start of the Tournament admin redesign's Stage 5 design session: chose "B · One at a time (Recommended)" on the question the 2026-10-07 entry left open). **Built 2026-10-10** — Stage 5's build, Part 0 (`/billing`): the rule's one home is `lib/tournament-slot.ts`, read at every limit check named under Affects plus the platform admin's plan change and both restores (a finished event comes back without a slot). The `/marketing` words and the Facts doc's line landed with it; the three help answers with `/docs`.

**Decision:**
- On the one-slot plans (the free **Tournament** plan and the **Premium Coaches Portal's** included tournament), only **Draft** and **Active** events hold the slot. A **Completed** event does not.
- Last year's results, public site and shared links stay online after the event finishes. A free organizer starts next year without taking anything down.
- **Archive** stays, as a tidy-up (it still takes an event's public site offline), not as the price of next year.
- **Unchanged:** prices, plan names, the slot count ("1 tournament"), the staff-seat limit and every feature key. Tournament Plus keeps all its reasons: several events at once, Reuse this setup, Summary, Sealed records, branding and the comms workflow.

**Rationale:** the 2026-10-07 entry's case for B, ratified as written. One point adds weight, from reading the code: **today's rule never forced an upgrade.** A free organizer could always archive and carry on free. So the slot's only real effect was to make that organizer pay for next year by breaking the results links that families, coaches and the local paper had shared. B removes that cost, not a paywall. **The tradeoff stands as recorded:** B gives up the one upgrade prompt that fires by itself for a returning free organizer. It is a pre-revenue hypothesis; revisit it after the first real season's conversion data.

**What the ruling implies.** The owner did not rule these separately, so they are follow-through for Stage 5's drawing and build, not new decisions:
- **Mark complete frees the slot.** So moving a finished event back into the slot needs a free one: **Reopen** (Completed → Active) and **Move back to draft** (Completed → Draft) are refused at the limit, in words, before the tap.
- **Bring back** (Archived → Completed) **no longer needs a slot**, because Completed holds none. Today it is the change refused at the limit.
- **The downgrade path's "keep these, archive the rest"** (`api/billing/downgrade/confirm`) counts every event that isn't archived. Under B it should count only Draft and Active, so a downgrade never archives (and takes offline) a finished event.
- ⚠ **Found while logging (Stage 5's to draw): the name and the public link.** Creating, cloning or renaming an event is refused when another event that **isn't archived** has the same name (year ignored) or the same public link (`setup-tournament`, `tournaments` update, the clone route; the database's `tournaments_org_slug_live_unique`). Today a free organizer archives last year first, which frees both. **Under B, last year's finished "Summer Classic" keeps its name and link, so next year's "Summer Classic" is refused** until one changes. Unlimited plans already meet this. The creation path and Reuse must answer it (for example, propose next year's name and link, or let a finished event's name repeat in another year). That is a Stage 5 design question, not a packaging one.

**Affects:**
- The slot-occupancy rule ("holds a slot = not archived" → "= Draft or Active"): New tournament (`setup-tournament`), the clone route, and the status-change route's limit check (`tournaments` PATCH).
- The refusal words (`slotsInUseRefusal`, "Archive another tournament first"), the finished board's one-slot sentence and the archive question's "the slot is freed" clause (`lib/after-event-words.ts`, `lib/tournament-archive-words.ts`).
- The Tournaments list's slot line ("1 of 1 tournament slot in use"), which counts the same way.
- The coach portal's "Tournaments you run" and the included tournament's limit.
- The billing downgrade's archive step.
- `PLAN_PRICING_FACTS.md`'s one-slot line (updated this session: Decided, not built).

**Handoff:**
HANDOFF → `/plan` — done by the session that ruled it: Stage 5 of `TOURNAMENT_ADMIN_REDESIGN_PLAN.md` draws the creation path under B, including the name-and-link question above.
HANDOFF → `/billing` — at Stage 5's build: change the occupancy count at every limit check above, and in the downgrade's keep/archive step. Run the Facts doc's drift check in the same unit of work and true the Facts line to "built". No `lib/plan-config.ts` value moves (`tournamentLimit` stays 1).
HANDOFF → `/marketing` — at Stage 5's build, never before (the product still runs today's rule until then). Rewrite the finished board's one-slot sentence: under B it either goes, or becomes a line that last year stays online. Rewrite the archive question's slot clause and the slot refusal ("Archive another tournament first" stops being the only way out; Mark complete frees it too). The pricing page's "1 tournament" may say "one at a time" if `/marketing` judges it clearer. That is a copy call; the count is unchanged.
HANDOFF → `/docs` — at Stage 5's build: the tournament help's after-event "Next year" text (it says archiving frees the slot), the org help's downgrade FAQ (fewer slots → the extras are archived), and the coach help's "one tournament slot" answer. All three are true today and stay true until the build.

**Supersedes:** the 2026-10-07 entry's **part 2** (Proposed → Decided here). Its **part 1** (the board's sentence, on prod) stands until Stage 5's build, which rewrites it.

---

### 2026-10-08 — The club scheduler is carried by the HOUSE-LEAGUE plan and BOTH Club bands: plan choice follows what an organization runs, never a feature an upgrade unlocks
**Status:** **Decided** (owner, 2026-10-08 — Club readiness Stage 11, Ask 6: *"house leagues and club plans can hold the scheduler, going from house league only to club is not a functionality decision rather than what does the club do and a calendar generator would not make them say 'lets now add our rep program'."*) · one sub-point **Proposed** (the free League floor, below). **Nothing built** — Stage 11 of `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` is drawn with Stage 10 (permits) in one mockup session first.

**What the scheduler is (Stage 11):** an admin hands out the organization's shared time — a dome's winter hours, pitching-tunnel nights, house league's practice slots — by entering parameters, generating a draft, adjusting it by hand, finalizing it, keeping it as a named schedule, reading it as summaries and sending it to staff. It hands out **time**, not game pairings.

**Decision:**
1. **League Plus (`league`), Club (`club`) and Club · Association (`club_large`) carry it.** A house-league organization schedules its practices and facility time with it as fully as a club does.
2. **Not the Tournament plans, not the standalone Premium Coaches Portal.** A tournament has its own generator (`auto_schedule`, Tournament Plus); a standalone team has no organization time to hand out.
3. **It is never an upgrade lever between League Plus and Club.** Nothing about the scheduler differs between the two, and no copy may present it as a reason to move from League Plus to Club.
4. **No price, band, SKU or plan-name change.** An inclusion of the three plans.

**Rationale:** The owner's reasoning is the brand canon's own tier rule (`BRAND_STRATEGY.md` §"Tier rules" 1–2: League and Club are peers for different kinds of organization, not a seniority ladder; "League is a peer of Club, not a stepping stone to it"). An organization chooses Club because it runs rep teams, not because a tool is locked; gating a scheduling tool at Club would tell a pure house league it is a "smaller" club, the framing the canon forbids, and would not move a single league to Club. Commercially, the tool's value — sharing scarce diamonds and dome hours across many teams — is the same daily problem for a house-league president as for a club president, so it strengthens both paid org plans at once. ⚠ **Pre-revenue hypothesis:** no customer has asked for it; League Plus is parked (2026-07-28) and has never been sold, so the League side of this ruling takes effect only when house league un-parks (Stage 9).

**Proposed — the free League floor (held, flag off):** recommended **excluded**. The free floor is "a first house-league season" (1 season · 1 division · 8 teams); the scheduler is the paid floor's tool, the same line `auto_schedule` draws between Tournament and Tournament Plus. Not urgent: the floor is held and parked. Owner to rule when house league un-parks.

**Affects:** `PLAN_PRICING_FACTS.md` (an inclusions line and a not-yet-built item, this session); Stage 11's build (a feature key); `/for-leagues`, `/for-clubs` and the plan cards **only when it ships**.

**Handoff:**
HANDOFF → `/billing` — at Stage 11's build: one feature key gated so League Plus and both Club bands pass and Tournament / Tournament Plus / `team` do not (gate at `league` if the rank ladder already orders `league` < `club` < `club_large` above `tournament_plus`; verify the ladder, never assume it), `lib/plan-features.ts` + the Facts doc in the same unit of work, drift check run.
HANDOFF → `/marketing` — at ship only, and never before (the Facts doc does not advertise what is not built): name it on `/for-leagues` and `/for-clubs` in the same terms, with no "upgrade to Club for scheduling" framing anywhere. Today no surface mentions a scheduler, so nothing needs correcting.
HANDOFF → `/plan` — done this session: Stage 11 Ask 6 recorded as ruled in the Club readiness plan and hub.

**Supersedes:** nothing. **Relates to:** 2026-07-28 League & Club park (League Plus unsold; the League side waits for Stage 9's un-park); 2026-09-25 Permits & bookings (Stage 10, drawn together with Stage 11 — whether permits also reach League Plus is NOT ruled here and stays Club-only until ruled; **ruled 2026-10-11: League Plus too** — see "Permits ride with the Venue library"); brand tier rules (`BRAND_STRATEGY.md`).

---

### 2026-10-08 — The Club production release ALSO waits for the club scheduler (Stage 11), after permits (Stage 10)
**Status:** **Decided** (owner, 2026-10-08 — Club readiness Stage 11, Ask 5, ruling against the recommendation: *"I agree with your recommendations for both stage 6 and 11 except that the release will wait until this is all done."*).

**Decision:** the first Club production release (the Stage 8 go/no-go of `CLUB_TIER_PRODUCTION_READINESS_PLAN.md`) comes after **Stage 11, the club scheduler**, as well as Stage 10 (permits) and Stage 6 (venues, the clash check, the club calendar). The chain to release is now 6 → 10 + 11 (drawn in one session, built as two) → 8. The recommendation offered — release first and ship the scheduler to the founding clubs as an update, since it is the largest new build in the programme — is **rejected**.

**Rationale:** the owner's release posture since 2026-09-25 is completeness over speed (*"we are not rushing to production"*; permits made a release gate on the same reasoning). The scheduler and permits are one idea — the time a club holds and how it is handed out — so a release carrying permits without the scheduler would record the club's diamond hours and leave their allocation in a spreadsheet. **The cost, named:** the release moves out by the scheduler's whole build and walk, the longest single item left in the programme, and the Club price ($219 / $379) stays unvalidated against a paying customer for that much longer (the 2026-07-28 finding). Club stays early-access and date-free ("coming soon") on every surface in the meantime (2026-09-28 ruling) — nothing customer-facing changes.

**Affects:** the Club readiness plan §7 sequencing and Stage 8's entry condition (updated this session); no price, gate, copy or config change.

**Handoff:**
HANDOFF → `/plan` — done this session: §7 and Stage 11 say the release waits; Stage 8's go/no-go now follows Stages 3, 6, 10 and 11.
HANDOFF → `/marketing` — none. Club's date-free "coming soon" (2026-09-28) already covers a later release; no surface may name a release date.
HANDOFF → `/billing` — none; gates stay `early_access` until the Stage 8 flip runbook.

**Supersedes:** nothing. **Extends:** 2026-09-25 "Permits & bookings are IN the Club tier, and the Club production release WAITS for them" (the same posture applied to Stage 11).

---

### 2026-10-07 — On a one-slot plan, the finished board says plainly that next year costs this year's public site; whether a FINISHED event should keep holding the slot is OPEN
**Status:** **Decided** (part 1: the disclosure — owner, 2026-10-06, Tournament admin redesign Stage 4 ask **A23** ruled "as recommended" in the paste-back; built and on prod 2026-10-07, job 277; Stage 5's build rewrites it) · ~~Proposed~~ **part 2 Decided 2026-10-10 as B, "one at a time" — superseded by "2026-10-10 — One at a time" above** (not built).

**Today's rule, read from the code (2026-10-07):**
- The free **Tournament** plan and the **Premium Coaches Portal's** included tournament each have **one tournament slot**.
- Every event that is **not archived** holds a slot. That includes a **completed** one.
- A slot is freed only by **Archive**. Archived is not a public status, so archiving takes the event's **public site and every shared link offline**.
- So a free organizer setting up next year's event must take last year's results down first.

**Decision (part 1, Decided):** the product says so before it bites.
- The finished event's board carries one sentence beside **Archive**, on the one-slot plans only: one slot, this event holds it, and archiving takes its site and shared links offline.
- Archive stays on the board as next year's path.
- **Summary** and **Reuse this setup** show as lock lines (Tournament Plus), never as dashed boxes (2026-09-30 design ruling).
- The archive question asks first, in the same words.
- **No gate, price, slot count or plan name changed.**
- Before this, nothing said it until New tournament refused at the limit.

**The open question (part 2, Proposed):** should a **finished** event keep holding the one slot?

**Recommendation (not ratified): B, "one at a time."**
- A **completed** event stops holding the slot. Only Draft and Live events count.
- Last year's results stay online, read-only.
- Archive becomes a tidy-up, not a toll.

The options:
- **A, keep today's rule.** The slot is the upgrade moment.
- **B, one at a time.** As above.
- **C, a middle.** A finished event keeps the slot, but archiving no longer takes its results offline. That changes what Archive means on every plan.

**Rationale for B:**
1. **The moment A charges is a hostile one.** The organizer pays for next year by breaking every results link that parents, coaches and the local paper already shared. The trust cost falls on the families the free floor is meant to reach.
2. **The free floor's job is acquisition** (free-floor model; the Founding Season posture). An organizer who comes back next year is already the win.
3. **Tournament Plus keeps its reasons, all of them untouched by B:** several events at once, Reuse this setup (`tournament_cloning`), the saved Summary and shareable results, Sealed records (`sealed_archives`), branding, the comms workflow.
4. **It reads the Facts doc's "1 tournament" the way an organizer already hears it:** one running at a time.
5. **It fits the Premium Coaches Portal's one included tournament,** which is naturally once per season.

**The tradeoff:** B removes the one upgrade trigger that fires on its own for a returning free organizer. Pre-revenue, there is no data on how strong that trigger is. **This is a hypothesis, not a finding.** Revisit B after the first real season's conversion data.

**What part 2 does not touch, whatever is ruled:** prices, plan names, the staff-seat limit and every feature key.

**Affects:**
- **Part 1:** done. `lib/after-event-words.ts`, the Stage 4 board, and the archive question's words beside them.
- **Part 2, if ruled B:**
  - the slot-occupancy rule, which today is "occupied = not archived";
  - New tournament's and the clone route's limit checks;
  - the one-slot sentence;
  - the archive question's "the slot is freed" clause;
  - the Facts doc's Tournament row and its note;
  - the Tournament admin redesign's Stage 5 (creation).
- **If ruled C:** the meaning of Archive on every plan, and the public pages' archived-event handling.

**Handoff:**
HANDOFF → owner — rule part 2 (A, B or C). Until then, today's rule and the part-1 sentence stand.
HANDOFF → `/billing` — only on a B or C ruling: the occupancy rule in the plan-limit check (`getEffectiveTournamentLimit` and its callers), New tournament and the clone route, and the Facts doc in the same change.
HANDOFF → `/marketing` — part 1 is live. The sentence's words-pass coverage is not recorded, so it's worth a glance in the next `/marketing` session. On a B ruling, the one-slot sentence and the archive question's slot clause are rewritten. The pricing page's "1 tournament" may then say "one at a time" if `/marketing` judges it clearer.
HANDOFF → `/plan` — on a B or C ruling, fold it into the Tournament admin redesign's Stage 5 (creation owns the limit checks; A18 already moved the draft board there). It needs no plan of its own.

**Supersedes:** nothing. **Source:** `docs/projects/active/TOURNAMENT_ADMIN_REDESIGN_PLAN.md` §3 F49 and §6d (A23; "Routed, not built"); hub https://claude.ai/artifact/HQoRuEsKd7i6cAvCrMNzgM (Stage 4, A23).

---

### 2026-10-02 — A club can SHARE payees with its teams, and sees what its teams recorded paying to THOSE payees — nothing else of a team's spending
**Status:** Decided (owner, 2026-10-02 — *"I agree with your recommendations, go ahead with strategy"*, on the Ledger Parity discussion; D7 on hub https://claude.ai/artifact/EQqEd3s4CBLbnrnPuUVAAo). **Nothing built**; the D6/D7 drawings are in review.

**⚠ Today's behaviour, found while drawing (2026-10-02) — the decision NARROWS it:** in a club, every coach's payee picker already lists **all** of the club's payees (heading "Organization", above "This team"), with no choice for the club and no notice to the coach; a coach's new payee is saved to the team's own list. So "sharing" exists today, wholesale and silent. This decision makes it a **choice** and makes it **visible**.

**Decision:**
1. **Shared payees.** On a Club org, whoever holds the club's accounting (owner, treasurer, an admin with Accounting) chooses which of the club's payees are **shared with teams** — an external instructor, a facility. Only those appear in a team's payee picker, labelled as the club's (above the team's own), **usable but never renamed, merged or deleted by a team**; the rest stay the club's own. A team **merges its own duplicate into the club's shared payee**, so its past entries point at it too.
2. **The club's view is narrow.** The club sees payments its teams **recorded** to payees **the club shared** — which teams, how much, when. **Never** a team's own payees, never any other team spending. It is shown as what each team recorded, **not proof of payment**.
3. **Transparency in place of a second switch.** When a coach picks a shared payee, the picker says the club sees payments to it. Choosing the club's payee **is** the coach's consent, per payment; a coach who does not want the club to see a payment records it against their own payee. ⚠ A deliberate difference from the Club Shared Book (2026-08-04: an admin switch **and** a head-coach opt-in): that feature sends a team's private notes to **other teams**; this sends a payment line the coach chose to attach to **the club's own payee** to the club that arranged the vendor and already reads the team's per-team figures (D1).
4. **Where the club pays the vendor and bills the teams, Allocations already answers "who has paid"** (Coming due, reminders, Received). The shared-payee view is for a vendor each team pays directly.
6. **The two transition rules — DECIDED 2026-10-02** (owner: *"I agree with your recommendations on D1-D7"*, hub D7a/D7b): (a) the club's view counts only payments a team recorded **after** the picker began telling coaches the club sees them — a payment recorded under today's silent "Organization" heading never surfaces retroactively; (b) at launch, a club payee that any team has already used **starts shared**, so nothing a coach relies on vanishes from a picker mid-season; every other club payee starts unshared.
5. **Packaging:** rides existing Club entitlements — sharing on the club's Accounting › Payees, the report in Accounting. **No price, band, SKU or feature-key change.** A standalone Premium Coaches Portal team has no club, so it keeps its own payees only — the ladder working as designed (drill-library precedent, 2026-08-01).

**Rationale:** A club that arranges a shared vendor (an instructor, a diamond) needs to know which teams have paid without chasing each coach, and one shared name is what makes the answer countable — two spellings across twelve teams cannot be added up. Keeping the view to the club's own shared payees preserves D1's principle (team money is the coach's record; the club reads summaries), and makes the coach's choice of payee the visible, per-payment consent. Commercially it is a concrete reason Club is the plan that **coordinates** its teams' spending, compounding with every team on the plan. ⚠ **Pre-revenue hypothesis:** no customer has asked for it yet; the owner's own example is an external instructor paid team by team.

**Affects:** **Club Tier structural decision D1** (2026-09-25, `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` §5 — not in this log) is **widened narrowly**; Club Tier **Stage 3b** gains the shared-payee report beside the other per-team reads; **Ledger Parity** D5 (a Payees page for every team) gains merge-into-the-club's and D7; the club's Accounting › Payees gains the share switch; `PLAN_PRICING_FACTS.md` gains a Club inclusion line **at build, in the build's unit of work** (not before — the Facts doc never advertises what is not built).

**Handoff:**
HANDOFF → `/plan` — Ledger Parity: D6 (where Payees lives) and D7 (shared payees) drawn on the hub and added to `LEDGER_PARITY_PLAN.md` (this session). Club Tier plan: D1 note + the shared-payee report added to Stage 3b's scope (this session).
HANDOFF → `/billing` — none now. At build, confirm the share switch and the report are reachable only on a Club org through the existing Accounting / rep-teams gates; add a feature key only if the build finds a non-Club org can reach either.
HANDOFF → `/marketing` — at ship only: the picker's one sentence telling a coach the club sees payments to a shared payee, and the help wording. The Club card may then say clubs can share vendors with every team and see who has paid; **never imply the club sees a team's books or its other spending.**
HANDOFF → `/docs` — at ship: the coach's payee picker and Payees page; the club's Payees page and the report.

**Supersedes:** nothing in this log. **Amends** Club Tier D1 (2026-09-25), which lives in the Club Tier plan.

---

### 2026-09-28 — The coach bridge: a coach's own team joins a club whole, the second "yes" moves it, and the coach's own subscription stops at once with no refund — every word says only "won't be charged again"
**Status:** Decided (owner, 2026-09-28 — Club readiness Stage 2, Ask 2 *"finish it"*, ratified with the Stage 2 drawings (hub https://claude.ai/artifact/K4MPu4ni53Ct7yrDcmWJd9 v15); the billing clause in the owner's words: *"we don't need to refund them, they just don't need to get charged in the future, so we can leave it as cancel now with no refund, make sure the messaging doesn't mention refunds and focuses on how they will simply not get charged in the future"*). **Built on dev 2026-09-29** (`CLUB_TIER_STAGE2_TRANSFER_PROMPT.md`; migration 313 prod-owed); **not released**.
**Decision:**
1. **The bridge is finished, not retired.** A coach who runs a team on their own Premium Coaches Portal can bring it into a Club, and **everything the team built comes with it** — seasons, roster, schedule and results, practices, lineups, attendance, awards, development, tryouts, documents, money records — and its **staff**, with what each of them can open.
2. **Either side asks; the other side's yes moves the team there and then.** No FieldLogicHQ operator step (it existed only because the move was incomplete). The approving side types the team's name to confirm; the move can't be undone.
3. **What it costs the club: one team place, included in the Club plan** — never a price. At the plan's cap, the club is offered the move to the larger band (the 2026-09-25 paid→paid rules) or to archive a team.
4. **The coach's own subscription is cancelled the moment the move completes — no refund, no proration** (today's behaviour, now ratified). A Founding Season coach has nothing to cancel. **Every surface a coach or a club reads says only that the coach won't be charged again** — never a refund, a credit, proration or money back. This is build-enforced on the move's words, both approval pages and the help (`tests/unit/team-move-words.test.ts`).
5. The retired "Basic visibility" link stays retired (Club readiness B12).

**Rationale:** The Facts doc sells the bridge, and every early Club buyer will have coaches on standalone (Founding Season) portals — a club's first question is whether its coaches' seasons come with them. Retiring the bridge would have meant removing the page and saying so on pricing. No refund: the standalone portal was paid for a period the coach used, the move is the coach's own choice, and refund arithmetic for a $29 product is support cost with no customer asking for it; "you stop paying" is the whole promise the coach needs. The words rule exists because a refund mention invites a claim the product will not honour.

**Affects:** the club's Rep Teams › Bring in a coach's team page, the coach's Join a club page, the move's bells, help (Rep Teams, Coaches, platform SOP), the Facts doc's Coach bridge bullet, and persona/pricing copy that describes the bridge. **No price, plan name, capacity band, SKU, feature key or gate value moves; `lib/plan-config.ts` untouched.**

**Drift found in this reconcile (live on production today):** four marketing lines promise the workspace **"carries over automatically"** — `/for-clubs` (the Coaches Portal FAQ body), `/for-coaches` (hero line ×2 and meta description), `/for-leagues` (the Coaches Portal body) and `/pricing` (the rep-coach FAQ). On production that is false until this release (the move is operator-completed and leaves most of the team behind — B04); after it, "automatically" is still wrong — it takes both sides' yes. The `/for-coaches` bridge card (rewritten 2026-08-20) is already right and consistent with this ruling ("you stop paying the standalone rate", no refund words).

**Handoff:**
```
HANDOFF → /marketing — DONE 2026-09-29 on dev (owner: "go ahead with the marketing updates"); canon:
  PRICING_PAGE_COPY.md "The coach bridge, said truthfully". Page names ruled as drawn; five surfaces fixed
  (a fifth found: the coach sign-up page); ships with the move's release.
- The move's words are drafts in lib/team-move-words.ts (one module; the words test holds the
  no-refund rule over it): polish within the rule. The two page names — "Bring in a coach's team"
  (club, under Rep Teams) and "Join a club" (coach) — are yours to rule; the drawn ones stand until then.
- The four "carries over automatically" lines (/for-clubs, /for-coaches ×3, /for-leagues, /pricing FAQ):
  at the release that ships the move, say it comes with them when their club brings the team in (both
  say yes) — never "automatically"; before that release, do not strengthen them. The /for-coaches
  bridge card needs nothing.
HANDOFF → /billing
- Verify the Stripe side matches: cancel immediately, no proration, no refund (stripe.subscriptions.cancel
  defaults); the move clears the workspace's and its org's Stripe ids BEFORE the cancel, so the
  customer.subscription.deleted webhook finds no workspace and sends no "your Coaches Portal has been
  cancelled" email; a failed cancel lands on the error dashboard naming the subscription. Sandbox run owed.
HANDOFF → /plan
- None — Club readiness plan §6 Stage 2 (session 2 record).
HANDOFF → /strategy (self)
- At the release: flip the Facts doc's Coach bridge bullet from "built, not released" to live.
```

**Supersedes:** nothing. **Refines:** 2026-06-22 Club capacity bands + Coaches Portal anti-cannibalization ("standalone Premium is $29/mo until the coach's org joins Club, at which point the portal is included — coach stops paying"): *how* the coach stops paying is now ruled. **Relates to:** 2026-07-20 Founding Season (a comped coach has no subscription to cancel); 2026-09-25 paid→paid moves (the team-cap window's move up).

---

### 2026-09-28 — The in-app billing shelf stops promising League Plus "Coming soon · Early access only" — extend the 2026-08-20 de-imminence ruling to the upsell the product itself shows
**Status:** Decided (owner, 2026-09-28 — *"yes"* to the recommendation below, both questions as recommended: the 2026-08-20 ruling extends to the in-app shelf and panel; Club keeps a date-free "Coming soon". Raised by the owner on the Admin Design Continuity walk §245 the same day, logged Proposed first at their request.)

**The situation.** The org billing page's "Managing more than tournaments?" shelf is seen by every Tournament and Tournament Plus organizer, on production, on their Plan & billing page and on each tournament's Settings → Plan & subscription (the same page). It shows League Plus as *"Coming soon · from $89 CAD / month · Early access only. Self-serve checkout is not open yet."*, and its "See what League Plus includes" panel ends *"League Plus is opening soon — self-serve checkout is not yet available."* The Club card reads the same.

**This is not a new question — it is a handoff that never landed on this surface.** 2026-07-28 (drift catch #1) named the org billing page's "coming soon" and routed it to `/marketing` to rule how long it may stand. 2026-08-20 answered that question for `/for-leagues` — *what is removed is the imminence, not the page*; "built but not currently open for sign-up"; availability read from the gate — but that sweep covered the four persona pages only. The in-app shelf was never touched.

**Two claims on the card are false today, not merely stale:**
1. **"Early access only"** — there is no early-access programme. The cohort was **withdrawn** 2026-07-28. That is false for League Plus **and** for Club.
2. **"Coming soon" / "opening soon" for League Plus** — no launch is scheduled. The Club readiness programme (started 2026-09-25) evaluates house league **last**, as its own release after Club's (its Stage 9; ruling D11 there — League Plus un-parked, no new SKU — is logged here when that stage opens). **Club is different:** a release programme exists and is under way, so a forward-looking word is defensible for Club — but the programme's posture is *"we are not rushing to production"*, so no date.

**Decision:**
- **League Plus:** extend 2026-08-20 to the shelf and its panel — built but not open for sign-up, with no imminence; interest capture stays where the card offers it.
- **Club (and Club · Association wherever it appears):** keep a date-free "Coming soon" — the release is real and in progress (the alternative, the League Plus wording for both, was offered and not taken).
- **Both:** no "early access" wording anywhere a customer reads it.
- **Price:** no change. $89 is the Facts doc's public League Plus price, and `/pricing` shows it too; hiding it on one surface would make a second truth.

**Affects:** in-app upsell copy only (the org billing shelf and its plan panel). **No price, plan name, capacity band, SKU, feature key or gate value moves; `lib/plan-config.ts` is untouched.** Reconciled against `PLAN_PRICING_FACTS.md`: zero drift. Its "early-access" is the gate's internal status name, not a customer programme.

**Adjacent defect, fixed the same day (not a pricing change, recorded for the drift history):** the same shelf told organizers the **Premium Coaches Portal** was *"Coming soon · Early access only"* although it has been self-serve since 2026-07-24. The page read the code's fixed plan setting and never the live switch — the same class as 2026-07-28 drift catch #2 (`/pricing`'s CTA), and the 2026-08-20 lesson that *an availability claim that is computed cannot go stale*. It was fixed on dev 2026-09-28: the page reads the live switch, and the open card's button starts a Coaches Portal (the coach sign-up, same login). It ships with the next release.

**Handoff:**
```
HANDOFF → owner — DONE 2026-09-28 (both as recommended).
HANDOFF → /marketing — DONE 2026-09-28, on dev (owner: "this is fine, proceed"). Canon: PRICING_PAGE_COPY.md
  "Closed-plan availability words"; single-sourced in lib/plan-config.ts and pinned by a unit test.
  Wider than listed below, on the same ruling: the homepage, /start/league, /platform/house-league
  ("in final refinement"), the admin home's note ("in early access"), and /pricing's FAQ, upgrade
  cards and its "what's coming next" section.
- Org billing shelf, League Plus + Club cards: the chip, the line under the button ("Early access
  only…"), and the plan panel's closing line ("…is opening soon…"). Brand voice; no imminence for
  League Plus; no "early access" for either. Availability stays READ from the live gate (the page
  now does) — never typed.
- /pricing League Plus tagline: "currently being refined" is the same imminence 2026-08-20 removed
  from /for-leagues ("in final refinement") — bring it into line in the same pass.
HANDOFF → /billing
- None. No gate flips: League Plus / Club / Club · Association stay early_access.
HANDOFF → /strategy (self, next reconcile)
- Add the IN-APP upsell surfaces to the drift check: the org billing shelf + plan panel, the
  onboarding plan cards, and the owner-only home teaser (Club readiness plan A16). The 2026-08-20
  handoff added the persona pages; the in-app shelf was the next blind spot and carried two false
  claims for two months.
```

**Supersedes:** nothing. **Relates to:** 2026-07-28 League & Club park (drift catch #1 routed this surface); 2026-08-20 `/for-leagues` de-imminence (the ruling proposed for extension); 2026-08-07 homepage (the Coaches Portal card stops saying "coming soon"); 2026-09-25 Club readiness rulings (the Club release posture).

---

### 2026-09-25 — Moves between PAID plans: up happens now on the one subscription with a proration preview; down waits for renewal, earns no credit, and is refused over the smaller band's cap; no second trial
**Status:** Decided (owner, 2026-09-25 — accepted with the Club Stage 1 mockups: *"I agree with your mockups"*; the drawings carried this as Ask 4's recommendation, hub https://claude.ai/artifact/K4MPu4ni53Ct7yrDcmWJd9 Decisions tab, specimen 7). Build = Club readiness plan Stage 1b (`CLUB_TIER_STAGE1_SERVER_PROMPT.md` Part 3 for the subscription change, `CLUB_TIER_STAGE1_SCREENS_PROMPT.md` Part 3 for the screen; the prompt was split 2026-09-25); nothing built yet.
**Decision:** Every move between two PAID plans changes the **one existing subscription** — never a second checkout. **Moving up** (Club → Club · Association, and Tournament Plus → Club or Club · Association) takes effect **immediately**; the customer sees Stripe's **proration preview** (the charge for the rest of the current period, then the new price from renewal) **before** confirming. **Moving down** (Club · Association → Club) takes effect **at the next renewal**, with **no credit** for the unused higher-band period, and is **refused while the club has more active teams than the smaller band holds** (15 for Club) — the customer is told how many teams to archive first. **No second free trial** on any paid→paid move. A move from a FREE plan is an ordinary checkout with that plan's trial. No price, name, capacity band, SKU or gate value moves; gates stay `early_access` until the Stage 8 flip.
**Rationale:** Up-now-with-proration is what a growing club expects when it hits the 16th team — the cap message becomes a one-step move instead of a dead end, and charging the difference immediately is fair and simple. Down-at-renewal avoids refund arithmetic and credit balances for a pre-revenue product, matches how most SaaS handles downgrades, and keeps a club from dropping a band mid-season while still holding teams the smaller band cannot carry — the capacity cap is what *defines* a band, so a downgrade that leaves it breached would be a contradiction the product then has to police. No second trial: a customer already paying has already evaluated the product; a fresh 90 days on every move would turn an upgrade into a discount.
**Affects:** the Stage 1b move flows (band move, Tournament Plus → Club), the checkout guard (A06), the team-cap message, billing copy. **Refines the D7 entry below**: D7 said the band move is prorated "in either direction"; the downward direction is now at renewal without proration. **Facts doc reconciled: zero price/band/SKU/gate drift** — one change-log line added.
**Handoff:**
HANDOFF → `/billing` — Stage 1b (already in the build prompt): subscription update with a proration preview for up-moves; a scheduled change at period end for the down-move, refused over the cap; no trial on paid→paid; checkout refuses when a live subscription exists and routes here.
HANDOFF → `/marketing` — at Stage 1b: the move window's words (drawn as placement on the hub, specimen 7: "Move to Club · Association?", the prorated-today and from-renewal lines, the over-cap refusal) in brand voice.
HANDOFF → `/plan` — none; in the Club readiness plan Stage 1b.
**Amends:** 2026-09-25 — Club · Association is PURCHASABLE AT LAUNCH… (its "prorated in either direction" clause, downward half only).

---

### 2026-09-25 — The 90-day Club trial collects a card at checkout, and every surface says so in the same sentence
**Status:** Decided (owner, 2026-09-25 — accepted with the Club Stage 1 mockups; Ask 5's recommendation, hub specimens 7–8).
**Decision:** The Club (and Club · Association) trial stays **90 days** (as configured) and **collects a payment method at checkout**, as Stripe checkout does today; the first charge falls when the trial ends. The billing page, the checkout step and the `/pricing` + `/for-clubs` Club cards must describe this in **one and the same sentence** (worded by `/marketing`). This is Club-specific: Tournament stays free with no card, and the Founding Season promotion terms for Tournament Plus and the Premium Coaches Portal are unchanged.
**Rationale:** A $219–$379/month club plan is a board decision, not an impulse sign-up; a card-backed trial ends in a subscription instead of a silent lapse, and removing card collection would need its own end-of-trial "add a card" ask and chase. The real defect is the contradiction: the Club pricing card says "No credit card required" while checkout asks for one — a promise broken at the moment of purchase.
**Affects:** Club pricing card copy (today "No credit card required" — **drift**), `/for-clubs`, the billing page's trial line, checkout. **Facts doc reconciled: no price/band/SKU/gate change**; the trial terms are recorded there for the first time.
**Handoff:**
HANDOFF → `/marketing` — write the one Club trial sentence and replace "No credit card required" on the Club pricing card's free/trial notes (and anywhere else Club copy says it). Ships with the Club pages at the Stage 8 flip (the cards are gated "Coming soon" today), but the sentence should be written now so Stage 1b's billing page and checkout use it.
HANDOFF → `/billing` — none beyond Stage 1b (card collection is current behaviour; no config change).
HANDOFF → `/plan` — none.

---

### 2026-09-25 — Club · Association is PURCHASABLE AT LAUNCH, and the paid→paid move between the two Club bands is built with proration inside the Club readiness programme
**Status:** Decided (owner, 2026-09-25, in conversation on the Club tier readiness rulings — *"purchasable at launch, if we need proration settled then include it as part of the project"*). Ruling D7 of `docs/projects/active/CLUB_TIER_PRODUCTION_READINESS_PLAN.md` §5; build = that plan's Stage 1b; nothing built yet. **⚠ Amended the same day (entry above, "Moves between PAID plans"):** the downward move is at renewal without proration and is refused over the smaller band's cap; the upward move is prorated as stated here.
**Decision:** When the Club tier is released, **both Club bands are self-serve purchasable** — Club and Club · Association — at the two band prices already recorded in `PLAN_PRICING_FACTS.md` (no price, name, capacity band or SKU moves). The move between them in either direction is an **in-app, prorated change to the one existing subscription**, never a second checkout. Contact-us-only for the larger band (the recommendation offered) is **rejected**. Three consequences: (1) the June interim rule "paid→higher-paid moves are Dashboard-only" ends when Stage 1b ships; (2) the pricing-copy rule "do not publish firm band prices until the early-access cohort opens" ends at the same moment — both band prices go on `/pricing` and `/for-clubs`; (3) the self-serve checkout must refuse to open a second subscription for an already-paying org and route to the upgrade instead (today it never checks — Club readiness plan A06).
**Rationale:** The owner's stated posture for this programme is *"we are not rushing to production"* — the release is gated on completeness, so the cheaper contact-us seam has no reason to exist. The team-cap error already tells a 16-team club to "upgrade to Club · Association"; a message with nowhere to go is a broken promise on the surface most likely to be hit by exactly the club we want. Proration is a known, scoped piece of work (detect the live subscription, re-price the item with prorations) and its absence is a double-billing risk for a customer trying to pay us *more* — the reason the 2026-06-26 entry logged it as a gap rather than a choice.
**Affects:** gating intent for `club_large` (still `early_access` until the release's flip runbook), the Club ↔ Club · Association upgrade path, checkout guards, pricing/persona copy, the pricing-copy canon rule on band prices. **Reconciled against `PLAN_PRICING_FACTS.md`: zero price drift** — the change-log gains one decided-but-not-yet-built line; the Purchasable column stays "No — early-access" until the release. **⚠ Drift caught during this reconcile (pre-existing, independent of the ruling):** `README.md` pricing table still lists Club at the pre-repackaging price and League as "Core + Public Site + House League" — it must point at the Facts doc, not restate; and the Facts doc's "Coach bridge" inclusion line overstates today's product — moving a standalone portal into a club is a platform-assisted transfer that leaves most of the team's data behind (Club readiness plan B04, Stage 2). Both trued in the Facts doc in this unit of work.
**Handoff:**
HANDOFF → `/marketing` — at Stage 1b: publish both band prices on `/pricing` and `/for-clubs` (supersedes the 2026-06-22 `PRICING_PAGE_COPY.md` "from $219 / no firm band prices" framing); the team-cap message becomes an in-place upgrade offer; the 90-day trial and card-collection copy must agree across the pricing card, the billing page and Stripe checkout (today they don't). Now, independent of the stage: fix `README.md` §Pricing to point at the Facts doc.
HANDOFF → `/billing` — Stage 1b: the prorated band move on the existing subscription (both directions), the second-subscription guard on checkout, the platform-admin plan change applies the Club trial, the webhook clears a stale custom team cap on a band change (the Club Repackaging fast-follow). **No gate value changes now** — `club` / `club_large` stay `early_access` until the release runbook in Stage 8.
HANDOFF → `/plan` — none; already planned (Club readiness plan Stage 1b).
**Supersedes:** **2026-06-26 — In-app paid→paid UPGRADE proration is not built (resolves Club-band open question)** — its interim "Dashboard-only" rule stands only until Stage 1b ships; its `/plan` handoff is now executed by the Club readiness plan.
**Relates to:** 2026-06-22 Club capacity bands (this builds the mid-cycle move that entry left open); 2026-07-28 League & Club park (the evaluation it waited for started 2026-09-25 — see `PROGRAM_LEAGUE_AND_CLUB.md`).

---

### 2026-09-25 — Club carries NO Founding Season offer: full list price at release; the signup comp must never reach a Club org
**Status:** Decided (owner, 2026-09-25 — *"no founding season offer, this won't be ready until that founding season offer period is over or close to over anyways"*). Ruling D6 of the Club readiness plan §5.
**Decision:** The Founding Season 2027 promotion stays exactly as decided 2026-09-07 — **Tournament Plus and the Premium Coaches Portal only**. Club and Club · Association launch at **full list price** (per `PLAN_PRICING_FACTS.md`), with no comp, no founding cohort discount and no "free until" framing on any surface. The preserved 2026-07-28 cohort shape (5–10 invited clubs under comp) is **retired as a pricing mechanism**; an invited first cohort may still exist for QA and feedback, at list price.
**Rationale:** Timing — the Club programme is gated on completeness (ten stages, permits included, *"not rushing to production"*), so by the time it can be sold the free window (signups by 2026-12-31, free through 2027-09-30) will be over or nearly so; a Club comp would then be a discount with no acquisition purpose. Coherence — every coach in a club is already free on the Premium portal until 2027-09-30, so the club buys the club side alone; pricing that side at zero would leave nothing validating the top of the ladder, which is the one thing the 2026-07-28 park recorded as still unproven.
**Affects:** promo scope (unchanged), Club billing surfaces. **Zero price drift** against the Facts doc. **⚠ A live defect is attached to this decision:** the Founding Season comp is minted for *every* signup and is not plan-scoped, so an organization moved to Club by a platform admin keeps it — the billing page then reads "Club is free through September 30, 2027" beside the list-price card, hides the cancel controls, and offers a 2028 plan chooser the service rejects (Club readiness plan A08). That is a product bug in any case; this decision makes its fix (Stage 1) a commercial correctness item, not a tidy-up.
**Handoff:**
HANDOFF → `/billing` — Stage 1: scope the signup comp to the promo plans; a plan change off a promo plan ends the comp; the Founding banner and the 2028 chooser never render for a Club. No gate values move.
HANDOFF → `/marketing` — none until the Club release; when Club copy is written, no "free until" or founding framing anywhere on it. The onboarding banner that tells any League/Club owner "your plan is free through…" while the signup window is open comes out with the Stage 1 build.
HANDOFF → `/plan` — none; in the Club readiness plan (A08, Stage 1).
**Relates to:** 2026-09-07 Founding Season 2027 (scope unchanged); 2026-07-28 League & Club park (cohort shape preserved as a QA input, not a comp).

---

### 2026-09-25 — Permits & bookings are IN the Club tier, and the Club production release WAITS for them
**Status:** Decided (owner, 2026-09-25 — *"I want permits included, it can be moved to the end of this walk with the house league but I am fine waiting on production release until we have the features that we need, this being one of them. we are not rushing to production."*) · ⚠ **its plan scope (Club only) superseded 2026-10-11 by "Permits ride with the Venue library"** — League Plus and both Club bands; the release gate stands. Ruling D4 of the Club readiness plan §5; the feature is that plan's **Stage 10**, with its own plan, PM brief and owner mockup session before any build. Nothing exists today — no table, route, page or plan.
**Decision:** **Permits & bookings** (the field, diamond or ice permits a club holds: venue, dates, weekly slots, cost and payee, the issuer's reference and document; read by every module's scheduling and citable by the budget) is a **Club-tier inclusion at no additional price** and a **release gate** for the Club tier. The recommendation offered — defer it past the first release as its own project — is **rejected**. Sequencing: built last, alongside house league, after the venue book (Stage 6) and the allocation loop (Stage 3). Requesting or paying for permits through the platform, municipal integrations and public booking are outside the first cut.
**Rationale:** The owner's release posture is completeness over speed. A rep club's operations run on permits — the diamond hours it holds are the constraint every schedule fits inside — and the product today has three venue books that never check each other and no notion of what the club is entitled to use. Shipping Club without it would sell "scheduling" that cannot answer the club's first question (*is this slot ours?*). Commercially it is also the one club-side capability with no coach-portal substitute, so it strengthens the club-side value that (per the entry above) is all a Club pays for while coaches are free.
**Affects:** Club inclusions (one line added to the Facts doc, no price/band/SKU change), the Club release date (now after Stage 10), homepage/positioning claims. **⚠ Drift caught:** the homepage already claims organizations manage "field bookings" on the platform — false today; it comes out now and returns with Stage 10.
**Handoff:**
HANDOFF → `/marketing` — now: remove the homepage "field bookings" claim; also remove the Club article's "parent notifications" claim (the League article corrected the same falsehood 2026-08-20 and the Club copy was missed). At Stage 10: permits become a named Club benefit on `/for-clubs` and the comparison table, in brand voice.
  ↳ **2026-10-11:** the "field bookings" clause is closed differently — `/marketing` ruled the homepage sentence pain-framing (it lists the customer's own work) and kept it, on the authority 2026-10-11 "Permits ride with the Venue library" delegated; the Stage 10 clause moved to that entry (both `/for-clubs` and `/for-leagues`, drafted, ships at the Club release). ⚠ **The "parent notifications" clause never landed (drift check 2026-10-11):** the Club article's season card (`lib/plan-article-content.ts:321`) still says "parent notifications", and the homepage repeats it twice (`app/page.tsx:87` "Automated parent notifications — no manual emails"; `:223`). The League article's 2026-08-20 correction ("season-wide parent messaging") is the precedent. → **closed the same day by `/marketing` (owner: "go ahead")**: every live instance now says "season-wide parent messaging" (the homepage ×2, the Club article, `/for-tournament-organizers`, `/pricing` ×2, `/platform/house-league` — its card now says what ships: automatic registration emails and one message to every family; nothing emails families when a game moves). Canon: `PRICING_PAGE_COPY.md` top. The retired Club spotlight campaign keeps its old line (it can't be sent).
HANDOFF → `/plan` — Stage 10 gets its own `_PLAN.md` + `_PM_BRIEF.md` pair when Stages 3 and 6 land; the Club readiness plan holds only the starting shape.
HANDOFF → `/billing` — none (an inclusion, not a gate; if a feature key is ever needed it gates at `club`).
**Relates to:** 2026-07-28 League & Club park (its "never validated end-to-end" finding is what this programme closes); 2026-06-22 GTM mid-size-club beachhead (permits are a mid-size club's daily reality).

---

### 2026-09-24 — A cancelled Premium Coaches Portal is kept for 365 DAYS, not 90, with a 30-day warning, however the subscription ended
**Status:** Decided (owner, 2026-09-24 — recommended in chat after Stripe's test-mode retention policy ended a 90-day-old test portal and exposed the gap; owner: *"I agree, build it"*). ✅ BUILT on `dev` the same session, not committed; walk owed. Plan: `docs/projects/active/COACHES_PORTAL_CANCELLATION_RETENTION_PLAN.md` + `_PM_BRIEF.md`.
**Decision:**
1. **A standalone Premium Coaches Portal that is cancelled is retained for 365 days** (was the 90-day org window). The retention warning goes out **30 days** before the deadline (was 14). **Every other account is unchanged**: Tournament, Tournament Plus, League and Club keep 90 days and a 14-day warning.
2. **The window is the same whichever way the subscription ended.** That means an in-app cancel, a platform-admin cancel, or Stripe ending it (a card Stripe gave up on, a cancel made in Stripe's dashboard). Until now the Stripe-side end recorded no retention at all, so there was no deadline and no warning.
3. **The cancellation email states the kept-until date,** and Resubscribe reactivates the same portal. It never opens the new-portal signup.
4. Unchanged: **access still stops at once** (2026-08-06), and **cancel is still the only exit, with reactivation the only return** (2026-06-25). This entry sets the *length* of that reactivation window for a Coaches Portal and nothing else. At the end of the window the portal is flagged for purge, as today. There is still no automatic hard delete.
**Rationale:** Coaching runs on seasons. A coach cancels when the season ends and comes back for next year's tryouts, 6–8 months later. A 90-day window flags a September cancel for purge in December, before the coach ever returns, and throws away the season-over-season record (closed seasons, player history, next-season rollover) that is the product's main reason to come back. A year covers one full season cycle. The cost is negligible: one team's data is small. The longer warning lead is there because an off-season coach reads email less often. Why this differs from orgs: a club runs all year and 90 days fits it; a single team's calendar has a long dead stretch that 90 days falls inside.
**Affects:** retention policy for one plan (the Premium Coaches Portal), the cancellation email and cancel dialog (both now read 365 days / a date), and help. **Not** price, plan name, capacity band, SKU or gate. `PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` state nothing about retention (reconciled 2026-09-24) and are correctly untouched.
**Handoff:**
HANDOFF → `/docs` — **DONE 2026-09-24** (same session; the coach FAQ, the platform-admin Retention SOP, the cancel article and the retention FAQ). Was owed because: Two places are now wrong or vague. The platform-admin help says "data is retained for 90 days" after any cancellation; it needs to say a Coaches Portal gets 365 days. The coach FAQ "What happens to my data if my team is no longer on Premium?" says "retained for a window"; it should say a year, and that the coach is emailed a month before it ends. The org help articles (90 days) stay correct for orgs.
HANDOFF → `/marketing` — nothing owed, one permission and one limit. If a Coaches Portal surface ever describes cancelling, it may now say the team is kept for a year and comes back intact on resubscribe. The 2026-08-06 limit still applies: never promise continued access or a grace period.
HANDOFF → `/billing` — nothing: no gate or Stripe config. The retention sweep is still run by hand from platform admin → Retention. A warning only goes out when someone runs it, and that operational fact matters more now that a 30-day lead is being promised.
HANDOFF → `/plan` — done (plan + PM brief above).
**Supersedes:** nothing. **Refines** the 2026-06-25 Coaches Portal exit entry ("the retention window" now has a Coaches Portal length) and **relates to** the 2026-08-06 cancellation ruling, whose "existing 90-day retention window" remains true for orgs. The 2026-08-06 PROPOSED read-only window is unaffected. If it is ever ratified for Coaches Portals, its length would be this 365 days, not 90.

---

### 2026-09-20 — The per-game SHARED GAME PAGE and the postgame "Draft the family email" are REMOVED from the Premium Coaches Portal; the family layer's public face is the team page at Public link, and nothing else
**Status:** Decided (owner, 2026-09-20 — *"let's remove this draft family email functionality and the share game link, the public game link is not production ready and doesn't look good"*; scope chosen the same session from two offered readings: **the page and ALL its doors go**, not only the coach's button). **Built on dev the same day; no migration; owner QA §209 owed.**
**Decision:** Packaging narrows; nothing is priced, keyed or gated differently.
1. **The per-game public game page is gone** — the coach's "Share game link" control on a game, the page itself (`/{org}/teams/{slug}/games/{id}`), and every door that led to it: the "Game page →" link on a connected family's team screen, the "Details →" link on the team's public page, and the link inside each event of the family calendar feed. An old shared URL is a plain 404. **"Sharing one game" is no longer a thing the product does, so it is no longer a thing the product may promise.**
2. **The postgame draft is gone** — the "Draft the family email" strip under a saved score and the pre-written subject/body it handed to Email families. Email families is unchanged as a screen; it opens blank. The no-auto-send guarantee it carried (ruling D-E9) was about that draft and is moot with it; the announcements send path is untouched.
3. **The Premium Coaches Portal's family-layer inclusions are now:** the per-team **Schedule visibility** setting (Staff only / Families / Public link), the one-list **family schedule view** for a connected guardian, the per-family **calendar subscription feed** (events only, no links out), **game-change / final-score alerts** to connected families, and the **family season recap**. Schedule visibility's three words and their enforcement are unchanged — Public link puts the whole schedule on the team's public page, and that page is the only no-login surface a family reads.
4. **Premium-only holds.** No SKU, price, capacity band, feature key or gate moved — nothing was ever keyed on the game page or the draft — so `lib/plan-config.ts` / `lib/plan-features.ts` are untouched. The two database columns that recorded past shares stay in place, dormant (a drop is a production-ordered migration two unused nullable columns do not earn); the one production row keeps its stamp as history.
**Rationale:** Owner-directed on product quality: the public game page was not at the standard the rest of the public surfaces hold, and a family-facing page that "doesn't look good" costs the brand more than the page earns. The commercial facts that made it cheap, checked at the time of logging: on **production exactly ONE game had ever been shared, on the owner's own team** (Milton Bats U13 Purple); dev has none. So nothing a customer used is taken away, and — as with the 2026-09-12 removal — the feature was never a priced or keyed thing, so packaging narrows without a config change. ⚠ The reason the scope widened past the ask: the page had three doors besides the coach's button, and removing the button alone would have left the page live at all three for any game already shared — a half-removal that keeps the ugly page and loses the way to turn it off.
**Affects:** packaging (the Premium Coaches Portal family-layer inclusions line in `PLAN_PRICING_FACTS.md` loses "shareable game pages" — reconciled in this unit of work); positioning (the standing rule gains a phrase: never "share a game", never "a page for one game"; the family layer's public face is the team page, full stop); customer copy (the `/for-coaches` walkthrough's roster answer promised "any single game can be shared as a page of its own" — **corrected for truth in the same build**, the sentence now promises the public team page only; the coaches help lost its share-game-link article, its after-game-email FAQ and eight "any game page you've shared" sentences; Team settings' two visibility sentences trimmed); the demo sandboxes (no tour or dock line named either feature — nothing to re-curate). **Not** pricing, plan config, gates.
**Handoff:**
HANDOFF → `/marketing` — the walkthrough sentence was corrected for TRUTH in the build (a clause removed, nothing added); re-read it for brand voice at the next pass. The standing family-layer rule from 2026-09-12 gains a word: never "follow the team", never "share one link", and now never "share a game" / "a game page". No pricing-page or persona-page surface ever named the game page (checked: brand strategy, pricing copy, README carry no mention).
HANDOFF → `/billing` — nothing. No gate changed; the drift check in `PLAN_PRICING_FACTS.md` confirms it.
HANDOFF → `/plan` — nothing: a removal, built and ledgered (§209) the same day; no plan file.
HANDOFF → `/docs` — DONE in the same build (2026-09-20).
**Supersedes:** ruling 3's second sentence of the 2026-09-12 entry ("sharing a single game is still its own per-game act") and ruling 4's second sentence of the 2026-08-01 entry ("sharing an individual game page is always an explicit per-game coach act") — both sentences are VOID; everything else in both entries stands. The 2026-08-01 entry's ruling 1 list of family surfaces ("… game pages …") is history: read it minus the game page.

---

### 2026-09-16 — The development reports' refusals are a product PRINCIPLE, not a per-team setting: no ranking, no team average beside a child, no "on track"
**Status:** Decided (owner, 2026-09-16 — ruling G7 of the coach development lifecycle re-evaluation, stage 4 · Reports & handout, all seven decisions "Build as drawn" on the walk artifact `0f62f000`; plan `docs/projects/active/COACH_DEVELOPMENT_LIFECYCLE_PLAN.md` §21). **Nothing is priced, keyed or gated by this; it fixes what the product will never say.** **Built on dev the same day** (stage 4 · Reports & handout, G1–G7; the Goals chip now reads "no reviews due"; the vocabulary guard covers the chart, the findings line, the family recap and the board route; Owner QA §193 walk owed).
**Decision:** On every development surface a coach or family reads — Insights → Development (Coverage, Player progress, Practice review), the player's Skills & Goals record, the development handout, the family season recap and the help — the product **never** ranks children against each other, sorts by result, prints a team average, percentile or leaderboard beside a child, says "on track", projects an achievement date, or writes "faster" / "better" of a change. A change is arithmetic in the test's unit with the aim stated beside it ("0.34 seconds lower since 6 May · lower is the aim"); a missing record is named as an absence, never a judgement; the roster is read in roster order only. **This is a principle, not a default a team can loosen** — no settings switch exists or will be drawn, whatever a competitive team asks for. The tryout Decision Board is not an exception: it ranks the evaluators' *scores* of adults' judgements on one day, and never a child's development record against another's.
**Rationale:** The refusal is what lets the product name a child who has been missed ("8 players have no result this season") without ranking the children who were not — the coverage checklist only works because nothing on it can be read as a league table. It is the supportive, community-sport posture the brand rests on, and it is also the cheaper product: a per-team switch would fork the reading module behind every report, the handout and the help into two voices, for a feature the plan's own §8 lists under "options I would not prioritize". Grounded in the development plan's §4/§8 chart rules (2026-09-11) and the team-board ruling of 2026-07-17 ("a coverage view, not a leaderboard"), which this entry promotes from a design rule to a business one. The one place the shipped product breaks its own rule — the Skills & Goals Overview's Goals chip reading "on track" when no review is due — was found on the stage-4 read and is corrected by the build.
**Affects:** positioning (the coach and club persona framing may now say it in brand voice); the development reports, handout and family recap (the build enforces the words; the vocabulary guard refuses the retired ones); help. **Not** pricing, plan config, gates or the Facts doc — no plan differs on this.
**Handoff:**
HANDOFF → `/marketing` — optional, not owed: the brand canon does not state the non-ranking posture in words today. If the coach persona page or the Premium Coaches Portal pitch ever describes the development reports, it may say the product shows a player against their own record and never against a teammate — in brand voice, no numbers. Nothing on the pricing page changes.
HANDOFF → `/billing` — nothing; no gate, no plan difference.
HANDOFF → `/plan` — nothing new: the build is stage 4 of the development lifecycle re-evaluation (plan §21, G3 + G7), already kicked off; the chip fix and the vocabulary-guard widening ride with it.
HANDOFF → `/docs` — DONE with the stage-4 build (2026-09-16): the "Player progress — reading the chart" article carries the rules the chart's caption no longer does (actual dates, exact results, no fill, never "faster"), and the Insights → Development article says the roster is never ranked — "a count line, never a ranking".
**Supersedes:** nothing. Makes binding, as a business decision, what the development plan (§4, §8) and the 2026-07-17 team-board ruling already held as design rules.

---

### 2026-09-13 — Coaching staff never count as seats: the coach-role membership is exempt from every plan's seat guard
**Status:** Decided (owner, 2026-09-13 — *"coaching staff don't count"*, ruling the divergence flagged in the entry below). **Built and committed the same day; no migration.**
**Decision:** Packaging clarified; no price, plan name, band or SKU moves. A plan's **seat limit counts the people who run the org side** — owner, admin, staff, league roles, treasurer — and, on plans without the officials exemption, officials. **A `coach`-role membership is never a seat, on any plan.** Since the team-membership model (2026-08-16) every accepted coaching-staff invite writes a capability-less coach-role membership so the person can sign in; that row is plumbing, and the 2026-08-10 ruling ("coaching staff — assistants and helpers — is unlimited on every tier") now holds in the count as well as in the invite path. Concretely: a Premium Coaches Portal with three coaching staff has its bundled tournament-admin side's 3-seat guard **empty, not full**, and can invite an org-side co-organizer.
**Rationale:** The guard existed to cap org-side staff on the free tournament tier and the portal's bundled tournament side; it was never meant to count coaches, and the Facts doc had been claiming coaching staff held "no org-member row" for four weeks after that stopped being true. Found while logging the tournament-delegation ruling below (a delegate runs the tournament through that same coach-role row — it would have been perverse for the row to also block the co-organizer).
**Affects:** `PLAN_PRICING_FACTS.md` §Capacity seats bullet (rewritten); the seat count read, the invite-time guard and the Members page's own arithmetic now share ONE rule (`countsAsSeat` in `lib/roles.ts`, unit-tested); `lib/plan-config.ts` and `lib/plan-features.ts` untouched. Drift check: no other surface states the seat rule (the pricing page says "3 staff seats" for the free tournament tier, which is unchanged in meaning).
**Handoff:**
HANDOFF → `/marketing` — nothing; no customer-facing surface names who counts.
HANDOFF → `/billing` — DONE in the same unit of work (the one-line filter, at all three sites).
**Supersedes:** the "no org-member row" wording of the 2026-08-10 seats ruling's Facts-doc line (the ruling's intent stands; its stated mechanism was wrong).

---

### 2026-09-13 — A Premium Coaches Portal's included tournament is DELEGABLE: one "Run tournaments" switch on the staff sheet, everything on the tournament page or nothing, and hosting lives on the Tournaments page the team already has
**Status:** Decided (owner, 2026-09-13 — three rulings in one afternoon: *"the head coach needs to be able to delegate managing their exhibition weekends to managers and assistants … for those that have it can do everything in that tournament page, so we don't need further tournament staff permissions in there like we have in the tournament standalone accounts. default off for assistants and on for managers"*; on the first mockup, *"use [the existing Tournaments page] as the way for admins and head coaches to create their own … a centralized tournaments section instead of 2 separate navs"*; on the landing screen, *"this looks weird"* → the door opens on the tournament's Dashboard, never the All-tournaments list). **Built on dev the same day; no migration; Owner QA §181 owed.**
**Decision:** Packaging clarified inside the Premium Coaches Portal; nothing is priced, keyed or gated differently.
1. **The standalone Premium Coaches Portal's ONE included tournament slot can be run by the head coach's staff, not only by the head coach.** The instrument is one Sensitive switch on the staff sheet, **Run tournaments** — everything on the tournament page (set-up, registrations, schedule, scores, check-in, communications, rules, the public face, the look) or nothing. **There are no finer tournament-staff permissions in the coach portal, on purpose** — the per-area tournament staff model stays a Tournament / Tournament Plus account concept.
2. **Defaults follow the kind:** a new **Team manager** starts with it ON (the invite email promises it — in a workspace); assistant coach, treasurer and helper start OFF. Existing managers are not widened on ship.
3. **Standalone Premium workspaces only.** On a club-linked team the switch is not offered: a club's tournaments are the club's, and the club admin keeps the Members page for tournament staff. The coach-side hosting section shows there only for a club admin who also coaches.
4. **Hosting has one home in the coach portal — the Tournaments page**, as a "Tournaments you run" section below this season's entries, shown only to people who can act on it. The Overview's "Your team can run local tournaments here too" banner is retired (it showed to everyone and walked the wrong people into a refusal); no second nav; the foot-of-menu "Admin" link is unchanged.
5. **The seat guard is untouched by this.** A staff member handed the switch runs the tournament through their coaching membership; they do not become one of the bundled tournament-admin side's three seats (2026-08-10 ruling).
**Rationale:** The head coach who bought Premium is a volunteer with a job, and "run the exhibition weekend" is the most delegable thing on the team — yet it was the one thing the portal would not let them hand off, while advertising it to the very staff who could not do it (an assistant reached the tournament page, saw the create button, and was refused with a bare "Forbidden"). The right already existed on the admin Members page, in a tournament company's vocabulary, where no head coach would find it. One switch, all-or-nothing, matches how the owner wants the coach portal to feel: a team tool, not a tournament business. Plan and findings: `docs/projects/active/COACH_TOURNAMENT_DELEGATION_PLAN.md`; hub artifact `71142d38`.
**Affects:** packaging (the Premium Coaches Portal inclusions line in `PLAN_PRICING_FACTS.md` now says the included tournament is delegable to staff — added in this unit of work); in-app help (synced the same day); demo sandboxes (the coach sandbox is a CLUB-linked team — `riverdale-ridge` plan `club` — so the switch and the section never appear there; no narration mentioned the retired banner — verified by grep). **No list price, plan name, capacity band, SKU, feature key or gate value moved**; `lib/plan-config.ts` and `lib/plan-features.ts` untouched. Drift check run against both, this log, `PLAN_PRICING_FACTS.md`, `BRAND_STRATEGY.md` and `memory/project_pricing_strategy.md`: **one pre-existing divergence found, NOT caused by this change and NOT fixed here** — `PLAN_PRICING_FACTS.md` §Capacity says coaching staff hold "no org-member row", but since the 2026-08-16 membership model every accepted staff invite writes a capability-less coach-role `organization_members` row, and the admin Members-page seat count (`app/api/admin/members/invite/route.ts`) counts every non-official membership — so in a workspace with three or more coaching staff, the bundled tournament-admin side's 3-seat guard reads FULL before any org-side co-organizer is invited. Flagged for a ruling: exclude coach-role rows from the seat count (the 2026-08-10 intent), or accept it.
**Handoff:**
HANDOFF → `/marketing` — nothing customer-facing changes in price or promise. Optional, only if the coach persona page ever lists Premium's tournament slot: it may now say the head coach can hand the weekend to a manager (never "unlimited tournaments", never a per-area permission model). The retired banner's sentence lives on in the Tournaments page section, unchanged in voice.
HANDOFF → `/billing` — the seat-count divergence above was RULED the same day ("coaching staff don't count") and fixed — see the entry above this one.
HANDOFF → `/plan` — DELIVERED: `COACH_TOURNAMENT_DELEGATION_PLAN.md` (+ PM brief, hub `71142d38`); built; §181 walk owed.
HANDOFF → `/docs` — DONE the same day (staff-access answer, Staff section sub-topic, Team manager definition, Tournaments guide FAQ).
**Supersedes:** nothing. Extends the 2026-08-10 Premium Coaches Portal seats ruling (the included tournament and its 3-seat admin side) and the 2026-09-13 "Manage staff, delegated" build (same staff sheet, same presets) — neither is changed.

---

### 2026-09-12 — The team family LINK and the FOLLOWER tier are REMOVED: the family layer is one tier (guardian, coach-invited), still switched off behind counsel; Schedule visibility survives as a Team-settings setting
**Status:** Decided (owner, 2026-09-12 — *"make dev like prod and remove any family link functionality"*; scope chosen the same day from three offered readings: the link + followers go, Schedule visibility survives, the guardian tier is untouched). **Built and committed `8971ee89` the same day; owner QA §176 ✅ 16/16; migration 290 on dev, prod-pending.**
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:** Packaging narrows; nothing is priced, keyed or gated differently.
1. **The shareable team family link is gone, and with it the FOLLOWER tier** — the team-level "grandparents and relatives follow the team" connection, the coach's approval queue, the follower list and the follower safety ceiling. Nobody can ask to follow a team any more.
2. **The family layer is ONE tier: the GUARDIAN** (child-linked, ≤2 per player), **and it has ONE door: the coach-sent invite** to the address already on the roster row. The parent's ask-through-the-link path (naming their child, coach attaching the roster row at approval) went with the link. A claim from a different address still lands in the coach's queue. The tier stays **switched off pending PIPEDA/CASL counsel sign-off** (2026-08-01 family-chat entry) — this ruling does not touch that switch.
3. **Schedule visibility stands** — Staff only / Families (default) / Public link — and moves from the Roster card to **Team settings → Sharing**, changeable by coaches who manage the schedule ~~(the same grant that shares a game)~~ (**VOID 2026-09-20**). Public link still puts the schedule on the team's public page; ~~sharing a single game is still its own per-game act~~ (**VOID 2026-09-20 — the per-game shared page was removed; see that entry**); the public team page asks families for nothing.
4. **Premium-only holds.** Every surviving family surface (the guardian portal, per-family calendar feed, game-change / final-score alerts, the season recap, Schedule visibility) still rides the Premium Coaches Portal / Club entitlement. **No SKU, price, capacity band, feature key or gate moved** — nothing was ever keyed on the link — so `lib/plan-config.ts` / `lib/plan-features.ts` are untouched and `PLAN_PRICING_FACTS.md` is narrowed in the same unit of work (its 2026-09-12 reconcile line records the check).
**Rationale:** Owner-directed. The commercial facts that made it cheap: on production **no team had ever minted a link and no follower existed** (the only family rows on either database are the coach demo's twelve seeded guardians), so nothing a customer used was taken away; and the follower tier was never a priced or keyed thing, so packaging narrows without a config change. ⚠ **The consequence worth reading twice:** the 2026-08-01 entry positioned the family layer as the parent-visible answer to *"what does Premium get me"* for the January 2027 conversion, and chose the follower tier precisely because it could ship **ahead of** counsel. With it gone and the guardian tier still shut, **the family layer has no live parent-facing piece today** — a family reads a Premium team's schedule only through the public page (Public link) or a shared game page, neither of which is a connection. The renewal argument the family layer was meant to carry now waits entirely on the guardian tier's sign-off; until then, Premium's parent-visible value is the public schedule, shared game pages and, at season's end, the recap. That is a fact to price the counsel work against, not an objection to the ruling.
**Affects:** packaging (Premium Coaches Portal / Club inclusions lose the link, the queue and the follower tier — Facts doc narrowed); positioning (the family-layer renewal argument is dormant until the guardian switch opens; never advertise following); identity scope (one family relationship in the product model, child-linked, coach-initiated); roadmap (the guardian tier's counsel sign-off is now the whole family-layer critical path); marketing copy (the public coach walkthrough / pitch-deck slides #05 and #07 narrated the link and were corrected in the same commit — `/marketing` to re-read for voice).
**Handoff:**
HANDOFF → `/marketing` — **still no family-layer marketing until the guardian tier ships**, and now the standing rule gains a word: never "follow the team", never "share one link". The two pitch-deck / walkthrough slides were corrected for truth in `8971ee89` (roster slide → the public page + shared game pages; score slide no longer promises a final-score message); re-read them for brand voice when next in the deck.
HANDOFF → `/billing` — nothing. No gate changed; the drift check in `PLAN_PRICING_FACTS.md` (2026-09-12) confirms it.
HANDOFF → `/plan` — DELIVERED: `docs/projects/active/COACH_FAMILY_LINK_REMOVAL_PLAN.md` (+ PM brief, hub artifact `46987cce` with the passed walk).
HANDOFF → `/release` — **migration 290 is prod-pending and ORDER-CRITICAL** (apply before or with the promote; the master build's parity gate is red until it is on prod).
**Supersedes:** rulings **2** (two tiers) and **3** (parent-initiated through a team link) of the 2026-08-01 "family layer is PREMIUM-ONLY, two-tiered…" entry (annotated below); rulings 1 (premium-only) and 4 (schedule access as a coach setting) of that entry stand. G4's "richer family features ride Premium" (2026-07-11) stands for the guardian tier. The 2026-08-01 family-chat entry (guardian tier built-but-off behind counsel) is unaffected.

---

### 2026-09-08 — The coach Budget plan retires the word "expected": one qualifier, PLANNED, on the number that is the plan's figure
**Status:** Decided (owner, 2026-09-08 — on mockup round 2 of artifact `e94d05d9-2f07-455d-8cd9-93ea7b1c3f48`: *"I like this, proceed with the build and update strategy"*). Built the same day on `dev`; no migration.
**Decision:** Positioning / house vocabulary only. On the coach Budget plan (List and By period, both exports, the three summary tiles, the set-dues window's arithmetic line, the line form's per-kind consequence sentences, the report notes, the help articles and the demo world's check): (1) group headings are bare nouns — **Costs**, **Funding**; (2) money-in kind rows are bare — **Fundraising**, **Sponsorship**, **Other income**, matching the cost categories, which never carried a prefix; (3) the one qualifier sits on the number that is the plan's figure and is the same on both sides — **Planned costs**, **Planned funding**; (4) the word **"expected" leaves the plan's vocabulary entirely**. Alongside the words, the plan gains the structure that makes them readable: two bands, two subtotals carrying the tiles' exact names, and a closing ladder (Costs less funding → Player installments → Short of covering the plan / Planned buffer), so a coach can confirm the closing figure from the rows above it.
**Rationale:** Owner, on the screenshot: *"with no grouping or subtotals it doesn't read like x + y = plan … users are left to mentally sum up lots of rows."* On the words: *"technically everything here is planned/expected, so throwing that on any item rows does seem redundant."* "Expected" implied a distinction — money in is less certain than money out — that no screen acted on; a tournament fee is as much an estimate as a bottle drive. One word for "in the plan" reads as one set: Planned costs, less planned funding, is what players cover. The recorded reasons for the old shape (dues are the plan's answer, not an input; over/under wording is a Budget vs. Actual problem) all explained why there is no **Revenue** band and none explained why there was no **subtotal** — that was the gap. Sponsorship keeps its own row because Budget vs. Actual reports it apart from fundraising.
**Affects:** house vocabulary and in-product copy only. **No list price, plan name, capacity band, gate, feature key or SKU moved**; `PLAN_PRICING_FACTS.md` untouched (drift check: nothing to reconcile — no pricing surface names this vocabulary). Budget vs. Actual keeps **Revenue / Expenses**; the add-a-line form keeps **Money the team spends / Money coming in**. ⚠ That leaves the money hub with **three pairs of direction words across three rooms** (form · plan · statement) — flagged here as an open question, deliberately not widened into this change.
**Handoff:** `/plan` → `docs/projects/archive/COACH_BUDGET_PLAN_LADDER_PLAN.md` (+ PM brief) — built · `/docs` → five coach help articles + keyword arrays re-worded in the same change · `/design` → `memory/design_decisions.md` 2026-09-08 (bands, subtotals, ladder) · demo narration: the coach sandbox's dock lines and tour steps do not name this vocabulary (grepped 2026-09-08); the seeded lines are coach-named and do not move · **open:** `/strategy` — rule on the three direction vocabularies (form / plan / statement) as one question.
**Supersedes:** nothing logged here; supersedes the section labels "Expected fundraising / Expected sponsorship / Expected other income" and the tile "Expected funding" as the product's words (design-log era 2026-08-13 / 2026-08-15).

### 2026-09-07 — The pricing comparison table is REMOVED: the plan cards are the comparison
**Status:** Decided (owner, 2026-09-07 — *"let's just remove the comparison table"*, ruling the question raised during the §150 walk: *"why doesn't our comparison table have the coaches portal when that is only 1 of the 3 live plans along with tournaments and tournament plus?"*). Built the same day on `dev`.

**Decision:** `/pricing` no longer renders the "Compare all plans" table. It had four columns — Tournament, Tournament Plus, League, Club — so it compared two live plans against two parked ones and omitted the third live product, the Premium Coaches Portal, against the 2026-08-08 ruling that live products lead on every marketing surface. Its rows were organization plumbing (tournament slots, registration, staff seats, house league, accounting, public site), so neither fix was clean: a fifth column would have been a stripe of dashes, and a separate Basic-vs-Premium block would have added a second table to keep true. The owner chose removal. **The plan cards are the comparison** — each card carries its own inclusions and reads its price and promotion from config.

**Consequences:** the four persona pages' "Compare all plans in detail" doors now open the plans grid itself and read "See every plan and price"; League Plus and Club keep their early-interest section; the Premium Coaches Portal keeps its card and its FAQ; the "announcements free, communications workflow paid" framing (2026-06-27) lives on the cards and in the FAQ only. `PRICING_PAGE_COPY.md` §5 is marked retired and kept as the historical inclusion record. **No list price, plan name, capacity band or SKU moved.**

HANDOFF → `/marketing` — done: copy canon §5 marked retired; the four door labels rewritten.
HANDOFF → `/design`    — done: design_decisions.md 2026-09-07 (the table leaves the page; section order updated).
HANDOFF → `/billing`   — nothing: no gate or inclusion changed.


### 2026-09-07 — FOUNDING SEASON 2027: the free season runs through September 30, 2027 for everyone who signs up by December 31, 2026; the two dates separate; no second promotion; the September ask is a 2028 plan choice, annual first; the offer goes front and centre
**Status:** Decided — **sign-up close date superseded 2026-10-26** ("The Founding Season offer closes early"; the window shut at the end of October 25, 2026; everything else here stands). Originally decided (owner, 2026-09-07 — *"I agree with all of your recommendations"* on the six decisions, then *"looks good, go for it"* on the mockup sheet `61a78f09` with the recommended option on each of its three choices). **Committed `2f02a949` on `dev` 2026-09-07** after `/review` (seven findings fixed; migration 279 on prod 2026-09-08 (job 262)). Plan: `docs/projects/active/FOUNDING_SEASON_2027_PLAN.md` (+ PM brief); copy canon: `FOUNDING_SEASON_2027_OFFER_COPY.md`.

**Decision:** Seven parts.
1. **The free period ends September 30, 2027** (was December 31, 2026) for Tournament Plus and the Premium Coaches Portal. Not August 31: the product's own season model says settlement, awards, documents and next year's tryout all happen after the last game, and ball tryouts run August into September — the conversion moment must coincide with "I have next year's team".
2. **The signup window closes December 31, 2026.** For the first time this is a SEPARATE date from the free-period end; before today they were the same instant. Every offer surface and every comp-granting path keys off the signup window; billing-state surfaces key off the free-period end. Runtime: `FOUNDING_SEASON_SIGNUP_CLOSE` / `FOUNDING_SEASON_END` in `lib/plan-config.ts`, both pinned to the end of the named day in Eastern time; customer labels derived from them and pinned by test.
3. **No second promotion after the window.** From January 1, 2027 the pages read as the list price with the free floors (Tournament; Basic Coaches Portal). A second offer would make the first deadline a lie. The post-window state is written now (pricing FAQ "Can I still get the Founding Season offer?"). ⚠ **Consequence: the Stripe production smoke test keeps its December 31, 2026 deadline** — after the window closes a free organization upgrading meets the live checkout.
4. **The end-of-season ask is a plan choice for the 2028 season, annual first, monthly available, made with the card.** A seasonal buyer charged monthly on October 1 has nothing to use until spring and cancels. Activates the June 2026 "annual lock-in" proposal, whose two preconditions (a real cohort, a firm date) now exist. The card ask opens **June 1, 2027** (`FOUNDING_SEASON_CARD_WINDOW_OPEN`), never during the signup window.
5. **Turn-off semantics stand as ruled:** a Tournament Plus organization that does not continue moves to the free Tournament plan with its data; a Premium Coaches Portal is cancel-only (2026-06-25). **The read-only window after cancellation (Proposed 2026-08-06) is ratified in principle for this cohort** — its length is the existing 90-day retention period — and must be built before the coach consequence line may promise it; until then the copy uses the fallback sentence.
6. **The homepage badge rule (2026-08-07) stands**, and the offer still goes front and centre: a site-wide offer bar above the navigation on every marketing page, an offer panel under the hero sub-headline (the promise at headline weight, the one offer sentence, the two prices being waived, the after line), the persona cards unchanged as the doors. The three mockup choices: **bar variant A** (dark, lime type), **panel product lines as text** (the cards are the only doors), **pricing cards show "$0 through September 30, 2027"** with the list price beneath (not "Free" — the free Tournament card beside them says "Free" with no end date, and the permanent and the promotional must stay distinguishable).
7. **Platform-admin desk in winter, automation decided by May 2027.** One list of every comped organization and coach workspace showing free-period end, card on file, last activity and events run; reminder sends targeted at "no card yet"; card saving for coach workspaces; a summer reminder calendar (open June, nudge August, final notice mid-September, turn-off October 1). The 2026-07-20 hand-run-under-fifty rule stands until cohort size says otherwise.

**Rationale:** The January 1 cliff was wrong for the sport calendar — a ball organization signing up in October 2026 for its 2027 season would have hit the paywall before it ran a game, and nobody converts on a product they have not used for a real season. The live cohort is three accounts, so extending them costs nothing and the whole decision is about the next cohort. The verified state of the product decided the build order: nothing turned a comp off by itself, no list showed who had a card, the January runbook was never written, and the billing page was about to ask for a card on October 1, 2026 with copy promising nothing before January — so the date split and the copy sweep ship first, the admin desk in winter.

**Affects:** Promotions (PLAN_PRICING_FACTS.md — both Founding Season bullets rewritten), every offer surface (homepage, `/for-tournament-organizers`, `/for-coaches`, `/pricing` incl. the comparison table and FAQ, `/start`, the coach signup + welcome screens, the org onboarding and billing pages, the four in-portal Premium notes), the transactional welcome/upsell emails, the ten campaign emails (rewritten in the winter pass against the summer calendar — the Club/League spotlights retire), the 2026-07-20 D3 January runbook (superseded — the runbook is now a September 2027 runbook). **No list price, plan name, capacity band or SKU moved.**

**Handoff:**
```
HANDOFF → /plan       — done: FOUNDING_SEASON_2027_PLAN.md + PM brief (Phases 0–3).
HANDOFF → /marketing  — done for the pages (copy canon, approved on the mockup sheet); OWED: the
                        ten campaign emails + welcome-email polish against the summer-2027 calendar.
HANDOFF → /design     — done: design_decisions.md 2026-09-07 entry (bar, panel, price block).
HANDOFF → /billing    — Phase 2: card-save for coach workspaces; the 2028 plan-choice checkout
                        (annual first); Stripe production smoke test by December 31, 2026 (HARD).
HANDOFF → /release    — migration 279 (DATA-ONLY, invisible to check:migrations) must be applied
                        to prod in the same promote as this code; record it in the release history.
HANDOFF → owner       — decide the read-only window's build slot before the coach consequence line
                        may promise it.
```
**Supersedes:** the January 2027 conversion mechanics of the 2026-07-20 entry (D3 — manual January runbook, Oct–Dec card window). **Activates:** the 2026-06-22 "September annual lock-in" proposal. **Relates to:** 2026-08-07 homepage badge rule (stands), 2026-08-06 cancellation ruling + its Proposed read-only window (ratified in principle here), 2026-06-25 cancel-only exit (stands).

---

### 2026-08-28 — The demo tour becomes DOORS, not narration: the deck carries the story in a conversation, the demo carries it for a stranger

**Status:** **Superseded in part by 2026-11-25 — Both public demos are RETIRED**: the demo half ("the demo carries it for a stranger") is gone; the deck's role for accompanied prospects stands. Was: Decided (owner, 2026-08-28) **and executed** — built on dev the same day (`ea8ddd14`, no migration; plan `docs/projects/archive/DEMO_TOUR_TRIM_PLAN.md`). The before/after the owner ruled from: `claude.ai/code/artifact/521b8e63-0014-4c1f-bfc4-9fa28226a59d`.

**Decision:** The guided tour in both demo sandboxes keeps its **entry points** and gives up its **explaining**. Concretely: **1,131 words across 14 steps → 457 across 12.** Three coach steps that carried 65% of all the words are cut to a hook plus one proof point; two tournament steps that restated jumps the moments dock already owned are deleted. **The pitch-deck slides now carry the narrative in accompanied prospect conversations.** Season phases (Registration week, Game day, Tryout day, Off-season, Mid-season, Season's End) are untouched.

**Rationale:**
- **Asked as "remove the guided tour"; measuring it first changed the answer, and the owner took the revised shape.** The tour was not uniformly wordy — **three steps held 730 of the 1,131 words**, all in the coach demo, while the tournament tour averaged 25 words a step. The longest single step was **390 words**, which breaks this repo's own 350-word help standard in a single tooltip. The noise had a location; it was not a property of the tour.
- **⚠ The 2026-08-10 decision is load-bearing here, and deleting the tour would have partly reversed it.** That entry bought a **zero-contact proof path for every live product** — both demos public, no form, no call. A zero-contact path cannot depend on an accompanied narrator. Moving *all* of the guiding to the deck would have quietly re-coupled the self-service funnel to a sales conversation, which is the opposite of what the doors were opened for.
- **The tour was doing two jobs, and only one has a replacement.** *Explaining* now has the deck. *Wayfinding* has nothing: several steps are the only signposted route to what they point at — the tryout decision board sits on a stage a bare `/tryouts` does not reach, and practice plans have **no address at all**. The deck cannot substitute for a route inside the product.
- **Lower ongoing drift risk.** `CLAUDE.md` records demo narration as a recurring source of silent staleness (three pieces found wrong in 2026-08, each having survived a build, a `/simplify` and a `/review`). The copy removed is precisely the kind that goes stale — it quoted figures and named controls. What remains are verb labels, which cannot.

**⚠ The trade-off, stated rather than buried:** an unaccompanied visitor now gets **~60% less explanation than before**. The bet is that the removed words were feature-tour prose nobody read standing up, not the hook — but that is a **hypothesis with no engagement measurement behind it**, and this product has no demo analytics to confirm it. If self-serve conversion from the demo doors ever looks weak, this entry is the first thing to re-examine, and the cheapest reversal is to restore prose to individual steps rather than to rebuild the tour.

**⚠ Deliberately NOT decided:** the **season-phase arrival lines** are a separate text layer and the owner has not ruled on them. They carry the *higher* staleness risk of the two, because unlike the tour's verb labels they make factual claims about what happened. Left open on purpose, not overlooked.

**⚠ Gap this surfaced in this log:** the **Pitch Deck Studio now carries a funnel role** — it is the named replacement for the demo's explaining — **and it has no entry here.** A tool that has become part of how prospects are walked through the product should have its commercial role recorded before more decisions lean on it, as this one does.

**Affects:** GTM / funnel quality (the self-service half of the zero-contact proof path) · the demo sandboxes' maintenance burden · the pitch deck's role in the sales motion. **No price, plan, gate, capacity band, SKU or feature key moves.**

**Handoff:**
```
HANDOFF → /marketing — nothing owed today.
- No live public surface describes or promises the guided tour, so no copy is now false
  (verified: /pricing, /for-coaches, /for-clubs, the homepage hero doors).
- FORWARD BRIEF, only when a deck-facing or sales-facing surface is next rewritten: the deck
  is now the guided narrative for accompanied prospects, and the demo is the self-serve proof.
  Wording is /marketing's.
HANDOFF → /plan — one open question, not yet a build.
- The season-phase arrival lines: same trim, or leave them? Needs an owner ruling first.
HANDOFF → /strategy (self) — log the Pitch Deck Studio's commercial role.
- It is now a named part of the funnel and is unrecorded here.
HANDOFF → /billing — none. No gate, plan or price is touched.
```

**Supersedes:** nothing. **Relates to:** 2026-08-10 (the doors are open — the zero-contact proof path this decision protects) · 2026-08-02 (the demo is ungated at the door; what gets gated is the room, not the visitor) · 2026-08-11 (`/demos` as a shareable address for outbound contact — the accompanied motion the deck now serves).

---

### 2026-08-23 — Roster export is an inclusion of the Premium Coaches Portal (standalone coaches export their own roster)

**Status:** Decided (owner, 2026-08-23, on a finding raised by the PDF Export Quality Rosters pass review). **Already true in the shipped product** — this ratifies behaviour rather than changing it.

**Decision:** A coach on the **standalone Premium Coaches Portal** ($29/mo; Founding Season $0) can export their own team's roster in **Excel, CSV and PDF** — including the two roster PDFs the Rosters pass introduced (the wall copy, and the contacts sheet for coaches with family-contact access). This is an **inclusion of the Premium Coaches Portal**, not a Club-only capability. **Basic (free) Coaches Portal is unchanged** and is untouched by this ruling.

**Rationale:**
- **A coach's own roster is the coach's own data.** The standalone portal is sold as a single team's operating system; a customer who can enter a roster and cannot get it back out again does not have their own records. Withholding it would be the least defensible thing on the plan's feature list.
- **Gating it would have been a takeaway, not a fix.** The capability ships today and standalone coaches have it. The alternative on the table was to enforce a Club-only claim found in an internal catalog — which would have *removed* Excel and CSV export from paying customers to satisfy a line of documentation. Ratifying is the correct direction of travel.
- **Consistent with the standing posture for this plan** — the 2026-08-21 ruling moved PDF *customization* down to the Premium Coaches Portal on the same logic (a standalone team's identity is its own, and the plan that includes the paper should include control of it). Roster export is the same argument one step earlier: the plan that includes the roster should include getting it out.
- **Zero marginal cost, real retention value.** No new SKU, no price change, no capacity implication.

**⚠ The premise was verified in code before logging, and the verification changed the shape of the answer.** The claim that reached me was "roster export has no plan check." That is true of the feature-key layer and misleading on its own: **the gate is architectural.** The coaches-portal roster is reachable only through a rep-team staff membership, which exists only for a Premium Coaches Portal team or a club-owned Club team. Free Basic coaches operate on a separate, org-less surface and cannot reach this page at all. So there was never an open door — there was an internal catalog entry (`minPlan: 'club'` / `moduleGate: 'club_exports'` on the `coaches-roster` export) asserting a **policy that no code implemented, and that the product had never behaved as.** This decision makes the record match the product.

**⚠ Structural cause worth generalising, in the spirit of the 2026-08-20 entry.** The export catalog carries fields that *look* like gates (`minPlan`, `moduleGate`) but are **documentation only — nothing reads them at runtime.** A field shaped like an enforcement mechanism, which enforces nothing, will drift silently and then be discovered by someone who reasonably assumes it is load-bearing. Two consequences to carry forward: **(1)** never infer a plan's inclusions from the export catalog — `lib/plan-features.ts` and the surface's own guard are the truth; **(2)** when a future pass touches these fields, either make them enforced or mark them plainly as descriptive. This is the second time in four days that a *typed* claim about availability was found to have drifted while a *computed* one had not.

**Affects:** packaging inclusions (a capability is confirmed at the standalone premium tier) · the plan-facts inclusions list · the export catalog's descriptive metadata for the coaches' roster · in-app help availability copy (already corrected in the same unit of work as the finding). **No price, plan name, capacity band, SKU, feature key or gate value moves; `lib/plan-config.ts` and `lib/plan-features.ts` are untouched** — no gate is being added or removed.

**Handoff:**
```
HANDOFF → /billing — NO gate change. Do not add a feature key for this.
- The only code action is to correct the DESCRIPTIVE catalog metadata on the `coaches-roster`
  export entry so it stops asserting Club-only, and to keep the explanatory note that these
  fields are documentation rather than enforcement.
HANDOFF → /marketing — nothing owed today.
- No live customer-facing surface currently claims roster export is Club-only (verified across
  /pricing, /for-coaches and the persona pages). OPTIONAL forward brief, only if a coach-facing
  surface is being rewritten anyway: the Premium Coaches Portal may say a coach can take their
  roster with them — wording is /marketing's.
HANDOFF → /plan — none. The build shipped with the Rosters pass (Owner QA Ledger §86).
```

**Supersedes:** nothing. **Relates to:** 2026-08-21 (PDF customization moved to the Premium Coaches Portal — same inclusion-over-gate posture for the same plan) · 2026-08-20 (the typed-vs-computed availability lesson this entry repeats in a new place).

---

### 2026-08-21 — Premium Coaches Portal includes PDF document customization; document branding becomes two layers

**Status:** Decided (owner, 2026-08-21, in the PDF Export Quality planning session; logged 2026-08-22). **Not yet built** — ships with PDF Export Quality Phase 1.

**Decision:**
1. **Document branding is two layers.** Every coach portal — standalone Premium and club-owned alike — gets a team-level "How your documents look" card (team logo, accent colour, footer) governing the paper that portal generates (rosters, dues, lineups, tryout documents, etc.). Club-level PDF settings remain the source for club-admin paper **and are the inherited default**: a team that sets nothing shows its club's look; a team that customizes shows its own. **No club "lock teams to our brand" control in v1** — inheritance makes uniformity the default; build a lock only when a real club asks.
2. **The standalone Premium Coaches Portal ($29/mo; Founding Season $0) gains PDF customization as an inclusion.** Until now customization (logo/colours/footer on exports) was Tournament Plus and up, and a standalone coach could reach no design settings at all despite the plan including PDF export itself. Basic (free) Coaches Portal is unchanged — it has no PDF export, so no customization surface.

**Rationale:** A standalone team's identity *is* its team brand — it has no club above it, and the evidence session established that no organization of any kind has ever successfully printed a logo on a document (the pipeline was never connected). Granting customization to the plan that already includes PDF export costs nothing marginal, strengthens the standalone value story, and composes cleanly with the Club bridge: when a standalone team's org later joins Club, the team keeps its own look while the club's becomes its inherited default. Full context and the rendered evidence: `docs/projects/archive/PDF_EXPORT_QUALITY_PLAN.md` (decisions 7–8) and the session's exhibit gallery linked there.

**Affects:** packaging (a feature inclusion moves down to the standalone premium plan) · the plan-facts inclusions table + plan config (when shipped, same unit) · coaches-portal team settings UI (build) · potentially the coaches persona/pricing copy once live ("your team's logo and colours on every document").

**Handoff:**
```
HANDOFF → /billing (WITH PDF Export Quality Phase 1, same unit of work)
- Extend the PDF-customization feature grant to the standalone premium coach plan alongside the
  team-level settings card; update PLAN_PRICING_FACTS.md inclusions + lib/plan-config.ts in that
  same unit and run the Facts-doc drift checklist before release.
HANDOFF → /marketing (AFTER it ships, not before)
- /for-coaches + pricing surfaces may then say team documents carry the team's own logo/colours;
  brief: "your paperwork looks like your team, out of the box" — wording is /marketing's.
HANDOFF → /plan — none needed; PDF_EXPORT_QUALITY_PLAN.md Phase 1 already carries the build.
```

**Supersedes:** nothing. **Relates to:** 2026-06-29 (tryout suite bundled into Premium — same "inclusion over add-on" posture) and the exports/PDF gating established with the original exports program.

---

### 2026-08-20 — `/for-leagues` STAYS LIVE, but every word implying an imminent launch comes out

**Status:** Decided (owner, 2026-08-20, during the persona-page claim audit).

**The situation.** A code-verified claim audit of all four persona pages found `/for-leagues` asserting that League Plus was *"in final refinement"* and *"opening soon,"* and inviting visitors to *"express interest to be notified when self-serve checkout opens."* League has been **parked since 2026-07-28** — the free floor's flag is off in production, the League Plus early-access cohort was withdrawn, and no target date exists anywhere in config. The page was promising imminence the business had already decided not to pursue.

**Decision:** the page stays published and keeps collecting express interest. What is removed is the **imminence**, not the page. Availability language now reads "built but not currently open for sign-up," and the page derives *what is* live from the runtime plan gate rather than a hardcoded sentence.

**Rationale:**
- **The capabilities are real, and that is the distinction that matters.** Registration with waitlist, a working draft board, schedule generation, live standings, exports and league roles are all built and functioning. This is a product parked **commercially**, not vapourware. A page that says "this exists, it is not currently sold, tell us if you want it" is honest and useful.
- **The interest list is the asset.** It is the clearest available signal for whether and when to unpark League. Taking the page down destroys the one input that would justify reversing 2026-07-28.
- **Unpublishing would have been the more expensive answer to a copy problem.** The defect was four sentences, not the page's existence.

**⚠ The structural cause, and why it is logged here rather than left in a commit.** `/for-clubs` was the ONLY persona page with zero findings in the audit — and it is the only one that reads its availability from the live plan gate instead of hardcoding it. `/for-leagues` was the only page NOT reading the gate, and its availability copy drifted furthest. **That is not a coincidence, and it generalizes: an availability claim that is computed cannot go stale; one that is typed always eventually does.** All four pages now read the gate.

**Affects:** positioning and funnel posture for a parked plan. **No price, plan name, capacity band, SKU, feature key or gate value moves**, and `lib/plan-config.ts` is untouched — League's `gatingStatus: 'early_access'` is unchanged and correct.

**Handoff:**
```
HANDOFF → /strategy (self, next reconcile)
- ⚠ THE DRIFT CHECK HAS A BLIND SPOT. This audit's findings were copy-vs-product, and the
  Facts doc was RIGHT where the copy was wrong — it has said "Officials & scorekeepers are
  exempt" since 2026-06-22, while /for-tournament-organizers sold unlimited officials as a
  Tournament Plus benefit. The reconciliation checklist compares the Facts doc to
  lib/plan-config.ts and to this log; nobody has ever compared PERSONA PAGE CLAIMS to either.
  Add the four persona pages as a fourth surface of the drift check.
HANDOFF → /marketing — DONE in the same unit of work (2026-08-20)
- League availability copy, hero, plan-card tagline and search description de-imminenced.
HANDOFF → none for /billing — no gate is touched; the page now READS the gate it already had.
```

**Supersedes:** nothing. **Relates to:** 2026-07-28 (League parked pending capability evaluation) — this entry governs how the marketing surface behaves *while* that ruling stands, and does not reopen it.

---

### 2026-08-20 — PROPOSED: should a paying customer be able to remove the "Built on FieldLogicHQ" footer credit entirely?

**Status:** **Proposed** — raised by the same claim audit, **not ratified, nothing built or changed.** The copy defect that surfaced it has been corrected independently; this entry exists so the packaging question underneath it is not lost.

**What surfaced it.** `/for-tournament-organizers` listed *"Full branding control — no FieldLogicHQ badge"* as a Tournament Plus benefit. Verified against code: paying **does** remove the free tier's dismissible "Powered by FieldLogicHQ" pill and its acquisition banner — a real, substantial difference — but every paid public tournament page still carries a permanent, non-dismissible **"Built on FieldLogicHQ"** footer credit. The copy now describes that accurately.

**The question this leaves open:** "full branding control" and "a credit the customer cannot remove" are in tension. Three coherent positions, none of them currently chosen:

1. **Keep the credit on all paid tiers** (status quo). It is deliberately quiet, deliberately untracked, and deliberately non-dismissible — the component's own reasoning is that *"a credit you can dismiss was never a credit."* Free acquisition surface on every event page.
2. **Drop the credit at a specific tier** (Club, say). Makes "full branding control" literally true at the top, and turns removal into a reason to move up.
3. **Sell removal as a white-label add-on.** Monetizes the strongest signal a customer sends — that they care enough about their brand to pay for it.

**Recommendation if forced today: option 1, unchanged.** Pre-revenue, the credit on every paid event page is a materially better acquisition asset than the marginal revenue option 3 would raise, and option 2 gives away that asset at exactly the tier whose pages get the most traffic. But the trade is real and worth revisiting **once there is customer data** — specifically, if a prospect ever cites the credit as an objection, that is the input that should reopen this.

**Affects:** packaging (a potential add-on SKU or tier inclusion) and positioning of Tournament Plus. **Nothing moves until ratified.**

**Handoff:**
```
HANDOFF → none until ratified. The copy defect is already fixed; this is the open question only.
```

**Supersedes:** nothing. **Relates to:** 2026-07-11 (tournament branding reframe — `advanced_tournament_branding` keeps theming and loses the installable-app-icon framing); that ruling covers what branding *does*, this one asks what it may *remove*.

---

### 2026-08-19 — The Sunday "week in review" push KEEPS its money content — the "no money in Insights" ruling governs the PAGE, not everything the engine produces

**Status:** Decided (owner, 2026-08-19 — chose option A from the three-open-calls mockup, `claude.ai/code/artifact/2b289cf9-faa8-4a5c-b27e-3a5b84c98982`). **No code change required**; the decision is recorded in the digest module's header comment alongside the single input that would reverse it.

**Scope note, stated honestly:** this is a **product-conduct** decision, not a pricing, packaging or positioning one. It is logged here because it is durable, cross-chat, and settles *what the platform proactively tells a coach about money* — a question that was about to be answered by default in two different directions on two surfaces.

**The situation.** The owner's earlier ruling removed money from the coach **Insights page** entirely — no dues tile, no money findings, no money figures. The findings engine that composes those findings has a **second consumer**: the Sunday "week in review" notification (bell + push), which fires Sunday 23:00 UTC (6pm Toronto) with a Monday catch-up. That surface **still sent money**, deliberately — the build raised it for a decision rather than deleting the rules, because the ruling addressed a page and silently stripping dues warnings from a notification nobody asked to change would have been a different decision taken by accident.

**Decision:** the Sunday digest continues to include money findings. The Insights **page** remains money-free. The two surfaces are governed separately and deliberately.

**Rationale:**
- **A page and a notification are opposite acts.** A page is a screen a coach *chooses to open* — the ruling that cleared money off it was about not making an unasked-for money report the first thing a coach reads. A notification is the product deciding **what is worth interrupting someone for**, and *"the next dues instalment is due Friday and four families haven't paid"* is a strong candidate for that.
- **Removing money would not have shortened the push.** The digest carries **one good-news item plus the top two attention items**, drawn from a fixed ranking (safety → money → attendance → fairness → development → good news). Money competes for a slot; it is not an appended line. So the real choice was never "shorter push vs longer push" — it was **which fact reaches a coach on a Sunday evening**: an unpaid instalment, or a player drifting out of attendance. Framed that way, the money line wins on consequence.
- **The narrow blast radius makes it low-risk.** Only head coaches and money-holding assistants can receive a money line at all; an assistant without money access never did, and a helper receives nothing. Nobody gains money visibility they did not already have.
- **Dues collection is the coaches portal's most-cited value.** The one automatic nudge toward getting a team paid up is a poor thing to delete in pursuit of a tidy rule.

**The reversal point, if this is ever revisited:** it is a **single input** at the digest's per-coach composition step — the dues summary supplied to the engine. The money **rules** stay in the shared findings engine either way; they are pure and tested, and their absence is better expressed by not supplying dues than by deleting the rules. Reversing this does not mean editing the engine.

**Affects:** coach notification content only. **No price, plan, gate, capacity band, SKU or module entitlement moves.** No pricing or marketing copy change.

**Handoff:**
```
HANDOFF → /docs (only if a help guide describes what the Sunday digest contains)
- The guides should not imply the weekly push is money-free just because the Insights page is.
  Verify before writing; no change if no guide makes the claim.
HANDOFF → none for /marketing or /billing — nothing customer-facing outside the product,
  and no gate or price is touched.
```

**Supersedes:** nothing. **Relates to:** the "no money in Insights" page ruling (design decisions log) — this entry marks the boundary of that ruling rather than reopening it.

---

### 2026-08-13 — PROPOSED: a coach's OWN money exports belong to the Premium Coaches Portal, not to Club — `club_exports` keeps meaning the ORG's books

**Status:** **Proposed** — recommended, **awaiting ratification**. Raised by a `/review` finding during the Money-hub export placement build; **explicitly not built, not binding, and nothing has been gated or ungated.** The product's shipped behaviour already matches the recommendation, so accepting it changes documentation and makes an existing intent explicit; *declining* it is the option that changes what customers can do.

**The contradiction found.** The feature key `club_exports` carries the customer-facing upsell line *"Data exports for rep teams and accounting are included with **Club**."* Three verified facts sit against it:
1. **`club_exports` is checked NOWHERE in the product** — zero call sites outside its own definition in `lib/plan-features.ts`. It has never gated anything.
2. A standalone **Premium Coaches Portal (`team`, $29/mo — currently $0 under the Founding Season) therefore gets every Money export**, including the three added 2026-08-13 (budget lines, expenses & payables, fundraisers).
3. `PLAN_FEATURE_GRANTS.team` **already grants `pdf_exports` explicitly**, with a comment stating the paid Coaches Portal is meant to produce files.

The export registry (`lib/export/catalog.ts`) additionally declares `minPlan: 'club'` + `moduleGate: 'club_exports'` on the coach entries. That registry has **no runtime consumers** — its stated purposes are help-doc availability, pricing accuracy audit, and coverage detection — so the divergence is a **documentation/packaging-claim problem, not a live billing hole**.

**Decision proposed:** a team's OWN money data (budget lines, player dues, expenses & payables, fundraisers, budget vs. actual, allocations, payment requests) is an **inclusion of the Premium Coaches Portal**, in every format the plan otherwise allows. `club_exports` continues to mean the **org-side** accounting exports (club ledger, org budget plan, admin budget-vs-actual), which the string describes accurately.

**Rationale:**
- **The portal is SOLD on money.** Budget → dues → expenses is the `/for-coaches` pitch. A paid product that manages a team's money but withholds getting those numbers into a spreadsheet — the single thing a volunteer treasurer does most, reconciling against a bank statement — is incoherent.
- **The intent is already on record** in the `team` grant of `pdf_exports`. A spreadsheet of the same figures is the same category of capability.
- **It passes the Club Shared Book test in the negative.** That 2026-08-04 ruling was logged as notable *because it was the first* coaches-portal feature gated on the ORG's plan, and its value is explicitly cross-team. **A single team's own money is not cross-team**, so the reasoning that justified the Shared Book does not reach here.
- **Gating it now would be a takeaway from live customers, mid-promo.** Every Founding Season coach has this today. Removing a shipped capability during a $0 goodwill window aimed at January 2027 conversion is the wrong bill to send.

**The alternative, stated fairly:** if money exports are seen as a club-treasurer capability that should pull single-team coaches toward Club, the answer inverts. That is defensible — but it is a **feature removal from live customers**, needs an upsell path built, and should be a deliberate 2027 conversion lever rather than a quiet gate. Not recommended now.

**No price, plan name, SKU, capacity band or module entitlement moves either way.**

**Affects:** plan-feature documentation (`lib/plan-features.ts` upsell string scope), the export registry's coach entries, `PLAN_PRICING_FACTS.md` inclusions line. **No pricing copy change** — no customer-facing surface currently states this either way.

**Handoff (on ratification):**
```
HANDOFF → /billing
- Make the inclusion EXPLICIT rather than accidental: grant the Money-export capability to
  `team` the way `pdf_exports` already is, so the behaviour rests on a written intent instead
  of on the absence of a check.
- Re-scope the `club_exports` upsell string to the ORG-side accounting exports it actually
  describes; leave the `club` rank for those surfaces untouched.
HANDOFF → /plan (small; may ride an existing pass)
- Correct the export registry's coach entries so they stop asserting an unenforced Club gate,
  and close the two PRE-EXISTING registry gaps found alongside this: the `coaches-player-dues`
  entry still says "not yet implemented" (it shipped long ago), and there is NO coach-audience
  Budget-vs-Actual entry at all.
HANDOFF → /strategy (self, on ratification)
- Add the inclusions line to PLAN_PRICING_FACTS.md and run the drift checklist.
```

**Supersedes:** nothing. Clarifies the boundary the 2026-08-04 Club Shared Book entry drew, without reopening it.

---

### 2026-08-11 — The chooser's revisit trigger FIRED: `/demos` ships as a single shareable demo address for outbound industry contact — the funnel's own chooser is untouched

**Status:** **Superseded by 2026-11-25 — Both public demos are RETIRED** (the `/demos` page goes with them). Was: Decided (owner, 2026-08-11 — *"I want a page that has that so I can send to people in the industry for them to try all demos… we can put a simple link in the marketing pages footer for now"*). ✅ BUILT on `dev` 2026-08-11, verified rendering, **not committed and not on production**.

**Decision:** A standalone demo chooser exists at **`/demos`** — both "See it live" doors (tournament sandbox `riverdale-minor-ball`, coach sandbox `riverdale-ridge`) on one page, at one short top-level address, reserved so no org slug can shadow it.

This exercises the 2026-08-10 ruling's **own reopening condition** rather than overriding it. That ruling deferred the chooser "revisit only when a campaign needs a single shareable URL" (logged twice — the part-3 resolution and the standing HANDOFF trigger), and the design twin phrased the same carve-out as "a campaign needing a single URL may get a tiny unlisted chooser — deferred until a campaign asks." **A campaign has now asked.** The use is outbound: a link handed to industry contacts who should walk *both* worlds, for whom "which persona are you?" is the wrong question.

**What the 2026-08-10 ruling KEEPS — the reversal is partial and narrow:**

1. **The funnel's chooser is unchanged.** The homepage persona questions remain THE chooser for cold prospects; hero twin doors, persona-page doors, the pricing "see it first" line and the `/for-clubs` both-halves block are all untouched. `/demos` is an *inbound landing pad for an outbound link*, not a funnel surface, and nothing on-site routes a prospect to it in preference to a persona door.
2. **"No nav item" STILL HOLDS.** Reached by a footer link only — never top nav, never mobile bottom nav.
3. **The ungated-door ruling (2026-08-02) is honoured in full**: no form, no email, no interstitial, no lead capture. Two doors and a plain description of what is behind each.
4. **`/demos` is deliberately NOT in the sitemap** (which is an explicit allow-list). It stays unlisted to search — the "unlisted" half of the design carve-out survives in the sense that matters commercially: this is an address we hand out, not a page we compete for.

**Two deliberate departures, both recorded here so they are not read later as drift:**

- **The page itself is NOT gated on `sandboxDoorsVisible()`** — a departure from binding design rule 5 ("every door is gated on the doors flag"). Rationale: the page follows the same contract as the doors it links to — *the door is always live wherever the sandbox is seeded; the flag governs whether the marketing site ADVERTISES it*. Gating the page would kill a link already sent to a named person, which is the one failure this page exists to prevent. **The footer link is what the flag governs**, so with the doors off the build collapses back to exactly the design ruling's "tiny unlisted chooser."
- **The chooser is LISTED (footer), where the design carve-out said "unlisted."** Owner-directed. This is the substantive amendment and `memory/design_decisions.md` must be amended to match — see Handoff.

**Recorded alongside, deliberately, not as a defect:** the same unit of work fixed the marketing header reading a *demo* session as a *login*. Because the doors establish a real session for a shared fictional account, a prospect who had only ever pressed "See it live" came back to the homepage and was offered "Account" and "Open app →" for an account that was never theirs. **A demo session is not an identity on marketing ground, and now ends there** (real customer sessions untouched; the coach demo re-enters through its own door rather than showing a login wall to an anonymous arrival). Logged as *context*, not as a decision — but it is a funnel-presentation fact, and the reason it belongs here is that it was invisible for the eight days the doors were open.

**Rationale:** The 2026-08-10 argument against a chooser was that the persona questions ask about the visitor's own life rather than our catalogue, which is a better chooser *for a stranger*. That argument does not reach an industry recipient who was sent a link precisely because they should see everything — for them the persona fork is friction and an arbitrary guess. The deferral was never a judgement that the artifact was wrong; it was a judgement that no one needed it yet.

**Affects:** demo discoverability, outbound/industry GTM motion, marketing footer inventory, the 2026-08-10 placement ruling (partially resolved), `memory/design_decisions.md` rules 2 and 5.

**Handoff:**
```
HANDOFF → /design (REQUIRED — binding-record drift, currently live in code)
- memory/design_decisions.md 2026-08-10 rule 2 says "NO standalone chooser page and NO nav item…
  a campaign needing a single URL may get a tiny UNLISTED chooser". The chooser now exists and is
  FOOTER-LISTED. Amend rule 2 to record the trigger as fired and the listing as owner-directed;
  leave "no nav item" standing. Add the rule-5 carve-out (page ungated / footer link gated).
- ⚠ SCOPE DEFECT to rule on: the owner asked for "the marketing pages footer", but the footer
  component also renders on the signed-in consumer app (/discover, /scores, /following, /account,
  /family), so "Live Demos" currently shows to paying customers and families. Rule 1 says the door
  pattern is "marketing layout only". RECOMMEND restricting the link to the marketing surface.
HANDOFF → /marketing
- Copy pass on the /demos page (shipped as working copy: "Walk the real product. Nothing to sign
  up for.", the two card descriptions, the can-I-break-it / can-I-see-both pair) and on the footer
  label "Live Demos". Folds into the door-label copy pass already owed from 2026-08-10.
HANDOFF → owner
- One standing revisit trigger from 2026-08-10 REMAINS OPEN: the 2027-01-01 ungated-door re-ask in
  the January conversion runbook. The chooser trigger is now closed by this entry.
```

**Supersedes:** nothing wholesale. **Resolves** the deferred part 3 of the 2026-08-07 proposal and closes the chooser half of the 2026-08-10 standing revisit triggers.

---

### 2026-08-10 — Premium Coaches Portal seats clarified: coaching staff is unlimited, the bundled tournament-admin side keeps the free-tier 3-seat guard; officials exemption extended to the portal; config label aligned to the canonical name

**Status:** Decided (owner, 2026-08-10 — officials flip and label alignment ratified directly; the seat ruling ratified after a clarification pass established exactly who a "seat" is) · **⚠ Point 2 overtaken by scope 2026-10-12** ("The free Tournament plan is the INVITE-ONLY event", point 4): a coach's hosted event follows the free plan, which has no volunteers at the build, so the extended exemption has nothing left to exempt there. Points 1 and 3 stand. · **⚠ Point 1's 3-seat cap superseded 2026-11-20** ("The Premium Coaches Portal has NO board seats"): Premium offers no board roles; coaching staff stay unlimited.

**Decision:** Three rulings out of the 2026-08-10 docs-audit drift check:

1. **The 3-seat cap on the `team` (Premium Coaches Portal) plan STANDS — and is now precisely scoped.** It governs only the workspace's org-side admin members (the admin-console Members door: the coach + up to 2 co-organizer/staff invites for the portal's one included free-grade tournament). **Coaching staff — assistants and helpers — is unlimited on every tier**: they join via team-level invites with no plan gate and no count, and accepting one never creates an org-member row (verified in code — the seat check lives solely on the admin members invite route). The 2026-05-28 "no seat limits on paid tiers" ruling is **clarified, not contradicted**: it governs the paid ORG tiers; the portal is a team product whose bundled tournament tooling deliberately keeps the free tier's abuse-guard shape.
2. **The officials/scorekeeper seat exemption (2026-06-22) extends to the `team` plan.** `officialsFreeSeats` flips false→true so a standalone coach's gate/scorekeeper volunteers stop counting against the 3 seats. Every other tier already exempts them; the portal was the one gap, and the original rationale (don't tax multi-field events for scorekeepers) applies verbatim.
3. **The `team` plan's config label becomes "Premium Coaches Portal"** (was "Coaches Portal", the product-family name) per the 2026-06-22 naming canon, so billing/admin surfaces that render the plan label carry the tier name marketing surfaces already hardcode.

**Rationale:** The audit flagged PLAN_PRICING_FACTS' "paid plans = unlimited seats" against config's `seatLimit: 3` on `team`. Investigation showed both were right about different things — the doc sentence was the bug (it read as a coaching-staff cap, which does not exist). The officials gap and the label mismatch fell out of the same check.

**Affects:** PLAN_PRICING_FACTS.md (seats bullet rewritten + changelog), `lib/plan-config.ts` (two one-line changes), platform-admin surfaces rendering the plan label and the seat-limit error string. **No price, SKU, capacity band, feature key or gate value moves.**

**Handoff:**
```
HANDOFF → /billing — flip `officialsFreeSeats: true` on `team`; relabel `team` to
  "Premium Coaches Portal"; sanity-check the label's render points (platform-admin plan
  chips, the members screen's seat-limit error string). Drift check on completion.
HANDOFF → /marketing — none. No customer copy changes; marketing already uses the
  canonical name.
```

**Supersedes:** nothing — clarifies the scope of 2026-05-28 (seat limits) and closes a gap in 2026-06-22 (officials exemption).

---

### 2026-08-10 — THE DOORS ARE OPEN: both demos are public on production, and the funnel now has a zero-contact proof path for every live product

**Status:** **Superseded by 2026-11-25 — Both public demos are RETIRED.** Was: Decided AND executed (owner-directed across 2026-08-08 → 2026-08-10; doors: *"flip the doors"*; placements: *"looks good, I approve those recommendations"* + the Club-block/reroute follow-ups: *"go ahead"*). Live on production as of the 2026-08-10 release (verified against the live site and databases, not plans).

**Decision:** The three-part go-public decision (Proposed 2026-08-07, below) is executed in full — with the placement set ratified alongside it:

1. **Both demo worlds are seeded on production** (2026-08-08) and **re-anchor on schedule on both databases** — the demos self-maintain; nothing depends on a person remembering to freshen them.
2. **The marketing doors are ON** (2026-08-10, a production-scoped setting — one deliberate action, exactly as the 2026-08-02 ruling prescribed). This is the entry that ruling's handoff recorded as owed "when the production door opens."
3. **Placements (design ruling 2026-08-10, binding in `memory/design_decisions.md`):** the demo is *proof one step after every claim, never competing with the ask*. Per product: homepage hero twin door → persona page (hero + bottom) → a text-weight "see it first" line under the two paid pricing cards. **No standalone chooser and no nav item** — the hero's side-by-side doored cards are the browse experience. The both-curious visitor is served on `/for-clubs` ("Both halves are live today", two doors — coming-soon becomes proof-by-parts) and, in a follow-up build, by an in-demo "walk the other half" cross-door.
4. **Route-to-proof:** every Club touchpoint now navigates to the Club page (where the two doors and the interest form both live) instead of opening the interest form directly. League Plus touchpoints deliberately stay form-first — no demo exists there, and a door pattern must never promise one.

**Resolution of the 2026-08-07 proposal's three parts:** part 1 (the coach front door) executed and extended; part 2 (per-demo addresses — `/see-it-live/tournament`) **not executed**, the bare address still means the tournament demo; part 3 (bare-address chooser) **deferred by ruling** — revisit only when a campaign needs a single shareable URL.

> **⚠ Amended 2026-08-11 — the chooser trigger FIRED.** Part 3 is no longer deferred: the chooser
> shipped as **`/demos`** (a top-level shareable address, not the bare `/see-it-live`, which still
> means the tournament demo). See **2026-08-11 — The chooser's revisit trigger FIRED** at the top of
> this log for what carried over and what changed. The "no nav item" half of rule 3 below **stands**;
> the "no standalone chooser" half is now scoped to the funnel, not to outbound links. The OTHER
> standing trigger in the Handoff below (the 2027-01-01 ungated-door re-ask) remains open.

**Rationale:** The funnel changed shape: a stranger can now find, walk, and sign up for either live product with zero contact and zero forms — the ungated-door posture (2026-08-02) applied to the whole shop window. The demos went public only after both were verified self-maintaining and health-checked on production; the two demo-integrity defects found during the launch window (a Saturday false alarm in the checker, a Sunday roll-forward in the re-anchor) were fixed and shipped in the same release, so the surfaces being advertised are the surfaces being maintained.

**Affects:** GTM funnel (zero-contact proof path), marketing entry points on all five surfaces, demo discoverability, express-interest routing for Club.

**Handoff:**
```
HANDOFF → /marketing — door-label + demo-adjacent copy pass (owed since the door-open step was
  defined; labels shipped as working copy: "See it live — no sign-up", "See a live tournament
  first", "See a coach's season first", the Club block's "Both halves are live today").
HANDOFF → owner — two standing revisit triggers: the bare-address chooser (when a campaign needs
  one URL) — ✅ FIRED 2026-08-11, closed by the `/demos` entry at the top of this log — and the
  2027-01-01 ungated-door re-ask in the January conversion runbook, still OPEN.
HANDOFF → /plan — the in-demo cross-door follow-up build, when scheduled.
```

**Supersedes:** the 2026-08-07 PROPOSED doors entry below (parts 1+gating executed, part 2 dropped for now, part 3 deferred by the no-chooser ruling).

---

### 2026-08-07 — The homepage states AVAILABILITY, not the promo calendar: the Founding Season is deliberately NOT announced on the persona cards, and the Coaches Portal card stops saying "coming soon"

**Status:** Decided (owner delegated the call to `/strategy` on 2026-08-07 — *"go ahead with strategy and marketing"* — after being shown three options; the homepage correction itself was directed explicitly: *"we need to fix that"*). Not yet built.

**Decision:** Four rulings about what the homepage's persona cards may claim.

1. **The Coaches Portal card goes LIVE.** It has read "Coming soon · express interest", greyed out, since before the product launched — **and the product launched on production on 2026-07-24**. Verified against the live database, not notes: `plan_gating.team = live`, flipped by the owner at 01:13 UTC with the Phase 3 launch note; live `/for-coaches` renders "Free until Jan 1, 2027" ×5 and "Start free" ×8, `/start` offers "Coach a team · Free", `/pricing` shows the promo. The homepage is the **only** surface that hardcodes launch state instead of reading the gate, which is why it froze while every other surface flipped together. **It must read the gate like the others** — a hand-written "true" would re-arm the identical trap.

2. **Persona-card badges state availability and the absence of a payment barrier — never the promo calendar.** Both live cards carry the *same shape* of claim (the "free to start, no credit card" class; exact words are `/marketing`'s). Prices, the $29/$39 anchors, and the Founding Season end date live **one click later** on the persona pages and `/pricing`, where a promotion can actually be explained.

3. **League Plus and Club keep saying "coming soon"** — verified correct against the live gates (`league`, `club`, `club_large` all `early_access`). Only two of the four personas have something to sell, and the grid should say exactly that.

4. **The Founding Season is NOT announced on the homepage for either product.** This was the live question. Announcing it for the Coaches Portal alone while Tournament Plus carries the identical $0-until-2027-01-01 offer would advertise one and hide the other, side by side; announcing it for both turns a persona chooser into a pricing page.

**Rationale:** Three findings forced this, and each one kills a tempting alternative.

- **A "then $X" badge on the Tournament card would be FALSE.** The free Tournament plan is `monthlyPrice: 0, trialDays: 0` — permanently free, no expiry, and "Free plan — no time limit" is already a trust point on its own persona page. There is no free *period* to end. So the two products' free offers are structurally different (a permanent free floor vs a comped paid tier), and forcing identical price wording onto both would require lying about one.
- **A "$29 from January" badge on the Coaches card OVERSTATES the cost of coaching with us**, because a **free Basic Coaches Portal exists and never expires**. The homepage would be quoting the price of the tier it happens to link to, while the cheaper permanent option goes unmentioned — and the person most likely to bounce off a price on a homepage is the volunteer coach this whole promotion exists to recruit.
- **It trades against the promotion's own stated goal.** Founding Season was ratified (2026-07-20) on the reasoning that *free-in-2026 justifies the beta feel and the goal is feedback volume, not revenue*. A price anchor on the top-of-funnel acquisition surface buys expectation-setting — which `/for-coaches` and `/pricing` already deliver to anyone who gets that far — at the cost of the one metric the promotion is optimising for.

**Recorded alongside, deliberately, not as a defect:** the homepage routes coaches to the **comped Premium** door (`/for-coaches` → the Premium enrolment path) while the **free Basic** door sits on `/start`. That is the right call *during Founding Season* — Premium costs the customer nothing today and produces far better feedback than the Basic floor — but it stops being free-of-consequence on **2027-01-01**, when every coach who came through that door meets a $29 decision and the free alternative they were never shown. **⚠ This belongs in the January conversion runbook** (Phase 4 of `FOUNDING_SEASON_COACHES_FREE_PLAN.md`, still unwritten), not in a badge.

**Affects:** homepage persona cards (copy + the live/greyed treatment), positioning consistency across homepage ↔ persona pages ↔ pricing, the January 2027 conversion runbook.

**Handoff:**
```
HANDOFF → /marketing  (this session)
- Homepage Coaches Portal card: replace "Coming soon · express interest" with an availability +
  no-payment-barrier claim in the SAME shape as the Tournament card. Must NOT carry a price or the
  Founding Season end date. Card body may be tightened but keep "whether or not your organization
  is on FieldLogicHQ" — it is the standalone product's whole differentiator.
- Homepage Tournament card: unchanged in meaning; confirm its badge and the coaches badge read as
  a matched pair rather than two unrelated statements.
- /for-tournament-organizers hero button: drop "— No Credit Card" so both persona pages carry the
  same primary action wording (owner-directed 2026-08-07). The objection is already answered twice
  more on that screen — the line above the button and the trust list below it — so nothing is lost.
- /start chooser: "I was invited" is demoted from a card to a below-the-fold aside (owner-directed).
  Write that line: it must answer the ONE question an invitee actually has — which email address to
  use — because the invitation is surfaced by matching the address it was sent to.
HANDOFF → owner / January runbook
- The comped-Premium routing above: decide before 2027-01-01 whether the homepage should offer the
  free Basic floor as an alternative when the promo ends, or whether the runbook handles it.
HANDOFF → /plan
- Fold the homepage correction into the demo-doors build (see the Proposed entry below) or ship it
  standalone — it is a live self-contradiction on the highest-traffic page and does not depend on
  the demo decision.
```

---

### 2026-08-07 — PROPOSED: matching "See it live" doors for both demos, and addresses that say which demo they open

**Status:** **Superseded by "2026-08-10 — THE DOORS ARE OPEN"** (part 1 executed and extended; part 2 — per-demo addresses — not executed, the bare address still means the tournament demo; part 3 — the bare-address chooser — deferred by the no-standalone-chooser ruling, revisit when a campaign needs one URL).

**Proposal:** Three changes to how a prospect reaches the two no-login demos.

1. **The coach sandbox gets a front door.** It currently has **none** — nothing on the marketing site links to it, so five seeded teams, a five-step guided tour and a bespoke warm treatment are reachable only by someone who already knows the URL. Both live persona cards and both persona pages would carry the same "See it live — no sign-up" door.
2. **Addresses name their demo:** `/see-it-live/tournament` and `/see-it-live/coaches` (plural, matching the product's own name). Today the bare `/see-it-live` silently means *tournament*, which a reader cannot tell — and these links get forwarded and read aloud, where the address is the only context that survives.
3. **The bare `/see-it-live` becomes a two-option chooser** for context-free arrivals, and every existing shared link keeps working.

**Where the choice is made, and why not at the door:** the homepage's four persona questions ("Running a tournament?", "Coaching a single team?") already *are* the chooser, and they are a better one than any demo picker, because they ask about the visitor's own life rather than about our catalogue — a stranger can answer them without knowing what we sell. Every button therefore routes straight into the matching demo with nothing in between.

**⚠ Tension with the 2026-08-02 ungated ruling, and why this is argued compatible:** that ruling says *"no email, no form, **no interstitial**, no lead capture of any kind"*. The chooser is reached **only** by an arrival with no persona context — a forwarded link, a printed card, a URL read from a stage — because every on-site button points at a specific demo. Nobody the ruling protects ever sees it, it extracts nothing, and the alternative for that visitor is an arbitrary guess about which product they wanted. **If `/strategy` or the owner reads this as violating the ruling, the fallback is to leave the bare address pointing at the tournament demo** and keep changes 1 and 2 — the coach door is the part that matters.

**The gating question this depends on, still unmade:** marketing demo doors are hidden in production builds unless explicitly enabled, so **no demo is publicly advertised today**. The 2026-08-02 ruling's own handoff records that an entry is owed here **"when the production door opens"** — that entry has not been written because the door has not opened. Ratifying this proposal means deciding to open it.

**Affects:** marketing entry points, demo discoverability, the ungated-door posture.

**Handoff:** none until ratified. On ratification: `/marketing` (door labels + the chooser's two options, which must name *what is behind each door* rather than naming our products), `/plan` (build), and a follow-up entry here recording that the production door opened.

---

### 2026-08-06 — A cancelled subscription STOPS WORKING, immediately: the product enforces the end of the relationship, and the dunning window is the only grace there is
**Status:** Decided (owner, 2026-08-06 — chose option A from four presented). ✅ BUILT on `dev`, uncommitted; owner QA owed (`OWNER_QA_LEDGER.md` §1.19).

**Decision:** When an organization's subscription is cancelled, **access stops at once, across the whole product** — coaches portal, tournament operations, scorekeeper and check-in apps, the family portal, and public pages. **Data is retained untouched** (the existing 90-day retention window is unchanged), so resubscribing restores everything intact. Three boundaries decided with it:

1. **Past-due keeps working — deliberately.** A failed payment marks the account past-due and notifies the customer; only Stripe *giving up* after its full retry window produces a cancellation. The dunning window therefore **is** the grace period, and it is the only one. (Pinned by test so it cannot be "tidied" into suspending.)
2. **Free (Basic) coach portals are unaffected.** Those teams belong to a person, not to a paying organization — there is no subscription to cancel, and the person keeps their own work.
3. **The operator escape hatch stays.** A platform-admin "subscription status → active" override reinstates an org without touching Stripe.

**Rationale:** This did not change what we charge — it made the product do what we already told operators it did. An audit of all 51 platform-admin routes found that cancelling wrote a status, displayed a confirm dialog itemising what would "shut down", and then shut almost none of it down: the Coaches Portal stayed fully open **forever**, the scorekeeper app kept accepting scores, the family portal kept serving. The org kept its plan, so every paid feature stayed available with **no expiry and no job to clean it up**. Commercially this is the most expensive part of the Club plan continuing free of charge after payment stops, indefinitely.

Option A was chosen over the three alternatives because it is the only one that makes the existing confirm dialog *honest* — it is what the operator already believes they are buying — and because the safety objection to it turned out not to apply: the usual argument for a grace period (option C) is protecting a customer whose card merely expired, and that customer is never cancelled, only past-due. Option B (demote to free) was rejected for silently *giving* a cancelled Club a free product while destroying the record of what they were paying for. Option D (read-only window) was rejected **for now, not on the merits** — see the Proposed entry directly below.

**Affects:** Product enforcement of the cancelled state, and the credibility of the cancellation dialog. **No price, plan name, capacity band, SKU or feature gate changed** — `PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` are correctly untouched, and were reconciled (not restated) to confirm nothing in them describes cancellation behaviour. Retention/purge behaviour is unchanged. Downstream customer-visible effect: a cancelled org's coaches and volunteers now meet a plain "subscription has ended — nothing has been deleted" screen instead of a working product.

**Handoff:**
HANDOFF → `/plan` — **done**: `docs/projects/active/PLATFORM_ADMIN_ACTION_ENFORCEMENT_PLAN.md` + audit findings + PM brief.
HANDOFF → `/billing` — **done at build, and deliberately narrow:** no gate, key, price or plan-config edit. Enforcement is one access rail keyed on `subscription_status = 'canceled'`, defaulting closed, with a build-failing allow-list for the handful of surfaces that must survive (the resubscribe path above all). ⚠ **One open operational item `/billing` should confirm before this is treated as safely reversible:** `ENTITLEMENT_GRANTS_ENABLED` must be `true` in the Amplify environment or the platform-admin override in boundary (3) is inert in production — it would report success and change nothing. Unverifiable from the repo.
HANDOFF → `/marketing` — **nothing required, and one prohibition.** No pricing or plan surface changes. Do **not** market this as a feature. If cancellation is ever described on a customer-facing surface, the only two things that may be promised are that access ends immediately and that **data is kept and returns intact on resubscribe** — never a grace period, never continued read access (that is option D, unratified).
HANDOFF → `/docs` — at commit: any help content describing what happens when an org cancels must match this (access ends now; data retained; resubscribe restores). Do not document a grace period.

**Supersedes:** nothing — first entry to state what cancellation *does to access*. **Relates to:** the 90-day billing-retention behaviour (unchanged by this, and now the sole mechanism protecting the customer's data).

---

### 2026-08-06 — PROPOSED: a cancelled club should eventually be able to READ its own history, not just be locked out
**Status:** **Proposed** — recommended, **awaiting ratification**. Explicitly *not* built and *not* binding. Raised as option D in the 2026-08-06 cancellation ruling above, where the owner chose immediate hard-block for now.

**Proposal:** Replace the hard lock with a **read-only retention window** for the life of the existing 90-day retention period: a cancelled organization can still *open* its own past seasons, rosters, schedules and records, but can change nothing, message nobody, and take no money. At the end of the window it closes fully, as today.

**Rationale (why it is worth keeping on the record):** a locked door is a worse goodbye than the product can afford at this stage. Three arguments: (1) **it matches behaviour the product already has** — a finished season is read-only-by-design in the coaches portal, so "your club, frozen" is an established idea rather than a new one; (2) **it is a reactivation surface** — a club that can still see last season's roster in February is one click from resubscribing, whereas a club facing a wall has already mentally left; (3) **it lowers the stakes of cancelling**, which matters for a pre-revenue product where a cautious buyer's real question is "how hard is it to get out, and do I lose everything?"

**The trade-off, stated honestly:** "read-only coaching" is a real surface to design and verify, not a switch — every write path in the portal would need a proven read-only mode, and getting it wrong means a cancelled org retaining a write it shouldn't. That cost is exactly why it was not chosen today. It should be revisited when there is either (a) churn data showing cancelled clubs coming back, or (b) a sales objection about lock-in that we can attribute.

**Affects:** if ratified, it would **supersede** the access half of the 2026-08-06 cancellation ruling (data retention is unchanged either way) and would need a `/plan` build plus a `/marketing` line, since "you keep read access for 90 days" becomes a promise worth making.

**Handoff:** none until ratified. Do not build, gate, or write copy from this entry.

---

### 2026-08-04 — The Club Shared Book is a CLUB-PLAN EXCLUSIVE: the first coaches-portal feature gated by the ORG's plan rather than the team's portal tier
**Status:** Decided (owner, 2026-08-04 — "let's go with your recommendations", all five §8 rulings in `docs/projects/archive/COACH_CLUB_SHARED_BOOK_PLAN.md` ratified as recommended). Feature itself is **mockup-gated, not yet built** — this entry binds the packaging, not a ship date.

**Decision:** When the Club Shared Book ships (teams inside one org opt in to share their opponent scouting books — labelled, read-only, revocable), it is available **only to organizations on the Club plan**. Non-Club orgs and standalone Premium-portal teams see **nothing anywhere** — no switches, no locked teaser (absent, not upsold in-app; the selling happens on marketing surfaces, not as a dangling lock in a coach's settings). The other four ratified rulings shape the product, not the packaging: admin-enables + head-coach-opts-in, see-only-while-sharing reciprocity, book line + observations + per-team records travel, and no cross-team blended stats.

**Rationale:** This is the clearest "you run a CLUB" feature the coaches portal has — its value literally scales with the number of teams an org runs, which is the Club plan's defining trait. It strengthens the tier's identity ("your club's collective scouting memory") with a benefit that **compounds each season the club stays**, i.e. it is retention and upgrade leverage, not a checkbox. Precedent boundary, stated deliberately: the scouting book itself (P1–P3) rides the per-team Premium portal entitlement with **no new billing gate** (Insights-hub precedent) — the *club layer on top* is the first coach feature keyed to the **org's** plan, and that is the right seam: individual teams buy the book; the club buys the sharing.

**Affects:** Plan packaging/inclusions (Club gains a named exclusive; **no price, band, or SKU change**). `PLAN_PRICING_FACTS.md` + `lib/plan-config.ts`/`lib/plan-features.ts` gain the feature key **at build time, in the build's same unit of work** — deliberately NOT edited today, so the Facts doc never advertises a gate that doesn't exist yet; the build prompt carries this obligation. Marketing positioning for the Club tier gains its coaches-portal headline when the feature ships.

**Handoff:**
HANDOFF → `/plan` — **done** (plan + PM brief exist; mockups published for sign-off, artifact `def742fe-…` stage 8). **P1 BUILT on dev 2026-08-05**, owner QA = ledger §1.16.
HANDOFF → `/billing` — **done 2026-08-05, at build:** feature key `club_shared_book` → `club` in `lib/plan-features.ts` (both Club bands via the rank ladder; **deliberately not granted to `team`**), org-level enable (`organizations.club_book_sharing_enabled`) + per-team opt-in (`rep_teams.share_club_book`), both re-checked server-side on every read and write. `PLAN_PRICING_FACTS.md` inclusions + reconcile line updated and the drift check run in the same change; **`lib/plan-config.ts` needed no edit** (it holds no per-feature list), and no price, name, band or SKU moved.
HANDOFF → `/marketing` — at ship (not before): Club plan card/persona gains the collective-book story; convey "your club's scouting memory compounds with every team and every season" without promising cross-club or automatic sharing.
HANDOFF → `/docs` — at ship: the scouting guide's club section states the opt-in deal (what travels, reciprocity, revocation) in the coach's language.

**Supersedes:** nothing — extends the scouting-book packaging posture (no-gate, per-team) with the org-level exception it always anticipated (scouting plan §9 Q5).

---

### 2026-08-04 — Playing time is MEASUREMENT, never a fairness verdict: the app describes where minutes go and stops implying every team owes everyone equal ones
**Status:** Decided (owner, 2026-08-04, in the Game-Day Mode P1 session — reword set approved as proposed).

**Decision:** All customer-facing copy about **playing time** describes and measures; it never judges or implies the platform expects "fair" (equal) distribution across the roster. Rep teams deliberately lean on stronger players — a coach reviewing playing time wants **context** ("of our top 3 pitchers, who has pitched the most this week?"), not an audit against a fairness standard the team never promised. Approved reword set (exact words, owner-ratified):

| Surface | Today | Becomes |
|---|---|---|
| Insights doorway + report title | "Is playing time fair?" | **"Where is playing time going?"** |
| Overview tile verdicts | "Fairly even" / "Uneven" | **"Evenly spread" / "Leans on a few"** |
| Family-facing player recap | "the team's fair-play band" | **"the team's typical range"** |
| Lineup auto-fill copy | "a fresh fair arrangement" | **"a fresh arrangement with even bench rotation"** |

**Boundaries, decided with it:** (1) **Tryout fairness vocabulary is KEPT** — blind evaluation and the fairness receipt are an *evaluation-integrity* promise (everyone scored on one scorecard before names were revealed), a different concept coaches actively want to show parents. (2) **Features are unchanged** — bench-sit warnings, pitching caps, the even-rotation lineup option and the A-squad skew modes all stay; only the moral framing goes. (3) **Old release notes stay as written** — they are a historical record. (4) The family recap line is the highest-stakes instance: telling parents their child sat "in the fair-play band" sets an expectation a rep team never made, and invites the complaint at exactly the audience most likely to file it.

**Rationale:** The platform's paying rep segment runs deliberately unequal minutes. Copy that frames the metric as "fairness" makes the product take a side against its own customer's coaching model, and (worse) arms parents with the platform's own vocabulary in playing-time disputes. Descriptive language keeps the same data useful to both coaching styles: a balance-minded coach still sees "Leans on a few" and acts; a skew-by-design coach sees the same words as confirmation, not accusation.

**Affects:** In-app copy across the coaches portal (Insights doorway + playing-time report, Overview tile, family player recap, lineup auto-fill, related help-guide entries) — a copy sweep, no price/plan/gate/schema change. Game-Day Mode P1 (in flight) builds with the new vocabulary from day one. Future idea recorded separately in the ideas backlog: contextual playing-time queries ("who has pitched the most this week among X?") — a feature, not part of this ruling.

**Handoff:**
HANDOFF → build (new chat) — execute the app-wide copy sweep as its own unit of work: `docs/projects/archive/PLAYING_TIME_VOCAB_SWEEP_PLAN.md`. Tryout-fairness copy explicitly out of scope.
HANDOFF → `/docs` — help-guide entries that quote "Is playing time fair?" (Insights, lineups, recap guides) update **in the same sweep**, not before.
HANDOFF → `/marketing` — check brand/marketing surfaces (persona pages, feature copy) for "fair playing time" framing; align anything found to descriptive vocabulary. No pricing surface is implicated.
HANDOFF → `/billing` — **nothing.** No gate, key or plan config. Recorded so nobody goes hunting.

**Supersedes:** nothing. **Relates to:** the Game-Day Mode P1 build (first surface to ship the new vocabulary); the Tryout Insights / tryout-report work (whose fairness-receipt vocabulary this ruling deliberately protects).

---

### 2026-08-03 — What "names are baseline" MEANT for the sections that switch was gating: the duties a person already holds decide, and no new grant is created. Plus an honest correction to the "nobody's access narrows" claim
**Status:** Decided (owner, 2026-08-03 — ruled from mockups drawn side by side, https://claude.ai/code/artifact/1f7c75ac-b7bc-42c7-b4bf-69fe71a70a5a; all three questions answered as recommended). **AMENDS the A1 player-names entry below, which was silent on the question this settles.** ✅ BUILT on `dev` 2026-08-03, uncommitted — owner QA owed (`OWNER_QA_LEDGER.md` §1.9c).

**The gap this closes.** A1 retired the `roster` grant. The re-audit A1's *own handoff demanded* found that grant had been doing **two jobs**:

- **(a) "May a player's name be rendered here?"** — A1 makes this unconditionally yes. Settled.
- **(b) "Does this SECTION exist for this person?"** — the roster page, attendance, the development board, Insights, the Overview tiles and the depth chart all read `roster` as a **stand-in** for this second question. **A1 said nothing about it.**

⚠ Retiring the grant with nothing behind (b) would have opened every one of those surfaces to a **Helper** — a *widening*, which A1's own text says it is not. So (b) needed an answer, and the answer had to avoid inventing the very kind of switch A1 was deleting.

**Decision:**

1. **OPTION A — section visibility follows the DUTIES a person already holds** (attendance, lineups, internal notes, team money, documents, tryouts, or being head coach). **No new grant, no new vocabulary**: the model gets strictly smaller, exactly as A1 promised. It is **self-correcting** — grant a helper attendance and the roster page opens by itself, with no second switch for anyone to remember and no list to keep in step. **Option B** (retire the switch and let every section simply open) was drawn beside it and **declined**: it hands a parent volunteer the roster, the development board and the season's numbers.
2. **It delivers the complaint that prompted A1 in the first place.** *"There shouldn't be an assistant coach that can see players' dues with no players' names."* Under Option A, holding **money** *is* record access — so the dues page names people instead of showing "Player #12" and costing a phone call. Before, that combination was a dead grant.
3. **The staff card keeps a standing line** where the control used to be, telling a head coach what is true now and pointing at **Contacts & birthdates** as the switch that does the real protecting. Rationale: anyone who set the old switch will come looking for it, and a grid that simply lost a control explains nothing.
4. **Change notice = release notes + help guides only.** Actively notifying affected head coaches was **offered and declined** — it advertises a control that never worked. ⚠ `/release` owes **one line at promote time** (assistants who had the roster hidden gain those sections); wording in the plan's §7.5.

**⚠ CORRECTION TO A CLAIM THIS LOG SHOULD NOT CARRY UNCHALLENGED.** A1's briefing and plan both asserted **"nobody's access narrows."** That is *very slightly* too strong, and `/review` found the exception: an assistant holding `roster: 'view'` as their **only** record-ish grant — attendance, lineups **and** documents all explicitly switched off — loses the roster page, the development board and Insights. **Blast radius verified as ZERO: `rep_team_coaches` holds 0 assistant-coach rows on BOTH dev and prod (queried 2026-08-03), and A1 is not on prod.** Recorded rather than fixed: the durable consequence is that the model **can no longer express "sees the team list, holds no duties"** — that bundle is now indistinguishable from a Helper, which is precisely what Option A means. Fixing it would require resurrecting the retired grant or inventing a new one, both of which the ruling forbids. ⚠ **Item 4 was ruled partly on the premise that nothing narrows; the owner should know the premise is 99%-true rather than 100%-true, and it did not change the ruling because nobody is affected.**

**Rationale:** The alternative to a *union of existing duties* was a bespoke per-surface gate, which is exactly the fragmentation A1 deleted (four surfaces honoured the old switch and four ignored it, because each asked its own question). One predicate with many call sites is the shape the codebase already praises; it also means the nav, the route and the Overview tile for a given section cannot drift apart, because they now literally ask the same function. The trade-off, stated plainly: the union is **wider than some individual doors strictly need** — someone granted only *money* or only *documents* also reaches the roster page and the season review. That follows directly from Option A and is accepted; narrowing any single door later is an owner decision, not a quiet tightening.

**Affects:** **No price, plan name, capacity band, SKU, feature key or gate change.** Drift check run 2026-08-03 against `PLAN_PRICING_FACTS.md`, `lib/plan-config.ts` and `lib/plan-features.ts`: **no divergence and no edit required** — every surface here rides the existing **Premium Coaches Portal / `team`** entitlement, and the single `roster` string in `lib/plan-features.ts` is prose in a comment, not a feature key. The Facts doc needs no change beyond the reconcile line already added for the A1 sibling entry. Product model: the capability model loses one grant and one special case and **gains nothing**; "which sections exist" becomes a derived answer rather than a stored one.

**⚠ ONE BUILD-TIME DECISION, NOT AN OWNER RULING — flagged for the guardian switch-on.** The *"also connected to this team as a family member"* label (from the season-review/double-record entry above) counts **verified GUARDIAN links as well as followers.** Reason: a guardian keeps the same schedule/results access a follower does, so removing that person from Staff leaves them connected just the same — counting only followers would have re-created the false sentence that entry exists to delete, arriving through a different door. **Dormant while `GUARDIAN_TIER_ENABLED` is off** (the tier refuses every write), and deliberately decided in advance so the switch-on inherits it rather than discovering it. ⚠ This is the *only* piece of that work with **no automated test** — it needs real database rows — so it rests on owner QA.

**Handoff:**
HANDOFF → `/plan` — **nothing new.** A1 is BUILT on `dev`, uncommitted; remaining work is owner QA (`OWNER_QA_LEDGER.md` §1.9c), which needs a **second signed-in helper account**. Plan + build record: `docs/projects/archive/COACH_ROSTER_BASELINE_A1_PLAN.md`.
HANDOFF → `/docs` — **already done** (2026-08-03). The assistant-coaches guide now states that names are baseline, carries a "where did the Roster switch go?" FAQ, and names Contacts & birthdates as the real boundary.
HANDOFF → `/billing` — **nothing.** No gate, key or plan config. Recorded as "nothing" so a later reader does not go hunting.
HANDOFF → `/marketing` — **nothing.** No customer-facing surface sells roster visibility.
HANDOFF → `/release` — ⚠ **one line owed at promotion**, per item 4.
HANDOFF → owner — the guardian switch-on inherits the guardian-counts decision above, and should re-check the removal copy against **three** record types rather than two.

**Amends:** the **2026-08-03 A1 player-names entry** (below) by answering the question it left open. **Relates to:** the **2026-08-03 season-review / double-record entry** above (built in the same sitting; its family label is what the guardian note governs); the **2026-06-25** locked assistant-capability decision, already amended by A1.

---

### 2026-08-03 — A SEASON REVIEW is a coach's, not a helper's: the archive's door set becomes per-PERSON as well as per-season. And one adult's staff and family records stay SEPARATE — the fix for the seam is one honest sentence, not a merge
**Status:** Decided (owner, 2026-08-03 — all three recommendations in `COACH_SEASON_REVIEW_AND_DOUBLE_RECORD_RECOMMENDATION.md` accepted as written, from a recommendation session that deliberately wrote **no code**. Closes both questions the Practice Plans Phase 4 session raised and declined to resolve.)

**Decision:** Three rulings, one closed-on-evidence finding, and one handoff.

1. **(A) Season's End and Season Wrapped are COACH surfaces. A non-coach adult — a Helper today, and anyone like them later — does not receive a season review in a finished season.** The reasoning is **altitude, not names**: after the A1 ruling immediately below there is nothing on the Wrapped card a helper is forbidden to see (its only person-level line is `First name #number`, now baseline). The question is whether a whole season — the record, the win streak, the closest game, season-wide attendance, the award winner — belongs to someone who ran one station on one Tuesday. It does not. ⚠ **This must NOT be built as a roster gate** — that is the toggle A1 retires. It rides the binding **archive-is-opt-in** rule in `CLAUDE.md`, whose third question ("does it show what the coach could see AT THE TIME?") answers itself for a helper: what they could see at the time was one practice.
2. **The rule this establishes: the archive's door set is answered per SEASON today (`APPROVED_ARCHIVE_DOORS`) and must also be answered per PERSON.** Season's End is the first door needing both, and will not be the last — a Helper is the first non-coach adult on a staff list, so this ruling is the precedent for everyone who follows.
3. **(C) The follower / helper / (future) guardian records for one adult stay SEPARATE. No merge, no shared identity record, and no combined "people connected to this team" view.** The permitted maximum is a quiet **"also follows the team" LABEL** on the staff card — computed at render by comparing normalised emails, **joining no data and offering no action**. Reasoning: the relationships run in **opposite directions of trust** (a helper is *invited by the coach*; a follower *asks and is approved*), they carry different consent, and the separation is what keeps the boundary auditable — `lib/family-access.ts` states its own contract that one file answers *"who is in?"* and a different file answers *"what do they see?"*, and **neither can quietly answer both**. A joined record is a third thing that answers both. ⚠ The combined-list option was **offered and declined**: one list implies one record and invites one Remove button, which is the merge arriving through the UI instead of the schema.
4. **(D) One verified defect gets fixed, and it is a sentence.** The staff-removal confirmation reads *"{name} loses access to this team immediately."* For an adult who also holds a family follow that is **false** — the family layer is untouched by a staff removal, so they keep the schedule, the results and any shared game page. The head coach most likely to read that line carefully is the one removing someone after a problem. The dialog is corrected to say what it actually does and to name the other relationship when one exists. **Copy plus one lookup — no schema, no merge**, and it is the fix that keeps mattering when the third record arrives.
5. **(B) CLOSED ON EVIDENCE, not ruled — Season Wrapped's share path stands as designed.** Verified: a live **client-side** export exists (a "Share your season" button draws a 1080×1080 PNG in the browser and hands it to the OS share sheet, with a download fallback) and there is **no server route, no hosted image, no public link and nothing indexable**. What can leave: team and season name, the record, streak dates, the closest game with opponent and date, an attendance percentage, and one person-level line — *"MOST AWARDED · Emma #7"*. Money is excluded by construction. The share-safe first-name-plus-jersey label is a **considered design** that a prior adversarial review already tightened once. **No project, no further decision** — but it is why ruling 1 matters: a helper today can press that button and publish a child's first name.

**Rationale:**

*On why Phase 4 was right and incomplete.* Phase 4's `/review` found a helper being redirected into Season's End and fixed it — correctly, at the place it was looking. Verification for this session found **six paths reach Season's End and Phase 4 closed one**: the portal-root sign-in redirect (which needs no click and is where a helper actually lands), the archive sidebar — where **"Season's End" is the one closed-season door no grant governs**, falling through to `default: return true` — both team switchers, the `?year=` season rail, and a typed URL. ⚠ **And the server SENDS it in every case:** the Wrapped route gates only on *"did you hold an assignment on this season"* and *"is the season closed"* — **it checks no capability at all.** The screen Phase 4 added is real and good; it sits one level below the door people use, which is the exact defect class `CLAUDE.md` names for archives ("the unit of work is every page reachable from the door, not the door"). **This ratifies a build-time judgement as a rule and extends it to where the rule actually bites.**

*On why "harmless" was not the standard.* The honest counter-argument — *the names are baseline anyway, and a season review is a warm gesture toward a volunteer* — was considered and recorded. It loses because the archive ruling is opt-in **by default**: the test is not "is this harmful", it is "did someone decide". Left alone, reachability decides, and it decides the same way for every non-coach persona added after this one.

*On why the double record is not a defect to fix.* The Phase 4 gate examined this and accepted it; reopening it was legitimate, and the re-examination **confirms the original judgement**. The safety property holds — a helper grant does not widen the family layer and the family layer does not widen staff access — and the two lists already display the **email address** on both sides, so a head coach who wonders is not blocked from finding out. What is missing is correlation, not information. The smallest honest fix is therefore the sentence in ruling 4, not a structure.

**Affects:** **No price, plan name, capacity band, SKU, feature key or gate change.** Drift check run 2026-08-03 against `PLAN_PRICING_FACTS.md`, `lib/plan-config.ts` and `lib/plan-features.ts`: every surface at issue (Season's End, Wrapped, the staff panel, the family panel) rides the **existing Premium Coaches Portal / `team` entitlement**; no plan key, feature key, price or band is touched. **The Facts doc needs no edit and this entry deliberately restates no price.** Product model: the archive gains a **per-person** dimension it did not have — previously "which doors exist in a finished season" was the only question asked. Identity model: **unchanged, deliberately** — the three record types stay unjoined, and the only permitted addition is a render-time label. Head-coach UX: one confirmation dialog stops overstating what it does. Roadmap: no new project; all follow-through lands inside work already scoped.

**Handoff:**
HANDOFF → `/plan` — ⚠ **SEQUENCING: blocked until Practice Plans Phase 4 is committed** (shared files, same constraint as A1). Three items: (a) close all six doors to Season's End — one gate on the nav label plus one capability check in the Wrapped route closes them together, since every door leads to that route; (b) correct the staff-removal confirmation and add the "also follows the team" label (one lookup serves both); (c) ⚠ **A1's scope absorbs item E below — do not spin a separate project for it.**
HANDOFF → `/plan` (E — **the finding that matters most, carried into A1**) — **both helper-recognition mechanisms are keyed on `roster === 'off'`, the exact state A1 retires.** `hasNoTeamRecordAccess()` drives the *"This season has finished"* screen; `staffKindLabel()` prints the word **"Helper"** on the head coach's staff list. Give a helper roster visibility and **both stop matching**: the honest end-of-season screen stops firing (silently reopening the door Phase 4 closed) and every helper is relabelled **"Assistant"**. Neither is a gate — that is true and both files say so — but both are load-bearing UX. A1 must re-derive "does this bundle have record altitude / is it a helper" from something other than the grant it retires. A1's own handoff already warned to *"re-audit the surface list rather than trust this entry"*; **this is what it was warning about.**
HANDOFF → `/docs` — the assistant-coaches and **Season's End** help sections describe who reaches a season review; they need updating **when the build lands, not before**. Pairs with the A1 docs handoff already on record.
HANDOFF → `/billing` — **nothing.** No gate, key or plan config. Recorded as "nothing" so a later reader does not go hunting for a gate that was never added.
HANDOFF → `/marketing` — **nothing.** No customer-facing surface describes who receives a season review, and nothing here is a sold inclusion.
HANDOFF → owner — **two items.** (1) ✅ **The standing "duplicate-records seam" item from the 2026-08-03 Helper entry (ruling 3) is now ANSWERED** — the answer is *keep them separate, fix the sentence* — so the guardian switch-on inherits a ruling rather than an open question. What it still must decide at switch-on: the third record is the only one carrying a **stored consent artifact** and the only one tied to a specific child, so its removal is not symmetrical with the other two, and the corrected removal copy must be re-checked against three record types rather than two. Nothing prevents one email holding all three — fine, but it should be a recorded decision at switch-on, not an omission found afterwards. (2) ✅ **Verified safe, so the obvious fear can be set aside:** the family access panel (followers, approval queue, schedule visibility) is mounted on the Roster page but gates itself **server-side on `rosterPii`**, which a helper does not hold — so **A1 opening the roster page to helpers does NOT hand them the family queue.** The Gate 2 "two doors" property survives A1 intact.

**Supersedes:** nothing. **Relates to:** the **2026-08-03 A1 player-names entry** immediately below (this ruling depends on it — names are baseline, so ruling 1 is an *altitude* decision, not a privacy one — and hands it item E); the **2026-08-03 Helper entry** (ruling 3's accepted limitation and its standing owner item are what rulings 3–4 here resolve); the **2026-08-01 family-layer two-tier entry** (the follower/guardian tiers are unchanged); the **2026-08-01 archive rulings D-F1/D-F2/D-F7** and the binding archive-is-opt-in rule in `CLAUDE.md`, which ruling 1 extends from *which doors* to *which people*. Evidence: `docs/projects/archive/COACH_SEASON_REVIEW_AND_DOUBLE_RECORD_RECOMMENDATION.md`.

---

### 2026-08-03 — Player NAMES, NUMBERS and POSITIONS are BASELINE for everyone with portal access. The "Roster: Hidden" grant is retired, because an audit found it was already fiction in half the places it claimed to work
**Status:** Decided (owner, 2026-08-03 — *"any user should have roster read access to the names and numbers, items that show up in other areas of the app. There shouldn't be an assistant coach that can see players' dues with no players' names, or practice plans without players' names in groups."* Scope put to the owner as three options; **"everyone with portal access, including helpers"** was chosen over the narrower assistant-coaches-only reading.)
> ⚠ **AMENDED 2026-08-03 — read the entry two above before acting on this one.** This entry settles *whether a name may be rendered* and is **silent on which SECTIONS the retired grant was gating** (the roster page, attendance, the development board, Insights, the Overview tiles, the depth chart). Building it literally would have opened all of them to a Helper. The amendment rules **Option A — the duties a person already holds decide** — and also **corrects this entry's "it is a simplification, not a widening" framing**: one rare bundle does narrow (blast radius verified zero on dev and prod). ✅ BUILT on `dev` 2026-08-03, uncommitted.

**Decision:** A player's **first name, last name, jersey number and position** are visible to **anyone who holds portal access to that team** — head coach, assistant coach, or Helper. They stop being a grantable thing.

1. **The `roster` view/hidden control is retired from the head coach's duty grid.** `roster: 'off'` ceases to be a reachable state for a person with portal access.
2. **The real privacy boundary is unchanged and untouched:** guardian contacts, player date of birth, medical notes and emergency contacts stay behind the separate **Contacts & birthdates** grant, off by default. That grant is what was always doing the actual protective work.
3. **This makes the Helper's `planPlayerNames` grant redundant.** It exists to show a Helper names on the practice plan while holding `roster: 'off'`; with roster basics baseline, a Helper simply has roster visibility and the special-case grant can be retired with the toggle.

**Rationale:**

*The switch did not do what its label promised.* Audited 2026-08-03 across every coach surface that renders a player's name. With **Roster: Hidden** set, an assistant was blocked from the roster page, attendance and the development board — and still saw every player's full name and number in the **lineup builder**, the **playing-time report**, the **dues page**, and **awards**, because each of those gates on its own capability (`lineups`, `money`, awards) and never consults `roster`. Four surfaces honoured the switch; four ignored it. A head coach flipping it believed they had protected something they had not, which is worse than not offering the control — it is a **safety claim the product cannot keep**.

*Names are not the sensitive thing, and they are unavoidable in the work.* You cannot build a batting order, chase a family's dues, or run a station against anonymous rows. Every one of those screens is *supposed* to name the player. The information that actually needs protecting — how to contact a child's parent, when they were born, what their medical notes say — already lives behind its own switch and is unaffected by this.

*It is a simplification, not a widening.* This removes a control and a special-case grant; it does not add either. Contrast the **first-names-only tier** rejected in the Helper entry earlier the same day, which was declined partly on blast radius — *"it would change what 'roster visibility' means on every screen in the portal."* This ruling moves the opposite way: roster visibility stops being a variable, so every screen means the same thing.

*It closes a live gap between the log and the code.* The Helper entry (same date, below) ruled that a Helper sees **"full roster basics … exactly as any assistant coach does today."** The implementation delivered something narrower — `roster: 'off'` plus a `planPlayerNames` grant showing names **only** on the practice plan. This ruling makes the code match the decision that was already on record.

**Affects:** **No price, plan name, capacity band, SKU or gate change** — drift check run against `PLAN_PRICING_FACTS.md` (2026-08-03): nothing here is a sold inclusion, and no plan config is touched. Product model: the capability model **loses** one grant (`roster`) and one special case (`planPlayerNames`); ~8 route gates stop needing to ask a question with one possible answer. Head-coach UX: one fewer switch on the staff card. Positioning: unchanged. **Amends** the 2026-06-25 locked assistant-capability decision ("per-assistant area toggles"), which listed roster view/off as one of the toggles.

**Handoff:**
HANDOFF → `/plan` — ⚠ **SEQUENCING: do not start until Practice Plans Phase 4 (helpers) is committed.** All five files this touches — the capability resolver, the staff duty grid, the nav visibility gate, the practice-plan route, and the new helper home screen — were mid-edit by that agent when this was ruled. Recorded as an **addendum at the end of `COACH_PRACTICE_PLANS_PLAN.md`** so the helper project hands it forward on completion. Whoever picks it up should **re-audit the surface list rather than trust this entry** — the helper work was itself changing those gates as this was written.
HANDOFF → `/billing` — **nothing.** No gate, key or plan config.
HANDOFF → `/marketing` — **nothing.** No customer-facing surface describes roster visibility as a sold feature.
HANDOFF → `/docs` — the assistant-coaches help section describes the Roster grant as a switch a head coach can turn off; it needs updating when the build lands, not before.
HANDOFF → owner — **one standing item.** The `roster` capability is retired for *people*, but the redaction helper it feeds is also what protects **guardian PII**; the build must confirm that removing the roster toggle leaves the Contacts & birthdates gate exactly as strong. This is the one way a simplification here could quietly weaken something real.

**Supersedes:** nothing outright. **Amends:** the assistant capability model (2026-06-25 locked decisions) by removing one of its toggles. **Relates to:** the **2026-08-03 Helper entry** immediately below — this ruling makes ruling 1 of that entry true in code, and retires the `planPlayerNames` mechanism it introduced.

---

### 2026-08-03 — A HELPER is a non-coach adult on the coaching staff: full roster basics, no first-names-only tier, and the "preset not a role" premise is made TRUE by two additive capability changes rather than assumed
**Status:** Decided (owner, 2026-08-03 — the **privacy sign-off (Gate 1)** and the **family-layer reconcile (Gate 2)** that D30/§8.1 of `COACH_PRACTICE_PLANS_PLAN.md` made blocking preconditions on the Phase 4 build. Ruled from three scope options presented alongside the verified findings below; the narrower "first names and a jersey number only" scope was **offered and declined**.) **Gates CLEARED — Phase 4 may build.**
**Partly superseded 2026-12-30:** the scope of the standing item "the no-shareable-link rule is permanent". It holds, unchanged, for a dated practice and for anything a family could open. A library item (a drill, circuit or template) has no people, date or place in it and may be shared by a link that shows nothing before sign-in — see "2026-12-30 — Practice plans reach house league coaches on every plan with house league…", point 4. The rest stands.

**Decision:** Four rulings that together unblock the closing phase of Practice Plans.

1. **A Helper sees FULL roster basics — first name, last name, jersey, position — exactly as any assistant coach does today. No new "first-names-only" visibility level is created.** A non-coach adult reading minors' names on a practice plan is accepted as a new category of access, on the same reasoning Player Development's **D2** accepted existing tryout consent as covering coach-authored records: the Helper is invited by the head coach, is standing on the field with those children, and receives no more than the printed sheet already hands them.
2. **The Helper stays a PRESET, not a permission model — and two additive capability changes are made so that is actually true.** (a) The **schedule** permission splits into *see the schedule* vs *change the schedule*, so a Helper can read a practice without being able to create, edit or delete team events. (b) **Team staff-chat membership becomes capability-aware** instead of deriving purely from "is on the staff", so a Helper is **not** auto-enrolled in the coaching staff's private room. ⚠ **Explicitly NOT a third `coach_role`** — both changes live inside the existing capability resolver, so "what can this person see?" still has exactly one answer in one place.
3. **Gate 2 reconcile — PASSED, with one accepted limitation recorded rather than resolved.** A Helper **cannot** see or approve family connections (that queue rides the guardian-contacts capability, which the preset does not grant), so a helper grant does not widen the family layer and the family layer does not widen staff access. The tier distinction holds: **a family follower sees the schedule ENTRY; only staff see the PLAN.** Helper is **Premium-only by inheritance** — it hangs off premium staff machinery — consistent with the 2026-08-01 premium-only ruling. **ACCEPTED LIMITATION:** a parent who is *both* a family follower and a Helper exists as **two unrelated records** the coach meets in two separate lists, with nothing indicating they are the same person. **No merge is being built.** When the guardian tier is switched on, the same adult could hold three. This is logged as a **known seam for whoever scopes the guardian switch-on**, not a Phase 4 defect.
4. **Sequencing: Phase 4 is settled and built BEFORE the owner's QA sweep**, which then covers Practice Plans Phases 2, 3 and 4 in one pass. The production release waits on that sweep.

**Rationale:**

*On the visibility ruling.* The alternatives were a helper who sees no names at all (the coach tells them who is in the group) and a new first-names-only tier. The no-names version is safe but weak — it hands back the bookkeeping the field screen exists to remove. The first-names tier is the privacy-optimal answer and was rejected on **blast radius**: it would change what "roster visibility" means on every screen in the portal that renders a player's name, immediately before a large aging release. The decisive argument for full basics is that **the Helper's alternative is the printed sheet, which already carries every child's full name, the date, the start time and the address** — the phone version is not a wider disclosure than the paper one it replaces, and it is *revocable*, which paper never is.

*On making the preset true rather than assuming it.* D30 chose a preset precisely so no new permission model would exist. Verification this session found the premise did not hold as written: the plan's stated bundle ("schedule visibility on, all writes off") was **not expressible** — the schedule permission is one switch covering viewing *and* creating/editing/deleting events — and **team staff-chat membership is derived from the staff assignment and documented as explicitly not a capability toggle**, so a parent volunteer would have been auto-seated in the room where coaches discuss children. That is the same exposure class the **2026-08-01 family-chat cut** was made to avoid, arriving through a side door. Two additive changes cost far less than a third role and keep D30's actual intent — one place answering "what can this person see?" — intact. **The premise survives because it was repaired, not because it was correct.**

*On what was already sound.* The practice plan is head-coach-write-only, and the practice-plan read is source-gated on roster visibility (Phase 3's `/review` fix) — a caller without roster access never receives a player list at all, so the Helper's names ruling is a **deliberate grant**, not a leak.

**Affects:** **No price, plan name, capacity band, SKU, feature key or gate change.** Drift check run against `PLAN_PRICING_FACTS.md` (2026-08-03): the Helper rides the existing **Premium Coaches Portal** entitlement, paid plans already carry **unlimited seats**, and nothing in the inclusions log describes staff-invite composition as a sold inclusion — **the Facts doc needs no edit, and this entry deliberately restates no price.** Identity scope: the platform now has a **non-coach adult who is nonetheless staff** — the first person on a team's staff list who is not a coach. Product model: the capability model gains a read/manage split and a chat-membership key (additive; existing coaches are unaffected by default). Roadmap: clears the last gate on the closing phase of Practice Plans, which is the last item before a large unpromoted release.

**Handoff:**
HANDOFF → `/plan` — update `COACH_PRACTICE_PLANS_PLAN.md` **§8.1** (both gates now cleared, with the ruling), **§9.2** (Phase 4's storage line stays "None" — ⚠ the two capability changes are code, not schema; if a migration appears, the preset has drifted into a role), the **D29/D30** rows, and the status header. Record the two capability changes as a build-time decision with their blast radius.
HANDOFF → `/design` — mockups for the two surfaces round 5 did **not** draw: the **Helper preset on the staff invite path** (beside "Assistant coach", with what it grants stated in plain words at the moment of inviting), and the **helper's one-screen portal**. ⚠ Round 5 drew the helper-access *decision* — the rejected shareable link versus an invited preset — not the helper's own screens. The portal should reuse the shipped **"My station"** view rather than introduce a second one.
HANDOFF → `/billing` — **nothing.** No new gate, key or plan config; Helper inherits the premium team entitlement that already governs the staff machinery. Recorded as "nothing" so a later reader does not go hunting for a gate that was never added.
HANDOFF → `/marketing` — **nothing owed now.** The Helper is a staff-invite option inside a plan a customer already has; no plan card, comparison table or persona page changes. ⚠ If it is ever marketed, it is a **Premium** capability, and the copy must never imply a helper can be given a link — see the standing rule below.
HANDOFF → owner — **two standing items.** (1) The **duplicate-records seam** in ruling 3 belongs in the guardian switch-on scope, whenever counsel clears it. (2) **The no-shareable-link rule is permanent and unaffected by this ruling** — a Helper reaches a plan by invitation and sign-in, never by a URL. An unauthenticated link to a practice plan is a public page naming ten children alongside a date, a start time and a street address; forwarded once, it is public permanently.

**Supersedes:** nothing. **Relates to:** the **2026-07-11 G3** entry (its safeguarding preconditions stand; this is a staff-side grant, not a family-side one, and touches none of them); the **2026-07-11 G4** entry (its surviving half — practice visibility and richer family features ride Premium, no new SKU, no per-family fee — is untouched); the **2026-08-01 family-layer two-tier entry** (the follower/guardian tiers are unchanged; ruling 3 is the "two doors" check that entry made necessary); the **2026-08-01 family-chat cut** (whose reasoning is what ruling 2b protects); Player Development's **D2** consent finding (the precedent ruling 1 argues from).

---

### 2026-08-02 — Colour choice at tournament creation is ENTITLEMENT-GATED, with NO free-tier tease: a plan that cannot have the feature does not see the control at all
**Status:** Decided (owner, 2026-08-02 — closes the question the Tournament Creation Live Preview plan explicitly parked as "an owner pricing decision"; *"put the colour swatch row on the wizard when used by a tournament plus user and not show it when it is the free tier"*). **BUILT on `dev` 2026-08-02, uncommitted; owner QA owed (`OWNER_QA_LEDGER.md` §5.1).**

**Decision:** The setup wizard's live public-page preview carries a row of the nine theme presets **only for orgs whose plan includes `advanced_tournament_branding` (Tournament Plus and above)**, and the member must additionally hold `manage_branding`. A free **Tournament** org sees **no row, no greyed-out or locked swatches, and no upgrade prompt** — the wizard is exactly what it was. Both gates are enforced **server-side** on the two creation paths, not merely hidden in the UI.

Three riders settled with it:
1. **Presets only in the wizard.** The nine presets; custom hex, logo and banner stay in Branding settings. A creation wizard does not grow a second branding screen.
2. **The pick is persisted, and only an explicit pick is.** Choosing a colour creates the tournament with it; leaving the row alone stores nothing, so the event keeps **inheriting the org's theme and follows a future org rebrand**. That distinction — identity of its own vs. follows the parent — is the actual product rule, and it is invisible on the day and material a season later.
3. **On the reuse path an explicit pick overrides the branding copied from the source event.** Otherwise the newest instruction would lose to a copy.

**Rationale:** The alternative on the table was the mockup's original beat — show the full swatch row during free signup as a taste-of-premium, repainting live, then gate the save. The owner rejected the tease. That is consistent with the brand's standing rule against implying a free plan includes what it does not (the same rule that governs the sandbox's "honestly labelled as Plus" rider in the entry below), and it avoids the worst version of an upsell: one that lets someone design something and then takes it away at the moment of saving. **Trade-off accepted and stated plainly: we forgo the single highest-intent upsell moment in the product** — an organizer who has just watched their own event assemble itself is as receptive as they will ever be — in exchange for a free tier that never advertises its own walls. ⚠ **Sharpest right now:** during Founding Season the upgrade this would tease costs **$0**, so the tease has never been cheaper to honour and the ruling has never been cheaper to hold; both facts change on **2027-01-01**, which is why the revisit trigger below exists.

**Affects:** **No price, plan name, capacity band, SKU, feature key, or gate change.** Drift check run against `PLAN_PRICING_FACTS.md` (2026-08-02): `advanced_tournament_branding` → `tournament_plus` in `lib/plan-features.ts` is unchanged and already correctly recorded; this decision governs **where an existing entitlement is surfaced and whether its absence is advertised**, not what the entitlement is or costs. Facts doc needs no edit. Positioning: extends "gate the room, not the visitor" to its inverse case — where the visitor genuinely cannot enter, we do not put a locked door in their path. Product: first place in the platform where a **tournament's branding is set at creation rather than after the fact**.

**Handoff:**
HANDOFF → `/marketing` — **nothing owed now; one line if the revisit reverses this.** In-app help was already updated at build time (create + reuse guide sections and two FAQs describe the row, who sees it, and the follow-the-org default). No pricing-page, persona-page or comparison-table change: nothing about what a plan *includes* moved. ⚠ If the tease is ever adopted, the copy for it goes through `/marketing` and the pricing-facts reconciliation, per the plan's own note.
HANDOFF → `/billing` — **nothing.** No new gate, key, or plan config; the build reuses `advanced_tournament_branding` + `manage_branding` unchanged. Deliberately recorded as "nothing" so a later reader does not go looking for a gate that was never added.
HANDOFF → owner — **revisit trigger 2027-01-01**, alongside the sandbox's (entry below) in the Founding-Season conversion runbook: when Tournament Plus stops being free, re-ask whether the free tier should see the swatches it cannot use. The expectation is that the answer holds, but it must be **re-asked, not assumed**.

**Relates to:** `TOURNAMENT_CREATION_LIVE_PREVIEW_PLAN.md` (v1.1 section records the build; the v1 plan's "Explicit non-goals / open options" is what this closes); the Founding-Season promos (why the trade-off is cheap today and dearer in January); the 2026-07-11 tournament-branding reframe line in `PLAN_PRICING_FACTS.md` (same entitlement, different surface — unaffected).

---

### 2026-08-02 — The product demo is UNGATED at the door. Openness is the competitive asset while the product is free anyway; what gets gated is the ROOM, not the visitor
**Status:** **Superseded by 2026-11-25 — Both public demos are RETIRED** (the re-ask ruling 5 required, made once the Founding Season was removed). Was: Decided (owner, 2026-08-02 — put to the owner as an explicit competitive-risk question ahead of the Tournament Admin Sandbox build; *"I agree with your recommendations"*)

**Decision:** Five rulings that together set the GTM posture for the "See it live" sandbox — and, because the machinery is shared, for the Coach Sandbox behind it.

1. **No gate at the door. No email, no form, no interstitial, no lead capture of any kind.** "See it live" signs the visitor straight into a live demo tournament. The value of the surface is entirely in the frictionlessness; anything placed in front of it is subtracted from the thing itself.

2. **The competitive-exposure risk is assessed as effectively zero, and the reason is our own pricing.** Tournament is free with no credit card and no time limit, and **Tournament Plus is $0 for anyone until 2027-01-01** (Founding Season). A competitor who wants to see everything does not need the sandbox — signing up free gives them *more* than the sandbox does, including write access and their own event. Gating the demo while running that offer would be locking a window beside an open door. Compounding it: an email gate does not filter competitors (throwaway address) — it filters the skeptical volunteer organizer we are actually trying to reach.

3. **What a demo exposes beyond the marketing site is execution, not information.** The feature list is already public on the persona and pricing pages. What the sandbox additionally shows is *how the product feels* — the schedule-health engine reacting to a bad drag, the game-day dashboard triaging a Saturday — which costs quarters of engineering to copy, not a screenshot. Meanwhile "click here, it is running right now" is a claim a competitor selling by feature-list-and-sales-call structurally cannot match. **The openness is the moat, not the leak.**

4. **The gating that DOES apply is curation of the surface, not capture of the audience.** A defined set of admin areas is **hidden in the sandbox rather than allowed to dead-end**: billing/subscription screens (a comped demo org's billing page answers a question nobody is asking yet), staff invitations (outbound, therefore entirely locked controls — a screen made of locked buttons reads as a broken product, not a careful one), data tools/exports (exporting invented data teaches nothing), and deep settings forms. This applies the binding **archive-is-opt-in** principle from `CLAUDE.md` — *hide the entry point rather than let it dead-end; a link that 404s is the same bug wearing a politer face* — to a second surface. Curating for demo quality, not for secrecy.

5. **Revisit trigger: 2027-01-01.** When Tournament Plus stops being free, the sandbox becomes the only free look at Plus and the premise in ruling 2 weakens. The expectation is that the position still holds — at that point the sandbox does upgrade-demo duty, which is more valuable, not less — but it must be **re-asked, not assumed**, as part of the January 2027 conversion runbook.

**Demo-org parameters ratified in the same session (D1–D4, from the approved Phase 1 mockups):**

- **D1 · Naming — fictional-realistic, one shared invented world.** The demo org is the **Riverdale Minor Ball Association** running the **Riverdale Summer Classic**; teams are the Rapids, Cyclones, Marauders and Sharks. Extends the existing **"Riverdale"** fictional convention already used by the Chunk-G coach budget sample, so both sandboxes speak one invented world and nothing can be mistaken for a real association. All contacts invented.
- **D2 · Plan tier — COMPED TOURNAMENT PLUS, not the free tier.** A free-tier demo undersells the product and makes the sandbox argue against its own upgrade. **This is an internal comp of an org we own — not a repricing, not a new SKU, and not a customer-facing offer.** The $39/$390 list price is untouched. Binding rider: any Plus-only capability visible in the sandbox stays **honestly labelled as Plus**, per the brand rule against implying a free plan includes what it does not.
- **D3 · Reset cadence — 2-hour replay, nightly date re-anchor, with a visible `mm:ss` countdown in the sandbox banner.** The visible clock is the proof the demo is running rather than recorded; the nightly re-anchor is what stops it ever reading as stale.
- **D4 · Phase 2 "moments dock" (Registration week / Game day / The morning after) — DEFERRED, not cut.** Ship the one canonical moment (semifinal morning) first; registration-week needs a second seeded state with pending teams and payments, and is better designed after watching real prospects use the first one.

**Rationale:** Our funnel today has **no "see it working" path** — every CTA on every public surface is a signup, another marketing page, or a lead form. A skeptical volunteer organizer breaking a fake tournament with their own hands in the first ninety seconds, *before* anyone asks for an email, is the strongest acquisition asset available to us, and because it is the real product it can neither go stale nor over-promise. Gating it converts that asset back into the lead form it was built to replace. The counter-argument the owner raised — competitors seeing the full functionality — was tested against the live pricing record (`PLAN_PRICING_FACTS.md` §Promotions) and does not survive it: we are currently giving the paid tier away to anyone with an email address, so there is nothing the sandbox discloses that a competitor cannot already obtain more completely and more quietly. Trade-off accepted and stated plainly: **we will never know who used the demo unless they convert.** No attribution, no retargeting list, no MQL count off this surface — only the conversion itself. That is the price of the friction being zero, and at pre-revenue scale the conversion matters more than the list.

**Affects:** **No price, plan name, capacity band, SKU, gate or feature key changes — `PLAN_PRICING_FACTS.md` is unaffected and no `lib/plan-config.ts` / `lib/plan-features.ts` change is required.** Drift check run: D2 is a comp applied to an org we own (precedent: the Founding-Season `platform_override` comp path), not a plan or catalog change; the demo org must **not** appear in plan gating, the price catalog, or admin metrics. GTM/funnel: this is the **first** proof-before-signup path in the product, and it is shareable and QR-able at real events — the cheapest word-of-mouth channel available to us. Positioning: consistent with brand §11 (*position against the old way, never against a named product*) — the sandbox is an anti-sales-call stance that names nobody. Roadmap: Phase 1 is dev-only; **opening the door on production is a separate owner decision** and gets its own entry here when it happens.

**Handoff:**
HANDOFF → `/marketing` — **not yet; at build/ship, not now.** Then: the door label and the objection-killing line beneath it on `/for-tournament-organizers` and the homepage Tournament persona card; the sandbox banner; the blocked-save nudge family (card / toast / locked-outbound); the locked-outbound line. ⚠ Constraints: never name a competitor; never imply the demo is the visitor's own data or that anything they do is kept; the honesty claim ("nothing here is saved") must survive every rewrite — it is the thing that makes a shared no-login account defensible. Draft copy exists in the approved mockups as a starting point only.
HANDOFF → `/billing` — **one item, and a prohibition.** Comp the demo org to Tournament Plus using an **existing** comp mechanism. Do **not** create a "demo" plan, a demo feature key, or a new gate — and keep the demo org out of the price catalog and any billing-derived metric.
HANDOFF → `/plan` — **this build.** `TOURNAMENT_ADMIN_SANDBOX_PLAN.md` to record D1–D4 as ratified, add the curated (sandbox-hidden) admin surfaces to Phase 1 scope, and add **search-engine exclusion of the demo org's public pages** to the hygiene slice alongside the existing `/discover`, admin-metrics and observability exclusions. Mirror the ungated posture + curation principle into `COACH_SANDBOX_SEASON_PHASES_PLAN.md`, which inherits the shared machinery.
HANDOFF → owner — **two future entries owed here:** one when the production door opens, and one at the **2027-01-01 revisit trigger** (ruling 5), which belongs in the January 2027 Founding-Season conversion runbook.

**Relates to:** the Founding-Season promos (Tournament Plus and Premium Coaches Portal free until 2027-01-01) — ruling 2 rests on them, which is exactly why ruling 5 exists; the binding **archive-is-opt-in** ruling in `CLAUDE.md` (ruling 4 reuses its hide-don't-dead-end principle); `COACH_SANDBOX_SEASON_PHASES_PLAN.md` (shares the demo-mode machinery and inherits this posture); the Ideas Backlog entry *"Play With a Live One First"*, which this closes out for the organizer track.

---

### 2026-08-01 — The drill library ships PER-TEAM **and** CLUB-WIDE together; the library is an instrument (live-season only), and a coach pulls their own history forward into it
**Status:** Decided (owner, 2026-08-01 — GATE 2 of the Practice Plans Phase 2 build prompt, put to the owner before the table was designed)
**Partly superseded 2026-12-30:** the commercial point that a club-wide drill library is "a genuine reason Club sits above League", and the line that the shared set rides the org rep-teams admin area. The club's practice library gets a place of its own, opened by house league OR rep teams — see "2026-12-30 — Practice plans reach house league coaches on every plan with house league…". The rest stands (both scopes, live-season only, pull-forward, no seeded drills).

**Decision:** Two rulings that together settle the shape of the Practice Plans **drill library** (Phase 2).

1. **BOTH scopes ship in Phase 2 — a per-team drill library AND an org-authored shared club-wide set.** A coach's team keeps its own private drills; an org owner/admin additionally curates a small shared drill set that appears in **every** team's picker alongside their own. Teams may *use* shared drills but cannot rename, retire or delete them — that stays with the org admin. This is the **mig-184 shape adopted up front** rather than retro-fitted: shared rows are stored with the owning team left empty and the org set, exactly as shared tags and shared award types already are, and they surface on the **existing** org shared-library screen as a third section rather than a new admin surface.

2. **The drill library is LIVE-SEASON ONLY — its door is hidden in a completed season — but a coach can pull drills forward out of past seasons into the current library.** The library is a *reusable instrument*, not a record of a season, so it fails the archive test the same way tryouts and money do and gets no archive door. Two facts make this cost the coach nothing: a team's drill library is **team-scoped, not season-scoped**, so it simply carries forward on its own (the team row persists; only the program year turns over); and what genuinely *is* season-trapped — the practice plans written in past seasons — becomes **importable into the current library**, mirroring the import-from-the-org-set idiom. A past plan continues to read correctly for ever because the drill text it captured lives on the plan itself.

**Rationale:**

*On shipping both scopes now.* The owner was offered per-team-now (with club-wide as a cheap, precedented later widening) and chose to build both. The decisive commercial point is that **a club-wide drill library is a genuine reason Club sits above League on the ladder** — it is the first artifact in the product where a club's *coaching method* becomes an org-level asset rather than twelve coaches' private notes, which is a retention and standardization story a per-team library cannot tell. Building it up front also avoids the one real cost of sequencing: a second migration and a second pass over the picker, the preview and the promotion path. The known trade-off, stated plainly: **the shared set has nobody to author it on day one** — the library ships empty by design (sport-neutrality: no seeded drills, no fixed category list, ever), so the club-wide half delivers value only once a club has drills worth sharing. Ruling 2's import path is what shortens that wait, because a coach's own past practice plans become the seed instead of a blank screen.

*On the archive posture.* Applies the binding **archive-is-opt-in** ruling (`CLAUDE.md`, 2026-08-01) to its second new feature. The owner's instinct — "the library doesn't need to be accessible in an archived season, but the coach should be able to import from past seasons" — is the record/instrument distinction arrived at independently, and it lands on the cheaper and more useful side: no season-carrying page subtree to build, no need to reconstruct what the library looked like at the time (which the library does not record), and no dead-end link. ⚠ **Import reads a past season's plans into the live season's library. That is a deliberate, recorded cross-season READ** — head-coach-only, copies forward, writes nothing into the finished season — and it is the one place in this feature that addresses a past season at all.

**Affects:** **No price, plan name, capacity band, SKU, gate or feature key changes — `PLAN_PRICING_FACTS.md` is unaffected and no `lib/plan-config.ts` / `lib/plan-features.ts` change is required.** Drift check run: the per-team library rides the existing **Premium Coaches Portal / Club** per-team entitlement that already gates the whole coaches portal; the shared set rides the **existing org rep-teams admin area**, which is Club-module territory already. Packaging consequence, recorded but *not* a new gate: a **standalone** Premium Coaches Portal coach whose org is not on Club has no org admin and therefore no shared set — they get their own team library, which is the correct and honest outcome and is the ladder working as designed. Positioning: Club gains a concrete, demonstrable club-wide asset; `/marketing` may use it **only once shipped**.

**Handoff:**
HANDOFF → `/marketing` — **none yet; do not write ahead of the ship.** When Phase 2 lands, the Club/`for-clubs` story may add "a shared drill library every team's coaches can pull from." ⚠ Never imply seeded or supplied drill *content*, drill videos, or sport-specific starter drills — the library ships empty and coach-authored, permanently (cut list, plan §11). Never imply families or players see drills.
HANDOFF → `/billing` — **none.** No gate moves, no new feature key. Do not add one: both halves ride entitlements that already exist.
HANDOFF → `/plan` — **this build.** `COACH_PRACTICE_PLANS_PLAN.md` §9.2 Phase 2 + D14–D20/D27 to be updated with both rulings, the shared-set shape, and the import-from-past-seasons path; the archive posture to be recorded against the `APPROVED_ARCHIVE_DOORS` / `APPROVED_SEASON_AWARE_ROUTES` decision point.

**Relates to:** the 2026-06-22 Club capacity-band structure (this strengthens the Club rationale without changing a number); mig 184's org-authored shared library (the structural precedent, and the reason "both now" is cheap); the binding archive-is-opt-in ruling in `CLAUDE.md`.

---

### 2026-08-01 — FAMILY CHAT IS CUT. Chat stays coaches-and-admins-only; the guardian tier ships BUILT-BUT-SWITCHED-OFF behind counsel
**Status:** Decided (owner, 2026-08-01 — *"you can remove slice 4 from the project, I don't intend to introduce family chats any time soon, we can limit chats to coaches and admins for now"*)
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Partly superseded 2026-12-11:** ruling 1 (family chat cut). Messaging returns with families as "Messages" — announcements with replies, under the 2026-10-18 safeguards — see "2026-12-11 — Messages returns with families…". An open family group chat is still neither ruled nor built.

**Decision:** Two rulings that together close the last open questions in the Chunk D family layer.

1. **Family chat is CUT — not deferred, not sequenced later, removed from the roadmap.** Chat remains a **staff surface only**: coaches, assistant coaches, and org admins, plus the existing organizer↔coach tournament rooms. **No portal tier gets family chat, because family chat is not being built.** Revisiting it requires a new entry here, not a revival of the old plan section — the safeguarding preconditions below have not been met and would all still apply.

2. **The GUARDIAN tier (parent linked to a specific child) is BUILT and SWITCHED OFF.** It ships behind a server-side flag that is off by default and refuses every guardian request, invite, claim and coach route while off — no guardian connection and no consent record can be created, by the UI or by a direct API call. **Turning it on remains gated on the PIPEDA/CASL counsel sign-off being recorded in this log.** The consent wording in the product is an explicitly-marked, on-screen-labelled placeholder pending counsel's text.

**Rationale:**

*On the cut.* Family chat was always the highest-liability item in the chunk and the furthest from ready. Discovery verified the chat engine has **no remove/ban capability anywhere** — so it was never one slice, it was a moderation-toolkit build plus a counsel re-check plus the room itself, and G3's safeguarding preconditions (no unsupervised 1:1 adult–minor DMs, staff delete-with-visible-notice) could not be met without that toolkit. Cutting it removes the single largest child-safety exposure in the product and returns the capacity to the recap and byproduct work that carries the retention thesis. It also **resolves a live contradiction** rather than leaving it for a future session to trip over (see Supersedes).

*On building the guardian tier behind a flag.* The owner challenged the original "do not build until counsel signs off" framing and was **right about half of it**: a coach INVITING the guardian email already on the player's roster row is **not a new trust decision** — that address is already on the player, already receives team email, and already receives tryout-offer links that identify the child. What IS new is (a) the standing view of a child's records a connected guardian receives, and (b) an unsolicited requester **asserting** a parental relationship the coach cannot truly verify. Those two are precisely what the counsel questions cover. Building now behind a hard switch converts sign-off from a build into a copy change and a flag flip, at the cost of one screen's rework if counsel reshapes the flow rather than the wording. That distinction has been added to the counsel packet as context on its verification question.

**Affects:** **No price, plan name, capacity band, SKU, gate or feature key changes — `PLAN_PRICING_FACTS.md` is unaffected by either ruling** (the guardian tier rides the same premium team entitlement as the rest of the family layer, on or off). Roadmap: Chunk D's remaining scope is **Slice 3 only** (coach byproducts — postgame email draft, player season recap, keepsake card, printable certificates, engagement counts, org adoption rollup). Positioning: the **January 2027 conversion story loses family chat** and now rests on practice visibility, the schedule families can finally see, and the season recap — a narrower claim than the original plan assumed, and the honest one.

**Handoff:**
HANDOFF → `/marketing` — **none yet, and one standing prohibition.** No family-layer copy until ship (per the 2026-08-01 retention entry). When it is written: **never imply family/parent chat exists or is coming** — the old G4 line promising "chat basics with any coach portal" is void and must not resurface in any comparison table, plan card or persona page. Also never imply live stats or public sharing.
HANDOFF → `/billing` — **none.** No gate moves. The guardian switch is an environment flag, deliberately **not** a plan gate and deliberately **not** a platform-admin toggle: a counsel-gated capability should require a conscious configuration change, not be one mis-click away from live.
HANDOFF → `/plan` — **DELIVERED:** `COACH_PORTAL_CHUNK_D_FAMILY_EXPERIENCE_PLAN.md` §5 records the cut with its reasoning and §9 carries the Slices 0–2 build record; `COACH_PORTAL_CHUNK_D_SLICE_3_BUILD_PROMPT.md` is written for the next session. PM brief updated to strike the chat promise.
HANDOFF → owner — **the counsel packet** (`COACH_PORTAL_CHUNK_D_COUNSEL_PACKET.md`) is ready to send. Its answers become a new entry here, and that entry is what turns the guardian switch on.

**Supersedes:** the **"family team-chat basics are included with ANY coach portal"** clause of the 2026-07-11 **G4** entry (annotated below). That clause had been flagged since 2026-08-01 as needing reconciliation against the premium-only ruling; the conflict is now **moot rather than resolved** — there is no family chat at any tier. G4's other half (practice visibility + richer family features ride Premium; no new SKU, no per-family fee) **stands unchanged**. Also closes the **team-chat-membership-for-verified-family** limb of the 2026-07-11 **G3** entry (annotated below); G3's verified-family links, practice visibility, verification on-ramps and safeguarding preconditions otherwise stand.

**Relates to:** the 2026-08-01 premium-only two-tier entry (this completes it — the guardian half now has a posture, and the chat question that entry left open is closed); the 2026-08-01 Chunk D retention entry (its no-public-sharing and no-pitch-by-pitch bounds are untouched).

---

### 2026-08-01 — The family layer is PREMIUM-ONLY, two-tiered (guardian vs family follower), parent-initiated with coach approval, and schedule access is a coach-controlled setting
**Status:** Decided (owner, 2026-08-01, ruled in two passes on the Chunk D discovery deliverables + mockups; mockups v3 approved same day = binding visual spec) · **⚠ PARTIALLY SUPERSEDED 2026-09-12 — rulings 2 and 3 are VOID: the follower tier and the team family link were REMOVED (owner; mig 290). One tier remains (guardian, coach-invited only, still switched off). Rulings 1 (premium-only) and 4 (Schedule visibility as a coach setting — now on Team settings → Sharing) STAND. See the 2026-09-12 entry. **Ruling 1 WIDENED 2026-12-11:** the family side is also included for house league teams on League Plus (every plan a team already runs under); a Basic/free coach portal team still gets none of it. See "2026-12-11 — Families pay nothing and see no ads…". **Ruling 4's second sentence (the per-game shared page) is VOID 2026-09-20 — see that entry.**
**Decision:** Four rulings that together settle how families connect to a team — closing the "is any family surface tier-gated?" question the 2026-08-01 retention entry left open:
1. **Premium portals only.** Every family surface in Chunk D (family schedule view, team link, game pages, calendar feed, recap delivery) rides the **Premium Coaches Portal / Club** entitlement. Free/Basic teams get none of it — the family layer becomes a concrete, parent-visible answer to "what does Premium get me," aimed squarely at the January 2027 conversion. (G4's separate "family team-chat basics with ANY portal" clause is NOT touched — it gets reconciled against this ruling when the chat slice is scoped.)
2. **Two tiers of family connection.** A **guardian** is player-linked, capped at **2 per player** (one per household), and is the accountable adult: money reminders, registration-related matters, the player's season recap/keepsake, the announcements archive, chat later. A **family member follower** is **team-level, never tied to a player** — schedule, results, game pages, calendar subscription, game-update notifications — and **uncapped as a product matter** (coach approves and can remove anyone; only an abuse ceiling applies). Supersedes G3's "~5 family accounts per player" cap. Because followers carry no child data, the follower tier may ship **ahead of** the guardian tier's PIPEDA/CASL counsel gate.
3. **Parent-initiated, coach-approved (the GameChanger model, minus public discovery).** The coach shares one revocable **team family link**; whoever opens it declares guardian-of-a-named-player or team follower, and lands in the coach's approval queue. **No public search for a team or child, ever** (G3 safeguard). Coach direct invites and league/club registration auto-verify remain as secondary on-ramps.
4. **Schedule access is a per-team coach setting:** Staff only / **Families (default)** / Public link. The standing no-login team page exists only at Public link; ~~sharing an individual game page is always an explicit per-game coach act~~ (**VOID 2026-09-20 — the per-game shared page was removed; see that entry**).
**Rationale:** the two-tier split matches how families actually work (one accountable adult; many people who just want to know where the game is) without squeezing grandparents through a child-data consent model built for guardians — the follower tier needs no child link at all, which both lightens the legal surface and lets the most-wanted piece (schedule following) ship first. Premium-only converts the layer from a giveaway into the renewal argument. Parent-initiated matches the incumbent behaviour families already know (GameChanger/TeamLinkt) while keeping the one boundary that matters for minors: the link only travels where the team sends it.
**Affects:** packaging (Premium Coaches Portal inclusions grow: family layer), gating (all Chunk D family surfaces on the premium team entitlement; no new SKU, no price change, no per-family fee — G4's posture holds), identity scope (a two-tier family relationship now exists in the product model), roadmap (follower tier before guardian tier; chat still last). `PLAN_PRICING_FACTS.md` change-log updated alongside this entry; config reconciliation happens at `/billing` wiring time.
**Handoff:**
HANDOFF → `/billing` (at Slice 1–2 build) — gate every family surface on the premium team entitlement (org-native Club teams pass via the org plan); no new keys beyond a family-layer feature flag if useful; reconcile `PLAN_PRICING_FACTS.md` + `lib/plan-config.ts` in the same unit of work and run the drift check.
HANDOFF → `/marketing` — **still none until ship** (per the 2026-08-01 retention entry). When written: the family layer is a **Premium** benefit; never imply live-stats; never imply public sharing.
HANDOFF → `/plan` — DELIVERED: `docs/projects/archive/COACH_PORTAL_CHUNK_D_FAMILY_EXPERIENCE_PLAN.md` (+ discovery §10 rulings record, PM brief, approved mockups artifact `2b0cbcab-9848-4a69-a0e6-a8c90cc85eb2` v3).
**Supersedes:** the ~5-accounts-per-player cap inside the 2026-07-11 G3 entry (annotated below); closes the "tier-gating left OPEN" item in the 2026-08-01 Chunk D retention entry (annotated below). G3's verification on-ramps and safeguarding preconditions otherwise stand; G4 otherwise stands.

---

### 2026-08-01 — Acquisition chrome is for PROSPECTS: Pricing + "Run a Tournament" leave workspace-holders' chrome; a customer's public pages never carry Pricing on phones
**Status:** ⚠ **Point 2 amended 2026-10-19** ("A club's own public pages advertise nothing at any width…"): no Pricing or Discover on a club's own pages at any width. · Decided (owner, 2026-08-01 — top-nav repair rulings R11 + R9: "I agree with your recommendations"; the operator removal was owner-directed: *"should we just remove plans from the app so we don't taint the experience?"*)
**Decision:** Two rulings, one question — where does FieldLogicHQ sell itself inside its own product?
1. **Operators see no acquisition chrome.** For any signed-in user holding ≥1 workspace (org admin, coach, team workspace), the consumer strip's **Pricing link AND the "Run a Tournament" persona menu are removed**. Anonymous visitors and workspace-less accounts (prospects) keep both, unchanged. Operators reach plans where billing lives — their in-app plan & billing screen, which carries the one "Compare all plans →" door out to the pricing page. This **amends the WI-1/WI-2 state-based chrome** (Desktop Public UX Phase 1, ratified 2026-07-30) by adding the operator state to its matrix; it does not supersede the prospect-facing behavior, which stands.
2. **A customer's org public pages never show Pricing at phone widths — ratified as deliberate, not a gap.** The 2026-08-01 D1 phone-shed had removed it by side-effect while the recorded wording over-claimed ("the bar provides them"); the audit flagged it (finding D6). Ruled: the shed is correct — a paying customer's page is not our billboard (same boundary as the org-branding and phone-frame rulings) — and the recorded wording gets trued up to say Pricing is deliberately dropped, with Discover/Account/Sign-In genuinely provided by the bar. Acquisition on public surfaces stays where it already is: free-tier event pages (banner + powered-by).
**Also asked and answered (owner): is Pricing redundant beside "Run a Tournament" for prospects? NO — keep both.** Pricing is the low-commitment research door (price transparency is load-bearing for the self-serve free-tier motion); the persona menu is the action door. Removing Pricing would gate cost information behind a CTA — the "call us" pattern this platform deliberately doesn't run. Revisit only with click data (the existing nav-beacon pattern can measure Pricing-link usage first).
**Rationale:** an operator already pays or operates; a permanent sales link in their everyday chrome reads as being marketed to inside a tool they've adopted. Prospects are the audience acquisition chrome exists for. After this change the rule is one sentence: **prospects on FieldLogicHQ-owned surfaces see both doors; operators see neither; customers' branded pages advertise nothing.** Upgrade intent for existing customers is served at the point of action (billing screens; the now user-aware pricing page's deep-link CTAs — repair ruling R4).
**Affects:** navigation chrome only. **No price, plan name, capacity, gate, or SKU changes — `PLAN_PRICING_FACTS.md` untouched.** Positioning: sharpens the "we don't upsell inside the product" posture.
**Handoff:**
HANDOFF → `/plan` — none needed; both rulings are already work items in `docs/projects/active/TOP_NAV_REPAIR_PLAN.md` (R11 Phase 4, R9 wording true-up rides the build; audit evidence in `TOP_NAV_CONSISTENCY_FINDINGS.md` D6).
HANDOFF → `/billing` — none. No gates move.
HANDOFF → `/marketing` — none. No customer-facing copy changes; the wording true-up is internal docs/comments and rides the build.
**Supersedes:** nothing. Amends the WI-1/WI-2 chrome matrix (plan-level ratification 2026-07-30, `DESKTOP_PUBLIC_UX_PHASE1_PLAN.md`) and extends the 2026-08-01 phone-frame entry below with the Pricing ratification.

---

### 2026-08-01 — How much FieldLogicHQ sits on a customer’s public org pages: the app frame is PHONE-ONLY, and org section navigation is a League/Club benefit
**Status:** ⚠ **D1 amended 2026-10-19** ("A club's own public pages advertise nothing at any width…"): the app frame is removed from a club's own pages; tournament pages keep it. · Decided (owner, 2026-08-01 — D1 ruled from a two-device mockup: *"for D1, I agree with the phone only approach"*; the tier gate accepted with the Stage F design verdict)
**Decision:** Two rulings, one question — how much of our chrome wraps a page a customer pays to make theirs.

1. **D1 — the app frame on org public pages is PHONE ONLY.** An org’s public pages (org home, league, teams, archives) now carry the FieldLogicHQ app bottom bar at **phone widths (≤900px)** and **no platform chrome above it at any width**. Desktop is untouched: the customer’s identity row stays the top of their own page. **Binding follow-on: adding the desktop strip later RE-OPENS this decision — it does not extend it.** A second wordmark above the customer’s name is the option that was rejected, not a later increment of the one that was chosen.

2. **Org SECTION NAVIGATION is a League/Club benefit.** The section tab row (Home / League / Archives) on an org’s public site is gated on `module_public_site` — League and above. Tournament and Tournament Plus keep the lighter breadcrumb instead.

**Rationale:** the gap D1 closes was a **price-ladder inversion**: a free-tier tournament family kept Home/Scores/Chat/Account throughout their visit, while a **League/Club** family lost the app the moment they left the org home — navigation quality running backwards against what customers pay. Full parity (our strip on top as well) fixes that but sandwiches a paying customer’s branded page between two FieldLogicHQ bars, and every design lens marked it down on brand alone — which is exactly why it was held as a packaging call rather than settled inside a navigation pass. Phone-only takes the half of the fix that costs the customer nothing visually: on a phone the club still owns the top of the screen, which is the part that reads as theirs. On the tier gate: on Tournament tiers the only possible entries are Home and Archives — a whole chrome layer to hold two words — and the 2026-07-31 ruling already established that the platform-preset org page is correct-by-design there. Section navigation is the same kind of thing as org branding: **it is what having standing programs between events looks like, so it belongs to the tiers that have them.**
**Affects:** no price, plan name, capacity, gate or SKU change. **`PLAN_PRICING_FACTS.md` untouched** — section navigation rides the existing `module_public_site` entitlement, so this confirms current gating rather than moving it. Positioning only: it adds a second concrete answer to "what does org-level actually get me?" alongside branding.
**Known gap recorded with this decision (not caused by it):** there is **no rep-teams index page**. `/{orgSlug}/teams` is a redirect shim, so the org home’s "Tryouts Are Open" card points at a known broken link, and "Teams" therefore ships as a breadcrumb label but **not** a tab. The tab row deliberately refuses to offer a destination that is only a redirect rather than launder that defect into navigation.
**Handoff:**
HANDOFF → `/marketing` — **optional, low priority.** No copy is wrong today. If the League/Club value story is ever restated, org **section navigation** is now a second concrete org-level benefit to name beside org branding (both ride the same entitlement). Nothing to change unless that page is being rewritten anyway.
HANDOFF → `/billing` — none. No gate moves; the row reads the existing `module_public_site` entitlement.
HANDOFF → `/plan` — **one real item: the rep-teams index page.** It closes the "Tryouts Are Open" broken link AND completes the section row (Teams becomes a tab in a single edit — both consumers read one table). Small, and it is the only thing standing between the current row and its intended shape.
HANDOFF → `/design` — none; both rulings came out of the 2026-08-01 `/design` gate and are logged in `memory/design_decisions.md` with the geometry and crumb-retirement rules.
**Relates to:** the 2026-07-31 "Org-level branding stays a LEAGUE/CLUB benefit" decision (this extends the same boundary from identity to navigation, and does **not** supersede it); the 2026-07-30 "Built on FieldLogicHQ" paid-credit decision (the same question — how much platform presence sits on a customer’s public surface — answered from the other side); the 2026-07-25 two-family experience model. Build detail: `docs/projects/active/NAV_UNIFICATION_PLAN.md` (D1 + Stages F/G). Mockup: `claude.ai/code/artifact/eef5768d-d2f4-4775-9194-03d23a5e39b2`.

---

### 2026-08-01 — The family experience (Chunk D) is a RETENTION play. No public sharing of a child's data at this stage, and we are not chasing GameChanger's pitch-by-pitch analytics
**Status:** Decided (owner, 2026-08-01 — *"coaches retention is fine, we don't need public sharing at this stage"*, and *"we do not intend to replace the game changer pitch by pitch analytics at this time"*)
**Decision:** Chunk D — the parent/guardian-facing set — is scoped as a **RETENTION** play, not an acquisition play. It exists to make coaches and clubs **keep** using FieldLogicHQ by making the coach's work visible to the families already attached to the team. Three bounds, all binding:
1. **Known audience only.** Delivery is to the coach and to guardians already on the roster. **Nothing that names a child leaves the authenticated product.**
2. **Public sharing is DEFERRED, NOT CANCELLED.** Recorded explicitly so a future session does not re-propose it as though it were never considered. Revisiting it requires a new entry here, and carries a consent model (per-family opt-in, likely an org-level policy switch) as a precondition.
3. **We are not competing with GameChanger on pitch-by-pitch analytics** at this time — no live play-by-play capture, no per-pitch/per-at-bat charting, no in-game scorer app in scope.
**Scope widened at the same time (owner):** the next session is a **discovery + strategy** exercise, not a build — evaluate the five ledger items, propose its own, study the **GameChanger / TeamSnap / TeamLinkt** parent models, and answer *what would actually entice a coach or an organization to choose us*. Brief: `docs/projects/archive/COACH_PORTAL_CHUNK_D_FAMILY_EXPERIENCE_DISCOVERY_PROMPT.md`.
**Rationale:** the two plays are different products, not two sizes of one. Retention keeps the value inside the paid relationship (a coach renews because the parents noticed; a club renews because its coaches would object if it didn't) and requires **no new exposure category** — guardians already receive dues reminders and announcements, so a card or a recap reaching them crosses no new line. Acquisition would require the opposite: a surface good enough for a stranger, therefore probably free, therefore marketing surface — and every child-level item would then need a consent model, because "shareable" plus "a named eleven-year-old" is a materially different legal and reputational posture. Choosing retention first is also the cheaper way to learn whether families care at all, and it is reversible; the reverse is not. **Verified while scoping and it sharpens the bet: no public surface in the product carries a player's name today**, so public sharing would be a first, not an extension. **Also verified: there is no parent/guardian IDENTITY** — a guardian is roster data (name/email/phone on a player row), not an account; fan accounts follow **teams**, never players. Every TeamSnap-shaped family feature depends on a link that does not exist, so the first question of the chunk is whether the platform needs a guardian identity and what it costs (PIPEDA/CASL), not which features to build. This also corrects the readiness review's judgement that Chunk D is "presentation work because the ingredients already exist" — true for team-level items, **false for anything naming a child**.
**Affects:** roadmap sequencing and scope for the last Coaches Portal chunk; **no pricing, packaging or gate change — `PLAN_PRICING_FACTS.md` untouched.** Whether any family-facing surface is tier-gated is deliberately left OPEN for the discovery session to recommend; a gating decision requires a new entry here. **[CLOSED 2026-08-01: the two-tier/premium-only entry above rules the family layer Premium-only.]**
**Handoff:**
HANDOFF → `/plan` — the discovery brief is written and committed. Plan + PM brief + approved mockups before any code (owner-mandated); `/review` at the **high-risk** tier because a family layer touches minors' data.
HANDOFF → `/marketing` — **none yet, deliberately.** No customer-facing claim about a family/parent experience should be written until the discovery session reports; in particular do not imply a GameChanger-style live-stats experience.
HANDOFF → `/billing` — none. No gate moves; revisit only if discovery recommends tier-gating a family surface.
**Relates to:** the 2026-07-20 D2 Coaches Portal self-serve acquisition decision (this is the retention counterpart on the same tier); `PROGRAM_COACH_PORTAL.md` §1.1 chunk D; the PIPEDA/CASL constraint on the family layer noted in `memory/MEMORY.md`; the 2026-07-30 CASL consent-unbundling decision (same posture toward families' data).

---

### 2026-07-31 — Org-level branding stays a LEAGUE/CLUB benefit. Tournament tiers are not orgs-with-a-brand, and there is no "club" at $39
**Status:** Decided (owner, 2026-07-31 — "no I don’t think we need to introduce org level benefits like this for them, that is reserved for leagues and clubs")
**Decision:** **Tournament ($0) and Tournament Plus ($39) do not get org-level branding** — no org logo, no org theme, no org hero banner on their `/{orgSlug}` address. That address keeps rendering in the platform preset. Their branding investment stays where their product is: **per-event**, which they already control fully and independently per tournament. Org branding remains a **League / Club / Club·Association** benefit, alongside the rest of the org-level public site.
**Vocabulary correction (binding):** there is **no "club" concept at the Tournament tiers.** A Tournament-Plus customer is a **tournament organization** that runs more than one tournament — not a club, not a league. "Club" is a tier name (and the shape of a real multi-program organization); using it loosely for any paying org is wrong in customer copy, help content, plans and mockups. Prior navigation write-ups and mockups from 2026-07-30/31 used "club" generically and have been corrected.
**Rationale:** the question arose from a navigation review, which observed that a Tournament-Plus org running 2+ events has a public `/{orgSlug}` page listing them — rendered in FieldLogicHQ navy with a platform badge above the customer’s own name — and asked whether that page should be brandable. The owner’s answer draws the line at the product boundary rather than the visual one: **a tournament organization sells events, and an event is the branded unit.** An org-level identity is what a league or club buys, because they have standing programs (house league, rep teams, archives) that persist between events. Granting org branding at $39 would blur the one distinction the ladder rests on, for a page most Tournament-tier orgs never render at all (a single active tournament redirects straight into that event).
**Affects:** no code change. Nothing shipped granted org branding — the 2026-07-31 navigation work added a Discover link (navigation, not identity) and made each event card wear **its own event’s** colour (the customer’s existing per-event branding, previously flattened to one org colour on that list — explicitly NOT an org-level benefit). **`PLAN_PRICING_FACTS.md` untouched:** this confirms the existing gating rather than changing it; `module_public_site` already sits on League and above.
**Handoff:**
HANDOFF → `/marketing` — **DELIVERED 2026-07-31.** The empty state read "This organization hasn’t set up their public site yet" under a FieldLogicHQ badge on a **paying** customer’s public address between events — blaming them for not configuring something these tiers structurally cannot configure, and naming a League/Club feature on a page where it is unavailable. **It also rendered broken:** the string sat in a JS expression rather than JSX, so its HTML escape was never interpreted and visitors saw the literal `&apos;` on screen. **Approved copy — empty state: "No tournaments are running right now."** (the Follow button already sits beneath it and carries the action; a follow-aware second sentence was rejected because that button does not always render). **Draft state: "A tournament is being set up. Registration opens when it is ready."**, replacing a pair of lines that said the same thing twice in two vocabularies ("publishes" vs "activates registration"), referred to "the organizer" in the third person on that organization’s own page, used internal jargon ("draft tournament pages are private"), and promised details "will appear here" when a newly-live tournament actually redirects visitors straight into the event. The duplicate notice was retired; its CSS rule is now orphaned and left for a cleanup pass (the file is contended by concurrent work).
HANDOFF → `/billing` — none. No gate moves.
HANDOFF → `/plan` — none. Closes the open packaging question raised in `docs/projects/archive/NAVIGATION_MODEL_PLAN.md`; that doc is corrected to record the decision rather than pose it.
HANDOFF → `/design` — none required. Noted for completeness: every org `/{orgSlug}` page is permanently dark at every tier (no org-level colour-mode setting exists), so a League/Club customer shipping a light-mode event page still hard-flips to dark on their own org page. Unrelated to this decision, unfixed, and only worth raising if org branding is ever revisited.
**Relates to:** the four-tier ladder in `PLAN_PRICING_FACTS.md`; the 2026-07-30 "Built on FieldLogicHQ" paid-credit decision (same question — how much platform presence sits on a customer’s public surface — answered from the other side); `memory/project_navigation_model.md`.

---

### 2026-07-30 — Tryout registration: marketing-email consent UNBUNDLED from applying (CASL)
**Status:** Decided (owner accepted the recommendation 2026-07-30 — "go ahead with your recommendations"; built the same day)
**Decision:** The public tryout registration form no longer makes email consent a condition of applying. **Required to submit (two boxes):** consent to data collection + guardian/eligibility confirmation. **Email consent is a separate OPTIONAL box, unchecked by default**, reframed as genuine marketing consent (org news + future-season announcements; wording via `/marketing` if it ever changes). **Tryout STATUS emails — offer, waitlist, release note, welcome — are transactional updates about the family's own application: sent regardless of the box (subject to the D-E9 decision-email switch on the org/coach side), and the form states this plainly.** The applicant export gained a **News-Email Consent** column so the record is auditable; rows consented before the unbundling carry all three confirmations as true.
**Rationale:** CASL disfavors making marketing consent a condition of a service that doesn't require it, and treats application-status email as transactional. The forced bundle was simultaneously a compliance risk, an unfriendly ask of families, and a polluted consent record (nobody could tell a genuine opt-in from a coerced one). Trade-off accepted: the marketing list only grows from real opt-ins — smaller, but usable.
**Affects:** the public tryout form, the applicant export/consent record, and every FUTURE marketing/news send to tryout families. **No pricing, plan, or gate impact — `PLAN_PRICING_FACTS.md` untouched.**
**Handoff:**
HANDOFF → counsel (via the already-open facilitated-payments session) — confirm the transactional/marketing split and the two required confirmations as framed; a cheap add-on question, not a blocker (the change moves in the safer direction either way).
HANDOFF → `/billing` — none.
HANDOFF → `/marketing` — none now; any future org-news/announcement feature that emails tryout families **must gate on the stored news-consent flag** (nothing reads it today, which is correct while no marketing sends exist — the first one to ship inherits this as a binding requirement).
HANDOFF → `/plan` — none; built 2026-07-30 (form + submit validation + export column + admin/coach help guides trued).
**Relates to:** D-E9 (decision emails opt-in everywhere tryout decisions are made — `memory/design_decisions.md` 2026-07-30 Chunk E entry + same-day admin amendment), the product-side sibling of this compliance-side ruling.

---

### 2026-07-30 — Paid-tier public tournament pages carry a subtle "Built on FieldLogicHQ" credit
**Status:** Decided (ratified by owner 2026-07-30 in the Desktop Public UX Phase 1 conversation — "built for fieldlogichq is good but should be subtle") · **⚠ Amended 2026-10-12** ("The free Tournament plan is the INVITE-ONLY event", point 4): one named exception — a Premium Coaches Portal's hosted event carries the free badge and banner, not this credit (at that ruling's build).
**Decision:** Public tournament pages on **paid org tiers** (Tournament Plus, League Plus, Club incl. Club · Association) — which today carry **zero** FieldLogicHQ presence — get a **quiet, text-only credit** in the page-footer region: "Built on FieldLogicHQ" (final wording via `/marketing`), at most a quiet link onward. **Binding constraint: SUBTLE** — no banner, no badge, no CTA block, small type, rendered in the org's own theme tokens so it defers to the org's branding. **Free-plan events are unchanged:** they keep the existing richer Powered-by badge + dismissible acquisition banner. The plain org home page (no tournament in URL) is in scope for the same treatment.
**Rationale:** Paid-tier tournaments are the platform's busiest, best-looking public surfaces and the 2026-07-30 desktop UX audit verified they are the only surface class with zero path back to FieldLogicHQ — inverting the funnel (the weakest events do all the selling). This trades a small slice of the paid "your brand only" feel for baseline acquisition presence, consistent with `BRAND_STRATEGY.md` §9's intent that a tournament "must feel like it belongs to a bigger platform." Pre-revenue, desktop web is the only acquisition surface — leaving the busiest pages unlinked is the costlier error.
**Affects:** Public tournament + org home page presentation on paid tiers only. **No price, plan-name, capacity-band, gate, or SKU change.** `PLAN_PRICING_FACTS.md` untouched — reconciled: nothing there (or in the inclusions log) records "no platform branding" as a sold paid inclusion, and this is compatible with `advanced_tournament_branding` (2026-07-11 G1 reframe), whose theming/custom-appName/branded-space inclusions are undiminished (the credit renders inside the org's theme).
**Handoff:**
HANDOFF → `/marketing` — final credit wording + ruling on whether it carries a quiet "Run your own tournament →" link or stands bare; verify no public copy (pricing, `/for-*`, branding feature page) promises "your brand only / white-label" in words that this credit would contradict (none found in the Facts doc during this log's reconciliation).
HANDOFF → `/billing` — **none.** No gate or plan-config change; plan-conditional presentation only.
HANDOFF → `/plan` — none needed; already scoped as WI-10 (Chunk C) in `docs/projects/archive/DESKTOP_PUBLIC_UX_PHASE1_PLAN.md` — **now unblocked** by this entry.

---

### 2026-07-30 — Budget starter: DECIDED. Structure only — the product never proposes a dollar figure; the full starter ships in one chunk
**Status:** **Decided** (owner, 2026-07-30 — ratifies the 2026-07-29 Proposed entry below; built as Coach Portal **chunk G** the same day)
**The two rulings:**
1. **D-G1 — STRUCTURE ONLY. The product never proposes a dollar figure.** The starter tells a coach **what** to budget for, never **how much**. The line, precisely: a number the **coach types** is their own and is fine — asking "roughly what does an entry fee cost you?" is legitimate, because they answer it. A number **the product supplies, prefills, or suggests** is not. Option (b) of the proposal — grounding suggestions in the platform's real tournament entry fees — was **considered and rejected**: costs swing hard by region, sport, age and level, and anchoring a coach low means they under-collect and a real family ends the season short. This binds ALL of Money: `budget_items.suggested_amount` stays NULL for every platform default, no numeric placeholders, no benchmark copy anywhere (including help docs). Reintroducing product-supplied figures requires a new entry here.
2. **D-G2 — the FULL starter in one chunk**, not the cheapest slice: the guided questions producing a real, editable starting budget **and** the clearly-labelled sample (a named fictional team, fenced, uncopyable — its invented numbers are the one sanctioned place dollars appear, ratified as build decision D1). The "ship the sample alone first" option was offered and declined.
**Build decisions ratified with it (owner, 2026-07-30, "I agree with all of your recommendations"):** sample carries fictional numbers behind a fence (D1) · five tap-only questions + the coach's-own-numbers ×N calculator (D2) · worksheet-as-preview, nothing writes until confirmed (D3) · lives on the empty Budget page + the Money hub anchor deep-links in (D4) · questionnaire retires once a budget exists, the derived "not in your plan yet" checklist is the permanent mid-season door (D5) · the sample is a permanent quiet reference (D6).
**Affects:** activation/retention on the paid tier only. **No price, plan-name, capacity-band, gate, or SKU change.** `PLAN_PRICING_FACTS.md` untouched; no pricing fact asserted by any starter or sample copy.
**Handoff:** `/marketing` — public copy may now say the Budget tool includes a guided starter, a standard checklist of what teams budget for, and a worked example; it may **never** promise suggested costs or benchmarks. `/billing` — none. `/plan` — chunk H (month-grid view, generalized payables, import/export templates) is the agreed follow-on, tracked in `PROGRAM_COACH_PORTAL.md` §1.1.
**Relates to:** the 2026-07-29 Proposed entry directly below (ratified as written, option (a) chosen).

---

### 2026-07-29 — Budget starter for first-season coaches: PROPOSED. Structure and a worked example, not invented dollar figures
**Status:** ~~Proposed~~ → **ratified 2026-07-30 at option (a) — see the Decided entry above** (kept for history per the no-delete rule)
**Proposal:** Build a **first-season budget starter** in the premium Coaches Portal. A coach answers a few plain questions (how many tournaments, roughly what each costs, any off-season training block) and lands on a real, editable starting budget — plus a clearly-labelled **sample** budget and sample budget-vs-actual so they can see what a finished one looks like before building their own. Tracked as **chunk G** in `docs/projects/active/PROGRAM_COACH_PORTAL.md` §1.1.
**Two constraints proposed as part of it:**
1. **Structure before numbers.** The volunteer coach's real question is *"what am I forgetting?"* — a missed umpire-fee or tournament-deposit line wrecks a season; being 10% off on a line does not. A checklist of what comparable teams budget for, with amounts left blank, is most of the value.
2. **Do NOT ship invented dollar figures.** Anchoring a coach low means they under-collect and finish the season short — a real harm to a real family, not a UX blemish. Real costs swing hard by region, sport, age group and competitive level.
**Rationale:** Budget is a **paid-tier feature** (the free Basic portal has a manual fee ledger only; a season budget, dues automation and budget-vs-actual are Premium). Making the paid tier's most intimidating surface approachable is an **activation and retention** play on a tier customers have already bought — not an acquisition claim, and not a reason to change what is sold. The gap is narrower than it first appears and that is what makes it buildable: **season rollover already carries a planned budget and fee template into year 2+**, so the coach facing a blank page is specifically the first-season one. It also extends two patterns the 2026-07-28 readiness review named as strengths to protect — the Money hub's always-name-one-next-action flow (which the review called the single best answer in the portal to feeling overwhelmed) and the Tryouts stage-by-stage flow (named the reference for explaining yourself to a first-timer) — rather than introducing a new idiom.
**⚠ THE DECISION THIS IS GATED ON — where suggested amounts come from.** Two honest options; the owner picks before any build:
- **(a) Structure only.** Ship the line-item scaffold with amounts blank. Zero risk of anchoring, ships soonest, leaves the "is this normal?" question unanswered.
- **(b) Ground suggestions in the platform's own data.** Tournament entry fees are real figures already in the system, so *"teams entering tournaments like yours typically pay $X–$Y per event"* is defensible, specific, and something no spreadsheet can tell a coach — a genuine differentiator. Costs more work and needs enough real data before it can say anything true.
A third option — inventing plausible-looking figures — is **rejected in this proposal** for the harm reason above, and should not be reintroduced without a new entry.
**Affects:** roadmap sequencing within the Coach Portal program (proposed slot: **after chunk A**, same surfaces, which should be good on a phone first). **No price, plan-name, capacity-band, gate, or SKU change proposed.** `PLAN_PRICING_FACTS.md` untouched — no pricing fact is involved, and none may be asserted by any starter copy. **Nothing customer-facing changes until ratified.**
**Handoff (all conditional on ratification — do nothing yet):**
HANDOFF → owner — rule on the gating decision (a) or (b) above. Nothing proceeds without it.
HANDOFF → `/plan` — **do not** write an implementation plan yet. Chunk G's shape is recorded in `PROGRAM_COACH_PORTAL.md` §1.1; it needs the gating decision, its own plan + PM brief, and approved mockups.
HANDOFF → `/marketing` — **no public copy may promise budget templates, suggested costs, or benchmarks** until this is ratified and built. If option (b) is ever chosen, any benchmark claim needs its own accuracy review before it appears in customer-facing copy.
HANDOFF → `/billing` — none. Budget stays where it is; this proposes no new gate.
**Relates to:** 2026-07-20 D2 Coaches Portal self-serve acquisition (the tier this would improve retention on); the 2026-07-28 premium portal readiness review (this is **not** one of its 85 findings — it is an owner-raised addition, recorded as such so a future reader does not go looking for it there).

---

### 2026-07-28 — Native mobile app: KILLED. The installed web app is the mobile strategy; no store build, no companion app
**Status:** **Superseded 2026-12-11** by "The store app goes ahead: today's product in a native wrapper…" (a store build now proceeds; this entry's refusal of a native rewrite and a second codebase is carried into that entry). Was: Decided (ratified by owner 2026-07-28 in conversation — "go ahead and kill the native mobile app and log it")
**Decision:** The **native/companion mobile app is killed.** The strategy brief (mission, level-of-effort, store path, MVP scope of Home-Today / scorekeeper view / alerts) is retired — **no implementation plan will be written and none is wanted.** The **installed web app (PWA) is the mobile strategy**, full stop. Revisit only via a *new* decision entry, not by anyone re-reading the old brief.
**Rationale:** The brief has sat unadvanced since early June while the installed web app absorbed essentially all of its intended scope: home-screen install, push notifications (confirmed delivering on production 2026-07-28), offline fan experience, and role-routed navigation via The Flip. A store build would add app-store review cycles, a second release train, platform fees, and per-OS QA — recurring costs paid out of a solo-dev capacity that has higher-value work queued (Coach Portal readiness, the Standings remodel, the January billing conversion). Nothing in the brief is currently unreachable on the web app. **This does not reverse the 2026-07-11 store-wrap decision** — that entry already made a store presence conditional on pre-agreed triggers and Android-first; this entry closes the *separate* "build a native companion app" track and makes explicit that no work proceeds absent those triggers.
**Affects:** roadmap, engineering capacity allocation. **No price, plan-name, capacity-band, gate, or SKU change. Nothing customer-facing changes.** `PLAN_PRICING_FACTS.md` untouched (no pricing fact involved).
**Handoff:**
HANDOFF → `/plan` — **do not** write a mobile-app implementation plan. The strategy brief is archived, not pending.
HANDOFF → `/marketing` — no public copy currently promises a native app; **do not introduce any**. "Install to your home screen" stays the mobile message.
HANDOFF → `/billing` — none.
**Relates to:** 2026-07-11 store-wrap on pre-agreed triggers, Android first (unchanged and still the governing entry for any future store presence); 2026-06-28 mobile app + public tournament discovery (already superseded by the 2026-07-11 unified-app decision — this closes its remaining native-app thread); 2026-07-11 unified app RATIFIED (one install identity — the PWA that absorbs this scope).

---

### 2026-07-28 — League & Club: the managed early-access cohort is WITHDRAWN; League is parked pending a full capability evaluation
**⚠ For the FREE League floor only: SUPERSEDED by 2026-11-19 "The free League plan is RETIRED for good…"** (it is not parked; it is gone).
**Status:** Decided (ratified by owner 2026-07-28 in conversation — "league is just overall not ready for production, you can remove this item and I will later start a project to do a full evaluation of the league capabilities once I finalize the coach portal work")
**Decision:** Four parts.
1. **The ~August 2026 managed early-access cohort is WITHDRAWN** (5–10 Club, 10–15 League under the Founding-Season comp). Not re-dated — removed from the roadmap. The 2026-06-22 entry that ratified it is superseded.
2. **League is parked as a whole.** It re-enters as a **full League capability evaluation**, owner-started, **after the Coach Portal work is finalised**. No launch decision is open meanwhile and no readiness/hardening work is scheduled.
3. **Availability is unchanged and stays unchanged:** League Plus, Club, and Club · Association remain **early-access / non-purchasable**; the **free League floor stays `Held` with its flag OFF in production**. Nothing is to be flipped while parked.
4. **The cohort shape is preserved as an input, not rejected.** 5–10 Club / 10–15 League, invite-only, founder-managed, under comp — that shape re-enters the future evaluation as a starting proposal if the capability clears the bar. *(Superseded 2026-11-18: the Club release is an open launch — see that entry.)*
**Rationale:** The 2026-06-22 decision made the open date contingent on a readiness checklist rather than the calendar; the checklist was written and **never walked**, so "is League ready?" has never had an evidence-based answer. What *is* known does not support opening: house-league in-season work was never started and carries live defects — most seriously, **waitlist/pending audiences silently email nobody while reporting a green "0 delivered" success**, provider failures are counted as sent, and there is no guardian dedupe, reply path, or rainout notification. A league admin cannot presently trust that a message reached parents, which alone makes the product unfit for a real season. Two further checklist dependencies (Billing & Accounting Coherence; Admin IA & Multi-Module Nav) are also unstarted, and **no Club has ever been provisioned end-to-end** through to a full coaching staff in populated portals. Parking is therefore consistent with the original ratification, not a reversal of it. Inventory preserved at `docs/projects/active/PROGRAM_LEAGUE_AND_CLUB.md`.
**Commercial consequences (recorded deliberately):**
- **The top of the ladder stays unvalidated.** Club $219 · Club · Association $379 · League Plus $89 remain untested against a single paying customer — precisely what the cohort existed to fix. Willingness-to-pay on the highest-ACV tiers stays a hypothesis, and the 2026-06-22 Club band/reprice/whole-staff decisions stay unvalidated with it.
- **Near-term acquisition narrows** to Tournament, Tournament Plus, and the Coaches Portal. The 2026-06-22 GTM decision (serve all club sizes via structure; focus acquisition on mid-size clubs) is **not reversed**, but its club-facing half is unexecutable while Club is unsellable — treat mid-size-club acquisition as **suspended, not abandoned**.
- **Club Repackaging is complete, live on prod since 2026-06-24, and currently sells to nobody** — built value, parked.
- **The January 2027 conversion gets simpler:** there is no League/Club early-access cohort to convert.
- **Facilitated payments** attaches to Tournament Plus, League Plus and Club (2026-07-28). Tournament Plus is unaffected; the League/Club attachment points move out with this park. No change to that decision.
**Affects:** GTM sequencing, roadmap, segment focus. **No price, plan-name, capacity-band, gate, or SKU change.** Reconciled against `PLAN_PRICING_FACTS.md` — **zero pricing drift**: the table already records League Plus / Club / Club · Association as non-purchasable early-access and the free League floor as `Held`. Only the *reason* for "Held" changes (parked, not awaiting imminent launch), trued in the Facts doc in this same unit of work.
**Drift catches (recorded per the /strategy drift duty):**
1. **Stale-by-implication:** `/pricing`, the home page, the comparison table, `/for-leagues`, and the org billing page all describe League Plus and Club as **"coming soon" / "available soon — express interest."** Dateless, so nothing is broken today, but "coming soon" decays into a false promise the longer the park runs. → `/marketing` to rule on how long it may stand.
2. **Genuine live contradiction, independent of this park:** the `/pricing` closing CTA reads *"League Plus, Club, **and the Coaches Portal** are coming soon — express interest to be notified."* The **Coaches Portal has been live for self-serve acquisition since 2026-07-23** (2026-07-20 decision D2; the Facts doc records it purchasable at $0 comp). The pricing page tells visitors they cannot yet buy something they can buy today. → `/marketing`, fix independently of the park.
**Handoff:**
HANDOFF → owner — start the **full League capability evaluation** once the Coach Portal work finalises; the defect inventory and dependency status are held in `PROGRAM_LEAGUE_AND_CLUB.md`. **One check while parked:** confirm no organization holds house-league access via a comp/override — League and Club are non-purchasable and the free-floor flag is off in production, so the communications defect should be unreachable, but a comped org would be exposed.
HANDOFF → `/billing` — **no action; explicitly do NOT flip.** League Plus / Club / Club · Association stay `early_access`; the free League floor flag stays OFF in production.
HANDOFF → `/plan` — the 2026-06-22 handoff ("define the ready-to-open go/no-go checklist + hardening scope") is **WITHDRAWN**. Do not schedule readiness or hardening work. The future evaluation is owner-initiated and will produce its own plan + PM brief.
HANDOFF → `/marketing` — (a) rule on how long "coming soon" may stand for League Plus and Club, and soften toward timeline-free interest capture if the park will run months; (b) **fix the pricing-page CTA that still lists the Coaches Portal as coming soon** — that one is wrong today.
**Supersedes:** **2026-06-22 — Open League + Club to managed early-access after a product-hardening sprint (~Aug 2026)** — its cohort shape survives as an input to the future evaluation; its open-date intent and `/plan` checklist handoff are withdrawn.
**Relates to:** 2026-06-22 League naming (free "League" / paid "League Plus" — unchanged; the parked rename work rides with the park); 2026-06-22 Club capacity bands + Club reprice to $219 + whole-staff-in-Club (all live in config, all still unvalidated against a real club); 2026-06-22 GTM mid-size-club focus (club half suspended); 2026-07-28 facilitated payments (League/Club attachment points move out); 2026-07-20 Founding Season (no League/Club cohort to convert in January).

---

### 2026-07-28 — Premium coach portal points standalone teams at the public /discover directory (Coach Portal Launch Batch 1, D4); discovery-directory project docs trued up to SHIPPED
**Status:** Decided (ratified by owner 2026-07-28 in conversation — batch decisions D1–D4 accepted at the recommendations, then "discovery should be live and not in planning… we should be good to point there. go ahead and log in strategy and go ahead with implementation, mockups approved")
**Decision:** The premium Coaches Portal team-Tournaments **empty state for standalone/workspace teams with no registrations** carries a secondary (ghost-styled) **"Browse public tournaments" CTA into the live `/discover` directory**. The primary action stays the how-registering-works guide; the directory CTA is deliberately secondary. The org-owned-team empty state does **not** point at the directory — its honest path is the org admin linking the registration. This is the first paid-portal surface that funnels coaches into the public directory.
**Rationale:** The directory is live on prod (2026-07-22 Unified Home bundle) with **opt-out listing** (see the 2026-07-22 discoverable-by-default entry), so it is a real, growing destination — and a standalone premium coach staring at an empty Tournaments page is precisely the "find an event to enter" moment. The funnel feeds the flywheel from both sides: coach browses → finds an org's event → registers (email-matched, auto-appears in their portal) → organizers see platform-side demand. Ratified as decision D4 of Coach Portal Launch Batch 1 (`docs/projects/archive/COACH_PORTAL_LAUNCH_BATCH1_PLAN.md`; owner-approved mockup artifact = binding spec, 2026-07-28).
**Drift catch (recorded per the /strategy drift duty):** `PUBLIC_TOURNAMENT_DISCOVERY_DIRECTORY_PLAN.md` + `_PM_BRIEF.md` still carried **"Status: Planning"** headers while the surface has been live on prod since 2026-07-22 (SSR + SEO, tournament-keyed, sitemap/robots, Event Settings toggle). Headers trued up 2026-07-28, including the opt-in→opt-out supersession already logged 2026-07-22. Full phase-checkbox reconcile + archive move of that plan = open follow-up (small, non-blocking).
**Affects:** coach-portal empty-state surface + a new cross-surface acquisition funnel; directory-project doc status. **No price, plan-name, capacity-band, gate, or SKU change; `PLAN_PRICING_FACTS.md` untouched (no pricing fact involved).**
**Handoff:**
HANDOFF → build (Coach Portal Launch Batch 1, in flight 2026-07-28) — implement per the approved mockup spec; in-product empty-state wording is owner-approved via that spec.
HANDOFF → `/docs` — coach tournaments help gains the "find events in the public directory" pointer for standalone teams (rides Batch 1's existing help-sync task).
HANDOFF → `/marketing` — none (no public/marketing surface changes; in-product copy covered by the approved spec).
HANDOFF → `/plan` — none (already planned + ratified inside Batch 1).
**Relates to:** 2026-07-22 tournaments discoverable by default (the supply base this funnel feeds); 2026-06-28 mobile app + public tournament discovery (directory as top-of-funnel — this adds a paid-portal on-ramp); 2026-07-27 pressure ladder (not implicated — paid-portal surface, and the CTA sells nothing).

---

### 2026-07-28 — Facilitated payments: the Q4 scoping questions are substantially PRE-ANSWERED by the owner-commissioned investigation; take-rate model resolved (margin-on-top, expressed as a market-band all-in rate); direct-charges architecture Proposed; tier attachment = OPEN owner ruling
**Status:** ⚠ **Family-pays amended 2026-10-25** (now the default of a club-wide choice; the club may pay the fee — "2026-10-25 — Who pays the processing fee is the club's choice…"). ⚠ **Point 6 (sequencing) superseded 2026-10-19** ("The Club release has NO date and includes payments processing…"); everything else stands, and house-league registration is now a named flow. · Mixed, deliberately: **take-rate MODEL resolution = Decided** (it executes the 2026-06-22 entry's own mandatory handoff, and the evidence leaves only one viable reading); **tier attachment = Decided** (ratified by owner 2026-07-28 via decision prompt — "tournament plus, club and league"); **money-flow architecture = Decided** (direction ratified by owner 2026-07-28 in conversation — "we go with the direct model, we never hold the funds"; counsel sign-off remains the hard launch gate confirming the regulatory reading); **rate number + rails + who-pays = Decided** (Option B rail-differentiated launch anchor, ratified by owner 2026-07-28 in conversation — "I agree with option B, log it"); **risk posture (payout holds / reserves / ToS) = Proposed** (locks at build with counsel input). Owner accepted the investigation report and directed the follow-through 2026-07-28 in conversation ("go ahead").
**Partly superseded 2026-11-04:** its counsel-gate clause — see "2026-11-04 — No lawyer is a launch gate". The rest stands.
**Decision:**
1. **Take-rate model (Decided — resolves the "~2.5% + $0.30" ambiguity flagged 2026-06-22):** FieldLogicHQ's take is a **margin layered into a market-band all-in rate charged on each transaction — NOT an all-in ~2.5%**, which is underwater on every card transaction (Stripe Canada base card cost confirmed live at 2.9% + $0.30 CAD). The verified market band for youth-sports registration processing (primary-source confirmed 2026-07-28): TeamSnap 3.25% + $1.50 · SportsEngine HQ 3.25% + $2.00 (atop a $69/mo sub) · Jersey Watch 3.5% + $1 · Tourney Machine 2.9% + $1 · RAMP "under 2%" org-absorbed (corroborated, not primary-confirmed). **Rate DECIDED (ratified 2026-07-28 — Option B, rail-differentiated launch anchor, recalibratable from real conversion/rail-mix data): cards 3.5% + $1.50 all-in · bank debit (ACSS/PAD) 2.5% + $1.00 all-in · family-pays default; the organizer always nets the full team fee.** The visible bank discount steers families to the profitable rail (on an $800 fee: card nets FieldLogicHQ ≈ $3.14, bank ≈ $14.00; a single-rate 3.25% + $1.50 anchor would net a structurally flat ≈ $1.20/txn on cards — full unit-economics table in the scoping plan §1). **Open riders on the number (implementation of it, not reopening it):** (a) fee displayed "+ GST/HST" vs tax-inclusive — accountant call with real margin stakes (tax-out-of-fee turns cards negative); (b) international-card (+0.8%) surcharge-or-absorb policy for US teams; (c) whether orgs may opt to absorb the fee (org-absorb override).
2. **Rails (Decided with the rate):** cards via Stripe (2.9% + $0.30 cost) **plus Canadian pre-authorized debit (ACSS/PAD) at 1% + $0.40 capped at $5.00** — on a $1,000 team fee that is ~$5 of cost vs ~$29 by card, so steering large fees to PAD is the margin engine at an unchanged all-in rate (trade-off: ~5-business-day settlement).
3. **Architecture (Decided — ratified by owner 2026-07-28: "we go with the direct model, we never hold the funds"; counsel sign-off remains the hard launch gate on the regulatory reading):** Stripe Connect **direct charges on organizer-owned connected accounts** (Express-style hosted onboarding; Stripe collects KYC), with FieldLogicHQ's take collected as an application fee. Chosen over destination charges because the Bank of Canada's marketplace guidance (Dec 2025) turns on whether funds ever land in an account the platform **owns or controls**: direct charges match the "not a PSP, no RPAA registration" scenarios; destination charges match the must-register scenario — and destination charges additionally make the platform eat every organizer's chargebacks. FINTRAC/MSB is a **separate regime with no on-point guidance** — unresolved either way. **Counsel sign-off remains the hard launch gate** (unchanged from 2026-06-22); briefing memo ready at `docs/projects/active/FACILITATED_PAYMENTS_COUNSEL_BRIEF.md`.
4. **Risk posture (Proposed):** payouts held until post-event (standard ticketing-industry practice; the tournament-cancelled-after-payout scenario is the classic blowup), rolling reserves on new organizer accounts, and three-party ToS making the organizer the merchant of record who owns refund/cancellation policy and indemnifies the platform. Fee shown before checkout (fee opacity is the market's #1 complaint theme — a differentiation opportunity, not just hygiene).
5. **Tier attachment (Decided — ratified 2026-07-28 via decision prompt):** payment processing attaches to **ALL PAID ORG TIERS — Tournament Plus, League Plus, and Club (incl. Club · Association)**. Free org tiers and the Coaches Portal (not an org product) are excluded. Rationale: the MVP flow (tournament registration) is a Tournament Plus surface; League/Club inherit for dues and league flows; the take-rate keeps the feature revenue-positive wherever enabled while preserving an upgrade reason for free-tier orgs. Recorded in `PLAN_PRICING_FACTS.md` as a Decided/not-yet-built line (same unit of work).
6. **Sequencing (unchanged, restated):** launch **H1 2027, after the Jan 2027 billing cliff** — the 2026-06-22 sequencing rationale stands. Building earlier is permitted; **launching** earlier requires amending this entry. Effort is bounded: MVP ≈ 3–4.5 weeks, full feature ≈ 6–10 weeks solo-dev+AI (workstream model in the scoping plan).
**Rationale:** Owner-commissioned 2026-07-28 investigation (8-agent research workflow + independent primary-source fact-check: codebase state, money-flow inventory, strategy record, Stripe Connect Canada pricing, competitor rates, Canadian compliance). Key inputs: zero in-app participant→org payment infrastructure exists (everything is manual bookkeeping + e-transfer instructions); the existing subscription-billing stack provides reusable patterns but no marketplace wiring; the Registration Command Center already computes payment status, so collected payments feed an existing surface. Full findings folded into `docs/projects/active/FACILITATED_PAYMENTS_SCOPING_PLAN.md` (updated 2026-07-28).
**Affects:** monetization-model detail and roadmap. **No price, plan-name, capacity-band, gate, or SKU change today; nothing customer-facing changes.** PLAN_PRICING_FACTS.md untouched by design — the rate and tier attachment enter the Facts doc in the same unit of work as their ratification, not before.
**Handoff:**
HANDOFF → owner — (a) ~~rule on tier attachment~~ **done 2026-07-28** (all paid org tiers); (b) book the fintech-counsel session using `FACILITATED_PAYMENTS_COUNSEL_BRIEF.md` (the long-lead item — RPAA/FINTRAC/ToS); (c) accountant confirmation that GST/HST applies to the platform fee.
HANDOFF → `/plan` — write the build plan + PM brief once counsel lands (Phase-0 decisions lock first; MVP slice = tournament registration fees feeding the Registration Command Center, hybrid with the manual mark-paid path; gate at the three paid org tiers).
HANDOFF → `/billing` — none yet (nothing built or gated). At build: Connect webhooks are a separate endpoint from subscription billing; the take-rate + tier gate enter `PLAN_PRICING_FACTS.md` + plan config in the same unit of work, then run the drift check.
HANDOFF → `/marketing` — none until launch nears; no public copy may promise payment collection before the counsel gate clears.
**Relates to:** 2026-06-22 facilitated-payments direction (this executes its scoping handoff early); 2026-06-22 Club capacity-bands ("later, payment volume" as a Club-size dimension — relevant to the tier-attachment ruling); 2026-07-20 Founding Season (the cliff the launch stays behind).

---

### 2026-07-27 — Knowing your game moved is FREE; the phone buzz is the paid part. Schedule-change alerts ride the existing follow system (confirms the 2026-07-06 fan-push decision covers coaches)
**Status:** Decided (ratified by owner 2026-07-27 in conversation — B2 planning decisions ◆Q/◆R/◆S accepted as recommended: "I agree with your recommendations") — **In part superseded 2026-12-11, for the moved-or-cancelled alert only**: that alert's phone buzz is now free to every signed-in follower on any plan (part 1's "push remains gated at Tournament Plus" and part 2's gate no longer cover it). The free in-portal notice, the no-ask rule (part 3) and the Tournament Plus gate on every other alert STAND. See "2026-12-11 — A moved or cancelled game alerts every signed-in follower…".
**Decision:** Three parts, governing Free Coach Portal **Phase B2 (coach alerts)** — none of which changes a price, plan name, capacity band, or SKU.
1. **The in-portal schedule-change notice is FREE on every plan, always (◆R).** When an organizer moves or cancels a game, the coach's own schedule inside the portal says so — on a free organizer's event exactly as on a Tournament Plus one. **Push notification remains gated at Tournament Plus; *being informed* is not gated at all.** The distinction: the paid feature is the buzz in your pocket, not the fact. A coach on a free event finds out when they open the app.
   - **Why this is a real decision and not a detail:** the first-tournament coach persona overwhelmingly enters **free** organizers' events, so "the organizer isn't on Tournament Plus" is the **common case**, not an edge case. Gating the in-app notice too would mean the portal *knows* a coach's game moved and deliberately says nothing — the single most corrosive thing the free tier could do to the "companion" positioning ratified 2026-07-25.
   - **Honesty requirement (binding):** where the organizer's plan means we can't send to a phone, the portal says so plainly and **does not aim an upgrade prompt at the coach** — the coach is not the party who could buy it. Pitching them would be both useless and a pressure-ladder breach.
2. **Schedule-change alerts ride the EXISTING follow system, not a new coach-only channel (◆Q) — and this was already decided.** `PLAN_PRICING_FACTS.md` carries a **Decided / not-yet-built** line from **2026-07-06**: *"Fan tournament-message push = Tournament Plus — new anonymous-fan push for organizer day-of messages **+ schedule changes** gates at `tournament_plus`."* **B2's hard half IS that item.** No new SKU, no new gate, no second capability: coaches ride the follow they already have, and **families following the same team are served by the same send**. A parallel coach-only channel was rejected — the org notification system is org-membership-shaped and free coaches have no organization, so it would need new plumbing *and* still leave families with nothing.
   - **Material re-base worth recording:** as of A3 (2026-07-27) **every signed-in free coach whose event is live is already following their own team at the account level** — the automatic team-highlight mirrors the follow to the account, not just the device. This was an unintended side effect, and it means the coach-reach half of B2 is largely already built. What's missing is that nobody has told them, and that **nothing in the product fires on a schedule change at all** — for coaches *or* fans.
3. **Alerts carry no ask (inherited, restated here for the build).** Per the pressure-ladder entry below, a schedule-change alert is a **service** message: no Premium mention in the push, the email, or the in-app notice.
**Rationale:** B2 was scoped as "coach alerts" and is really the platform's largest unclosed notification gap — a single-game edit currently notifies nobody at all, including a fan who deliberately followed the team and opted in. Framing it as one capability serving coaches and families (rather than a coach-tier feature) closes a bigger hole for less work and uses a gate that was already decided a month ago. Making the in-app half free is what keeps the free portal honest during Founding Season, when the acquisition funnel matters more than the gate. Full verification + sketches: `docs/projects/archive/FREE_COACH_PORTAL_EXPERIENCE_PLAN.md` (B2 RE-BASE section) and artifact `claude.ai/code/artifact/0b2839a8-5d32-437f-a7a1-e21cfa0c70a0`.
**Affects:** gating (one new **free** in-app behaviour; the push half uses the already-decided `tournament_plus` gate), positioning of the free Coaches Portal, and B2's build sequencing. **No price, plan-name, capacity, SKU, or new gate key.** Reconciled against `PLAN_PRICING_FACTS.md` — zero drift; the 2026-07-06 line already covers the paid half.
**✅ Operational blocker CLEARED 2026-07-28.** Android installed-PWA push had delivered nothing on production since 2026-07-04. The owner ran the self-serve **"Test this device"** diagnostic on prod and it **delivered successfully** — the channel works. (The 2026-07-04 diagnosis was that the break sat between server send and device delivery, i.e. configuration; whatever fixed it, prod push is now confirmed working end-to-end from a real device.) **B2.3 is unblocked.** Re-test before any release that depends on push, rather than assuming this result holds.
**Handoff:**
HANDOFF → owner — run **"Test this device"** on production (Account → Notifications) before B2.3 is built. Five minutes; determines whether this is a redeploy or a key-pair fix.
HANDOFF → `/plan` — B2 implementation plan + PM brief, in the accepted order: B2.1 (free, unblocked) → B2.3 (the send) → B2.2 (the panel) → the stale-reminder-email fix (◆S1) riding with B2.3. Carry the three undecided design inputs: **batching** (an organizer can move 20 games in 10 minutes — one message, not twenty), **horizon** (three weeks out vs two hours out), and a **privacy look** before the first *operational* push to a family-side follower.
HANDOFF → `/billing` — none. Confirm at build that the push half reuses the existing `fan_score_alerts`-family gate rather than adding a key; run the drift check.
HANDOFF → `/marketing` — at build only: the free-event "we can't send to your phone on this event" wording must state the limit plainly with **no upgrade CTA aimed at the coach**.
**Relates to:** 2026-07-06 fan tournament-message push = Tournament Plus (this confirms its scope covers coaches and schedules its build); 2026-07-27 pressure ladder (the no-ask rule alerts inherit); 2026-07-25 two-family model (the "companion" promise this protects); 2026-07-20 Founding Season Coaches Free (why the free half matters now).

---

### 2026-07-27 — The PRESSURE LADDER is promoted to a binding, centrally-recorded rule: the game weekend never sells. Free-portal ask surfaces enumerated; Free Coach Portal success criterion 6 corrected
**Status:** Decided (ratified by owner 2026-07-27 in conversation — B3 mockup decisions ◆L1 and ◆P1 accepted as recommended: "go ahead with your recommendations")
**Decision:** Three parts.
1. **The pressure ladder becomes a first-class, binding commercial rule and is recorded HERE for the first time.** Until today it existed only inside a project plan (`FREE_TIER_STRATEGY_PLAN.md` §D5, "in-portal pre-event surfaces stay pitch-free; the one earned ask is at the afterglow") and a code comment on the team Overview ("never on the tournament variant — game day stays pitch-free — locked"). That is why it was nearly broken by accident (see Rationale). **The rule: the Basic Coaches Portal never pitches Premium on a pre-event or game-day tournament surface. The tournament weekend is not an advertising surface.**
2. **Where an ask IS permitted — the complete, enumerated list** (this had drifted in practice and was written down nowhere central):
   - **The post-event afterglow** on the tournament record — **the one earned, pushed ask.** Free tier only; suppressed for a paying coach (the record is a shared surface across tiers).
   - **Team-tools pages**, via the quiet info-first shelf (never a pushed interstitial, never a modal): Roster · Schedule · Fees · Announcements · Overview · Explore, and **as of B3** the team Tournaments list at **2+ non-rejected entries**.
   - **Nothing else.** No pre-event tournament surface, no game-day surface, no live schedule, no chat.
   - **Chat is explicitly and permanently out of scope for upsell** — since the A2/A3 re-chrome the coach's chat is the app-wide Chat tab, shared with fans and with paying coaches. Any pitch there is an audience/tier leak, not merely a ladder violation.
3. **Free Coach Portal success criterion 6 is CORRECTED.** It targeted "≥2 natural Premium moments per tournament lifecycle" for the single-team persona. That target and the pitch-free promise cannot both be true, and chasing the number is what produced the game-day proposal. **Restated and accepted:** a coach who registers, plays and never opens team tools gets **ONE pushed moment** (the afterglow) plus **Explore permanently one tap away in the section tab row but never pushed at them**. Coaches who do open team tools meet the quiet shelf on the pages they actually use. Impressions are no longer a success measure for this program; **the measure is that the one ask lands at a moment of felt need, in language about what the coach just did.**
**Rationale:** B3's own plan section — written by the 2026-07-25 audit, before A2/A3/B1 shipped — proposed a Premium lineup pitch under the live schedule on multi-game days. It reached build planning before anyone noticed it contradicted a rule the product has deliberately kept since the Coaches Experience work. **A rule that lives only in a project plan and a code comment is a rule that gets broken by the next person who reads neither.** The owner's call was to hold the line and drop the pitch rather than grant an exception, on the reasoning that the moment it targets is the hour a coach is least able to act on anything, and that the clean weekend is a large part of why the free portal reads as a tool rather than a funnel. Founding Season ($0 through 2027-01-01) makes the trade cheap in 2026: the cost of a quieter funnel this season is a season of feedback, not revenue — which is the strategy already chosen. Full re-base evidence + the mockups carrying ◆K–◆P: `docs/projects/archive/FREE_COACH_PORTAL_EXPERIENCE_PLAN.md` (B3 section) and artifact `claude.ai/code/artifact/0a4a74e5-d07b-471c-a62b-325c8b751a23`.
**Reopening clause (binding):** the game-day / pre-event pitch may be revisited, but **only by amending this entry** — never by a component-level exception, a "just this once" flag, or a plan section that doesn't cite it. Any future plan proposing an in-tournament upsell must reference this decision and argue against it explicitly.
**Affects:** positioning and in-product monetization posture for the Basic Coaches Portal; the Free Coach Portal program's success criteria. **No price, plan name, capacity band, gate, SKU, or packaging change** — reconciled against `PLAN_PRICING_FACTS.md`, zero drift found.
**Handoff:**
HANDOFF → `/marketing` — none outstanding. B3's in-portal copy is already logged as the **2026-07-27 amendment** at the bottom of `PRICING_PAGE_COPY.md`, which also adds four verified claims to the approved coach upsell vocabulary: *assistant coaches with their own sign-in*, *season history across every event*, *playing time*, *team awards* (each checked against a shipped Premium surface before use). Future coach upsell copy draws from that vocabulary.
HANDOFF → `/billing` — none (no gate or price change). Note only: every B3 price/date line reads from the existing Founding Season promo gate, so no new pricing surface was created.
HANDOFF → `/plan` — when B2 (coach alerts) is planned, it inherits this rule: a schedule-change alert is a **service** message and must never carry a Premium ask, on any channel.
HANDOFF → owner — the ladder's enumerated ask-surface list above is now the reference. If a future surface wants an ask, it gets added here first, not shipped first.
**Relates to:** 2026-07-25 two-family experience model (the free portal as "tournament companion" — this is the commercial rule that keeps the companion honest); 2026-07-20 Founding Season Coaches Free (the $0 posture that makes the trade cheap in 2026); 2026-06-22 Coaches Portal packaging (untouched).

---

### 2026-07-25 — Two-family experience model: Basic Coaches Portal joins the CONSUMER app family ("tournament companion"); Premium Coaches Portal stays in the OPERATOR family ("team operations HQ")
**Status:** Decided (ratified by owner 2026-07-25 in conversation — "I agree with this, go ahead and run strategy") —
**superseded in part 2026-10-15** by "The free Coaches Portal wears the paid portal's shell at every width; the value
ladder is the season, not the chrome": the Basic portal's consumer chrome (owner rulings 2026-10-13 computer, 2026-10-15
phone) and the clause "the shell difference IS the value ladder". Tournament-weekend parity and Premium's operator shape
stand.
**Decision:** The platform's experiences consolidate from three navigation languages (public/consumer, admin, coach) to exactly **two families**, and the two coach tiers are deliberately split across them:
- **CONSUMER family** — fans + **Basic (free) Coaches Portal**. The free portal re-chromes into the one consumer app: the global consumer bottom nav (Home · Scores · Chat · Account) everywhere, a persistent event/team-style header carrying identity + the Flip control top-right (matching admin/live-site convention), and portal sections in a horizontally-scrolling top tab row (the same pattern the 2026-07-20 tournament-nav-merge decision established for public tournament pages). The free portal presents as a **lens over the tournament the coach signed up for**, inside the one app — not a separate third app. Feasibility verified in code before ratification: the consumer Chat tab already lists the basic-coach team room (same room-resolution path), and consumer Home already renders a "Coaches Portal" workspace card back to the team (direct link for single-team coaches).
- **OPERATOR family** — org admins + **Premium Coaches Portal**. Premium keeps (and leans into) the **workspace shape**: sidebar/desktop + operator bottom nav/mobile, grouped sections, admin conventions. It is **deliberately NOT consumer-chromed** — a ~14-section season tool doesn't fit a scrolling tab row, and the workspace form factor is part of what the tier sells.
- **Tournament-weekend parity is a standing rule:** the tournament-record surface stays **shared** between tiers (already one component), so every free-tier tournament improvement lands in Premium automatically. **The tiers differ in season tools, never in tournament experience** — coaches don't pay for a better game weekend.
- **Premium near-term = light touch, no rebuild:** when its nav is next touched, group the sidebar into domains (Team / Season / Money / Events / Insights / Comms); converge premium shell components with admin's over time so operators learn one language; add a one-screen "your team now has a workspace" narration at the upgrade moment.
- **Tier language for positioning:** free = **"tournament companion"**, Premium = **"team operations HQ"** — the shell difference IS the value ladder ("the same class of workspace the leagues run on").
**Rationale:** The free portal is the acquisition funnel (every public tournament registration creates one — Founding Season posture, 2026-07-20) and its 2026-07-25 UX audit found the mental-model mismatch ("I signed up for a tournament" vs a third standalone app), a third nav vocabulary, and per-page Flip placement drift as structural defects. Integrating it into the consumer app fixes those at the root, gives coaches Scores/Chat one tap away on game weekends, and lets the top-tab row absorb progressive feature disclosure without the bottom-nav slot budget. Keeping Premium operator-shaped preserves density for a genuinely operator persona AND converts the chrome difference into the cleanest upsell story the tiers have had; unifying both tiers into consumer chrome would flatten that story and cramp the season toolset. Full analysis + verified evidence: `docs/projects/archive/FREE_COACH_PORTAL_EXPERIENCE_PLAN.md` (audit 2026-07-25, 14-agent adversarially-verified + follow-up feasibility checks).
**Affects:** consumer + coach app IA and roadmap sequencing (free-portal shell integration becomes Phase A2 of the active plan; record-page regroup shifts to A3); positioning/tier language for `/for-coaches`, pricing coach card, and upsell surfaces (at build). **No price, plan-name, capacity, gate, or SKU change; no migration.** Basic/Premium naming canon unchanged.
**Handoff:**
HANDOFF → `/plan` — done same session: `FREE_COACH_PORTAL_EXPERIENCE_PLAN.md` + PM brief resequenced (A2 = consumer shell integration; A3 = record-page regroup) with the premium light-touch roadmap recorded as a later tranche.
HANDOFF → `/design` — log the two-family chrome ruling in the design decisions log (consumer family = event header + top tab row + global nav; operator family = workspace shell; Flip always header-right in both); the free-portal shell spec (header composition, tab row behavior, team-chat doorway on Overview) is a `/design` pass at A2 build.
HANDOFF → `/marketing` — at A2 build (not before): adopt "tournament companion vs team operations HQ" framing on `/for-coaches`, the pricing page coach card, and in-portal upsell surfaces; keep the "your free tools stay free" promise and Founding Season price lines intact. Naming canon applies.
HANDOFF → `/billing` — none (no gate/tier change).
**Relates to:** 2026-07-11 G1 one role-routed app (this completes its coach-facing half); 2026-07-20 global-nav-on-tournament-pages decision (the top-tab + persistent-global-nav pattern this extends to the coach team space); 2026-07-20 Founding Season Coaches Free (the acquisition funnel this experience serves); 2026-06-22 Coaches Portal packaging + bridge economics (untouched — inclusions and price unchanged).

---

### 2026-07-24 — Account model: "Verified Network" — open the membership axis, gate the ownership axis; amends the 2026-06-19 single-org decision
**Status:** Decided (ratified by owner 2026-07-24 in conversation — "let's go with your recommendation")
**Decision:** Resolve the owner-commissioned account-model deep dive (`docs/agents/strategy/ACCOUNT_MODEL_FREEDOM_ANALYSIS.md` + PM brief) with the **"Verified Network"** posture. The account model has two axes with opposite economics, and they get opposite rules:
- **Membership axis (CHEAP — belonging to / coaching across multiple organizations) → UNLIMITED and FREE.** Non-owner org membership, rep + assistant coaching, tournament coaching, and following are explicitly open across any number of orgs. This **codifies as an intentional rule what the code already largely ships** (rather than "multi-membership by exception"). The hard UX rule holds: a single-everything user never sees any multi-anything UI.
- **Ownership axis (EXPENSIVE — owning a 2nd real-org subscription or a 2nd Premium Coaches Portal) → ALLOWED BUT VERIFIED.** A light "tell us you run more than one organization" step gates it:
  - **During Founding Season ($0 comp, through 2027-01-01):** the step is a **non-blocking lead-gen form** — nothing is blocked; it gathers signal on who genuinely runs multiple orgs and keeps the manual January conversion queue tidy.
  - **Paid period (from 2027-01-01):** the step becomes an **approval that unlocks a real, full-price, self-serve checkout**, split by what's being bought:
    - **2nd REAL ORG** (two genuinely separate associations) → **approve-then-buy**: confirm it's a distinct entity, not one club splitting into cheaper tiers to arbitrage price, then self-serve purchase at full price.
    - **2nd PREMIUM PORTAL** (a coach with two teams) → **funnel-to-Club-first**: pitch the Club plan (whole coaching staff's portals included) and only sell the standalone 2nd portal if Club genuinely doesn't fit.
  - **Scale posture:** at current volume the "approval" is the owner reading an email; heavier verification tooling is deferred until volume justifies it (same threshold posture as the manual January conversion runbook, ~50 accounts).
- **ONE home org is unchanged.** Officials/scorekeepers are **excluded** from cross-org freedom (near-zero demand + officiating conflict-of-interest concern).
**Rationale:** During Founding Season everything is $0-comped and there is ~1 real prod org, so every freedom question is **revenue-neutral in 2026** — the only live cost of permissiveness is support complexity and a longer manual January queue. The membership axis is free (a role never bills) and is the referral network the 50→500 growth model runs on, so restricting it is all cost and no benefit. The ownership axis is where "more subscriptions = more money" is real **and** where cannibalization concentrates (a club splitting into two cheap tiers instead of one Club; a coach stacking standalone portals instead of the club buying Club). The verification step is cheap insurance that separates the genuinely-additive multi-association operator (welcome, full price) from tier-arbitrage (funnel to the bigger sale). Full evidence: a 186-agent workflow (evidence sweep + adversarial verify of 147 capability claims + option-package judging), adversarially verified.
**Affects:** account/identity model, packaging (a 2nd org / 2nd portal is a separate full-price subscription, verification-gated — no new SKU, no price change), positioning, roadmap sequencing, and the January-2027 conversion. **No plan-name, price, capacity-band, or existing-gate change.**
**Amends:** the **2026-06-19 "single-org by default, multi-membership by exception, ONE home org"** decision (auto-memory `decision_one_to_one_vs_multi_org`; not previously in this log — see drift finding A of the 2026-07-24 audit): membership multiplicity is now **explicitly open** (not "by exception"); ownership multiplicity is now **allowed-but-verified** (not soft-blocked). ONE home org and the separate free-vs-paid coach models are **unchanged**.
**Resolves:** the parked **one-Premium-portal-per-owner DB safeguard** (2026-06-19 "decision #2", PARKED) — **BUILD it**, on a **watch-only-during-promo → hard-enforce-at-January** timeline.
**Reinforces (does not reopen):** the **2026-06-22 Coaches Portal anti-cannibalization** economics (standalone Premium as a bridge to a Club sale) — the funnel-to-Club-first rule for a 2nd portal is the mechanism that honors it in the paid period.
**Handoff:**
HANDOFF → `/plan` — implementation plan + PM brief for: (a) the verification step (promo lead-gen form → paid-period approval-unlocks-checkout, one review flow reused for 2nd-org and 2nd-portal + cross-org head/paid coaching); (b) the funnel-to-Club-first flow at a 2nd-portal attempt; (c) the **fix-regardless-of-package bug bundle** — org-create wrongly blocking a portal-owning coach from creating their first real org; billing cancel/downgrade defaulting to the caller's home org instead of the invoking org; ungated `/api/league/create` second-org path; reinstate-after-suspend one-org loophole; cross-org head-coach promotion loophole; (d) prerequisites before opening portal multiplicity — bundle the doubled Coach Insights digest, add distinguishable Stripe receipts, add a minimal refund audit trail.
HANDOFF → `/billing` — build the one-Premium-portal-per-owner DB safeguard (watch-only → enforce at January); reconcile `PLAN_PRICING_FACTS.md` (add a "Decided / not-yet-built" line: 2nd org / 2nd portal = separate full-price subscription, verification-gated) in the same unit of work + run the drift check. No price/gate value change.
HANDOFF → `/marketing` — (at build, not before) the verification-step copy ("run more than one organization?"), the funnel-to-Club-first pitch at a 2nd-portal attempt, and **update the live pricing FAQ** ("If you run multiple associations, each one is managed as its own organization", `app/pricing/page.tsx`) to disclose that **each organization is billed separately** before multi-org is marketed. Naming canon applies.
HANDOFF → security/`/plan` — two support-tooling findings surfaced by the analysis and ratified for closure: the reset-password-link **impersonation vector** (a support-tier operator can establish a live session as any customer via the raw recovery link), and the **"Complete Transfer" cross-org write blast radius** (a support action on Org A can cancel Org B's subscription + suspend its members). Add a counterpart-org confirmation to Complete Transfer; stop surfacing the raw recovery link to the operator (email it) and/or add audit + forced re-auth.
HANDOFF → owner — notification-pause master switch stays **account-wide** for now (revisit if multi-org prevalence grows); January-2027 conversion stays **manual** until the comp cohort outgrows ~50; the `org_id = null` audit blind spot on account-wide support actions is logged for a later decision.
**Relates to:** 2026-06-19 identity decision (amended); 2026-06-22 Coaches Portal anti-cannibalization + Club whole-staff inclusion (reinforced); 2026-07-20 Founding Season Coaches Free ($0 comp cohort this gate governs during the promo); 2026-07-20 free-first follows (the following half of the open membership axis).

---

### 2026-07-22 — Tournaments are DISCOVERABLE BY DEFAULT (opt-out) — grow the discovery base
**Status:** Decided (ratified by owner 2026-07-22 in conversation — "just make tournaments visible by default")
**Status:** Decided (ratified by owner 2026-07-22 in conversation — "just make tournaments visible by default")
**Decision:** The public discovery directory ([/discover](../../../app/discover/page.tsx)) + in-app search flip from **opt-in to opt-out for tournaments**. A newly-created tournament **lists automatically**; the organizer hides an event by turning off the existing Event Settings → Tournament Overview "list in directory" toggle. The default for `tournaments.list_in_directory` changes `false → true` (mig 197). **No backfill** — existing tournaments keep their stored value (the two prod events are already listed; historically-unlisted events stay unlisted unless the organizer opts in). **Available on all plans (no tier gate)** — unchanged.
**Scope / guardrails (deliberately narrow):** Only **tournaments** change. **Organizations were already discoverable by default** (`is_discoverable`/`is_public` default true — unchanged). **Teams** stay findable **only through a listed tournament** (search exposes team NAME + event only, never rosters/PII — the existing `toPublicTeam` choke point holds). **Coaches' private team-workspace homes remain excluded** from discovery. A default-listed **draft** still does not surface until it goes active (the public-status gate `status IN ('active','completed')` still ANDs at query time). **No per-team hide** added (the event-level toggle covers a whole event).
**Rationale:** The working assumption is that most events want to be found, so defaulting to visible grows the /discover base — more fans finding events feeds the free-first acquisition/network-effect posture (the QR-at-the-diamond moment). Cost of the flip is near-zero given tiny current volume; the opt-out toggle is the privacy countermeasure, and no PII surface changes (public-data-only, unchanged visibility model).
**Affects:** Discovery directory reach; tournament create/settings default; in-app help copy that frames listing as "opt-in"; data dictionary (`tournaments.list_in_directory`). **No price, plan-name, tier, or gate change.**
**Handoff:**
HANDOFF → `/docs` — update the in-app help that describes the directory as an organizer **opt-in**; reframe as **listed by default, toggle off to hide** (tournament/discovery help guide).
HANDOFF → `/marketing` — only if any public/marketing copy frames directory listing as opt-in ("list your event in the directory"); reframe to default-on + hide control. No new claims.
HANDOFF → `/billing` — none (no gate/tier change).
HANDOFF → release — mig 197 is **DEV-only / prod-pending**; apply to prod before promoting the code (commit `db1a81a1`).
**Relates to:** 2026-07-19 org discoverability predicate (orgs already default-discoverable — this extends the same posture to tournaments); 2026-07-20 free-first follows (discovery + follow are the two halves of the free-first acquisition loop).

### 2026-07-20 — Free-first follows for ALL entity types: tournament + organization follows need no account (Unified Home Phase 6)
**Status:** Decided (ratified by owner 2026-07-20 in the Phase 6 mockup round — "lock it in")
**Decision:** The device-first, no-account follow model teams have always had **extends to both new Phase 6 follow types**: a fan can follow a **whole tournament** or an **organization** with one tap, signed out, stored on the device — exactly like team follows. Sign-in is a **benefit nudge, never a wall**: an account adds cross-device sync and (per the unchanged 2026-07-14 decision) score alerts. Device follows render on the signed-out Home/Scores exactly as device team follows do; the existing **explicit claim-on-sign-in offer** ("add this device's follows to your account?") extends to all three entity types — never silent merging. **Supersedes the Phase 6 plan's "account-only for v1" recommendation** (plan §4 updated same day). The owner **explicitly declined the all-account alternative** (requiring an account for team follows was rejected as too much re-architecture of the shipped device/pin system) — the my-team pin and device team follows work exactly as today. Boundaries kept: alerts remain account-only; a device tournament/org follow never seeds a my-team pin (independence is mockup Round F6, pending its own ratification); org-follow eligibility reuses the Phase 2 org-search predicate.
**Rationale:** One legible rule a fan can hold — "follow anything free; sign in to make it travel" — restoring the consistency the mixed model broke (an account gate for events beside no-account team follows read as arbitrary; owner flagged it on the rev-1 mockups). Extends the validated free-first acquisition posture (free-app conversion strategy): the QR-at-the-diamond moment stays frictionless for events, the thing casual fans most want to follow. Anonymous follows are public-data-only — no PII/PIPEDA surface. Accepted trade: anonymous follows stay invisible to any future organizer-facing follower counts (already true for teams); the sign-in nudge is the countermeasure.
**Affects:** Consumer follow UX (Phase 6 mockup artifact `d6a7c08b` rev 2 is the free-first spec); **no price, tier, plan-name, or gate change; no migration expected**.
**Handoff:**
HANDOFF → `/plan` — reflect free-first in the Phase 6 implementation plan + PM brief once the mockup round is fully ratified (F1–F6; in flight in the same session). Plan §4 account-only line already corrected.
HANDOFF → `/marketing` — at build (not before): follow-button + nudge copy (sign-in framed as sync + alerts benefit, never a requirement; tournament-scoped follow language per the 2026-07-18 entry's rider) and the extended claim-offer wording.
HANDOFF → `/billing` — none (no gate change; alerts gating untouched).
**Relates to:** 2026-07-18 two-tier follow model (this executes its Phase 6 layer); 2026-07-14 account-scoped fan alerts (**unchanged** — this does NOT reopen anonymous alerts); 2026-07-06 / 2026-07-11 G2 free-follow legibility posture (extended to new entity types); 2026-07-19 org discoverability predicate (reused as org-follow eligibility).

### 2026-07-20 — Founding Season extends to Premium Coaches Portal ($0 until 2027-01-01); Coaches Portal goes LIVE self-serve; January 2027 conversion = manual runbook; team-gate drift resolved deliberately
**Status:** Decided (ratified by owner 2026-07-20 in conversation — "whatever we have to do, I want the premium coaches portal free until January 1st")
**Decision:** Four-part package. **(D1)** The **Premium Coaches Portal ($29/mo · $290/yr, one team) joins the Founding Season promo: $0 until 2027-01-01**, self-serve. This is a **promo, not a repricing** — the $29/$290 list price stands, remains the visible anchor everywhere ("Free until Jan 1, 2027 — then $29/mo"), and is what post-promo billing anchors to. This **knowingly pauses for 2026** the 2026-06-22 "keep the $29 standalone — do not cannibalize the Club bridge" economics; the bridge (standalone Premium until your org joins Club, then included) resumes at promo end. **(D2)** The **Coaches Portal goes live for self-serve acquisition now**: Basic (free) via the `/start` "Coach a team" door, Premium (comped) via the comp enrollment path — superseding the "still in development / not customer-ready" routing gate (audit 2026-07-20 confirmed the free portal is fully built: roster, schedule, fees, announcements, chat, tournament history all functional org-less). Launch flips ship **together** (door + $0 upgrade + copy + gate reopen) at Phase 3 of the build plan. **(D3)** **January 2027 conversion for the entire 2026 comp cohort (orgs + coach workspaces) is a manual, owner-executed runbook** — mass email (fall card-on-file window Oct 1–Dec 31), then per-account convert/downgrade/cancel by hand in January. Automated conversion (Founding Season Phase 4C) stays deferred; revisit only if the cohort outgrows hand-conversion (~50+). **(D4)** The discovered **`plan_gating.team='live'` drift on prod** (checkout accidentally chargeable at $29 since mig-065 seed + live Stripe prices 2026-06-02; zero sales) is resolved **deliberately: close to early-access immediately** (platform-admin change-request workflow, dev decision may lag for testing convenience), **reopen intentionally at the Phase 3 launch as the $0 comp path**.
**Rationale:** Owner's 2026 objective is **users on the platform giving feedback, not revenue** — free pricing honestly frames the beta feel and lets the product iterate without customers feeling they paid for something unfinished. Volume is tiny (1 org / 2 free tournaments as of today), so manual January conversion is cheap and automation is premature. The drift close removes the risk of someone paying $29 days before the same thing becomes free. Full verified problem inventory + build plan: `docs/projects/archive/FOUNDING_SEASON_COACHES_FREE_PLAN.md` (+ PM brief); audits = two 2026-07-20 ultracode workflow runs, adversarially verified.
**Affects:** Promotions (PLAN_PRICING_FACTS.md Promotions section + Premium Coaches Portal purchasable status), coach acquisition funnel (`/start` card, `/for-coaches`), billing surfaces + campaign/transactional emails that state $29 or "coming in 2027", plan gating (`team` key), January ops. **No list-price, plan-name, or capacity change.**
**Handoff:**
HANDOFF → `/plan` — done: `FOUNDING_SEASON_COACHES_FREE_PLAN.md` + PM brief (Phases 0–4).
HANDOFF → `/billing` — Phase 1 fix (SetupIntent card-only save replacing the mischarging trial-checkout "Add payment method"); Phase 3 comp enrollment path (`platform_override` + null subscription id) + gate reopen; immediate: close `plan_gating.team` on prod.
HANDOFF → `/marketing` — at Phase 3 launch (not before): `/for-coaches` coming-soon → live free framing, "$0 until Jan 1, 2027 — then $29/mo" price lines, spotlight_coaches_org/coach + spotlight_full_picture email updates, comp variant of the team-workspace welcome email. Naming canon (Basic/Premium Coaches Portal) and express-interest pattern apply.
HANDOFF → owner — (a) execute the prod gate close via platform-admin change requests; (b) Stripe production smoke test remains a HARD prerequisite before any real January charges (deadline Dec 31, tracked in STRIPE_PRODUCTION_SMOKE_TEST_TODO.md).
**Relates to:** 2026-06-22 Coaches Portal packaging (bridge economics **paused for 2026, not superseded**); Founding Season promo entry in PLAN_PRICING_FACTS.md (extended, same end date + runtime constants); 2026-07-11 G1 (one app — unaffected).

### 2026-07-20 — Global app nav persists on public tournament pages at EVERY tier; no plan-gated hide (Unified Home IA — Phase 5, tournament nav merge)
**Status:** Decided (ratified by owner 2026-07-20 via decision prompt) · **Superseded in part by 2026-10-18 "In-app
chat PAUSES"**: the global nav persists on every tier, without its Chat tab while chat is paused.
**Decision:** On public tournament pages (`/{orgSlug}/{tournamentSlug}/*`), the global consumer nav (**Home · Scores · Chat · Account**) will be **persistently present on every plan tier** — free `Tournament` through `Tournament Plus` — with **no dial-back, no plan-gated hide, no per-org opt-out**. The tournament's own pages move into a horizontally-scrolling top tab row under its branded header; the global bar stays as an always-present bottom (mobile) / top-strip (desktop) app-identity layer. Restraint for branded events is **cosmetic only** — the global bar renders **platform-neutral** (a thin, quiet, dark utility strip; only its active tab borrows the tournament's accent colour), **never** re-skinned to the org's brand and **never** removed for paid tiers. Existing paid branding is **unchanged**: `advanced_tournament_branding` (custom theme/logo/hero/name across the whole tournament page) remains a Tournament Plus feature; this decision only makes the **platform-neutral global nav** universal, layered around — not replacing — the branded space.
**Rationale:** The largest, most-branded events draw the most **one-time visitors**, who are the platform's best conversion targets into a retained, signed-in app user (the tournament-visitor → follow → chat → account loop). Gating the global bar away from paid/branded events would strip the acquisition loop from exactly the **highest-value traffic** — the opposite of the intent. A persistent, platform-neutral bar is consistent with a promise already made and priced under **G1 (2026-07-11)**: all tiers get the same one-app-shell treatment; organizers were told their event lives as a **branded SPACE inside the one app**, not a separately-badged product. The white-label promise is protected by keeping the bar visually quiet/neutral (it reads as "the app," like GameChanger's own app chrome around a team-branded header), not by hiding it. Full design + rationale in `docs/projects/archive/UNIFIED_HOME_TOURNAMENT_NAV_MERGE_PLAN.md` + PM brief; source = 2026-07-20 12-agent nav-unification analysis.
**Affects:** consumer app IA / roadmap sequencing (a new Unified Home Phase 5, sequenced after the in-flight Phases commit + owner-test); positioning of what every tier gets on the shared app shell; **no price, plan-name, capacity-band, or gate change**; no migration; `advanced_tournament_branding` Plus gate **unchanged**.
**Handoff:**
HANDOFF → `/plan` — done: `UNIFIED_HOME_TOURNAMENT_NAV_MERGE_PLAN.md` + PM brief exist (Phase 0 = mobile vertical-space budget + mockup approval gates code).
HANDOFF → `/billing` — none (no gate/tier change; confirm at build that the global nav is NOT wired to any plan-feature flag — its universality is the decision).
HANDOFF → `/marketing` — none now. IF the pricing/branding copy ever describes the tournament page as fully white-label, add a light clarifier that a quiet platform nav is always present (the branded SPACE promise, not a chrome-free product). Not a copy change to make today.
HANDOFF → `/design` — the visual/interaction spec (neutral-bar skin, active-tab accent tint, "Overview" landing-tab rename, supersession of the "never two nav bars stacked" rationale) is logged separately in the design decisions log.
**Relates to / reinforces:** 2026-07-11 G1 (one role-routed app; branded SPACE inside one shell — this extends that promise to the in-app nav layer), 2026-07-18 two-tier follow model + logged-out Chat preview (same Unified Home IA program; no follow/chat semantics change — chrome only).

### 2026-07-19 — Fan-search org discoverability REUSES the existing `is_discoverable` flag (one switch, no new column); tournament/team-search vs org `is_public` interaction left open (Unified Home IA — Phase 2 search)
**Status:** **Decided** — (a) reuse of `is_discoverable` ratified by owner 2026-07-18 via a build-kickoff decision prompt; (b) the `is_public`-vs-directory interaction ruled 2026-07-19 (**keep as-is — per-tournament opt-in stands**, see below). Both now Decided.
**Decision:** The new fan-facing Home search for **Organizations** reuses the **existing `organizations.is_discoverable` flag** (bool, default-on, already live on dev+prod) rather than introducing a new `list_in_directory` org column. This makes org **fan-search visibility and the coach→org link-picker visibility ONE switch, not two**, and Phase 2 ships with **no database migration**. The org-search eligibility predicate = `is_discoverable AND is_public AND account_kind≠team_workspace AND plan_id≠team AND subscription_status≠canceled` (a strict superset of the `/{orgSlug}` public page's own notFound gate, so a search hit never resolves to a dead link). There is currently **no admin UI** to toggle `is_discoverable` (it defaults on for every real org); an org-facing opt-out control is a possible future fast-follow, not built this phase. Team search is scoped strictly to `list_in_directory` tournaments (name + event only, no PII).
**Rationale:** The DB house-rule schema check (decide column existence from live snapshots, never the plan) found `is_discoverable` already exists and already encodes "real, publicly-findable org" — the plan §3d had proposed a *new* column in apparent ignorance of it. Adding a second, near-identical visibility flag would invite drift (an org discoverable in one surface but not the other) and is redundant. Reuse also auto-excludes team-workspace shadow orgs (already provisioned `is_discoverable=false`). Owner picked reuse over "add the column as planned" and over "route to /strategy first." Full context in `docs/projects/archive/UNIFIED_HOME_IA_REDESIGN_PLAN.md` §3d (updated) + `memory/project_unified_home_redesign.md`.
**`is_public`-vs-directory ruling (Decided 2026-07-19, owner via decision prompt): KEEP AS-IS — the per-tournament opt-in stands on its own.** The tournament + team directory/search keys on **per-tournament `list_in_directory`** (+ status + canceled-org exclusion) and deliberately does **not** gate on org-level `is_public`. So an org that sets `is_public=false` (hiding its org home page) but leaves a tournament `list_in_directory=true` keeps that tournament — and its accepted team names — appearing in Browse and search. Rationale: no PII is exposed (event/team names + dates are already public via the tournament's own explicit opt-in), and the per-tournament toggle is the more deliberate, specific signal — letting an unrelated org-level switch silently override it would surprise organizers who intentionally listed one event. The two flags stay orthogonal by design: org `is_public` = "do I publish an org home page?"; tournament `list_in_directory` = "should people discover this specific event?" No clarifying-note UI was added (owner chose the plain keep-as-is option, not keep-as-is-plus-note). **NO code change** — this ratifies the existing (and now team-search-inherited) behavior.
**Affects:** consumer search behavior + org discoverability posture; **no price, tier, plan-name, or gate change**; no migration; **no code change** (both rulings preserve current behavior).
**Handoff:**
HANDOFF → `/plan` — none needed (Phase 2 built; plan §3d + §4 already updated to reflect the reuse).
HANDOFF → `/billing` — none (no gate/tier change).
HANDOFF → `/marketing` — none now; IF a future org-facing "hide my org from discovery" opt-out UI is built, its copy must make clear the one switch governs both fan search and the coach link-picker.
HANDOFF → owner — RESOLVED 2026-07-19: the `is_public`-vs-directory question was ruled keep-as-is (per-tournament opt-in stands). Nothing pending.
**Relates to:** 2026-07-18 two-tier follow model (same Unified Home IA program; Organizations search is the near-term surface, org *follows* remain the deferred Phase 6 layer).

### 2026-07-18 — Two-tier follow model: tournament-scoped team follows now; persistent "Teams" follow layer later (Unified Home IA)
**Status:** Decided (ratified by owner 2026-07-18) · Teams-phase composition (rep-team foundation, parent chat shape) = **Proposed** only, gated on the G3 PIPEDA/CASL review
**Decision:** Following is split into two distinct product concepts. (1) **Following a team IN a tournament** (today's only follow type) is a **tournament-scoped** relationship: it governs that tournament's pages (highlighted scores, my-team surfaces) and that event's notifications. On the redesigned app Home it presents **under a Tournaments section as a tournament card** — the followed team is the card's context line, and tapping in lands on the team's experience inside that tournament. It does NOT get a standalone cross-event team card. (2) **Following a Team** (future layer) is a **persistent** relationship with a durable team entity — schedules and scores across events, and eventually parent chat — shipping as its own later phase. Proposed (not yet ratified): build that persistent entity on the existing rep-team structure rather than a new model. Anything family/chat-facing in the Teams layer remains behind the G3 compliance preconditions.
**Rationale:** Keeps v1 honest about what a follow means today (tournament entries are ephemeral; no season-continuity entity exists) instead of shipping a confusing hybrid, while reserving a clean richer "Teams" concept that matches the GameChanger mental model parents already have. Resolves two redesign blockers (no season entity, no canonical cross-tournament team URL) by product definition rather than new architecture. From the 2026-07-18 unified-home analysis (12-agent workflow); full design in `docs/projects/archive/UNIFIED_HOME_IA_REDESIGN_PLAN.md`.
**Affects:** consumer app IA/roadmap sequencing (Home's Following section is tournament-first now; Teams + Organizations sections slot in later); no price, tier, gate, or plan-name change; fan-alert gating (2026-07-14 entry) unchanged and account-scoped as decided.
**Handoff:**
HANDOFF → `/plan` — done: `UNIFIED_HOME_IA_REDESIGN_PLAN.md` + PM brief (Phase 6 = whole-tournament/org follows; Phase 7 = gated Teams layer, to be scoped in its own plan when reached, incl. ratifying the rep-team foundation).
HANDOFF → `/marketing` (at build, not before) — follow-action copy on tournament pages should read as tournament-scoped so users aren't surprised the follow isn't a permanent team subscription; naming pass needed when the Teams layer arrives to keep the two follow types legible.
HANDOFF → `/billing` — none (no gate change).
**Relates to:** 2026-07-11 G1 (one role-routed app), 2026-07-11 G3 (family-layer preconditions bind the future Teams/parent-chat phase), 2026-07-14 (account-scoped fan alerts — unchanged).

### 2026-07-18 — Logged-out Chat surface = static illustrative preview only; member-only read posture unchanged
**Status:** Decided (ratified by owner 2026-07-18) · **Superseded in part by 2026-10-18 "In-app chat PAUSES"**: the
permanent Chat tab and its signed-out preview go while chat is paused; the member-only read posture stands.
**Decision:** Chat becomes a permanent, always-visible tab in the consumer app nav (same nav shape signed-in and signed-out), and the pre-signup/logged-out (and signed-in non-member fan) state shows a **static, illustrative preview only** — a clearly fictional sample conversation plus dual-audience value pitch — **never real chat content**, in any form (no redacted feeds, no live counts, no real names). The member-only read posture at the data layer is deliberately unchanged: room content remains visible exclusively to authenticated room members. Fan-facing copy must not imply fans get team chat access (parent chat stays behind the G3 review). A report-a-message flow ships in the same release as the tab (owner decision, same date).
**Rationale:** Achieves both goals of the owner's nav vision (stable nav shape; the social layer visibly marketed pre-signup) without expanding the privacy posture of youth-sports conversations beyond what members consented to, and without touching the G3 PIPEDA/CASL boundary. Making member content publicly readable would be a consent + compliance expansion no nav redesign should decide.
**Affects:** what's visible pre-signup (acquisition surface framing); no change to the existing `tournament_chat` plan gate, pricing, or tiers. Any future proposal to gate *inbox visibility* (vs posting) by plan routes back through `/strategy` first.
**Handoff:**
HANDOFF → `/marketing` (at Chat-tab build) — the preview state's pitch copy (coach-framed + organizer-framed CTAs per the established dual-audience pattern; must not promise fan/parent chat).
HANDOFF → `/plan` — done: Chat tab phase in `UNIFIED_HOME_IA_REDESIGN_PLAN.md` (inbox aggregator, preview states, report-a-message, self-mute).
HANDOFF → `/billing` — none (gate unchanged).
**Relates to:** 2026-07-11 G3/G4 (family/parent chat preconditions — untouched by this decision).

### 2026-07-17 — Player Development privacy sign-off (D2 gate): CONDITIONAL — existing tryout consent accepted for coach-authored development data, two conditions attached
**Status:** Decided (conditional) — ratified by owner 2026-07-17 via decision prompt
**Decision:** The existing guardian consent model (mig-164: PIPEDA data-collection / CASL email / eligibility, captured once at **public tryout submission**) is accepted as **adequate for coach-authored player-development data** — free-text focus areas + notes, numeric measurables + notes, evaluation sessions, returning-player continuity links, and carry-forward decisions. This clears the D2 gate that has blocked prod promotion of the Player Development feature (Coaches Portal Phase 3). **Two conditions ride with the sign-off:** (1) add a **one-line transparency notice** in the org/privacy terms stating coaches may keep player-development records — a NOTICE, not a new consent checkbox/gate; (2) the **player-PII retention/purge policy** (already spun out as its own TODO, D3) is a **committed fast-follow** — development notes currently have no deletion window; resolved soon after ship, not a hard blocker for promotion.
**Rationale:** The **organization is the data controller** and coaches are its authorized operators; keeping skill-development notes is a normal, expected coaching purpose — not behavioural profiling, no new sensitive category (medical stays in its existing separate field), no third-party sharing, no automated decisions about a child. The design already minimizes exposure: coach-only visibility, **no parent-facing surface**, the continuity-links table stores **FK pointers only (never a copy of guardian PII)**, and the printable summary is generated **client-side + hand-delivered** (no server storage, no share link). **Gap acknowledged:** mig-164 consent is tryout-submission-only, so it does not reach (a) players an admin adds directly to a roster (no tryout signup → no consent row) or (b) ongoing coach development notes over a season — the transparency notice (condition 1) closes the reasonable-expectation gap without a new gate. Consistent with the standing PIPEDA/CASL-review posture on the family layer (2026-07-11 G3 preconditions).
**Affects:** roadmap sequencing (unblocks the prod-promotion bundle of migs 189–192 for Player Development, alongside the separate D6 `/marketing` copy pass, in progress); org privacy-terms copy (one added line); retention/compliance surface (D3 follow-up now load-bearing).
**Handoff:**
HANDOFF → `/marketing` — place the one-line development-records notice in the org/privacy terms copy (brief: coaches may keep player-development records — focus areas, measurements, evaluation notes — visible to the coaching staff only; state it plainly, no legalese, consistent with the no-surprise-use posture). Companion to the in-progress D6 tone pass on the match banner + carry banner + printable summary.
HANDOFF → D3 retention/purge project (via `/strategy` + `/db`, existing TODO) — development notes/measurables + continuity links must gain a retention window; this sign-off makes that follow-up load-bearing rather than optional.
HANDOFF → `/release` — the D2 privacy gate is now CLEARED (conditional); the Player Development prod bundle (migs 189+190+191+192, apply in order) may promote once the D6 copy pass lands and the privacy-terms notice is in place.
**Relates to:** 2026-07-11 G3 (PIPEDA/CASL-before-build precondition on the family layer — same compliance discipline, narrower scope here since Player Development is coach-only with no parent surface).

### 2026-07-14 — Fan score alerts require a signed-in account; anonymous alert opt-ins retired (following stays account-free)
**Status:** Decided (ratified 2026-07-14, owner-selected via decision prompt)
**Decision:** Receiving fan push alerts (game live/final scores, event news) now **requires a signed-in FieldLogicHQ account**. The one rule: *anyone can follow teams and watch live scores — no account; alerts are what signing in gets you.* Alert preferences are **account-level** (one "Followed teams" card on the unified Account → Notifications page — global toggles across all followed teams), never device-level: signed out, **no alert settings exist anywhere**, only a single consistent "Sign in to get score alerts" pitch. The **anonymous device-only alert opt-in path is retired for new opt-ins** at Slice 3 ship (existing anonymous opt-ins ≈ zero on prod; no migration program). **Anonymous following/browsing stays permanent and untouched** (locked Slice 1 posture). The **Tournament Plus gate on fan push is unchanged**; the G2 "alerts not offered by this event" legibility commitment is satisfied by one line on the notifications card naming the free-tier event(s).
**Rationale:** (1) **UX integrity** — the dual device+account model created two parallel settings stores; owner identified the trap (sign in, turn alerts off, an invisible device-level setting keeps notifying). One store makes that structurally impossible. (2) **Account-ladder strategy** — "get score alerts" is a materially stronger account-creation hook than "your follows travel," and account growth feeds the family/chat layers (G3/G4). (3) **Simplicity** — no signed-out settings surface, no merge semantics, smaller build. (4) **Pre-revenue timing** — zero real anonymous-alert usage means the marketed "no account needed for alerts" behavior can be retired at no migration cost, same logic as G1's icon retirement. Trade-off accepted: one extra step (sign-in sheet) at the field-side moment of highest intent.
**Affects:** delivery/identity architecture for fan push (account-routed); the shipped help copy "No fan account is required — alerts are tied to that person's device" (drift at build time, not today — current copy stays accurate until Slice 3 ships); the follow-time sign-in sheet's pitch copy; **no price, tier, plan-name, or gate change**.
**Handoff:**
HANDOFF → `/marketing` (at Slice 3 build, same unit of work) — update the fan-alerts help sections + FAQ (`lib/help-content/tournaments.tsx`) from "no account needed, per-device" to the one-rule framing; sign-in sheet copy leads with alerts as the benefit; keep "following free, no account" accurate and prominent.
HANDOFF → `/billing` — none new (Plus gate unchanged); at build, the G2 drift check now verifies the gate on the **account** path only (anonymous path retires).
HANDOFF → `/plan` — done: `UNIFIED_APP_PHASE2_SLICE3_BRIEF.md` rev 3 is the approved shape; plan doc Phase 2 item 6 updated.
**Amends:** [2026-07-11 G2] (gate + legibility reconfirmed; the "anonymous AND account-linked" dual-path enforcement language no longer applies — one account path) and the [2026-07-06] fan-push entry's anonymous-device framing (opt-in/revocable/operational-only posture carries over, now account-scoped).

### 2026-07-11 — Unified app RATIFIED: one install identity; per-tournament branded app icons RETIRED (G1)
**Status:** Decided (ratified 2026-07-11) — **in part superseded 2026-11-03** (the custom app name and the hero are retired; the iOS icon tail is finished): see "Tournament branding is a logo, colours and type"
**Decision:** FieldLogicHQ ships **ONE role-routed app** with **one install identity**. **Per-tournament install identities are retired** — a tournament no longer installs as its own home-screen app; the scorekeeper install merges into the same identity. Organizers keep a **branded SPACE inside the one app** (theming, hero, custom name — the existing `advanced_tournament_branding` Plus feature) plus the **QR/deep-link on-ramp**: scanning a tournament's QR opens (or installs) the one app straight into that event. Owner confirmed 2026-07-10 there are **zero paying customers** and exactly **one unpaid test account** uses the branded icon → **no grandfathering or migration program**; existing installs orphan with a soft "get the new app" prompt.
**Rationale:** Root-cause fix for the owner's multi-app pain (a team in 3 tournaments = 3 icons); the only app-store-compliant shape (Apple 4.2.6's compliant example is literally "an event app with separate entries for each client event"; 4.3(a) bans per-team binaries; Google Play mirrors); matches the market leaders that solved this exact problem (GameChanger one-app directory; LeagueApps no-login tournament discovery). From the 2026-07-10 app-strategy investigation (16-agent workflow: recon + market research + 4 architectures + 3-judge adversarial panel) — full plan at `docs/projects/archive/UNIFIED_APP_CONSUMER_LAYER_PLAN.md` (+ PM brief + journey mockups linked there).
**Affects:** packaging **framing** of `advanced_tournament_branding` (keeps theming/appName/branded space + QR on-ramp; loses the "your own installable app icon" claim — a copy-only change at build time, **no price/tier/feature-key change**); PWA/install architecture; roadmap sequencing (unblocks the plan's Phases 0–3).
**Handoff:**
HANDOFF → `/plan` — done: `UNIFIED_APP_CONSUMER_LAYER_PLAN.md` Phases 0–1.
HANDOFF → `/marketing` (at Phase 0 build, not before) — reframe the App-Icon branding copy ("your own branded space in the app + your own QR/link", never "your own app"); the in-app help line describing the custom home-screen icon (`lib/help-content/tournaments.tsx`) must be updated in the same unit of work as the Phase 0 build. No live drift today — the current copy stays accurate until the build ships.
HANDOFF → `/billing` — none (no gate/price change; `advanced_tournament_branding` key unchanged).
**Supersedes:** the 2026-06-28 "Mobile app + public tournament discovery" **Proposed** entry — direction upheld, ratified, and extended (that entry's status is updated below).

### 2026-07-11 — Fan push stays Tournament Plus; follow UI must make the gate legible (G2)
**Status:** Decided (ratified 2026-07-11) — reconfirms 2026-07-06 — **Amended by [2026-07-14]: alerts now require a signed-in account (anonymous alert path retired); the legibility state lives on the unified notifications card** — **In part superseded 2026-12-11**: a moved or cancelled game alerts every signed-in follower on any plan; scores, bracket alerts and the organizer's day-of messages stay Tournament Plus (see "2026-12-11 — A moved or cancelled game alerts every signed-in follower…").
**Decision:** All fan push (scores, schedule changes, day-of messages — anonymous **and** the new account-linked follows) stays gated at **Tournament Plus**, unchanged. New commitment: **following and browsing are free everywhere and never blocked**; on free-tier events the follow UI shows an explicit **"alerts not offered by this event"** state so the gate reads as organizer value, not fan punishment — and never silently swallows notifications.
**Rationale:** The unified follow feed makes the Plus fan-push pitch stronger ("follow anywhere, real alerts"), so the two-week-old halo-feature gate is kept intact rather than given away with the new account layer.
**Affects:** no gating/price change; a UI contract for the unified-app plan's Phase 2.
**Handoff:** → `/billing` (at Phase 2 build) enforce the Plus gate on **both** push paths (anonymous device subscriptions and account-linked follows) — one gate, two channels; drift check per the Facts doc. → `/marketing` (near ship) fan-notifications framing per the 2026-07-06 entry.
**Relates to:** 2026-07-06 fan-push entry (reconfirmed, annotated below).

### 2026-07-11 — Parent/guardian deferral NARROWLY reopened: verified family + team chat + practice visibility approved (G3)
**Status:** Decided (ratified 2026-07-11) — narrows the 2026-06-30 deferral — **AMENDED 2026-08-01: the "~5 family accounts per player" cap is superseded by the two-tier entry (guardians ≤2 per player; family followers are team-scoped and uncapped); the verification on-ramps are refined to parent-initiated + coach approval (no public search); safeguarding preconditions unchanged**
**Decision:** *(⚠ 2026-08-01: the **team chat membership** limb below is CLOSED — family chat was CUT; chat stays coaches/admins only. The ~5-per-player cap was already superseded by the two-tier entry, which sets guardians ≤2 per player. Verified family links, practice visibility, the verification on-ramps and the safeguarding preconditions all STAND.)* Approve exactly this slice of the family layer: **verified family relationships** (approval-gated, capped ~5 family accounts per player, no self-claim for young age groups), **team chat membership** for verified family, and **practice-schedule visibility** for verified family. Two verification on-ramps land in ONE status: **coach-approved** (tournament teams — request + approval queue in the coach's portal, registration-email match as an assist) and **registration-email auto-verify** (league/club — the org already knows the parent; they registered and paid). **Still deferred:** RSVP, athlete/parent season portfolio + habit tracker, athlete self-report check-ins, and broader family-communication surfaces — those await their own decision as originally scheduled.
**Safeguarding + compliance preconditions (bind the build):** family-visible team channels only — **no unsupervised 1:1 adult–minor DMs**; staff delete-with-visible-notice moderation; **PIPEDA/CASL review + consent capture before Phase 4 build starts**.
**Rationale:** This is the slice the unified-app strategy needs (parents in chat + practice schedules = the retention/network layer), it's the smallest possible reversal of the deferral, and the league/club auto-verify insight makes it far cheaper than the deferral assumed. The rest of the deferred family surface stays deferred.
**Affects:** roadmap (unblocks unified-app plan Phase 4 scoping), identity scope (a verified-family relationship exists; still no general "athlete user" class), compliance surface.
**Handoff:** → `/plan` — done (plan Phase 4). → legal review before build (Canadian privacy counsel checklist). → `/billing` per the packaging entry below.
**Supersedes (narrows):** part of the 2026-06-30 "Defer parent/guardian/athlete USER accounts" entry (annotated below); the rest of that deferral stands.

### 2026-07-11 — Family-feature packaging: chat basics with ANY coach portal; practice visibility + richer family features ride Premium (G4)
**Status:** Decided (ratified 2026-07-11) · org-purchased "fan pass" = **Proposed** only · **⚠ PARTIALLY SUPERSEDED 2026-08-01 — the "family team-chat basics with ANY coach portal" clause is VOID: family chat was CUT entirely (see the 2026-08-01 family-chat entry). No tier gets it, because it is not being built. The reconciliation this note previously called for is moot, not pending. The REST of this entry — practice visibility + richer family features ride Premium, no new SKU, no per-family fee — STANDS.**
**Decision:** When the verified-family layer ships: **family team-chat basics are included with ANY coach portal** (Basic/free or Premium) — the parent network is the growth loop, don't starve it. **Practice-schedule visibility to family + richer family features are a Premium Coaches Portal inclusion** ($29/mo standalone; included for the whole staff under Club per 2026-06-22) — a concrete, parent-visible reason for a coach to upgrade. **No new SKU, no price change, no per-family fee.** An **org/organizer-purchased "fan pass"** (season-long unlock of premium fan features for a whole event/community — GameChanger Team Pass analog, $239–449/season there) is logged as **Proposed** only, to evaluate after the unified-app plan's Phase 2 ships and real follow data exists.
**Rationale:** Balanced growth + revenue: free chat spreads the app through parents; the practice-schedule unlock converts coaches. Mirrors the market split (GameChanger keeps messaging free and monetizes content) without giving away the whole layer.
**Affects:** Premium Coaches Portal inclusions (Facts-doc change log updated), family-feature gating at Phase 4.
**Handoff:** → `/billing` (at Phase 4 build) gate practice-schedule visibility + richer family features at the premium-coach entitlement; leave family chat basics ungated across portals; reconcile `PLAN_PRICING_FACTS.md` + `lib/plan-config.ts`/`lib/plan-features.ts` in the same unit of work and run the drift check. → `/marketing` (near ship) frame as an included Premium benefit, consistent with the "no per-player fees" posture (2026-06-29 tryout bundling).
**Relates to:** 2026-06-29 tryout/eval bundling (same no-per-unit-fee posture); 2026-06-22 whole-staff-in-Club.

### 2026-07-11 — Store-wrap on pre-agreed triggers; Android first, one listing (G5)
**Status:** Decided (ratified 2026-07-11) — **in part superseded 2026-12-11**: the triggers and "Android first" no longer govern (both stores go ahead together, see "2026-12-11 — The store app goes ahead…"). **"ONE listing, never per tournament or per organization" STANDS.**
**Decision:** The store wrap happens when **any pre-agreed trigger fires** — (a) a sales prospect/customer asks for App Store presence, (b) recurring iOS push-reliability complaints, (c) premium coaches show daily-use habits — not on a calendar date. Sequence: **Android first** (TWA/Bubblewrap — near-zero code, reuses existing web push, Play $25 one-time); **iOS via Capacitor** (real native push) **only** on the push-reliability or credibility trigger (Apple $99/yr + Mac build + cert maintenance). Always **ONE listing** under the FieldLogicHQ account (aggregator model) — per-tournament/per-org listings are permanently foreclosed by store policy.
**Rationale:** Firms the 2026-06-28 "wrap on a trigger, not a date" principle into a concrete, pre-agreed trigger list so the store step becomes a checklist, not a debate. Cost/benefit per the 2026-07-10 investigation's store-policy research.
**Affects:** roadmap sequencing (unified-app plan Phase 6).
**Handoff:** → `/plan` — done (plan Phase 6). No `/marketing`/`/billing` action until a trigger fires.
**Relates to:** the 2026-06-28 entry's item 3 + cost notes (superseded/absorbed by this ratification).

---

### 2026-07-07 — Bulk "Rain delay" (shift-the-day) TOOL gates at Tournament Plus (automation = paid; manual + banner stay free)
**Status:** Decided (ratified 2026-07-07)
**Decision:** The bulk **Rain delay / "shift the day"** tool — pick a day (today or an upcoming day) and **move and/or cancel that day's remaining games in one atomic action**, with an optional prefilled announcement + notify hand-off — becomes a **Tournament Plus** feature, gated in the **same capability family as the auto-schedule generators** (`auto_schedule` / `playoff_generator`). This gates the **bulk scheduling automation** (the one-tap day shift/cancel), **not** the ability to communicate a delay. It is **distinct from — and complementary to — the 2026-07-06 fan-push decision** below: that entry gated *who gets pushed* (anonymous-fan push at Plus); **this gates the bulk scheduling tool itself.**
**Guardrail (day-of safety stays free — consistent with 2026-07-06):** a free Tournament org can still handle a rain delay, just not in one tap. Free keeps: **rescheduling/cancelling games one at a time** (manual, already free), **posting the free pinned rain-delay banner** on the public schedule (via the free Communication tool — "announcements free" per 2026-06-22), and the **free coach/staff email**. Only the *bulk convenience* (act on a whole day at once) is Plus. The locked Rain-delay entry doubles as a **contextual, compact game-day upgrade prompt** (blueprint-blue "Tournament Plus" framing per /design — never amber/danger).
**Rationale:** Extends the platform's established **"manual = free, automation/bulk = Plus"** line — single-game add + manual bracket build are free; the round-robin + bracket **generators** are Plus. A one-tap bulk day shift is squarely automation, so it sits on the paid side and groups cleanly with the generators under one "Tools" menu (a coherent paid "power tools" set). Because free retains a complete manual path + the free banner, nothing safety-critical is removed. **No price change** — packaging/gating only, reusing the existing Tournament Plus tier.
**Affects:** packaging/gating (what Tournament Plus includes among the schedule tools), the Schedule-page IA (Rain delay grouped with the generators + a game-day upsell chip), positioning (Plus "power tools" story). **No price, plan name, or capacity change.**
**Handoff:**
HANDOFF → `/billing`
- Gate the bulk Rain-delay tool at **`tournament_plus`**, reusing the generator feature family (add a key like `bulk_reschedule` / `day_of_ops`, or reuse `auto_schedule` — implementation choice). Gate **BOTH** the server bulk-reschedule endpoint (403 for free, like the generators' plan gate) **AND** the UI entry point (locked chip / menu item → upsell). Reconcile `lib/plan-config.ts` / `lib/plan-features.ts` / `PLAN_PRICING_FACTS.md` in the same unit of work and run the drift check. **Do NOT gate** the pinned-banner/announcement or manual single-game edit — those stay free.
HANDOFF → `/marketing` (later, near ship — not yet)
- Fold "one-tap rain delay / shift the day" into the Tournament Plus schedule-tools benefit (alongside the generators). Keep it accurate that free can still reschedule manually + post a rain-delay banner + email coaches; Plus adds the one-tap bulk shift. Do not write surface copy until the gate ships.
HANDOFF → `/design` (done)
- The locked-chip + upsell visual treatment is already set (blueprint-blue "Tournament Plus" prompt, non-punitive; lime reserved for the one primary action) — from the 2026-07-07 Schedule-page reorg /design pass.
**Drift check:** required at `/billing` wiring time — `PLAN_PRICING_FACTS.md`'s schedule-tools/automation gating line must gain the bulk Rain-delay tool at Plus, matched to `lib/plan-config.ts` / `lib/plan-features.ts`. No numeric/price drift (no price change).
**Relates to:** the **2026-07-06** fan-push-at-Plus decision (same project, complementary — that gated the push *channel*, this gates the bulk *tool*); the existing `auto_schedule` / `playoff_generator` Plus gates (the automation line this extends); the **2026-06-22** "announcements free, communications workflow paid" split (the free-banner path the guardrail leans on); the `RAIN_DELAY_DAYOF_OPS_PLAN.md` build.

---

### 2026-07-06 — Fan tournament-message push gates at Tournament Plus (keep the fan-push line intact)
**Status:** Decided (ratified 2026-07-06) — **Reconfirmed 2026-07-11** with a UI-legibility commitment for the unified-app follow UI (see [2026-07-11 G2 entry]) — **In part superseded 2026-12-11**: the schedule-change half (a moved or cancelled game) is free to every signed-in follower; day-of messages stay Tournament Plus (see "2026-12-11 — A moved or cancelled game alerts every signed-in follower…").
**Decision:** Gate the **new fan tournament-message / schedule-change push** at **Tournament Plus** — the **same tier as the existing `fan_score_alerts`** — rather than including it in the base **Tournament** tier. Treat all anonymous-fan push (scores + schedule changes + organizer day-of messages) as **one bundled capability on one side of the line**, not a per-category tier split. Net: Tournament Plus's fan-push feature broadens from "fans get score alerts" to "fans get a full notification channel — scores, schedule changes, and your day-of messages," which *strengthens* the Plus story rather than giving the halo feature away. Mechanically this is either broadening `fan_score_alerts` to cover the new categories or adding a sibling gate at the same `tournament_plus` tier — a `/billing` implementation choice; the strategic ruling is **same tier as fan score alerts**.
**Why not base tier:** (1) **Consistency** — the product already draws its fan-push line at Plus; a scores=Plus / messages=free split is confusing to communicate and awkward to build. (2) **Monetization** — `fan_score_alerts` is explicitly coded as "the signature halo feature"; the anonymous-fan phone push is the one visible fan-facing "wow" that pulls free→Plus, and pre-revenue we don't weaken it. (3) **Base tier is not left mute on day-of safety** — on free Tournament the organizer can still **post the rain-delay banner** (pinned site post → public schedule + `/news`, and public live scores already refresh free), and the **basic all-team email announcement to coaches is already free** (per the 2026-06-22 "announcements free, communications workflow paid" split). So the safety-critical audience — coaches/teams physically running the event — is reachable on base; what Plus adds is pushing to **anonymous fans' phones**, which is the premium fan-experience layer we already decided sits at Plus. The only thing gated away from base is fan *convenience* push, not the ability to communicate a delay.
**Considered and set aside:** a "one free safety category" carve-out (push a single *event-cancelled/weather* category free on base, mirroring the free basic-email floor). Rejected for launch — it forks the clean bundle, adds gate complexity, and pushing to anonymous fans is a different channel from emailing your own coaches. Revisit only if a real base-tier customer asks.
**Anti-spam / CASL posture (folds in Open Decision #6):** Anonymous-fan push is **opt-in device push, not email**, so CASL commercial-electronic-message rules don't directly bind day-of *operational* messages. Guardrail: keep it **opt-in, per-tournament, revocable (disable in-app), and rate-limited**, and restrict the channel to **tournament-operational** messages (scores, schedule, day-of notices) — **not** marketing. Any *promotional* push to fans would need a separate consent review before it's built; not in scope here.
**Affects:** packaging/gating (what Tournament Plus includes for the fan experience), positioning (Plus fan-halo story), and the interim build assumption in `RAIN_DELAY_DAYOF_OPS_PLAN.md`. **No price, plan name, or capacity change.** Not yet reflected in `PLAN_PRICING_FACTS.md`/`lib/plan-config.ts` — do so only on ratification + build.
**Handoff:**
HANDOFF → `/billing` (on ratification, when the feature is built)
- Gate fan tournament-message / schedule-change push at **`tournament_plus`** (broaden `fan_score_alerts` to the new categories, or add a sibling gate at the same tier — do not gate below Plus). Reconcile `PLAN_PRICING_FACTS.md` (the "Public fan experience" gating line) + `lib/plan-config.ts`/`lib/plan-features.ts` in the same unit of work and run the drift check. Add the opt-in / revocable / rate-limit / operational-only guardrails.
HANDOFF → `/marketing` (later, near ship — not yet)
- Re-frame the existing "fan score alerts" Plus benefit as a broader **fan notifications** channel (scores + schedule changes + day-of messages). Keep it accurate that base Tournament can still post a public rain-delay banner and email coaches; Plus adds the push-to-fans layer. Do not write surface copy until `/plan` defines the surface.
HANDOFF → `/plan`
- Interim build assumption in `RAIN_DELAY_DAYOF_OPS_PLAN.md` (reuse the `fan_score_alerts` tier) is **consistent with this recommendation** — no rework if ratified. Hold the base-tier banner + free coach-email path as the base-tier day-of story.
**Relates to:** the existing `fan_score_alerts` Plus gate ("signature halo feature") and `targeted_tournament_announcements` (already Plus); the 2026-06-22 "announcements free, communications workflow paid" split (the base-tier free-comms floor this leans on); the 2026-06-28 mobile-app / fan-experience direction (fan push is the premium fan layer).

---

### 2026-06-30 — Defer parent/guardian/athlete USER accounts; Coaches Portal builds coach-facing value first
**Status:** Decided (ratified 2026-06-30) — **NARROWED 2026-07-11:** verified family links + team chat + practice-schedule visibility are carved out and approved (see [2026-07-11 G3 entry]); RSVP, season portfolio/habit tracker, athlete self-report, and broader family-comms surfaces **remain deferred** as originally scheduled.
**Decision:** FieldLogicHQ will **not** add a parent/guardian/athlete **user class** (logins/accounts for families or players) to the Coaches Portal in the near term. All parent/athlete-user-facing work is deferred and revisited as a **dedicated decision at the END of the Coaches Portal Tryouts & Evaluation project** ("how do we incorporate parent users to the platform"). Until then the roadmap builds **coach-facing value only** — Phase 2 tryout suite + Phase 3 development tools, none of which need parent accounts. Specifically deferred to that decision: the pre-game attendance RSVP (Phase 1.2), the athlete/parent season portfolio + habit-streak tracker (Phase 4), athlete self-report arm-care check-in (Phase 5), and the family communication surfaces. **Exception:** the tryout-registration **consent gate (Phase 1.1) proceeds standalone** — it is a live-PIPEDA compliance fix (the public form already collects minors' PII without consent), needs no accounts, and is unrelated to the parent-user question.
**Rationale:** A parent/athlete user class implies a large new user population + an identity/auth/PIPEDA/notification expansion (guardians have no app identity today — they are email-only) that isn't warranted yet. Sequencing coach value first captures the near-term ROI (tryouts, evaluation, development tooling) at zero new-user cost and lets the parent-user question be decided deliberately once the coach product is proven, rather than incurring user-scale + compliance burden up front. Owner ruling 2026-06-30, after the Phase 1 code investigation showed the family-facing items (RSVP) are where the new-user cost concentrates (and that guardians are not push/in-app reachable without building identity).
**Affects:** roadmap sequencing (defers a user class + a feature cluster), product scope (Coaches Portal stays coach/staff-identity only near-term), and indirectly platform identity/auth + PIPEDA surface. **No pricing/packaging/gate change.**
**Handoff:**
HANDOFF → `/plan`
- Hold the parent/athlete-user deferral as a standing scope boundary for Coaches Portal planning. The Tryouts & Evaluation plan + Phase 1 plan already reflect it (1.2 paused; 1.1 proceeds standalone; Phase 2/3 coach-facing = active focus). Schedule a dedicated "parent/athlete users on the platform" scoping decision at the end of the project.
**Relates to:** the 2026-06-29 Coaches Portal scope decisions (no play-by-play; aggregation upload-only; tryout/eval bundled into Premium); the separate-models coach-portal architecture (free basic vs paid rep) + the noted future "account-per-free-coach" option; the 2026-06-25 Premium Coaches Portal cancel-only exit decision.

---

### 2026-06-29 — Tryout & Evaluation suite is bundled into the Premium Coaches Portal (no per-player fee)
**Status:** Decided (ratified 2026-06-29)
**Decision:** The full tryout & player-evaluation suite — candidate check-in/bib, blind scoring, configurable rubrics, multi-evaluator scoring, ranked roster decisions, offer/release comms — and the broader development/engagement features on the Coaches Portal roadmap are **included in the existing Premium Coaches Portal at no additional charge** ($29/mo per team standalone, or included for a club's whole coaching staff under Club). **No per-player fee, no per-tryout fee, no separate add-on, no new plan, no price change.** Lone open packaging sub-question: whether the compliance/audit export (consent log) leans Club-tier — default is keep it all-Premium unless the owner wants a Club hook. (Price points themselves are unchanged and remain governed by `PLAN_PRICING_FACTS.md`.)
**Rationale:** Bundling **is** the competitive wedge. Every dedicated tryout/evaluation tool monetizes per-player ($4–$10/player/yr — TeamGenius, SkillShark) or standalone (~$799/yr — Rizzler); a 60-player club pays $240–$600/yr elsewhere and **$0 incremental here**, on a tool that also runs their roster, lineup, schedule, and accounting. A per-player or add-on surcharge would discard that advantage and tax the exact coach-adoption loop the portal is built on. Logged so no future chat re-introduces a per-player tryout charge. From the 2026-06-29 4-pass Coaches Portal brainstorm + owner ratification.
**Affects:** packaging/inclusions (what the Premium Coaches Portal includes), positioning (bundled-vs-per-player stance). **No price/plan/capacity value changes.**
**Handoff:**
HANDOFF → `/billing` (when a tryout/eval phase is built)
- Gate the suite to the Premium Coaches Portal plan (no per-player meter, no add-on SKU); reflect the inclusion in `PLAN_PRICING_FACTS.md` + `lib/plan-config.ts` in the same unit of work; run the drift check. Resolve the consent-log Club-tier sub-question with the owner.
HANDOFF → `/marketing` (later, near ship — not yet)
- Frame tryout/evaluation as **included** in the Premium Coaches Portal; lead with "no per-player fees" as the explicit contrast vs per-player competitors. Do not write surface copy until `/plan` defines the surface.
**Relates to:** the 2026-06-22 "whole coaching staff included in Club / retire per-team meter" + "$29 standalone" decisions (this extends the same bundled posture to tryout/eval); the two 2026-06-29 Coaches Portal scope decisions below (no play-by-play; aggregation upload-only); the active `COACHES_PORTAL_TRYOUTS_EVAL_PLAN.md` + PM brief.

---

### 2026-06-29 — Coaches Portal stays operations-first: no live play-by-play / scorekeeping product line
**Status:** Decided (ratified 2026-06-29)
**Decision:** FieldLogicHQ will **not** build a live scorekeeping / play-by-play (per-at-bat, per-pitch) logging surface in the Coaches Portal. Consequently the entire **pro-analytics tier that depends on play-by-play data is OUT of scope** for now — explicitly: Quality At-Bat %, situational/RISP & count splits, opponent scout cards, win-probability "game story" graphics, auto-written post-game narratives, and the proactive "coaching pulse" regression-alert digest. The Premium Coaches Portal competes on **coaching operations + tryouts/evaluation + player development/engagement**, not in-game stat capture. All planned Coaches Portal roadmap work is chosen to avoid play-by-play: the active **Tryouts & Evaluation** project (Phases 1–2) and the planned Phases 3 (roster/development), 4 (engagement/retention), 5 (pitcher safety — pitch-*count* per outing only, not pitch-by-pitch).
**Rationale:** A scorekeeping/analytics capability is a **different product identity** (it competes with GameChanger, not TeamSnap), depends on sustained per-at-bat data discipline that **volunteer coaches won't reliably maintain** on a phone mid-game, and is a months-long platform bet. A 4-pass multi-agent brainstorm (2026-06-29: tryout/eval ideation → premier-suite "wow" scan → owner-filtered consolidation) confirmed every premium-analytics "wow" feature sits on a play-by-play foundation the product deliberately won't build. Owner ruling: stay operations-first; the higher-confidence value (run tryout day, evaluate players, track development, drive engagement) needs none of it. **No pricing/packaging/gate change** — this is a product-scope and roadmap-sequencing boundary.
**Affects:** roadmap sequencing (defines what Coaches Portal phases are/aren't built), product identity/positioning (operations + development, not analytics). No price/packaging/gate values change.
**Handoff:**
HANDOFF → `/plan`
- Treat "no play-by-play / scorekeeping surface" as a **standing scope guardrail** for all Coaches Portal planning. The active `docs/projects/archive/COACHES_PORTAL_TRYOUTS_EVAL_PLAN.md` (+ PM brief) already reflects it; future phase plans (P3–P5) must stay within it. Pitcher safety (P5) is **pitch-count-per-outing**, not per-pitch logging (the optional pitch-arsenal charting idea, which would need per-pitch entry, is flagged optional/out unless a pitching-coach audience asks).
**Relates to:** the 2026-06-29 user-upload-only stat-aggregation decision below (the *only* sanctioned path to "our own metrics" given no play-by-play); the 2026-06-25 Premium Coaches Portal separate-models / cancel-only decisions; the 2026-06-28 "premium coach is a section in the one app" decision.

---

### 2026-06-29 — Cross-platform stat aggregation is user-upload-only (no vendor contracts near-term)
**Status:** Decided (direction + constraint; the feature itself is **parked**, not scheduled) — ratified 2026-06-29
**Decision:** The future vision of FieldLogicHQ **aggregating a player's stats from other platforms and producing our own metrics** is **parked** (not now). When pursued, the **near-term path is coach-initiated upload of data the coach already owns** — i.e. a CSV the coach exports from a tool they already pay for (GameChanger, Blast, Pocket Radar, etc.) and uploads to us. That path needs **no vendor contract** because the coach owns the export. **Live API integrations with those vendors (which require contracts) are a deliberately later, bigger step — not the first move.** Established fact behind the constraint: **there is no free third-party source of a specific youth player's stats** (that data lives inside paid tools); the only genuinely free public datasets are **pro-league** stats, useful solely as generic benchmark/reference lines, never per-player youth data.
**Rationale:** Aggregation is the credible long-term answer to "produce our own stats" **without** building play-by-play (see the decision above), but live integrations carry contract, cost, and dependency risk that isn't warranted pre-scale. User-initiated upload captures most of the value at near-zero partnership risk and keeps us as the **aggregation/insight layer** rather than a data-pipeline operator. Surfaced and ruled on by the owner during the 2026-06-29 Coaches Portal strategy consolidation.
**Affects:** roadmap sequencing (parks a feature + fixes its eventual build shape), monetization/partnership posture (no near-term vendor deals), product positioning (aggregation layer, not scorekeeper). **No pricing/packaging/gate change.**
**Handoff:**
HANDOFF → `/plan` (later, when un-parked)
- When this is scheduled, scope it as **import-your-own-export first** (coach-uploaded CSV → mapped onto our player profiles/metrics), explicitly **deferring vendor API integrations** to a later phase that would require contract/legal review. Do not sequence an API integration ahead of the upload path.
**Relates to:** the 2026-06-29 "no play-by-play" decision above (this is the sanctioned alternative route to our-own-metrics); the "bring-your-own-data bridge" concept from the premier-suite scan.

---

### 2026-06-29 — Single source of truth for product-defining data (governance principle)
**Status:** Decided (ratified 2026-06-29)
**Decision:** Every **product-defining data element** — plan prices, capacity/limits, availability/gating, trial lengths, founding-season dates, plan/module labels, and "what a plan includes" — has **ONE designated authority**. Every other surface (customer copy, emails, the operator console, docs) **reads/derives** from that authority and **never copies** it. Two binding corollaries: **(a) no "ghost controls"** — an operator control must *enforce* what it displays or be removed; **(b) drift is made un-mergeable** via a CI ratchet, extending the pattern already used for the DB data-dictionary and design tokens to plan facts. The canonical human-readable record remains **`PLAN_PRICING_FACTS.md`** (kept matched to `lib/plan-config.ts`). **This is governance / data-quality — NOT a pricing or packaging change; no price, plan, gate, or capacity value changes.**
**Rationale:** Platform-admin QA (2026-06-29, Persona 3.3) found plan limits shown in the operator console had drifted from what the system actually enforces, because the same fact lived in several hand-synced places. A four-domain codebase audit (plan/billing, org/subscription, roles/access, content/copy) confirmed the pattern is **systemic — ~17 instances, several already wrong on customer-facing surfaces** (e.g. a public page describing Club with retired "three Coaches Portal accounts" language while the comparison table on the same page is correct; prices hardcoded into transactional emails; the founding-season date hardcoded in ~10 places). Each duplicated fact is a latent incident; some are live. The principle converts a recurring, manual reconcile into a structural guarantee, protecting customer trust at exactly the moments it's most fragile — price changes, promotions, and plan launches.
**Affects:** governance/process (binding rule for all agents and chats), positioning integrity (customer-facing consistency), roadmap sequencing (a dedicated hardening initiative), and — indirectly — every surface that currently restates a plan fact. No price/packaging/gate values change.
**Handoff:**
HANDOFF → `/plan`
- Owns the execution: `docs/projects/archive/SOURCE_OF_TRUTH_HARDENING_PLAN.md` (+ PM brief) — a 17-item findings register and 6 phases sequenced by customer blast radius (P0 live drift → kill copy-pasted constants → kill ghost controls → one access resolver → subscription-state reconciler → CI drift ratchets).
HANDOFF → `/marketing`
- Live customer-facing copy drift to correct: Club still described with retired **"three Coaches Portal accounts"** on `/pricing` + `/for-leagues` (should convey **"whole coaching staff included — every team, no per-team fee"** per the 2026-06-22 repackaging); a marketing email naming the product **"Tournament Coach Portal"** (canon = **"Coaches Portal"**); help text framing Accounting/Rep Teams as **"available as an add-on"** (à-la-carte add-ons were retired — bundled-only). Then derive remaining price/inclusion copy from the canonical source where structurally possible.
HANDOFF → `/billing`
- Owns the **`subscription_status`-vs-Stripe reconciler** (single idempotent authority; close the admin-demote-orphans-a-live-Stripe-sub and cancel-writes-DB-before-Stripe gaps — the H14 family).
HANDOFF → `/dba`
- Owns the **enforce-vs-remove** decision for the two display-only stores that caused the ghost-control bugs: `plan_config_overrides` (plan limits) and `platform_plan_module_entitlements` (the "Feature Matrix") — make them enforce, or remove the editors and read code config directly.
**Relates to:** the **2026-06-29 H8 decision** (unifying the in-app upgrade card onto the live gating toggle is a concrete *instance* of this principle — one authority for "is this plan available"); the **2026-06-22 Club repackaging** (the stale "3 accounts" copy is unpropagated packaging drift); and the existing DB-dictionary + design-token CI ratchets (the mechanism to extend). One P0 live fix already shipped this session: the Venue Library nav was hidden for **Club · Association** (sidebar gate omitted `club_large`) — corrected.

---

### 2026-06-29 — Plan-launch mechanics: the live "availability" toggle opens self-serve checkout *everywhere*, deploy-free (H8)
**Status:** Decided (ratified 2026-06-29)
**Decision:** The customer-facing **in-app upgrade card** (org admin → subscription/billing) will read the **live plan-availability toggle** managed in platform-admin → Plans & Pricing — the same DB-backed gating source the public **/pricing** page already reads — instead of today's **code-baked** plan setting that only changes on a deploy. Net effect: flipping a plan to **"Live"** in the console opens self-serve checkout **everywhere at once** (public pricing **and** the in-app upgrade button), with **no code release required**. This is the operational unlock for launching **Club · Association** (and any future tier) on an operator's schedule rather than an engineering deploy. **Hard guard (non-negotiable):** because the in-app Upgrade button starts a **real Stripe checkout**, it must stay **closed for any plan with no Stripe price configured**, even when toggled Live — so launch-readiness is gated on price IDs being wired first. **Sequencing:** wire the **Club · Association Stripe prices** before relying on the toggle to open in-app checkout for it.
**Rationale:** Surfaced during platform-admin QA (2026-06-29, walkthrough 3.1): the console toggle was **"half-powered"** — toggling League Plus to Live correctly updated the public /pricing page but the in-app upgrade card still read "Coming soon" until a deploy. Two divergent sources of truth (DB toggle for /pricing, code constant for the in-app card) make every launch require an eng release and risk the two surfaces disagreeing. Unifying on the live DB toggle makes "go live" an operator action, removes deploy-coupling from launches, and keeps the storefront and the actual buy-button in lockstep. The price-configured guard prevents the new power from exposing a broken checkout. **No pricing or packaging change** — this is launch *mechanics*, and it directly enables the already-decided Club · Association GTM.
**Affects:** gate mechanics (in-app gating source of truth), plan config, roadmap sequencing (Club launch path), and — indirectly — GTM/acquisition (lets the founder open tiers without eng). No price/packaging change; no marketing-copy change.
**Handoff:**
HANDOFF → `/billing`
- Own the implementation: point the in-app upgrade card's gating at the **live DB availability toggle** (the same resolver the public /pricing page uses) instead of the code-baked plan-config status, and add the **"no Stripe price ⇒ checkout stays closed"** guard so a plan toggled Live without a wired price can't open a broken checkout. Reconcile against **`PLAN_PRICING_FACTS.md`** and run the drift check. Keep the existing dev/local override paths intact. Treat as a money-touching, high-risk gating change (review before release).
**Relates to:** the 2026-06-26 "in-app paid→paid upgrade proration is not built" decision (both concern the in-app self-serve checkout path and its limits — sequencing note: opening higher tiers in-app via this toggle should account for the still-open paid→paid upgrade gap, i.e. an *existing paying* org upgrading still needs the Dashboard until that path is built); the Club · Association repackaging launch; the platform-admin Plans & Pricing approval-queue flow.

---

### 2026-06-29 — "Plan / Tier Trial" capability (operator-granted, timed, auto-reverting)
**Status:** Proposed (owner interested; explicitly deferred — relabelled the existing surgical grant for now instead of building this)
**Decision (proposed):** Build a **whole-plan timed trial** that a platform operator can grant to an org for a window, after which access **auto-reverts** to the org's base plan. Today the entitlement-override system can only (a) grant a **single section** for a window (the "Feature Access Trial", formerly "Module Trial") or (b) force a **subscription status**; there is **no way to let an org experience a whole higher tier** (e.g. "give this club League Plus for 14 days, then drop back") with hands-off reversion. This is a distinct tool from the surgical section grant — it trials the *bundle/tier*, matching the plans-first way the business reasons about access.
**Rationale:** Surfaced during platform-admin QA (2026-06-29, walkthrough 2.1) while clarifying that the app grants access by **plan** (a bundle of sections), not by individual module. A timed tier-trial is a real **sales/conversion + retention lever** — it lets the founder-managed early-access motion (and later support) put a prospect into the actual higher-tier experience risk-free and time-boxed, without manual cleanup or double-billing risk. It also closes the gap between the operator mental model ("trial a plan") and the only tools that exist ("trial a section" / "force a status"). Deferred now because relabeling the existing grant removed the immediate confusion and the build is non-trivial.
**Affects:** roadmap sequencing; operator entitlement tooling; (indirectly) GTM — supports the managed League/Club early-access trials. **No pricing/packaging change.**
**Handoff:**
HANDOFF → `/plan`
- Own the implementation plan + PM brief for an operator-granted, timed, auto-reverting **Plan/Tier Trial**. Technical anchor: the long-deferred `plan_tier` grant type in `lib/entitlement-grants.ts` (designed but never built; the override write route currently **rejects** it, and it needs an **effective plan-rank threaded through plan-feature gating** so a trial tier outranks the base plan for the window). Reuse the existing timed-grant engine (active-window + auto-revert + audit) rather than a parallel mechanism; decide how a tier trial composes with section grants and status overrides.
- Scope guardrails to call out: must not create a Stripe subscription or bill anything (access-only, like the other overrides); must auto-revert cleanly; should be operator-visible in the same Active Overrides surface.
**Relates to:** the timed-entitlement grant engine (now enabled locally, prod-off behind `ENTITLEMENT_GRANTS_ENABLED`); the 2026-06-22 managed early-access decision (a tier-trial would support that motion); the "plans are bundles of sections" access model clarified during QA.

---

### 2026-06-28 — Mobile app + public tournament discovery: one role-routed app, web-first, store-wrap on trigger
**Status:** Superseded by **[2026-07-11 — Unified app RATIFIED (G1)]** + **[2026-07-11 — Store-wrap triggers (G5)]** — direction upheld, ratified, and extended (per-tournament install identities retired; trigger list pre-agreed). ~~Proposed (owner accepts the direction in principle; no build committed)~~
**Decision (proposed):**
1. **ONE role-routed app, not several.** A single branded FieldLogicHQ app serves four end-user audiences through login-driven sections: (1) tournament **fan**, (2) tournament **coach**, (3) tournament **admin/volunteer**, (4) **premium coach**. Premium coach stays a **section inside the one app**, not a separate app — revisit splitting only if retention data later justifies it.
2. **Distribution model = "one app, distributed on the web now and in the stores later." The web app *is* the app.** Build features on the web (lands for all users immediately, no app-review tax); when a trigger appears, wrap the finished web app in a **thin native shell (Capacitor-style)** and submit to Apple App Store + Google Play. Explicitly **NOT** a separate rebuilt-from-scratch native codebase (React Native) — that discards the existing mobile-first UX investment and adds a permanent second-codebase maintenance tax for no audience-visible benefit.
3. **Wrap on a trigger, not a date.** Pursue the store wrapper when one appears: (a) demand for App-Store presence/credibility from owners or prospects, (b) iOS push-notification reliability complaints (the one real gap the existing PWA leaves), (c) a premium-coach daily-use product case, or (d) a native-hardware need.
4. **Public tournament discovery directory = the strategic crown jewel / marketing flywheel.** Every tournament on the platform discoverable in one place → network effect (more tournaments → more fans browsing → more organizers want in). **Build on the public WEB first** (SEO-indexable, shareable, search-discoverable) — an app-only directory throws away the marketing value. The same directory becomes the app's logged-out front door. Highest-leverage first concrete piece; helps the platform whether or not the store app ever ships.
5. **Directory visibility = OPT-IN per tournament.** ⚠️ **This specific point was SUPERSEDED by [2026-07-24 audit] → see the 2026-07-22 "Tournaments are DISCOVERABLE BY DEFAULT (opt-out)" decision, which flipped tournaments to listed-by-default with an opt-out toggle.** (The rest of this entry — the app-identity direction — was already superseded by the 2026-07-11 G1/G5 entries; this note corrects the one remaining stale statement the earlier supersession didn't cover.) ~~Default is **not** public, so we never publish data an organizer didn't deliberately choose to surface~~ — the PIPEDA rationale still holds (no player PII is surfaced by the flip; the event-level opt-out toggle is the privacy countermeasure). Live scores/schedules are the logged-out hook; anything with player PII stays behind login.
**Rationale:** Motivation is **end-user experience + credibility**, not internal ops. The platform is already mobile-first with a working PWA, so the marginal value of native is store presence + reliable iOS push — both captured cheaply by a wrapper, expensively by a rewrite. The directory is the real growth asset and is a *web* feature (SEO/shareability) that an app surfaces, so web-first both de-risks and front-loads the value. (Strategy discussion, 2026-06-28.)
**Costs (when wrapping):** Apple Developer Program **$99 USD/yr** ongoing (+ Mac or cloud-Mac build service ~$20–60/mo); Google Play **$25 USD** one-time. Wrapper is **one effort covering both platforms**. Apple may scrutinize "just a website wrapper" apps — native push + existing offline shell + browsable directory give it enough native substance to clear review.
**Affects:** roadmap sequencing, positioning/credibility, marketing acquisition (directory = top-of-funnel), product (opt-in visibility control). **No pricing change.**
**Handoff:**
HANDOFF → `/plan`
- Own the phased plan + PM brief. First concrete piece = the **opt-in public tournament discovery directory on web** (visibility toggle default-off, logged-out browse of live scores/schedules, PII behind login, SEO/shareable). Native store-wrap is a later, trigger-gated phase — scope it but don't sequence it ahead of the directory.
HANDOFF → `/marketing` (later, not yet)
- When the directory nears ship: positioning/copy for the public directory as a discovery surface + acquisition framing; messaging for the eventual store presence. Do not write directory copy until `/plan` defines the surface.
**Relates to:** the existing fan PWA / offline shell + alerts work, the Coaches Portal architecture (premium-coach section), and the public tournament experience.

### 2026-06-28 — Publish public release notes + a "shipped + loose horizon" forward view
**Status:** Decided (ratified 2026-06-28)
**Decision:** FieldLogicHQ will communicate product progress publicly via: **(1)** a public **`/changelog`** page on the marketing site listing shipped items (grouped New / Improved / Fixed), plus an **"On the horizon"** section of **3–6 undated themes** — deliberately **no dated public roadmap**; **(2)** an **in-app "What's New"** surface for logged-in admins & coaches with a seen-badge; **(3)** **no email channel in V1** — held for *major* releases later, to the existing consented early-access list (`release_notifications_consent`); **(4)** note generation is **draft-then-approve**, hung off the existing `/release` flow — **never fully auto-published**.
**Rationale:** Visible momentum drives retention/trust for monthly subscribers; a public changelog is self-serve answer to "do you support X / what's coming" and serves as sales proof next to `/pricing`. **Undated** horizon (not a committed roadmap) captures the trust upside without owning broken public deadlines or tipping the schedule to competitors. Human-in-the-loop publish prevents internal jargon/premature context leaking to customers. No-migration V1 keeps build cost/risk low (notes ship as versioned content with each release, so notes and features cannot drift).
**Affects:** positioning (public momentum/transparency posture), marketing site (new `/changelog`), in-app admin/coach chrome, the `/release` process, roadmap sequencing.
**Handoff:**
HANDOFF → `/marketing`
- Author the `/changelog` page copy + section framing (New / Improved / Fixed; "On the horizon" intro) in brand voice; ensure it reads as proof-of-momentum, not a promise of dates.
- Tone-check generated release-note drafts at publish time (plain customer language, no internal scope jargon).
- Add a changelog link in marketing nav/footer alongside `/pricing` + persona pages.
HANDOFF → `/plan`
- Owns `docs/projects/archive/RELEASE_NOTES_CHANGELOG_PLAN.md` (+ PM brief) — P1 public changelog + content model, P2 in-app What's New + seen-badge, P3 `/release` draft-and-tag automation.
**Not in V1 (deferred):** email-on-release to the consented list; cross-device seen-state; a "tell us what to build next" feedback hook from the horizon section.
**Relates to:** the `/release` agent workflow and the existing early-access consented-email list.

### 2026-06-26 — In-app paid→paid UPGRADE proration is not built (resolves Club-band open question)
**Status:** **Superseded by 2026-09-25 — Club · Association is PURCHASABLE AT LAUNCH, and the paid→paid move between the two Club bands is built with proration inside the Club readiness programme.** The interim "Dashboard-only" rule below stands only until that plan's Stage 1b ships. *(Was: Decided — current-state truth + interim posture; tracks a build gap.)*
**Decision:** There is **no in-app path to upgrade between paid plans with proration** — and that is the **known, accepted interim state**, not a silent bug. Self-serve checkout always opens a *new* subscription, so an org that already pays and "upgrades" to a higher paid tier (Tournament Plus → League Plus, or **Club → Club · Association**) would get a **second, parallel subscription = double-billing** rather than a re-priced single one. In-app re-pricing-with-proration exists **only on the downgrade direction** (a paid→lower-paid or paid→free move reconciles Stripe correctly). **Interim rule until the upgrade path is built: paid→higher-paid moves must be done in the Stripe Dashboard** (edit the subscription item + apply proration manually); do not route an existing paying org through self-serve checkout to upgrade.
**Resolves:** the `CLUB_REPACKAGING_PLAN.md` open question "Mid-cycle band changes (Club ⇄ Club · Association): proration + upgrade/downgrade path." Answer: **downgrade = handled in-app with proration; upgrade = NOT built (Dashboard-only today).**
**Rationale:** Surfaced by a billing-agent code trace (2026-06-26) while defining the platform-admin "plan change ≠ billing change" operator copy (walkthrough finding B.1). Worth a logged entry because it's a real revenue/trust risk (double-billing a customer who tries to pay us *more*) and it gates the smooth-upgrade story for the new Club bands — leaving it as an un-owned "open question" is how it gets shipped around.
**Affects:** billing mechanics, Club-band upgrade experience, operator/owner billing guidance, roadmap.
**Handoff:** → `/plan` scope an in-app paid→paid upgrade-with-proration path (detect an existing active subscription and re-price the item with `create_prorations` instead of opening a new checkout); prioritize before Club · Association upgrades become common. · → `/billing` until then, guard self-serve checkout against creating a second subscription for an already-paying org, and ensure the platform-admin walkthrough B.1 copy + operator guidance state plainly that upgrades are Dashboard-only and the operator plan-change never calls Stripe (its only Stripe-touching control is Cancel Subscription). · → `/marketing` no customer copy should imply a one-click paid-to-paid upgrade until the path exists.
**Relates to:** the 2026-06-22 Club capacity-bands decision (this is the unbuilt half of its mid-cycle move story).

### 2026-06-25 — Premium Coaches Portal exit: cancel-only, no downgrade-to-free
**Status:** Decided (ratified 2026-06-25)
**Decision:** A Premium Coaches Portal coach has **no self-serve "downgrade to free (Basic Coaches Portal)" path** — by design. **"Cancel Premium" is the single exit**: it cancels the subscription, the Premium workspace goes inactive into the retention window, and the only return is **reactivating the same Premium** within that window (after which it purges). **No reverse data migration** (Premium roster/schedule/fees are *not* carried back into the free Basic team) and **no data export** on cancel. We deliberately do **not** make it easy to flip-flop between paid and free.
**Rationale:** Coaches don't need an easy paid↔free bounce, and because free Basic and Premium are **separate data models** (free is a *subset* — lineups/attendance/budget/documents don't exist in free), a "downgrade" would be inherently lossy. Cancel-with-reactivation is sufficient. Chosen as the "make cancel honest & safe" option over building parity, **minus the export** (owner ruling, 2026-06-25, after a code-mapped analysis of the org-vs-coach exit paths).
**Contrast:** Intentionally **differs from orgs**, where Tournament Plus → free Tournament is a clean self-serve downgrade (same org flips to the free tier, data retained). For coaches it is cancel-only.
**Affects:** packaging/exit model, coach cancel copy, coach-portal data hygiene. Pre-launch — the intended model from launch, not a change to live behavior.
**Handoff:** → `/marketing` (pre-launch) the Cancel Premium flow must state up front, *before confirm*, exactly what cancel does: the Premium portal + its data stay only through the reactivation window then are removed; the original free team remains but with **pre-upgrade data only**; Premium-era work does not carry back — so there is no "where did my data go" surprise. · Code: a data-hygiene fix (a cancelled/purged portal must not leave the free team pointing at a dead workspace) is being done this session, outside this log. · **Not building:** a downgrade-to-free UI, a reverse migration, or an export.
**Relates to:** the coach-portal free-vs-paid **separate-models** architecture decision (org-less `basic_coach_*` free vs org-scoped `rep_*` paid; copy-migrate on upgrade; "account-per-free-coach" unification noted as a future option). This exit-model decision is downstream of that separation.

### 2026-06-22 — Adopt a Business Decisions Log + `/strategy` steward
**Status:** Decided
**Decision:** Durable business decisions (pricing, packaging, positioning, GTM, monetization) are tracked here and stewarded by the `/strategy` agent, which hands copy to `/marketing`, gates to `/billing`, and plans to `/plan`. Scope = all business decisions, not just pricing.
**Rationale:** Pricing/product decisions were scattered across memory files, brand docs, and the README with no single source of truth and no owner to keep customer-facing copy in sync — which is how contradictions arise (e.g. the free-plan email-gate inconsistency below).
**Affects:** process/governance.
**Handoff:** none (meta).

---

### 2026-06-22 — Plan & pricing single source of truth + drift governance
**Status:** Decided
**Decision:** Establish ONE canonical reference for live plan/pricing/packaging facts — `docs/agents/strategy/PLAN_PRICING_FACTS.md`, kept matched to the app's plan configuration — and stop restating prices/names/gates in other docs. Brand strategy (§5/§7), the pricing-copy appendix, and the pricing memory file become **pointers**, not copies. `/strategy` runs a **drift check** (the checklist at the bottom of the Facts doc) on every pricing/packaging change and before any billing release; any agent touching a pricing fact **reconciles to the Facts doc and flags divergence to `/strategy`** instead of silently writing a new number. Any change updates the Facts doc + app config in the same unit of work.
**Rationale:** The same fact lived in ~5 hand-maintained places and drifted — the League/League Plus split was right in 2 docs and wrong in 3, surfacing only by luck during the marketing pass. Fewer copies + one owner + a check-on-change prevents customer-facing contradictions (a plan card promising what the table gates away, a price that disagrees with the app).
**Affects:** process/governance, all pricing/packaging docs.
**Handoff:** done this session — Facts doc created; brand §5/§7 + pricing memory converted to pointers; `CLAUDE.md` guardrail added. → `/marketing` convert the `PRICING_PAGE_COPY.md` appendix table to a pointer in its next pass.

### 2026-06-22 — League naming: free "League" floor + paid "League Plus" ($89)
**Status:** Decided (ratified 2026-06-22)
**Decision:** The $89/mo paid house-league tier is **"League Plus"**; a **free "League" floor** sits beneath it — mirroring Tournament (free) → Tournament Plus (paid). This **confirms the deliberate 2026-06-13 rebrand** (`docs/projects/archive/LEAGUE_REBRAND_PLAN.md`) and **corrects** the earlier framing (in this log + `BRAND_STRATEGY.md` §5/§7) that treated "League Plus" as a typo. Internal keys unchanged (paid tier `plan_id='league'`; free floor `free_floor='league_starter'`). Never write "League Starter"/"Starter" in customer copy.
**Rationale:** The newer, deliberate rebrand — with its own plan and already live in customer copy and the app label — supersedes the older general "four tiers: …League…" statement in the brand doc. The free→paid "Plus" parallel is learnable and feeds the free-tier acquisition funnel; reverting would orphan a shipped free tier. **Caveat:** the free "League" floor is held for a later public launch, so "League Plus" reads oddly in isolation until then — a launch-sequencing wrinkle, not a naming problem.
**Affects:** positioning, pricing copy. (App plan-config label was already correct.)
**Handoff:** → `/marketing` ensure `/pricing` + `/for-leagues` reflect League (free) / League Plus (paid) when the free floor launches; brand §5/§7 already corrected this session.
**Supersedes:** the "League Plus is a typo / canonical is League" note in the early-access entry below, and any "League $89" line in `BRAND_STRATEGY.md` §7.

### 2026-06-22 — No separate "select/development" team pricing
**Status:** Decided (ratified 2026-06-22)
**Decision:** Select and development teams are treated **identically to rep teams** on the platform — they count equally toward the Club capacity bands and receive the full platform (scheduling, accounting, budgeting, lineups, Coaches Portal). There is **no discounted lighter tier** for mid-level teams; whether to put them on the platform is the club's choice. This **resolves the open question** that previously gated the two Club decisions below: every team a club adds counts toward the band, and each gets a portal.
**Rationale:** No "select"-grade product exists to justify a discount, and every team consumes the same services even if a given team uses fewer of them. A separate cheaper class would also invite gaming the band thresholds. (Owner ruling, 2026-06-22 strategy session.)
**Affects:** plan config, pricing copy, positioning.
**Handoff:** → `/marketing` band/portal copy must convey "every team counts, full tools for each" — no implied select discount · → `/billing` band team-count includes all team types equally.

### 2026-06-22 — Coaches Portal: include the whole coaching staff in Club; retire the per-team meter
**Status:** Decided (direction; dollar thresholds set by the capacity-band decision below) — *ratified 2026-06-22*
**Decision:** Include the Premium Coaches Portal for a club's **whole coaching staff** in the Club plan; **retire the "$19/mo per team beyond 3" meter** entirely. Keep the **$29/mo standalone** portal for org-less coaches (a different buyer — do not cannibalize). Club-size differences are captured by the capacity bands below (and, later, payment volume), not a per-team meter.
**Rationale:** ~85–90% of Club buyers run more than 3 teams (median ~10), so "3 included + $19" made Club's *real* price ~$270–350/mo and taxed the exact coach-adoption loop that is the product's main in-org advocacy surface. Per-team metering also collided with the "no seat limits" posture and the free Basic floor. (Pricing & product review, 2026-06-20; club-size research, 2026-06-22.) Open question on mid-tier teams **resolved** by the "no separate select pricing" decision above.
**Affects:** plan config, pricing copy, positioning.
**Handoff:** → `/billing` retire the per-team meter; whole-staff portals included in Club · → `/marketing` re-frame Club as "whole coaching staff included," and **rewrite the coach pricing bridge** (the "$19/mo, $10 less than standalone" line is gone — new bridge: standalone $29 until your org joins Club, then your portal is *included*, you stop paying) · → `/plan` rollout plan.
**Supersedes:** the "3 team accounts + $19/additional team" structure in `BRAND_STRATEGY.md` §7 and the Segment 3/4 pricing-bridge copy.

### 2026-06-22 — Club pricing structure: capacity bands, not flat and not per-team meter
**Status:** Decided (structure + 15/30 boundaries; price points are the launch anchor, calibratable Q1 2027) — *ratified 2026-06-22*
**Decision:** Price Club as **two flat capacity bands**: **Club** (full platform + whole-staff coach portals, up to **15 teams**) at **~$219/mo**, and **Club Large / Association** (15–**30** teams) at **~$379/mo**, **custom above 30**. Band boundaries are **fixed at 15 and 30 teams regardless of team type** (all teams count — see "no separate select pricing"). The $219 / $379 figures ship as the **working launch anchor** and recalibrate from real conversion data in Q1 2027.
**Rationale:** A single flat price either undersells big associations or prices out small clubs; two bands capture both while staying predictable (volunteer treasurers hate variable bills) and avoiding per-unit nickel-and-diming. Boundary placed at the natural club/association gap so the numerous 8–12-team buyers sit cleanly inside the lower band. (Strategy discussion, 2026-06-22.)
**Affects:** plan config, pricing copy, positioning, README.
**Handoff:** → `/billing` two-band Club at 15 / 30 caps; custom quote above 30 · → `/marketing` band cards + comparison table + `/for-clubs` "what you pay"; **settle the "Club Large / Association" plan name** (brand canon owns plan names) · → `/plan` build plan.

### 2026-06-22 — Reprice Club upward from $179 (realized via the lower band)
**Status:** Decided — *ratified 2026-06-22*
**Decision:** The standard Club price moves up from $179; the uplift is **realized by the ~$219 lower band** above (the $199–249 range is superseded by that concrete figure). A **flat $179 Founding-rate lock** remains on the books as a *forward-looking* principle (never raise prices on a cohort you're converting) but is **dormant — there are currently no founding $179 clubs**, so no grandfathering is required. Calibrate the standard figure from conversion data in Q1 2027.
**Rationale:** The typical buyer is a large, high-value club; Canadian comparables (Crossbar ~$1,350 CAD/yr, Uplifter Gold) and module depth support a higher anchor. Adversarial review rejected an immediate jump to $229+ as premature — hence anchor-now / calibrate-later. (Pricing & product review, 2026-06-20.)
**Affects:** pricing copy, plan config.
**Handoff:** → `/marketing` Club priced at the new band anchor; founding-rate-lock framing held in reserve (no active cohort) · → `/billing` standard Club rate = lower-band price for new subscribers.
**Supersedes:** the $179/mo Club price in `BRAND_STRATEGY.md` §7.

### 2026-06-22 — Monetization: facilitated payments are the real size-scaler (scope Q4 2026, launch H1 2027)
**Status:** ⚠ **Sequencing superseded 2026-10-19** ("The Club release has NO date and includes payments processing…"): payments ship inside the Club release, with no H1 2027 target. · Decided (direction + sequencing). Rate / who-pays default / processor / legal posture remain **Proposed** pending Q4 scope. — *ratified 2026-06-22*
**Decision:** Pursue facilitated payments (a participant→org take-rate, family-pays default) as the primary mechanism that scales revenue with club size and funds the free floors. **Formally scope in Q4 2026; target H1 2027 launch** — deliberately *not* before the Jan 2027 billing cliff. The current "no payments" posture was always a **temporary setup-phase deferral**, not a strategic stance against payments — this is the planned graduation once the app is stable/productionalized, not a reversal of conviction.
**Rationale:** Every dominant Canadian competitor (RAMP, TeamLinkt, Spond) gives software away and earns on payments; a flat subscription alone leaves the biggest value metric uncaptured and is a harder sell against free. Sequencing matters: KYC friction + trust risk during a "free" season make a pre-cliff launch dangerous. (Pricing & product review, 2026-06-20.)
**Affects:** monetization model, roadmap, positioning.
**Handoff:** → `/plan` write the facilitated-payments scoping plan + PM brief (Q4 2026). **Must resolve in scope:** the "~2.5% + $0.30" figure is ambiguous and likely mis-stated — clarify whether it is FieldLogicHQ's **margin on top of** processor cost (~2.9% + $0.30, viable, lands ~5.4% all-in in competitor range) or an **all-in** rate (underwater on every transaction). Also resolve family-pays-vs-org-pays default, processor choice, and Canadian KYC / money-transmission / refunds / chargeback posture with counsel.

### 2026-06-22 — GTM: serve all club sizes via structure; focus acquisition on the mid-size beachhead
**Status:** Decided — *ratified 2026-06-22*
**Decision:** Pricing serves both small clubs and large associations (via bands + future payments), but **acquisition focus** is the mid-size, dual-stream suburban club (~8–14 rep teams) — numerous, able to pay (sits in the $219 lower band), self-serve-able — then land-and-expand up to large associations and down to small clubs. This is a **focus, not an exclusion**: a large association or small club that walks in is served; the spear simply points at the middle.
**Rationale:** Pricing architecture ≠ go-to-market focus. Inclusive pricing and a concentrated sales motion coexist; the mid-size dual-stream club is the lowest-hand-holding, highest-volume entry point and aligns with the tournament-funnel thesis. (Strategy discussion, 2026-06-22.)
**Affects:** positioning, GTM.
**Handoff:** → `/marketing` persona-page emphasis and acquisition messaging centered on the mid-size dual-stream club.

### 2026-06-22 — Founding-Season conversion mechanics: September annual lock-in opt-in
**Status:** Proposed — *owner deferred 2026-06-22; revisit when a real founding cohort exists and the cliff date is firm.*
**Decision (proposed):** Convert the Jan 2027 billing cliff into a warm opt-in — an annual-commitment offer ("commit annual before the deadline, lock your founding rate") to orgs that have **actually run a real event**, with the offer **triggered by having run that event rather than a fixed calendar date** (tournament orgs in early autumn; season-based League/Club orgs later, once they've lived a season). **Not** a graduated discount ramp (rejected — it creates a second cliff).
**Rationale:** The Founding Season has no conversion mechanics; an event-triggered annual opt-in creates prepaid, committed founding customers without anchoring the cohort to a discount. **Deferred** because it is entirely forward-looking — there is no founding cohort yet, the cliff is ~7 months out, and the send is legally gated regardless; nothing is lost by deciding it closer to the event with more information. (Pricing & product review, 2026-06-20.)
**Affects:** lifecycle/email, billing.
**Handoff:** none yet (deferred). **When activated:** → `/marketing` the opt-in email/banner · → `/billing` annual checkout. **Blocked on:** CASL consent posture (signup captures opt-out, not express opt-in) — confirm lawful basis with counsel before any commercial send.

### 2026-06-22 — Open League + Club to managed early-access after a product-hardening sprint (~Aug 2026)
**Status:** **Superseded by [2026-07-28 — League & Club: the managed early-access cohort is WITHDRAWN; League is parked pending a full capability evaluation].** The checklist this entry made the open date contingent on was written but never walked; the cohort is withdrawn rather than re-dated, and the `/plan` checklist handoff below is cancelled. The **cohort shape (5–10 Club, 10–15 League, invite-only, founder-managed, under comp) survives as an input** to the future capability evaluation. — *originally ratified 2026-06-22; superseded 2026-07-28*
**Decision:** Open **League** and **Club** to a **founder-managed** early-access cohort (5–10 Club, 10–15 League) under the Founding-Season comp, **after** the core flows are self-serve-verifiable by a real admin. Target ~August 2026. Don't open today; don't run open-door self-serve.
**Rationale:** You can't validate willingness-to-pay on the highest-ACV tiers while they're non-purchasable — and every Club decision above is currently untested against a single paying club. A small managed cohort produces that validation (and the cohort the deferred conversion play would later convert) without an open-door launch that accelerates the cliff and damages word-of-mouth. (Pricing & product review, 2026-06-20.)
**Affects:** GTM, roadmap.
**Handoff:** → `/plan` define the "ready to open" go/no-go checklist + hardening scope (this gates the open date). **Naming (resolved 2026-06-22):** the paid tier opened here is **"League Plus"** ($89) — see the League naming decision above. ~~Earlier note treated "League Plus" as a typo; that was wrong and is superseded.~~

### 2026-06-22 — Fix the free-tier email-gate contradiction
**Status:** Decided — *ratified 2026-06-22*
**Decision:** Resolve the contradiction where the free Tournament card promises "basic team/contact email" but the comparison table gates all email to Plus: **a basic all-team announcement is free**, and **templates, scheduling, delivery tracking, and segmentation are gated to Tournament Plus**. Reframe the Plus story as "announcements free, communications **workflow** paid."
**Rationale:** Contradictory copy on the primary acquisition page reads as a broken promise; this also closes a competitive gap (free competitors give basic email). Low-risk — the product already supports basic email on free. (Pricing & product review, 2026-06-20.)
**Affects:** pricing copy, comparison table, plan config.
**Handoff:** → `/marketing` reconcile the free card + comparison table around "announcements free, workflow paid" · → `/billing` enforce the split and add a **light volume guard on the free announcement** (mirror the Basic coach floor's ~100-contact / 10-sends-per-24h cap) to prevent abuse.

### 2026-06-22 — Exclude officials/scorekeepers from the free-tier 3-seat count
**Status:** Decided — *ratified 2026-06-22* · **⚠ Overtaken by scope 2026-10-12** ("The free Tournament plan is the INVITE-ONLY event"): at that ruling's build the free plan has no volunteers at all, so this exemption matters only on the paid plans (where it stands).
**Decision:** Don't count officials/scorekeepers (the most restricted, score-entry-only role) against the free Tournament plan's 3-seat cap; keep the cap for admin/staff seats only.
**Rationale:** Counting them punishes orgs running legitimate multi-field events with zero monetization upside — and those multi-field events show the product at its best. No abuse vector, since it's the most restricted role by design. Trivial change. (Pricing & product review, 2026-06-20.)
**Affects:** plan config, FAQ.
**Handoff:** → `/billing` exempt the score-entry-only roles (officials/scorekeepers) from the free-tier seat cap · → `/marketing` one-line FAQ clarification.

---

## Findings & context (not decisions — the evidence base behind the proposals above)

- **Competitive landscape (2026-06-20 review, 15 competitors):** The Canadian grassroots market is dominated by *free* software (RAMP, TeamLinkt, Spond) funded by payment take-rates (2.9–5% + fixed). US incumbents charge real money but are mostly USD-only, demo-gated, and opaque — a transparency/CAD gap FieldLogicHQ can exploit. Tournament Plus ($39) and League Plus ($89) are well-calibrated vs comparables; Club ($179) was under-priced; Premium Coaches Portal ($29) is defensible after FX (≈ TeamSnap Ultra).
- **Typical Canadian club size (2026-06-22 research, medium confidence):** Median target Club buyer runs **8–12 rep/competitive teams** (~10). Small 3–6, large 18–32+. ~85–90% of Club buyers exceed the old 3-included floor. By sport: hockey 8–12 (10–20 combined genders), softball 6–8 (9–13 with select), basketball 12–18, soccer 10–20, baseball 8–14. No official source — triangulated from real club rosters.
- **Adversarial review caution:** 10 of 16 aggressive "do-it-now" pricing moves were rejected as premature at zero customers. Theme: the Founding Season is a *product-validation* window; price-point fine-tuning becomes answerable only after 30–50 orgs run real seasons.

## Source documents
- Pricing & product review (2026-06-20): competitive analysis + 7 lenses + adversarial verification (run via multi-agent workflow).
- Canadian club team-count research (2026-06-22): per-sport rep-team counts + verification.
- `memory/project_pricing_strategy.md`, `memory/project_free_tier_strategy.md`, `docs/agents/brand/BRAND_STRATEGY.md`, `docs/agents/brand/PRICING_PAGE_COPY.md`.

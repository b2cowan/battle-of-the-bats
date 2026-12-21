# Board Ready — what a club board needs before it says yes — Implementation Plan

> **Status:** In flight (trued up 2026-11-16). Every owner question in §7 is ruled. **Built, walked and in release
> `release/2026-11-15`:** the third access sweep's fixes A–E, two-step sign-in (four parts), friend requests (three
> parts). Deleting a club removes its files (`45c134bea` 2026-11-15, on prod 2026-11-27, job 296).
> **Done since:** the legal pages, published as version 2026-11-17 (GST/HST 6.7); backups written down and a restore
> rehearsed (2026-11-18). **Not started:** the board pack (0c) and Stages 2–7 (none drawn). Where each step stands: the State column in §7b. Deployment state has one home, the release-history
> record; this plan cites commits and release tags only.
> **Production:** Stage 5 club Events (Parts 1 to 3, opening by date; paid events, Part 4, were off behind their own switch then and are on production since 2026-12-10, master job 304, `b52da1fbb`),
> refund wording per source and the Stage 6 sponsorships work with migrations 556 to 583 on prod 2026-12-01 (`15eee28dc`,
> job 298); dated entries below that say "before the promote" or "held" were written before it.
> **Created:** 2026-11-10
> **Branch:** dev
> **PM brief:** `BOARD_READY_PM_BRIEF.md`
> **Source:** board feedback from the prospect demo of 2026-11-10 (the club in `PROSPECT_DEMO_PROGRAM_PLAN.md`), eight
> items, owner's words kept in §1. Runs **alongside** Club Tier Readiness (`CLUB_TIER_PRODUCTION_READINESS_PLAN.md`),
> never inside it, except where §3 says a Stage 0 piece belongs to that plan's Stage 8.

## Goal

Turn the eight things a real club board asked for into a sequenced project. It should answer the board's trust
question honestly and add the off-field club work they run today in spreadsheets and email: volunteers and their
screenings, friend requests, group email, custom sign-up forms, club events, camps and sponsorships.

The plan's main finding is that **items 5–8 are one shape asked four times**: *a club-owned thing, with an optional
sign-up form, an optional price, shown on the calendar and the club site*. Built as four features, that would be four
form builders and four payment flows. Built on three shared foundations (the club's **People**, **Forms**, and
**Club events**), each later item is mostly assembly.

## 1. The eight items (owner's words, condensed)

1. Security concerns: we are small and have had no SOC audit. Give encryption details, architecture diagrams and other security material.
2. Friends in the house league team calc: parents list friends in free text, we match to registrants as accurately
   and transparently as possible, and it feeds the auto-draft. Today the registrar does this in Excel.
3. Email distributions to coaches: all rep coaches, all coaches, all house-league coaches.
4. Track volunteers (coaches, parent helpers, board) with documents attached. The club defines each document type and
   how long it lasts (police screening = 3 years from receipt), gets told when one is near or past expiry, and can
   email those who need a new one.
5. Customizable house-league registration forms: custom questions, documents to open/download before submit, "I have read"
   checkboxes.
6. Clinics and camps: scheduled, linked to permits, with their own registration forms, postable on the club site, with
   payment. Similar workflow to house league.
7. **(important)** Organization sponsorships: sponsorship documents and invoices, a link the sponsor fills in (the club's
   sponsorship form) and pays through Stripe. Track what they paid and what they got, and attach a sponsorship to a house-league
   team, division, or club event (tournament, champs day).
8. Organization events: year-end banquet, champs day, camps.

## 2. Facts this plan stands on (census 2026-11-10; the starred ones were re-read from source)

| # | What exists today | Verdict |
|---|---|---|
| 1 | ★ Production database is **AWS us-east-2 (USA)**, Pro plan; dev is ca-central-1 (`docs/agents/legal/LEGAL_FACTS.md` "Where data lives"). ★ **No MFA exists.** Org delete leaves file storage behind. AES-256 at rest / TLS in transit is Supabase's own claim. Privacy policy v0.2 and breach procedure v0.1 are **drafts**; legal pages are switched off. Data-processing terms for clubs and sub-processor list: **not started** (`LEGAL_INDEX.md`). ~~Open defect: any club member can pull every team's contact emails~~ **⚠ Corrected 2026-11-10:** fixed `b15b01fea`
2026-10-16 and on production. The TODO line was stale and is now archived. The census and this plan repeated it without
opening the record. RLS is on widely but the API runs service-role with checks in the routes (`docs/agents/db/DB_ARCHITECTURE_REVIEW.md` ~L155). No backup/PITR doc, no architecture diagram. | partly built: facts on file, nothing a board can read |
| 2 | Auto-draft is a seeded snake draft with **"Families together"** (siblings by guardian email) and convenor locks (`lib/house-league-draft.ts`). Registration has a 500-char notes box, which is where a "plays with" request lands today. Name matching helpers exist (`lib/continuity-match.ts`, `lib/children-duplicates.ts`). "With a friend" was explicitly **not ruled** in the Stage 9c and draft-at-scale prompts. ★ Ruling: *"no sibling claim from a name match — anywhere, ever"* (`CLUB_FAMILIES_BOOK_P3_PROMPT.md:104`); a match is a question, never an answer. | absent |
| 3 | The "one club send window" parts (`components/admin/kit/club/SendParts.tsx`) power Send the schedule / reminders / Message this family. Coaches are reached only as side effects (copies, coach asks, schedule send). Tournament announcements are the nearest "all coaches" send. Ruling: **two mail paths, never mixed** (colleague mail vs family mail). CASL finding: role-based mail to a named volunteer is not commercial if it carries no offer. | partly built: no group composer |
| 4 | People are scattered: club members (roles), rep team staff memberships, house-league coaches (name + email rows, no account), officials. Documents exist **only for players** (rep document templates), with no expiry. Private storage buckets with signed URLs are in use (permits pattern). Board tab ruling R1 (2026-11-06): names and roles only, never contact details. | absent |
| 5 | **Tournament** registration already has custom questions (short/long text, dropdown, checkbox, file upload). These are the tables `tournament_registration_fields` and `…_field_answers` (mig 056), gated on Tournament Plus. House league has fixed fields plus one waiver text and one "I have read and agree" tick, recorded as a consent. | partly built (tournaments only) |
| 6 | Camps/clinics: **absent**. Permits are **built** (Stage 10a); the scheduler splits permit time into slots held by rep teams or house league (`club_schedule_slot_programs`, house_league only today). Revenue accounting excludes "camps unless explicitly added"; instruction is flagged as its own tax class. | absent; permits built |
| 7 | Team sponsorships with a sponsor invoice: built in the Coaches Portal (team's money; R1 invoice is from the team; R2 no tax). The club site sponsor list is built (logos, links, last day; no money). ★ Ruled 2026-10-27: **one sponsor list per org; each sponsor says where it shows**. Pay links for people without accounts exist (Stripe Connect direct charges, the club is the merchant of record); **online payments are off in production** (Club Tier Stage 12). | partly built: no club money side |
| 8 | Club calendar is built and **read-only** (rep events, house-league games/practices, tournaments). There is no club-owned event. Rulings D3 (*the club never writes a team's schedule*) and D5 (read-only calendar in the first release, public club schedule deferred). ★ 2026-10-31: **no links sent to families** besides the pay link and unsubscribe; RSVP by email is out. | absent |

## 3. Where I disagree with the ask, or widen it

- **Item 1 is not a documentation task first.** A board brief written today has to say that there is no two-step
  sign-in and that our privacy policy is still an unpublished draft. Also, nothing has proven the areas built since the
  2026-10-16 access sweep (house league, families, the club areas) don't leak. A brief that leaves those out promises what the product doesn't do, which is a defect (CLAUDE.md, `/legal`
  rule), not a wording problem. So Stage 0 **fixes first, then documents**.
  - *Corrected by the owner 2026-11-10:* I had guessed the board's worry was US hosting. It isn't. The board asked
    **"does our data leak, and is it sold to vendors?"** and **"what happens if this one-person business stops?"**. The
    pack answers those two.
- **No SOC 2.** It is a long, costly audit sized for selling to enterprises. What a small vendor can honestly offer:
  certified infrastructure (Supabase, AWS, Stripe; each certification **verified on the supplier's own page before it is
  quoted**), holding as little as possible (no card data ever; the club is the merchant), the club in control of its
  data (export, delete), a breach procedure, and candour. An independent penetration test is the one paid step a board
  recognises; it was owner question Q5, **ruled out of scope 2026-11-15** (§7).
- **Items 5–8 must not be four features.** See the Goal. If camps get their own form builder, the house league gets a second one
  and sponsors a third. The foundations are the plan.
- **Item 3 should be live groups, not lists someone keeps up.** A hand-kept "all house-league coaches" list is wrong the
  day a coach is added. Groups are computed from who holds the role this season; saved custom lists exist only for the
  odd one-off.
- **Item 2, accuracy.** Free-text matching will always be a guess, and the rulings say a guess is only ever a
  *suggestion* the registrar confirms. Accuracy comes from also offering an exact path: each sign-up gets a short
  **friend code** that a parent can pass to the other family. A code match is exact. A typed name is a suggestion.
- ~~Item 4, record-only screening by default.~~ **Overruled by the owner 2026-11-10 (Q2):** a police check is only an
  example. The feature is **documents**: any document the club defines, with a file saved and a custom expiry. How a club
  manages its documents is up to the club, and the product never says "you can't keep a police check here". What
  stays our job is **who can open the files** (a documents seat) and what our terms say about clubs storing
  sensitive files (`/legal`, as the club's data).
- **Item 8 re-opens a ruling.** D5 kept the club calendar read-only. Club-owned events don't break D3 (they are the
  club's own, not a team's schedule), but they do need a new owner ruling to make the calendar writable for club events.
  **Ruled yes 2026-11-15 (Q7, §7).**

## 4. Shape: one trust track, then three foundations, then assembly

```
Stage 0  Trust pack (item 1) ───────────── runs in parallel from now
Stage 1  Friend requests (item 2) ─────── standalone, house league exists
Stage 2  Group email to coaches (item 3) ─ needs the Stage 0 contact-email fix
Stage 3  The club's people + credentials (item 4)  ── FOUNDATION: People (adds groups to Stage 2)
Stage 4  Forms (item 5) ───────────────── FOUNDATION: Forms (first used by house-league sign-up)
Stage 5  Club events (item 8) ─────────── FOUNDATION: Club events (calendar + club site)
Stage 6  Sponsorships (item 7) ────────── Forms + Club events + Club Tier Stage 12 payments
Stage 7  Camps & clinics (item 6) ─────── Forms + Club events + permits + Stage 12 payments
```

Order is by dependency and rework risk. Release timing is never part of it. Stages 0 and 1 can start while Club Tier finishes. 2 and 3
can swap: groups are live queries, so People only *adds* groups and does not rewire them. 6 goes before 7 because the
owner marked sponsorship important. Both need online payments on in production (Club Tier Stage 12) before a live
sponsor or camp payment, though everything up to the pay button can ship first.
**Every stage gets its own drawing session (`/design`, Artifact, true size) before it is built.**

## 5. Stages

### Stage 0 — Trust pack (item 1)
**0a · Fix what a board would find** (each is a real defect; most belong to Club Tier Stage 8 Release readiness, which
points here, so they aren't tracked twice)
- [x] **Third access sweep** (replaces "contact-email leak", which was already fixed `b15b01fea` 2026-10-16). It is
  report-only first, on the pattern of the second sweep (`TEAM_UPDATE_ALLOWLIST_FIX_PROMPT.md` § Second sweep). It covers
  every route and page added or changed since 2026-10-16, reads as well as writes, tenant boundaries and seat by seat.
  Each finding is fixed with the owner's go. It is the evidence behind the pack's "doesn't leak", and it comes before Stage 2.
  → **Swept 2026-11-10, report [`BOARD_READY_ACCESS_SWEEP_3.md`](BOARD_READY_ACCESS_SWEEP_3.md): 2 serious, 5 medium, about
  25 small; nothing reads another club's people.** Serious: (1) inside a club, assistant coaches, scorekeepers and staff
  read the tournament emails and their recipient lists; (2) any signed-in account can delete or replace any club's rules
  files. ~~Both are proven on dev and the same code is on production. Fixes are awaiting the owner's go.~~ **Fixes A–E
  committed 2026-11-11** (Wave 2, prompts in `BOARD_READY_PROMPTS_INDEX.md`): A `3d9b1ec13` (findings 1 + 3), B
  `b164c707e` + `ad978ce6b` + `551bd4f82` (finding 2: the files, the link rows, the rules sections), C `ae474966e`
  (findings 6 + 7 and the public smalls), D `0d424d8bc` + `90d2f23b0` (demo billing refused, team pay-link version,
  throttles), E `d8a6bb4c0` (findings 4 + 5 and the seat smalls). All are in `release/2026-11-15`. The report's seat
  table is the source for the pack's "who can see what".
  **Census against the code, 2026-11-16 (read-only; every item of the report re-checked on `dev`): 48 items · 28 fixed
  and confirmed · 9 left open on purpose (owner calls) · 9 open with no ruling (all small) · 2 answerable only on
  production.** None reads another club's people. The report's own status words are stale in places (its line "returning
  -player scan: still open" is fixed by `d8a6bb4c0`; "a See it live session can create real clubs, leagues" is now true
  only of a coach's team, the other two being turned away by the one-club rule). Until the 18 are ruled and the chosen
  fixes are live, the public roadmap says "with its fixes live", never "every finding fixed"
  (`PRODUCT_ROADMAP.md` §4 item 5). **Now said, 2026-11-24:** the fixes went live in the 2026-11-22 promote, so the
  roadmap's line is "A full access review of who can see what, every finding resolved" (call 22); "every finding fixed"
  stays unsaid, because some findings were accepted by decision.
  **The owner's checklist, published 2026-11-16:** https://claude.ai/artifact/2KZrC64ucjBpWCgMkfPCej (source
  `BOARD_READY_TRUST_CLOSE_CHECKLIST.html`). Part A is the 18 open items as calls, each with a recommendation, plus two
  production checks, one new finding and the public wording; nothing is built until it is pasted back.
  **Pasted back 2026-11-18: Part A 22/22 all as recommended (rulings recorded at the top of `BOARD_READY_ACCESS_SWEEP_3.md`);
  Part B PASSED 8/8; Part C PASSED 16/16 (first restore rehearsal done). Facts written to
  `docs/agents/ops/BACKUPS_AND_RESTORE.md`.** Open after it: the owner's go to build fixes 1–14 + call 21 (call 12 needs a
  drawing first), the production read of old link rows (call 19; RUN 2026-11-18, read-only: 3 link rows, none pointing anywhere but a web address, nothing to clean), and the public wording (call 22) once the fixes
  are live.
  **Call 12 (a team's pay link: "Send a new link") DRAWN 2026-11-18, round 2 after `/design` + `/ux`:**
  https://claude.ai/artifact/XGaoqcuEuo2973Mc4vsq5F (source `BOARD_READY_PAY_LINK_BUTTON_DRAWINGS.html`). **ALL NINE
  ASKS RULED 2026-11-18, as recommended (1A–9A)** (paste-back "Pay link button (drawings Nov 18, 2026)"):
  1. one Pay link line under the payments on every team, its ⋯ holding both items, and the due row keeps only Record;
  2. the same people as Email the pay link (owner, admins, Run tournaments);
  3. "Stop the pay link" when no new link can go out;
  4. no copy button;
  5. the old link's words unchanged;
  6. the dispute is asked in the same window before anything stops, with "Only stop the link";
  7. the line reads "Pay link replaced/stopped {date}" until the next send;
  8. stopping still works on a completed tournament, a deliberate exception to the lock;
  9. Stop answers red-tinted, "Send a new link" lime. The drawing widens the premise: a paid team has no
  pay-link control today (the only ⋯ sits on the last "Still due" row), and it is the team whose forwarded link shows
  receipts. So the proposal is one "Pay link" line under the payments on every team, offering "Send a new link", or
  "Stop the pay link" when no new link can go out. Build notes the drawing records:
  - the record must be told when a link was replaced, whether to show the line, and whether the team ever paid online;
  - the server should send back a cause code instead of its refusal sentence (its "tournament over" sentence misreads here);
  - a dispute-first, stop-only answer is about a day of work with tests;
  - a family who has the old page open but hasn't pressed Pay is refused, and that gap is accepted, not closed.
  The build is its own session, from the build prompt written 2026-11-18 (`BOARD_READY_TRUST_FIX_PROMPTS.md` P6, queue row 6).
  Mig 467 was applied to production 2026-11-15 (release history), so the build has no production order of its own unless it
  adds a migration.
- [x] **Two-step sign-in** (§7b step 3). **Drawn 2026-11-10; ALL ASKS RULED 2026-11-10** (ask 1 as amended by the owner; asks 2–8 and A–F as recommended,
  owner: "I agree with the recommendations on this mockup"). **Build prompts written 2026-11-10: `BOARD_READY_TWO_STEP_BUILD_PROMPTS.md`
  (Part 1 Opus, 2 Sonnet, 3 Opus, 4 Sonnet).** **All four parts built, committed and walked** (the "Part N BUILT" notes
  below hold the detail): Part 1 `7c8f092ab` (walk §511 24/24), Part 2 `0a0ee533d` (§513 28/28), Part 3 `5a22b498a`
  (§515 35/35), Part 4 `24e5b9e45` (§520 29/29); all in `release/2026-11-15`. What is left is the open owner calls in
  those notes; none blocks a build. Drawings (round 3, after `/design` + `/legal` and the ask 1 ruling):
  https://claude.ai/artifact/5b956A7svYzjzmZhZUfnkc, source `BOARD_READY_TWO_STEP_SIGNIN_DRAWINGS.html`. Prompt:
  `BOARD_READY_W1_TWO_STEP_SIGNIN_PROMPT.md`.
  - **Decisions (owner asks 1–8, A–F on the drawings' Asks tab; all RULED 2026-11-10, 2–8 and A–F as written
    below):**
    1. **RULED (owner 2026-11-10): offered to everyone; the club decides.**
       - Two-step is available to every account and off unless the person turns it on.
       - A club (any organization kind, every plan) may require it with two owner-only switches, both off by default:
         **"Require it for the board"** (owner, admins, treasurer, registrars, league admins) and **"Also require it
         for coaches"**.
       - **FieldLogicHQ platform staff must always use it** (no grace).
       - Owner's reasoning: required two-step would be a nuisance for the average volunteer coach or admin, while a
         switch satisfies a board with security-minded members.
       - Agreed in the same reply:
         - turning a requirement **off** asks for the owner's code and emails the club's other admins and treasurer;
         - the owner must have two-step on before turning a requirement on;
         - the owner sees a one-time prompt on Overview;
         - every switch change is a club audit line;
         - the 14-day grace period starts when a switch is turned on.
       - One person with any seat a club requires must use it; once on, every sign-in asks.
       - *Replaces* the earlier recommendation (required for the money and family-file seats).
       - **Consequences, recorded so they are not a surprise:**
         - "we offered it" holds in our terms with clubs (the organization's choice), but is a mitigation, not a
           shield, with a privacy regulator;
         - the privacy policy says "available; an organization can require it", nothing stronger;
         - the policy's medical-notes finding 5 stays **open**, reworded, not closed.
    2. Authenticator app only. No emailed codes: "Forgot your password?" goes to the same inbox, so a password plus an
       emailed code is the inbox twice. No SMS. A second device may be set up as a spare.
    3. Recovery:
       - ten one-time backup codes;
       - the club's owner and admins reset anyone but the owner and themselves (the person is emailed and signed out;
         club audit line), **and only when the account reaches no other organization**, because the authenticator is
         the person's, not the club's; otherwise it goes to support, with no reason shown to the club;
       - the owner is reset by support only: a request from the account's address, a confirmation link to it, an
         email to the club's other admins and treasurer (who can put it on hold), a 24-hour wait, and a cancel when the
         owner signs in with the real code; platform audit line written first.
       - **Known gap:** a sole owner gets only the wait. Recommended: support phones the owner on a number from the
         club's records.
    4. No "remember this device" box: staying signed in does the remembering. Required seats are asked again after
       30 days. Five actions ask for a code if the last one was more than 15 minutes ago: payout or bank details,
       adding an owner or admin, resetting someone's two-step, turning your own off, and new backup codes.
    5. "Sign out everywhere else", no device list (less personal information).
    6. Status column on Members (owner and admins) plus an Overview reminder; **not** on The board tab, where it
       would be a list of whose password is worth stealing.
    7. 14-day grace period (from the day a club switches a requirement on, or from accepting a new seat in a club that
       already requires it), a reminder screen at sign-in, two emails
       with no link, then setting it up comes first and only the club's admin waits. **Add "Change password"**: no
       signed-in person can change their password today.
    8. A "test organization" exemption set by platform admin, setting up refused for shared demo accounts, and one
       UAT account with a known authenticator key.
    - From `/design`:
      - A: a coach's reset door lives on the team staff page (coaches aren't managed in Members).
      - B: Done explains on press.
      - D: the data face is a named exception for recorded codes.
      - E: past the deadline stays amber.
      - F: the Overview reminder follows the one-notice rule.
  - **Census facts the build stands on (2026-11-10, checked against the code):**
    - no two-step code exists;
    - one shared sign-in page, a browser password sign-in (`lib/auth.ts`), and five other callers that must hand off
      to the code step;
    - `proxy.ts` skips every `/api/*` route but `/api/admin`, so enforcement belongs in `lib/api-auth.ts`
      (`getAuthenticatedUser` → `getAuthContext*`, about 265 routes), `lib/platform-auth.ts` (about 87 routes) and the
      guards that call `getUser` themselves (`coach-team-guard`, `families-auth`, `supabase-server`);
    - **platform "sign in again" (`lib/platform-sign-in-again.ts` `checkPasswordAgain`) replaces the session with a
      password-only one and must become a code check**;
    - the tournament demo's shared user is the **owner** of its org, and setting up an authenticator signs out every
      other session, so set-up must be refused for demo users;
    - the Milton links and probes skip passwords by design (they need the exemption);
    - `ensureFixtureUser` password resets don't remove factors.
  - **Sign-in service facts (supabase.com, read 2026-11-10):**
    - authenticator enrol, challenge, verify and an admin delete exist;
    - assurance level and methods are in the session token;
    - recovery codes are **experimental**, and there is no "remember this device";
    - verifying an enrolment signs out other sessions;
    - ~~not documented, verify on dev before building~~ **Proven on dev 2026-11-11 (Part 1 Step 0, throwaway users,
      deleted after; probes `.probe/mfa-step0*.mjs`, not committed):**
      - **a refresh keeps the code level.** Three refreshes (same client, a fresh client holding only the refresh token,
        again) all stayed `aal2`, and the `amr` `totp` timestamp **did not move**, so the 30-day re-ask and the
        15-minute check can both read "when the code was last typed" from the session token. Typing a code again later
        moves it (it is the latest verify). A new password sign-in is `aal1` with `nextLevel aal2`.
      - **verifying a set-up signs out every other session immediately**: the other device's unexpired access token is
        refused by `getUser` ("Auth session missing") and its refresh token is gone. A sign-in code (a challenge, not a
        set-up) signs nobody out. So "your other devices were signed out" is true, and a server check that calls
        `getUser` sees it at once; one that only decodes the token would not until it expires (≤1 hour).
      - **limit: 10 authenticators per person, counting half-finished ones** (`too_many_enrolled_mfa_factors`, whose
        message wrongly says "verified"). Ten abandoned set-ups block an eleventh, including a real one.
      - **half-finished set-ups are swept by the service only when the person starts a new one, and only those older
        than about 5 minutes.** So we still clear the person's own unverified ones on each new attempt (an `aal1`
        session may remove an unverified one; admin delete works too).
      - **friendly names must be unique per person, and "no name" counts as one name**: a second unnamed set-up fails
        `mfa_factor_name_conflict`. Name each attempt, or clear first.
      - **a password-only session, once a code is on, cannot**: start a new set-up, remove the authenticator, change the
        password, or change the email (all "AAL2 required"). A stolen password alone cannot turn it off.
      - **⚠ the same code is accepted twice within its 30-second window** (no replay record). Harmless at sign-in
        (both are the person's), but the five "ask for a code" actions and backup codes must not rely on the service
        for one-time use; our backup codes are marked used by us.
  - **Part 1 (the foundation) BUILT 2026-11-11, committed `7c8f092ab` 2026-11-11 (mig 464 `6b19b5aca`); walk §511 ✅ 24/24 2026-11-11** (`BOARD_READY_TWO_STEP_PART1_WALK.html`).
    Rulings in the session (owner 2026-11-11): the database also requires the code (asked: yes); the merge-function defect
    fixed in its own commit (yes); dev requires two-step for staff like production, `TWO_STEP_STAFF_REQUIRED=off` the dev-only
    opt-out (yes). What was built, and where it differs from the outline:
    - **One server check.** Every server "who is signed in" goes through `lib/two-step-session.ts` (`getSignedInUser` /
      `readSessionTwoStep`); ~50 direct `getUser` calls were moved onto it, and `tests/unit/two-step-server-check-guard.test.ts`
      fails the build on any other session read (allow-list: the platform password clock for a staff account with no
      authenticator, and the demo doors' "whose session is this", which gates nothing). Kill-tested, 18 mutants.
    - **The rule** is `lib/two-step-rule.ts`; a club seat is checked in `getAuthContext` (only that club's routes and pages
      wait; personal routes such as notifications stay open, by design), staff in `getPlatformAdminContext`. A refusal is a 401
      `two_step_code` / `two_step_set_up` in a route and a redirect to the code or set-up step in a page.
    - **Census correction:** twelve places sign a person in with a password, not six; all twelve hand off through `signIn()`.
    - **Widened (ruled):** mig 463 puts a RESTRICTIVE `two_step_passed` policy on every table `authenticated` can reach (15)
      and `storage.objects`; mig 464 closes the two merge functions (sweep 3 finding 8).
    - **Lost phone:** a backup code lets that session in; "Set up my new phone" removes the old authenticator (the service
      will not add a second one to a password-level session) and marks the account `two_step_replacing` in `app_metadata`
      until the new one is verified, so two-step never silently turns off mid-way (/review finding).
    - **Not built here (later parts):** the Account section, "Lost your phone?" (the code step shows no link until Part 2),
      the switches' screen, the grace screens and emails, Members, Overview. A password reset asks for the code first; a
      reset let in by a backup code is saved by our server.
    - **Open owner calls from the build** (none blocks the walk):
      1. The code step's guessing limit is the sign-in service's own (a stolen password can call it directly); our code
         cannot add one without a production Auth setting, which this project does not change. Accept, or look at the
         service's MFA rate-limit setting later.
      2. Someone holding the password of an account with two-step OFF could turn it on and lock the owner out (true of a
         password change today too). Recommended: a "two-step sign-in was turned on" email to the account (Part 4, `/legal`).
      3. Backup codes are salted, not keyed, hashes (`/legal`: "one-way (hashed)" wording, not "secure"). A keyed hash needs a
         new server secret on production. Recommended: later, with Part 2's new-codes action.
      4. A page already open when a 30-day re-ask comes due gets plain refusals until it is reloaded. Recommended: Part 2
         adds one shared client handler for the `two_step_*` refusal.
      5. A team registration whose existing-account sign-in needs a code leaves the form (the 409 path); the person returns
         to an empty form. Rare. Recommended: accept for now.
      6. Staff "sign in again" accepts only the app's code, never a backup code.
  - **Part 2 (your account) — rulings at the UX summary (owner 2026-11-11, all four as recommended):**
    - **call 4:** ONE "type your code again" window for the whole product. A press refused for "type your code" (the
      15-minute actions AND the 30-day re-ask on an already-open page) opens it in place, and the press is sent again once;
      a press refused because two-step must be SET UP shows a notice with a link;
    - **call 3:** keyed backup-code hashes now, with "New backup codes"; codes already issued keep working; the new
      production secret is an owner step before the promote;
    - **the window takes a backup code, for everyone including staff (call 6):** staff's "sign in again" becomes the same
      window, keeping its own 10-minute rule and audit lines;
    - **staff doors ask too:** transferring a club's ownership, and adding a staff account or raising one to super admin.
    - Session calls (stated in the summary, not objected to): "Set up a new phone" while still holding the old one ADDS the
      new authenticator first and removes the old one after it is verified (no gap); the backup-code path keeps Part 1's
      mark-first order. Turn off is refused in any covered seat, grace included. Setting up a new phone asks for a code
      (tab 5's note; ask 4's list omits it). Payout coverage = every button that hands out a Stripe link where the bank
      account can change (connect, continue, dashboard, disconnect). Reported, not fixed: every ordinary "Sign out"
      already signs the account out on every device (the default scope). Part 4 + `/legal` emails: "two-step turned off",
      "password changed", call 2's "turned on".
  - **Part 2 (your account) BUILT + COMMITTED `0a0ee533d` 2026-11-11 (mig 468 `d44e62c93`, deploy-file line `bb0df394d`); owner walk §513 ✅ 28/28 2026-11-11**
    (`BOARD_READY_TWO_STEP_PART2_WALK.html`). What was built:
    - **One server helper** `lib/two-step-fresh.ts` (`requireFreshCode` / `hasFreshCode`; two-step off is never asked), wired
      into payouts (connect, continue, dashboard, disconnect), invite-as-admin and role→admin, staff's ownership transfer and
      staff accounts (add; raise to super admin; restore), new backup codes, set-up start AND verify, turn off, change
      password. `tests/unit/two-step-part2.test.ts` holds each door before its first write.
    - **One window** `components/shared/CodeAgainWindow.tsx`, opened product-wide by `CodeAgainProvider` (root layout; patches
      fetch once at module load; answers `two_step_fresh_code` and `two_step_code`, re-sends the press once; a notice for
      `two_step_set_up`; quiet for 2 minutes after a Cancel on the 30-day ask; `x-code-again: manual` opts out). One check
      `lib/code-again-server.ts` for everyone's route and staff's "sign in again" (which keeps its 10 minutes and audit).
    - **Account › Sign-in & security** (`app/(consumer)/account/security`), the rail row, the phone row, the console menu's
      row (`AccountMenu showSecurity`), "Back to your support console". Change password = cookie-less check (its session
      revoked; proved on dev), admin save, others signed out. Sign out everywhere else = `scope: 'others'`.
    - **Set up a new phone:** an `aal2` session ADDS beside the old one and verify removes the old one; a backup-code
      session keeps Part 1's mark-first order. **Turn off:** mark → remove all → confirm → clear → backup codes.
    - **Lost your phone?** on the code step; `lib/two-step-lost-phone.ts` returns `support` for everyone until Part 3 flips
      `CLUB_RESET_DOOR_BUILT`.
    - **Keyed backup-code hashes** (`k1:` HMAC under `TWO_STEP_CODE_KEY`; the old form still checked; dev value in
      `.env.local`).
    - **`/review` (high-risk, 4 lenses) found and fixed a Part 1 hole:** mid-replacement (mark set, no authenticator) the
      sign-in service lets ANY session set up a first authenticator and reach `aal2`. Now `aal2` counts for nothing while the
      mark is set (only our backup codes), and verify removes every other authenticator before it clears the mark. Also
      fixed: verify asks for a fresh code; staff's 10-minute window reads backup codes (was 15); the seat list fails closed;
      a future proof time never counts; ~10 client/robustness fixes. Not fixed (noted): a password-holder can burn the
      account's 10 window tries for 15 minutes; an `aal2` session can call the sign-in service's enrol/unenrol directly (our
      15 minutes guards our own doors only).
    - **Open owner calls from Part 2:**
      1. **The database half of the mid-replacement fix** (`public.session_passed_two_step()`, mig 463, still counts
         `aal2` and "no authenticator" while the mark is set, so a password-holder reaches the 15 tables directly during a
         replacement). Needs a small migration. Recommended: yes, before Part 2 is promoted.
      2. **`TWO_STEP_CODE_KEY` never reaches production:** `amplify.yml` copies server values one by one and has no line for
         it. Needs one line in the deploy file (shared automation: the owner's yes, its own commit) plus the value in
         Amplify. Until then new codes use the unkeyed form (today's).
      3. Staff "Back to your support console" wording; the reason sentence says "Required" during a seat's 14 days too.
  - **Part 3 (the switches, the grace period, the resets) — rulings at the UX summary (owner 2026-11-11, all four as
    recommended):**
    - **admins see the switches read-only:** an admin gets the Settings tab with ONLY the two-step card (read-only, "only
      the owner changes this"); every other Settings card stays owner-only;
    - **"reaches no other organization" = any live tie:** a seat in another organization (any status: invited, active,
      suspended), a Coaches Portal team of their own (free or paid), coaching a house-league team in another club, or a
      family link to another club (anything but declined / revoked). Unsure = support resets it;
    - **a coach's reset door is drawn now** (the club's team staff page person window), built in Part 3 after the owner's yes;
    - **the owner-reset job runs every hour**, so "24 hours" is 24 to 25.
    - Session calls (stated in the summary, not objected to): one new migration (the job's schedule and the confirmation
      link's stored hash; a scheduled job cannot exist without one); the turn-off email also reaches the club's other
      owners; after a reset a seat that requires it is sent to set-up at the next sign-in, and anyone else simply has it
      off (the email says so); a code from the app or a backup code, typed at sign-in during the wait, cancels an owner
      reset; support gets Hold / Release / Cancel on a waiting reset.
  - **Part 3 BUILT + COMMITTED `5a22b498a` 2026-11-11** (mig 469 applied to dev; mig 470, the hourly schedule, applied to dev on
    the owner's yes and committed on its own `d5f9f7f52`; owner walk §515 PASSED 35/35 2026-11-12 `BOARD_READY_TWO_STEP_PART3_WALK.html`, fixture `.probe/two-step-p3/fixture.mjs`,
    `--undo` after the walk). Coach door drawn and approved the same day (`BOARD_READY_TWO_STEP_COACH_RESET_DRAWINGS.html`,
    A1–A3 as recommended). What was built:
    - **The one reset order** `lib/two-step-reset.ts` (`removeEveryAuthenticator`, now also Part 2's turn off; `resetTwoStep`
      = signed out → removed → signed out again). **The club's rule** `lib/two-step-club-reset.ts` (`clubResetDoorRule`,
      `accountReachesAnotherPlace` = any live tie, fails toward support), read by the Members door, the coach door and "Lost
      your phone?" (`CLUB_RESET_DOOR_BUILT = true`). **The club's run** `lib/two-step-club-reset-run.ts` (rule again → the
      viewer's fresh code → reset → club audit line → email).
    - **Switches:** Settings card `TwoStepRequirementCard`, route `/api/admin/org-settings/two-step` (owner changes; admin
      reads, and gets the Settings tab and an open hub row for this card alone; ON needs the owner's own two-step; OFF asks the
      code and emails the club's other owners, admins and treasurer; audit lines `two_step_requirement_on/off`).
    - **Grace:** `lib/two-step-grace.ts` written at every place a covered seat begins (7 sites, test SEAT_STARTS); the login
      page sends a covered person with two-step off to the set-up page's club screen (`why=club`; the gate adds `why=required`):
      during the 14 days "Remind me next time (N days left)", after them "Go to my other teams instead" when the status
      route's `elsewhere` says so.
    - **Support's reset** `lib/two-step-support-reset.ts`: person record › Account (fact, door, record window with How/Why,
      waiting callout with Hold / Release / Cancel / Run it now), confirmation page + POST route (token hashed, 3 days),
      the club notice (no link, Reply-To the contact address), the 24 hours (dev-only `TWO_STEP_RESET_WAIT_MINUTES`, set to 3
      in `.env.local`), the hourly job route, cancel on a real code (the code step's call, the backup-code route, the sign-in
      landing). Audit lines person-level (org null, club in the value) so they show on the person's Story. Mig 469:
      `organization_id` nullable (support also resets a person who owns no club, as "Lost your phone?" already promises),
      token hash, expiry, club notice count, cancelled_by, one open reset per person.
    - **`/review` (high-risk, 4 lenses) found and fixed:** the hourly run CLAIMS a row before resetting (two runs, a hold or a
      cancel could reset twice or a held one); a failed removal never clears the mark for an authenticator that was not the
      person's own before it began; the coach door's seat read fails closed; Release asks for staff's code; a team moving in
      gives grace only to staff newly seated; a re-pressed confirmation re-sends an unfinished club notice; an expired
      unconfirmed request no longer blocks a new one; staff in a club's 14 days no longer loop on "Remind me"; the set-up page
      never returns to itself; the hub's locked Settings row for an admin; Story titles and audit doors; stale errors in the
      coach window; the card's "has until" wording.
    - **`/legal` (light):** no CASL blocker; must-fix applied (the club notice's "reply" had no Reply-To); Part 4 lines in
      `docs/agents/legal/TWO_STEP_SIGNIN_PRIVACY.md` § Part 3.
    - **Open owner calls from Part 3:**
      1. ~~An owner or admin whose own two-step is off can reset others / turn a requirement off with the password alone~~
         **RULED 2026-11-11 (owner, as recommended) and BUILT:** both reset doors show "To reset it, turn on two-step sign-in
         for your own account first" (`own_first` in `clubResetDoorRule`; the run refuses it before asking a code), and the
         switch route needs the owner's own two-step to turn a requirement on OR off.
      2. **Mig 470 (the hourly schedule)** — **owner yes 2026-11-11: applied to dev, its own commit**; on production after mig
         469 and the code (MANUAL_PROD_STEPS).
      3. **The contact address is the reset's hold line:** confirm `hello@fieldlogichq.ca` is read daily while a reset waits.
      4. Noted, not fixed: the support-only line tells an admin the account reaches *somewhere* else (accepted by the ask 3
         ruling); the club's audit line is written after the reset (support's is before); a super admin can start a support
         reset on a staff account; Help still says an admin can't open Settings (Part 4 `/docs`).
  - **Part 4 (what the club sees, and the words) — rulings at the UX summary (owner 2026-11-12, all four as recommended):**
    - **five emails, not two:** the two grace emails (when the 14 days start; 3 days before they end) AND the three account
      alarms the plan carried here from Parts 1 and 2 ("two-step was turned on" — Part 1 call 2 — "turned off", "your password
      was changed"), all with no link, all through `/legal`;
    - **Members reads only the club's own people:** the list's one platform-wide 1,000-account read (past it, emails and last
      sign-in went blank, and the new column would read Off) is replaced by a read of just this club's people, in this change;
    - **the 3-day email rides the existing hourly two-step job** (no new schedule), with one small database change: a
      "reminder sent" stamp so nobody gets it twice;
    - **one notice spot on Overview, two-step first:** the owner's one-time card and "N people still need to set up" share
      the single spot under the bar with the What's-new line, and a two-step notice goes first.
    - Session calls (stated in the summary, not objected to): the column, the phone line, the coaching-staff words and the
      export column are for owners and admins only (a treasurer or registrar who can open Members does not get them); a seat
      no switch covers (staff, volunteers) reads only On or Off.
  - **Part 4 BUILT + COMMITTED `24e5b9e45` 2026-11-12 (mig 475 applied to dev; prod BEFORE the code), walk §520 ✅ 29/29 2026-11-12** https://claude.ai/artifact/Rm73xYcDckZZzuPWv5c18b
    (`BOARD_READY_TWO_STEP_PART4_WALK.html`, built by `.probe/two-step-p4/build-walk.cjs`; fixture `.probe/two-step-p4/fixture.mjs`
    prompt | members | run-job | code | undo). Mig 475 applied to dev (prod BEFORE the code; MANUAL_PROD_STEPS). What was built:
    - **One read of the club's own people** `public.people_sign_in_facts(uuid[])` (mig 475, server key only) → `lib/two-step-club-status.ts`
      (`peopleSignInFacts`, `memberTwoStep`, `clubTwoStepWaiting`); the Members route no longer calls `auth.admin.listUsers`.
    - **Members:** `twoStep` on each row only for an owner/admin viewer (the route decides; the screen follows what came back);
      column, phone line, coaching-staff words, export column. Suspended = On/Off only. The board tab untouched (test).
    - **Overview:** `GET/POST /api/admin/org-settings/two-step/overview` + `TwoStepOverviewNotice` in the one notice spot, What's
      new as its fallback. The owner card closes on ×, Open Settings, the Settings card's owner visit, or a switch turned on
      (`two_step_prompt_closed_at`).
    - **Emails** (`lib/two-step-email-words.ts`, split out so tests read them): the two grace emails sent ONLY by the hourly
      two-step job (`lib/two-step-grace-emails.ts`; session call: also the "started" one, never inside the owner's press —
      paced, 15-second budget, claimed per deadline in `two_step_grace.start_email_for` / `reminder_sent_for`); the three
      account alarms from set-up verify, turn off, change password and the backup-code reset (5-second limit, after the
      change; they say only what happened).
    - **Copy pass** (`/marketing`, 35 word changes across Parts 1–4: "authenticator app" everywhere, "requires" not "asks",
      the lost-phone choices say what happens next, "owners, admins and treasurer", "N days left"). **`/legal`**: no CASL
      blocker; two must-fixes applied (the alarm emails no longer claim a sign-out or old-phone removal that failed); policy
      follow-through applied (privacy draft §3/§5/§9/§10 + notes, finding 5 reworded and open, LEGAL_FACTS line, BREACH_PROCEDURE
      fraudulent reset, L16). **`/docs`**: new "Two-step sign-in" section in the club guide (7 answers, 3 FAQs) and the coaches
      guide; Members, Settings and roles text (admins read the Settings card), sign-in help; the owner/admin role path.
    - **`/review` (high-risk, 4 lenses) found and fixed:** the job's 80-second budget against the app's ~30-second limit (an
      email could be lost); a give-back that could clear a newer deadline; the password email sent before the sign-back-in with
      no time limit; suspended members shown amber; a no-mail-key machine counting every hour as failed; a malformed flag that
      could fail the whole Members read; a line break in a subject.
    - **Open owner calls from Part 4:**
      1. **The plain "Forgot your password?" reset sends none of our alarms** (it changes the password in the browser). Covering
         it means switching on the sign-in service's own "password changed" notice in production Auth settings (not done: the
         project changes no production Auth settings). The alarms' own advice points people to that reset.
         **Closed another way (2026-11-18).** The owner switched the host's stock notice on that day and off again the same
         day. Production Auth has no custom mail server, so the host's mailer reaches only the project's own team: the stock
         notice never reached a customer, and on an in-app change it doubled our alarm. Instead our own "password changed"
         email now covers the ordinary reset too (`15514dbd9`, on `dev`; production gets it with the next promote, and until
         then an ordinary reset there sends nothing, as it always has). **Recommended (`/plan`, Data Terms follow-through
         Section 2): keep it this way.** That is option (b), already built. Option (a), pointing production Auth's mail at
         Resend and switching the stock text back on, is not needed: every account email already goes out from our own sender,
         and a second template would be a second wording to keep in step. Nothing is owed on rewording the stock text.
         Noted, not fixed: the route's "changed in the last 5 minutes" test reads the account's last-updated time, which other
         account changes can move too, so a signed-in person could prompt one "password changed" email to their own address after
         another kind of change (self only, at most one per 10 minutes).
      2. **The contact address now carries six emails' "write to us"** and the Part 3 hold promise: confirm it is read daily.
      3. **`TWO_STEP_CODE_KEY` on production** (Part 2 call 2) must exist and be backed up before the first backup code is made
         there (`/legal` carried it to `/release`).
      4. Copy-pass items left for you: the "Scan" step label on a phone (the drawn labels), the wait after too many wrong
         codes (the service's own number is unknown, so "a few minutes" stays), and whether Account's backup-code line splits.
      5. Noted, not fixed: a hand-edited earlier switch time could push a deadline later; the tournament-only Overview gets no
         notice (it never had the What's-new line either); the support reset's free-text Why has no "don't name anyone" hint
         or retention (L16, `/legal` asks for a `/plan` item).
  - **Build outline:**
    - server enforcement in the helpers above;
    - pages route a password-only session in a required seat to the code or set-up step;
    - our own hashed backup codes, unless the service's codes are stable by then;
    - the re-ask clock from the session's methods;
    - probably one migration: the organization's coach switch and test exemption, backup codes, grace start, and a
      waiting owner reset (existing org and platform audit logs, no new log), with the dictionary and snapshots in the
      same unit;
    - `/docs`: a new "Two-step sign-in" article plus Members, Account and sign-in help;
    - **no change to production Auth settings** (the authenticator is already on there);
    - verify first whether a Premium coach holds an org owner seat.
  - **`/legal` (light, 2026-11-10), no blocker:**
    - *Now:* the Terms draft §3 gains a "Two-step sign-in" paragraph (we may require it; the organization may
      require it; owner resets may take time and need confirmation), and §14 says requiring it for coaches is the
      organization's call, so a later launch needs no change notice.
    - *After the build:*
      - privacy policy §10 gains the drafted paragraph ("scrambled" only if the codes really are hashed);
      - §5 says admins see the on/off status, never codes, apps or devices;
      - §3 and §9 gain the new data kinds and their retention;
      - **finding 5 is reworded, not deleted**: after the ask 1 ruling, every club seat that can open medical notes
        is offered, and required only where the club switches it on;
      - the "No MFA exists" line in `LEGAL_FACTS.md` changes;
      - `BREACH_PROCEDURE.md` gains "a fraudulent reset";
      - the support note joins L16.
    - Applied to the drawings: the admin email no longer says why the owner asked, admins can hold the reset, the
      cross-organization refusal gives the club no reason, and the email reads "This email has no link on purpose".
    - CASL: all of these emails are non-commercial (security and account facts); keep any offer out of them.
    - For a lawyer, optional: the owner-reset check against PIPEDA 4.7, the Terms for a consumer coach, and consent for
      telling the club's admins.
- [x] Org delete removes its file storage — built, committed `45c134bea` 2026-11-15 (`BOARD_READY_ORG_DELETE_FILES_PROMPT.md`;
  deployment state: the release-history record). Demo clubs refused (owner 2026-11-15). Findings: deleting one tournament,
  rep team, player or person still leaves its files; the dev club fixture files sample documents under the web name.
- [x] Backups: confirm what the Pro plan does (daily backups vs point-in-time recovery), decide whether PITR is worth the add-on, and write it down in `docs/agents/ops/`.
  **Done 2026-11-18:** the trust close-out checklist's Part B (the backups read off the host's screen, 8/8) and Part C
  (the first restore rehearsal, 16/16) passed; written in `docs/agents/ops/BACKUPS_AND_RESTORE.md`. Ticked 2026-11-19.
  **RULED 2026-11-16 (owner): daily backups are sufficient; no point-in-time recovery add-on before a single customer.**
  Left: write down what the daily backups are (how long they are kept, read from the host's page, not from memory).
  **Owner's steps written 2026-11-16** in the same checklist (https://claude.ai/artifact/2KZrC64ucjBpWCgMkfPCej):
  Part B reads the backups off the host's screen; Part C rehearses one restore into a separate project and deletes
  it. The ops write-up in `docs/agents/ops/` is written from his paste-back. What the host's own pages say (read
  2026-11-16, to be confirmed on screen in Part B): Pro keeps the last 7 days of daily backups;
  **a database backup does not include uploaded files** (logos, rules files, player documents: only their records),
  and a deleted file cannot be recovered, so the pack says "daily backups of the database" and never implies files;
  a restore over the live project means downtime.
  **Finding while writing the rehearsal (2026-11-16):** a restore into a new project copies the scheduled jobs and the
  Vault keys, and the host starts those jobs at once, so the copy calls the live site's job routes with a valid secret
  (the 5-minute game-change notices and the 15-minute web-address check included). Part C switches the copy's jobs off
  and deletes its two keys by hand; both statements were proven on dev in a rolled-back transaction. The durable fix
  (the live site refuses a second caller for the same job and minute) is the checklist's call 21, and matters before
  the roadmap's quarterly restore drill.
- [x] Publish the legal pages (privacy policy, terms) already tied to `GST_HST_STAGE6_TERMS_PLAN.md`, so this plan does not duplicate that work.
  **Done 2026-11-17** (GST/HST Stage 6 step 6.7: both frozen as version 2026-11-17 and switched on; deployment state is in
  the release-history record). Ticked 2026-11-19.
- [ ] Data-processing terms for clubs and a sub-processor list via `/legal`. **Drafted 2026-11-18** (`docs/agents/legal/drafts/DATA_TERMS_FOR_ORGANIZATIONS.md`, `drafts/SUBPROCESSOR_LIST.md`; research `BOARD_READY_DATA_TERMS_REVIEW.md`); **owner questions 1–11 RULED as recommended 2026-11-18**; **both texts owner-approved and the owner's five steps done 2026-11-18** (ImprovMX agreement countersigned; the host's "password changed" email switched off; server logs expire after 90 days; supplier notices subscribed; the four dates filled); `/accounting` answered the objection refund (0a-6 below) and `/plan` planned the two pages (0a-5 below). Left: the `/legal` record pass and Terms edits, and the AI rule written into `AGENCY_RULES.md`.
- [ ] **0a-5 · The Data Terms page and the list of companies** (planned 2026-11-18, `/plan`, Data Terms follow-through
  Section 2; no code yet). Brief: `docs/agents/legal/DATA_TERMS_ACCEPTANCE_NOTE.md`. Both texts owner-approved 2026-11-18.
  - **What a club sees (UX summary).** Two new public pages beside the Terms and the Privacy Policy, reached from the same
    places: the site footer's legal links, Terms §4, and later the Security page.
    - *Data Terms for organizations*: what we promise about the club's data. It is part of the Terms, so it changes only
      when the Terms get a new version; each version keeps its own dated page, with the same "earlier versions" line as the
      Terms. Nobody ticks anything new: a club's existing Terms tick covers it, and the acceptance record does not change.
    - *The companies that handle your information*: one page naming each supplier, what it does, whose information it
      touches and where. It is a living page: it changes without a Terms version, and every change adds a dated row to its
      "Changes to this list" table.
    - A new supplier: the owner emails each organization's owners by hand from the business address, 30 days ahead, and
      records the date in that table. No send button is built at today's size.
    - Who: everyone (public pages, no sign-in, no plan gate). Nothing changes inside the product.
  - **Recommended sequence (by dependency).** Both pages go live the day the held Terms version publishes with the
    Payments Terms, and T1–T4 ride that version:
    1. *Build the shape ahead* (one session, any time before that day; no database, no drawing, as the pages use the
       Terms' page layout): routes, registry entries, guards, footer links. With no version file yet both pages answer
       "not found" and the footer shows no extra link, so the build can reach production early and show nothing.
    2. *On the publishing day*, the commit that freezes the held Terms (with T1–T4), the privacy version (P1–P4 name
       ImprovMX) and the Payments Terms also writes the Data Terms version at the Terms date and the list's first version.
       The owner reads them on dev before the promote, as at 6.7.
    - **The Payments Terms day is never held for these pages.** If step 1 is not built by then, the held Terms publish
      without T1–T4, and T1–T4 and both pages ride the next Terms version (a minor change with no fresh acceptance, so the
      fallback costs one more version and nothing else). The privacy draft already cuts its list sentence on the same rule.
    - The list never goes live before the privacy version that names ImprovMX (the list draft's own rule); the cross-check
      guard below enforces it.
  - **Fit to the existing legal pages** (census 2026-11-18):
    - *Data Terms*: a frozen dated file per carrying Terms version (`lib/legal-documents/data-terms/<terms-date>.md`), its
      sha256 in `lib/legal-documents.ts`, checked by `tests/unit/legal-documents.test.ts` exactly as the Terms and Privacy
      are (frozen hash, every file listed, no owner notes or brackets). New guard: every Data Terms version date is a Terms
      version date and that Terms file names the Data Terms (T1), so the Data Terms can never change without a Terms
      version. The page in force is the newest Data Terms version at or before the Terms `current`. It is not a door
      document: `legal_acceptances`, the doors' `currentVersion` and the accept-again screen are untouched, and a guard
      asserts the doors still record only Terms and Privacy. Check while building whether adding it to `LegalDocKey`
      widens any door's loop; if it does, give it its own registry entry instead.
    - *The list*: one living file (`lib/legal-documents/subprocessors.md`) with a registry entry `{ lastChange, sha256 }`.
      Guards: a text edit without a new dated change row and a moved `lastChange` fails the build (the table cannot be
      skipped); `lastChange` equals the newest row; every company in the list's table is named in the privacy version in
      force (the drift the page exists to prevent, and what keeps the list from going live before ImprovMX is named); no
      owner notes or brackets.
    - *Addresses*: built only in `lib/legal-paths.ts` / `lib/legal-links.ts` (the legal-links guard): `/legal/data-terms`
      (and `/legal/data-terms/<date>`) and `/legal/subprocessors`, with short redirects `/data-terms` and `/subprocessors`
      shaped like `/privacy` (the frozen Terms link by the short form), added to the route list in
      `tests/unit/legal-links-surfaces-guard.test.ts`; in no sitemap.
    - *Links*: the marketing footer (`components/Footer.tsx`), each link rendered only when its page has a version. Not
      `LegalFootLinks` at the sign-in doors: those keep Terms and Privacy, the two things a person accepts there. Phone
      width checked with `check:layout --changed` (four links in the footer row).
    - *The draft preview cannot serve these.* Since 6.7 the switch is `published`, so preview mode never runs
      (`lib/legal-pages-switch.ts`). Nothing is revived for it: the texts were approved from the drafts, and the owner reads
      the rendered pages on dev after the publishing commit.
    - Security page (0c): links both through `legalPageHref` when it is built.
  - **Asks — RULED 2026-11-19 (owner: "I agree with your recommendations", all three as recommended):** (1) T1–T4 ride the held Terms version, with the
    fallback above; (2) the addresses `/legal/data-terms` and `/legal/subprocessors` ("sub-processors" is the word a
    board's checklist uses; the page title stays in plain words); (3) the footer only, not the sign-in doors.
  - **Words for `/marketing`** (one pass in the build session): the two footer link words and the list page's title line.
  - [x] Build session (the shape): routes, registry entries, the guards above, footer links. `/docs` writes the help line
    that names the pages for the publishing day, not before (help must not point at a "not found" page). **Built
    2026-11-19.** Both pages answer "not found" with no
    title, and the footer shows neither link. Three things differ from the fit above, on purpose:
    - *The list is frozen dated copies, not one living file* (`lib/legal-documents/subprocessors/<date>.md`, the Terms'
      own mechanism). One file plus its hash could not prove a new change row was added: an editor could update the hash
      and skip the row. Now each change is a new copy that adds exactly one row dated that day and leaves every earlier
      row as it was. The newest copy is the page; older copies are the record of what the list said, not pages.
    - *Neither page is a `LegalDocKey`.* That key is the doors' acceptance contract (`current` / `oldestAccepted`, and a
      test requires both once published), so adding the Data Terms there WOULD have widened it. They have their own
      registry entries, and a guard pins the doors to Terms and Privacy.
    - *Added by the review:* the words `data-terms` and `subprocessors` are reserved org addresses; a "§N" after "Data
      Terms" or "Payments Terms" on the Terms page no longer links to the Terms' own section (the held Terms draft has
      both); no text in force may link a page with no published text (so the same-day fallback is enforced), and the
      Data Terms in force must be linked from the Terms in force.
    - Words (`/marketing`): footer links "Data Terms" and "Companies that handle your information"; the list's title "The
      companies that handle your information"; under it "Last changed {date}" (`/legal`: a list changes on the notice
      day, before the company starts, so "Effective" would misstate it).
    - Advisory for whoever builds the Terms' `upcoming` version: a page refuses a version newer than the one in force.
  - [ ] Publishing commit (the Payments Terms day): the version files, T1–T4 in the Terms, the Data Terms §6 address filled.
    The build checks each file as it lands (`tests/unit/legal-data-terms-and-list.test.ts`):
    - each file starts at its first section: no `#` title, and no heading repeating the page title (the list draft's
      "## The companies that handle your information" is not copied);
    - the Data Terms file is named for the Terms version date, and that Terms text links `[Data Terms for
      organizations](/data-terms)`;
    - the list's first copy is named for the day it publishes, and its one change row is dated that day in words
      ("November 19, 2026");
    - every company in the list's table is in bold and named in the Privacy Policy in force, so the privacy version that
      names ImprovMX publishes the same day;
    - each change row names the day a new company STARTS (`/legal`), since the copy publishes on the notice day.
- [ ] **0a-6 · Refunding unused plan time** (`/accounting` 2026-11-18, `docs/agents/accounting/REFUND_UNUSED_PLAN_TIME.md`;
  it serves the Data Terms §6 objection refund and the Terms §8 "we end your plan" refund). Workable by hand today:
  platform admin "End now" on the day the club picks, then "Refund this charge" → Part of it, which issues a credit note
  reversing the tax. Two gaps, no code yet:
  - [ ] (a) Nothing computes the unused part: staff work out days left ÷ days paid × the before-tax amount by hand. A
    figure on the refund screen (the paid period and the end date) would remove the arithmetic. **HELD (owner
    2026-11-19)** until the first such refund is near; until then the `/accounting` note is the procedure. Not built.
  - [x] (b) Can a coach paying for several portals be refunded at all? **Checked 2026-11-19: no real case today.**
    - **The refusal:** `clubStripeFacts` → `customerSharing` (`lib/console-money-store.ts`, `lib/console-money-stripe.ts`).
      It marks the customer shared when the number of `organizations` rows carrying it is not exactly 1, or when a
      portal on it is paid by another club or by no payer. A shared customer is refused everywhere in the console: the
      refund route returns "That charge is not this club's." with nothing sent, and the Money tab itself answers
      `shared` and reads no charges.
    - **Why a coach hits it:** a second portal's checkout reuses the coach's own Stripe customer
      (`buyerStripeCustomer`), and payment writes that customer onto each portal's organization row (`lib/team-checkout.ts`).
      Two personal portals means two rows, so the customer counts as shared. The `coversOtherPortals` carve-out only
      applies when a single organization row carries the customer.
    - **Production, counts only (2026-11-19):** 5 organizations, 1 portal, **0** organizations or portals with a real
      Stripe customer. So there are 0 customers on two or more organizations, 0 of them coaches' portals, and 0 coaches
      paying for two or more portals.
    - **Fixed anyway, owner "go ahead with the fix" (2026-11-19):** the first coach to pay for a second portal would have
      been refused. `customerSharing` now takes the list of organizations holding the customer. Several holders are not
      shared when every one is a portal the SAME person pays for as a person (no club payer). Anything else stays shared:
      two people, a club's own record, a portal another club pays for, or a portal with no payer. The rule runs everywhere
      it did before (each portal's Money tab, its refund, Needs a look, the Today count, the GST/HST return's "which club
      shows it"), and Find now asks the same rule instead of its own stricter copy. That copy had hidden a coach's portal
      even with ONE portal. Each portal reads the coach's whole customer, with the existing "covers other portals" line.
      This is the read the console already used for a coach's single customer, so ownership stays customer-wide. It is
      not per subscription: `/accounting` confirmed the credit note and our tax records follow the charge's own invoice,
      so the books are right from either portal's tab. Its note gained step 5: pick the charge for the portal being ended.
  - Note: Billing staff cannot refund a charge older than 6 months, so a late-year refund of a yearly plan needs Super admin.

**0b · ~~Canadian data residency~~** **RULED NOT MOVING** (owner 2026-11-10; §8 keeps the estimate). The pack states
plainly where data lives (USA, with the suppliers named), and that is all it needs to say.

**0c · The board pack** (written for a club board, not engineers; built after 0a so it can be honest). It answers the
board's two questions:
- [ ] **"Does our data leak, and is it sold?"** Security & privacy brief, two or three pages:
  - **never sold or shared for marketing**, backed by code facts in `LEGAL_FACTS.md`: no third-party analytics,
    advertising cookies, AI service or SMS;
  - who can see what (by seat, with the role table), and that platform staff access is audit-logged;
  - encryption;
  - sign-in (ruled 2026-11-10; the pack's line as written in two-step Part 4, 2026-11-12, use it as is): **"Two-step
    sign-in is available to everyone, and your club can require it for its board and coaches; FieldLogicHQ staff always
    use it."** Only once two-step is on production (the pack is built after 0a, so it can be honest);
  - how payments work: the club is the merchant and no card data is held;
  - backups and the breach procedure;
  - the club owns its data and can export and delete it;
  - sub-processors and what each does, with only the certifications stated on each supplier's page.
- [x] The **privacy policy published** (it is the promise "we don't sell your data" in writing), via the legal-pages
  work already tied to `GST_HST_STAGE6_TERMS_PLAN.md`. **Done 2026-11-17** with the Terms (the 0a box above). Ticked 2026-11-19.
  **Read this as "published in code".** Production reaches it with the promote that carries the legal-pages switch (the
  release history holds the day); on 2026-11-21 production was still `f12aad4d9` and the live pages answered "not found"
  (`/legal`, `docs/agents/legal/MILTON_PRESENTATION_SECURITY_BRIEF_REVIEW.md` §0). Until then nothing says "our published policy".
- [ ] **Security & privacy brief: WRITTEN 2026-11-21** (`/legal`), `docs/agents/legal/drafts/SECURITY_BRIEF.md`,
  published privately for the owner to share: https://claude.ai/artifact/2qBeedXuyYTRPs1MEo8TUR. Every line true on
  production today; its "Revise when" list names the releases that let it say more. The box above it ("Does our data leak")
  stays open until the owner has sent it.
  **v0.2 2026-11-21 (owner: "go ahead with both"): made generic for any prospect, with the checked diagram** (same link;
  the source file renamed from `MILTON_BOARD_SECURITY_BRIEF.md`).
- [ ] Architecture diagram and data-flow diagram (what a family's sign-up touches, end to end). **The architecture half is
  DONE 2026-11-21:** the "where your information lives" diagram, checked label by label (`/legal` review rows 1–10), is in
  the brief. **Left:** the data-flow diagram, drawn from today's sign-up (not from the custom-form parts until they are on
  production).
  **Data-flow diagram DRAWN 2026-11-24 (round 1, after `/design` and `/legal`):** source
  `BOARD_READY_DATA_FLOW_DIAGRAM_DRAWINGS.html` (house-league sign-up, seven numbered steps, a phone step list, a "kept and for
  how long" table). `/legal` corrected it against the code: waiting files go "within a day" (older than 12 hours, swept every
  six hours); sign-up answers are readable by anyone the owner gave House league to, not only four roles; the payment step
  happens later from the family's own link. Four owner calls (retention wording, the coaches line, the payment step, where
  it lives), paste-back "Board Ready 0c data-flow drawing, round 1, my calls". **ALL FOUR RULED 2026-11-24, every one as
  recommended (1A 2A 3A 4A):** (1) the table says plainly that ordinary answers have no automatic removal date and go with
  the club if the club is deleted; (2) the coaches line stays as worded (a coach sees a family's name, email and phone for
  their own team, and no answers unless the owner gave them House league); (3) the payment step is drawn in the present
  tense, "where online payments are on"; (4) the picture lives in the board pack only, beside the brief, not on the public
  Security page. Published for the ruling: https://claude.ai/artifact/BRobdR7zpV3dM8EG26hopW (private). The drawing is
  ruled as drawn; nothing on it changes. **Placed in the brief 2026-11-24** (the private brief Artifact, version 6, a new
  section "What happens to a family's sign-up" after "Where your information lives"; `/legal` read the placement and four
  corrections went into both the brief and the drawing: the caption no longer counts "three" companies, step 6 happens
  whenever staff open the answers, the desk notice is bell-only unless a person turns a phone alert or email on, and the
  second parent's email is named). The brief's footer keeps 21 November and names the section and the payment wording as
  checked 24 November. **Gaps it exposes, for `/plan` and `/legal`:**
  the privacy policy states no clock for waiting files or for health and file answers although the sweeps run; ordinary
  registrations have no removal date and a club cannot delete one itself; any member given House league can read health
  answers (a lawyer's eye). Same pass: the Security page's two "families can't pay online yet" sentences now say families and
  teams pay on Stripe's page where a club has turned online payments on (owner: payments are on in production).
- [ ] A filled-in vendor security questionnaire (the common short form), so the next board gets it on request.
- [ ] A public **Security** page on the marketing site, drawn from the brief (`/marketing` words, `/legal` review).
  **Scoped 2026-11-21 (owner ruling: the brief becomes the public Security page, for any prospect).** Recorded, not built.

  **PM brief.** *What it does:* puts the security brief at fieldlogichq.ca/security, open to anyone, with the diagram.
  *Why it matters:* every club board asks "does our data leak, and is it sold?"; one public page answers it before the
  first meeting, and the owner stops rewriting it per prospect. *Who benefits:* prospects' boards and presidents
  (no sign-in); the owner in sales. Not plan-gated. *Expected impact:* a link to send instead of a document to write; the
  club pages' board questions point at it. *Priority:* High while the club tools are being sold (it is the pack's first
  page). *Success:* the page is live with the legal pages, every line traces to a `/legal` row, and it is re-checked at
  every promote with no line ever untrue on production.

  **Depends on (in order):** the legal-pages switch reaching production (the page is built to ship in **that same
  release**, so it can link Privacy and Terms; until then nothing on it may say "our published policy"); the brief text
  as it stands then (`docs/agents/legal/drafts/SECURITY_BRIEF.md`, its "Revise when" list applied for whatever that
  release carries). The Data Terms and supplier-list links join when those two pages publish.

  **Steps:**
  - [x] S1 · Words: `/marketing` pass on the brief text as page copy (one pass; no prices, plan names or offers; never
    "Canadian" hosting, a certification of our own, or the owner-continuity question, ruling 0d). **Prompt written
    2026-11-21:** `BOARD_READY_SECURITY_PAGE_S1_WORDS_PROMPT.md` (edits the brief in place, so the private brief and the
    page stay one text; settles "date of birth" vs "birth date" with "Questions a board asks").
    **Done 2026-11-21 (`/marketing`, `/legal` on every moved sentence):** the brief is v0.4, the page copy; the private
    page republished at the same link (version 5), diagram unchanged. Moved: the opening ("Two questions come first…"),
    the never-sell bullets folded into the short answer, "What's never on a public page" as its own section, headings,
    the year on the restore. Written for S2/S3: page title "Security and your club's information", the search
    description, eyebrow and footer link "Security", "Read more" with and without the Data Terms, the "as of" line (moved
    only by a full re-read at a promote). Four held lines (W2, W8, W9, the 30-day full copy) wait for the Data Terms.
    **`/legal` finding:** the full-copy line follows the club pages' rule on the public page (Data Terms published, or
    the owner confirms the by-hand procedure, club on-sale plan Ask 29); the private brief keeps it on review row 38.
    **Tasks this leaves for S3:**
    - [x] `BoardQuestions.tsx` answer 3: "birth date" → "date of birth" (the product's field labels say "Date of birth",
      15 to 2). Built in S3, 2026-11-21.
    - [x] `BoardQuestions.tsx` answer 3: a second link, "See how we protect it" → `/security`, after "Read the Privacy
      Policy". Built in S3, 2026-11-21.
    - [x] The full-copy line and answer 4's "or ask us for a full copy" on one rule (above), switched together: both ask
      `fullCopyOffered()` (`lib/full-copy-promise.ts`); the owner's Ask 29 confirmation is its one constant. Built in S3.
    - [x] The held lines and "Read more" version B switch on together with the Data Terms and the list of companies.
      Built in S3 (both pages published = version B; tests hold it).
    - Noted, not S3: the wider "birth date" / "date of birth" drift in help articles and the duplicates cards (a spelling
      chore; the gate does not hold the pair today).
  - [x] S2 · Drawing: `/design` on the page (the marketing site's own layout and the diagram as an inline drawing in the
    site's kit, both themes, phone width) before the build. **Prompt written 2026-11-21:**
    `BOARD_READY_SECURITY_PAGE_S2_DRAWING_PROMPT.md` (nine questions: the frame, the short answer, the diagram's phone
    form with its ten labels unchanged, the two tables on a phone, before and after the Data Terms publish, the "as of"
    line and contact, the two doors in, print, the share card).
    **Drawn 2026-11-21:** https://claude.ai/artifact/9yp7PVd33SjyRQrSBqXZmv (source
    `BOARD_READY_SECURITY_PAGE_DRAWINGS.html`; `/design` pass on the render: no word past a box, no sideways scroll at
    390px). Eleven asks, ranked, each recommended: (1) the legal pages' document head, not the 64px headline (the
    2026-11-09 legal-pages ruling; with the headline the third short answer leaves a laptop's first screen); (2) the
    diagram redrawn in real text at true size, a desktop form from 768px and a stacked phone form below, every label and
    the accessible description word for word, the on-sale panel and inks but not their sketch style; (3) the short answer
    as one white card; (4) suppliers as labelled cards on a phone, roles kept a two-column table (an exception to the legal
    table rule); (5) the "as of" line under the opening, once; (6) version B links "Our public list" and "The Data Terms";
    (7) the footer and answer-3 doors as drawn; (8) a minimal print view; (9) the site's share card; (10) no Dark version
    (marketing is always warm, Ask 5 B, so the prompt's Dark frames are not drawn); (11) the privacy address as a link, no
    copy button. `/legal` on the six moves: all say as is (hrefs from the legal-links helper; the brief's "Revise when"
    now names the diagram's accessible description). No new word. **RULED 2026-11-21 (owner: "i agree with your recommendations, go ahead"): all eleven as recommended.** S3 build prompt written the same day: `BOARD_READY_SECURITY_PAGE_S3_BUILD_PROMPT.md`.
  - [x] S3 · Build `/security` as a public marketing page (static, no data reads), with a footer link beside the legal
    links, and the club pages' "Questions a board asks" pointing to it. Gate it with the legal pages: rendered only
    while they are published (the same switch `BoardQuestions` already follows), so it cannot go live ahead of them.
    `npm run check:spelling` on the copy.
    **Built 2026-11-21 on dev, to the ruled drawing** (committed `f9197cb05`; owner walk §554 **passed 33 of 33,
    2026-11-22**, https://claude.ai/artifact/MsJw2L8YVgvKyxuKZhoWPG, source `BOARD_READY_SECURITY_PAGE_WALK.html`). The page's
    words have one home, `lib/security-page-words.ts` (the brief is v0.5, a pointer plus its records; the private brief
    Artifact keeps its own copy, unchanged). "Not found" while the legal pages are off; in the sitemap only while they are
    on (owner 2026-11-22), the legal pages themselves in none; "security" reserved as an organization address. The diagram is both forms copied coordinate for
    coordinate, with ONE move: "sends email" x 208 → 192 (it crossed its arrow; 192 mirrors "sends an alert"). Below a
    390 screen the diagram panel's side padding gives way so the words stay full size to a 358px screen (at 320 the phone
    form scales to 88%, smallest word 11.8px); the phone form stands at its drawn 310 up to the 768 switch. The roles
    table's exception is TABLE_EXCEPTION_REGISTER K-32. Reviews: `/design` (one fix: the table heads in the body face;
    the label move; the 310 cap), `/legal` (say as is throughout; version B needing both pages confirmed).
    **Owner calls from the reviews:** (a) the legal pages' table heads set in the display face (`.text th` inherited the
    global `th` rule): **ruled and built 2026-11-21** (owner: "make the legal pages table head fix"), one rule in
    `LegalPage.module.css`, so the Terms, Privacy, Data Terms and list pages and /security all set column heads in the
    body face; (b) the contents list has no "current section" mark (the drawing shows one on the first item; the legal
    pages have none): **ruled 2026-11-22 (owner, "go with your recommendations"): no mark is built; the drawing's mark is
    dropped so the drawing and the page agree**; (c) the sitemap: **ruled 2026-11-22 (owner, same words): list the
    page, only while the legal pages are live (the same switch), so it never points search engines at "not found"**;
    **both built 2026-11-22 on dev** (the sitemap entry reads the page's own switch and sits on our own host only; the
    drawing's one mark rule is removed; the sitemap guard test now pins the entry behind the switch). `/review` (four lenses, 2026-11-21): no Critical, High
    or Medium left; applied: the route reads per request like the legal routes, answer 4's clause tested in both
    states, three print rules raised to win by specificity (tables on 1in-margin paper, the white ground, no 44px
    lines). **Follow-up recorded, not built (older than S3):** an organization's web address can be RENAMED to a
    reserved word ("security", "legal", "pricing"…): the two rename paths (the org's own settings and the platform
    admin's identity edit) check only the pattern and uniqueness, not `isReservedOrgSlug`; org create does. No
    organization holds "security" on dev or production (counted 2026-11-21).
  - [ ] S4 · `/legal` reads the page as built against production at the promote (every line still true that day; the
    Data Terms lines only if those pages are live).
  - [ ] S5 · A `/release` checklist line, so the page is re-checked at every promote against the brief's "Revise when"
    list: family payments switched on, `45c134bea` (club deletion removes files), the Data Terms lines (72 hours, 30
    days' notice, a full copy in 30 days), the access follow-ups on production ("every finding resolved" per sweep call
    22), a supplier change, the production-rows AI rule. (A change to `.claude/commands/release.md`; made in its own
    commit when this is built.)

  **Two product findings from the same `/legal` read**
  (`docs/agents/legal/MILTON_PRESENTATION_SECURITY_BRIEF_REVIEW.md` §4), recorded here:
  - [x] **D1 · The staff "pages opened" promise.** Privacy §5 (published in code 2026-11-17) and the Data Terms §5
    (approved, unpublished) said "every page they open in our own tools is recorded"; the record-opens log held club,
    person and sent-email records only. **Owner call ruled 2026-11-22 ("go with your recommendations"), built on dev
    2026-11-22 on his "go with your recommendations" to the build list:** feedback and early-access lead records are now
    logged (mig 521 widens the table's allowed kinds; `tests/unit/records-opened-census-guard.test.ts` pins exactly five
    record doors, each written after the record is found; the club page no longer writes a row for an address with no
    club); the sentence is narrowed to "every club, person, sent email, feedback or early-access lead record they open"
    in the Privacy draft 0.6 (§5, §10), the Data Terms draft §5 and the live Security page. Not logging every page.
    **Read by `/legal` 2026-11-22:** every sentence true of the code once mig 521 is on production; no advance notice
    owed (a narrower promise, no new use of data); `LEGAL_FACTS.md` corrected (a failed write to the log is NOT silent:
    it opens an issue and can email an alert, leftover call 18 (a), so the earlier "fails silently" note here was out of
    date). **Owed:** mig 521 on production BEFORE the promote (`MANUAL_PROD_STEPS.json`, pending); the Privacy draft 0.6
    and the Data Terms publish later with the Payments Terms (the published 2026-11-17 text is frozen). **Last call
    ruled 2026-11-22 (owner, "go with your recommendation"):** §5 does NOT also name the page-visit list. §9 already
    discloses it, and naming it beside the records log would re-promise a list that is browser-driven and can miss a
    visit. Nothing is left open on D1 but the production steps above.
  - [x] **D2 · The database's member test.** Until migs 505 and 506 are on production, a pending invitee's or suspended
    member's own browser can read the club's venues and teams. **Already queued**, no new work:
    `BOARD_READY_TRUST_FIX_PROMPTS.md` hand-off (505 and 506 either side of the promote). The Security page says nothing
    about suspended members until they are applied.
- [ ] **The public roadmap** (owner 2026-11-14: the pack carries a product roadmap; 2026-11-16: it is public, for any
  customer or prospect, and names no club's asks). The record is `docs/agents/strategy/PRODUCT_ROADMAP.md`; this plan
  does not restate it. **Drawn and all thirteen asks ruled 2026-11-16:**
  https://claude.ai/artifact/FUnEBQmUoNWojM12zgkvau (source `BOARD_READY_ROADMAP_BOARD_VERSION_DRAWINGS.html`). Owed
  before it is shown to anyone (the record's §4): `/legal` on the four "Your data is yours" commitments, the owner's
  plain line for two product lines, and a snapshot of the version shown.
- **Two wording rules the roadmap rulings set for the brief and the Security page** (2026-11-16): "restore rehearsed"
  is said only after the first rehearsal is done; "every finding fixed" only after the third sweep's open owner calls
  are closed.
- ~~Optional (owner Q5): an independent penetration test, with a summary letter for boards.~~ **Ruled out of scope 2026-11-15.**
  Instead the brief and the Security page state the checks we run ourselves.

**0d · "What if something happens to the owner?"** (board concern 2026-11-10; the owner plans it **later**)
**RULED 2026-11-16 (owner): not in the board pack.** The pack, the brief and the Security page do not raise it; the owner
answers it himself if a board asks. The items below are not started unless he calls them.
- [ ] Quick message points for the board, to use until the full write-up exists.
- [ ] A `/legal` session: what the terms promise on continuity (notice before the service stops, data export window,
  the club's data handed back), and whether anything needs a legal instrument.
- [ ] The continuity write-up. Candidate contents, for the owner to choose from:
  - who can step in (a named trusted person with sealed access to accounts);
  - a runbook so the service can be kept running or wound down;
  - the club's standing ability to export everything;
  - the notice period;
  - what happens to stored data.

### Stage 1 — Friend requests (item 2)
**State (trued up 2026-11-16): built in three parts, all committed and walked, in `release/2026-11-15`.** Part 1
`9269b5eab` (walk §510 25/25), Part 2 `f291a8bb1` + the nightly job `3628b51a1` (§516 37/37), Part 3 `06a2b17f1`
(§518 48/48), wording follow-up `81e3967e0`. The boxes below are the plan as first written; what was built follows the
drawings and the rulings A1–A15 further down, which differ in places (one "Together" place on the board rows, the
keep-together group fixed at 3). Left: the owner calls in the three "Part N" notes and the `/legal` document
follow-ups.
- [x] Sign-up form: per child, "Who would you like {child} to play with?" Up to the **club's set maximum per child,
  default 2** (owner ruling 2026-11-10, Q3), first + last, plus an
  optional "their parent's name" to help the match. Each confirmed sign-up shows a short **friend code** on the
  "Your sign-up" page (no new link to families), and a parent may enter another family's code instead of a name.
- [x] Registrar **Friend requests** queue in the season's registrations: each request shows its best suggestions from
  this season's sign-ups in the same division (normalised name, then parent name). The registrar chooses **Confirm**,
  **Pick another**, **Not signed up** or **Can't honour**. Code matches arrive confirmed. A request made both ways is marked
  "Both asked".
- [x] Draft: confirmed requests become a **keep-together** group, using the "Families together" machinery. Groups are
  capped at a size (Q3) so friend chains can't break team balance, and the convenor can split one. After a draft, every
  request reads **Honoured** or **Not honoured — why** (cap, division, locked).
- [x] Draft board: a Friends filter and a mark on the player chip, just like siblings. (Built as the drawings' option
  B: one "Together" place for family and friends.)
- [x] Transparency is **for the club's admins**: after the draft they see every request as Honoured / Not honoured,
  with the reason. **Parents get no honoured / not-honoured message** (owner ruling 2026-11-10, Q3). On "Your sign-up" a
  parent sees only what they asked for, and never another child's details.
- [x] Migration first (request rows + code), then `docs/agents/db/DATA_DICTIONARY.md` + `npm run refresh:snapshots`.
- [x] `/legal`: a parent typing another child's name, and how long requests are kept (purge at season end).
  **Done 2026-11-10 at the drawing session** (findings below, applied to the drawings).
- **Drawings (2026-11-10, round 2 after `/design` + `/legal`):** https://claude.ai/artifact/KxYr8LW6r5yvsUJ7FmvPL8
  (source `BOARD_READY_FRIEND_REQUESTS_DRAWINGS.html`). Eight tabs: the parent's question, the friend code, the
  settings, the Friend requests queue, the draft board, tidier board rows (5b), after the draft, list + export, asks.
  **ALL ASKS RULED 2026-11-10** — owner: *"i agree with the recommendations in the mockups, i like your proposal in 5b
  as well"*. Every ask A1–A15 is ruled as the drawing recommends: A12 the single trigger, not the earlier 30-day
  option; A13 including the four `/design` proposals drawn in; A14 option B. **The drawings as published (version 3)
  are the build's source of truth.** Agreement is not a go to build: the build prompt comes next, and the build starts
  on the owner's go.
  - **Corrections to this stage, found reading the code:** (1) "Families together" is **not a stored setting**. It is a
    switch in the *Run the draft* window, on by default, shown only when a division has siblings. So the maximum per
    child goes in the Overview's Registration block, and *Keep friends together* sits beside it in the draft window
    (ask A9). (2) **No house-league registration import exists**, from TeamSnap or any file, so there is no column to
    map (ask A4). (3) Today's name matcher only lower-cases. Friend suggestions need accents, hyphens and apostrophes
    ignored, and a first-name prefix treated as similar. (4) The draft has **no group-size cap** today; a family unit
    is placed whole whatever its size.
  - **Asks, with the drawing's recommendation:** A1 group cap fixed at 3 (not club-set); A2 cross-division requests
    allowed at sign-up, shown as "Different division" in the queue (refusing at sign-up would tell an anonymous visitor
    a named child is registered); A3 the result is read live from the teams and nothing re-deals; A4 re-framed, no
    import to map into; A5 families may change requests on "Your sign-up" until their division's teams are made; A6
    the cap never splits siblings; A7 links kept by Both asked, then code, then earliest confirmed; A8 the maximum
    offers None / 1 / 2; A9 the switch lives in the draft window; A10 the code goes in the confirmation email as text;
    A11 requests are seen only by seats that can open Registrations, on every surface; A12 delete when the season is
    marked finished, or 60 days after its last day, with the purge built in this stage; A13 Friend requests is a fifth
    Registrations view with its own amber count (plus four `/design` proposals drawn in for a yes). Added in round 3
    from the owner's note on the crowded board rows (tab 5b): A14 the marks get fixed places in the row, with family and
    friends merged into one "Together" place that turns amber when the group is split (option B; A = one place per
    mark kind); A15 the rating column is headed "RTG", not "RK", because it is a 1–5 rating where 5 is strongest. Names
    already wrap on the real board, so no full-name hover is needed.
  - **`/legal` findings (2026-11-10, applied to the drawings):** the club is responsible for the typed names and
    FieldLogicHQ is its service provider. A non-member child's name is the weakest point (indirect collection), so add
    a caution line on the form. The in-form privacy line must not over-promise: more than one seat sees the names, and
    **nothing purges automatically today**, so the purge ships with this stage or the promise changes. Add a "Delete
    request" action so the club can answer an erasure request. Keep friend names out of "Excel with contact details".
    A code in the confirmation email is transactional if it is neutral and carries no referral push.
  - **Build rules from `/legal`:** typed names are used only for placement (no outreach to a "Not signed up" family,
    never fed into families, people or prospect lists). Requests hang on the season's registration, not the child's
    cross-season record. Matched links and keep-together groups are deleted with the request.
  - **Doc follow-ups (`/legal` to write when asked):** privacy policy draft §5 (friend names + code; the club decides,
    we process) and §9 (the retention row, only once the purge ships); `LEGAL_FACTS.md` (typed non-member names
    beside the second parent's email); club data-processing terms (the club chooses the feature, uses names only for
    placement, owns any export). Lawyer, if the owner chooses: the indirect-collection reading and the notice wording.
    Re-check Québec Law 25 when the first Québec club signs.
  - **Route to `/review` at build:** anonymous free text reaches the Excel/CSV exports. Check formula neutralization in
    the shared table export before the friend columns land.
  - **Part 1 (the family side + the setting) BUILT 2026-11-11, committed `9269b5eab` 2026-11-11**, to drawing tabs 1, 2, 3 (top): the question in each
    child's card under the division line, the friend code (check letter, no lookup) on the confirmation, in the email
    and on "Your sign-up" with Copy, "Plays with" + Change until the division's teams are made, and Overview ›
    Registration "Friend requests" (None · 1 · 2). Mig **461** applied to **dev** 2026-11-11 (404 live sign-ups given a
    code, all passing the form's check; prod step in `MANUAL_PROD_STEPS.json`). `/legal` re-check, `/marketing` words
    pass (5 changes applied), `/docs` (house-league help), `/review` run at the build; its fixes applied: a save is
    one database transaction (a failed Change can no longer lose a family's set), the own-code message lands on its
    block, a reopened season gives codes back, a code matches only a live sign-up, the change route logs no row.
    Left: two simultaneous sign-ups drawing the same new code (about 1 in 33 million) would fail one insert. Walk **§510** (`BOARD_READY_S1_FRIENDS_PART1_WALK.html`).
    Build decisions (not drawn, owner may overrule): a friend needs a first or a last name (a parent's name alone is
    refused); a code that matches nobody waits in To confirm with no match; entering the child's own code is refused in
    words; the friend block shows only once the division is known; the folding of finished friends at the maximum (a
    "build detail" in tab 1) is not built.
  - ⛔ **RELEASE GATE (`/legal`, 2026-11-11): Part 1 is NOT promoted to production without Part 2.** The form says the
    names "are deleted after the season", and the season-finish purge, the 60-day backstop and "Delete request…" ship
    in Part 2. Promote Parts 1 and 2 together (or drop that sentence, which `/legal` does not recommend). Also before
    release: the privacy policy draft §5/§9 lines above (route to `/legal`). Re-read "Only the club staff who handle
    sign-ups see these names" when Part 3 ships: the board must show names only to the Registrations seats.
  - **Part 2 (the registrar + the deletion) BUILT + COMMITTED `f291a8bb1` 2026-11-11 (nightly job mig 472 `3628b51a1`)**, to drawing tab 4 and tab 7's export half: the
    fifth Registrations view **Friend requests** (amber count of rows to confirm; absent at None or off the plan), bands
    To confirm · Confirmed · Closed, the row recipe (one row action: Confirm · Pick one… · Can't honour · Not signed up; the
    rest behind ⋯: Pick another…, Not signed up, Can't honour…, Move back to To confirm, Open {first}'s registration,
    Delete request…), a Both asked pair as one row and one Confirm, a code covering the other direction, Confirm best
    match, the request window (every match with its reason, the other division dimmed, a search of the division's
    sign-ups), the Can't honour window (outlined), the toolbar (division, search, Show only, Export), phone rows, the
    registrations Flags filter "Has a friend request", the two name-free export columns, the view's own file (children's
    names only), and the deletion. Matching runs on read with a new normaliser (`lib/league-friend-queue.ts`;
    `normName` untouched). Migs **471** (the finish trigger deletes requests and clears codes, the 60-day backstop, the
    family save refuses a finished season) + **472** (the nightly job) applied to **dev** 2026-11-11; prod steps in
    `MANUAL_PROD_STEPS.json`; ⚠ 472 is watched automation (its own commit). `/legal` re-check (1 should-fix applied: a
    season with no end date counts a year from its start, else from its creation; the form's line now reads "Only the club
    staff who work on sign-ups and teams see these names…", since the seats that read them run teams too; the Delete
    confirm says it is permanent), `/marketing` words pass (applied), `/docs` (two Registrations articles), `/review`
    (four lenses; fixed: a pair needs a confident match on both sides and one division, a code whose child withdrew offers
    no Confirm, a loose first name elsewhere is Not signed up, covered requests count in Friends Honoured, stale ticks,
    the record reopening, the finish/save race, the backstop sweeps finished seasons, strict ids, CSV-only formula
    safety (an Excel cell is text; an apostrophe there showed on "+1 …" phones)). Walk **§516** (https://claude.ai/artifact/LEdqsZtJFgVw4NqqQH34bb) ✅ 37/37 2026-11-12.
    Build decisions (not drawn, owner may overrule): Confirmed and Closed rows keep a ⋯ with **Move back to To confirm**
    (the drawing's "undo it from ⋯"); **Delete request…** asks first ("Delete {first}'s friend request?", Keep request /
    Delete request); a withdrawn or declined child's requests leave the queue and its count (kept until the deletion);
    the finish confirm's line "Friend requests and friend codes are deleted." and the reopen's "Friend requests were
    deleted too. Families get new friend codes." (neither drawn); the backstop's no-end-date fallback (a year after the
    start, else after creation); a confirmed request whose friend later withdrew stays in Confirmed reading
    "{first} withdrew {day}". Left (review, low): a multi-row decision is one update per request, not one transaction
    (a failure part-way leaves a pair half confirmed, fixed by pressing again); the friends read runs on every reload.
    **Doc follow-ups now due (`/legal`, when asked):** privacy policy draft §5/§9/§11 (friend names, retention: on
    finish or 60 days after the last day, backups roll off; erasure through the club's Delete), `LEGAL_FACTS.md`, the
    club data-processing terms. The drawings and Part 1's walk quote the old form line.
  - ⛔ **RELEASE GATE (2026-11-11, with Part 2): Parts 1 and 2 go to production in ONE promote**, migs 461 → 471 → 472
    in that order; Part 1 alone still breaks the form's promise.
  - **Part 3 (the draft + the board rows) BUILT + COMMITTED `06a2b17f1` 2026-11-12**, to drawing tabs 3 (bottom), 5, 5b and 6: the engine
    (`lib/house-league-draft.ts` `keepTogetherGroups`: household ∪ confirmed links, cap 3, A7 order, siblings never split,
    locks win, a kept-apart pair never joined even through a shared friend; `evenOut` still moves singles only); each
    request's draft outcome stored with the deal (**mig 473**: `league_friend_requests.draft_outcome` kept · over_cap ·
    locked · apart · off, written inside `league_division_draft_apply`, cleared by clear and by every registrar decision;
    applied to **dev** 2026-11-12, prod step in `MANUAL_PROD_STEPS.json`); the Run the draft window's Friends row, "Keep
    friends together" (only with a confirmed request, on by default, held for the visit) and How it deals; the board's
    option B rows for every club (RTG · Player · Together · Note · $ · Age · ⋯, places headed by symbol, absent not empty;
    Together = family + confirmed friends, amber "x of n"; its window lists both, labelled), "Has a friend request" in the
    pool filter, ⋯ "Keep apart from a friend…" / "Keep together with {friend} again"; the after-draft result in Friend
    requests (Not honoured first, every tab-6 reason, live, `lib/league-friend-draft.ts` `friendResult`), the record's
    Friend requests section, the view's file carrying the result. Friend data reaches the board only behind the
    registrations read (the guard test extended); the draft route reads links and returns none. `/legal` re-check (no
    blocker; the form sentence holds: the 'read' seats are owner, admin, league admin, registrar and members granted
    House league), `/marketing` words pass (6 changes), `/docs` (the draft guide's "Keep friends together", a draft FAQ,
    the board article's Together and RTG, two Registrations topics), `/review` (high-risk; fixed: a kept-apart pair joined
    through a shared friend; then the "apart" outcome, so an undone split reads "Kept apart in the draft"; the phone grid
    tightened). Walk **§518** (https://claude.ai/artifact/LLFzexk8mG9RZZPmk1R9MK) ✅ 48/48 2026-11-12, fixture `.probe/friends/part3-walk-fixture.sql`
    after Part 2's.
    Build decisions (not drawn, owner may overrule): the result shows only when ONE division is picked (All divisions
    keeps the queue's bands); result rows keep their ⋯ instead of the drawn chevron, so Delete request… stays reachable;
    three reasons beyond tab 6's list ("{child} wasn’t in the draft", "{child} isn’t on a team", "Drafted with Keep friends
    together off") and "Kept apart in the draft"; the Together count is the others in the group on this team (plain when
    all are, amber "x of n" when not; in the pool, the group's size); the Together window's third status "Apart"; the
    after-draft view keeps the amber count as it was (requests still to confirm); keep-apart works before and after
    publishing.
    Owner calls — RULED 2026-11-12, all three as /legal recommended; (1) and (2) BUILT 2026-11-12, committed `81e3967e0` 2026-11-14 (form line, Can’t honour hint, the draft guide’s quoted line): (1) reword the form sentence to "only to decide which team they play on"; (2) add the Can’t honour hint "Keep it to the team placement. Don’t write anything about a family’s circumstances."; (3) leave the after-draft lock and hand-move reasons as built. Original text of the calls: (1) the form's "only to put friends on the same team" is literally narrower than "Keep apart"
    (same data, same purpose; `/legal`: keep it and say "team placement" in the policy, or reword to "only to decide which
    team they play on"); (2) a field hint on Can't honour's note ("Don't record anything about a family's circumstances",
    `/legal`); (3) the after-draft reasons show the registrar a lock and a hand move, which the board keeps to the runners
    (9c·2a) — drawn and ruled in tab 6, built as drawn.
    Left (review, low): the board read loads the season's registrations and requests on every load (two queries, no N+1);
    a registrar's decision landing between the draft's read and its write can have its cleared outcome overwritten (the
    fingerprint does not cover friend requests); the 361 px phone row was unrendered (walk §518 Q8 looked at it 2026-11-12 and passed).
    **Doc follow-ups due before the Parts 1–3 promote (`/legal`):** privacy policy draft §5/§9 friend-request lines (WRITTEN 2026-11-12, draft v0.2; the
    three owner calls answered in `FRIEND_REQUESTS_PRIVACY.md`, owner to rule); club data-processing terms (not started). `/legal` wrote `docs/agents/legal/FRIEND_REQUESTS_PRIVACY.md`.
  - ⛔ **RELEASE ORDER (Part 3):** mig 473 after 461/471/472 and BEFORE Part 3's code (its reads select `draft_outcome`).

### Stage 2 — Group email to coaches and volunteers (item 3)
- [ ] **Email coaches** composer on the one club send window parts, on the colleague-mail path (reply-to the sender,
  no family footer), with a recount at Send.
- [ ] Live groups: All coaches · Rep coaches (head / all staff) · House-league coaches (this season, or one division)
  · Tournament coaches (one tournament). Stage 3 adds Board · Volunteers · "Needs a new {document}".
- [ ] Saved custom lists (pick people), kept small on purpose.
- [ ] Sent history with recipients, like the Families › Emails tab.
- [ ] CASL guard: colleague mail carries no plan, price or offer (`CASL_MEMBER_INVITE_EMAILS.md`). `/legal` reviews the
  wording rules.
- [ ] Prerequisite: the Stage 0a third access sweep (its findings on contact-detail reads).
- **DRAWN 2026-11-16** (round 2 after `/ux`, `/design`, `/legal`): https://claude.ai/artifact/WVuNq47ywkxKgmFSYew2eF,
  source `BOARD_READY_STAGE2_GROUP_EMAIL_DRAWINGS.html`. Counts from a seeded Harbourtown copy (`navj-grpmail`, removed the
  same day): All coaches 9 · Rep staff 7 / head coaches 6 · House league 2. **Asks 1–13 OWED** (paste-back "Group email
  asks: …"), all recommendations, nothing ruled:
  1 who sends: owner + admin every group; league admin + registrar house-league coaches only; nobody else; team-limited
  members no tab · 2 groups: All coaches · Rep coaches (all staff / head only) · House-league coaches (season / division) ·
  Coaches you pick · 3 saved lists DEFERRED (one-off pick + "Send again to these coaches" instead) · 4 all rep staff count
  as coaches (managers included, said plainly) · 5 tournament announcements LEFT ALONE and "Tournament coaches" DROPPED
  as a group (3 of the seeded tournament's 4 teams are visiting clubs; a pointer line instead) · 6 history = its own list
  on the new tab, each record names its recipients · 7 the door = a new **Group email** tab on Organization after Members
  (changes NAV_STANDARD N11) · 8 rep teams count unless archived (a closed season still counts; live-only would empty the
  list between seasons); unaccepted rep invites left out and named; house-league coaches in whether signed in or not ·
  9 From "{Club} via FieldLogicHQ", reply-to the sender (today's colleague mail says only "FieldLogicHQ") · 10 names and
  teams only, never an address · 11 the recount compares the PEOPLE, not the number, and never sends by itself ·
  12 no daily allowance, just-sent check only · 13 no second door on Rep teams / a season in this build.
  Plan line corrections the drawing makes, pending the asks: L689 "Tournament coaches" (ask 5), L690 saved lists (ask 3).
  `/legal` (`docs/agents/legal/CASL_COACH_GROUP_EMAIL.md`): not a commercial message as drawn; foot "Sent through
  FieldLogicHQ, the software {Club} uses."; a line under the message box against promotion; the reply address named in
  the statement; per-group "why you get this" + "Not right for you? Reply and tell {Sender}."; build-guard rule in that
  file. **Owed from /legal:** a privacy policy §5/§9 sentence for the coach-email log and a retention clock for it (→ `/plan`);
  a `/legal` re-check before each Stage 3 group (a group only from a role the club recorded, never from guardians).
  Third-sweep contact-read findings (staff on the Communication screen; score-feed emails) are NOT widened.
  Fits a one-to-two-session build if asks 3, 5 and 13 go as recommended. Next: the owner's answers, then
  `BOARD_READY_STAGE2_GROUP_EMAIL_BUILD_PROMPT.md`.
- **HOME CHANGED 2026-11-16 (owner ruling):** the coach email is built inside a new club **Communications** place, not
  as an Organization tab. **Asks 6, 7 and 13 are replaced** by `CLUB_COMMUNICATIONS_PLAN.md` (its Stage 1). **Asks 1–5
  and 8–12 RULED 2026-11-16, all as recommended** (owner, in the Club Communications session, answering whether his
  agreement covered these ten). Do not build the Organization › Group email tab. The build runs from
  `CLUB_COMMUNICATIONS_STAGE1_BUILD_PROMPT.md`, which also adds **the board** as a group (seat-based, owner request).
  **Built 2026-11-22 inside Club Communications Stage 1:** the coach and board email windows, sessions 1–3 committed
  (`95cac82d6`, `817c95523`, `684ee0b38`, `cc99f58e9`), walks §537 and §547 passed, the Close built 2026-11-22 (record in
  `CLUB_COMMUNICATIONS_PLAN.md` §3 Stage 1). Status lives on the board. This stage's saved lists, tournament-coach group
  and volunteers are not built (Stage 3 and Club Communications Stages 2–4).

### Stage 3 — The club's people and their credentials (item 4) — FOUNDATION: People
**3a · People**
- [ ] One admin-only **People** list for every adult who helps run the club: board, rep staff, house-league coaches,
  parent helpers, volunteers. It fills itself from the seats and rosters that already exist. Parent helpers who never sign in are
  added by hand or by CSV. One person, many hats, each with its season.
- [ ] Board tab ruling R1 stands: People is not public, and the board tab keeps names and roles only.

**3b · Documents** (owner ruling 2026-11-10, Q2: it is *documents*, and the club decides what they are)
- [ ] Club-defined **document types**: name (whatever the club calls it, e.g. "Vulnerable sector check", "Respect in
  Sport", "First aid"), a default expiry (N months from the date received, or never), and who needs it (by hat: all
  coaches, on-field helpers, board). No list of allowed or banned documents.
- [ ] Per person: the saved file (private bucket, signed links as permits do), the date received, and an expiry that
  defaults from the type but **can be set per document**, plus who recorded it. Files are opened only by seats the club
  grants to documents.
- [ ] Status board: Valid · Due soon (club-set window, e.g. 60 days) · Expired · Missing, filterable by hat.
- [ ] Reminders: an automatic notice to the person before expiry and on expiry, and **Email everyone who needs a new
  one** (Stage 2 composer, colleague mail).
- [ ] When a person without a valid required document is put on a team, the screen **warns and never blocks** (Q4).
- [ ] Migration first; dictionary + snapshots; `/legal` before drawing (retention of screening records, who sees them).

**3 · Drawn and RULED 2026-12-09** (drawing session per `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWING_PROMPT.md`).
Drawing: https://claude.ai/artifact/M5rzpXrPnpFrYTiHoxWeHv, source `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWINGS.html`
(after `/legal`, `/design`, `/ux`; a worked example of one person with three roles added the same day).
`/legal` first: `docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md` (no gate; draft policy sentences in
`docs/agents/legal/drafts/PRIVACY_POLICY_PEOPLE_DOCUMENTS_ADDENDUM.md`, no effective date). Words:
`docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md`. **All 18 asks ruled 2026-12-09 as recommended** (owner: "agree with
all recommendations"); build prompt `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md`.

Census corrections (2026-12-09, from the code; the 2026-11-10 fact 4 is superseded):
- There is **no public Board tab**. Ruling R1's board is the admin's Organization › The board, computed from the board
  seats (owner, admin, league admin, registrar, treasurer). People changes nothing there.
- No shared record of the adults who help: member seats and rep staff (account required), house-league coaches (name and
  email; an account only once they accept), the Volunteer role. Communications already counts a coach once by account, then
  email, at read time. No umpire or referee record exists anywhere.
- Opening a file is logged today only for house-league sign-up files (log first, no line no link); permit files and
  players' documents log nothing. People copies the sign-up file pattern.
- "Volunteer" is a member role's label and "Documents" names players' documents in the coach portal: the place is
  **People**, never "Volunteers", and "Documents" is used only inside it.

Rulings (the drawing's asks; A = the recommendation):
1. **The list fills itself** from board seats, the Volunteer role, rep staff (invited ones marked), house-league coaches, plus
   people the club adds by hand or from a spreadsheet. The same account or the same email is one person (a fact); a close
   name is a question on a **Duplicates** tab, as Families has, with Undo after joining. When the last role ends the row
   moves to **Not helping now**; never deleted by itself.
2. **Two switches in Manage member:** People (list, roles, dates, statuses) and, folded under it, **Open saved files**.
   People on by default for the owner, admins, league admin and registrar; files for the owner and admins only; either
   given to anyone else by name; barred for a member limited to some teams; never a coach. Every file open is written on
   the owner's Audit log first, or the file doesn't open.
3. **Its own place in the Club group, after Families**, tabs People · Documents · Document types (· Duplicates while a
   question is open, amber count); a More-sheet row on a phone.
4. **Roles:** seat roles named as the product names them, plus the club's own (offered from a list with "＋ New role", each
   ended from its own small window). Needed by ticks from both, with "Every coach" and "The board" as plain groups.
5. **Document types:** name, Lasts (months after received, or never), Needed by. Editing saves as it goes; a new length
   applies forward; a Needed by change says what it did, with Undo; Retire stops it being needed and keeps what is held.
6. **The file is optional**, one per document (PDF, JPEG, PNG, Word, 10 MB). /legal's notice under every file picker.
   Renewing adds the next document; the earlier file is deleted 30 days later. **No result field, no note.**
7. **Retention:** the record stays until the club deletes the person; a saved file is deleted 12 months after the person
   stops helping by default (club choice: when they stop, 12, 36 months, until deleted). One "People and documents" card in
   Settings with Due soon (30/60/90 days) and Send reminders.
8. **Documents tab:** one row per document a person needs or holds, banded Missing, Expired, Due soon, Valid (folded);
   columns Person, Document, Status, Expires, Received, Role, chevron to the document's record; the count band filters;
   Export (one button, no files or addresses) is written on the Audit log.
9. **Delete a person** removes the record and every file; while a role is live it says where each ends instead. "What the
   club holds about {name}" is one printable page.
10. **Reminders:** one email when Due soon starts and one on the expiry day, per document, /legal's words exactly, no link;
    stops on renewal, role end or the person's switch; a date already passed when recorded sends nothing; none without a
    club contact address (Settings and Documents say so). "Email everyone who needs a new one" is the shipped colleague
    window, counting people, one email each with that person's own documents, kept on Communications for the sender and
    people who open People.
11. **The warning** is one amber line where the club puts someone on a team (the house-league team window, the rep invite,
    the club's staff list), shown to anyone who can open People; never in the coach portal; never blocks. (Departs from
    /legal's narrower "file openers only" on purpose: the warning shows a status, never a file.)
12. **A signed-in person** gets a read-only "Your documents" in the account menu: what the club holds or needs, status,
    dates, Open for their own file (logged). Renewing is replying. (The upload alternative is drawn and not chosen.)
13. **Phone** as drawn: rows, figure rows, the lime ＋ add door, a full-screen add form with the phone's own picker.
14. **Gate:** absent below League Plus. The policy sentences ship in the release's one dated version, after the file sweep
    and the person-delete run on production; no notice email to account holders while production has no customers.
15. **Titles:** the Role column shows a member's title ("VP of rep") with the seat beside it; The board in Needed by stays the
    board seats, and Needed by also offers each other seat by name (Staff, Volunteers).
16. **"＋ Add a role"** on a person's page; Add a person joins the role to an existing row when the email is already there.
    A house-league role can end with the season (the default there) or last until ended.
17. **Recording your own document** is allowed and marked "Their own"; the Audit log names it like any other.
18. **A "Needed for" column** on every person's page.

Routed from `/legal` (must be true before the first production use; the build prompt carries them): a person delete that
removes files (B1); a production retention sweep (B2); a bucket made by migration and listed for org delete (B3); log-first
opens with the new Audit log kinds and scope note (B4); the reminder sender's guards (B5); no staff screen opens a person's
file (B6); the breach procedure line (B7, owner's document); the Privacy §5/§9/§12 and Data Terms sentences G1–G5 in one
dated version (B9). G6 (person delete leaves files) is answered by B1.

**Stage 5 Part 5 does not need People** (2026-12-09): its team list picks adults from the team's coaching staff, which
the rep staff seats already hold. Neither build waits on the other.

**Words settled 2026-12-09 (owner's yes):** `docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md` is the words record and
wins where the drawing differs: "Up to date" (not "Valid"), Saved / No file, Where, Not the same person / Join as one
person, Add a renewal, "Email everyone who needs a document", Cancel (not "Keep Kelly"), Themselves, Received before Expires.

**Session 2 (documents) committed 2026-12-12** (`8e1a9ab2b`, `d2d6aa9db`; migration 639 on dev); walk §667 passed 35 of 35
2026-12-14. Its three calls were answered as built: a file is attached only when a document is first added; invited coaches
count as needing a document; anyone who opens People adds and changes document types.

**Session 3 (reminders, the bulk email, the warning, your own view) built on dev 2026-12-14.** Migrations 642 (the
reminder claims, the People kind on the colleague email record) and 643 (the daily job, 13:41 UTC) applied to dev at the
owner's yes; both are pending production steps, after 626 and 639. Reviewed: `/legal` (no gate; the reminder is its words
exactly), `/marketing`, `/simplify`, `/review` (high-risk, ten fixes, among them: a Join of two people who each sign in no
longer lets either open the other's file in "Your documents"; a corrected expiry resets that document's reminders and
counts as newly recorded), `/ux` at 390, probe 13/13 (`.probe/people-s3/`). Walk §675 https://claude.ai/artifact/39JiTUMUSKuVoy5vyXx2z5.
- **Owner rulings 2026-12-14:** anyone who can open People sends "Email everyone who needs a document"; its record is listed
  on Communications for those who can reach Communications, and a "Last sent" line on the Documents tab shows it to everyone
  in People; a person whose reminders are off is left out of it (the switch says so); the file clock's choice reads "Until I
  delete the files".
- **Walk §675 passed 37 of 37 on 2026-12-15; all five calls ruled as recommended and built on dev the same day, committed `3df528816` (the file clock's 30 days is wording only until Session 4's retention sweep reads it):** the People email
  follows the Communications switch; one reminder email per person per day; "Until they stop helping" waits 30 days
  (with /legal's 36-month and "until they stop" notice wording to follow); refuse a Join of two people who each sign in;
  deleting a person needs Open saved files as well as People.
- **Carried to Session 4:** two simultaneous adds of one type; last-write-wins on People settings and Needed by; file-cleanup
  gaps and the removal queue of a deleted club; a long People send against the route's time limit (shared with Coaches
  emails); the sender's own words are not checked for links (as Coaches emails; /legal to look); deleting a person keeps
  their account id on the email record (the name and line go).

**Session 4 (the legal close) built on dev 2026-12-15, committed `7303f78a8`; probe passed on dev (migration 651 applied there); walk §679 owed.** Built: the **retention sweep** (the file clock and the renewal's earlier copy, 30 days; the Audit line first, by the clock; drains the removal queue daily; any plan; migration **651** schedules it, **not applied to any database yet**); **deleting a saved file, or a document that holds one, needs Open saved files** (owner 2026-12-15); the People help section and the Audit log help; the "?" on the People tabs; the Audit screen's scope note and the export summary name every People kind. Policy addendum draft 0.3 matches what is built (**merged into the release's one dated Privacy and Data Terms version with the release session, never published from here; the breach-procedure line is the owner's own document**). Still owed in Session 4: apply 651 to dev (the owner's yes) and probe it, one `/marketing` pass on the help words, `/simplify`, `/review`, `/ux` at 390, the walk.
- **Stage 3 release list (in this order):** (1) migrations 626, 639, 642 (tables, the removal queue, the reminder claims) after the team sign-up migrations from 625; (2) the Stage 3 code; (3) migrations 643 and 651, the two daily jobs, only once the code is serving, read back from `cron.job`; (4) the new dated Privacy Policy and Data Terms with the release session (P1-P5, D1-D3 from the addendum); (5) after the first morning, a `people_reminders_sweep` and a `people_retention_sweep` row on the platform audit log with no errors. Apply state lives in `supabase/migrations/MANUAL_PROD_STEPS.json`.
- **Owner questions from the Session 4 review (2026-12-15):** (a) a club whose plan lapsed is still swept, but its people are read as last stored, so someone with a live role when the plan lapsed keeps their file until it is the earlier-copy date or the club deletes it (errs toward keeping); say if a lapsed club should be brought up to date first. (b) Changing the file clock to a shorter wait takes effect at the next 4:53 a.m. run for everyone already past it, with no confirmation on the screen; say if the Settings change should warn first. **RULED 2026-12-15 (walk §679, as recommended; (a) and (b) built on dev 2026-12-15, uncommitted):** (a) bring a lapsed club's people up to date from its seats first, so the notice's promise holds; (b) add a line under the file-clock list saying a shorter wait applies to everyone already gone that long, at the next morning run; (c) the People help link stays by plan.

### Stage 4 — Forms (item 5) — FOUNDATION: Forms — ✅ COMPLETE (owner's word, 2026-11-22)
All three parts and 4.P are built, committed and walked (§546 41/41, §551 50/50, §553 32/32, §555 19/19). Left, and not part of the
stage: the production promote of Parts 1–3 together (call C1, with its release conditions) and the walk fixture's `off` step on dev.
- [x] Generalise the tournament custom-questions model into one **club form**: question types (short answer, long answer,
  one choice, many choices, yes/no, date, file upload). Each is required or optional, with help text, in a set order.
  **No branching logic in the first pass** (push back if asked; that is where form builders get out of hand).
- [x] **Document blocks:** the club attaches a PDF and the family must open it before ticking "I have read {document}".
  Ticks are recorded with the document version and time, like today's waiver consent, which becomes one of these blocks
  without losing existing consent records.
- [x] First use: the house-league season sign-up (copy last season's form). Then tryouts, camps (Stage 7) and sponsors (Stage 6).
- [x] Answers flow into the registrations list (columns + filter), the export and the draft board notes view, keeping
  ruling A8 (only seats that can open registrations see notes and answers).
- [x] Gate: the tournament version is Tournament Plus value today, so the club gate is a `/strategy` call (Q6).
- [x] Migration first; dictionary + snapshots.

**Drawn 2026-11-20** (round 2 after `/legal`, `/ux`, `/design`): https://claude.ai/artifact/THVuyR2zxwU8ezeFti5of9,
source `BOARD_READY_STAGE4_FORMS_DRAWINGS.html`. **All 20 asks RULED 2026-11-20 as recommended** (owner: *"I agree with
your recommendations"*). These rulings win over the checklist above where they differ. Build prompt:
`BOARD_READY_STAGE4_FORMS_BUILD_PROMPT.md`.

1. **Per child or per sign-up:** the club picks per question, "For each child" (default) or "Once per sign-up", shown as
   two groups on the form page. Documents are ticked once per sign-up and recorded on each child.
2. **The tick's words:** the club picks per document, "I have read {document}." or "I have read and agree to
   {document}." The waiver moves in with "agree". *(Amends ruled item 3's wording, on the owner's yes.)*
3. **Where it lives:** its own page one level down, opened from a "Sign-up form" fact in the season Overview's
   Registration block (replacing the Waiver and Email consent facts).
4. **What it can't replace:** a locked "Every sign-up asks" card at the top of the form page (folded once there are
   questions, and on a phone); the club's questions follow the fixed fields; a fixed notice about who is asking sits just
   above the first club question on the family page. None of it can be removed or edited.
5. **Health or medical mark:** a switch per question. Marked answers stay off list columns, the filter, the draft board,
   emails and alerts, and out of every export but one. Optional by default. The window suggests the switch when the
   question's words look medical, and never blocks.
6. **Who opens health answers and files:** the seats that open Registrations (A8); no new permission. Opening a file is
   recorded in the club's activity log.
7. **Changing the form after sign-ups start:** editable while the season is live under the drawing's tab 7 rules (answers
   never lost or reshaped; type and "Asked" lock once answered; archive keeps answers under "No longer asked"; delete only
   while unanswered; no family chased automatically).
8. **New document version:** the club chooses "Their tick stands" or "They must tick again" (with a reason families see).
   Tick-again sign-ups show "Needs a new tick"; places aren't affected; the family ticks on Your sign-up; the club tells
   them through Email families. No automatic email.
9. **Family files:** one per question, up to 8 MB, PDF/JPEG/PNG/HEIC checked on the server, at most 5 per child's
   sign-up; a file question can't be required; the public page limits how fast files come in.
10. **Retention:** family files and health answers removed 90 days after the season is marked finished (or 120 days after
    its last day if it never is); other answers stay with the registration. The privacy policy gains the sentence only once
    the nightly job exists.
11. **Registrations list:** up to three answer columns from a new Tools (⋯) → Answer columns, remembered per person; one
    Filter group per question with choices, plus Documents › Needs a new tick; health questions never a column or filter;
    on a phone answers stay in the record and Tools is absent.
12. **Draft board:** a "Show on the draft board" switch per question, off by default, never for health; those answers join
    the family's note in the note popover and the pool's Filter.
13. **Export:** plain Excel and CSV carry non-health answers; a file answer reads "Attached"; health answers leave only in a
    new opt-in under the divider, "Excel with contact details and health answers".
14. **Coaches:** not in this stage. **First follow-up, its own drawing:** a per-question "Show to the child's coaches"
    switch (it changes ruling A8 and adds to the coach's team page).
15. **Tournament questions:** move onto the club form later, as its own stage, after one house-league season has used it.
    Fix F1–F3 now as a small separate fix (`BOARD_READY_TOURNAMENT_QUESTION_FIXES_PROMPT.md`). **F1–F3 committed `bd74851a3` 2026-11-20**
    (walk: https://claude.ai/artifact/UXVbq4LEexfFFtT6xuZ9eg; **walked 2026-11-20, 31 of 31 passed**; the optional phone-photo
    step 15 was skipped, no iPhone photo to hand, so a real .HEIC upload is unverified). Two departures from the prompt, both measured: the file limit
    is **9 MB for all of one form's files together** (the proxy cuts a whole request at 10 MB, so "10 MB per file" arrived
    broken), and **nosniff is not sent**: the one-hour link is the storage service's response, which sends
    `attachment` and the type read from the bytes but no `X-Content-Type-Options` (probed on dev), and we cannot add a header
    to it. ⚖ **Owner 2026-11-20: the nosniff gap is accepted** (a download is never rendered as a page; serving files
    through our own route would change the "links that expire after one hour" wording and may meet the host's size limit).
16. **Who builds the form:** owner, admin, league admin (who set up a season); the registrar reads it.
17. **Copy last season:** a "Sign-up form" line in Start next season (on by default; the waiver leaves the Settings line)
    and "Copy {season}'s form" on an empty form; questions and documents only, never answers.
18. **A document tick records:** document + version, a fingerprint of what was seen, the words ticked, when a PDF was
    handed over, the time of the tick, the registration, child and sign-up, and the guardian. **No IP address.**
19. **Words (draft; `/marketing` confirms):** club side "Sign-up form", "Your questions", "Documents to read", groups "For
    each child" / "Once per sign-up"; family side never says "form": "From {club}", "Questions from {club}", "Documents and
    agreement".
20. **Families see and change their answers:** Your sign-up shows each child's answers (and the once-per-sign-up ones) in
    folded rows with Change until the teams are made, then the club's contact. New questions and new document versions
    show there too.

**Owed from `/legal` (not optional):** the next Privacy Policy version names "answers to a club's own sign-up questions
and files a family attaches" (§5) and the Data Terms §12 says the same; the §9 retention sentence waits for the nightly
job. The build keeps the policy's promises: 1-hour signed links, server-only reads, never on a public page, never in a
push or bell line. Lawyer's-eye items (no gate): the six in the drawing's `/legal` record, carried in the build prompt.
**Gaps found and owned by this stage:** F5 (waiver has no versions; the move counts first, on dev and production as
counts only, shown to the owner before it runs), F7 (one deleted registration leaves files, closed for the new store),
F8 (the confirmation leaves out a child not signed up).

**Part 1 built 2026-11-20** (the form, the documents and the waiver move; QA walk §546
https://claude.ai/artifact/UVoT5NPhYxC8B1UzKgsVui, **walked 41 of 41 passed 2026-11-20**). Migration 513 applied to dev 2026-11-20 after the counts (prod 0
seasons; dev 7 seasons with waiver text, 333 ticked; owner yes "go ahead"); the prod step is in `MANUAL_PROD_STEPS.json`.
Reviews: `/legal` (`docs/agents/legal/BOARD_READY_STAGE4_PART1_BUILT_WORDS_REVIEW.md`), `/docs` (help `signup-form`),
`/marketing`, `/simplify`, `/review`. Onboarding wizard: its waiver box stays and becomes the season's first document.
**Release order RULED (owner 2026-11-20, call C1):** Parts 1, 2 and 3 reach production together.
**Carried to Part 2 (from the reviews):** save ticks inside the placement's locked step (Part 1 records them just after,
a failure logged); the PDF's open-first gate, and the consent-ledger text names a PDF's file and version; the family page
keeps typed answers across a form change (Part 1 asks for a reload); health answers and files are NEVER kept across a
reload (RULED owner 2026-11-20, call C3, on /legal's recommendation: typed answers are kept for the tab, health answers
and files live in memory only, and after a reload the form says so; nothing is saved on the server before the sign-up); a question delete must also clear attached/removed file rows; Start next season
must honour the questions plan gate when copying (latent: every house-league plan has it); the readers that say "Waiver
accepted" (child page, duplicates, families export) read the ticks or say "Documents ticked" before Part 2 promotes (a
season whose only document is "I have read" leaves `waiver_accepted_at` empty, by /legal's rule).
**Carried to Part 3:** moved ticks count as ticks on version 1 everywhere a version's ticks are counted (Replace already
does); "text as the club held it on {date}" uses the move date, never the tick date; retention covers
`club_form_submissions`; storage objects of a deleted registration's files.
**Part 2 built 2026-11-20 on dev** (the family side of the sign-up form; QA walk §551 https://claude.ai/artifact/4T7SUVwYi2Fa67tcjsU3VN, 50 steps, **walked and passed 50 of 50 by the owner 2026-11-21**; committed `2b3269da6`).
Migration 515 applied to dev 2026-11-20 (the placement saves a child's answers, files and ticks in one transaction, a refusal rolls
the sign-up back; Your sign-up's Change; the sign-up's own answers go with its last child); migration 516 (the six-hourly sweep of
waiting files) is written, applied nowhere, and waits for the owner's yes and its own commit; both are in `MANUAL_PROD_STEPS.json`.
Reviews: `/review` (four lenses; fixes applied: the waiting-file sweep, Remove and the question delete delete the row before the stored
file, Your sign-up leaves no email-only sign-up row, an upload finishing after an earlier child was removed lands on its own child,
focus stays on the field being fixed, a stale tick, Open or choice is dropped after the club changes the form), `/legal`
(`docs/agents/legal/BOARD_READY_STAGE4_PART2_BUILT_REVIEW.md`: the health mark can't come off a question people have answered, the
child's Additional notes are never kept in the tab, rules for Part 3 and the release), `/marketing` (eight strings), `/ux` (a refused
file can be removed, the file picker works by keyboard, "Clear my answer" on an optional choice, the form-changed note takes focus),
`/docs` (house-league help, club and family halves). Probes `.probe/stage4-part2-probe.mjs` 28 of 28 and
`.probe/stage4-part2-files.mjs` 14 of 14 (re-run after the fixes). Walk fixture: `.probe/stage4-part2-walk-fixture.mjs on|off`.
**Carried to Part 3 (added by Part 2):** the three staff readers read `club_form_ticks` (the duplicates line already says "Agreed to
documents on {date}"; the child page and the families export still read `waiver_accepted_at`); the rep-team Waiver fold; stored files of a
deleted registration, of a season delete cascade, and of a replaced file whose storage delete failed (a `removed` row, an object left)
(`/legal`: close these before Parts 1–3 are promoted); one shared signer for the product's signed values; the club's record shows
"Answer changed by the family {date}" on a health answer changed after the sign-up, and never words the PDF hand-over as read or viewed
(`/legal`); the Privacy Policy §5 and Data Terms §12 sentences, with no "within a day" sentence until migration 516 runs; the Email
families "Your sign-up" button (owner call C4, recommended: carry it); a unique key per document version and child on re-ticks (two parents
at once insert two tick rows); Change is not re-checked against teams being made inside the same transaction. Accepted as known: the public
upload and hand-over doors share one platform-wide limit, and the per-address limit trusts the forwarded address like every public form.
**Owner calls RULED 2026-11-20** ("1 yes together, 2 yes rename, 3 agree"): C1 above; C2 the checklist's optional step is
named "Documents" ("On. Families tick each one to sign up." / "Optional. Families sign up without any."), built the same
day; C3 above.
**Part 3 built 2026-11-20 on dev, committed `4dd9e659f` 2026-11-20** (the club's side, retention and the close-out; drawing tabs 6, 8, 9). **Owner calls RULED
2026-11-20 at the UX summary, "as recommended":** (1) ONE scheduled job: migration 516's six-hourly sweep also runs the 90/120-day
removal and deletes the stored files of deleted sign-ups (still waits for the owner's yes and its own commit); (2) Email families carries
the "Your sign-up" button (Part 2's C4); (3) a moved tick reads "recorded before documents had versions; text as the club held it on
{move date}"; (4) "Answer changed by the family {date}" under a health answer only; (5) answer columns are remembered with the account;
(6) the policy sentences go into the unpublished drafts. Migration 518 applied to dev 2026-11-20 (answer columns per person, a cleared
health answer kept as an empty row, the stored-file removal list and its triggers, the retention function); the prod step is in
`MANUAL_PROD_STEPS.json`. Built: Registrations' Tools (⋯) → Answer columns (up to three, never health, absent on a phone), the answer
Filter groups and Documents › Needs a new tick, "Not asked" / "Not answered" cells; the record's Sign-up answers and Documents after Fee;
plain Excel/CSV answer columns and the opt-in "Excel with contact details and health answers" (read from the server when chosen, logged);
file openings as a one-hour download, logged in the club's activity log (ids only); the draft board's note popover and pool Filter carry
board answers; the finish confirm's line; a finished season's form page names the removal date; the child page, duplicates and families
export read the ticks ("ticked" unless a document asked "agree"); a house-league tick no longer counts as a rep team's Waiver copy.
Guards: `tests/unit/club-form-staff-guard.test.ts` (every reader's callers and gate, health never in the list, a mail or push module, or
the browser) and the board-notes guard extended to answers. Probe `.probe/stage4-part3-probe.mjs` 34 of 34 (owner, registrar, treasurer,
coach through the real routes; 35 of 35 after the reviews); walk fixture `.probe/stage4-part3-walk-fixture.mjs on|off`; QA walk §553
https://claude.ai/artifact/QhtSYswpFHJqAAkyy8X6Dk (32 steps, walked ✅ 32 of 32 by the owner 2026-11-21; fixture `off` owed). **Found:** the drawing's "each export is already
recorded in the club's activity log" was not true; only the new health export and file openings are logged (plain exports: an owner
question). Reviews: `/legal` (`docs/agents/legal/BOARD_READY_STAGE4_PART3_BUILT_REVIEW.md`; the Privacy Policy §5 and Data Terms §12
sentences are in the unpublished drafts, the §9 retention sentence waits for migration 516's first production run; a removed file
loses its family-chosen name; the Audit log's scope note names the two new kinds of row), `/docs` (the `signup-form` article's four
registrar sub-topics, the child page's Waiver bullet, the audit log help), `/marketing` ("audit log", the removal notes), `/simplify`
(four lenses: the cleared marker moved to its own table so every answer row is a real answer, one sign-up rule with the family's door,
one season-form lookup, one "last day" rule `league_season_last_day`), `/review` (five lenses, no Critical or High; fixed: every paged
read ordered, a failed board-answers or tick read no longer takes its page down, a club door's resend carries no button, the columns
window saves one tick at a time, a file opens in a tab made on the press, a stale filter pick narrows nothing, a tick never names a
version it didn't record, an archived question nobody answered is no export column, the health export is logged only when it carries
health). **Committed `4dd9e659f` 2026-11-20** (owner "commit"). **Owner calls RULED 2026-11-20** ("go with your
recommendations"): (1) migration 516's schedule YES (its own commit; on production only after the Parts 1–3 code serves); (2) a season
reopened after its finish is skipped by the 120-day clock until it is finished again (migration 519, `league_seasons.reopened_at`);
(3) the audit line for a file opening or a health export is written FIRST, and nothing goes out when it can't be (`writeOrgAuditFirst`);
(4) plain Excel, CSV and PDF exports stay out of the audit log; (5) the Email families button counts required questions only (and any
document to tick).

**The fixed notice above the club's questions is removed (owner 2026-11-21).** Ruling 4's "a fixed notice about who is asking"
no longer stands. `/legal` (`docs/agents/legal/CLUB_FORM_NOTICE_REMOVAL.md`) found that saying data is stored outside Canada is the
club's notice to give, and the published Terms §4 already tell clubs so. The default fields never carried a notice, and the family
reads one form. The club's privacy link moved under Sign up, and still shows only when the club has one. The health line stays.
Part 3 release condition 3 (Privacy 0.4 and Data Terms §12 live no later than the first club that asks a question on production)
stands as written. It no longer has the notice as a safety net in the meantime.

#### 4.P — A club sets its own privacy link (added 2026-11-21, owner; built and committed `f11841ac8` 2026-11-22, walk §555 passed 19 of 19 on 2026-11-22)
**Built as ruled 2026-11-21:** the owner AND an admin set it (Organization › Settings, card "Your privacy policy", field "Link
to your privacy policy"); each change families can see shows on the owner's Audit log as "Privacy policy link added / changed /
removed", never the address; the helper carries Terms §4's words (after `/legal`). No coaches-only door was found (the tryout
page that reads the link serves club teams only).
**What the club does:** in its settings, a club owner or admin pastes the web address of the club's own privacy policy, and can
change or clear it. Every family-facing door that already reads it then shows "{club}'s privacy policy". Those doors are the
house-league sign-up form (under Sign up), the tryout sign-up's consent line, and the guardian accept page.
**Why:** the published Terms §4 tell clubs "you can link your own privacy policy on your forms" and "your own privacy notice is the
place to tell them" that data is stored in the United States. Today only our staff can set the link (the column has no screen and no
route; `lib/privacy-policy.ts:13`), so that promise holds only when we set it by hand. With the form notice removed, the club's own
link is the only way a club tells families about the cross-border storage at the point of sign-up. At the first Québec club it is also
how the club gives its Law 25 s. 8 notice.
**Shape (for the build session to confirm):** one field in the club's settings, http/https only (the existing scheme check is the
single seam), seats that may edit the club's profile, an audit line on change. Help: one line in the settings article and in the
sign-up form article. **Reviews owed at build:** `/legal` (the setting's helper text), `/docs`.

### Stage 5 — Club events (item 8) — FOUNDATION: Club events
- [ ] A club-owned event: name, kind (banquet, champs day, AGM, clinic, camp, other), date and time, venue from the venue
  library, optionally held from permit time, and audience (public · families · members · staff).
- [ ] Shows on the club calendar (writable **for club events only**; teams' schedules untouched, D3) and in an **Events**
  section on the club site and in the family app. No RSVP links by email (2026-10-31); a sign-up uses a Stage 4 form.
- [ ] Champs day: an event that gathers the house-league playoff or final games under it.
- [x] D5 reopened for club events: ruled yes 2026-11-15 (Q7).
- [ ] Migration first; dictionary + snapshots.

**Drawn 2026-11-24 (round 1, Stages 5 and 7 on one page, after /legal, /accounting, /billing, /design and /marketing) and
ALL 19 ASKS RULED 2026-11-24, every one as recommended (A)** — 1A · 2A · 3A · 4A · 5A · 6A · 7A · 8A · 9A · 10A · 11A ·
12A · 13A · 14A · 15A · 16A · 17A · 18A · 19A. Drawing: https://claude.ai/artifact/RdoaEjuySmXcVLyEQc6RtD, source
`BOARD_READY_STAGE5_7_EVENTS_CAMPS_DRAWINGS.html`; prompt `BOARD_READY_STAGE5_7_DRAWING_PROMPT.md`. Reviews:
`docs/agents/legal/BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md`, `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_REVIEW.md`.
Where a ruling differs from the bullets above, the ruling holds (the audience is ask 3, not "public · families · members ·
staff"; a champs day is ask 5, not "playoff or final games"). Asks 1–10 and 19 are Stage 5's; 11–18 are under Stage 7.
The rulings, as ruled:
1. **Where Events lives, and who opens it:** its own place in Programs, after House league, called Events, with two tabs:
   Events, and Sign-ups once a camp or clinic exists. The owner, admins and the registrar open it, and a club can give
   Events to anyone else, as it can Sponsorships.
2. **What an event holds:** name, kind (Banquet, Champs day, AGM, Clinic, Camp, Other), one day or several, a time or All
   day, a venue from the venue library (a new place is added to the library from the same list), field time from a permit
   when the venue has one that day, who it's for, and a few lines about it. A create window that asks before it saves.
3. **Who an event is for:** Everyone (club site and calendar) or Club staff (calendar only). "Our families" joins the
   choice when the family app is switched on, and isn't shown before.
4. **Field time from a permit:** an event takes only open time. Its window shows that day's slots on the venue's permit;
   ticking an open one makes the event its holder, shown by name on the schedule as House league is. A slot a team or
   house league holds shows who has it and can't be ticked; the club frees it on the schedule first, as today. The
   schedule's "Give it to" list gains a Club events group.
5. **Champs day:** a Champs day names a house-league season, and every game of that season on its day at its venue shows
   under it: one item on the calendar that opens to the games, and a public page with the games and their scores. Nothing
   about a game changes. House-league playoffs stay a separate project in the ideas backlog.
6. **A free sign-up:** an event can ask people to sign up: who's coming (each person's name, adult or child), the club's
   own questions (Stage 4's editor with a "For each person" group), optional spots and a closing day. No account. The
   confirmation email carries only the Your sign-up link, with no pay line; there "Can't come anymore" ends a free sign-up
   at once and the club sees it.
7. **The club calendar:** club events are a fourth program, "Club events", with no colour, said in words as House league
   is. A white "Add an event" on the toolbar, for those who open Events, opens the same window. Clicking an event reads
   first and its foot says "Open the event". A champs day is one block that opens to its games. Teams' bookings stay
   read-only.
8. **The club site:** an Events tab after House league, shown only while an event for everyone is coming up, and a "Coming
   up" section on Home with the next three (a row in the site builder, so it can be hidden or moved). Each event has its
   own page; it drops off the day after it ends.
9. **Telling families about an event:** Events sends no email by itself. A club tells families with a Communications
   message, and the club site and, later, the family app carry the event.
10. **The family app:** drawn now, built with the family app: its home lists the club's coming events (Everyone and Our
    families) below the family's teams, and a champs day says when their child plays.
19. **The words:** club side: "Events", "Add an event", "Sign-ups", "Sessions", "Spots", "Shown to" (Everyone, Club staff),
    "Who it's for" (the birth years), "Club events", "Here", "Camps and clinics", "Approve" (as house league). A family
    reads "Sign up", "Sessions", "17 spots left", "Full · waitlist open", "Waitlist · 2nd", "Spot held until …", "Give up
    Maya's spot", "Can't come anymore" (a free event), "Ask to withdraw Maya" (a paid one), "Receipt for camp fees".

Not ruled by these asks (left as they stand): the /legal review's call on whether opening a guardian's phone is recorded
(its item 3); the /billing note that the Facts doc's Board Ready line is stale (a `/strategy` drift check). No build
prompt is written until the owner says "build".

**SPLIT 2026-11-24 (owner, the same day, after a cross-check against the Club Website Enhancements project found 8A
conflicting with that project's ruled A1/A2):** this project owns everything a person *does* with an event (the club
side, sign-ups and camps, the sign-up path a family follows, and the one rule for what is public); the **Club Website
Enhancements** project owns everything that *shows* events to the public and decides where they fit in its end state.
Owner: *"does it make sense for the stand alone project to deal with the admin part of events and have the website
project figure out how to incorporate these events into its overall plan?"*; he then chose a handover note for that
project's session. As a result:
- **8A is withdrawn from this project** and goes to the club website project to decide (its A2 already puts coming
  events inside News).
- **5A splits:** a champs day as something the club sets up stays here; its public page goes to the club website project.
- **The family-facing words in 19A that appear on the club site** go to the club website project to place.
- Every other ruling stands.
- **Handover:** `CLUB_WEBSITE_EVENTS_HANDOVER_PROMPT.md`.
- **RULED 2026-11-24 (owner: "yes to the shareable link"):** every sign-up gets a shareable link, so events work before
  the club site carries them.
- **Still open, owner call:** who owns the photo question (12A here, against the club website's built-in question; the
  recommendation is the club website's Stage 3, with `/legal` to settle its shape).
- **Club website outcome, 2026-11-25 (owner ruled its E1–E9, all A):** no Events tab (8A stays withdrawn); an event with an open sign-up is an Open now row on the club home, any other a "Coming up" row in News; **this project's Stage 5 builds the event page and the Open now row to `CLUB_WEBSITE_EVENTS_DRAWINGS.html`** (E4, E5); the photo question is the club website's Stage 3, asked by camps in the same words (E9, so 12A gives way). For this project, drawn on the club website's events drawing, tab 10, and **ruled A 2026-11-25** (owner paste-back, no notes): **E11**, "Also on these schedules" in the event window (None · a house league season, all divisions or some · rep teams, all or some; nothing ticked by default); it decides where the event is listed, never who may see it ("Shown to" still does), and an Everyone event for a season is a row in its week on that season's public schedule; **E12**, a read-only row on the schedule of each club team the event names, in the coaches portal, "From the club · Club event", opening the event with "Ask the club", never on the public team page; the team's families see it only if shown to Everyone or, with the family app, Our families (a Club staff event stays with the team's staff); built here (Stage 5) beside the calendar. `/legal` answered E9 the same day (`docs/agents/legal/CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md`): for the camp form, the guardian line first, the photo question optional and exempt from the answers-closed lock, and no photo question at all if Stage 7 builds before the club website's Stage 3 (its P1–P5 ruled as recommended 2026-11-25: optional with blank = No; one Yes names the website and the club's own social pages; a camp Yes separate from a team Yes, accepted sign-ups only; changeable after the lock while Your sign-up works; fixed, versioned words). Drawing drifts for this project to fix: the camp page's "17 left" / "Full" (19A says "17 spots left" / "Full · waitlist open") and the camp form's photo question ahead of the guardian line (12A).
- **Club website Stage 1 (game day on the club home), built 2026-11-25:** it lands before this project's Stage 5, so it builds the PLACE for a champs day (first in Today's order, its G4) and none of its rows. **E6** (a champs day as one Today row, its games left out of Today's own rows), **E10** (the "Champs day" band over that day's games on the season's public schedule) and **E11**'s row on a season's schedule ride with this project's Stage 5, which builds them on the club website's one games read (`lib/club-games-read.ts`) and the house league public rule (`isPublicLeagueSeason` / `publicSeasonGamesBetween` in `lib/league-game-changes-server.ts`) — never on a copy of either.

**Round 2, PAID EVENTS — drawn 2026-11-25, and ALL 14 ASKS RULED 2026-11-25, every one as recommended (A), no notes** —
20A · 21A · 22A · 23A · 24A · 25A · 26A · 27A · 28A · 29A · 30A · 31A · 32A · 33A (owner paste-back; the rulings follow this
paragraph). The owner asked (2026-11-24): *"do we need to
make these events always free at sign up? what if there is a hosted dinner that people have to pay for?"* Round 1 gave a
price only to camps. Drawing: https://claude.ai/artifact/AZ7sSezJQzbStt7zCiJ2CA, source
`BOARD_READY_STAGE5_PAID_EVENTS_DRAWINGS.html` (after `/legal`, `/accounting`, a census of the shipped pay screens and
`/design`). Reviews: `docs/agents/legal/BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md`,
`docs/agents/accounting/BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md`. Stage 5's sign-up part waited for these rulings; its
first two parts (the Events place and window; permit time and the calendar) did not.

The round 2 rulings, as ruled (2026-11-25):
20. **Which events can have a price:** any event can have a price: one price, or one for each kind of person (Adult
    $40.00, Child $15.00), in the club's words. A camp is an event with a price, sessions and ages, so there is one way to
    pay.
21. **How a paid sign-up is paid:** first come, nobody approves. A club that takes card payments: the family pays in full
    when it signs up, by card or bank debit. Until then the family's spots are held for the days the club sets (7 by
    default, never past the day sign-ups close) while it pays the club the way the club says; the club marks it received;
    unpaid spots are released with one email.
22. **Checking before paying:** a second step, "Check your sign-up", before the pay button: each line, a processing fee as
    its own line when families pay it, the total, the refund policy open with its fixed line, "Sign up and pay $125.00"
    (or "Hold my spots"), and "Sold by {club}. FieldLogicHQ provides this page and is not part of the sale."
23. **The refund policy:** a paid event uses the club's one refund policy. If the club hasn't written one, the event
    window asks for it and saves it as the club's, so Payouts starts with it. Paid sign-ups can't open without one. The
    family also reads one fixed line the club can't edit: "If {club} cancels this event, it refunds what you paid."
24. **When it's full:** "Sold out", with no waitlist for a ticketed event. The club can add spots, and sign-ups open again.
25. **After paying: changes and withdrawing:** a paid sign-up's Your sign-up shows the receipt and "Ask to withdraw", the
    house-league request ("Asked on {date}. {club} decides under its refund policy above."); the refund is the club's
    call. Adding a person later is a new sign-up with its own payment. A held, unpaid sign-up can still be ended at once
    with "Can't come anymore".
26. **The club cancels or moves the event:** cancelling a paid event opens a window that shows who has paid, with a
    ticked "Tell the people signed up" email, and refunds everything paid: card and bank payments go back the way they
    came; payments the club recorded are listed for it to refund by hand. Moving the date sends the same kind of notice
    and lets any family ask to withdraw.
27. **The confirmation email:** for a paid sign-up: "This is your copy of your sign-up. Keep it.", each line, the total
    and how it was paid (or the date the spots are held until), the refund policy with its fixed line, and the Your
    sign-up link. Nothing about other events or camps. A free event's email stays as 6A.
28. **GST/HST on a ticket:** the default follows the kind: Banquet, AGM and Other start Taxable; Camp, Clinic and Champs
    day start Exempt. Hints: "Dinners and event tickets are usually charged tax, even by a non-profit club. Choose Exempt
    only if your accountant says this one is not." and "A registered charity's fundraising dinner may not be charged tax.
    Ask your accountant before choosing Exempt."
29. **Is the tax inside the price?:** the price the club types includes GST/HST. A family sees $40.00 and pays $40.00; the
    check step and the receipt say "Includes $14.38 HST".
30. **Books:** a new money-in heading, Club events: Event tickets, its own Payment processing, and GST/HST collected when
    taxable. Camps and clinics keep their own heading (17A). Each line names the event and its date, never a person.
31. **The receipt:** once paid, Your sign-up offers "Receipt for event tickets": paid by, the event with its date, time and
    venue, the counts and prices with no guest names, the amount net of refunds (card fees apart), how and when paid, the
    club's name and address, the issuer and the issue date, and for a taxable event the club's GST/HST number and the tax
    it includes. Its foot: "This is a receipt for tickets you bought. It is not a donation receipt and it is not an
    income tax receipt." The link lasts 30 days past the event; "Email me my link" gives a fresh one.
32. **Meals and food allergies:** the banquet's form asks, for each person, an ordinary "Meal" question and a separate
    health-marked "Allergies or other food needs". The caterer's list comes from the logged health export; Who's coming
    and the plain export show meals, never allergies.
33. **Where it's built:** paid events are a fourth Stage 5 part, after the free sign-up and before camps; a club records
    payments until it takes cards. Camps (Stage 7) then add sessions, ages, the waitlist and the camp receipt on top.

Still open after these rulings (not ruled then; **ruled 2026-11-27**, at the end of this stage): round 3's F9. 23A's one policy, if the club writes it from its first paid
event, will name that event (the drawing's own example names the banquet's date and caterer, then shows on a speaker
night). Raised to the owner before he ruled; he ruled 23A with no note. For the build prompt to put to him: whether the
event window's ask for the policy should say it covers every paid event.

**Round 3, TEAM SIGN-UPS — logged and drawn 2026-11-25 (owner: "yes, log it and draw round 3"), and ALL 16 ASKS RULED
2026-11-25, every one as recommended (A), no notes** — 34A · 35A · 36A · 37A · 38A · 39A · 40A · 41A · 42A · 43A · 44A ·
45A · 46A · 47A · 48A · 49A (owner paste-back; the rulings are listed after the history below). Drawing: https://claude.ai/artifact/PYZ1ewhJmPQNBQ1v18v3oB, source
`BOARD_READY_STAGE5_TEAM_SIGNUPS_DRAWINGS.html` (after `/legal`, `/accounting`, a census of the shipped Club tab, team
bills, roster, sponsor link and tournament registration screens, and `/design`). Reviews:
`docs/agents/legal/BOARD_READY_STAGE5_TEAM_SIGNUPS_REVIEW.md`,
`docs/agents/accounting/BOARD_READY_STAGE5_TEAM_SIGNUPS_REVIEW.md`. Raised for round 2's ask 23 (F9 on the drawing): a
club's one refund policy written from its first paid event will name that event.
The owner asked (2026-11-25): *"is there a way to provide the option to offer an event to teams, either internally or
externally (like tournament registration)? … a club may want their teams to figure out how many tickets they want for the
year end banquet, they provide the org their list of players, parents and coaches who will attend, and make 1 payment for
the team … or they host an event and invite 3 neighbouring teams, may or may not make this registration public (could
send a link to a team like we do sponsors)."* The shape put to him before drawing (asks numbered from 34; history, the
rulings below hold):
- **The club's own teams:** the club offers an event to some or all of its teams; the coach picks who is coming from the
  roster in the coaches portal; the club bills the team once on the bill path that already exists (the team's Club tab,
  "We've sent it", the club confirms), so it lands in both books. This also answers round 1's open "an event for part of
  the club".
- **Outside teams coming to play** are a tournament; the gap there is an "invite only, not listed" choice on a
  tournament (today a tournament is public or a draft, and invite-only comes from the plan, not the event). That belongs
  to the tournament side.
- **Outside teams coming to something social:** a "For a team" sign-up and one link per invited team (the sponsor-link
  idea: invited / signed up / not answered, stop and send again). "Only people with the link" is a new "who it's for"
  answer, which the club website session hears about before it is drawn.
- **Raised before drawing:** a coach entering other adults' food needs (`/legal`); people counted twice when families
  and teams both sign up; GST/HST on a club's bill to its own team (`/accounting`). Round 2's asks 20–33 are unchanged by
  this and can be ruled now.

The round 3 rulings, as ruled (2026-11-25):
34. **Who signs up:** the event says who signs up: Each family, Each team, or Families and teams. Each family is round 1
    and 2's page; Each team has no family page; both shows both and warns about names on both lists (ask 41).
35. **Offering an event to the club's own teams:** the club picks which of its teams the event is offered to (all, or
    some) and a Teams pay by day. Each team sees it on its schedule as a club event with its answer beside it, and each
    head coach gets one notice, the late-bill kind.
36. **The team's list:** players ticked from the roster, adults picked from each player's family contact and the coaching
    staff, anyone else added by name; adult or child set by where they come from; the event's ordinary per-person
    questions (Meal) optional on each row; `/legal`'s words above the list; "We're not coming as a team" as an answer.
37. **Who sends it:** any team staff can build and save the list; only the head coach sends it, which bills the team.
    Other staff read "{head coach} sends the bill."
38. **How the team pays:** sending makes one Bill for event tickets on the team's Club tab, at the event's prices, due on
    Teams pay by, paid the shipped way ("We've sent it", the club confirms). The club sees it on the event's Who's coming
    and in Allocations' Coming due.
39. **Changing the list after it's sent:** until sign-ups close, adding people raises the bill at once; taking people off
    asks the club, which decides under its refund policy and credits the bill (a credit note when taxable).
40. **Food needs on a team list:** no food-needs question on any team list. The list carries `/legal`'s note: each person,
    or a parent for a child, tells the club their own food needs by the Teams pay by day, at the club's contact.
41. **The same name on two lists:** a count warning: "{n} names appear on both a team list and a family sign-up (matched
    by name only, not merged)", with Show them; the club decides. Spots count each list's people and say so.
42. **Inviting another club's team:** the club invites each team by name, with a contact and the reason it may email them
    (a purchase in two years, an inquiry in six months, an address given or published), or makes the link to give by
    hand. One link per team, built like the sponsor link: opened or not, signed up or not, Send the link again (the old
    link stops working), Withdraw the invitation. The email is `/legal`'s.
43. **"Only people with the link":** a third "Who it's for" choice, with `/legal`'s words: "Not listed on your website, or
    in search. Anyone who has the link can open it." and "Send this only to people you want at the event. Anyone who is
    sent it can pass it on." Kept off the site, calendar feed, News, Open now, schedules and search.
44. **What another club's team lists:** adults by full name, children by first name and last initial, the notice above and
    the required tick ("The people on this list know I am giving their names to {club} for this event."), round 2's
    check step and seller line, and one payment. With cards: "Any refund goes back to the card that paid. {club} does
    not refund individual people."
45. **How long another club's names are kept:** deleted 60 days after the event. The counts, the payment and the contact
    who paid stay with the payment record.
46. **One stop list for offers and invitations:** one stop list per club for offers and invitations: an address stopped
    from a sponsor offer or a team invitation gets neither again.
47. **Tax, books and the team's papers:** a team pays the event's own tax, with no separate switch; the hint reads "Teams
    pay the same tax as families. Tax follows the tickets, not who pays for them." The bill shows the tax it includes;
    the club's books split it into Event tickets and GST/HST collected under Club events; the team's book has one line to
    the club. "Bill for event tickets" (the tax invoice) becomes "Receipt for event tickets" once confirmed: the team,
    its contact, counts by kind, no names.
48. **Teams coming to play:** a tournament, with a new per-tournament "Who can enter": Anyone · Not listed · By invitation
    (one link per team you add). Handed to the tournament side as one item; `/strategy` confirms it changes no plan gate.
49. **Where it's built:** Stage 5 Part 5, after paid events: the club's own teams first, then invited teams. The tournament
    choice is the tournament side's own item.

What these rulings lean on, checked the same day (facts, not rulings):
- **35 needs the club website's E12 row, and has it.** E12 was ruled A on 2026-11-25 (above), so the drawing's F6
  fallback (a card on the team's Club tab) isn't needed.
- **Round 3 builds on round 2.** 34 (round 2's page), 38 (the event's prices), 44 (round 2's check step and seller line,
  the card refund line) and 39 (the refund policy) all need round 2's asks 20–33, which were **ruled 2026-11-25, all A**
  (above), so nothing in round 3 waits on round 2 any more. Round 2's F9 (one refund policy written from one event, ask 23)
  stays open, as noted under round 2.
- **46 changes a shipped list.** Stage 6's sponsor-offer stop list becomes the club's one list for offers and
  invitations, so Part 5 touches Stage 6's stop path.
- **43 reaches the club website project.** Its listing rules (E4, E5, E11, E12) must leave an "Only people with the link"
  event out; noted in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`.
- **48 is handed over (owner 2026-11-25):** a Stage 5 of `TOURNAMENT_PLAN_MISSING_SETTINGS_PLAN.md` (board id
  `tournament-settings`). `/strategy` confirmed the same day that it changes no plan gate (`BUSINESS_DECISIONS.md`, "A
  tournament's 'Who can enter' … adds NO plan gate"): who may register themselves stays `open_registration`.

**Before the build, RULED 2026-11-27** (owner: "i agree, write the part 1 build prompt", to the readiness answer of the
same day, which proposed each of these):
- **Split fields:** an event takes the whole field, offered only when every part is open. The events drawing predates
  split fields and doesn't show this. Needed by Part 2.
- **The refund policy (closes round 2's F9):** the event window's ask for the club's refund policy says it covers every
  paid event. Part 4.
- **Payments terms:** `/legal` is asked, before the Stage 6 release, whether that release's new version can also cover
  event tickets and camp fees. The release isn't delayed for it. **Not yet asked.**
- **Where the unassigned pieces go:** schedule listings (E11), the coaches' view (E12) and the closed-place warnings (E7)
  are Part 2's; champs day follows Part 2; the public event page is Part 3's; the family app view and a club event as a
  sponsor placement come later.
- **Working beside other sessions:** Part 1 stays clear of the venue library's unfinished changes and the schedules
  project's next stage; both are checked again before Part 2.

**Part 1 build prompt written 2026-11-27:** `BOARD_READY_STAGE5_P1_BUILD_PROMPT.md`, two sessions (Session 1 draws what
the drawings leave open and gets it ruled; Session 2 builds). Nothing is built.

**Part 1 Session 1 drawn 2026-11-27, and ALL 14 ASKS RULED 2026-11-27, every one as recommended (A)** (owner: "all A, as
recommended") — 1A · 2A · 3A · 4A · 5A · 6A · 7A · 8A · 9A · 10A · 11A · 12A · 13A · 14A. The rulings, as ruled:
1. **The list's rows:** the booking row (ClubRow as shipped) on a desk: the day and time lead on one line, the name over its
   venue, a "CLUB STAFF" chip only on a staff event, the chevron. Kind is on the event's page, not the row. On a phone,
   every row has three lines (name, day and time, venue), which is one new ClubRow option with a register entry (F6).
2. **One event's own page:** a page one level down: "← Events │ name", the kind and day beside the name, one card titled by
   the kind (About the banquet, About the AGM, About the event for Other) with When, Where and Shown to, then About it as
   question over answer. With nothing written, About it is absent. Delete ends the page.
3. **Editing:** the card's pencil opens the event's record window already editing (the check that ends editing and the ×
   in its head, the floating Saved pill, no footer), and each change saves as you go. Every field can change, the kind
   included. A held save that asks first arrives in the part where a change tells people (a paid event's date, 26A).
4. **Cancelling or deleting:** Delete only in Part 1: "Delete this event" ends the page and asks (Keep it · Delete the
   event), then the list says "Event deleted." Cancel arrives with the part that first shows events to people outside the
   admin.
5. **After "Add the event":** the window closes onto the new event's page with the toast "Event added.", for every kind.
6. **Champs day, Camp and Clinic in Part 1:** held back: Part 1 offers Banquet, AGM and Other. Each joins with the part
   that builds it.
7. **Words, and when Part 1 reaches production:** build Parts 1 and 2 behind one release hold, closed on production and
   open on dev, and open Events with Part 3, when an Everyone event first reaches the club site. The words are written for
   that day. The subtitle and the sign-ups line are removed.
8. **Several days:** "Several days" turns Day into First day and Last day (the shared date fields, the second shading the
   run), with one time for every day or All day. Days that aren't back to back are separate events; a clinic's chosen
   dates come with Stage 7's sessions.
9. **Time:** a start time or All day is required, and the end is optional. An end before the start is held: "The end needs
   to be after the start. For an evening past midnight, leave the end blank." Nothing runs past midnight in Part 1.
10. **Adding a new venue from the list:** the Where list ends with "＋ Add a venue", which opens the Venue library's own Add
    venue window over the event window. Anyone who opens Events may add a venue this way; changing or archiving one stays
    in the Venue library.
11. **The league admin:** in by default, as the registrar is.
12. **Where Events sits:** always in Programs: after House league when House league is there, otherwise in House league's
    place after Rep teams. Never under "Also on your plan", because it needs no setup first. On a phone it is a More sheet
    row under Programs.
13. **The list over time:** no year pill and no search in Part 1. Coming events by month, the count on the toolbar; past
    events fold into House league's shipped shelf ("Past events"), which opens to past months, newest first. An event is
    past the day after its last day and is listed under its first day's month; "No upcoming events." and a one-line load
    failure above the list cover the rest.
14. **The records trail:** Events writes nothing to the Audit log, as Sponsorships and the venue library don't.

The words drawn in the specimens are the ones after the `/marketing` pass (the drawing is their record): "Add event" on the
window's button under the title "Add an event"; Shown to hints "On your public site and your calendar" and "On your
calendar only, never on your public site" (the product's name for the site; ask 7's "club site" is that site); the About
it helper "Don't write a child's name or health details here." (/legal); empty state "No events yet" with "Add your
banquet, your AGM or a coaches' meeting. An event for everyone shows on your public site and your calendar."
Not ruled by these asks: whether "Events didn't load" gets a retry control (the drawing has none).

Drawing: https://claude.ai/artifact/BmKpU5Z3k4P3Dw1tkgKdUG, source
`BOARD_READY_STAGE5_P1_DRAWINGS.html` (after `/design` and one `/marketing` pass). The asks are the build prompt's 14 open
points, in its order. Found while drawing, for the rulings to weigh: round 2's edit window (Cancel · Save) breaks the
2026-09-24 "edit autosaves" rule, and nothing in Part 1 tells anyone of a change (F5). The shipped phone row with a date
column joins day · time · venue, three items against the 2026-11-26 rule (F6, an extension proposed). The registrar
can't save to the venue library today (F2). The product's word for the site is "public site", never "club site". The venue
library's unfinished changes noted in the prompt were committed (`ad2551219`) before this drawing.

**Part 1 BUILT on dev 2026-11-27 (Session 2)** to the drawing and the 14 rulings; owner walk **§583**
(https://claude.ai/artifact/WM3HxTd9xb7BKz3CtLjyfq, `BOARD_READY_STAGE5_P1_WALK.html`, 7 walks, 42 steps, one owner call).
Migration **556** (`club_events`; the module matrix CHECK learns `module_events`) applied to dev at the owner's word ("yes apply
556 to dev"); production step recorded in `MANUAL_PROD_STEPS.json` (apply BEFORE the promote that carries this code: the Venue
library reads `club_events` even while Events is held). What was built, and the build-time calls:
- **The hold (ask 7A):** `lib/events-open.ts`. Open only on `next dev` against a database that is not production; every
  production build (staging too) is closed; `EVENTS_OPEN` flips in Part 3. One plan question closes every door
  (`planCarriesModule`), held by `tests/unit/events-switch-guard.test.ts`.
- **Access (asks 1, 11):** `module_events`, on by default for the owner, admins, the league admin and the registrar; League
  Plus and both Club bands. **Build-time call, put to the owner as walk §583 Call 1:** a member limited to some teams is NOT
  barred (unlike Sponsorships): an event holds no contact details, and the league roles that hold it by default can carry a team
  limit, so a bar would have made every save of such a member's access refuse. **RULED 2026-11-27, as built** (owner: "Call 1
  as built"), after walk §583 passed 42 of 42. Ask again when Parts 3–5 bring sign-ups and money into Events.
- **Programs placement (ask 12):** its own place spliced into Programs after House league (else after Rep teams), not an
  `AdminProgramKey`, so it never takes a phone-bar slot and the registrar's one-program shape is untouched.
- **The phone row (ask 1):** `ClubRow` `leadOwnLine`, register K-34.
- **Add a venue from Events (ask 10):** the library's ONE add extracted (`addLibraryVenue`), called by the library and by
  `/api/admin/events/venues` behind `requireEvents`; that door never accepts the bookings contact. A venue an event uses (past
  included) is kept: Archive, never Delete (`venueHold` 'event'); a library rename carries to an event not yet ended.
- **Reviews:** `/legal` re-check (all four rules hold; `docs/agents/legal/BOARD_READY_STAGE5_P1_BUILD_RECHECK.md`), `/marketing`
  word pass, `/simplify`, `/review` (7 defects fixed, among them a double press on Add event making two events), `/ux` at 390,
  `/docs`, `/strategy` drift check (Facts doc trued). Probe `.probe/stage5-p1-events-probe.mjs`: 24/24. The rendered layout check
  could not run (its saved sign-in had expired, and the repair signs everyone out): the walk looks at the screens.

**Owed to Part 3, when Events opens (`EVENTS_OPEN` → true):**
- `/legal`: "Everyone" is preselected and every Part 1 event carries it unchosen; before a public reader exists, re-confirm the
  setting on events made before Part 3, or default to Club staff (`/legal` re-check 2026-11-27).
- `/docs`, written then (they would show on production while held): the Venue library article (people with Events add venues;
  an event keeps a venue; a rename reaches an event not yet ended), Roles explained (an Events row and the league roles'
  bullets), the sidebar article ("Programs (Rep teams, House league, Events)"), and the calendar and public site lines when
  Parts 2 and 3 make events appear there.
- `roleOpensSentence` (the invite's words) names Events for the league admin and the registrar.
- `/strategy`: re-run the drift check and change the Facts doc's Module inclusions note from HELD to open.
- The layout sweep's two Events screens (`admin-events`, `admin-events-add`) run on any build only once the hold lifts.

**Part 2 build prompt written 2026-11-27** (owner: "yes, write the part 2 build prompt"): `BOARD_READY_STAGE5_P2_BUILD_PROMPT.md`,
three sessions (Session 1 draws what is open and gets it ruled; Session 2 builds field time and the calendar; Session 3 the
schedule listings E11, the coaches' row E12 and E7). Its 13 open asks include the order beside Club schedules Stages 4–5
(an event becomes a third slot holder), E11's public row (Part 2 held, or Part 3), the coaches' row words against the
shipped "never a bare 'From the club'" rule, what a held slot costs, and whether Cancel arrives with E12. Nothing is built.

**Part 2 Session 1 drawn 2026-11-27, and ALL 13 ASKS RULED 2026-11-27, every one as recommended (A)** (owner: "all A,
as recommended") — 1A · 2A · 3A · 4A · 5A · 6A · 7A · 8A · 9A · 10A · 11A · 12A · 13A. The rulings, as ruled:
1. **The order:** build field time now, ahead of Club schedules Stages 4–5. An event holds time the way House league
   does: kept by the club, never billed, never shared, never traded. One line goes into the trades plan's Stage 4: an
   event-held slot is a field kept for another group (T6). Sessions 2 and 3 stay apart, so Session 2 carries the event
   through every reader of a slot, with a test that a schedule save keeps it (F1).
2. **Split fields:** one row per field and time ("Field 1 (whole), 8:00–10:00 a.m."). It is offered only when every part
   has an open slot at that same start and end, and ticking it takes every part. With one part held, the row can't be
   ticked and says "Quarter B is 11U AA's at this time. An event takes the whole field." Parts open at different times
   aren't offered. The phone shows the same rows at 44 pixels.
3. **E11's public row** moves to Part 3, with the rest of the public site. Part 2 builds the picker that decides where an
   event is listed; Part 3 adds the public row with the page it opens.
4. **The coaches' row words:** the club practice row's construction. The row reads "Rep year-end banquet · From
   Riverdale Minor Ball" (the suffix in grey), and the type word is "Club event". The sheet reads "From Riverdale Minor
   Ball · a club event" and ends "Only the club can change this event." This replaces E12's "From the club · Club event".
   **Amended by the owner 2026-11-29:** the sheet's note reads "From Riverdale Minor Ball" (the type word above the title
   already says "Club event"), and the type word is plain, with no pill, so it lines up with the title.
5. **What the coach sees, everywhere:** the same row in List, Week and Month and on a phone, with its own grey mark.
   - It opens a read-only sheet ending "Only the club can change this event.", with no door. This replaces E12's "Ask the
     club" (F2).
   - A house league coach sees the row on the team page's Schedule when the event lists the team's division (F3).
   - Both coaches' calendar feeds carry it ("13U AAA · Rep year-end banquet").
   - A named team's families see an Everyone event on their signed-in team schedule. A Club staff event never leaves the
     team's staff.
6. **Cost:** nobody is billed. The event's time is on no team's bill, so no team pays more, and the permit's cost stays
   the club's. Nothing new reaches the club's books. The permit window counts the time as Booked, with a "Club events"
   tag (F5).
7. **When the event changes:** the held time follows the event's day and place.
   - A new day or venue, a cancel or a delete lets go of every slot the event no longer fits. Those slots go back Open at
     once and read "Open · was held by Opening day" on the schedule.
   - The window says which in one line and lists the new day's slots unticked.
   - A new time keeps the slots. Nothing moves to a new slot by itself.
8. **No schedule yet for that day:** field time only where a schedule has a slot. With none at that venue that day, the
   section says "No schedule has Lions Park on Sat, Apr 24 yet. Once one does, give the event its time from that
   schedule's “Give it to” list." The schedule's Give it to offers the club's events on that day. Round 1's "marked held,
   next schedule leaves it out" is not built.
9. **"Add an event" from the calendar:** the toolbar button and the phone bar's ＋ open the window empty. Pressing a day
   adds nothing. After adding, you stay on the calendar with "Event added." and the event in its week.
10. **The clash read:** an event clashes only through the field time it holds: that diamond, that part and that time,
    against any other booking there. An event with no field time never clashes and makes nothing else clash.
11. **Cancel arrives in Part 2**, beside Delete.
    - "Cancel this event" asks first (Keep it · Cancel the event).
    - The event stays on the Events list and the calendar, struck through with "Cancelled", and its field time goes back
      Open.
    - The coaches' rows are struck through with "Cancelled", and the feed writes "Cancelled · …".
    - Nobody is emailed. "Put it back" undoes it, without the field time.
12. **A closure that meets an event:** Close a place lists the club's events in its "Not changed here" box ("Club events
    · change them in Events", each row opening in Events) (F4). The event's page and its calendar window say it in one
    amber line while the closure lasts. Nothing moves or cancels by itself.
13. **E11's pickers:** two tick rows between Shown to and About it, each a name with the shipped multi-pick beside it.
    - A row for each house league season running on the event's day ("2027 House League", its pick "Divisions All ▾"),
      absent when none runs.
    - "Rep teams", its pick "Teams All ▾".
    - Ticking a row sets it to All. On a phone each pick opens below itself, as it does today.
    - The footer adds one line, such as "Listed on the schedules of all 6 rep teams", under the field-time line, never
      joined to it.

The words drawn in the specimens are the ones after the `/marketing` pass (the drawing is their record). A change to a
held slot's hint, made in that pass, sits beside ruling 4's "the club frees it on the schedule first, as today". It now
reads "13U AAA has this time. Give it to the event on Spring 2027 to use it." The calendar window's door stays ruling 7's
"Open the event".
Not ruled by these asks: the Events list's cancelled row is drawn only in words ("Cancelled" in the trail, before a "Club
staff" chip); the shipped multi-pick has no greyed state yet, which ask 13's rows need.

Drawing: https://claude.ai/artifact/NJzUZc4saNLcvej5jVnug3, source `BOARD_READY_STAGE5_P2_DRAWINGS.html` (after `/design`
and one `/marketing` pass). Found while drawing, for the rulings to weigh (each is checked against the code; details on
the drawing's red flags):
- **F1:** every reader of a slot's holders knows rep teams and House league only, and the schedule's save writes an
  unknown holder back as none. So an ordinary save would delete an event's hold. Session 2 must teach every reader and
  prove it with a test.
- **F2:** "Ask the club" exists only in the money hand-back. Nothing lets a coach message the club about an event, so
  E12's door has nowhere to go.
- **F3:** house league coaches don't use the coaches portal. Their team page is signed in and coach-only. E12 says "in
  the coaches portal".
- **F4:** the shipped Close a place window keeps a "Not changed here" box. E7's events fit there, not among the games it
  changes.
- **F5:** the permit window's Use would read an event-held slot as Unused.
- **F8:** remaking a draft keeps locked slots. An event's slot must be kept the same way.
- **The trades plan's Stages 4–5** (ruled T1–T9, not drawn or started) move time only between two rep teams. Their T6
  already blocks "a field the club keeps for another group".
- **`/accounting` was not run on ask 6:** what an event's field time costs the club is the product's customer
  bookkeeping, which CLAUDE.md puts outside `/accounting`. No FieldLogicHQ charge changes.

**Part 2 Session 2 BUILT on dev 2026-11-28** (build prompt `BOARD_READY_STAGE5_P2_BUILD_PROMPT.md` Session 2) to the Session 1
drawing and rulings 1, 2, 4, 6–11 and ruling 12's amber line; owner walk **§589** (https://claude.ai/artifact/YXNZM9Ce9DroBYPihnXz4e,
`BOARD_READY_STAGE5_P2_S2_WALK.html`, 7 walks, 45 boxes, four owner calls). Migration **562** (`club_schedule_slot_events`, the third
slot holder; `club_events.cancelled_at`; `club_schedule_slots.let_go_by_event`; the triggers that keep one kind of holder, keep the
event's fit, and let time go on a new day, a new venue, a cancel, a delete or a slot taken off a sent schedule) applied to dev at the
owner's word ("give me the prompt to apply 562 and proceed with the close out"), re-applied after `/review`; production step in
`MANUAL_PROD_STEPS.json`: **apply 556, then 562, BEFORE the promote that carries this code** (every clash read selects 562's table).
What was built, and the calls made while building:
- **The holder:** an event's holder id is `event:{id}`, taken out at every edge House league is (`teamsOnly`): never billed, never sent,
  never a team's seat in Fair shares (`seatSlots`), kept through every remake as a locked slot is (`keptAsStored`). A schedule's save
  never writes the event table; a dropped slot's time is said in the regenerate's "goes" line, now "locked, moved by hand or held by a
  club event".
- **The clash pool:** an event's field time is a booking (rulings 6, 10): Booked on the permit with one "Club events" tag; the only way an
  event clashes. **/legal fix (2026-11-28):** an event is named in a clash, on the schedule and on house league's view only for someone
  who opens Events; everyone else reads "a club event" (recheck `docs/agents/legal/BOARD_READY_STAGE5_P2_S2_BUILD_RECHECK.md`).
- **The window:** a tick while editing is a change (take these / let these go) applied to what the event holds now, so a part given from
  the schedule is never released by an unrelated tick; a refused tick changes nothing (`/review`).
- **Give it to › Club events:** for a member who opens Events; whether the event fits is the database's one rule (`event_fit`, said as
  "That event isn't at this place on this day, or it was cancelled…").
- **Reviews:** `/legal` (one fix above, two owner calls), one `/marketing` pass (five word changes), `/simplify` (a date check that hid
  the section while adding, fixed; shared helpers), `/review` (5 lenses; fixed: a refusal that kept earlier ticks, Fair shares counting an
  event's slot as a seat, a lock order that could deadlock, a cancel racing a tick, "Changed since sent" on an event-only change, a
  hidden hold on a removed slot, a drop that could swap an event away, nameless "Booked ·" lines). Probes: `.probe/stage5-p2-field-time-steps.sql`
  (19/19, rolled back) and `.probe/stage5-p2-field-time-probe.mjs` (20/20). The rendered layout check could not run (its saved sign-ins
  had expired; the repair signs everyone out).
- **Owner calls (walk §589):** 1 the closed-place line quotes the club's families' line (/legal recommends saying only that it is
  closed); 2 an event's time on a DRAFT schedule counts as booked at once; 3 a schedule builder without Events can free an event's slot;
  4 Put it back's words. **RULED 2026-11-28, all four A** (asked at the start of Part 3 Session 1): 1A the line says only "Lions Park is
  closed that day." (built the same day: the closure's own line is never quoted); 2A, 3A and 4A as built.
- **Left as they stand (said in the walk):** a split field in the window is proved by tests only (no fixture); the closure line needs a
  closure, which emails families; the Overview's This week now counts club events for those who open Events; renaming an event leaves
  an earlier "was held by" line with the old name; layout entries not added (`scripts/layout-screens.mjs` is another session's, and the
  Events screens can't be swept while held).

**Part 2 Session 3 BUILT on dev 2026-11-28** (build prompt `BOARD_READY_STAGE5_P2_BUILD_PROMPT.md` Session 3) to the Session 1 drawing and
rulings 3, 4, 5, 11 (the coaches' row), 12 (E7) and 13; owner walk **§591** (https://claude.ai/artifact/G15y2yxeuxCeRnoazQ7xqC,
`BOARD_READY_STAGE5_P2_S3_WALK.html`, 7 walks, 33 boxes, three owner calls). Migration **565** (`club_event_listings`: where an event is
listed, never who may see it; scope rep, a null team = every rep team; scope season, a null division = every division; a check refuses another
club's team, season or division; written whole by `club_event_listing_set`) applied to dev at the owner's word ("Yes, apply to dev");
production step in `MANUAL_PROD_STEPS.json`: **556, then 562, then 565, BEFORE the promote that carries this code** (the coaches' Schedule,
both feeds, the house league coach page and the families' schedule read the table). What was built, and the calls made while building:
- **The window (ruling 13):** "Also on these schedules" between Shown to and About it: a row per house league season running on the event's
  first day (its dates hold the day; not completed or archived), and Rep teams (the club's teams with a season under way), each with the
  shipped multi-pick, given a greyed state for this (`MultiSelectDropdown` `disabled`). A season or team the event already names stays
  offered so it can be unticked. Adding, it rides with Add event and the foot's second line says where (`listingFootLine`); editing, each
  change saves at once. The event page's **Listed on** fact, a line per part. **Build call (said to the owner, call 3 in the walk):** "All" is
  read each time: every running rep team, so a team whose season starts later gets the row.
- **The row (rulings 4, 5, 11):** `readListedEvents` (lib/club-events-server.ts) is the one read: the club's plan through the free-time door
  first (a held or unbought Events lists nothing), the team's own live season bounds it (a rep team from the day its live program year was
  made, a house league season between its dates: /review, so last year's banquet never follows a team), and `eventReaches` (families: an
  Everyone event only; the one rule Part 5's link-only events join). Coaches portal: List, Week and Month and the phone, a grey calendar mark,
  "Walk banquet · From {club}", struck with Cancelled; the read-only sheet (`ClubEventSheet`) ends "Only the club can change this event.".
  A house league coach's team page lists it from today on. Both coaches' feeds ("13U AAA · Walk banquet", "Cancelled · …"). Families: the
  signed-in team schedule and the family calendar address, never answerable (`club_event` is no Coming switch's kind).
- **E7 (ruling 12):** Close a place's Not changed here gains "Club events · change them in Events" by the one closure-meets-event rule
  (`closureMeeting`), only for someone who opens Events; "Open in Events" opens a new tab (call 1 in the walk).
- **Reviews:** `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P2_S3_BUILD_RECHECK.md`): one must-fix applied (the Club staff hint
  said "calendar only"; now "On your calendar and the staff schedules of teams you list it on, not your public site"), policy text owed at
  Part 3, the help's Shown to line owed at Part 3, a soft spot (a Club staff event's About in the coach feed) as walk call 2. One
  `/marketing` pass (five word changes). `/simplify` (shared helpers, the plan read through the door, one read in parallel). `/review`
  (fixed: the season bound, the listing written before the field time, a retyped day no longer drops ticks, the desk Month's "+N club events",
  a past event reads as done for families, an empty PUT is refused, the 31-day cap). `/ux` at 390 (each pick under its row on a phone, so
  the Teams list opens on the screen). Probes: `.probe/stage5-p2-listing-steps.sql` (10/10, rolled back) and
  `.probe/stage5-p2-listing-probe.mjs` (17/17). Tests: `tests/unit/board-ready-stage5-p2-listing.test.ts`.
- **Left as they stand:** no family fixture on the walk's teams (tests hold the reach); help waits for Part 3; layout entries not added (the
  Events screens can't be swept while held).
- **Walk §591's three owner calls RULED 2026-11-28, all A, as built** (asked at the start of Part 3 Session 1): 1A Open in Events opens a new
  tab; 2A a Club staff event's About stays in the coach feed; 3A "Rep teams · All" is read live.
- **Walk §591 PASSED 2026-11-29, 33 of 33** (owner paste-back; no notes).

**Part 3 build prompt written 2026-11-28** (owner: "give me the prompt for part 3"): `BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, four
sessions (Session 1 draws what is open and gets it ruled; Session 2 the public event page and E11's public season row; Session 3
the free sign-up; Session 4 the policy text, the help, the Facts doc and the release that lifts the hold). **Said out loud in the
prompt:** the free sign-up is Part 3's (Part 1's "Not in this part" table and round 2 ruling 33, "after the free sign-up"); Part 2's
table had dropped the word. Ten open asks, among them the unreserved `/events` address, the share card and sitemap agreed with Club
website 3F, the retention clock for event forms (/legal MUST CHANGE), and what happens at the flip to events made while held, which
all default to Everyone. Nothing is drawn or built.

**Part 3 Session 1 drawn 2026-11-28, and ALL 11 ASKS RULED 2026-11-28, every one as recommended (A)** (owner: "all A, as
recommended") — 1A · 2A · 3A · 4A · 5A · 6A · 7A · 8A · 9A · 10A · 11A. The prompt's 10 asks and one found while drawing (11). The
rulings, as ruled:
1. **Scope and order:** the free sign-up is in Part 3 (Session 3). Events opens on production in Session 4, in the release that
   carries Part 3, once the policy version is published and production has 556, 562, 565 and Part 3's own changes. Nothing from
   Parts 1–3 reaches a customer before then.
2. **The address:** `/{club}/events/{name}-{year}` ("year-end-banquet-2027"), made the first time the event is Everyone (when it is
   added, for most) and never changed by a rename or a new day; a second of the same name that year gets "-2", and a deleted event's
   address is never given out again. "events" becomes a section of the club site (on the club's own web address too). A tournament
   can no longer take any section word as its name. The event's admin page shows Public page with Copy link.
3. **The page's frames:** one page in the club's frame with no tab lit until News exists. Full reads "This event is full.", past its
   closing day "Sign-ups closed on Sat, Jun 19.", cancelled keeps the page under "Cancelled. Riverdale Minor Ball cancelled this
   event." with no sign-up, and the day after its last day it reads only "This event has ended" with one door to the club home. A
   Club staff event, a deleted one, an unknown address, a plan without Events and the hold all show the club site's shipped
   page-not-found, identical, so an address tells no one a staff event exists. No birth years until camps.
4. **Share card, sitemap, search:** the shipped club card with the event's name as its title and "Sat, Jun 26, 2027 · Riverdale
   Minor Ball" under it; the preview line is the day and the place, never About. An Everyone event that is coming (full and closed
   included) is in the sitemap and indexed; cancelled, ended, page-not-found, the sign-up form and Your sign-up are not. Agreed with
   Club website 3F: its guard names this card. The event window's Name gains "This name is public. Don't use a child's name."
5. **The free sign-up:** each person: first name, last name (a child's first letter is enough), Adult or Child, and the club's
   questions For each person or Once per sign-up (Health allowed, with the shipped health line); a contact name and email, never
   passed to the club's email lists. No account, no date of birth; throttled and bot-checked. Spots count people and are checked on
   the press. "You're signed up" says where the link went; the email names no one and carries only the Your sign-up link. Your
   sign-up shows first names only: Coming per person, Change your answers (a person can come off while another stays), and Can't
   come anymore, which asks once and ends the whole sign-up at once. The link stops 30 days after the event. The club, for anyone
   who opens Events: a Sign-up card, Who's coming with figures, a table and an Export, each sign-up's window with Take off the list
   (it clears the people at once). Health answers open only for someone who also opens Registrations, as the published Data Terms
   promise. **Clarified with the owner the same day** (his question: "are we forcing them to offer a meal option?"): no. Only the
   names, Adult or Child and the contact are always asked; every other question (a meal, a T-shirt size, "Anything we should
   know?") is the club's own, optional, written in the shipped question editor, and the kind of event (Banquet, AGM, Other) adds
   none. The drawing's Meal is Riverdale's own question.
6. **How long a sign-up is kept:** the whole sign-up (the people, the contact and every answer) is removed 90 days after the event's
   last day, 30 days after a cancel, at once when the event is deleted or the sign-up is taken off the list; the club keeps the
   count. **⚖ Amended 2026-12-02** ("Part 4 follow-up: the event page", rulings 3 and 7): a sign-up taken off the list (either
   take-off) keeps its people and contact until this same clean-up date; only its answers go at once. A new clean-up, built and running before the first sign-up is taken. The family reads it above the Sign up button, the
   club on Who's coming once the event has passed. No waiver (document) on an event form in Part 3 (removing the sign-up would remove
   its record). §9's sentence goes in after the first run on production.
7. **The public season row (E11):** one row in its week among the games by its time ("Club event" over the name and the place, the
   time and day beside it), opening the event's page; in the tabs of the divisions the listing names; a week with only an event gets
   its heading; cancelled stays struck with the games' Cancelled pill; several days is one row on the first day reading the run; it
   stays in its week after, opening the ended page. Everyone only, through the one games read and the house league public rule; the
   phone stacks the same row.
8. **"Everyone" at the flip:** no default. Shown to opens with neither picked and Add event asks "Choose who it's shown to." Nothing
   to re-confirm (production holds no event). Session 4 counts production's Everyone events right before the flip and stops on any;
   the owner decides what happens to one. (`/legal`'s MUST-FIX was "not Everyone"; its first option, a Club staff default, was not
   taken because it fails quietly.)
9. **The flip itself:** as drawn on tab 10. Part 3's sentences (the event page, the sign-up, its clean-up, and Part 2's owed lines: a
   listed Club staff event reaches those teams' staff and their calendar addresses, an Everyone one their families) go in their own
   Privacy Policy and Data Terms version, dated after 2027-01-11, not Club website Stage 3's. The change is likely minor, but the
   notice email still goes. No Payments Terms change. The order: that version in force on its effective day, the clean-up proved,
   556, 562, 565 and Part 3's own changes on production, a count of zero, then the release that opens Events with the help.
10. **The plan question:** confirmed by `/strategy`: only the Facts doc's HELD note (and the two lines that repeat it) changes; no
    price, band or key. Events rides exactly League Plus, Club and Club Large, the three plans with a public club site. A club that
    leaves them reads page-not-found at an event's address, checked on each visit, free time counting as the plan.
11. **Cancelling an event people signed up for:** the cancel asks with the count ("86 people are signed up. Each sign-up gets one
    email that it's cancelled."); each contact gets one fixed email about their own sign-up, no names and no message from the club,
    with the Your sign-up link only, sent at the press, and the club sees "Sent to 84. 2 couldn't be sent." Put it back (within the
    30 days) restores the sign-ups and sends each the same kind of email that it's back on. **Round 1 ruling 9, restated by this
    ruling:** "Events sends no email by itself; the sign-up's confirmation and a cancel or put-back notice to the people signed up,
    sent when the club presses, belong to the family's own sign-up." This narrows Part 2 ruling 11 ("Nobody is emailed") to an
    event without sign-ups.

Drawing: https://claude.ai/artifact/YJRYEto6hLh68w2aY4Gaxy, source `BOARD_READY_STAGE5_P3_DRAWINGS.html` (after
`/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md`), `/strategy` (read-only), `/design` and one `/marketing` pass).
Facts found while drawing (counts and code, 2026-11-28): production has no club on League Plus or a Club band (2 Tournament, 2 Team) and no
`club_events` table (556 pending), so no held event exists there; no tournament on production or dev is named after a public section, but
nothing refuses one (F1); `events` is not on the public section list (F2); the forms know "For each child" and "Once per sign-up" for a child
or a business only, so the event sign-up is a new form kind (F3); an event has no birth years (F4); the shipped clean-up reads house league
seasons only (F5). `/legal` MUST-FIXes folded into the recommendations: the Name helper "This name is public. Don't use a child's name."; health
answers only for someone who also opens Registrations (the published Data Terms' promise); Your sign-up shows first names only; no default for
Shown to (recommended as a required choice rather than `/legal`'s first option, Club staff, because a staff default fails quietly); a new
clean-up for event sign-ups before the first is taken; Part 3's own policy version dated after 2027-01-11. Walk §589 and §591's seven owner
calls were ruled first (all A; §589 call 1 built in this chat).

**Part 3 Session 2 BUILT on dev 2026-11-29, committed `4b8d22c3c`** (build prompt `BOARD_READY_STAGE5_P3_BUILD_PROMPT.md` Session 2) to rulings 2, 3, 4, 7 and 8 and
the drawing's tabs 1–4 and 9; owner walk **§593** (https://claude.ai/artifact/517fRdHMe1WaecTCTgRs2d, `BOARD_READY_STAGE5_P3_S2_WALK.html`, 6
walks, 27 boxes, two owner calls; **closed by the owner 2026-11-29**, both calls ruled A as recommended). The owner's four calls before building (2026-11-29, all as recommended): apply 568 to dev; edit only this
work's lines in files other sessions hold; a cancelled event row looks as a cancelled game does (greyed with the Cancelled pill; ruling 7 said
"struck", and a cancelled game is not struck); no event row in a division whose schedule isn't published. What was built:
- **The address (ruling 2):** migration **568** (`club_event_addresses`): made by a trigger the first time an event is Everyone (insert, or
  Shown to changed), `{name}-{year}` with "-2" for a second, never changed; a deleted event's row stays as `gone-{hash}` so the address is
  never reissued and its words don't outlive it (/legal SHOULD, owner "yes, both, re-apply"); the words spell out ß/æ/œ and drop every
  accent (NFKD). Applied to dev, re-applied after `/legal` and `/review`. Production step in `MANUAL_PROD_STEPS.json`: **556, 562, 565, then
  568, before the promote**. "events" is a club-site section (`ORG_PUBLIC_SECTIONS`, the club's own host's list). Tournament create, clone and
  a changed address refuse every section word ("Your club's site already uses this public link. Choose a different one."); a tournament
  keeps saving an unchanged address (none holds a section word on dev or production, counted 2026-11-29).
- **The page (ruling 3):** `/{club}/events/{slug}` in the club's frame, no tab lit: the day over the time, the name, About, the place with
  Directions, "Questions? Email the club at …". Cancelled keeps the page under "Cancelled. {club} cancelled this event."; from the day after
  the last day only "This event has ended" with one door home. A Club staff, deleted or unknown address, a plan without Events and the hold
  are the club site's page-not-found, identical, as is `/{club}/events` itself (no list until News). Full and Closed come with Session 3's
  sign-up. One public door, `lib/club-event-public-server.ts`: the club's page rule (`publicClubRefusal(…, 'events')`, which carries the
  hold) and `eventReaches(…, 'public')` (a new audience, Everyone only; Part 5's link-only events join it).
- **Share and search (ruling 4):** the shipped club card with the event's name over "Sat, Jun 26, 2027 · {club}"; the preview line "{day} at
  {place}"; coming events in the sitemap and indexed, cancelled, ended and not-found pages not; the card is on Club website 3F's guard list.
- **The admin (rulings 2, 8, /legal):** the event page's Public page fact with Copy link (the club's own web address while handed out),
  "None. A Club staff event isn't on your public site." otherwise; Shown to opens with neither picked; Name's helper.
- **E11 (ruling 7):** the public season schedule lists an Everyone event listed on the division as one "Club event" row on its first day,
  among the games by time, opening its page; a week holding only an event gets its heading. **Said out loud:** the season page reads games
  through the house league's own public rule (`publicSeasonGames`), not the club home's games read, so the row joins beside it through the
  families' listing read with the public audience, never a copy.
- **Reviews:** `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P3_S2_BUILD_RECHECK.md`: every condition holds, one SHOULD applied); one
  `/marketing` pass (the tournament refusal reworded to the field's own words); `/simplify` (one public door, the shared public-link rule,
  fewer reads); `/review` (four lenses; fixed: an unchanged tournament address refused on every settings save, the sitemap failing whole on
  an events error, the event row's club checked as well as the address's, a preview club's card words, focus on a missing Shown to,
  `/{club}/events` outside the club's frame). The 390 render (`.probe/ux-390-stage5p3.mjs`): no sideways scroll, every new tap target 44.
  Probe `.probe/stage5-p3-address-steps.sql` (10/10, rolled back). Tests: `tests/unit/board-ready-stage5-p3-public.test.ts`; the listing
  test rewritten to "only the public reads named here".
- **Left as they stand:** the rendered layout check could not run (its saved sign-ins expired; the repair signs everyone out); an event over
  several days sits on its first day, so it can fold into "Show earlier weeks" while it is still on (walk call 1); a "-2" address tells a
  visitor an earlier event of that name existed (walk call 2).

**Part 3 Session 3's calls, RULED 2026-11-29, all as recommended** (owner: "agree with your recommendations, go ahead"), asked before
building because the code disagreed with the rulings or the prompt:
1. **The bot check:** nothing in the product has one (the house league sign-up is throttled only). Ruling 5's "bot-checked" is the
   shipped throttles (per address and per recipient) **plus a hidden trap field**; no outside service (Cloudflare's or another
   challenge would be a new provider seeing every visitor, so policy text and `/legal`).
2. **Put it back after the 30 days:** Put it back keeps working at any time (as shipped). After the 30 days the sign-ups are already
   removed, so its question says "The sign-ups were removed on {date}. Putting it back brings back the event only." and no email goes.
3. **Session 3 is two chats:** **3A** the database change, the club's Sign-up settings and questions, the public form, the
   confirmation and its email, Your sign-up, and the clean-up; **3B** Who's coming, Export, a sign-up's window, the cancel and put-back
   emails, and Open now. One commit each, one walk at the end.
4. **Files other sessions hold** (the admin event page, the event window, the email file): edit only this work's lines; commit them
   apart from the other sessions' lines.
5. **Migration 569 on dev** (`569_a_club_event_takes_free_signups.sql`): applied 2026-11-29; `.probe/stage5-p3-signup-steps.sql`
   20/20 (rolled back). Production order: **556, 562, 565, 568, then 569**, before the promote (`MANUAL_PROD_STEPS.json`).
6. Walk §593: until the owner says it is done or paused, no dev-server restart and no edit to the public event page.

**Said out loud (3A, for the walk):** an event's form takes **no file question** (a no-account form would store a family's file with
nothing to remove it by but rows, and ruling 5 says "questions only"); the database refuses one. A person comes off in Change your
answers but never comes back on there (that is a new sign-up, which counts against spots).

**Part 3 Session 3A BUILT on dev and closed 2026-11-29, committed `0988d0925`** (build prompt, "Session 3A close"). Built: migration
**569** (the sign-up's settings, sign-ups and people, the event form, the clean-up), the event window's Sign-up section, the event page's
Sign-up card, Edit questions, the public sign-up page, "You're signed up", the confirmation email, Your sign-up (Change your answers, Can't
come anymore) and the clean-up in the six-hourly job. **Not in it:** the event page's **Sign up** box (the sign-up page is reachable only
by its address until it goes in; walk §593 closed 2026-11-29, so it can go in with 3B). **Not run** (they need the dev-server restart the
walk forbade when the prompt was written): `/ux` at 390 and the rendered probe; they run with 3B's close. **No walk for 3A**: one walk at
the end of 3B.
- **569 re-applied on dev twice at the owner's word:** first so Change your answers also closes when the club unticks the sign-up
  ("RE-APPLIED" note, probe 21/21); then after `/review` ("Yes, fix and re-apply", probe **24/24**): a change keeps an archived question's
  answers (it erased them, health ones included), re-reads the sign-up under the event's lock, never takes the last person off, and
  ending a sign-up takes the event's lock first (no deadlock). Production order unchanged: **556, 562, 565, 568, then 569**.
- **`/legal`** (`docs/agents/legal/BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`): the five points fine; three MUST-FIXes found and fixed
  (health answers reached the no-sign-in page; the family's private link wasn't redacted from stored errors; the installed app kept an
  offline copy of the page), plus an honest line when the confirmation doesn't send.
- **`/marketing`** (one pass, the "(not drawn)" words), **`/simplify`** (four angles; skipped: the admin form routes' repeated gate, the
  editor's variant object, the shared question field's season props, one signed-link helper for the four link kinds), **`/review`** (four
  lenses). Also fixed: Change your answers never takes everyone off (drawing tab 6); a choice the club removed no longer blocks every
  save, and stays on the answer unless the family picks another; the per-address email limit is spent only by a sign-up about to be
  placed; the card says Closed after the closing time; the editor says "people" and "sign-up" on an event's form; an unticked sign-up
  never sends a refused Spots figure.
- **Open for the owner (nothing built; each a 3B question):**
  1. "People are signed up. Close the sign-up first." (drawn, tab 7) is shown when switching to Club staff, but closing the sign-up
     doesn't help: it is refused while anyone is signed up. Reword, or let a closed sign-up switch.
  2. An all-day event with no earlier closing day closes as its first day begins, while the box says "Sign up by {that day}". Name the
     day before, or keep sign-ups open through the first day.
  3. A lost link: nothing resends or resets it (`/legal`; recommend "Send the link again" on the sign-up's window).
  4. "Only add people you can sign up…" above the people was in the drawing review, not the ruled drawing (`/legal`; recommend as drawn).
  5. Your sign-up has no privacy-policy link (`/legal`; recommend adding it).
- **Carried to 3B:** health answers readable only by those who also open Registrations (**must hold before Events opens**; the questions
  page already says so); Take off the list (until then a club can't remove a bogus sign-up); the Delete question doesn't say sign-ups go
  with the event; the Events access sentence ("…and see who has signed up"). **Outside this work, to check:** on a club's own web address
  the installed app may keep an offline copy of a house league family's sign-up page.

**Part 3 Session 3B's five questions, RULED 2026-11-29, all A as recommended** (owner: "all A, as recommended"), asked before building:
1. **Club staff while people are signed up:** the rule stays (refused while anyone is coming); the words say so: "{n} people are signed
   up, so this event stays Everyone. Cancel the event, or take the sign-ups off the list first."
2. **When a sign-up closes:** an all-day event takes sign-ups through the end of its first day, so "Sign up by {day}" means what it says.
   **Widened and ruled with it:** an event with a start time still closes at its start, and its line names the time ("Sign up by
   6:00 p.m. Sat, Jun 26."). The database rule changes with it (569 re-applied on dev at this yes; production order unchanged).
3. **A lost link:** "Send the link again" on a sign-up's window (club side): the same confirmation email to the same address with the
   same link, sent only at the club's press.
4. **"Only add people you can sign up…":** left out, as drawn.
5. **Your sign-up gains the privacy policy link** in its small print. **Said out loud after the ruling:** the question said "as the house
   league family page has it", but that page has none; the line is the one the sign-up form (and the house league's form) already
   carries, the club's own privacy link when the club has set one (`/legal`'s ask: "the same line").

**Part 3 Session 3B BUILT on dev 2026-11-29** (build prompt, "Session 3B"), to rulings 5, 6 and 11, Session 3 call 2 and the five
questions above. **Migration:** none new; **569 re-applied on dev a third time** at question 2's yes (an all-day event takes sign-ups
through the end of its first day); `.probe/stage5-p3-signup-steps.sql` **25/25** (rolled back; its "past closing" step now uses the
club's day, since the server's date runs ahead after 7 p.m.). Production order unchanged: **556, 562, 565, 568, then 569**. Built:
- **The event page's Sign up box** (drawing tabs 2 and 3), through the one public door: open is the spots left (when set), "Sign up by …"
  ("Sign up by 6:00 p.m. Sat, Jun 26." when it closes at a timed event's start) and Sign up; full and closed are one sentence with the
  questions line inside the box. **Said out loud:** the prompt put "ruling 6's line above the button" on the box; the drawing has it
  only above the sign-up form's button (shipped in 3A), so it stays there.
- **Open now** (E5): an event whose box is open is a row, "Sign up by {day}", nearest closing day first inside the shipped cap, on the
  club home and the tournament host card (one loader); it leaves when the box is full, closed or cancelled. A failed read costs only
  those rows.
- **Who's coming** (tab 7): the figures band (rows on a phone), the table (the names line is first names, adults then children; up to
  three non-health answer columns, repeats counted), "Can't come anymore (n)" folded, the clean-up line once the event has passed or was
  cancelled (tab 8), Export (Excel, CSV, PDF, "Excel with contact details", and "Excel with contact details and health answers" only for
  someone who also opens Registrations, logged first and refused when the line can't be written). **Said out loud:** the drawing's
  first row reads "Priya Shah (adult)" and the others first names; first names throughout, full names in the window and the files.
- **A sign-up's window:** each person, the contact, the answers (a health answer only for Events AND Registrations; anyone else reads
  "A health answer. People who open Registrations can read it."), **Send the link again** (the same link, at most three an hour, only
  while the link opens) and **Take off the list** (asks first; no email).
- **Cancel and Put it back (ruling 11):** the cancel asks with the count, the press that changes the event emails each sign-up still
  coming one fixed notice (Your sign-up link only, no names), and the page says "Sent to 84. 2 couldn't be sent."; Put it back asks
  first when it emails, and after the clean-up says Session 3 call 2's words and emails no one. Two new family email kinds.
- **Carried from 3A:** Delete says the sign-ups go with it; the Events access sentence ends "…and see who has signed up"; the club's
  activity log names an event's health export ("Exported an event's sign-ups with health answers", the event's name).
- **Tests:** `tests/unit/board-ready-stage5-p3-signup-club.test.ts` (19); the Part 1 wall "Events sends no email and writes nothing to
  the Audit log" rewritten to name its three exceptions (the cancel route, Send the link again, the logged health export); the listing
  test names the one lib that reads Open now through the door.
- **Said out loud, for the close:** (1) Events admits a member limited to some rep team groups on the reasoning "an event holds no one's
  contact details" (`lib/club-events-place.ts`); Who's coming makes that untrue. Left as built (a house league registration's contacts
  already reach such a member) and put to `/legal` and the owner. (2) The Events help note "because an event holds no one's contact
  details" (`lib/help-content/org.tsx`) is now untrue: Session 4's `/docs`.
- **Report, not fixed (outside this work):** on a club's own web address the installed app DOES keep an offline copy of a house league
  family's sign-up page (`/league/{season}/status/{token}`): `public/sw.js` checks the private section one place too late there (no org
  segment on that address), and `/league` isn't on its never-cache list. Our own address is covered (the whole `league` section).
  Event sign-ups are covered on both (3A).

**Part 3 Session 3B CLOSED on dev 2026-11-30**, committed `f0f7dfab0` (build prompt, "Session 3B close"); walk **§599** (`BOARD_READY_STAGE5_P3_S3_WALK.html`, one walk for all of Session 3: 5 walks, 43 steps, one owner call). **Four calls RULED 2026-11-30, all as recommended** (asked during the close):
1. **An all-day event's "Can't come anymore"** stays through the end of its first day, as sign-ups do (it ended at midnight, so someone signing up that day was offered a button that wasn't there). This widens ruling 5's "until the event starts" for all-day events only; a timed event still ends at its start. **569 re-applied on dev a fourth time** (`club_event_family_until`; probe 24/24, rolled back).
2. **Club staff while people are signed up** now reads "{n} people are signed up, so this event stays Everyone. Take the sign-ups off the list first." (cancelling never unblocked the switch; 3B question 1's words are replaced).
3. **A member limited to some team groups** who opens Events sees who signed up, as built.
4. The dev server restart: yes.

**Fixed at the close:**
- `/marketing` (one pass): "No one is signed up."; spots are said to open only when there are some; the cancel email says there's nothing to do, the put-back one "You're still signed up."; no email offers a change that has closed; Delete says no email is sent; the "Sign up by" hint; a failed health export says nothing was exported. Three of its findings were bugs: the cancel, put-back and delete questions said nobody is emailed before the count had loaded; "Send the link again" on a cancelled event said "You're signed up"; the figure could read closing on a date not yet reached.
- `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P3_S3B_BUILD_RECHECK.md`): the health wall holds on every door. MUST-FIX, fixed: cancelling or putting back an event that has ended emails nobody.
- `/simplify` (four angles): one home for each rule (spots left, link works, send-again refusal, still emails), one email builder, one cancel call; fewer reads on the club home. A choice the club removed now stays on the club's list and files, marked "(no longer offered)" (it vanished). Left: the exports are built on each render; the PDF count's thousands separator keeps its own line.
- `/review` (four lenses): **the cancel and put-back notices go through the batch sender** (one request per sign-up would have met the email provider's per-second limit partway through a real list, with no way to reach the rest); "Sign up by" names the start time when the closing day is the first day of a timed event; no email offers "can't come" once it's gone; the removal line no longer sits beside newer sign-ups; the cancelled figure never names a day it didn't close on; the CSV's headings are formula-safe.
- `/ux` at 390 and the rendered probe (`.probe/ux-390-stage5p3-s3.mjs`, every check passing, no page errors): the event page's **Sign up** button wrote near-black words on the club's colour (now the club kit's button); "Edit questions" and Change your answers' Cancel are full taps; the window's answers are spaced pair from pair.

**Left as they stand:** the Export menu's rows are 33px tall on a phone (the shared menu, every export in the product); a cancel whose response is lost reads as failed, and a second press sends nothing; "three an hour" for Send the link again counts per server instance, and cancel/put-back has no limit of its own; the files hold the list as the page last read it; an event whose only sign-ups are "Can't come anymore" can still become Club staff, their names kept until the clean-up with no card showing them. **Not fixed, outside this work:** the offline copy of a house league family's sign-up page on a club's own web address (`/legal` recommends its own small change; owner's call).
**Owed to Session 4:** the help note that says an event holds no one's contact details, and the delete topic; the policy text naming the cancel, put-back and resent-link emails.
**Gate:** typecheck clean; the Events suites pass; the full test run and `verify:changed` fail only on other sessions' files (checked 2026-11-30: a committed seed script, `lib/club-photos.ts`, the team page's layout test, admin lettering ratchets, schema parity, index coverage, CSS selectors, dot joins, the stray `.probe-edit-g7.cjs`). The commit hook's printed-document check found no sample of the Who's coming PDF; added to
`scripts/pdf-documents.mjs` in the same commit (30 documents pass). On a clean checkout of the commit the type check passes and the full
test run has 13 failures, the same 13 its parent `6c52d54b3` has.

**Walk §599 PASSED 2026-11-30, 43 of 43** (no notes). Its one call **RULED A 2026-11-30**: after the club removes a
choice, the family's own page shows it too, marked "(no longer offered)". **Built and committed on dev 2026-11-30** (owner:
"build it now"): the family's page reads such an answer in the club's own words (one wording for both). Added at the
owner's word ("add that line"): under that question in Change your answers, "Pasta (no longer offered) stays unless you
pick another." ("change your picks" on a question that takes several), shown only while a save would keep it; the form
still lists only the choices offered. Checked on the walk's data at phone width, 95 Events tests, type check, lint.

**Part 3 Session 4 (opening Events) BUILT on dev 2026-11-30** (build prompt "Session 4"). The session found Events could not open
on production that day, and the owner re-ruled the opening. **Rulings, 2026-11-30, all as recommended:**
1. **One release, one version** (owner: "I am fine with doing 1 release for all of this work which should mean only 1 version of the document"). Part 3's
   policy sentences JOIN the club photos version (`2027-01-11`, provisional). This replaces ruling 9's "its own version, not Club website Stage 3's".
2. **The notice:** `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md`) found events alone minor and photos a new use, so Privacy
   §13's email still goes BEFORE the version takes effect. The 30 days was our own rule; the floor is now **7 days**, and the release dates the version
   **promote day + 7** (was + 35). 16 account holders on production, none paying (counted 2026-11-30). The owner asked whether 7 is needed with no paying
   customer: not by law, 1 day meets the words; 7 kept as recommended, one number to change.
3. **The sign-up retention sentence goes in**, checked before the date (the clean-up's audit rows on production; if none, the date moves later).
4. **Events opens by itself the day after the version's date**, the same day as photos, with no release that day (`EVENTS_POLICY_VERSION` in
   `lib/events-open.ts`, equal to `PHOTO_POLICY_VERSION` by test). `EVENTS_OPEN` stays false. Found by `/legal`: Events may NOT open before that version
   is in force, because the Data Terms in force say a club's sign-up answers are readable only with Registrations.

**Built:** Privacy P-E1–P-E6 and Data Terms D-E1–D-E3 in the `2027-01-11` files (sha moved; Terms unchanged); the notice email's sentence for the
combined texts ("The new versions also describe club events: an event can have its own public page and take sign-ups from people who have no account.
Photos and events stay off until after {date}"; a notice may not say "sign up"); the 7-day floor; the league admin's and registrar's invite sentences
name the club's events once open (every plan with house league carries Events); `/docs` (the Events article gains its public page, sign-up, Who's
coming, cancel and clean-up topics and Part 2's field time and listings; the untrue "holds no one's contact details" line is replaced; Roles explained,
the sidebar, the calendar, schedules and venue lines; all held until Events opens); the Facts doc's HELD note (`/strategy`: no drift); the layout sweep's
four Events screens (`admin-event-whos-coming`, `club-event`, `club-event-sign-up`, `club-event-your-sign-up`); the two checks before the opening day on
569's production-steps entry; the photos release order's + 7 (`CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md`).
**Left, said out loud:** the club fixture seeds no event, so the four layout screens measure page-not-found until it does (`scripts/seed-club-fixture.mjs`
needs one Everyone event with sign-ups on, its address row and one coming sign-up); the sweep's fixture copies the sign-up link's signing rule (a .mjs
cannot import the .ts); `house-league.tsx`'s Publish schedule help wants one held sentence about the public season row (another session holds the file);
the coaches' help may want the read-only "Club event" row. The offline-copy question is still open (walk §599's call was ruled A later that day).
**Gate:** the Events, policy-notice, legal, photos, help and invite suites pass (851/852; the one failure is the photos guard's Q6d, in files the photos
session is editing). Type check clean except two errors in `ClubPhotos.tsx` (the photos session, mid-edit). Spelling and focused lint clean.
**ZERO DAYS, re-ruled the same day (owner 2026-11-30: "I want zero days, I want publishing new terms to be released at the same time as the release
that those terms impact, as long as there is no legal reason to go otherwise").** Rulings 2 and 4 above are replaced: Privacy §13 is rewritten in this
version (a new version usually takes effect the day its change reaches the product; a new use is emailed "when we post it"); the release dates the
version its own promote day; the notice goes that day (floor 0); photos and Events open ON that day ("Clubs can use both from {date}"). No law sets a
period here (PIPEDA 4.2.4; Ontario's O. Reg. 17/05 amendment rule binds paying individuals only, none on production). Kept, said out loud: Terms §18's
30 days (fewer rights or a higher price) and Data Terms §6's 30 days (a new company). This release breaks the in-force §13 once ("before"), knowingly.
New `/legal` finding for later: Terms §18's "smaller changes take effect when posted" may not bind a paying individual in Ontario; fix before the
first one pays (`docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md`). The recount runs right before the promote; the clean-up check the day
after.
**Part 3 Session 4 CLOSED on dev 2026-11-30**, committed `7784c5402` with this record (build prompt "Session 4 close"). Walk **§600** (29 steps, three owner calls): https://claude.ai/artifact/5wNXy4i1VSyBYBzuzZpbPf.
- **Ruled in this chat:** a policy notice stays sendable for **7 days** after the versions' date to anyone not yet sent (owner: "Yes, 7 days (Recommended)").
  The restart and the test event were approved ("Yes, go ahead").
- **`/legal` re-check** (the S4 review's last section): the policy no longer says the club keeps a head count after a take-off or a delete (only the
  90/30-day clean-up keeps one); the sign-up emails are described as they are; "we ask for no date of birth"; the help's Events lines corrected.
  Both policy hashes moved with the notice's key.
- **`/marketing`:** the notice's events sentence ends "Clubs can use team photos and club events from {date}, and each club decides whether to use them"
  (walk call 1); the league admin's invite sentence; Privacy §13 "goes live in FieldLogicHQ … when we post the new version"; the help.
- **`/review`** (two finder lenses; `/simplify`'s points were folded into the fix pass, not run as its own pass): the notice look-back (`POLICY_NOTICE_LATE_DAYS`,
  words in the past tense once late, a past or unworded version never offered; the 0-day floor and "too late" removed); four tests that would have
  failed on the release day (nav and cancel lists now pin Events open; the photo guard asks an injected day and builds the policy paths from the version);
  one test that could not fail; Events reads the shared Toronto day; the sweep loads the real link signer, waits for marks only the real screen has,
  and `seed-club-fixture.mjs --club-events` adds the event (run on dev). **Release checklist** (569's entry, the photos release order): the version date
  must be today at the merge; send that day; `CLUB_PHOTOS_ENABLED` and its `amplify.yml` line the same day or the email's photo promise is false.
- **Checked:** the unit suite today and as if 2027-01-12; the six Events screens at phone and desktop widths and a phone-width probe. The sweep's
  tap findings on the small ticks and radios are the input inside a 44px row (measured); it also flags the Who's coming list boxed inside its card
  (walk call 3). Red outside this part, left to their sessions: the schedules seed script in `club-schedule-parts-guard`, a type error in
  `ShelfBanner.tsx`, and from 2027-01 three cases in `league-registration-state.test.ts`.
- **Left:** walk call 2 (the event page's "Anyone with the link can open it" line is untrue with the public site off); the guide's Events article is not
  filtered by plan (like other plan-only articles); the platform admin Policy notice page was not probed (its test sign-in did not complete two-step).

**Walk §600 PASSED 2026-11-30, 29 of 29** (no notes; the Policy notice page, walk D, passed by hand). Its three calls **RULED A 2026-11-30**:
1. The notice email’s events sentence keeps its new ending ("Clubs can use team photos and club events from {date}, and each club decides whether
   to use them."), as built.
2. The event page's "Public page" line (`publicPageHint`, `lib/club-events-words.ts`) starts "While your public site is on,". **Built on dev 2026-11-30** (owner: "yes to both").
3. On a phone, Who's coming's rows sit straight in the card, with no box of their own. **Built on dev 2026-11-30**: the card's three phone lists (figures, sign-ups,
   "Can't come anymore") run edge to edge in the card; a desk is unchanged. Layout check clean on `admin-event-whos-coming`, probe at 390 and 1280
   (`.probe/walk600-calls.mjs`), 156 Events tests. Not walked.

**Part 4 (paid events) build prompt written 2026-11-30** (owner: "yes, write the build prompt with the separate switch"):
`BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`, five sessions, Session 1 a drawing of what round 2 leaves open. **RULED
2026-11-30:** paid events have their own switch, separate from Events, so the free events release can go with paid events
off. The same day the owner said the release will not be soon, because other work on `dev` is partly complete.

**Part 4 Session 1 drawn 2026-11-30, ALL 13 ASKS RULED 2026-11-30 as recommended** (owner: "all as recommended"):
1A · 2A · 3A · 4A · 5A · 6A · 7A · 8A · 9A · 10A · 11A · 12A · 13A. Drawing: https://claude.ai/artifact/3Ktbf2ZJqgX3YTQ3RWdSSR,
source `BOARD_READY_STAGE5_P4_DRAWINGS.html` (after `/legal`, `/accounting`, `/design` and one `/marketing` pass; facts
F1–F11 on the page). Reviews: `docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`,
`docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`. The rulings, as ruled:
1. **Keeping a paid sign-up:** the people's names and every answer, health included, go on Part 3's days. The contact who
   paid (name, email), the counts and prices, the tax as it was that day, how and when paid, refunds, credit notes and the
   receipt stay with the club's payment records, apart from the sign-up, for as long as the organization exists (never
   less than six years), like ruling 45. A deletion request removes names and answers, not the payment record. Abandoned
   card-page details go within a day. Published in Part 4's policy version after the first run on production, in
   `/legal`'s drafted words (drawing tab 8).
2. **Who handles event money:** it follows Events, as house league's desk does: whoever opens Events sees who paid, marks
   received, refunds and cancels. A member limited to some team groups is treated as 3B ruled for names (an event belongs
   to no team group). The treasurer sees the money under Club events in the books and isn't given Events by default. Every
   money act records who and when, and giving someone Events names the money it lets them handle.
3. **Card payment and order:** both in Part 4: Session 2 recorded payments with held spots, Session 3 card and bank debit.
   A card club offers only paying at sign-up; a club that doesn't offers only Hold my spots. When families pay the
   processing fee, the check step has them pick card or bank debit, each with its own total. The switch opens both
   together in Session 5.
4. **The refund policy:** one club policy, stored apart from Stripe, with its own card in Settings that the owner changes,
   there with or without payouts; the Payouts card shows the same words. The event window shows it read-only with "Change
   in Settings" and says it is the whole club's; the words a family saw stay with its sign-up, and a later change is for
   later sign-ups. With none, the owner writes it in the window (ruling 23); anyone else reads "The club owner writes it,
   then this event's sign-ups can open." The event still saves. **Amended later on 2026-11-30:** the club's policy is
   now the default, with optional wording per source ("Refund wording per source", below).
5. **The price section:** as drawn: Free, One price, or Adult and Child (no other kinds in Part 4; $0.00 allowed); saves
   as the window already does. A price or tax change is for new sign-ups only. Free to paid with sign-ups is allowed (those
   signed up stay free); paid to free is refused while anyone with a price is coming. Spots and Sign up by as shipped, then
   price, tax, Hold spots for and How families pay (a club that records payments), and the refund policy. Paid sign-ups
   can't open without the policy and How families pay. "Free." leaves the tick's hint.
6. **Changing a sign-up with money:** held: both doors as shipped, and a person coming off lowers what's owed. Paid: Change
   your answers changes answers only; Ask to withdraw lets the family tick one person or everyone, with no box to write in.
   The club sees its fee cost before it refunds, decides, and its answer is emailed. Each part refund gets its own credit
   note, the receipt is reissued for what's left, and a family's processing-fee line comes back only if the club ticks it.
   A sign-up totalling $0.00 is treated as free.
7. **Held spots:** counted from the press; held until the end of the sign-up day plus the club's days, or the end of Sign
   up by if sooner, in the club's time. The spots free, and read as ended, the moment the hold ends; the one email goes
   within a few hours, with no Sign up again. Mark received works up to then; after it, Mark received puts the sign-up
   back only if spots remain. A card page holds the spots 30 minutes, with no reminder email. A late payment is refunded
   in full by itself and the payer is emailed (the new Payments Terms must allow it). A clearing bank debit holds the
   spots; a failed one releases them with its own email.
8. **Doors that delete:** Take off the list as today on a held sign-up; on a paid one it becomes "Refund and take off the
   list" (card and bank back the way they came, recorded payments onto Refund by hand, one email to the contact), with the
   refund and credit note written before the names go; the payment record stays. Delete this event is refused once anyone
   is held or has paid, even if refunded since ("Cancel it instead"). A mistaken Mark received is undone by a visible
   entry, never deleted. The clean-up as ruling 1; Can't come anymore as ruling 25. **⚖ Amended 2026-12-02** ("Part 4
   follow-up: the event page", ruling 2): the "Can't come anymore" fold is gone; the family's own Can't come anymore (ruling
   25) is unchanged and is a view of the list's pill.
9. **Cancel and move:** cancel shows who paid and how, and what the fees cost the club; refunds card and bank the way they
   came (a failed or pending refund moves to Refund by hand by itself); puts recorded payments on Refund by hand (each Mark
   refunded writes the books reversal and credit note); ends held ones; and always sends the email, in three wordings,
   whatever the day (a fixed line, not 26's tick). Put it back reopens sign-ups; refunded ones stay ended with no email. A
   new day, start time or place on an event with priced sign-ups waits for "Move it and tell them", and the notice goes to
   standing sign-ups. **The fixed refund line becomes "If {club} cancels or moves this event, it refunds what you paid."**
   (this amends ruling 23's fixed line). A free event's move stays silent, as shipped.
10. **Tax setting:** one fact, "Registered for GST/HST" with its number, given a card in Settings; Sponsorships' Invoice
    details keeps its switch for the same fact. Only a registered club sees Taxable or Exempt in the event window (default
    by kind, with the two hints). An unregistered club sees no tax choice, and its receipts carry no tax or number.
    Registration keeps the day it took effect. The rate follows the event's province, the club's own in Part 4; an event
    in another province waits until `/accounting` has read that rule.
11. **Payments Terms:** `/legal` writes one new version naming event tickets and camps, with the Privacy and Data Terms
    lines in the same notice round, in force before Session 5 opens paid events (30 days' email notice first if any club
    has agreed to today's version on production that day). A connected club meets the shipped "Read and agree"; its other
    payments stay on, but its card-priced events are refused until it has agreed. The version also covers the
    late-payment refund we make ourselves and the club-as-seller sentence. A club that only records payments agrees to
    nothing new.
12. **Our fee record (its own item, not Part 4):** built under Club Stage 12 before the first club connects payouts on
    production, for every kind of online payment (house league, tournament teams and sponsorships, open now). Paid events
    never open before it; Part 4 adds only an `event` kind. Until it exists, the owner holds the first real club's
    connection.
13. **Our fee on a late-payment refund:** return FieldLogicHQ's own fee on that refund, since the failure is our hold's.
    The club still carries Stripe's cost. It needs ruling 12's credit record and a Payments Terms sentence. (A pricing
    call: `/strategy` to log.)

**Part 4 Session 2 BUILT 2026-11-30** (build prompt `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md` "Session 2"; walk §603
https://claude.ai/artifact/DTiQidAzDyetwWfVY27XSw, 44 steps, four owner calls): the paid events switch (`lib/paid-events-open.ts`,
closed off the local dev server, no date clause; guard `tests/unit/paid-events-switch-guard.test.ts`); migration 578 (dev only; the
production step before the release that carries this code, the free events release included); Settings › Refund policy (owner) and
› GST/HST (owner, admins, treasurer; a treasurer gets Settings for that card alone); the event window's price, tax, Hold spots for,
How families pay and the policy read-only; the public price, "Sold out", Check your sign-up, Hold my spots and the held screen; the
"Spots held" and "Spots released" emails; Your sign-up held, paid and released; the release in the six-hourly job; Who's coming's
Paid and Held figures, Amount, Payment and How, the Released fold, Mark received and its undo; the Club events heading and its book
lines. Every customer card/bank piece is Session 3. **Build choices said to the owner:** the heading is made at a club's first
Mark received (never seeded); until Session 3 every club records payments; a cancel with held (unpaid) sign-ups is allowed and
those families get their own line ("Nothing is owed. If you have already paid…", /legal MUST-FIX 1); Cancel, Take off the list and
Delete are refused once money moved (ruling 8 and this prompt's guard, lifted in Session 4). **Applied from the reviews:** /legal's
two must-fixes (the held cancel line; an unpaid record forgets its contact at the clean-up, a delete and a take-off) and its
SHOULDs 3–7 (paid sign-ups wait for the club's mailing address; Send the link again resends the held copy; the reference box warns
against names; two drawn lines made exact — owner call 2); /accounting's SHOULDs (the event line explains itself on the ledger, the
tax line files under no word, the hold checks the tax too, the window's per-person hint is the drawn one, kept); the adversarial
review's six (the total and tax checked inside the lock, ES014; a save without the price section writes none; Mark received never
lands on a gone sign-up; an undone, re-released hold is told again; a real day only). **Owed to /release:** (a) mig 578 joins the
production steps and is applied BEFORE whatever release carries this code; (b) live payment code touched: the payouts GET reads
the club's policy when there is no account row (read-only fallback), and the refund policy now mirrors both ways between the
payouts row and `club_refund_policies` (triggers) — safe with the switch closed. **Owner calls:** §603's four, ruled
(below). **Open for
later sessions:** a moved date isn't blocked or told yet (Session 4; the fixed line promises a refund on a move); the policy
sentences (/legal's list, Session 5); our own fee record (ruling 12, Club Stage 12).

**⚖ Walk §603's four calls (owner, 2026-11-30, answered in chat after the walk).** The first two below are **not built**,
and when to build them is not ruled.
1. **The Club events books heading is made when a club first puts a price on an event** (not the walk's recommendation,
   which was the first Mark received, as built), so a treasurer can budget ticket money before any arrives. It still never
   shows while paid events are closed. Today `club_event_money_word` (migration 578) is called only by Mark received.
2. **A GST/HST registration change shows on the club owner's activity log.** To build: `gst_hst_registration_changed` is
   written by the Settings card but is not in `AUDIT_LOG_ACTIONS` (`lib/member-audit.ts`); Sponsorships' Invoice details
   switch changes the same fact and writes only `sponsorship_invoice_details_changed`, so the build has to cover that door.
3. **The two exact lines stay** (the hold hint, the policy card). As built.
4. **Paid sign-ups wait for the club's mailing address.** As built.

**Walk §603 PASSED 44 of 44 on 2026-11-30** (owner, confirming call 1 as "when a club first prices an event" the same day).
Calls 1 and 2 are written into Part 4 Session 3's prompt as part of that session (recommended 2026-11-30: Session 3 changes
the same heading when it adds the card fee's word; strike them there if the owner places them elsewhere).

**⚖ Refund wording per source (owner, 2026-11-30, raised on walk §603; drawn and ruled below, not built).** *"yes, per-source refund
wording with a club default"*. Ruled as recommended:
- The club keeps its club-wide refund policy, and may write different words for each of four sources: tournaments, house
  league, sponsorships and club events.
- A source left blank uses the club's policy. Each payer sees only the words that apply to what they are paying for.
- Per source only, not per individual tournament, season or event.

This amends Part 4 ruling 4 (and ruling 23's "the club's one refund policy"). Ruling 4's other points were not
discussed; the build's drawing has to say how each reads with four sources (the Settings card, the Payouts card, the
setup window, the event window's "covers every paid event"). `/legal` reviews it with the build.

**Order and scope (owner, 2026-11-30: *"yes, handle it that way with both fixes"*).** It is its own small piece, drawn
first and **built before Part 4 Session 3** (card and bank payment for events). It includes two fixes:
- (a) Keep the refund words with every online payment, so the facts prepared for a card dispute quote what the payer saw.
  Today only event sign-ups keep them, and the facts text quotes the club's *current* policy as "shown beside Pay".
- (b) The "Before you set up payouts" window says that its fee choice covers registrations and that sponsorships are set
  separately.

The two fee choices themselves are unchanged.

**Drawn 2026-11-30; all seven asks ruled as recommended the same day** (owner: *"i agree wtih your recommendations on the
design, go ahead and get the build prompt"*): https://claude.ai/artifact/Unshcw9wzmshfnRjcWpMgu (source
`BOARD_READY_REFUND_WORDING_DRAWINGS.html`). Build prompt: `BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md`.
1. **Settings card:** rows; each source reads "Uses your club policy" until the owner writes different words.
2. **Which sources appear:** only what the club's plan has and what is open. Club events appears when paid events open. A
   tournament plan keeps today's single policy.
3. **Payouts card:** read-only, naming the sources that have their own words, with a link up to the Refund policy card.
   It is edited in one place; the setup window still writes it before payments start.
4. **The Settings card on production:** with this piece, whether or not paid events are open.
5. **Pay pages:** the words open above the buttons, then "By paying, you accept {Club}'s refund policy above." No tick box.
6. **Disputes on payments made before this change:** the refund line is left out, and the screen says so.
7. **Receipt emails:** the words are added to tournament, house league and sponsor payment receipts.

Also built unless said otherwise, as the drawing's last tab listed them: only the owner writes any refund words and the
club policy stays required; the words are kept when the payment page opens and never updated; a sponsor's payment gets the
sponsorship words, even for a deal on a tournament; the two processing fee choices don't change and no new terms version
is needed; help and other lines saying one policy covers everything are reworded in the same release.

Legal review: `docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md`, re-checked 2026-11-30 for ruling 3 (no new terms
version, on its three conditions). The design check is applied in the drawing.

**Refund wording per source BUILT 2026-11-30; walk §607 PASSED 2026-12-01, 45 of 45; both owner calls ruled A** (every sponsor
card payment sends a receipt with the kept words, as its own item; the event check step stays "press Hold my spots again")
(build prompt above; walk §607 `BOARD_READY_REFUND_WORDING_WALK.html`, five walks, two owner calls). **Sponsor receipt (call 1)
built 2026-12-01:** a sponsor card payment already sent the "Paid in full" receipt with the kept words; the new part is that it
also goes to the address typed on Stripe's card page when the sponsor's link has none. A club with no mailing address or no
sponsorship contact still sends none, on `/legal`'s advice (`SPONSOR_RECEIPT_WITHOUT_CLUB_DETAILS.md`); warning that club where
sponsor cards are switched on is planned below, not built. Walk F (six steps, same page) was added to §607 the same day and is
owed. Migration **580**, on dev:
`club_refund_source_words`, `online_payments.refund_policy` (frozen by the guard), the house-league open's new optional
argument, `club_event_payments.refund_fixed_line`, and the paid sign-up resolving and comparing the events words inside its
lock (ES015); `tests/sql/refund-words-fixture.sql` 9/9 and the paid-event fixture 18/18 on dev. One rule,
`lib/refund-words.ts`, answers which words apply and whether the Settings card shows (so the Payouts card's read-only
rests on the same question). Tests: `tests/unit/refund-words.test.ts`; the paid-events switch guard changed deliberately
(the refund policy route is no longer behind the switch; the Club events row, words and use stay closed).
`/legal` on the built words: no must-fix, M1–M5 and the three re-check conditions met
(`REFUND_WORDING_BY_SOURCE_REVIEW.md`, "Built words").
**Build choices, said to the owner:** a source's words apply only while the Settings card can show that source (a club that
loses a source, or drops to a tournament plan, shows payers the club policy; saved words are kept); the event check step's
changed line reads "press Hold my spots again" (its button), not the drawn "press Pay again"; an open card page that kept
no words, or other words, is closed and a new one opened; the box placeholders other than the sponsorship one are not drawn.
**A sponsor card payment can leave no receipt email** (no club mailing address or sponsor contact, no business email, the
deal not paid in full, or the payment not recorded); none was invented in this build. **Walk call 1 ruled A, 2026-12-01:** see
"Sponsor receipt follow-ups" below for what was built and what is planned.
**Owed to /release:** (a) mig 580 is applied on production BEFORE the release that carries this code, after 578 (578 is
already owed); (b) the Settings Refund policy card now appears on production with it, paid events open or not; (c) recount
production online payments (counts only) for /legal M3; (d) the paid events switch stays closed.
**For Part 4 Session 3** (/legal): the acceptance sentence and a "changed" line naming the check step's button come with the
card buttons; event receipts and dispute facts quote the kept fixed line with the words.

**Sponsor receipt follow-ups (planned 2026-12-01 on the owner's "yes"; NOT built; no migration; PM brief: `BOARD_READY_PM_BRIEF.md`).**
Built already (commit `8fe88f583`): the "Paid in full" receipt also goes to the address typed on Stripe's card page when the
sponsor's link has none (kept on `online_payments.payer_email`). `/legal` (2026-12-01, `SPONSOR_RECEIPT_WITHOUT_CLUB_DETAILS.md`)
kept the rule that **no receipt goes without the club's mailing address and a sponsorship contact**: CASL s.6(6) lifts consent
only, and that address is what keeps the receipt safe if a regulator reads it as a CEM. Two small items follow, in this order:
1. **Tell the club where it switches sponsor cards on.** Today a club learns this only in the "Send the invoice" finish window
   (Part 3b finding 4), after a sponsor has been sent a link. Show it earlier, quietly: where the club turns sponsor card
   payments on, and on a deal's screen while it is invoiced and card-payable, say a sponsor will get no emailed receipt until
   the **Mailing address** and a **Contact for sponsors** are set, with the link to set them. It only reads
   (`clubCanEmailInvoice(mailingAddress, contactEmail)` is the one rule; `lib/sponsor-deal-view.ts` already carries
   `clubCanEmail`); it blocks nothing and touches no money. **Needs a drawing first** (house layout; start from the finish
   window's existing line so one fact is said one way). Asks for the drawing: where on the Payouts card and the deal screen;
   the words; gone once both are set; what an admin who cannot change the settings sees.
   - [ ] Drawing, owner rulings, `/design` check · [ ] build (no migration) · [ ] `/marketing` words pass · [ ] `/docs`
     (`lib/help-content/org.tsx` "If they don't go" already says the rule; add where the warning shows) · [ ] walk.
2. **A refund email goes to the same address.** `emailDealRefund` and `emailDealRefundCancelled`
   (`lib/sponsor-invoice-email.ts`, `refundEmailInputs`) send only to the deal's own address, so a sponsor with no email on their
   link would get the receipt but never the refund notice. Use the same fallback: the newest standing card payment's
   `payer_email`, for the refund of that payment only. **`/legal` reads it first:** the refund email prints the club's free-text
   reason (the Part 3b soft spot), so the address it now reaches must be the person who paid.
   - [ ] `/legal` read · [ ] build + a source-guard test beside the receipt's · [ ] one help sentence · [ ] add to walk F.
3. **Rides the next Privacy version, not a version of its own:** "or on the card page" after "the email typed on its sponsor
   form" (Privacy 2026-11-28, the sponsor sentence, not re-read for its section; same data kind, same purpose, no new use). Record it in the next draft's change list.
**Open question for the owner (with the drawing):** whether the warning should also show on the club's own sponsorship
settings page, or only where cards are switched on and on a deal.

**⚖ Part 4 Session 3 started 2026-12-01; three asks RULED as recommended the same day** (owner, in the build chat):
1. **Testing card before the new Payments Terms exist:** on the local dev server only, the terms check treats a connected club as
   having agreed to the version that names event tickets (the same seam the paid-events switch uses). Production and staging
   refuse a card-priced event until the club agrees; a guard test holds it.
2. **Bank debit emails:** the full family's copy goes at the press, saying the debit clears in up to 5 business days; when it
   clears, a one-line "Payment cleared: {event}"; a failed one sends its release email.
3. **While a family is on the card page:** Spots left counts them, and one quiet line under Who's coming's figures reads
   "{n} sign-up paying now". They join the list only once paid; the line goes if they leave.
   **⚖ CHANGED by the owner 2026-12-04 (he asked why it was a line and not a row; ruled in the build chat):** the line is gone. A
   family on the card or bank page is a **row in Coming** with a quiet **Paying** pill (names, People and Amount; Signed up and the
   club's answers a dash), no arrow and no window (nothing to mark, take off or send until it pays). Spots left still counts it;
   **Held, unpaid** does not; the files and the cancel's list of people to tell leave it out (it is not a sign-up yet, and is never
   emailed); a cancelled event lists none. The row turns Paid or Clearing when it pays, and is gone if the family leaves. On a
   phone it is a plain row ("2 people, paying now"). Unchanged: the family still makes no sign-up until it pays, and the Move
   window's "{n} sign-ups are paying now" sentence (Session 5 section A) stays. **Owner question left open:** /legal was not
   re-run; the row shows a not-yet-paid family's names on the club's own staff screen, which the club already reads the moment a
   payment lands. Say if a lawyer should look.
**Build choices said to the owner:** the late-payment refund returns our application fee through Stripe (ruling 13); our own
credit record of it waits for ruling 12's fee record, which paid events can't open without. "Receipt for event tickets" stays
Session 4; until then the paid email is the family's copy, and it is the only email at landing (no second receipt). The card
page's spots stay counted a few minutes past Stripe's 30-minute page, so a payment made in time isn't refunded for a slow webhook.

**Part 4 Session 3 BUILT on dev 2026-12-01, committed `07f0fdd41`** (build prompt "Session 3"; walk §608 https://claude.ai/artifact/Tz8nPUiifrpGB6cFWaUuxv, `BOARD_READY_STAGE5_P4_S3_WALK.html`, 36 boxes, two owner calls). Migration **581**, on dev at the
owner's yes: card and bank debit on `club_event_payments` (rail, fee payer, the fee and the GST/HST inside a family-paid fee, the landing's
lines, a `clearing` state, `ended_by 'unpaid'`), the `online_payments` **event** flow (check, shape, guard, one page per record), the
`club_event_refunds` table (our late-payment refund), the Club events heading's **Payment processing** item, and one event arm each in the
shared `online_payments_guard`, `online_payment_cost_out`, `online_payment_lock_for_cost` and `online_payment_reverse`.
`tests/sql/club-event-card-fixture.sql` 15/15 on dev (with the paid fixture 18/18 and the refund-words fixture 9/9).
**What a family meets at a club whose payouts are connected:** Check your sign-up ends with one button per way to pay, each with its own
total (the fee line when the family pays it), the refund words open above with "By paying, you accept…"; the spots are held 36 minutes and
Stripe's page closes at 32 (32/36 after the /legal re-check: Stripe's 30-minute floor with a margin); Stripe gets the event and the counts,
ids in its metadata and the contact's email for its own page, never an attendee's name. Back from Stripe: "You're signed up" (card), or
"…Your payment is clearing" (bank debit); leaving the page closes it and makes no sign-up. The family's copy goes once it is true (card: once
paid; bank: at the press, then "Payment cleared"); a failed debit sends its one email; a payment that arrives after its spots were gone (or
that the database could not record) is refunded in full by us, our application fee returned (ruling 13), the payer and the owners told only
once Stripe accepted it. A connected club that hasn't agreed to terms naming event tickets — every club, until Session 5 writes that version —
is refused, never offered Hold my spots; on the local dev server it passes (ruling 1 of this session).
**The club:** the event window says "By card or bank debit when they sign up" and who pays the fee, with no Hold spots for or How families
pay; Who's coming reads Card / Bank debit, a Clearing pill, a Paying row for a family on the card page (it first shipped as a "{n} sign-up paying now" line; replaced by the row, owner 2026-12-04), and no Mark received or Undo on an online payment.
**Books (/accounting Q1–Q6):** Event tickets net of tax; the passed-on fee net of its tax only when it carries tax; one GST/HST collected
line; Payment processing = the whole fee when the club pays it or the fee was booked as income; a lost dispute or a reversed debit reverses
by visible expense lines and a win books them back; a late refund books Stripe's kept fee as the club's one Payment processing line.
**§603 calls built:** the Club events heading is made at a club's first priced save; a GST/HST change is on the owner's activity log from
Settings and from Sponsorships' Invoice details.
**Shared payment code live today, made safe (owed to /release as (b)):** every flow-dependent step names the event branch first — the
landing, a debit's clearing and return, the receipt email (never claims an event payment), refunds, disputes and their reminders, the
page's end, the payout lines, the platform admin's dispute list; `createCheckout` takes an optional expiry and `refundToCard` an optional
"return our fee" (only the late-payment refund sets it; the guard test holds both). House league, tournament teams and sponsorships read
exactly as before (861 tests across the payments, events and notification suites).
**Applied from the reviews:** /legal after-build MUST 1–4 (the late screen says "refunded" only once Stripe accepted; the return line
replaces, never appends, "we couldn't email your copy"; a debit that settled early is "Paid … by bank debit"; a late refund that fails
later has its own claim and tells the payer to expect it from the club); the adversarial review's 1, 2, 5–10 (an unrecordable payment is
refunded; lateness is judged by when the family PAID, and the release waits for Stripe's page to close; a refund event matched by our own
id; a refund Stripe already made is adopted; the return page answers only for its own event; one failed-debit email; families still on
the card page get no cancel or put-back notice, and no "Send the link again").
**Left, said out loud (Session 4 unless noted):** a refund the club makes in its own Stripe dashboard on an event payment is logged, not
booked; a bank debit reversed after it cleared reverses the books but tells nobody yet; a lost-dispute webhook racing the Stripe-fee
booking can deadlock once and retry (the shared dispute function locks the payment before the record; a fix re-creates mig 534's function);
no sweep yet retries a late refund still pending a day on, or the family's copy that didn't send; a clearing debit has no cap (house
league's overdue sweep covers teams and children only); the cancelled-event variant of the late email; a reversed payment's sign-up state.
**Owner calls (walk §608):** what a failed bank debit keeps (names and answers on the 90-day clean-up, as built, or within a day); the club's
phone on the family's copy.
**Owed to /release:** (a) mig 581 joins the production steps after 578 and 580 and is applied BEFORE whatever release carries this code, the
free events release included; (b) the four shared money functions and the two Stripe helpers above change on production with it, safe for
every other flow; (c) the paid events switch stays closed; (d) Session 5 publishes the policy lines /legal listed (Privacy §5, §6, §9 after a
clean production run of the hold release, §11; Payments Terms §2/§9, §4, §6 incl. the late refund and our returned fee).
**Walk §608 PASSED 2026-12-02, 36 of 36** (owner paste-back; walks A–F, bank debit included; calls 1 and 2 both A, as ruled below).

**Part 4 Session 4 opened 2026-12-01; three owner rulings** (owner: "build now, split into 4A and 4B, calls as recommended"):
1. **Build now**, before walk §608 is walked; the rework risk is accepted (pre-customer).
2. **Session 4 is split in two.** **4A:** Session 3's leftovers, the refund engine (back the way it came, Refund by hand, Mark
   refunded with its books reversal and credit note), Refund and take off the list, and Cancel with Put it back. **4B:** Move it
   and tell them, Ask to withdraw, the Receipt for event tickets with Email me my link, and the clean-up for paid sign-ups. Each
   half has its own walk.
3. **Walk §608's calls, as recommended:** call 1 A, a failed bank debit's names and answers stay until the event's 90-day
   clean-up (as built); call 2 A, no club phone on the family's copy for now.

**Part 4 Session 4A drawn 2026-12-01, ALL 13 ASKS RULED 2026-12-01 as recommended** (owner: "all as recommended"). Drawing:
https://claude.ai/artifact/WaP46iNY1CMRSPVQMW1S81, source `BOARD_READY_STAGE5_P4_S4A_DRAWINGS.html` (after `/legal`, `/accounting`,
`/design`, one `/marketing` pass and `/legal`'s re-check of it). Reviews with every drafted word and the books table:
`docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md` (incl. "Re-check: /marketing's words pass") and
`docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md`. The rulings, as ruled:
1. **A refund Stripe hasn't finished** reads "Refund on its way" and moves to Refund by hand only when Stripe says it failed
   (amends ruling 9's "a failed or pending refund moves to Refund by hand by itself": a pending card refund still pays out).
2. **The credit note** is carried whole in the refund email and stored as its own record; 4B's receipt page re-shows it.
3. **A full refund the club makes in its own Stripe dashboard** ends the sign-up and frees its spots; it is booked with its
   credit note, the family is emailed and the club told. A part refund is booked and flagged, finished in 4B.
4. **A bank debit still clearing when the club cancels** is refunded as the club's refund once it clears (our fee kept).
5. **Refund and take off the list** returns the family's processing-fee line in full, no tick.
6. **The names go** on Refund and take off once Stripe has accepted the refund (pending or done); the credit note follows at
   success, naming the payer kept on the payment record (amends ruling 8's "written before the names go"). **⚖ Amended
   2026-12-02** ("Part 4 follow-up: the event page", ruling 3): at that moment the sign-up comes off and its answers go; its
   names stay, under Refunded, until the clean-up date. The rest stands.
7. **Mark refunded** sends the family no email.
8. **Put it back:** held sign-ups the cancel ended stay ended, with no email.
9. **Payment taken back** (a bank debit after it cleared, a lost card dispute): the sign-up and its spots stay, no timer; the
   club decides with Take off the list (no refund) or Mark received.
10. **Refund by hand** is a card on the event's page, shown only when it has rows.
11. **A Payment taken back sign-up the club takes off** sends the family one email (/legal's words).
12. **Stripe refuses the refund at the press** on Refund and take off: the sign-up comes off, its names go, the payment goes
    on Refund by hand, and the family is told the club will return the money another way. **⚖ Amended 2026-12-02** (ruling 3
    of the follow-up below): its names stay, under Refunded, until the clean-up date; the rest stands.
13. **The Cancel and refund button** is red (danger), as Refund and take off the list.

**Part 4 follow-up: the event page, ruled 2026-12-02** (owner: "go with all your recommendations"; two more the same day, both
as recommended). Drawing https://claude.ai/artifact/2rFiiLQBXrYyFD6xHUubxF (source `EVENT_PAGE_LAYOUT_AND_REFUNDED_DRAWINGS.html`);
the written ruling is `memory/design_decisions.md` 2026-12-02 "A CLUB EVENT'S PAGE"; build prompt `EVENT_PAGE_LAYOUT_BUILD_PROMPT.md`.
1. **Layout:** a desk is a grid, Who's coming the wide left column, About and Sign-up merged into ONE narrow card on the right
   (a pencil on each half; Cancel and Delete at its foot). A phone: the event as two rows that open, the figures as rows, then the
   list. Not tabs (a record page one level down has no tab row).
2. **Off the list = views, not folds:** one pick-one pill over the list with counts, and a search box that looks through every
   sign-up whatever the view, with a Status column while it searches. Each view keeps its own columns; the figures never move.
3. **Refund and take off the list keeps the family's name** until the clean-up date every sign-up has (90 days after the event,
   30 after a cancel); its window says what happened, the amount, the day and who pressed it.
4. **A cancelled event is one list** of everyone who signed up, through the same pill, opening on Still to refund. Views: Still to
   refund · Refunded · Nothing paid · Said they can't come · Everyone. Never "Can't come anymore" or "Said so on" for a family the
   club cancelled on.
5. **A cancelled event's figures:** Signed up · Refunded · Still to refund · Names removed.
6. **No Refund by hand card on a cancelled event;** the Still to refund view is that to-do. A live event keeps the card.
7. **The plain Take off the list gets the same treatment** (no money): named until the clean-up date, in a Taken off view; its
   answers deleted at once.
8. **The word stays "Released"** for a hold that ran out unpaid.
Amends Part 3 ruling 6, Part 4 ruling 8 ("Can't come anymore as ruling 25"), 4A-6 and 4A-12 (each marked in place).

**Session 1 BUILT on dev 2026-12-02** (the record). Migration **586** (applied to dev 2026-12-02; production steps entry
pending): both take-offs keep the people and contact and delete the answers; the plain take-off records who pressed it
(`taken_off_by_name`). Who's coming lists them, each sign-up placed once by the server (`lib/club-event-signup-views.ts`);
the folds are replaced by the view pill and search; a cancelled event reads "Who signed up" with the cancel's figures (one
source, the server's); the Refund by hand card is gone on a cancelled event. Calls made in the build (said in the hand-off):
a wholly free cancelled event offers Said they can't come and Everyone only (no money words); a sign-up the cancel ended
that stayed ended after Put it back reads under Released as "Ended by the cancel"; Your sign-up carries no names for a
sign-up taken off. Guard `tests/unit/event-signup-taken-off-readers.test.ts`: every reader of a sign-up's contact excludes
taken_off by name (the one leak found: a late cancel notice, closed).

**Session 2 BUILT on dev 2026-12-02** (the layout, ruling 1; no schema, no policy). At a desk the event page is a grid: Who's
coming the wide left column (Refund by hand above it on a live event while it has rows), About and Sign-up ONE 330 px card on the
right, a pencil on each half (both open the event's window, as before), Cancel and Delete at its foot; the card drops the written
address and keeps Copy link. Below the grid's width the event is two rows ("About the {kind}" with its day and place; "Sign-up" with
"Taking sign-ups, n spots left" or "Closed by the cancel") that open a read window of each half with its pencil; Cancel and Delete end
the About window. An event with no list (Club staff, no sign-ups ever) is the card alone at every width. Calls the owner accepted with
the UX summary ("go", 2026-12-02): the grid starts at a 1,180 px window, narrower widths get the rows (walk §614's one call asks it
again at his own screen); the Sign-up half's questions are one Questions row ("For each person" / "Once per sign-up" stay on the
questions page); on a phone Cancel and Delete end the About window. Media query, never a container query (a container would trap the
page's fixed windows). Guard `tests/unit/event-page-layout.test.ts`. Walk §614.

**Part 4 Session 4A BUILT on dev 2026-12-01, committed `c638da81d`** (build prompt "Session 4"; rulings above). Migration **584**
(`584_money_goes_back_on_a_club_event.sql`), applied to dev at the owner's yes ("Go ahead"); production step pending in
`MANUAL_PROD_STEPS.json` (prod had 0 event payment records and 0 duplicate references when checked).
**What it does:** `club_event_refunds` takes the club's refunds (`cancel`, `take_off`, `stripe_dashboard`; statuses `waiting`,
`pending`, `succeeded`, `by_hand`, `void`); `club_event_credit_notes` (`{ref}-C{n}`, the club's number, carried whole in the refund
email); a sign-up state `ended`; `received_again_at` on the record. Functions: `club_event_paid_cancel`, `club_event_put_back`,
`club_event_refund_take_off`, `club_event_refund_answer` (Stripe's answer), `club_event_refund_marked`, `club_event_refund_from_stripe`,
the books helpers (`_lines`, `_done`, `_undone`: visible expense lines; a failure after success voids them). Re-created with 4A arms:
the money guard, `club_event_signup_end`, `club_event_payment_received` / `_undo`, `club_event_online_land` / `_returned`, and the SHARED
`online_payment_reverse` (event arm: no second reversal of a refunded charge) and `online_payment_dispute_apply` (the event record
locked before its payment — Session 3's deadlock).
**Code:** `lib/club-event-refund-server.ts` (cancel, put back, refund and take off, Mark refunded, Stripe's answers, the dashboard
refund, taken-back notices, the daily sweep — our fee never returned), `lib/club-event-refund-words.ts` (every word), `lib/club-event-refund.ts`
(pure rules); the screens (Who's coming, the sign-up window's doors, the red cancel window and its result, Refund by hand with Mark
refunded, the family's Your sign-up). Session 3's leftovers: a clearing debit asked of Stripe past 7 days (pages and the daily job), the
family's copy retried 15 days, the late refund's cancelled wording and screen, our returned fee written only at success, the lost-dispute
notice reworded, the club's own Stripe refund booked, a taken-back debit's family email and club notice. Session 3 gaps closed in passing:
the card-club check reads the plan through the door; the Payment processing word is on the budget-item reference list; the team move
lists the event refund tables; three stale guard patterns.
**Proof:** `tests/sql/club-event-refund-fixture.sql` 10/10 on dev (with card 15/15, paid 18/18, refund words 9/9); unit suites green
(the full suite's remaining failures are other sessions'); type check clean but for another session's photo files.
**Reviews:** /legal and /accounting before (their files' pre-build sections) and after (each file's "After-build re-check"); /marketing's
pass and /legal's re-check of it; /design on the drawing; /simplify; /review (high tier: no double refund found; fixed /accounting's
three book defects). Applied from the after-build checks: an unanswered cancel refund is told by Stripe's answer, never "nothing you
need to do"; a Stripe-dashboard refund that starts pending is told; the after-cancel line promises no retry; the unbooked notice gives
its reason; a by-hand refund never reads "back to the card"; put back voids a refund Stripe was never asked; a failed dashboard refund
is void; cancel after a part dashboard refund sends only what is left; a refunded or taken-back family is never re-sent its copy.
**Left, said out loud:** the clearing-slow words on Your sign-up and the "Clearing since" pill (/legal S4); a dispute won after the family
paid again by hand (no notice yet); owner notices aren't de-duplicated beyond their own claims; a Refund by hand row opens Mark refunded
directly (the drawing opens the sign-up's window, which a taken-off sign-up no longer has); Put it back keeps the shipped question
(the drawing's who-gets-which-email table isn't in the window); the credit note for a by-hand refund reaches the family only on 4B's
receipt page (rulings 4A-2 and 4A-7) — /legal MUST 13: paid events don't open before 4B shows every note.
**Owed to /release:** (a) mig 584 joins the production steps after 581 and goes BEFORE whatever release carries 4A's code; (b) it
re-creates shared payment code live today (`online_payment_reverse`, `online_payment_dispute_apply`) and the landing's refund and
reversal handling changed for the event flow only — house league, tournament teams and sponsorships read as before (their suites pass);
(c) the paid events switch stays closed.

**Part 4 Session 4B opened 2026-12-01** (owner: "yes, draw now; build straight after the ruling"): walk §610 is not a gate for 4B's
code; the code starts as soon as the 4B drawing's asks are ruled. **Drawn 2026-12-01, all eight asks RULED 2026-12-02 (below):** https://claude.ai/artifact/FtW4FovinYoJmA2sMeBek2,
source `BOARD_READY_STAGE5_P4_S4B_DRAWINGS.html` (Move this event, Ask to withdraw and the club's answer, the receipt with its credit
notes, Email me my link, the clean-up table; eight asks), after `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`,
M1–M9 applied), `/accounting` (`docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`, its figures and MUSTs applied; its
ask became ask 8), `/design` and one `/marketing` pass. Not on the drawing, for the build: 4A's refund engine can't yet do a part
refund (accounting MUST 3: fee share price-weighted, tax split stored once); 4A's refund doors must stop a second refund after a part
refund made in Stripe (accounting MUST 5, 4A SHOULD 6); every door that can change an event's day, start time or venue refuses it while
priced sign-ups stand (legal M5). Ideas for later, not 4B: a recorded-payment part-refund door (accounting owner question 2).

**Part 4 Session 4B RULED 2026-12-02** (owner: "all as recommended"; every ask A). The rulings, as ruled (the drawing's option A
words):
1. **Moving a paid event:** a door, Move this event, beside Cancel this event on the event page (and as a line in the window). Its
   own window takes the new day, time and place, says who is told, and saves only on Move it and tell them. Once anyone is paid or
   held, those three fields in the event window read as plain values.
2. **Ask to withdraw after a move:** the club still presses, in the same window, but with no Say no, and the family's share of the
   processing fee is included and can't be unticked. The request is open from the move until the event's new day. The page and the
   email say the club refunds. **⚖ Amended 2026-12-14** ("A move is the club's choice", below Part 4's rulings): no Say no only
   when the club ticked the move's full-refund choice, or the payment read the old "or moves" line.
3. **How much a request refunds:** yes or no for the people asked: a yes refunds their ticket prices (plus the fee share if ticked).
   A club that wants to give part back says no and arranges it itself.
4. **Receipt and credit notes:** one document: the current receipt, net of refunds, with its version, and every credit note
   printed in full under it. A reissue never alters a stored note, a cancelled note isn't printed, and the club can resend every
   version and note.
5. **Mark refunded on a taxable sign-up:** sends one email: what the club recorded (/legal 4A's drafted words) and the credit note.
   No email on a sign-up with no tax, as ruled. **This amends 4A ruling 7 for that one case.**
6. **Email me my link:** built for every sign-up, free ones included, on the dead-link page and as "Already signed up?" under the
   sign-up box, and kept behind the paid events switch so it opens in Session 5 with the Privacy version that covers it.
7. **A part refund made in the club's own Stripe dashboard:** the credit note is written at once from the amount Stripe refunded,
   carried in the part-refund email, and the receipt is reissued with the refund as its own dated row. Nobody comes off.
   Afterwards every refund door on that sign-up shows what was already refunded in Stripe and never refunds more than what is left.
8. **A request that names everyone still on the sign-up:** the take-off rule applies: the processing fee comes back in full, no
   tick. The tick stays for a request that leaves someone on the list. **This settles ruling 6's tick for that one case.**

**Part 4 Session 4B, Session 1 BUILT on dev 2026-12-02 and closed** (build prompt `BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md`, Session 1; the owner
went ahead without waiting for walk §614). The event page layout is done, so 4B ran. **What shipped:** a family's **Ask to withdraw** on Your
sign-up (some people or everyone, no box to write in; counts only on the club's side); the club's **Answer the request** window (what a yes
refunds, the fee share as a tick, Say no; a refund asked of Stripe at the press); **part refunds** with the tickets and the fee stored once
when a refund opens; a **credit note for every taxable refund**; **receipt versions** (version 1 from the frozen payment record, 2 and later
stored whole), with both doors (the club's, the family's); Mark refunded's email; a part refund made in the club's own Stripe dashboard.
Migrations **589** and **590** are on dev only (production steps in `MANUAL_PROD_STEPS.json`, order 586, 589, 590; 589's backfill touches
no row on production). Owner calls taken in the build: a person a yes takes off is listed under People as "Withdrawn {day}, refunded
$15.00", the People count drops, and search finds the name with the Status "Withdrawn".
**Reviews at the close.** `/legal` re-check (`docs/agents/legal/BOARD_READY_STAGE5_P4_S4B_SESSION1_BUILD_RECHECK.md`): no must-fix; its two
SHOULDs fixed. `/accounting` re-check (appended to `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`): no must-fix; its
SHOULD A (the answer press carries the amount shown and refuses a mismatch), SHOULD D (the "no goodwill part refund on a recorded payment"
sentence) and the "Already refunded" row in the answer window are **not built**; **owner question 3 is open** (a "Take {name} off, no
refund" button after a Stripe-dashboard refund). `/marketing`: eleven wording changes applied. `/simplify` applied. `/review` (a high-risk
funnel, four lenses) found and fixed: the Who's coming "Paid" tile ignored part refunds; the family's receipt link had a weaker rate limit
than its sibling links (now its own, per link); "Undo Mark received" stayed open after a part refund; a withdraw notice never cleared when
its request was cleaned up; **two defects in migration 589, amended in place before it reached production:** Mark received can no longer be
undone once a withdrawal or a Stripe-dashboard refund has begun (ES045), and a yes for part of a sign-up is refused (ES050) when its payment
was taken back, or the sign-up came off the list, since the family asked (the no still closes the request). One new sentence came with it
(`WITHDRAW_WORDS.club.say.paymentGone`), not yet through `/marketing`. Checks: dev SQL fixtures withdraw 14/14 (two new checks), refund 10/10,
taken-off-kept 6/6, paid 18/18, card 15/15; focused unit tests 394/394; `tsc` on the whole project and `eslint` on the touched files clean;
the full unit run's only failures are other sessions' (admin-record-delete-guard, club-schedule-parts-guard, the key-prefix test).
**Left open from the review, not fixed (owner calls or later):** a lost card dispute after a withdrawal reverses the books by the full
original amount (`online_payment_reverse` does not subtract part refunds; part refunds from the dashboard already had this gap in 584);
a cancelled event's "owed" figure leaves out a by-hand withdrawal not yet marked; the family's refund email is claimed before it is sent, so
a failure between the two means no email and no retry; a person withdrawn under an earlier request shows no refund line; a quick second tap on
Ask shows an error the page does not render; a request left open on a swept sign-up can still be answered for everyone; an everyone-yes can
run while a withdrawal refund is still on its way; the family card's "Still paid after this refund" can read $0.00 after a later whole
refund; 589's backfill is not safe to run twice.
**Owed, not done:** `/ux` at 390; the probe (Stripe test mode: ask, yes by card, no, Mark refunded on a recorded part, a dashboard part
refund, the receipt PDF, versions); the walk Artifact (extend `scripts/seed-event-refund-walk.mjs` with a priced sign-up that has an open
request) and its QA ledger section; a browser look at any screen; the real Stripe test refund. **For `/release`:** 586, then 589, then 590
to production in that order (a row COUNT only to confirm 589's backfill is a no-op); the live payment code 589 re-creates; the paid-events
switch stays closed; Session 5's Privacy §5 sentences (four more email triggers: the club's answer, Mark refunded, a dashboard refund, the
receipt resend) and migration 586's Privacy and Data Terms "deleted at once" version. **Next:** this session's walk, then Session 2 (Move this event).

**Part 4 Session 4B, Session 2 opened 2026-12-03** (owner: "go, all three as recommended, one combined walk at the close"). No
round-2 drawing (every layout fit obvious). Calls ruled: (1) a Venue library rename or close, or a Public site Close a place, that
would change where a paid event is held is refused with one sentence naming the event(s) and pointing to Move this event; (2) /legal
S7 built: an after-move request unanswered 7 days puts one reminder in Needs attention (owners and Events openers; the contact's name
only; no family email); (3) Session 1's /ux at 390, probe and walk fold into Session 2's close as ONE combined walk.
**BUILT and CLOSED on dev 2026-12-03** (build prompt "Session 2 CLOSED"; Session 1's owed items folded in, one combined walk). Migration **592** on dev (591 was another project's); amended twice at the close at the owner's yes. **What a club and a family can do:** Move this event (beside Cancel; in the About window on a phone) in one window, every family told in the wording that fits it; the event window locks the day, start time and venue while anyone is paid or held (the end time stays free); a request after a move is the moved kind (the club refunds, no Say no, the fee share fixed); a 7-day desk reminder for an unanswered moved request; the Venue library refuses a rename that would move a paid event; Email me my link (behind the paid-events switch; the same answer for every address); a link that has stopped is a page with no form naming who to ask.
**Reviews.** `/legal` re-check (`docs/agents/legal/BOARD_READY_STAGE5_P4_S4B_SESSION2_BUILD_RECHECK.md`): no must-fix; its six SHOULDs applied (the "after you moved" sentence, the told count, the taken-back email, the fee-from-your-Stripe-balance line, the ended link as a page, a cancelled event at the venue) and the Privacy §5 sentence for Session 5 stays owed. `/accounting` re-check (appended to the 4B review): one must-fix, a sign-up still HELD at a move printed the old day on its receipt and credit notes once paid; fixed in 592 (`paid_at` with its trigger and backfill; a held payment takes the new day at the move) and its fixture check. `/marketing`: two strings. `/simplify`: shared reads in parallel, one redundant query dropped. `/review` (five lenses, no Critical or High): fixed the Sign up by error hidden under a move earlier than it, a start time already gone today, a lost 7-day reminder (the claim is given back), a failed read after the move reading "didn't move", the window locking on the told count instead of the paid-or-held count, the Move button dropping an unsaved edit, "Moved from" after several moves, a cancelled-with-money-owed event blocking the venue carry, an undone Mark received keeping the move, and a moved request whose payment was taken back that could never close (592 re-creates `club_event_withdraw_answer`). The answer press now carries the amount the window showed (Session 1's /accounting SHOULD A). **Checked:** SQL fixtures on dev (move 14, withdraw 14, refund 10, taken-off-kept 6, paid 18, card 15); unit suites; typecheck; a probe 29/29 on the running server (a real Stripe test refund, a webhook-delivered dashboard part refund, Mark refunded on a recorded part, the move, the moved kind, Email me my link, the receipt PDFs); a phone render at 390 and a desk render (no sideways scroll, no tap target under 44 after one fix). Walk §618 (https://claude.ai/artifact/G5QjXShJPPwYpMf76ATcob): 46 boxes, nine walks, no calls.
**Session 5, section A: the five small gaps, BUILT and CLOSED on dev 2026-12-04** (owner 2026-12-03, as recommended; `BOARD_READY_STAGE5_P4_S5_BUILD_PROMPT.md` § A). Migration **594** on dev (production takes it in order after 592; `MANUAL_PROD_STEPS.json`). **Committed `aae2cdd23` (2026-12-04).** **Walk §621 published 2026-12-04** ([27 boxes](https://claude.ai/artifact/B6EVx7pofU79J1LQ3oecBQ), walks A to D, no calls; repository HTML `BOARD_READY_STAGE5_P4_S5A_WALK.html`); the owner's result is owed. **What a family and a club can do now:** (1) a family whose sign-up page was open when the club moved the event is shown the new day and place and asked again; nothing is held or charged at a day it never read (the page carries a stamp of the day it showed; the server and then the database, inside the event's lock, compare it); (2) a hold by hand never outlasts the event's new close, and its family's move email says when it now ends; a card or bank hold keeps its own 36 minutes; (3) a family already on Stripe's page at a Move is marked moved like one who had paid: if it pays, its withdrawal is the moved kind (no Say no, the processing fee share comes back) and its copy email says what changed ("Before you paid, {Club} moved…") and how to withdraw; the Move window says how many are paying now and counts their fee; (4) the club's yes carries the amount it read and the database checks it under its locks (ES053), the six-argument answer function dropped; (5) a cancelled event that still has paid or held sign-ups locks its window with a notice saying how it lifts, and has no Move door (the page's route now reads that count for a cancelled event too). **Owner rulings 2026-12-03:** `/legal` gap 3 = both pieces (mark moved + the copy-email line), the shortened-hold line, and two wording fixes ("new details", the cancelled notice's last sentence). **Reviews:** `/legal` `docs/agents/legal/BOARD_READY_STAGE5_P4_S5_SECTION_A_REVIEW.md` (no must-fix; the move email plus the check step was not enough for a family on Stripe's page); `/accounting` `docs/agents/accounting/BOARD_READY_STAGE5_P4_S5_SECTION_A_REVIEW.md` (no must-fix; its SHOULDs 1 to 3 applied: the clamp for by-hand holds only, the Move window counting the families paying, one quote under the locks; 4 and 5 not applied: the route already refuses a passed start, and no page can lack the stamp before paid events open). `/simplify`: one shared day-and-clock helper, one shared sign-up "When" line, one row read instead of two. `/review` (five lenses, no Critical): fixed the cancelled-event notice that could never show (the route returned no count for a cancelled event), a card-hold test that could not fail (now mutation-checked), a Move and a payment stamped with the clock under the lock (a landing a few milliseconds before a Move could miss its family's notice), an expired hold left alone. **Checked:** all seven club-event SQL fixtures on dev (gaps 5/5, with a mutation check); 179 focused unit tests; typecheck; lint; spelling; dictionary. **Left open, by decision:** the receipt prints a later-edited time or venue on a record nobody was standing on, and a finished event's Move door says "This event has started"; the nine "left open from the review" items can wait until after the switch opens, except **fix #1, a lost dispute reversing the books by the full amount, which goes in the same release window as the switch**. **Still owed to sections B to E:** the Privacy §5 sentences (M7) and migration 586's "deleted at once" version, the Payments Terms naming events, the policy notice, the switch (each the owner's yes). The help article "Move this event" does not yet mention a family on Stripe's page, a shortened hold or the cancelled lock (`/docs`).
**Session 5, A2 and sections B to D, done on dev 2026-12-04** (owner: "yes proceed as recommended", the opening's recommendations). **Left open from the review, answered** (each still true in the code on 2026-12-04; section A changed none): #1 a lost dispute after a part refund reversing the books by the full amount, #6 a yes for everyone on a swept sign-up, #7 a yes for everyone while a withdrawal refund is on its way: **FIXED in A2, migration 597** (dev; `online_payment_reverse`'s event arm takes back only what the books still hold; ES049 and ES050 now stand before the everyone branch; fixture `club-event-a2-review-fixture.sql` 6/6, cases 1, 4 and 6 fail on 594's bodies; the other seven club-event fixtures and refund-words pass; 178 related unit tests plus 5 new). #2 a cancelled event's owed figure, #3 a refund email claimed before the send (mostly fixed already: a failed send releases its claim and the daily sweep retries), #4 a person withdrawn under an earlier request, #5 a quick second tap on Ask, #8 "Still paid $0.00" after a later whole refund: **wait until after the switch** (display or email only, no money wrong). #9 589's backfill: no fix; `/release` applies 589 once. **B, the policy round** (`/legal` `docs/agents/legal/BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md`, two passes against the code): migration 586's MUST is already met by the frozen 2026-12-02 version; none of the paid sentences was in any frozen file; Data Terms §12 "never in a notification" and Privacy §5 "none once the event has passed" are broken by paid events and amended. **Owner rulings 2026-12-04:** the paid sentences get their **own version dated the switch's day** (2026-12-02 ships unchanged with the next release); the **Paying row keeps its names** and the Privacy Policy says so (replacing Session 3 card review MUST 6's "not Who's coming"); **no notice email**. Drafts 0.2: `docs/agents/legal/drafts/PRIVACY_POLICY_PAID_EVENTS_ADDENDUM.md`, `DATA_TERMS_PAID_EVENTS_ADDENDUM.md`, `TERMS_PAID_EVENTS_ADDENDUM.md`, `PAYMENTS_TERMS_EVENTS_ADDENDUM.md` (**camps dropped from ruling 11's words**: the product offers no camp to create, and a camp, once built, is a club event, so "event ticket" covers it). Production counts 2026-12-04: 0 Payments Terms agreements, 0 connected clubs, 0 priced events, 0 event payments, 0 policy notices ever sent (the 2026-12-01 notice was never sent). The gate is confirmed: card-priced events are refused until `EVENT_TICKETS_TERMS_VERSION` is set (null today), open on the local dev server only, closed on staging and production. **Found, wider than the ask:** production's six-hourly clean-up (`club_form_files_sweep`) has reported "retention failed" on 48 of 48 runs since 2026-11-23 (the retention function is identical on dev and production), so the Privacy Policy's retention promises in force are not being kept on production, and the unpaid-page promise can't be published until one clean run (route to `/debug`). **C:** help (`/docs`) in the held `club-events-paid` section (see that section's change log in the close); the Facts doc reconciled, no drift (no price, band, key or gate; Events stays on League Plus and both Club bands); `/accounting` `docs/agents/accounting/BOARD_READY_STAGE5_P4_S5_SWITCH_ROUND_REVIEW.md`: 597 no must-fix; **GATE: ruling 12's per-fee record is not built**, and paid events don't open before it unless the owner rules otherwise. **D:** the exact list for `/release`, `BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` (migrations 584 to 597 in order with their counts, 584 and 594 added to the prompt's list, 596's missing production-steps entry flagged; the live payment code each re-creates; two releases, the next one dark with the 2026-12-02 version, the switch release with the paid versions; the staging note: one constant, so staging opens with the switch). **E, the switch, is not done** and waits on the clean-up fix, the per-fee record (or the owner's ruling), the owner call on an unpaid page's email (Session 3 SHOULD 5) and the owner's yes.

**Cleanup, review and commit 2026-12-01** (`BOARD_READY_REFUND_WORDING_CLEANUP_PROMPT.md`).
- `/simplify`: the tournament and house-league pay facts no longer read the source words. Only the pay pages and pay
  buttons do, so a failed read can't take a receipt or a pay-link email with it (the hand-off's open question). The
  changed-words answer and the rule for a source's own words are each written once.
- `/review` (four readers, no Critical or High). **Fixed:** the setup window could hold the old policy just after a
  Settings save and write it back; the Settings card's "Saved" and "Couldn't save" after restored words or a superseded
  save; the Payouts card named sources while there was no club policy, and its re-read could put back an old fee choice;
  "changed its refund policy" was said to a family coming from a free check step; a saved house-league sign-up answered
  with an error if the words couldn't be read; a sponsor's unreadable open card page was taken for none; "See Refund
  policy" could land under the top bars; two release checks and two test gaps.
- `/legal` re-checked the fixes: no must-fix (review file, "Re-check: the cleanup-session fixes").
- **Left, known:** a sponsor form left open across the release says the policy changed until it is reloaded (no money
  moves; cheque works); the database trims fewer kinds of blank than the app (no screen can save such words); a source
  that disappears while Settings is open shows its refusal under the club policy box; tabbing out of an empty source box
  drops keyboard focus. Not walked in a browser; no layout check.

**Part 5 (team sign-ups) Session 1 DRAWN 2026-12-09, and ALL 17 ASKS RULED 2026-12-09, every one as recommended (A)** (owner: "all A, as recommended"; 50A · 51A · 52A · 53A · 54A · 55A · 56A · 57A · 58A · 59A · 60A · 61A · 62A · 63A · 64A · 65A · 66A; build prompt
`BOARD_READY_STAGE5_P5_BUILD_PROMPT.md` Session 1; nothing built, no migration number taken). Drawing:
https://claude.ai/artifact/JEknQWqHhk9vbYNRLUDfHS, source `BOARD_READY_STAGE5_P5_DRAWINGS.html` (after a code census,
`/design` + `/ux` on the head coach's phone list, `/marketing`, `/legal` `docs/agents/legal/BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md`,
`/accounting` `docs/agents/accounting/BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md`, whose MUSTs and SHOULDs are applied on the drawing and bind the build). The rulings, as ruled:
50 free team lists, Who signs up, the row's answer and link-only ship with Events; anything priced waits for paid events ·
51 one team picker: the rep teams an event is listed on ("Also on these schedules") are the teams it is offered to ·
52 Each team works with any Shown to; an invitation to another club's team needs Everyone or link-only · 53 the field stays
"Shown to" with a third choice "Only people with the link" (ruling 43 said "Who it's for", which is the birth years) ·
54 any head coach sends; staff build; We've sent it stays with the team's money people; a level-limited member offers only
to its levels' teams · 55 the bill is Part 4's event payment record shown on the Club tab and in Coming due, not an
Allocation · 56 Part 4's tools for a team (tab 5) · 57 team lists are rows in Who's coming plus a Teams view · 58 the sponsor
stop list becomes "offers and invitations" · 59 offers and invitations honour the product-wide email stop · 60 withdraw only
before the team signs up · 61 a link-only address carries a random code of 8+ characters · 62 any editor can switch it back
to Everyone · 63 own team lists on the event's 90-day clock, other clubs' names 60 days · 64 an invitation's record kept
3 years, Invite again once per team · 65 the visiting tick names parents ("The people on this list, and a parent of each child on it, know I am giving their names to {club} for this event."; this AMENDS ruling 44's sentence) · 66 build order:
2 free own-team lists, 3 the priced bill, 4 link-only, 5 invited teams and the stop list, 6 help and release.
**Code facts this drawing found (true 2026-12-09):** Events is open on production by its policy date and paid events is
not, so no price can be saved there; sign-ups are refused on any event not shown to Everyone; Events ignores Team
Structure's level limits; the team's club-event row reads nothing about sign-ups; a club bill to a team (an Allocation)
carries no tax, no event and no receipt; We've sent it is open to any staff who can move the team's money; sponsor offer
emails skip the product-wide "no more email from FieldLogicHQ" stop; an event's public address is its name, with nothing
random in it; every event sign-up is removed 90 days after the event (30 after a cancel). **Session 2 BUILT 2026-12-09, committed `0cc5c682b`**
(the club's own teams, free events only; mig 625 on dev, `MANUAL_PROD_STEPS.json` before the code; walk §654,
https://claude.ai/artifact/GAaizVzbvvKr6nLwDWfCVJ): Who signs up, offering through "Also on these schedules", the head
coach's notice, the row's answer, Our list, Who's coming's Teams view and Remove a name, the 90-day clean-up, and ruling 59's
sponsor-offer stop. Its walk carries three owner calls (level-limited reading, pick-one questions on a team list, the
sponsor window's words). **Next:** Session 3, the priced team (`BOARD_READY_STAGE5_P5_BUILD_PROMPT.md` Session 3, written
from what shipped). **Running beside
Stage 3:** ruling 36's "coaching staff" source is the team's staff list; if Stage 3's People becomes that source, it is
the owner's to rule there, not built by reference here.

**Part 5 Session 3 part 2 (show the team's bill) DRAWN 2026-12-10, and ALL 9 ASKS RULED 2026-12-11, every one as
recommended (A)** (owner: "all 9 asks as recommended"; 67A · 68A · 69A · 70A · 71A · 72A · 73A · 74A · 75A). Drawing:
https://claude.ai/artifact/7cfg4nmtDC6MvZtfNvoEDC, source `BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html` (the three money
surfaces the build prompt stopped on: the team's bill in Coming due, the club's Confirm received for it, the head coach's
send question; plus Teams pay by). The rulings, as ruled:
67 Allocations › Coming due's second column is renamed **What** for every row; an event bill reads "Year-end banquet
tickets", a club bill keeps "Diamond fees, summer, 2 of 2" · 68 a team's event-bill row in Coming due opens a **bill window**
for it (Billed, Collected, Outstanding and one line; what it is for and the tax inside; Confirm or Record received; See the
bill; Open the event); the Teams view's row action on Who's coming opens the same Confirm received · 69 Confirm received
records **the whole bill only**, as a family's Mark received ("Part payments can't be recorded"); a team that pays part is
sorted out by the club outside the product until the rest comes · 70 the club may confirm a bill the team **hasn't filed**
under a budget word: the team's one line is written and shows Not filed until a money person files it, as a club bill does
today · 71 until parts 3 and 4 the send question says "Once it's sent, the list and its bill stay as they are. Ask {club}
about any change." and the policy card's fixed line is "If {club} cancels this event, it refunds what you paid." (no "or
moves"); parts 3 and 4 bring back the Dec 9 words as they make them true · 72 a blank **Teams pay by** means the Sign up by
day, or the event's own day when there is no Sign up by; the database's blank changes to match (part 2's migration) ·
73 a bill already sent **keeps its due day**; a new Teams pay by is for lists sent after, and the field's hint says so
("A bill already sent keeps the day it was sent with."); moving a sent bill's day is a reissue, part 3's version 2 ·
74 **every** Coming due phone row takes the event row's shape: what and when in the caption, the amount on the right, the
sender on the opened bill (the shipped four-dot caption breaks the Nov 26 list rule) · 75 **no new notices** in part 2:
Coming due's Sent band tells the club and the Club tab tells the team; notices for team bills come with the team-emails part.

**Part 5 Session 3 part 2 SPLIT in two (2026-12-11), and part 2a BUILT 2026-12-11** (in the commit that carries this
paragraph; mig 629 applied to dev 2026-12-11, proved by a rolled-back SQL run). Why split: a coach's Club tab figures
(Budget vs. Actual, cash on hand, the register, the season's settlement) are rebuilt from the club's allocation splits by
`getSeasonClubBills` and checked to the cent by `check:register`, so an event bill on the Club tab is a reader change across
every team figure, not a row; it is part **2b**. Part 2a built: **mig 629** (Teams pay by never after Sign up by; the bill's
due day `coalesce(teams_pay_by, signup_closes_on, starts_on)`; the send refuses ES015 policy changed and ES016 event moved;
the bill names the head coach in `team_billed_by_name`, never a contact; the team's We've-sent-it columns, written in 2b;
Confirm received writes the club's two lines named "{event}, {team}" and ONE expense line, Event tickets, in the team's own
book, kept on the mark and voided by Undo) · the event window's **Teams pay by** (priced events teams sign up for) ·
**Coming due** shows owed team bills in the club bills' bands, column **What** (67), every phone row with the amount on the
right (74) · the club's **bill window** and **Confirm/Record received** and **Undo** (68–70; `/api/admin/accounting/event-bills`,
Events or the money loop, limited to a member's team groups) · **Who's coming**'s Teams view and team window carry the bill
and its Confirm · the **Bill for event tickets** PDF (Billed to the team, Contact the head coach, Pay by, How to pay), which
becomes the Receipt once confirmed · the refund list names the team · the **head coach's send question** shows the lines, the
total, the tax inside it, the due day and how to pay, the refund policy and the cancels-only fixed line (71), and carries
what it showed; a price, policy or day that moved is refused and the question redraws with one amber line · the list's foot
reads "26 people, $740.00." and a billed list is no longer offered for change (ES067 until part 3). No notices (75). Left for
**2b**: the coach's Club tab row and bill room, filing under a budget word, We've sent it, and every team figure counting
event bills (prompt: `BOARD_READY_STAGE5_P5_BUILD_PROMPT.md` "Session 3 part 2b").

**Part 5 Session 3 part 2b BUILT 2026-12-11** (in the commit that carries this paragraph; **mig 633** applied to dev
2026-12-11 on the owner's go, proved by two rolled-back SQL runs). Owner calls of 2026-12-11, all as recommended: We've sent
it is the team's **money people only** (ruling 54, over the prompt's "head coach or money people") · a mistaken We've sent it
is **taken back** until the club confirms, as a club bill's is · the head coach's send question says the team's money people
see the bill. Built: **mig 633** gives a team's bill its season (`team_program_year_id`, stamped at the insert by a trigger,
the team's live season, rather than by re-creating `club_event_team_list_set`) and its payment's season
(`team_carried_by_program_year_id`, mig 318's carrier rule and lock, set by sent or received, cleared by take back or undo;
a season that starts running stamps the bills that waited) · the team's budget word (`team_budget_*`, in
`BUDGET_ITEM_REFERENCES`) and **File it** (money people; `club_event_team_bill_file` refuses another season's bill and
re-files a received bill's standing team line, so Confirm received copies the word onto the team's line, ask 70) · How is
**optional** on We've sent it (629's CHECK loosened on that one point, owner S3W3 2026-10-05) · Refund and take off the list
and the paid cancel's function **refuse a team's bill** (ES068; before, a paid team bill reached the team-list state rule and
rolled back as a bare error) · **the reader**: an event bill is one bill of one installment with an `eventBill` marker in
`getSeasonClubBills` and the earlier-season owed read, so Budget vs. Actual, cash on hand, settlement and the register count it
once, from the bill, never its ledger line; money-summary, upcoming payables, the club hub's and the fiscal year's **Coming
due** cards count it too · the **Club tab row** ("Year-end banquet | Bill for event tickets | Not filed | $740.00 | Due Jun
11") and **bill room** (the lines, where it stands, We've sent it / Take it back, See the bill or receipt; no Change our list)
· the club ledger links a team bill's lines to its payment · the club's received refusals say "bill", not "sign-up" · the
Teams view's fourth column reads Action to a screen reader · the Expenses screen's "this paid a club bill" question sends a
team bill to its own door (`/review`: it offered the bill, then failed) · every coach read of a team bill follows the paid
events switch, as the club's do · We've sent it, Take it back and Confirm received take the team's season lock before the bill's
row (`/review`: a rare clash with a season starting) · the record is written only by functions (mig 578), so We've sent it and
Take it back are database functions too (`club_event_team_bill_sent` / `_take_back`). **Carry-overs:** the fiscal year's Overview "still open" list and
the close snapshot don't count team bills yet (each needs a door for a team bill) · a budget-word merge does not re-point the word
copied onto a team-book line (nothing reads it; File it re-writes both) · a bill made while the team had no running season
waits for one (no season is shown until then) · an earlier season's bill leaves the Club tab once the team says it sent it
(as an earlier club bill does), so Take it back is out of reach for it · a bill whose season is deleted (a rolled-back season
start) waits for the next season to start · a paid bill that moves to ended clears its carrying season, so part 4's team
refund must keep the season it was carried by · the club ledger's hint on a team bill's line says to undo it on Who's coming
(the bill window opens from there; Coming due is the other door).
**Walk PASSED 27 of 27, 2026-12-12: QA ledger §662** — https://claude.ai/artifact/YHf3GTmThkE6FfJvfrXtWE ·
`BOARD_READY_STAGE5_P5_S3P2B_WALK.html`. Its own fixture (`node .probe/p5s3-2b/fixture.mjs`): a new "Year-end banquet (walk)"
made through the product, 15U AAA's $280.00 bill held; walk 659's event stays as walked (the product refuses to delete an event
with money on it). Found while writing it and fixed: Expenses' "We settled up with the club" line on an event bill (it said
the installment "shows settled"). Calls ruled 2026-12-12, both as recommended and applied on dev the same day: Next due reads "Sent ·
waiting for the club" on a sent, unconfirmed bill of either kind (one room serves both), "Paid off" only once nothing waits;
Expenses' label reads "Which bill". The same day Expenses' Which bill, Which drive and Which family lists took the portal's
two-line dropdown (owner request).

**Part 5 Session 3 part 3 (change a billed list) DRAWN 2026-12-12, and ALL 6 ASKS RULED 2026-12-12, every one as
recommended (A)** (owner: "i agree with the drawings as recommended"; 76A · 77A · 78A · 79A · 80A · 81A). The build prompt's
part 3 section was rewritten from these rulings the same day; nothing is built. Start condition 2
failed: the Dec 9 drawing gave version 2 and take-offs only as a table plus the club's answer window, and part 2 kept Change
our list off every billed screen. Drawing: https://claude.ai/artifact/KkscxqUYwxSLmb2H7cETEG, source
`BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html` (round 1, after `/design`: 8 MUSTs and 8 SHOULDs applied). Seven tabs: Change our
list (adds and the take-off question, the Send the changes question); the team's bill as version 2 (Club tab row, bill room
desktop and phone, the version 2 document); the request and its answer (yes with credit note 3F8A20C7-C1 in the shipped
Credited figure, no); the club's side (Teams view with Answer the request, phone rows, the answer window, Remove a name with
money, Refund by hand for a team, the bill window after a change); when money has moved (a rules table for each change × each
bill state, and frames for a version 2 after We've sent it and after Confirm received); words; asks. Settled by earlier rulings
and drawn as such (not asks): version 2 is a whole tax invoice naming the one it replaces and keeps the bill's due day (M2,
ruling 73); every document's tax is 13/113 of its own total, so the drawn credit note carries $3.46, not $3.45 (S3); a credit
note on every lowered bill of a taxable event, paid or not (point 4, M1); anything paid above a lowered bill goes on Refund by
hand and the team's book gets one line in when the club marks it given (ruling 56, S1, S2); the document reads Bill again
after a version 2 until nothing is left (S4); walk 662's Next due words hold in every state. The asks, each with A recommended:
76 what one press covers once the bill has grown (A: each We've sent it / Confirm received covers everything not yet covered,
the extra is its own press, dated payment lines, never a typed part amount; B: once sent, the list can't grow) · 77 adding
people to a list whose first send came to $0 (A: the add bills, shown in the question; B: stays free, asks the club) · 78 the
club's Remove a name on a billed list (A: lowers the bill as a yes would, credit note when taxable, Refund by hand above the
lowered bill; B: spot only) · 79 more take-offs while a request waits (A: one open request per team, more join it, ticking takes
a name out, the head coach can take it back until answered; B: one at a time, no take-back) · 80 who is told (A: the club sees
it in Needs attention and on the team's row, no email; the head coach and money people get one email and bell notice with the
answer in /legal's head-coach words; a version 2 tells nobody; B: no notices in part 3) · 81 a lowered bill on an exempt event
(A: reissued as the next version, lower; B: a lowered-by line, no new version). Findings drawn: F1 Change our list opens a
locked list on a billed list; F2 Remove a name leaves the bill; F3 one bill, one payment; F4 the billed-list refusal answers
everything. Design drift reported, not fixed: the Club tab's band row joins three facts with dots; the Teams view's row
buttons sit in table cells with no exception-register entry.

**Part 3 BUILT on dev 2026-12-12** (migration **638**, applied to dev and re-applied after `/review`; prod after 628, 629 and
633, in the same promote as the code: `MANUAL_PROD_STEPS.json`). What it does, as ruled: Change our list opens on a billed list;
adds reissue the bill as the next version (a whole tax invoice naming the one it replaces, due day kept; an add to a $0 list
bills, 77); take-offs join one open request per team that the club answers yes or no, and the head coach can take it back
until answered (79); a yes, or the club's own Remove a name (78), lowers the bill with a credit note on a taxable event, paid or
not, or a lower next version on an exempt one (81); anything paid above the lowered bill goes on Refund by hand ("Took N off
after paying", a Team list row, no family note) and Mark refunded writes the club's lines and one line in on the team's book;
each We've sent it and Confirm received covers everything not yet covered, as dated payment lines (76); the club sees a
request in Needs attention and on the team's row, the team's head coaches and money people get one email and bell per answer,
counts and money only, no names (80). Reviews: `/accounting` (`docs/agents/accounting/BOARD_READY_STAGE5_P5_S3_3_REVIEW.md`, no
must-fix), `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P5_S3_3_REVIEW.md`: the owed Privacy and Data Terms §11 team-bill
sentence widens to name each version, any credit notes and the head coaches who sent changes, in the release that carries
628/629/633), `/marketing` (applied), `/simplify`, `/review` (high-risk, four lenses; fixed: an open request read "lowers it by
$0.00" on the coach's side and counted names the club had taken off; the coach's Credited figure added money given back to the
credit notes; the team's outstanding could go below zero and hide another bill's balance; Undo of a Confirm received could
leave a line counted as paid after money was given back against it; an empty request never closed; the coach's own save just
before Send was refused as someone else's change; the club's answer window kept a stale view after a refusal; the retired
columns were put back by 633's trigger; the credit note's "paid" could read above the lowered bill), `check:register` (balanced
on 15U AAA and 13U AAA), `check:layout --changed` (12/12), an end-to-end probe through the product (26/26, run twice). Walk
**§668** (https://claude.ai/artifact/7xysAWbVf1gQMVU6pDnc69, `BOARD_READY_STAGE5_P5_S3P3_WALK.html`, 43 boxes). Known limit, recorded: when a bill has both an unsent part and a sent part waiting, Coming due and the
club's cards count only the unsent part. Owner calls on the walk: asked names unticked in amber; Remove a name emails the team;
an add refused when the price moved since the list was sent; a refund given after the season closed lands on the season of the
line it comes off (part 4 keeps the per-line season); the credit note's tax is old-minus-new ($4.60 on $40.00); Take the request
back is one tap; the email carries the credit note whole; the known limit above; and a member limited to some levels answers
only their teams' requests but can confirm any team's bill and mark any team's refund given (2a accepted the confirm, item (d)).
Carried to part 4 (not fixed): the request notice reaches every events money person, a level-limited one included; two head
coaches editing a draft at once overwrite each other's ticks silently (by design: "close and look again"); a take-back on a line
already received answers "Not sent"; the money functions accept a missing expected figure (only a hand-built call reaches it);
version 1's issue day is Toronto's, not the club's own zone.

**Part 4 (move and cancel for teams) DRAWN and RULED 2026-12-13** (owner: "agreed with your recommendations"). Drawing
https://claude.ai/artifact/VfmbmEkab4atCSYHXoJUoQ, source `BOARD_READY_STAGE5_P5_S3P4_DRAWINGS.html`. The rulings, in words:
- **A move** (Move this event, which runs only while someone is paid or held): each team that sent a list gets one email and
  one bell notice, to its head coaches and money people, with the new day, never a name. Its bill does not change. Until the
  new day a head coach may take anyone off, even after sign-ups close; adding still closes with sign-ups. A team's take-off
  request open at the move, or made after it, has no Say no (Part 4 Session 4B ruling 2, as a family's withdraw): the club
  still presses, and the yes is part 3's (credit note; anything paid above goes on Pending refunds). The Move window counts
  families and teams honestly and tells the club it can't refuse a team's take-offs afterwards. **The team's words never say
  "can't say no"** (owner, 2026-12-13): they say what the club does ("Taking off asks {club}. It refunds her share when it
  does." / "It comes off your bill when it does."); "can't be refused" is the club's line alone.
- **82A:** an event moved without Move this event (free, or nobody paid or held) stays silent for teams, as for families; the
  team's schedule row shows the new day with "Moved from {old day}" on every moved event.
- **A cancel** with team bills works. The question lists teams by where their bill stands before the red press. Every team
  bill is credited for everything still billed (one credit note for the whole of it, the open request closing with the
  cancel); received money goes on Pending refunds; a bill already partly given back refunds only the remainder. The team gets
  one email and bell notice carrying the credit note whole and what comes back. The Club tab reads Cancelled, Owed back or
  Given back; the room reads "Nothing due" and what the club owes. Team lists keep the 30-day clock after a cancel (ruling 63).
- **83A:** an amount a team said it sent but the club hasn't confirmed waits for Confirm received on the cancelled event, and
  at that confirm goes on Pending refunds; if it never went, the team takes it back.
- **84A:** team lists are rows in the cancelled event's one list (Still to refund · Refunded · Nothing paid), named for the team
  with "Team list"; a sent amount sits behind Confirm received. No separate Teams view.
- **85A:** on an exempt event the cancel reissues the bill as the next version at $0.00 ("Replaces version 1 … Cancelled by
  {club} on {day}."), the same document ruling 81 makes. No credit note.
- **86A:** Put it back leaves each team's list ended and its bill cancelled; the event is offered again and a head coach sends a
  list again, which bills as the next version.
- **Carried items:** build C1 (both whole-refund paths hand a team list to the team's own end), C3 (a cancelled bill offers
  Confirm only for an amount said sent), C4 (a give-back keeps the season of the payment it comes off), C5 (the request notice
  and after-move reminder reach only people who can answer that team), C7 (Take it back on a confirmed amount: "{club} already
  confirmed this. Ask it to change anything."), C8 (every money press checks the figure the window showed), C9 (every document
  dates by the club's own day). Leave C2 (a team-billed event can't be deleted, by design), C6 (two coaches on one draft, to
  the ideas backlog), C10 (2b's carry-overs), C11 (part 3's two `/accounting` SHOULDs, notes for the accountant export).

**⚖ A move is the club's choice — RULED 2026-12-14** (owner: "honestly I don't like this rule … that should ultimately be their
choice … we give them the tool to go either way with their refund policies but we shouldn't force them"; recorded as recommended,
"yes record it"). It **amends Part 4 Session 4B ruling 2, ruling 9's fixed line, and this Part 4 move ruling** (families and
teams alike). Why: the forced refund rested on the product's own fixed line (our words, the club couldn't edit them) and an
Ontario amendment rule `/legal` marked partly verified and untested for a non-profit selling to its members, which barely
reaches a team's bill; it was ruled 2026-12-02, before the 2026-12-07 "lean flexible" ruling, and copied to teams 12-13 by
analogy. A start-time-only move tripped it too.
1. **The fixed line becomes "If {club} cancels this event, it refunds what you paid."** (families and team bills). A cancel still
   refunds everything, unchanged: nothing was delivered, so it is money correctness, not refund policy.
2. **A move falls under the club's own refund policy.** The Move window carries one choice, **unticked by default**: "Refund
   anyone who asks, in full, until the new day." Ticked: today's moved behaviour for that move (no Say no, the fee share included
   and fixed, the emails and the team's words say the club refunds). Unticked: a family or team may still ask to withdraw (or take
   off) until the new day, and the club answers yes or no as any request; the emails say so.
3. **A promise already made is kept.** A payment (or team bill) whose stored fixed line reads "or moves" keeps no Say no after a
   move, whatever the tick. New ones read the new line.
4. **`/legal` reviewed 2026-12-14** (`docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md`): sound, no MUST
   against the ruling. Build rules: **M1** a new Payments Terms version (MINOR) rewrites the §7 move bullet, in the same promote
   as the code; **M2** after-move words chosen per sign-up or team bill (ticked move, or a stored "or moves" line, = the refund
   side); **M3** unticked, no word says the club will refund (drafted); **M4** a ticked move's promise holds until the event
   starts, whatever a later move says. SHOULDs S1–S5 (a fixed "If {club} moves it, {club} decides under the refund policy above."
   before payment; the 7-day reminder for every moved request; Move-window words for both sides; help). Built in the next Board
   Ready session, not now.

**Walk §673's calls RULED 2026-12-14** (owner: "yes, record them that way"; D to G passed the same day, A to C replaced by
the move ruling's walk): (1) the Cancel button's figure keeps money paid to the club directly; (3) a bill sent again keeps
taking today's tax facts; (4) **change:** a move of the start time alone says the old and new time in the team's room, not the
same day twice; (5) **change:** the "Owed back" badge takes a calmer tone and the amount is marked as owed to the team, so it
does not read as money the team must pay. (2) is answered by the move ruling above. Build: the move ruling with 4 and 5,
`BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 3 part 5.

**Part 5 ("A move is the club's choice", with §673 calls 4 and 5) BUILT on dev 2026-12-15; migration 648 applied to dev**
(`648_a_move_is_the_clubs_choice.sql`; production order in MANUAL_PROD_STEPS: after 641 and BEFORE the part 5 code, in the same
promote as the reworded Payments Terms). What it does: the Move window's one tick, unticked by default; a family payment is
promised a refund on a move when a ticked move tells it or its stored line is the old "cancels or moves" one (or empty), and the
promise is never taken back (a later unticked move, an undone and redone Mark received); a team is promised when any move after
its send was ticked or its bill keeps the old line; promised = no Say no and the fee share fixed, otherwise the club answers as
any request and its window says "You moved this event on {day}." Every move made before 648 counts as ticked (until then every
move refunded); production held none. The fixed line reads "If {club} cancels this event, it refunds what you paid. If {club}
moves it, {club} decides under the refund policy above." (families and team bills; Settings → Refund policy's event hint asks
the club to cover a move). Call 4: the team's room names what changed (the day; else the day and time; else the venue). Call 5:
"Owed back" is a calm blue badge with "back to your team" under the amount. **M1:** the 2026-12-11 Payments Terms (never served)
reworded in place and re-hashed, MINOR, with `/legal`'s new "What changed" sentence; it reaches production with the code, never
apart. Reviews: `/accounting` (`docs/agents/accounting/BOARD_READY_STAGE5_P5_S3_5_REVIEW.md`; SHOULD 1, the backfill, applied),
`/legal` build read (`docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_BUILD_REVIEW.md`; "until the event starts" and
the summary applied), `/marketing` (six voice changes), `/design` (the tick's hint outside its label, one line per audience; the
caption on its own line), `/simplify`, `/review` high-risk (fixed: the backfill runs only on the first apply; a by-hand hold on the old line is promised at
the move and keeps it when it pays; the club's answer window hides a line a ticked move contradicts). Tests: SQL fixture
`tests/sql/club-event-move-choice-fixture.sql` 21/21; end-to-end probe `.probe/p5s3-5/flow.mjs` 27/27. Known limit (an owner call on the walk): after an unticked move, an
undone and redone Mark received leaves a later request reading as an ordinary one. Walk: ledger §678
(https://claude.ai/artifact/S95JL1NroTETx5esJvnjyb, `BOARD_READY_STAGE5_P5_S3P5_WALK.html`), replacing §673 walks A to C.

**Part 4 BUILT on dev 2026-12-13; migration 641 applied to dev** (`641_a_team_hears_a_move_and_a_cancel.sql`; production order
in MANUAL_PROD_STEPS: after 628, 629, 633, 638 and BEFORE the part 4 code, because the shared events reader selects the new
`moved_from_*` columns). What it does, beyond the rulings above: the Move window names the offered teams that haven't sent a
list; a move stamps the event's old day (`moved_from_*`, display only) and the team's bill and schedule row read "Moved from";
the after-move rule (a Move press after the list's latest send) is one rule in the database and the code; an open request after
a move gets a reminder to the club after 7 days (the daily job); the cancel and the move tell teams by email and bell team by
team (one team's failure never silences the others); the cancelled bill's document says why ("Cancelled with the event") and what
is still owed back; a send again reads "Sent again" in the bill's history, naming the cancel's note. C9 needed no change (the
product has one zone). **Reviews:** `/accounting` (`docs/agents/accounting/BOARD_READY_STAGE5_P5_S3_4_REVIEW.md`: MUST fixed, a
list sent with no bill made the cancel fail; three SHOULDs fixed), `/legal` (`docs/agents/legal/BOARD_READY_STAGE5_P5_S3_4_REVIEW.md`:
M2 and S1–S3 fixed), `/marketing` (applied, ruled words kept), `/simplify` (one move rule, one cancel-standing rule shared by both
portals, notices in parallel; follow-ups below), `/review` high-risk, five lenses. **`/review` fixes:** the move guard kept 592's
`security definer`; a free event with team lists now cancels through the door that ends the lists and tells the teams; after Put
it back a billed team can send again (the ended bill no longer locks the list); a send after "not coming" or after Put it back is
a new send (so a move the team already knew of is not "after"); a $0 priced list keeps the take-off window the screen and email
offer; a cancelled $0 bill no longer reads overdue on the team's Club tab; the cancel note's held figure is read from the give-back
it wrote, so a reprint after the money goes back reads the same; one team's note that fails to read no longer silences every team;
the club's answer window reads the reloaded list after a refusal; Pending refunds tags a cancel give-back "Team list"; the moves
read is chunked; the release check for 641 corrected. **Checks:** typecheck clean; related guards pass (184; the one failure is
another session's TeamListWindow restyle); focused lint 0 errors; `check:spelling` clean; `check:register` balanced; SQL fixture
`tests/sql/club-event-team-move-cancel-fixture.sql` 36/36 on dev, before and after `/review`; end-to-end probe through the product (.probe/p5s3-4/flow.mjs) 52/52 after one more fix it found: the coach's window saves before it sends, so a save that reopens a "not coming" or cancelled list clears its old send time.
`check:layout --changed` NOT run: the club owner's sweep sign-in has expired and repairing it signs every session out (owner's yes
owed), and another session's shared-stylesheet edit widens the sweep to the whole list. **Known limits, recorded:** a send again
rewrites the bill row's tax facts to today's (earlier versions' documents keep theirs; `/accounting` S3); after Put it back and a
send again, a cancel give-back still waiting on Pending refunds loses its "cancel" reason (it is read from the bill's end stamp;
a refund reason column is the fix); a move that changes only the start time reads "Moved to {day} … from {same day}"; a failed bell
on the reminder day loses that request's reminder; the Cancel press sends no expected figure (the families' side never did);
the club's cancel figure now counts money families paid directly too ("Cancel and refund $X"). **Walk §673** (https://claude.ai/artifact/Ur8YZz4Mw6BkJQKukQYei5, `BOARD_READY_STAGE5_P5_S3P4_WALK.html`, 46 boxes, 5 calls). **`/ux` at 390 on the head coach's bill** (the probe's moved, cancelled and sent-again bills): no sideways scroll, every control 44px or more, the team's words never say "can't say no"; three fixes (a history figure no longer breaks between its sign and amount; a cancelled bill's document drops "It becomes the receipt once the club confirms it is paid"; the room's two same-keyed siblings, older than part 4); recorded, not built: an Owed back row reads like a bill to pay (walk call 5), a move leaves no trace in the room after the event day, the moved callout still reads as pending once its request is granted, and "What to do next" heads a cancelled bill with nothing to do. **Owed with the release:** the
dated Privacy version and Data Terms §11 team-bill sentence (part 3's, still unwritten) widened with "cancelled" (`/legal` M1).
**`/simplify` follow-ups (not done):** merge the move/cancel team notices with part 3's answer notice; the three facts boxes into
one; a shared reminder claim loop; cancel band figures from the server; a refund reason column.
**Handed in by Online payments Stage 4 (2026-12-14, its Ask 7 ruled A; deep-dive finding B18), not built:** the Overview's
**Owed to the club** adds the teams' event-ticket bills, as Coming due already lists them. Today the figure reads installments
only (`lib/club-band-view.ts` `owedToTheClub` and `lib/club-budget-report.ts`'s owed-by-teams sum), while
`app/api/admin/accounting/coming-due/route.ts` adds team bills, so the two screens disagree once a team owes for tickets. The
agreed figure is drawing tab 8 of https://claude.ai/artifact/8edP3LVSSPr9rkv35Nuiwg (saved copy
`ONLINE_PAYMENTS_STAGE4_DRAWING.html`): the same caption words, the teams half grows by the unpaid bills. Plan of record for the
finding: `ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md` §3.1 B18.

### Stage 6 — Sponsorships (item 7)

**Drawn 2026-11-22 (round 1, after /design, /legal, /accounting) and ALL 15 ASKS RULED 2026-11-22** — 1A · 2A · 3C · 4A ·
5A · 6A · 7A · 8A · 9A · 10A · 11A · 12A (+ note) · 13A · 14A · 15A, every one as recommended (ask 3 was ruled earlier the
same day). Drawing: https://claude.ai/artifact/1z9y6ctHK3PNLaJ2HR11U8, source `BOARD_READY_STAGE6_SPONSORSHIPS_DRAWINGS.html`.
Reviews: `docs/agents/legal/BOARD_READY_STAGE6_SPONSORSHIPS_DRAWING_REVIEW.md`,
`docs/agents/accounting/BOARD_READY_STAGE6_SPONSOR_PAYMENT_FEE_REVIEW.md`. The rulings, as ruled:
1. **Where the logo shows = one record.** A business is kept once and has places. A place is a kind (the club, a house-league
   division, a house-league team, a tournament; later a club event), which one, and a last day. A paid deal whose package has
   "Your logo on our website" on IS a place. Club place → the home strip; division or team place → a "Sponsored by" line
   under its name; tournament place → that tournament's Overview strip; About lists the club's places. A deal's place
   changes on the deal; a typed place on the Sponsors tab.
2. **Tournament sponsors follow the Tournament Plus branding gate:** Tournament Plus and up show sponsors on a tournament; a
   free event's editor shows Sponsors locked and names Tournament Plus; Tournament-only organizers get display only. *(Logged
   by `/strategy` 2026-11-22, `BUSINESS_DECISIONS.md` "Sponsors on a TOURNAMENT": the existing Tournament Plus branding
   key, no new key; the Facts doc's Board Ready line updated.)*
3. **Card fee** (ruled earlier 2026-11-22): see the "Who pays the card fee" line below.
4. **States follow the money** (Offered, Form received, Invoiced, Paid) with delivery counted beside it; Delivered = paid and
   every item ticked. Choosing a cheque or e-transfer issues the invoice at once, so Form received only waits after an
   unfinished card payment. An offer can be withdrawn until it is paid. Callout words = the drawing's tab 5 table.
5. **The logo goes up** by itself when the deal is paid, or earlier when the club ticks the logo line on the checklist;
   **down** by itself after the deal's last day.
6. **A package names its kind of place** (the club, a division, a team, a tournament); each deal picks which one. A taken
   place warns and never blocks.
7. **An open offer holds its place:** a package reads Full when every place is paid, invoiced or offered; the club withdraws
   a stale offer to free one. No business opens a link for a place that has gone.
8. **One sponsorship form per club** (Setup › Sponsorship form, Stage 4's editor with no "for each child" groups and no
   health switch), starting with fixed business fields the club can't remove: business name as it should appear, contact
   name, email and invoice address (required); phone and website (asked, optional); the logo (can come later).
9. **Tax as drawn:** Invoice details holds "Registered for GST/HST" and the number (off by default); each deal's Charge
   switch is off by default and shown only to a registered club; the rate comes from the province of the business's invoice
   address; deliverables listed on the invoice; the tax posts to its own new ledger word, GST/HST collected. A professional
   confirms the province rule.
10. **The paid invoice is the receipt:** the same PDF, its subtitle led by "Paid in full", with the payments received, no
    stamp, as the coach invoice does.
11. **20 is the home strip's limit only;** the list holds up to 100.
12. **Its own club place, Sponsorships** (Deals · Packages · Sponsors · Setup); the owner, admins and the treasurer open it;
    the site editor's Sponsors line becomes a door. **Owner note:** it is also an access a club can give to someone who
    doesn't get it by default, such as a registrar. *(Reading of the note, for the build: a new per-member access in the
    shipped Manage member window, alongside the other areas, default on for owner/admin/treasurer and off for every other
    role, and paired with the plan's entitlement like every area. This replaces the drawing's "a volunteer gets in through
    one of those seats until Stage 3".)*
13. **The offer email** as drawn (F9): sent in the club's name, replies to the club, the club's note optional. The club must
    pick why it may email them (paid in 2 years, asked in 6 months, gave the address, published it for business), kept with
    the date and said back in the foot. The foot: the club's mailing address, an unsubscribe for that club's sponsorship
    offers only, "Sent through FieldLogicHQ". An unsubscribed or family-opted-out address can't be offered again and nobody
    at the club can clear it; the club has "Do not offer again" for a stop said by reply or phone. Sending waits for the
    club's mailing address.
14. **Offer again** from next year's empty Deals: one window, last year's deals ticked; this year's price (last year's as a
    hint); club and tournament places carry over; a division carries over by name; a team is picked again, so its row waits
    until the new teams exist; a business that hasn't paid in two years, or is unsubscribed, is listed but can't be ticked.
15. **The words:** club side "Sponsorships", "Deals", "Packages", "Sponsors", "Setup", "Offer a deal", "Shows on", "Record a
    payment", "Offer again", the five states as written; the business reads "Sponsorship", "About your business", "Questions
    from {club}", "How you'll pay". `/marketing` confirms them, one spelling everywhere.

**Round 2 — drawn 2026-11-22 after /design and /legal (https://claude.ai/artifact/Jw44YSkZ6dFFGTmAVW6ScQ, source
`BOARD_READY_STAGE6_SPONSORSHIPS_ROUND2_DRAWINGS.html`) and ALL 9 ASKS RULED 2026-11-22, each as recommended (A):**
1. **The sponsor's pay block is the shipped one:** one button per way to pay, each with its own total — "Send and pay
   $1,176.39 by card" with "Includes a $41.05 card processing fee and $5.34 HST on it." under it, and "Send, and pay
   $1,130.00 by cheque or e-transfer". The summary above shows the invoice. No radio, no tinted selection.
2. **The invoice follows the coach invoice's recipe:** the sponsorship, the processing fee (when the sponsor paid it) and
   HST are each a row of the one table; Invoiced, Paid and Balance due carry the total; no totals block.
3. **A passed-on fee is booked both ways:** the fee charged is income under Club sponsorship (a line of its own) and the
   same amount is a Payment processing cost, so the HST collected matches the income it was charged on.
4. **Invoice details are changed by the owner, admins and the treasurer only;** anyone else with Sponsorships reads them,
   with a line saying who changes them.
5. **"Full" on a package is grey.**
6. **"e-transfer" in a sentence, "E-transfer" at the start of a label or sentence;** the other two spellings go, including
   the stored ledger method name (a data change for existing clubs). `/marketing` sweeps it and the spelling check holds it.
7. **No registered charity is known:** build for clubs that aren't charities; `/legal` and `/accounting` re-check when the
   owner says a registered charity is using sponsorships.
8. **The offer email's foot carries the club's mailing address alone.**
9. **The registration fee row gets the same card-network hint** (the limit, and that passing the fee on is the club's
   decision and responsibility). A hint only; the registration ruling stands.

The gross-up question is answered by the code (F13, see the card-fee line below). Built from /legal round 2: every offer
keeps who sent it (a name snapshot). /legal's round 2 adds owed policy text: Payments Terms §4 (two fee choices,
sponsorships default the club), §6 (a sponsorship refund never includes the fee), §9 (the sponsor pays; name sponsorships
in the card-network sentence); Privacy §5 (who sent an offer is kept with its reason).

**Still open after both rounds (not ruled by them):**
- ~~The build prompt.~~ **Written 2026-11-22** (owner: "write the build prompt"): `BOARD_READY_STAGE6_SPONSORSHIPS_BUILD_PROMPT.md`,
  four parts in order. Two code facts it carries for the owner: there may be no public team page for a team's "Sponsored
  by" line (Part 1 stops and asks), and the mailing-address box is hidden for most clubs today (Invoice details owns it).
- **Part 1's two owner calls, RULED 2026-11-22** (asked at the start of the Part 1 build): (a) **a team's sponsor shows on the
  About page only** — the code has no public page for a house-league team (the only team page is the signed-in coach's), so
  the "Sponsored by" line under a team's name has nowhere to go; the drawing's own F6 fallback. A division's line goes under
  its name on its public schedule and standings, below the division tabs. (b) **The move of today's sponsor list: yes** —
  counts first: production 0 clubs / 0 rows, dev 2 clubs / 6 rows; each became a business with one "The club" place, keeping
  its order, logo, link and last day, with no reason on record for emailing it (migration 525, applied to dev 2026-11-22;
  production step queued). **Part 1 built on dev 2026-11-22** (migration 525: the four tables, the sponsorship fee column,
  the club-owned sponsorship form, the module matrix CHECK widened to the catalog it had already outgrown), **committed
  2026-11-22**, walk §560. **Two words RULED the same day** (owner: "use the legal wording for both", from /legal's re-check
  of the built words): the Manage member grant sentence ends with the four reasons Part 2's offer window allows (paid the
  club in two years, asked in six months, gave or published the address for business use), not the drawn "no business the
  club has never dealt with"; the Payouts sponsorship row's card-network sentence names the cost ceiling and says "nothing at
  all in Québec" (the drawn "none in Québec" read as no limit).
- **Part 2's four owner calls, RULED 2026-11-22** (asked at the start of the Part 2 build, each as recommended): (a) **the
  invoice number is given in Part 2** — choosing a cheque or e-transfer gives the deal its invoice number, issue date and due
  date at once (the coach scheme: `{year}-{seq}` per club, never reused), so the Invoiced callout and the thank-you page read
  as drawn; the PDF, the emailed invoice and Record a payment stay in Part 3; (b) **no card button until Part 3** — Part 2's
  business page shows only the drawn card-off pay block ("Send, and pay … by cheque or e-transfer"); Part 3 adds the card
  button with the flow behind it; (c) **"Make the link only"** — a quiet second button in the Offer window's foot creates the
  deal and opens Copy the link, sends no email and asks no reason (nothing is sent, so nothing needs proving), for the drawings'
  own "give them the link in person" (no reason on record, an unsubscribed address, a referral); undrawn, so it is drawn for
  the owner's look before it is built; (d) **the Offer window's refusals use drafted words** for the `/marketing` pass: the
  business stays in the picker but can't be emailed, with its reason — unsubscribed: "Unsubscribed from your sponsorship
  emails on {date}. We won't email them again." (/legal's tab 9 line); family opt-out: "This address has asked {club} not to
  email it. Give them the link in person instead."; Do not offer again: "You marked them Do not offer again on {date}."
  Said out loud at the same start, from the code: the province rate table moves in Part 2 (the Charge switch's hint needs the
  rate), a "place that has gone" has no drawn words and under ask 7 is only a withdrawn offer, a replaced link or a deleted
  division/team (all three read the drawn withdrawn sentence), changing an invoiced deal's amount or tax waits for Part 3's
  revised invoice, and no clock clears a business's answers (unruled; flagged to `/legal` with Privacy §9).
  **Part 2 code built 2026-11-22** (migration 526 written and held for the dev apply until walk 560 is done, owner's
  instruction; typecheck clean; Part 2 guard tests 37/37). `/marketing` pass applied; `/legal` re-check applied: sending also
  waits for a contact email the email names (finding 1), the CASL record of an email that went is retried (finding 2), the
  barred-address refusals no longer point at the held button (finding 4). "Make the link only" drawn for the owner's look
  (https://claude.ai/artifact/HtZy3KAvEfbSY9MkqzFaSH, two asks), not built. **Two more calls RULED 2026-11-22, as
  recommended (from /legal's re-check):** (e) **the reason keeps its own date** — picking "They paid us in the last 2 years"
  or "They asked us about sponsoring (in the last 6 months)" asks a required "When?" date, refused past 2 years / 6 months,
  and that date is the one kept; "Send the link again" re-emails only while the reason still holds (else it makes the new
  link without emailing it); one field added to the drawn window, so drawn for the owner's look before it is built;
  (f) **a replaced link has its own sentence**: "This link has been replaced. Look for the club’s newer email, or contact
  {club}." (a withdrawn offer keeps the ruled one; neither shows any business details). Migration 526 applied to dev
  2026-11-22 at the owner's word (`MANUAL_PROD_STEPS.json`). **The link-only drawing RULED 2026-11-23, all three as
  recommended (1A · 2A · 3A):** **1A** build as drawn — an outline "Make the link only" between Cancel and Send the offer;
  the reason is required only for Send; the deal's page opens with Copy the link (the callout's lime); the row says "Link
  made, not emailed"; when Send can't go it is absent with its reason and Make the link only stays (and takes the lime), in
  all four cases. On a link-made deal the actions add **Email the offer** (the email half of Offer a deal, its own route;
  a failed email keeps the deal) and Send the link again reads **"Make a new link"**. **2A** on a phone the Offer window's
  foot holds Make the link only and Send the offer; Cancel is the head's ←, which asks first when anything is typed; the
  computer keeps all three — ⚖ a deliberate exception to the 2026-10-09 Cancel-beside rule, for this window only (three
  buttons don't fit at 390). **3A** a required When? (the shipped date field, no day after today) directly under the two
  reasons that run out; the drafted hints; the red line under the field when the day is too long ago, with Send still
  there (pressing it says the same line; the server refuses it too); Send the link again on a run-out reason makes the new
  link, emails nothing, and the notice at the top of the deal says so (/design's open point: the shipped PageNotice there).
  **Built 2026-11-23:** migration **527** (`club_sponsor_deals.link_unsent_at`, the history's "new link made, not emailed";
  the invoice counter's service_role grant taken away, only the SECURITY DEFINER step takes a number) applied to dev; the
  offer record's `reason_on` is now the reason's own day for the two that run out (today for the other two). Guards fixed
  on the way: the new tables classified for the team move, the business's page registered as a club form page, the
  insert-only grants marked, possessives through `possessive()`. Part 2 tests 41/41, typecheck clean. Owner "walk done"
  2026-11-23: the dev server restarted and the probe (`.probe/stage6-p2-link-only-probe.mjs`) passed end to end on UAT Rep
  Only. **Part 2 closed out 2026-11-23** (record: `BOARD_READY_STAGE6_P2_FINISH_PROMPT.md`): `/simplify` and `/review` applied
  (nine fixes; the open `/review` items listed there); `/ux` at 390 (the pay block no longer promises an emailed invoice, 44px
  Copy and foot address, one address on the withdrawn and replaced pages); `/docs` (three sub-topics in the club guide's
  Sponsorships section); `/legal` re-read (the club's stop list is now read in full, a link pasted into the club's own email is
  the club's to justify; two owner questions: a Copy-the-link hint, and Send the link again on an invoiced deal). Walk **§561**
  (4 walks, 50 steps) published; Part 2 committed `c24b35d71` 2026-11-23. **Walk §561 passed 50 of 50, 2026-11-23**; the two
  owner questions ruled: no Copy-the-link hint (the help article carries it), and Send the link again on an invoiced or paid
  deal keeps its confirm as is. Migrations 526 and 527 were applied to
  production 2026-11-23 and Part 2 went live in the evening promote (master job 294, `3077c31e7`), as ruled (the Part 1 tabs read the deals).
- **Part 3's four owner calls, RULED 2026-11-23** (asked at the start of the Part 3 build, each as recommended): (1) **Part 3
  is split**: **3a** the invoice PDF, the invoice and "Paid in full" receipt emails, Record a payment and its void, the books
  (Club sponsorship, GST/HST collected) and the revised invoice, committed and walked on its own; **3b** the card flow on the
  online-payments rail, its books, refunds and the club's "Send the invoice", with its own `/review` and walk (said out loud
  from the code: six guarded payment functions send any flow that isn't a house-league sign-up down the tournament-team
  path, so a new flow changes each; and card can't serve production until Club Tier Stage 12). (2) **The invoice and receipt
  emails carry a link, no attachment** — nothing in the product attaches a file to an email, and the drawings keep the PDF
  out of the offer email so it isn't filtered; the email states the number, amount, due date and how to pay, and its button
  opens the business's page, where the PDF downloads. (3) **Card stays on an invoiced deal's link, at the invoice total, and
  the club pays the fee on that payment** (a Payment processing cost, whichever way the Payouts row is set), so both drawn
  sentences hold: "Their link still lets them pay by card" and "An invoice already issued never gains a fee line
  afterwards". (4) **Card refunds are drawn before they are built** — a small drawing at the start of 3b (the shipped refund
  window, whole or part, never the fee; the deal after a full and after a part refund). Two defaults said with them and not
  objected to: a part payment splits between the sponsorship and its tax in proportion, the last payment taking the
  remainder so both lines land exactly; an invoiced deal's amount or tax changes (the revised invoice: same number, a
  "Revised {date}", emailed again) only while no payment stands — a recorded payment is voided first.
  **Part 3a code built 2026-11-23** (migration **528** applied to dev at the owner's word, "yes, apply 528 to dev", twice,
  re-runnable; applied to prod 2026-11-23 and live in master job 294, `3077c31e7`): the club invoice PDF on the server for both doors (the coach
  invoice's page shared, the coach builder still passes no tax: R2 held), the invoice / revised / "Paid in full" emails
  (a link, no attachment; `.local` addresses never sent), Record a payment (the shipped ledger fields; part payments) and
  Void (the shipped correction question), the revised invoice replacing the "can't change" refusal, the books (platform
  item "Club sponsorship" with a fixed id kept off every team's picker by `itemVisibleToTeam`; "GST/HST collected" its own
  filing, left out of every Budget vs. Actual figure and kept in Cash on hand), each line opening its deal from the Ledger,
  and the database guard on a deal's money. Said out loud from the code: the drawn deal-page money band has no list for a
  part payment or a void, so a small **Payments** card sits under the band (undrawn — for `/design`); the PDF footer prints
  the club's own "Exported: {day} · Generated by FieldLogicHQ" (the club's PDF settings; `/design` + `/accounting` to look).
  Typecheck clean; Part 3a tests and the sponsorship suites 91/91; full suite 35 failures, none in this work except the
  grants guard (fixed) and the team-move list (classified); probe `.probe/stage6-p3a-money-probe.mjs` ALL PASSED on UAT
  Rep Only (its mailing address and settings restored, empty). **Part 3a COMMITTED `0f2b83490` 2026-11-23** after the full close-out (`/simplify`, `/review`, `/marketing`, `/ux`, `/docs`, `/legal`,
  `/accounting`; probe ALL PASSED; walk **§562**, 46 steps, eight owner calls outside the count). **Held back at the owner's
  ruling:** the deal page (`DealScreen.tsx`), the new `DealPaymentWindows.tsx` and `Sponsorships.module.css` — another session is mid-edit on
  the same screens (its record-page redesign is interleaved), so the deal page's Record a payment, Payments card and Void land
  when that session does; the committed words keep `errInvoicedChange` and an optional `emailed` argument so the older page
  compiles. Found and fixed at the review: the Months balance now carries GST/HST collected (so Cash still closes on Cash on hand;
  the row reads "The club’s other books and GST/HST collected"), and a post-payment place failure no longer fails a committed payment
  or skips the receipt. Part 3b (card, refunds drawn first): `BOARD_READY_STAGE6_P3B_KICKOFF_PROMPT.md`.
  **Walk §562 passed 46 of 46, 2026-11-23**; the eight owner calls ruled, each as recommended:
  leave as built (Sponsorships is enough to record and void), one tax row on Months, not now for an "invoiced, not yet paid"
  GST/HST figure — and five that ask for a build: **print "Withdrawn" on a withdrawn invoiced deal's PDF; soften the business
  page's "we'll email your invoice" when the club can't email; keep the original figures on a revised invoice (migration 528,
  dev-only); let a business add a logo after it has paid; add a "GST/HST remitted" word.** **The five built 2026-11-23** at
  the owner's "build the five now", on dev, uncommitted, in files that avoid the other session's held deal page: the
  withdrawn invoice says "Withdrawn {date}" in its subtitle (the house has no stamps; How to pay gone, $0.00 owing); the
  business's page asks the sender's own question (`clubCanEmailInvoice`) before promising an email; **migration 529** (a
  new one after 528, both prod-pending, rather than editing the committed 528) keeps the invoice's first figures on its
  first revision and adds the club-only Admin word "GST/HST remitted" (fixed id), left out of every Budget vs. Actual
  figure by `isPassedOnTax` and carried on Months' one row, now "The club's other books and GST/HST"; the logo route and
  the receipt page take ONE logo on a paid deal, from a business that never sent one, while the deal runs (`linkTakesLogo`;
  the write holds the once-only rule), and a logo save that writes no row no longer deletes the old file. `/review`
  2026-11-23 (4 lenses) fixed: a paid deal's public logo could be replaced from a forwarded link with no time limit (now
  add-once); a pending GST/HST line counted twice on Months' Scheduled lens (now on the other-books row only); a deal
  revised before 529 would have stamped its earlier revision as the "first" figures (now left empty); the help article and
  the export note named the old Months row. Left as found: `scripts/check-club-money-arithmetic.mjs` recomputes the
  other-books net with no GST/HST term (a database check: report only); two uploads at once can leave one unused file in
  storage. **529
  applied to dev 2026-11-23** at the owner's word ("yes, apply 529 to dev"), twice, read back; snapshots refreshed (watermark
  529); applied to production 2026-11-23 before the promote, and live in the evening promote (master job 294, `3077c31e7`). Owed: `/docs` (the club money article names GST/HST collected
  only); ~~`/marketing` on the DRAFT words; a short walk~~ (words settled and committed `5f98b7c1c`; no walk, owner 2026-11-23: "no need for a walk"). ~~Open owner question: a club can still put "GST/HST remitted" on
  its plan.~~ **RULED 2026-11-23 ("sure remove gst/hst from budget plan"):** off the plan — the plan's Filed under hides it
  and both plan saves refuse it (`readPlanWord`, `tax_not_planned`); the ledger's Filed under keeps it.
- **Part 3b · the deal page landed `d07a050fe` 2026-11-23** (the held-back Record a payment, Payments card with Void, the
  invoice PDF link, the revised invoice). **The card-refund drawing RULED 2026-11-23, all seven as recommended** (owner: "I
  agree with all the recommendations, go ahead and build"; https://claude.ai/artifact/RSMZkJKM2JHZkLwH2bg7Z5, source
  `BOARD_READY_STAGE6_P3B_CARD_REFUNDS_DRAWING.html`): (1) each payment opens its own window, Refund (card) or Void (cheque,
  e-transfer) at its foot's start, the inline Void retired; (2) the refund window as drawn — nothing picked, All of it / Part
  of it, a reason for both, never a fee box, the sponsor-paid-fee intro; (3) a full refund ends the deal as Withdrawn (logo
  down, the place freed); (4) a fourth "Refunded" figure in the money band once a refund stands; (5) who may refund = who may
  Record and Void (Sponsorships, per §562's ruling); (6) the shipped refund email, and the business's page lists the refund;
  (7) the invoice lists the refund, `/accounting` confirming whether a credit note is needed before that part is built.
  **`/accounting` answered ask 7 the same day: yes** — the club reduces the GST/HST it collected only with a credit note (CRA
  Memo 12.2 ¶15–23), so each refund that reaches the card on a taxed invoice carries one ("{invoice}-C{n}", the invoice's own
  page titled "Credit note", downloaded by the club and from the business's link), and the invoice still lists the refund.
  **Part 3b code built 2026-11-23** (migration **530** applied to dev 2026-11-23 at the owner's word, "apply 530 to dev", twice, read back; snapshots refreshed; applied to production 2026-11-27):
  the third online-payments flow `sponsorship` (its shape, one open page per deal, the guard's arm; the shared cost line and its
  locks answer a sponsorship; the landing, dispute and refund-event paths answer one before every tournament-only writer);
  card on the business's page (one button per way to pay, the fee note, the refund-policy link; an invoiced deal's link pays
  what is owing with the club paying the fee); the card landing (`club_sponsor_card_land`: the invoice when the payment issues
  it, the payment, the sponsorship / fee / GST/HST lines and the fee as Sponsorship › Payment processing, Paid, the receipt
  once); refunds (`club_sponsor_deal_refunds`; open → Stripe → book, a full refund ending the deal as Withdrawn); the payment's
  window and the refund window as drawn; the fourth Refunded figure; "Send the invoice"; the credit note; the refund email
  ("Refund from {club}", the shipped refund block). Said out loud from the code: a sponsor's card DISPUTE is answered in Stripe
  and leaves the deal as it is (the dispute writer would put the money back on a team), and a refund made in the club's own
  Stripe dashboard on a sponsorship is not booked by guesswork — Sponsorships is told to record it in the Ledger. Typecheck
  clean; Part 3b tests + the sponsorship and card-payment suites 110/110. Owed (hand-off prompt `BOARD_READY_STAGE6_P3B_FINISH_PROMPT.md`): `/simplify`
  → `/review` → `/marketing` → `/ux` at 390 → `/docs` → `/legal` (the Payments Terms' sponsorship-card section) →
  `/accounting` → probe → walk.
  **Part 3b chain, state 2026-11-24:** `/accounting`, `/legal`, `/docs`, the probe (4 runs) and the walk (§564) done 2026-11-23/24;
  `/simplify` and `/review` (five lenses) run 2026-11-24, five defects fixed (a sponsor switching card → cheque or a club editing
  terms while a card page was open; the wrong "lines voided" words on a refused refund; the notice guard; a fail-soft page read).
  **Owner 2026-11-24: every other review finding is to be fixed after he finishes walk §564** — Payouts and the bank check learning
  the sponsorship flow (before the payments switch goes on for a real club), the "not recorded" wedge, pending refunds that never
  resolve, `ends_deal` at booking, the `ON DELETE RESTRICT` link, the sponsor notices, credit-note numbering, the lost-dispute
  books, the dashboard refund, the `re_` reference, plus the smaller items: list and order in
  `BOARD_READY_STAGE6_P3B_AFTER_WALK_FIXES_PROMPT.md`. The `/ux` check at 390 ran 2026-11-24 (a real phone-width render of the deal screens; its fixes are committed in the commit after `ef7fe7d28`; six decisions are listed in the after-walk record). **The six decisions RULED and BUILT 2026-11-24** (owner: "all six now, as recommended"; the record is in the after-walk file): an open dispute said before a refund is typed, no money named on a blank part amount, a refunded-away deal says so on the business's page (never "in full", /marketing + /legal), amber for refund trouble, the three refund-area questions follow a phone's keyboard (owner's phone check owed), "Don't pay again" from the first second of Confirming.
  **Part 3b after-walk fixes COMMITTED 2026-11-24** (owner: "go, commit in that order, tweaks included"): the database `0ca618cc3` (migrations 531 to
  534, applied to dev; on production 2026-11-27), the code, words and tests `6d866f1b9` (the Payouts tab and bank check know a sponsorship,
  a lost dispute is booked, a bounced refund's credit note is kept and cancelled, the arrival wording and the Stripe code on refund emails
  settled, with the walk-time tweaks), and the daily job's refund-retry step on its own `7f2015740`. `/simplify`, `/review` (five lenses),
  `/marketing` and `/legal` run; `/accounting` answered the dispute books. **Walk §565 PASSED 30 of 30, 2026-11-24** (`BOARD_READY_STAGE6_P3B_AFTER_WALK_WALK.html`); owner calls ruled as recommended: no email to the business when its payment
  is taken back; the dispute reminder email later, worded for a sponsor; production order = migrations 530 to 534 and the five files first, the refund-retry step
  of the daily job in its own commit; a refund made in Stripe's own dashboard is a plan item, separate from Part 3b. Migrations 530 to 534 went to production 2026-11-27, and that plan item (Stage 6 fixes, Part A) shipped the
  same day (job 296). The commit plan: `BOARD_READY_STAGE6_P3B_COMMIT_PLAN.md`.
- **Part 4a — Offer again: drawn 2026-11-25, all 12 asks RULED 2026-11-25 as recommended (1A–12A).** Drawing:
  https://claude.ai/artifact/UDHBeMq7hwLkmtJP3MHryJ, source `BOARD_READY_STAGE6_P4A_OFFER_AGAIN_DRAWINGS.html` (the gaps
  A–K of `BOARD_READY_STAGE6_P4_BUILD_PROMPT.md` Part 4a, plus one new ask). The rulings, as ruled:
  1. **(A) What "Full" counts:** a deal holds its place in the fiscal year it was offered in; after that year, only while
     its last day hasn't passed (inclusive, club time zone). A deal with no last day frees its place when the year turns.
     Withdrawn frees it, as today. The same rule for the Offer window's "Taken: …" warnings. (Fixes the live defect where
     Full counts every year; ships first.)
  2. **(B) Which rows the window lists:** one row per deal offered last year that wasn't withdrawn (a business with two
     deals has two rows). A row is left off when the business already holds that package this year, by ask 1's rule.
     Ticked by default only when it can go. Three groups: Ready, Waiting, Can't be emailed.
  3. **(C) A tournament place:** the row asks for this year's tournament in place: a picker of live tournaments other than
     last year's own, pre-picked when exactly one has last year's name with its year taken off. No live tournament: the
     row waits. No series link is built.
  4. **(D) The last day:** the package's last day when it hasn't passed. When it has, the row shows a last-day field in
     place, filled with the same day a year on, and changeable. No last day on the package: none on the deal, as the
     single window does.
  5. **(E) A team row once the new teams exist:** the row becomes a team picker in place, last year's division's teams
     first, a taken team marked "Taken: …" as in the Offer window. Unticked until a team is picked.
  6. **(F) A division by name:** match by name against live divisions other than last year's own. One match carries over.
     None: the row waits ("Spring 2028 has no U15 division yet. Offer it once it has one."). Two or more: the row asks
     which, in place, each named with its season.
  7. **(G) An archived package:** listed in Can't be emailed, never ticked: "The Program ad package is archived. Offer them
     another one."
  8. **(H) The reason each email rests on:** every row that can go rests on the one reason ruling 14 allows: "They paid us
     in the last 2 years", dated by the business's latest payment that still stands (a voided payment, a dispute lost to
     the bank or a refund that ended the deal don't count, F5). The row says "Paid us on Mar 3, 2027". Each email keeps
     its own offer record: that reason and date, who sent it, the address and the club. **`/legal` reads this before any
     code** (the CASL basis of a batch of marketing emails; the drawing's standing condition).
  9. **(I) Price, tax and note:** this year's package price, last year's as a hint when different. The Charge switch
     copies last year's deal while the club is still registered, off otherwise. No note, amount field or "Make the link
     only" in the batch; those stay in the single Offer window. A club holding last year's price changes it on the deal
     after (round 1).
  10. **(J) A partial failure:** each row stands alone. The result says "Sent 7 of 8 offers. Oakridge Physio's email didn't
      go: {reason}. Nothing was made for them." Only the failed row's deal is undone; its row is offered again next time.
  11. **(K) When the callout shows:** on the current year while any of last year's rows can still be offered; its count is
      businesses that paid a deal last year ("sponsored you"). After a press it says how many are left.
  12. **(New) Offer again on one old deal:** on a paid deal from an earlier year, Delivered or not. It opens the ordinary
      Offer window filled in: the business, the package at this year's price, the place as asks 3, 5 and 6 find it, the
      last day as ask 4, the Charge switch as ask 9, and the reason "They paid us in the last 2 years" with the computed
      date. Not shown when the business already holds that package this year, or when the address can't be emailed.

  Nothing is built. Next: `/legal` on ask 8, then the build as the Part 4a prompt orders it (ask 1's fix first), at the
  owner's word.
- **Part 4a: `/legal` read ask 8 before any code, 2026-11-25** (owner: "run legal then build";
  `docs/agents/legal/BOARD_READY_STAGE6_SPONSORSHIPS_DRAWING_REVIEW.md` § Part 4a). The basis is sound: CASL s.10(10)(a), a
  purchase; dating it by the latest payment that still stands is the conservative reading. Five must-fix build rules, all
  built: (1) the date is worked out on the server, at the press, for each row, never posted by the browser; (2) every bar is
  read again at the press; (3) one message per address, its own unsubscribe and the single offer's foot; (4) one offer record
  per email; (5) 12A is hidden when the reason has run out, and a "paid" date typed later than the latest payment on record is
  refused. Should-fix built as recommended: a payment under an open dispute, or on a deal a pending refund would end, doesn't
  count.
- **Part 4a BUILT on dev 2026-11-25** (owner: "run legal then build"; commit at the owner's yes; recommended as two commits,
  ask 1's fix first). What it does:
  - **Ask 1 (Full):** a deal holds its place in the fiscal year it was offered in, and after that only while its last day
    hasn't passed. Packages' Taken and Taken by, the Offer window's Full and "Taken: …", and Change place all count only those
    deals (`holdsPlace` / `holdingDeals` in `lib/club-sponsorship-deals.ts`; the four routes).
  - **One send step (drawing F6):** `lib/club-sponsorship-offer-send.ts` holds every bar (`offerSendCheck`), the email and its
    record (`sendOffer`) and make → send → remove-if-failed (`offerNewDeal`). Offer a deal, Email the offer, Send the link
    again and the batch all use it; the old per-route send is gone; a guard test holds it.
  - **The rows (2A–9A):** `lib/club-sponsorship-offer-again.ts` (pure), read by `lib/club-sponsorship-offer-again-server.ts`;
    the reason's date from `readStandingPaidOn` (`lib/club-sponsorship-deals-server.ts`). Place targets now carry their
    season's id, so last year's season is told apart by id, not name.
  - **The batch:** `app/api/admin/sponsorships/deals/offer-again` (GET the rows; POST the press, at most 100 rows, one press
    per club at a time, each row worked out again at the press and sent on its own).
  - **The screens:** the Deals callout and the empty year's words (`DealsList.tsx`), the window (`OfferAgainWindow.tsx`),
    and 12A's **Offer again…** on an old paid deal's callout, opening the ordinary Offer window filled in
    (`OfferAgainOneWindow` in `OfferDealWindow.tsx`; "Last year: …" under Shows on, "Their last payment: …" under When?).
  - Tests: `tests/unit/board-ready-stage6-offer-again.test.ts` (new); four Part 2 guards in
    `board-ready-stage6-deals.test.ts` moved to the shared step. Stage 6 suites 215 pass; typecheck clean.
  - **Readings the build made where the rulings were silent (owner calls, each a small change to reverse):**
    (a) a team row's "new teams" are teams outside last year's own season (5A says the row waits until the new teams exist);
    (b) a package last day that passed more than a year ago rolls forward a year at a time until it is today or later (4A
    says "a year on"); (c) a package that fills during the press fails that row with "the package is full"; (d) the open
    dispute rule above (/legal's should-fix, recommended); (e) the words the drawing did not draw are marked DRAFT for
    `/marketing` (the no-season waiting words, failure reasons, "no email on file", "Pick a tournament").
  - **Owner call, not built:** apply must-fix 5's typed-date check to every single offer of a business with payments on
    record, not only one opened from 12A (`/legal` recommends yes).
  - **Finish chain, `/simplify` (2026-11-25):** one builder for the rules' input and two shared helpers (the place holders,
    the "Taken: …" sentence); the bar sentence sits with the words; the batch asks the club's checks once. Fixed on the way,
    a Part 2 defect on the production branch: emailing an offer to a business with an email already on file was refused
    ("enter an email"), which also stopped 12A's Send. Typecheck clean, Stage 6 suites 216 pass.
  - **Finish chain, `/review` (high-risk, five lenses, 2026-11-25), fixed with tests:** a press goes in several requests
    inside the host's 30 seconds, sends spaced, each row on its own; a send with no answer is asked once more under the same
    once-only key; 12A's reason leaves when another business is picked, and the server refuses it for a business with no
    payment; a full package's row waits and a limited package ticks only its free places; a past or cleared last day is
    honoured; a lost dispute never dates a reason; deals, ticked items, teams and divisions are read paged; "Send the link
    again" reads everything before the old link stops. Production fixes carry their own test
    (`board-ready-stage6-full.test.ts`). Typecheck clean, 223 Stage 6 tests pass; full suite 41 failures, the hand-off's set.
    Open, for the owner: a freed offer's live link; two rows on one package; a refund made in Stripe's own dashboard (the
    logged plan item); two presses on two servers at once (the per-row same-day check narrows it; closing it needs a migration).
  - **Finish chain, `/marketing` (2026-11-25):** every DRAFT line settled and applied; the drawn words are verbatim. Also
    fixed: more than 100 ticked rows now go in turns. Four points on drawn words go to the owner.
  - **Finish chain, `/ux` at 390 (2026-11-25; headless, the reads answered by the probe `.probe/p4a-ux390.mjs`):** no
    sideways scroll, pickers and date field fit, 2 · 1 · 1 before "Show", the head's ← and Send in the foot. Fixed: the date
    field keeps its "Shows until" name on a phone; "Show" is a 44px target; the callout stands clear of the card below it; a
    long press says how many have gone and to keep the page open. One drawn thing goes to the owner: reasons faded to .55.
  - **Finish chain, `/legal` on the built batch (2026-11-25, the review's "Built, checked" note):** all five must-fixes and
    both should-fixes met. Its one before-ship recommendation is built with tests: a "Do not offer again" the club pressed
    now bars every address that business has on record, at every send. Offer again reads migration 530, so it reaches
    production only after 530. `/accounting` not needed: Part 4a changes nothing charged, invoiced or recorded (the price and
    tax switch follow the existing deal rules).
  - **Finish chain, `/docs` (2026-11-25):** the `club-sponsorships` article has an **Offer again** topic (search words
    include offer again, next year, renew), the Full change in the Packages topic, the dashboard-refund note, and "Do not
    offer again" covering the business.
  - **Finish chain, probe (2026-11-25, `.probe/p4a-api-probe.mjs` on UAT Rep Only, dev, data removed after):** 19 of 19.
    A package sold out in 2025 reads free; a two-row press with a fresh unsubscribe and a one-place package sends and fails
    as expected, nothing made for a failed row; one offer record per email, dated by the latest standing payment; 12A refuses
    a later typed date and a business with no payment; "Do not offer again" follows a changed address; Offer a deal sends to
    the address on file.
  - **Part 4a owner calls RULED 2026-11-25, all 17 as recommended** (owner: "all as recommended, run the seed"), and built:
    1. A team row's "new teams" are teams outside last year's own season. 2. A passed package last day rolls forward a year
    at a time. 3. A full package's row waits, a limited package ticks only its free places, one that fills mid-press fails
    as "the package is full". 4. A payment disputed or lost to a dispute doesn't count. 5. The new words approved.
    6. An earlier year's open offer whose place has gone back takes no answers (its page says "This offer has ended."), and
    the club can't email, re-send, invoice or edit it; ships with the Full fix. 7. Each deal held this year takes one row
    off, so a business with two deals on a package is offered both. 8. "They paid us" on every single offer rests on the
    payments: no later than the latest standing one; refused when payments exist and none stands; no payment at all, as
    typed. 9. A stop (Do not offer again or unsubscribe) covers every address on the business's record. 10. A send with no
    answer after a retry keeps the deal and its record, and says it couldn't be confirmed. 11. A refund made in Stripe's own
    dashboard ships with the help note; the logged fix is built before a club takes a sponsor card payment on production.
    12. Two presses at once on two servers: accepted; closing it needs a migration. 13–17. The result line says "wasn't
    offered", "No offers were sent.", "To give them a link in person, use Offer a deal.", "There's no payment on record that
    counts"; a row that can't go fades its box and name only, never its reason.
  - **Part 4a re-review of those builds (2026-11-25), fixed with tests:** a renewal made before the old deal ended takes
    its row (the build reads "renewal" as anything offered this year, or one running past the old deal and made within 90
    days of its last day); a card payment taken and not recorded keeps the business's page open; a lapsed offer can't be
    edited back. Open: a card page already open can still be paid after an offer lapses (the payment is recorded).
  - **Walk data seeded on dev 2026-11-25:** `scripts/seed-p4a-offer-again-walk.mjs` (re-runnable; `--teams`, `--clean`),
    Dev Club Org.
  - **Walk §566 published 2026-11-25** (https://claude.ai/artifact/NJ1CzUfyXfRo5cSWDcKHWp; source
    `BOARD_READY_STAGE6_P4A_WALK.html`; walks A–D, 37 steps). Final gate: typecheck clean; Stage 6 suites 233 pass; full
    suite 41 failures, the hand-off's set; the API probe 0 failures; the walk's screens read on the restarted dev server.
  - **Walk §566 PASSED 2026-11-25, 37 of 37** (owner paste-back; A 7, B 16, C 7, D 7; no notes).
  - **Committed 2026-11-25** (owner: "yes, make the two commits"): `cc5929057` (the three live fixes) and `efca2e9d3`
    (the rest of Part 4a). Each passed a type check and the sponsorship tests on a clean checkout (232, then 266).
    `cc5929057` builds on Part 3b's card code, so it releases with Part 3b; both need migrations 530–534 on production
    first.
- **Part 4b step 1, the legal close-out: drafted and ruled 2026-11-25** (`/legal`; owner: "all as recommended, yes to
  the spelling change, and commit"). Drafts in `docs/agents/legal/drafts/` (Payments Terms 0.3, Privacy 0.1, Terms and
  Data Terms 0.1); the approval page https://claude.ai/artifact/TcfDR73akZPhvEVRKGgnnv (source
  `BOARD_READY_STAGE6_P4B_POLICY_APPROVAL.html`). Production counts that day (counts only): 0 payout accounts, 0
  agreements, 0 sponsor records. The five calls, as ruled:
  1. The wording of all four documents is approved. Publishing is a new frozen version of each, on the owner's word.
  2. The sentence saying sign-up files and health answers are removed automatically goes in (Privacy §9, Data Terms §11).
  3. The versions publish in the release that carries sponsor card payments and Offer again, one date for all four.
     Count connected clubs that day; if one has agreed to the old Payments Terms, stop (30 days' email notice).
  4. Offer and unsubscribe records stay deleted with the club, as built; a lawyer looks when the owner chooses.
  5. **To build, soon, as its own small fix:** error reports keep the private link of five no-sign-in pages (sponsor,
     team payment, family sign-up status, family invitation, tryout scoring) for 30 days.
  Also ruled: **the e-transfer data change is approved** (dev first, production with the release). Counted 2026-11-25,
  values saved as "E-Transfer": dev 63 ledger entries, 3 team expenses, 1 payment request; production 3 team expenses.
  Other findings for `/plan`: a shown or withdrawn sponsor logo is kept; a club can't delete a business that had a deal
  or its files; the sponsor page's privacy link shows only while its form is open.
- **Part 4b step 2, the e-transfer sweep: built on dev 2026-11-25** (committed 2026-11-25 as two commits, owner: "commit the sweep and the data change as two commits"; walk §569 passed 30 of 30). Every screen, help
  line, demo seed and the shared method name read "E-transfer" at the start of a label and "e-transfer" in a sentence;
  method words inside a sentence are lowercase ("by cheque", as sponsorships and family notices already wrote them);
  `check:spelling` refuses the two old forms. Mig 537 (data only) applied to dev: 27 ledger entries, 3 team expenses and
  1 payment request re-cased (bill payments covered too, none on dev), 7 club lines in closed fiscal years left as typed; applied to production 2026-11-27, after the release was serving.
  Words a person typed (void and undo reasons, a season's how-to-pay text, sent notices) are left alone.
  `/review` 2026-11-25 (four lenses): a bill’s payments now covered by mig 537 (production run AFTER the new code serves);
  a typed reference after "by" stays as typed; "(online, card)" reads lowercase too; tests added. Clean checkout: type
  check clean, the full suite's 50 failures identical with and without the sweep; four money screens clean at 361.
  Walk §569 published: https://claude.ai/artifact/Lnmcr3g9BvxYPspTSgxKpe (30 steps, one casing call).
  - **Walk §569 PASSED 2026-11-25, 30 of 30** (owner paste-back; A 9, B 8, C 6, D 7; no notes). The casing call (every
    method lowercase in a sentence, or only e-transfer) came back not answered: not ruled; the build stands as walked.
- **Part 4b step 3, the old sponsor list column and the help read: committed on dev 2026-11-25** (owner 2026-11-25: "Commit and write the walk").
  - **Column:** nothing reads or writes `org_public_site_content.sponsors` any more: the mapper, the type, the patch
    check, the route, the Public site editor's unused sponsor window and its words and styles are gone, with
    `lib/club-sponsors.ts` and `lib/sponsor-logo-storage.ts` (the last-day rule is now `placeShowing` itself). The logo
    box stays: the sponsor window in Sponsorships draws it. Nothing a person sees changes.
  - **Drop written, held for the release, then applied:** mig 538 went on dev and production together 2026-11-27, after
    the release that carries this code was serving (job 296); the dictionary entry left in `afad17c53`. Counts that day (counts only): production 0 public-site rows; dev 6 rows, 2 with an old list.
  - **Help read:** the whole `club-sponsorships` article checked against the code and corrected (refunds, voids, withdraw,
    the delivery checklist, disputes and bounced refunds, the notifications, the contact-email fallback, the books, search
    words); Budget vs. Actual now names GST/HST collected and remitted. The Public site editor article needed no change.
  - **Review (2026-11-25):** high-risk, four lenses, then the fixed parts again. Applied: the help's overstated cases
    (a card page open, the payment window, bounced refunds, disputes, the refund email, the logo, the offer email), the
    budget Months row, two weakened guards and three dropped checks, a note in mig 538 that mig 525 cannot be re-run
    after it, and the snapshots (watermark #538).
  - **Checks:** type check clean; spelling and dictionary pass; the full suite (18,968 tests) fails 42, all in files it
    does not touch.
  - **Found, not built:** on an emailed deal that is invoiced or paid, **Send the link again** asks "A new link goes to the
    business by email", but nothing is emailed (the new link is made and shown to the club). A card **inquiry** raises the
    sponsor's dispute notification ("the bank is disputing … don't refund") while **Refund** stays offered, because an
    inquiry never blocks one. Not re-checked: the public pages trust a stored logo and link, and the sponsor name, link
    and date rules and the home page's 20 have no test.
- **From that review, a sponsor's logo is never lost to a window left open: committed on dev 2026-11-25** (its own commit;
  owner "Yes", then "Commit and write the walk"). A sponsor window sent the logo it opened with on every save, so a logo that had since changed was
  deleted. Now the window sends the logo only when it changed it and then shows the sponsor's own; a save that leaves it
  alone writes none; a changed address whose file is gone is refused; a failed in-use look-up deletes nothing. Dev
  storage answers correctly for a stored and a missing file. Pinned in `club-stage4d-guard`.
- **Walk §570 published 2026-11-25** (https://claude.ai/artifact/FR713RKu5wxYxopDMDSfW5; walks A–C, 38 steps; no owner calls).
  - **Walk §570 PASSED 2026-11-25, 38 of 38** (owner paste-back; A 12, B 7, C 19; no notes).
- **Four fixes before sponsor card payments go live: build prompt written 2026-11-25** (owner: "yes, write the build prompt
  for the four items"): `BOARD_READY_STAGE6_FIXES_BUILD_PROMPT.md`. Part A, the Stripe-dashboard refund (`/accounting` and a
  drawing first; asks A1–A5). Part B, private links in error reports, "Send the link again" and the card inquiry (calls
  B1–B4, none ruled). Found while writing it: an open or ignored error group keeps a private link past the 30 days the
  privacy policy states, and server errors store the query string too.
  - **Part A: `/accounting` RUN and drawn 2026-11-25; all seven asks RULED A the same day** (owner paste-back). Accounting:
    addendum 2026-11-25 in `docs/agents/accounting/CLUB_SPONSOR_INVOICE_REVIEW.md` (two dates: the books take Stripe's
    refund day, the credit note its issue day; the note is never automatic; sponsorship first, then the fee; no lines after
    a lost dispute). Drawing: https://claude.ai/artifact/59e8zBT9RYsFGFPzwJ4kZX (source
    `BOARD_READY_STAGE6_FIXES_A_DASHBOARD_REFUND_DRAWING.html`; `/design` run before hand-off, its seven must-fixes
    applied). **Ruled:** (1) the books take a dashboard refund by themselves when Stripe says succeeded, dated that day
    (today if its year is closed); the credit note, the business's email and a full refund's outcome wait for the club to
    *Finish the refund* on the deal, with a reason; (2) the deal's state does not move while it waits; finishing a full
    refund asks "It has ended" or "They still owe it" (the accounting review's "owing at once" was offered as B and not
    taken); (3) sponsorship first, the fee only after all of the sponsorship, the fee its own row on the credit note, the
    email drops the "fee isn't part of this refund" line; (4) every changed odd case as drawn (pending counts against what
    can go back and books nothing; pending then failed clears itself; a booked one that bounces takes the shipped bounce
    path; a refund before the landing books after it, never netted, with the sponsor's notice; after a lost dispute no
    lines and a "returned twice" notice); (5) a one-time catch-up records the refunds already sitting as notices, run on
    dev at the build; (6) the Payouts hint and help words as drawn, DRAFT for `/marketing` and `/legal`; (7) a test-mode
    probe of whether FieldLogicHQ's application fee comes back on a refund the club makes itself, before the database
    change. Found while checking the prompt against the code: the connect webhook hears only `refund.created/updated/failed`
    (not `charge.refunded`); a dashboard refund that fails leaves the "refund made in Stripe" notice standing; the early
    family-worded notice DOES block the sponsor one (same subject key, the open-notice unique index); a refund booked after
    a lost dispute reverses the same money twice today.
  - **Part A ask 7 probe RUN 2026-11-25 (test mode, Dev Club Org's test account, `.probe/fixes-a-appfee-refund.cjs`):** a
    $11.30 direct charge with a $0.50 application fee, refunded in full as the connected account with no
    `refund_application_fee`: the application fee's `amount_refunded` stayed 0 and the club's refund balance transaction
    was -$11.30 with no fee back. So the club's Payment processing line never moves on a dashboard refund. Caveat: refunded
    through the API as the account (an Express-dashboard account), not a click in its dashboard; the build's closing probe
    makes the real click.
  - **Migration 542 written 2026-11-25, applied to dev 2026-11-26** (owner: "yes, write 542", then "yes, apply 542 to dev"; applied to production 2026-11-27; `542_a_refund_made_in_stripe.sql`): the refund
    row learns `origin` (app | stripe), Stripe's moment and reason, `fee_part`/`fee_tax_part`/`fee_entry_id`,
    `after_lost_dispute`, `finished_*`, `outcome`, `credit_on`; `reason`/`created_by_name` may be NULL only on a stripe row,
    and a stripe row always carries Stripe's id (so the daily retry never re-asks it). New: `club_sponsor_card_stripe_refund`
    (record/book/fail, keyed on Stripe's id, any order), `club_sponsor_card_refund_finish`, `club_sponsor_card_twice_settle`
    (a won dispute books a "returned twice" refund), the internal `_stripe_refund_lines`. Changed: `_refund_left` and
    `_returned` count the sponsorship part only; `_refund_failed` voids the fee line too. **Proved by a rolled-back dry run
    on dev** (`.probe/fixes-a-542-cases.sql`, on dev's sponsor-paid-fee payment of $1,176.39): pending counts against what is
    left and books nothing; success books $176.99 + $23.01 on the payment's day when Stripe's was earlier; a repeat is
    "already"; finishing refuses an outcome on a part refund and a blank reason, gives C1 dated today and relabels the tax
    line; pending then failed releases it; a failed one never seen is ignored; the rest ($976.39) splits $930.00 + $46.39 fee
    with $112.33 tax over three lines; one cent more is refused; the last one needs an outcome and "ended" withdraws the
    deal; a bounce after finishing voids all three lines and keeps C2; a refund from the deal answers "ours"; after a lost
    dispute nothing books and nothing can be finished, and a later win books it.
  - **542 revised after /simplify and re-applied to dev 2026-11-26** (owner: "yes, make both database changes on dev"): the fee line's column is `fee_refund_entry_id` (the shorter name is a house-league registration's, which its money guard watches; the guard is back as it was), and a refund made in Stripe raises two Needs-attention kinds of its own, `sponsor_refund_to_finish` and `sponsor_refund_twice`, keyed on the refund row (§8 of 542 rebuilds mig 403's three notice indexes; no two open copies existed on dev or production first). Dev was brought in line by renaming the column and re-running the revised 542, proved first by a rolled-back run. The family's "matches no payment we recorded" notice keeps its own meaning and words.
  - **Part A reviewed 2026-11-26:** `/review` (four lenses, then a re-review of the fixes), `/dba` (finding in
    `docs/agents/db/DB_ARCHITECTURE_REVIEW.md`), `/marketing`, `/legal` with an `/accounting` re-check (addenda
    2026-11-26), `/ux` at 390 and `/docs`. Built with it, the two ruled-drawing items that were missing: the 14-day
    "Waiting" line and the wording for the total of several refunds.
  - **Owner rulings from the reviews (2026-11-26):** **"All five"** database fixes (a finish puts a paid deal back to owing
    only when what still stands no longer covers the invoice, the same fault fixed in the older refund from the deal; the
    deal question is asked once per payment; a refund on its way when a dispute is lost or won is judged when it succeeds;
    a bounced "paid back twice" refund reports that nothing was booked); **"Fee first, no note"** ("They still owe it" only
    once everything paid on the payment, the fee included, has been refunded and no earlier refund on it has a credit
    note; money owed again gets no credit note); **"Yes, say it"** (the refund email and the sponsor's page say the invoice
    is still owing); **"Update drafts"** (Payments Terms sponsorship addendum 0.4 and privacy addendum 0.2 written, for the
    owner's approval); and a follow-up **"Apply to dev"** for the already-invoiced case (a deal already reading Invoiced
    owes a fully refunded payment's money too, so no credit note). Dev test data and clearing the stray test notice:
    approved.
  - **Migration 542 revised and applied to dev 2026-11-26**; applied to production 2026-11-27 (its unique index would
    have failed, and the migration rolled back, had duplicate open notices existed there).
  - **Live test on Dev Club Org 2026-11-26**, API refunds standing in for the dashboard click.
  - **Walk §576 published 2026-11-26** (https://claude.ai/artifact/WoaUgqxo7PhCAPxnsTHQu8; walks A–F, 43 steps; 3 owner
    calls). Walk E is where the club's own Stripe dashboard is tried.
  - **Walk §576 PASSED 2026-11-27, 43 of 43** (owner paste-back; no notes). Walk E: the club's own Stripe dashboard offered
    Refund, which closes follow-up (2). **The three calls ruled the same day, as recommended** (owner: "i agree, go ahead
    and build now"): (A) the callout's *Finish the refund* opens the finish question over the payment's window, and Cancel
    lands on that window (**built on dev 2026-11-27**, with its help step; the payment row and the window's own button are
    unchanged); (B) the sponsor page's heading changes, and (C) the processing fee stays owed and is said, both carried
    by the owing-again page rulings below.
  - **Staging, until it runs Part A:** it shares the dev database and can stamp an unfinished Stripe refund as emailed.
  - **Part A follow-ups, for `/plan`** (found 2026-11-26): (1) an email that couldn't send is never retried and can't be
    resent; (2) whether an Express account shows Refund in its dashboard is proved only by the walk; (3) a refund from the
    deal on a card part-payment beside another payment still issues a credit note while reopening the deal; (4) an invoice
    owing again keeps its processing-fee line (owner call in the walk); (5) automatic owing after an earlier credit note
    leaves that note; (6) a bounced fee refund after "They still owe it" leaves the fee in the amount owed; (7) the
    sponsorship and fee split can be wrong if a refund from the deal is still on its way when a dashboard refund arrives;
    (8) the "ends the deal" promise can miss in one two-card case with an unfinished refund; (9) the Copy control beside
    Stripe references is under 44px on phones. Walk calls, besides (4): whether the callout's button opens the payment's
    window or the finish question, and the sponsor page's "Thank you" heading when the invoice is owing.
  - **Sponsor owing-again page DRAWN 2026-11-27, nothing built; five asks RULED all A the same day** (owner
    paste-back). (1) The heading and money lines as drawn; version 2 signs the sum (payment minus, refund plus), from
    the owner's note on the first drawing. (2) The processing fee stays in the amount owed, and the sponsor's page and the
    club's finish window say so. (3) The refund policy stays visible, under a label naming the club. (4) The setup hint
    names sponsors. (5) The lost-dispute state is drawn next. DRAWN the same day (tab "Card reversed"; wording from
    `/legal`); asks 6 (that page as drawn) and 7 (card still offered after a reversal) RULED with the go-ahead.
    **BUILT, reviewed and committed on dev 2026-11-27** (owner: "build now as recommended", then "review and commit"; walk
    §576 calls B and C included; one commit with §576 call A). One
    build call for the undrawn cases: when the lines would not add up (refunded and then reversed, a part refund on a
    payment that still counts, a refund on its way), the card shows only the total and what is owing, lists the refunds
    with no sign, and the line says only that the invoice is still owing. The fee is said only while the whole invoice is
    owed. The type check and unit tests passed; the walk case was read off the local server before the review's fixes.
    `/review` (three lenses) fixed before the commit: no fee line on a revised invoice; no cause named when a voided
    payment, or both a refund and a reversal, are on the deal; no sum while a card payment is received but unrecorded; the
    Payouts help names sponsors. Left open, minor: a double click on *Finish the refund* closes the question again; with
    two unfinished refunds the amber box and the payment's window can pick different ones; the page dates a refund by its
    booking day where the PDF uses Stripe's. Not run: `/docs` for the sponsor page, a walk. The drawing (owner: "agreed, go ahead", to a drawing):
    https://claude.ai/artifact/KtEQWe7voHsFR6tDukRmPo (source
    `BOARD_READY_STAGE6_SPONSOR_OWING_PAGE_DRAWING.html`; `/design` run before hand-off; `/accounting` and `/legal`
    notes dated 2026-11-27). Bears on walk §576's "Thank you" heading and follow-up (4). `/accounting` recommends KEEPING
    the processing fee in the amount owed and saying so. Found on the way, for `/plan`: revising an invoice after "They
    still owe it" keeps the old fee figure, so the PDF and a later receipt still show a fee row inside the new total (the
    page no longer says the fee there).
  - **After the owing-again commit, built on dev 2026-11-27** (owner: "sure"): the double click is fixed (the finish
    question ignores a close in its first half second); the help says what the owing-again page, the fee line, the refund
    policy label and the "They still owe it" choice show; **walk §580 published** (https://claude.ai/artifact/NCUFh7Fd8Tc9pfJs66Zg6g;
    walks A–E, 39 steps; on this computer; made one reversed-card test deal on dev, Walk 580 Reversed Roofing). Found
    while writing it and fixed (owner: "sure"): on a revised invoice the club's finish question named the old processing
    fee; it now names none, as the sponsor's page does. Walk §576's page never showed its three owner calls (its calls
    section stayed hidden), so its paste-back read them unanswered.
  - **Walk §580 PASSED 2026-11-27, 39 of 39** (owner paste-back; no notes).
  - **Part B BUILT on dev 2026-11-26; calls B1–B5 all ruled A 2026-11-25** (owner: "all A"; B5 added from the build's
    census). (B1) Private-link secrets and unsubscribe addresses are removed from error reports and feedback before they
    are stored or logged, every page and route shape, pinned by `private-link-redaction`; dev's 14 reports and 8 groups
    cleaned (recount 0); production held none (counts only). (B2) "Send the link again" reads **Make a new link** whenever
    the press would email nothing, from one plan the page and the press share (`againPlan`); an invoiced or paid deal says
    nothing was emailed; a replaced link's page mentions a newer email only when one went. (B3, B4) A bank only asking
    never reads as a dispute: the sponsor's own notice, family and team titles, chips, copied facts, emails, the closed
    line and the leaving-payments counts; a question that becomes a dispute clears its notice so the dispute's can be
    raised. (B5) A club's own web address passes the pay doors, and Stripe's return survives the forward to it (no club
    web address exists on production or dev; proved by tests). `/review` (four lenses; two small faults fixed from each of
    two, three redactor gaps fixed), `/marketing` (four words changed), `/docs`, walk §572 published
    (https://claude.ai/artifact/JK1NstHfhR75WCKSYa5yjn; walks A–C, 34 steps).
    Committed 2026-11-26 as three commits (owner: "commit now, three commits"): error reports; sponsor links and bank
    questions; paying on a club's own web address, with these records. **Walk §572 PASSED 2026-11-26, 34 of 34** (no
    notes); Part B on production 2026-11-27 (job 296).
  - **Open for the owner from Part B** (2026-11-26): (a) the grouped summary of an error outlives the policy's 30 days —
    `/legal` recommends the daily sweep clear a group's sample after 30 days, with new §4/§8/§9 words
    (`drafts/PRIVACY_POLICY_SPONSORSHIP_ADDENDUM.md` finding 1); (b) a bank's question that the owner ANSWERED and that
    then becomes a dispute leaves the family or team record "answered", raises no notice for the owner, and sends no
    reminder or second email (the database keeps "answered" and the once-only stamps per dispute: `mig 534`; older than
    this change, needs a database change); (c) with the family tier on, "Email me" and "Sign in" on the sign-up page do not
    work on a club's own web address; (d) `/legal`: the next Payments Terms version, §10, should name "an open dispute
    (including a bank's question about a payment)"; nothing blocks the release.
  - **Found by the Part B reviews, not built** (for `/plan`): the platform console's open-dispute figures still count a
    bank's question; the refund timing words still say "card company"; a help line on the cancel window counts differently
    from the window; the forward to a club's own address keeps a query only on the two pay pages; a team paying from a
    club's address comes back on ours; a failed clear could leave no open dispute notice until Stripe's next event; an
    email address written with %40 is not removed from error reports.
- ~~The per-deal "Charge HST" switch carries no words telling a club WHEN to turn it on.~~ **Added 2026-11-22 (owner: "add
  the hint")**, words checked against CRA RC4081 then set in brand voice (`docs/agents/accounting/BOARD_READY_STAGE6_SPONSOR_PAYMENT_FEE_REVIEW.md`
  addendum): the switch's hint reads **"13% for an Ontario address, added to the amount. A sponsorship that shows a name or
  logo is usually not charged tax. Turn this on only if your accountant says this deal is taxable."** The rate sentence
  follows the business's province (e.g. "5% for an Alberta address…"); the same words on a phone; static, never reacting to
  the deliverables (classifying a deal would be tax advice); never call a banner or web placement "advertising" (CRA's
  advertising test names TV, radio and periodicals). Replaces the drawn hint's "Your club is registered for GST/HST."
- Policy text owed with the next versions (`/legal` writes): Privacy §5, §9, §12; Terms §4; Payments Terms §3, §4, §9.
- A tax professional: the province-of-the-buyer rule (ask 9) and whether recognition alone is a supply; a lawyer's eye (no
  gate) on the CASL sender question, the two-year clock and a passed-on fee under Québec law.
- Unblocked by this ruling (§7b item 2): the public tournament pages' sponsors drawing can start.

- [x] Club **sponsorship packages**: name, price, what's included (a list of deliverables: logo on the site, field banner, jersey
  crest, named division), how many are available, and an optional sponsorship document (PDF) to send.
- [x] **Sponsors and deals:** a deal is a sponsor + a package + what it's attached to (the club · a house-league division ·
  a house-league team · a club event · a tournament) + an amount. States: Offered · Form received · Invoiced · Paid ·
  Delivered. (Built without the club-event place, which joins with Stage 5; owner 2026-11-20.)
- [x] **The sponsor link:** a page the business opens without an account. It shows the package, the club's sponsorship form (Stage 4),
  a logo upload, then pay by card (Stripe Connect direct charge, the club is the merchant) or "we'll send a cheque / e-transfer" (recorded by the club).
  A business is not a family, so the 2026-10-31 family-links rule doesn't apply. The tournament team pay link is the
  precedent. `/legal` checks it.
- [x] **Club invoice** PDF and receipt. The coach invoice's no-tax ruling (R2) was about teams. A club may be a GST/HST
  registrant, and a sponsorship with advertising is not a donation. The tax shape researched in §9 needs the owner's
  acceptance before this is drawn (Q8).
- [x] **Delivery checklist:** what they got, ticked as each item is delivered.
- [x] The paid deal feeds the **one sponsor list** (ruled 2026-10-27), so the logo shows where the deal says.
- [x] Money lands in the club books as sponsorship income. Renewal next season: "Offer again" from last year's deals.
- [x] Team sponsorships in the Coaches Portal stay the team's (2026-11-06 ruling). They are not merged or moved.
- [x] **Who pays the card fee** (ruled 2026-11-22, ask 3, `BUSINESS_DECISIONS.md`): a second club-wide choice on the Payouts
  card, separate from the registration one: "The club pays it" (default; the sponsor pays the invoice to the cent, the fee is
  a Payment processing cost) or "The sponsor pays it" (the fee shows as its own line on the invoice and the pay page before
  paying, with the club's GST/HST on it). ~~Owed to the build: whether that line is grossed up.~~ **Answered by the code
  (round 2 finding F13, 2026-11-22):** no gross-up is needed. `onlineFee()` works the fee out on the amount owed, never on
  the charge, and the club receives the charge less that fee; Stripe's extra cents on the larger charge come out of
  FieldLogicHQ's application fee. On the drawing's deal the club receives $1,135.34 and keeps $1,000.00 after $135.34 HST.
- [x] Card payment is built (Part 3b). On production 2026-11-27 (job 296), with migrations 530–534 applied first; online
  payments were already switched on there.
- [x] Migration first; dictionary + snapshots.

### Stage 7 — Camps and clinics (item 6)
- [ ] A camp or clinic is a club event (Stage 5) with sessions, a capacity, a price, a waitlist and a sign-up form (Stage 4).
- [ ] Time is held from permit time through the scheduler, adding a camp program alongside house league.
- [ ] Sign-up and pay reuse the house-league path: no account at sign-up, the "Your sign-up" page for status / pay /
  withdraw (2026-10-31 rules), and placement confirmed by the club.
- [ ] Listed in the club site Events section with a Sign up button. An instructor sees the roster and takes attendance.
- [ ] Accounting: add camps as a revenue category, since the readiness plan excludes it "unless explicitly added". Tax class
  for instruction: the per-program Exempt/Taxable setting from §9 (Q8).
- [ ] Live payment waits on Club Tier Stage 12, as for sponsorships.
- [ ] Migration first; dictionary + snapshots.

**Drawn and RULED 2026-11-24 with Stage 5** (one drawing page; the header, links and asks 1–10 and 19 are under Stage 5).
Asks 11–18, all as recommended (A), as ruled:
11. **Sessions:** a camp has sessions. A session is a run of days (Mon to Fri) or chosen dates (four Tuesdays), with its
    daily time, its own spots and its own price; a new session starts with the last one's. A family picks the sessions for
    each child. One payment per sign-up, not one per session (/accounting: the fixed fee falls on every charge).
12. **Ages, and the camp's form:** Born from and to (years), and Overnight yes or no. The sign-up checks each child's date
    of birth: outside the years the page says who it's for and that child can't be added online; the club can still add
    one by hand. *(C5, 2026-12-17: the child gives a **year of birth**, not a date.)* Every camp form starts with the fixed line "I am this child's parent or legal guardian, or have their
    authority" (never "signed waiver"), and photo permission is an optional yes or no that can't be made required.
13. **Accepting, and the waitlist:** the club accepts on Sign-ups, as in house league, unless it turns on "Accept sign-ups
    while there are spots". A full session takes a waitlist in order. When a spot is left, it is offered to the next child
    and held until a date (3 days by default); one email says so with the Your sign-up link; the family pays or gives up
    the spot, and an unclaimed spot goes to the next. No stored card, no automatic charge. *(C9, 2026-12-17: the family
    reads "Spot offered until …", not "Spot held until …".)*
14. **Paying:** as house league: nothing is owed until the child is accepted; Your sign-up then shows To pay now, by card or
    bank debit once online payments are on, in full or in part. An early-bird price to a date is optional. Until then the
    page says how to pay and the club records it. Who pays the card fee follows the club's registration choice on Payouts.
    Withdrawing is a request; a refund is the club's call. *(2026-12-17: C10, "in part" means a **deposit** the club may
    set per session, then the rest; C11, an unpaid or waitlisted child is withdrawn at once, no request.)*
15. **The instructor:** an instructor is a club person, 18 or older, given sessions. They sign in and see, on a phone, only
    their sessions: name, age, a yes-or-no health note, a Here tick for each day, and the guardian's phone behind one tap.
    Health answers show only where the question is marked "An instructor may see this answer" (off by default), only from
    the day before to the day after the session; each opening is recorded and nothing opens if the record fails. No money,
    email, address, other sessions, download or print. *(C12a, 2026-12-17: a session may also list a **Helper** of any age,
    a name only, with no sign-in. C20: a non-health answer marked for instructors also shows.)*
16. **Keeping a child's answers:** event forms go on the same clock: health and file answers are cleared 90 days after the
    event's last day, and a declined or withdrawn child's 30 days after that. The policy sentence waits until the clean-up
    runs. *(C13, 2026-12-17: a family's own withdrawal clears answers and files **at once**; the paid record keeps the
    child's name for six years after the camp's year.)*
17. **Books and tax:** a new money-in heading, Camps and clinics (Camp and clinic fees, and its own Payment processing),
    each line naming its camp and session, never a child. Each camp is Exempt (default) or Taxable, shown only to a club
    registered for GST/HST, at the rate of the province where it's held, with /accounting's warning words for 15 and older
    and for overnight. A taxable refund issues a credit note, as Stage 6 does.
18. **The receipt:** once a sign-up is paid, Your sign-up offers "Receipt for camp fees": paid by, the child's full name, the
    camp and its dates, day or overnight, the amount net of refunds (card fees apart), the club's name and address, the
    issue date and the issuer, and the club's GST/HST number when taxable. One line leaves the claim to the family and the
    CRA. The link lasts 30 days past the camp; "Email me my link" gives a fresh one at tax time.

**Session 1 DRAWN 2026-12-17** (prompt `BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`): https://claude.ai/artifact/4HZSdZAextbw5hqjNZ2pa2,
source `BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html`. Reviewed before hand-off by `/legal`
(`docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md`), `/accounting`
(`docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md`), `/billing`, `/ux`, `/marketing` and `/design`; their changes are
on the drawing (tab 10). **25 asks, C1 to C25 (C12 split a to d).** Every recommendation is A.
**Junior helpers added to the drawing 2026-12-17** (owner: clubs use high school players at camps): C12a now also covers a
**Helper** of any age, a name on a session with no invite, sign-in or children's information; instructors stay 18 or older
(ruling 15). C12d covers helpers as their own document group.
**RULED 2026-12-17** (owner: "i agree with all of your recommendations, get me the build prompt"): **C1 to C25 all A**, as
drawn (the drawing's ask list holds each one's full words). The shape (C1): the event is the shell; a camp's sessions,
sign-ups and payment record are its own, modelled on house league, paid through the shared online path as a new "camp"
flow; paid events' live code is untouched. Build order (C18): 2 the camp, 3 the sign-up with the clean-up, 4 money, 5 the
instructor and helpers (own release), 6 help and release; **production opens 2 to 4 together** with one policy version.
**Before helpers are built** (Session 5), People must stop filing a teen under their parent's email (/legal "Junior
helpers"; live in People since job 305), planned on its own. **Session 2 (the camp itself, sign-up closed) built on dev
2026-12-18** (database step 660 on dev; held off on production by `lib/camps-open.ts`); the Taxable rate is the club's billing
province for now (owner 2026-12-18), the venue's province owed before Session 4. **Session 2 walk §700 passed 44 of 44 on 2026-12-19.**
Session 3 (the family's sign-up) is written in the build prompt.
**Session 3 rulings (owner 2026-12-19, each the recommended option):** O4, the camp photo answer is cleared with the sign-up
(a photo that counted it fails closed); a child waiting for review HOLDS a spot (as house league); the family's door is the
emailed link now and the app door later; database step 666 applied to dev at his yes. **Session 3 built on dev 2026-12-19**
(both halves; held off on production by `lib/camps-open.ts`). Decisions taken in the second half's build, for the owner to
see on the walk (none changes a ruling): a sign-up's own window from the Sign-ups list (the drawing had none; it shows the
guardian's phone and the answers, health answers only to staff who may read an event's health answers); "To review" in Needs
attention counts each child per session, for camps not over or cancelled; the Sign-ups tab appears once the club has any camp
or clinic (read with the club's brief), and before that the address still opens as its own screen; a camp's page carries a
Questions line with Edit (a camp has no event Sign-up card, so the camp window's "add your own questions on the camp's page"
led nowhere). Walked 2026-12-21: §703 passed 43 of 43. **/legal S3 (2026-12-19, `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S3_REVIEW.md`):
nothing to fix before the walk;** the add window now says the family hasn't ticked the guardian line or the documents. Before
camps open on production: (A1) no staff door opens a family's uploaded camp file yet, and when built it needs a one-hour link,
an audit line and the health readers' gate; (A2) nothing reads the camp photo answer (honour it or stop asking, an owner call);
(A3) a sign-up's window never shows its document ticks; (A4) the camp health question's help doesn't say who reads it (S1 MUST
2); (A5) the clean-up and offer lapse stop while camps are held, so no clean production run can happen before the flip and a
re-shut hold would stop deleting. Owner calls it raised: the guardian phone to every Events opener or only to health readers;
whether reading health answers is logged. The Session 6 policy words are its list B.
**Session 4 rulings (owner 2026-12-21, each the recommended option), before any database step:** (1) the deposit is **per session**,
as C10 ruled (Session 2 had stored one per camp: drift, moved in Session 4); a new session starts with the last one's, and "The
rest is due by" stays one date for the camp. (2) A Taxable camp's prices **include** the tax, as paid events (their ruling 29).
(3) A venue gains an optional **Province**; a taxable camp takes its venue's rate, and with none filled in the club's own billing
province, said in the window, never a block.
**Session 4 (money) built on dev 2026-12-21, committed `81d291871` 2026-12-21 after /simplify and /review** (database steps 667, 668, 669 on dev at the owner's yes; held off on production by `lib/camps-open.ts`; walk **§708** owed). A family pays What's due now or Everything by card or bank debit (the "camp" online flow) or the club's own How to pay; each child gets a versioned "Receipt for camp fees"; the club marks payments received with an amount, answers Ask to withdraw (everything, another amount, nothing back, or no with a note), refunds and marks direct refunds sent; a taxable refund gets a credit note; money lands under Camps and clinics; the paid record keeps the child's name six years. `/legal` S4 and `/accounting` S4 ran before hand-off: the offer email now names the price, the refund policy sits by the pay buttons, the seller line carries the club's address, and the five accounting faults (fee tax on receipts, a repeated credit note number, fee-tax rounding, Mark refunded before the money, a kept pay-page email) were fixed on dev. **Found unassigned: C21** (the reminder before the rest is due) was in no session; **RULED 2026-12-21: into Session 5**; camps are named in the Payments Terms in Session 6's one policy version (owner: "agree with your recommendations"). **Also RULED 2026-12-21** (owner: "agree"): the payer's email stays on the paid record for the life of the club (as paid events; the policy says so); the public camp page shows the club's address and the card-fee line; a Taxable camp in Québec, BC, Manitoba or Saskatchewan is allowed with a warning that only GST is collected, never refused. Both builds are in Session 5. **The six calls /review raised, RULED 2026-12-21** (owner: "agree"): (1) the clean-up keeps the names, contact and the refund's door while money is owed back (health answers and files still go on schedule), Session 5 with `/legal`; (2) who may refund stays as paid events; (3) the receipts link becomes cancellable by a new "Email me my link" (30 days and the full name kept), Session 5; (4) an unpaid camp page's email goes 90 days after it opened (606's clean-up now covers camps), (5) a credit note number is unique per club (paid events already were, mig 584) and (6) money history is never deleted with its parent (NO ACTION keys), all three built into 668 and re-applied on dev the same day. Owed before the flip and the owner questions: the build prompt, "What Session 4 built".
Code facts the census found (2026-12-17, read from the code; the prompt's census held, with these corrections and additions):
- Event sign-up states are coming / not_coming / taken_off / released / ended / saved (mig 625); no accept step, no waitlist.
  `hold_days` is mig 578 (644 added `hold_manual`, "Release spots by hand"); `held_until` sits on the event payment record.
- Event payments are whole-amount ("Part payments can't be recorded."); only a team bill takes several payments (mig 638).
  House league is whole-balance too (the pay route refuses any other amount; Mark received never takes a typed amount).
- **House league has no offer-and-hold:** `league_waitlist_promote` (mig 362, never replaced) places the next child straight to
  Accepted. Rulings 13 and 14 ask for more than "the house-league path" does; the offer and a family's part payment are new
  everywhere.
- Event people carry no date of birth and the sign-up no phone (mig 569); house league stores a full date of birth and an optional
  guardian phone, the phone also shown to the team's house-league coach.
- The event clean-up (mig 644 version) deletes the whole sign-up 90 days after the event, 30 after a cancel; a family's withdrawal
  clears answers at once (mig 589); paid payment records keep the payer for as long as the club exists. A camp receipt naming the
  child would therefore be gone before tax time unless the paid record keeps the name (C13).
- The plan's note that production's clean-up "failed on 48 of 48 runs" is stale: mig 602 fixed it 2026-12-05, on production.
- People (`club_helpers`) is mig 626, not 642/643; no date of birth; no invite to sign in for a hand-added person; roles point at a
  rep team, league team or season only. The house-league coach invite makes no club membership and never meets the one-home-club
  check (`checkCrossOrgJoin`, which blocks only scorekeepers). Attendance exists only for rep teams. Reading one sign-up's health
  answers is not recorded for events or house league (only exports are, fail-closed).
- The photo question is built (mig 559, `lib/club-photo-words.ts`) with an unused camp wording ("Photos that include {child}, at
  {camp}"), so the "no photo question if Stage 7 builds first" condition of E9 no longer applies.
- `club_events.kind` already allows camp, clinic, champs_day (mig 556); `OFFERED_EVENT_KINDS` offers banquet, agm, other; every
  event starts Taxable with no default by kind; no Camps heading exists; our fee record already reserves source `camp` (mig 604);
  the online payment flows are tournament_team, league_signup, sponsorship, event.
- Field time: `club_schedule_slot_events` (mig 562) fits by venue and a day in the event's range; `club_schedule_slot_programs`
  allows house_league only.
- The card-fee payer is one club choice ("Processing fee on registrations") shared by house league and events.
- Paid events' family words already own "held" ("Hold my spots", "Held until"), so the drawing words a camp offer "Spot offered
  until …" (C9 A amends ruling 19's "Spot held until …").
- The plan gate is settled: business decision 2026-11-10 item 3 puts camps and clinics on League Plus and both Club bands with
  no new price, band or key; C17 only confirms it.
Recommendations that would change an earlier ruling if ruled as drawn: C5 A (ruling 12: a year of birth, not a date), C9 A
(ruling 19's offer words), C10 A (ruling 14: a deposit, not any part), C11 A (ruling 14: an unpaid child withdraws at once),
C13 A (ruling 16: a family's withdrawal clears answers at once).

## 6. Architectural decisions (proposed, for the owner)

- **Three foundations, then assembly** (People, Forms, Club events). **Rationale:** items 5–8 share one shape; four
  separate builds would mean four form builders and four payment flows.
- **Matching suggests and the registrar confirms; a friend code is the exact path.** **Rationale:** the "a match is a
  question" ruling, and accuracy without guessing.
- **Coach groups are live queries.** **Rationale:** a hand-kept list goes stale every season.
- **Documents are the club's to define** (owner, 2026-11-10). They can be any type, with a saved file and a custom expiry. **Rationale:** how a club
  manages its documents is its own business; the product's job is access control on the files.
- **Fix, then document.** **Rationale:** a security brief that leaves out known gaps is a defect.
- **Team money stays the team's.** **Rationale:** the 2026-11-06 ruling; club sponsorships are a new club-level book
  beside it.

## 7. Open questions (owner)

- [x] **Q1 Data residency** — RULED 2026-11-10: **not moving.** The board's concern was leaks and data being sold, not
  location (§8).
- [x] **Q2 Documents** — RULED 2026-11-10: generic documents, any type, saved files, custom expiry; the club decides.
- [x] **Q3 Friend requests** — RULED 2026-11-10: the club sets the maximum per child, default 2; admins see honoured /
  not honoured after the draft; parents get no such message.
- [x] **Q3b** — RULED 2026-11-10 ("agree with your recommendations"): the largest keep-together group is 3 children,
  siblings counted. ~~*Not ruled:* whether the club can change it.~~ **Ruled at the Stage 1 drawing 2026-11-10 (A1):
  fixed at 3, not club-set.**
- [x] **Q4 Missing document** — RULED 2026-11-10: **warn, never block**.
- [x] **Q5 Penetration test** — RULED 2026-11-15 (owner): **out of scope at this stage.** The pack leans instead on the security
  already in place and the checks we run (access sweeps, two-step sign-in, the guards the build enforces), stated plainly.
- [x] **Q6 Gates** — RULED 2026-11-10 ("agreed"): §9 as written; `/strategy` logs it.
- [x] **Q7 Ruling D5** — RULED 2026-11-15 (owner): **yes, the club calendar should be able to handle club events.** Stage 5's
  shape below is unchanged; D3 (the club never writes a team's schedule) still stands.
- [x] **Q8 Tax** — RULED 2026-11-10 ("agreed"): the §9 shape.
- ~~Q9 Board proposal scope~~. **Withdrawn (owner 2026-11-10):** the owner sets the priority sequence as the project
  goes, as on every project. The plan recommends, and the owner decides.

## 7b. Execution order (recommended 2026-11-10; the owner sets priority as it goes)

Each build step is drawing (`/design`), then the owner's ruling, then the build, then a walk. Steps in the same wave can run in
parallel.

| # | Step | Wave | Waits on | Drawing? | State (2026-11-16) |
|---|---|---|---|---|---|
| 1 | **0a-1** Third access sweep (report, then fixes on the owner's go) | 1 | nothing | no | **Done:** swept 2026-11-10; fixes A–E committed 2026-11-11, in `release/2026-11-15`. Owner calls left open by the report are still open (§5 Stage 0a) |
| 2 | **Stage 1** Friend requests in the draft | 1 | nothing | yes | **Done:** three parts committed and walked (§510, §516, §518), in `release/2026-11-15` |
| 3 | **0a-2** Two-step sign-in: offered to everyone, club may require (all asks ruled 2026-11-10) | 1 | ~~build waits on Wave 2 Fix A~~ (Fix A committed `3d9b1ec13`) | yes | **Done:** four parts committed and walked (§511, §513, §515, §520), in `release/2026-11-15` |
| 4 | **0a-3** Org delete removes its files · backups written down | 2 | nothing | no | **Half done:** org delete committed `45c134bea` 2026-11-15 (not yet in a release tag). Backups ruled 2026-11-16 (daily is enough); writing down the retention and a first restore rehearsal are owed |
| 5 | **0a-4** Privacy policy + terms published (the legal-pages work in GST/HST Stage 6) | 2 | that plan | no | Not started here (tracked in that plan). Data terms for clubs and the supplier list: not started |
| 6 | **0c** Board pack: brief, diagrams, questionnaire answers, Security page, the public roadmap | 2 | 1, 3, 4, 5 | the page only | Roadmap drawn and ruled 2026-11-16; everything else not started |
| 7 | **Stage 2** Group email to coaches | 2 | 1 (done) | yes | **Drawn 2026-11-16** (https://claude.ai/artifact/WVuNq47ywkxKgmFSYew2eF), asks 1–13 owed; nothing built. The public roadmap carries it as Committed for 2026 only if it is built before the roadmap is first shown (roadmap ask 11) |
| 8 | **Stage 3** The club's people + documents with expiry | 3 | nothing (adds groups to 7) | yes | **Drawn 2026-12-09** (https://claude.ai/artifact/M5rzpXrPnpFrYTiHoxWeHv, after `/legal`, `/design`, `/ux`); **all 18 asks ruled 2026-12-09 as recommended** (§5 Stage 3); build prompt `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md` (four sessions); **Session 1 (the record and the list) built 2026-12-09, walk §653 passed 37/37 2026-12-12** (migration 626 on dev; call 3 built in Session 2); **Session 2 (documents) committed 2026-12-12** (`8e1a9ab2b`, migration 639 on dev), walk §667 passed 35/35 2026-12-14; **Session 3 (reminders, the bulk email, the warning, your own view) built on dev 2026-12-14** (migrations 642 and 643 on dev), walk §675 https://claude.ai/artifact/39JiTUMUSKuVoy5vyXx2z5; Session 4 (the legal close and the release list) next |
| 9 | **Stage 4** Custom forms (house-league sign-up first) | 3 | nothing | yes | **✅ COMPLETE 2026-11-22 (owner's word): Parts 1–3 and 4.P built and walked; the production promote of Parts 1–3 is what remains.** History: **Drawn 2026-11-20** (round 2 after `/legal`, `/ux`, `/design`): https://claude.ai/artifact/THVuyR2zxwU8ezeFti5of9, source `BOARD_READY_STAGE4_FORMS_DRAWINGS.html`; **all 20 asks ruled 2026-11-20 as recommended** (§5 Stage 4); build prompt `BOARD_READY_STAGE4_FORMS_BUILD_PROMPT.md` (three parts) and the tournament fixes `BOARD_READY_TOURNAMENT_QUESTION_FIXES_PROMPT.md` written 2026-11-20; nothing built. **First in the owner's order of 2026-11-20** (prompt `BOARD_READY_STAGE4_FORMS_DRAWING_PROMPT.md`) |
| 10 | **Stage 5** Club events | 3 | ~~Q7~~ (ruled yes 2026-11-15) | yes | **Drawn 2026-11-24** with Stage 7 (https://claude.ai/artifact/RdoaEjuySmXcVLyEQc6RtD); its asks 1–10 and 19 **ruled 2026-11-24, all as recommended** (§5 Stage 5). Round 2, paid events (https://claude.ai/artifact/AZ7sSezJQzbStt7zCiJ2CA), drawn 2026-11-25, **asks 20–33 ruled 2026-11-25, all as recommended**; it builds as Part 4, after the free sign-up and before camps. Round 3, team sign-ups (https://claude.ai/artifact/PYZ1ewhJmPQNBQ1v18v3oB), drawn 2026-11-25, **asks 34–49 ruled 2026-11-25, all as recommended**; it builds as Part 5, after paid events. Not built; no build prompt yet |
| 11 | **Stage 6** Sponsorships | 4 | 9 (10 no longer, owner 2026-11-20: a club event joins later); live card pay waits on Club Tier Stage 12 | yes | Drawn 2026-11-22 (round 1) and all 15 asks ruled the same day (§5 Stage 6); round 2 (the "sponsor pays the fee" case) and the build prompt next. Not built. Sponsors on the public tournament pages wait for this stage (owner 2026-11-20); their drawing can now start |
| 12 | **Stage 7** Camps & clinics | 4 | 9, 10; live card pay waits on Club Tier Stage 12 | yes | **Drawn 2026-11-24** with Stage 5; its asks 11–18 **ruled 2026-11-24, all as recommended** (§5 Stage 7). **Build prompt written 2026-12-17** (owner: "yes, write the build prompt"): `BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 1 a gap drawing (asks C1 onward) against the shipped product, starting with the shape underneath: the code shows events are first come and paid at the press, while camps were ruled accept-first with a waitlist and part payments. **Session 1 drawn 2026-12-17** (https://claude.ai/artifact/4HZSdZAextbw5hqjNZ2pa2): 25 asks C1 to C25, **all ruled 2026-12-17 as recommended (A)**; **Session 2 (the camp itself, sign-up closed) built on dev 2026-12-18** (step 660 on dev); Session 3 (the sign-up) written in the build prompt |
| — | **0d** Continuity message points + `/legal` + write-up | when the owner calls it; **not in the pack (owner 2026-11-16)** | — | no |
| — | ~~**Q5** Penetration test~~ | ruled out of scope 2026-11-15 | — | — |

Why this order:
- Wave 1 has the two things a board will test, safety and the registrar's biggest spreadsheet, and needs nothing else.
- The pack (6) waits for the fixes it describes.
- Group email (7) waits on the sweep (1) because it is a recipient picker.
- People (8) adds groups to it rather than rewiring it.
- The three foundations (8–10) come before the two assemblies (11–12). Sponsorship leads wave 4 on the owner's
  "important" mark.
- 11 and 12 can be built up to the pay button before Stage 12's production switch.

**ORDER RULED 2026-11-20 (owner, "agree", on the recommendation in that session). It replaces wave 3 and 4 above:**
1. **Now, side by side:** draw and build **Stage 4, custom forms** (prompt `BOARD_READY_STAGE4_FORMS_DRAWING_PROMPT.md`);
   **draft the board pack (0c)**, which goes public with the privacy policy, terms and data terms in the Club release (0a-4);
   finish **Club Communications** as already sequenced (it carries Stage 2).
2. **Stage 6, sponsorships,** drawn while Stage 4 is built, then built on it: the sponsor link's questions are a Stage 4
   form (prompt `BOARD_READY_STAGE6_SPONSORSHIPS_DRAWING_PROMPT.md`). It **no longer waits for Stage 5**: "a club event"
   joins its "attached to" choices when events exist. When its drawing is ruled, the public tournament pages' sponsors
   drawing can start (owner 2026-11-20: tournament sponsors wait for this stage).
3. **Stage 5, club events,** then "a club event" is added to sponsorship's choices.
4. **Stage 3, people and documents,** once Club Communications has its coach and board email windows (its reminders and
   groups use them). It needs neither forms nor events, so it can move up if a board's screening question becomes urgent.
5. **Stage 7, camps and clinics,** last: it needs forms, events, permit time and online payments.

Why: three things sit on forms (house-league sign-up, the sponsor link, camp sign-ups), and its first use pays off on its
own; building sponsorships first would build a fixed set of sponsor questions and move them into a form later. Events is
only one of sponsorship's five choices, so sponsorship does not wait for it. Card payment for sponsors and camps stays
off until online payments are switched on in production; everything up to the pay button can ship first.

## 8. Moving production to Canada: effort and cost (researched 2026-11-10, for Q1) — **RULED: NOT MOVING**

> **Owner 2026-11-10:** *"we don't need to move the data, the board did not mention any concern of the data being in the
> US, just wanted to understand the security we have in place to ensure data doesn't leak or is being sold to vendors."*
> Kept below as the record of the estimate, in case it is ever asked again.

Measured read-only on production on 2026-11-10: 5 organizations, **no subscriptions**, 18 sign-ins, a 104 MB database
and 7 stored files (6.6 MB). This is the cheapest the move will ever be.

- **Engineering:** about **25–35 hours**:
  - new Supabase project in ca-central-1 (extensions, auth settings, buckets, realtime): ~3 h;
  - dump/restore rehearsal with password hashes and a parity check: ~5–6 h;
  - file copy plus the 6 stored logo/resource URLs rewritten: ~2 h;
  - project ref swapped in ~2 runtime files and ~25 scripts, Amplify env, Vault secrets, 12 pg_cron jobs replayed: ~3 h;
  - cutover runbook and smoke tests: ~4 h;
  - new Amplify app in ca-central-1 with a DNS move: ~5–8 h;
  - docs and `/legal`: ~2–3 h.
- **Owner's hands-on steps:** create the new project and app in the consoles, copy secrets, and make the DNS change.
- **Downtime:** about 30–60 minutes with writes frozen. **Everyone signs in again once.** Reset and verify links already
  sent stop working, and logos in already-sent emails break unless the old project stays paused for a few weeks as the
  rollback.
- **Cost:** about $10–20 once, for a month of overlap (a second Micro project plus a second Amplify app). **No ongoing
  difference** was found; regional price parity is unconfirmed on the pricing pages.
- **Both Amplify branches move** (one app serves `master` and `dev`). That also fixes today's oddity: the dev app is in the
  USA while the dev database is in Canada. Moving only the database leaves the app in the USA, which adds latency and
  moves nothing a board cares about.
- **What stays in the USA no matter what:**
  - Resend: email content and logs are always US-stored; there is no Canadian region.
  - Stripe: no residency option.
  - The business Gmail and the browser push services.
  - Possibly the server rendering: Amplify's current compute region is not documented; ask AWS before claiming it.

  The honest claim afterwards is **"the database and stored files are in Canada"**, never "all data in Canada".
- **Separate and not customer data:** FieldLogicHQ's own Bookkeeping (Aurora DSQL + S3, us-east-2). It bears on the open
  CRA records-in-Canada question (`docs/agents/accounting/RECORDS_RETENTION_AND_LOCATION.md`). DSQL availability in
  ca-central-1 is unconfirmed. In or out of scope is the owner's call.
- **Law, for the board:** PIPEDA does not forbid storing data abroad; it requires accountability, contracts and telling
  people (OPC transborder guidance). Québec Law 25 requires an assessment before data leaves Québec, *including to other
  provinces*, so Canadian hosting doesn't remove that step for a Québec club. BC dropped its public-body residency rule
  in 2021; Nova Scotia's status is unconfirmed. Both bind public bodies, not vendors.
- **Certifications:** Supabase states SOC 2 Type 2 (supabase.com/security), but the report itself is only available on its
  Team/Enterprise plans; Resend states SOC 2 Type II. Quote what each supplier's page says, nothing more.
- **Execution, if approved:** its own short plan from `/dba` + `/release` (rehearse once on a scratch project).

## 9. Specialist findings (2026-11-10; the gates and the tax shape were accepted by the owner 2026-11-10, Q6 and Q8 in §7)

**Gates (`/strategy` brief):** no new price, band or key.
- **Stage 0 is on every plan, never gated:** a security fix sold as an upgrade is a trust defect.
- **Stages 1–7 ride League Plus + both Club bands,** following the "plan choice follows what an organization runs, never
  an upgrade lever" rulings. The three-plan set already exists in code (the venue-library check), and `/billing` reuses it.
- **Stage 4:** reuse the existing custom-questions gate (Tournament Plus and up). The "I have read" consent tick is
  **never gated**.
- **Stage 6:** sponsor *display* stays with the public site. Decide the owed tournament sponsor-display gate together with
  Stage 6; tournament-only organizers get display only.
- **Drift:** none in prices or keys. The Facts header date is stale. The 2026-10-27 "one sponsor list per org" ruling is
  **not in the Business Decisions Log**, so log it.
- ~~**Open:** who pays the card fee on a sponsor payment (the families-pay default doesn't fit a business).~~ **Ruled
  2026-11-22** (owner, Stage 6 ask 3): a separate club-wide choice for sponsorships, "The club pays it" by default, "The
  sponsor pays it" optional, with the club's GST/HST on the fee line (`BUSINESS_DECISIONS.md` 2026-11-22). Built in Stage 6.

**Tax (product research, not `/accounting`):** `/accounting`'s charter is FieldLogicHQ's own books and excludes a club's
tax. CRA sources were read 2026-11-10.
- **Sponsorship:**
  - A non-profit or charity giving recognition only (logo, banner) is generally *not making a supply*, so no tax.
  - A non-charity non-profit selling real advertising can owe tax if registered.
  - Small suppliers ($50k; charities $250k gross revenue) neither collect nor charge tax.
  - A sponsorship is not a gift, so no donation receipt.
  - **The product needs:** a club setting "registered for GST/HST" with the number (default **no tax**), a per-deal tax
    toggle, the rate by province (never hard-coded 13%), the deliverables listed on the invoice, and never the words
    "donation", "gift" or "tax receipt".
- **Camps and clinics:**
  - Supervised series primarily for children 14 and under are exempt (ETA Sch. V Part VI s.12; CRA GI-037).
  - Overnight camps, and programs primarily for those over 14, are taxable if registered.
  - **The product needs:** a per-program Exempt (default) / Taxable setting and a plain-language warning driven by the age
    range and overnight answer.
- **For house league the same rule gives the club's side:** default exempt, optional taxable switch. ⚠ Corrected
  2026-11-10: this does **not** settle Stage 12's D13, which also asks whether FieldLogicHQ is a platform collector. A
  pointer was added beside D13 in `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md`.
- **ACCEPTED by the owner 2026-11-10** ("agreed"): the tax shape above for sponsorship invoices, camps and house-league
  fees.
- **A professional should confirm:**
  - a given club's registrant status;
  - whether any club sells true advertising;
  - mixed-age leagues and U15+ programs;
  - one-off clinics;
  - Québec and the PST provinces.

## Words for /marketing
> Customer-visible wording written during the build, settled in ONE `/marketing` pass per stage, before the walk.
- [x] The Stage 0c brief as the Security page copy: settled 2026-11-21 (S1), the words and their `/legal` verdicts in `docs/agents/legal/drafts/SECURITY_BRIEF.md` v0.4

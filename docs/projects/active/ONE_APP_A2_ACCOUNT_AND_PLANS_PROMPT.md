# One app — A2 start: "close my account", plans out of the app, and the privacy update

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md"
(or "…Part A only" / "…Part B only": the two parts do not depend on each other and may be two chats).

**The go:** on 2026-12-14 the owner ruled the A0 legal and accounting reads (logged by `/strategy`, top entry of
`docs/agents/strategy/BUSINESS_DECISIONS.md`, "Store app, Stage A0 reads ruled") and asked for this prompt. **Pasting it
is his go for what is written below and nothing else.** The shell (the app project in `C:\flhq-app`), the iPhone half,
the store listings and the family release (R2) wait for their own prompts. Build nothing from them here.

**The dev release he was finishing on 2026-12-14 has landed** (his words that day). Work from `dev`, which now holds the
app behaviour (`ad1ff62f7`); confirm that with `git log` before relying on it.

## Read first, in this order

1. [ONE_APP_PLAN.md](ONE_APP_PLAN.md): §9 "Still open after session 1" (items 1, 6), §10 including the paragraph "A0's
   legal and accounting reads, ruled 2026-12-14", §8.3 (store rules), §13.
2. `docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md` (read it in full: §3 account deletion, §4 "plans not sold here",
   the privacy-form table, the owner-steps list) and `docs/agents/accounting/APP_STORE_ACCOUNTS_AND_FEES.md` (§ on
   Apple 3.1.3(c)).
3. `docs/agents/legal/ACCOUNT_DELETION_AND_RECORDS.md` (the existing finding: fourteen record links block deleting an
   account, four more are refused by a database guard; its recommendation 2 is "close an account").
4. `tests/unit/app-store-no-plans-guard.test.ts` and `lib/app-shell.ts` (how the app is recognised and what already
   hides plans).
5. `CLAUDE.md`, `AGENCY_RULES.md` and `AGENTS.md` bind this work like any other.

**Corrections to what you will read:** the legal read first cited the rule "nothing that names a child leaves the
signed-in product" at `BUSINESS_DECISIONS.md:4291`; it is at `:4544` (the file is fixed). Treat every helper summary,
the two reads included, as a lead: open the lines they cite before building on them.

## What every part here keeps to

- **The rulings are settled** (plan §10, the 2026-12-14 paragraph, and the log entry): nothing of ours is sold inside
  the app; Canadian stores only; Android first; "close my account" is built **before the first Google Play closed-test
  upload**; 18+ is a statement, no age check. A ruling the work makes impossible is an owner question: stop, say what you
  found, recommend. **Disagree out loud, before the work, arguing from what the code does.**
- **Lean flexible** (AGENCY_RULES, 2026-12-07): the flexible option unless a restriction has a stated reason.
- **Opens with a short product-manager summary in the chat before any work** (AGENCY_RULES: what a person sees and does
  differently, the benefit, the role differences), then the plan or task list. Blocking.
- Plain product-owner language to the owner; no file paths or function names in what you say to him.
- One shared branch, `dev`. Explicit pathspecs only, never `git add -A`. **No commit or push without his yes.**
- **Hide an entry point rather than let it dead-end** (CLAUDE.md, coaches portal). Where the app hides a screen, the
  person sees a plain line saying where it is done (the web), never a missing page, and a browser still sees the product
  unchanged.
- Run `npm run check:layout -- --changed` for every screen touched, `npm run verify:changed`, and `npm run typecheck`
  for shared modules. Offer `/review`, `/simplify` (if a new abstraction appears) and `/docs` (a user-facing flow moved)
  once per chunk, as CLAUDE.md says.
- The owner does the browser and phone testing. Give him a checkable walk (the repo's walk format), never a self-report.

## Part A — "Close my account": the plan, the PM brief and the drawing brief (no build)

**The question.** Both stores require a person to delete their account from inside the app (Apple: in the app, not
email-only; Google: in the app plus a public web page that takes the request). Privacy §11 already promises it. Today
only a club's owner can ask to delete an *organization*; nobody can close their own account, and every account is one
people may be named in by a club's records. The owner ruled a **minimal** version, before the first closed-test upload.

**Deliver, in this order:**

1. The PM summary and the questions below, in the chat.
2. A dedicated plan `docs/projects/archive/CLOSE_MY_ACCOUNT_PLAN.md` and a short `CLOSE_MY_ACCOUNT_PM_BRIEF.md` (the
   repo's plan-plus-brief pair), through `/plan`. Add the one-line TODO entry and the board line (replace, never add).
3. A **drawing brief** for the owner's drawing session: the screens at true phone size, drawn from the shipped
   components, run through `/design` before hand-off, published as a Claude Artifact and opened for him. **No code until
   he has drawn and approved.**

**The plan must answer, from the code (census first; delegate the reading to a helper and open what it cites):**

- What "close" does to each kind of account: signed-in family, fan or follower, coach (standalone and club), club staff,
  scorekeeper or official. What is removed (sign-in, contact details, memberships, alert addresses), what stays (a bare
  name only where a club's own record needs a "who"), and the plain screen that says which and why.
- **The club-owner rule.** A club's only owner closing their own account must not silently close the club or strand it:
  recommend a rule (for example: they must hand over or request the club's deletion first) and put it to the owner.
- Which of the fourteen record links and four guard-refused tables an ordinary person's account touches, and how a
  close avoids both an error and an orphan. **Production data: counts and schema only, never rows that hold a person's
  information** (AGENCY_RULES, 2026-11-18). Read data on dev.
- The public page Google needs: a plain address on our site, no sign-in, that takes a request from someone who can no
  longer sign in; what it verifies and how it answers. The words are `/marketing`'s and `/legal`'s; describe what they
  must convey.
- Whether closing takes effect at once or after a short grace period (flexible default: say which, and why), what email
  the person gets, and CASL (`/legal`): a service message, not a promotion.
- Two-step sign-in, the alert addresses held by Firebase (the legal read says they are cleared after 180 days), pending
  payments and money owed, and a coach with a live season.
- Migrations if any (named first, the data dictionary and snapshots in the same unit of work; **dev first, prod is a
  release step**), and the tests that will guard it.

**Owner questions to put, flexible recommended in each:** the club-owner rule; immediate versus grace period; whether a
person with unsettled money may close (recommend: warn, never block, as the coaches portal does for unsettled money).

## Part B — Plans and prices out of the app, and the privacy update

### B1. The plans-not-sold-here cleanup (the build)

Plan §9 "Still open after session 1", item 1: the app is **not fit for Google's closed test** until the A2 surfaces stop
showing plans. The named surfaces are in `tests/unit/app-store-no-plans-guard.test.ts` (the allowlist): the admin and
coach Plan & billing pages and plan panels, upgrade windows and lock lines, the free coach portal's Premium teasers and
explore catalogue, the scope shelf, the tournament-record plan lines, the help page's export-by-plan table, and labels
built from data the check cannot see (the directory's workspace card reads "Club subscription").

- **Census first** (a helper): every surface in the app that names a plan, a price, an upgrade or a lock-by-plan, whether
  the check sees it or not. Return paths with line numbers and which are in the allowlist.
- **Decide per surface, with the owner where it is not obvious:** hide it; or show a plain line saying the plan is
  managed on the web. A club admin who needs to see which plan they have is a real need: the recommendation is to show
  the *fact* (plan name, renewal date) without a price, an upgrade or a call to action, **if** the stores' rules allow it
  (legal read §4, Apple 3.1.3(f): no purchase and no call to action). Put that to the owner as a question with the
  reading from the legal file.
- **The single coach case is in scope** (ruled): a coach on the Premium Coaches Portal sees no way to buy or upgrade
  inside the app on any platform.
- The build check learns every new door and fails when one appears. A browser and the installed web app see the product
  unchanged: prove it with the check, not by assertion.
- **The service worker risk** (plan §9 item 5): the offline helper sits in front of every page on staging and live and
  may drop the app's marker. This part must not make plan pages reachable if it does; call that out and test the
  remedy the plan names, on staging after release, with the owner's phone. Do not enable the helper inside the app.
- **Do not touch the shell** (`C:\flhq-app`). It carries its own version 5 and is waiting on the owner's overnight
  sign-in result.

### B2. The privacy and Terms update (a draft, not a publish)

Through `/legal`, **draft only** into `docs/agents/legal/drafts/` (the product does not render them until the owner
publishes a new version, which is a terms-versioning and re-acceptance matter and his call):

- Privacy: name the app, the alert address and Firebase; correct the push row ("encrypted so only your device can read
  it" is true of web push, not of native alerts); the 180-day clearing; "close my account" once Part A is ruled.
- Data Terms: Firebase Cloud Messaging as a supplier, with its list row and date.
- The store forms' answer table, from the legal file, flagged "fill from the built app, not from the plan".
- Anything that changes what is collected, told or emailed runs the `/legal` review **before hand-off** (CLAUDE.md).

## Hand-off

End each part with: what was done in product-owner language; what he must test and the walk; what was not done and why;
the owner questions still open; which files are uncommitted; and, per CLAUDE.md, the offers (`/review`, `/simplify`,
`/docs`). If this chat creates a new artifact (the drawing), list the first five entries of the cleanup queue
(`docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`) with a delete or keep recommendation each, and open the artifact for him.

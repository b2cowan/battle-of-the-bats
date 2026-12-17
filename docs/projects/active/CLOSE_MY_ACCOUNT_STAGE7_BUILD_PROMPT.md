# Close my account — Stage 7: the words, help, the last review and the walk

Written 2026-12-15 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §8 (the 14 days),
§9.2–9.3 (the 180 days for the phone's alert address), **§11 (the `/legal` list, items a–k)**, the §13 Stage 5, 6 and **7** lines
(the Stage 7 line holds the walk list for Stages 3 B/C, S3-6 to S3-8, 4, 5 and 6), and in §16: the Stage 6 asks, **"Stage 6
reviews"** (fixed, owner asks ruled, Carried) and the `/simplify` note. PM brief:
[CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).

Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0`, Stage 3 `c33ec54a3` / `20d6f707d` / `05eb78386`, Stage 4 `41514a18c` +
`05d1f652e`, Stage 5 `b977dac06`, **Stage 6** migrations `d2bc942d8` (652) and `c7b91f255` (653, both applied to dev 2026-12-15),
code `ab453cabc`, `/simplify` `e486f4d9b`, the staff delete fix `4c7bdd2a1`. Stage 7 builds no screen and no table: it is words,
help, review and the walk.

## What the code and documents already say (verified 2026-12-15; open the lines before you build on them)
- **How a legal document changes** is the header of `lib/legal-documents.ts` (:4-55): a draft in `docs/agents/legal/drafts/`
  with the entry's `draftPath` set (the dev preview reads it), then, on the owner's approval, frozen ONCE as
  `lib/legal-documents/<doc>/<date>.md` with its sha256 registered; `inForceAt` makes a later-dated version take over on its
  date; acceptance is asked again only when `oldestAccepted` moves (a significant change, Terms §18). A frozen file is never
  edited (`tests/unit/legal-documents.test.ts`). The latest of all three is **2026-12-11**: Terms (`:87-116`, `draftPath` null),
  Privacy (`:117-138`), Data Terms (`DATA_TERMS_VERSIONS`, `:54-63`; a Data Terms version exists only at a Terms version date).
- **The Terms gap (ruled 2026-12-15):** Terms 2026-12-11 §8 (`lib/legal-documents/terms/2026-12-11.md`, heading :131) says a plan
  "stays fully active until the end of the period you have already paid for" (:145); the club-move carve-out sits beside it.
  The wipe ends a paid team's plan at day 14 with no refund. **The owner ruled a sentence in the next Terms (and Data Terms)
  version**, modelled on the club-move carve-out: closing your account ends a paid team only you coach, with no refund.
- **The closing section (A6)** is a bullet, "**Closing your account.**", inside §9 "How long we keep information" of the store-app
  privacy draft `docs/agents/legal/drafts/PRIVACY_POLICY_STORE_APP.md` (:436-455), with NOTE A6 (:456: subject to this plan).
  Placeholders: `[address of the request page]` (:437, :599) = `/auth/close-account` (`CLOSE_REQUEST_PATH`,
  `lib/account-close-link.ts:21`); the paid-team/money placeholder (:454); `[where to find it]` (:598, §11). The draft's own
  "Before this can be published" list is at :653-664.
- **`/legal`'s Stage 6 policy MUSTs** (plan §16 "Carried"): drop "wiped for good / can no longer tell whose account"; name the
  kept records (our staff and security logs, the 90-day sent-email log, the closure record, the do-not-email list, Stripe's
  invoices); say two emails "if we can"; fill the paid-team placeholder with S6-3 (plan ended at day 14, no refund, the team
  deleted when nobody else coaches it; money still moving makes it wait) and add an exception to the 365-day bullet; "except
  the records named below"; a do-not-email list sentence; the staff-request tables keep the address (S6-2 correction).
  **Part B2's items** (plan §8, Stage 5 /legal): the one-hour close link in "Our emails to you"; deletion timing (sign-in ends
  at once, details at day 14, backups within 7 days, how long the email log keeps an address); an address typed for no account
  is not stored; **the phone app's alert address: Firebase clears it within 180 days** (close already removes
  `native_push_devices` rows, `lib/account-close-plan.ts:445`); an anchor `#closing-your-account`, and the request page links
  to it (check what the page's "Read more in our Privacy Policy" link points at today).
- **The 13b email's "what stays"** was amended 2026-12-15 to name the kept-by-choice records; the policy must say the same thing.
- **Help:** no article on closing your own account exists (the only hit is a search keyword, `lib/help-content/coaches.tsx:1585`).
  Homes: `coaches.tsx` (account area, e.g. `two-step-sign-in` :290), `org.tsx` (`faq-member-removal-account` :335,
  `two-step-sign-in` :793), `families.tsx`; the store app is named in `house-league.tsx:1922`. Pages to link: the Close account
  card on Sign-in & security, the close page `/account/security/close`, the public page `/auth/close-account` (its emailed link
  lands on `/auth/close-account/confirm`), the undo page `/auth/reopen`.
- **`/legal` records:** `docs/agents/legal/LEGAL_INDEX.md` has Close my account rows for Stage 2, 3 B/C, S3-6 to S3-8 and 4
  (:69-71, :114). **No review file and no index row exist for Stages 5 and 6** (their reviews ran in chat; their results are in
  plan §8 and §16).

## Step 1 — owner asks before work (in chat, flexible option recommended, per AGENCY_RULES 2026-12-07)
1. **Which privacy version carries the closing section.** A6 lives in the store-app draft, which serves the store app's whole
   policy (a separate project's words). *Recommended:* a new Privacy version that adds only the closing section (and the items
   above it needs) to 2026-12-11, so Close my account is not held by the store app's policy; the store-app draft is reconciled
   with it. *Alternative:* serve the whole store-app draft at once (its own open items then gate this release).
2. **The Terms sentence: notice, or accept again.** *Recommended:* `/legal` judges whether it is a significant change under
   §18; if not, a new version with notice only (`oldestAccepted` stays). *Alternative:* everyone accepts again. Include the Data
   Terms at the same date if `/legal` says the club side needs it.
3. **One walk or two.** The walk list (plan §13 Stage 7) covers six stages, past the 20–50 checkbox rule. *Recommended:* two
   walks, each with its own Copy-summary button: (A) handing a team over and the plans you pay for (Stage 3 B/C, S3-6 to S3-8);
   (B) closing, undo, the public page, the wipe and support's line (Stages 4, 5, 6). *Alternative:* one long walk.
4. **The two carried `/legal` SHOULDs** (plan §16 "Carried"): (a) a failed kept-names removal after a club delete is an audit
   line with no retry: *recommended* leave it as is and say so in the plan (club deletes are rare and staff-run); (b) a person
   who signs up again with an address on the do-not-email list and opts in to promotional email: *recommended* their fresh
   opt-in clears the address stop (flexible; it is their new choice). Each needs a ruling before anything is built for it; if
   (b) is ruled yes, it is a small build here or a project line, the owner's call.

Record each ruling in §16 and the PM brief before acting on it.

## Step 2 — the work
- **`/legal` drafts** (it writes; this session applies its words, never its own):
  - the closing section with every item above, and the Terms sentence (and the Data Terms one if needed), as ruled in asks 1–2,
    as drafts with `draftPath` set so the owner can read them on the dev preview;
  - the §11 items (a)–(k): apply or record each result;
  - **one review file** `docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md` that also records the Stage 5 and Stage 6 results
    already in the plan, and **LEGAL_INDEX rows** for Stages 5, 6 and 7.
  - **Freezing** a version is the owner's approval of the words, then a release step: never freeze, register a sha256 or move
    `oldestAccepted` in this stage without the owner's yes on the exact text.
- **`/marketing` check** of every customer-facing word Stage 7 adds (help included): no prices, no plan names.
- **`/docs` help articles:** how to close your account (in the app and on the web, the 14 days, undo, what stays, what
  happens to a team you own or pay for), one home per audience as `/docs` decides, the hub arrays in the `help/page.tsx`
  shells, keywords that find it ("delete my account", "close account", "remove my data"), and `check:spelling`.
- **The walk(s)** as ruled in ask 3: checkable Claude Artifacts per the walk rules (one action per step, exact logins with the
  standard fixture password, words traced to the render branch, a Copy-summary button, no shared fixture closed: every close
  uses a throwaway account made for the walk, as the Stage 6 dev proof did). Each walk needs a ledger entry in
  `docs/projects/active/OWNER_QA_LEDGER.md` (grep for the highest § first; another session may have taken the next number).
  On dev: the close link and the 13b email are in the server log; the nightly job runs by hand with a `run_jobs` login; a
  closure is made due by moving `closed_at` and `purge_after` back together (the CHECK `purge_after > closed_at` refuses
  otherwise).

## Checks and reviews (before hand-off)
- `npm run check:spelling`, `npm run verify:changed`, `tests/unit/legal-documents.test.ts` and the help-content guards the
  change touches (run them, don't guess); `npm run check:layout -- --changed` only if a screen changed (the anchor link).
- **A final `/review` of the whole project** (high-risk: account deletion, Stripe, a nightly job). The scope is the project's
  commits listed above plus Stage 7's. Do not re-review a stage it already reviewed unless the code changed since.
- `/accounting`: the Terms sentence (no refund on an early end; no credit note).
- Plan: tick §13 Stage 7; the asks in §16; the PM brief; the board's close-my-account line (targeted replace, never
  re-stringify; `next` ≤200 characters, others ≤400). The project is then "built before the first closed-test upload".

## Release (recorded, not done here; release timing is the owner's)
Stages 4, 5 and 6 go to production **together**, with the closing section and the Terms sentence served in the same release.
Migrations 650 and 652 before the code; 653 (the schedule) after the route serves; the Play Data safety form answers "offers
account deletion" with the request page's address only once the wipe is live.

## Standing rules
- Production data: counts and schema only, never rows that hold a person's information (AGENCY_RULES 2026-11-18).
- No commit without the owner's yes: ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is `dev`;
  `git show --stat HEAD` after. Other sessions' files sit uncommitted in this working copy: never stage them; in a shared file
  (the board, the ledger, LEGAL_INDEX, the help hub arrays) stage only your own lines. No co-author footer.
- Pushing: check for a release freeze (AGENCY_RULES 2026-12-09) and ask; push only on the owner's yes.
- Every new artifact (a walk) comes with the five oldest cleanup candidates from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`
  (CLAUDE.md); open each published walk for the owner.
- The dev server: leave it running; say a restart is needed if this adds files.
- Speak to the owner in product-owner language.

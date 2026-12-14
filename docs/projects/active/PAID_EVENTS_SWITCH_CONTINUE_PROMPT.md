# Continue: turn paid events on in production (written 2026-12-09, late evening)

Paste this into a new session. It picks up the release session of 2026-12-09, which promoted to production and then
started the paid-events switch. Read it whole before acting; open the cited lines yourself before relying on any claim.

## Where things stand (verified 2026-12-09)

- **Production = `3325233ca`, master job 302 SUCCEED, tag `release/2026-12-09`.** Deployed 203.3 of 230.7 MB. Release
  history: auto-memory `reference_prod_release_history.md` (top entry).
- **Every production migration through 624 is applied**, 605 and 616 included (616 = nightly trophy-answer clean-up cron,
  `19 9 * * *` UTC, read back active). `MANUAL_PROD_STEPS.json` marks them all applied (commit `9398dfa88`).
- **`origin/dev` = `9398dfa88`.** It carries, after the release: the gate's sweep carry-over (`edcaa3f46`), the sweep fixture
  fixes (`b2c629ee7`), the working rules (`9a3390dae`), the 616 record.
- **⚠ Local `dev` in the main folder has DIVERGED from `origin/dev`:** it holds other sessions' unpushed commits (Board
  Ready Stage 3 Session 1 People, Stage 5 Part 5 Session 2 team lists, their records) and ~118 dirty files of theirs. The
  release commits were made from a throwaway `git worktree add --detach <scratch> origin/dev`, copied files in, committed,
  `git push origin HEAD:dev`, then `git worktree remove`. **Do the same for anything you push**, or rebase local dev first
  if the owner says those sessions are done. Never push local `dev` as it stands: its People / Part 5 code needs migrations
  production does not have. Eight files in the main folder are dirty but identical to `origin/dev` (the gate, fixtures,
  rules files); they resolve on the next rebase.
- **Schema-parity baseline holds 33 TEMPORARY items** (`scripts/.schema-parity-baseline.json`) for that unreleased People and
  Part 5 schema on dev. Empty it when those stages release with their migrations. Without it the master build fails.
- **Paid events are OFF:** `PAID_EVENTS_OPEN = false` in `lib/paid-events-open.ts`. All paid code is on production, dark.

## Owner rulings in force (do not re-ask)

- 2026-12-09: **staging opens with the same switch** (one constant, no per-environment value): accepted, it is the owner's
  test bed in step 5.
- 2026-12-09: **our Fees page (platform admin › online payments › fees) is readable by the owner only for now**, like
  Bookkeeping. Today viewing follows area `online_payments`, roles of `find_stripe` (`lib/platform-areas.ts` ~237; page
  check in `app/platform-admin/online-payments/fees/page.tsx` ~24); the record-by-hand door is already super_admin only.
  This is a small code change: make the page super_admin (owner) only, with a guard test.
- 2026-12-09: **"told the club" for a returned fee is LATER**: not needed before the first live payment; needed before the
  first late-payment refund. Until it exists, nothing is claimed on line 107. Record it as an open owner item, build nothing.
- 2026-12-04: no notice email for the policy versions while production has no customers. 2026-12-02 / 12-06 rulings on the
  90-day unpaid-page email, the soften, and the six-year bullet stand.
- 2026-12-09 process rules (AGENCY_RULES): a **release freeze** (no push to `dev` from the release note until the production
  build succeeds; announce it), and each stage runs `check:layout --changed` before committing.

## The plan (owner said "go" to steps 1 and 2; nothing below is done yet)

### Step 1 · /legal's wording fixes to the four drafts (~30 min)

Drafts: `docs/agents/legal/drafts/PRIVACY_POLICY_PAID_EVENTS_ADDENDUM.md`, `DATA_TERMS_PAID_EVENTS_ADDENDUM.md`,
`TERMS_PAID_EVENTS_ADDENDUM.md`, `PAYMENTS_TERMS_EVENTS_ADDENDUM.md`. The third /legal read (2026-12-09) found nothing that
makes a promise false except these. Verify each against the cited code before editing:

1. Payments §6 "Your owners write your refund policy in Settings" is FALSE for a tournament-plan org (they edit it on the
   Payouts card: `lib/refund-words.ts` ~8-10, 42). Say "in Settings (on a tournament plan, on the Payouts card)".
2. Base Payments §7 "If a bank debit fails before it clears … the payer owes the amount again" is untrue for an event
   (spots released, nothing owed: mig 581 ~1151). Add "(for an event, the spots are released and nothing is owed)".
3. The live 12-09 base text still says a sign-up's names AND contact are deleted together at the 90-day date
   (`lib/legal-documents/privacy/2026-12-09.md` ~394-399; `data-terms/2026-12-09.md` ~145-147). The 12-06 must-fix 2 edit
   ("… and the contact except the person who paid") is still not applied in the drafts: apply it.
4. The drafts' headers and "How to read this" name base 2026-12-02; they must build on **2026-12-09** (or the Instagram,
   trophy and sealed-record text drops out). The frozen version gets its own date (the switch's promote day).
5. Data Terms §12 "a notice to your owners": the lost-dispute notice also reaches whoever answers card disputes
   (`lib/online-payment-landing.ts` ~536-542, 2254-2276). Say so.
6. Payments "for six years" → "at least six years" (matches Privacy and mig 604's no-delete).
7. Version labels disagree (headers 0.3, change logs 0.4); Payments "Before" item 1 (the /accounting read) is stale (read
   12-06, no must-fix, D1 not a gate). Tidy both.
8. Data Terms "books show … without the names": say the product writes no names; a typed reference is free text.

Add two short sentences the drafts lack:
- a. **Failed bank debit:** the sign-up is released, but its names and contact stay until event + 90 days, and the payment
  keeps the payer's email and the account's last four (mig 581 ~1151-1152, sweep ~1267; status `returned`, not in 606's set).
- b. **Late payer** (paid after the spots were released or the event cancelled): the online payment keeps the contact's
  email, the last four, a receipt number and the refund row, with no sign-up (mig 581 ~917, 1031-1038).
Put them in Privacy §9 (two sentences) and one line in Data Terms §11. Customer words obey `npm run check:spelling`.

### Step 2 · Build the switch commit, held on dev, NOT pushed (~45 min)

Model it on commit `13edc11dd` (how the 2026-12-09 versions were built: new dated files under `lib/legal-documents/<doc>/`,
registry entries in `lib/legal-documents.ts`, `oldestAccepted` stays '2026-11-22' for a minor change, frozen files are
sha256'd over LF text). Release list of record: `docs/projects/active/BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` §(c)-(e).

- Freeze Privacy + Data Terms + Terms (12-09 text + the paid addenda) as ONE version dated the switch's promote day
  (likely 2026-12-10), and one Payments Terms version (`lib/legal-documents/payments/`) the same day. Never touch the
  2026-12-09 files (frozen on production).
- Set `PAYMENTS_TERMS_VERSION`, `EVENT_TICKETS_TERMS_VERSION` and `PAYMENTS_TERMS_SUMMARY` (/legal's line) to match.
- `PAID_EVENTS_OPEN = true`, in the same commit as the frozen files or the one after them; the owner's explicit yes is
  already given ("go, accept all your recommendations").
- Release the held paid-event help sections (`lib/help-content/held.ts`); offer `/docs` for the wording.
- Release note entry for the switch day via `/marketing` (house style: `lib/release-notes.ts`); propose announce or not
  (the rule: announce only if current customers can use it with no setup; paid tickets need Stripe payouts connected,
  so the likely answer is don't announce; the owner decides).
- Before committing: `tests/unit/paid-events-switch-guard.test.ts` passes and lists every door; a free event is unchanged;
  the house league, tournament team and sponsorship refund suites pass; `npm run verify:changed` on your files only.
- Run `/review` on the switch commit (it changes what we collect and charge: `/legal` and `/accounting` reviews are due
  before hand-off per CLAUDE.md, the /legal one is step 4).

### Step 3 · Production checks, the morning of 2026-12-10 (counts only, never rows)

- The clean-up job's first run on the new code (runs 00:37, 06:37, 12:37, 18:37 UTC; the first after the deploy is
  06:37 UTC = 1:37 a.m. Toronto). Query in `docs/projects/active/BOARD_READY_STAGE5_P4_S6_RELEASE_CHECKLIST.md` §5 step 3.
  Pass: `no_error` true, `errors` 0, `has_unpaid_step` true. **The policy freeze waits on this.** A failure → `/debug`.
- 616's first run (09:19 UTC = 4:19 a.m.): `select status, return_message from cron.job_run_details where jobid = (select
  jobid from cron.job where jobname = 'trophy-answers-clear-nightly') order by start_time desc limit 1` → succeeded.

### Step 4 · /legal re-read at the switch commit, and the count

- `/legal`: a short delta read of the frozen texts against the code at the switch commit (the third read is done).
- `select count(*) from payments_terms_agreements` on production (0 on 2026-12-09) → 0 means no 30-day notice.

### Step 5 · Staging: the owner tries it

Announce the release freeze. Push the held commits to `dev` (via the worktree method above). On staging paid events open in
Stripe test mode; the owner signs up for a priced event with a test card. Give him a short, checkable walk (exact login,
one action per step, a Copy-summary button) per the walk conventions in memory.

### Step 6 · Sweep, gate, promote

- `node scripts/refresh-layout-public-fixtures.mjs` (now also re-dates the house league walk game), then
  `$env:UAT_BASE_URL='https://dev.fieldlogichq.ca'; npm run check:layout -- --with-dark --dump=.probe/release-<date>/warm.json`
  (staging's link secret is now read automatically). Stale staging sign-ins → ask the owner before `auth-setup`.
- `npm run release:gate`. Expect `migrations` red only for the unreleased People / Part 5 dev schema (waive on the owner's
  quoted word, as on 12-09); `manual-steps` should now pass. A records-only commit after the sweep is carried by the gate.
- Show the table, wait for "push", `git push origin origin/dev:master`, tag `release/<date>` after SUCCEED, open the event
  page, sign-up check step, Move window and Your sign-up on production.

## Also owed (not blocking the switch)

- **Records truth-up for the 12-09 promote:** TODO.md, `OWNER_QA_LEDGER.md`, plan headers, the board line in
  `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (Board Ready's line names only 605, 607, 608). Deferred because the other
  sessions have unpushed edits to the same files; do it after they push, or on the owner's word.
- Mark the checklist `BOARD_READY_STAGE5_P4_S6_RELEASE_CHECKLIST.md` section 0 item 3 (release note) and the promote done.
- Fee-record owner items still open (from `/accounting`): the owner's one look at the Fees page; the health-check line for
  missing fee records (watched automation: needs his own yes and its own commit); the accountant's D1, PST/QST and Québec
  questions (not gates).

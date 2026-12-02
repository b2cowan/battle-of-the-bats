# Board Ready · Refund wording per source · Cleanup, review and commit (one session)

> **Written 2026-12-01** (owner: *"give me the cleanup prompt with a commit at the end"*).
> Run it in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_REFUND_WORDING_CLEANUP_PROMPT.md`."*
> Model: Opus (payment code that is live on production, and a migration).
> **The owner's yes to commit is for this work's files only, at the end of this session.** No push, no production.

## What was built

Per-source refund wording with a club default; the words each online payment keeps. Built 2026-11-30, uncommitted.
Read, in order: `BOARD_READY_PLAN.md` "Refund wording per source" (rulings, then "BUILT"),
`BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md`, `docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md`
(M1–M5, the re-check, "Built words"). Drawing: `BOARD_READY_REFUND_WORDING_DRAWINGS.html`.

State at hand-off: migration 580 on dev; `npm test` 20,746 pass with **one failure that predates this work**
(`club-schedule-parts-guard`, on `scripts/seed-generate-walk.mjs`); typecheck clean
(`NODE_OPTIONS=--max-old-space-size=8192`, the default heap runs out); dev fixtures `tests/sql/refund-words-fixture.sql`
9/9 and `club-event-paid-fixture.sql` 18/18. The style checks `check-admin-type`, `check-public-type`,
`check-css-selectors`, `check-dot-joins`, `check-admin-old-look`, `check-index-coverage` and `check-schema-parity`
reported items in files this work didn't touch. Nothing walked in a browser; no layout check.

## Scope: these files and no others

**Another session has been working in this tree** (venues, the field picker, window styles, among others). Re-check
`git status` first; review and commit only what is listed here.

- `app/api/admin/events/paid-setup/route.ts`, `app/api/admin/org-settings/refund-policy/route.ts`,
  `app/api/admin/payouts/route.ts`, `app/api/pay/league/[token]/route.ts`, `app/api/pay/team/[token]/route.ts`,
  `app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts`, `app/api/public/sponsorship/[token]/route.ts`,
  `app/api/public/sponsorship/[token]/pay/route.ts`
- `components/admin/kit/club/`: `DisputeBlock.tsx`, `PayoutsCard.tsx`, `PayoutsCard.module.css`,
  `PayoutsStatusLine.tsx`, `RefundPolicyCard.tsx`, `Settings.module.css`, `SettingsKit.tsx`, `events/PriceBlock.tsx`
- `components/public/`: `ClubEventSignupForm.tsx`, `LeaguePayBlock.tsx`, `PayBlock.tsx`, `PayBlock.module.css`,
  `SponsorDeal.module.css`, `SponsorDealContent.tsx`, `TeamPayContent.tsx`
- `lib/`: `refund-words.ts` (new), `refund-words-server.ts` (new), `club-event-money-server.ts`,
  `club-event-paid-words.ts`, `club-event-signup-server.ts`, `league-pay-facts.ts`, `league-pay-view.ts`,
  `notification-labels.ts`, `online-dispute-read.ts`, `online-payment-dispute.ts`, `online-payment-landing.ts`,
  `online-payment-receipt.ts`, `online-payment-words.ts`, `paid-events-open.ts`, `sponsor-card-server.ts`,
  `sponsor-deal-view.ts`, `sponsor-invoice-email.ts`, `team-pay-facts.ts`, `team-pay-view.ts`
- `lib/help-content/`: `accounting.tsx`, `house-league.tsx`, `org.tsx`, `tournaments.tsx`
- Database: `supabase/migrations/580_refund_words_by_source.sql`, `MANUAL_PROD_STEPS.json`,
  `docs/agents/db/DATA_DICTIONARY.md`, `docs/agents/db/schema-snapshots/*`, `tests/sql/refund-words-fixture.sql`,
  `scripts/seed-refund-words-walk.mjs`
- `tests/unit/`: `refund-words.test.ts` (new), `board-ready-stage6-p3b`, `online-payments-card-dispute-screens`,
  `paid-events-switch-guard`, `team-move-coverage`, `team-pay-address-masked`
- Documents: `BOARD_READY_PLAN.md`, `BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md`, this file,
  `BOARD_READY_REFUND_WORDING_DRAWINGS.html`, `BOARD_READY_REFUND_WORDING_WALK.html`,
  `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`, `OWNER_QA_LEDGER.md`, `docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md`,
  `docs/agents/legal/LEGAL_INDEX.md`, `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`,
  `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (five entries removed 2026-12-01)

## Settled: don't undo these

- The seven drawing rulings and the legal review. The drawing wins over a "Should" it didn't draw.
- A source's words apply only while the Settings card shows that source, and never without a club policy.
- The Refund policy card is no longer behind the paid events switch; the Club events row, words and use stay closed.
- The event check step says "press Hold my spots again" (walk §607 call 2, ruled keep as built 2026-12-01).
- Tournament-plan wording ("beside Pay", the setup window) is unchanged.
- The Payouts server still accepts a policy change; only the screen is read-only where the Settings card shows.
- A sponsor card payment that gets no receipt email: **build nothing here** (walk §607 call 1, ruled 2026-12-01: a receipt with the kept words is its own item, outside this work).
- No frozen legal document changes.

## 1. `/simplify`

Places that may repeat themselves (look, don't assume): the "words changed" refusal in the three checkout routes; the
two pieces of "words on screen" state in the team, house-league and sponsor-invoice pay blocks; `PayBlock`'s
`RefundWords` beside `SponsorDealContent`'s `RefundPolicy`; the save queue in `RefundPolicyCard`.

## 2. `/review` (on the scope above)

Worth hard looks:
- The Refund policy card's saves: order, a failed save, Retry, a box closed while saving. Known and minor, from reading
  the code: emptying the club policy restores the words but can still flash "Saved".
- Reusing an open card page, the lost race included, and pages opened before migration 580 (no words kept).
- The pay facts now read the source words and **throw** if that read fails, so receipts and pay-link emails that load
  those facts can fail with it. Decide that this is right.
- Migration 580's re-created guard, league open and sign-up functions against the bodies they replace (530, 498, 578),
  and old code running against the new database (staging shares dev).
- Pages left open from before the release.

## 3. After fixes

- A changed migration: re-apply to dev (it is re-runnable), refresh snapshots, rerun both fixtures, update the
  dictionary and the production step note.
- A fix that changes a line the walk quotes: update `BOARD_READY_REFUND_WORDING_WALK.html` and republish to
  https://claude.ai/artifact/JNtFCLM87jt59hZ9HXoJmA (pass that URL).
- A fix that changes what a payer is told or what is kept: run `/legal` again.
- Rerun `npm test`, the typecheck and `npm run verify:changed` (report what fails outside this work, don't fix it).
  Restart the dev server if a shared module changed.

## 4. Commit

- On `dev`. Re-check the branch and `git status` immediately before.
- Explicit pathspecs. For a file another session has also edited (check each; likely the board JSON, the QA ledger, the
  plan and the schema snapshots), commit only this work's parts: this work's board change is the Board Ready "stage" and
  "next" lines, its ledger change is section §607. Use a temporary index for a partial commit; never `git add -A`.
- The board line and the plan's build record go in this commit. Update either if the review changed the story.
- `git show --stat HEAD` afterwards: only these files. Don't push.
- Tell the owner: the commit, what the review changed, what is still owed (walk §607; walk E needs `dev` on staging;
  migration 580 before the release that carries the code, after 578; recount production online payments).

# Board Ready · Stage 5 · Part 4 · Session 5 §D: the release list for `/release`

> **Status (2026-12-10): both releases done.** The code went out dark on 2026-12-06 (job 300); the switch release is on production since 2026-12-10 (master job 304, `b52da1fbb`). The list below is the 12-04 plan, kept as written.
> Written 2026-12-04 (build prompt `BOARD_READY_STAGE5_P4_S5_BUILD_PROMPT.md` §D). An exact list, not a summary. Production
> state is from `supabase/migrations/MANUAL_PROD_STEPS.json` and the release history (prod HEAD `08f3642f5`, job 299,
> 2026-12-02); **re-read both on the day**: other projects add entries. Production reads are counts and schema only.
> Nothing here is applied, sent or flipped by this session; each step is the owner's yes.

## Two releases, not one

1. **The next release (any dev code).** Carries the paid-events code DARK (the switch closed) with every migration below
   applied first, and the frozen 2026-12-02 Privacy / Data Terms / Terms version in force with it. Paid events stay closed.
2. **The switch release.** The paid-events policy version and the new Payments Terms frozen and in force, then the one
   commit that makes `PAID_EVENTS_OPEN` true. Only after its preconditions (below) and the owner's yes in the build chat.

## (a) Migrations, on production, in number order, before the release that carries their code

Production has applied through 583 (all on 2026-12-01). Pending, in order (`*` = another project's; it keeps its own
conditions in its `MANUAL_PROD_STEPS.json` note):

| # | Migration | Board Ready's check (COUNT or schema only) |
|---|---|---|
| 584 | money goes back on a club event | BEFORE: `select count(*) from (select org_id, ref from club_event_payments group by 1,2 having count(*) > 1) d` = 0. AFTER: the note's verify (credit notes table, refunds reason check, dispute lock line). Re-creates live payment code (`online_payment_dispute_apply`, six event functions) |
| 585* | club posts its news | its note |
| 586 | a taken-off sign-up keeps its names | **legal gate met by the frozen 2026-12-02 version**, which must be IN FORCE in the same promote (the release renames it to its promote day; never a date production served). AFTER: the note's three `to_regprocedure` / constraint checks |
| 587*, 588* | club news drafts, who confirmed a name | their notes |
| 589 | a family asks to withdraw | **apply ONCE, never re-run** (its backfill is not idempotent; a no-op on production's 0 refund rows). BEFORE: `select count(*) from club_event_refunds` (expect 0). AFTER: the note's verify, incl. the backfill count = 0 |
| 590 | withdraw request in Needs attention | index only; AFTER: both index defs contain `event_withdraw_request` |
| 591* | a sponsor is counted | its note (ships with the 2026-12-02 Privacy version, which carries its sentences) |
| 592 | a paid event moves through one door | BEFORE: `select count(*) from club_event_payments where state in ('paid','clearing')` (expect 0: the `paid_at` backfill is a no-op). AFTER: the note's verify (two triggers, `club_event_moves`, `paid_at`, `club_event_move` signature) |
| 593* | sponsor report sums its counts | its note |
| 594 | paid-event gaps closed | AFTER: the note's verify (`club_event_when_stamp`, one `club_event_withdraw_answer`, `p_expect`, `cutTo`, `clock_timestamp`, anon cannot execute the stamp) |
| 595* | a sponsor can be on an event | its note |
| 596* | team structure (levels, age groups) | ⚠ **no `MANUAL_PROD_STEPS.json` entry on 2026-12-04**: the Team structure project owes one before any promote |
| 597 | a lost dispute after a part refund | AFTER: `select count(*) from pg_proc where proname = 'online_payment_reverse' and prosrc like '%597%'` = 1; one `club_event_withdraw_answer`; ES050 before `if v_q.everyone then` in its definition. Needs no new code; can ride any promote after 594 |

## (b) Live payment code these migrations re-create (safe for every other flow)

- **584:** `online_payment_reverse`, `online_payment_dispute_apply` (one added lock, the event record before its payment),
  the event functions. **597** re-creates `online_payment_reverse` again: only the event arm changes; the league,
  sponsorship and tournament-team arms are 584's verbatim (held by `tests/unit/board-ready-stage5-p4-s5-a2.test.ts`).
- **586:** `club_event_refund_ends_signup`, `club_event_signup_end` (4-argument form dropped, 5-argument defaulted).
- **589:** the refund functions (`_lines`, `_done`, `_undone`, `_open`, `_take_off`, `_answer`, `_marked`),
  `club_event_paid_cancel`, `club_event_refund_from_stripe`, `club_event_payment_undo`.
- **592:** `club_event_refund_done`, `club_event_receipt_body`, `club_event_withdraw_ask`, `club_event_withdraw_answer`.
- **594:** `club_event_signup_place`, `club_event_move`, `club_event_payments_paid_at`, `club_event_withdraw_answer`.
- Proof on dev (2026-12-04, after 597): SQL fixtures card 15/15, refund 10/10, withdraw 14/14, paid 18/18, move 14/14,
  s5-gaps 5/5, taken-off-kept 6/6, a2-review 6/6, refund-words 9/9; unit suites for refunds, disputes, the online-payments
  guard and the move pass (178 + 5). House league, tournament team and sponsorship refunds have no event arm in these
  functions; the release's own full unit run must pass untouched.

## (c) Policies, in force BEFORE the switch

- **Next release:** the frozen 2026-12-02 Privacy / Data Terms / Terms version, renamed to its promote day; minor, no
  notice email (owner 2026-12-02). The 2026-12-01 notice was never sent (`policy_notice_sends` empty, 2026-12-04); whether
  it still goes is the owner's own call.
- **Switch release:** freeze the four drafts (`docs/agents/legal/drafts/*PAID_EVENTS_ADDENDUM.md`,
  `PAYMENTS_TERMS_EVENTS_ADDENDUM.md`, 0.2) into one Privacy + Data Terms + Terms version and one Payments Terms version,
  all dated the switch's promote day; set `PAYMENTS_TERMS_VERSION` and `EVENT_TICKETS_TERMS_VERSION` to that date and
  `PAYMENTS_TERMS_SUMMARY` to `/legal`'s line. No notice email (owner 2026-12-04). **Count on the day:**
  `select count(*) from payments_terms_agreements` — 0 → no 30 days' notice; any → 30 days' email notice first (ruling 11).
- **Preconditions to freeze** (`/legal` review `BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md`):
  1. production's six-hourly clean-up runs clean once (it has reported "retention failed" on 48 of 48 runs since
     2026-11-23; route to `/debug`): `select count(*) from platform_audit_log where action = 'club_form_files_sweep' and
     created_at > <fix day> and new_value::jsonb->>'error' is null` ≥ 1;
  2. a third `/legal` read of the drafts against the code at the switch commit;
  3. the owner call on an unpaid page's email address (Session 3 SHOULD 5: build its 90-day clean-up, or keep the sentence as drafted).

## (d) The switch's one commit

- Separate, reviewed, the owner's explicit yes in the build chat. `PAID_EVENTS_OPEN = true` in `lib/paid-events-open.ts`,
  with the frozen policy files and the two version constants in the same commit or the one before it.
- Before it: `tests/unit/paid-events-switch-guard.test.ts` passes and lists every door; a free event is unchanged; the house
  league, tournament team and sponsorship refund suites pass untouched.
- **GATE (`/accounting`, `docs/agents/accounting/BOARD_READY_STAGE5_P4_S5_SWITCH_ROUND_REVIEW.md`):** ruling 12's per-fee
  record (our own record of each application fee with its province, rate and tax) is NOT built; paid events don't open
  before it unless the owner rules otherwise. It is a Club Stage 12 item.
- ⚠ **Staging:** the switch is one constant with no per-environment value, so once the commit reaches staging, paid events
  open there too (Stripe test mode, dev database). The prompt's "staging keeps its own value" is not what the code does;
  owner call: accept it (useful for a staging check before production), or ask for an environment-aware switch (a design change).

## (e) The layout sweep

Run on staging or a local production build via `UAT_BASE_URL` (never the dev server): the event page (Who's coming with a
Paying row), the sign-up check step, the Move window, Your sign-up with the receipt, at desk and 390.

## (f) The free-events release and the paid code that ships dark

Free club events reached production 2026-12-01 (job 298, `15eee28dc`; Events open by its policy date). Every paid door asks
`paidEventsOpen()` (false on production; the guard test holds it); a priced event refuses sign-up in the database too. The
paid help sections stay held (`lib/help-content/held.ts`). Email me my link answers 404 while closed.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode } from './_source-code.ts';
import { TEAM_RECORD_WORDS as W } from '../../lib/registration-words.ts';

/**
 * Online payments, one standard — Stage 0, money safety (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2, rulings §1 and §1.0).
 * Each block pins one fix so the old behaviour cannot come back unseen.
 */

describe('B1 — no delete for a team with money on its record (A6, S0-1, S0-2)', () => {
  const GUARD = readCode('lib/team-money-guard.ts');
  const TEAMS = readCode('app/api/admin/teams/route.ts');
  const DIVISIONS = readCode('app/api/admin/divisions/route.ts');
  const TOURNAMENTS = readCode('app/api/admin/tournaments/route.ts');

  it('money is any hand payment row whatever its status, and any online payment that took money', () => {
    assert.match(GUARD, /MONEY_STATES = \['clearing', 'paid', 'partly_refunded', 'refunded', 'reversed'\] as const/);
    // A hand row of ANY status counts: no status filter on tournament_team_payments.
    assert.match(GUARD, /from\('tournament_team_payments'\)\.select\('team_id'\)\.in\('team_id', slice\),/);
    // At the delete itself an open page is closed first, and one that would not close counts as money.
    assert.match(GUARD, /if \(!money\.size && closingFor\) \{\s*await closeTeamPayPages\(ids, closingFor\);\s*money = await idsWithMoney\(ids, \[\.\.\.MONEY_STATES, 'open'\]\);/);
  });

  it('the team delete asks before the games guard and again at the delete; no `force` passes it', () => {
    const del = TEAMS.slice(TEAMS.indexOf('export const DELETE'));
    const first = del.indexOf('teamsWithMoney({ teamIds: safeIds })');
    assert.ok(first > 0 && first < del.indexOf("from('games')"), 'money is asked before games');
    assert.ok(!/force[^\n]*teamsWithMoney|teamsWithMoney[^\n]*force/.test(del), 'force never reaches the money check');
    const atDelete = between(del, "teamsWithMoney({ teamIds: ids as string[] }, 'a team delete')", ".from('teams').delete()");
    assert.match(atDelete, /moneyRefusal\(ctx, late, ids as string\[\]\)/);
  });

  it('the division and tournament deletes refuse the same way, closing pages only at the delete', () => {
    assert.match(DIVISIONS, /teamsWithMoney\(\{ divisionId: id \}\);\s*if \(withMoney\.length\)/);
    assert.match(between(DIVISIONS, "teamsWithMoney({ divisionId: id }, 'a division delete')", ".from('divisions').delete()"), /DIVISION_HAS_MONEY/);
    assert.match(between(TOURNAMENTS, "action === 'delete' && id", ".from('tournaments')\n        .delete()"), /teamsWithMoney\(\{ tournamentId: id \}, 'a tournament delete'\)/);
  });

  it('the unguarded team delete in lib/db is gone', () => {
    assert.ok(!/export async function deleteTeam\(/.test(readCode('lib/db.ts')));
  });

  it('says what to do instead, and names the teams', () => {
    assert.equal(W.hasMoney('Rockets'), '“Rockets” has payments on its record, so it can’t be deleted. To take it out of the tournament, Reject it. To give money back, refund it from the team’s payments.');
    assert.match(W.teamsHaveMoney(['A', 'B']), /: “A” and “B”\./);
    assert.match(W.divisionHasMoney(['A']), /because “A” has payments on its record\./);
    assert.match(W.tournamentHasMoney(['A', 'B', 'C', 'D', 'E', 'F', 'G'], false), /“E”, and 2 more have payments on their record\. Archive it instead/);
    assert.match(W.tournamentHasMoney(['A'], true), /It stays archived, off your list\.$/);
  });
});

describe('B3 — what is owed changed closes open pay pages (A7)', () => {
  const WRITERS = [
    'app/api/admin/teams/route.ts',
    'app/api/admin/tournaments/[tournamentId]/registrations/bulk/route.ts',
    'app/api/admin/tournaments/[tournamentId]/registrations/import/commit/route.ts',
    'app/api/admin/divisions/route.ts',
    'app/api/admin/tournaments/route.ts',
    'app/api/admin/tournaments/[tournamentId]/registrations/payments/route.ts',
    'app/api/admin/check-in/route.ts',
    'app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts',
    'app/api/admin/house-league/seasons/[seasonId]/route.ts',
  ];

  for (const file of WRITERS) {
    it(`${file} closes open pay pages after a change to what is owed`, () => {
      assert.match(readCode(file), /\bowedChanged\(/);
    });
  }

  it('the house league registration route calls it for a money press, a status move, a division change and an ending', () => {
    const code = readCode('app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts');
    for (const where of ['a money change', 'a status change', 'a division change', 'a child ended']) {
      assert.ok(code.includes(`'${where}'`), where);
    }
  });

  it('a pay page lives 2 hours and both pay doors use it', () => {
    assert.match(readCode('lib/online-pay-pages.ts'), /PAY_PAGE_LIFE_MS = 2 \* 60 \* 60 \* 1000/);
    for (const file of ['app/api/pay/team/[token]/route.ts', 'app/api/pay/league/[token]/route.ts']) {
      const code = readCode(file);
      assert.ok(code.includes('expiresAt: payPageExpiresAt()'), file);
      assert.ok(code.includes('REUSE_MS = PAY_PAGE_REUSE_MS'), file);
    }
  });
});

describe('B2 — a hand payment waits while a bank debit clears, inside the writers', () => {
  const TEAM = readCode('lib/team-payments-server.ts');
  const LEAGUE = readCode('lib/league-fee-paid.ts');
  it('every tournament writer asks first; no route keeps its own copy', () => {
    for (const fn of ['recordTeamPayment', 'payTeamDue', 'recordSharedPayment']) {
      const body = between(TEAM, `export async function ${fn}(`, '\n}\n');
      assert.match(body, /const clearing = await clearingRefusal\(/, `${fn} asks before it writes`);
    }
    for (const route of ['app/api/admin/tournaments/[tournamentId]/registrations/payments/route.ts', 'app/api/admin/tournaments/[tournamentId]/registrations/shared-payment/route.ts']) {
      assert.doesNotMatch(readCode(route), /\.eq\('status', 'clearing'\)/, `${route} keeps no copy of the check`);
    }
  });
  it('the house league writer refuses a receive while a share clears', () => {
    assert.match(LEAGUE, /if \(move\.kind === 'receive' && await isRegClearing\(target\.regId\)\) return \{ refusal: 'clearing' \};/);
  });
});

describe('B4, B5, S0-4 — the daily job settles stuck refunds and overdue debits on every path', () => {
  const DAILY = readCode('app/api/platform-admin/stripe-fees-daily/route.ts');
  const LANDING = readCode('lib/online-payment-landing.ts');
  it('the job runs the stuck-refund sweep, the waiting send-backs and the overdue debits of every flow', () => {
    assert.match(DAILY, /run\('card_refunds', \(\) => sweepStuckCardRefunds\(now\)\)/);
    assert.match(DAILY, /run\('waiting_send_backs', \(\) => carryOutWaitingDecisions\(\)\)/);
    assert.match(DAILY, /run\('overdue_debits', \(\) => settleOverdueDebits\(\{ all: true \}\)\)/);
    assert.match(DAILY, /run\('event_refunds', \(\) => sweepClubRefunds\(now\)\)/);
  });
  it('a stuck refund is re-sent with its own id, and waits while the switch is off or a dispute is open', () => {
    const sweep = between(LANDING, 'export async function sweepStuckCardRefunds(', '\n}\n');
    assert.match(sweep, /x\.metadata\?\.refund_id === row\.id/);
    assert.match(sweep, /if \(!asking \|\| \(await disputedPayments\(\[op\.id\]\)\)\.size\) \{ waiting\+\+; continue; \}/);
    assert.match(sweep, /refundId: row\.id,/);
  });
  it('an automatic send-back waits while the switch is off', () => {
    assert.match(LANDING, /if \(!onlinePaymentsOn\(\)\) continue;/);
  });
});

describe('B6 — house league reads a payment that never landed the tournament’s way', () => {
  it('a share counts as unrecorded when its payment was paid and never landed, not only when it carries an error', () => {
    const facts = readCode('lib/league-pay-facts.ts');
    const fn = between(facts, 'async function stuckShares(', '\n}\n');
    assert.match(fn, /i\.land_error != null \|\| \(!!op && \(op\.status === 'paid' \|\| op\.status === 'partly_refunded'\) && op\.landed_at == null\)/);
    assert.ok((facts.match(/await stuckShares\(regIds\)/g) ?? []).length >= 2, 'both readers use it');
  });
});

describe('B11 — a part refund shows on the payer’s own page with its own day', () => {
  it('the receipt lists each refund and titles a whole refund by its day and rail', () => {
    const block = readCode('components/public/PayBlock.tsx');
    assert.match(block, /export function receiptTitle\(/);
    assert.match(block, /REFUND_STANDS_WORDS\.refunded\(r\.cents, clubDay\(r\.at\)/); // D21 (Stage 2): its shared home
    for (const page of ['components/public/TeamPayContent.tsx', 'components/public/LeaguePayBlock.tsx']) {
      assert.match(readCode(page), /receiptTitle\(r\)/, `${page} uses the one title`);
    }
  });
});

describe('B15, S0-5 — the fee always goes back on a payment that could not be recorded', () => {
  it('tournament: a paid payment that never landed refunds the fee, whatever the box said', () => {
    const route = readCode('app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts');
    assert.match(route, /const notRecorded = op\.status === 'paid' && !op\.landed_at;/);
    assert.match(route, /feeIncluded: notRecorded \|\| body\.feeIncluded === true/);
  });
  it('house league: the not-recorded refund always includes the fee', () => {
    const route = readCode('app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts');
    assert.match(route, /itemId: share\.itemId, amount: null, feeIncluded: true,/);
  });
});

describe('S0-3 — a team payment landing after the team stopped being accepted is not recorded', () => {
  it('the landing asks, and a staff answer already given lets it land', () => {
    const LANDING = readCode('lib/online-payment-landing.ts');
    const fn = between(LANDING, 'async function teamNoLongerAccepted(', '\n}\n');
    assert.match(fn, /team\.status === 'accepted' \|\| \(answered \?\? 0\) > 0\) return null;/);
    assert.match(LANDING, /const refused = mismatch \?\? await teamNoLongerAccepted\(op\.id, op\.team_id\);/);
  });
});

describe('B7, B8 — event refunds: no refund while the switch is off or the bank disputes the payment', () => {
  const REFUND = readCode('lib/club-event-refund-server.ts');
  const CARD = readCode('lib/club-event-card-server.ts');
  it('every press that may refund asks the one guard before anything is opened', () => {
    const takeOff = between(REFUND, 'export async function refundAndTakeOff(', '\n}\n');
    assert.ok(takeOff.indexOf('onlineRefundRefusal(') > 0 && takeOff.indexOf('onlineRefundRefusal(') < takeOff.indexOf("rpc('club_event_refund_take_off'"));
    const withdraw = between(REFUND, 'export async function answerWithdraw(', '\n}\n');
    assert.ok(withdraw.indexOf('onlineRefundRefusal(') > 0 && withdraw.indexOf('onlineRefundRefusal(') < withdraw.indexOf("rpc('club_event_withdraw_answer'"));
    const cancel = between(REFUND, 'export async function cancelPaidEvent(', '\n}\n');
    assert.ok(cancel.indexOf('onlineRefundRefusal(') > 0 && cancel.indexOf('onlineRefundRefusal(') < cancel.indexOf("rpc('club_event_paid_cancel'"));
  });
  it('the guard reads the switch and the shared dispute check', () => {
    const guard = between(REFUND, 'async function onlineRefundRefusal(', '\n}\n');
    assert.match(guard, /if \(!onlinePaymentsOn\(\)\) return/);
    // Stage 1 Session B (O0-1, ruled 2026-12-11): Cancel goes ahead over a dispute and holds that refund; take off and a yes refuse.
    assert.match(guard, /if \(!cancel && \(await disputedPayments\(ids\)\)\.size\) return \{ ok: false, status: 409, error: S\.disputed \};/);
  });
  it('O0-1: Cancel holds a disputed refund, a win sends it, a loss voids it in the database (mig 634)', () => {
    const cancel = between(REFUND, 'export async function cancelPaidEvent(', '\n}\n');
    assert.match(cancel, /disputed\.has\(r\.online_payment_id\)\) \{/);
    assert.match(cancel, /C\.waitsForDispute\(/, 'the family is told its refund waits for the dispute');
    assert.match(cancel, /!heldForDispute\.has\(o\.signupId\)/, 'its refund email stays unclaimed, so a win tells the family "refunded"');
    const landing = readCode('lib/online-payment-landing.ts');
    const after = between(landing, 'async function afterEventDispute(', '\n}\n');
    assert.match(after, /if \(!camp && !blocksRefund\(d\.status\) && d\.status !== 'lost'\) await sendWaitingRefunds\(op\.id\);/, 'an event\'s waiting refund goes once the bank decides (a camp\'s goes by its own door, Stage 7 Session 4)');
    // /review 2026-12-12: as the sweep does, a refusal after the win still owes the held family its email.
    const send = between(REFUND, 'export async function sendWaitingRefunds(', '\n}\n');
    assert.match(send, /if \(a\) \{ await afterAnswer\(id, a, false\); await emailIfOwed\(id\); \}/);
    const mig = readCode('supabase/migrations/634_a_lost_dispute_voids_an_event_refund_not_sent.sql');
    assert.match(mig, /r\.status IN \('by_hand', 'waiting'\) OR \(r\.status = 'pending' AND r\.stripe_refund_id IS NULL\)/);
  });
  it('the runners themselves wait: the club refund and the late-payment refund ask nothing while off or disputed', () => {
    const run = between(REFUND, 'export async function makeClubRefund(', '\n}\n');
    assert.ok(run.indexOf('onlinePaymentsOn()') > 0 && run.indexOf('onlinePaymentsOn()') < run.indexOf('refundToCard('));
    const late = between(CARD, 'export async function refundLatePayment(', '\n}\n');
    assert.ok(late.indexOf('disputedPayments(') > 0 && late.indexOf('disputedPayments(') < late.indexOf('refundToCard('));
  });
  it('the refusals reuse the other paths’ sentences', () => {
    const words = readCode('lib/club-event-refund-words.ts');
    assert.match(words, /switchOff: 'Online payments aren’t available right now\. Refund it in Stripe\.'/);
    assert.match(words, /Stripe has already taken the money back, and a refund on top would pay the family twice\./);
  });
});

describe('S0-6 — the late event refund keeps our fee, and the club’s one cost line is the whole fee', () => {
  const CARD = readCode('lib/club-event-card-server.ts');
  it('no refund asks Stripe for our fee back, and the club line carries what we kept', () => {
    assert.doesNotMatch(CARD, /refundApplicationFee/);
    assert.match(CARD, /p_our_kept_cents: ourKept/);
    assert.match(CARD, /if \(feeReturn\?\.why === 'none_returned' \|\| feeReturn\?\.why === 'no_fee_on_charge'\) \{ feeReturn\.cents = 0; feeReturn\.note = null; \}/);
    // The second look stays (/review): a refund asked before the change may show its return a few seconds after it settles.
    assert.match(CARD, /const feeReturn = status === 'succeeded' \? await readFeeReturn\(op\) : null;/);
    const mig = readCode('supabase/migrations/631_a_late_event_refund_keeps_our_fee.sql');
    assert.match(mig, /v_line integer := coalesce\(p_stripe_kept_cents, 0\) \+ greatest\(coalesce\(p_our_kept_cents, 0\), 0\);/);
    assert.match(mig, /drop function if exists public\.club_event_late_refund_settle\(uuid, text, text, text, integer\);/);
  });
});

describe('B9 — the bank check reads every line of an event refund and of an event taken back', () => {
  const PAYOUTS = readCode('lib/online-payouts.ts');
  it('a refund’s tickets, fee, tax and cost lines; a taken-back payment’s lines, on a bank return and on a lost dispute', () => {
    assert.match(PAYOUTS, /select\('stripe_refund_id, cost_entry_id, tickets_entry_id, fee_entry_id, tax_entry_id'\)/);
    assert.match(PAYOUTS, /for \(const id of \[r\.tickets_entry_id, r\.fee_entry_id, r\.tax_entry_id, r\.cost_entry_id\]\) push\(refunds, r\.stripe_refund_id, id\);/);
    assert.match(PAYOUTS, /select\('online_payment_id, tickets_entry_id, fee_entry_id, tax_entry_id, reversal_entry_ids'\)/);
    assert.match(PAYOUTS, /for \(const \[op, ids\] of eventTaken\) for \(const id of ids\) push\(reversals, op, id\);/);
    assert.match(PAYOUTS, /\.\.\.\(eventTaken\.get\(d\.online_payment_id\) \?\? \[\]\)/);
  });
});

describe('B17 — back from Stripe, the event page reads a payment only on the link it was paid from', () => {
  const PAGE = readCode('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx');
  it('the record’s sign-up must be the link’s; a cleaned-up one is matched by Stripe’s return address', () => {
    const fn = between(PAGE, 'async function readEventReturn(', '\n}\n');
    assert.ok(fn.indexOf('signupOfLink(token)') > 0 && fn.indexOf('signupOfLink(token)') < fn.indexOf('landCheckoutSession('), 'checked before anything lands or is said');
    assert.match(fn, /if \(!theirs \|\| !sameSignupLink\(theirs, token\)\) return null;/);
    assert.match(PAGE, /readEventReturn\(sp, orgSlug, eventSlug, token\)/);
  });
});

describe('/review fixes (2026-12-11)', () => {
  it('a fee save closes pages only when a fee really moved, and only on this club’s tournament', () => {
    const pages = readCode('lib/online-pay-pages.ts');
    assert.match(pages, /export function feeFieldsMoved\(/);
    assert.match(readCode('app/api/admin/divisions/route.ts'), /if \(writesFees && feeFieldsMoved\(ag, \{/);
    const t = readCode('app/api/admin/tournaments/route.ts');
    assert.match(t, /if \(\(changed \?\? \[\]\)\.length && feeFieldsMoved\(feesBefore as Record<string, unknown> \| null, updates, feeFields\)\)/);
  });
  it('the house league clearing read fails closed; a shared transfer names only its own tournament’s teams', () => {
    assert.match(between(readCode('lib/league-pay-facts.ts'), 'export async function isRegClearing(', '\n}\n'), /if \(error\) throw error;/);
    assert.match(readCode('lib/team-payments-server.ts'), /clearingRefusal\(a\.allocations\.map\(x => x\.teamId\), a\.tournamentId\)/);
  });
  it('one overdue debit that fails never stops the rest; a refund read that fails never breaks a pay page', () => {
    assert.match(readCode('lib/bank-debit-overdue.ts'), /await landCheckoutSession\(op\.stripe_account_id, op\.stripe_checkout_session_id\)\.catch\(/);
    assert.doesNotMatch(readCode('lib/pay-receipt-refunds.ts'), /throw/);
  });
  it('a press refuses on the switch only when money would go to a card now (a clearing debit waits in the runner)', () => {
    assert.match(readCode('lib/club-event-refund-server.ts'), /\.in\('status', \['paid', 'partly_refunded'\]\);/);
  });
});

describe('632 — a tournament refund books the fee going back, recorded or not (/accounting M1)', () => {
  it('the fee line no longer waits for a recorded payment; the Refunds line still does', () => {
    const mig = readCode('supabase/migrations/632_a_team_refund_books_its_fee_unrecorded_too.sql');
    assert.match(mig, /IF v_receipt IS NOT NULL AND v_op\.tournament_id IS NOT NULL THEN\s+v_refund_entry := online_payment_post_out\(v_op\.tournament_id, 'Refunds'/);
    assert.match(mig, /IF v_r\.fee_refunded > 0 AND v_op\.tournament_id IS NOT NULL THEN\s+v_cost := online_payment_post_out\(v_op\.tournament_id, 'Payment processing'/);
    assert.match(mig, /GRANT EXECUTE ON FUNCTION public\.online_payment_refund_land\(uuid, text\) TO service_role;/);
  });
});

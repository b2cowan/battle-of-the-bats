import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import { ONLINE_EMAIL_WORDS, PAYOUTS_WORDS, PAY_LINK_LINE_WORDS, PAY_WORDS, REFUND_BLOCK_WORDS, REFUND_STANDS_WORDS, REFUND_WORDS, TEAM_ROW_WORDS, UNRECORDED_WORDS, payerQuestions } from '../../lib/online-payment-words.ts';
import { TEAM_PAYMENT_WORDS } from '../../lib/registration-words.ts';
import { REFUND_WORDS as EVENT_REFUND_WORDS, WITHDRAW_WORDS, askLine, questionsLine } from '../../lib/club-event-refund-words.ts';
import { PAID_WORDS } from '../../lib/club-event-paid-words.ts';
import { CARD_REFUND_WORDS, END_WORDS } from '../../lib/house-league-money-words.ts';
import { LEAGUE_PAY_WORDS, SIGNUP_LINK_WORDS } from '../../lib/league-pay-words.ts';
import { DEAL_WORDS } from '../../lib/club-sponsorship-deal-words.ts';

/**
 * Online payments, one standard — Stage 2, one vocabulary (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 2, its "Stage 2 kept
 * sentences" table, and the owner's rulings A8 and W1 to W6 of 2026-12-12).
 *
 * Written by Session A to FAIL on the words as they stood, so Session B has a target. Session B adds a row here for each
 * decision it builds; Session C turns the help block green.
 */

const OLD_CARD_TIMING = /5 to 10 business days/;

/** Our OWN plan refunds in platform admin are not A8's (a card refund we make to a club): they keep their figure. */
const ALLOWED = new Set(['app/platform-admin/orgs/[id]/MoneyTab.tsx', 'lib/help-content/platform-admin.tsx']);

const codeFiles = (dir: string) => [...filesUnder(dir, '.ts'), ...filesUnder(dir, '.tsx')].filter((f) => !f.endsWith('.test.ts'));

describe('D12 / A8 — a card refund never promises "5 to 10 business days" again', () => {
  it('no customer-facing words, email or screen says it (Session B)', () => {
    const hits = [...codeFiles('lib'), ...codeFiles('components'), ...codeFiles('app')]
      .filter((f) => !f.startsWith('lib/help-content/') && !ALLOWED.has(f))
      .filter((f) => OLD_CARD_TIMING.test(readCode(f)));
    assert.deepEqual(hits, [], `still says "5 to 10 business days": ${hits.join(', ')}`);
  });

  it('no help article says it, outside our own plan refunds (Session C)', () => {
    const hits = codeFiles('lib/help-content').filter((f) => !ALLOWED.has(f) && OLD_CARD_TIMING.test(readCode(f)));
    assert.deepEqual(hits, [], `help still says "5 to 10 business days": ${hits.join(', ')}`);
  });

  it('the unserved 2026-12-11 Payments Terms say the card company decides; the served versions stay frozen as served', () => {
    const unserved = readSource('lib/legal-documents/payments/2026-12-11.md');
    assert.doesNotMatch(unserved, OLD_CARD_TIMING);
    assert.match(unserved, /Its card company decides when it shows; we cannot say exactly when\./);
    // Never edit a served version: these keep the sentence production agreed to.
    assert.match(readSource('lib/legal-documents/payments/2026-12-10.md'), OLD_CARD_TIMING);
    assert.match(readSource('lib/legal-documents/payments/2026-11-28.md'), OLD_CARD_TIMING);
  });
});

describe('D7 — a refund in progress reads "Refund on its way" (the events form)', () => {
  it('house league: the record pill, the fee cell tail and the corrected-price line', () => {
    assert.equal(CARD_REFUND_WORDS.record.pill.pending, 'Refund on its way');
    assert.equal(CARD_REFUND_WORDS.cell.pending, 'refund on its way');
    assert.equal(CARD_REFUND_WORDS.cell.correctedPending('$20.00', false), 'Price corrected · $20.00 back to the card · refund on its way');
    assert.equal(CARD_REFUND_WORDS.money.toTargetPending(true), 'To the bank account · refund on its way');
  });

  it('tournament team row keeps the card / bank account distinction (L8)', () => {
    assert.equal(TEAM_ROW_WORDS.refundPending(false), 'Refund on its way to the card');
    assert.equal(TEAM_ROW_WORDS.refundPending(true), 'Refund on its way to the bank account');
    assert.equal(TEAM_ROW_WORDS.refundPendingPart('$50.00', false), 'Refund of $50.00 on its way to the card');
  });
});

describe('D14 — a dead link says "This link no longer works", and keeps who to ask', () => {
  it('tournament, house league and sponsorship pay pages', () => {
    assert.equal(PAY_WORDS.error.linkInvalid, 'This link no longer works. Ask the organizer to email you a new one.');
    assert.equal(LEAGUE_PAY_WORDS.error.linkInvalid('Acme FC'), 'This link no longer works. Ask Acme FC to email you a new one.');
    assert.equal(LEAGUE_PAY_WORDS.error.linkInvalid(null), 'This link no longer works. Ask the club to email you a new one.');
    // A sponsor link can be copied and handed over, not only emailed: "for a new one".
    assert.equal(DEAL_WORDS.page.notFound, 'This link no longer works. Ask the club for a new one.');
  });
});

describe('D16 — the fee setting has one label', () => {
  it('the set-up window and the saved card both say "Who pays the processing fee"', () => {
    assert.equal(PAYOUTS_WORDS.before.whoLabel, 'Who pays the processing fee');
    assert.equal(PAYOUTS_WORDS.record.feeEditLabel, 'Who pays the processing fee');
  });
});

// ── Session B (2026-12-12): a row for each decision built ──

describe('D12 staff forms — the payer is named, never "your" in a staff window', () => {
  it('tournament refund window, the unrecorded door, house league subs and sponsorships', () => {
    assert.equal(REFUND_WORDS.goesToCard('Visa ending 4242', false), 'It goes back to the card, Visa ending 4242. The team’s card company decides when it shows.');
    assert.match(UNRECORDED_WORDS.opening({ amount: '$50.00', day: 'Dec 1', bank: false, card: 'Visa ending 4242', bankLast4: null, gone: null }), /The team’s card company decides when it shows\.$/);
    assert.equal(END_WORDS.cardArrives, 'The family’s card company decides when it shows');
    assert.equal(DEAL_WORDS.card.refundTarget('Visa ending 4242'), 'Either way it goes back to the card, Visa ending 4242. The sponsor’s card company decides when it shows.');
    assert.equal(REFUND_BLOCK_WORDS.arrives(false), 'Your card company decides when it shows.');
    assert.equal(REFUND_BLOCK_WORDS.arrives(true), 'It takes about 3 business days to appear.');
  });
});

describe('D13 — one questions line on every path (W6, ruling i)', () => {
  it('a contact is written to; with none the club is named, never "reply to this email"', () => {
    assert.equal(payerQuestions('Acme FC', 'info@acme.ca'), 'Questions? Write to info@acme.ca.');
    assert.equal(payerQuestions('Acme FC', null), 'Questions? Contact Acme FC.');
    assert.equal(ONLINE_EMAIL_WORDS.questions('Acme FC', null), 'Questions? Contact Acme FC.');
    assert.equal(SIGNUP_LINK_WORDS.finishedQuestions('Acme FC', 'info@acme.ca'), 'Questions? Write to info@acme.ca.');
    assert.equal(questionsLine(null, 'Acme FC'), 'Questions? Contact Acme FC.');
    assert.equal(askLine(null, 'Acme FC'), 'contact Acme FC');
    assert.match(PAY_WORDS.error.unrecorded('$50.00', 'Hawks', 'Acme FC', null), /Acme FC will refund it\. Questions\? Contact Acme FC\.$/);
  });
  it('no payment words, email or screen says "reply to this email" for a club with no contact', () => {
    for (const f of ['lib/club-event-refund-words.ts', 'lib/club-event-paid-words.ts', 'lib/online-payment-words.ts', 'lib/league-pay-words.ts']) {
      assert.doesNotMatch(readCode(f), /[Rr]eply to this email/, f);
    }
  });
});

describe('D7, D9, D10, D15 — the record and the pay page', () => {
  it('the tournament team record says Mark received, Date received, How and Still owing', () => {
    assert.equal(TEAM_PAYMENT_WORDS.record, 'Mark received');
    assert.equal(TEAM_PAYMENT_WORDS.recordTitle('Deposit'), 'Mark the deposit received');
    assert.equal(TEAM_PAYMENT_WORDS.paidOn, 'Date received');
    assert.equal(TEAM_PAYMENT_WORDS.how, 'How');
    assert.equal(TEAM_PAYMENT_WORDS.stillDue, 'Still owing');
  });
  it('a refusal for card or bank debit says "online payments"', () => {
    assert.equal(PAY_LINK_LINE_WORDS.cause.notTaking, 'The club isn’t taking online payments right now');
    assert.equal(LEAGUE_PAY_WORDS.mail.payLineOnly, 'Pay online.');
  });
});

describe('D8, D11 for events — keyed on the rail; the How column has its own label', () => {
  it('a returned bank debit and a lost card dispute read differently', () => {
    assert.equal(EVENT_REFUND_WORDS.club.pills.takenBack('bank_debit'), 'Returned by the bank');
    assert.equal(EVENT_REFUND_WORDS.club.pills.takenBack('card'), 'Taken back by the bank');
    assert.equal(EVENT_REFUND_WORDS.mine.takenBackTitle('card'), 'Taken back by your card company');
    assert.match(EVENT_REFUND_WORDS.mine.takenBack(1000, 'Fri, Jun 4', 'Acme FC', 'bank_debit'), /^Your bank returned \$10\.00 on Fri, Jun 4, after it cleared\./);
  });
  it('the How column says "Online, card"; the sentence source stays bare', () => {
    assert.equal(PAID_WORDS.whosComing.howCell.card, 'Online, card');
    assert.equal(PAID_WORDS.whosComing.howCell.bank_debit, 'Online, bank debit');
    assert.equal(PAID_WORDS.whosComing.how.card, 'Card');
  });
});

describe('D21 — the part-refund sentence has one shared home', () => {
  it('the pay pages read it from the online payment words, not the events namespace', () => {
    assert.equal(REFUND_STANDS_WORDS.refunded(2500, 'Dec 1', 7500), 'Refunded $25.00 on Dec 1. Still paid after this refund: $75.00.');
    assert.equal(WITHDRAW_WORDS.mine.refunded, REFUND_STANDS_WORDS.refunded);
    assert.doesNotMatch(readCode('components/public/PayBlock.tsx'), /club-event-refund-words/);
  });
});

describe('L4 — a payment with no address gives its receipt claim back', () => {
  it('releases receipt_emailed_at before returning on a missing payer_email', () => {
    const src = readCode('lib/online-payment-receipt.ts');
    const block = src.slice(src.indexOf('export async function sendOnlineReceiptOnce'), src.indexOf('async function sendLeagueReceipt'));
    assert.match(block, /if \(!op\.payer_email\) \{\s*await supabaseAdmin\.from\('online_payments'\)\.update\(\{ receipt_emailed_at: null \}\)\.eq\('id', op\.id\);\s*return;\s*\}/);
    assert.doesNotMatch(block, /if \(!op\?\.payer_email\) return;/);
  });
});

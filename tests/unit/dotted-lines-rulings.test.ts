import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { billingTestLoader } from './_billing-test-loader.ts';
import { registrationHistory, type PriceChange } from '../../lib/house-league-registrations.ts';
import { CARD_REFUND_WORDS } from '../../lib/house-league-money-words.ts';
import { receivedOf, type LeagueMoneyLine } from '../../lib/league-money.ts';
import type { CardRefund } from '../../lib/league-card-refunds.ts';
import type { LeagueRegistration } from '../../lib/types.ts';
import { SCORE_WORDS } from '../../lib/league-coach-scores.ts';
import { SCHEDULE_EMAIL_WORDS } from '../../lib/league-schedule-words.ts';
import { coachChangeBlocks } from '../../lib/league-schedule-email.ts';
import { htmlToText } from '../../lib/email-plain-text.ts';
import type { EmailWords } from '../../lib/club-schedule-words.ts';

/**
 * TEN DOTTED LINES REDRAWN (owner 2026-12-25; memory/design_decisions.md). The parts with logic: a registration's history and
 * its amount column, the Fee column's three sentences, the score window's words, Open now's last row, and the coach's email.
 */
const TODAY = '2026-06-30';
const reg = (over: Partial<LeagueRegistration> = {}): LeagueRegistration => ({
  id: 'r1', seasonId: 's', divisionId: 'd', playerFirstName: 'Ava', playerLastName: 'Kim', status: 'active', source: 'public_form',
  feeAmount: 275, acceptedAt: '2026-04-02T16:00:00Z', endedAt: null, spotReleased: false, endMoney: null, endMoneyReason: null,
  registeredAt: '2026-04-02T15:00:00Z', ...over,
} as LeagueRegistration);
const line = (over: Partial<LeagueMoneyLine> = {}): LeagueMoneyLine => ({
  id: 'in', regId: 'r1', dir: 'in', amount: 275, day: '2026-04-03', method: 'online_card', status: 'posted', note: null, createdAt: '2026-04-03T15:00:00Z', ...over,
});
const out = (over: Partial<LeagueMoneyLine> = {}) => line({ id: 'out', dir: 'out', amount: 150, day: '2026-06-12', createdAt: '2026-06-12T15:00:00Z', ...over });
const refund = (over: Partial<CardRefund> = {}): CardRefund => ({
  id: 'f1', regId: 'r1', itemId: 'i1', amount: 154.65, feeBack: 4.65, status: 'succeeded', origin: 'app', booked: true, entryId: 'out', inBook: true,
  landError: null, reason: 'club_ended', partialReason: null, sentAnotherWay: false, createdAt: '2026-06-12T15:00:00Z', succeededAt: '2026-06-12T16:00:00Z',
  failedAt: null, reference: 're_1', by: 'Pat', resolvedBy: null, rail: 'card', cardBrand: 'visa', cardLast4: '4242', bankLast4: null, receiptNo: 1,
  paidAt: '2026-04-03T15:00:00Z', share: 275, shareFee: 8, familyPaidFee: true, emailedAt: null, emailFailedAt: null, familyAnswer: null, ...over,
});
const bank: Partial<CardRefund> = { rail: 'bank_debit', cardBrand: null, cardLast4: null, bankLast4: '6789' };
const history = (lines: LeagueMoneyLine[], refunds: CardRefund[] = [], changes: PriceChange[] = [], r = reg()) =>
  registrationHistory(r, lines, changes, TODAY, refunds).map(h => [h.title, h.sub, h.amount]);
const has = (rows: unknown[][], want: unknown[]) =>
  assert.ok(rows.some(r => JSON.stringify(r) === JSON.stringify(want)), `${JSON.stringify(want)} in ${JSON.stringify(rows)}`);

describe('a registration’s History: what happened, a quiet line, the book’s amount', () => {
  const VISA = 'Refund to Visa •••• 4242', ACCOUNT = 'Refund to the account ending 6789';
  it('a refund to the card, by where it has got to, with and without the card fee', () => {
    const one = (over: Partial<CardRefund>) => history([out()], [refund(over)]);
    has(one({ status: 'pending', succeededAt: null }), [VISA, 'On its way, with $4.65 of card fee', -150]);
    has(one({}), [VISA, 'Reached the card, with $4.65 of card fee', -150]);
    has(one({ succeededAt: null }), [VISA, 'With $4.65 of card fee', -150]);
    has(one({ origin: 'stripe_dashboard' }), [VISA, 'Made in Stripe, with $4.65 of card fee', -150]);
    has(one({ amount: 150, feeBack: 0, status: 'pending', succeededAt: null }), [VISA, 'On its way', -150]);
    has(one({ amount: 150, feeBack: 0 }), [VISA, 'Reached the card', -150]);
    has(one({ amount: 150, feeBack: 0, succeededAt: null }), [VISA, null, -150]);
  });
  it('a bank debit’s refund names the account, and its fee is a processing fee', () => {
    has(history([out()], [refund({ ...bank, amount: 150, feeBack: 0 })]), [ACCOUNT, 'Reached the bank account', -150]);
    has(history([out()], [refund(bank)]), [ACCOUNT, 'Reached the bank account, with $4.65 of processing fee', -150]);
    has(history([out()], [refund({ ...bank, status: 'failed', succeededAt: null, failedAt: '2026-06-14T15:00:00Z' })]),
      ['Refund didn’t reach the bank account', '$154.65 to the account ending 6789', null]);
  });
  it('money by hand, a bank return, a void', () => {
    has(history([line({ method: 'cheque' })]), ['Payment received', 'Cheque', 275]);
    has(history([line({ method: null })]), ['Payment received', null, 275]);
    has(history([out({ amount: 50, method: 'cheque' })]), ['Refund', 'Cheque', -50]);
    has(history([out({ amount: 275, returned: true })]), ['Payment returned by the bank', null, -275]);
    has(history([line({ status: 'void' })]), ['Payment voided', '$275.00, marked received by mistake', null]);
  });
  it('a card refund that failed, went another way, or never entered the book has no amount in the column', () => {
    has(history([out()], [refund({ status: 'failed', succeededAt: null, failedAt: '2026-06-14T15:00:00Z' })]), ['Refund didn’t reach the card', '$154.65 to Visa •••• 4242', null]);
    has(history([out()], [refund({ sentAnotherWay: true })]), ['Refund sent another way', '$154.65', null]);
    has(history([], [refund({ entryId: null, inBook: false, amount: 225 })]), [VISA, '$225.00, not on this registration', null]);
  });
  it('a price, and the endings', () => {
    const change = (over: Partial<PriceChange>) => [{ registrationId: 'r1', kind: 'corrected', oldAmount: 275, newAmount: 225, reason: 'Second child discount', changedAt: '2026-05-28T15:00:00Z', ...over } as PriceChange];
    has(history([], [], change({})), ['Price corrected from $275 to $225', 'Second child discount', null]);
    has(history([], [], change({ oldAmount: null, reason: null })), ['Price corrected to $225', null, null]);
    has(history([], [], change({ kind: 'moved', reason: null })), ['Price changed on a move from $275 to $225', null, null]);
    const left = history([line()], [], [], reg({ status: 'withdrawn', endedAt: '2026-06-01T15:00:00Z', endMoney: 'kept', endMoneyReason: 'After the date' }));
    has(left, ['The club kept the $275.00', 'After the date', null]);
    has(left, ['Withdrawn', null, null]);
    has(left, ['Signed up', null, null]);
  });
  it('the amount column adds up to what the book holds, whatever else the history says', () => {
    const lines = [line(), line({ id: 'v', status: 'void', amount: 90 }), line({ id: 'p', status: 'pending', amount: 60 }), out(), out({ id: 'cash', amount: 25, method: 'cash' }), out({ id: 'back', amount: 40, returned: true })];
    const rows = history(lines, [refund(), refund({ id: 'f2', entryId: null, inBook: false, amount: 225 }), refund({ id: 'f3', entryId: 'cash', status: 'failed', succeededAt: null, failedAt: '2026-06-14T15:00:00Z' })]);
    const sum = rows.reduce((n, r) => n + ((r[2] as number | null) ?? 0), 0);
    assert.equal(sum, 60);
    assert.equal(sum, receivedOf(lines));
  });
});

describe('the Fee column’s third line is one sentence', () => {
  const C = CARD_REFUND_WORDS.cell;
  it('for a card and for a bank debit', () => {
    assert.deepEqual([C.corrected('$50', false), C.correctedPending('$50', false), C.correctedFailed('$50', false)],
      ['Price corrected: $50 back on the card', 'Price corrected: $50 on its way to the card', 'Price corrected: $50 didn’t reach the card']);
    assert.deepEqual([C.corrected('$50', true), C.correctedPending('$50', true), C.correctedFailed('$50', true)],
      ['Price corrected: $50 back in the bank account', 'Price corrected: $50 on its way to the bank account', 'Price corrected: $50 didn’t reach the bank account']);
  });
});

describe('the score window', () => {
  it('says only when, in the club’s own time zone, and the side under each team', () => {
    const at = '2026-06-13T17:00:00Z';
    assert.equal(SCORE_WORDS.winSub(at, 'America/Vancouver'), 'Sat, Jun 13, 10:00 a.m.');
    assert.equal(SCORE_WORDS.winSub(at, 'America/Toronto'), 'Sat, Jun 13, 1:00 p.m.');
    assert.deepEqual([SCORE_WORDS.winHome, SCORE_WORDS.winAway], ['Home, your team', 'Away']);
  });
});

describe('Open now’s last row', () => {
  it('names up to three, then two and a count', () => {
    const { restNames } = billingTestLoader({ './ClubMoreRow': { default: () => null, useShowMore: () => ({}) } })('components/public/ClubOpenNowList.tsx') as typeof import('../../components/public/ClubOpenNowList');
    const of = (n: number) => restNames(['A', 'B', 'C', 'D', 'E'].slice(0, n).map(title => ({ title })));
    assert.deepEqual([1, 2, 3, 4, 5].map(of), ['A', 'A and B', 'A, B and C', 'A, B and 2 others', 'A, B and 3 others']);
  });
});

describe('the coach’s copy of a schedule change', () => {
  const load = billingTestLoader({ './supabase-admin': { supabaseAdmin: {} }, '@/lib/supabase-admin': { supabaseAdmin: {} } });
  const { emailHtml } = load('lib/club-schedule-send.ts') as typeof import('../../lib/club-schedule-send');
  const { coachCopyWords } = load('lib/families-email-coaches.ts') as typeof import('../../lib/families-email-coaches');
  const P = '<p style="margin:0 0 0.75rem;">';
  const copy = (over: Partial<Parameters<typeof coachCopyWords>[0]> = {}) =>
    coachCopyWords({ orgName: 'Harbour', audience: 'Orioles', families: 12, subject: 'S', body: '', sender: 'Taylor', coachName: 'Morgan Lee', league: true, ...over });
  const moved = SCHEDULE_EMAIL_WORDS.moved('Orioles vs Twins', 'Thu, Jun 24, 7:30 p.m. · Diamond 1', '6:00 p.m.');

  it('the game in bold, then Now, then Was, each on its own line, in the email and in its plain text', () => {
    const html = emailHtml(copy({ blocks: coachChangeBlocks({ note: [], games: [moved], practices: [] }) }));
    assert.ok(html.includes(`${P}<strong>Orioles vs Twins</strong><br>Now: Thu, Jun 24, 7:30 p.m. · Diamond 1<br>Was: 6:00 p.m.</p>`), html);
    assert.ok(htmlToText(html).includes('Orioles vs Twins\nNow: Thu, Jun 24, 7:30 p.m. · Diamond 1\nWas: 6:00 p.m.'));
  });
  it('a one-line item, a rainout’s note and a practice’s Now and Was are ordinary paragraphs, never bold, in order', () => {
    const cancelled = SCHEDULE_EMAIL_WORDS.cancelled('Rays vs Orioles', 'Sat, Jun 26');
    const lines = ['Fields are soaked.', cancelled, 'Now: Sundays, 6:00 p.m.', 'Was: Sundays, 5:00 p.m.'];
    const html = emailHtml(copy({ blocks: coachChangeBlocks({ note: [lines[0]], games: [cancelled], practices: lines.slice(2) }) }));
    assert.ok(html.includes(lines.map(l => `${P}${l}</p>`).join('')), html);
    assert.ok(!html.includes('<strong>'));
  });
  it('every part is escaped', () => {
    const html = emailHtml(copy({ blocks: [{ title: '<b>A</b> & B', lines: ['Now: <i>x</i>', 'Was: "y"'] }] }));
    assert.ok(html.includes('<strong>&lt;b&gt;A&lt;/b&gt; &amp; B</strong><br>Now: &lt;i&gt;x&lt;/i&gt;<br>Was: &quot;y&quot;'), html);
  });
  it('an email without a block is unchanged: a person’s own words keep their paragraphs, and nothing is added', () => {
    const words = copy({ body: 'First.\n\nSecond line\nand third.' });
    assert.ok(!('blocks' in words));
    const html = emailHtml(words);
    assert.ok(html.includes(`${P}First.</p>${P}Second line<br>and third.</p>`), html);
    const plain: EmailWords = { subject: 'S', greeting: 'Hi,', paragraphs: ['P'], lists: [{ title: 'T', items: ['i'] }], link: null, outro: 'O' };
    assert.equal(emailHtml(plain), emailHtml({ ...plain, blocks: [] }));
    assert.ok(emailHtml(plain).includes(`${P}Hi,</p>${P}P</p><p style="margin:0 0 0.35rem;font-weight:700;">T</p><ul style="margin:0 0 0.75rem;padding-left:1.25rem;"><li>i</li></ul>${P}O</p>`));
  });
});

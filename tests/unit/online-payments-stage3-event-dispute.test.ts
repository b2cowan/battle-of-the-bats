import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode } from './_source-code.ts';
import { DISPUTE_EMAIL_WORDS, DISPUTE_WORDS, disputeTip, eventDisputeFactsText } from '../../lib/online-payment-words.ts';
import { eventPeople } from '../../lib/club-event-card.ts';

/**
 * Online payments, one standard — Stage 3 Session B3, the event dispute block (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md, Ask 1 ruled
 * 2026-12-12; /legal ONLINE_PAYMENTS_STAGE3_SESSION_B3_EVENT_DISPUTE_REVIEW.md). What it pins: who may copy an event's facts
 * (whoever opens Events, and the owner); what the copied text may hold (the sign-up and its reference, the record's kept words,
 * the refunds made; never "receipt", never anyone coming); the block and chip on a disputed sign-up in Who's coming; no family
 * email; the owner's dispute email opening THAT sign-up (D5).
 */

const ROUTE = 'app/api/admin/events/[eventId]/signups/route.ts';
const READ = 'lib/online-dispute-read.ts';
const WHOS = 'components/admin/kit/club/events/WhosComing.tsx';
const BLOCK = 'components/admin/kit/club/DisputeBlock.tsx';
const LANDING = 'lib/online-payment-landing.ts';

const base = {
  test: false, ref: 'EV-4821', amount: '$95.00', paidDay: 'Dec 2, 2026', cardLast4: '4242', inquiry: false,
  signedUpDay: 'Dec 2, 2026', contactName: 'Ana Ruiz', contactEmail: 'ana@example.ca',
  eventName: 'Winter Skills Clinic', eventDay: 'Jan 10, 2027', people: '2 adults, 1 child', club: 'Kestrel Bay SC',
  refundPolicy: 'Full refund until 7 days before.', refundFixedLine: 'If Kestrel Bay SC cancels or moves this event, it refunds what you paid.',
  copyEmailedDay: 'Dec 2, 2026', refunds: [] as Array<{ amount: string; day: string; byHand: boolean }>, clubEmail: 'hello@kestrel.ca',
};

describe('the event read’s permissions', () => {
  it('Who’s coming attaches disputes behind the Events door, Copy for whoever refunds event payments', () => {
    const route = readCode(ROUTE);
    assert.match(route, /requireEvents\(req\)/, 'the read is the Events door’s');
    assert.match(route, /readSignupDisputes\(\{/);
    assert.match(route, /canCopy: canRefundEventOnline\(\{ role: ctx\.role, capabilities: ctx\.capabilities \}, ctx\.org\)/,
      'Copy the facts follows the event refund rule (whoever opens Events)');
    assert.match(route, /userId: ctx\.user\.id/, 'the answerer is known by the reader’s own id');
    // A failed dispute read never breaks the list.
    assert.match(between(route, 'readSignupDisputes({', 'const both'), /\.catch\(/);
  });

  it('the event branch goes through the one reader rule: the owner who answers copies too; a reader who may not copy gets no text', () => {
    const read = readCode(READ);
    const ev = between(read, "if (op.flow === 'event') {", '} else {', 'the event branch');
    assert.match(ev, /text = \(\) => eventDisputeFactsText\(/);
    assert.doesNotMatch(ev, /out\.set\(/, 'one record builder for every flow, so the reader rule lives once');
    assert.match(read, /const canCopy = p\.viewer\.canCopy \|\| youAnswer;/);
    const set = between(read, 'out.set(op.id, {', '});', 'the one record builder');
    assert.match(set, /factsText: canCopy \? text\(\) : ''/);
    assert.match(set, /factsList: canCopy \?/);
    assert.match(set, /stripeFee: youAnswer \? view\.stripeFee : null/, 'the fee line is the answerer’s alone');
    assert.match(set, /op\.flow === 'event' \? 'event'/);
    // The record's own kept words (/legal B3 MUST 1), and the event's own refunds (MUST 2).
    assert.match(ev, /ev\?\.refund_policy/);
    assert.match(ev, /ev\?\.refund_fixed_line/);
    assert.match(readCode(READ), /from\('club_event_refunds'\)/, 'an event refund lives in club_event_refunds, never online_payment_refunds');
    // Refunded in full may come in parts (migs 589, 592): the newest refund's day, never only a "whole" one (/review 2026-12-13).
    assert.match(ev, /const last = refunds\[refunds\.length - 1\];/);
    assert.doesNotMatch(ev, /find\(r => r\.whole\)/);
    // By hand only when staff marked it so.
    assert.match(ev, /byHand: !!r\.marked_at/);
  });
});

describe('what the copied facts may hold (/legal B3)', () => {
  it('names the sign-up and its reference, quotes the kept words, never says receipt or Paid by', () => {
    const t = eventDisputeFactsText(base);
    assert.match(t, /^Disputed payment: sign-up reference EV-4821, \$95\.00, paid Dec 2, 2026 by card ending 4242\.$/m);
    assert.match(t, /^Signed up Dec 2, 2026 by Ana Ruiz \(ana@example\.ca\)\.$/m);
    assert.match(t, /^For: Winter Skills Clinic on Jan 10, 2027, 2 adults, 1 child, with Kestrel Bay SC\.$/m);
    assert.match(t, /^Refund policy shown on the sign-up form before payment: “Full refund until 7 days before\.”$/m);
    assert.match(t, /^Also shown before payment: “If Kestrel Bay SC cancels or moves this event, it refunds what you paid\.”$/m);
    assert.match(t, /^A copy of what was paid was emailed to ana@example\.ca on Dec 2, 2026\.$/m);
    assert.match(t, /^Contact: Kestrel Bay SC, hello@kestrel\.ca\.$/m);
    assert.doesNotMatch(t, /receipt/i, 'an event has a sign-up reference, never a receipt');
    assert.doesNotMatch(t, /Paid by/, 'the contact signed up; the cardholder is not known');
    assert.doesNotMatch(t, /team/i, 'never a team');
  });

  it('drops each line whose fact is missing, and lists every refund made (by hand said so)', () => {
    const t = eventDisputeFactsText({ ...base, test: true, inquiry: true, cardLast4: null, refundPolicy: null, copyEmailedDay: null,
      refunds: [{ amount: '$30.00', day: 'Dec 5, 2026', byHand: false }, { amount: '$20.00', day: 'Dec 6, 2026', byHand: true }] });
    assert.match(t, /^Test mode: no money moved\.$/m);
    assert.match(t, /^Payment the bank is asking about: sign-up reference EV-4821, \$95\.00, paid Dec 2, 2026 by card\.$/m);
    assert.match(t, /^Shown on the sign-up form before payment: “If Kestrel Bay SC/m, 'the kept line alone when no policy was kept');
    assert.doesNotMatch(t, /Refund policy shown/);
    assert.doesNotMatch(t, /A copy of what was paid/);
    assert.match(t, /^\$30\.00 refunded on Dec 5, 2026\.$/m);
    assert.match(t, /^\$20\.00 refunded by hand on Dec 6, 2026\.$/m);
  });

  it('counts the people in the price’s units and names no one', () => {
    assert.equal(eventPeople(2, 1, false), '2 adults, 1 child');
    assert.equal(eventPeople(1, 0, false), '1 adult');
    assert.equal(eventPeople(0, 2, false), '2 children');
    assert.equal(eventPeople(2, 1, true), '3 people');
    assert.equal(eventPeople(1, 0, true), '1 person');
    // The read never reaches for the people coming (club_event_signup_people).
    assert.doesNotMatch(between(readCode(READ), 'async function readEventPays', 'export async function readDisputes'), /club_event_signup_people/);
  });

  it('the chip’s sentence keeps an event’s money in the club’s books', () => {
    assert.match(DISPUTE_WORDS.tip('$95.00', 'event'), /The payment stays in your books until then\.$/);
    assert.match(DISPUTE_WORDS.tip('$95.00', 'season'), /season’s book\.$/, 'house league unchanged');
    // One tap sentence for every path: what Stripe holds, else the disputed amount; an inquiry took nothing.
    const d = { status: 'needs_response', answered: false, held: 0, amount: 95, book: 'event' as const };
    assert.equal(disputeTip(d), DISPUTE_WORDS.tip('$95.00', 'event'));
    assert.equal(disputeTip({ ...d, answered: true }), DISPUTE_WORDS.tipAnswered);
    assert.equal(disputeTip({ ...d, status: 'warning_needs_response' }), DISPUTE_WORDS.tipInquiry);
    // Each path keeps its own amount format: house league's Fee cell writes whole dollars (/review 2026-12-13).
    assert.match(disputeTip({ ...d, book: 'season' }, n => `$${n}`), /holding \$95 from/);
    assert.match(readCode('lib/house-league-registrations.ts'), /disputeTip\(\{ \.\.\.dispute, book: 'season' \}, money\)/);
  });
});

describe('the block on a disputed sign-up', () => {
  it('the sign-up window mounts the shared block in the family form; the Paid pill gives way to the chip while open', () => {
    const w = readCode(WHOS);
    assert.match(w, /disputeShows\(s\.dispute\) && <DisputeBlock d=\{s\.dispute\} orgSlug=\{slug\} team=\{false\}/);
    const pill = between(w, 'function PaymentPill(', '\n}\n', 'PaymentPill');
    const chipAt = pill.indexOf('<DisputeChipPill');
    assert.ok(chipAt > 0, 'the chip is in the payment pill');
    assert.ok(chipAt < pill.indexOf('PW.whosComing.paidPill'), 'the chip takes Paid’s place while open');
    assert.ok(pill.indexOf('refundPill(m)') < chipAt, 'a refund or taken-back pill still speaks first (a loss reads Taken back by the bank)');
    assert.match(w, /\{ key: 'payment', head: PW\.whosComing\.cols\.payment, cell: \(s: ClubSignup\) => <PaymentPill signup=\{s\} \/> \}/,
      'the list’s Payment column reads the same pill');
    // Its own press: the row behind it opens the sign-up.
    // (Since 2026-12-14 the press is the shared floating card's: the chip hands its click to `useFloatingTip`, whose toggle stops it.)
    assert.match(between(w, 'function DisputeChipPill(', '\n}\n'), /onClick=\{tip\.toggle\}/);
    assert.match(readCode('components/admin/kit/club/FloatingTip.tsx'), /ev\.stopPropagation\(\)/);
    // The loss is said once: the block, not the payment facts too.
    assert.match(w, /standing === 'taken_back' && !lostShown/);
    assert.match(w, /const lostShown = disputeSaysLoss\(s\.dispute\);/, 'the window and the block share one rule for saying the loss');
  });

  it('the block’s lost state reads in event words, with the event’s pill and no “Owing again”', () => {
    const b = readCode(BLOCK);
    const lost = between(b, "if (outcome === 'lost') {", "const why = ");
    assert.match(lost, /EVENT_REFUND_WORDS\.club\.pills\.takenBack\('card'\)/);
    assert.match(lost, /D\.lostLineEvent\(/);
    assert.doesNotMatch(DISPUTE_WORDS.lostLineEvent('Dec 9', '$95.00', 'EV-4821'), /receipt|owe/i);
    // Marked received again after the loss: no pill, and the line never says "no longer marked paid" beside "Paid again".
    assert.match(DISPUTE_WORDS.lostLineEvent('Dec 9', '$95.00', 'EV-4821'), /no longer marked paid\.$/);
    assert.match(DISPUTE_WORDS.lostLineEvent('Dec 9', '$95.00', 'EV-4821', true), /reversed in your books\.$/);
    assert.match(lost, /!\(\(d\.book === 'event' \|\| d\.book === 'camp'\) && paidAgain\)/);
    assert.match(readCode(WHOS), /paidAgain=\{!!m\?\.reversedAt && !!m\.receivedAgainAt\}/);
  });
});

describe('no family email', () => {
  it('the event dispute read and the Who’s coming route send nothing', () => {
    for (const rel of [READ, ROUTE]) {
      const code = readCode(rel);
      assert.doesNotMatch(code, /\bsend[A-Z]\w*\(|sendEmail|sendFamily|email-sender|family-email/, `${rel} sends nothing`);
    }
  });
});

describe('the owner’s dispute email opens that sign-up (D5)', () => {
  it('its link is the sign-up’s, its button says so, and Who’s coming opens the window the link names', () => {
    const facts = between(readCode(LANDING), 'async function eventDisputeFacts(', 'async function afterEventDispute(');
    assert.match(facts, /link: eventNoticeHref\(org\.slug, \(rec\?\.event_id as string \| null\) \?\? null, \(rec\?\.signup_id as string \| null\) \?\? null\)/);
    const opened = between(readCode(LANDING), 'async function sendDisputeOpenedEmail(', 'export async function sendDisputeReminders(');
    assert.match(opened, /\$\{ev \? ev\.link : recordHref\(/, 'the event email’s button carries the sign-up link');
    assert.match(readCode('lib/money-notice-people.ts'), /\?signup=\$\{signupId\}/);
    assert.equal(DISPUTE_EMAIL_WORDS.event.button, 'Open the sign-up');
    assert.match(readCode(WHOS), /search\.get\('signup'\)/, 'the link’s sign-up opens in Who’s coming');
  });
});

/**
 * Board Ready Stage 5 Part 4 Session 3 — a paid club event paid by card or bank debit at the press (mig 581).
 * The database's own rules are proved on dev by tests/sql/club-event-card-fixture.sql (13/13); this file holds:
 *   1. the figures (/accounting 2026-12-01 Q1, the drawing's worked example): the fee, the tax INSIDE a family-paid fee, our part;
 *   2. what Stripe is told (/legal must-have 5): the event and the counts, ids in the metadata, never a person;
 *   3. every trap in the shared payment code an `event` flow could fall through (the build prompt's "Facts read from the code"):
 *      landing, clearing, a debit's return, the receipt email, refunds, disputes, the page's end, the books, the payout lines.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eventCharge, stripeLine } from '../../lib/club-event-card.ts';
import { PAID_WORDS as PW } from '../../lib/club-event-paid-words.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the figures (/accounting Q1; drawing tab 3: $125.00 of tickets with $14.38 HST)', () => {
  it('card, the family pays the fee: $5.88 with $0.68 HST inside it, $130.88, our $1.78', () => {
    const c = eventCharge(12500, 1438, 1300, 'family', 'card');
    assert.deepEqual([c.feeCents, c.feeTaxCents, c.chargeCents, c.taxInChargeCents, c.applicationFeeCents], [588, 68, 13088, 1506, 178]);
  });
  it('bank debit, the family pays the fee: $4.13 with $0.48 HST inside it, $129.13, our $2.44', () => {
    const c = eventCharge(12500, 1438, 1300, 'family', 'bank_debit');
    assert.deepEqual([c.feeCents, c.feeTaxCents, c.chargeCents, c.taxInChargeCents, c.applicationFeeCents], [413, 48, 12913, 1486, 244]);
  });
  it('the club pays the fee: both buttons read the tickets alone, and the fee carries no tax', () => {
    const card = eventCharge(12500, 1438, 1300, 'club', 'card');
    const bank = eventCharge(12500, 1438, 1300, 'club', 'bank_debit');
    assert.equal(card.chargeCents, 12500);
    assert.equal(bank.chargeCents, 12500);
    assert.equal(card.feeTaxCents + bank.feeTaxCents, 0);
  });
  it('an exempt or untaxed sign-up: no tax anywhere, the fee on top of the tickets', () => {
    const c = eventCharge(2000, 0, null, 'family', 'card');
    assert.deepEqual([c.feeCents, c.feeTaxCents, c.chargeCents, c.taxInChargeCents], [220, 0, 2220, 0]);
  });
});

describe('what Stripe is told (/legal must-have 5)', () => {
  it('the line is the event and the counts', () => {
    assert.equal(stripeLine('Year-end banquet', 2, 3, false), 'Year-end banquet: 2 adults, 3 children');
    assert.equal(stripeLine('Year-end banquet', 1, 0, false), 'Year-end banquet: 1 adult');
    assert.equal(stripeLine('AGM', 4, 1, true), 'AGM: 5 people');
  });
  it('the page carries ids in its metadata, the line and the fee as its lines, the contact email for its own page, no name', () => {
    const card = code('lib/club-event-card-server.ts');
    assert.match(card, /metadata: \{ online_payment_id: id, club_event_payment_id: m\.id, org_id: p\.org\.id, flow: 'event', rail: m\.rail \}/);
    assert.match(card, /\{ name: line, amountCents: m\.total_cents \},\s+\.\.\.\(m\.fee_payer === 'family' \? \[\{ name: 'Processing fee', amountCents: m\.fee_cents \}\] : \[\]\)/);
    assert.match(card, /description: line,/);
    assert.match(card, /payerEmail: m\.contact_email,/);
    assert.doesNotMatch(card.slice(card.indexOf('createCheckout({'), card.indexOf('expiresAt:')), /contact_name|first_name|last_name/);
  });
  it('the page closes at 32 minutes; the spots are held 36 (mig 581)', () => {
    assert.match(code('lib/club-event-card-server.ts'), /expiresAt: Math\.floor\(Date\.now\(\) \/ 1000\) \+ 32 \* 60,/);
    assert.match(read('supabase/migrations/581_a_club_event_is_paid_by_card_or_bank.sql'), /case when v_rail is not null then now\(\) \+ interval '36 minutes'/);
  });
  it('no refund returns our application fee, the late-payment one included (Stage 0 S0-6, replacing ruling 13)', () => {
    for (const f of ['lib/online-payment-landing.ts', 'lib/club-event-card-server.ts', 'lib/stripe-connect.ts']) {
      assert.doesNotMatch(code(f), /refundApplicationFee|refund_application_fee/, `${f} returns our fee`);
    }
  });
});

describe('the shared payment code never takes an event payment for a team or a child', () => {
  const landing = code('lib/online-payment-landing.ts');
  it('the landing: its own function, before the team writer; a replay owes only the copy', () => {
    const own = landing.indexOf("if (op.flow === 'event') return landEvent(op, paidAt, card, mismatch, session);");
    const team = landing.indexOf("supabaseAdmin.rpc('online_payment_land', {");
    assert.ok(own > 0 && own < team, 'the event branch comes before the team landing');
    assert.match(landing, /if \(op\.landed_at && op\.flow === 'event'\) \{ await afterEventLanding\(op\.id, null\); return 'already'; \}/);
  });
  it('a debit that clears or fails: the event record’s own steps and emails, never the house-league ones', () => {
    assert.match(landing, /if \(flow === 'event'\) \{\s+const \{ data: step, error: stepError \} = await supabaseAdmin\.rpc\('club_event_online_clearing'/);
    assert.match(landing, /if \(flow === 'event'\) \{\s+const \{ data: released, error: relError \} = await supabaseAdmin\.rpc\('club_event_online_returned'/);
    assert.match(code('lib/bank-debit-email.ts'), /if \(\(op\.flow as string\) === 'event' \|\| \(op\.flow as string\) === 'camp'\) return null;/);
  });
  it('the shipped receipt email never claims an event payment (a claim with no send reads "sent")', () => {
    assert.match(code('lib/online-payment-receipt.ts'), /\.neq\('flow', 'event'\)/);
  });
  it('refunds, disputes and the page’s end take the event branch', () => {
    // Session 4A: the late-payment door still answers first; what it declines goes to the club's own refund door (never a team's).
    assert.match(landing, /if \(op\.flow === 'event'\) \{\s+if \(await settleEventRefundEvent\(refund\)\) return;/);
    assert.match(landing, /if \(op\.flow === 'event' \|\| op\.flow === 'camp'\) \{ await afterEventDispute\(org, op, d\); return; \}/);
    // Online payments Stage 1 (B14/D4): a club event's dispute is reminded in its own words; only a sponsor's is skipped.
    assert.match(landing, /if \(op\.flow === 'sponsorship'\) continue;\s+const ev = op\.flow === 'event' \|\| op\.flow === 'camp' \? await eventDisputeFacts\(org, op\) : null;/);
    assert.match(landing, /if \(row\.flow === 'event'\) await eventPageExpired\(row\.id\);/);
  });
  it('the books: the cost line, its lock and the reversal each have an event arm (an unknown flow wrote nothing)', () => {
    const mig = read('supabase/migrations/581_a_club_event_is_paid_by_card_or_bank.sql');
    assert.match(mig, /IF v_op\.flow = 'event' THEN\s+-- ▶ 581\s+RETURN club_event_cost_out\(/);
    assert.match(mig, /IF v_op\.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m\.id = v_op\.club_event_payment_id FOR UPDATE; END IF; -- ▶ 581/);
    assert.match(mig, /ELSIF v_op\.flow = 'event' THEN\s+-- ▶ 581/);
    assert.match(mig, /OR \(NEW\.flow = 'event' AND NEW\.club_event_payment_id IS NULL\) THEN\s+-- ▶ 581/);
  });
  it('the payout lines and the platform admin list name it a club event', () => {
    // Stage 4 Session B: the payout lines name through the one "who" rule, in its own module.
    assert.match(code('lib/online-payment-names.ts'), /\} else if \(r\.flow === 'event'\) \{/);
    assert.match(code('lib/platform-online-payments.ts'), /p\?\.flow === 'event' \? 'a club event'/);
  });
});

describe('the words (/legal Session 3 final words; one spelling)', () => {
  it('the buttons name their own total and rail', () => {
    assert.equal(PW.online.check.pay(13088, 'card'), 'Sign up and pay $130.88 by card');
    assert.equal(PW.online.check.pay(12913, 'bank_debit'), 'Sign up and pay $129.13 by bank debit');
    assert.equal(PW.online.check.changed('Riverdale'), 'Riverdale changed its refund policy. Read it, then press Sign up and pay again.');
  });
  it('"spots", never "places"; no receipt promised before Session 4; never a card number on the link page', () => {
    const all = JSON.stringify(PW.online);
    assert.doesNotMatch(all, /\bplaces?\b/i);
    assert.doesNotMatch(JSON.stringify(PW.online.back) + JSON.stringify(PW.online.mine), /receipt|••••/i);
    assert.doesNotMatch(JSON.stringify(PW.online.failedEmail), /Pay now|receipt|owes again/i);
  });
  it('the owners hear our fee came back only when it did', () => {
    assert.match(PW.online.lateNotice.body(13088, 5, 'Riverdale', 'card', true), /FieldLogicHQ’s fee was returned\./);
    // Stage 0 S0-6 (/legal S1): our fee is kept, and the owners are told so, never left to guess.
    assert.match(PW.online.lateNotice.body(13088, 5, 'Riverdale', 'card', false), /FieldLogicHQ’s fee isn’t returned either\./);
    assert.doesNotMatch(PW.online.lateNotice.body(13088, 5, 'Riverdale', 'card', false), /fee was returned/);
  });
});

/**
 * RECEIPT FOR EVENT TICKETS (Board Ready Stage 5 Part 4 Session 4B, ruling 4; drawing tab 4; /accounting 4B MUST 1, 2, 7;
 * /legal 4B S5). The pure parts: the words and the rows both the PDF and the email are drawn from, over /accounting's fixture
 * (v1 $130.88 = 2 adults $40 + 3 children $15 + fee $5.88; v2 after Kemi's $15.00 with the fee not ticked = $115.88), plus the
 * source rules the build is checked against: counts only, a cancelled note never read, every route behind the paid events switch.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { buildReceipt, receiptNoteLines, receiptTextBlocks, RECEIPT_WORDS as W, type ReceiptInput, type ReceiptNote } from '../../lib/club-event-receipt-words.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

const DAYS: Record<string, string> = {
  '2027-04-12': 'Mon, Apr 12, 2027', '2027-04-21': 'Wed, Apr 21, 2027', '2027-06-26': 'Sat, Jun 26, 2027', '2027-06-29': 'Tue, Jun 29, 2027',
};
const day = (iso: string) => DAYS[iso] ?? iso;

const BODY1 = {
  adults: 2, children: 3, priceKind: 'adult_child' as const, adultCents: 4000, childCents: 1500, feeCents: 588, feeTaxCents: 68,
  ticketsTaxCents: 1438, chargeCents: 13088, totalCents: 13088, refunds: [], rows: [], notes: [],
};
const base: ReceiptInput = {
  ref: 'RB-4821', version: 1, issuedOn: '2027-04-12', replacesIssuedOn: null, payerName: 'Daniel Okafor',
  eventName: 'Year-end banquet', eventDay: '2027-06-26', eventTime: '6:00 p.m.', venue: 'Riverdale Legion Hall',
  taxClass: 'taxable', taxName: 'HST', taxRateBp: 1300, rail: 'card', paidMethod: null, paidOn: '2027-04-12', reversedOn: null,
  seller: { name: 'Riverdale Minor Ball', address: '42 Lions Park Rd, Riverdale ON', taxNumber: '12345 6789 RT0001' },
  contact: 'info@riverdaleball.ca', body: BODY1, notes: [],
};
const note1: ReceiptNote = {
  number: 'RB-4821-C1', issuedOn: '2027-04-21', sellerName: 'Riverdale Minor Ball', taxNumber: '12345 6789 RT0001', payerName: 'Daniel Okafor',
  ref: 'RB-4821', eventName: 'Year-end banquet', eventDay: '2027-06-26', paidOn: '2027-04-12', amountCents: 1500, taxCents: 173,
  feeCents: 0, feeTaxCents: 0, taxName: 'HST', taxRateBp: 1300, standsPaidCents: 11588,
};
const v2: ReceiptInput = {
  ...base, version: 2, issuedOn: '2027-04-21', replacesIssuedOn: '2027-04-12',
  body: { ...BODY1, children: 2, ticketsTaxCents: 1265, chargeCents: 13088, totalCents: 11588, refunds: [{ on: '2027-04-21', amountCents: 1500 }], notes: ['n1'] },
  notes: [note1],
};

describe('the first issue (version 1), card, taxable: the drawing as drawn', () => {
  const L = buildReceipt(base, day);
  it('leads with the seller, its address and its GST/HST number', () => {
    assert.deepEqual(L.seller, { name: 'Riverdale Minor Ball', address: '42 Lions Park Rd, Riverdale ON', taxLine: 'GST/HST 12345 6789 RT0001' });
  });
  it('says Paid in full, the reference and the issue day; no version stamp', () => {
    assert.equal(L.title, 'Receipt for event tickets');
    assert.deepEqual(L.subtitle, ['Paid in full', 'Reference RB-4821', 'Issued Mon, Apr 12, 2027']);
    assert.equal(L.stamp, null);
  });
  it('the key list: paid by, the event with its day, time and venue, how and when it was paid', () => {
    assert.deepEqual(L.keys, [
      { label: 'Paid by', value: 'Daniel Okafor' },
      { label: 'Event', value: 'Year-end banquet, Sat, Jun 26, 2027, 6:00 p.m., Riverdale Legion Hall' },
      { label: 'Paid', value: 'By card, Mon, Apr 12, 2027. Paid in full.' },
    ]);
  });
  it('the counts and prices by kind, the fee, the total and the tax it includes (14.38 + 0.68 = 15.06)', () => {
    assert.deepEqual(L.head, ['Tickets', 'Price', 'Amount']);
    assert.deepEqual(L.rows.map(r => [r.label, r.price, r.amount]), [
      ['2 adults', '$40.00', '$80.00'], ['3 children', '$15.00', '$45.00'], ['Processing fee', '', '$5.88'],
    ]);
    assert.deepEqual(L.total, { label: 'Total paid', amount: '$130.88' });
    assert.deepEqual(L.taxRows, [
      { label: 'Tickets include HST (13%)', amount: '$14.38' },
      { label: 'Processing fee includes HST (13%)', amount: '$0.68' },
      { label: 'Total HST included', amount: '$15.06' },
    ]);
  });
  it('the foot, with /legal S5 line, and no replaces line on a first issue', () => {
    assert.deepEqual(L.foot, [
      'All amounts are in Canadian dollars.',
      'This is a receipt for tickets you bought. It is not a donation receipt and it is not an income tax receipt.',
      'Issued by Riverdale Minor Ball.',
      'Questions? Write to info@riverdaleball.ca.',
    ]);
    assert.equal(L.notesHeading, null);
  });
  it('with no contact the receipt has no question line (a document has no email to reply to)', () => {
    assert.ok(!buildReceipt({ ...base, contact: null }, day).foot.some(l => /Questions?/.test(l)));
  });
});

describe('a reissue after a part refund (version 2): net, with every live credit note under it', () => {
  const L = buildReceipt(v2, day);
  it('reads Reissued, Version 2 and drops Paid in full from the top', () => {
    assert.deepEqual(L.subtitle, ['Reference RB-4821', 'Reissued Wed, Apr 21, 2027']);
    assert.equal(L.stamp, 'Version 2');
  });
  it('the Paid line says what was paid and each refund, one sentence per refund', () => {
    assert.equal(L.keys[2].value, 'Paid by card, Mon, Apr 12, 2027: $130.88. Refunded Wed, Apr 21, 2027: $15.00.');
    const two = buildReceipt({ ...v2, body: { ...v2.body, refunds: [...v2.body.refunds, { on: '2027-06-29', amountCents: 500 }] } }, day);
    assert.match(two.keys[2].value, /Refunded Wed, Apr 21, 2027: \$15\.00\. Refunded Tue, Jun 29, 2027: \$5\.00\.$/);
  });
  it('the figures: 2 adults + 2 children, fee $5.88, total $115.88 after refunds, tax $12.65 + $0.68 = $13.33', () => {
    assert.deepEqual(L.rows.map(r => [r.label, r.amount]), [['2 adults', '$80.00'], ['2 children', '$30.00'], ['Processing fee', '$5.88']]);
    assert.deepEqual(L.total, { label: 'Total paid, after refunds', amount: '$115.88' });
    assert.deepEqual(L.taxRows.map(t => t.amount), ['$12.65', '$0.68', '$13.33']);
  });
  it('says which version it replaces and when that was issued', () => {
    assert.ok(L.foot.includes('This replaces version 1 of this receipt, issued Mon, Apr 12, 2027.'));
    assert.ok(buildReceipt({ ...v2, version: 3, replacesIssuedOn: '2027-04-21' }, day).foot.includes('This replaces version 2 of this receipt, issued Wed, Apr 21, 2027.'));
  });
  it('prints the credit note in full: number, seller and number, payer, day, amount and tax, applies to, still paid', () => {
    assert.equal(L.notesHeading, 'Credit notes on this sign-up');
    assert.deepEqual(L.notes[0], [
      'Credit note RB-4821-C1',
      'From Riverdale Minor Ball, GST/HST number 12345 6789 RT0001.',
      'To Daniel Okafor.',
      'Issued Wed, Apr 21, 2027.',
      'Amount refunded $15.00, which includes $1.73 HST (13%).',
      'Applies to: reference RB-4821, Year-end banquet, Sat, Jun 26, 2027, paid Mon, Apr 12, 2027.',
      'Still paid after this credit: $115.88.',
    ]);
  });
  it('a note with a fee part carries the fee row', () => {
    const lines = receiptNoteLines({ ...note1, amountCents: 1571, taxCents: 181, feeCents: 71, feeTaxCents: 8 }, day);
    assert.ok(lines.includes('Of this, processing fee $0.71, which includes $0.08 HST.'));
  });
});

describe('a refund that took nobody off (made in the club\'s own Stripe account) is its own dated row', () => {
  const part: ReceiptInput = {
    ...v2, body: {
      ...BODY1, ticketsTaxCents: 863, chargeCents: 13088, totalCents: 8088, refunds: [{ on: '2027-04-21', amountCents: 5000 }],
      rows: [{ on: '2027-04-21', amountCents: 5000, taxCents: 575, noteSeq: 1 }], notes: ['n1'],
    },
  };
  const L = buildReceipt(part, day);
  it('prints the day, the credit note, the negative amount and the tax beneath', () => {
    const row = L.rows.find(r => r.kind === 'refund');
    assert.equal(row?.label, 'Refunded Wed, Apr 21, 2027 (credit note C1)');
    assert.equal(row?.amount, '−$50.00');
    assert.equal(row?.sub, 'Includes $5.75 HST (13%)');
  });
  it('the counts stay as paid and the total is net: $80.88, tax rows $8.63 + $0.68', () => {
    assert.equal(L.rows[0].label, '2 adults');
    assert.equal(L.rows[1].label, '3 children');
    assert.deepEqual(L.total, { label: 'Total paid, after refunds', amount: '$80.88' });
    assert.deepEqual(L.taxRows.map(t => t.amount), ['$8.63', '$0.68', '$9.31']);
  });
});

describe('how it was paid', () => {
  it('a recorded payment: Paid by e-transfer / cash / cheque, the day received, no fee line', () => {
    const recorded = (paidMethod: ReceiptInput['paidMethod']) => buildReceipt({
      ...base, rail: null, paidMethod, body: { ...BODY1, feeCents: 0, feeTaxCents: 0, chargeCents: 12500, totalCents: 12500 },
    }, day);
    assert.equal(recorded('etransfer').keys[2].value, 'Paid by e-transfer, Mon, Apr 12, 2027. Paid in full.');
    assert.equal(recorded('cash').keys[2].value, 'Paid by cash, Mon, Apr 12, 2027. Paid in full.');
    assert.equal(recorded('cheque').keys[2].value, 'Paid by cheque, Mon, Apr 12, 2027. Paid in full.');
    assert.equal(recorded('other').keys[2].value, 'Paid another way, Mon, Apr 12, 2027. Paid in full.');
    assert.ok(!recorded('cash').rows.some(r => r.label === 'Processing fee'));
    assert.ok(!recorded('cash').taxRows.some(t => /^Processing fee/.test(t.label)));
  });
  it('a bank debit', () => {
    assert.equal(buildReceipt({ ...base, rail: 'bank_debit' }, day).keys[2].value, 'By bank debit, Mon, Apr 12, 2027. Paid in full.');
    assert.match(buildReceipt({ ...v2, rail: 'bank_debit' }, day).keys[2].value, /^Paid by bank debit, Mon, Apr 12, 2027: \$130\.88\./);
  });
  it('one price: "1 person" and "4 people"', () => {
    const one = (adults: number, children: number) => buildReceipt({
      ...base, body: { ...BODY1, priceKind: 'one', adults, children, adultCents: 2500, childCents: 2500 },
    }, day).rows[0];
    assert.deepEqual([one(1, 0).label, one(1, 0).price, one(1, 0).amount], ['1 person', '$25.00', '$25.00']);
    assert.deepEqual([one(3, 1).label, one(3, 1).amount], ['4 people', '$100.00']);
  });
  it('one adult and one child read in the singular', () => {
    const L = buildReceipt({ ...base, body: { ...BODY1, adults: 1, children: 1 } }, day);
    assert.deepEqual(L.rows.slice(0, 2).map(r => r.label), ['1 adult', '1 child']);
  });
  it('a payment taken back: the receipt no longer counts, and says so instead of Paid in full', () => {
    const L = buildReceipt({ ...base, reversedOn: '2027-04-21' }, day);
    assert.equal(L.reversed, 'Reversed Wed, Apr 21, 2027. This receipt no longer counts.');
    assert.ok(!L.subtitle.includes('Paid in full'));
  });
  it('GST (not HST) reads from the record\'s own tax name and rate', () => {
    const L = buildReceipt({ ...base, taxName: 'GST', taxRateBp: 500 }, day);
    assert.equal(L.taxRows[0].label, 'Tickets include GST (5%)');
    assert.equal(L.taxRows.at(-1)?.label, 'Total GST included');
  });
});

describe('an exempt or unregistered sign-up never says HST, GST or credit note (/accounting 4B MUST 4)', () => {
  const noTax = (taxClass: 'exempt' | 'none') => buildReceipt({
    ...base, taxClass, taxName: null, taxRateBp: null, seller: { ...base.seller, taxNumber: taxClass === 'none' ? null : '12345 6789 RT0001' },
    body: { ...BODY1, ticketsTaxCents: 0, feeTaxCents: 0, rows: [{ on: '2027-04-21', amountCents: 5000, taxCents: 0, noteSeq: 1 }], notes: ['n1'] },
    notes: [note1],
  }, day);
  for (const c of ['exempt', 'none'] as const) {
    it(`${c}: no tax rows, no number, no notes`, () => {
      const L = noTax(c);
      assert.deepEqual(L.taxRows, []);
      assert.equal(L.seller.taxLine, null);
      assert.deepEqual(L.notes, []);
      assert.equal(L.notesHeading, null);
      assert.doesNotMatch(JSON.stringify(L), /HST|GST|credit note|Credit note/);
      assert.doesNotMatch(receiptTextBlocks(L, 1).flat().join('\n'), /HST|GST|credit note|Credit note/);
    });
  }
});

describe('counts only: no attendee name can reach a receipt', () => {
  it('a name smuggled into the input never appears (the builder reads counts)', () => {
    const smuggled = { ...base, people: ['Kemi', 'Maya'], attendees: [{ firstName: 'Priya' }] } as unknown as ReceiptInput;
    const L = buildReceipt(smuggled, day);
    assert.doesNotMatch(JSON.stringify(L) + receiptTextBlocks(L, 1).flat().join('\n'), /Kemi|Maya|Priya/);
  });
  it('the server reads the payment record, never the sign-up\'s people', () => {
    const server = code('lib/club-event-receipt-server.ts');
    assert.doesNotMatch(server, /club_event_signup_people|first_name|answers/);
    assert.match(server, /from\('club_event_payments'\)/);
  });
  it('the email has the receipt\'s own words and every note, with no link', () => {
    const text = receiptTextBlocks(buildReceipt(v2, day), 2).flat().join('\n');
    assert.match(text, /^Receipt for event tickets, version 2/);
    assert.doesNotMatch(text, /https?:|your-sign-up/);
    assert.equal(W.email.subject('Year-end banquet'), 'Receipt for event tickets: Year-end banquet');
  });
});

describe('source rules', () => {
  it('a cancelled note is never read, and a version lists only its own notes', () => {
    const server = code('lib/club-event-receipt-server.ts');
    assert.match(server, /\.is\('cancelled_at', null\)/);
    assert.match(server, /listed\.has\(n\.id\)/);
  });
  it('version 1 is worked from the frozen record; later versions are stored rows, never edited here', () => {
    const server = code('lib/club-event-receipt-server.ts');
    assert.match(server, /from\('club_event_receipts'\)\.select\(/);
    assert.doesNotMatch(server, /club_event_receipts'\)\s*\.(insert|update|delete|upsert)/);
  });
  it('both doors and the resend answer 404 while paid events are closed', () => {
    for (const p of [
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts',
      'app/api/admin/events/[eventId]/signups/[signupId]/receipt/route.ts',
    ]) {
      const src = code(p);
      const handlers = src.split(/export const (?=GET|POST)/).slice(1);
      assert.ok(handlers.length >= 1, p);
      // The family's door is a camp's too (Stage 7 Session 4): it closes with both, then an event's part asks its own switch.
      for (const h of handlers) {
        assert.match(h, /if \(!paidEventsOpen\(\)(?: && !campsOpen\(\))?\) return NextResponse\.json\(\{ error: 'Not found' \}, \{ status: 404 \}\);/);
        if (h.includes('campsOpen()')) assert.match(h, /if \(!paidEventsOpen\(\)\) return gone\(\);\s+const mine = found \? await openEventSignup\(/);
      }
    }
  });
  it('the family\'s door opens through Your sign-up\'s one door', () => {
    assert.match(code('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts'), /openEventSignup\(token, \{ orgId: found\.org\.id, event: found\.event \}\)/);
  });
  it('the resend mail is a family kind with its own key', () => {
    assert.match(code('lib/email-kinds.ts'), /club_event_receipt:\s*\{ klass: 'family', label: 'Club event receipt' \}/);
    assert.match(code('lib/club-event-card-server.ts'), /'club_event_receipt'/);
  });
});

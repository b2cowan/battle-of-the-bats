/**
 * A CAMP'S MONEY (Board Ready Stage 7 Session 4; asks C10, C11, C13 to C16, C21; owner 2026-12-21). The rules the family's page and
 * the club's windows read, every word that reaches a family or prints on a receipt, and the source holds the drawing and the two
 * reviews (/accounting S1, /legal S1) set. The database's own rules are tested on dev by `.probe/camp-s4-*-rules.sql`.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  campCharge, campCollected, campPaidState, campPayChoices, campReceiveChoices, campRefundSplit, campRestLate, campShutReason, campTaxRate, campToGiveBack, refundCents,
  type CampAdminMoney,
} from '../../lib/club-camp-money.ts';
import { buildCampReceipt, campReceiptFilename, CAMP_MONEY_WORDS as MW, type CampReceiptBody } from '../../lib/club-camp-money-words.ts';
import { campRowActs, CAMP_SIGNUP_WORDS as CW } from '../../lib/club-camp-signup.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const PLAIN = 25000, DEPOSIT = 10000;

describe('what a family pays now (C10)', () => {
  it('the deposit or all of it, one press for every child and session', () => {
    const c = campPayChoices([{ row: 'a', dueCents: DEPOSIT, owedCents: PLAIN }, { row: 'b', dueCents: DEPOSIT, owedCents: PLAIN }]);
    assert.deepEqual(c, [
      { what: 'deposits', cents: 20000, rows: ['a', 'b'], restCents: 30000 },
      { what: 'all', cents: 50000, rows: ['a', 'b'], restCents: 0 },
    ]);
  });
  it('a deposit is each session\'s own: one child may owe a deposit and another all of it', () => {
    const [d, all] = campPayChoices([{ row: 'a', dueCents: DEPOSIT, owedCents: PLAIN }, { row: 'b', dueCents: 30000, owedCents: 30000 }]);
    assert.equal(d.cents, 40000);
    assert.equal(d.whole, true, 'one is due whole, so it reads "What\'s due now", never "Deposits"');
    assert.equal(d.restCents, 15000);
    assert.equal(all.cents, 55000);
  });
  it('no deposit, or past the rest-due day: one choice, all of it', () => {
    assert.deepEqual(campPayChoices([{ row: 'a', dueCents: PLAIN, owedCents: PLAIN }]).map(c => c.what), ['all']);
  });
  it('deposits paid: the rest can be paid early; nothing owed: nothing to pay', () => {
    assert.deepEqual(campPayChoices([{ row: 'a', dueCents: 0, owedCents: 15000 }]), [{ what: 'all', cents: 15000, rows: ['a'], restCents: 0 }]);
    assert.deepEqual(campPayChoices([{ row: 'a', dueCents: 0, owedCents: 0 }]), []);
    assert.deepEqual(campPayChoices([]), []);
  });
  it('our fee is worked before the press, on the exact amount (/accounting S1 MUST 1)', () => {
    assert.equal(campCharge(10000, null, 'family', 'card').feeCents, 500);
    assert.equal(campCharge(40000, null, 'family', 'card').feeCents, 1550);
    assert.equal(campCharge(10000, null, 'family', 'bank_debit').feeCents, 350);
    assert.equal(campCharge(10000, null, 'family', 'card').chargeCents, 10500);
    // The club pays it: the family is charged the camp fees and no more.
    assert.equal(campCharge(10000, null, 'club', 'card').chargeCents, 10000);
  });
  it('the price includes its tax: the tax is inside it, never on top', () => {
    const c = campCharge(11300, 1300, 'club', 'card');
    assert.equal(c.chargeCents, 11300);
  });
});

describe('the tax rate (owner 2026-12-21)', () => {
  const club = { name: 'HST' as const, bp: 1300 };
  it('the venue\'s province decides; without one, the club\'s own rate', () => {
    assert.deepEqual(campTaxRate('AB', club, '2027-07-05'), { name: 'GST', bp: 500 });
    assert.deepEqual(campTaxRate('ON', { name: 'GST', bp: 500 }, '2027-07-05'), { name: 'HST', bp: 1300 });
    assert.deepEqual(campTaxRate(null, club, '2027-07-05'), club);
    assert.equal(campTaxRate(null, null, '2027-07-05'), null);
  });
  it('a priced camp waits only on what its terms need, never on how families pay', () => {
    const ok = { policy: 'x', address: 'y', registered: true, taxable: true, rate: club };
    assert.equal(campShutReason(ok), null);
    assert.equal(campShutReason({ ...ok, policy: null }), 'policy');
    assert.equal(campShutReason({ ...ok, address: null }), 'address');
    assert.equal(campShutReason({ ...ok, rate: null }), 'tax');
    assert.equal(campShutReason({ ...ok, rate: null, taxable: false }), null);
    assert.equal(campShutReason({ ...ok, rate: null, registered: false }), null);
  });
});

describe('how a child\'s money is said', () => {
  const m = { priceCents: PLAIN, heldCents: 0, clearingCents: 0, owedCents: PLAIN, openingCents: 0 };
  it('free, unpaid, part, clearing, paid', () => {
    assert.equal(campPaidState({ ...m, priceCents: 0, owedCents: 0 }), 'free');
    assert.equal(campPaidState(m), 'unpaid');
    assert.equal(campPaidState({ ...m, heldCents: DEPOSIT, owedCents: 15000 }), 'part');
    assert.equal(campPaidState({ ...m, heldCents: PLAIN, clearingCents: PLAIN, owedCents: 0 }), 'clearing');
    assert.equal(campPaidState({ ...m, heldCents: PLAIN, owedCents: 0 }), 'paid');
  });
  it('money held for a child who left is the club\'s to give back, until it answers', () => {
    assert.equal(campToGiveBack('withdrawn', { ...m, heldCents: DEPOSIT }, false), DEPOSIT);
    assert.equal(campToGiveBack('withdrawn', { ...m, heldCents: DEPOSIT }, true), 0);
    assert.equal(campToGiveBack('accepted', { ...m, heldCents: PLAIN }, false), 0);
    assert.equal(campToGiveBack('accepted', { ...m, priceCents: 20000, heldCents: PLAIN }, false), 5000);
  });
  it('the band counts what arrived, not what is clearing, and only accepted children owe', () => {
    assert.deepEqual(campCollected([
      { state: 'accepted', money: { heldCents: PLAIN, clearingCents: 0, owedCents: 0 } },
      { state: 'accepted', money: { heldCents: DEPOSIT, clearingCents: DEPOSIT, owedCents: 15000 } },
      { state: 'review', money: { heldCents: 0, clearingCents: 0, owedCents: PLAIN } },
      { state: 'withdrawn', money: { heldCents: 5000, clearingCents: 0, owedCents: 0 } },
      { state: 'accepted', money: null },
    ]), { collectedCents: 30000, owedCents: 15000 });
  });
  it('late is a line on the list, from the day after the rest is due (C21)', () => {
    assert.equal(campRestLate('accepted', 1, '2027-06-01', '2027-06-01'), false);
    assert.equal(campRestLate('accepted', 1, '2027-06-01', '2027-06-02'), true);
    assert.equal(campRestLate('accepted', 0, '2027-06-01', '2027-06-02'), false);
    assert.equal(campRestLate('review', 1, '2027-06-01', '2027-06-02'), false);
    assert.equal(campRestLate('accepted', 1, null, '2027-06-02'), false);
  });
});

describe('the club marks a payment, and gives one back', () => {
  it('Mark received offers the deposits only while they are what is due', () => {
    assert.deepEqual(campReceiveChoices([{ owedCents: PLAIN, dueCents: DEPOSIT }, { owedCents: PLAIN, dueCents: DEPOSIT }]), { depositsCents: 20000, depositCount: 2, allCents: 50000, whole: false });
    assert.deepEqual(campReceiveChoices([{ owedCents: 15000, dueCents: 0 }]), { depositsCents: null, depositCount: 0, allCents: 15000, whole: false });
    assert.equal(campReceiveChoices([{ owedCents: PLAIN, dueCents: PLAIN }]).depositsCents, null);
  });
  it('a refund comes off the newest payment first, online money online and the rest by hand', () => {
    const pays = [{ method: 'cash' as const, left: [{ line: 'a', cents: 15000 }] }, { method: 'card' as const, left: [{ line: 'a', cents: DEPOSIT }, { line: 'b', cents: DEPOSIT }] }];
    assert.deepEqual(campRefundSplit(pays, ['a'], [], 20000), { onlineCents: 5000, handCents: 15000 });
    assert.deepEqual(campRefundSplit(pays, ['a'], [], PLAIN), { onlineCents: DEPOSIT, handCents: 15000 });
    assert.deepEqual(campRefundSplit(pays, ['b'], [], DEPOSIT), { onlineCents: DEPOSIT, handCents: 0 });
  });
  it('a child promised everything back is refunded before the other one, as the database does it', () => {
    const pays = [{ method: 'card' as const, left: [{ line: 'b', cents: PLAIN }] }, { method: 'cash' as const, left: [{ line: 'a', cents: PLAIN }] }];
    assert.deepEqual(campRefundSplit(pays, ['a', 'b'], ['a'], 30000), { onlineCents: 5000, handCents: PLAIN });
    assert.deepEqual(campRefundSplit(pays, ['a', 'b'], [], 30000), { onlineCents: PLAIN, handCents: 5000 });
  });
  it('an amount to refund is never more than was received', () => {
    assert.equal(refundCents(10001, 10000, false), null);
    assert.equal(refundCents(0, 10000, false), null);
    assert.equal(refundCents(0, 10000, true), 0);
    assert.equal(refundCents(null, 10000, true), null);
    assert.equal(refundCents(10000, 10000, false), 10000);
  });
});

describe('what a row of the list can do once it has a price', () => {
  const s = { spots: 24, held: 10, waiting: 0, cancelled: false, started: false };
  const camp = { autoAccept: false, cancelled: false, ended: false, sessions: [{ id: 's1', name: 'Week 1', when: '', spots: 24, held: 10, waiting: 0, cancelled: false, started: false, firstDay: '2027-07-05', priceCents: PLAIN, earlyPriceCents: null }] };
  const money = (o: Partial<CampAdminMoney> = {}): CampAdminMoney =>
    ({ priceCents: PLAIN, heldCents: 0, owedCents: PLAIN, clearingCents: 0, countedCents: 0, paying: false, giveBackCents: 0, lateSince: null, asks: false, toSend: 0, fullBack: false, ...o });
  const acts = (state: 'accepted' | 'offered' | 'review' | 'withdrawn' | 'declined', o: Partial<CampAdminMoney>, extra = {}) =>
    campRowActs({ state, waitlistPosition: null, money: money(o) }, { ...s, ...extra }, camp);
  it('an accepted child who owes: Mark received', () => {
    assert.equal(acts('accepted', {}).primary, 'received');
  });
  it('a child waiting on review owes nothing, so approve leads and nothing is received', () => {
    const a = acts('review', {});
    assert.equal(a.primary, 'approve');
    assert.ok(!a.menu.includes('received'));
  });
  it('a paid child is never declined or sent to the waitlist: Refund instead', () => {
    const a = acts('accepted', { heldCents: PLAIN, owedCents: 0 });
    assert.ok(a.menu.includes('refund'));
    assert.ok(!a.menu.includes('decline') && !a.menu.includes('waitlist'));
  });
  it('a request to withdraw leads; money held for a child who left leads with Refund', () => {
    assert.equal(acts('accepted', { heldCents: PLAIN, owedCents: 0, asks: true }).primary, 'answer');
    assert.equal(acts('withdrawn', { heldCents: DEPOSIT, owedCents: 0, giveBackCents: DEPOSIT }).primary, 'refund');
  });
  it('a child who left and is settled has nothing to press', () => {
    assert.deepEqual(acts('withdrawn', { heldCents: DEPOSIT, owedCents: 0 }), { primary: null, menu: [] });
  });
  it('a cancelled session takes no payment', () => {
    const a = acts('accepted', {}, { cancelled: true });
    assert.notEqual(a.primary, 'received');
    assert.ok(!a.menu.includes('received'));
  });
});

describe('a receipt is one child\'s (C15), money received and never prices', () => {
  const body = (o: Partial<CampReceiptBody> = {}): CampReceiptBody => ({
    child: 'Maya Chen', payer: 'Jordan Chen', camp: 'Summer skills camp', kind: 'camp', overnight: false, seller: 'Northside Baseball', address: '1 Main St', ref: 'CP-4F2A',
    sessions: [{ name: 'Week 2', first: '2027-07-12', last: '2027-07-16', cents: 10000 }],
    payments: [{ day: '2027-05-01', method: 'card', cents: 10000 }], refunds: [], total: 10000, fee: 500, tax: null, ...o,
  });
  const v = (o: Partial<CampReceiptBody> = {}, version = 1) => ({ version, issuedOn: '2027-05-01', totalCents: o.total ?? 10000, body: body(o) });
  it('names the child, the camp and each payment on its day; the card fee is apart', () => {
    const r = buildCampReceipt(v(), null);
    assert.equal(r.title, 'Receipt for camp fees');
    assert.deepEqual(r.keys.map(k => k.value).slice(0, 3), ['Jordan Chen', 'Maya Chen', 'Summer skills camp, day camp']);
    assert.equal(r.total.amount, '$100.00');
    assert.ok(r.taxRows.some(x => x.label.startsWith('Card fee, paid by Jordan Chen') && x.amount === '$5.00'));
  });
  it('a day camp, an overnight camp and a clinic are said apart (a parent needs which)', () => {
    const line = (o: Partial<CampReceiptBody>) => buildCampReceipt(v(o), null).keys.find(k => k.label === 'Camp')!.value;
    assert.equal(line({ overnight: true }), 'Summer skills camp, overnight camp');
    assert.equal(line({ kind: 'clinic', camp: 'Pitching clinic' }), 'Pitching clinic');
  });
  it('never "child care", "tax receipt", an age or a year of birth (/legal MUST 5)', () => {
    const said = JSON.stringify(buildCampReceipt(v({ tax: { name: 'HST', bp: 1300, number: '123456789 RT0001', cents: 1150 } }, 2), { version: 1, issuedOn: '2027-04-01', totalCents: 5000 }));
    assert.doesNotMatch(said, /child care|tax receipt|born|birth|\bage\b/i);
    assert.match(said, /not a donation receipt/);
    assert.match(said, /This replaces version 1/);
  });
  it('a refund shows as money back; nothing left says so; the name cleared six years on leaves the receipt readable', () => {
    const r = buildCampReceipt(v({ refunds: [{ day: '2027-05-09', method: 'card', cents: 10000 }], total: 0, fee: 0, child: null, payer: null }, 2), null);
    assert.ok(r.taxRows.some(x => x.amount === '−$100.00'));
    assert.equal(r.reversed, 'Nothing is held on this receipt now.');
    assert.deepEqual(r.keys.map(k => k.label), ['Camp']);
  });
  it('a family-paid card fee states the tax inside it on a taxable camp (/accounting S4 finding 1)', () => {
    const hst = { name: 'HST', bp: 1300, number: '123456789 RT0001', cents: 1150 };
    assert.ok(buildCampReceipt(v({ tax: hst, feeTax: 58 }), null).taxRows.some(x => x.label === 'Card fee, paid by Jordan Chen, added on top of the camp fees, includes $0.58 HST' && x.amount === '$5.00'));
    assert.ok(buildCampReceipt(v({ feeTax: 0 }), null).taxRows.some(x => x.label === 'Card fee, paid by Jordan Chen, added on top of the camp fees'));
  });
  describe('the receipt says what was inside the camp fees, what was added on top, and the one total paid', () => {
    const hst = { name: 'HST', bp: 1300, number: '123456789 RT0001', cents: 1150 };
    it('camp fees with HST inside, a card fee on top: the total paid is both, and the HST in it is added up', () => {
      const r = buildCampReceipt(v({ tax: hst, fee: 388, feeTax: 45 }), null);
      assert.deepEqual(r.taxRows.map(x => [x.label, x.amount, !!x.strong]), [
        ['Camp fees include HST (13%)', '$11.50', false],
        ['Card fee, paid by Jordan Chen, added on top of the camp fees, includes $0.45 HST', '$3.88', false],
        ['Total paid', '$103.88', true],
        ['HST in the total paid: $11.50 in the camp fees and $0.45 in the card fee', '$11.95', false],
      ]);
    });
    it('one payment is said once, up with who paid, so the $100 is not listed a third time', () => {
      const r = buildCampReceipt(v({ tax: hst, fee: 388, feeTax: 45 }), null);
      assert.deepEqual(r.keys.at(-1), { label: 'Paid on', value: 'Sat, May 1, card' });
      assert.ok(!r.taxRows.some(x => x.amount === '$100.00'));
    });
    it('several payments are each listed, camp fees only, after the total', () => {
      const r = buildCampReceipt(v({ fee: 500, payments: [{ day: '2027-05-01', method: 'card', cents: 4000 }, { day: '2027-06-01', method: 'card', cents: 6000 }] }), null);
      assert.ok(!r.keys.some(k => k.label === 'Paid on'));
      const labels = r.taxRows.map(x => x.label);
      assert.ok(labels.indexOf('Total paid') < labels.findIndex(l => l.startsWith('Camp fees paid')));
      assert.equal(r.taxRows.filter(x => x.label.startsWith('Camp fees paid')).length, 2);
    });
    it('no card fee means no second total: the camp fees already are what was paid', () => {
      const r = buildCampReceipt(v({ fee: 0 }), null);
      assert.ok(!r.taxRows.some(x => x.strong));
    });
    it('all the camp fees back but the family\'s card fee kept: it never says nothing is held, and the refund comes before "less refunds"', () => {
      const r = buildCampReceipt(v({ fee: 500, total: 0, refunds: [{ day: '2027-05-09', method: 'card', cents: 10000 }] }, 2), null);
      assert.equal(r.reversed, null);
      const labels = r.taxRows.map(x => x.label);
      assert.ok(labels.findIndex(l => l.startsWith('Refunded')) < labels.indexOf('Total paid, less refunds'));
      assert.equal(r.taxRows.find(x => x.strong)?.amount, '$5.00');
    });
    it('a refund reads "less refunds"; a fully reversed receipt has no total paid', () => {
      assert.ok(buildCampReceipt(v({ fee: 500, total: 5000, refunds: [{ day: '2027-05-09', method: 'card', cents: 5000 }] }), null).taxRows.some(x => x.label === 'Total paid, less refunds' && x.amount === '$55.00'));
      assert.ok(!buildCampReceipt(v({ fee: 0, total: 0, refunds: [{ day: '2027-05-09', method: 'card', cents: 10000 }] }, 2), null).taxRows.some(x => x.strong));
    });
    it('a child\'s HST share that is a cent off the straight rate says why; one that is not says nothing', () => {
      const off = buildCampReceipt(v({ tax: { ...hst, cents: 1151 }, fee: 388, feeTax: 45 }), null).foot.join(' ');
      assert.match(off, /worked out once on each whole payment/);
      assert.match(off, /combined amount/);
      assert.doesNotMatch(buildCampReceipt(v({ tax: hst }), null).foot.join(' '), /worked out once/);
    });
  });
  it('the file is named by the reference, never the child', () => {
    assert.equal(campReceiptFilename('CP-4F2A', 1), 'camp-receipt-CP-4F2A.pdf');
    assert.equal(campReceiptFilename('CP-4F2A', 3), 'camp-receipt-CP-4F2A-v3.pdf');
  });
});

describe('what a family is emailed', () => {
  it('an acceptance says what is owed and by when, and asks for nothing by button', () => {
    assert.equal(MW.email.owes('Week 2', 25000, 10000, '2027-06-01'),
      'Week 2 costs $250.00. The deposit, $100.00, is due now, and the rest by Tue, Jun 1. Your sign-up page shows how to pay.');
    assert.equal(MW.email.owes('Week 2', 25000, 25000, '2027-06-01'), 'Week 2 costs $250.00, due now. Your sign-up page shows how to pay.');
  });
  it('an offer on a session with a price names what keeping it costs, one page to do it on, and no other offer (/legal S4, CASL)', () => {
    const O = CW.email.offer;
    assert.equal(O.keepOnline('Week 2', '$250.00', '$100.00', 'Sun, Jun 6', 'Tue, Jun 1'), 'Week 2 costs $250.00. To keep the spot, pay the deposit, $100.00, on your sign-up page by the end of Sun, Jun 6. The rest is due by Tue, Jun 1.');
    assert.equal(O.keepOnline('Week 2', '$250.00', null, 'Sun, Jun 6', null), 'Week 2 costs $250.00. To keep the spot, pay it on your sign-up page by the end of Sun, Jun 6.');
    assert.match(O.keepDirect('Northside Baseball', '$250.00'), /\$250\.00 is owed to Northside Baseball/);
  });
  it('no email word names Stripe to a family (the club\'s side may)', () => {
    const src = read('lib/club-camp-money-words.ts');
    const emails = src.slice(src.indexOf('  email: {'), src.indexOf("  /** The club's notices"));
    assert.ok(emails.length > 1000);
    assert.doesNotMatch(emails, /Stripe/);
  });
  it('no camp email is built with a child\'s name or year (/legal MUST 1)', () => {
    assert.doesNotMatch(read('lib/club-camp-mail.ts'), /child\.name|childName|birthYear|birth_year/);
  });
});

describe('the source holds', () => {
  it('the sign-up shows the refund policy the family agrees to, and refuses one that moved while they typed', () => {
    assert.match(read('app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx'), /readCampTerms\(/);
    assert.match(read('lib/club-camp-signup-place.ts'), /policy_changed/);
  });
  it('the refund policy and the seller\'s address are read beside the pay buttons (/legal S4)', () => {
    const src = read('components/public/CampMoneyParts.tsx');
    const pay = src.slice(src.indexOf('export function CampPayBlock'), src.indexOf('export function CampChildMoney'));
    assert.ok(pay.indexOf('<Policy ') > 0 && pay.indexOf('<Policy ') < pay.indexOf('css.payWays'));
    assert.match(pay, /P\.seller\(clubName, m\.sellerAddress\)/);
    assert.match(read('lib/club-camp-money-server.ts'), /export const CAMP_RECORD_COLUMNS = '[^']*\bseller_address\b/, 'the address is read, not only typed');
  });
  it('nothing about a child reaches Stripe', () => {
    const src = read('lib/club-camp-money-server.ts');
    const open = src.slice(src.indexOf('export async function openCampPage('), src.indexOf('export async function campDebitStarted('));
    assert.ok(open.length > 500);
    assert.doesNotMatch(open, /child(Name|\.name)|birth/);
  });
  it('the club\'s money doors open for whoever opens Events, behind the camps hold, one camp of this club at a time', () => {
    const src = read('app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/money/route.ts');
    const at = src.slice(src.indexOf('async function at('), src.indexOf('export const GET'));
    assert.match(at, /^async function at\([^\n]+\n  if \(!campsOpen\(\)\)[^\n]+\n  const gate = await requireEvents\(req\);/);
    assert.match(at, /readClubEvent\(gate\.ctx\.org\.id, eventId\);\n  if \(!event \|\| !isCampKind\(event\.kind\)\)/);
    assert.equal(src.split('const a = await at(req, params);').length - 1, 2, 'both verbs go through it');
  });
  it('the books hold together (/accounting S4 findings 1 to 5)', () => {
    const a = read('supabase/migrations/668_a_camp_is_paid.sql'), b = read('supabase/migrations/669_a_camp_gives_money_back.sql');
    // The fee's tax rides each share, and the receipt counts it.
    assert.match(a, /v_ftaxes := club_camp_split\(coalesce\(v_fee_tax, 0\), v_fees\);/);
    assert.match(a, /'feeTax', case when v_r\.tax_class = 'taxable' then greatest\(v_ftax, 0\) else 0 end/);
    assert.match(b, /v_ftaxes := club_camp_split\(v_ftax, v_fees\);/);
    // A sign-up gone with no money keeps no email on its pay page.
    const leaves = a.slice(a.indexOf('function public.club_camp_signup_leaves_record'), a.indexOf('function public.club_camp_names_clear'));
    assert.match(leaves, /update online_payments o set payer_email = null/);
    // A credit note number is never given twice.
    assert.match(b, /if v_f\.note_number is not null then\n    v_no := v_f\.note_number;/);
    assert.doesNotMatch(b, /note_number = null/);
    // The fee tax goes back by running total.
    assert.match(b, /least\(v_fbefore \+ v_fee, v_p\.fee_cents\)/);
    // Mark refunded refuses a day before the money.
    assert.match(b, /or p_on < \(select p\.paid_on from club_camp_refund_parts t join club_camp_payments p/);
  });
  it('the paid record is kept six years after the camp\'s year, then its names go (C13)', () => {
    const src = read('supabase/migrations/668_a_camp_is_paid.sql');
    assert.match(src, /where names_cleared_at is null and signup_id is null\n\s+and extract\(year from \(now\(\) at time zone 'America\/Toronto'\)\) > extract\(year from camp_ends_on\) \+ 6/);
  });
});

describe('Session 4 close: what /review fixed (2026-12-21)', () => {
  it('a cancelled session or camp owes nothing in the money read, as in what is due', () => {
    const src = read('supabase/migrations/668_a_camp_is_paid.sql');
    const at = src.indexOf('create or replace function public.club_camp_money(');
    const fn = src.slice(at, src.indexOf('$$;', at));
    assert.match(fn, /\(e\.cancelled_at is null and s\.cancelled_at is null\) as runs/);
    assert.match(fn, /case when r\.state in \('accepted', 'offered'\) and r\.runs is not false/);
  });
  it('a session with no deposit gives its children none (least() skips a null)', () => {
    assert.match(read('supabase/migrations/668_a_camp_is_paid.sql'), /case when s\.deposit_cents is null then null else nullif\(least\(s\.deposit_cents, new\.price_cents\), 0\) end/);
  });
  it('answering a request the family took back meanwhile refunds nothing', () => {
    assert.match(read('supabase/migrations/669_a_camp_gives_money_back.sql'),
      /where id = p_request and record_id = p_record and state = 'open';\n\s+-- [^\n]*\n\s+if not found then raise exception using errcode = 'ES092'/);
  });
  it('Stripe is asked for a refund only after the part is read again', () => {
    const src = read('lib/club-camp-refund-server.ts');
    const fn = src.slice(src.indexOf('async function askStripe('), src.indexOf('async function askParts('));
    assert.ok(fn.indexOf('await partById(seen.id)') > 0 && fn.indexOf('await partById(seen.id)') < fn.indexOf('refundToCard('));
  });
  it('Mark refunded needs how the club sent it', () => {
    const src = read('lib/club-camp-refund-server.ts');
    const fn = src.slice(src.indexOf('export async function markCampRefunded('), src.indexOf("supabaseAdmin.rpc('club_camp_refund_marked'"));
    assert.match(fn, /if \(!\(PAY_METHODS as readonly unknown\[\]\)\.includes\(method\)\) return no\(400, MW\.check\.refundRefused\);/);
  });
  it('a debit started or returned reads what the payment is for BEFORE its step (a retry then redoes both)', () => {
    const src = read('lib/online-payment-landing.ts');
    for (const [name, rpc] of [['async function startClearing(', "'online_payment_clearing'"], ['async function markReturned(', "'online_payment_returned'"]]) {
      const fn = src.slice(src.indexOf(name), src.indexOf('\n}\n', src.indexOf(name)));
      assert.ok(fn.indexOf('await flowOf(opId)') > 0 && fn.indexOf('await flowOf(opId)') < fn.indexOf(rpc), name);
    }
  });
  it('a refusal because the money moved reads the sign-up again in the club\'s windows', () => {
    assert.match(read('components/admin/kit/club/events/campApi.ts'), /stale: r\.status === 409/);
    const w = read('components/admin/kit/club/events/CampMoneyWindows.tsx');
    assert.match(w, /if \(r\.stale\) onStale\(r\.error\);/);
    assert.match(w, /if \(r\.stale\) onStale\(\); \}/);
  });
  it("a camp's receipt is behind the camps hold, whatever paid events say", () => {
    assert.match(read('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts'),
      /if \(found && isCampKind\(found\.event\.kind\)\) \{\n\s+if \(!campsOpen\(\)\) return gone\(\);/);
  });
});

describe('Session 4 review calls 4 to 6, ruled by the owner (2026-12-21)', () => {
  const src = read('supabase/migrations/668_a_camp_is_paid.sql');
  it("call 4: an unpaid camp page's email goes 90 days after it opened, by 606's clean-up, which keeps its rule", () => {
    const at = src.indexOf('CREATE OR REPLACE FUNCTION public.club_event_unpaid_email_sweep()');
    assert.ok(at > 0);
    const fn = src.slice(at, src.indexOf('END $$;', at));
    assert.match(fn, /p\.flow IN \('event', 'camp'\)/);
    for (const rule of ["p.status IN ('open', 'expired')", 'p.paid_at IS NULL', 'p.stripe_payment_intent_id IS NULL', "p.created_at <= now() - interval '90 days'", 'LIMIT 1000']) {
      assert.ok(fn.includes(rule), rule);
    }
  });
  it('call 5: a credit note number is unique per club, for camps as for paid events', () => {
    assert.match(src, /create unique index if not exists club_camp_refunds_note_uniq on public\.club_camp_refunds \(org_id, note_number\) where note_number is not null;/);
    assert.match(read('supabase/migrations/584_money_goes_back_on_a_club_event.sql'), /unique \(org_id, number\)/);
  });
  it('call 6: money history is never deleted with its parent (NO ACTION, re-made for a database that ran an earlier 668)', () => {
    const keys = [
      ['club_camp_payments', 'record_id', 'club_camp_records'],
      ['club_camp_refunds', 'record_id', 'club_camp_records'],
      ['club_camp_refund_parts', 'refund_id', 'club_camp_refunds'],
      ['club_camp_refund_parts', 'payment_id', 'club_camp_payments'],
      ['club_camp_refund_parts', 'online_payment_id', 'online_payments'],
    ];
    for (const [t, c, p] of keys) {
      const name = `${t}_${c}_fkey`;
      assert.ok(src.includes(`alter table public.${t} drop constraint if exists ${name},\n  add constraint ${name} foreign key (${c}) references public.${p}(id);`), name);
      const table = src.slice(src.indexOf(`create table if not exists public.${t} (`), src.indexOf('\n);', src.indexOf(`create table if not exists public.${t} (`)));
      const col = table.split('\n').find(l => l.trim().startsWith(`${c} `)) ?? '';
      assert.ok(col.includes(`references public.${p}(id)`) && !col.includes('on delete'), `${t}.${c}`);
    }
  });
});

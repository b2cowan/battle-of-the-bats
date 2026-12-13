/**
 * Board Ready Stage 5 Part 4 Session 4B, Session 1 (mig 589): Ask to withdraw, part refunds, credit notes for every taxable refund,
 * Mark refunded's email. The rules the words and the code hold (build prompt BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md; /legal 4B
 * M4, M6, M8, S2, S3; /accounting 4B MUST 3–6, SHOULD 1, 6, 7):
 *   1. no attendee is named in a family email, its subject or heading, or the club's notice (counts there);
 *   2. the yes email is picked by what the refund did (card / bank accepted, Stripe refused, paid the club directly);
 *   3. Exempt or unregistered never reads "credit note" or HST; a pending taxable refund says two emails, never "one";
 *   4. Mark refunded's line says what the email will say (/legal M8); with no tax, no one is emailed;
 *   5. the credit note's fee row says it is part of the amount (/accounting SHOULD 1);
 *   6. the database: a withdrawal is never whole, every earlier refund counts, the parts are stored once.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REFUND_WORDS as RW, WITHDRAW_WORDS as WD, namesOrCount, peopleCount, questionsOnPage } from '../../lib/club-event-refund-words';

const read = (p: string) => readFileSync(p, 'utf8');
const NAMES = /Daniel|Kemi|Ngozi|Ada|Tobi|Priya|Maya/;
const C = 'Riverdale Minor Ball';
const E = 'Year-end banquet';
const Q = 'info@riverdaleball.ca';

describe('a family email and the club\'s notice name no attendee (/legal 4B M4)', () => {
  const emails = [
    WD.email.subject(E), WD.email.yesHeading, WD.email.everyoneHeading, WD.email.noHeading,
    WD.email.yes(C, E, 1, 1500, 'card', 0, Q), WD.email.yes(C, E, 2, 3000, 'bank_debit', 71, Q),
    WD.email.yesDirect(C, E, 1, 1500, Q), WD.email.yesRefused(C, E, 1, 1500, 'card', Q), WD.email.yesNothing(C, E, 1, Q),
    WD.email.everyone(C, E, 11517, 'card', Q), WD.email.everyoneDirect(C, E, 5500, Q), WD.email.everyoneRefused(C, E, 5500, 'card', Q),
    WD.email.everyoneNothing(C, E, Q), WD.email.no(C, E, 1),
    WD.recorded.subject(C, E), WD.recorded.heading(C), WD.recorded.body(C, 5500, 'Tue, Jun 29', 'etransfer', Q),
  ];
  it('counts people, never names them; never Stripe, pending or places', () => {
    for (const w of emails) {
      assert.doesNotMatch(w, NAMES, w);
      assert.doesNotMatch(w, /Stripe|pending|places/i, w);
    }
    assert.match(WD.email.yes(C, E, 1, 1500, 'card', 0, Q), /has taken 1 person off your sign-up/);
    assert.match(WD.email.no(C, E, 3), /withdraw 3 people from/);
  });
  it('the subject says what the request was, and gives no answer away ("Your request to withdraw from {Event}")', () => {
    assert.equal(WD.email.subject(E), 'Your request to withdraw from Year-end banquet');
  });
  it('the club\'s notice is the contact and a count', () => {
    assert.equal(WD.notice.title(E), 'Asked to withdraw: Year-end banquet');
    assert.equal(WD.notice.body('Daniel Okafor', 1, 'Tue, Apr 20'), 'Daniel Okafor asked to withdraw 1 person on Tue, Apr 20.');
    assert.equal(peopleCount(2), '2 people');
  });
  it('the family page and the club\'s windows say first names, never more than two', () => {
    assert.equal(namesOrCount(['Kemi']), 'Kemi');
    assert.equal(namesOrCount(['Kemi', 'Ada']), 'Kemi and Ada');
    assert.equal(namesOrCount(['Kemi', 'Ada', 'Tobi']), '3 people');
    assert.equal(WD.mine.go(['Kemi'], false), 'Ask to withdraw Kemi');
    assert.equal(WD.club.go(1500, ['Kemi'], false), 'Refund $15.00 and take Kemi off the list');
  });
});

describe('the yes email is picked by what the refund did (/legal 4B M6)', () => {
  it('card and bank: back the way it came; the fee share said when it went back', () => {
    assert.match(WD.email.yes(C, E, 1, 1500, 'card', 0, Q), /refunded \$15\.00, back to the card you paid with\. Your card company decides when it shows\. The rest/);
    assert.match(WD.email.yes(C, E, 1, 1571, 'card', 71, Q), /That includes \$0\.71 of the processing fee you paid\. The rest of your sign-up stays as it is\./);
    assert.match(WD.email.yes(C, E, 1, 1500, 'bank_debit', 0, Q), /about 3 business days/);
  });
  it('Stripe refused it, or the club was paid directly: the club returns it another way, never "back to the card"', () => {
    for (const w of [WD.email.yesRefused(C, E, 1, 1500, 'card', Q), WD.email.yesDirect(C, E, 1, 1500, Q)]) {
      assert.doesNotMatch(w, /back to the card|decides when it shows/);
      assert.match(w, /To arrange it, write to info@riverdaleball\.ca\./);
    }
  });
  it('a no keeps the sign-up and gives the policy and who to write to (/legal S2)', () => {
    assert.match(WD.email.no(C, E, 1), /Your sign-up and your payment stay as they are, and you keep the same spots\./);
    assert.equal(WD.email.policy('Full refund up to 14 days before.'), 'Its refund policy: Full refund up to 14 days before.');
    assert.equal(WD.mine.saidNo(C, 'Tue, Apr 20', Q), 'Riverdale Minor Ball couldn’t approve your request on Tue, Apr 20. Your sign-up stays as it is. Questions? Write to info@riverdaleball.ca.');
  });
});

describe('the club\'s answer window says what the family is sent, by rail and tax class (/accounting 4B MUST 4, SHOULD 6, 7)', () => {
  const base = { amount: 1500, names: ['Kemi'], contact: 'Daniel Okafor', everyone: false, spots: 1 };
  it('Exempt or unregistered: no credit note, no HST', () => {
    for (const rail of ['card', 'bank_debit', null] as const) {
      const w = WD.club.line({ ...base, rail, taxable: false });
      assert.doesNotMatch(w, /credit note|HST|GST/, w);
      assert.match(w, /Daniel Okafor gets one email with your answer\.$/);
    }
  });
  it('a card refund on a taxable sign-up: one email with the credit note; a bank refund: two, the note when it\'s done', () => {
    assert.match(WD.club.line({ ...base, rail: 'card', taxable: true }), /gets an email with your answer\. The credit note is in it, or in a second email if the refund is still on its way\.$/);
    const bank = WD.club.line({ ...base, rail: 'bank_debit', taxable: true });
    assert.match(bank, /in about 3 business days/);
    assert.match(bank, /an email with your answer now, and the credit note when the refund is done\./);
    assert.doesNotMatch(bank, /one email/);
  });
  it('a recorded payment goes on Refund by hand; nothing left moves no money', () => {
    assert.match(WD.club.line({ ...base, rail: null, taxable: true }), /^\$15\.00 goes on your Pending refunds list\./);
    assert.match(WD.club.line({ ...base, amount: 0, rail: 'card', taxable: true }), /no money comes back for them, so no money moves/i);
  });
  it('the fee line has its figure and says the club carries it', () => {
    assert.match(WD.club.feeHint('Daniel Okafor', 588, 71), /Refunding their share costs you \$0\.71\. Stripe and FieldLogicHQ don’t return that fee to you/);
    assert.equal(WD.club.already(5000), '$50.00 already refunded in Stripe on this sign-up.');
  });
});

describe('Mark refunded and the credit note', () => {
  it('the window says what the taxable email says, and that no one is emailed without tax (/legal M8)', () => {
    assert.equal(WD.recorded.windowTaxable('Priya Shah', 5500, 'Tue, Jun 29', 'etransfer'),
      'Priya Shah gets an email with your credit note saying you returned $55.00 on Tue, Jun 29 by e-transfer. It can’t be taken back, so press Mark refunded only once you have sent the money.');
    assert.equal(WD.recorded.windowUntaxed('Priya Shah'), 'Priya Shah isn’t emailed.');
    assert.equal(WD.recorded.subject(C, E), 'Riverdale Minor Ball recorded your refund: Year-end banquet');
  });
  it('the fee row says it is part of the amount (/accounting SHOULD 1)', () => {
    assert.equal(RW.email.creditNote.fee(71, 8, 'HST'), 'Of this, processing fee $0.71, which includes $0.08 HST.');
  });
  it('Mark refunded emails only a taxable sign-up, with its note (ruling 5)', () => {
    const src = read('lib/club-event-refund-server.ts');
    assert.match(src, /await tellRecorded\(refundId, on, method/);
    assert.match(src, /m\.tax_class !== 'taxable'/);
  });
  it('a part refund made in Stripe carries its credit note (ruling 7)', () => {
    const src = read('lib/club-event-refund-server.ts');
    assert.doesNotMatch(src, /const block = r\.whole \? await noteBlock/);
  });
});

describe('the database (mig 589)', () => {
  const sql = read('supabase/migrations/589_a_family_asks_to_withdraw.sql');
  it('a withdrawal is never whole, and every refund stores its parts once', () => {
    assert.match(sql, /\(reason <> 'withdraw' or not whole\)/);
    assert.match(sql, /amount_cents = tickets_cents \+ fee_back_cents/);
  });
  it('every earlier refund of every reason counts (/accounting 4B MUST 5)', () => {
    const prior = sql.slice(sql.indexOf('function public.club_event_refund_prior'), sql.indexOf('revoke all on function public.club_event_refund_prior'));
    assert.match(prior, /r\.reason <> 'late_payment' and r\.status not in \('void', 'failed'\)/);
    assert.doesNotMatch(prior, /stripe_dashboard/);
  });
  it('a credit note for every refund of a taxable sign-up, not only a whole one (MUST 4)', () => {
    const done = sql.slice(sql.indexOf('function public.club_event_refund_done'), sql.indexOf('revoke all on function public.club_event_refund_done'));
    assert.match(done, /if v_m\.tax_class = 'taxable' then/);
    assert.doesNotMatch(done, /tax_class = 'taxable' and v_r\.whole/);
  });
  it('a yes deletes the withdrawn people\'s answers at once (/legal 4B S4)', () => {
    assert.match(sql, /delete from club_form_answers a where a\.subject_table = 'club_event_signup_people' and a\.subject_id = any\(v_ids\)/);
  });
  it('a yes for part of a sign-up refunds only money the club still holds (review 2026-12-02)', () => {
    const answer = sql.slice(sql.indexOf('function public.club_event_withdraw_answer'), sql.indexOf('revoke all on function public.club_event_withdraw_answer'));
    assert.match(answer, /v_m\.state <> 'paid' or \(v_m\.reversed_at is not null and v_m\.received_again_at is null\)/);
    assert.match(answer, /errcode = 'ES050'/);
    assert.ok(answer.indexOf("errcode = 'ES050'") < answer.indexOf('club_event_refund_open_parts'), 'checked before any refund opens');
    assert.match(read('lib/club-event-refund-server.ts'), /case 'ES050': return \{ ok: false, status: 409, error: WD\.club\.say\.paymentGone \}/);
  });
  it('Mark received is never undone once a withdrawal or a Stripe-dashboard refund has begun (review 2026-12-02)', () => {
    const undo = sql.slice(sql.indexOf('function public.club_event_payment_undo'), sql.indexOf('revoke all on function public.club_event_payment_undo'));
    assert.match(undo, /r\.reason in \('cancel', 'take_off', 'withdraw', 'stripe_dashboard'\)/);
    assert.match(read('components/admin/kit/club/events/WhosComing.tsx'), /const canUndo = .*&& !m\.parts\.length;/);
  });
  it('the request and the receipt carry counts, never a name', () => {
    const table = sql.slice(sql.indexOf('create table if not exists public.club_event_withdraw_requests'), sql.indexOf('create unique index if not exists club_event_withdraw_requests_open_uniq'));
    assert.doesNotMatch(table, /first_name|last_name|contact/);
  });
});

describe('the answer clears the club\'s notice and our fee stays ours', () => {
  const src = read('lib/club-event-refund-server.ts');
  it('answering clears Needs attention (house league\'s pattern)', () => {
    assert.match(src, /clearSettled\(\{ orgIds: \[org\.id\], kinds: \['event_withdraw_request'\] \}\)/);
  });
  it('a withdrawal goes to Stripe through the one refund door (whose fee rule board-ready-stage5-p4-refund.test.ts holds)', () => {
    assert.match(src, /makeClubRefund\(res\.refundId\)/);
  });
});

describe('the /legal 4B close: what the words promise is what the product does', () => {
  it('"taxable" in the windows is the sign-up\'s tax CLASS, never "the club has a GST/HST number" (an Exempt sign-up has one too)', () => {
    const w = read('components/admin/kit/club/events/WhosComing.tsx');
    assert.doesNotMatch(w, /taxNumber != null/);
    assert.match(w, /const taxable = m\.taxClass === 'taxable'/);
    assert.match(w, /taxable=\{!!m && m\.taxClass === 'taxable'\}/);
  });
  it('the recorded-payment note promises the credit note only on a Taxable sign-up', () => {
    assert.match(WD.club.byHandNote(true), /The family gets the credit note then\./);
    assert.doesNotMatch(WD.club.byHandNote(false), /credit note/);
  });
  it('the everyone email says the processing fee came back only when a fee did', () => {
    assert.match(WD.email.everyone(C, E, 11517, 'card', Q, 71), /including the processing fee you paid/);
    assert.doesNotMatch(WD.email.everyone(C, E, 11517, 'card', Q, 0), /processing fee/);
    assert.doesNotMatch(WD.email.everyone(C, E, 11517, 'card', Q), /processing fee/);
  });
  it('"already refunded" is never said where nothing was paid for the person (a $0.00 ticket, an unticked fee)', () => {
    for (const w of [WD.email.yesNothing(C, E, 1, Q), WD.email.everyoneNothing(C, E, Q), WD.club.line({ amount: 0, rail: 'card', names: ['Kemi'], contact: 'Daniel Okafor', taxable: true, everyone: false, spots: 1 })]) {
      assert.doesNotMatch(w, /already refunded/i, w);
    }
  });
  it('a yes that left the family\'s fee out says so (S3)', () => {
    assert.match(WD.email.yes(C, E, 1, 1500, 'card', 0, Q, 71), /The \$0\.71 processing fee isn’t part of this refund\./);
    assert.doesNotMatch(WD.email.yes(C, E, 1, 1500, 'card', 0, Q, 0), /processing fee/);
  });
  it('the withdrawn line says "refunded" only once the refund is, and never prints a price the refund did not move', () => {
    assert.equal(WD.club.withdrawnLine('Tue, Apr 20', { amount: 1500, status: 'succeeded' }), 'Withdrawn Tue, Apr 20, refunded $15.00');
    assert.equal(WD.club.withdrawnLine('Tue, Apr 20', { amount: 1500, status: 'pending' }), 'Withdrawn Tue, Apr 20, refund on its way');
    assert.equal(WD.club.withdrawnLine('Tue, Apr 20', { amount: null, status: 'by_hand' }), 'Withdrawn Tue, Apr 20, refund to send by hand');
    assert.equal(WD.club.withdrawnLine('Tue, Apr 20', null), 'Withdrawn Tue, Apr 20');
  });
  it('a page or a document never tells anyone to "reply to this email"', () => {
    assert.equal(questionsOnPage(null), '');
    assert.equal(questionsOnPage(Q), `Questions? Write to ${Q}.`);
    assert.doesNotMatch(WD.mine.saidNo(C, 'Tue, Apr 20', null), /Reply to this email/);
  });
  it('the receipt PDF carries no "Generated by" line and no Exported date (the club is its issuer, it has one date)', () => {
    assert.match(read('lib/export/pdf.ts'), /stampFooters\(doc, \{ \.\.\.settings, showBranding: false, showDateStamp: false \}\)/);
  });
});

describe('the /marketing pass (Session 1 close): calm, plain, one word for one thing', () => {
  it('the no email softens the answer, keeps the facts, and never says "held" of a paid sign-up', () => {
    const t = WD.email.no(C, E, 1);
    assert.match(t, /has looked at your request to withdraw 1 person from Year-end banquet and can’t approve it\./);
    assert.match(t, /Your sign-up and your payment stay as they are, and you keep the same spots\.$/);
    assert.doesNotMatch(t, /\bheld\b|said no/);
  });
  it('the Stripe-refused emails name the club, never "it", and the partial one says the rest stays', () => {
    const a = WD.email.yesRefused(C, E, 1, 1500, 'card', Q);
    const b = WD.email.everyoneRefused(C, E, 5500, 'bank_debit', Q);
    for (const t of [a, b]) { assert.doesNotMatch(t, /\bIt couldn|so it will/); assert.match(t, /Riverdale Minor Ball couldn’t send your refund of \$\d+\.\d\d back to your (card|bank account), so Riverdale Minor Ball will return the money another way\./); }
    assert.match(a, /The rest of your sign-up stays as it is\.$/);
  });
  it('"already refunded" says everything, and the money card says what is still paid', () => {
    assert.match(RW.email.cancelled.refundedBefore(C, E, 'Sat, Jun 5'), /Everything you paid has already been refunded/);
    assert.match(RW.email.takenOff.nothing(C, E), /Everything you paid has already been refunded/);
    assert.equal(WD.mine.refunded(1500, 'Tue, Apr 20', 11588), 'Refunded $15.00 on Tue, Apr 20. Still paid after this refund: $115.88.');
  });
  it('after the request is sent the family is no longer told to tick; the desk notice names the contact if the payer has no name', () => {
    assert.match(WD.mine.askedMoved('Tue, Apr 20', C), /for the people you asked about\./);
    assert.doesNotMatch(WD.mine.askedMoved('Tue, Apr 20', C), /tick/);
    assert.match(read('lib/club-event-refund-server.ts'), /\.trim\(\) \|\| 'The contact'/);
  });
});

describe('a credit note or a refund email that did not go is never reported as sent (/legal 4B Session 1 close)', () => {
  it('the Stripe-refund notice says "was emailed" only when it was, and otherwise says where to resend it', () => {
    const sent = RW.notice.fromStripeBody(1500, 'Daniel Okafor', 'Tue, Apr 20', true, false, true);
    const lost = RW.notice.fromStripeBody(1500, 'Daniel Okafor', 'Tue, Apr 20', true, false, false);
    assert.match(sent, /The family was emailed\./);
    assert.doesNotMatch(lost, /was emailed/);
    assert.match(lost, /The family wasn’t emailed the credit note\. Open the receipt on this sign-up and press Email the receipt to the family\./);
    // no tax, no note: the sentence doesn't mention one
    assert.doesNotMatch(RW.notice.fromStripeBody(1500, 'Daniel Okafor', 'Tue, Apr 20', false, false, false), /credit note/);
  });
  it('Mark refunded says so when the credit note email did not go, and names the button that resends it', () => {
    assert.equal(RW.club.byHand.markDone, 'Marked refunded.');
    const t = RW.club.byHand.markDoneNotEmailed('Daniel Okafor');
    assert.match(t, /^Marked refunded\. Daniel Okafor wasn’t emailed the credit note\./);
    assert.ok(t.includes(WD.club.receiptEmail), 'the sentence names the same button the sign-up window shows');
  });
  it('markRefunded reports emailed:false only when an email was owed and failed; the route and the window pass it on', () => {
    const server = read('lib/club-event-refund-server.ts');
    assert.match(server, /return emailed \? \{ ok: true \} : \{ ok: true, emailed: false \};/);
    assert.match(server, /RW\.notice\.fromStripeBody\(.*r\.whole, emailed\)/);
    assert.match(read('app/api/admin/events/[eventId]/refunds/[refundId]/route.ts'), /done\.emailed === false \? \{ ok: true, emailed: false \}/);
    assert.match(read('components/admin/kit/club/events/RefundByHand.tsx'), /r\.data\.emailed === false \? B\.markDoneNotEmailed\(name\) : B\.markDone/);
  });
});

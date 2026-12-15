/**
 * A TEAM'S BILL FOR EVENT TICKETS, shown and confirmed (Board Ready Stage 5 Part 5 Session 3 part 2a; mig 629; asks 67 to 75,
 * ruled 2026-12-11). The pure parts: the bill document's words, the Teams pay by rule, and the source rules the build is checked
 * against (every route behind the paid events switch, no hold day for a team, the refund list names the team, mig 629's refusals).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { buildTeamBill, RECEIPT_WORDS as W } from '../../lib/club-event-receipt-words.ts';
import { checkEventDraft, FREE_PRICE_DRAFT, type ClubEventDraft } from '../../lib/club-events.ts';
import { TEAM_BILL_WORDS } from '../../lib/club-event-team-bill-words.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const day = (iso: string) => `D(${iso})`;

const BILL = {
  ref: 'RB-9001', issuedOn: '2027-05-01', payerName: 'U13 Rep', payerContact: 'Coach A',
  eventName: 'Year-end banquet', eventDay: '2027-06-26', eventTime: '6:00 p.m.', venue: 'Riverdale Legion Hall',
  taxClass: 'taxable' as const, taxName: 'HST' as const, taxRateBp: 1300,
  seller: { name: 'Riverdale Minor Ball', address: '42 Lions Park Rd, Riverdale ON', taxNumber: '12345 6789 RT0001' },
  contact: 'info@riverdaleball.ca',
  body: {
    adults: 20, children: 6, priceKind: 'adult_child' as const, adultCents: 3000, childCents: 2333, feeCents: 0, feeTaxCents: 0,
    ticketsTaxCents: 8513, chargeCents: 74000, totalCents: 74000, refunds: [], rows: [], notes: [],
  },
  dueOn: '2027-06-11', howToPay: '  e-Transfer to treasurer@riverdaleball.ca  ',
};

describe('the bill document (ask 70): a bill, never a receipt, until the club confirms it', () => {
  it('titles itself a bill, names the team and its coach, the pay-by day and how to pay', () => {
    const l = buildTeamBill(BILL, day);
    assert.equal(l.title, W.bill.title);
    assert.deepEqual(l.keys.map(k => k.label), [W.keys.billedTo, W.keys.contact, W.keys.event, W.keys.payBy, W.keys.howToPay]);
    assert.equal(l.keys[0].value, 'U13 Rep');
    assert.equal(l.keys[1].value, 'Coach A');
    assert.equal(l.keys[3].value, 'D(2027-06-11)');
    assert.equal(l.keys[4].value, 'e-Transfer to treasurer@riverdaleball.ca');
    assert.equal(l.total?.label, W.bill.total);
    assert.ok(l.foot.includes(W.bill.notReceipt));
    assert.equal(l.reversed, null);
    assert.deepEqual(l.notes, []);
  });
  it('leaves out a blank how-to-pay and a missing contact, never an empty key', () => {
    const l = buildTeamBill({ ...BILL, payerContact: null, howToPay: '   ' }, day);
    assert.deepEqual(l.keys.map(k => k.label), [W.keys.billedTo, W.keys.event, W.keys.payBy]);
  });
});

describe('Teams pay by (ask 72): never after Sign up by, else the event’s first day', () => {
  const base: ClubEventDraft = {
    name: 'Banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '', severalDays: false, allDay: true, startTime: '', endTime: '',
    venueId: 'v', shownTo: 'everyone', about: '', signupsOn: true, signupSpots: '120', signupClosesOn: '2027-06-19',
    ...FREE_PRICE_DRAFT, priceKind: 'one', price: '30.00', signupWho: 'team',
  };
  it('a day on or before the close is kept', () => {
    const r = checkEventDraft({ ...base, teamsPayBy: '2027-06-11' });
    assert.ok(r.ok && r.value.paid.teamsPayBy === '2027-06-11');
    const same = checkEventDraft({ ...base, teamsPayBy: '2027-06-19' });
    assert.ok(same.ok && same.value.paid.teamsPayBy === '2027-06-19');
  });
  it('a day after the close is refused where the window shows it', () => {
    const r = checkEventDraft({ ...base, teamsPayBy: '2027-06-20' });
    assert.ok(!r.ok && /Teams pay by can’t be after Sign up by/.test(r.errors.teamsPayBy ?? ''));
    const noClose = checkEventDraft({ ...base, signupClosesOn: '', teamsPayBy: '2027-06-27' });
    assert.ok(!noClose.ok && noClose.errors.teamsPayBy === 'Teams pay by can’t be after the event’s first day.');
  });
  it('a day kept behind the field (families only, or free) that no longer fits is dropped, never saved', () => {
    const fam = checkEventDraft({ ...base, signupWho: 'family', teamsPayBy: '2027-06-20' });
    assert.ok(fam.ok && fam.value.paid.teamsPayBy === null);
    const free = checkEventDraft({ ...base, ...FREE_PRICE_DRAFT, signupWho: 'team', teamsPayBy: '2027-06-20' });
    assert.ok(free.ok && free.value.paid.teamsPayBy === null);
  });
  it('blank stays blank', () => {
    const r = checkEventDraft({ ...base, teamsPayBy: '' });
    assert.ok(r.ok && r.value.paid.teamsPayBy === null);
  });
});

describe('the words (asks 67, 69, 74)', () => {
  it('a Coming due row and the Teams view say what the bill is, in the club’s own word', () => {
    assert.equal(TEAM_BILL_WORDS.club.what('Year-end banquet'), 'Year-end banquet tickets');
    assert.equal(TEAM_BILL_WORDS.club.title, 'Bill for event tickets');
  });
});

describe('source rules', () => {
  const mig = read('supabase/migrations/629_a_team_bill_is_shown_and_confirmed.sql');
  it('mig 629: the send checks the policy and the event’s time, the bill is due on the close, and the team’s own line is kept', () => {
    assert.match(mig, /errcode = 'ES015'/);
    assert.match(mig, /errcode = 'ES016'/);
    assert.match(mig, /coalesce\(v_event\.teams_pay_by, v_event\.signup_closes_on, v_event\.starts_on\)/);
    assert.match(mig, /'club_event_team_bill'/);
    assert.match(mig, /team_entry_id/);
    // /review 2a: a trigger brings a later day back to the close (a Move never fails); undo keeps mig 589's four refund reasons.
    assert.match(mig, /create trigger club_events_teams_pay_by_fits before insert or update of teams_pay_by, signup_closes_on, starts_on/);
    assert.doesNotMatch(mig, /add constraint club_events_teams_pay_by_by_close/);
    assert.match(mig, /r\.reason in \('cancel', 'take_off', 'withdraw', 'stripe_dashboard'\)/);
  });
  it('every team bill route answers only while paid events are open', () => {
    const route = code('app/api/admin/accounting/event-bills/[paymentId]/route.ts');
    assert.equal((route.match(/if \(!paidEventsOpen\(\)\) return/g) ?? []).length, 2);
    assert.match(code('app/api/admin/accounting/coming-due/route.ts'), /paidEventsOpen\(\)/);
  });
  it('a team is never shown a hold day', () => {
    for (const p of ['lib/club-event-team-bill-server.ts', 'components/admin/kit/club/events/TeamBillWindows.tsx', 'app/api/admin/accounting/coming-due/route.ts']) {
      assert.doesNotMatch(code(p), /held_until|heldUntil/, p);
    }
  });
  it('the head coach’s send carries what its question showed, and a refusal redraws it (asks 70, 71)', () => {
    const server = code('lib/club-event-team-list-server.ts');
    assert.match(server, /error\.code === 'ES014' \|\| error\.code === 'ES015' \|\| error\.code === 'ES016'/);
    assert.match(server, /expectTotal: total, expectTax: tax/);
    assert.match(server, /expectPolicy:/);
    assert.match(server, /expectWhen:/);
    // A billed list does not change until part 3 (ES067): the window doesn't offer the ticks.
    // Part 3 (mig 638): a billed list opens again only through its change (adds bill, take-offs ask the club), never as a first send.
    assert.match(server, /canEdit: !shut && \(changing \|\| \(!bill && /);
    const win = code('components/coaches/TeamListWindow.tsx');
    assert.match(win, /when: v\.sendBill\.whenStamp/);
    assert.match(code('app/api/coaches/[orgSlug]/teams/[teamId]/club-event-lists/[eventId]/route.ts'), /expect: body\?\.expect/);
  });
  it('ask 71, as amended 2026-12-14: a team’s fixed line is the families’ (a cancel refunds; a move is the club’s call), on the question and on the bill it keeps', () => {
    assert.equal(TEAM_BILL_WORDS.send.fixedLine('Riverdale'), 'If Riverdale cancels this event, it refunds what you paid. If Riverdale moves it, Riverdale decides under the refund policy above.');
    const server = code('lib/club-event-team-list-server.ts');
    assert.doesNotMatch(server, /fixedRefundLine\(/);
    assert.equal((server.match(/BW\.send\.fixedLine\(p\.clubName\)/g) ?? []).length, 2);
  });
  it('the send question says what is built, and no more: adds until sign-ups close, take-offs ask the club, a move opens take-offs', () => {
    assert.equal(TEAM_BILL_WORDS.send.stays('Riverdale'), 'You can add people until sign-ups close. Taking people off asks Riverdale. If it moves the event, you can ask to take people off until the new day.');
  });
  it('the refund list names the team when the record is a team’s', () => {
    assert.match(code('lib/club-event-refund-server.ts'), /team_name \?\? .*contact_name/);
  });
});

/**
 * Board Ready Stage 5 Part 5, Session 3 part 4 (mig 641): a team hears a move and a cancel. Asks 82A–86A, the S3P4 drawing.
 * What the cancel question counts for teams, the cancel's history and document lines, the move's reminder, and the database
 * rules 641 holds (source holds, the way 628, 629 and 633 are held).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { teamCancelPreview } from '../../lib/club-event-refund.ts';
import { teamBillHistory, type BillHistoryFormat } from '../../lib/club-event-team-bill-history.ts';
import { TEAM_BILL_WORDS } from '../../lib/club-event-team-bill-words.ts';
import type { TeamBill } from '../../lib/club-event-team-bill.ts';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const sql = code('supabase/migrations/641_a_team_hears_a_move_and_a_cancel.sql').replace(/--[^\n]*/g, '');
function fn(name: string): string {
  const start = sql.indexOf(`create or replace function public.${name}(`);
  assert.ok(start >= 0, `${name} is created`);
  return sql.slice(start, sql.indexOf('end $function$;', start));
}

type Bill = NonNullable<Parameters<typeof teamCancelPreview>[0][number]['bill']>;
const bill = (b: Partial<Bill>): Bill => ({
  owedCents: 0, paidCents: 0, waitingCents: 0, uncoveredCents: 0, backGivenCents: 0, taxName: 'HST', cancelledOn: null, ...b,
});

describe('the cancel question counts the teams (drawing tab 4)', () => {
  it('each bill state lands in its own line, and a list that was never sent is not counted', () => {
    const p = teamCancelPreview([
      { answer: 'sent', bill: bill({ owedCents: 74000, uncoveredCents: 74000 }) },                                   // not paid
      { answer: 'sent', bill: bill({ owedCents: 46000, waitingCents: 38000, uncoveredCents: 8000 }) },                // part sent
      { answer: 'sent', bill: bill({ owedCents: 64000, paidCents: 64000, taxName: null }) },                          // received, exempt
      { answer: 'sent', bill: bill({ owedCents: 50000, paidCents: 45000, backGivenCents: 5000 }) },                    // paid, some given back
      { answer: 'sent', bill: null },                                                                                 // free list
      { answer: 'saved', bill: null },                                                                                // never sent
      { answer: 'sent', bill: bill({ owedCents: 10000, cancelledOn: '2026-06-01' }) },                                // already ended
    ]);
    assert.equal(p.n, 6);
    assert.deepEqual(p.paid, { n: 2, cents: 109000, givenCents: 5000 });
    assert.deepEqual(p.sent, { n: 1, cents: 38000 });
    assert.equal(p.billed, 1);
    assert.equal(p.noBill, 2);
    assert.deepEqual(p.notes, { n: 3, cents: 170000, unsentCents: 82000 });
    assert.equal(p.exempt, 1);
  });
});

const F: BillHistoryFormat = { club: 'Riverdale', money: c => `$${(c / 100).toFixed(2)}`, day: s => s.slice(5), dayKey: s => s };
const V = { adults: 0, children: 0, addedAdults: 0, addedChildren: 0, offAdults: 0, offChildren: 0, byName: null, taxCents: 0 };
const BASE: TeamBill = {
  id: 'b1', eventId: 'e1', eventName: 'Banquet', eventDay: '2026-06-14', teamId: 't1', teamName: 'U13', ref: 'R1',
  dueOn: '2026-06-11', billedOn: '2026-05-20', billedBy: 'Casey', lines: [], totalCents: 0, taxCents: 0, taxName: null, taxRateBp: null,
  howToPay: 'E-transfer', policy: null, nextNoteNumber: null, version: 2, reissuedOn: '2026-06-01',
  versions: [
    { ...V, version: 1, issuedOn: '2026-05-20', change: 'first', totalCents: 64000 },
    { ...V, version: 2, issuedOn: '2026-06-01', change: 'cancel', totalCents: 0 },
  ],
  creditedCents: 0, notes: [], pays: [], owedCents: 0, paidCents: 0, waitingCents: 0, uncoveredCents: 0, backOwedCents: 0, backGivenCents: 0,
  sent: null, received: null, paidOff: false, cancelledOn: '2026-06-01', backGivenOn: null, moved: null, request: null,
};

describe('a cancelled bill’s history says the club cancelled it', () => {
  it('an exempt bill: the $0.00 version reads as the cancel, not a take-off', () => {
    const row = teamBillHistory(BASE, F).find(r => r.key === 'v2')!;
    assert.equal(row.text, 'Riverdale cancelled the event (version 2)');
  });
  it('a taxable bill: the cancel’s credit note reads as the cancel', () => {
    const b: TeamBill = { ...BASE, version: 1, versions: [BASE.versions[0]], taxName: 'HST',
      notes: [{ id: 'n1', number: 'R1-C1', issuedOn: '2026-06-01', amountCents: 64000, taxCents: 7363, offAdults: 0, offChildren: 0, version: 1, leftCents: 0, paidCents: 0, cancel: true }] };
    assert.equal(teamBillHistory(b, F).find(r => r.key === 'noten1')!.text, 'Riverdale cancelled the event (credit note R1-C1)');
  });
  it('sent again after Put it back (86A): the change is against what the cancelled version left owing', () => {
    const b: TeamBill = { ...BASE, version: 2, taxName: 'HST',
      versions: [BASE.versions[0], { ...V, version: 2, issuedOn: '2026-06-05', change: 'again', totalCents: 60000 }],
      notes: [{ id: 'n1', number: 'R1-C1', issuedOn: '2026-06-01', amountCents: 64000, taxCents: 7363, offAdults: 0, offChildren: 0, version: 1, leftCents: 0, paidCents: 0, cancel: true }] };
    const row = teamBillHistory(b, F).find(r => r.key === 'v2')!;
    assert.equal(row.text, 'Riverdale sent the bill again after putting the event back (version 2)');
    assert.equal(row.change, '+$600.00');
  });
});

describe('the team’s words never say the club “can’t say no” (owner, 2026-12-13)', () => {
  // The club's own lines (cantSayNo, policyBody, refused) say "can't be refused"; these are the ones a team reads.
  const TEAM_MOVED = ['subject', 'heading', 'lead', 'stayUnpaid', 'stayPart', 'staySent', 'stayPaid', 'stayNoBill', 'takeOff', 'takeOffNoBill',
    'paidBack', 'request', 'bellTitle', 'bellBody', 'roomTitle', 'roomBody', 'roomAsked', 'listOpen', 'markPaid', 'markUnpaid', 'markAskedPaid',
    'markAskedUnpaid', 'askLead'] as const;
  const TEAM_CANCELLED = ['subject', 'heading', 'lead', 'unpaid', 'requestClosed', 'sent', 'unsent', 'paid', 'given', 'reissued', 'noBill',
    'sentToo', 'bellTitle', 'bellOwes', 'bellWaiting', 'bellOwesAndWaiting', 'bellNothing', 'bellNoBill', 'rowCaption', 'nothingDue', 'roomTitle', 'roomUnpaid', 'roomOwesTitle', 'roomOwes',
    'roomWaiting', 'roomGiven', 'noteWhy', 'versionWhy', 'againWhy', 'footOwed', 'footNothing'] as const;
  const said = (w: unknown) => (typeof w === 'function' ? String((w as (...a: unknown[]) => unknown)('Riverdale', 'X', 1, 'Jun 1', 'Jun 14', 'Jun 20', 'Jun 21')) : String(w));
  it('nothing under moved or cancelled a team reads says it, or that it can’t be refused', () => {
    for (const k of TEAM_MOVED) assert.doesNotMatch(said(TEAM_BILL_WORDS.moved[k]), /can.t (say no|be refused)/i, `moved.${k}`);
    for (const k of TEAM_CANCELLED) assert.doesNotMatch(said(TEAM_BILL_WORDS.cancelled[k]), /can.t (say no|be refused)/i, `cancelled.${k}`);
  });
});

describe('mig 641 · the database holds the rulings', () => {
  it('a cancel ends every team list sent and credits its bill (633’s ES068 refusal is gone from paid_cancel)', () => {
    assert.doesNotMatch(fn('club_event_paid_cancel'), /ES068/);
    assert.match(fn('club_event_paid_cancel'), /club_event_team_cancel\(v_t, p_actor, p_actor_name\)/);
    assert.match(fn('club_event_team_cancel'), /set state = 'ended', ended_at = now\(\), ended_by = 'club'/);
  });
  it('a cancel lowers with its own flag: the note says why, an exempt bill’s version reads cancel (85A)', () => {
    assert.match(fn('club_event_team_bill_lower'), /team_cancel\)/);
    assert.match(fn('club_event_team_bill_lower'), /case when coalesce\(p_cancel, false\) then 'cancel' else 'lower' end/);
  });
  it('a cancelled bill stays cancelled when its money settles', () => {
    assert.match(fn('club_event_team_bill_settle'), /state <> 'ended'/);
  });
  it('after a move the club cannot say no to a take-off (ES074)', () => {
    assert.match(fn('club_event_team_request_answer'), /errcode = 'ES074'/);
  });
});

describe('the code reads what 641 holds', () => {
  it('the club confirms a team bill only from its window, and never undoes a confirm on a cancelled bill', () => {
    assert.match(code('app/api/admin/accounting/event-bills/[paymentId]/route.ts'), /BW\.cancelled\.undoCancelled/);
  });
  it('the move reminder runs in the daily job', () => {
    assert.match(code('app/api/platform-admin/stripe-fees-daily/route.ts'), /run\('event_team_take_off_reminders', \(\) => remindMovedTeamRequests\(now\)\)/);
  });
  it('the team’s take-off notices reach only the people who answer for that team (C5)', () => {
    const srv = code('lib/club-event-team-list-server.ts');
    assert.match(srv, /eventTeamMoneyPeople\(/);
    assert.doesNotMatch(srv, /\beventMoneyPeople\(/);
  });
  it('a cancelled bill’s document says why, and what is still owed', () => {
    const doc = code('lib/club-event-receipt-server.ts');
    assert.match(doc, /n\.team_cancel \? TBW\.cancelled\.noteWhy/);
    assert.match(doc, /TBW\.cancelled\.footOwed\(m\.seller_name\) : TBW\.cancelled\.footNothing\(m\.seller_name\)/);
  });
});

describe('the /review fixes (2026-12-13)', () => {
  it('a free event with team lists cancels through the door that ends them and tells the teams', () => {
    const route = code('app/api/admin/events/[eventId]/cancel/route.ts');
    assert.match(route, /if \(money \|\| await eventHasTeamLists\(org\.id, eventId\)\)/);
    assert.match(code('lib/club-event-team-list-server.ts'), /export async function eventHasTeamLists\(/);
  });
  it('the move guard keeps 592’s security definer (it writes club_event_moves for a coach’s edit too)', () => {
    const guard = sql.slice(sql.indexOf('function public.club_events_move_guard()'));
    assert.match(guard.slice(0, guard.indexOf('$function$')), /security definer/);
  });
  it('a send after "not coming" or Put it back is a new send, so a move it knew of is not "after"', () => {
    assert.match(sql, /sent_at = case when v_s\.state in \('not_coming', 'ended'\) then now\(\) else coalesce\(sent_at, now\(\)\) end/);
    // The coach's window saves before it sends: a save that reopens the list clears the old time (probe 12-13).
    assert.match(sql, /sent_at = case when v_s\.state in \('not_coming', 'ended'\) then null else sent_at end/);
  });
  it('a $0 priced list keeps the take-off window the screen and the move email offer it', () => {
    assert.match(sql, /v_s\.state = 'coming' and \(v_bill is not null or v_s\.team_priced\) and club_event_team_after_move\(v_s\) is not null/);
  });
  it('after Put it back a billed team can send again: the ended bill is not the list’s bill', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /const bill = bills\[0\] && !bills\[0\]\.cancelledOn \? bills\[0\] : null;/);
  });
  it('a cancelled $0 bill with nothing sent has no line to fall overdue', () => {
    assert.match(code('lib/club-event-team-bill-server.ts'), /if \(rest > 0 \|\| \(lines\.length === 0 && m\.state !== 'ended'\)\)/);
  });
  it('the cancel note’s held figure is read from the give-back it wrote, so a reprint reads the same', () => {
    const doc = code('lib/club-event-receipt-server.ts');
    assert.doesNotMatch(doc, /p\.amount_cents - p\.back_cents, 0\) : 0/);
    assert.match(doc, /heldCents: n\.team_cancel \? refunds\.filter\(r => Date\.parse\(r\.created_at\) === /);
  });
  it('one team’s note that fails to read never silences the other teams', () => {
    assert.match(code('lib/club-event-team-notice-server.ts'), /teamNoteForEmail\(org\.id, bill\.id, t\.creditNote\)\.catch\(/);
  });
});

describe('Part 5 (mig 648) walk-trace fixes: the room, the bell and the coach\'s question after a move', () => {
  const W = TEAM_BILL_WORDS.moved;
  it('a time-only move ends "p.m." with one period in the room', () => {
    assert.equal(W.roomBody('Riverdale', 'Tue, Jan 5, 6:00 p.m.', 'Jan 5'),
      'Riverdale moved this event from Tue, Jan 5, 6:00 p.m. If anyone can’t come, take them off in Our list until Jan 5. Riverdale takes them off and lowers your bill.');
    assert.match(W.roomBodyPolicy('Riverdale', 'Generate Walk Park', 'Jan 15'), /from Generate Walk Park\. If anyone/);
  });
  it('the bell names what moved, as the room does (a venue-only or time-only move kept the day)', () => {
    const n = readFileSync('lib/club-event-team-notice-server.ts', 'utf8');
    assert.match(n, /movedEnds\(\[\{ at: '', refundAll: false, from: place\(before\), to: place\(after\) \}\], dayOf\)\?\.to \?\? dayOf\(after\.startsOn\)/);
    assert.match(n, /bellTitle: W\.bellTitle\(after\.name, bellTo\)/);
  });
  it('the coach\'s take-off question follows the bill\'s promise whether sign-ups are open or not, with no "Who decides" row', () => {
    assert.deepEqual(W.asks('Riverdale', '$15.00'), [['Until then', 'Stays on the list and the bill'], ['Next', 'Riverdale takes them off. Bill goes down $15.00']]);
    const w = readFileSync('components/coaches/TeamListWindow.tsx', 'utf8');
    assert.match(w, /const promised = v\.movePromised;/);
    assert.match(w, /\(promised \? MW\.asks : CA\.asks\)\(v\.club/);
    assert.match(readFileSync('lib/club-event-team-list-server.ts', 'utf8'), /movePromised: !!bill\?\.moved\?\.promised,/);
  });
});

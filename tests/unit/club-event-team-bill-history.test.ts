/**
 * THE COACH'S BILL WINDOW READS IN THE ORDER A COACH ASKS (owner, 2026-12-13, drawing "Club bill window drawings", all five asks as
 * recommended): what to do next, what happened, what's on the bill. "What happened" is one list of dated rows built from rows the
 * bill already holds. These tests hold its order and its words, and the order of the three blocks on the screen.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { teamBillHistory, type BillHistoryFormat } from '../../lib/club-event-team-bill-history.ts';
import type { TeamBill } from '../../lib/club-event-team-bill.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

const F: BillHistoryFormat = {
  club: 'UAT Rep Club',
  money: c => `$${(c / 100).toFixed(2)}`,
  day: s => s.slice(5),
  dayKey: s => s,
};

/** The bill in the owner's screenshot: issued $180.00 Dec 12, a child added Dec 13 ($195.00), Riley Assistant taken off for a $40.00 credit. */
const BASE: TeamBill = {
  id: 'b1', eventId: 'e1', eventName: 'Spring social (walk)', eventDay: '2026-12-20', teamId: 't1', teamName: 'U13', ref: 'B24513CF',
  dueOn: '2026-12-18', billedOn: '2026-12-12', billedBy: 'Casey',
  lines: [], totalCents: 19500, taxCents: 2243, taxName: 'HST', taxRateBp: 1300,
  howToPay: 'E-transfer to treasurer@uatrep.ca with your team’s name', policy: 'Refunds up to 7 days before the event',
  nextNoteNumber: 'B24513CF-C2', version: 2, reissuedOn: '2026-12-13',
  versions: [
    { version: 1, issuedOn: '2026-12-12', change: 'first', totalCents: 18000, taxCents: 2071, adults: 3, children: 4, addedAdults: 0, addedChildren: 0, offAdults: 0, offChildren: 0, byName: null },
    { version: 2, issuedOn: '2026-12-13', change: 'add', totalCents: 19500, taxCents: 2243, adults: 3, children: 5, addedAdults: 0, addedChildren: 1, offAdults: 0, offChildren: 0, byName: 'Jordan Reyes' },
  ],
  creditedCents: 4000,
  notes: [{ id: 'n1', number: 'B24513CF-C1', issuedOn: '2026-12-13', amountCents: 4000, taxCents: 460, offAdults: 1, offChildren: 0, version: 2, leftCents: 15500, paidCents: 0, cancel: false }],
  pays: [], owedCents: 15500, paidCents: 0, waitingCents: 0, uncoveredCents: 15500, backOwedCents: 0, backGivenCents: 0,
  sent: null, received: null, paidOff: false, cancelledOn: null, backGivenOn: null, movedFrom: null,
  request: { id: 'r1', state: 'yes', whole: false, askedAt: '2026-12-13', askedBy: 'Jordan Reyes', answeredAt: '2026-12-13', answeredBy: 'Club', names: ['Riley Assistant'], adults: 1, children: 0, loweredCents: 4000, creditNumber: 'B24513CF-C1' },
};

const sentOn = (on: string) => ({ on, how: 'e-transfer', method: 'etransfer', reference: null, byName: 'Jordan Reyes' });

describe('What happened: the owner’s bill reads as three dated rows, newest first', () => {
  const rows = teamBillHistory(BASE, F);
  it('is the credit, the add, then the bill as issued, with what each did to what is owed', () => {
    assert.deepEqual(rows.map(r => [r.day, r.text, r.change]), [
      ['12-13', 'UAT Rep Club took Riley Assistant off, as you asked (credit note B24513CF-C1)', '−$40.00'],
      ['12-13', 'Jordan Reyes added 1 child (version 2)', '+$15.00'],
      ['12-12', 'UAT Rep Club issued the bill (version 1)', '+$180.00'],
    ]);
  });
  it('is arithmetic: the signed amounts add up to what is left to pay', () => {
    const sum = rows.reduce((n, r) => n + Number(r.change.replace('−', '-').replace(/[$+]/g, '')), 0);
    assert.equal(sum, BASE.owedCents / 100);
  });
  it('says nothing about a yes as a separate row: the credit note is the answer', () => {
    assert.equal(rows.some(r => /said yes/i.test(r.text)), false);
  });
});

describe('What happened: money, requests and answers', () => {
  it('a payment sent and not confirmed is a waiting row; a confirmed one shows once, on the day the club had it', () => {
    const waiting = teamBillHistory({ ...BASE, pays: [{ id: 'p1', amountCents: 15500, backCents: 0, sent: sentOn('2026-12-14'), received: null }] }, F);
    assert.deepEqual([waiting[0].text, waiting[0].change, waiting[0].kind], ['You told UAT Rep Club $155.00 was sent, by e-transfer', 'waiting', 'waiting']);
    const paid = teamBillHistory({ ...BASE, pays: [{ id: 'p1', amountCents: 15500, backCents: 0, sent: sentOn('2026-12-14'), received: { ...sentOn('2026-12-15'), byName: 'Club' } }] }, F);
    assert.deepEqual([paid[0].day, paid[0].text, paid[0].change], ['12-15', 'UAT Rep Club confirmed your e-transfer', '−$155.00']);
    assert.equal(paid.filter(r => /was sent/.test(r.text)).length, 0);
  });
  it('a payment the club recorded without the team saying it was sent says "recorded"', () => {
    const rows = teamBillHistory({ ...BASE, pays: [{ id: 'p1', amountCents: 5000, backCents: 0, sent: null, received: { ...sentOn('2026-12-15'), byName: 'Club' } }] }, F);
    assert.equal(rows[0].text, 'UAT Rep Club recorded your e-transfer');
  });
  it('a request still open with the club is a waiting row; the bill itself has not changed', () => {
    const open = teamBillHistory({ ...BASE, notes: [], request: { ...BASE.request!, state: 'open', answeredAt: null, answeredBy: null, creditNumber: null } }, F);
    assert.deepEqual([open[0].text, open[0].change, open[0].kind], ['You asked UAT Rep Club to take Riley Assistant off', 'waiting', 'waiting']);
  });
  it('a no is a row that changes nothing and keeps the refund policy', () => {
    const no = teamBillHistory({ ...BASE, notes: [], request: { ...BASE.request!, state: 'no', creditNumber: null } }, F);
    assert.deepEqual([no[0].text, no[0].change, no[0].kind], [
      'UAT Rep Club said no to taking Riley Assistant off. Its refund policy: Refunds up to 7 days before the event', 'no change', 'none']);
  });
  it('a credit nobody asked for (the club’s own Remove a name) does not say "as you asked", and names the counts', () => {
    const rows = teamBillHistory({ ...BASE, request: null }, F);
    assert.equal(rows[0].text, 'UAT Rep Club took 1 adult off (credit note B24513CF-C1)');
  });
  it('an exempt bill’s take-off is a lowered version row, negative', () => {
    const exempt: TeamBill = { ...BASE, notes: [], request: null, versions: [
      BASE.versions[0], { ...BASE.versions[1], change: 'lower', totalCents: 15000, byName: null, addedChildren: 0, offAdults: 1, offChildren: 0 },
    ] };
    const rows = teamBillHistory(exempt, F);
    assert.deepEqual([rows[0].text, rows[0].change], ['UAT Rep Club took 1 adult off (version 2)', '−$30.00']);
  });
  it('a bill with no versions on record still starts with the bill as issued', () => {
    const rows = teamBillHistory({ ...BASE, versions: [], notes: [], request: null }, F);
    assert.deepEqual(rows.map(r => [r.day, r.change]), [['12-12', '+$195.00']]);
  });
  it('on one day the story runs issued, add, answer, sent, confirmed, so newest-first reads backwards through it', () => {
    const rows = teamBillHistory({
      ...BASE, notes: [], request: null,
      versions: [{ ...BASE.versions[0], issuedOn: '2026-12-13' }, { ...BASE.versions[1], issuedOn: '2026-12-13' }],
      pays: [{ id: 'p1', amountCents: 100, backCents: 0, sent: sentOn('2026-12-13'), received: { ...sentOn('2026-12-13'), byName: 'Club' } }],
    }, F);
    assert.deepEqual(rows.map(r => r.key), ['pay' + 'p1', 'v2', 'v1']);
  });
});

describe('What happened: the order and the arithmetic hold when the bill changed in several steps (/review 2026-12-13)', () => {
  it('a credit before an add is not counted twice: v1 $180, a $40 credit on v1, one child added = v2 $155 reads +$15 / −$40 / +$180', () => {
    const b: TeamBill = {
      ...BASE, request: null, totalCents: 15500, owedCents: 15500,
      versions: [
        BASE.versions[0],
        { ...BASE.versions[1], totalCents: 15500, issuedOn: '2026-12-14' },
      ],
      notes: [{ ...BASE.notes[0], version: 1, issuedOn: '2026-12-13' }],
    };
    const rows = teamBillHistory(b, F);
    assert.deepEqual(rows.map(r => r.change), ['+$15.00', '−$40.00', '+$180.00']);
    const sum = rows.reduce((n, r) => n + Number(r.change.replace('−', '-').replace(/[$+]/g, '')), 0);
    assert.equal(sum, 155);
  });
  it('on one day a credit note sits between the version it came after and the next one, and version 10 sorts after version 9', () => {
    const v = (n: number, change: 'first' | 'add', total: number) => ({ ...BASE.versions[1], version: n, change, totalCents: total, issuedOn: '2026-12-13' });
    const versions = [{ ...v(1, 'first', 1000), change: 'first' as const }, ...Array.from({ length: 9 }, (_, i) => v(i + 2, 'add', 1000 + (i + 1) * 100))];
    const rows = teamBillHistory({ ...BASE, request: null, versions, notes: [{ ...BASE.notes[0], version: 9, issuedOn: '2026-12-13' }], pays: [] }, F);
    const keys = rows.map(r => r.key);
    assert.deepEqual(keys.slice(0, 3), ['v10', 'noten1', 'v9']);
  });
  it('a payment the club gave part of back by hand shows what it kept, and says so', () => {
    const rows = teamBillHistory({ ...BASE, pays: [{ id: 'p1', amountCents: 20000, backCents: 4500, sent: sentOn('2026-12-14'), received: { ...sentOn('2026-12-15'), byName: 'Club' } }] }, F);
    assert.deepEqual([rows[0].text, rows[0].change], ['UAT Rep Club confirmed your e-transfer and gave back $45.00', '−$155.00']);
  });
  it('a team overpaid by a later credit gets a waiting row: the club owes the difference back', () => {
    const rows = teamBillHistory({ ...BASE, backOwedCents: 4000 }, F);
    assert.deepEqual([rows[0].text, rows[0].change, rows[0].kind], ['UAT Rep Club owes you $40.00 back', 'waiting', 'waiting']);
  });
});

describe('the window: three blocks, in the order a coach asks, one lime press', () => {
  const src = read('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx');
  const at = (needle: string) => { const i = src.indexOf(needle); assert.ok(i > 0, `${needle} is in the bill window`); return i; };
  it('What to do next comes before What happened, which comes before What’s on the bill', () => {
    assert.ok(at('R.next.heading') < at('R.history.heading'));
    assert.ok(at('R.history.heading') < at('R.lines.heading'));
  });
  it('the lines fold starts closed, so the reference never pushes the next step down', () => {
    assert.match(src, /title=\{R\.lines\.heading\}[\s\S]{0,200}defaultOpen=\{false\}/);
  });
  it('an answered question is never a card: only a request still open keeps one', () => {
    assert.equal(/R\.yes\.|R\.no\./.test(src), false);
    assert.match(src, /q\?\.state === 'open' && \(\s*<div className=\{ebStyles\.callout\}>/);
  });
  it('a coach who cannot press We’ve sent it reads what is owed, never an instruction to pay', () => {
    assert.match(src, /canWriteMoney \? \(late \? R\.next\.payLate : R\.next\.pay\) : \(late \? R\.next\.owedLate : R\.next\.owed\)/);
  });
  it('Change our list and the bill document sit under the lines, not beside We’ve sent it', () => {
    assert.ok(at('R.changeList') > at('R.lines.heading'));
    assert.ok(at('We’ve sent it') < at('R.history.heading'));
  });
});

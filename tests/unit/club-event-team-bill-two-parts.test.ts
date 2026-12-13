/**
 * WALK 668 CALL 8 (owner, 2026-12-13: fix before release). A team that sent its money and then added a name owes two things at
 * once: the part it sent (waiting for the club to confirm) and the part it has not sent. Coming due and the club's cards read
 * each as its own item, so the club cannot miss the sent part it still has to confirm.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { billFactList, teamBillParts } from '../../lib/club-event-team-bill-parts.ts';
import type { TeamBill } from '../../lib/club-event-team-bill.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

const TODAY = '2026-12-14';
const bill = (over: Partial<TeamBill>): TeamBill => ({
  id: 'b1', eventId: 'e1', eventName: 'Skills clinic (walk)', eventDay: '2027-01-11', teamId: 't1', teamName: '15U AAA', ref: '66857E2B',
  dueOn: '2026-12-18', billedOn: '2026-12-12', billedBy: 'Casey',
  lines: [], totalCents: 19500, taxCents: 2243, taxName: 'HST', taxRateBp: 1300, howToPay: null, policy: null, nextNoteNumber: null,
  version: 2, reissuedOn: '2026-12-13', versions: [], creditedCents: 0, notes: [], pays: [],
  owedCents: 19500, paidCents: 0, waitingCents: 0, uncoveredCents: 0, backOwedCents: 0, backGivenCents: 0,
  sent: null, received: null, paidOff: false, request: null,
  ...over,
} as TeamBill);

const SENT = { on: '2026-12-12', how: 'e-transfer', method: 'etransfer', reference: 'Walk 3', byName: 'Jordan Reyes', amountCents: 18000, payId: 'p1' };

describe('A bill with an unsent part AND a sent part waiting reads as two parts', () => {
  const both = bill({ waitingCents: 18000, uncoveredCents: 1500, sent: SENT });
  it('is two facts: the unsent $15.00 and the waiting $180.00', () => {
    const f = billFactList(both);
    assert.deepEqual(f.map(x => x.amount), [15, 180]);
    assert.equal(f[0].sentAt, null);
    assert.ok(f[1].sentAt);
  });
  it('makes two Coming due rows: the unsent part in its due band, the waiting part in Sent', () => {
    const parts = teamBillParts(both, TODAY);
    assert.deepEqual(parts.map(p => [p.band, p.amount]), [['due_soon', 15], ['sent', 180]]);
  });
});

describe('A bill with one part still reads as one', () => {
  it('only unsent: one fact, one row', () => {
    const b = bill({ uncoveredCents: 19500 });
    assert.equal(billFactList(b).length, 1);
    assert.deepEqual(teamBillParts(b, TODAY).map(p => [p.band, p.amount]), [['due_soon', 195]]);
  });
  it('only waiting for the club: one row, in Sent', () => {
    const b = bill({ waitingCents: 19500, sent: SENT });
    assert.deepEqual(teamBillParts(b, TODAY).map(p => [p.band, p.amount]), [['sent', 195]]);
  });
  it('nothing asked: no row', () => {
    assert.deepEqual(teamBillParts(bill({}), TODAY), []);
  });
});

describe('Every club read of a team bill goes through the parts', () => {
  it('the cards and the fiscal year count each part, and Coming due makes a row per part', () => {
    assert.match(read('lib/club-money-reads.ts'), /flatMap\(billFactList\)/);
    assert.match(read('lib/club-fiscal-reads.ts'), /billFactList\(b\)\.map\(facts =>/);
    assert.match(read('app/api/admin/accounting/coming-due/route.ts'), /of teamBillParts\(b, today\)/);
  });
});

describe('The coach’s foot counts everyone still on the bill', () => {
  it('"N people, $X once you send" counts a name asked off, because the bill is whole until the club says yes', () => {
    assert.match(read('components/coaches/TeamListWindow.tsx'), /CH\.footOnce\(L\.foot\(total \+ stillComing\), money\(onceTotal\)\)/);
  });
});

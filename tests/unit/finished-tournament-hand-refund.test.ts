/**
 * A FINISHED TOURNAMENT TAKES A HAND REFUND AND NOTHING ELSE (owner ruling 2026-12-15, Online payments Stage 4 walk call 1).
 *
 * A rain-out is refunded after the event is over. Every other payment write (record, change, remove) stays locked on a
 * completed tournament. Pinned: only the PUT (the hand refund) asks the gate to let a finished tournament through, and the
 * team's pencil on a finished tournament opens Refund… alone, never the change form or Remove.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';

const route = readCode('app/api/admin/tournaments/[tournamentId]/registrations/payments/route.ts');
const team = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamPayments.tsx');
const record = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx');

describe('a finished tournament hand refund', () => {
  it('only the hand refund passes a finished tournament', () => {
    assert.equal((route.match(/gate\(req, tournamentId, true, true\)/g) ?? []).length, 1, 'exactly one write route lets a finished tournament through');
    assert.match(route, /status === 'completed' && !finishedOk/);
    const put = route.slice(route.indexOf('export const PUT'));
    assert.match(put, /gate\(req, tournamentId, true, true\)/);
    assert.ok(!/gate\(req, tournamentId, true, true\)/.test(route.slice(0, route.indexOf('export const PUT'))), 'record, change and remove stay locked');
  });

  it('the pencil on a finished tournament opens Refund… alone', () => {
    assert.match(record, /refundOnly=\{finishedRefundDoor\}/);
    assert.match(team, /refundOnly && !canRecord \? refundOnlyBlock\(p\)/);
  });

  it('the door follows the typed-in payment, not the team\'s status or a fee (owner ruling 2026-12-15, follow-up walk call 1)', () => {
    const door = record.match(/const finishedRefundDoor = ([^;]+);/)?.[1] ?? '';
    assert.match(door, /!canWrite/, 'only a finished tournament');
    assert.match(door, /!!t\.hasHandPayment/, 'a typed-in payment on the record, refunded or not');
    assert.ok(!/totalPaid/.test(door), 'not the net paid sum: it counts online money and empties on a full refund');
    assert.ok(!/liveMoney|status|line\b/.test(door), 'no live-team or fee condition');
    assert.match(readCode('app/api/registrations/route.ts'), /\.eq\('status', 'posted'\)\.is\('online_payment_id', null\)/);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx'), /hasHandPayment: r\.has_hand_payment === true/);
    // The section and the payments list both open for it, so a declined or no-fee team reaches the pencil.
    assert.match(record, /\(liveMoney \|\| unrecordedHere \|\| finishedRefundDoor\)/);
    assert.match(record, /\(line \|\| unrecordedHere \|\| finishedRefundDoor\)/);
  });

  it('the refund-only view asks nothing on close, shows no early Still due, and names its pencil for what it does', () => {
    assert.match(team, /form !== null \|\| \(editId !== null && !refundOnly\)/);
    assert.match(team, /!\(refundOnly && payments === null\)/);
    assert.match(team, /refundOnly \? HR\.penAria : W\.changeAria/);
  });

  it('a team no longer accepted is not told what it owes after the refund', () => {
    assert.match(team, /feeTotal=\{teamStatus !== null && teamStatus !== 'accepted' \? null : fee\.totalFeeAmount\}/);
  });
});

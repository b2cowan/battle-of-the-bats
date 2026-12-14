/**
 * RECORD A FEE RETURNED BY HAND — the build guards (Board Ready Stage 5 Part 4 Session 6; owner 2026-12-06; /accounting 2026-12-06,
 * docs/agents/accounting/BOARD_READY_STAGE5_P4_S6_FEE_BY_HAND_REVIEW.md). The database half (one credit row, none on a second press,
 * none for a refund Stripe shows nothing for) is `tests/sql/fee-return-by-hand-fixture.sql`, run on dev and rolled back. What this
 * holds from here:
 *   1. WHO — Super admin only (`fee_record`), checked first by both handlers of the one route; the door is drawn for no one else.
 *   2. ONLY WHAT STRIPE SAYS — the figure written is the one `readFeeReturn` read from Stripe (M7), never a stored figure of ours; the
 *      owner is SHOWN it first (a GET that writes nothing) and the write refuses if it moved; a part return and a fee our own record
 *      disagrees with are refused.
 *   3. ONCE — the update stays `.is('fee_returned_cents', null)`; the change-log row is written first, with the typed reason.
 *   4. ONE DOOR — nothing a customer reads imports the server action, and the page's door shows for a refund with nothing recorded.
 *   5. THE WORDS — every answer says plainly what happened, and every refusal says nothing was changed.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCode, filesUnder } from './_source-code.ts';
import { hasPlatformPower, PLATFORM_AREAS } from '../../lib/platform-areas.ts';
import { isMoneyEntry } from '../../lib/platform-audit-reason.ts';
import { FEE_HAND, feeReturnWords, type FeeReturnKind } from '../../lib/our-fee-record.ts';

const SERVER = () => readCode('lib/our-fee-return-by-hand-server.ts');
const ROUTE = () => readCode('app/api/platform-admin/online-payments/fees/record-return/route.ts');
const PAGE = () => readCode('app/platform-admin/online-payments/fees/page.tsx');
const DOOR = () => readCode('app/platform-admin/online-payments/fees/RecordFeeReturnDoor.tsx');

describe('1 · Super admin only', () => {
  it('only Super admin holds the power; the area stays read only, so no menu entry wears an eye for a door it does not hold', () => {
    assert.equal(hasPlatformPower('super_admin', 'fee_record'), true);
    for (const role of ['billing', 'support', 'product', 'growth', 'read_only'] as const) assert.equal(hasPlatformPower(role, 'fee_record'), false, role);
    assert.deepEqual([...PLATFORM_AREAS.online_payments.powers], [], 'owner ruling 3: the Online payments area carries no power');
  });

  it('the route is a GET (reads, writes nothing) and a POST, each asking the power before anything else is read', () => {
    const route = ROUTE();
    assert.equal((route.match(/export const (GET|POST|PUT|PATCH|DELETE) =/g) ?? []).length, 2);
    for (const m of ['GET', 'POST']) {
      assert.match(route, new RegExp(`export const ${m} = withObservability\\(async \\(req: Request\\) => \\{\\s*const auth = await requirePlatformPower\\('fee_record'\\);\\s*if \\(auth\\.response\\) return auth\\.response;`));
    }
    const get = route.slice(route.indexOf('export const GET'), route.indexOf('export const POST'));
    assert.doesNotMatch(get, /recordFeeReturnedByHand|\.update\(|\.insert\(/, 'the look writes nothing');
  });

  it('the page draws the door only behind the power, and only for a refund with nothing recorded', () => {
    const page = PAGE();
    assert.match(page, /const canRecord = hasPlatformPower\(auth\.role, 'fee_record'\)/);
    assert.equal((page.match(/<RecordFeeReturnDoor /g) ?? []).length, 1);
    assert.match(page, /\{canRecord && <td>\{g\.fee_returned_cents == null\s*\?\s*<RecordFeeReturnDoor [^>]*\/>\s*:\s*FEE_HAND\.needsDeveloper\}<\/td>\}/);
  });
});

describe('2 + 3 · only what Stripe says, shown first, once, with a change-log row first', () => {
  const src = SERVER();
  const look = src.slice(src.indexOf('async function look('), src.indexOf('export async function lookAtFeeReturn'));
  const lookAt = src.slice(src.indexOf('export async function lookAtFeeReturn'), src.indexOf('export async function recordFeeReturnedByHand'));

  it('reads Stripe through the same reader as the automatic path, once, and writes no figure of ours', () => {
    assert.match(src, /readFeeReturn\(op, \{ wait: false \}\)/);
    assert.match(readCode('lib/club-event-card-server.ts'), /export async function readFeeReturn\(/);
    // The update's figure is the read's; our stored fee is only ever compared against it, never written.
    assert.match(src, /\.update\(\{ fee_returned_cents: read\.cents,/);
    const update = src.slice(src.indexOf('.update('), src.indexOf('.select(\'id\')'));
    assert.doesNotMatch(update, /feeCents|application_fee_amount/);
  });

  it('Stripe showing none of a fee we took is recorded as 0 kept (S0-6; Stage 4 A4), never refused', () => {
    assert.match(look, /if \(read\.cents == null && read\.why === 'none_returned'\) \{/);
    assert.match(look, /if \(feeCents <= 0\) return \{ ok: true, refusal: 'fee_unclear' \}/);
    assert.match(look, /read: \{ \.\.\.read, cents: 0, note: null \}, feeCents, kept: true/);
    assert.match(src, /kind: l\.kept \? 'recorded_kept' : 'recorded_no_fee', cents: 0/);
    assert.doesNotMatch(src, /'nothing_returned'/, 'the old refusal is gone');
  });

  it('writes nothing when Stripe cannot be read, or the refund is not a finished live late payment', () => {
    assert.match(look, /read\.why === 'unreadable' \? 'unread' : 'fee_unclear'/);
    assert.match(look, /refund\.reason !== 'late_payment' \|\| refund\.status !== 'succeeded' \|\| refund\.livemode !== true/);
    assert.doesNotMatch(look + lookAt, /\.update\(|\.insert\(|\.delete\(|\.rpc\(|writeAuditBeforeChange/, 'step one writes nothing');
  });

  it('refuses a part return, and a fee our own record disagrees with (/accounting S-B, S-C)', () => {
    assert.match(look, /read\.cents !== feeCents/);
    assert.match(look, /read\.cents < feeCents \? 'partial_return' : 'fee_unclear'/);
    // A 0 from our own column is believed only when the fee record agrees.
    assert.match(look, /from\('online_payment_fee_records'\)\.select\('fee_cents'\)\.eq\('online_payment_id', paymentId\)/);
    assert.match(look, /Number\(rec\.fee_cents\) > 0\) return \{ ok: true, refusal: 'fee_unclear' \}/);
  });

  it('a 0 is never our own column alone: our fee record AND Stripe must agree the charge carries no fee', () => {
    assert.match(look, /readApplicationFeeReturn\(op\.stripe_account_id as string, op\.stripe_charge_id as string\)\) return \{ ok: true, refusal: 'fee_unclear' \}/);
    assert.match(look, /if \(!op\.stripe_charge_id\) return \{ ok: true, refusal: 'fee_unclear' \}/);
  });

  it('a read that failed says so; it is never "not a finished refund", and a refusal that will not change on a retry says so', () => {
    for (const e of ['refundError', 'opError', 'recError']) assert.match(look, new RegExp(`if \\(${e}\\) return \\{ ok: true, refusal: 'unread' \\}`), e);
    assert.match(look, /read\.why === 'unreadable' \? 'unread' : 'fee_unclear'/);
    assert.match(src, /if \(creditError\) return \{ ok: true, kind: 'recorded_unchecked'/);
    assert.match(src, /await failed\(error\)\.catch\(\(\) => undefined\)/);
  });

  it('records only the figure the owner was shown: it reads again and refuses when Stripe moved (/accounting S-A)', () => {
    assert.match(src, /if \(l\.read\.cents !== args\.expectCents\) return \{ ok: true, kind: 'changed', cents: null \}/);
    assert.ok(src.indexOf("kind: 'changed'") < src.indexOf('writeAuditBeforeChange('), 'the check comes before any row is written');
    assert.match(src, /typeof args\.expectCents !== 'number'/);
    assert.match(DOOR(), /expectCents: ask\.cents/);
  });

  it('is idempotent: the update only fills an empty figure, and a lost race is told as already recorded', () => {
    assert.match(src, /\.eq\('id', refundId\)\.is\('fee_returned_cents', null\)\.select\('id'\)/);
    assert.match(look, /if \(refund\.fee_returned_cents != null\) return \{ ok: true, refusal: 'already' \}/);
    assert.match(src, /if \(!wrote\?\.length\) \{[^}]*kind: 'already'/);
  });

  it('writes the change-log row first, with the typed reason, ids and cents only', () => {
    assert.ok(src.indexOf('writeAuditBeforeChange(') > 0 && src.indexOf('writeAuditBeforeChange(') < src.indexOf('.update({ fee_returned_cents'));
    assert.match(src, /\{ refundId, onlinePaymentId: l\.paymentId, cents: read\.cents, stripeFeeRefundId: read\.refundId, returnedAt \}, \{ reason \}\)/);
    assert.doesNotMatch(src, /payer_email|\.select\('[^']*email/, 'no person in the record');
    assert.equal(isMoneyEntry('record_fee_returned'), true);
    assert.equal(isMoneyEntry('record_fee_returned_failed'), true, 'a failed attempt reads as money too');
  });

  it('asks why, and looks for the credit afterwards instead of assuming it', () => {
    assert.match(src, /if \(!reason\) return \{ ok: false, status: 400/);
    assert.match(src, /from\('online_payment_fee_credit_records'\)\.select\('id'\)\.eq\('source_refund_id', refundId\)/);
    assert.match(src, /credit \? 'recorded' : 'recorded_no_credit'/);
  });

  it('adds no migration and no database function: the one write is the automatic path\'s own update', () => {
    assert.doesNotMatch(src, /\.rpc\(/);
  });
});

describe('4 · one door', () => {
  it('only the route imports the server action, and nothing outside platform admin reaches it', () => {
    const importers = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')]
      .filter(f => /our-fee-return-by-hand-server/.test(readCode(f)) && f !== 'lib/our-fee-return-by-hand-server.ts');
    assert.deepEqual(importers, ['app/api/platform-admin/online-payments/fees/record-return/route.ts']);
  });

  it('the door adds no second caller of the refund that returns our fee', () => {
    assert.doesNotMatch(SERVER(), /refundApplicationFee|refundToCard|applicationFees\.createRefund/);
  });

  it('the screen reads first and records second: the door looks, the window confirms with the figure shown', () => {
    const door = DOOR();
    assert.match(door, /sendJson\(`\$\{URL_BASE\}\?refund=\$\{encodeURIComponent\(refundId\)\}`, 'GET'\)/);
    assert.match(door, /sendJson\(URL_BASE, 'POST', \{ refundId, reason, expectCents: ask\.cents \}\)/);
  });
});

describe('5 · the words', () => {
  const kinds: FeeReturnKind[] = ['recorded', 'recorded_no_fee', 'recorded_kept', 'recorded_no_credit', 'already', 'partial_return', 'fee_unclear', 'changed', 'unread', 'not_eligible'];

  it('every answer has a title and a sentence, and no two repeat', () => {
    const seen = new Set<string>();
    for (const k of kinds) {
      const w = feeReturnWords(k, 178);
      assert.ok(w.title.length > 0 && w.sentence.length > 20, k);
      seen.add(`${w.title}|${w.sentence}`);
    }
    assert.equal(seen.size, kinds.length);
  });

  it('a recorded return names the figure Stripe showed', () => {
    assert.match(feeReturnWords('recorded', 178).sentence, /\$1\.78/);
    assert.match(feeReturnWords('recorded_no_credit', 178).sentence, /\$1\.78/);
  });

  it('every refusal says nothing was changed, and the one that wrote a record without a credit says to stop', () => {
    for (const k of ['already', 'partial_return', 'fee_unclear', 'changed', 'unread', 'not_eligible'] as const) assert.match(feeReturnWords(k).sentence, /Nothing was changed/, k);
    assert.match(feeReturnWords('recorded_kept').sentence, /kept/);
    assert.match(FEE_HAND.sentence(0, 178), /none of our \$1\.78 fee returned, so we kept it/);
    assert.match(FEE_HAND.sentence(0, 0), /took no fee of ours/);
    assert.match(feeReturnWords('partial_return').sentence, /cannot be topped up/);
    assert.match(feeReturnWords('recorded_no_credit', 100).sentence, /do not press again/);
  });

  it('the window shows Stripe\'s figure against ours before anything is written', () => {
    assert.match(FEE_HAND.sentence(178, 178), /\$1\.78 of our \$1\.78 fee/);
    assert.match(FEE_HAND.sentence(178, 178), /cannot be changed afterwards/);
    assert.match(FEE_HAND.sentence(0, 0), /no fee of ours/);
  });

  it('the screen has the words it needs and none are a bare error', () => {
    assert.equal(FEE_HAND.door, 'Record from Stripe');
    assert.match(FEE_HAND.noAnswer, /if this row is gone, it was recorded/);
    assert.match(FEE_HAND.needsDeveloper, /needs a developer/i);
  });
});

describe('6 · the credit is dated the day Stripe returned our fee (mig 608, /accounting M-A)', () => {
  it('the day comes from Stripe\'s own fee-refund, on the automatic settle and on the by-hand door alike', () => {
    assert.match(readCode('lib/stripe-connect.ts'), /returnedAt: typeof created === 'number' \? new Date\(created \* 1000\)\.toISOString\(\) : null/);
    assert.match(readCode('lib/club-event-card-server.ts'), /feeReturn\.returnedAt \? \{ fee_returned_at: feeReturn\.returnedAt \}/);
    assert.match(SERVER(), /const returnedAt = read\.cents > 0 \? \(read\.returnedAt \?\? new Date\(\)\.toISOString\(\)\) : null;/);
    assert.match(SERVER(), /returnedAt \? \{ fee_returned_at: returnedAt \}/);
  });

  it('the database dates the credit by it first, and by the refund\'s day only when it is empty', () => {
    const sql = readFileSync('supabase/migrations/608_a_fee_credit_carries_the_day_stripe_returned_it.sql', 'utf8');
    assert.match(sql, /v_when := coalesce\(NEW\.fee_returned_at, NEW\.succeeded_at, now\(\)\);/);
    assert.match(sql, /GRANT UPDATE \(fee_returned_at\) ON public\.club_event_refunds TO service_role;/);
  });

  it('the window says which day before anything is written', () => {
    assert.match(FEE_HAND.sentence(178, 178, 'Dec 20, 2026'), /returned on Dec 20, 2026\. Recording it writes the credit record, dated that day/);
    assert.match(FEE_HAND.sentence(178, 178, null), /dated today, because Stripe gave no day/);
  });
});

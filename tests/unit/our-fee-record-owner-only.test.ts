/**
 * OUR FEE RECORD IS THE OWNER'S ALONE, FOR NOW (owner ruling 2026-12-09, the paid-events switch: "readable by the owner only for
 * now, like Bookkeeping"). Reading follows `fee_record` (Super admin only), not the Online payments area, at every way in:
 *   1. the page asks the power before it reads anything, and sends anyone else back to Online payments;
 *   2. the spreadsheet export asks the same power first (a page closed to a role whose export stays open would hand it the figures);
 *   3. the Online payments page draws its link only for the power.
 * The record-by-hand door's own guard is `tests/unit/fee-return-by-hand-guard.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';
import { hasPlatformPower, canViewPlatformArea } from '../../lib/platform-areas.ts';

const PAGE = () => readCode('app/platform-admin/online-payments/fees/page.tsx');
const EXPORT = () => readCode('app/api/platform-admin/online-payments/fees/export/route.ts');
const HEALTH = () => readCode('app/platform-admin/online-payments/page.tsx');

describe('our fee record: the owner reads it, no one else', () => {
  it('only Super admin holds fee_record, though other roles still open Online payments', () => {
    assert.equal(hasPlatformPower('super_admin', 'fee_record'), true);
    for (const role of ['billing', 'support', 'product', 'growth', 'read_only'] as const) assert.equal(hasPlatformPower(role, 'fee_record'), false, role);
    assert.equal(canViewPlatformArea('billing', 'online_payments'), true, 'the area stays open to Billing: the page itself must ask');
  });

  it('the page asks the power right after the sign-in check, before any read', () => {
    const page = PAGE();
    assert.match(page, /const auth = await requirePlatformAreaView\('online_payments'\);\s*if \(!hasPlatformPower\(auth\.role, 'fee_record'\)\) redirect\('\/platform-admin\/online-payments'\);/);
    assert.ok(page.indexOf("redirect('/platform-admin/online-payments')") < page.indexOf('readFeeYear('), 'the power is asked before the record is read');
  });

  it('the export asks the power first, never the area', () => {
    const route = EXPORT();
    assert.match(route, /export const GET = withObservability\(async \(req: NextRequest\) => \{\s*const gate = await requirePlatformPower\('fee_record'\);\s*if \(gate\.response\) return gate\.response;/);
    assert.doesNotMatch(route, /requirePlatformAreaApi/);
  });

  it('the Online payments page links to it only for the power', () => {
    const health = HEALTH();
    assert.match(health, /const seesFeeRecord = hasPlatformPower\(auth\.role, 'fee_record'\);/);
    assert.equal((health.match(/\/platform-admin\/online-payments\/fees/g) ?? []).length, 1);
    assert.match(health, /\{seesFeeRecord && \(\s*<section[^>]*>\s*<p[^>]*><Link href="\/platform-admin\/online-payments\/fees">/);
  });
});

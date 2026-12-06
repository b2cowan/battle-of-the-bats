/**
 * OUR FEE RECORD — the build guards (Club Stage 12 ruling 12 / 13; mig 604; plan OUR_FEE_RECORD_PLAN.md; /accounting
 * OUR_FEE_RECORD_PLAN_REVIEW.md). What the database fixture (tests/sql/our-fee-record-fixture.sql) cannot hold from here:
 *   1. THE RATE TABLE — the VALUES list in migration 604's `online_payment_fee_rate` is held equal to `lib/gst-hst-rates.ts` for every
 *      province (QC is left out of the database on purpose: a Québec fee is written needs_review, never at a guessed 5%).
 *   2. THE TAX ARITHMETIC — the database's half-up integer formula gives what the TypeScript twin gives on the cases the fixture holds.
 *   3. EVERY SOURCE — the record's `source` CHECK admits every `online_payments.flow` (and the reserved `camp`).
 *   4. OUR FEE COMES BACK IN ONE PLACE — only the late club-event payment's refund passes `refundApplicationFee` (/accounting 4A §8):
 *      every other refund keeps our fee and its tax in place, so a second caller would put a fee back with no credit record.
 *   5. THE FIGURES — the month and province summary, the credit's own month, the export closed while a fee needs review.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gstHstRateOn } from '../../lib/gst-hst-rates';
import { taxInside } from '../../lib/club-event-price';
import {
  centsText, feeAsRecorded, exportBlockedBy, feeRecordsCsv, placeOf, summariseFeeRecords, type FeeCreditRow, type FeeRecordRow,
} from '../../lib/our-fee-record';

const ROOT = process.cwd();
const MIG = fs.readFileSync(path.join(ROOT, 'supabase/migrations/604_our_fee_has_a_record.sql'), 'utf8');

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.next' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('the rate table in migration 604 equals lib/gst-hst-rates.ts', () => {
  const body = MIG.slice(MIG.indexOf('FUNCTION public.online_payment_fee_rate'));
  const values = body.slice(0, body.indexOf(') AS r(region')).matchAll(/\('([A-Z]{2})','(GST|HST)',(\d+)\)/g);
  const table = new Map([...values].map(m => [m[1], { kind: m[2], rate: Number(m[3]) }] as const));

  it('names every province the TypeScript table answers, except Québec', () => {
    for (const code of ['ON', 'NB', 'NL', 'PE', 'NS', 'AB', 'BC', 'MB', 'SK', 'NT', 'NU', 'YT']) {
      const ts = gstHstRateOn(code, '2026-06-01');
      assert.ok(ts, code);
      assert.deepEqual(table.get(code), { kind: ts.kind, rate: ts.rate }, code);
    }
    assert.equal(table.has('QC'), false, 'Québec has no rate in the database: its fee is needs_review');
    assert.equal(table.size, 12);
  });

  it('holds the Nova Scotia cut on the same day', () => {
    assert.equal(gstHstRateOn('NS', '2025-03-31')?.rate, 15);
    assert.equal(gstHstRateOn('NS', '2025-04-01')?.rate, 14);
    assert.match(MIG, /r\.region = 'NS' AND p_day < DATE '2025-04-01' THEN 15/);
  });
});

describe('the tax inside a fee, half-up, one rounding per fee', () => {
  it('matches the cases the database fixture holds', () => {
    const cases: Array<[number, number, number]> = [[1, 13, 0], [99, 13, 11], [150, 13, 17], [113, 13, 13], [114, 14, 14], [105, 5, 5], [1550, 13, 178], [1100, 13, 127], [178, 13, 20]];
    for (const [fee, rate, tax] of cases) assert.equal(taxInside(fee, rate * 100), tax, `${fee} at ${rate}%`);
    assert.match(MIG, /floor\(\(2::bigint \* p_fee_cents \* p_rate_percent \+ \(100 \+ p_rate_percent\)\) \/ \(2::numeric \* \(100 \+ p_rate_percent\)\)\)/);
  });
});

describe('every source of an online payment has a record', () => {
  it('admits every flow of online_payments, and the reserved camp', () => {
    const check = MIG.match(/source\s+text NOT NULL CHECK \(source IN \(([^)]*)\)\)/);
    assert.ok(check);
    const sources = [...check[1].matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
    for (const flow of ['tournament_team', 'league_signup', 'sponsorship', 'event', 'camp']) assert.ok(sources.includes(flow), flow);
    const m581 = fs.readFileSync(path.join(ROOT, 'supabase/migrations/581_a_club_event_is_paid_by_card_or_bank.sql'), 'utf8');
    const flows = [...(m581.match(/online_payments_flow_chk CHECK \(flow IN \(([^)]*)\)\)/)?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
    assert.ok(flows.length >= 4);
    for (const f of flows) assert.ok(sources.includes(f), `flow ${f} has no source`);
  });

  it('is written by a trigger on the paid stamp, and on a row inserted paid', () => {
    assert.match(MIG, /AFTER UPDATE OF status ON public\.online_payments[\s\S]*?WHEN \(NEW\.status = 'paid' AND OLD\.status IS DISTINCT FROM 'paid'\)/);
    assert.match(MIG, /AFTER INSERT ON public\.online_payments[\s\S]*?WHEN \(NEW\.status = 'paid'\)/);
  });

  it('never writes a record for a payment that returned (Q1 ruled A): nothing in the migration hangs a record on clearing or returned', () => {
    assert.doesNotMatch(MIG, /status = 'clearing'[\s\S]{0,40}INSERT INTO online_payment_fee_records/);
    assert.doesNotMatch(MIG, /WHEN \(NEW\.status = '(clearing|returned)'/);
  });
});

describe('our fee comes back in one place only', () => {
  it('passes refundApplicationFee from the late club-event refund and nowhere else', () => {
    const hits: string[] = [];
    for (const dir of ['lib', 'app', 'components']) {
      for (const file of walk(path.join(ROOT, dir))) {
        const src = fs.readFileSync(file, 'utf8');
        for (const m of src.matchAll(/refundApplicationFee\s*:\s*(true|\w+)/g)) hits.push(`${path.relative(ROOT, file).replace(/\\/g, '/')}:${m[1]}`);
      }
    }
    assert.deepEqual(hits.sort(), ['lib/club-event-card-server.ts:true'], 'a second caller returns a fee with no credit record');
  });

  it('reads what Stripe returned before it records a credit, and records its fee-refund id', () => {
    const src = fs.readFileSync(path.join(ROOT, 'lib/club-event-card-server.ts'), 'utf8');
    assert.match(src, /readApplicationFeeReturn/);
    assert.match(src, /stripe_fee_refund_id/);
  });
});

const rec = (over: Partial<FeeRecordRow>): FeeRecordRow => ({
  id: 'r1', online_payment_id: 'p1', org_id: 'o1', source: 'event', livemode: true, charge_day: '2027-03-09', debit_started_at: null,
  paid_at: '2027-03-09T15:00:00Z', currency: 'cad', fee_cents: 178, country: 'CA', region_code: 'ON', tax_position: 'taxable_ca', tax_kind: 'HST',
  rate_bps: 1300, tax_cents: 20, net_cents: 158, needs_review: false, review_reason: null, resolved_at: null, resolved_country: null,
  resolved_region: null, resolved_tax_kind: null, resolved_rate_bps: null, resolved_tax_cents: null, resolved_net_cents: null, stripe_charge_id: 'ch1', ...over,
});
const credit = (over: Partial<FeeCreditRow>): FeeCreditRow => ({
  id: 'c1', fee_record_id: 'r1', online_payment_id: 'p1', org_id: 'o1', livemode: true, credited_day: '2027-04-02', fee_cents: 178, tax_cents: 20,
  net_cents: 158, told_at: null, stripe_charge_id: 'ch1', stripe_fee_refund_id: 'fr1', ...over,
});

describe('the figures the return is made from', () => {
  it('sums by month and province, fee less tax and the tax apart, live rows of the year only', () => {
    const s = summariseFeeRecords([
      rec({}), rec({ id: 'r2', online_payment_id: 'p2', region_code: 'AB', rate_bps: 500, tax_kind: 'GST', tax_cents: 8, net_cents: 170 }),
      rec({ id: 'r3', livemode: false }), rec({ id: 'r4', charge_day: '2026-12-31' }),
    ], [], 2027, true);
    assert.equal(s.totals.count, 2);
    assert.equal(s.totals.feeCents, 356);
    assert.equal(s.totals.taxCents, 28);
    assert.equal(s.totals.netCents, 328);
    assert.deepEqual(s.fees.map(l => l.place), ['AB', 'ON']);
  });

  it('puts a credit in its OWN month and counts the ones the club was not told about', () => {
    const s = summariseFeeRecords([rec({})], [credit({}), credit({ id: 'c2', credited_day: '2027-05-02', told_at: '2027-05-03T00:00:00Z', tax_cents: 5, fee_cents: 40, net_cents: 35 })], 2027, true);
    assert.deepEqual(s.credits.map(l => l.month), ['2027-04', '2027-05']);
    assert.equal(s.totals.creditTaxCents, 25);
    assert.equal(s.totals.creditToldTaxCents, 5);
    assert.equal(s.totals.creditUntoldCount, 1);
  });

  it('a credit of another year belongs to ITS year, with the place of its fee', () => {
    const s = summariseFeeRecords([rec({ charge_day: '2026-12-30', paid_at: '2026-12-30T15:00:00Z' })], [credit({ credited_day: '2027-01-04' })], 2027, true);
    assert.equal(s.totals.count, 0);
    assert.equal(s.credits[0].place, 'ON');
  });

  it('closes the export while a fee needs review, and opens it once it has its one resolution', () => {
    const open = rec({ needs_review: true, tax_position: 'needs_review', tax_kind: 'none', rate_bps: 0, tax_cents: 0, net_cents: 178, review_reason: 'no_billing_location', country: null, region_code: null });
    assert.equal(exportBlockedBy(summariseFeeRecords([open], [], 2027, true)), 1);
    assert.equal(placeOf(open), 'Needs review');
    const resolved = { ...open, resolved_at: '2027-03-10T00:00:00Z', resolved_country: 'CA', resolved_region: 'ON', resolved_tax_kind: 'HST' as const, resolved_rate_bps: 1300, resolved_tax_cents: 20, resolved_net_cents: 158 };
    assert.equal(exportBlockedBy(summariseFeeRecords([resolved], [], 2027, true)), 0);
    assert.equal(feeAsRecorded(resolved).taxCents, 20);
    assert.equal(open.tax_cents, 0, 'the first record is not rewritten');
  });

  it('flags a bank debit that started in one year and cleared in the next', () => {
    const s = summariseFeeRecords([rec({ charge_day: '2027-01-03', paid_at: '2027-01-03T15:00:00Z', debit_started_at: '2026-12-29T15:00:00Z' })], [], 2027, true);
    assert.equal(s.straddles.length, 1);
  });

  it('writes a spreadsheet of records only, credits negative, and never a formula', () => {
    const csv = feeRecordsCsv([rec({}), rec({ id: 'r9', region_code: '=1+1', online_payment_id: 'p9' })], [credit({})], 2027, true);
    const lines = csv.trim().split('\r\n');
    assert.equal(lines.length, 4);
    assert.match(lines[1], /^Fee,2027-03-09,event,ON,1\.78,1\.58,0\.20,HST,13%,,,,,/);
    // a credit sits in its own columns, never in the line 101 or line 103 ones (/accounting F1)
    assert.match(lines[3], /^Credit,2027-04-02,,ON,,,,,,1\.78,1\.58,0\.20,no,ch1,p1$/);
    assert.match(lines[2], /'=1\+1/);
    assert.equal(centsText(123456), '$1,234.56');
  });
});

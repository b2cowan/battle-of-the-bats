import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { withObservability } from '@/lib/observability';
import { exportBlockedBy, feeRecordsCsv, summariseFeeRecords } from '@/lib/our-fee-record';
import { readFeeYear, readLateRefundsWithoutCredit, readMissingFeeRecords } from '@/lib/our-fee-record-server';

/**
 * The year of our fee record as a spreadsheet (the accountant's file and the six-year export). Read only. Refused while any fee of
 * that year still needs review, and while a live paid fee has no record or a returned fee has no credit: figures that are short must
 * not go out as "the figures for the return" (/accounting M4, F2, F3). The owner's alone, as the page is (owner 2026-12-09).
 */
export const GET = withObservability(async (req: NextRequest) => {
  const gate = await requirePlatformPower('fee_record');
  if (gate.response) return gate.response;
  const year = Number(req.nextUrl.searchParams.get('year'));
  if (!Number.isInteger(year) || year < 2026 || year > 2100) return NextResponse.json({ error: 'Invalid year' }, { status: 400 });
  const livemode = req.nextUrl.searchParams.get('mode') !== 'test';
  let data;
  try { data = await readFeeYear(year); } catch { return NextResponse.json({ error: 'Unable to read the fee record' }, { status: 500 }); }
  const summary = summariseFeeRecords(data.records, data.credits, year, livemode);
  if (exportBlockedBy(summary) > 0) {
    return NextResponse.json({ error: 'The export is closed while a fee needs review', needsReview: exportBlockedBy(summary) }, { status: 409 });
  }
  // A live paid fee with no record at all, or a returned fee with no credit, leaves the figures short (/accounting F2, F3).
  if (livemode) {
    let missing, lateGaps;
    try { [missing, lateGaps] = await Promise.all([readMissingFeeRecords(), readLateRefundsWithoutCredit()]); } catch { return NextResponse.json({ error: 'Unable to check the fee record' }, { status: 500 }); }
    if (missing.length > 0 || lateGaps.length > 0) {
      return NextResponse.json({ error: 'The export is closed while a paid fee has no record', missing: missing.length, creditsMissing: lateGaps.length }, { status: 409 });
    }
  }
  return new NextResponse(feeRecordsCsv(data.records, data.credits, year, livemode), { headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="fieldlogichq-fee-record-${year}-${livemode ? 'live' : 'test'}.csv"`,
    'Cache-Control': 'private, no-store',
  } });
}, { route: '/api/platform-admin/online-payments/fees/export' });

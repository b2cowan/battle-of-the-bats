import { NextResponse } from 'next/server';
import { withObservability, captureError } from '@/lib/observability';
import { resolveOnlinePayments } from '@/lib/online-payments-route';
import { readOnlinePaymentsList, readPaymentDays } from '@/lib/online-payments-list';
import { payoutDatesOf } from '@/lib/online-payments-payouts';
import { isCalendarDate } from '@/lib/timezone';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// The export's payout dates read Stripe's payouts over the dates on screen, a few at a time (as the Payouts tab does).
export const maxDuration = 60;

/**
 * GET /api/admin/accounting/online-payments?orgSlug=&from=&to=[&payouts=1] — Accounting › Online payments › Payments
 * (Online payments Stage 4 Session B, B2; drawing tab 2). Every online payment paid on those club days, all four programs,
 * read only, for everyone who opens Accounting in a club that has connected payouts (`resolveOnlinePayments`). `payouts=1`
 * is the export's: each payment's payout dates from Stripe (the screen already holds the rows, so only their days are read),
 * or 502 when Stripe doesn't answer (never a blank date).
 */
export const GET = withObservability(async (req: Request) => {
  const gate = await resolveOnlinePayments(req);
  if ('error' in gate) return gate.error;
  const { ctx } = gate;
  const url = new URL(req.url);
  const from = url.searchParams.get('from') ?? '';
  const to = url.searchParams.get('to') ?? '';
  if (!isCalendarDate(from) || !isCalendarDate(to) || from > to) return NextResponse.json({ error: 'Choose the dates.' }, { status: 400 });

  if (url.searchParams.get('payouts') !== '1') return NextResponse.json({ rows: await readOnlinePaymentsList(ctx.org.id, from, to) });
  const days = await readPaymentDays(ctx.org.id, from, to);
  try {
    const dates = await payoutDatesOf(ctx.org.id, days);
    return NextResponse.json({ payouts: Object.fromEntries(dates) });
  } catch (err) {
    await captureError(err, { route: '/api/admin/accounting/online-payments', method: 'GET' });
    return NextResponse.json({ error: 'stripe' }, { status: 502 });
  }
}, { route: '/api/admin/accounting/online-payments' });

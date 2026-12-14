import { NextResponse } from 'next/server';
import { withObservability, captureError } from '@/lib/observability';
import { resolveOnlinePayments } from '@/lib/online-payments-route';
import { readPaymentPayoutDays } from '@/lib/online-payments-list';
import { payoutsOfPayment } from '@/lib/online-payments-payouts';
import { isUuid } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * GET /api/admin/accounting/online-payments/[paymentId]/payouts?orgSlug= — the payment window's "In payouts" (Online
 * payments Stage 4 Session B, B4): each Stripe payout the payment and its refunds went out in, from Stripe (`readPayouts`,
 * held a few minutes). Its own read so the window's facts and books show while Stripe is slow; 502 when Stripe doesn't
 * answer, which the window says (never "not paid out"). Read only.
 */
export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ paymentId: string }> }) => {
  const gate = await resolveOnlinePayments(req);
  if ('error' in gate) return gate.error;
  const { ctx } = gate;
  const { paymentId } = await params;
  if (!isUuid(paymentId)) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const read = await readPaymentPayoutDays(ctx.org.id, paymentId);
  if (!read) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  // A debit still clearing is in no payout yet.
  if (read.clearing) return NextResponse.json({ lines: [] });
  try {
    return NextResponse.json({ lines: await payoutsOfPayment(ctx.org.id, paymentId, read.days) });
  } catch (err) {
    await captureError(err, { route: '/api/admin/accounting/online-payments/[paymentId]/payouts', method: 'GET' });
    return NextResponse.json({ error: 'stripe' }, { status: 502 });
  }
}, { route: '/api/admin/accounting/online-payments/[paymentId]/payouts' });

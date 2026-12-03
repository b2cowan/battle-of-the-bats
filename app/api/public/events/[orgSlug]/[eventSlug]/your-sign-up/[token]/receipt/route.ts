import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttleReceiptFile } from '@/lib/public-form-throttle';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { openEventSignup } from '@/lib/club-event-signup-server';
import { eventReceiptPdf, paymentIdForSignup } from '@/lib/club-event-receipt-server';
import { invoicePdfResponse } from '@/lib/club-sponsor-invoice-pdf';
import { paidEventsOpen } from '@/lib/paid-events-open';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string; token: string }> };

/**
 * GET /api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt — "Receipt for event tickets" (Board Ready Stage 5
 * Part 4 Session 4B, ruling 4; Part 3 ruling 31). The CURRENT version as a PDF, net of refunds, with every live credit note
 * printed underneath. Opened through Your sign-up's own door (`openEventSignup`), so it stops working 30 days after the event
 * and a link that opens nothing reads the same as a sign-up with no receipt: 404, never a hint why. Throttled first (a file is
 * heavier than a page). Nothing here reads a name: the receipt is drawn from the payment record's counts.
 */
export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, eventSlug, token } = await params;
  const throttled = throttleReceiptFile(req, token);
  if (throttled) return throttled;
  const gone = () => new NextResponse('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  const found = await readClubEventPage(orgSlug, eventSlug);
  const mine = found ? await openEventSignup(token, { orgId: found.org.id, event: found.event }) : { ok: false as const };
  if (!found || !mine.ok) return gone();
  const paymentId = await paymentIdForSignup(found.org.id, mine.signup.id, found.event.id);
  const file = paymentId ? await eventReceiptPdf(found.org, paymentId) : null;
  return file ? invoicePdfResponse(file) : gone();
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt' });

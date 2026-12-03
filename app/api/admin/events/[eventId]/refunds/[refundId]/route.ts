import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { markRefunded } from '@/lib/club-event-refund-server';

/**
 * MARK REFUNDED — a row on the event's Refund by hand list (Board Ready Stage 5 Part 4 Session 4A; ruling 9, 4A-1, 4A-7, 4A-10).
 * Anyone who opens Events (event money follows Events, ruling 2). Only while paid events are open.
 * POST { on, method } — the day the club sent the money and how (e-transfer, cash, cheque, another way): the books' reversal and
 *                       the credit note are written, who and when are kept; no family email on a sign-up with no tax (ruling 4A-7),
 *                       one email with the credit note on a taxable one (4B ruling 5; { ok, emailed: false } when it didn't go).
 *                       Refused while Stripe has a refund of the payment under way (ruling 4A-1).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; refundId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, refundId } = await params;
  if (!isUuid(eventId) || !isUuid(refundId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  const body = await req.json().catch(() => null) as { on?: unknown; method?: unknown } | null;
  try {
    const who = await actorOf(ctx);
    const done = await markRefunded(ctx.org.id, eventId, refundId, body ?? {}, { id: who.userId, name: who.name });
    // `emailed: false` only when a credit note was owed to the family and didn't go (the window says where to resend it).
    return done.ok ? NextResponse.json(done.emailed === false ? { ok: true, emailed: false } : { ok: true }) : NextResponse.json({ error: done.error }, { status: done.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/refunds/[refundId]' });

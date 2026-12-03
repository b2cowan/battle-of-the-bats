import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { answerWithdraw, readWithdrawQuote } from '@/lib/club-event-refund-server';

/**
 * A FAMILY'S REQUEST TO WITHDRAW, THE CLUB'S ANSWER (Board Ready Stage 5 Part 4 Session 4B; drawing tab 3). Anyone who opens
 * Events (event money follows Events, ruling 2). Only while paid events are open.
 * GET  — what a yes would refund, with and without the family's share of the processing fee (the database's own figures).
 * POST { yes, fee } — yes takes the ticked people off and refunds their ticket prices (plus the fee share when ticked); no keeps
 *                     them on. Whoever answers and when are recorded; the family gets one email.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; requestId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, requestId } = await params;
  if (!isUuid(eventId) || !isUuid(requestId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  try {
    const quote = await readWithdrawQuote(ctx.org.id, eventId, requestId);
    return quote ? NextResponse.json({ quote }) : NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/withdraw/[requestId]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, requestId } = await params;
  if (!isUuid(eventId) || !isUuid(requestId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  const body = await req.json().catch(() => null) as { yes?: unknown; fee?: unknown; expectCents?: unknown } | null;
  if (typeof body?.yes !== 'boolean') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    // Every money act records who and when (/legal AMEND 3): the member's name as it is now.
    const who = await actorOf(ctx);
    const done = await answerWithdraw({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, eventId, requestId,
      { yes: body.yes, fee: body.fee === true, expectCents: body.expectCents }, { id: who.userId, name: who.name });
    return done.ok ? NextResponse.json({ ok: true, status: done.status ?? null, amountCents: done.amountCents }) : NextResponse.json({ error: done.error }, { status: done.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/withdraw/[requestId]' });

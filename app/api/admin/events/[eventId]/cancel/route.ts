import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { setEventCancelled } from '@/lib/club-events-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * CANCEL AN EVENT, OR PUT IT BACK (Board Ready Stage 5 Part 2, Session 2; ruling 11). Anyone who opens Events.
 * POST { cancelled: true }  — "Cancel the event": it stays on the list and the calendar, struck through, and its field time goes
 *                             back Open (mig 562). Nobody is emailed (round 1 ask 9).
 * POST { cancelled: false } — "Put it back": on again, without the field time.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as { cancelled?: unknown } | null;
  if (typeof body?.cancelled !== 'boolean') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  const event = await setEventCancelled(gate.ctx.org.id, eventId, body.cancelled);
  return event ? NextResponse.json({ event }) : notFound();
}, { route: '/api/admin/events/[eventId]/cancel' });

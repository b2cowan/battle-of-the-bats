import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { readClubEvent } from '@/lib/club-events-server';
import { moveClubEvent, readMoveStanding } from '@/lib/club-event-move-server';
import { readMoveTeams } from '@/lib/club-event-team-list-server';
import type { MoveDraft } from '@/lib/club-event-move';

/**
 * MOVE THIS EVENT (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B ruling 1; drawing tab 1; mig 592). Anyone who opens Events.
 * Only while paid events are open.
 * GET  — who a move would tell: the sign-ups still holding spots with a price, and whether a family paid a processing fee.
 * POST { startsOn, endsOn, severalDays, allDay, startTime, endTime, venueId, refundAll } — the event moves, and each of those
 *      sign-ups gets one email in the wording its money takes (/legal 4B M1) and its promise (/legal M2, mig 648). `refundAll` is
 *      the window's "Refund anyone who asks, in full, until the new day" (only `true` ticks it). The page's notice comes back.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  try {
    const event = await readClubEvent(gate.ctx.org.id, eventId);
    if (!event) return notFound();
    const standing = await readMoveStanding(eventId);
    if (standing.priced > 0) standing.teamsNotAnswered = await readMoveTeams(gate.ctx.org.id, event);
    return NextResponse.json({ standing });
  } catch (err) {
    return captureAndJson(err, { error: W.list.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/move' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as (Partial<MoveDraft> & { refundAll?: unknown }) | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event) return notFound();
    // Every press records who (the member's name as it is now), as the club's other money doors do.
    const who = await actorOf(ctx);
    const done = await moveClubEvent({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, event, body, { id: who.userId, name: who.name },
      body.refundAll === true);
    return done.ok
      ? NextResponse.json({ event: done.event, notice: done.notice })
      : NextResponse.json({ error: done.error, fieldErrors: done.fieldErrors ?? {} }, { status: done.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/move' });

import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readFieldTime } from '@/lib/club-event-field-time-server';
import { FIELD_TIME_WORDS as F } from '@/lib/club-event-field-time';
import { isUuid } from '@/lib/utils';
import { isCalendarDate } from '@/lib/timezone';

/**
 * THE EVENT WINDOW'S FIELD TIME (Board Ready Stage 5 Part 2, Session 2; rulings 2, 4, 8). Anyone who opens Events.
 * GET ?orgSlug=&venueId=&startsOn=&endsOn=[&eventId=] — the slots of every schedule at that venue on the event's days, who holds
 *     each, and ruling 8's line for a permit day no schedule has a slot on. `shown: false` when the venue is on no permit and
 *     no schedule those days (the window shows no section). Read only: the ticks are written with the event (POST /events) or,
 *     while editing, by PUT /events/[eventId]/field-time.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const q = new URL(req.url).searchParams;
  const venueId = q.get('venueId') ?? '';
  const startsOn = q.get('startsOn') ?? '';
  const endsOn = q.get('endsOn') || startsOn;
  const eventId = q.get('eventId');
  if (!isUuid(venueId) || !isCalendarDate(startsOn) || !isCalendarDate(endsOn) || endsOn < startsOn || (eventId && !isUuid(eventId))) {
    return NextResponse.json({ shown: false, days: [] });
  }
  try {
    return NextResponse.json(await readFieldTime(gate.ctx.org.id, { venueId, startsOn, endsOn, eventId: eventId || null }),
      { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: F.failed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/field-time' });

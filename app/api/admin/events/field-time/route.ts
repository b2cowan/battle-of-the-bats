import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readFieldTime, type FieldTimeSessionAsk } from '@/lib/club-event-field-time-server';
import { CAMP_SESSIONS_MAX, CLOCK, SESSION_DAYS_MAX } from '@/lib/club-event-camp';
import { FIELD_TIME_WORDS as F } from '@/lib/club-event-field-time';
import { isUuid } from '@/lib/utils';
import { addCalendarDays, isCalendarDate } from '@/lib/timezone';

/**
 * THE EVENT WINDOW'S FIELD TIME (Board Ready Stage 5 Part 2, Session 2; rulings 2, 4, 8). Anyone who opens Events.
 * GET ?orgSlug=&venueId=&startsOn=&endsOn=[&eventId=] — the slots of every schedule at that venue on the event's days, who holds
 *     each, and ruling 8's line for a permit day no schedule has a slot on. `shown: false` when the venue is on no permit and
 *     no schedule those days (the window shows no section). Read only: the ticks are written with the event (POST /events) or,
 *     while editing, by PUT /events/[eventId]/field-time.
 */
export const dynamic = 'force-dynamic';

const SESSIONS_SPAN_MAX_DAYS = 400;

/**
 * `sessions` (Board Ready Stage 7 C4, a camp or clinic): JSON `[{ days: ['2027-07-05', …], startTime: '09:00', endTime: '15:00' }]`.
 * Null when absent; false when it is there and malformed (the read answers nothing rather than the whole range).
 */
function parseSessions(raw: string | null): FieldTimeSessionAsk[] | null | false {
  if (!raw) return null;
  if (raw.length > 20_000) return false;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return false; }
  if (!Array.isArray(v) || v.length > CAMP_SESSIONS_MAX) return false;
  const out: FieldTimeSessionAsk[] = [];
  for (const s of v) {
    if (!s || typeof s !== 'object') return false;
    const o = s as { days?: unknown; startTime?: unknown; endTime?: unknown };
    if (!Array.isArray(o.days) || !o.days.length || o.days.length > SESSION_DAYS_MAX || !o.days.every(d => typeof d === 'string' && isCalendarDate(d))) return false;
    if (typeof o.startTime !== 'string' || typeof o.endTime !== 'string' || !CLOCK.test(o.startTime) || !CLOCK.test(o.endTime) || o.endTime <= o.startTime) return false;
    out.push({ days: o.days as string[], startTime: o.startTime, endTime: o.endTime });
  }
  // A read reaches from the first day to the last, so a span past about a year is refused, as a malformed ask is.
  const all = out.flatMap(s => s.days).sort();
  if (all.length && all[all.length - 1] > addCalendarDays(all[0], SESSIONS_SPAN_MAX_DAYS)) return false;
  return out.length ? out : null;
}

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const q = new URL(req.url).searchParams;
  const venueId = q.get('venueId') ?? '';
  const startsOn = q.get('startsOn') ?? '';
  const endsOn = q.get('endsOn') || startsOn;
  const eventId = q.get('eventId');
  const sessions = parseSessions(q.get('sessions'));
  if (!isUuid(venueId) || !isCalendarDate(startsOn) || !isCalendarDate(endsOn) || endsOn < startsOn || (eventId && !isUuid(eventId))
    || sessions === false) {
    return NextResponse.json({ shown: false, days: [] });
  }
  try {
    return NextResponse.json(await readFieldTime(gate.ctx.org.id, { venueId, startsOn, endsOn, eventId: eventId || null, sessions }),
      { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: F.failed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/field-time' });

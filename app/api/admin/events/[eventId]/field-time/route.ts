import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readEventFieldTime, setEventFieldTime } from '@/lib/club-events-server';
import { FIELD_TIME_WORDS as F, parseSlotIds } from '@/lib/club-event-field-time';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { sweepAndTell } from '@/lib/club-schedule-trade-coach';

/**
 * ONE EVENT'S FIELD TIME, WHILE EDITING (Board Ready Stage 5 Part 2, Session 2; ruling 4). Anyone who opens Events.
 * PUT { take?, letGo? } — one tick: the slots to take, or to let go, applied to what the event holds NOW (so a part of a
 *     field it was given from the schedule, which no row of the window shows, is kept). Each tick saves at once. The
 *     database is the floor (mig 562 `club_event_hold_set`, which checks every slot before it writes): a slot that isn't open,
 *     isn't at the event's venue on one of its days, or a cancelled event, is refused and nothing changes. Unticked slots go back Open, named "was held by" the event.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const PUT = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  const body = await req.json().catch(() => null) as { take?: unknown; letGo?: unknown } | null;
  const take = parseSlotIds(body?.take ?? []);
  const letGo = parseSlotIds(body?.letGo ?? []);
  if (!take || !letGo || (!take.length && !letGo.length)) {
    return NextResponse.json({ error: F.saveFailed, code: 'bad_request' }, { status: 400 });
  }
  const orgId = gate.ctx.org.id;
  const now = (await readEventFieldTime(orgId, [eventId])).get(eventId) ?? [];
  const next = new Set([...now.map(h => h.slotId), ...take]);
  for (const id of letGo) next.delete(id);
  const out = await setEventFieldTime(orgId, eventId, [...next]);
  // Coach trades (Club schedules Stage 4, 4B's owed item 1): the sweep after a club event's hold. The hold takes only open
  // slots (mig 562), so it should end nothing; swept anyway so no club writer of a schedule's slots is left out.
  if (out.ok) { await sweepAndTell({ orgId }); return NextResponse.json({ ok: true }); }
  if (out.code === 'not_found') return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  return NextResponse.json({ error: out.code === 'cancelled' ? F.cancelled : F.taken, code: out.code, ...(out.slotId ? { slotId: out.slotId } : {}) }, { status: 409 });
}, { route: '/api/admin/events/[eventId]/field-time' });

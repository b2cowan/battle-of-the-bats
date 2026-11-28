import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { addClubEvent, deleteClubEvent, readClubEvents, readEventVenues, setEventFieldTime } from '@/lib/club-events-server';
import { FIELD_TIME_WORDS as F, parseSlotIds } from '@/lib/club-event-field-time';
import type { ClubEventDraft } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { tournamentToday } from '@/lib/timezone';

/**
 * THE CLUB'S EVENTS (Board Ready Stage 5, Part 1; mig 556). Anyone who opens Events (`requireEvents`).
 * GET  — the list (every event; the screen groups coming and past by `today`, the club's day) and the Where list's venues.
 * POST — add an event: a create window, so it asks before it saves (round 1 ask 2). Refused fields come back keyed by field
 *        (`fieldErrors`) in the window's own words. No email (ask 9), no Audit log (ask 14). Part 2: `slotIds`, the field time
 *        ticked (ruling 4), taken with it; a slot taken meanwhile refuses the whole add (the event is removed again, 409
 *        `taken`), so an event is never added without the time its window showed ticked.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  try {
    const orgId = gate.ctx.org.id;
    const [events, venues] = await Promise.all([readClubEvents(orgId), readEventVenues(orgId)]);
    return NextResponse.json({ events, venues, today: tournamentToday() });
  } catch (err) {
    return captureAndJson(err, { error: W.list.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const body = await req.json().catch(() => null) as (ClubEventDraft & { slotIds?: unknown }) | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: W.say.failed }, { status: 400 });
  const slotIds = body.slotIds === undefined ? [] : parseSlotIds(body.slotIds);
  if (!slotIds) {
    return NextResponse.json({ error: F.saveFailed, code: 'bad_request' }, { status: 400 });
  }
  const saved = await addClubEvent(gate.ctx.org.id, gate.ctx.user.id, body);
  if (!saved.ok) {
    const fieldErrors = 'errors' in saved ? saved.errors : {};
    return NextResponse.json({ error: Object.values(fieldErrors)[0] ?? W.say.failed, fieldErrors }, { status: 400 });
  }
  if (slotIds.length) {
    const held = await setEventFieldTime(gate.ctx.org.id, saved.event.id, slotIds)
      .catch(async e => { await deleteClubEvent(gate.ctx.org.id, saved.event.id).catch(() => false); throw e; });
    if (!held.ok) {
      await deleteClubEvent(gate.ctx.org.id, saved.event.id);
      return NextResponse.json({ error: F.taken, code: 'taken', fieldErrors: { fieldTime: F.taken } }, { status: 409 });
    }
  }
  return NextResponse.json({ event: saved.event }, { status: 201 });
}, { route: '/api/admin/events' });

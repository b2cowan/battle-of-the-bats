import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { isCalendarDate } from '@/lib/timezone';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent, readEventListings, readListingOptions } from '@/lib/club-events-server';
import { LISTING_WORDS as L, NO_LISTING } from '@/lib/club-event-listing';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * "ALSO ON THESE SCHEDULES" — what the event window may offer (Board Ready Stage 5 Part 2, Session 3; ruling 13). Anyone who
 * opens Events (`requireEvents`; the hold closes it on production).
 * GET ?day=YYYY-MM-DD[&eventId=] — the club's running rep teams and the house league seasons running on `day` (each with its
 *     divisions). With `eventId`, that event's listing too, and the day is the event's own first day: the seasons and teams
 *     it already names stay offered, so they can be unticked.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const url = new URL(req.url);
  const eventId = url.searchParams.get('eventId');
  const dayParam = url.searchParams.get('day');
  const orgId = gate.ctx.org.id;
  try {
    if (eventId) {
      if (!isUuid(eventId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
      const event = await readClubEvent(orgId, eventId);
      if (!event) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
      const listing = (await readEventListings(orgId, [eventId])).get(eventId) ?? NO_LISTING;
      return NextResponse.json({ options: await readListingOptions(orgId, event.startsOn, listing), listing });
    }
    const day = isCalendarDate(dayParam) ? dayParam : null;
    return NextResponse.json({ options: await readListingOptions(orgId, day), listing: NO_LISTING });
  } catch (err) {
    return captureAndJson(err, { error: L.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/listing' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readEventVenues } from '@/lib/club-events-server';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { addLibraryVenue } from '@/lib/venue-library-server';
import { VENUE_LIBRARY_WORDS } from '@/lib/venue-library';

/**
 * ADD A VENUE FROM THE EVENT WINDOW (Board Ready Stage 5, Part 1 ask 10 = A, owner 2026-11-27): the Where list's "＋ Add a
 * venue" opens the Venue library's own Add venue window over the event window, and ANYONE WHO OPENS EVENTS may add a venue
 * this way (the library's own save rule refuses a registrar, F2). Only the add: changing or archiving a venue stays in the Venue
 * library, behind its save rule. The same one add the library's route calls (`addLibraryVenue`), so the venue is the same
 * record whichever door made it. The body is the library's `{ action: 'save-venue', data }`, so the shipped window posts here
 * unchanged.
 */
export const dynamic = 'force-dynamic';

export const POST = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  if (!hasOrgVenueLibrary(gate.ctx.org.planId)) {
    return NextResponse.json({ error: VENUE_LIBRARY_WORDS.planLocked, code: 'plan_lacks_venue_library' }, { status: 403 });
  }
  const body = await req.json().catch(() => null) as { action?: unknown; data?: unknown } | null;
  if (!body || body.action !== 'save-venue') return NextResponse.json({ error: 'Unknown action', code: 'unknown_action' }, { status: 400 });
  // The four things Add venue asks (name, address, facilities, notes) — never the venue's bookings contact, which only the
  // library's own save rule sets (/review 2026-11-27: the window never sends it, and this door must not accept it).
  const { bookingsEmail: _bookings, ...draft } = (body.data ?? {}) as Parameters<typeof addLibraryVenue>[1] & object;
  void _bookings;
  const added = await addLibraryVenue(gate.ctx.org.id, draft);
  if (!added.ok) return NextResponse.json({ error: added.error, code: added.code }, { status: added.status });
  // The new venue as the Where list offers it, its facilities included. The venue is saved by now, so a failed re-read
  // answers with what the add returned — never an error that would have it added twice.
  const [saved] = await readEventVenues(gate.ctx.org.id, added.id).catch(err => {
    console.error('[events/venues] the added venue could not be read back', err);
    return [];
  });
  return NextResponse.json({ success: true, venue: saved ?? { id: added.id, name: added.name, address: added.address, province: added.province, facilities: [] } });
}, { route: '/api/admin/events/venues' });

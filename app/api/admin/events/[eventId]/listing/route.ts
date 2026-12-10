import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent, saveEventListing } from '@/lib/club-events-server';
import { LISTING_WORDS as L, readListing } from '@/lib/club-event-listing';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE EVENT'S LISTING, WHILE EDITING (Board Ready Stage 5 Part 2, Session 3; ruling 13). Anyone who opens Events.
 * PUT { listing } — the whole "Also on these schedules", saved at once (as a field-time tick is). Only what the window may
 *     offer is kept (`saveEventListing`); the database refuses a team, season or division that isn't this club's (mig 565).
 *     It decides where the event is listed, never who may see it. Nobody is emailed (ruling 9).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const PUT = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  const body = await req.json().catch(() => null) as { listing?: unknown } | null;
  // No `listing` key is refused, never read as "nothing listed" (/review 2026-11-28).
  const listing = body && typeof body === 'object' && body.listing !== undefined ? readListing(body.listing) : null;
  if (!listing) return NextResponse.json({ error: L.failed, code: 'bad_request' }, { status: 400 });
  const orgId = gate.ctx.org.id;
  const event = await readClubEvent(orgId, eventId);
  if (!event) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  // Part 5 ruling 54: a member limited to some levels lists only on their levels' teams, and keeps every other team listed.
  const out = await saveEventListing(orgId, event, listing, gate.ctx.repGroupIds ?? null);
  if (!out.ok) return NextResponse.json({ error: L.failed, code: out.code }, { status: out.code === 'listing_owner' ? 404 : 409 });
  return NextResponse.json({ listing: out.listing, options: out.options });
}, { route: '/api/admin/events/[eventId]/listing' });

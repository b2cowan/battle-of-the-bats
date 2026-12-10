import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { isCalendarDate } from '@/lib/timezone';
import { requireEvents } from '@/lib/club-events-auth';
import { listingForLevels, readClubEvent, readEventListings, readListingOptions, teamsOfLevels } from '@/lib/club-events-server';
import { LISTING_WORDS as L, NO_LISTING } from '@/lib/club-event-listing';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { teamPicksByIds } from '@/lib/team-order-server';
import type { ListingOptions } from '@/lib/club-event-listing';
import type { AuthContextWithRole } from '@/lib/api-auth';

/**
 * "ALSO ON THESE SCHEDULES" — what the event window may offer (Board Ready Stage 5 Part 2, Session 3; ruling 13). Anyone who
 * opens Events (`requireEvents`; the hold closes it on production).
 * GET ?day=YYYY-MM-DD[&eventId=] — the club's running rep teams and the house league seasons running on `day` (each with its
 *     divisions). With `eventId`, that event's listing too, and the day is the event's own first day: the seasons and teams
 *     it already names stay offered, so they can be unticked.
 */
export const dynamic = 'force-dynamic';

/** The rep teams in the club's one order, each with its level, for the window's tick list (the team picker standard, Team
 *  Structure Stage 3b item 4). A reader limited to some levels reads the whole club's teams here (as before), so they come
 *  with no level at all: a heading would name other levels, or file their teams under "No level". */
async function inTeamOrder(ctx: AuthContextWithRole, options: ListingOptions): Promise<ListingOptions> {
  const limited = ctx.repGroupIds != null;
  // Part 5 ruling 54 (F3): a member limited to some levels is offered only their levels' teams (the save keeps every other).
  const mine = limited ? await teamsOfLevels(ctx.org.id, ctx.repGroupIds!) : null;
  const picks = await teamPicksByIds(ctx.org, mine ? options.repTeams.filter(t => mine.has(t.id)) : options.repTeams, ctx.repGroupIds);
  return {
    ...options,
    repTeams: picks.teams.map(t => ({
      id: t.id, name: t.name, levelId: limited ? null : t.levelId, level: limited ? null : t.level,
      ...(!limited && t.sub ? { title: t.title, sub: t.sub } : {}),
    })),
  };
}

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
      const shown = gate.ctx.repGroupIds ? await listingForLevels(orgId, listing, gate.ctx.repGroupIds) : listing;
      return NextResponse.json({ options: await inTeamOrder(gate.ctx, await readListingOptions(orgId, event.startsOn, listing)), listing: shown });
    }
    const day = isCalendarDate(dayParam) ? dayParam : null;
    return NextResponse.json({ options: await inTeamOrder(gate.ctx, await readListingOptions(orgId, day)), listing: NO_LISTING });
  } catch (err) {
    return captureAndJson(err, { error: L.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/listing' });

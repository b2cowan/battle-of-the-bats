import { NextResponse } from 'next/server';
import { getAuthContextWithRole, getAuthContextWithScope, unauthorized, forbidden, GROUP_UNSCOPED_ROLES } from '@/lib/api-auth';
import { teamIdsInScope } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isTournamentTier } from '@/lib/billing-urls';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { canReadVenueLibrary } from '@/lib/venue-library';
import { fieldsMember } from '@/lib/club-fields-server';
import { tournamentToday } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import { readVenueWeek } from '@/lib/venue-week-server';
import { VENUE_PAGE_WORDS as W, venueWeekStart } from '@/lib/venue-week';

// ---------------------------------------------------------------------------
// A venue's week (Club seats Stage 1 Session 1B, rulings 5, 6 and 12b; /legal 2026-12-18)
// GET /api/admin/org/venues/week?orgSlug=<slug>&venue=<org venue id>&week=YYYY-MM-DD
//   — the bookings at that venue in the Monday-to-Sunday week holding `week` (this week when absent), each named for THIS
//     reader (`lib/venue-week-server.ts`): their own programs as their Calendar names them, everything else as the venue
//     window always has, a club event unnamed unless they open Events, a team outside their levels "A team". READ-ONLY.
//     The page's This week and its Print this week read only this: the sheet carries the reader's own masks (MUST 1).
// ⚖ WHO: the venue window's readers (`canReadVenueLibrary`) — anyone else is refused here, not only shown no door (MUST 4).
// ---------------------------------------------------------------------------

export const GET = withObservability(async (req: Request) => {
  const url = new URL(req.url);
  const orgSlug = url.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (isTournamentTier(ctx.org.planId) || !hasOrgVenueLibrary(ctx.org.planId)) return forbidden();
  // ⚖ Club seats Stage 3, ruling 13: this scope read carries the STORED capabilities; `fieldsMember` reads the level limit for the
  // Fields and permits holder by grant, whose stored grant is inert once limited.
  const member = { role: ctx.role, capabilities: ctx.capabilities, limited: (await fieldsMember(ctx)).limited };
  if (!canReadVenueLibrary(member, ctx.org)) return forbidden();

  const venueId = url.searchParams.get('venue') ?? '';
  if (!isUuid(venueId)) return NextResponse.json({ error: W.notFoundTitle, code: 'not_found' }, { status: 404 });

  // ⚖ A member limited to some levels (Team Structure Stage 2a): the level limit is asked for as the Calendar route asks it.
  // No answer is a refusal, never "every team" (fail closed, owner ruling 2026-11-27).
  let repTeamIds: Set<string> | null = null;
  if (!GROUP_UNSCOPED_ROLES.includes(ctx.role)) {
    try {
      const limited = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
      if (!limited) return forbidden();
      repTeamIds = await teamIdsInScope(limited);
    } catch (err) {
      return captureAndJson(err, { error: W.weekFailed, code: 'load_failed' }, 500);
    }
  }

  try {
    const { data: venue, error } = await supabaseAdmin.from('org_venues').select('id').eq('org_id', ctx.org.id).eq('id', venueId).maybeSingle();
    if (error) throw error;
    if (!venue) return NextResponse.json({ error: W.notFoundTitle, code: 'not_found' }, { status: 404 });
    const reader = { org: ctx.org, member, userId: ctx.user.id, assignedTournamentIds: ctx.assignedTournamentIds, repTeamIds };
    const week = await readVenueWeek(reader, venueId, venueWeekStart(url.searchParams.get('week'), tournamentToday()));
    return NextResponse.json(week);
  } catch (err) {
    return captureAndJson(err, { error: W.weekFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/org/venues/week' });

import { NextResponse } from 'next/server';
import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import { getCoachingAssignmentsForUser, getRepTeam } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { wallClockStringToUtc } from '@/lib/timezone';
import { resolveClubVenueSelection } from '@/lib/venue-clash-lookup';
import { clubTimeSeat, readClubTime } from '@/lib/club-time-server';
import { repEventBooking, type ClubBooking } from '@/lib/venue-clash';
import { askForTeamTime, mayAskForTime } from '@/lib/team-time-asks-server';

/** As the live check reads (`…/venue-clashes`): a season of weekly practices, with room. */
const MAX_DATES = 60;

const refuse = (status: number, code: string, error: string, more: Record<string, unknown> = {}) => NextResponse.json({ error, code, ...more }, { status });

/**
 * ASK FOR THIS TIME (⚖ Club seats Stage 4, ruling 14 as re-ruled 2026-12-25; the rules are lib/team-time-asks.ts). A team's coach
 * asks the club for the field time their booking line says it hasn't given the team.
 *
 * POST { orgVenueId, orgVenueFacilityId, eventType, occurrences } — what the live check was asked, never its answer: everything the
 * ask stores is decided again here. 403 `not_askable`: this person can't add to this team's schedule, or gives field time themselves,
 * or the club's plan hands no time out · 400 `no_place`: not one of this club's places · 409 `not_needed`: no date still to come is
 * the club's time the team wasn't given · 409 `asked_recently` {askedAt, waiting}: the team asked in the last 7 days · 429 `too_many`.
 */
export const POST = withObservability(async (req: Request, { params }: { params: Promise<{ orgSlug: string; teamId: string }> }) => {
  const { orgSlug, teamId } = await params;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.org.slug !== orgSlug) return forbidden();
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const assignment = (await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id)).find(a => a.teamId === teamId);
  if (!assignment) return refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId);
  const { exempt } = await clubTimeSeat(ctx.org, ctx.user.id);
  if (!mayAskForTime({ planId: ctx.org.planId, capabilities: assignment.capabilities, givesTime: exempt })) {
    return refuse(403, 'not_askable', 'You can’t ask for field time for this team.');
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const sel = await resolveClubVenueSelection({ org: ctx.org, orgVenueId: body.orgVenueId, orgVenueFacilityId: body.orgVenueFacilityId });
  if (!sel.ok || !sel.value.venue) return refuse(400, 'no_place', 'Pick one of the club’s places.');
  const { venue, facility } = sel.value;

  // The line's own reading of each date (`…/venue-clashes`), so the ask is for exactly what it said.
  const eventType = typeof body.eventType === 'string' && body.eventType ? body.eventType : 'practice';
  const now = Date.now();
  const bookings = (Array.isArray(body.occurrences) ? body.occurrences : []).slice(0, MAX_DATES).flatMap((o: { startsAt?: unknown; endsAt?: unknown } | null, i): ClubBooking[] => {
    const row = {
      id: `asked-${i}`, team_id: teamId, status: 'scheduled',
      starts_at: typeof o?.startsAt === 'string' ? wallClockStringToUtc(o.startsAt) : null,
      ends_at: typeof o?.endsAt === 'string' && o.endsAt ? wallClockStringToUtc(o.endsAt) : null,
      org_venue_id: venue.id, org_venue_facility_id: facility?.id ?? null,
    };
    const b = repEventBooking({ ...row, event_type: eventType }, { team: team.name }) ?? repEventBooking({ ...row, event_type: 'practice' }, { team: team.name });
    return b && b.startMs > now ? [b] : [];
  });
  const answers = bookings.length ? await readClubTime(ctx.org.id, { kind: 'team', teamId }, bookings, { exempt: false }) : new Map();
  const notGiven = bookings.filter(b => answers.get(b.key)?.kind === 'not_given').sort((a, b) => a.startMs - b.startMs);
  if (!notGiven.length) return refuse(409, 'not_needed', 'There’s no field time to ask for here.');

  const r = await askForTeamTime({
    org: ctx.org, userId: ctx.user.id, team: { id: team.id, name: team.name }, venue: { id: venue.id, name: venue.name },
    facility: facility ? { id: facility.id, name: facility.name } : null,
    dates: notGiven.map(b => ({ startsAt: new Date(b.startMs).toISOString(), endsAt: new Date(b.endMs).toISOString() })),
  });
  if (!r.ok) return refuse(r.status, r.code, 'The ask didn’t go.', { askedAt: r.askedAt ?? null, waiting: r.waiting ?? false });
  return NextResponse.json({ askedAt: r.askedAt });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/time-ask' });

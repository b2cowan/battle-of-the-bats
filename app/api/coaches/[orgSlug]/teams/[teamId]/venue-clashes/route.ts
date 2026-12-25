import { NextResponse } from 'next/server';
import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import { getCoachingAssignmentsForUser, getRepTeam } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { canManageSchedule } from '@/lib/coach-capabilities';
import { wallClockStringToUtc } from '@/lib/timezone';
import { checkClubClashes, resolveClubVenueSelection } from '@/lib/venue-clash-lookup';
import { clubTimeSeat, readClubTimeQuietly } from '@/lib/club-time-server';
import { clubTimeForReply, type ClubTime } from '@/lib/club-time';
import { maskOf } from '@/lib/field-parts';
import { repEventBooking, type ClubBooking, type ClashFinding } from '@/lib/venue-clash';
import { readOwnTimes } from '@/lib/club-time-event-server';
import { mayAskForTime, readTeamAsk } from '@/lib/team-time-asks-server';

/** The most dates one check reads — a season of weekly practices, with room. */
const MAX_OCCURRENCES = 60;

/**
 * THE COACH'S LIVE CLASH CHECK (Club Tier Stage 6a, Asks 4–5) — the Venue field asks it as soon as the date, the
 * times and one of the club's venues are set, and again on any change (debounced), so the amber line is under the
 * place before Save. Save checks again on the server (the events and tryout writers), with the same lookup.
 *
 * ⚠ A COACH SEES ANOTHER TEAM'S NAME, THE KIND OF EVENT AND ITS TIME — NOTHING ELSE (Ask 5). The findings carry
 * only that (`ClashOther`): no ids, no opponent, no players, no notes.
 *
 * BESIDE THEM, ITS OWN FIELD (Scheduling simplicity pass, Session A, replacing Stage 10a's `permits`): `clubTime`, per
 * date — whose time it is (`lib/club-time.ts`): a date off, the club's
 * time not given to this team (`refused` when the club's switch is off and the caller isn't its owner or an admin; the
 * team's own time that day for the offer), or nothing. Never a cost, issuer, reference or the word "permit"; `readsPermits`
 * says whether the form puts the door to the permit after the line (ask 3). A failed read says nothing, never an error.
 * ⚖ The answer before the save is the save's: the booking is built with the form's real event type and field part (it was
 * always a whole-field practice here before, while the save used the real ones).
 *
 * Read-only. A coach who can schedule (the schedule switch) or run tryouts (a tryout day uses the same field) may
 * ask. A venue that isn't this club's answers nothing — never an error that would confirm it exists.
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.org.slug !== orgSlug) return forbidden();
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const assignment = (await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id)).find(a => a.teamId === teamId);
  if (!assignment) return refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId);
  if (!canManageSchedule(assignment.capabilities) && !assignment.capabilities.tryouts) {
    return NextResponse.json({ error: 'You can’t check this schedule.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const occurrences = (Array.isArray(body.occurrences) ? body.occurrences : []).slice(0, MAX_OCCURRENCES) as { startsAt?: unknown; endsAt?: unknown }[];
  const empty = { results: occurrences.map(() => [] as ClashFinding[]), clubTime: occurrences.map(() => null as ClubTime | null), readsPermits: false };
  if (!occurrences.length) return NextResponse.json(empty);

  const sel = await resolveClubVenueSelection({ org: ctx.org, orgVenueId: body.orgVenueId, orgVenueFacilityId: body.orgVenueFacilityId });
  if (!sel.ok || !sel.value.venue) return NextResponse.json(empty);
  const { venue, facility } = sel.value;

  // The form sends wall clocks in the club's zone ("2026-11-03T18:00"), as every coach write does. Each date is
  // built by the rule's own constructor, so a missing end means the same one booking length here as at save.
  const eventType = typeof body.eventType === 'string' && body.eventType ? body.eventType : 'practice';
  const sectionMask = facility ? maskOf(typeof body.sectionMask === 'number' ? body.sectionMask : 0) : 0;
  const bookingOf = (o: { startsAt?: unknown; endsAt?: unknown }, i: number, type: string) => repEventBooking({
    id: `proposed-${i}`, team_id: teamId, event_type: type, status: 'scheduled',
    starts_at: typeof o.startsAt === 'string' ? wallClockStringToUtc(o.startsAt) : null,
    ends_at: typeof o.endsAt === 'string' && o.endsAt ? wallClockStringToUtc(o.endsAt) : null,
    org_venue_id: venue.id, org_venue_facility_id: facility?.id ?? null, section_mask: sectionMask,
  }, { team: team.name, venue: venue.name, facility: facility?.name ?? null });
  // A kind the clash rule doesn't book (a tryout card sends none) is asked as a practice, as it always was.
  const proposed: (ClubBooking | null)[] = occurrences.map((o, i) => bookingOf(o, i, eventType) ?? bookingOf(o, i, 'practice'));
  // The team's own bookings never answer (a team against itself, Ask 3) — the owner rule drops them, so an edit
  // never meets its own stored row.
  const placed = proposed.filter((p): p is ClubBooking => !!p);
  // The seat is read beside the clash check; only the club's-time answer waits on it.
  // A seat that can't be read refuses nothing here (the save still asks), and never costs the clash line (/review 2026-12-07).
  const seatRead = clubTimeSeat(ctx.org, ctx.user.id).catch(() => ({ exempt: true, readsPermits: false }));
  // Ruling 14 (Session B): a game inside the team's own club time — for one game, the practice there becomes it and Save sends that
  // practice; for a series, the dates that fall on it are counted so the form can say so (each would be a second booking beside
  // its practice). Only an Add asks (`ownTime: true`); a failed read says nothing (the save asks again).
  const ownIdx = body.ownTime === true && eventType === 'league_game' ? proposed.flatMap((p, i) => (p ? [i] : [])) : [];
  const ownRead = ownIdx.length ? readOwnTimes(ctx.org.id, teamId, ownIdx.map(i => {
    const rawEnd = occurrences[i]?.endsAt;
    return { venueId: venue.id, facilityId: facility?.id ?? null, startsAt: new Date(proposed[i]!.startMs).toISOString(), endsAt: typeof rawEnd === 'string' && rawEnd ? wallClockStringToUtc(rawEnd) : null };
  })).catch(() => null) : Promise.resolve(null);
  const [found, [seat, clubTime], ownAll] = await Promise.all([
    checkClubClashes(ctx.org.id, placed),
    seatRead.then(async s => [s, await readClubTimeQuietly(ctx.org.id, { kind: 'team', teamId }, placed, { exempt: s.exempt })] as const),
    ownRead,
  ]);
  const ownOne = occurrences.length === 1 ? ownAll?.[0] ?? null : null;
  // A series: which of its dates fall on the team's own time (aligned to the dates asked, like the clash results).
  // Sent whenever any date is on it: the form reads it only for a series (a series of one date included), and ignores it for one game.
  const ownSeries = ownAll?.some(Boolean) ? occurrences.map((_, i) => !!ownAll[ownIdx.indexOf(i)]) : null;
  const results = proposed.map(p => (p ? found.get(p.key) ?? [] : []));
  // "Ask for this time" (Club seats Stage 4, ruling 14): only where the line says the club hasn't given the time on a date still to
  // come (a past one can't be given), and only to someone who may ask. The date of the team's last ask, never who asked. A failed
  // read offers nothing (the ask itself checks again).
  const now = Date.now();
  const ask = placed.some(p => p.startMs > now && clubTime.get(p.key)?.kind === 'not_given')
    && mayAskForTime({ planId: ctx.org.planId, capabilities: assignment.capabilities, givesTime: seat.exempt })
    ? await readTeamAsk(ctx.org.id, teamId).catch(e => { console.error('[venue-clashes] the team’s ask could not be read:', e); return null; })
    : null;
  return NextResponse.json({
    results,
    // Cut to what the line says: no permit id for a seat that can't open Permits, no team it doesn't already name.
    clubTime: proposed.map((p, i) => clubTimeForReply(p ? clubTime.get(p.key) : null, {
      readsPermits: seat.readsPermits, clashOwnerNames: results[i].map(f => f.other.ownerName),
    })),
    readsPermits: seat.readsPermits,
    booker: team.name,
    ...(ask ? { ask } : {}),
    ...(ownOne ? { ownTimeEventId: ownOne.eventId, ownTimeSharedWith: ownOne.sharedWith } : {}),
    ...(ownSeries ? { ownTimeDates: ownSeries } : {}),
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes' });

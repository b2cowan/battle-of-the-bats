import { NextRequest, NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById, cancelPractice, updatePractices } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { resolveLeagueVenueSelection, checkLeagueBookings, resolveEndInstant } from '@/lib/league-venue';
import { utcToZonedInputs, zonedWallClockToUtc } from '@/lib/timezone';
import { SCHEDULE_WORDS } from '@/lib/club-schedule-words';
import { PRACTICE_WINDOW_WORDS } from '@/lib/league-practice-time';
import { keptPart } from '@/lib/league-venue';
import { maskProp } from '@/lib/field-parts';
import { ownTimeSlotIds } from '@/lib/league-time-server';
import { placePractices, placingDivision } from '@/lib/league-game-place';
import { houseLeagueAccess } from '@/lib/house-league-access';

/**
 * ONE PRACTICE: cancel it (`{ action: 'cancel', scope: one | remaining | all }`), or move a hand-booked one
 * (`{ action: 'edit', scope: one | rest, scheduledDate?, startTime, endTime, orgVenueId?, orgVenueFacilityId?, location?,
 * notes? }` — Club Tier Stage 11b Part 4, h2's pencil; "rest" keeps each date and moves this one and the ones after it in
 * its series). ⚖ A practice handed out from the club's time is refused both (9d2·5): only the club's schedule moves or
 * cancels it, and the window offers neither.
 */
export const PATCH = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ seasonId: string; practiceId: string }> },) => {
  const { seasonId, practiceId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err || !ctx) return err!; // a signed-out ctx is always refused

  // Ownership: the practice must live in THIS org's season. This route used to trust the
  // raw id — and scope 'all' cancels an entire recurring series, which makes a guessed
  // foreign UUID a destructive cross-org write. Same rails as the sibling routes now.
  const season = await getLeagueSeasonById(seasonId, ctx.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;
  const { data: practice } = await supabaseAdmin
    .from('league_practices')
    .select('id, team_id, division_id, status, scheduled_at, ends_at, recurrence_group_id, club_schedule_slot_id, notes, org_venue_id, org_venue_facility_id, location, section_mask')
    .eq('id', practiceId)
    .eq('season_id', seasonId)
    .single();
  if (!practice) return NextResponse.json({ error: 'Practice not found' }, { status: 404 });
  // ⚖ The club's time stays the club's to move (9d2·5); the season's OWN time is the season's (Scheduling end to end Stage 6,
  // S6·3): a practice on it moves and is removed like one placed by hand. A failed read keeps the lock.
  const ownSlot = practice.club_schedule_slot_id
    ? ((await ownTimeSlotIds(ctx.org.id, seasonId, [practice.club_schedule_slot_id]).catch(() => new Set<string>())).has(practice.club_schedule_slot_id)
      ? practice.club_schedule_slot_id : null)
    : null;
  if (practice.club_schedule_slot_id && !ownSlot) {
    return NextResponse.json({ error: SCHEDULE_WORDS.onlyTheClub, code: 'from_club' }, { status: 409 });
  }

  const body = await req.json().catch(() => ({}));
  const { action, scope = 'one' } = body ?? {};
  if (action === 'edit') {
    return editPractice(ctx.org.id, practice, scope, body, ownSlot, { seasonId, placeAnywhere: houseLeagueAccess(ctx, ctx.org, season).placeAnywhere });
  }
  if (action !== 'cancel')
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  if (!['one', 'remaining', 'all'].includes(scope))
    return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });

  await cancelPractice(practiceId, scope as 'one' | 'remaining' | 'all');
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/house-league/seasons/[seasonId]/practices/[practiceId]' });

/** "18:00", a real clock; "2027-06-16", a real calendar day (never one that rolls over into another). */
const isClock = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;

type PracticeRow = {
  id: string; team_id: string; division_id: string | null; status: string; scheduled_at: string | null; ends_at: string | null; recurrence_group_id: string | null; notes: string | null;
  org_venue_id: string | null; org_venue_facility_id: string | null; location: string | null; section_mask: number | null;
};
type Target = {
  id: string; scheduled_at: string | null; ends_at: string | null; notes: string | null;
  org_venue_id: string | null; org_venue_facility_id: string | null; location: string | null; section_mask: number | null;
};
/** An instant, compared as one (a stored timestamp and a built one spell the same moment differently). */
const at = (v: string | null) => (v ? Date.parse(v) : null);

/** The pencil's save: this practice, or this one and the rest of its series (each keeping its own date). */
async function editPractice(
  orgId: string,
  practice: PracticeRow,
  scope: unknown,
  body: Record<string, unknown>,
  /** The season's own-time slot this practice stands on (S6·3): the move clears its link. Null otherwise. */
  ownSlot: string | null,
  /** Where it may go (Stage 6, S6·4a, S6·4b): the season, and whether this member places anywhere. */
  place: { seasonId: string; placeAnywhere: boolean },
) {
  const W = PRACTICE_WINDOW_WORDS.refusals;
  if (scope !== 'one' && scope !== 'rest') return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  if (practice.status === 'cancelled') return NextResponse.json({ error: W.cancelled, code: 'cancelled' }, { status: 409 });
  const startTime = typeof body.startTime === 'string' ? body.startTime : '';
  const endTime = typeof body.endTime === 'string' && body.endTime ? body.endTime : null;
  if (!isClock(startTime) || (endTime && !isClock(endTime))) return NextResponse.json({ error: W.badTime, code: 'bad_request' }, { status: 400 });
  if (scope === 'one' && (typeof body.scheduledDate !== 'string' || !isDay(body.scheduledDate))) {
    return NextResponse.json({ error: W.badTime, code: 'bad_request' }, { status: 400 });
  }

  // The dates it moves: this one, or this one and the ones after it in its series that aren't cancelled.
  let targets: Target[] = [practice];
  if (scope === 'rest' && practice.recurrence_group_id && practice.scheduled_at) {
    const { data } = await supabaseAdmin.from('league_practices').select('id, scheduled_at, ends_at, notes, org_venue_id, org_venue_facility_id, location, section_mask')
      .eq('org_id', orgId).eq('recurrence_group_id', practice.recurrence_group_id).is('club_schedule_slot_id', null)
      .neq('status', 'cancelled').gte('scheduled_at', practice.scheduled_at).order('scheduled_at');
    targets = (data ?? []) as typeof targets;
  }

  const selection = await resolveLeagueVenueSelection({
    orgId,
    orgVenueId: (body.orgVenueId as string | null) ?? null,
    orgVenueFacilityId: (body.orgVenueFacilityId as string | null) ?? null,
    locationText: (body.location as string | null) ?? null,
    // The practice's own line keeps its part on its own field (a club practice whose slot the club removed).
    stored: practice,
  });
  if (!selection.ok) return NextResponse.json({ error: selection.error }, { status: 400 });
  const { orgVenueId, orgVenueFacilityId, location } = selection.value;
  // Notes the form left as they were stay each practice's own (/review 2026-10-27); changed notes go to every one it moves.
  const typed = typeof body.notes === 'string' ? body.notes.trim() || null : undefined;
  const notesOf = (own: string | null) => (typed === undefined || typed === (practice.notes?.trim() || null) ? own : typed);

  const moving = targets.filter(t => t.scheduled_at || scope === 'one');
  const rows = moving.map(t => {
    const date = scope === 'one' ? (body.scheduledDate as string) : utcToZonedInputs(t.scheduled_at).date;
    const scheduledAt = zonedWallClockToUtc(date, startTime) ?? `${date}T${startTime}:00`;
    const endsAt = endTime ? (resolveEndInstant(scheduledAt, date, endTime) ?? `${date}T${endTime}:00`) : null;
    // House league never splits a field (round 2 Ask 1 A): a move to another field is the whole field; the same field keeps
    // the part it came with (a club practice whose slot the club removed).
    const sectionMask = keptPart(t, orgVenueFacilityId, selection.value.fieldSections);
    return {
      id: t.id, scheduledAt, endsAt, orgVenueId, orgVenueFacilityId, sectionMask, location, notes: notesOf(t.notes),
      leavesOwnSlot: t.id === practice.id ? ownSlot : null,
    };
  });
  if (!rows.length) return NextResponse.json({ error: W.cancelled, code: 'cancelled' }, { status: 409 });

  const { data: team } = await supabaseAdmin.from('league_teams').select('name, division_id').eq('id', practice.team_id).maybeSingle();
  // ⚖ Where it may go (Scheduling end to end Stage 6, ruling 10, S6·4a, S6·4b): a move is asked as an add is; the practices
  // left where they were are never re-checked — so a save that changes only the notes (or a date of the series that keeps
  // its time and place) is not asked at all (/review 2026-11-30).
  const moved = rows.filter((r, i) => {
    const t = moving[i];
    // A picked place is its venue and field (its text is a label of their names, which a rename changes); a typed one is its text.
    return r.orgVenueId !== (t.org_venue_id ?? null) || r.orgVenueFacilityId !== (t.org_venue_facility_id ?? null)
      || (!r.orgVenueId && (r.location ?? null) !== (t.location?.trim() || null))
      || at(r.scheduledAt) !== at(t.scheduled_at) || at(r.endsAt) !== at(t.ends_at);
  });
  const placing = moved.length ? await placePractices({
    orgId, seasonId: place.seasonId, ...(await placingDivision((team?.division_id as string | null | undefined) ?? practice.division_id ?? null)),
    occurrences: moved.map(r => ({ startsAt: r.scheduledAt, endsAt: r.endsAt })),
    orgVenueId, orgVenueFacilityId, location, placeAnywhere: place.placeAnywhere,
  }) : null;
  if (placing) return NextResponse.json({ error: placing.refusal, code: placing.code }, { status: 409 });

  // One booking pool, as Add practice: a picked facility that clashes refuses, named on its date; typed text warns.
  const check = await checkLeagueBookings({
    orgId,
    excludePracticeIds: rows.map(r => r.id),
    proposed: rows.map((r, i) => ({
      id: `edit-${i}`, kind: 'practice' as const, startsAt: r.scheduledAt, endsAt: r.endsAt,
      orgVenueId: r.orgVenueId, orgVenueFacilityId: r.orgVenueFacilityId, ...maskProp(r.sectionMask), location: r.location,
      label: `${team?.name ?? 'Team'} practice`,
    })),
  });
  if (check.blocking.length) return NextResponse.json({ error: check.blocking[0].message, conflicts: check.blocking }, { status: 409 });

  await updatePractices(rows);
  return NextResponse.json({ ok: true, count: rows.length, warnings: check.warnings.map(w => w.message) });
}

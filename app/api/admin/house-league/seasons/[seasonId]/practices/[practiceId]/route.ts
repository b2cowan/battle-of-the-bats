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
import { practiceMoved } from '@/lib/league-booking-moved';
import { houseLeagueAccess } from '@/lib/house-league-access';
import { clashReportForLeagueRows } from '@/lib/venue-clash-lookup';

/**
 * ONE PRACTICE: cancel it (`{ action: 'cancel', scope: one | remaining | all }`), put a cancelled one back (`{ action:
 * 'putBack', scope: one | remaining | all }`, Scheduling simplicity pass 4c), or move a hand-booked one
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
    return editPractice(ctx.org.id, practice, scope, body, ownSlot, { seasonId, placeAnywhere: houseLeagueAccess(ctx, ctx.org, season).placeAnywhere, sport: season?.sport });
  }
  if (action === 'putBack') {
    return putPracticeBack(ctx.org.id, practice, scope, { seasonId, placeAnywhere: houseLeagueAccess(ctx, ctx.org, season).placeAnywhere, season });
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

/**
 * PUT IT BACK (Scheduling simplicity pass 4c, owner 2026-12-10, ruling 7): a cancelled practice returns, with Cancel's three
 * scopes. A practice coming back on at a PICKED venue is asked as a new one is (`gameIsAsked`'s rule, and the coach side's
 * `revives`): where it may go (`placePractices`), then the one booking pool (`checkLeagueBookings`); a refusal changes nothing.
 * One at a TYPED place is not asked where it may go (owner 2026-12-12): it stood there before, so a put-back is no new placing,
 * and refusing it left a cancelled practice that could never come back. The club's time is
 * refused before this (the route's `from_club` lock), and a series never reaches a practice on the club's time, nor one that
 * has already started (a past rainout stays one). Nobody is told at the press: the "Tell the families their practice times"
 * reminder compares its stored snapshot with the practices now, so the put-back is picked up there (one path, never two).
 */
async function putPracticeBack(
  orgId: string,
  practice: PracticeRow & { club_schedule_slot_id: string | null },
  scope: unknown,
  place: { seasonId: string; placeAnywhere: boolean; season: { name: string; sport?: string | null } },
) {
  const W = PRACTICE_WINDOW_WORDS.refusals;
  if (scope !== 'one' && scope !== 'remaining' && scope !== 'all') return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  if (practice.status !== 'cancelled') return NextResponse.json({ error: W.notCancelled, code: 'not_cancelled' }, { status: 409 });

  let targets: (Target & { club_schedule_slot_id?: string | null })[] = [practice];
  if (scope !== 'one' && practice.recurrence_group_id) {
    let q = supabaseAdmin.from('league_practices')
      .select('id, scheduled_at, ends_at, notes, org_venue_id, org_venue_facility_id, location, section_mask, club_schedule_slot_id')
      .eq('org_id', orgId).eq('season_id', place.seasonId).eq('recurrence_group_id', practice.recurrence_group_id).eq('status', 'cancelled');
    if (scope === 'remaining' && practice.scheduled_at) q = q.gte('scheduled_at', practice.scheduled_at);
    const { data, error } = await q.order('scheduled_at');
    if (error) throw error;
    const rows = (data ?? []) as (Target & { club_schedule_slot_id: string | null })[];
    const slotIds = rows.flatMap(r => (r.club_schedule_slot_id ? [r.club_schedule_slot_id] : []));
    const own = slotIds.length ? await ownTimeSlotIds(orgId, place.seasonId, slotIds).catch(() => new Set<string>()) : new Set<string>();
    const nowIso = new Date().toISOString();
    targets = rows.filter(r => r.id === practice.id
      || ((!r.club_schedule_slot_id || own.has(r.club_schedule_slot_id)) && (!r.scheduled_at || r.scheduled_at > nowIso)));
  }

  const { data: team } = await supabaseAdmin.from('league_teams').select('name, division_id').eq('id', practice.team_id).maybeSingle();
  const division = await placingDivision((team?.division_id as string | null | undefined) ?? practice.division_id ?? null);
  // Where it may go, asked per place (a series whose dates were moved one at a time can stand at more than one).
  const byPlace = new Map<string, typeof targets>();
  for (const t of targets) {
    if (!t.scheduled_at) continue;
    const k = `${t.org_venue_id ?? ''}|${t.org_venue_facility_id ?? ''}|${t.org_venue_id ? '' : (t.location ?? '')}`;
    const group = byPlace.get(k);
    if (group) group.push(t); else byPlace.set(k, [t]);
  }
  for (const group of byPlace.values()) {
    const g = group[0];
    // ⚖ A typed place is never refused on a put-back (owner 2026-12-12): the practice stood there before it was cancelled, so
    // putting it back is not a new placing. Only a picked venue is asked (its club time may have changed since).
    if (!g.org_venue_id) continue;
    const placing = await placePractices({
      orgId, seasonId: place.seasonId, ...division,
      occurrences: group.map(t => ({ startsAt: t.scheduled_at!, endsAt: t.ends_at })),
      orgVenueId: g.org_venue_id, orgVenueFacilityId: g.org_venue_facility_id, location: g.location,
      placeAnywhere: place.placeAnywhere, sport: place.season.sport,
    });
    if (placing) return NextResponse.json({ error: placing.refusal, code: placing.code }, { status: 409 });
  }

  const check = await checkPracticeBookings(orgId, team?.name, 'back', targets.map(t => ({
    id: t.id, startsAt: t.scheduled_at, endsAt: t.ends_at, orgVenueId: t.org_venue_id, orgVenueFacilityId: t.org_venue_facility_id,
    sectionMask: t.section_mask, location: t.location,
  })));
  if (check.blocking.length) return NextResponse.json({ error: check.blocking[0].message, conflicts: check.blocking }, { status: 409 });

  const ids = await putPracticesBack(orgId, targets.map(t => t.id));
  const back = new Set(ids);
  // Across programs (Club Tier Stage 6a): warns only, as Add practice does.
  const crossProgram = await clashReportForLeagueRows(orgId, place.season, 'practice', targets.filter(t => back.has(t.id)).map(t => ({
    id: t.id, scheduledAt: t.scheduled_at, endsAt: t.ends_at, orgVenueId: t.org_venue_id, orgVenueFacilityId: t.org_venue_facility_id, sectionMask: t.section_mask,
  })));
  return NextResponse.json({ ok: true, count: ids.length, warnings: check.warnings.map(w => w.message), crossProgram });
}

/** One booking pool, as Add practice: a picked facility that clashes refuses, named on its date; typed text warns. */
function checkPracticeBookings(
  orgId: string,
  teamName: string | undefined,
  idPrefix: string,
  rows: readonly { id: string; startsAt: string | null; endsAt: string | null; orgVenueId: string | null; orgVenueFacilityId: string | null; sectionMask: number | null; location: string | null }[],
) {
  return checkLeagueBookings({
    orgId,
    excludePracticeIds: rows.map(r => r.id),
    proposed: rows.map((r, i) => ({
      id: `${idPrefix}-${i}`, kind: 'practice' as const, startsAt: r.startsAt, endsAt: r.endsAt,
      orgVenueId: r.orgVenueId, orgVenueFacilityId: r.orgVenueFacilityId, ...maskProp(r.sectionMask), location: r.location,
      label: `${teamName ?? 'Team'} practice`,
    })),
  });
}

/** The write: only rows still cancelled in this org come back (a second press, or another admin's, changes nothing twice). */
async function putPracticesBack(orgId: string, ids: readonly string[]): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('league_practices')
    .update({ status: 'scheduled', updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('status', 'cancelled').in('id', [...ids])
    .select('id');
  if (error) throw error;
  return (data ?? []).map(r => r.id as string);
}

/** The pencil's save: this practice, or this one and the rest of its series (each keeping its own date). */
async function editPractice(
  orgId: string,
  practice: PracticeRow,
  scope: unknown,
  body: Record<string, unknown>,
  /** The season's own-time slot this practice stands on (S6·3): the move clears its link. Null otherwise. */
  ownSlot: string | null,
  /** Where it may go (Stage 6, S6·4a, S6·4b): the season, and whether this member places anywhere. */
  place: { seasonId: string; placeAnywhere: boolean; sport?: string | null },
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
    return practiceMoved({
      startsAt: t.scheduled_at, endsAt: t.ends_at,
      orgVenueId: t.org_venue_id, orgVenueFacilityId: t.org_venue_facility_id, location: t.location,
    }, { ...r, startsAt: r.scheduledAt });
  });
  const placing = moved.length ? await placePractices({
    orgId, seasonId: place.seasonId, ...(await placingDivision((team?.division_id as string | null | undefined) ?? practice.division_id ?? null)),
    occurrences: moved.map(r => ({ startsAt: r.scheduledAt, endsAt: r.endsAt })),
    orgVenueId, orgVenueFacilityId, location, placeAnywhere: place.placeAnywhere, sport: place.sport,
  }) : null;
  if (placing) return NextResponse.json({ error: placing.refusal, code: placing.code }, { status: 409 });

  const check = await checkPracticeBookings(orgId, team?.name, 'edit', rows.map(r => ({ ...r, startsAt: r.scheduledAt })));
  if (check.blocking.length) return NextResponse.json({ error: check.blocking[0].message, conflicts: check.blocking }, { status: 409 });

  await updatePractices(rows);
  return NextResponse.json({ ok: true, count: rows.length, warnings: check.warnings.map(w => w.message) });
}

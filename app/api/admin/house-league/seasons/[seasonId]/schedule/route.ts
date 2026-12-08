import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { OPEN_TIMES_WORDS } from '@/lib/league-open-times';
import { resolveLeagueVenueSelection, checkLeagueBookings, resolveEndInstant, onPart } from '@/lib/league-venue';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { zonedWallClockToUtc } from '@/lib/timezone';
import { bookingOfLeagueRow, clashReportForLeagueRows } from '@/lib/venue-clash-lookup';
import { checkClubPermitsQuietly } from '@/lib/permit-lookup';
import type { ClubBooking } from '@/lib/venue-clash';
import type { PermitOutside } from '@/lib/permit-words';
import { seasonGameSlots } from '@/lib/league-time-server';
import { withSlotUse } from '@/lib/league-open-times-server';
import { houseLeagueAccess } from '@/lib/house-league-access';
import { placeGame } from '@/lib/league-game-place';
import { heldChangesOf, heldGamesOf, isShownHeld } from '@/lib/league-game-changes-server';
// The publishing line (when, families told, changes waiting) is the Overview's Schedules table's too: one helper.
import { schedulePublishing } from '@/lib/league-schedule-summary-server';
import { asLastSent } from '@/lib/league-game-changes';
import type { ChangeKind } from '@/lib/league-game-changes';
import { readSeasonScoreRecords } from '@/lib/league-coach-scores-server';
import { readDatesOffTaken } from '@/lib/permit-dates-off';
import { takenOnce } from '@/lib/permit-dates-off-view';
import type { LeagueOutsidePermit } from '@/lib/league-schedule-health';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { tournamentToday, isCalendarDate, mondayOfDay } from '@/lib/timezone';
import { maskProp } from '@/lib/field-parts';

function mapGame(row: any) {
  return {
    id:          row.id,
    seasonId:    row.season_id,
    divisionId:  row.division_id,
    homeTeamId:  row.home_team_id,
    awayTeamId:  row.away_team_id,
    scheduledAt: row.scheduled_at ?? null,
    endsAt:      row.ends_at ?? null,
    orgVenueId:         row.org_venue_id ?? null,
    orgVenueFacilityId: row.org_venue_facility_id ?? null,
    ...maskProp(row.section_mask),
    location:    row.location ?? null,
    homeScore:   row.home_score ?? null,
    awayScore:   row.away_score ?? null,
    status:      row.status,
    notes:       row.notes ?? null,
    slotUseId:   row.slot_use_id ?? null,
    movedFrom:   row.moved_from ?? null,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
  };
}

export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const url = new URL(req.url);
  const orgSlug = url.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'read');
  if (err) return err;

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const divisionId = url.searchParams.get('divisionId');
  // YYYY-MM-DD (Monday of week). Board Ready trust close-out 7 (owner 2026-11-18): a week that isn't a real calendar day
  // reads as the current week, never a 500 (`new Date('garbage').toISOString()` throws).
  const weekParam  = url.searchParams.get('weekOf');
  const weekOf     = weekParam ? (isCalendarDate(weekParam) ? weekParam : mondayOfDay(tournamentToday())) : null;

  let q = supabaseAdmin
    .from('league_games')
    .select('*')
    .eq('season_id', seasonId)
    .order('scheduled_at', { ascending: true });

  if (divisionId) q = q.eq('division_id', divisionId);

  if (weekOf) {
    const start = new Date(weekOf);
    const end   = new Date(weekOf);
    end.setDate(end.getDate() + 7);
    q = q.gte('scheduled_at', start.toISOString()).lt('scheduled_at', end.toISOString());
  }

  // Each game's permit line is for someone who runs the season (the window shows "See the permit" to them alone), so a
  // reader is not sent it. The season's game time goes to every reader (Scheduling end to end Stage 2, S2·6, owner
  // 2026-11-27): Open game slots is a read. "Time from" stays the runner's, gated where the game window draws it. The
  // game time is decoration on the read: a failed read of it leaves the schedule loading, as a failed permit read does.
  const runs = !houseLeagueRefusal(ctx, 'run', season);
  const heldRowsRead = heldChangesOf(seasonId);
  // Who entered each score (9e-3, mig 428): the window's "Coach entered" / "Reported" and the "Scores to check" fold —
  // staff only (this read is the 'read' gate), never on a public read. Decoration, as the permit line is: a failed read
  // leaves the schedule loading, with no tags.
  // What the club's permits' dates off took (Club Tier 13c Session B, B3 — Schedule health's "the club's permit no longer
  // holds Kinsmen Park that day"): the permit's one rule over what is BOOKED at the park, from today on, a booking that has
  // ended never counted. For whoever runs the season, as the permit line is, and decoration as it is: a failed read says
  // nothing.
  const takenRead = runs && hasOrgVenueLibrary(ctx!.org.planId)
    ? readDatesOffTaken(ctx!.org.id, { from: tournamentToday(), nowMs: Date.now() }).then(r => r.taken)
      .catch(e => { console.error('[league-schedule] the dates-off read failed (no health lines):', e); return null; })
    : Promise.resolve(null);
  // ⚖ A FAILED READ OF THE SLOTS SAYS SO (Scheduling end to end S5·5, owner 2026-11-29): it was an empty list, which read as
  // "no game time" in the game window, the Open game slots figure and Tools. Each slot carries the league bookings made by
  // hand that use it (S5·3c), so the list, the figure and Generate the rest agree with what the save allows. When only that
  // second read fails the slots still go out (a game's "Time from {schedule}" is matched from them), flagged all the same.
  const slotsFailedRead = (e: unknown) => { console.error('[league-schedule] the game slots read failed:', e); };
  const slotsRead = seasonGameSlots(ctx!.org.id, seasonId).then(
    slots => withSlotUse(ctx!.org.id, slots)
      .then(used => ({ slots: used, failed: false }))
      .catch(e => { slotsFailedRead(e); return { slots, failed: true }; }),
    e => { slotsFailedRead(e); return { slots: [], failed: true }; },
  );
  const [{ data, error }, { slots: gameSlots, failed: slotsFailed }, held, heldRows, scoreRecords, taken] = await Promise.all([
    q, slotsRead,
    heldRowsRead.then(rows => heldGamesOf(seasonId, undefined, rows)), heldRowsRead,
    readSeasonScoreRecords(ctx!.org.id, seasonId).catch(() => []),
    takenRead,
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // ⚖ Whoever runs the season reads the games as they are, each held change marked (`changes`); a reader (the registrar)
  // reads what families read — the last-sent games, no count and no tray (f2's edges).
  const all = (data ?? []).map(mapGame);
  const games = runs ? all : asLastSent(all, heldRows);
  const publishing = await schedulePublishing(seasonId, held);
  const changes: Record<string, { kind: ChangeKind | null; played: boolean }> = {};
  if (runs) for (const h of held) if (isShownHeld(h)) changes[h.gameId] = { kind: h.news?.kind ?? null, played: h.played };

  // The permit's quiet line on each game (9d-2a step 7, frame i), by booking key — only for someone who runs the season:
  // "A reader doesn't see the line", and only they get "See the permit". A failed read says nothing, as every check does.
  let permits: Record<string, PermitOutside> = {};
  if (runs) {
    const placed = games.map(g => bookingOfLeagueRow(g, 'game', season.name)).filter((b): b is ClubBooking => !!b);
    permits = Object.fromEntries(await checkClubPermitsQuietly(ctx!.org.id, placed));
  }

  const scores = Object.fromEntries(scoreRecords.map(r => [r.gameId, r]));

  // This season's games among them, by game id, each once (`takenOnce`, whichever permit took it).
  const outsidePermit: LeagueOutsidePermit = {};
  const byKey = new Map(games.map(g => [bookingOfLeagueRow(g, 'game', season.name)?.key, g.id]));
  for (const { booking: b, day } of taken ? takenOnce(taken).values() : []) {
    const gameId = byKey.get(b.key);
    if (gameId) outsidePermit[gameId] = { day, venue: b.venueName, facility: b.facilityName };
  }

  // The season's game time (9d-2a step 4): the game window's "Time from {schedule}" matches a game to it.
  return NextResponse.json({ games, gameSlots, ...(slotsFailed ? { slotsFailed: true } : {}), permits, publishing, changes, scores, outsidePermit });
}, { route: '/api/admin/house-league/seasons/[seasonId]/schedule' });


export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err) return err;

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;

  const body = await req.json();
  const { divisionId, homeTeamId, awayTeamId } = body;

  if (!divisionId || !homeTeamId || !awayTeamId) {
    return NextResponse.json({ error: 'divisionId, homeTeamId, and awayTeamId required' }, { status: 400 });
  }
  if (homeTeamId === awayTeamId) {
    return NextResponse.json({ error: 'Home and away teams must be different' }, { status: 400 });
  }

  // Ownership: the division and both teams must live in THIS org's season. Body ids were
  // previously trusted, which both mis-filed rows against foreign orgs and — once conflict
  // messages started naming teams — would have echoed another org's team name back.
  const [{ data: division }, { data: teamRows }] = await Promise.all([
    supabaseAdmin.from('league_divisions').select('id, name').eq('id', divisionId).eq('season_id', seasonId).single(),
    supabaseAdmin.from('league_teams').select('id, name').in('id', [homeTeamId, awayTeamId]).eq('season_id', seasonId).eq('division_id', divisionId),
  ]);
  if (!division) return NextResponse.json({ error: 'Division not found' }, { status: 404 });
  if ((teamRows ?? []).length !== 2) return NextResponse.json({ error: 'Team not found' }, { status: 404 });

  // Combine date + time into ISO timestamp if both provided.
  // J3-047: org-zone wall-clock → UTC (matches the PATCH route; the naive `new Date()`
  // construction here was the last league writer still using the server's zone).
  let scheduledAt: string | null = null;
  if (body.scheduledDate && body.scheduledTime) {
    scheduledAt = zonedWallClockToUtc(body.scheduledDate, body.scheduledTime)
      ?? new Date(`${body.scheduledDate}T${body.scheduledTime}`).toISOString();
  } else if (body.scheduledAt) {
    scheduledAt = body.scheduledAt;
  } else if (body.scheduledDate || body.scheduledTime) {
    // Half a schedule is a silent no-op waiting to happen — refuse it out loud.
    return NextResponse.json({ error: 'Date and time must be set together' }, { status: 400 });
  }
  const endsAt = resolveEndInstant(scheduledAt, body.scheduledDate, body.endTime);

  // Venue comes from the org library; the display string is DERIVED server-side so
  // `location` can never disagree with the reference. Free text only when nothing picked.
  const picked = await resolveLeagueVenueSelection({
    orgId: ctx!.org.id,
    orgVenueId: body.orgVenueId ?? null,
    orgVenueFacilityId: body.orgVenueFacilityId ?? null,
    locationText: body.location ?? null,
  });
  if (!picked.ok) return NextResponse.json({ error: picked.error }, { status: 400 });
  let selection = picked.value;

  // ⚖ Where it may go (9d2b·B, `placeGame`): on the division's game time it links to it; a league admin on the club's
  // schedule places it nowhere else. A game saved with no date places nothing until it is given one. On a published
  // division the database records the add (mig 409): families hear of it when the changes are sent.
  let slotUseId: string | null = null;
  if (scheduledAt) {
    const placed = await placeGame({
      orgId: ctx!.org.id, seasonId, divisionId, divisionName: (division.name as string) ?? '', scheduledAt, endsAt,
      orgVenueId: selection.orgVenueId, orgVenueFacilityId: selection.orgVenueFacilityId,
      placeAnywhere: houseLeagueAccess(ctx!, ctx!.org, season).placeAnywhere, sport: season?.sport,
    });
    if ('refusal' in placed) return NextResponse.json({ error: placed.refusal, code: placed.code }, { status: 409 });
    slotUseId = placed.slotUseId;
    // The side follows the time (owner 2026-11-27): a whole field picked onto side time is that side, checked and written so.
    selection = onPart(selection, placed.sectionMask);
  }

  // One booking pool, org-wide: a practice on this surface blocks this game too.
  const names = new Map((teamRows ?? []).map(t => [t.id, t.name]));
  const check = await checkLeagueBookings({
    orgId: ctx!.org.id,
    proposed: [{
      id: 'new-game', kind: 'game',
      startsAt: scheduledAt, endsAt,
      orgVenueId: selection.orgVenueId,
      orgVenueFacilityId: selection.orgVenueFacilityId, ...maskProp(selection.sectionMask),
      location: selection.location,
      label: `${names.get(homeTeamId) ?? 'Home'} vs ${names.get(awayTeamId) ?? 'Away'}`,
    }],
  });
  if (check.blocking.length) {
    // `clash`: a refusal about where the game lands — the game window opens the division's open times on it (S5·1).
    return NextResponse.json(
      { error: check.blocking[0].message, code: 'clash', conflicts: check.blocking },
      { status: 409 },
    );
  }

  // ⚖ ONTO GAME TIME UNDER THE DIVISION'S LOCK (Scheduling end to end Stage 5, /dba Finding #60, mig 570): refused `taken`
  // when Generate the rest or another save won the slot first.
  const { data: added, error: addError } = await supabaseAdmin.rpc('league_game_add_by_hand', {
    p_org: ctx!.org.id, p_season: seasonId, p_division: divisionId,
    p_row: {
      home_team_id: homeTeamId, away_team_id: awayTeamId, scheduled_at: scheduledAt, ends_at: endsAt,
      org_venue_id: selection.orgVenueId, org_venue_facility_id: selection.orgVenueFacilityId,
      section_mask: selection.sectionMask, location: selection.location, notes: body.notes ?? null, slot_use_id: slotUseId,
    },
  });
  if (addError) throw new Error(`league_game_add_by_hand failed: ${addError.message}`);
  const addRow = (added as { refusal: string | null; game: Record<string, unknown> | null }[] | null)?.[0];
  if (addRow?.refusal === 'taken') return NextResponse.json({ error: OPEN_TIMES_WORDS.taken, code: 'taken' }, { status: 409 });
  if (!addRow?.game) throw new Error('league_game_add_by_hand returned no game');
  const game = mapGame(addRow.game);

  // Across programs (Club Tier Stage 6a, Ask 4): a rep team's or a tournament's booking on the same diamond WARNS —
  // the league's own refusal above is unchanged. Read after the save, never fatal.
  const crossProgram = await clashReportForLeagueRows(ctx!.org.id, season, 'game', [game]);
  return NextResponse.json(
    { game, warnings: check.warnings.map(w => w.message), crossProgram },
    { status: 201 },
  );
}, { route: '/api/admin/house-league/seasons/[seasonId]/schedule' });

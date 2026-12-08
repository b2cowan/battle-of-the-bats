import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { resolveLeagueVenueSelection, checkLeagueBookings, resolveEndInstant, onPart } from '@/lib/league-venue';
import { isUuid } from '@/lib/utils';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { divisionInSeason, teamsInSeason } from '@/lib/league-season-scope';
import { withObservability } from '@/lib/observability';
import { zonedWallClockToUtc } from '@/lib/timezone';
import { gameIsAsked, practiceDatesAsked } from '@/lib/league-booking-moved';
import { bookingOfLeagueRow, checkClubClashes } from '@/lib/venue-clash-lookup';
import { readClubTimeQuietly } from '@/lib/club-time-server';
import { clubTimeForReply, type ClubTime } from '@/lib/club-time';
import { CLUB_TIME_WORDS } from '@/lib/club-time-words';
import { canReadVenueLibrary } from '@/lib/venue-library';
import { generateOccurrences } from '@/lib/league-practice-series';
import type { ClubBooking, ClashFinding } from '@/lib/venue-clash';
import { maskProp } from '@/lib/field-parts';
import { placeGame, placePractices, placingDivision, type PlacingCode } from '@/lib/league-game-place';
import { houseLeagueAccess } from '@/lib/house-league-access';

const MAX_OCCURRENCES = 60;

/** The save's placing refusal, said before the press (Stage 6): red under Where, Create and ✓ greyed (2026-12-01). */
interface Placing { words: string; code: PlacingCode }

/** A game or practice as it stands, before the edit being checked. */
interface Standing {
  id: string; status: string; scheduled_at: string | null; ends_at: string | null;
  org_venue_id: string | null; org_venue_facility_id: string | null; location: string | null; section_mask: number | null;
}
const standingAt = (r: Standing) => ({
  startsAt: r.scheduled_at, endsAt: r.ends_at, orgVenueId: r.org_venue_id, orgVenueFacilityId: r.org_venue_facility_id, location: r.location,
});

/** House league's own refusal, as the window says it under the field (the words are `leagueRefusalLine`'s). */
interface Refusal {
  partnerLabel: string;
  partnerKind: 'game' | 'practice';
  partnerStartsAt: string | null;
  partnerEndsAt: string | null;
  /** 'facility' = the same diamond · 'venue' = the same park with a diamond unset on one side. */
  matchedOn: 'facility' | 'venue';
}

/**
 * HOUSE LEAGUE'S LIVE CHECK (Club Tier Stage 6a, specimen 3, Asks 4–5) — the game window, the practice window
 * (single and series) ask it as soon as the date, the time and a diamond are set, so BOTH lines are under the field
 * before Create:
 *   - `refusal` — house league's OWN rule, unchanged in what it refuses (a second league booking on a picked
 *     diamond, `checkLeagueBookings` → blocking). Said in red, Create greyed; the server still refuses a save that
 *     slips past (409), as it always has. A series refuses on its first collision, and the line names the date.
 *   - `crossProgram` — another program's booking (a rep team, a tournament) on the same diamond: amber, never blocking.
 *   - `clubTime` — whose time the date is (Scheduling simplicity pass, Session A, `lib/club-time.ts`; replaced Stage 10a's
 *     `permit`): the hours the club has, a date off, or the club's time not given to house league (`refused` with the club's
 *     switch off). With `booker` (the division) and `readsPermits` (the line's door to the permit) beside the results.
 * Typed-name matches stay what they were (a warning after the save) — the field says a typed place isn't checked.
 * Read-only; the same gate and roles as the writers.
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  // Read-only, but asked only by the schedule's own windows: the same permission as the writers it serves.
  const err = houseLeagueRefusal(ctx, 'run');
  if (err || !ctx) return err!; // a signed-out ctx is always refused

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const kind: 'game' | 'practice' = body.kind === 'practice' ? 'practice' : 'game';
  // One booking, or a practice series — expanded by the SAME generator the practice save uses, so the line names
  // exactly the dates it will write.
  const series = body.series && typeof body.series === 'object' ? body.series as Record<string, unknown> : null;
  const occurrences: { date: string; startTime: string; endTime: string }[] = series
    ? (typeof series.startDate === 'string' && typeof series.endDate === 'string' && typeof series.startTime === 'string' && typeof series.endTime === 'string'
        ? generateOccurrences(series.startDate, series.endDate, Number(series.dayOfWeek), series.startTime, series.endTime)
            .map(o => ({ date: o.date, startTime: series.startTime as string, endTime: series.endTime as string }))
        : [])
    : (Array.isArray(body.occurrences) ? body.occurrences : []).map((o: { date?: unknown; startTime?: unknown; endTime?: unknown }) => ({
        date: typeof o.date === 'string' ? o.date : '',
        startTime: typeof o.startTime === 'string' ? o.startTime : '',
        endTime: typeof o.endTime === 'string' ? o.endTime : '',
      }));
  occurrences.splice(MAX_OCCURRENCES);
  // ⚖ Where it may go, asked with the REAL answer (Scheduling end to end Stage 6, ruling 10, S6·4): a league admin reads the
  // save's refusal before the press. A failed read says nothing here; the save still asks. A typed place is never
  // asked here (the window checks a library venue only); its refusal is the save's.
  const placeAnywhere = houseLeagueAccess(ctx, ctx.org, season).placeAnywhere;
  const blank = {
    results: occurrences.map(o => ({ date: o.date, refusal: null as Refusal | null, crossProgram: [] as ClashFinding[], clubTime: null as ClubTime | null })),
    placing: null as Placing | null,
    booker: '',
    readsPermits: false,
    canAsk: false,
  };
  if (!occurrences.length || !body.orgVenueId) return NextResponse.json(blank);

  const excludeGameIds = isUuid(body.excludeGameId) ? [body.excludeGameId] : [];
  // A practice being edited (Stage 11b Part 4): its own dates are never another booking.
  const excludePracticeIds = Array.isArray(body.excludePracticeIds)
    ? (body.excludePracticeIds as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, MAX_OCCURRENCES) : [];

  // A game or practice being edited keeps its part while it stays on its field (the save's rule, `keptPart`): ask about
  // that ground. A series edit asks about its first date's part. The rows as they stand also say what the edit moves.
  const editedIds = kind === 'practice' ? excludePracticeIds : excludeGameIds;
  const standing = (editedIds.length
    ? (await supabaseAdmin.from(kind === 'practice' ? 'league_practices' : 'league_games')
      .select('id, status, scheduled_at, ends_at, org_venue_id, org_venue_facility_id, location, section_mask')
      .in('id', editedIds).eq('season_id', seasonId).order('scheduled_at')).data ?? []
    : []) as Standing[];
  const editing = standing[0] ?? null;
  const selection = await resolveLeagueVenueSelection({
    orgId: ctx.org.id,
    orgVenueId: typeof body.orgVenueId === 'string' ? body.orgVenueId : null,
    orgVenueFacilityId: typeof body.orgVenueFacilityId === 'string' ? body.orgVenueFacilityId : null,
    ...(editing ? { stored: editing } : {}),
  });
  if (!selection.ok || !selection.value.orgVenueId) return NextResponse.json(blank);
  const { orgVenueId, orgVenueFacilityId } = selection.value;
  let { location } = selection.value;
  let part = maskProp(selection.value.sectionMask);

  // The window's own label for the booking it is about to make (the refusal never names it, but the engine wants one).
  let label = kind === 'practice' ? 'This practice' : 'This game';
  // The team is tied to THIS season before its name is read (the league scope rule, plan I01).
  if (kind === 'practice' && typeof body.teamId === 'string' && await teamsInSeason(seasonId, [body.teamId])) {
    const { data: t } = await supabaseAdmin.from('league_teams').select('name').eq('id', body.teamId).maybeSingle();
    if (t?.name) label = `${t.name} practice`;
  }

  const slots = occurrences.map(o => {
    const startsAt = zonedWallClockToUtc(o.date, o.startTime);
    const endsAt = startsAt && o.endTime ? resolveEndInstant(startsAt, o.date, o.endTime) : null;
    return { date: o.date, startsAt, endsAt };
  });

  // A game takes the side of the club time it lands on (the save's `placeGame`, owner 2026-11-27): ask about that side, so
  // the line never refuses side A when the save would put the game on a free side B.
  // The division is tied to THIS season first (the league scope rule, plan I01).
  let placing: Placing | null = null;
  /** The division the line is about, named ("The club hasn’t given U10 Diamond A at this time."). */
  let booker = '';
  // ⚖ Only what the save would ask (`league-booking-moved`): a booking being added, or one this edit moves. A game coming
  // back on is placed again. An edit whose rows couldn't be read says nothing; the save still asks.
  if (kind === 'game' && slots.length === 1 && slots[0].startsAt
    && gameIsAsked(editedIds.length > 0, editing && { ...standingAt(editing), status: editing.status },
      { startsAt: slots[0].startsAt, orgVenueId, orgVenueFacilityId })
    && await divisionInSeason(seasonId, body.divisionId)) {
    const placed = await placingDivision(body.divisionId as string).then(d => { booker = d.divisionName; return d; }).then(d => placeGame({
      orgId: ctx.org.id, seasonId, divisionId: body.divisionId as string, divisionName: d.divisionName, scheduledAt: slots[0].startsAt,
      endsAt: slots[0].endsAt, orgVenueId, orgVenueFacilityId, sectionMask: selection.value.sectionMask, gameId: excludeGameIds[0], placeAnywhere,
      sport: season.sport,
    })).catch(e => { console.error('[venue-check] the placing could not be read (the line says nothing):', e); return null; });
    if (placed && 'refusal' in placed) placing = { words: placed.refusal, code: placed.code };
    else if (placed) { part = maskProp(placed.sectionMask); location = onPart(selection.value, placed.sectionMask).location; }
  }
  if (kind === 'practice' && !placeAnywhere) {
    const team = typeof body.teamId === 'string' && await teamsInSeason(seasonId, [body.teamId])
      ? (await supabaseAdmin.from('league_teams').select('division_id').eq('id', body.teamId).maybeSingle()).data : null;
    const divisionId = (typeof body.divisionId === 'string' && await divisionInSeason(seasonId, body.divisionId) ? body.divisionId : null)
      ?? (team?.division_id as string | null | undefined) ?? null;
    // Every team has a division: none here means the team couldn't be read, so the line says nothing (the save still asks).
    const placed = !divisionId ? null : await placingDivision(divisionId).then(d => { booker = d.divisionName; return d; }).then(d => placePractices({
      orgId: ctx.org.id, seasonId, ...d, sport: season.sport,
      occurrences: practiceDatesAsked(slots, excludePracticeIds, standing.map(r => ({ ...standingAt(r), id: r.id })),
        { orgVenueId, orgVenueFacilityId, location }),
      orgVenueId, orgVenueFacilityId, location, placeAnywhere,
    })).catch(e => { console.error('[venue-check] the placing could not be read (the line says nothing):', e); return null; });
    if (placed) placing = { words: placed.refusal, code: placed.code };
  }

  // 1. House league's own rule — per occurrence, so a series' refusal is on the date it falls on.
  const own = await checkLeagueBookings({
    orgId: ctx.org.id,
    excludeGameIds,
    excludePracticeIds,
    proposed: slots.map((s, i) => ({
      id: `proposed-${i}`, kind, startsAt: s.startsAt, endsAt: s.endsAt,
      orgVenueId, orgVenueFacilityId, ...part, location, label: `${label} #${i}`,
    })),
  });
  const refusalByIndex = new Map<number, Refusal>();
  const ownLabels = new Map(slots.map((_, i) => [`${label} #${i}`, i]));
  for (const r of own.blocking) {
    const i = ownLabels.get(r.proposedLabel);
    if (i === undefined || refusalByIndex.has(i) || r.matchedOn === 'text') continue;
    // Two of this request's own dates against each other (a series overlapping itself) is not another booking.
    if (ownLabels.has(r.partnerLabel)) continue;
    refusalByIndex.set(i, {
      partnerLabel: r.partnerLabel, partnerKind: r.partnerKind,
      partnerStartsAt: r.partnerStartsAt, partnerEndsAt: r.partnerEndsAt, matchedOn: r.matchedOn,
    });
  }

  // 2. Across programs — warns only. League bookings are the league's own rule, never repeated here (owner 'league').
  const proposed = slots.map((s, i) => bookingOfLeagueRow({
    id: `proposed-${i}`, scheduledAt: s.startsAt, endsAt: s.endsAt, status: 'scheduled', orgVenueId, orgVenueFacilityId, ...part,
  }, kind, season.name));
  const placed = proposed.filter((p): p is ClubBooking => !!p);
  // 3. Whose time it is (Scheduling simplicity pass, Session A; replaces Stage 10a's permit line): the hours the club has, or
  // the club's time it didn't give house league — told, or `refused` with the club's switch off (the placing answer above
  // carries that refusal for the save). Never the word "permit" except, with its door, for a reader who can open Permits.
  if (!booker && typeof body.divisionId === 'string' && await divisionInSeason(seasonId, body.divisionId)) {
    booker = (await placingDivision(body.divisionId).catch(() => null))?.divisionName ?? '';
  }
  const [found, times] = await Promise.all([
    checkClubClashes(ctx.org.id, placed),
    readClubTimeQuietly(ctx.org.id, { kind: 'league', seasonId }, placed, { exempt: placeAnywhere }),
  ]);

  const readsPermits = canReadVenueLibrary(ctx, ctx.org);
  // The club's-time line speaks only of what the save would ask (`league-booking-moved`, the placing's own rule above): a
  // booking that stands is never re-checked, so it never reads a red "can only use" the save wouldn't hold (/review 2026-12-07).
  const askedStarts = new Set((kind === 'game'
    ? slots.filter(s => s.startsAt && gameIsAsked(editedIds.length > 0, editing && { ...standingAt(editing), status: editing.status },
      { startsAt: s.startsAt, orgVenueId, orgVenueFacilityId }))
    : practiceDatesAsked(slots, excludePracticeIds, standing.map(r => ({ ...standingAt(r), id: r.id })), { orgVenueId, orgVenueFacilityId, location })
  ).map(s => s.startsAt));
  return NextResponse.json({
    results: slots.map((slot, i) => {
      const crossProgram = (proposed[i] && found.get(proposed[i]!.key)) || [];
      return {
        date: slot.date,
        refusal: refusalByIndex.get(i) ?? null,
        crossProgram,
        // Cut to what the line says (no permit id unless the seat may open Permits).
        clubTime: askedStarts.has(slot.startsAt)
          ? clubTimeForReply(proposed[i] && times.get(proposed[i]!.key), { readsPermits, clashOwnerNames: crossProgram.map(f => f.other.ownerName) })
          : null,
      };
    }),
    placing,
    // Mid-sentence ("The club hasn’t given house league Diamond A …"); the refusal capitalises it where it opens one.
    booker: booker || CLUB_TIME_WORDS.houseLeague,
    readsPermits,
    // The told line's "Ask the club for this time" (the one ask a league admin has, `askForTime`).
    canAsk: houseLeagueAccess(ctx, ctx.org, season).askForTime,
  });
}, { route: '/api/admin/house-league/seasons/[seasonId]/venue-check' });

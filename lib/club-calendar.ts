/**
 * club-calendar.ts (server-only — touches supabaseAdmin) — THE CLUB CALENDAR's read (Club Tier Stage 6b, Asks 6–7;
 * D5: an internal, READ-ONLY club calendar in the first release; D3: the club never writes a team's schedule).
 *
 * One read of one club's week (or month) across its three programs:
 *   · every club team's events — games, practices, team events — and its tryout days, as the coaches wrote them;
 *   · house league's games and practices;
 *   · the club's tournaments, ONE booking per tournament per day with its game count. A club team's own games in that
 *     tournament (the coach's mirrored copies) sit inside it, never twice (S6-06) — unless the reader cannot see the
 *     tournament, when the team's copy is the only place the game shows.
 * Then 6a's ONE clash rule (`findClashPairs`, the same pair rule the writers run) over every booking on the club's
 * venues in the window, padded a day each side — so each booking knows both sides of its clash.
 *
 * WHO SEES WHAT (Ask 6): each reader sees only the programs they can open (`canOpenModule`, the one gate every route
 * asks; a staff member's tournament assignments narrow tournaments further). The clash rule still reads the whole
 * club, because a clash is real whoever can open the other side: a league admin's game on Kinsmen B is marked when a
 * rep practice holds it, and the other side is named the way 6a names it to a coach — name, kind, time, where — with
 * its head coach only for a reader who can open rep teams, and no door into a program the reader can't open.
 *
 * Not on it, said out loud: an OUTSIDE tournament's dates container (no time, no venue — not a booking).
 *
 * ⚖ NOTHING HIDDEN (Club Tier Stage 6c, Ask 9 — ruled 2026-10-10, standard §11 C9): a CANCELLED booking and a POSTPONED
 * league game are read and SHOWN, marked by `state` — a called-off game and a never-booked slot used to look the same
 * (6b filtered them out at the query, a build-time choice nobody ruled). They are NEVER a clash and never counted: 6a's
 * booking constructors drop both (they vacate their slot), so neither reaches the clash pool below. A tournament's
 * cancelled GAME is still left out of its day's booking (the day is the booking; its count is of games being played).
 */
import { canOpenClubSchedules } from './club-schedule-gate';
import { holdsFieldsByGrant } from './club-switches';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { canOpenModule, type MemberAccessInput } from './member-access';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { addCalendarDays, orgDayKey, zonedWallClockToUtc } from './timezone';
import { loadHeadCoaches, type ClubBoardHeadCoach } from './club-team-board';
import { listActiveStaffForTeams } from './coach-membership';
import {
  clubEventBooking, findClashPairs, leagueBooking, repEventBooking, tournamentGameBooking, tournamentGameMinutes, tryoutSessionBooking,
  type ClubBooking,
} from './venue-clash';
import { clashOtherName, facilityWords } from './venue-clash-words';
import { partWords, sectionsOf, withoutPartWords } from './field-parts';
import { VENUE_FACILITY_SEPARATOR } from './venue-label';
import { SCRIMMAGE_LABEL } from './coach-schedule-vocab';
import { DEFAULT_BOOKING_MINUTES } from './booking-length';
import { checkClubPermitsQuietly } from './permit-lookup';
import { readClubTimeMarks } from './club-time-server';
import { CLUB_TIME_WORDS } from './club-time-words';
import { canReadVenueLibrary } from './venue-library';
import { opensEvents } from './club-events-place';
import { readCalendarEvents } from './club-events-server';
import { eventClosedLine, heldLines, type FieldSlot } from './club-event-field-time';
import { campDayList, campDays } from './club-event-camp';
import { CAMP_WORDS } from './club-event-camp-words';
import { closureMeeting, closuresShowingIn, heldFacilitiesByDay } from './place-closures-server';
import {
  CALENDAR_WORDS as W, type CalendarBooking, type CalendarDoor, type CalendarOther, type CalendarProgram, type CalendarRead,
  type CalendarWhere,
} from './club-calendar-view';

const DAY = 86_400_000;
/** The longest range one read covers — a month's grid (six weeks) and no more. */
export const MAX_CALENDAR_DAYS = 42;

/** The reader as the Calendar asks it: role and capabilities, and `limited` where the capabilities are the STORED row (a scope
 *  read) — a limited member's Fields and permits grant is inert (`looksAfterFields`). */
export type CalendarMember = MemberAccessInput & { limited?: boolean };

export interface CalendarReader {
  org: EntitlementOrg & { id: string; slug: string };
  member: CalendarMember;
  userId: string;
  /** A staff member's tournament assignments (null = every tournament). */
  assignedTournamentIds: string[] | null;
  /**
   * The rep teams this reader may SEE (Team Structure Stage 2a, owner ruling 2026-12-04): a member limited to some levels
   * sees only those levels' teams, so only their events and tryouts are SHOWN (the clash pool still reads the whole club —
   * a clash is real whoever can open the other side — and says nothing of an out-of-scope team's name or head coach).
   * `teamIdsInScope(ctx)`: null = every team. ⚠ Left off, it reads as null — a caller that can be handed a limited member
   * MUST pass it (the Calendar route and the Overview band do).
   */
  repTeamIds?: ReadonlySet<string> | null;
}

/**
 * The programs this reader can open — the only ones the page shows (Ask 6). The rail's Calendar door reads the same.
 * ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the member who holds Fields and permits BY GRANT reads every program the
 * plan carries, as owner and admin do ("every booking"), so the switch opens the Calendar even with no program key of their
 * own. Owner and admin already open each program by their role's defaults; nothing is taken from anyone.
 */
export function calendarPrograms(member: CalendarMember, org: EntitlementOrg): CalendarProgram[] {
  const own = calendarKeyPrograms(member, org);
  if (!holdsFieldsByGrant({ role: member.role, capabilities: member.capabilities, limited: member.limited })) return own;
  const out: CalendarProgram[] = [];
  if (own.includes('rep') || hasModuleEntitlement(org, 'module_rep_teams')) out.push('rep');
  if (own.includes('league') || hasModuleEntitlement(org, 'module_house_league')) out.push('league');
  if (own.includes('tournament') || hasModuleEntitlement(org, 'module_tournaments')) out.push('tournament');
  if (own.includes('event') || (!isTournamentOnlyWorkspace(org) && hasModuleEntitlement(org, 'module_events'))) out.push('event');
  return out;
}

/**
 * The programs the reader opens by their OWN keys. A booking's door (and a rep booking's head coach) is drawn only for one of
 * these — "no door into a program the reader can't open" (header): the Fields and permits holder sees every booking, and a
 * door only where a key of theirs opens the page behind it (/review 2026-12-21).
 */
export function calendarKeyPrograms(member: CalendarMember, org: EntitlementOrg): CalendarProgram[] {
  const out: CalendarProgram[] = [];
  if (canOpenModule(member, org, 'module_rep_teams')) out.push('rep');
  if (canOpenModule(member, org, 'module_house_league')) out.push('league');
  if (canOpenModule(member, org, 'module_tournaments')) out.push('tournament');
  // Board Ready Stage 5 Part 2 (ruling 7): club events, for someone who opens Events (held with it, lib/events-open.ts).
  if (opensEvents(member, org)) out.push('event');
  return out;
}

type RepRow = {
  id: string; team_id: string; event_type: string; name: string; opponent: string | null; home_away: string | null;
  is_scrimmage: boolean | null; starts_at: string; ends_at: string | null; status: string; location: string | null;
  location_address: string | null; field_number: string | null; org_venue_id: string | null; org_venue_facility_id: string | null;
  source_tournament_game_id: string | null; club_schedule_slot_id: string | null;
  /** The part of the field (mig 541): the rule reads it, so side A beside side B is no clash on the calendar either. */
  section_mask: number | null;
};
type TryoutRow = {
  id: string; team_id: string; starts_at: string; ends_at: string | null; status: string; label: string | null;
  location: string | null; location_address: string | null; field_number: string | null;
  org_venue_id: string | null; org_venue_facility_id: string | null;
};
type LeagueGameRow = {
  id: string; season_id: string; division_id: string; home_team_id: string; away_team_id: string; scheduled_at: string;
  ends_at: string | null; status: string; location: string | null; org_venue_id: string | null; org_venue_facility_id: string | null;
  section_mask: number | null;
};
type LeaguePracticeRow = Omit<LeagueGameRow, 'home_team_id' | 'away_team_id' | 'division_id'> & { team_id: string; division_id: string | null };
type GameRow = {
  id: string; tournament_id: string; division_id: string | null; game_date: string | null; game_time: string | null;
  status: string | null; duration_minutes: number | null; diamond_id: string | null; venue_facility_id: string | null;
};
type Named = { id: string; name: string };
type TournamentRow = { id: string; name: string; sport: string | null; settings: { game_duration_minutes?: unknown } | null };

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** A valid window, or the reason it isn't. */
export function calendarWindow(from: string | null, to: string | null): { from: string; to: string } | { error: string } {
  if (!from || !to || !isDay(from) || !isDay(to)) return { error: 'Pick the days to show.' };
  const days = Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY) + 1;
  if (days < 1 || days > MAX_CALENDAR_DAYS) return { error: 'The calendar reads up to six weeks at a time.' };
  return { from, to };
}

/** House league keeps one line, "Venue — Facility": read back into its two halves (as it was played, renames included).
 *  Since mig 552 the line carries a part ("Venue — Field 1, side A"); the facility half leaves it off, because the row's
 *  part is worded from its own mask (`partProp`) — said once, and true even where a send carried the part without
 *  rewriting the line (Stage 2 close). */
function splitLeagueLine(line: string | null, hasFacility: boolean): { venue: string | null; facility: string | null } {
  const text = line ?? '';
  const at = hasFacility ? text.lastIndexOf(VENUE_FACILITY_SEPARATOR) : -1;
  return at > 0
    ? { venue: text.slice(0, at), facility: withoutPartWords(text.slice(at + VENUE_FACILITY_SEPARATOR.length)) }
    : { venue: text || null, facility: null };
}

function repWhat(r: RepRow): string {
  if (r.event_type === 'practice') return 'Practice';
  if (r.event_type === 'team_event') return r.name;
  const vs = r.opponent ? `${r.home_away === 'away' ? '@' : 'vs'} ${r.opponent}` : (r.name || 'Game');
  return r.is_scrimmage ? `${SCRIMMAGE_LABEL} · ${vs}` : vs;
}

const repKind = (t: string): CalendarBooking['kind'] =>
  t === 'practice' ? 'practice' : t === 'team_event' ? 'team_event' : 'game';

/**
 * `calendarKeyOf` (server-side, never sent): each underlying booking's key → the Calendar booking it is drawn as (a tournament
 * game's is its day's, or a club team's mirrored copy) — so a caller that knows bookings by the pool's keys (the permit's
 * dates off, 13c Session B) finds them on the Calendar the way the permit line below does.
 */
export async function readClubCalendar(
  reader: CalendarReader, from: string, to: string,
  /** `marks`: also read "Not 15U AAA’s time" — the Calendar page's own read only; the Overview band and the date-off counts never show it. */
  opts: { marks?: boolean } = {},
): Promise<CalendarRead & { calendarKeyOf: ReadonlyMap<string, string> }> {
  const programs = calendarPrograms(reader.member, reader.org);
  /** Opened by the reader's own keys: the only programs whose bookings carry a door (see `calendarKeyPrograms`). */
  const keyPrograms = calendarKeyPrograms(reader.member, reader.org);
  const orgId = reader.org.id;
  const slug = reader.org.slug;
  const empty = { from, to, programs, bookings: [], venues: [], calendarKeyOf: new Map<string, string>() };
  if (!programs.length) return empty;

  const startIso = zonedWallClockToUtc(from, '00:00')!;
  const endIso = zonedWallClockToUtc(addCalendarDays(to, 1), '00:00')!;
  // The clash pool is padded a day each side: a booking late the evening before still overlaps one at midnight.
  const padFrom = new Date(Date.parse(startIso) - DAY).toISOString();
  const padTo = new Date(Date.parse(endIso) + DAY).toISOString();
  const dayFrom = addCalendarDays(from, -1);
  const dayTo = addCalendarDays(to, 1);
  const inRange = (day: string) => day >= from && day <= to;

  // ── The reads (every one scoped by the club's org_id) ──
  const [repRows, tryoutRows, gameRows, practiceRows, tournaments, libVenues, libFacilities, clubEvents] = await Promise.all([
    fetchAll<RepRow>((a, b) => supabaseAdmin.from('rep_team_events')
      .select('id, team_id, event_type, name, opponent, home_away, is_scrimmage, starts_at, ends_at, status, location, location_address, field_number, org_venue_id, org_venue_facility_id, section_mask, source_tournament_game_id, club_schedule_slot_id')
      .eq('org_id', orgId).neq('event_type', 'external_tournament')
      .gte('starts_at', padFrom).lt('starts_at', padTo).order('id').range(a, b)),
    fetchAll<TryoutRow>((a, b) => supabaseAdmin.from('rep_tryout_sessions')
      .select('id, team_id, starts_at, ends_at, status, label, location, location_address, field_number, org_venue_id, org_venue_facility_id')
      .eq('org_id', orgId)
      .gte('starts_at', padFrom).lt('starts_at', padTo).order('id').range(a, b)),
    fetchAll<LeagueGameRow>((a, b) => supabaseAdmin.from('league_games')
      .select('id, season_id, division_id, home_team_id, away_team_id, scheduled_at, ends_at, status, location, org_venue_id, org_venue_facility_id, section_mask')
      .eq('org_id', orgId)
      .gte('scheduled_at', padFrom).lt('scheduled_at', padTo).order('id').range(a, b)),
    fetchAll<LeaguePracticeRow>((a, b) => supabaseAdmin.from('league_practices')
      .select('id, season_id, division_id, team_id, scheduled_at, ends_at, status, location, org_venue_id, org_venue_facility_id, section_mask')
      .eq('org_id', orgId)
      .gte('scheduled_at', padFrom).lt('scheduled_at', padTo).order('id').range(a, b)),
    fetchAll<TournamentRow>((a, b) => supabaseAdmin
      .from('tournaments').select('id, name, sport, settings').eq('org_id', orgId).order('id').range(a, b)),
    fetchAll<{ id: string; name: string; address: string | null }>((a, b) => supabaseAdmin
      .from('org_venues').select('id, name, address').eq('org_id', orgId).order('id').range(a, b)),
    fetchAll<Named & { sections?: number | null }>((a, b) => supabaseAdmin.from('org_venue_facilities').select('id, name, sections').eq('org_id', orgId).order('id').range(a, b)),
    // Club events (Board Ready Stage 5 Part 2): their field time is in the clash pool for every reader (ruling 10), the events
    // themselves are shown only to someone who opens Events.
    readCalendarEvents(orgId, dayFrom, dayTo),
  ]);

  const games = await fetchAllIn<GameRow>(tournaments.map(t => t.id), (c, a, b) => supabaseAdmin.from('games')
    .select('id, tournament_id, division_id, game_date, game_time, status, duration_minutes, diamond_id, venue_facility_id')
    .in('tournament_id', c).neq('status', 'cancelled').gte('game_date', dayFrom).lte('game_date', dayTo).order('id').range(a, b));

  const teamIds = [...new Set([...repRows, ...tryoutRows].map(r => r.team_id))];
  // By the reader's own key: a Fields and permits holder without Rep teams reads no coach names or addresses (J4-005).
  const canOpenRep = keyPrograms.includes('rep');
  // A club schedule's practice (Club Tier 11a): its slot's schedule, for "From {schedule}" and one booking per shared slot.
  const clubSlotIds = [...new Set(repRows.map(r => r.club_schedule_slot_id).filter((s): s is string => !!s))];
  const [teams, seasons, leagueDivisions, leagueTeams, copies, facilityCopies, divisions, heads, staff, clubSlots] = await Promise.all([
    fetchAllIn<{ id: string; name: string; color: string | null; sport: string | null }>(teamIds, (c, a, b) => supabaseAdmin
      .from('rep_teams').select('id, name, color, sport').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string; sport: string | null }>([...gameRows, ...practiceRows].map(r => r.season_id), (c, a, b) => supabaseAdmin
      .from('league_seasons').select('id, name, sport').in('id', c).order('id').range(a, b)),
    fetchAllIn<Named>([...gameRows.map(g => g.division_id), ...practiceRows.map(p => p.division_id).filter((d): d is string => !!d)], (c, a, b) => supabaseAdmin
      .from('league_divisions').select('id, name').in('id', c).order('id').range(a, b)),
    fetchAllIn<Named & { division_id: string | null }>([...gameRows.flatMap(g => [g.home_team_id, g.away_team_id]), ...practiceRows.map(p => p.team_id)], (c, a, b) => supabaseAdmin
      .from('league_teams').select('id, name, division_id').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string; address: string | null; source_org_venue_id: string | null }>(games.map(g => g.diamond_id).filter((d): d is string => !!d), (c, a, b) => supabaseAdmin
      .from('diamonds').select('id, name, address, source_org_venue_id').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string; source_org_facility_id: string | null }>(games.map(g => g.venue_facility_id).filter((d): d is string => !!d), (c, a, b) => supabaseAdmin
      .from('venue_facilities').select('id, name, source_org_facility_id').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string; settings: { game_duration_minutes?: unknown } | null }>(games.map(g => g.division_id).filter((d): d is string => !!d), (c, a, b) => supabaseAdmin
      .from('divisions').select('id, name, settings').in('id', c).order('id').range(a, b)),
    // Each team's head coach (the read window's contact) and who among the reader's teams they coach (the door):
    // read only for a reader who opens rep teams.
    canOpenRep ? loadHeadCoaches(orgId, teamIds) : Promise.resolve(new Map<string, ClubBoardHeadCoach>()),
    canOpenRep ? listActiveStaffForTeams(teamIds) : Promise.resolve([]),
    fetchAllIn<{ id: string; schedule_id: string; club_schedules: { id: string; name: string } | null }>(clubSlotIds, (c, a, b) => supabaseAdmin
      .from('club_schedule_slots').select('id, schedule_id, club_schedules ( id, name )').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
  ]);

  // The schedule's name opens the schedule for the people who build schedules (the club's owner, an admin or the Fields and permits
  // holder, on a plan carrying the scheduler — `resolveScheduler`'s own gate); for everyone else it is plain words (Club Tier 11a, C12).
  const canOpenSchedules = canOpenClubSchedules({
    planId: reader.org.planId, role: reader.member.role, capabilities: reader.member.capabilities, limited: reader.member.limited,
  });
  const clubScheduleOf = new Map(clubSlots.map(s => [s.id, { slotId: s.id, scheduleId: s.schedule_id, scheduleName: s.club_schedules?.name ?? '', canOpen: canOpenSchedules }]));
  const team = new Map(teams.map(t => [t.id, t]));
  const season = new Map(seasons.map(s => [s.id, s]));
  const leagueDivision = new Map(leagueDivisions.map(d => [d.id, d.name]));
  const leagueTeam = new Map(leagueTeams.map(t => [t.id, t.name]));
  const leagueTeamDivision = new Map(leagueTeams.map(t => [t.id, t.division_id]));
  const tournament = new Map(tournaments.map(t => [t.id, t]));
  const copy = new Map(copies.map(d => [d.id, d]));
  const facilityCopy = new Map(facilityCopies.map(f => [f.id, f]));
  const division = new Map(divisions.map(d => [d.id, d]));
  const venueName = new Map(libVenues.map(v => [v.id, v.name]));
  const venueAddress = new Map(libVenues.map(v => [v.id, v.address]));
  const facilityName = new Map(libFacilities.map(f => [f.id, f.name]));
  // A booking's part in words, from its mask and its field's split (Stage 2): "side A"; null for the whole field.
  const fieldSections = new Map(libFacilities.map(f => [f.id, sectionsOf(f.sections)]));
  /** No property for the whole field, so a booking that isn't on a part is the object it was. */
  const partProp = (facilityId: string | null | undefined, mask: number | null | undefined) => {
    const part = facilityId ? partWords(mask, fieldSections.get(facilityId) ?? 1) : null;
    return part ? { part } : {};
  };

  // Which of the club's tournaments this reader sees (a staff member's assignments narrow them), and so which games are
  // inside a tournament booking on the page.
  const seesTournaments = programs.includes('tournament');
  const assigned = reader.assignedTournamentIds ? new Set(reader.assignedTournamentIds) : null;
  const allowedTournament = (id: string) => seesTournaments && (!assigned || assigned.has(id));
  const clubGameIds = new Set(games.filter(g => allowedTournament(g.tournament_id)).map(g => g.id));
  /** A tournament game the reader can't see but whose club team's copy they can: its clashes are said on that copy (the
   *  one place the game shows for them), under the copy's key — so the pair is counted once, from either side. */
  const mirrorKeyOfGame = new Map<string, string>();
  if (canOpenRep) {
    for (const r of repRows) {
      const gid = r.source_tournament_game_id;
      if (gid && !clubGameIds.has(gid) && !mirrorKeyOfGame.has(gid)) mirrorKeyOfGame.set(gid, `rep_event:${r.id}`);
    }
  }

  /** A level-limited reader sees only their levels' teams (null = every team). */
  const repScope = reader.repTeamIds ?? null;
  const teamShown = (teamId: string) => !repScope || repScope.has(teamId);

  // ── The clash pool: every booking on one of the club's venues, in the padded window, whoever can read it ──
  const pool: ClubBooking[] = [];
  /** The underlying booking's calendar key (a tournament game's is its day's) and its sport (the facility's word). */
  const calendarKeyOf = new Map<string, string>();
  const sportOf = new Map<string, string | null>();
  const add = (b: ClubBooking | null, sport: string | null | undefined, calendarKey?: string) => {
    if (!b) return;
    pool.push(b);
    calendarKeyOf.set(b.key, calendarKey ?? b.key);
    sportOf.set(b.key, sport ?? null);
  };
  /** A house-league booking's season (the club's time is given to house league season by season). */
  const seasonOfKey = new Map<string, string>();
  const teamName = (id: string) => team.get(id)?.name ?? 'A team';
  const placeNames = (v: string | null, f: string | null) => ({ venue: v ? venueName.get(v) ?? null : null, facility: f ? facilityName.get(f) ?? null : null });
  const minutesOf = (g: GameRow, t: TournamentRow) =>
    tournamentGameMinutes(g, g.division_id ? division.get(g.division_id)?.settings?.game_duration_minutes : undefined, t.settings?.game_duration_minutes);
  for (const r of repRows) {
    if (r.source_tournament_game_id || !r.org_venue_id) continue; // a mirror is its game's booking (S6-06)
    add(repEventBooking(r, { team: teamName(r.team_id), ...placeNames(r.org_venue_id, r.org_venue_facility_id) }), team.get(r.team_id)?.sport);
  }
  for (const r of tryoutRows) {
    if (!r.org_venue_id) continue;
    add(tryoutSessionBooking(r, { team: teamName(r.team_id), ...placeNames(r.org_venue_id, r.org_venue_facility_id) }), team.get(r.team_id)?.sport);
  }
  for (const [rows, kind] of [[gameRows, 'game'], [practiceRows, 'practice']] as const) {
    for (const r of rows) {
      if (!r.org_venue_id) continue;
      const b = leagueBooking({ ...r, kind }, { season: season.get(r.season_id)?.name ?? 'House league', ...placeNames(r.org_venue_id, r.org_venue_facility_id) });
      if (b) seasonOfKey.set(b.key, r.season_id);
      add(b, season.get(r.season_id)?.sport);
    }
  }
  // A club event's field time: each slot it holds is its booking (ruling 10), drawn on the event's booking for that day, so a
  // clash on the field time is said on the event. An event with no field time is never in the pool.
  for (const { event: ev, held } of clubEvents) {
    for (const h of held) {
      // Named only to someone who opens Events (/legal 2026-11-28): the other side of a clash reaches every reader.
      add(clubEventBooking(h, { event: programs.includes('event') ? ev.name : '', ...placeNames(h.venueId, h.facilityId) }), null, `club_event:${ev.id}:${orgDayKey(h.startsAt)}`);
    }
  }
  for (const g of games) {
    const d = g.diamond_id ? copy.get(g.diamond_id) : undefined;
    const t = tournament.get(g.tournament_id);
    if (!d?.source_org_venue_id || !t || !g.game_date) continue; // a venue the tournament made itself is never the club's diamond
    const libFacility = g.venue_facility_id ? facilityCopy.get(g.venue_facility_id)?.source_org_facility_id ?? null : null;
    add(tournamentGameBooking(g, { venueId: d.source_org_venue_id, facilityId: libFacility, minutes: minutesOf(g, t) }, {
      tournament: t.name, ...placeNames(d.source_org_venue_id, libFacility),
    }), t.sport, mirrorKeyOfGame.get(g.id) ?? `tday:${t.id}:${g.game_date}`);
  }

  // ── Each calendar booking's other sides ──
  const headOf = (teamId: string | null | undefined): string | null => {
    if (!teamId) return null;
    const names = (heads.get(teamId)?.people ?? []).map(p => p.name ?? p.email).filter((x): x is string => !!x);
    return names.length ? `${names.join(', ')}, head coach` : null;
  };
  const teamOfKey = new Map<string, string>([...repRows.map(r => [`rep_event:${r.id}`, r.team_id] as const), ...tryoutRows.map(r => [`tryout_session:${r.id}`, r.team_id] as const)]);
  const others = new Map<string, Map<string, CalendarOther>>();
  const note = (self: ClubBooking, other: ClubBooking, kind: 'booked_by' | 'busy_then') => {
    const selfKey = calendarKeyOf.get(self.key)!;
    const otherKey = calendarKeyOf.get(other.key)!;
    if (selfKey === otherKey) return;
    const list = others.get(selfKey) ?? new Map<string, CalendarOther>();
    const was = list.get(otherKey);
    if (was && (was.clash === 'booked_by' || kind === 'busy_then')) return; // keep the stronger finding, once per other side
    // The other side's field with its part ("Field 1, side B"), joined as a booking's own line joins it (`facilityLine`).
    const field = facilityWords(sportOf.get(other.key), other.facilityName);
    // A level-limited reader is never told the name or head coach of a team outside their levels (Stage 2a): that side is
    // still a clash, said as "A team practice" (this file's own word for a team it can't name).
    const otherTeam = other.program === 'rep' ? teamOfKey.get(other.key) : undefined;
    const hidden = !!otherTeam && !teamShown(otherTeam);
    list.set(otherKey, {
      key: otherKey, program: other.program, kind: other.kind, label: clashOtherName(hidden ? { ...other, ownerName: 'A team' } : other),
      startMs: other.startMs, endMs: other.endMs,
      where: (field ? [field, partProp(other.facilityId, other.sectionMask).part].filter(Boolean).join(', ') : '') || other.venueName || '',
      contact: other.program === 'rep' && !hidden ? headOf(otherTeam) : null,
      clash: kind,
    });
    others.set(selfKey, list);
  };
  for (const { a, b, kind } of findClashPairs(pool)) { note(a, b, kind); note(b, a, kind); }
  const clashOf = (key: string): Pick<CalendarBooking, 'clash' | 'clashesWith'> => {
    const list = [...(others.get(key)?.values() ?? [])].sort((x, y) => (x.clash === y.clash ? x.startMs - y.startMs : x.clash === 'booked_by' ? -1 : 1));
    return { clash: list.some(o => o.clash === 'booked_by') ? 'booked_by' : list.length ? 'busy_then' : null, clashesWith: list };
  };

  // ── The bookings the reader sees ──
  /** A booking's called-off state (C9): shown and said, never a clash (the pool above never held it). */
  const stateOf = (status: string | null | undefined): CalendarBooking['state'] =>
    status === 'cancelled' ? 'cancelled' : status === 'postponed' ? 'postponed' : null;
  const coached = new Set(staff.filter(m => m.userId === reader.userId).map(m => m.teamId));
  const bookings: CalendarBooking[] = [];

  /** A stored start and end as the page draws them; no stored end is the one booking length (the rule's), said by its start. */
  const span = (startIso: string, endIso: string | null) => {
    const startMs = Date.parse(startIso);
    const endParsed = endIso ? Date.parse(endIso) : NaN;
    const hasEnd = endParsed > startMs;
    return { startMs, endMs: hasEnd ? endParsed : startMs + DEFAULT_BOOKING_MINUTES * 60_000, hasEnd, allDay: false };
  };
  /** A team's side of a rep booking: its name, colour, sport and head coach. */
  const teamSide = (teamId: string) => {
    const t = team.get(teamId);
    const name = t?.name ?? 'A team';
    return { teamId, ownerName: name, who: name, colour: t?.color ?? null, sport: t?.sport ?? null, headCoach: headOf(teamId) };
  };
  /** The door into a team's own page — the Coaches Portal for someone who coaches the team, else the admin's read. */
  const teamDoor = (teamId: string, page: 'schedule' | 'tryouts'): CalendarDoor | null => coached.has(teamId)
    ? { label: W.doorPortal, href: `/${slug}/coaches/teams/${teamId}/${page}` }
    : !canOpenRep ? null
    : { label: page === 'schedule' ? W.doorTeam(teamName(teamId)) : W.doorTryouts(teamName(teamId)), href: `/${slug}/admin/rep-teams/teams/${teamId}/${page}` };
  /** A rep booking's OWN words — a club venue's are its copy (a past booking keeps the name it was played under); a team's
   *  own place or typed words as the coach wrote them, never compared. */
  const repWhere = (r: Pick<TryoutRow, 'location' | 'location_address' | 'field_number' | 'org_venue_id'> & { org_venue_facility_id?: string | null; section_mask?: number | null }, club: boolean, sport: string | null): CalendarWhere => club && r.org_venue_id
    ? { venueId: r.org_venue_id, venueName: r.location, facility: r.field_number, ...partProp(r.org_venue_facility_id, r.section_mask), address: r.location_address ?? venueAddress.get(r.org_venue_id) ?? null, text: null }
    : { venueId: null, venueName: null, facility: null, address: r.location_address, text: [r.location, r.field_number ? facilityWords(sport, r.field_number) : null].filter(Boolean).join(' · ') || null };

  if (canOpenRep) {
    for (const r of repRows) {
      const day = orgDayKey(r.starts_at);
      if (!inRange(day)) continue;
      if (!teamShown(r.team_id)) continue; // another level's team (Stage 2a): in the clash pool above, never on this page
      // A club team's game inside a tournament the reader sees is in that tournament's booking, never twice (S6-06).
      if (r.source_tournament_game_id && clubGameIds.has(r.source_tournament_game_id)) continue;
      const side = teamSide(r.team_id);
      const key = `rep_event:${r.id}`;
      bookings.push({
        key, program: 'rep', kind: repKind(r.event_type), day, ...span(r.starts_at, r.ends_at), ...side, what: repWhat(r),
        where: repWhere(r, !r.source_tournament_game_id, side.sport), ...clashOf(key), door: teamDoor(r.team_id, 'schedule'),
        state: stateOf(r.status),
        clubSchedule: r.club_schedule_slot_id ? clubScheduleOf.get(r.club_schedule_slot_id) ?? null : null,
      });
    }
    for (const r of tryoutRows) {
      const day = orgDayKey(r.starts_at);
      if (!inRange(day)) continue;
      if (!teamShown(r.team_id)) continue;
      const side = teamSide(r.team_id);
      const key = `tryout_session:${r.id}`;
      bookings.push({
        key, program: 'rep', kind: 'tryout', day, ...span(r.starts_at, r.ends_at), ...side, what: r.label ? `Tryout · ${r.label}` : 'Tryout',
        where: repWhere(r, true, side.sport), ...clashOf(key), door: teamDoor(r.team_id, 'tryouts'),
        state: stateOf(r.status),
      });
    }
  }

  if (programs.includes('league')) {
    for (const [rows, kind] of [[gameRows, 'game'], [practiceRows, 'practice']] as const) {
      for (const r of rows) {
        const day = orgDayKey(r.scheduled_at);
        if (!inRange(day)) continue;
        const s = season.get(r.season_id);
        const seasonName = s?.name ?? 'House league';
        const div = r.division_id ? leagueDivision.get(r.division_id) ?? null : null;
        const g = r as LeagueGameRow;
        const p = r as LeaguePracticeRow;
        const who = kind === 'game'
          ? `${leagueTeam.get(g.home_team_id) ?? 'Home'} vs ${leagueTeam.get(g.away_team_id) ?? 'Away'}`
          : `${leagueTeam.get(p.team_id) ?? 'A team'} practice`;
        const line = splitLeagueLine(r.location, !!r.org_venue_facility_id);
        const key = `league_${kind}:${r.id}`;
        // The door lands ON this booking (owner 2026-12-19): the schedule page shows one division at a time and opens on the
        // first, so a link without them reads as "no games". A practice belongs to its team's division, as that page reads it.
        const divisionId = kind === 'practice' ? leagueTeamDivision.get(p.team_id) ?? r.division_id : r.division_id;
        const seasonDoor = `/${slug}/admin/house-league/seasons/${r.season_id}/schedule?${divisionId ? `division=${divisionId}&` : ''}day=${day}`;
        bookings.push({
          key, program: 'league', kind, day, ...span(r.scheduled_at, r.ends_at),
          teamId: null, ownerName: seasonName, colour: null, headCoach: null,
          who, what: [div, kind === 'practice' ? 'Practice' : null].filter(Boolean).join(' · ') || seasonName, sport: s?.sport ?? null,
          where: r.org_venue_id
            ? { venueId: r.org_venue_id, venueName: line.venue ?? venueName.get(r.org_venue_id) ?? null, facility: line.facility, ...partProp(r.org_venue_facility_id, r.section_mask), address: venueAddress.get(r.org_venue_id) ?? null, text: null }
            : { venueId: null, venueName: null, facility: null, address: null, text: r.location },
          ...clashOf(key),
          door: keyPrograms.includes('league') ? { label: W.doorSeason(seasonName), href: seasonDoor } : null,
          state: stateOf(r.status),
        });
      }
    }
  }

  // A CLUB EVENT (ruling 7): one booking per day it runs, no colour, its program said in words. A cancelled one stays, struck
  // through (ruling 11). Its window's Field time and ruling 12's closed line ride with it.
  if (programs.includes('event')) {
    // ONE read of the closures for every event shown (a courtesy: a failure leaves the line out, never the calendar).
    const live = clubEvents.filter(x => !x.event.cancelledAt && x.event.venueId);
    const closures = live.length
      ? await closuresShowingIn(orgId, live.reduce((m, x) => (x.event.startsOn < m ? x.event.startsOn : m), live[0].event.startsOn),
        live.reduce((m, x) => (x.event.endsOn > m ? x.event.endsOn : m), live[0].event.endsOn))
        .catch(e => { console.error('[club-calendar] the closures could not be read:', e); return []; })
      : [];
    const closedOf = clubEvents.map(({ event: ev, held }) => (ev.cancelledAt ? null : closureMeeting(closures, {
      venueId: ev.venueId, startsOn: ev.startsOn, endsOn: ev.endsOn,
      heldFacilities: heldFacilitiesByDay(held.map(h => ({ day: orgDayKey(h.startsAt), facilityId: h.facilityId }))),
      onlyDays: ev.camp ? campDayList(ev.camp.sessions) : null,
    })));
    clubEvents.forEach(({ event: ev, held }, i) => {
      const slots: FieldSlot[] = held.map(h => ({
        slotId: h.slotId, scheduleId: h.scheduleId, scheduleName: h.scheduleName, day: orgDayKey(h.startsAt),
        facilityId: h.facilityId, facilityName: (h.facilityId ? facilityName.get(h.facilityId) : null) ?? venueName.get(h.venueId) ?? '',
        sections: h.facilityId ? fieldSections.get(h.facilityId) ?? 1 : 1, mask: h.sectionMask,
        startMs: Date.parse(h.startsAt), endMs: Date.parse(h.endsAt), holder: { kind: 'event', eventId: ev.id, name: ev.name },
      }));
      const lines = heldLines(slots, ev.id);
      const c = closedOf[i];
      // Board Ready Stage 7 (C3): a camp or clinic is on its session days only, each at its session's time and titled
      // "Summer skills camp · Week 1"; every other event on every day of its range at its one time.
      const entries: { day: string; name: string; allDay: boolean; startTime: string | null; endTime: string | null }[] = [];
      if (ev.camp) {
        for (const d of campDays(ev.camp.sessions)) entries.push({ day: d.day, name: CAMP_WORDS.dayTitle(ev.name, d.session.name), allDay: false, startTime: d.session.startTime, endTime: d.session.endTime });
      } else {
        for (let day = ev.startsOn; day <= ev.endsOn; day = addCalendarDays(day, 1)) entries.push({ day, name: ev.name, allDay: ev.allDay, startTime: ev.startTime, endTime: ev.endTime });
      }
      const seen = new Map<string, number>();
      for (const en of entries) {
        const day = en.day;
        if (!inRange(day)) continue;
        // Two sessions on one day are two entries; the first keeps the day's key (the clash pool's, above).
        const n = seen.get(day) ?? 0;
        seen.set(day, n + 1);
        const key = n ? `club_event:${ev.id}:${day}:${n}` : `club_event:${ev.id}:${day}`;
        const onDay = lines.filter(l => l.day === day);
        const fields = [...new Set(onDay.map(l => l.field))];
        const startMs = Date.parse(zonedWallClockToUtc(day, en.allDay || !en.startTime ? '00:00' : en.startTime)!);
        const endMs = en.allDay || !en.startTime ? startMs + DAY : en.endTime ? Date.parse(zonedWallClockToUtc(day, en.endTime)!) : startMs + DEFAULT_BOOKING_MINUTES * 60_000;
        bookings.push({
          key, program: 'event', kind: 'club_event', day, startMs, endMs, hasEnd: en.allDay || !!en.endTime, allDay: en.allDay,
          teamId: null, ownerName: en.name, colour: null, headCoach: null, who: en.name, what: '', sport: null,
          where: ev.venueId
            ? { venueId: ev.venueId, venueName: ev.location, facility: fields.length === 1 ? fields[0] : null, address: ev.locationAddress ?? venueAddress.get(ev.venueId) ?? null, text: null }
            : { venueId: null, venueName: null, facility: null, address: ev.locationAddress, text: ev.location },
          ...clashOf(key),
          door: keyPrograms.includes('event') ? { label: W.doorEvent, href: `/${slug}/admin/events/${ev.id}` } : null,
          state: ev.cancelledAt ? 'cancelled' : null,
          clubEvent: {
            id: ev.id, shownTo: ev.shownTo, fieldTime: onDay.map(l => ({ label: l.label, schedule: l.schedule })),
            closed: c ? eventClosedLine(ev, c) : null,
          },
        });
      }
    });
  }

  // A tournament day: ONE booking — its span, its game count, its divisions, its venues (the tournament's own copies).
  const days = new Map<string, GameRow[]>();
  for (const g of games) {
    if (!g.game_date || !inRange(g.game_date) || !allowedTournament(g.tournament_id)) continue;
    const k = `tday:${g.tournament_id}:${g.game_date}`;
    const list = days.get(k);
    if (list) list.push(g); else days.set(k, [g]);
  }
  for (const [key, list] of days) {
    const t = tournament.get(list[0].tournament_id)!;
    const day = list[0].game_date!;
    const timed: { s: number; e: number }[] = [];
    const venueCopies = new Map<string, NonNullable<ReturnType<typeof copy.get>>>();
    /** The Venue filter's key: the club's venue its games stand on (the most-used one when they stand on several). */
    const libCounts = new Map<string, number>();
    for (const g of list) {
      const iso = zonedWallClockToUtc(g.game_date, g.game_time ? g.game_time.slice(0, 5) : null);
      if (iso) { const s = Date.parse(iso); timed.push({ s, e: s + minutesOf(g, t) * 60_000 }); }
      const d = g.diamond_id ? copy.get(g.diamond_id) : undefined;
      if (!d) continue;
      venueCopies.set(d.id, d);
      if (d.source_org_venue_id) libCounts.set(d.source_org_venue_id, (libCounts.get(d.source_org_venue_id) ?? 0) + 1);
    }
    const startMs = timed.length ? Math.min(...timed.map(x => x.s)) : Date.parse(zonedWallClockToUtc(day, '00:00')!);
    const endMs = timed.length ? Math.max(...timed.map(x => x.e)) : startMs + DAY;
    const divisionNames = [...new Set(list.map(g => (g.division_id ? division.get(g.division_id)?.name : null)).filter((n): n is string => !!n))];
    const libVenue = [...libCounts].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    const names = [...venueCopies.values()].map(v => v.name).join(', ');
    bookings.push({
      key, program: 'tournament', kind: 'tournament_day', day, startMs, endMs, hasEnd: timed.length > 0, allDay: timed.length === 0,
      teamId: null, ownerName: t.name, colour: null, headCoach: null,
      who: t.name, what: [divisionNames.join(', '), `${list.length} ${list.length === 1 ? 'game' : 'games'}`].filter(Boolean).join(' · '), sport: t.sport,
      where: libVenue
        ? { venueId: libVenue, venueName: names || venueName.get(libVenue) || null, facility: null, address: venueAddress.get(libVenue) ?? null, text: null }
        : { venueId: null, venueName: null, facility: null, address: [...venueCopies.values()][0]?.address ?? null, text: names || null },
      ...clashOf(key),
      door: keyPrograms.includes('tournament') ? { label: W.doorTournament(t.name), href: `/${slug}/admin/tournaments/dashboard`, tournamentId: t.id } : null,
      state: null,
    });
  }

  // ⚖ "Not 15U AAA’s time" (Scheduling simplicity pass, Session A, ruling 11; ask 9's second choice): a team's or house
  // league's booking on the club's time that the club did not give it, marked for someone who can open Permits (ask 3:
  // nobody else reads whose time a permit's hours are). A club schedule's own practice was given by definition; a
  // tournament's game and a club event are not a booker's. Its own read, its own failure: never the calendar's. Read
  // beside the permit line below, and only when the caller shows it.
  const markAsks = opts.marks && canReadVenueLibrary(reader.member, reader.org) ? pool.flatMap(p => {
    if (p.clubSlotOf || p.mirrorOf || !p.venueId) return [];
    const booker = p.owner.startsWith('team:') ? { kind: 'team' as const, teamId: p.owner.slice('team:'.length) }
      : seasonOfKey.has(p.key) ? { kind: 'league' as const, seasonId: seasonOfKey.get(p.key)! } : null;
    return booker ? [{ key: p.key, venueId: p.venueId, facilityId: p.facilityId, startMs: p.startMs, endMs: p.endMs, booker }] : [];
  }) : null;

  // Outside a permit the club holds there (Club Tier 10a, Ask 3): said once in the booking's read window, never on its row
  // and never counted with the clashes. Its own read, its own failure: a calendar never fails over a permit line.
  const [outside, marks] = await Promise.all([
    checkClubPermitsQuietly(orgId, pool),
    markAsks ? readClubTimeMarks(orgId, markAsks) : null,
  ]);
  const byCalendarKey = new Map<string, NonNullable<CalendarBooking['permit']>>();
  for (const [poolKey, o] of outside) {
    const k = calendarKeyOf.get(poolKey);
    if (k && !byCalendarKey.has(k)) byCalendarKey.set(k, o);
  }
  for (const b of bookings) b.permit = byCalendarKey.get(b.key) ?? null;

  if (marks) {
    const markOf = new Map<string, NonNullable<CalendarBooking['notGiven']>>();
    for (const p of pool) {
      const m = marks.get(p.key);
      const k = calendarKeyOf.get(p.key);
      if (!m || !k || markOf.has(k)) continue;
      markOf.set(k, {
        words: CLUB_TIME_WORDS.notTheirs(seasonOfKey.has(p.key) ? CLUB_TIME_WORDS.houseLeague : p.ownerName),
        permitHref: m.permitId ? `/${slug}/admin/permits?permit=${m.permitId}` : null,
      });
    }
    for (const b of bookings) b.notGiven = markOf.get(b.key) ?? null;
  }

  return {
    from, to, programs,
    bookings: oneBookingPerSharedSlot(bookings).sort((a, b) => a.startMs - b.startMs),
    venues: libVenues.map(v => ({ id: v.id, name: v.name })).sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { numeric: true })),
    calendarKeyOf,
  };
}

/**
 * A SHARED CLUB SLOT IS ONE BOOKING (Club Tier Stage 11a, part B — P11-04a): a schedule's "teams at once" writes one
 * practice per team on one slot, and the calendar reads them as ONE booking with its teams — "15U AA · 12U AA ·
 * Practice", the first team's colour and door, the Team filter finding it under either team. A called-off practice keeps
 * its own row (it is no longer that team's share of the slot), and so does a team's home game on the slot (Session B).
 */
export function oneBookingPerSharedSlot(bookings: CalendarBooking[]): CalendarBooking[] {
  const firstOf = new Map<string, CalendarBooking>();
  const out: CalendarBooking[] = [];
  for (const b of bookings) {
    // A home game on the slot (Scheduling simplicity pass Session B, ruling 10) stands on its own row: it is that team's
    // game, not a share of the practice.
    const slot = b.state || b.kind !== 'practice' ? null : b.clubSchedule?.slotId ?? null;
    const first = slot ? firstOf.get(slot) : undefined;
    if (!slot || !first) {
      if (slot) firstOf.set(slot, b);
      out.push(b);
      continue;
    }
    const sides = first.sharedWith ?? (first.teamId ? [{ teamId: first.teamId, name: first.ownerName }] : []);
    if (b.teamId && !sides.some(t => t.teamId === b.teamId)) sides.push({ teamId: b.teamId, name: b.ownerName });
    first.sharedWith = sides;
    first.who = sides.map(t => t.name).join(' · ');
    first.ownerName = first.who;
    first.headCoach = null;
  }
  return out;
}

/**
 * WHAT IS STILL TO COME, over the six weeks from `from` (the calendar's own cap), in time order: the bookings that are on
 * (state null) and have not ended — a practice that ended this morning is not "Next". ONE reader, two places: the Overview
 * band's This week (13b) and the Calendar's empty week, "Next: Mon, Nov 16 · Harbourtown Invitational" (13c Session B, B4).
 */
export async function readComingBookings(reader: CalendarReader, from: string): Promise<CalendarBooking[]> {
  const read = await readClubCalendar(reader, from, addCalendarDays(from, MAX_CALENDAR_DAYS - 1));
  const now = Date.now();
  return read.bookings.filter(b => b.state === null && b.day >= from && b.endMs > now).sort((a, b) => a.startMs - b.startMs);
}

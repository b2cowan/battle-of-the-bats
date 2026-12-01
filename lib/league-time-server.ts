import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { getDivisionsForSeason } from './db';
import { readClubPlaces } from './permit-lookup';
import { weekdayOf } from './permit-time';
import { addCalendarDays, utcToZonedInputs, zonedWallClockToUtc } from './timezone';
import { HOUSE_LEAGUE } from './club-schedule-holders';
import { maskProp } from './field-parts';
import {
  groupLeagueTime, seasonHoldsSlot, LEAGUE_TIME_REFUSALS as R,
  type LeagueOwnTime, type LeagueTime, type LeagueTimeChange, type LeagueTimeSchedule, type LeagueTimeSlot, type LeagueUseKind,
} from './league-time';
import type { SeasonGameSlot } from './league-season-calendar';
import type { LeagueSeason } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * HOUSE LEAGUE'S TIME, SERVER SIDE (Club Tier Stage 11b Part 3; plan HOUSE_LEAGUE_STAGE9_PLAN.md §0h 9d2·5 + 9d2·15).
 * The read behind the window (lib/league-time.ts groups it) and the league admin's one write: a set of changes, each a
 * house-league slot moving from the use the window saw to a division's game time or practice time, or back to Not given
 * yet — through the SQL step `league_slot_uses_apply` (mig 394), which applies every change or none, locks each slot in
 * id order and reads it again, and refuses `changed` unless each slot still holds what the window saw. TypeScript never
 * writes a use or a practice's slot link itself (the scheduler guard holds both to the SQL steps).
 *
 * ⚖ WHO: the routes ask `houseLeagueRefusal` — `read` for the window (owner, admin, league admin, the registrar), `run` on
 * the season for a Save (owner, admin, league admin on a live season). Never `isScheduleBuilder`: the league admin reaches
 * house league's time through house league, never through the club's scheduler gate.
 * ⚖ WHAT: live slots of FINAL schedules house league holds, still to come, inside the season's dates when it has them, and
 * not another season's (lib/league-time.ts, the header). A Save asks the season's dates here (they are club days, in the
 * club's zone) and everything else again in SQL under the lock; a slot that stopped being one refuses `changed`, whole,
 * and the window reads again.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

type SlotRow = {
  id: string; schedule_id: string; block_id: string | null; org_venue_id: string; facility_id: string | null;
  /** The slot's part (mig 541; 0 = the whole field). */
  section_mask: number;
  starts_at: string; ends_at: string;
};

/** The season's dates as a club-day test (a season with no dates takes every day). */
const inSeason = (season: Pick<LeagueSeason, 'seasonStartDate' | 'seasonEndDate'>, day: string) =>
  (!season.seasonStartDate || day >= season.seasonStartDate) && (!season.seasonEndDate || day <= season.seasonEndDate);

/**
 * THE ONE DEFINITION of "house league's time": live slots of final schedules the program holds, still to come. The rows
 * read and the head count both start here, so they can never count two different sets.
 * ⚖ WHOSE TIME (Scheduling end to end Stage 6, S6·2, owner 2026-11-30; /dba Finding #62): a schedule a season added as its
 * own (`club_schedules.league_season_id`) is that season's alone — another season never sees it. The club's time (no
 * season) keeps the every-season rule below. Every caller here knows its season. Readers with NO season (the club calendar,
 * the clash pool, the builder, Find the time) never come through here: they read every final schedule, own time included,
 * which is what keeps a school field from being booked twice.
 */
function liveHouseLeagueSlots(orgId: string, seasonId: string, select: string, head?: { count: 'exact'; head: true }) {
  return supabaseAdmin.from('club_schedule_slots')
    .select(`${select}, club_schedule_slot_programs!inner(program), club_schedules!inner(state, league_season_id)`, head)
    .eq('org_id', orgId).is('removed_at', null).gt('starts_at', new Date().toISOString())
    .eq('club_schedule_slot_programs.program', HOUSE_LEAGUE).eq('club_schedules.state', 'final')
    .or(seasonTimeFilter(seasonId), { referencedTable: 'club_schedules' });
}

/** S6·2 as a filter on the schedule: the club's time, or this season's own. Exported for its guard test. */
export function seasonTimeFilter(seasonId: string): string {
  return `league_season_id.is.null,league_season_id.eq.${seasonId}`;
}

/**
 * WHICH OF THESE SLOTS ARE THIS SEASON'S OWN TIME (S6·3): a practice on them moves and is removed like one placed by hand,
 * never "Only the club can move or remove this practice". A failed read throws: the caller keeps the club's lock.
 */
export async function ownTimeSlotIds(orgId: string, seasonId: string, slotIds: readonly string[]): Promise<Set<string>> {
  if (!slotIds.length) return new Set();
  const rows = await fetchAllIn<{ id: string }>(slotIds, (c, a, b) => supabaseAdmin
    .from('club_schedule_slots').select('id, club_schedules!inner(league_season_id)')
    .eq('org_id', orgId).in('id', c).eq('club_schedules.league_season_id', seasonId).order('id').range(a, b));
  return new Set(rows.map(r => r.id));
}

/** House league's live slots of final schedules, still to come, inside the season (ids alone when `ids` narrows it). */
export async function houseLeagueSlotRows(orgId: string, season: LeagueSeason, ids?: readonly string[]): Promise<SlotRow[]> {
  const columns = 'id, schedule_id, block_id, org_venue_id, facility_id, section_mask, starts_at, ends_at';
  const rows = ids
    ? await fetchAllIn<SlotRow>(ids, (c, a, b) => liveHouseLeagueSlots(orgId, season.id, columns).in('id', c).order('id').range(a, b))
    : await fetchAll<SlotRow>((a, b) => liveHouseLeagueSlots(orgId, season.id, columns).order('id').range(a, b));
  return rows.filter(r => inSeason(season, utcToZonedInputs(r.starts_at).date));
}

/**
 * HAS THE CLUB GIVEN THIS SEASON TIME? (Stage 13 fix-now 4, F-O3-7) — a HEAD COUNT of the set `houseLeagueSlotRows` reads:
 * house league's live slots of final schedules, still to come, inside the season's dates. It runs on every season read,
 * so it never pages the rows through; the dates are club days, bounded at the club's midnight. "Given" is true before the
 * league admin divides any of it into a division's games or practices (that is `league_slot_uses`, counted apart).
 * ⚖ NOT ANOTHER SEASON'S (Stage 13d-7 A, owner 2026-11-13): a slot ANOTHER season has divided is that season's, exactly as
 * House league's time draws it (`readLeagueTime`, "Another season's slot is that season's to divide"), so the season line,
 * the window, the time-given bell and Generate games read one set. Both counts start from the one definition above.
 * Known and ruled (decision 2, 2026-11-13): time NOBODY has divided yet belongs to house league as a whole, so it reads
 * "given" for every season whose dates hold it (a draft with no dates takes every day) until one season divides it.
 * A failed count throws: the caller shows no line rather than a guess.
 */
export async function houseLeagueSlotCount(orgId: string, season: Pick<LeagueSeason, 'id' | 'seasonStartDate' | 'seasonEndDate'>): Promise<number> {
  const from = season.seasonStartDate ? zonedWallClockToUtc(season.seasonStartDate, '00:00') : null;
  const until = season.seasonEndDate ? zonedWallClockToUtc(addCalendarDays(season.seasonEndDate, 1), '00:00') : null;
  const head = { count: 'exact', head: true } as const;
  let all = liveHouseLeagueSlots(orgId, season.id, 'id', head);
  let others = liveHouseLeagueSlots(orgId, season.id, 'id, league_slot_uses!inner(season_id)', head).neq('league_slot_uses.season_id', season.id);
  if (from) { all = all.gte('starts_at', from); others = others.gte('starts_at', from); }
  if (until) { all = all.lt('starts_at', until); others = others.lt('starts_at', until); }
  const [a, b] = await Promise.all([all, others]);
  if (a.error) throw a.error;
  if (b.error) throw b.error;
  return Math.max(0, (a.count ?? 0) - (b.count ?? 0));
}

/**
 * DOES THIS SEASON HAVE THE CLUB'S TIME? (Stage 13 fix-now 4; Stage 13d) — the one answer the season line, the ask and This
 * morning's card read: `given` = the club gave it time no other season has divided, or it has divided some itself;
 * `divided` = some is a division's games or practices. Two head counts and one more; a failed count throws.
 */
export async function seasonTimeFacts(orgId: string, season: Pick<LeagueSeason, 'id' | 'seasonStartDate' | 'seasonEndDate'>): Promise<{ given: boolean; divided: boolean }> {
  const [given, uses] = await Promise.all([
    houseLeagueSlotCount(orgId, season),
    supabaseAdmin.from('league_slot_uses').select('slot_id', { count: 'exact', head: true }).eq('org_id', orgId).eq('season_id', season.id),
  ]);
  if (uses.error) throw uses.error;
  const divided = (uses.count ?? 0) > 0;
  return { given: given > 0 || divided, divided };
}

/**
 * WHEN EACH SLOT CAME TO BE HOUSE LEAGUE'S (Stage 11b Part 5's "new since the last send"): the later of the slot's making and
 * its program row (a hand drag swaps holders and makes no slot). Read by the send's house-league half and by Stage 13d's
 * time-given fallback for a send from before `league_slot_ids` (mig 486), so the two never disagree.
 */
export async function houseLeagueHeldSince(orgId: string, slotIds: readonly string[]): Promise<Map<string, number>> {
  const [made, held] = await Promise.all([
    fetchAllIn<{ id: string; created_at: string }>(slotIds, (c, a, b) => supabaseAdmin
      .from('club_schedule_slots').select('id, created_at').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<{ slot_id: string; created_at: string }>(slotIds, (c, a, b) => supabaseAdmin
      .from('club_schedule_slot_programs').select('slot_id, created_at').eq('org_id', orgId).in('slot_id', c).order('slot_id').range(a, b)),
  ]);
  const since = new Map(made.map(x => [x.id, Date.parse(x.created_at)]));
  for (const p of held) since.set(p.slot_id, Math.max(since.get(p.slot_id) ?? 0, Date.parse(p.created_at)));
  return since;
}

/** Each slot's use, by slot. */
export async function usesOf(orgId: string, slotIds: readonly string[]) {
  const rows = await fetchAllIn<{ slot_id: string; season_id: string; division_id: string; kind: LeagueUseKind }>(slotIds, (c, a, b) => supabaseAdmin
    .from('league_slot_uses').select('slot_id, season_id, division_id, kind').eq('org_id', orgId).in('slot_id', c).order('slot_id').range(a, b));
  return new Map(rows.map(r => [r.slot_id, r]));
}

/**
 * THE SEASON'S GAME TIME, slot by slot, PAST ONES TOO (9d-2a step 4): what a game's "Time from {schedule}" is matched
 * against (`gameSlotOf`, an exact start and facility — a game has no slot link until 9d-2b). Unlike the window's read it
 * has no `now` filter: a game played last week still came from the club's schedule. Live slots of final schedules only.
 * `kind` 'practices' reads the division's practice time the same way (Stage 6, S6·4a: a hand practice on the club's ground is
 * CHECKED against it, never linked).
 */
export async function seasonGameSlots(orgId: string, seasonId: string, kind: LeagueUseKind = 'games'): Promise<SeasonGameSlot[]> {
  const uses = await fetchAll<{ slot_id: string; division_id: string }>((a, b) => supabaseAdmin
    .from('league_slot_uses').select('slot_id, division_id').eq('org_id', orgId).eq('season_id', seasonId).eq('kind', kind)
    .order('slot_id').range(a, b));
  if (!uses.length) return [];
  const division = new Map(uses.map(u => [u.slot_id, u.division_id]));
  const rows = await fetchAllIn<SlotRow & { club_schedules: { name: string } | { name: string }[] }>([...division.keys()], (c, a, b) => supabaseAdmin
    .from('club_schedule_slots').select('id, schedule_id, block_id, org_venue_id, facility_id, section_mask, starts_at, ends_at, club_schedules!inner(name, state)')
    .eq('org_id', orgId).in('id', c).is('removed_at', null).eq('club_schedules.state', 'final').order('id').range(a, b));
  return rows.map(r => {
    const schedule = Array.isArray(r.club_schedules) ? r.club_schedules[0] : r.club_schedules;
    return {
      slotId: r.id, divisionId: division.get(r.id)!, startsAt: r.starts_at, endsAt: r.ends_at, venueId: r.org_venue_id, facilityId: r.facility_id,
      ...maskProp(r.section_mask), scheduleId: r.schedule_id, scheduleName: schedule?.name ?? '',
    };
  });
}

/** THE WINDOW: everything the club gave house league that this season can divide, grouped. */
export async function readLeagueTime(orgId: string, season: LeagueSeason): Promise<LeagueTime> {
  const [rows, divisions, places] = await Promise.all([
    houseLeagueSlotRows(orgId, season),
    getDivisionsForSeason(season.id),
    readClubPlaces(orgId),
  ]);
  const uses = await usesOf(orgId, rows.map(r => r.id));
  // Another season's slot is that season's to divide (the one rule, `seasonHoldsSlot`; the rows are already in its dates).
  const holder = { id: season.id, startDate: season.seasonStartDate, endDate: season.seasonEndDate };
  const mine = rows.filter(r => seasonHoldsSlot(holder, utcToZonedInputs(r.starts_at).date, uses.get(r.id)?.season_id ?? null));
  const scheduleIds = [...new Set(mine.map(r => r.schedule_id))];
  const schedules = scheduleIds.length
    ? await fetchAllIn<{ id: string; name: string; starts_on: string; ends_on: string; league_season_id: string | null; version: number; settings: { slotMinutes?: unknown } | null }>(scheduleIds, (c, a, b) => supabaseAdmin
      .from('club_schedules').select('id, name, starts_on, ends_on, league_season_id, version, settings').eq('org_id', orgId).in('id', c).order('id').range(a, b))
    : [];
  // Stage 6 (S6·3): the season's own time opens its change form on its one row of hours.
  const ownIds = schedules.filter(x => x.league_season_id === season.id).map(x => x.id);
  const ownBlocks = ownIds.length
    ? await fetchAllIn<{ schedule_id: string; org_venue_id: string; weekdays: number[]; start_time: string; end_time: string; sort_order: number; org_time_block_facilities: { facility_id: string }[] | null }>(ownIds, (c, a, b) => supabaseAdmin
      .from('org_time_blocks').select('schedule_id, org_venue_id, weekdays, start_time, end_time, sort_order, org_time_block_facilities(facility_id)')
      .eq('org_id', orgId).in('schedule_id', c).order('schedule_id').order('sort_order').range(a, b))
    : [];
  const ownOf = (id: string): LeagueOwnTime | undefined => {
    const row = schedules.find(x => x.id === id);
    const b = ownBlocks.find(x => x.schedule_id === id);
    if (!row || row.league_season_id !== season.id || !b) return undefined;
    const minutes = Number(row.settings?.slotMinutes);
    return {
      venueId: b.org_venue_id, venueName: places.venueName.get(b.org_venue_id) ?? '',
      facilityIds: [...new Set((b.org_time_block_facilities ?? []).map(f => f.facility_id))],
      weekdays: [...(b.weekdays ?? [])].map(Number).sort((x, y) => x - y),
      startTime: String(b.start_time).slice(0, 5), endTime: String(b.end_time).slice(0, 5),
      slotMinutes: Number.isInteger(minutes) ? minutes : 60, startsOn: row.starts_on, endsOn: row.ends_on, version: row.version,
    };
  };
  const slots = mine.map((r): LeagueTimeSlot => {
    const start = utcToZonedInputs(r.starts_at), end = utcToZonedInputs(r.ends_at);
    const u = uses.get(r.id);
    return {
      id: r.id, scheduleId: r.schedule_id, blockId: r.block_id, venueId: r.org_venue_id, facilityId: r.facility_id,
      ...maskProp(r.section_mask),
      day: start.date, weekday: weekdayOf(start.date), start: start.time, end: end.time,
      use: u ? { divisionId: u.division_id, kind: u.kind } : null,
    };
  });
  const ordered: LeagueTimeSchedule[] = schedules
    .map(s => ({ id: s.id, name: s.name, startsOn: s.starts_on, endsOn: s.ends_on }))
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.name.localeCompare(b.name));
  const divisionList = divisions.map(d => ({ id: d.id, name: d.name }));
  const practices = await practicesStillToCome(orgId, season.id, mine.map(r => r.id));
  return {
    sources: groupLeagueTime({
      slots, schedules: ordered, divisions: divisionList,
      placeOf: (v, f) => (f ? places.facilityName.get(f) : null) ?? places.venueName.get(v) ?? '',
      venueOf: v => places.venueName.get(v) ?? '',
      sectionsOf: f => places.sectionsOf.get(f) ?? 1,
    }).map(src => {
      const own = ownOf(src.scheduleId);
      return own ? { ...src, own } : src;
    }),
    divisions: divisionList,
    practices,
  };
}

/** The practices still to come on these slots (not cancelled), with their teams' names: what giving the time back
 *  removes (the piece's question on Save, the club view's one-date Use). */
export async function practicesStillToCome(orgId: string, seasonId: string, slotIds: readonly string[]): Promise<LeagueTime['practices']> {
  if (!slotIds.length) return [];
  const now = new Date().toISOString();
  const rows = await fetchAllIn<{ id: string; club_schedule_slot_id: string; division_id: string; team_id: string }>(slotIds, (c, a, b) => supabaseAdmin
    .from('league_practices').select('id, club_schedule_slot_id, division_id, team_id')
    .eq('org_id', orgId).eq('season_id', seasonId).in('club_schedule_slot_id', c).gt('scheduled_at', now).neq('status', 'cancelled')
    .order('id').range(a, b));
  const teamIds = [...new Set(rows.map(r => r.team_id))];
  const teams = teamIds.length
    ? await fetchAllIn<{ id: string; name: string }>(teamIds, (c, a, b) => supabaseAdmin
      .from('league_teams').select('id, name').eq('season_id', seasonId).in('id', c).order('id').range(a, b))
    : [];
  const name = new Map(teams.map(t => [t.id, t.name]));
  return rows.map(r => ({ slotId: r.club_schedule_slot_id, divisionId: r.division_id, team: name.get(r.team_id) ?? '' }));
}

export type SaveResult =
  | { ok: true; slots: number; practicesRemoved: number }
  | { ok: false; status: number; code: string; error: string };

const refused = (status: number, code: string, error: string): SaveResult => ({ ok: false, status, code, error });

/**
 * THE SAVE: every change, or none. Each slot must be inside the season's dates (asked here: a club day needs the club's
 * zone) and everything else under the step's lock — house league's, live, final, still to come, not another season's,
 * and still holding `from`. One that isn't refuses `changed`, whole: never part of what the league admin saved.
 */
export async function saveLeagueTime(p: {
  orgId: string; season: LeagueSeason; actorId: string; changes: LeagueTimeChange[];
}): Promise<SaveResult> {
  const ids = p.changes.map(c => c.slotId);
  const rows = await houseLeagueSlotRows(p.orgId, p.season, ids);
  if (rows.length !== ids.length) return refused(409, 'changed', R.changed);
  const { data, error } = await supabaseAdmin.rpc('league_slot_uses_apply', {
    p_org: p.orgId, p_season: p.season.id, p_actor: p.actorId, p_changes: p.changes,
  });
  if (error) {
    if (/\buse_(slot|season|division)\b/.test(error.message ?? '')) return refused(409, 'changed', R.changed);
    // A deadlock with the club's own writers (rolled back whole), or a division deleted under the Save: the time
    // changed, so the window reads again (/review 2026-10-27).
    if (error.code === '40P01' || error.code === '23503') return refused(409, 'changed', R.changed);
    throw error;
  }
  const r = (data ?? {}) as { ok?: boolean; code?: string; slots?: number; practicesRemoved?: number };
  if (r.ok) return { ok: true, slots: r.slots ?? ids.length, practicesRemoved: r.practicesRemoved ?? 0 };
  if (r.code === 'bad_request') return refused(400, 'bad_request', R.badRequest);
  if (r.code === 'not_found') return refused(404, 'not_found', R.notFound);
  if (r.code === 'season_closed') return refused(423, 'season_closed', R.seasonClosed);
  return refused(409, 'changed', R.changed);
}

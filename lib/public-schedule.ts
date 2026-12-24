/** The preview Schedule's selection rules. All inputs come from the published-only public feed. */
import type { Division, Game, PublicTeam } from './types';
import type { PublicTournamentFacts } from './public-tournament-shape';
import { hasNoScoreYet, publicGameState } from './game-status';
import { fanPlaceholder, gameSideNames } from './public-game-row';
import { inferGamePoolSides } from './playoff-bracket';
import { hasPlayoffs, hasRoundRobin } from './tournament-phase';

export type ScheduleStage = 'pool' | 'playoff';
// Frame-only Schedule: Stage 4 moves the bracket and both doors together. The legacy Schedule keeps its own links.
/**
 * The one name for a link to the bracket (Public page layout standard A5, owner ruling 2026-11-04): Overview, Schedule
 * and Standings. Its line is `playoffDoorSub` when that has news ("Top 4 advance · starts Thu"), else `line`.
 */
export const SCHEDULE_BRACKET_DOOR = { path: 'playoffs', label: 'The playoff bracket', line: 'See who plays who' };

/**
 * One day's playoff games, with each division's pool kept together: games sort by time first, so two pools playing the
 * same slots would otherwise interleave and print "Pool A Playoffs" / "Pool B Playoffs" once per slot. A group sits where
 * its first game is, a game with no pool (a cross-pool final) stays where it is, and nothing else moves.
 */
export function groupPoolPlayoffs(list: Game[], poolTags: Map<string, string | null>): Game[] {
  const items: Game[][] = [];
  const groups = new Map<string, Game[]>();
  for (const g of list) {
    const pool = poolTags.get(g.id);
    if (!pool) { items.push([g]); continue; }
    const key = `${g.divisionId}|${pool}`;
    const group = groups.get(key);
    if (group) group.push(g);
    else { const created = [g]; groups.set(key, created); items.push(created); }
  }
  return items.flat();
}

export function visibleScheduleGames(games: Game[], divisions: Division[]): Game[] {
  const published = new Set(divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  return games.filter(g => published.has(g.divisionId));
}

export function scheduleLandingDay(dates: string[], today: string, pick: string | null, searching = false): string {
  if (searching || dates.length <= 1 || pick === 'all') return 'all';
  return (pick && dates.includes(pick) ? pick : dates.find(d => d >= today) ?? dates.at(-1)) ?? 'all';
}

export function scheduleInitialSelection({ games, divisions, teams, tournament, preference, followedTeamId, highlightId, today, now, timeZone }: {
  games: Game[]; divisions: Division[]; teams: PublicTeam[]; tournament: PublicTournamentFacts | null;
  preference: string | null; followedTeamId: string | null; highlightId: string | null; today: string; now: Date;
  /** The club's zone (`orgTimeZone(org)`); omitted = Toronto. */
  timeZone?: string;
}): { division: string; stage: ScheduleStage; day: string | null; highlight: string | null } {
  const visible = visibleScheduleGames(games, divisions);
  const target = visible.find(g => g.id === highlightId);
  const followed = teams.find(t => t.id === followedTeamId);
  const division = target?.divisionId ?? followed?.divisionId ?? divisions.find(d => d.name === preference)?.id ?? '';
  const playoffsToday = visible.some(g => (!division || g.divisionId === division) && g.isPlayoff &&
    (g.date === today || publicGameState(g, true, now, timeZone) === 'live'));
  const stage = target ? (target.isPlayoff ? 'playoff' : 'pool') : !hasRoundRobin(tournament) ? 'playoff' :
    hasPlayoffs(tournament) && playoffsToday ? 'playoff' : 'pool';
  return { division, stage, day: target ? target.date || 'all' : null, highlight: target?.id ?? null };
}

/** The pools a visitor can narrow to: only a chosen division with two or more pools offers any. */
export function divisionPools(divisions: Division[], division: string): { id: string; name: string }[] {
  const pools = divisions.find(d => d.id === division)?.pools ?? [];
  return pools.length < 2 ? [] : pools.map(p => ({ id: p.id, name: p.name }));
}

export function scheduleGames({ games, teams, divisions, division, stage, pool = '', query = '', myTeamId = null }: {
  games: Game[]; teams: PublicTeam[]; divisions: Division[]; division: string; stage: ScheduleStage;
  pool?: string; query?: string; myTeamId?: string | null;
}) {
  const visible = visibleScheduleGames(games, divisions);
  const teamMap = new Map(teams.map(t => [t.id, t]));
  // A pool narrows pool play only, and only inside one division whose pools are real; anything else ignores it.
  const poolId = stage === 'pool' && division && divisionPools(divisions, division).some(p => p.id === pool) ? pool : '';
  const inPool = (g: Game) => !poolId || teamMap.get(g.homeTeamId)?.poolId === poolId || teamMap.get(g.awayTeamId)?.poolId === poolId;
  const stageGames = visible.filter(g => (!division || g.divisionId === division) && Boolean(g.isPlayoff) === (stage === 'playoff') && inPool(g));
  const poolTags = new Map<string, string | null>();
  for (const d of divisions) {
    const pools = d.pools ?? [];
    if (pools.length < 2) continue;
    const poolNames = new Map(pools.map(p => [p.id, p.name]));
    const teamPools = new Map(teams.filter(t => t.divisionId === d.id && t.poolId).map(t => [t.id, poolNames.get(t.poolId!) ?? '']));
    const divisionGames = stageGames.filter(g => g.divisionId === d.id);
    for (const g of divisionGames) poolTags.set(g.id, inferGamePoolSides(g, divisionGames, pools, teamPools));
  }
  const sorted = [...stageGames].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') ||
    (a.time || '').localeCompare(b.time || '') || (poolTags.get(a.id) ?? '').localeCompare(poolTags.get(b.id) ?? '') || a.id.localeCompare(b.id));
  const q = query.trim().toLowerCase();
  const filtered = sorted.filter(g => {
    if (myTeamId && g.homeTeamId !== myTeamId && g.awayTeamId !== myTeamId) return false;
    if (!q) return true;
    const names = gameSideNames(g, id => teamMap.get(id)?.name ?? 'TBD', fanPlaceholder);
    if (names.home === 'TBD' && names.away === 'TBD') return false;
    return [names.home, names.away, teamMap.get(g.homeTeamId)?.coach, teamMap.get(g.awayTeamId)?.coach]
      .some(s => s?.toLowerCase().includes(q));
  });
  const dates = [...new Set(sorted.map(g => g.date).filter(Boolean))].sort();
  return { games: filtered, dates, poolTags };
}

/**
 * The games a visitor was looking at as LIVE that are now Final (or Unofficial) — the ones whose card the Schedule holds for a
 * moment so the Final settles in place (Club Website Stage 6, S5). `was` is the clock the previous answer was drawn with, `now`
 * the clock of this one. A game new to the page, or one that was already finished, is never listed: nothing settles on a first look.
 * A game that ended with no score at all (a forfeit entered without one) is never listed either: a held card would say
 * "Final" over "No score yet", so it just joins the list.
 */
export function justEndedGameIds(previous: Game[], next: Game[], requireFinalization: boolean, was: Date, now: Date, timeZone?: string): string[] {
  const before = new Map(previous.map(g => [g.id, g]));
  return next.filter(g => {
    const old = before.get(g.id);
    if (!old || hasNoScoreYet(g) || publicGameState(old, requireFinalization, was, timeZone) !== 'live') return false;
    const state = publicGameState(g, requireFinalization, now, timeZone);
    return state === 'final' || state === 'unofficial';
  }).map(g => g.id);
}

/** Authoritative replacement, including removals. Changed ids alone animate; inserts never flash as score edits. */
export function changedScheduleGameIds(previous: Game[], next: Game[]): string[] {
  const signature = (g: Game) => `${g.homeScore}:${g.awayScore}:${g.status}`;
  const before = new Map(previous.map(g => [g.id, signature(g)]));
  return next.filter(g => before.has(g.id) && before.get(g.id) !== signature(g)).map(g => g.id);
}

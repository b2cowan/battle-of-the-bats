import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { heldGamesOf, isShownHeld, type HeldGameOf } from './league-game-changes-server';
import { readLeagueTime } from './league-time-server';
import { divisionGameMinutes } from './league-time';
import { divisionScheduleCounts, type DivisionPublishing, type DivisionScheduleSummary } from './league-team-facts';
import type { LeagueSeason } from './types';

/**
 * A SEASON'S SCHEDULES, SUMMED ON THE SERVER (Scheduling, end to end, Stage 2: ruling 9 of 2026-11-27, S2·5 and S2·8).
 *
 * The season Overview's Schedules table needs a few figures a division; the Schedule tab's own read carries the whole
 * season (every game and practice, the permit check, the game slots, the scores). So the season read the Overview
 * already makes sends this instead: each division's games on the schedule and usual practices a week (by the same rules
 * as By team, `divisionScheduleCounts`), its game time a week (as House league's time sums it), and its publishing line.
 */

/**
 * Each published division's line (9d-2b, e1): when, how many families its Publish emailed and how it went (the season's
 * `schedule_published` notice), and how many GAMES have a change waiting (one moved twice is one; one moved and moved back
 * is none — `heldGamesOf`'s net). A division absent from the map is a draft.
 * ⚠ A failed read THROWS: a published division read as a draft would offer Publish again (the SQL refuses it, but the
 * screen would say the wrong thing).
 */
export async function schedulePublishing(seasonId: string, held: readonly HeldGameOf[]): Promise<Record<string, DivisionPublishing>> {
  const [divs, notices] = await Promise.all([
    supabaseAdmin.from('league_divisions').select('id, schedule_published_at').eq('season_id', seasonId).not('schedule_published_at', 'is', null),
    supabaseAdmin.from('league_season_notices').select('division_id, family_count, reached_count, failed_count, created_at')
      .eq('season_id', seasonId).eq('kind', 'schedule_published').order('created_at', { ascending: false }),
  ]);
  for (const r of [divs, notices]) if (r.error) throw r.error;
  const out: Record<string, DivisionPublishing> = {};
  for (const d of divs.data ?? []) {
    const n = (notices.data ?? []).find(x => x.division_id === d.id);
    out[d.id as string] = {
      publishedAt: d.schedule_published_at as string,
      // A silent backfill (9d2b·A) and a Publish that reached nobody have no notice: no count to say.
      families: n ? n.family_count as number : null, reached: (n?.reached_count as number) ?? 0, failed: (n?.failed_count as number) ?? 0,
      held: held.filter(h => h.divisionId === d.id && isShownHeld(h)).length,
    };
  }
  return out;
}

export async function seasonScheduleSummary(
  orgId: string, season: LeagueSeason, divisionIds: readonly string[], teams: readonly { id: string; divisionId: string }[],
  /** Read house league's time: only where the club's schedule exists and the season is not finished. Its read takes the
   *  time still ahead, so a finished season would read every division as having none; it says nothing instead. */
  readTime: boolean,
): Promise<Record<string, DivisionScheduleSummary>> {
  const [games, practices, held, time] = await Promise.all([
    fetchAll<{ division_id: string; status: string }>((a, b) => supabaseAdmin
      .from('league_games').select('division_id, status').eq('season_id', season.id).order('id').range(a, b)),
    fetchAll<{ team_id: string; status: string; scheduled_at: string | null }>((a, b) => supabaseAdmin
      .from('league_practices').select('team_id, status, scheduled_at').eq('season_id', season.id).order('id').range(a, b)),
    heldGamesOf(season.id),
    // House league's time is decoration here, as on the Schedule tab: a failed read leaves Game time unsaid.
    readTime ? readLeagueTime(orgId, season).catch(() => null) : Promise.resolve(null),
  ]);
  const publishing = await schedulePublishing(season.id, held);
  const counts = divisionScheduleCounts({
    games: games.map(g => ({ divisionId: g.division_id, status: g.status })),
    practices: practices.map(p => ({ teamId: p.team_id, status: p.status, scheduledAt: p.scheduled_at })),
    teams,
  });
  // Every division, a division with no teams yet included: it can already hold game time.
  return Object.fromEntries(divisionIds.map(id => [id, {
    games: counts.get(id)?.games ?? 0,
    practicesAWeek: counts.get(id)?.practicesAWeek ?? null,
    gameMinutes: time ? divisionGameMinutes(time.sources, id) : null,
    publishing: publishing[id] ?? null,
  } satisfies DivisionScheduleSummary]));
}

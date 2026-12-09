import 'server-only';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { fetchAllIn } from '@/lib/supabase-paging';
import { championGameFromRow, deriveTierChampions, type ChampionGameInput, type TierChampion } from '@/lib/champions';
import { isCrowned } from '@/lib/club-trophy-offer-rules';
import { publishedDivisionIds } from '@/lib/public-games';
import { isPublicPageEnabled } from '@/lib/public-pages';
import type { Division, Tournament } from '@/lib/types';

/**
 * A FINISHED TOURNAMENT NOBODY SEALED YET, ON THE CLUB'S PAST TOURNAMENTS LIST (Club Website Stage 8 follow-ups A, ruling
 * A1). Its Division, Champion, Teams and Games fill only when the public would see its champions crowned: standings shown
 * (the Champions page's first check), every division published and every playoff game final (`isCrowned`, the gate the
 * trophy offers share; the Champions page writes the same gate inline), and at least one champion. Otherwise the row
 * keeps its dashes. Never `champions_crowned_at`: that stamp is never cleared, so it is not the result.
 *
 * Two rounds of batch reads, paged: the divisions and PLAYOFF games of every finished tournament (all the gate and the
 * rule need), then, for the crowned ones only, their accepted teams (names and the count) and a count of their played
 * games. A failed read throws (the Tournaments page's own error), never a row that says a tournament had no champion
 * because a read failed.
 */

export interface FinishedResults {
  champions: TierChampion[];
  teams: number;
  games: number;
}

type Row = Record<string, unknown>;

function byTournament(rows: readonly Row[]): Map<string, Row[]> {
  const out = new Map<string, Row[]>();
  for (const r of rows) {
    const id = r.tournament_id as string;
    const list = out.get(id);
    if (list) list.push(r); else out.set(id, [r]);
  }
  return out;
}

/** Games with a result (completed, submitted, forfeit): the sealed record's own `total_games` rule. */
async function playedGameCount(tournamentId: string): Promise<number> {
  const { count, error } = await supabaseAdmin.from('games').select('id', { count: 'exact', head: true })
    .eq('tournament_id', tournamentId).in('status', ['completed', 'submitted', 'forfeit']);
  if (error) throw error;
  return count ?? 0;
}

export async function finishedTournamentResults(
  tournaments: readonly Pick<Tournament, 'id' | 'publicHiddenPages' | 'settings'>[],
): Promise<Map<string, FinishedResults>> {
  const out = new Map<string, FinishedResults>();
  // Standings hidden: the Champions page shows nothing, so neither does this row (and nothing is read for it).
  const ids = tournaments.filter(t => isPublicPageEnabled(t, 'standings')).map(t => t.id);
  if (ids.length === 0) return out;

  const [divisionRows, playoffRows] = await Promise.all([
    fetchAllIn<Row>(ids, (chunk, from, to) => supabaseAdmin.from('divisions')
      .select('id, tournament_id, name, display_order, schedule_visibility')
      .in('tournament_id', chunk).order('id').range(from, to)),
    fetchAllIn<Row>(ids, (chunk, from, to) => supabaseAdmin.from('games')
      .select('id, tournament_id, division_id, is_playoff, bracket_code, bracket_id, bracket_label, home_team_id, away_team_id, home_score, away_score, status')
      .in('tournament_id', chunk).eq('is_playoff', true).order('id').range(from, to)),
  ]);
  const divisionsOf = byTournament(divisionRows);
  const playoffsOf = byTournament(playoffRows);

  const crowned = new Map<string, { games: ChampionGameInput[]; divisions: Array<{ id: string; name: string }> }>();
  for (const id of ids) {
    const divisions = (divisionsOf.get(id) ?? [])
      .sort((a, b) => ((a.display_order as number) ?? 0) - ((b.display_order as number) ?? 0))
      .map(d => ({ id: d.id as string, name: d.name as string, scheduleVisibility: d.schedule_visibility as Division['scheduleVisibility'] }));
    const games = (playoffsOf.get(id) ?? []).map(championGameFromRow);
    if (isCrowned(games, divisions, publishedDivisionIds(divisions))) crowned.set(id, { games, divisions });
  }
  if (crowned.size === 0) return out;

  const crownedIds = [...crowned.keys()];
  const [teamRows, counts] = await Promise.all([
    fetchAllIn<Row>(crownedIds, (chunk, from, to) => supabaseAdmin.from('teams')
      .select('id, tournament_id, name')
      .in('tournament_id', chunk).eq('status', 'accepted').order('id').range(from, to)),
    Promise.all(crownedIds.map(playedGameCount)),
  ]);
  const teamsOf = byTournament(teamRows);
  crownedIds.forEach((id, i) => {
    const { games, divisions } = crowned.get(id)!;
    const teams = (teamsOf.get(id) ?? []).map(t => ({ id: t.id as string, name: t.name as string }));
    const champions = deriveTierChampions(games, teams, divisions);
    if (champions.length > 0) out.set(id, { champions, teams: teams.length, games: counts[i] });
  });
  return out;
}

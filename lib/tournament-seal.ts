import 'server-only';
import { createHash } from 'crypto';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { fetchAll } from '@/lib/supabase-paging';
import { bracketVerdicts, championGameFromRow, type BracketVerdict } from '@/lib/champions';
import { isPlayedStatus } from '@/lib/playoff-feeds';
import type { SealedChampion } from '@/lib/types';

/**
 * SEALING A TOURNAMENT — what is read, what the record keeps, who it records as champion (Club Website Stage 8
 * follow-ups A; rulings A1, A2). The seal route and the seal window's preview both read through here, so the window lists
 * exactly what the seal will write.
 *
 * - Champions come from `bracketVerdicts` (lib/champions.ts), the live Champions page's own rule, with `approvedOnly`:
 *   every division and tier, a grand final counts, a tie crowns nobody, an unapproved score decides nothing.
 * - A failed read throws: a seal is permanent, so a bad moment must never seal an empty or partial record.
 * - The snapshot keeps each game's bracket id and label (so tiers can be read from it) and NO coach name or email
 *   (the record never showed them; /legal 2026-12-08).
 */

type Row = Record<string, any>;

export interface SealPicture {
  tournament: Row;
  divisions: Row[];
  teams: Row[];
  games: Row[];
  verdicts: BracketVerdict[];
}

/** Everything a seal reads, or null when the tournament is not this org's. Throws on any failed read. */
export async function readSealPicture(orgId: string, tournamentId: string): Promise<SealPicture | null> {
  const t = await supabaseAdmin.from('tournaments').select('*').eq('id', tournamentId).eq('org_id', orgId).maybeSingle();
  if (t.error) throw t.error;
  if (!t.data) return null;
  // Paged: a select stops at 1,000 rows without an error, which would seal a partial record for good.
  const [d, teams, games] = await Promise.all([
    supabaseAdmin.from('divisions').select('*, pools(*)').eq('tournament_id', tournamentId)
      .order('display_order', { ascending: true }),
    fetchAll<Row>((from, to) => supabaseAdmin.from('teams')
      .select('id, tournament_id, division_id, name, status, payment_status, registered_at, pool_id')
      .eq('tournament_id', tournamentId).eq('status', 'accepted').order('id').range(from, to)),
    fetchAll<Row>((from, to) => supabaseAdmin.from('games').select('*').eq('tournament_id', tournamentId)
      .order('game_date', { ascending: true }).order('game_time', { ascending: true }).order('id').range(from, to)),
  ]);
  if (d.error) throw d.error;
  const divisions = d.data ?? [];
  const verdicts = bracketVerdicts(
    games.map(championGameFromRow),
    teams.map(x => ({ id: x.id, name: x.name })),
    divisions.map(x => ({ id: x.id, name: x.name })),
    { approvedOnly: true },
  );
  return { tournament: t.data, divisions, teams, games, verdicts };
}

/** The champions the record keeps, as the one rule gave them (the gaps are the window's, not the record's). */
export const sealedChampions = (verdicts: readonly BracketVerdict[]): SealedChampion[] =>
  verdicts.flatMap(v => (v.champion ? [v.champion] : []));

/** The permanent record's row (without who sealed it). */
export function sealRecord(p: SealPicture) {
  const { tournament, divisions, teams, games } = p;
  const snapshot = {
    tournament: {
      id: tournament.id,
      organizationId: tournament.org_id,
      year: tournament.year,
      name: tournament.name,
      isActive: tournament.is_active,
      startDate: tournament.start_date ?? null,
      endDate: tournament.end_date ?? null,
    },
    divisions: divisions.map(ag => ({
      id: ag.id,
      tournamentId: ag.tournament_id,
      name: ag.name,
      minAge: ag.min_age,
      maxAge: ag.max_age,
      order: ag.display_order,
      isClosed: ag.is_closed,
      capacity: ag.capacity,
      poolCount: ag.pool_count,
      playoffConfig: ag.playoff_config ?? null,
      pools: (ag.pools ?? []).map((pl: Row) => ({ id: pl.id, divisionId: pl.division_id, name: pl.name, order: pl.display_order })),
    })),
    // No coach name or email: the record never showed them, and a permanent public record must not keep them.
    teams: teams.map(t => ({
      id: t.id,
      tournamentId: t.tournament_id,
      divisionId: t.division_id,
      name: t.name,
      status: t.status,
      paymentStatus: t.payment_status,
      registeredAt: t.registered_at,
      poolId: t.pool_id ?? null,
    })),
    games: games.map(g => ({
      id: g.id,
      tournamentId: g.tournament_id,
      divisionId: g.division_id,
      homeTeamId: g.home_team_id,
      awayTeamId: g.away_team_id,
      date: g.game_date,
      time: g.game_time,
      location: g.location,
      venueId: g.diamond_id ?? null,
      homeScore: g.home_score ?? null,
      awayScore: g.away_score ?? null,
      status: g.status,
      isPlayoff: g.is_playoff,
      bracketCode: g.bracket_code ?? null,
      bracketId: g.bracket_id ?? null,
      bracketLabel: g.bracket_label ?? null,
      homePlaceholder: g.home_placeholder ?? null,
      awayPlaceholder: g.away_placeholder ?? null,
    })),
  };
  return {
    tournament_name: tournament.name,
    season: String(tournament.year),
    division: divisions.length > 0 ? divisions.map(ag => ag.name).join(', ') : null,
    final_snapshot: snapshot,
    champions: sealedChampions(p.verdicts),
    // One answer to "who won": a record sealed from mig 618 on reads `champions`; these stay for the old ones only.
    winner_team_id: null,
    winner_team_name: null,
    runner_up_name: null,
    total_teams: teams.length,
    total_games: games.filter(g => isPlayedStatus(g.status)).length,
    integrity_hash: createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'),
  };
}

import 'server-only';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { fetchAllIn } from '@/lib/supabase-paging';
import { publishedDivisionIds } from '@/lib/public-games';
import { onClubSiteOnly, publicDivisionsNow, sealedView } from '@/lib/sealed-record-public';
import type { Division, SealedChampion } from '@/lib/types';

/**
 * lib/club-archives.ts — A CLUB'S SEALED TOURNAMENTS, AS THE PUBLIC SEES THEM (Club Tier Stage 4f). A list's columns and
 * nothing else: never the whole `final_snapshot` (every game and team), which only an archive's own page reads
 * (`getArchiveById`) — of it, only the list of divisions. Read by the club's Tournaments page (Past tournaments) and the
 * editor's count. Newest seal first.
 *
 * A record keeps every division; both public readers show only what the tournament's settings show now
 * (lib/sealed-record-public.ts). The rows come back ALREADY held back, so no caller can name a hidden division.
 */
export interface ClubArchiveRow {
  id: string;
  tournamentId: string | null; // null once the source tournament was deleted after the seal
  tournamentName: string;
  season: string;
  division: string | null;
  winnerTeamName: string | null;
  /** Every champion the seal recorded (mig 618); null = sealed before it, read `winnerTeamName`. */
  champions: SealedChampion[] | null;
  totalTeams: number | null;
  totalGames: number | null;
}

/** A record, and where its public divisions are read from: the live tournament, or what was saved when it was deleted. */
interface Source {
  tournamentId: string | null;
  atDelete: string[] | null;
}

/**
 * The public division ids of each record's tournament, in order (null = show the record whole, `sealedView`). A failed
 * read throws: a bad moment must never show a division the club holds back.
 */
async function publicDivisionIdsOf(sources: readonly Source[]): Promise<Array<ReadonlySet<string> | null>> {
  const ids = sources.flatMap(s => (s.tournamentId ? [s.tournamentId] : []));
  const [tournaments, divisions] = await Promise.all([
    fetchAllIn<{ id: string; public_hidden_pages: unknown }>(ids, (chunk, from, to) => supabaseAdmin.from('tournaments')
      .select('id, public_hidden_pages').in('id', chunk).order('id').range(from, to)),
    fetchAllIn<{ id: string; tournament_id: string; schedule_visibility: Division['scheduleVisibility'] }>(ids,
      (chunk, from, to) => supabaseAdmin.from('divisions')
        .select('id, tournament_id, schedule_visibility').in('tournament_id', chunk).order('id').range(from, to)),
  ]);
  const hidden = new Map(tournaments.map(t => [t.id, t.public_hidden_pages]));
  return sources.map(s => {
    if (!s.tournamentId) return s.atDelete ? new Set(s.atDelete) : null;
    // Deleted between the record's read and this one: nothing shows until the next read finds what was saved.
    if (!hidden.has(s.tournamentId)) return new Set<string>();
    const own = divisions.filter(d => d.tournament_id === s.tournamentId)
      .map(d => ({ id: d.id, scheduleVisibility: d.schedule_visibility }));
    return publicDivisionsNow(hidden.get(s.tournamentId), publishedDivisionIds(own));
  });
}

/** One record's public division ids, for its own page. Throws when it cannot be read. */
export async function archivePublicDivisionIds(archiveId: string): Promise<ReadonlySet<string> | null> {
  const { data, error } = await supabaseAdmin.from('tournament_archives')
    .select('tournament_id, public_division_ids_at_delete').eq('id', archiveId).single();
  if (error) throw error;
  const [ids] = await publicDivisionIdsOf([{ tournamentId: data.tournament_id, atDelete: data.public_division_ids_at_delete }]);
  return ids;
}

/** `strict`: a failed read throws (the Tournaments page, which must never say the club hosts nothing because a read
 *  failed); otherwise it reads as none. */
export async function listClubArchives(orgId: string, options: { strict?: boolean } = {}): Promise<ClubArchiveRow[]> {
  try {
    // A record the club took off its site is not on the list (Phase E, the one rule): its finished tournament, if it is
    // still listed, then comes back as an ordinary past row (clubTournamentParts no longer counts it as sealed, E1).
    const { data, error } = await onClubSiteOnly(supabaseAdmin
      .from('tournament_archives')
      .select('id, tournament_id, tournament_name, season, division, winner_team_name, champions, total_teams, total_games, public_division_ids_at_delete, sealed_divisions:final_snapshot->divisions')
      .eq('org_id', orgId))
      .order('sealed_at', { ascending: false });
    if (error) throw error;
    const rows = data ?? [];
    const publicIds = await publicDivisionIdsOf(rows.map(r => ({ tournamentId: r.tournament_id, atDelete: r.public_division_ids_at_delete })));
    return rows.map((r, i) => {
      const view = sealedView((r.sealed_divisions ?? []) as unknown as Array<{ id: string; name: string }>, publicIds[i]);
      const shown = new Set(view.divisions.map(d => d.id));
      const champions: SealedChampion[] | null = r.champions ?? null; // mig 618's CHECK keeps it an array or NULL
      return {
        id: r.id,
        tournamentId: r.tournament_id,
        tournamentName: r.tournament_name,
        season: r.season,
        division: view.whole ? r.division : view.divisions.map(d => d.name).join(', ') || null,
        // The old one-champion line names no division, and the totals count them all: only a record shown whole says them.
        winnerTeamName: view.whole ? r.winner_team_name : null,
        champions: champions && (view.whole ? champions : champions.filter(c => shown.has(c.divisionId))),
        totalTeams: view.whole ? r.total_teams : null,
        totalGames: view.whole ? r.total_games : null,
      };
    });
  } catch (error) {
    if (options.strict) throw error;
    console.error('[club-archives] list read failed', error);
    return [];
  }
}

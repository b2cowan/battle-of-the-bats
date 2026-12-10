import 'server-only';
/**
 * THE PRODUCT'S OWN RESULTS, OFFERED (Club Website Stage 8, Session 8B; T12, T14; findings 2–4). Worked out ON READ, stored only when
 * the club adds one (lib/club-trophies-desk.ts addOffer, with `fact_seen`), never in a count or a public read before that (MUST 12).
 *
 *   · Our own tournament's champion (finding 2, /legal MUST 16): only a registration linked to the HOST club's own rep team
 *     (lib/club-own-tournament-team.ts, the one answer), never a visiting team. The champion is DERIVED (finding 3, lib/champions.ts:
 *     the top tier's decided final; a tied final crowns no one), never the sealed archive's winner and never `champions_crowned_at`.
 *     Offered only once the public would see it: every playoff game terminal and no division held back (the champions page's gate).
 *   · A house league first place (finding 4): `rankStandings` on a COMPLETED season's division whose standings families see
 *     (`show_standings` on, the schedule published). A tie at first offers each tied team ("shared first"); the club decides.
 *   · Both only for a result that ended in the last OFFER_WINDOW_DAYS (owner 2026-12-07, "this season, no backlog": the day this
 *     ships is not a flood of every past year; older years go in by hand or by Import past years).
 *
 * ⚖ Our logic never writes or offers a name (MUST 2): an offer carries the team, the division and the year. The team's name is the
 *   team record's (a team, never a person).
 * ⚖ The changed notice (T14) re-reads the same facts for a saved row and says what they say NOW; it never moves the row.
 */
import { supabaseAdmin } from './supabase-admin';
import { ourLinksForClub } from './club-own-tournament-team';
import { computeStandings, getDivisionsForSeason, getLeagueSeasons, getTournamentsByOrg } from './db';
import { daysBetween } from './coach-schedule-view';
import { fetchAllIn } from './supabase-paging';
import { publishedDivisionIds } from './public-games';
import { isPublicPageEnabled } from './public-pages';
import {
  OFFER_WINDOW_DAYS, firstPlaces, isCrowned, leagueStandingOf, offeredChampions, tournamentStanding,
  type LeagueStanding, type Picture, type TournamentStanding,
} from './club-trophy-offer-rules';
import type { Division, Game, GameStatus, LeagueDivision, LeagueSeason } from './types';

export { finishFor } from './club-trophy-offer-rules';

export type TournamentOffer = {
  kind: 'our_tournament'; tournamentId: string; tournamentName: string; divisionId: string; divisionName: string;
  teamId: string; repTeamId: string; year: number; lastDay: string | null;
};
export type LeagueOffer = {
  kind: 'house_league'; seasonId: string; seasonName: string; leagueDivisionId: string; divisionName: string;
  leagueTeamId: string; teamName: string; shared: boolean; year: number; lastDay: string | null;
};
export type ProductOffer = TournamentOffer | LeagueOffer;

/** An offer's own key: the same result for the same team (the club_trophies unique and the skip's unique). */
export const offerKey = (o: ProductOffer): string =>
  (o.kind === 'our_tournament' ? `t:${o.divisionId}:${o.teamId}` : `h:${o.leagueDivisionId}:${o.leagueTeamId}`);

// ── A tournament's picture ─────────────────────────────────────────────────────────────────────────────────────

type TournamentRow = { id: string; name: string; year: number | null; end_date: string | null; start_date: string | null; status: string };

const gameOf = (r: Record<string, unknown>): Game => ({
  isPlayoff: r.is_playoff === true, divisionId: r.division_id, bracketCode: r.bracket_code ?? null, bracketId: r.bracket_id ?? null,
  bracketLabel: r.bracket_label ?? null, homeTeamId: r.home_team_id ?? null, awayTeamId: r.away_team_id ?? null,
  homeScore: r.home_score as number | null, awayScore: r.away_score as number | null, status: r.status as GameStatus,
}) as unknown as Game;

/** Everything the champion is derived from (the champions page's own read and gate). */
async function tournamentPicture(tournamentId: string): Promise<Picture> {
  const [g, d] = await Promise.all([
    supabaseAdmin.from('games')
      .select('is_playoff, division_id, bracket_code, bracket_id, bracket_label, home_team_id, away_team_id, home_score, away_score, status')
      .eq('tournament_id', tournamentId).eq('is_playoff', true),
    supabaseAdmin.from('divisions').select('id, name, schedule_visibility').eq('tournament_id', tournamentId),
  ]);
  if (g.error) throw g.error;
  if (d.error) throw d.error;
  const games = (g.data ?? []).map(gameOf);
  const divisions = (d.data ?? []).map(x => ({ id: x.id, name: x.name, scheduleVisibility: x.schedule_visibility } as Division));
  const published = publishedDivisionIds(divisions);
  return { games, divisions, published, crowned: isCrowned(games, divisions, published) };
}

// ── A house league division's standings ────────────────────────────────────────────────────────────────────────

const seasonYearOf = (s: Pick<LeagueSeason, 'seasonStartDate' | 'seasonEndDate'>): number | null =>
  Number((s.seasonStartDate ?? s.seasonEndDate ?? '').slice(0, 4)) || null;

/** Families see this division's standings (the public standings page's own gate). */
const standingsShown = (d: Pick<LeagueDivision, 'showStandings' | 'schedulePublishedAt'>) => d.showStandings !== false && !!d.schedulePublishedAt;

// ── The offers ─────────────────────────────────────────────────────────────────────────────────────────────────

/** A result ended in the offer window: its last day has passed, no more than OFFER_WINDOW_DAYS ago. One rule for the offers and
 *  the trophy case's line. */
const inOfferWindow = (day: string | null | undefined, today: string): boolean => !!day && day < today && daysBetween(day, today) <= OFFER_WINDOW_DAYS;

/**
 * Every product result the club could add today, before what it already added or skipped is taken out (the desk does that). Each
 * kind is read on its own: one failing never costs the club the other, or its list.
 */
export async function readProductOffers(orgId: string, today: string, opts: { league: boolean }): Promise<ProductOffer[]> {
  const recent = (day: string | null) => inOfferWindow(day, today);
  const [tournaments, league] = await Promise.all([
    tournamentOffers(orgId, recent).catch(e => { console.error('[club-trophy-offers] tournament offers failed:', e); return []; }),
    // House league results only for a seat that opens house league (the route's door; a club without it is offered none).
    (opts.league ? leagueOffers(orgId, recent) : Promise.resolve([])).catch(e => { console.error('[club-trophy-offers] house league offers failed:', e); return []; }),
  ]);
  return [...tournaments, ...league];
}

async function tournamentOffers(orgId: string, recent: (day: string | null) => boolean): Promise<TournamentOffer[]> {
  const links = await ourLinksForClub(orgId);
  if (links.length === 0) return [];
  const tids = [...new Set(links.map(l => l.tournamentId))];
  const rows = await fetchAllIn<TournamentRow>(tids, (chunk, from, to) =>
    supabaseAdmin.from('tournaments').select('id, name, year, end_date, start_date, status').eq('org_id', orgId).in('id', chunk)
      .order('id').range(from, to));
  // Each tournament's picture is read side by side (a club's year of tournaments is a handful; never one after another).
  const recentRows = rows.filter(t => t.status !== 'draft' && recent(t.end_date ?? t.start_date));
  const pictures = await Promise.all(recentRows.map(t => tournamentPicture(t.id)));
  const out: TournamentOffer[] = [];
  recentRows.forEach((t, i) => {
    const p = pictures[i];
    const lastDay = t.end_date ?? t.start_date;
    if (!p.crowned) return;
    for (const link of links.filter(l => l.tournamentId === t.id)) {
      for (const d of p.divisions) {
        if (tournamentStanding(p, d.id, link.registrationId) !== 'champions') continue;
        out.push({
          kind: 'our_tournament', tournamentId: t.id, tournamentName: t.name, divisionId: d.id, divisionName: d.name,
          teamId: link.registrationId, repTeamId: link.repTeamId, year: t.year ?? Number((lastDay ?? '').slice(0, 4)), lastDay,
        });
      }
    }
  });
  return out;
}

// ── The trophy case's line (Club Website Stage 8 follow-ups, ruling B1; Session 4) ──────────────────────────────────────

/** A finished tournament the club hosted, for the line "{Tournament} has finished. If one of your rep teams won, …". */
export type TournamentLine = { tournamentId: string; tournamentName: string };

/**
 * ⚖ The 2026-07-22 ruling keeps linking passive (no match prompts). Ruling B1 (2026-12-08) narrowed it by exactly this one line:
 *   it names no team and no person, matches nothing, and asks about no team. Do not widen it.
 *
 * One line for each tournament the club hosted that:
 *   · ended in the offer window (the offers' own 365 days: an older one could never be offered, so the line would promise nothing);
 *   · has champions the public sees: Standings shown, then the offers' own crowned gate (every division published, every playoff
 *     game final), and at least one champion the offers would offer (each division's top tier);
 *   · has a Teams page to open (running or completed: a draft has no champions, and the admin keeps no screen for the last
 *     status) and is in the member's tournaments (`inScope`);
 *   · was not dismissed (mig 627, for the whole club);
 *   · has none of those champions linked to one of the club's teams yet (that result is already in To approve, or was skipped or
 *     added). A linked team that did not win does not clear it: it says nothing about who won.
 * Each tournament's picture is read side by side. A failure throws; the desk drops the line rather than the tab.
 */
export async function readTournamentLines(orgId: string, today: string, inScope: (tournamentId: string) => boolean): Promise<TournamentLine[]> {
  const [tournaments, links, dismissed] = await Promise.all([
    getTournamentsByOrg(orgId, { strict: true }), ourLinksForClub(orgId), dismissedLines(orgId),
  ]);
  const open = tournaments.filter(t => (t.status === 'active' || t.status === 'completed') && inOfferWindow(t.endDate ?? t.startDate, today)
    && !dismissed.has(t.id) && inScope(t.id) && isPublicPageEnabled(t, 'standings'));
  const pictures = await Promise.all(open.map(t => tournamentPicture(t.id)));
  const linked = new Set(links.map(l => l.registrationId));
  return open.flatMap((t, i) => {
    const champions = offeredChampions(pictures[i]);
    return champions.length > 0 && !champions.some(id => linked.has(id)) ? [{ tournamentId: t.id, tournamentName: t.name }] : [];
  });
}

async function dismissedLines(orgId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from('club_trophy_line_dismissals').select('tournament_id').eq('org_id', orgId);
  if (error) throw error;
  return new Set((data ?? []).map(r => r.tournament_id as string));
}

async function leagueOffers(orgId: string, recent: (day: string | null) => boolean): Promise<LeagueOffer[]> {
  const seasons = (await getLeagueSeasons(orgId)).filter(s => s.status === 'completed' && recent(s.seasonEndDate) && seasonYearOf(s) !== null);
  // Every season's divisions, then every division's standings, read side by side (never one after another).
  const divisions = (await Promise.all(seasons.map(async s => (await getDivisionsForSeason(s.id)).filter(standingsShown).map(d => ({ s, d }))))).flat();
  const standings = await Promise.all(divisions.map(({ s, d }) => computeStandings(d.id, s.sport)));
  const out: LeagueOffer[] = [];
  divisions.forEach(({ s, d }, i) => {
    const first = firstPlaces(standings[i].rows);
    for (const r of first.rows) {
      out.push({
        kind: 'house_league', seasonId: s.id, seasonName: s.name, leagueDivisionId: d.id, divisionName: d.name,
        leagueTeamId: r.team.id, teamName: r.team.name, shared: first.shared, year: seasonYearOf(s)!, lastDay: s.seasonEndDate,
      });
    }
  });
  return out;
}

// ── The changed notice (T14) ───────────────────────────────────────────────────────────────────────────────────

/** A saved product row's fact, as the database holds it (mig 612's closed shape). */
export type FactSeen =
  | { team_id: string; division_id: string; year: number; standing: TournamentStanding }
  | { team_id: string; league_division_id: string; year: number; standing: LeagueStanding };

export type ChangedRead = { now: TournamentStanding | LeagueStanding; teamName: string };

/**
 * What each saved product row's source says NOW, for the rows where it no longer matches what was read when the club added it.
 * Keyed by trophy id. A source that is gone reads 'none'. Never fatal: a failed read shows no notice.
 */
export async function readChanged(rows: Array<{ id: string; source: string; fact: FactSeen; tournamentId: string | null }>): Promise<Map<string, ChangedRead>> {
  const out = new Map<string, ChangedRead>();
  const pictures = new Map<string, Promise<Picture>>();
  const standings = new Map<string, Promise<Array<{ team: { id: string; name: string }; place: number | null; tied: boolean }>>>();
  // Every source is asked at once, then read row by row (a failed read is caught where it is awaited, below).
  for (const r of rows) {
    if (r.source === 'our_tournament' && r.tournamentId && !pictures.has(r.tournamentId)) {
      pictures.set(r.tournamentId, tournamentPicture(r.tournamentId));
      pictures.get(r.tournamentId)!.catch(() => {});
    } else if (r.source === 'house_league' && 'league_division_id' in r.fact && !standings.has(r.fact.league_division_id)) {
      standings.set(r.fact.league_division_id, leagueRows(r.fact.league_division_id));
      standings.get(r.fact.league_division_id)!.catch(() => {});
    }
  }
  for (const r of rows) {
    try {
      if (r.source === 'our_tournament' && 'division_id' in r.fact) {
        let now: TournamentStanding = 'none';
        if (r.tournamentId) {
          if (!pictures.has(r.tournamentId)) pictures.set(r.tournamentId, tournamentPicture(r.tournamentId));
          const pic = await pictures.get(r.tournamentId)!;
          // A tournament the public can't see crowned right now (a division held back, a playoff game added) says nothing yet:
          // no notice until its picture is whole again (review 2026-12-07; a gone tournament still reads 'none').
          if (!pic.crowned) continue;
          now = tournamentStanding(pic, r.fact.division_id, r.fact.team_id);
        }
        if (now !== r.fact.standing) out.set(r.id, { now, teamName: await tournamentTeamName(r.fact.team_id) });
      } else if (r.source === 'house_league' && 'league_division_id' in r.fact) {
        const div = r.fact.league_division_id;
        if (!standings.has(div)) standings.set(div, leagueRows(div));
        const rs = await standings.get(div)!;
        const now = leagueStandingOf(rs, r.fact.team_id);
        if (now !== r.fact.standing) out.set(r.id, { now, teamName: rs.find(x => x.team.id === (r.fact as { team_id: string }).team_id)?.team.name ?? '' });
      }
    } catch (e) {
      console.error('[club-trophy-offers] a changed read failed (no notice shown):', e);
    }
  }
  return out;
}

/** The current standings of one league division (its season's sport). Empty when the division is gone. */
async function leagueRows(leagueDivisionId: string) {
  // ⚠ The join is NAMED: practice times (league_practice_time) are a second path from a division to a season, so an unnamed
  // `league_seasons(...)` is refused as ambiguous and the notice never showed (walk §D5, 2026-12-07).
  const { data, error } = await supabaseAdmin.from('league_divisions')
    .select('id, season_id, league_seasons!league_divisions_season_id_fkey!inner(sport)').eq('id', leagueDivisionId).maybeSingle();
  if (error) throw error;
  if (!data) return [];
  const season = (Array.isArray(data.league_seasons) ? data.league_seasons[0] : data.league_seasons) as { sport: string | null } | null;
  return (await computeStandings(leagueDivisionId, season?.sport ?? null)).rows;
}

async function tournamentTeamName(teamId: string): Promise<string> {
  const { data, error } = await supabaseAdmin.from('teams').select('name').eq('id', teamId).maybeSingle();
  if (error) throw error;
  return (data?.name as string | undefined) ?? '';
}

/** Read one source again for Update and Keep (the same reads as the notice). */
export async function standingNow(source: string, fact: FactSeen, tournamentId: string | null): Promise<TournamentStanding | LeagueStanding> {
  if (source === 'our_tournament' && 'division_id' in fact) {
    return tournamentId ? tournamentStanding(await tournamentPicture(tournamentId), fact.division_id, fact.team_id) : 'none';
  }
  if (source === 'house_league' && 'league_division_id' in fact) return leagueStandingOf(await leagueRows(fact.league_division_id), fact.team_id);
  return 'none';
}

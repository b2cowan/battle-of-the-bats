import 'server-only';
import { cache } from 'react';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { addCalendarDays, formatStoredDate, orgDayKey } from './timezone';
import { publicRepTeamIds } from './public-team-schedule';
import { readClubTryouts } from './club-tryouts';
import { tryoutDayParts } from './tryout-season';
import { readComingUpEvents, type ComingUpEvent } from './club-event-public-server';
import { getDivisionsForSeason, getLeagueSeasons } from './db';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { takesSignups } from './league-registration-state';
import { postPhotosShowing, type PostPhoto } from './club-photos-news';
import {
  NEWS_READY_DAYS, cleanNewsLink, findRosteredName, inReadyWindow, newsWinFails, spotsFact, winPostsItself,
  type NewsCut, type NewsGameFacts, type NewsLinkNetwork, type NewsRosterName,
} from './club-news-rules';
import {
  NEWS_LINK_TEXT, TRYOUTS_LINK, spotsFullHeadline, spotsLeftHeadline, spotsLine, spotsLink, tryoutsDaysLine, tryoutsHeadline,
  winHeadline, winPlaceLine,
} from './club-news-words';
import type { Organization } from './types';

/**
 * CLUB NEWS, THE READS (Club Website Stage 4, Session 4A; mig 585). ONE list, read here, that the home's News part, the News
 * page and a rep team's page all cut from (lib/club-news-rules.ts `homeNewsCut`, `newsPageCut`, `teamNewsCut`):
 *
 *  · the club's own posts that are up;
 *  · rep wins: derived at read time from a decided result on a public schedule (`newsWinFails`, the database's
 *    `news_win_fails` twin), never a scrimmage or a tournament copy, never one whose coach-typed opponent or place names a
 *    rostered player (skipped, never shown). A win is public only once posted (the club's Post this win) or, with "Post every
 *    win by itself" on, for a game on or after the day it was turned on; otherwise it waits in Ready to post for 14 days;
 *  · Tryouts open and Spots left, derived from the facts (`publicTryoutSeasonOf`'s reading through `readClubTryouts`; the
 *    sign-up page's own count), with the day the site first saw them LATCHED from this read (INSERT … ON CONFLICT DO NOTHING,
 *    no nightly job), so the date never moves.
 *
 * ⚠ Every sentence comes from lib/club-news-words.ts, composed now from the fact: nothing is stored as words.
 * ⚠ A post's photos are the ones showing NOW (`postPhotosShowing`: both halves of the one photo rule).
 * ⚠ The caller has already asked the public site's own rule (the site switch, the plan's public site, not cancelled): this
 *   read does not repeat it. It is the club's public News; nothing here is for staff eyes only except `ready`.
 */

export interface NewsSettings { tryoutsOn: boolean; spotsOn: boolean; winsAutoOn: boolean; winsAutoOnDay: string | null }
const DEFAULT_SETTINGS: NewsSettings = { tryoutsOn: true, spotsOn: true, winsAutoOn: false, winsAutoOnDay: null };

/** A club's three switches (a missing row is the defaults: tryouts and spots on, wins off). */
export async function readNewsSettings(orgId: string): Promise<NewsSettings> {
  const { data, error } = await supabaseAdmin.from('news_settings')
    .select('tryouts_on, spots_on, wins_auto_on, wins_auto_on_at').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_SETTINGS;
  return {
    tryoutsOn: data.tryouts_on as boolean, spotsOn: data.spots_on as boolean, winsAutoOn: data.wins_auto_on as boolean,
    winsAutoOnDay: data.wins_auto_on_at ? orgDayKey(data.wins_auto_on_at as string) : null,
  };
}

/**
 * Save the switches (N16: the route lets only owners and admins here). Turning "Post every win by itself" on stamps now, so
 * only games from today on post themselves; leaving it on keeps the first day; turning it off clears it.
 */
export async function saveNewsSettings(orgId: string, userId: string, next: Omit<NewsSettings, 'winsAutoOnDay'>): Promise<void> {
  const { data: had, error: readError } = await supabaseAdmin.from('news_settings')
    .select('wins_auto_on_at').eq('org_id', orgId).maybeSingle();
  if (readError) throw readError;
  const onAt = next.winsAutoOn ? ((had?.wins_auto_on_at as string | null) ?? new Date().toISOString()) : null;
  const { error } = await supabaseAdmin.from('news_settings').upsert({
    org_id: orgId, tryouts_on: next.tryoutsOn, spots_on: next.spotsOn, wins_auto_on: next.winsAutoOn, wins_auto_on_at: onAt,
    updated_by: userId, updated_at: new Date().toISOString(),
  }, { onConflict: 'org_id' });
  if (error) throw error;
}

// ── The roster names the name check reads (rep AND house league; /legal MUST) ───────────────────────────────────────

/** Every player the club has rostered: rep roster places (any season, any status) and house league sign-ups. Once per request. */
export const newsRosterNames = cache(async (orgId: string): Promise<NewsRosterName[]> => {
  const [rep, league] = await Promise.all([
    fetchAll<{ player_first_name: string; player_last_name: string | null; rep_teams: { name: string } | null }>((from, to) =>
      supabaseAdmin.from('rep_roster_players').select('player_first_name, player_last_name, rep_teams(name)')
        .eq('org_id', orgId).order('id').range(from, to)),
    fetchAll<{ player_first_name: string; player_last_name: string | null; league_seasons: { name: string } | null }>((from, to) =>
      supabaseAdmin.from('league_registrations').select('player_first_name, player_last_name, league_seasons(name)')
        .eq('org_id', orgId).order('id').range(from, to)),
  ]);
  const seen = new Set<string>();
  const out: NewsRosterName[] = [];
  for (const r of [
    ...rep.map(p => ({ first: p.player_first_name, last: p.player_last_name, team: p.rep_teams?.name ?? null })),
    ...league.map(p => ({ first: p.player_first_name, last: p.player_last_name, team: p.league_seasons?.name ?? null })),
  ]) {
    const key = `${r.first}|${r.last ?? ''}`.toLowerCase();
    if (!r.first || seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
});

// ── The one list ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A post as every public place shows it: the cut's facts and the words, composed now. */
export interface NewsPost extends NewsCut {
  id: string;
  headline: string;
  /** The second line: a win's place, the tryout days, the season and its close date. */
  line: string | null;
  /** A club post's details. */
  details: string | null;
  /** A win's one line of the club's own. */
  ownLine: string | null;
  /** The club's own Instagram or Facebook post (a plain link; nothing is fetched). */
  link: { url: string; text: string; network: NewsLinkNetwork } | null;
  /** An automatic post's door inside the club's site: the tryouts page, the sign-up page. */
  door: { href: string; text: string } | null;
  /** The photos showing NOW, in the post's order. */
  photos: PostPhoto[];
}

/** A rep win waiting in Ready to post (club side only; N6). */
export interface ReadyWin { eventId: string; teamId: string; day: string; headline: string; line: string | null }

export interface ClubNews { settings: NewsSettings; posts: NewsPost[]; comingUp: ComingUpEvent[]; ready: ReadyWin[] }

type PostRow = {
  id: string; kind: 'club' | 'win' | 'tryouts' | 'spots'; state: 'draft' | 'on_site' | 'taken_down';
  headline: string | null; details: string | null; own_line: string | null; link_url: string | null;
  source_event_id: string | null; source_program_year_id: string | null; source_division_id: string | null;
  first_seen_at: string; posted_at: string | null;
};
const POST_COLUMNS = 'id, kind, state, headline, details, own_line, link_url, source_event_id, source_program_year_id, source_division_id, first_seen_at, posted_at';

type GameRow = {
  id: string; team_id: string; event_type: string; starts_at: string; opponent: string | null; location: string | null;
  team_score: number | null; opponent_score: number | null; result: string | null; status: string | null;
  is_scrimmage: boolean | null; source_tournament_game_id: string | null;
};
const GAME_COLUMNS = 'id, team_id, event_type, starts_at, opponent, location, team_score, opponent_score, result, status, is_scrimmage, source_tournament_game_id';

const gameFacts = (g: GameRow): NewsGameFacts => ({
  eventType: g.event_type, result: g.result, status: g.status, isScrimmage: g.is_scrimmage,
  sourceTournamentGameId: g.source_tournament_game_id, teamScore: g.team_score, opponentScore: g.opponent_score,
});

/** Latch the day the site first saw each fact (no nightly job). A failed latch is logged; the post waits for the next read. */
async function latch(rows: Record<string, unknown>[], onConflict: string): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await supabaseAdmin.from('news_posts').upsert(rows, { onConflict, ignoreDuplicates: true });
  if (error) console.error('[club-news] a first-seen latch failed (the next read tries again):', error.message);
}

/**
 * The club's News now. `href` builds an address inside the club's site (its own host or /{slug}); `today` is the club's day.
 * Latches first-seen rows as it reads (an automatic post that posts itself, a tryout or a division filling seen for the first time).
 */
export async function readClubNews(
  org: Organization,
  today: string,
  href: (path: string) => string,
): Promise<ClubNews> {
  const settings = await readNewsSettings(org.id);
  // The earliest game day a win can still matter: Ready's 14 days, or the day "Post every win by itself" was turned on.
  const readyFrom = addCalendarDays(today, -(NEWS_READY_DAYS - 1));
  const fromDay = settings.winsAutoOn && settings.winsAutoOnDay && settings.winsAutoOnDay < readyFrom ? settings.winsAutoOnDay : readyFrom;

  // The facts, side by side.
  const [publicTeams, teams, recentWins, tryouts, spots, comingUp] = await Promise.all([
    publicRepTeamIds(org),
    fetchAll<{ id: string; name: string }>((from, to) => supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', org.id).order('id').range(from, to)),
    fetchAll<GameRow>((from, to) => supabaseAdmin.from('rep_team_events').select(GAME_COLUMNS)
      .eq('org_id', org.id).eq('result', 'win').in('event_type', ['league_game', 'tournament_game'])
      // A day's margin on the UTC instant; the club's day is decided below.
      .gte('starts_at', `${addCalendarDays(fromDay, -1)}T00:00:00Z`).order('id').range(from, to)),
    settings.tryoutsOn ? openTryouts(org.id, today) : Promise.resolve([]),
    settings.spotsOn ? openSpots(org.id) : Promise.resolve([]),
    readComingUpEvents(org, today),
  ]);
  const teamName = new Map(teams.map(t => [t.id, t.name]));

  // Wins: which posted ones are true now, which post themselves, which wait in Ready.
  const rowsBefore = await fetchAll<PostRow>((from, to) => supabaseAdmin.from('news_posts').select(POST_COLUMNS)
    .eq('org_id', org.id).order('id').range(from, to));
  const winRows = new Map(rowsBefore.filter(r => r.kind === 'win' && r.source_event_id).map(r => [r.source_event_id!, r]));
  const recentIds = new Set(recentWins.map(g => g.id));
  const postedGameIds = [...winRows.keys()].filter(id => !recentIds.has(id));
  const olderGames = postedGameIds.length
    ? await fetchAllIn<GameRow>(postedGameIds, (ids, from, to) => supabaseAdmin.from('rep_team_events').select(GAME_COLUMNS)
      .eq('org_id', org.id).in('id', ids).order('id').range(from, to))
    : [];
  const games = new Map([...recentWins, ...olderGames].map(g => [g.id, g]));
  const roster = games.size ? await newsRosterNames(org.id) : [];
  /** A win the site may say now: true, a typed opponent, and no rostered name in what the coach typed. */
  const sayable = (g: GameRow): boolean => !newsWinFails(gameFacts(g), publicTeams.has(g.team_id))
    && !!g.opponent?.trim() && !findRosteredName([g.opponent, g.location], roster);

  const ready: ReadyWin[] = [];
  const autoWins: Record<string, unknown>[] = [];
  for (const g of recentWins) {
    if (!sayable(g) || winRows.has(g.id)) continue;
    const day = orgDayKey(g.starts_at);
    if (day > today) continue;
    if (settings.winsAutoOn && winPostsItself(day, settings.winsAutoOnDay)) {
      autoWins.push({ org_id: org.id, kind: 'win', state: 'on_site', source_event_id: g.id, posted_at: new Date().toISOString() });
    } else if (inReadyWindow(day, today)) {
      ready.push({ eventId: g.id, teamId: g.team_id, day, ...winWords(g, teamName) });
    }
  }

  // The first-seen latches: only a fact the club has no row for yet (a row of any state, taken down included, is already
  // latched), so an ordinary public read writes nothing and the insert trigger does not run for every open fact each time.
  const seenSeasons = new Set(rowsBefore.flatMap(r => (r.kind === 'tryouts' && r.source_program_year_id ? [r.source_program_year_id] : [])));
  const seenDivisions = new Set(rowsBefore.flatMap(r => (r.kind === 'spots' && r.source_division_id ? [r.source_division_id] : [])));
  const newTryouts = tryouts.filter(t => !seenSeasons.has(t.seasonId));
  const newSpots = spots.filter(s => !seenDivisions.has(s.divisionId));
  await Promise.all([
    // One at a time: the database refuses a win that stopped being one between the read and the insert, and one refusal
    // must not take the others with it.
    ...autoWins.map(row => latch([row], 'source_event_id')),
    latch(newTryouts.map(t => ({ org_id: org.id, kind: 'tryouts', state: 'on_site', source_program_year_id: t.seasonId, posted_at: new Date().toISOString() })), 'source_program_year_id'),
    latch(newSpots.map(s => ({ org_id: org.id, kind: 'spots', state: 'on_site', source_division_id: s.divisionId, posted_at: new Date().toISOString() })), 'source_division_id'),
  ]);
  const rows = autoWins.length || newTryouts.length || newSpots.length
    ? await fetchAll<PostRow>((from, to) => supabaseAdmin.from('news_posts').select(POST_COLUMNS)
      .eq('org_id', org.id).eq('state', 'on_site').order('id').range(from, to))
    : rowsBefore.filter(r => r.state === 'on_site');

  // What is up now, composed.
  const tryoutBySeason = new Map(tryouts.map(t => [t.seasonId, t]));
  const spotsByDivision = new Map(spots.map(s => [s.divisionId, s]));
  const draft: Array<Omit<NewsPost, 'photos'>> = [];
  for (const r of rows) {
    if (r.kind === 'club' && r.headline) {
      const link = r.link_url ? cleanNewsLink(r.link_url) : null;
      draft.push({
        key: r.id, id: r.id, kind: 'club', day: orgDayKey(r.posted_at ?? r.first_seen_at), teamIds: [], headline: r.headline,
        line: null, details: r.details, ownLine: null, door: null,
        link: link?.ok ? { url: link.url, network: link.network, text: NEWS_LINK_TEXT[link.network] } : null,
      });
    } else if (r.kind === 'win' && r.source_event_id) {
      const g = games.get(r.source_event_id);
      if (!g || !sayable(g)) continue;
      draft.push({
        key: r.id, id: r.id, kind: 'win', day: orgDayKey(g.starts_at), teamIds: [g.team_id], ...winWords(g, teamName),
        details: null, ownLine: r.own_line, link: null, door: null,
      });
    } else if (r.kind === 'tryouts' && r.source_program_year_id) {
      const t = tryoutBySeason.get(r.source_program_year_id);
      if (!t) continue; // closed, the switch off, or the team gone: the post is not up
      draft.push({
        key: r.id, id: r.id, kind: 'tryouts', day: orgDayKey(r.first_seen_at), teamIds: t.teamId ? [t.teamId] : [],
        tryoutTeamId: t.teamId, headline: tryoutsHeadline(t.team), line: tryoutsDaysLine(t.days), details: null, ownLine: null,
        link: null, door: { href: href('/tryouts'), text: TRYOUTS_LINK },
      });
    } else if (r.kind === 'spots' && r.source_division_id) {
      const s = spotsByDivision.get(r.source_division_id);
      if (!s) continue;
      draft.push({
        key: r.id, id: r.id, kind: 'spots', day: orgDayKey(r.first_seen_at), teamIds: [],
        headline: s.fact.kind === 'full' ? spotsFullHeadline(s.division) : spotsLeftHeadline(s.fact.left, s.division),
        line: spotsLine(s.season, s.closes), details: null, ownLine: null, link: null,
        door: { href: href(`/league/${s.seasonSlug}/register`), text: spotsLink(s.division) },
      });
    }
  }
  const photos = await postPhotosShowing(org.id, draft.filter(p => p.kind === 'club' || p.kind === 'win').map(p => p.id));
  const posts: NewsPost[] = draft.map(p => {
    const shown = photos.get(p.id) ?? [];
    // N18: a post lists on a rep team's page for that team's win and for each team whose photo it SHOWS.
    const teamIds = [...new Set([...p.teamIds, ...shown.map(ph => ph.teamId).filter((t): t is string => !!t)])];
    return { ...p, teamIds, photos: shown };
  });
  return { settings, posts, comingUp, ready };
}

function winWords(g: GameRow, teamName: ReadonlyMap<string, string>): { headline: string; line: string | null } {
  return {
    headline: winHeadline({ team: teamName.get(g.team_id) ?? 'Our team', opponent: g.opponent!.trim(), teamScore: g.team_score, opponentScore: g.opponent_score }),
    line: g.location?.trim() ? winPlaceLine(g.location.trim()) : null,
  };
}

/** The open tryouts (`readClubTryouts`: an unarchived team's live season with its tryout switch on), with their days. */
async function openTryouts(orgId: string, today: string): Promise<Array<{
  seasonId: string; teamId: string | null; team: string; days: { day: string; time: string | null; place: string | null }[];
}>> {
  const { teams } = await readClubTryouts(orgId, today);
  const open = teams.filter(t => t.standing.state === 'open');
  if (open.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('rep_program_years').select('id, team_id').eq('org_id', orgId).in('id', open.map(t => t.season.id));
  if (error) throw error;
  const teamOf = new Map((data ?? []).map(r => [r.id as string, r.team_id as string]));
  return open.map(t => ({
    seasonId: t.season.id, teamId: teamOf.get(t.season.id) ?? null, team: t.name,
    days: t.standing.upcoming.map(d => {
      const parts = tryoutDayParts(d, t.sport);
      return { day: parts.dayLabel, time: parts.time || null, place: parts.place || null };
    }),
  }));
}

/** The divisions Spots left speaks for: a public season taking sign-ups, a limit set, 5 or fewer left or full (N8). */
async function openSpots(orgId: string): Promise<Array<{
  divisionId: string; division: string; season: string; seasonSlug: string; closes: string | null; fact: NonNullable<ReturnType<typeof spotsFact>>;
}>> {
  const seasons = (await getLeagueSeasons(orgId)).filter(s => isPublicLeagueSeason(s) && takesSignups(s));
  const out: Array<{ divisionId: string; division: string; season: string; seasonSlug: string; closes: string | null; fact: NonNullable<ReturnType<typeof spotsFact>> }> = [];
  for (const season of seasons) {
    const divisions = (await getDivisionsForSeason(season.id)).filter(d => d.capacity != null);
    if (divisions.length === 0) continue;
    // The sign-up page's own count (app/[orgSlug]/league/[seasonSlug]/register/page.tsx): active and pending against the limit.
    const regs = await fetchAll<{ division_id: string | null }>((from, to) => supabaseAdmin.from('league_registrations')
      .select('division_id').eq('season_id', season.id).in('status', ['active', 'pending_review']).order('id').range(from, to));
    for (const d of divisions) {
      const held = regs.filter(r => r.division_id === d.id).length;
      const fact = spotsFact({ capacity: d.capacity, held, signupsOpen: true });
      if (!fact) continue;
      out.push({
        divisionId: d.id, division: d.name, season: season.name, seasonSlug: season.slug, fact,
        closes: season.registrationCloseAt ? formatStoredDate(season.registrationCloseAt.slice(0, 10)) : null,
      });
    }
  }
  return out;
}

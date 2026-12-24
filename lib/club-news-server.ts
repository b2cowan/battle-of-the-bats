import 'server-only';
import { cache } from 'react';
import { revalidateTag, unstable_cache } from 'next/cache';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { addCalendarDays, formatStoredDate, orgDayKey, orgTimeZone } from './timezone';
import { publicRepTeamIds } from './public-team-schedule';
import { readClubTryouts } from './club-tryouts';
import { tryoutDayParts } from './tryout-season';
import { readComingUpEvents, type ComingUpEvent } from './club-event-public-server';
import { getDivisionsForSeason, getLeagueSeasons } from './db';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { clubWallClock, takesSignups } from './league-registration-state';
import { postPhotosShowing, type PostPhoto } from './club-photos-news';
import {
  NEWS_READY_DAYS, cleanNewsLink, comingUpShows, findRosteredName, inReadyWindow, newsWinFails, spotsFact, winPostsItself,
  type NewsCut, type NewsGameFacts, type NewsLinkNetwork, type NewsRosterName,
} from './club-news-rules';
import {
  NEWS_LINK_TEXT, TRYOUTS_LINK, spotsFullHeadline, spotsLeftHeadline, spotsLine, spotsLink, tryoutsDaysLine, tryoutsHeadline,
  winHeadline, winPlaceLine,
} from './club-news-words';
import { isUuid } from './utils';
import { stampedTeamName } from './season-team-name';
import type { WinPictureFacts } from './win-picture';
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
export async function readNewsSettings(orgId: string, timeZone?: string): Promise<NewsSettings> {
  const { data, error } = await supabaseAdmin.from('news_settings')
    .select('tryouts_on, spots_on, wins_auto_on, wins_auto_on_at').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_SETTINGS;
  return {
    tryoutsOn: data.tryouts_on as boolean, spotsOn: data.spots_on as boolean, winsAutoOn: data.wins_auto_on as boolean,
    winsAutoOnDay: data.wins_auto_on_at ? orgDayKey(data.wins_auto_on_at as string, timeZone) : null,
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

/** Every player the club has rostered: rep roster places (any season, any status) and house league sign-ups, rep first (a
 *  name on both is a rep match: any News writer can read a rep roster through Photos). Once per request. Never cached across
 *  requests and never returned from a cached read: the names stay in this request. */
export const newsRosterNames = cache(async (orgId: string): Promise<NewsRosterName[]> => {
  const [rep, league] = await Promise.all([
    fetchAll<{ player_first_name: string; player_last_name: string | null; status: string | null; rep_teams: { name: string } | null }>((from, to) =>
      supabaseAdmin.from('rep_roster_players').select('player_first_name, player_last_name, status, rep_teams(name)')
        .eq('org_id', orgId).order('id').range(from, to)),
    fetchAll<{ player_first_name: string; player_last_name: string | null; league_seasons: { name: string } | null }>((from, to) =>
      supabaseAdmin.from('league_registrations').select('player_first_name, player_last_name, league_seasons(name)')
        .eq('org_id', orgId).order('id').range(from, to)),
  ]);
  const seen = new Set<string>();
  const out: NewsRosterName[] = [];
  for (const r of [
    // A place Photos' pick shows (active or call-up) first, so a player who is on a roster now is the one a refusal can name.
    ...rep.map(p => ({ first: p.player_first_name, last: p.player_last_name, team: p.rep_teams?.name ?? null, source: 'rep' as const,
      readable: p.status === 'active' || p.status === 'callup' }))
      .sort((a, b) => Number(b.readable) - Number(a.readable)),
    ...league.map(p => ({ first: p.player_first_name, last: p.player_last_name, team: p.league_seasons?.name ?? null, source: 'league' as const })),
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

/** A news_posts row as the reads take it (the club's side reads who and when too). */
export type NewsPostRow = {
  id: string; kind: 'club' | 'win' | 'tryouts' | 'spots'; state: 'draft' | 'on_site' | 'taken_down';
  /** 'staff': our staff took it off at a parent's request (mig 623). */
  taken_down_reason: 'club' | 'skipped' | 'not_a_win' | 'not_public' | 'staff' | null;
  headline: string | null; details: string | null; own_line: string | null; link_url: string | null; link_own_post_at: string | null;
  source_event_id: string | null; source_program_year_id: string | null; source_division_id: string | null;
  first_seen_at: string; created_by: string | null; created_at: string; posted_by: string | null; posted_at: string | null;
  edited_by: string | null; edited_at: string | null; taken_down_by: string | null; taken_down_at: string | null;
};
const POST_COLUMNS = 'id, kind, state, taken_down_reason, headline, details, own_line, link_url, link_own_post_at, source_event_id, source_program_year_id, source_division_id, first_seen_at, created_by, created_at, posted_by, posted_at, edited_by, edited_at, taken_down_by, taken_down_at';

export type NewsGameRow = {
  id: string; team_id: string; event_type: string; starts_at: string; opponent: string | null; location: string | null;
  team_score: number | null; opponent_score: number | null; result: string | null; status: string | null;
  is_scrimmage: boolean | null; source_tournament_game_id: string | null;
  /** The game's season, for the name the team played under it (Club Website Stage 8 follow-ups, Session 6). */
  rep_program_years: { team_name: string | null } | null;
};
const GAME_COLUMNS = 'id, team_id, event_type, starts_at, opponent, location, team_score, opponent_score, result, status, is_scrimmage, source_tournament_game_id, rep_program_years(team_name)';

/** Our own team's name as a win was won under it (Session 6): the game's season's stamp, else the team's name today. A renamed
 *  team's past wins keep the name they were won under; this season's read today's. Never an opponent's (MUST 16). */
const winTeamName = (g: NewsGameRow, teamName: ReadonlyMap<string, string>): string =>
  stampedTeamName(g.rep_program_years?.team_name, teamName.get(g.team_id), 'Our team');

const gameFacts = (g: NewsGameRow): NewsGameFacts => ({
  eventType: g.event_type, result: g.result, status: g.status, isScrimmage: g.is_scrimmage,
  sourceTournamentGameId: g.source_tournament_game_id, teamScore: g.team_score, opponentScore: g.opponent_score,
});

/** Latch the day the site first saw each fact (no nightly job). A failed latch is logged; the post waits for the next read. */
async function latch(rows: Record<string, unknown>[], onConflict: string): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await supabaseAdmin.from('news_posts').upsert(rows, { onConflict, ignoreDuplicates: true });
  if (error) console.error('[club-news] a first-seen latch failed (the next read tries again):', error.message);
}

/** A post up now, composed, before its photos are asked (they are asked on every request, never cached) and with its door's
 *  path inside the club's site (made an address by the caller). */
export type NewsCorePost = Omit<NewsPost, 'photos' | 'door'> & { door: { path: string; text: string } | null };

/**
 * Everything the News reads share, as plain data (it may be cached): the switches, the posts up now, Coming up, Ready to post,
 * every row of the club's posts (any state; the club's side lists drafts and taken-down ones), the games behind its wins and
 * the team names. ⚠ No player's name is in it: the roster is read inside and used only to decide what may be said.
 */
export interface NewsCore {
  settings: NewsSettings; posts: NewsCorePost[]; comingUp: ComingUpEvent[]; ready: ReadyWin[];
  rows: NewsPostRow[];
  /** Each row's headline and line as composed now (any state); a row missing here can't be named (its fact is gone). */
  titles: Record<string, { headline: string; line: string | null }>;
  games: NewsGameRow[]; teamNames: Record<string, string>;
  /** A win post's own team, when it was won under another name than today's (post id → name): its "Filed under" reads it. */
  filedAs: Record<string, string>;
}

/**
 * The club's News now, UNCACHED: the club's own screens read this (Session 4B: a write must show at once). `today` is the
 * club's day. Latches first-seen rows as it reads (an automatic post that posts itself, a tryout or a division filling seen
 * for the first time).
 */
export async function readNewsCore(org: Organization, today: string): Promise<NewsCore> {
  const zone = orgTimeZone(org);
  const settings = await readNewsSettings(org.id, zone);
  // The earliest game day a win can still matter: Ready's 14 days, or the day "Post every win by itself" was turned on.
  const readyFrom = addCalendarDays(today, -(NEWS_READY_DAYS - 1));
  const fromDay = settings.winsAutoOn && settings.winsAutoOnDay && settings.winsAutoOnDay < readyFrom ? settings.winsAutoOnDay : readyFrom;

  // The facts, side by side.
  const [publicTeams, teams, recentWins, tryouts, spots, comingUp] = await Promise.all([
    publicRepTeamIds(org),
    fetchAll<{ id: string; name: string }>((from, to) => supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', org.id).order('id').range(from, to)),
    fetchAll<NewsGameRow>((from, to) => supabaseAdmin.from('rep_team_events').select(GAME_COLUMNS)
      .eq('org_id', org.id).eq('result', 'win').in('event_type', ['league_game', 'tournament_game'])
      // A day's margin on the UTC instant; the club's day is decided below.
      .gte('starts_at', `${addCalendarDays(fromDay, -1)}T00:00:00Z`).order('id').range(from, to)),
    settings.tryoutsOn ? openTryouts(org.id, today, zone) : Promise.resolve([]),
    settings.spotsOn ? openSpots(org.id, zone) : Promise.resolve([]),
    readComingUpEvents(org, today),
  ]);
  const teamName = new Map(teams.map(t => [t.id, t.name]));

  // Wins: which posted ones are true now, which post themselves, which wait in Ready.
  const rowsBefore = await fetchAll<NewsPostRow>((from, to) => supabaseAdmin.from('news_posts').select(POST_COLUMNS)
    .eq('org_id', org.id).order('id').range(from, to));
  const winRows = new Map(rowsBefore.filter(r => r.kind === 'win' && r.source_event_id).map(r => [r.source_event_id!, r]));
  const recentIds = new Set(recentWins.map(g => g.id));
  const postedGameIds = [...winRows.keys()].filter(id => !recentIds.has(id));
  const olderGames = postedGameIds.length
    ? await fetchAllIn<NewsGameRow>(postedGameIds, (ids, from, to) => supabaseAdmin.from('rep_team_events').select(GAME_COLUMNS)
      .eq('org_id', org.id).in('id', ids).order('id').range(from, to))
    : [];
  const games = new Map([...recentWins, ...olderGames].map(g => [g.id, g]));
  const roster = games.size ? await newsRosterNames(org.id) : [];
  /** A win the site may say now: true, a typed opponent, and no rostered name in what the coach typed. */
  const sayable = (g: NewsGameRow): boolean => !newsWinFails(gameFacts(g), publicTeams.has(g.team_id))
    && !!g.opponent?.trim() && !findRosteredName([g.opponent, g.location], roster);

  const ready: ReadyWin[] = [];
  const autoWins: Record<string, unknown>[] = [];
  for (const g of recentWins) {
    if (!sayable(g) || winRows.has(g.id)) continue;
    const day = orgDayKey(g.starts_at, zone);
    if (day > today) continue;
    if (settings.winsAutoOn && winPostsItself(day, settings.winsAutoOnDay)) {
      autoWins.push({ org_id: org.id, kind: 'win', state: 'on_site', source_event_id: g.id, posted_at: new Date().toISOString() });
    } else if (inReadyWindow(day, today)) {
      ready.push({ eventId: g.id, teamId: g.team_id, day, ...winWords(g, winTeamName(g, teamName)) });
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
  const allRows = autoWins.length || newTryouts.length || newSpots.length
    ? await fetchAll<NewsPostRow>((from, to) => supabaseAdmin.from('news_posts').select(POST_COLUMNS)
      .eq('org_id', org.id).order('id').range(from, to))
    : rowsBefore;

  // What is up now, composed.
  const tryoutBySeason = new Map(tryouts.map(t => [t.seasonId, t]));
  const spotsByDivision = new Map(spots.map(s => [s.divisionId, s]));
  const draft: NewsCorePost[] = [];
  // ⚖ A club's own words are never hidden for a name (owner ruling 2026-12-02): the club answered "Post it anyway" when it
  // posted. Only the site's own words are checked (`sayable`, a win's coach-typed opponent and place).
  // Every row's words the club's side names it by (a draft, a taken-down post): composed from the same facts.
  const titles: Record<string, { headline: string; line: string | null }> = {};
  // A win post's own team, when it was won under another name than today's: its "Filed under" says what its headline says
  // (Session 6). Only those rows are kept; every other post's team reads `teamNames`.
  const filedAs: Record<string, string> = {};
  const keep = (r: NewsPostRow, p: NewsCorePost, shows = true) => {
    titles[r.id] = { headline: p.headline, line: p.line };
    if (shows && r.state === 'on_site') draft.push(p);
  };
  for (const r of allRows) {
    if (r.kind === 'club' && r.headline) {
      const link = r.link_url ? cleanNewsLink(r.link_url) : null;
      keep(r, {
        key: r.id, id: r.id, kind: 'club', day: orgDayKey(r.posted_at ?? r.first_seen_at, zone), teamIds: [], headline: r.headline,
        line: null, details: r.details, ownLine: null, door: null,
        link: link?.ok ? { url: link.url, network: link.network, text: NEWS_LINK_TEXT[link.network] } : null,
      });
    } else if (r.kind === 'win' && r.source_event_id) {
      const g = games.get(r.source_event_id);
      if (!g || !g.opponent?.trim()) continue;
      // A game that is no longer a win is named without its score on the club's side ("… beat Cedar Bluff"; the row says why).
      const wonAs = winTeamName(g, teamName);
      if (wonAs !== teamName.get(g.team_id)) filedAs[r.id] = wonAs;
      const words = winWords(g, wonAs, newsWinFails(gameFacts(g), true) !== 'not_a_win');
      keep(r, {
        key: r.id, id: r.id, kind: 'win', day: orgDayKey(g.starts_at, zone), teamIds: [g.team_id], ...words,
        details: null, ownLine: r.own_line, link: null, door: null,
      }, sayable(g));
    } else if (r.kind === 'tryouts' && r.source_program_year_id) {
      const t = tryoutBySeason.get(r.source_program_year_id);
      if (!t) continue; // closed, the switch off, or the team gone: the post is not up
      keep(r, {
        key: r.id, id: r.id, kind: 'tryouts', day: orgDayKey(r.first_seen_at, zone), teamIds: t.teamId ? [t.teamId] : [],
        tryoutSeasonId: t.seasonId, headline: tryoutsHeadline(t.team), line: tryoutsDaysLine(t.days), details: null, ownLine: null,
        link: null, door: { path: '/tryouts', text: TRYOUTS_LINK },
      });
    } else if (r.kind === 'spots' && r.source_division_id) {
      const s = spotsByDivision.get(r.source_division_id);
      if (!s) continue;
      keep(r, {
        key: r.id, id: r.id, kind: 'spots', day: orgDayKey(r.first_seen_at, zone), teamIds: [],
        headline: s.fact.kind === 'full' ? spotsFullHeadline(s.division) : spotsLeftHeadline(s.fact.left, s.division),
        line: spotsLine(s.season, s.closes), details: null, ownLine: null, link: null,
        door: { path: `/league/${s.seasonSlug}/register`, text: spotsLink(s.division) },
      });
    }
  }
  return { settings, posts: draft, comingUp, ready, rows: allRows, titles, games: [...games.values()], teamNames: Object.fromEntries(teamName), filedAs };
}

// ── The cache (Session 4B carry-in 8: before any public page reads News) ──────────────────────────────────────────────

/** The one tag a club's cached News carries: every News write forgets it (`forgetClubNews`). */
export const clubNewsTag = (orgId: string): string => `club-news:${orgId}`;
/** How long a cached News read lives: a change made elsewhere (a corrected score, a roster) shows within this. */
const NEWS_CACHE_SECONDS = 60;

/**
 * The same core, cached per club and day for a minute. Every News write from the club's side forgets it at once; what the
 * database changes by itself (a score corrected, a schedule made private) shows within the minute. Photos are never cached:
 * `readClubNews` asks the one photo rule on every request, so a No, a take-down or a post coming down hides its photos at once.
 */
async function cachedNewsCore(org: Organization, today: string): Promise<NewsCore> {
  // Keyed on the club's zone too (Club time zone 2C): its days are the club's, so a zone change is a new core.
  return unstable_cache(() => readNewsCore(org, today), ['club-news-core', org.id, today, orgTimeZone(org)], {
    tags: [clubNewsTag(org.id)], revalidate: NEWS_CACHE_SECONDS,
  })();
}

/** Forget a club's cached News at once (a route handler's write: never stale-while-revalidate, a taken-down post must go). */
export function forgetClubNews(orgId: string): void {
  try {
    revalidateTag(clubNewsTag(orgId), { expire: 0 });
  } catch (err) {
    // Outside a request (a script) there is no cache to forget; the minute's life still bounds it.
    console.error('[club-news] the cached News could not be forgotten:', err instanceof Error ? err.message : err);
  }
}

/**
 * THE PUBLIC READ: the club's News now, for the home's part, the News page and a team page (Session 4C). The core is cached; a
 * post's photos are asked fresh on every request (both halves of the one rule). `href` builds an address inside the club's
 * site (its own host or /{slug}).
 */
export async function readClubNews(org: Organization, today: string, href: (path: string) => string): Promise<ClubNews> {
  const core = await cachedNewsCore(org, today);
  const photos = await postPhotosShowing(org.id, core.posts.filter(p => p.kind === 'club' || p.kind === 'win').map(p => p.id));
  const posts: NewsPost[] = core.posts.map(p => {
    const shown = photos.get(p.id) ?? [];
    // N18: a post lists on a rep team's page for that team's win and for each team whose photo it SHOWS.
    const teamIds = [...new Set([...p.teamIds, ...shown.map(ph => ph.teamId).filter((t): t is string => !!t)])];
    return { ...p, teamIds, photos: shown, door: p.door ? { href: href(p.door.path), text: p.door.text } : null };
  });
  return { settings: core.settings, posts, comingUp: core.comingUp, ready: core.ready };
}

/**
 * A post's own page (Session 4C, tab 5): the post as the News page shows it, with the names of the teams it is filed under;
 * `{ gone: true }` for a post that once went up and is not up now (taken down by the club or by itself, a win no longer one,
 * a hidden automatic post: "This post is no longer on the site.", never "not found", tab 9 x1); null for an address that never
 * held a public post (a draft, a skipped win, an unknown id). Through the same cached core and the same fresh photo rule as
 * `readClubNews`, so a post page can never show what the News page would not.
 */
export async function readClubNewsPost(org: Organization, today: string, href: (path: string) => string, postId: string):
  Promise<{ post: NewsPost; teams: string[] } | { gone: true } | null> {
  if (!isUuid(postId)) return null;
  let core = await cachedNewsCore(org, today);
  let up = core.posts.find(p => p.id === postId);
  // A post that was posted a moment ago can be missing from a server's cached copy (the "forget it" after a post reaches only
  // the server that took the write, and the copy lives up to a minute elsewhere): "View it" right after "Posted" read "we
  // couldn't find that page". Before saying so, ask the database about THIS one post; when it is on the site, read the News
  // fresh once. An address that is not an on-site post of this club costs one small read, never the full News read.
  if (!up && !core.rows.some(r => r.id === postId && r.state === 'taken_down' && r.posted_at !== null)) {
    const { data: onSite } = await supabaseAdmin.from('news_posts').select('id')
      .eq('id', postId).eq('org_id', org.id).eq('state', 'on_site').maybeSingle();
    if (onSite) {
      core = await readNewsCore(org, today);
      up = core.posts.find(p => p.id === postId);
    }
  }
  // "No longer on the site" is a post that went up and is DOWN. A club post reopened as a draft keeps its first day (mig 587) but is
  // a draft again: not found, like any draft (/review 2026-12-02).
  if (!up) return core.rows.some(r => r.id === postId && r.state === 'taken_down' && r.posted_at !== null) ? { gone: true } : null;
  const shown = up.kind === 'club' || up.kind === 'win' ? (await postPhotosShowing(org.id, [up.id])).get(up.id) ?? [] : [];
  const teamIds = [...new Set([...up.teamIds, ...shown.map(ph => ph.teamId).filter((t): t is string => !!t)])];
  return {
    post: { ...up, teamIds, photos: shown, door: up.door ? { href: href(up.door.path), text: up.door.text } : null },
    // A win's own team reads the name it was won under; a team a photo is tagged with reads today's (Session 6).
    teams: teamIds.map(id => (up.kind === 'win' && id === up.teamIds[0] ? core.filedAs?.[up.id] : undefined) ?? core.teamNames[id])
      .filter((n): n is string => !!n),
  };
}

/**
 * A few posts' names for the club's photo window ("In 2 News posts", w21): a club post's headline, a win's headline from its
 * game now; `up` = on the site. A post whose game is gone is left out.
 */
export async function newsPostTitles(orgId: string, postIds: readonly string[]): Promise<Map<string, { title: string; up: boolean }>> {
  const out = new Map<string, { title: string; up: boolean }>();
  if (postIds.length === 0) return out;
  const posts = await fetchAllIn<{ id: string; kind: NewsPostRow['kind']; state: NewsPostRow['state']; headline: string | null; source_event_id: string | null }>(
    postIds, (ids, from, to) => supabaseAdmin.from('news_posts').select('id, kind, state, headline, source_event_id')
      .eq('org_id', orgId).in('id', ids).order('id').range(from, to));
  const gameIds = posts.flatMap(p => (p.kind === 'win' && p.source_event_id ? [p.source_event_id] : []));
  const games = gameIds.length ? await fetchAllIn<NewsGameRow>(gameIds, (ids, from, to) => supabaseAdmin.from('rep_team_events')
    .select(GAME_COLUMNS).eq('org_id', orgId).in('id', ids).order('id').range(from, to)) : [];
  const teams = new Map<string, string>();
  const teamIds = [...new Set(games.map(g => g.team_id))];
  if (teamIds.length) {
    const { data, error } = await supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).in('id', teamIds);
    if (error) throw error;
    for (const t of data ?? []) teams.set(t.id as string, t.name as string);
  }
  const gameOf = new Map(games.map(g => [g.id, g]));
  for (const p of posts) {
    const g = p.source_event_id ? gameOf.get(p.source_event_id) : undefined;
    const title = p.kind === 'club' ? p.headline
      : g?.opponent?.trim() ? winWords(g, winTeamName(g, teams), newsWinFails(gameFacts(g), true) !== 'not_a_win').headline : null;
    if (title) out.set(p.id, { title, up: p.state === 'on_site' });
  }
  return out;
}

/** Does the club's News have something to list (the public News tab, N3/E2): a post up, or a Coming up event. The cached
 *  core only: no photo is asked (the tab runs on every club page). */
export async function newsHasSomething(org: Organization, today: string): Promise<boolean> {
  const core = await cachedNewsCore(org, today);
  return core.posts.length > 0 || core.comingUp.some(e => comingUpShows(e, today));
}

/** The sidebar's and the News tab's count: wins waiting in Ready to post (cached, as the brief reads it on every page). */
export async function readyWinCount(org: Organization, today: string): Promise<number> {
  return (await cachedNewsCore(org, today)).ready.length;
}

/** A win's words. `team` is our own team's name as the win was won under it (`winTeamName`). */
function winWords(g: NewsGameRow, team: string, withScore = true): { headline: string; line: string | null } {
  return {
    headline: winHeadline({
      team, opponent: g.opponent!.trim(),
      teamScore: withScore ? g.team_score : null, opponentScore: withScore ? g.opponent_score : null,
    }),
    line: g.location?.trim() ? winPlaceLine(g.location.trim()) : null,
  };
}

/**
 * A win's picture facts (Club Website Stage 9, Session 9D; lib/win-picture.ts): only a win the site says NOW, which is the
 * `sayable` rule above, already applied: a win waiting in Ready (`postId` null), or a win post up on the site. A win taken
 * down, no longer a win, off a public schedule or naming a rostered player is in neither, so it has no picture. The team is
 * the name the win was won under, as its headline says it.
 */
export function winPictureFacts(core: NewsCore, eventId: string | null, postId: string | null, timeZone?: string): WinPictureFacts | null {
  if (!eventId) return null;
  const says = postId ? core.posts.some(p => p.id === postId && p.kind === 'win') : core.ready.some(w => w.eventId === eventId);
  const g = says ? core.games.find(x => x.id === eventId) : undefined;
  if (!g?.opponent?.trim()) return null;
  return {
    team: (postId ? core.filedAs[postId] : undefined) ?? winTeamName(g, new Map(Object.entries(core.teamNames))),
    opponent: g.opponent.trim(), teamScore: g.team_score, opponentScore: g.opponent_score,
    place: g.location?.trim() || null, day: orgDayKey(g.starts_at, timeZone),
  };
}

/** The open tryouts (`readClubTryouts`: an unarchived team's live season with its tryout switch on), with their days. */
async function openTryouts(orgId: string, today: string, timeZone?: string): Promise<Array<{
  seasonId: string; teamId: string | null; team: string; days: { day: string; time: string | null; place: string | null }[];
}>> {
  const { teams } = await readClubTryouts(orgId, today, timeZone);
  const open = teams.filter(t => t.standing.state === 'open');
  if (open.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('rep_program_years').select('id, team_id').eq('org_id', orgId).in('id', open.map(t => t.season.id));
  if (error) throw error;
  const teamOf = new Map((data ?? []).map(r => [r.id as string, r.team_id as string]));
  return open.map(t => ({
    seasonId: t.season.id, teamId: teamOf.get(t.season.id) ?? null, team: t.name,
    days: t.standing.upcoming.map(d => {
      const parts = tryoutDayParts(d, t.sport, timeZone);
      return { day: parts.dayLabel, time: parts.time || null, place: parts.place || null };
    }),
  }));
}

/** The divisions Spots left speaks for: a public season taking sign-ups, a limit set, 5 or fewer left or full (N8). */
async function openSpots(orgId: string, timeZone?: string): Promise<Array<{
  divisionId: string; division: string; season: string; seasonSlug: string; closes: string | null; fact: NonNullable<ReturnType<typeof spotsFact>>;
}>> {
  const nowWall = clubWallClock(undefined, timeZone);
  const seasons = (await getLeagueSeasons(orgId)).filter(s => isPublicLeagueSeason(s) && takesSignups(s, nowWall));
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
        closes: season.registrationCloseAt ? formatStoredDate(season.registrationCloseAt.slice(0, 10), { timeZone }) : null,
      });
    }
  }
  return out;
}

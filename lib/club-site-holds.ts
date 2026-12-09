import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { staffDeadline } from './club-photo-staff-clock';

/**
 * WHICH OF A CLUB'S NEWS POSTS AND TROPHIES OUR STAFF HOLD (Club Website Stage 8 follow-ups, Phase D; mig 623). The club's side
 * reads this to offer no way back up (no Put it back, no Post) and to refuse one on a stale screen with a sentence; the
 * database refuses it whatever the screen does. Held = an open request (owner 2026-12-09, Q1: from tell until our staff put it
 * back). Its own small module so the club's screens never load our staff's (`lib/club-site-staff.ts`).
 */

export interface ClubSiteHolds {
  posts: ReadonlySet<string>;
  trophies: ReadonlySet<string>;
  /** A removed held trophy's product result: its game, or its division/league division and team (refused when added again). */
  results: ReadonlyArray<{ eventId: string | null; divisionId: string | null; repTeamId: string | null; leagueDivisionId: string | null; leagueTeamId: string | null }>;
  /** Held items the club was TOLD about and has not yet had taken off (the ten days run): item id → the last of the ten days, a day
   *  key. What the club's own screens read to say "a name to take out by …". Never the reason, never who asked. */
  toldPosts: ReadonlyMap<string, string>;
  toldTrophies: ReadonlyMap<string, string>;
}

export const NO_HOLDS: ClubSiteHolds = { posts: new Set(), trophies: new Set(), results: [], toldPosts: new Map(), toldTrophies: new Map() };

export async function readClubSiteHolds(orgId: string): Promise<ClubSiteHolds> {
  const rows = await fetchAll<{
    told_at: string; taken_off_at: string | null;
    news_post_id: string | null; trophy_id: string | null; trophy_source_event_id: string | null; trophy_source_division_id: string | null;
    trophy_rep_team_id: string | null; trophy_source_league_division_id: string | null; trophy_league_team_id: string | null;
  }>((from, to) => supabaseAdmin.from('club_site_staff_requests')
    .select('told_at, taken_off_at, news_post_id, trophy_id, trophy_source_event_id, trophy_source_division_id, trophy_rep_team_id, trophy_source_league_division_id, trophy_league_team_id')
    .eq('org_id', orgId).is('put_back_at', null).order('id').range(from, to));
  return {
    posts: new Set(rows.flatMap(r => (r.news_post_id ? [r.news_post_id] : []))),
    trophies: new Set(rows.flatMap(r => (r.trophy_id ? [r.trophy_id] : []))),
    toldPosts: new Map(rows.flatMap(r => (r.news_post_id && !r.taken_off_at ? [[r.news_post_id, staffDeadline(r.told_at)] as const] : []))),
    toldTrophies: new Map(rows.flatMap(r => (r.trophy_id && !r.taken_off_at ? [[r.trophy_id, staffDeadline(r.told_at)] as const] : []))),
    results: rows.filter(r => r.trophy_source_event_id || r.trophy_source_division_id || r.trophy_source_league_division_id).map(r => ({
      eventId: r.trophy_source_event_id, divisionId: r.trophy_source_division_id, repTeamId: r.trophy_rep_team_id,
      leagueDivisionId: r.trophy_source_league_division_id, leagueTeamId: r.trophy_league_team_id,
    })),
  };
}

/** The same test as the database's insert check (mig 623 club_trophies_staff_hold): is this result one our staff hold? */
export function resultHeld(holds: ClubSiteHolds, row: {
  source_event_id?: string | null; source_division_id?: string | null; rep_team_id?: string | null;
  source_league_division_id?: string | null; league_team_id?: string | null;
}): boolean {
  return holds.results.some(h =>
    (!!h.eventId && h.eventId === row.source_event_id)
    || (!!h.divisionId && !!h.repTeamId && h.divisionId === row.source_division_id && h.repTeamId === row.rep_team_id)
    || (!!h.leagueDivisionId && !!h.leagueTeamId && h.leagueDivisionId === row.source_league_division_id && h.leagueTeamId === row.league_team_id));
}

/** The marker the hold triggers' refusals carry as the error's hint (mig 624). */
export const CLUB_SITE_HOLD_HINT = 'club_site_hold';

/** Is a database refusal our staff's hold? A check_violation carrying the hold's marker (mig 624); never the message's wording. */
export const isHoldRefusal = (e: { code?: string; hint?: string | null } | null | undefined): boolean =>
  !!e && e.code === '23514' && e.hint === CLUB_SITE_HOLD_HINT;

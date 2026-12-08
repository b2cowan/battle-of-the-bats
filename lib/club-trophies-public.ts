import 'server-only';
/**
 * THE TROPHY CASE, THE PUBLIC READ (Club Website Stage 8, Session 8C-1; finding 7). The ONLY reader of `club_trophies` a public
 * page may use: the trophy case page and About's row. Its own narrow read, never the club's desk (which reads hidden rows and
 * who added each) and never the coach card's placings (which reads hidden rows too).
 *
 * ⚖ Only `state = 'on_site'`: a hidden row, an offer and a coach's answer never reach a visitor (/legal MUSTs 2, 12).
 * ⚖ It selects no hidden reason, no staff column, no source id and no fact seen (MUST 13). `source` is read only to say "From our
 *   results" (T12), and is turned into that one yes or no here, so the page never holds it.
 * ⚖ No cache (MUST 14): a removed or hidden trophy is gone on the next visit. The pages calling it are `force-dynamic`.
 * ⚖ The caller has already passed the public club page check (`requirePublicClubPage`); every read is scoped to the club.
 */
import { supabaseAdmin } from './supabase-admin';
import type { TrophyFinish, TrophyLevel } from './club-trophies-rules';
import type { PublicTrophy, TrophyDoor } from './club-trophies-public-rules';

/** Exactly what a visitor may see of a trophy (a guard test pins this string). */
const PUBLIC_TROPHY_COLS =
  'id, year, won_on, team_name, age_group, team_level, event_name, event_level, where_text, finish, finish_text, source';

const PAGE = 1000;
/** A ceiling, so a runaway read stops: twenty seasons of a very large club. */
const MAX_ROWS = 20000;

type Row = {
  id: string; year: number; won_on: string | null; team_name: string; age_group: string | null; team_level: string | null;
  event_name: string; event_level: TrophyLevel; where_text: string | null; finish: TrophyFinish; finish_text: string | null;
  source: string;
};

const toPublic = (r: Row): PublicTrophy => ({
  id: r.id,
  year: r.year,
  wonOn: r.won_on,
  teamName: r.team_name,
  ageGroup: r.age_group,
  teamLevel: r.team_level,
  event: r.event_name,
  eventLevel: r.event_level,
  where: r.where_text,
  finish: r.finish,
  finishText: r.finish_text,
  fromResults: r.source === 'our_tournament' || r.source === 'house_league',
});

/** Every trophy the club has on its site, in pages of a thousand (one read returns at most 1,000 rows). */
export async function readPublicTrophyCase(orgId: string): Promise<PublicTrophy[]> {
  const out: PublicTrophy[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await supabaseAdmin.from('club_trophies').select(PUBLIC_TROPHY_COLS)
      .eq('org_id', orgId).eq('state', 'on_site')
      .order('year', { ascending: false }).order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as unknown as Row[];
    out.push(...rows.map(toPublic));
    if (rows.length < PAGE) break;
  }
  return out;
}

/** Does the club have anything on its site: the home's door to About asks only this (one row, no count). */
export async function hasPublicTrophies(orgId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('club_trophies').select('id').eq('org_id', orgId).eq('state', 'on_site').limit(1);
  return !error && (data ?? []).length > 0;
}

/**
 * About's row (T1, T20): how many placings, how many titles, and the earliest year, or null for an empty case. Two small
 * counted reads, never the whole case. A failed read is no row, never a broken About page.
 */
export async function readTrophyDoor(orgId: string): Promise<TrophyDoor | null> {
  try {
    const [first, titles] = await Promise.all([
      supabaseAdmin.from('club_trophies').select('year', { count: 'exact' }).eq('org_id', orgId).eq('state', 'on_site')
        .order('year', { ascending: true }).limit(1),
      supabaseAdmin.from('club_trophies').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('state', 'on_site')
        .eq('finish', 'champions'),
    ]);
    if (first.error || titles.error) return null;
    const since = (first.data?.[0] as { year: number } | undefined)?.year;
    const placings = first.count ?? 0;
    if (!since || placings === 0) return null;
    return { placings, titles: titles.count ?? 0, since };
  } catch {
    return null;
  }
}

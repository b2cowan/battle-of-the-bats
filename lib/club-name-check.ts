import 'server-only';
/**
 * THE ONE NAME CHECK (owner ruling 2026-12-02: a club's own words may name a player — asked once, never refused). News
 * (lib/club-news-desk.ts) and the trophy case (lib/club-trophies-desk.ts, Club Website Stage 8) both ask it, each with its own
 * field names. It reads the club's rosters (`newsRosterNames`) ONCE per call however many sets of words it is given: React's
 * `cache` does not hold inside a Route Handler, so a check per row would re-read the whole roster per row (Add several, /simplify
 * 2026-12-06).
 *
 * ⚠ It names the player only to a seat that can read that roster (/legal, Session 4B carry-in 6): a house league player only
 * when the seat opens house league, a rep place only while Photos' own roster pick shows it.
 */
import { newsRosterNames } from './club-news-server';
import { findRosteredName, type NewsRosterName } from './club-news-rules';

/** A rostered name in the words: the field it is in, and the player and roster only when the seat may know them. */
export interface NameHitOf<F extends string> { field: F; name: string | null; team: string | null }

const nameShown = (hit: NewsRosterName, seesLeague: boolean): { name: string | null; team: string | null } => {
  if ((hit.source === 'league' && !seesLeague) || hit.readable === false) return { name: null, team: null };
  const name = [hit.first, hit.last].filter(Boolean).join(' ').trim();
  return { name: name || null, team: hit.team };
};

const typedOf = <F extends string>(fields: Partial<Record<F, string | null>>) =>
  (Object.entries(fields) as Array<[F, string | null | undefined]>).filter(([, v]) => !!v?.trim());

/** For each set of words, the first typed field holding a rostered player's name, or null. One roster read in all. */
export async function nameChecks<F extends string>(
  orgId: string, sets: ReadonlyArray<Partial<Record<F, string | null>>>, seesLeague: boolean,
): Promise<Array<NameHitOf<F> | null>> {
  const typed = sets.map(typedOf);
  if (typed.every(t => t.length === 0)) return sets.map(() => null);
  const roster = await newsRosterNames(orgId);
  return typed.map(fields => {
    for (const [field, text] of fields) {
      const hit = findRosteredName([text], roster);
      if (hit) return { field, ...nameShown(hit, seesLeague) };
    }
    return null;
  });
}

/** One set of words: the first typed field holding a rostered player's name, or null. */
export async function nameCheck<F extends string>(
  orgId: string, fields: Partial<Record<F, string | null>>, seesLeague: boolean,
): Promise<NameHitOf<F> | null> {
  return (await nameChecks(orgId, [fields], seesLeague))[0];
}

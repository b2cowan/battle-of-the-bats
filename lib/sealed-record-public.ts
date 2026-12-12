import { normalizeHiddenPublicPages } from './public-pages.ts';

/**
 * WHAT A SEALED RECORD SHOWS THE PUBLIC — the pure rule (owner 2026-12-08, walk §645 call 1). The record keeps every
 * division; each time it is read it shows only the divisions the tournament's public settings show now, so a club can
 * still change its mind. A division is public while the club's Standings switch is on and the division's schedule is
 * published. Once the tournament is deleted its settings are gone, so the record reads what was public at the moment of
 * deletion (the database saves it, mig 621).
 */

/**
 * IS A SEALED RECORD ON THE CLUB'S SITE AT ALL? (Club Website Stage 8 follow-ups, Phase E; owner rulings E1-E4,
 * 2026-12-09; mig 636). The club can take a record off its public site and put it back. Off the site, the record's page
 * answers "not found", it leaves the Past tournaments list (its finished tournament, if still listed, comes back there as
 * an ordinary past row, E1), and it no longer counts toward the Tournaments tab showing. A hide, never an erase: the
 * sealed copy is untouched. ⚠ THE ONE RULE: the three public gates (the archive page, `listClubArchives`, `countArchives`)
 * decide it here and nowhere else; a new public reader of `tournament_archives` uses these too.
 */
export const isOnClubSite = (record: { takenOffSiteAt: string | null }): boolean => record.takenOffSiteAt == null;

/** The same rule as a database filter, for a read of `tournament_archives` (a list or a count). */
export function onClubSiteOnly<Q extends { is(column: string, value: null): Q }>(query: Q): Q {
  return query.is('taken_off_site_at', null);
}

/**
 * Has the club switched Standings off? Its OWN switch, never `isPublicPageEnabled`: that also reads off for a format
 * with no round robin, which would blank the record of a playoffs-only tournament (the `isPublicBracketVisible` rule).
 */
export const standingsSwitchedOff = (hiddenPages: unknown): boolean =>
  normalizeHiddenPublicPages(hiddenPages).includes('standings');

/** The division ids a tournament shows the public now. `published` comes from `publishedDivisionIds` (lib/public-games.ts). */
export function publicDivisionsNow(hiddenPages: unknown, published: ReadonlySet<string>): ReadonlySet<string> {
  return standingsSwitchedOff(hiddenPages) ? new Set<string>() : published;
}

export interface SealedView<D> {
  /** The record's divisions the public sees, in the record's order. */
  divisions: D[];
  /** Nothing is held back: the record's totals and its old one-champion line, which name no division, may show. */
  whole: boolean;
}

/**
 * A record's divisions as the public may see them. `publicIds` null = a record whose tournament was deleted before the
 * database saved what was public (mig 621): it shows whole, as it did then (production held no sealed record).
 */
export function sealedView<D extends { id: string }>(sealed: readonly D[], publicIds: ReadonlySet<string> | null): SealedView<D> {
  const divisions = publicIds ? sealed.filter(d => publicIds.has(d.id)) : [...sealed];
  return { divisions, whole: divisions.length === sealed.length };
}

/**
 * A TOURNAMENT'S SPONSORS — what its Sponsors section reads (Public tournament pages Part 2; drawing tabs 3–5, §7a). The
 * section is THIS tournament's part of the organization's one sponsor list (Board Ready Stage 6 ask 1), never a list of its
 * own: a row is a business holding a place on this tournament; the window's picker is the rest of the list. Pure and
 * client-safe; the server builds it (lib/tournament-sponsors-server.ts) so only names, logos, links and where each shows
 * reach a director — never a business's contact details or deals.
 */
import { lastDayOf, onceEach, placeName, placesNamed, placesSaid, placeShowing, type ClubSponsor, type PlaceTargets } from './club-sponsorships';
import { SPONSORSHIPS_WORDS } from './club-sponsorships-words';
import { formatShortWeekdayDate, formatStoredDate } from './timezone';
import { TOURNAMENT_SPONSORS_WORDS as W } from './tournament-sponsors-words';

export interface TournamentSponsorRow {
  id: string;
  name: string;
  logoUrl: string | null;
  link: string | null;
  /** The place typed on this tournament (its last day is the card's to change), or null when only a deal put it here. */
  typed: { placeId: string; endsOn: string | null } | null;
  /** A paid deal's place on this tournament: changed only on the deal (ruling 3). `dealId` opens it for Sponsorships. */
  deal: { dealId: string | null; packageName: string | null; endsOn: string | null } | null;
  showing: boolean;
  /** Ruling 3: only a business whose one place is this tournament, with no deal, has its name, logo and link changed here. */
  ownsDetails: boolean;
  /** Its other places showing today, said ("your home page and Fall Frenzy 2026"), or null. */
  alsoOn: string | null;
}

export interface TournamentPickBusiness {
  id: string;
  name: string;
  logoUrl: string | null;
  link: string | null;
  /** The picker's grey line: where it shows now ("Spring Classic 2025, finished", "Not showing anywhere yet"). */
  caption: string;
  alsoOn: string | null;
}

/** The tournament the section is on, as its gate read it. */
export interface SponsorTournament { id: string; name: string; finished: boolean }

export interface TournamentSponsorsRead {
  tournament: SponsorTournament;
  rows: TournamentSponsorRow[];
  businesses: TournamentPickBusiness[];
  /** Sponsors showing on this tournament today: the 20's count (a deal's place may take it past 20 — the strip slices). */
  showingCount: number;
  /** No club side: the foot line and the read's line name "your" list, not the club's Sponsorships (ruling 2). */
  tournamentOnly: boolean;
  today: string;
}

/** "Sun, Jun 14, 2026" — a row's last day, the drawing's weekday-first shape. */
export const sponsorDay = (d: string): string => `${formatShortWeekdayDate(d)}, ${d.slice(0, 4)}`;

/** A row's caption: "Until Sun, Jun 14, 2026", "No last day", or for one ended "Last day was Jun 10, 2026". */
export function rowCaption(r: Pick<TournamentSponsorRow, 'typed' | 'deal' | 'showing'>): string {
  const last = lastDayOf({ places: [r.typed, r.deal].filter(p => p !== null) });
  if (!last) return SPONSORSHIPS_WORDS.sponsor.noLastDay;
  return r.showing ? W.until(sponsorDay(last)) : SPONSORSHIPS_WORDS.sponsors.lastDayWas(formatStoredDate(last, { withYear: true }));
}

/** Where a business shows now, apart from one tournament: the read's "Also on …" (null when nowhere else). In a sentence
 *  the club is "your home page". */
export function alsoOnOf(s: Pick<ClubSponsor, 'places'>, t: PlaceTargets, today: string, exceptTournamentId: string | null): string | null {
  const names = onceEach(s.places.filter(p => placeShowing(p, today) && !(p.kind === 'tournament' && p.targetId === exceptTournamentId)))
    .map(p => (p.kind === 'club' ? W.homePage : placeName(p, t)));
  return names.length ? placesSaid(names) : null;
}

/** The picker's grey line (tab 5, screen A): where it shows now, its last day gone by, or nowhere yet. */
export function pickerCaption(s: Pick<ClubSponsor, 'places'>, t: PlaceTargets, today: string): string {
  const showing = s.places.filter(p => placeShowing(p, today));
  if (showing.length) {
    const said = placesNamed(showing, t);
    return said.charAt(0).toUpperCase() + said.slice(1);
  }
  const last = lastDayOf(s);
  return last ? SPONSORSHIPS_WORDS.sponsors.lastDayWas(formatStoredDate(last, { withYear: true })) : SPONSORSHIPS_WORDS.sponsors.shownNowhere;
}

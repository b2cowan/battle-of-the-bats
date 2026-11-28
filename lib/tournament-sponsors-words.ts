/**
 * A TOURNAMENT'S SPONSORS — every word its Sponsors section and window show (Public tournament pages, Part 2; the drawing's
 * tabs 3–5, https://claude.ai/artifact/SQ1tENdWT4PD4H3zGA21gP, rulings §7a, owner 2026-11-27). The drawn words are verbatim;
 * lines the drawing did not draw were settled in Part 4's one /marketing pass (2026-11-27). Words the Sponsors tab already says
 * (No logo, Deal, Ended, Add sponsor, Change this sponsor, From the deal…) are read from SPONSORSHIPS_WORDS, never copied.
 * Pure and client-safe.
 */
import { SPONSORSHIPS_WORDS } from './club-sponsorships-words';

export const TOURNAMENT_SPONSORS_WORDS = {
  title: 'Sponsors',
  line: 'They show at the foot of this tournament’s Overview, in this order.',
  lineEmpty: 'They show at the foot of this tournament’s Overview.',
  empty: 'No sponsors on this tournament yet. One you add shows at the foot of its Overview.',
  add: 'Add a sponsor',
  until: SPONSORSHIPS_WORDS.placeSaid.until,
  // The foot line and its door (ruling 2: a tournament-only organization keeps its list on its own Sponsors page, Part 3).
  keptClub: 'Kept in the club’s Sponsorships, with the club’s other sponsors.',
  keptClubDoor: 'Sponsorships',
  keptSolo: 'Kept with your other tournaments’ sponsors.',
  // The free plan (ruling 4): one shipped lock line in the section.
  lock: 'Your sponsors’ logos at the foot of the Overview',
  // A strip past 20 because a paid deal's place arrived (a deal's place warns and never blocks; the strip slices). /marketing 2026-11-27
  overFull: (n: number) => `${n} sponsors are on this tournament. Its Overview shows the first 20.`,
  // Ruling 7: a finished tournament can't take a new place; the ones it has stay until their last day, or for good with none.
  finished: 'This tournament is finished, so no sponsor can be added. The ones here stay on its Overview until their last day, if they have one.', // /marketing 2026-11-27

  // ── The window (tab 5) ──
  // dot-join-ok: the window's quiet eyebrow, two items (the drawing's "Sponsors · Spring Classic 2026").
  eyebrow: (tournament: string) => `Sponsors · ${tournament}`,
  business: 'Business',
  newBusinessHint: 'Its name, logo and link. It joins your list with this tournament as its only place.', // /marketing 2026-11-27
  lastDay: 'Last day on this tournament',
  lastDayHint: 'Families see the sponsor through this day, then it leaves by itself. Leave it empty and it stays on after the tournament ends.',
  keepsClub: 'The club’s Sponsorships keeps its name, logo and link.',
  keepsSolo: 'Your Sponsors page keeps its name, logo and link.',
  alsoOn: (places: string) => `Also on ${places}.`,
  takeOff: 'Take it off this tournament',
  staysClub: 'It stays in the club’s list.',
  staysSolo: 'It stays on your Sponsors page.', // /marketing 2026-11-27 (the page it is kept on, as keepsSolo says)
  errPick: 'Pick a business, or add a new one.', // /marketing 2026-11-27
  errAlready: 'This sponsor is already on this tournament.', // /marketing 2026-11-27
  errDetails: 'This sponsor’s name, logo and link are kept with your sponsors, not on this tournament.', // /marketing 2026-11-27
  errDeal: 'A deal’s place is changed on the deal.', // /marketing 2026-11-27
  errFinished: 'This tournament is finished, so no sponsor can be added.', // /marketing 2026-11-27
  noAccess: 'You don’t have access to this tournament’s sponsors. Ask an owner or admin for “Manage tournament branding and sponsors”.', // /marketing 2026-11-27
  planLocked: 'Sponsors on a tournament are available on Tournament Plus and above.', // /marketing 2026-11-27

  // ── Where a business shows now: the picker's grey line and the read's "Also on …" (ruling 8's count) ──
  // ("N places", "a and b", "{name}, finished" are every list’s: SPONSORSHIPS_WORDS.placeSaid.)
  homePage: 'your home page',

  // ── A tournament-only organization's Sponsors page (Part 3, the drawing's tab 7): the Sponsors tab's list and window ──
  // The page's name is its row's (`TOURNAMENT_SPONSORS_TITLE`, lib/admin-kit-nav.ts), as Part 2's foot-line door reads it.
  pageLine: 'Each tournament’s sponsors show at the foot of its Overview.',
  showOnAnother: 'Show it on another tournament too',
  errTournamentsOnly: 'Pick one of your tournaments.', // /marketing 2026-11-27
  noTournaments: 'Add a tournament first, then put this sponsor on it.', // /marketing 2026-11-27
} as const;

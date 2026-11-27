/**
 * A TOURNAMENT'S SPONSORS — every word its Sponsors section and window show (Public tournament pages, Part 2; the drawing's
 * tabs 3–5, https://claude.ai/artifact/SQ1tENdWT4PD4H3zGA21gP, rulings §7a, owner 2026-11-27). The drawn words are verbatim;
 * lines the drawing did not draw are marked DRAFT for Part 4's one /marketing pass. Words the Sponsors tab already says
 * (No logo, Deal, Ended, Add sponsor, Change this sponsor, From the deal…) are read from SPONSORSHIPS_WORDS, never copied.
 * Pure and client-safe.
 */
export const TOURNAMENT_SPONSORS_WORDS = {
  title: 'Sponsors',
  line: 'They show at the foot of this tournament’s Overview, in this order.',
  lineEmpty: 'They show at the foot of this tournament’s Overview.',
  empty: 'No sponsors on this tournament yet. One you add shows at the foot of its Overview.',
  add: 'Add a sponsor',
  until: (day: string) => `Until ${day}`,
  // The foot line and its door (ruling 2: a tournament-only organization keeps its list on its own Sponsors page, Part 3).
  keptClub: 'Kept in the club’s Sponsorships, with the club’s other sponsors.',
  keptClubDoor: 'Sponsorships',
  keptSolo: 'Kept with your other tournaments’ sponsors.',
  // The free plan (ruling 4): one shipped lock line in the section.
  lock: 'Your sponsors’ logos at the foot of the Overview',
  // DRAFT: a strip past 20 because a paid deal's place arrived (a deal's place warns and never blocks; the strip slices).
  overFull: (n: number) => `${n} sponsors are on this tournament. Its Overview shows the first 20.`,
  // DRAFT: ruling 7, a finished tournament can't take a new place; the ones it has stay until their last day.
  finished: 'This tournament is finished, so no sponsor can be added. The ones here stay on its Overview until their last day.',

  // ── The window (tab 5) ──
  // dot-join-ok: the window's quiet eyebrow, two items (the drawing's "Sponsors · Spring Classic 2026").
  eyebrow: (tournament: string) => `Sponsors · ${tournament}`,
  business: 'Business',
  newBusinessHint: 'Its name, logo and link. It joins your list with this tournament as its only place.', // DRAFT
  lastDay: 'Last day on this tournament',
  lastDayHint: 'Families see the sponsor through this day, then it leaves by itself. Leave it empty and it stays on after the tournament ends.',
  keepsClub: 'The club’s Sponsorships keeps its name, logo and link.',
  keepsSolo: 'Your Sponsors page keeps its name, logo and link.',
  alsoOn: (places: string) => `Also on ${places}.`,
  takeOff: 'Take it off this tournament',
  staysClub: 'It stays in the club’s list.',
  staysSolo: 'It stays in your list.', // DRAFT (the drawing's tournament-only case names no list)
  errPick: 'Pick a business, or add a new one.', // DRAFT
  errAlready: 'This sponsor is already on this tournament.', // DRAFT
  errDetails: 'This sponsor’s name, logo and link are kept with your sponsors, not on this tournament.', // DRAFT
  errDeal: 'A deal’s place is changed on the deal.', // DRAFT
  errFinished: 'This tournament is finished, so no sponsor can be added.', // DRAFT
  noAccess: 'Sponsors on this tournament aren’t open to you. Ask an owner or admin for “Manage tournament branding and sponsors”.', // DRAFT
  planLocked: 'Sponsors on a tournament come with Tournament Plus.', // DRAFT

  // ── Where a business shows now: the picker's grey line and the read's "Also on …" (ruling 8's count) ──
  homePage: 'your home page',
  finishedName: (name: string) => `${name}, finished`,
  places: (n: number) => `${n} places`,
  and: (a: string, b: string) => `${a} and ${b}`,

  // ── A tournament-only organization's Sponsors page (Part 3, the drawing's tab 7): the Sponsors tab's list and window ──
  // The page's name is its row's (`TOURNAMENT_SPONSORS_TITLE`, lib/admin-kit-nav.ts), as Part 2's foot-line door reads it.
  pageLine: 'Each tournament’s sponsors show at the foot of its Overview.',
  showOnAnother: 'Show it on another tournament too',
  errTournamentsOnly: 'Pick one of your tournaments.', // DRAFT
  noTournaments: 'Add a tournament first, then put this sponsor on it.', // DRAFT
} as const;

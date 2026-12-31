import { roleWithArticle } from './board-people';
import { PLAN_BILLING_TITLE } from './plan-billing-title';
import { PLACE } from './club-group-email-words';
import type { OrgRole } from './types';

/**
 * "NOT YOURS" — ONE SCREEN FOR A PAGE THAT ISN'T THE PERSON'S (⚖ Club Tier Stage 13a, Ask 6 = A, owner 2026-11-06;
 * drawing: the Stage 13 hub, tab 15). The ONE home of these words: `npm run check:spelling` and
 * tests/unit/club-stage13a-doors-guard.test.ts hold every other file in the club admin to them.
 *
 * The screen says three things, always in this order: what the page is, who opens it (by name), and a door back to
 * the person's own home. It replaced eight answers to the same situation: a silent return to the Overview (Families,
 * Accounting, Rep teams), "Access restricted … Ask the owner", "You don’t have access to this page" under the page's own
 * title, a page with no heading (PDF settings), "Nothing to show" (Schedules, Calendar) and three owner-only voices.
 *
 * ⚖ WHO GIVES ACCESS. Whoever manages members gives any access below the owner (owner ruling 2026-12-19: the member route
 * asks `manage_members`), so a page a person could be given names the OWNER, by name, "or anyone who manages members" (Club
 * seats Stage 4, ruling 5). Only the first owner is named; no other person is ever named on a wall (legal MUST 8). A page
 * that is the owner's alone says so. A page the club's ROLES decide (PDF settings: owner and admins) names the roles.
 * ⚖ A WALL THAT CAN BE ANSWERED GETS AN ASK (ruling 3): the button is lib/access-asks.ts's, shown only where the server says
 * the access can be switched on for this person. A wall CLOSED ON PURPOSE (a member limited to some teams: Families,
 * Accounting, Members, Sponsorships, Schedules) says what they can do instead (`instead`) and never offers an ask.
 *
 * Not this screen: a plan that does not carry the page (that card says "not on your plan" and stays), and an address that
 * does not exist (a real 404 stays a 404).
 */

/** Who opens a page, as the screen's second sentence says it. */
export type NotYoursWho =
  /** The owner can give this person access (a capability). */
  | 'grant'
  /** The owner's alone: no one else ever opens it (billing, org settings, the audit log). */
  | 'owner'
  /** The owner and the club's admins, by role (PDF settings, Schedules). */
  | 'ownerOrAdmin'
  /** The people who run the league's desk, by role (a season's email). */
  | 'leagueDesk'
  /** Anyone not limited to certain teams: no grant can change it for a limited member (Families, Stage 5a Ask 12). */
  | 'wholeClub'
  /** The owner, the admins and the Fields and permits holders (Schedules: Club seats Stage 3 ruling 13; Stage 4 ruling 5). */
  | 'fields'
  /** The people on the club's board, by seat: no switch can give it to a seat with nobody to write to (Communications, tab 4). */
  | 'board';

export type NotYoursPage =
  | 'families' | 'familiesLimited' | 'accounting' | 'repTeams' | 'publicSite' | 'houseLeague' | 'seasonMoney' | 'seasonEmails'
  | 'pdfSettings' | 'settings' | 'billing' | 'auditLog' | 'members' | 'schedules' | 'calendar' | 'organization'
  | 'communications' | 'communicationsBoard' | 'sponsorships' | 'sponsorshipsLimited' | 'events' | 'people' | 'peopleLimited'
  | 'accountingLimited' | 'membersLimited' | 'schedulesLimited' | 'tournaments';

/** `instead`: a wall closed on purpose says what the person can do instead (Club seats Stage 4, ruling 6). Facts, never a
 *  promise; the owner is the only person it names (legal MUSTs 8 and 14). */
type PageWords = { title: string; what: string; who: NotYoursWho; instead?: (ownerName: string | null) => string };

const FAMILIES_WHAT = 'It’s the club’s household book: who owes, who is missing forms, who can’t be reached.';
const ACCOUNTING_WHAT = 'It’s the club’s books: the ledger, the budget and the money sent to teams.';
const MEMBERS_WHAT = 'It’s the club’s board: who is on it and what each person opens.';
const SCHEDULES_WHAT = 'It’s where the club hands out its field time to its programs.';
const SPONSORSHIPS_WHAT = 'It’s where the club sells sponsorships: its packages, its deals and where each sponsor shows.';
/** "Morgan Ashby (owner)" or "The club’s owner" (sentence start). */
const ownerAtStart = (ownerName: string | null) => (ownerName ? `${ownerName} (owner)` : 'The club’s owner');

/** Each page: its name as the sidebar says it, one sentence of what it is, and who opens it. */
export const NOT_YOURS_PAGES: Record<NotYoursPage, PageWords> = {
  families: { title: 'Families', what: FAMILIES_WHAT, who: 'grant' },
  // A member limited to some teams: Families is never given to them (a family spans every team). Only the owner is named, as the
  // one who can look a family up — never the other holders (ruling 6: who can read children's records is not said).
  familiesLimited: {
    title: 'Families', what: FAMILIES_WHAT, who: 'wholeClub',
    instead: o => `${ownerAtStart(o)} can look a family up for you. You can email the families on your teams from Communications.`,
  },
  accounting: { title: 'Accounting', what: ACCOUNTING_WHAT, who: 'grant' },
  // Club seats Stage 4, ruling 5: never given to a member limited to some teams (Team Structure ruling aa), so no ask.
  accountingLimited: {
    title: 'Accounting', what: ACCOUNTING_WHAT, who: 'wholeClub',
    instead: () => 'For questions about the club’s money, ask the owner, an admin or the treasurer.',
  },
  repTeams: { title: 'Rep teams', what: 'It’s where the club runs its rep teams: rosters, coaches and each team’s season.', who: 'grant' },
  publicSite: { title: 'Public site', what: 'It’s where the club builds the website families visit.', who: 'grant' },
  houseLeague: { title: 'House league', what: 'It’s where the club runs its house league: seasons, registrations, teams and games.', who: 'grant' },
  seasonMoney: { title: 'Season money', what: 'It’s the season’s fees: who has paid, who owes, and refunds.', who: 'grant' },
  seasonEmails: { title: 'Season email', what: 'It’s where the season’s families are emailed, and what was sent.', who: 'leagueDesk' },
  pdfSettings: { title: 'PDF settings', what: 'It sets the header, footer, colour and layout of every PDF the club exports.', who: 'ownerOrAdmin' },
  // An ADMIN opens Settings for its two-step card (Board Ready two-step, Part 3); every other card there stays the owner's.
  settings: { title: 'Settings', what: 'It holds the club’s name, web address, contact email and logo.', who: 'owner' },
  billing: { title: PLAN_BILLING_TITLE, what: 'It holds the club’s plan, its subscription and how it’s paid.', who: 'owner' },
  auditLog: { title: 'Audit log', what: 'It records changes to who has access to the club’s board and what they can do.', who: 'owner' },
  members: { title: 'The board', what: MEMBERS_WHAT, who: 'grant' },
  membersLimited: {
    title: 'The board', what: MEMBERS_WHAT, who: 'wholeClub',
    instead: () => 'You can see who is on the club’s board under Organization › The board.',
  },
  // Club seats Stage 4, ruling 5: the Fields and permits holders open it too (Stage 3). A staff member or a treasurer can be given
  // the switch (the ask); a league admin or registrar can't (the server says so: no button).
  schedules: { title: 'Schedules', what: SCHEDULES_WHAT, who: 'fields' },
  // A member limited to some teams can't be given Fields and permits. Asking is the team's coaches' (they alone meet the booking line:
  // owner 2026-12-25), so the sentence says who, not "you".
  schedulesLimited: {
    title: 'Schedules', what: SCHEDULES_WHAT, who: 'fields',
    instead: () => 'A team’s coaches can ask for field time: they add the practice on the team’s page, and ask there if the club hasn’t given the team that time.',
  },
  calendar: { title: 'Calendar', what: 'It shows the games, practices and events of the programs you open.', who: 'grant' },
  organization: { title: 'Organization', what: 'It holds the club’s board, its venues and its settings.', who: 'grant' },
  // Club Communications Stage 1 (tab 4): a board seat whose switch is off is given it back by the owner (`grant`); staff and
  // volunteers have nobody to write to, so no switch gives it to them (`board`). Words: PLACE.notYoursWhat (one block).
  communications: { title: PLACE.name, what: PLACE.notYoursWhat, who: 'grant' },
  communicationsBoard: { title: PLACE.name, what: PLACE.notYoursWhat, who: 'board' },
  // Board Ready Stage 6 (ask 12 + note): a per-member access the owner can give anyone.
  sponsorships: { title: 'Sponsorships', what: SPONSORSHIPS_WHAT, who: 'grant' },
  // A member limited to some teams: never given to them (every sponsor and deal is the club's).
  sponsorshipsLimited: {
    title: 'Sponsorships', what: SPONSORSHIPS_WHAT, who: 'wholeClub',
    instead: () => 'Sponsors belong to the whole club. If you have one in mind for your team, tell the owner or an admin.',
  },
  // Board Ready Stage 3 (ruling 2). Words settled by the /marketing pass of 2026-12-09.
  people: { title: 'People', what: 'It lists everyone who helps run the club, with their roles and the documents the club keeps for them.', who: 'grant' },
  peopleLimited: { title: 'People', what: 'It lists everyone who helps run the club, with their roles and the documents the club keeps for them.', who: 'wholeClub' },
  // Board Ready Stage 5 Part 1: the club's own events, given in Manage member (a team limit doesn't bar it).
  events: { title: 'Events', what: 'It’s where the club keeps its own events: its banquet, its AGM and anything else.', who: 'grant' },
  // Club seats Stage 4, ruling 13: a tournament's pages for someone holding none of the tournament controls (decided by the
  // admin layout, on the server). Nothing of the tournament itself is named (legal MUST 9).
  tournaments: { title: 'Tournaments', what: 'It’s where the club runs its tournaments: teams, schedules, results and their payments.', who: 'grant' },
};

export const NOT_YOURS_WORDS = {
  /** The heading: "Families isn’t one of your pages". */
  heading: (title: string) => `${title} isn’t one of your pages`,
  /** The door home: "Back to Accounting". */
  back: (homeLabel: string) => `Back to ${homeLabel}`,
  /** A tournament-only workspace's admin home, for a member who can open nothing there yet (it IS their home). */
  nothingOpenTitle: 'Nothing here is open to you yet',
  /** A locked Overview row (A3): the chip names who opens it. */
  askChip: (ownerName: string | null) => (ownerName ? `Ask ${ownerName}` : 'Ask the owner'),
  /** …and its accessible name: "Plan & billing, the owner’s". */
  lockedRowLabel: (label: string) => `${label}, the owner’s`,
  /** Accounting › Teams for someone who cannot open Rep teams (A6). */
  teamsEmptyNoRepTeams: 'No teams yet. A team appears here once the club adds it in Rep teams. Ask the owner or an admin to add it.',
  teamsEmpty: 'No teams yet. A team appears here once the club adds it in Rep teams.',
  /** The Overview's quiet "Tournaments: none yet" row, for someone who cannot start one (A5). */
  tournamentStarterShort: 'The owner or an admin starts one',
};

/**
 * The screen's second sentence (Ask 6: "who opens it, by name"). The owner is named; the role of the person reading is
 * said in words ("can give a treasurer access"). With no named owner: "the club’s owner".
 */
export function notYoursWhoSentence(who: NotYoursWho, ownerName: string | null, viewerRole: OrgRole | string | null): string {
  const owner = ownerName ? `${ownerName} (owner)` : 'The club’s owner';
  switch (who) {
    case 'grant':
      // Club seats Stage 4, ruling 5 (the 12-19 member-access ruling): whoever manages members gives access too.
      return `${owner}, or anyone who manages members, can give ${viewerRole ? roleWithArticle(viewerRole) : 'you'} access.`;
    case 'owner':
      return ownerName ? `Only ${ownerName}, the owner, opens it.` : 'Only the club’s owner opens it.';
    case 'ownerOrAdmin':
      return `${owner} and ${ownerName ? 'the club’s' : 'its'} admins open it.`;
    case 'wholeClub':
      return 'It opens only for people who aren’t limited to certain teams.';
    case 'leagueDesk':
      return `${owner}, ${ownerName ? 'the club’s' : 'its'} admins, league admins and league registrars open it.`;
    case 'board':
      return `${owner} and the people on the club’s board open it.`;
    case 'fields':
      return `${owner}, ${ownerName ? 'the club’s' : 'its'} admins and the people who hold Fields and permits open it.`;
  }
}

/** The wall's whole text under its heading: what the page is, who opens it, and (closed on purpose) what to do instead. */
export function notYoursText(page: NotYoursPage, ownerName: string | null, viewerRole: OrgRole | string | null): string {
  const w = NOT_YOURS_PAGES[page];
  return [w.what, notYoursWhoSentence(w.who, ownerName, viewerRole), w.instead?.(ownerName)].filter(Boolean).join(' ');
}

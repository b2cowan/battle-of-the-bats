/**
 * CLUB COMMUNICATIONS — WHO HAS THE PLACE, AND WHICH FAMILY WINDOW THEY USE (Stage 1, Session 2). PURE and client-safe:
 * the sidebar, the bar, the page's layout and every family route ask the same answers, so a hidden row never decides
 * anything a route would not.
 *
 * Rulings: direction 4 (sending no longer needs the Families book), Stage 1 asks 2, 3, 5, 13; legal §2c (the club door
 * admits the owner and admins ONLY — owner 2026-11-17: a staff member, league admin or registrar who holds the book loses
 * the club-wide send); owner 2026-11-17: a league seat keeps the place between seasons (the list stays, New email is
 * absent until a season is under way). Session 3 widened `opensCommunications` to the coach-only and board-only seats (`facts.seat`).
 *
 * The colleague half (coach and board mail) is `seatOf` in `club-group-email-rules.ts`; this file never decides it.
 */
import { canOpenModule } from './member-access';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { isLevelLead, seatOf, type Seat, type StoredKind } from './club-group-email-rules';
import { runsEveryLevel, runsSomeLevel } from './club-team-access';
import { holdsWebsiteByGrant } from './club-switches';
import { opensPeople } from './club-people-access';
import type { Capability } from './roles';
import type { OrgRole } from './types';
import { isUuid } from './utils';
import type { EmailLogFilter } from './families-emails-log';

export interface PlaceFacts {
  role: OrgRole;
  /** module_communications (ruling 11, ask 5): off = no place and no group email from any screen. */
  switchOn: boolean;
  /** Limited to some rep team groups: no place in Stage 1, as Families refuses them. */
  teamLimited: boolean;
  tournamentOnly: boolean;
  /** The plan carries Families (the club door's audiences are read from the Families book). */
  planFamilies: boolean;
  /** The person runs the house league here: the plan carries it AND they may open it (the season door's own rule). */
  runsLeague: boolean;
  /** The person may open the Families book (the grant and not team-limited): "Families from a list" and one-family rows. */
  holdsBook: boolean;
  /** The coach and board groups this person may write to (`seatOf`, the one answer the colleague routes ask too). Since
   *  Team Structure Stage 2b it also says which levels they may email (`seat.levels`): a LEVEL LEAD's own, rechecked by the
   *  server on every request. */
  seat: Seat;
}

/**
 * Which family window "To families" opens: the club's (owner, admin), a season's own (a league seat, ask 2), or — Team
 * Structure Stage 2b — a LEVEL's (a lead: their own level's families only, no other audience, no one-family send).
 */
type FamilyDoor = 'club' | 'season' | 'level' | null;

const LEAGUE_DESK: readonly OrgRole[] = ['owner', 'admin', 'league_admin', 'league_registrar'];

/** The person's group-email switch, as every door reads it: on, and not limited to some rep team groups. */
function emailSwitchOn(f: Pick<PlaceFacts, 'switchOn' | 'teamLimited' | 'tournamentOnly'>): boolean {
  return f.switchOn && !f.teamLimited && !f.tournamentOnly;
}

export function familyDoor(f: PlaceFacts): FamilyDoor {
  // A lead is limited, so the switch rule below refuses them; their door is the seat's own answer (`seatOf`: limited, runs
  // their levels, the switch on, the plan carries Families and Rep teams).
  if (isLevelLead(f.seat)) return 'level';
  if (!emailSwitchOn(f)) return null;
  if ((f.role === 'owner' || f.role === 'admin') && f.planFamilies) return 'club';
  if (LEAGUE_DESK.includes(f.role) && f.runsLeague) return 'season';
  // ⚖ Website and announcements (Club seats Stage 3, ruling 4, owner 2026-12-21): the switch alone opens the club's window for the
  // every-family email, on a plan that carries Families, whatever the Public site is set to. A league seat that runs the
  // house league keeps its season door above and reaches the club's window through `websiteDoorOpen`.
  if (websiteDoorOpen(f)) return 'club';
  return null;
}

/**
 * ⚖ May this member send the EVERY-FAMILY email by the Website and announcements switch (Club seats Stage 3, ruling 4)? The
 * Communications switch on, not tournament-only, the plan carries Families, and the switch held by grant (owner and admin pass
 * by role at the club door and need no grant). It admits "Every family" and nothing else: the club's window refuses every other
 * audience of them (`clubWindowKinds`), and what they read is counts, never names (`WebsiteLogReader`).
 */
export function websiteDoorOpen(f: PlaceFacts): boolean {
  return emailSwitchOn(f) && !!f.seat.website && f.planFamilies && f.role !== 'owner' && f.role !== 'admin';
}

/**
 * Which audiences the club's family window offers this person: every one for the owner and admins (the club door), "Every
 * family" alone for a Website and announcements holder, and a level lead's own level is their own door (`level`). Null: not
 * the club's window. The browser's buttons and the server's route ask this same answer.
 */
export function clubWindowKinds(f: PlaceFacts): 'all' | 'every' | null {
  if (emailSwitchOn(f) && (f.role === 'owner' || f.role === 'admin') && f.planFamilies) return 'all';
  return websiteDoorOpen(f) ? 'every' : null;
}

/** May this person email a season's families from the season's own screens (its tab, Registrations, its owing list)? */
export function seasonDoorOpen(f: PlaceFacts): boolean {
  return emailSwitchOn(f) && LEAGUE_DESK.includes(f.role) && f.runsLeague;
}

/** The place is open to a seat that may write to families, to coaches or to the board (Session 3: the treasurer and a coach-only seat). */
export function opensCommunications(f: PlaceFacts): boolean {
  return familyDoor(f) !== null || f.seat.any;
}

/**
 * Which family emails the list may show this reader (legal §2c "what each seat may read"):
 *   · 'all'    — owner and admins: every family email; a one-family message only with the book (ask 13);
 *   · 'league' — a league seat: every email to a house-league season, every "Every family" email (no names, ask 4), and a
 *                one-family message only when it was sent from a season.
 *   · 'website' — a Website and announcements holder (Club seats Stage 3, ruling 4): the club's "Every family" emails, by anyone,
 *                as counts with no family named; never a one-family message, never a season's, a team's or a list's.
 *   · 'level'  — a level lead (Stage 2b, call 2): the family emails to their own levels' teams, by anyone, as counts with
 *                no family named; never a one-family message. Which teams are "theirs" is the server's read (the log reader).
 */
export type FamilyReader = { scope: 'all'; oneFamily: boolean } | { scope: 'league' } | { scope: 'level' } | { scope: 'website' };
export function familyReader(f: PlaceFacts): FamilyReader | null {
  if (isLevelLead(f.seat)) return { scope: 'level' };
  if (!emailSwitchOn(f)) return null;
  if (f.role === 'owner' || f.role === 'admin') return { scope: 'all', oneFamily: f.holdsBook };
  if (LEAGUE_DESK.includes(f.role) && f.runsLeague) return { scope: 'league' };
  // ⚖ Ruling 4: the website's holder reads the club's EVERY-FAMILY emails only, as counts with no family named, never a
  // one-family message and never a coach or board email.
  if (websiteDoorOpen(f)) return { scope: 'website' };
  return null;
}

/** The facts, from a member and their club — the one way the server and the browser build them. */
export function placeFacts(
  member: {
    role: OrgRole; capabilities: Record<string, boolean> | null; limited: boolean;
    /** Stage 2b: runs the levels they are limited to (`runsSomeLevel`). */
    runsLevel?: boolean;
    /** Club seats Stage 3, ruling 11: no level limit and runs every level (`runsEveryLevel`, lib/club-team-access.ts). */
    runsEvery?: boolean;
    /** Their levels as read on this request. The browser's copy (from its own context) only draws; every route asks the
     *  server's read again before anything is counted or sent. */
    ledLevelIds?: readonly string[];
  },
  org: EntitlementOrg,
): PlaceFacts {
  const can = (cap: Capability) => canOpenModule(member, org, cap);
  const planFamilies = hasModuleEntitlement(org, 'module_families');
  return {
    role: member.role,
    switchOn: can('module_communications'),
    teamLimited: member.limited,
    tournamentOnly: isTournamentOnlyWorkspace(org),
    planFamilies,
    runsLeague: can('module_house_league'),
    holdsBook: can('module_families') && !member.limited,
    seat: seatOf({
      role: member.role, switchOn: can('module_communications'), teamLimited: member.limited, tournamentOnly: isTournamentOnlyWorkspace(org),
      planRep: hasModuleEntitlement(org, 'module_rep_teams'), planLeague: hasModuleEntitlement(org, 'module_house_league'),
      leagueModule: can('module_house_league'),
      runsLevel: !!member.runsLevel, planFamilies, repModule: can('module_rep_teams'), ledLevelIds: member.ledLevelIds ?? [],
      opensPeople: opensPeople(member, org),
      // Club seats Stage 3 (owner 2026-12-21): runs every level (ruling 11) and the Website and announcements switch (ruling 4).
      // The website rule never reads module_public_site: turning the Public site off does not take the every-family email.
      runsEveryLevel: !!member.runsEvery,
      websiteHolder: holdsWebsiteByGrant({ role: member.role, capabilities: member.capabilities, limited: member.limited }),
    }),
  };
}

/**
 * The facts for a member as they are read on THIS request (the server's `AuthContextWithRole`, or the browser's copy of the
 * same fields) — the one builder the routes, the page's layout and the browser all use. A level lead's levels are their limit
 * as read now (legal condition 3); the browser's copy only ever draws, and every route asks the server's again.
 */
export function memberPlaceFacts(
  member: { role: OrgRole; capabilities: Record<string, boolean> | null; repGroupIds: readonly string[] | null; runsRepGroups: boolean },
  org: EntitlementOrg,
): PlaceFacts {
  return placeFacts({
    role: member.role, capabilities: member.capabilities, limited: !!member.repGroupIds,
    runsLevel: runsSomeLevel(member), runsEvery: runsEveryLevel(member), ledLevelIds: member.repGroupIds ?? [],
  }, org);
}

// ── Communications' Filter (owner 2026-11-20) ────────────────────────────────────────────────────────────────────────
/**
 * The Filter's ticks (owner 2026-11-20: the toolbar's one Filter button, not a form dropdown). Within a group the ticks
 * are OR; the two groups are AND, as every Filter in the product. An empty group narrows nothing. A season is a family
 * email's, so a season ticked leaves no coach or board email (they have none).
 */
export type CommsKind = 'families' | StoredKind;
export interface CommsFilter { kinds: readonly CommsKind[]; seasons: readonly string[] }
export const commsFilterOff = (f: CommsFilter) => f.kinds.length === 0 && f.seasons.length === 0;

/** 'people': People's "Email everyone who needs a document" (Board Ready Stage 3), read here by its sender and People openers. */
const COMMS_KINDS: readonly CommsKind[] = ['families', 'coaches', 'board', 'people'];
/** More seasons than a club could have emailed is a malformed request, not a filter; the rest are dropped. */
const MAX_FILTER_SEASONS = 100;
/** The list's address → the ticks: `who=families,coaches,board&season=<id>,<id>`. An unknown word or a malformed id is dropped. */
export function commsFilterOf(params: URLSearchParams): CommsFilter {
  const list = (key: string) => (params.get(key) ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const kinds = COMMS_KINDS.filter(k => list('who').includes(k));
  const seasons = [...new Set(list('season').filter(isUuid))].slice(0, MAX_FILTER_SEASONS);
  return { kinds, seasons };
}

/** The family read under the Filter: absent when the kinds ticked leave families out. */
export function familyFilter(f: CommsFilter): EmailLogFilter | null {
  if (f.kinds.length > 0 && !f.kinds.includes('families')) return null;
  return f.seasons.length > 0 ? { seasonIds: f.seasons } : 'all';
}
/** The coach, board and People read under the Filter: absent when a season is ticked (theirs have none) or only families are.
 *  'all' = no kind ticked; otherwise the kinds ticked (three kinds no longer fit "one, or all"). */
export function colleagueFilter(f: CommsFilter): readonly StoredKind[] | 'all' | null {
  if (f.seasons.length > 0) return null;
  if (f.kinds.length === 0) return 'all';
  const picked = f.kinds.filter((k): k is StoredKind => k !== 'families');
  return picked.length > 0 ? picked : null;
}

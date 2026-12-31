import { hasCapability, ROLE_DEFAULTS, type Capability } from './roles';
import { volunteerJobOf } from './volunteer-jobs';
import { VOLUNTEER_OPENS } from './volunteer-words';
import {
  PROGRAM_MODULES_BEYOND_TOURNAMENTS, hasModuleEntitlement, isTournamentOnlyWorkspace, planCarriesModule, type EntitlementOrg,
} from './module-entitlements';
import { looksAfterFields, looksAfterWebsite, switchOfferedTo } from './club-switches';
import { opensClubPhotos } from './club-photos-access';
import { eventsOpen } from './events-open';
import type { OrgRole } from './types';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { isTournamentTier } from './billing-urls';

/**
 * WHAT A MEMBER CAN OPEN — the one computation (Club Tier Stage 1, plan §4A A13 / J10-024).
 *
 * Two questions decide whether a person can open a program, and every gate in the product asks
 * both: does the PERSON hold it (their role's default, or a per-member override — `hasCapability`)
 * and does the ORG carry it (the plan or an add-on, and not cancelled —
 * `hasModuleEntitlement`). `canOpenModule` is that pair, named once. The Members screen's
 * "What they can open" rows are computed from `canOpenModule` too, so a screen and the server can
 * never disagree about the same person (tests/unit/member-access.test.ts proves it across every
 * role × plan × override).
 *
 * Client-safe: no server imports. The server half (which roles an org may hand out, which reads
 * the database) lives in lib/board-roles.ts.
 */

export type MemberAccessInput = {
  role: OrgRole;
  capabilities: Record<string, boolean> | null;
};

/** The roles a team-group limit never narrows. ONE list — the server's auth (lib/api-auth.ts re-exports it), the
 *  club-money recipients and the Members screen. Client-safe here so the screen and the server can't disagree. */
export const GROUP_UNSCOPED_ROLES: readonly OrgRole[] = ['owner', 'admin', 'treasurer'];

/**
 * ⚖ "LIMITED TO SOME LEVELS" IS ONE RULE (Team Structure Stage 3a, walk §624 call 2; `organization_members.limited_to_levels`,
 * mig 605). The club SETS it on the person; the level rows say which levels. Limited = the fact is not false (true, or a read
 * that failed or found nothing: `null`/`undefined`) OR the person has any level row. Either one narrows and neither widens,
 * so a limited person with no levels left sees NO teams, never every team, and rows written without the fact still limit.
 * Never for owner, admin or treasurer (`GROUP_UNSCOPED_ROLES`): ask that first, as every caller does.
 */
export function isLimitedToLevels(fact: boolean | null | undefined, levelRowCount: number): boolean {
  return fact !== false || levelRowCount > 0;
}

/** A member's level limit as access reads it (Team Structure Stage 3a). `groupIds` may be EMPTY while `limited`: NO teams.
 *  `runs` (Run the teams) is false unless limited. */
export type LevelLimit = { limited: boolean; groupIds: string[]; runs: boolean };

/**
 * The decision `readLevelLimit` (lib/api-auth.ts) makes from its two reads, kept pure so it is tested without a database.
 * `fact`: the member row's read of `limited_to_levels` and `runs_rep_groups` (`failed` when the read errored). A failed fact
 * read is limited, NO levels, Look only — never "unlimited", never an error. (A failed read of the rows throws, in the caller.)
 */
export function levelLimitFrom(
  fact: { failed: boolean; limited_to_levels?: boolean | null; runs_rep_groups?: boolean | null },
  groupIds: string[],
): LevelLimit {
  if (fact.failed) return { limited: true, groupIds: [], runs: false };
  if (!isLimitedToLevels(fact.limited_to_levels, groupIds.length)) return { limited: false, groupIds: [], runs: false };
  return { limited: true, groupIds, runs: fact.runs_rep_groups === true };
}

/**
 * ⚖ RUNS EVERY LEVEL (Club seats Stage 3, rulings 3 and 11 + the owner's 3A ruling 2026-12-21, "in access, no db change"):
 * an UNLIMITED member who holds the `runs_every_level` access key AND Rep teams runs every level's teams. Never a coach, and
 * never owner, admin or treasurer (the membership read answers those before asking this). A limited member's Run is the
 * row's (`runs_rep_groups`), never this key. The membership read folds the answer into `runsRepGroups`.
 */
export function runsEveryLevelGrant(role: OrgRole, capabilities: Record<string, boolean> | null): boolean {
  // Never a volunteer (`official`): Manage offers them no programs (/review 2026-12-21). An unknown role has no defaults.
  if (role === 'coach' || role === 'official' || GROUP_UNSCOPED_ROLES.includes(role) || !Object.hasOwn(ROLE_DEFAULTS, role)) return false;
  return hasCapability(role, capabilities, 'runs_every_level') && hasCapability(role, capabilities, 'module_rep_teams');
}

/** The member-row columns a role change INTO owner, admin or treasurer clears in the SAME update: the database refuses
 *  either one on those roles (mig 605's CHECKs), so a path that forgets fails instead of saving a limit nobody keeps. */
export const LEVEL_LIMIT_CLEARED = { limited_to_levels: false, runs_rep_groups: false } as const;

/**
 * ⚖ "LIMITED TO SOME TOURNAMENTS" IS ONE RULE (Club Website Stage 8 follow-ups, owner 2026-12-12 and 2026-12-18;
 * `organization_members.limited_to_tournaments`, mig 665). The club SETS it on the person; the assignment rows say which
 * tournaments. Limited = the fact is not false (true, or a read that failed or found nothing) OR the person has any
 * assignment row. Either one narrows and neither widens, so a limited person whose last tournament was deleted reaches NO
 * tournament, never every one. Never for an owner: ask that first, as every caller does. Unlike the level limit, admin and
 * treasurer CAN carry it. The database's `can_access_tournament` reads the same rule.
 */
export function isLimitedToTournaments(fact: boolean | null | undefined, tournamentRowCount: number): boolean {
  return fact !== false || tournamentRowCount > 0;
}

/**
 * The tournaments a member may reach, from the two reads (kept pure so it is tested without a database): `null` = every
 * tournament; `[]` = limited, NONE. A failed fact read is limited to the rows read (fails closed).
 */
export function tournamentLimitFrom(
  role: OrgRole,
  fact: { failed: boolean; limited_to_tournaments?: boolean | null },
  tournamentIds: string[],
): string[] | null {
  if (role === 'owner') return null;
  if (fact.failed) return tournamentIds;
  return isLimitedToTournaments(fact.limited_to_tournaments, tournamentIds.length) ? tournamentIds : null;
}

/** The member-row column a role change INTO owner clears in the SAME update: the database refuses it on an owner (mig
 *  665's CHECK), so a path that forgets fails instead of saving a limit nobody keeps. */
export const TOURNAMENT_LIMIT_CLEARED = { limited_to_tournaments: false } as const;

/** The Members screen's words for a tournament limit (owner ruling 2026-12-18): the Access window's two choices, and the
 *  line for someone limited to none (on the list and in the window). */
export const TOURNAMENT_LIMIT_WORDS = {
  every: 'Every tournament',
  onlyTicked: 'Only the ones ticked',
  none: 'No tournaments yet',
  noneHint: 'No tournaments yet. Tick one to let them in.',
  noneToTick: 'No tournaments yet. Once your club makes one, tick it here to let them in.',
  only: (n: number) => `Only ${n} tournament${n === 1 ? '' : 's'}.`,
} as const;

/**
 * ⚖ Families is never given to a member limited to some teams (Club Tier Stage 5a, Ask 12): a family's record spans every
 * team its children play on. A limit binds only a role that can carry one. The Members grant refuses it on the server
 * (app/api/admin/members/[memberId]/route.ts) and the Members screen says why on the row (Stage 5b).
 */
export function familiesBarredFor(role: OrgRole, limited: boolean): boolean {
  return limited && !GROUP_UNSCOPED_ROLES.includes(role);
}

/**
 * ⚖ THE PROGRAMS NEVER GIVEN TO A MEMBER LIMITED TO SOME TEAMS — one list: Families (Club Tier Stage 5a, Ask 12),
 * Sponsorships (Board Ready Stage 6), and Accounting and Members (Team Structure Stage 2a, ruling aa, 2026-12-04: the
 * club's books and bank, and every member's address, are the whole club's; a club that wants a level treasurer makes
 * them a treasurer), and the two switches of Club seats Stage 3 (rulings 3, owner 2026-12-21: Fields and permits and
 * Website and announcements reach every venue, every booking and every family in the club).
 * The member PATCH refuses each in both directions (granting it to a limited member, limiting a member
 * who holds it), and Manage member says why on the row and offers no "On".
 * ⚖ People LEFT this list at Club seats Stage 3 (ruling 2, owner 2026-12-21, which changes Board Ready Stage 3's ruling 2 of
 * 2026-12-09): a limited member who holds People reads their own levels' coaches only, decided on the server for every
 * People door (lib/club-people-scope.ts). Its saved files left `LIMIT_BARRED_CAPS` with it (off by default, given in Manage).
 */
export const LIMIT_BARRED_PROGRAMS: readonly Capability[] = [
  'module_accounting', 'module_sponsorships', 'module_families', 'module_members',
  'fields_permits', 'website_announcements',
];

export function programBarredFor(module: Capability, role: OrgRole, limited: boolean): boolean {
  return LIMIT_BARRED_PROGRAMS.includes(module) && familiesBarredFor(role, limited);
}

/** Everything a limited member never holds: the barred programs and the Members screen's own power (inviting, changing
 *  roles and access club-wide — /review 2026-12-04: Members off but `manage_members` on still opened the member routes). */
export const LIMIT_BARRED_CAPS: readonly Capability[] = [...LIMIT_BARRED_PROGRAMS, 'manage_members'];

/**
 * A limited member's capabilities AS THE GATES READ THEM (Team Structure Stage 2a, ruling aa, enforced where a program
 * OPENS, not only where it is granted): every barred capability reads Off, whatever the stored row says — so a grant made
 * before the bar, by a seed, or by any path that writes capabilities never opens Accounting or Members to them. Applied by
 * the two membership reads every gate uses (`getAuthContextWithRole`, `requireCapability`). The stored row is untouched.
 */
export function capabilitiesForLimited(capabilities: Record<string, boolean> | null): Record<string, boolean> {
  return { ...(capabilities ?? {}), ...Object.fromEntries(LIMIT_BARRED_CAPS.map(c => [c, false])) };
}

/** THE gate. Role default + override, AND the org's plan. Every module gate means exactly this. */
export function canOpenModule(member: MemberAccessInput, org: EntitlementOrg, cap: Capability): boolean {
  return hasCapability(member.role, member.capabilities, cap) && hasModuleEntitlement(org, cap);
}

/**
 * The club ↔ team money loop — allocations to teams, their installments, and coaches' payment
 * requests — is open to someone who can open Rep Teams OR Accounting, on an org that runs rep teams.
 *
 * ⚖ Ruling D8 + Ask 1 (2026-09-25): the treasurer runs the club's books, and "the allocation loop
 * needs" a read of the teams — which means these money records, inside Accounting, without a Rep
 * Teams door. Every route that uses this keeps its OWN role check for writes (who may mark an
 * installment paid, who may approve a request); this decides only who may reach the loop at all.
 * Before it, those routes asked for Rep Teams alone, so their `owner | treasurer` write rules were
 * owner-only in practice (B02, C03).
 */
export function canOpenRepMoney(member: MemberAccessInput, org: EntitlementOrg): boolean {
  if (!hasModuleEntitlement(org, 'module_rep_teams')) return false;
  return canOpenModule(member, org, 'module_rep_teams') || canOpenModule(member, org, 'module_accounting');
}

/**
 * WHO MAY MOVE CLUB MONEY — one rule for every club money write (⚖ Club Tier Stage 3a, Ask 1, owner
 * 2026-09-30): whoever holds the club's ACCOUNTING — the owner, the treasurer, or an admin with
 * Accounting (and anyone the owner has granted Accounting). Record received, confirm a coach's
 * "sent", undo, approve, decline, reverse, send reminders, ledger entries, transfers, payees and a
 * new allocation all ask THIS, never a role list.
 *
 * Before it the writes disagreed (C08): approve = owner/treasurer/admin, mark paid = owner/treasurer,
 * reminders = owner/admin (so the treasurer who runs the loop couldn't send one), and a coach with
 * money access posted straight to the club's General ledger. `canOpenRepMoney` stays the rule for
 * REACHING the allocation loop; this is the rule for moving money in it.
 *
 * ⚠ A coach never passes it: coaching staff hold `role = 'coach'` with no capabilities, and a coach's
 * own money move is "sent", which writes nothing to the club's books.
 */
export function canMoveClubMoney(member: MemberAccessInput, org: EntitlementOrg): boolean {
  return canOpenModule(member, org, 'module_accounting');
}

/** The programs a member can be given, in the order the Members screen lists them (specimen 5). */
export const MEMBER_PROGRAMS: readonly { module: Capability; label: string }[] = [
  { module: 'module_rep_teams', label: 'Rep teams' },
  { module: 'module_accounting', label: 'Accounting' },
  // Board Ready Stage 6 (round 2 tab 3, owner 2026-11-22): after Accounting, beside the other money program.
  { module: 'module_sponsorships', label: 'Sponsorships' },
  { module: 'module_families', label: 'Families' },
  // Board Ready Stage 3 (ruling 2, drawing tab 1): after Families. Its fold holds "Open saved files" (ManageMemberDialog).
  { module: 'module_people', label: 'People' },
  // Club Communications Stage 1 (ruling 11): the place's on/off, and every group email's, from every screen. Listed with the
  // programs (it was folded under Tournaments, where it switched nothing). Not on a tournament-only plan (no club side).
  { module: 'module_communications', label: 'Communications' },
  { module: 'module_public_site', label: 'Public site' },
  // Club seats Stage 3 (rulings 3 and 10, the drawing's Manage tab): the two switches, after Public site. Not programs (no
  // plan carries the key): listed only for a role that can be given them (`switchRowFor`), decided by lib/club-switches.ts.
  { module: 'fields_permits', label: 'Fields and permits' },
  { module: 'website_announcements', label: 'Website and announcements' },
  { module: 'module_house_league', label: 'House league' },
  // Board Ready Stage 5 (round 1 ask 1, Part 1 ask 12): after House league, as in Programs. The invite sentences
  // (`roleOpensSentence`) don't name it while it is held (lib/events-open.ts). They are not plan-aware, and need not be: every
  // plan that carries house league (the only plans with a league admin or registrar) carries Events too.
  { module: 'module_events', label: 'Events' },
  { module: 'module_tournaments', label: 'Tournaments' },
  { module: 'module_members', label: 'Members' },
];

export type ProgramAccess = {
  module: Capability;
  label: string;
  /** Does the member's ROLE open it by default? (The owner opens everything.) */
  roleDefault: boolean;
  /**
   * A per-member change from the role's default — 'on' (granted), 'off' (removed) — or null when
   * the member runs on the default. An override that merely restates the default is not a change.
   * This is the specimen-5 chip ("+ Families", "– Accounting").
   */
  override: 'on' | 'off' | null;
  /** The answer the gate gives — `canOpenModule`, never recomputed. */
  canOpen: boolean;
};

/**
 * "What they can open": one row per program the org's plan CARRIES (a program the plan does not
 * carry is not offered, so it is not listed). On a cancelled org the rows remain and every
 * `canOpen` is false — the plan still carries them; the account is what is closed.
 */
const COMMUNICATIONS_SEATS: readonly OrgRole[] = ['owner', 'admin', 'league_admin', 'league_registrar', 'treasurer'];

/** The two switches' keys (Club seats Stage 3). */
export const SEAT_SWITCHES: readonly Capability[] = ['fields_permits', 'website_announcements'];

/**
 * Is a switch's row listed for this member? Never for owner or admin (they hold both by role; a row they could turn Off
 * would switch nothing) or a coach. Fields and permits is LISTED for a league admin or registrar so Manage can say why it
 * can't be given (`switchBarredForRole`). Fields rides a club side (not tournament-only); the website rides the Public site.
 */
function switchRowFor(member: MemberAccessInput, org: EntitlementOrg, cap: Capability): boolean {
  if (member.role === 'owner' || member.role === 'admin' || member.role === 'coach') return false;
  if (cap === 'fields_permits') return !isTournamentOnlyWorkspace(org);
  return planCarriesModule(org, 'module_public_site');
}

/** May the switch open anything on this org right now (not suspended, the plan carries what it rides)? */
function switchEntitled(org: EntitlementOrg, cap: Capability): boolean {
  if (cap === 'website_announcements') return hasModuleEntitlement(org, 'module_public_site');
  return PROGRAM_MODULES_BEYOND_TOURNAMENTS.some(m => hasModuleEntitlement(org, m));
}

/** Fields and permits can't be given to a league admin or registrar (owner 2026-12-21, 3A): Manage's row says so. */
export function switchBarredForRole(role: OrgRole, cap: Capability): boolean {
  return (SEAT_SWITCHES as readonly string[]).includes(cap)
    && !switchOfferedTo(role, cap as 'fields_permits' | 'website_announcements')
    && role !== 'owner' && role !== 'admin';
}

export function whatTheyCanOpen(
  member: MemberAccessInput,
  org: EntitlementOrg,
  /** `limited`: the member is limited to some levels (Team Structure Stage 2). Staff so limited is a level lead, who emails
   *  their own levels only with this switch on, so the row must be offered to them (walk §628 A1). */
  opts?: { limited?: boolean },
): ProgramAccess[] {
  const limited = opts?.limited === true;
  // The switch over the board is named as its place is: "The board" at a club, "Members" on a Tournament plan (Club seats Stage 5).
  const boardWord = membersLabel(org);
  return MEMBER_PROGRAMS
    // Communications is a board seat's switch (asks 5, 16): staff, a volunteer or a coach has nobody to write to, so the
    // row would switch nothing (/review 2026-11-17) — except staff limited to some levels, who write to their own levels
    // (Stage 2b, call 1), and (Club seats Stage 3, ruling 11) a member who runs every level or holds Website and
    // announcements, who write to every level's or every family. Never on a tournament-only plan.
    .filter(p => {
      if ((SEAT_SWITCHES as readonly string[]).includes(p.module)) return switchRowFor(member, org, p.module);
      if (!planCarriesModule(org, p.module)) return false;
      if (p.module !== 'module_communications') return true;
      if (isTournamentOnlyWorkspace(org)) return false;
      return COMMUNICATIONS_SEATS.includes(member.role)
        || (member.role === 'staff' && limited)
        || writesWithoutASeat(member, limited);
    })
    .map(p => {
      const roleDefault = member.role === 'owner' || ROLE_DEFAULTS[member.role]?.has(p.module) === true;
      const explicit = member.role === 'owner' ? undefined : member.capabilities?.[p.module];
      const override: ProgramAccess['override'] =
        explicit === undefined || explicit === roleDefault ? null : explicit ? 'on' : 'off';
      const canOpen = p.module === 'fields_permits'
        ? switchEntitled(org, p.module) && looksAfterFields({ ...member, limited })
        : p.module === 'website_announcements'
          ? switchEntitled(org, p.module) && looksAfterWebsite({ ...member, limited })
          : canOpenModule(member, org, p.module);
      return { module: p.module, label: p.module === 'module_members' ? boardWord : p.label, roleDefault, override, canOpen };
    });
}

/**
 * ⚖ Club seats Stage 3, ruling 11: a member below the board's seats who still writes to families — one who runs every level
 * (no level limit, "Run the teams" under "Every level", Rep teams) or who holds Website and announcements. Their
 * Communications row is offered, as a level lead's is. The send's own rule is `seatOf` (lib/club-group-email-rules.ts).
 */
export function writesWithoutASeat(member: MemberAccessInput, limited: boolean): boolean {
  if (limited || COMMUNICATIONS_SEATS.includes(member.role) || member.role === 'coach') return false;
  return runsEveryLevelGrant(member.role, member.capabilities) || looksAfterWebsite({ ...member, limited });
}

/**
 * The sentences a member is emailed when their access changes (J10-020): their new role, and the
 * programs they can now — or can no longer — open. Derived from `whatTheyCanOpen` on both sides, so
 * it names exactly the doors the gates open and close. Empty when nothing they can open changed.
 */
export function describeAccessChange(
  before: MemberAccessInput,
  after: MemberAccessInput,
  org: EntitlementOrg,
  /**
   * `photosOn` is the server's photo switch (`clubPhotosOn()`, an env var the browser never sees). Only the member route passes
   * it; the Members window reads this for whether an email goes at all, which the switch never changes.
   * `limited`: whether the member is limited to some levels BEFORE and AFTER the change (Team Structure walk §628 A1 /
   * `/review` 2026-12-06). Staff so limited is a level lead, who has a Communications row only while limited, so a diff that is
   * blind to it said nothing when the owner turned their switch on or off. Omitted = not limited on either side.
   */
  opts: { photosOn?: boolean; limited?: { before: boolean; after: boolean } } = {},
): string[] {
  const lines: string[] = [];
  if (before.role !== after.role) {
    lines.push(`Your role is now ${roleLabel(after.role)} (it was ${roleLabel(before.role)}).`);
  }
  const wasRows = whatTheyCanOpen(before, org, { limited: opts.limited?.before });
  const was = new Map(wasRows.map(r => [r.module, r.canOpen]));
  const now = whatTheyCanOpen(after, org, { limited: opts.limited?.after });
  const nowOpen = new Map(now.map(r => [r.module, r.canOpen]));
  const gained = now.filter(r => r.canOpen && !was.get(r.module)).map(r => r.label);
  // A row can leave the list altogether (Communications has no row for a coach), so "lost" is read from the BEFORE list:
  // open before and not open now, whether the row is Off or gone.
  const lost = wasRows.filter(r => r.canOpen && !nowOpen.get(r.module)).map(r => r.label);
  // Public site off, News and Photos still held: the person still opens Photos, under Public site (lib/club-photos-access.ts),
  // so "no longer open Public site" would be untrue. Words only; who opens what is unchanged.
  const publicSiteLost = lost.includes(PUBLIC_SITE_LABEL);
  const photosStay = publicSiteLost && opts.photosOn === true && opensClubPhotos(after, org);
  const photosStillOpen = photosStay && opensClubPhotos(before, org);
  const lostLabels = photosStay ? lost.filter(l => l !== PUBLIC_SITE_LABEL) : lost;
  if (gained.length) lines.push(`You can now open ${listOf(gained)}.`);
  if (lostLabels.length) lines.push(`You can no longer open ${listOf(lostLabels)}.`);
  if (photosStay) {
    lines.push(photosStillOpen
      ? 'You can no longer open the site editor. You can still open Photos, under Public site.'
      : 'You can no longer open the site editor. You can now open Photos, under Public site.');
  }
  return lines;
}

const PUBLIC_SITE_LABEL = MEMBER_PROGRAMS.find(p => p.module === 'module_public_site')!.label;

function listOf(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Owner-only powers (J10-022). Plan & billing and organization settings stay with the owner: they
 * are never offered as a grant, and the member PATCH refuses a body that tries to grant one.
 * (Delegating billing, 2026-10-28, was taken back 2026-10-29: money stays with the owner.)
 * (The owner short-circuit in `hasCapability` is what gives the owner these; no role default does.)
 */
export const OWNER_ONLY_CAPABILITIES: readonly Capability[] = ['billing', 'org_settings'];

export function isOwnerOnlyCapability(cap: string): boolean {
  return (OWNER_ONLY_CAPABILITIES as readonly string[]).includes(cap);
}

// ─── Roles, as the Members screen and the invitee read them ──────────────────────────────────

/**
 * Which section of the Members screen a row belongs to (specimen 5, Ask 6). The board runs the
 * club; scorekeepers are game-day volunteers; coaching staff are the capability-less plumbing rows
 * every staff invite writes (2026-08-16) and are managed on each team's staff page, never here.
 */
export type MemberSection = 'board' | 'scorekeepers' | 'coaching_staff';

export function memberSection(role: OrgRole | string): MemberSection {
  if (role === 'official') return 'scorekeepers';
  if (role === 'coach') return 'coaching_staff';
  return 'board';
}

/** The role's name as the product shows it (screens, the invitation card, the accept page). */
export const ROLE_LABEL: Record<OrgRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  staff: 'Staff',
  // "Volunteer" (/marketing 2026-10-07, Stage 6 A26): the role is named for both jobs. "Scorekeeper" and
  // "Gate" are its two JOB names (lib/volunteer-words.ts), never the role's.
  official: 'Volunteer',
  league_admin: 'League admin',
  league_registrar: 'League registrar',
  treasurer: 'Treasurer',
  coach: 'Coach',
};

/**
 * The role as a noun inside an email sentence ("…as a treasurer"). ONE table for the invite, the
 * resend and the added-to-org mails — the resend built its own and called a treasurer a
 * "team treasurer" (J10-005).
 * Each is `ROLE_LABEL` in a sentence's lower case (Stage 13b B2, F-A1-2: the email said "administrator" and
 * "league administrator" while every screen says Admin and League admin). Staff alone adds "member", because
 * "as a staff" is not a sentence.
 */
export const ROLE_EMAIL_LABEL: Record<OrgRole, string> = {
  owner: 'owner',
  admin: 'admin',
  staff: 'staff member',
  official: 'volunteer',
  league_admin: 'league admin',
  league_registrar: 'league registrar',
  treasurer: 'treasurer',
  coach: 'coach',
};

/**
 * What the people page is called, by the kind of organization it belongs to.
 *   - A club: "The board" (Club seats Stage 2, ruling 2, owner 2026-12-19), the SAME name as the read-only tab others see
 *     in its place (`ORG_BOARD_TAB_LABEL`; the two never share a tab row, `showsOrgBoard`).
 *   - A tournament organizer's Settings & access: "Members", unchanged (the ruling named Organization's tab only; a
 *     tournament organizer has no Organization).
 *   - A one-team workspace: staff and access, not a board.
 */
export type MembersPlace = 'club' | 'tournament' | 'team';
export function membersLabelFor(place: MembersPlace): string {
  return place === 'team' ? 'Staff & access' : place === 'tournament' ? 'Members' : 'The board';
}
/** The same, read off the organization (a team workspace first: one on free Club time is still a team's). */
export function membersLabel(org: { accountKind?: string | null; planId?: string | null } | null | undefined): string {
  // Before the org has loaded: the long-standing word, never a club's name for a tournament page (/review 2026-12-19).
  if (!org) return 'Members';
  return membersLabelFor(isTeamWorkspaceOrg(org) ? 'team' : isTournamentTier(org?.planId) ? 'tournament' : 'club');
}

export function roleLabel(role: string): string {
  return ROLE_LABEL[role as OrgRole] ?? role;
}

export function roleEmailLabel(role: string): string {
  return ROLE_EMAIL_LABEL[role as OrgRole] ?? role;
}

/**
 * What the role opens, said to the person being invited (specimen 6). Words drawn from the ratified
 * hub where it drew them (Treasurer); the rest are placement words for `/marketing` to confirm.
 */
export function roleOpensSentence(role: string): string {
  switch (role) {
    case 'admin':
      return "You'd help run the organization: every program on its plan, but not its billing or settings.";
    case 'treasurer':
      return "You'd run the club's books and sponsorships: ledgers, the budget, allocations to teams, packages and deals.";
    case 'staff':
      return "You'd help on game day: schedules, scores and check-in.";
    case 'official':
      // Before a job is chosen (the invite's role list). Once it is, `VOLUNTEER_OPENS` says the job.
      return "You'd help on game day from your phone: entering scores, checking teams in at the gate, or both.";
    // Board Ready Stage 5 Part 3 Session 4 (step 3): both roles open the club's Events by default (lib/roles.ts), named once
    // Events is open. Every plan that carries house league carries Events, so the sentence is true on every plan they exist on.
    case 'league_admin':
      return eventsOpen()
        ? "You'd run the house league (seasons, registrations, teams and schedules) and the club's events."
        : "You'd run the house league: seasons, registrations, teams and schedules.";
    case 'league_registrar':
      return eventsOpen()
        ? "You'd look after house league registrations and the club's events."
        : "You'd look after house league registrations.";
    case 'coach':
      return "You'd coach a team in the Coaches Portal.";
    default:
      return '';
  }
}

/** The places a Staff member's own switches add, in the sidebar's order, with how the invitation names each. */
const STAFF_PLACE_WORDS: readonly [Capability, string][] = [
  ['fields_permits', 'Schedules and Permits & venues'],
  ['module_rep_teams', ''], // worded below: every level, their levels, or rep teams
  ['module_house_league', 'House league'],
  ['module_events', 'Events'],
  ['module_families', 'the Families book'],
  ['module_people', 'People'],
  ['module_public_site', 'the Public site'],
  ['news_photos', 'News and photos'],
  ['module_communications', 'Communications'],
  ['module_sponsorships', 'Sponsorships'],
  ['module_accounting', 'Accounting'],
  ['module_members', 'the board'],
];

/** "a, b and c". */
function andList(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * A Staff member's sentence when their switches give them more than game day (or take game day away): the places they open,
 * named as the sidebar does, game day last when they keep it. Null for the role's defaults (the role's own sentence stands).
 */
function staffOpensSentence(capabilities: Record<string, boolean> | null | undefined, levelNames?: readonly string[]): string | null {
  const caps = capabilities ?? null;
  const holds = (c: Capability) => c === 'fields_permits'
    ? looksAfterFields({ role: 'staff', capabilities: caps })
    : hasCapability('staff', caps, c);
  const places = STAFF_PLACE_WORDS.filter(([c]) => holds(c)).map(([c, words]) => {
    // A head of a level's email names their level where it narrows the place, as the invite's Opens box does (3B /review).
    if (c === 'module_communications' && levelNames?.length) return `Communications to ${andList(levelNames)} families and coaches`;
    if (c !== 'module_rep_teams') return words;
    if (caps?.runs_every_level === true) return 'Rep teams at every level';
    return levelNames?.length ? `Rep teams for ${andList(levelNames)}` : 'Rep teams';
  });
  const gameDay = hasCapability('staff', caps, 'module_tournaments');
  if (places.length === 0 && gameDay) return null;
  // "the organization", as the Admin sentence says: Manage can give a Staff member switches on an account that isn't a club.
  if (places.length === 0) return "You'd help the organization, as it sets up your access.";
  return `You'd help run the organization: ${andList(gameDay ? [...places, 'game day in tournaments'] : places)}.`;
}

/**
 * What the role opens for THIS person. A volunteer's job is on their row from the invite on (Stage 6,
 * A26), so the accept page and the invitation card name the job, not the role's either-or.
 */
export function memberOpensSentence(
  role: string,
  capabilities: Record<string, boolean> | null | undefined,
  /** The levels a limited member leads, by name, when the caller knows them (the invite does); else "rep teams". */
  levelNames?: readonly string[],
): string {
  if (role === 'official') {
    const job = volunteerJobOf(capabilities);
    if (job) return VOLUNTEER_OPENS[job];
  }
  // ⚖ Club seats Stage 3 (3B): Staff given programs (the four new invite choices ride Staff, and Manage can give anyone more)
  // are told what their switches open, never "game day" — a head of rep teams starts with Tournaments off. A Staff member
  // with the role's defaults keeps the role's sentence.
  if (role === 'staff') {
    const staffLine = staffOpensSentence(capabilities, levelNames);
    if (staffLine) return staffLine;
  }
  // The invitee is told what the role opens, never what it withholds. The limit on an admin stays in
  // `roleOpensSentence`, where the person choosing the role needs it.
  if (role === 'admin') return "You'd help run the organization: every program on its plan.";
  return roleOpensSentence(role);
}

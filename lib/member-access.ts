import { hasCapability, ROLE_DEFAULTS, type Capability } from './roles';
import { volunteerJobOf } from './volunteer-jobs';
import { VOLUNTEER_OPENS } from './volunteer-words';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, planCarriesModule, type EntitlementOrg } from './module-entitlements';
import { opensClubPhotos } from './club-photos-access';
import { eventsOpen } from './events-open';
import type { OrgRole } from './types';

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
  /** A limited manager is never offered Every tournament (owner ruling 2026-12-19, Option A). */
  everyNotYours: 'Only someone who opens every tournament can give every tournament.',
  /** A limited manager's invitation (Option A): the new person starts with the inviter's tournaments. */
  inviteLimited: 'They’ll open only the tournaments you open. Change which in Manage once they’ve joined.',
  /** A limited manager changing the role of someone who opens a tournament they don't (Option A). */
  coachOfferNotYours: 'They coach here, and a board role would change which tournaments they open, so the owner or an admin who opens every tournament offers it.',
  beyondReach: 'They open tournaments you don’t, so their role is changed by the owner or an admin who opens every tournament.',
} as const;

/**
 * ⚖ A LIMITED MANAGER STAYS INSIDE THEIR OWN TOURNAMENTS (owner ruling 2026-12-19, Option A, from /review of mig 665): a
 * manager limited to some tournaments invites only people limited to theirs, and changes a role only for someone whose
 * tournaments are all theirs. `mine`/`theirs` as sign-in reads them: null = every tournament.
 */
export function withinTournamentReach(mine: string[] | null, theirs: string[] | null): boolean {
  if (mine === null) return true;
  if (theirs === null) return false;
  return theirs.every(id => mine.includes(id));
}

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
 * them a treasurer), and People (Board Ready Stage 3, ruling 2: everyone who helps run the whole club, and their documents).
 * The member PATCH refuses each in both directions (granting it to a limited member, limiting a member
 * who holds it), and Manage member says why on the row and offers no "On".
 */
export const LIMIT_BARRED_PROGRAMS: readonly Capability[] = [
  'module_accounting', 'module_sponsorships', 'module_families', 'module_members', 'module_people',
];

export function programBarredFor(module: Capability, role: OrgRole, limited: boolean): boolean {
  return LIMIT_BARRED_PROGRAMS.includes(module) && familiesBarredFor(role, limited);
}

/** Everything a limited member never holds: the barred programs, the Members screen's own power (inviting, changing
 *  roles and access club-wide — /review 2026-12-04: Members off but `manage_members` on still opened the member routes),
 *  and People's saved files (Board Ready Stage 3, ruling 2). */
export const LIMIT_BARRED_CAPS: readonly Capability[] = [...LIMIT_BARRED_PROGRAMS, 'manage_members', 'people_files'];

/**
 * WHAT AN ADMIN MAY TURN OFF IN THE SAME SAVE THAT LIMITS A MEMBER (owner ruling 2026-12-12, walk §653 call 3): People and its
 * saved files, and nothing else. Every other access change stays the owner's. A limited member can hold neither (they are in
 * `LIMIT_BARRED_CAPS`), so without this an admin who limits a registrar was told to ask the owner.
 */
export const ADMIN_LIMIT_TURN_OFF_CAPS: readonly Capability[] = ['module_people', 'people_files'];

/**
 * True when `after` differs from `before` ONLY in the keys an admin may turn off with a limit, and every key it changes reads
 * OFF for the role afterwards: this can take access away and never hand any out.
 */
export function isLimitTurnOffOnly(role: OrgRole, before: Record<string, boolean> | null, after: Record<string, boolean> | null): boolean {
  const a = before ?? {};
  const b = after ?? {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[key] === b[key]) continue;
    if (!(ADMIN_LIMIT_TURN_OFF_CAPS as readonly string[]).includes(key)) return false;
    if (hasCapability(role, after, key as Capability)) return false;
  }
  return true;
}

/**
 * The access an admin sends when limiting a member (the screen's half of `isLimitTurnOffOnly`): `before` with each key an admin
 * may turn off read Off, or dropped when the role already holds it Off. Null when nothing is left to store. Always accepted by
 * `isLimitTurnOffOnly` for the same role and `before`.
 */
export function limitTurnOffCaps(role: OrgRole, before: Record<string, boolean> | null): Record<string, boolean> | null {
  const next = { ...(before ?? {}) };
  for (const cap of ADMIN_LIMIT_TURN_OFF_CAPS) {
    if (hasCapability(role, null, cap)) next[cap] = false;
    else delete next[cap];
  }
  return Object.keys(next).length ? next : null;
}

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

export function whatTheyCanOpen(
  member: MemberAccessInput,
  org: EntitlementOrg,
  /** `limited`: the member is limited to some levels (Team Structure Stage 2). Staff so limited is a level lead, who emails
   *  their own levels only with this switch on, so the row must be offered to them (walk §628 A1). */
  opts?: { limited?: boolean },
): ProgramAccess[] {
  return MEMBER_PROGRAMS
    // Communications is a board seat's switch (asks 5, 16): staff, a volunteer or a coach has nobody to write to, so the
    // row would switch nothing (/review 2026-11-17) — except staff limited to some levels, who write to their own levels
    // (Stage 2b, call 1). Never on a tournament-only plan.
    .filter(p => planCarriesModule(org, p.module) && (p.module !== 'module_communications'
      || (!isTournamentOnlyWorkspace(org)
        && (COMMUNICATIONS_SEATS.includes(member.role) || (member.role === 'staff' && opts?.limited === true)))))
    .map(p => {
      const roleDefault = member.role === 'owner' || ROLE_DEFAULTS[member.role]?.has(p.module) === true;
      const explicit = member.role === 'owner' ? undefined : member.capabilities?.[p.module];
      const override: ProgramAccess['override'] =
        explicit === undefined || explicit === roleDefault ? null : explicit ? 'on' : 'off';
      return { module: p.module, label: p.label, roleDefault, override, canOpen: canOpenModule(member, org, p.module) };
    });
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

/** What the people page is called: a one-team workspace has staff and access, not a board. */
export function membersLabel(isTeamWorkspace: boolean): string {
  return isTeamWorkspace ? 'Staff & access' : 'Members';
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

/**
 * What the role opens for THIS person. A volunteer's job is on their row from the invite on (Stage 6,
 * A26), so the accept page and the invitation card name the job, not the role's either-or.
 */
export function memberOpensSentence(role: string, capabilities: Record<string, boolean> | null | undefined): string {
  if (role === 'official') {
    const job = volunteerJobOf(capabilities);
    if (job) return VOLUNTEER_OPENS[job];
  }
  // The invitee is told what the role opens, never what it withholds. The limit on an admin stays in
  // `roleOpensSentence`, where the person choosing the role needs it.
  if (role === 'admin') return "You'd help run the organization: every program on its plan.";
  return roleOpensSentence(role);
}

/**
 * THE MEMBERS SCREEN'S WORDS FOR ACCESS (Club Tier Stage 1, specimen 5) — computed from the one
 * access computation (`whatTheyCanOpen`, lib/member-access.ts), never typed by hand, so the screen
 * can never tell the owner something the gates do not do.
 *
 *   accessSummary    — the "What they can open" cell ("Every program on the plan", "Accounting · the
 *                      team names it allocates to", "Tournaments on game day").
 *   overrideChips    — one chip per change from the role's defaults: "+ Families", "– Accounting"
 *                      (J10-024 — readable at a glance, without opening every row).
 *   consequence      — the sentence under a program row in Manage when a change would open or close
 *                      it ("Sam will no longer see the club's ledgers, budget or allocations.", J10-023).
 *   roleGuideCell    — the Role Guide matrix, from the role defaults (J10-004 / A13).
 *
 * Client-safe and pure — `tests/unit/member-summary.test.ts` holds it.
 */
// Relative, not `@/`: the unit runner (tests/unit/member-summary.test.ts) imports this file directly.
import { ROLE_DEFAULTS, type Capability } from '../../../../lib/roles';
import type { ProgramAccess } from '../../../../lib/member-access';
import type { OrgRole } from '../../../../lib/types';
import { volunteerJobOf } from '../../../../lib/volunteer-jobs';
import { VOLUNTEER_ACCESS } from '../../../../lib/volunteer-words';
import { possessive } from '../../../../lib/utils';

/** The programs that make up "every program on the plan" — Families is an explicit grant for every
 *  role (so it is a chip, never part of a role's default), and Members is the board, not a program. */
const NOT_A_PROGRAM: readonly Capability[] = ['module_families', 'module_members'];

export function accessSummary(role: OrgRole, access: ProgramAccess[], capabilities?: Record<string, boolean> | null): string {
  if (role === 'owner') return 'Everything, including plan & billing';
  // A volunteer's answer is their job (Stage 6, A26) — what "Helping with" left them, not the role's both.
  if (role === 'official') return VOLUNTEER_ACCESS[volunteerJobOf(capabilities) ?? 'none'].long;
  const programs = access.filter(a => !NOT_A_PROGRAM.includes(a.module));
  const defaults = programs.filter(a => a.roleDefault);
  if (programs.length > 0 && defaults.length === programs.length) return 'Every program on the plan';
  const carriesRepTeams = access.some(a => a.module === 'module_rep_teams');
  switch (role) {
    // ⚖ D8 + Ask 1: a treasurer runs the books and reads team names inside Accounting — no Rep Teams door.
    case 'treasurer': return carriesRepTeams ? 'Accounting · the team names it allocates to' : 'Accounting';
    case 'staff': return 'Tournaments on game day';
    case 'league_admin': return 'The house league';
    case 'league_registrar': return 'House league registrations';
    case 'coach': return 'Their team, in the Coaches Portal';
    default:
      return defaults.length > 0 ? defaults.map(a => a.label).join(' · ') : 'Nothing on this plan yet';
  }
}

/** The phone row's second line: the same answer, in a few words. */
export function accessShort(role: OrgRole, access: ProgramAccess[], capabilities?: Record<string, boolean> | null): string {
  if (role === 'official') return VOLUNTEER_ACCESS[volunteerJobOf(capabilities) ?? 'none'].short;
  const long = accessSummary(role, access, capabilities);
  switch (long) {
    case 'Everything, including plan & billing': return 'everything';
    case 'Every program on the plan': return 'every program';
    case 'Tournaments on game day': return 'game day';
    case 'The house league': return 'house league';
    case 'House league registrations': return 'registrations';
    default: return long.split(' · ')[0];
  }
}

export type OverrideChip = { key: string; text: string; tone: 'on' | 'off' };

/** "+ Families" / "– Accounting": each change from the role's default, in the programs' order. */
export function overrideChips(access: ProgramAccess[]): OverrideChip[] {
  return access
    .filter(a => a.override !== null)
    .map(a => ({ key: a.module, text: `${a.override === 'on' ? '+' : '–'} ${a.label}`, tone: a.override as 'on' | 'off' }));
}

/** What losing a program means for the person — the sentence Manage shows before Save (J10-023). */
const LOSES: Partial<Record<Capability, (org: string) => string>> = {
  module_rep_teams: org => `the ${possessive(org)} teams, tryouts, rosters or allocations`,
  module_accounting: org => `the ${possessive(org)} ledgers, budget or allocations`,
  module_families: () => 'any household’s contact details, consent, balances or children’s health notes',
  module_public_site: org => `the ${possessive(org)} public page editor`,
  module_house_league: () => 'the house league',
  module_tournaments: () => 'any tournament',
  module_members: () => 'the member list',
  module_communications: () => 'the club’s sent emails, and can’t write a group email from any screen',
  module_sponsorships: org => `the ${possessive(org)} sponsors, packages and deals`,
  module_events: org => `the ${possessive(org)} events`,
  module_people: org => `everyone who helps run the ${org}, their roles and their email addresses`,
};
const GAINS: Partial<Record<Capability, (org: string) => string>> = {
  // Families concentrates every household's personal information (plan §5.3) — say so, every time. Since Club Tier Stage 14
  // S5 that includes each child's medical note and emergency contact (the child's page) — /legal 2026-11-05: the grant
  // must say so to be an informed grant.
  module_families: () => 'every household’s contact details, consent and balances, and each child’s medical note and emergency contact',
  module_rep_teams: org => `the ${possessive(org)} teams, tryouts, rosters and allocations`,
  module_accounting: org => `the ${possessive(org)} ledgers, budget and allocations`,
  module_public_site: org => `the ${possessive(org)} public page editor`,
  module_house_league: () => 'the house league',
  module_tournaments: () => 'the tournaments',
  module_members: () => 'the member list',
  module_communications: () => 'the club’s sent emails, and can send group emails to the people they work with',
  // Board Ready Stage 6, round 2 tab 3: a grant lets the person send offers in the club's name, which CASL makes the club
  // answer for — so the grant says the offer rule, every time. The last clause is /legal's re-check wording (owner ruled
  // 2026-11-22, walk §560 call C1): the four reasons Part 2's offer window allows, never a stricter rule than the law.
  module_sponsorships: org => `every sponsor’s contact details and the ${possessive(org)} sponsorship deals and payments, and can send offers in the ${possessive(org)} name. Give this only to someone who will send an offer only to a business that has paid the ${org} in the last two years, asked about sponsoring in the last six months, or gave or published its address for business use`,
  // Board Ready Stage 5 Part 1: the club's own events. /legal 2026-11-27: the grant also lets them add a venue to the club-wide
  // Venue library from the event window, so it says so. Part 3 Session 3B (carried from 3A, /legal): an event's sign-ups hold
  // families' names and contact emails, which they now see.
  module_events: org => `the ${possessive(org)} events, and can add, change and delete them, add a venue and see who has signed up`,
  // Board Ready Stage 3, ruling 2: People is names, roles, dates and statuses; the saved files are their own switch.
  module_people: org => `everyone who helps run the ${org}, their roles and their email addresses, and can add people and roles`,
};

/**
 * The sentence under a program row when the draft CHANGES whether the person can open it — and only
 * then (a change that restates what they already have says nothing). `name` is who it is about.
 */
export function consequence(
  module: Capability,
  wasOpen: boolean,
  willOpen: boolean,
  name: string,
  orgNoun: string,
): string | null {
  if (wasOpen === willOpen) return null;
  if (willOpen) {
    const what = GAINS[module]?.(orgNoun);
    return what ? `${name} will see ${what}.` : null;
  }
  const what = LOSES[module]?.(orgNoun);
  return what ? `${name} will no longer see ${what}.` : null;
}

// ─── The Role Guide ─────────────────────────────────────────────────────────────────────────────

export type RoleGuideRow =
  | 'rep-teams'
  | 'accounting'
  | 'public-site'
  | 'league-tournaments'
  | 'families'
  | 'sponsorships'
  | 'events'
  | 'people'
  | 'members'
  | 'settings'
  | 'sign-in'
  | 'owner-only';

const has = (role: OrgRole, cap: Capability) => ROLE_DEFAULTS[role]?.has(cap) === true;

/** The cell for a program a role doesn't hold but can be given. */
const ON_REQUEST = 'if you turn it on';

/**
 * One role's column of the Role Guide, sorted for the phone's list (role guide on a phone, 2026-12-19): what the role
 * opens (`words` is the limit on a partial answer, "" for full access), what can be turned on for it, and the rest.
 */
export function roleGuideAreas<T extends { key: RoleGuideRow }>(role: OrgRole | 'coach', rows: readonly T[]) {
  const opens: (T & { words: string })[] = [];
  const onRequest: T[] = [];
  const closed: T[] = [];
  for (const row of rows) {
    const cell = roleGuideCell(role, row.key);
    if (cell === '—') closed.push(row);
    else if (cell === ON_REQUEST) onRequest.push(row);
    else opens.push({ ...row, words: cell === '✓' ? '' : cell });
  }
  return { opens, onRequest, closed };
}

/**
 * One cell of "What each role can open" (specimen 5): "✓", "—", or the few words the drawing
 * gives a partial answer ("team names only", "game day", "if you turn it on", "view"). Derived from
 * the role defaults; the words are the drawing's.
 */
export function roleGuideCell(role: OrgRole | 'coach', row: RoleGuideRow): string {
  if (role === 'owner') return '✓';
  if (role === 'coach') {
    if (row === 'rep-teams') return 'their team, in the portal';
    if (row === 'accounting') return 'their team’s money';
    return '—';
  }
  switch (row) {
    case 'rep-teams':
      if (has(role, 'module_rep_teams')) return '✓';
      return role === 'treasurer' ? 'team names only' : '—';
    case 'accounting':
      return has(role, 'module_accounting') ? '✓' : '—';
    case 'public-site':
      return has(role, 'module_public_site') ? '✓' : '—';
    case 'league-tournaments':
      if (has(role, 'module_house_league') && has(role, 'module_tournaments') && has(role, 'create_tournaments')) return '✓';
      if (role === 'staff') return 'game day';
      if (role === 'official') return 'scores & gate';
      if (role === 'league_admin') return 'the house league';
      if (role === 'league_registrar') return 'registrations';
      return '—';
    case 'families':
      // Off for every role by default (Families plan §5.3); the board roles can be given it.
      return role === 'staff' || role === 'official' ? '—' : ON_REQUEST;
    case 'sponsorships':
      // Board Ready Stage 6 (round 2 tab 3): owner, admin and treasurer "yes", the others "if you turn it on".
      return has(role, 'module_sponsorships') ? '✓' : ON_REQUEST;
    case 'events':
      // Board Ready Stage 5 (round 1 ask 1, Part 1 ask 11): owner, admin, league admin and registrar "yes", the others
      // "if you turn it on".
      return has(role, 'module_events') ? '✓' : ON_REQUEST;
    case 'people':
      // Board Ready Stage 3, ruling 2: owner, admin, league admin and registrar "yes", the others "if you turn it on".
      return has(role, 'module_people') ? '✓' : ON_REQUEST;
    case 'members':
      if (has(role, 'manage_members')) return '✓';
      return has(role, 'module_members') ? 'view' : '—';
    // Club seats Stage 2 (2A): the club's details, rules and delete are the owner's; sign-in and privacy are the owner's and
    // an admin's (two-step read, the privacy link changed — Board Ready Part 3 and 4.P).
    case 'settings':
      return '—';
    case 'sign-in':
      return role === 'admin' ? '✓' : '—';
    case 'owner-only':
      return '—';
  }
}

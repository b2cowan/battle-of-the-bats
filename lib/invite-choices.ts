/**
 * THE TEN INVITE CHOICES — "What will they do for the club?" (Club seats Stage 3, Session 3B; owner rulings 3, 4, 10 and 12,
 * 2026-12-21; plan CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 3; drawing CLUB_SEATS_STAGE3_DRAWING.html, tabs Invite and
 * Role guide).
 *
 * ONE table, read by the invite window (the list, its hints, "Which level?", the title it fills, the Opens / Doesn't open
 * box), by the invite route (what it writes) and by the role guide (its columns and cells), so the three can't drift.
 *
 * ⚖ A choice is a STARTING SET of today's roles and switches, never a new kind of member (ruling 12): each maps to a role
 *   (`ROLE_DEFAULTS`), a level limit where it needs one, and the per-member switches of ruling 3. Nothing records which
 *   choice someone was invited by: after sending, Manage shows the role and every switch, and any can be changed. The four
 *   new ones ride Staff and count against the plan's member limit exactly as Staff does (`/billing`, 2026-12-21).
 * ⚖ Every new choice starts with Tournaments OFF (ruling 3): Staff hold it by default, and leaving it on would hand the
 *   fields and website volunteers a Calendar and a Tournaments row the drawing never gave them.
 * ⚖ No choice opens the Families book, Plan & billing, the club's settings, the site's web address or its on/off switch, or
 *   records a family's photo answer (ruling 3; `/legal` [6]). `tests/unit/invite-choices.test.ts` runs every starting set
 *   through the rules the Manage save and the gates use, so a set the server would refuse can't ship.
 * ⚖ The Opens / Doesn't open lines are true at send time (`/legal` [5]): a house league choice before the club's first season
 *   says the season list stays empty until then, a level choice names the level, and a place held off the plan (Events,
 *   Sponsorships) is not named.
 *
 * PURE and client-safe: no server imports. The server decides which choices a club may hand out (`inviteChoicesForOrg`,
 * lib/board-roles.ts), from `choiceOnPlan` here plus whether the club has levels and a season.
 */
import { planCarriesModule, type EntitlementOrg } from './module-entitlements';
import { hasPlanFeature } from './plan-features';
import { clubSchedulerOn } from './club-schedule-gate';
import { possessive } from './utils';
import type { OrgRole } from './types';

export type InviteChoiceKey =
  | 'admin' | 'treasurer' | 'staff'
  | 'head_rep' | 'head_level'
  | 'league_admin' | 'league_registrar'
  | 'fields' | 'website'
  | 'volunteer';

export type InviteChoiceGroup = 'runs_the_club' | 'rep_teams' | 'house_league' | 'fields_website' | 'volunteers';

/** The role guide's rows, in the sidebar's order (Overview through Organization), then Sign-in and privacy and Tournaments. */
export type GuideRow =
  | 'overview' | 'calendar' | 'schedules' | 'permits'
  | 'rep-teams' | 'house-league' | 'events'
  | 'families' | 'people'
  | 'public-site' | 'communications' | 'sponsorships'
  | 'accounting' | 'organization'
  | 'sign-in' | 'tournaments';

const Y = '✓';
const N = '—';
/** The one cell that is neither: a place the choice doesn't start with but Manage can turn on (the admin's Families book). */
export const GUIDE_ON_REQUEST = 'if you turn it on';

export type InviteChoice = {
  key: InviteChoiceKey;
  group: InviteChoiceGroup;
  /** The name in the list (ruling 10). */
  name: string;
  /** The short hint under the name, in the shipped short form (ruling 10). */
  hint: string;
  /** Drawn with the blue bar in the list and the guide: new in Stage 3. */
  isNew?: true;
  role: OrgRole;
  /** The switches the choice starts with, written as the member's access overrides (null = the role's defaults). */
  capabilities: Record<string, boolean> | null;
  /** Head of a level: "Which level?" is asked, and the person is limited to that level and runs its teams. */
  level?: { runs: true };
  /** The role guide's column, row by row (the drawing's cells). Rows the plan doesn't carry are left out by the guide. */
  guide: Record<GuideRow, string>;
};

/** "Runs the club" (or "Runs the organization" where the account is not a club, as the shipped list said). */
export function choiceGroupLabel(group: InviteChoiceGroup, noun: string): string {
  switch (group) {
    case 'runs_the_club': return `Runs the ${noun}`;
    case 'rep_teams': return 'Rep teams';
    case 'house_league': return 'House league';
    case 'fields_website': return 'Fields and website';
    case 'volunteers': return 'Volunteers';
  }
}

const TOURNAMENTS_OFF = { module_tournaments: false } as const;

/** The ten, in the list's order (five groups). */
export const INVITE_CHOICES: readonly InviteChoice[] = [
  {
    key: 'admin', group: 'runs_the_club', name: 'Admin', hint: 'every program', role: 'admin', capabilities: null,
    guide: {
      overview: Y, calendar: Y, schedules: Y, permits: Y, 'rep-teams': Y, 'house-league': Y, events: Y,
      families: GUIDE_ON_REQUEST, people: 'with files', 'public-site': Y, communications: Y, sponsorships: Y, accounting: Y,
      organization: 'manage', 'sign-in': Y, tournaments: Y,
    },
  },
  {
    key: 'treasurer', group: 'runs_the_club', name: 'Treasurer', hint: 'the money', role: 'treasurer', capabilities: null,
    guide: {
      overview: Y, calendar: N, schedules: N, permits: 'view', 'rep-teams': N, 'house-league': N, events: N,
      families: N, people: N, 'public-site': N, communications: 'the board', sponsorships: Y, accounting: Y,
      organization: 'list', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'staff', group: 'runs_the_club', name: 'Staff', hint: 'game-day help', role: 'staff', capabilities: null,
    guide: {
      overview: Y, calendar: 'tournaments', schedules: N, permits: N, 'rep-teams': N, 'house-league': N, events: N,
      families: N, people: N, 'public-site': N, communications: N, sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: 'game day',
    },
  },
  {
    key: 'head_rep', group: 'rep_teams', name: 'Head of rep teams', hint: 'every rep team', isNew: true, role: 'staff',
    // Rep teams at every level, running the teams; People (rep coaches, no saved files); Communications to rep families and
    // coaches (the wider level-lead rule, ruling 11); Fields and permits. Tournaments off.
    capabilities: {
      module_rep_teams: true, runs_every_level: true, module_people: true, module_communications: true, fields_permits: true,
      ...TOURNAMENTS_OFF,
    },
    guide: {
      overview: Y, calendar: Y, schedules: Y, permits: Y, 'rep-teams': 'every level', 'house-league': N, events: N,
      families: N, people: 'rep coaches', 'public-site': N, communications: 'rep families', sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'head_level', group: 'rep_teams', name: 'Head of a level', hint: 'one level, such as Select', isNew: true, role: 'staff',
    // Staff limited to the one level asked for, running its teams; People (that level's coaches); Communications to that
    // level's families and coaches (the level-lead seat). Tournaments off. No Fields and permits or Website and
    // announcements: both are barred for a member limited to some levels.
    capabilities: { module_rep_teams: true, module_people: true, module_communications: true, ...TOURNAMENTS_OFF },
    level: { runs: true },
    guide: {
      overview: Y, calendar: 'their level', schedules: N, permits: N, 'rep-teams': 'their level', 'house-league': N, events: N,
      families: N, people: 'their level’s coaches', 'public-site': N, communications: 'their level', sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'league_admin', group: 'house_league', name: 'League admin', hint: 'runs the house league', role: 'league_admin', capabilities: null,
    guide: {
      overview: Y, calendar: Y, schedules: N, permits: 'view ¹', 'rep-teams': N, 'house-league': Y, events: Y,
      families: N, people: Y, 'public-site': N, communications: 'the season', sponsorships: N, accounting: N,
      organization: 'list', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'league_registrar', group: 'house_league', name: 'League registrar', hint: 'league sign-ups', role: 'league_registrar', capabilities: null,
    guide: {
      overview: Y, calendar: Y, schedules: N, permits: N, 'rep-teams': N, 'house-league': 'registrations', events: Y,
      families: N, people: Y, 'public-site': N, communications: 'season families', sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'fields', group: 'fields_website', name: 'Fields and permits', hint: 'permits, venues and field time', isNew: true, role: 'staff',
    capabilities: { fields_permits: true, ...TOURNAMENTS_OFF },
    guide: {
      overview: Y, calendar: 'every booking', schedules: Y, permits: Y, 'rep-teams': N, 'house-league': N, events: N,
      families: N, people: N, 'public-site': N, communications: N, sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'website', group: 'fields_website', name: 'Website and announcements', hint: 'the site, news and every family', isNew: true, role: 'staff',
    // Public site and the website switch, News and photos ON (ruling 4: it includes every family's answer about photos of
    // their children; recording an answer stays the owner's and admins'), Communications, Sponsorships. Tournaments off.
    capabilities: {
      website_announcements: true, module_public_site: true, news_photos: true, module_communications: true,
      module_sponsorships: true, ...TOURNAMENTS_OFF,
    },
    guide: {
      overview: Y, calendar: N, schedules: N, permits: N, 'rep-teams': N, 'house-league': N, events: N,
      families: N, people: N, 'public-site': 'edit ²', communications: 'every family ³', sponsorships: Y, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: N,
    },
  },
  {
    key: 'volunteer', group: 'volunteers', name: 'Volunteer', hint: 'scores or the gate', role: 'official', capabilities: null,
    guide: {
      overview: Y, calendar: N, schedules: N, permits: N, 'rep-teams': N, 'house-league': N, events: N,
      families: N, people: N, 'public-site': N, communications: N, sponsorships: N, accounting: N,
      organization: 'names', 'sign-in': N, tournaments: 'scores & gate',
    },
  },
];

/** The coach's column of the role guide (not an invite choice: a coach is added on a team's staff page). */
export const COACH_GUIDE: Record<GuideRow, string> = {
  overview: N, calendar: N, schedules: N, permits: N, 'rep-teams': 'their team, in the portal', 'house-league': N, events: N,
  families: N, people: N, 'public-site': N, communications: N, sponsorships: N, accounting: 'their team’s money',
  organization: N, 'sign-in': N, tournaments: N,
};

/** The role guide's footnotes, verbatim from the drawing (the ¹ ² ³ marks sit in the cells above). */
export const GUIDE_FOOTNOTES =
  '¹ Reads permits, changes venues and closes a place, as today. ² Edits the site’s pages, look and notice, and posts news and photos. ³ Counted, never named. The board: manage = invites and sets access; list = everyone with what each opens; names = names and roles only.';

export const INVITE_CHOICE_KEYS: readonly InviteChoiceKey[] = INVITE_CHOICES.map(c => c.key);

export function inviteChoice(key: unknown): InviteChoice | null {
  return INVITE_CHOICES.find(c => c.key === key) ?? null;
}

/** The choice that stands for a role on its own (the Staff kit's "Invite a volunteer" door, an older caller sending `role`). */
export function choiceForRole(role: OrgRole | null | undefined): InviteChoiceKey | null {
  switch (role) {
    case 'admin': return 'admin';
    case 'treasurer': return 'treasurer';
    case 'staff': return 'staff';
    case 'league_admin': return 'league_admin';
    case 'league_registrar': return 'league_registrar';
    case 'official': return 'volunteer';
    default: return null;
  }
}

/**
 * Does the PLAN carry what this choice runs? (The server adds two facts the plan can't answer: whether the club has a level
 * to lead, and nothing else; see `inviteChoicesForOrg`.)
 *   · Admin and Staff: always. · Treasurer: Accounting. · The two rep choices: Rep teams.
 *   · League admin and League registrar: the plan carries house league (Stage 3 ruling: offered BEFORE the club's first
 *     season; their Opens line says the season list stays empty until then).
 *   · Fields and permits: the club scheduler (League Plus and both Club bands), which carries Schedules and Permits & venues.
 *   · Website and announcements: the Public site.
 *   · Volunteer: the plan carries volunteers (Tournament Plus and up).
 */
export function choiceOnPlan(key: InviteChoiceKey, org: EntitlementOrg): boolean {
  switch (key) {
    case 'admin':
    case 'staff':
      return true;
    case 'treasurer':
      return planCarriesModule(org, 'module_accounting');
    case 'head_rep':
    case 'head_level':
      return planCarriesModule(org, 'module_rep_teams');
    case 'league_admin':
    case 'league_registrar':
      return planCarriesModule(org, 'module_house_league');
    case 'fields':
      return clubSchedulerOn(org.planId);
    case 'website':
      return planCarriesModule(org, 'module_public_site');
    case 'volunteer':
      return hasPlanFeature(org.planId, 'tournament_volunteers');
  }
}

/** What the Opens / Doesn't open lines need to be true at send time. */
export type ChoiceReachContext = {
  org: EntitlementOrg;
  /** "club" or "organization", as the window's title says. */
  noun: string;
  /** The club has made at least one house league season. */
  seasonExists: boolean;
  /** Head of a level: the level picked (null until one is). */
  levelName?: string | null;
};

/** Join sentences, dropping the empty ones (a place the plan doesn't carry). */
const lines = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/**
 * The two lines under the choice (the drawing's REACH, ruling 3): [opens, doesn't open]. Null for Head of a level until a
 * level is picked, since the lines name it.
 */
export function choiceReach(key: InviteChoiceKey, ctx: ChoiceReachContext): { opens: string; doesntOpen: string } | null {
  const carries = (m: Parameters<typeof planCarriesModule>[1]) => planCarriesModule(ctx.org, m);
  const people = carries('module_people');
  const events = carries('module_events');
  const families = carries('module_families');
  const sponsorships = carries('module_sponsorships');
  switch (key) {
    case 'admin':
      return {
        opens: people
          ? 'Every program on the plan, People and its saved files, the board, and inviting and managing members.'
          : 'Every program on the plan, the board, and inviting and managing members.',
        doesntOpen: families
          ? `The Families book, Plan & billing, and the ${possessive(ctx.noun)} settings.`
          : `Plan & billing, and the ${possessive(ctx.noun)} settings.`,
      };
    case 'treasurer':
      return {
        opens: sponsorships ? 'Accounting, Sponsorships, email to the board, and the board.' : 'Accounting, email to the board, and the board.',
        doesntOpen: 'Rep teams, House league, the Families book and People.',
      };
    case 'staff':
      return {
        opens: 'Game day in tournaments: schedules, scores and check-in.',
        // A tournament organizer's account has no programs, Communications, People or Families book to name.
        doesntOpen: ctx.noun !== 'organization' ? `The ${possessive(ctx.noun)} programs, Communications, People and the Families book.` : 'Everything else.',
      };
    case 'head_rep':
      return {
        opens: lines(
          'Rep teams, every level. Schedules and Permits & venues.',
          people && 'People: rep coaches and their document dates, not the saved files.',
          'Communications to rep families and coaches.',
        ),
        doesntOpen: 'The saved files, the Families book, Accounting, House league and Public site.',
      };
    case 'head_level': {
      const level = ctx.levelName?.trim();
      if (!level) return null;
      return {
        opens: lines(
          `Rep teams for ${level} only.`,
          `Communications to ${level} families and coaches.`,
          people && `People: ${possessive(level)} coaches and their document dates, not the saved files.`,
        ),
        doesntOpen: 'The other levels, the saved files, the Families book, Accounting and Schedules.',
      };
    }
    case 'league_admin':
      return {
        opens: lines(
          ctx.seasonExists ? 'House league.' : `House league, which stays empty until you make the ${possessive(ctx.noun)} first season.`,
          events && 'Events.',
          people && 'People, not the saved files.',
          'Communications to the season’s families and coaches. The board.',
        ),
        doesntOpen: 'Rep teams, Accounting, the Families book and the saved files.',
      };
    case 'league_registrar':
      return {
        opens: lines(
          ctx.seasonExists ? 'House league sign-ups.' : `House league sign-ups, which stay empty until you make the ${possessive(ctx.noun)} first season.`,
          events && 'Events.',
          people && 'People, not the saved files.',
          'Communications to the season’s families.',
        ),
        doesntOpen: 'Rep teams, Accounting, the Families book and the saved files.',
      };
    case 'fields':
      return {
        opens: 'Permits & venues: change permits and venues, and close a place. Schedules: hand out field time. The Calendar.',
        doesntOpen: 'Teams and players, People, Communications, the Families book and Accounting.',
      };
    case 'website':
      return {
        opens: lines(
          'Public site: its pages, look and notice.',
          'News and photos, including every family’s answer about photos of their children.',
          families && 'Communications to every family.',
          sponsorships && 'Sponsorships.',
        ),
        doesntOpen: 'The Families book, family names in what was sent, Accounting, and the site’s web address and on/off switch.',
      };
    case 'volunteer':
      return { opens: 'Game day from their phone: scores, the gate, or both.', doesntOpen: 'Everything else.' };
  }
}

/** "Title on the board", filled with the choice's name ("Head of Select" for a level) until the president types another (ruling 12). */
export function choiceTitle(key: InviteChoiceKey, levelName?: string | null): string {
  if (key === 'head_level') {
    const level = levelName?.trim();
    return level ? `Head of ${level}` : '';
  }
  return inviteChoice(key)?.name ?? '';
}

/** The invite window's words (ruling 10, the drawing's `W`). "Seat" is never shown: it already means a counted sign-in. */
export const INVITE_CHOICE_WORDS = {
  /** "for the club?" on a club (the drawing); "for the organization?" where the account is not one, as the window's title says. */
  question: (noun: string) => `What will they do for the ${noun}?`,
  choose: 'Choose what they’ll do',
  level: 'Which level?',
  chooseLevel: 'Choose a level',
  levelHint: (teams: number | undefined) =>
    `${teams === undefined ? '' : `${teams} ${teams === 1 ? 'team' : 'teams'}. `}One level here; add more in Manage.`,
  noLevels: 'Add a level in Rep teams first',
  title: 'Title on the board',
  titleHint: 'Shown under their name on the board. It doesn’t change what they can open.',
  opens: 'Opens',
  doesntOpen: 'Doesn’t open',
  /** A club's own coach: their board role waits on their coaching membership, which holds no level until they accept. */
  levelForCoach: 'They already coach here, so a level can’t wait on their invitation. Invite them as Staff, then choose their level in Manage once they accept.',
} as const;

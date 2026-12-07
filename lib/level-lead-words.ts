/**
 * lib/level-lead-words.ts — EVERY NEW SENTENCE OF TEAM STRUCTURE STAGE 2a, IN ONE PLACE (plan §10: one /marketing pass per
 * stage, before the walk). Manage member, the Members row, a lead's orientation line, the "not one of your levels" card,
 * the level delete refusal and the access refusals read their words from here. The audit sentences live with the log's
 * others (lib/member-audit.ts).
 *
 * ⚖ "Level lead" is the PLAN's word, never the product's (prompt "What every session here keeps to"): the product says
 * "You run Select", and the club names the role in Title ("VP of Select"). One spelling: "level", "age group", "label".
 * Client-safe.
 */
import { joinWithAnd, pluralize, possessive } from './utils';

/** "Select", "Rep and Select", "Rep, Select and Girls AAA" (the product's one list joiner). */
export const levelList = joinWithAnd;

/** "Select’s teams" for one level; "the teams in Rep and Select" for more. */
function theirTeams(names: readonly string[]): string {
  return names.length === 1 ? `${possessive(names[0])} teams` : `the teams in ${levelList(names)}`;
}

export const LEVEL_LEAD_WORDS = {
  // ── The orientation line (journey J10, drawing tab 3 note 1): top of Rep teams and the Overview ─────────────────────
  // The first sentence is drawn bold; the rest follows it.
  orientRun: (levels: readonly string[]) => ({
    lead: `You run ${levelList(levels)}.`,
    rest: `You see and change ${theirTeams(levels)}. Money, Families and the rest of the club stay with the club’s owner and admins.`,
  }),
  orientLook: (levels: readonly string[]) => ({
    lead: `You see ${theirTeams(levels)}.`,
    rest: 'Changes, money, Families and the rest of the club stay with the club’s owner and admins.',
  }),
  noTeamsInLevels: (levels: readonly string[]) => `No teams in ${levelList(levels)} yet.`,
  owing: 'owing',
  overdue: 'overdue',

  // ── Rep teams, for someone limited to some levels (tab 3 note 2) ──────────────────────────────────────────────────────
  // The season is said once on its own line above the count (Team Structure Stage 3b, ruling e).
  teamCount: (count: number, levels: readonly string[]) => `${pluralize(count, 'team')} in ${levelList(levels)}`,

  // ── Another level's team, opened from a link (ruling ab, tab 3 note 6) ────────────────────────────────────────────────
  notYourLevelHeading: (team: string, level: string | null) =>
    level ? `${team} is in ${level}` : `${team} isn’t in a level`,
  notYourLevelBody: (levels: readonly string[], runs: boolean) =>
    `You ${runs ? 'run' : 'see'} ${levelList(levels)}, so this team isn’t open to you. The club’s owner and admins can open it.`,
  backToYourTeams: (levels: readonly string[]) =>
    levels.length === 1 ? `Back to ${possessive(levels[0])} teams` : 'Back to your teams',

  // ── A refused save mid-visit (tab 6, edges) ───────────────────────────────────────────────────────────────────────────
  accessChanged: 'Your access changed. Reload to see what you can change.',

  // ── Manage member (tab 4) ─────────────────────────────────────────────────────────────────────────────────────────────
  everyLevel: 'Every level',
  onlyTheseLevels: 'Only these levels',
  levelTeams: (n: number) => pluralize(n, 'team'),
  inLevelsCan: (first: string, levels: readonly string[]) =>
    levels.length ? `In ${levelList(levels)}, ${first} can` : `In the levels you tick, ${first} can`,
  runTeams: 'Run the teams',
  // Stage 2b (call 1): running a level emails it only WITH the Communications switch, so the line names the switch.
  runTeamsLine: 'Team details, seasons, coaches, tryouts and documents. With Communications on, email their families and coaches.',
  lookOnly: 'Look only',
  lookOnlyLine: (levels: readonly string[]) =>
    levels.length ? `Open ${theirTeams(levels)} and change nothing.` : 'Open their teams and change nothing.',
  pickALevel: 'Tick at least one level, or choose Every level.',
  /** The Rep teams row for a role a limit never narrows (tab 4 note 4): no fold, no picker. */
  everyLevelForRole: (roleLabel: string) => `${roleLabel}s open every level.`,
  /** The two programs ruling aa adds to Families and Sponsorships. Row reasons, then the server's refusals. */
  accountingLimitedRow: 'Can’t be given to a member limited to some teams: the club’s books and bank accounts belong to the whole club.',
  membersLimitedRow: 'Can’t be given to a member limited to some teams: it lists everyone in the club.',
  /** Communications for a member limited to some levels (Stage 2b, call 1: they must run the levels AND hold the switch). */
  commsLeadRow: 'Can email the families and coaches of the levels they run, from the club, and read the emails sent to those levels. With Communications off, they can’t email anyone.',
  commsLookOnlyRow: 'With Look only, they can’t email families or coaches. Choose Run the teams under Rep teams to let them email their levels.',
  accountingRefusal: 'Accounting can’t be given to a member limited to some teams, because the club’s books and bank accounts belong to the whole club. Remove the team limit first.',
  membersRefusal: 'Members can’t be given to a member limited to some teams, because it lists everyone in the club. Remove the team limit first.',
  /** Saving a limit on someone who holds one of the four (tab 4 note 3): what turns off. */
  limitTurnsOff: (programs: readonly string[]) =>
    `Limiting them to some levels turns off ${levelList(programs)}.`,
  limitForUnscopedRole: 'An owner, admin or treasurer opens every level, so they can’t be limited to some.',
  /** An admin limiting someone who holds one of the four: only the owner turns a program off (owner-only access edits). */
  limitNeedsOwner: (programs: readonly string[]) =>
    `Only the club’s owner can turn off ${levelList(programs)}, so ask the owner to limit them to some levels.`,

  // ── The Members row (tab 4 note 5) ───────────────────────────────────────────────────────────────────────────────────
  runsLevels: (levels: readonly string[]) => `Runs ${levelList(levels)}`,
  seesLevels: (levels: readonly string[]) => `Sees ${levelList(levels)}`,

  // ── Deleting a level someone is limited to (tab 6 edges; refused, not warned: see the route) ─────────────────────────
  levelHasPeople: (level: string, names: readonly string[]) =>
    `Can’t delete ${level} yet. ${levelList(names)} ${names.length === 1 ? 'is' : 'are'} limited to it. Change their levels in Manage member first.`,

  // ── The team page (tab 3 note 5) ──────────────────────────────────────────────────────────────────────────────────────
  owedByTheTeam: 'What the team owes the club',
  archiveOwnerAdmin: 'Only the club’s owner and admins can archive a team or bring one back.',
  resetOwnerAdmin: 'Only the club’s owner and admins can reset a coach’s two-step sign-in.',
  levelCheckFailed: 'We couldn’t check who is limited to this level, so nothing was deleted. Try again.',
  notYourLevelError: 'This team isn’t in one of your levels.',
} as const;

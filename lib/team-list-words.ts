/**
 * lib/team-list-words.ts — EVERY NEW SENTENCE OF TEAM STRUCTURE STAGE 3b, IN ONE PLACE (plan §10: one /marketing pass per
 * stage, before the walk). Rep teams, Accounting › Teams and the money files read their new words from here.
 *
 * One spelling (AGENCY_RULES): "level", "age group" (two words), "label", "No level".
 */
import { joinWithAnd, pluralize } from './utils';
import { MAX_NAMES } from './filter-summary';
import { TEAM_STRUCTURE_WORDS } from './team-structure-words';

export type RunByPerson = { name: string; title: string | null };

export const TEAM_LIST_WORDS = {
  /** A level's band (ruling ao): one person with their Title, two both named, three or more "and 2 others". Null = nobody. */
  runBy(people: readonly RunByPerson[]): string | null {
    if (people.length === 0) return null;
    const [a, b] = people;
    if (people.length === 1) return `Run by ${a.name}${a.title ? `, ${a.title}` : ''}`;
    if (people.length === 2) return `Run by ${a.name} and ${b.name}`;
    return `Run by ${a.name} and ${people.length - 1} others`;
  },
  /** The season said once, above the list (ruling e), and the chip on a row whose season differs from it. */
  season: (year: number) => `${year} season`,
  noLiveSeason: 'No live season',
  noSeasonYet: 'No season yet',
  /** Documents, only when something waits (ruling e). */
  toSign: (n: number) => `${n} to sign`,
  /** The chip in full, on hover and to a screen reader: families sign, not the admin (the /marketing pass). */
  toSignFull: (n: number) => `${pluralize(n, 'document')} waiting to be signed`,
  /** The count line when the Level pill narrows the list (ruling aj): the ticks by name ("Senior and Junior") as far as
   *  the pill itself names them (`MAX_NAMES`), past that the numbers alone (the pill says how many are ticked). */
  narrowed(names: readonly string[], shown: number, of: number): string {
    const count = `${shown} of ${pluralize(of, 'team')}`;
    return names.length === 0 || names.length > MAX_NAMES ? count : `${joinWithAnd(names)}, ${count}`;
  },
  archivedCount: (n: number) => `Archived, ${pluralize(n, 'team')}`,
  archived: 'Archived',
  /** Accounting › Teams on a phone (tab 4 note 3): "$356.25 of $712.50 collected". */
  collectedOf: (collected: string, allocated: string) => `${collected} of ${allocated} collected`,

  // ── Column headings ──
  // One home for a word the structure already says (team-structure-words.ts).
  thAgeGroup: TEAM_STRUCTURE_WORDS.thAgeGroup,
  thTeam: 'Team',
  thHeadCoach: 'Head coach',
  thRoster: 'Roster',
  thRecord: 'Record',
  thNextEvent: 'Next event',
  thOutstanding: 'Outstanding',
  thLevel: TEAM_STRUCTURE_WORDS.level,
  thOverdue: 'Overdue',
} as const;

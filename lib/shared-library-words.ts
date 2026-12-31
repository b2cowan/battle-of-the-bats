/**
 * TAGS, AWARDS AND DRILLS — the words, and the four groups (Club seats Stage 5, Session 5B; ask 6 and name 9, owner
 * 2026-12-30). What the club makes once for every team's coaches. Pure and client-safe: the page, its windows and the tests
 * read this one file.
 *
 * ⚖ THE DRILLS GROUP LIFTS OUT ON ITS OWN (owner 2026-12-30: shared drills move to the practice library when it is built).
 * Take `'drill'` out of `SHARED_GROUPS` and shorten `SHARED_LIBRARY_TITLE` to "Tags and awards"; nothing else here or on the
 * page names a drill. The coaches' own use of shared drills doesn't pass through this page.
 */
import { pluralize as count } from './utils';

export type SharedKind = 'game' | 'expense' | 'award' | 'drill';

export type SharedGroup = {
  kind: SharedKind;
  /** The band over the group, what coaches do with one, and one of them by name. */
  band: string; use: string; one: string;
  newTitle: string; example: string; maxLength: number;
  /** Its list's address under /api/admin/rep-teams, with its query, and the key the answer holds it under. */
  path: 'shared-tags' | 'shared-award-types' | 'shared-drills'; listKey: 'tags' | 'awardTypes' | 'drills';
  /** A tag is deleted or merged; an award type and a drill are retired, because what coaches already did with them stands. */
  ends: 'delete' | 'retire';
  /** What retiring leaves alone. */
  keeps?: string;
  icon?: boolean;
};

export const SHARED_GROUPS: readonly SharedGroup[] = [
  { kind: 'game', band: 'Game tags', use: 'Coaches put these on games', one: 'Game tag', newTitle: 'New game tag', example: 'For example: Provincials', maxLength: 40,
    path: 'shared-tags', listKey: 'tags', ends: 'delete' },
  { kind: 'expense', band: 'Money tags', use: 'Coaches put these on expenses', one: 'Money tag', newTitle: 'New money tag', example: 'For example: Winter dome', maxLength: 40,
    path: 'shared-tags', listKey: 'tags', ends: 'delete' },
  { kind: 'award', band: 'Award types', use: 'What a coach can hand out', one: 'Award type', newTitle: 'New award type', example: 'For example: Hustle', maxLength: 40,
    path: 'shared-award-types', listKey: 'awardTypes', ends: 'retire', icon: true,
    keeps: 'Retiring takes it off the coaches’ list. Awards already given keep it.' },
  { kind: 'drill', band: 'Drills', use: 'Coaches pull these into a practice', one: 'Drill', newTitle: 'New drill', example: 'For example: Four corners', maxLength: 120,
    path: 'shared-drills', listKey: 'drills', ends: 'retire',
    keeps: 'Retiring takes it off the coaches’ list. Practice plans that use it keep it.' },
];


export type TagUsage = { games: number; expenses: number; fundraisers: number; teams: number };
/** "6 games across 3 teams", or null when the tag is on nothing. */
export function usageText(u: TagUsage): string | null {
  const on = [u.games && count(u.games, 'game'), u.expenses && count(u.expenses, 'expense'), u.fundraisers && count(u.fundraisers, 'fundraiser')].filter(Boolean);
  return on.length === 0 ? null : `${on.join(' and ')} ${u.teams === 1 ? 'on 1 team' : `across ${u.teams} teams`}`;
}

export const SHARED_LIBRARY_WORDS = {
  lede: 'Every team’s coaches can use these. Only the owner and admins change them.',
  loading: 'Loading tags, awards and drills…',
  loadFailed: 'We couldn’t load this list.',
  add: 'Add',
  none: 'None yet',
  retiredBand: 'Retired',
  restore: 'Restore',
  restored: (name: string) => `“${name}” is back on the coaches’ list.`,

  name: 'Name',
  needName: 'Give it a name.',
  icon: 'Icon',
  chooseIcon: 'Choose an icon',
  changeIcon: 'Change the icon',
  adding: 'Adding…',
  added: (name: string) => `“${name}” is on every team’s list.`,
  saveFailed: 'Couldn’t save this. Please try again.',

  // ── A tag's window ──
  usage: (u: TagUsage) => { const t = usageText(u); return t ? `On ${t}.` : 'Not on anything yet.'; },
  usageFailed: 'We couldn’t check what it’s on.',
  delete: 'Delete',
  deleting: 'Deleting…',
  deleteTitle: (name: string) => `Delete “${name}”?`,
  /** `u` undefined: the count could not be read, so the line says what is always true. */
  deleteBody: (u: TagUsage | undefined, canMerge: boolean) => {
    const t = u ? usageText(u) : undefined;
    if (t === null) return 'It isn’t on anything. Coaches won’t be able to choose it any more.';
    return `It comes off ${t ?? 'everything it’s on'}. Nothing else about them changes.${canMerge ? ' To keep them together, merge it into another tag instead.' : ''}`;
  },
  deleted: (name: string) => `“${name}” is deleted.`,
  merge: 'Merge into another tag',
  mergeTitle: (name: string) => `Merge “${name}” into another tag`,
  mergeInto: 'Merge into',
  mergePick: 'Choose a tag',
  mergeBody: (name: string) => `Everything on “${name}” moves to the tag you choose, on every team. Then “${name}” is deleted. This can’t be undone.`,
  mergeSubmit: 'Merge',
  merging: 'Merging…',
  merged: (from: string, into: string) => `“${from}” is now part of “${into}”.`,

  // ── An award type's or a drill's window ──
  retire: 'Retire',
  retiring: 'Retiring…',
  retired: (name: string) => `“${name}” is retired.`,
} as const;

/**
 * lib/club-seats-words.ts — THE SENTENCES OF CLUB SEATS STAGE 3 MANAGE MEMBER, IN ONE PLACE (one /marketing pass per stage).
 * The drawing is docs/projects/active/CLUB_SEATS_STAGE3_DRAWING.html, the Manage tab; the rows read these words and no others.
 *
 * ⚖ Club seats Stage 3, rulings 2, 3, 4, 10, 11 and 13 (owner 2026-12-21). "Seat" is a counted plan sign-in and is NEVER a
 * customer word for a switch or a role: the product says "switch", "row" and "access". Client-safe.
 */
import { joinWithAnd, possessive } from './utils';

export const CLUB_SEATS_WORDS = {
  // ── The two switches' rows (ruling 3) ──────────────────────────────────────────────────────────────────────────────
  fieldsRow: 'Change permits and venues, close a place, hand out field time in Schedules',
  websiteRow:
    'Edit the site’s pages, look and notice, and email every family. Turning it on opens Public site and Communications for them. The web address and the on/off switch stay with the owner.',
  /** A member limited to some levels never holds either (ruling 3): the reason, then what the switch reaches. */
  limitedBar: 'Can’t be given to a member limited to some levels.',
  fieldsLimitedLine: 'It reaches every venue and every booking in the club.',
  websiteLimitedLine: 'It emails every family in the club.',
  /** A league admin or registrar never holds Fields and permits (owner 2026-12-21, Session 3A). */
  fieldsLeagueBar: 'Can’t be given to a league admin or registrar: a permit limits where they place house league’s games.',

  // ── People for a member limited to some levels (ruling 2) ───────────────────────────────────────────────────────────
  peopleLimitedRow: (levels: readonly string[]): string => {
    if (levels.length === 0) return 'Their levels’ coaches only: the coaches of their levels’ teams, and their document dates';
    if (levels.length === 1) {
      const level = possessive(levels[0]);
      return `${level} coaches only: the coaches of ${level} teams, and their document dates`;
    }
    const list = joinWithAnd([...levels]);
    return `Coaches of ${list} only: the coaches of the teams in ${list}, and their document dates`;
  },
  /** Under "Open saved files" in People's fold (every open is written to the owner's Audit log first). */
  filesLine: 'Each open is written on the owner’s Audit log first.',

  // ── Communications for a member below the board who still writes to families (ruling 11) ─────────────────────────────
  commsWebsiteRow: 'Every family, through Website and announcements below',
  commsRunsEveryRow: 'Every level’s families and coaches',

  // ── Rep teams, "Every level": the same Run choice the limited fold has (ruling 11) ─────────────────────────────────────
  everyLevelCan: (first: string) => `In every level, ${first} can`,
  everyLevelLookOnlyLine: 'Open every team and change nothing.',
} as const;

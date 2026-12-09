/**
 * AWARDS BY PLAYER — the whole roster, in roster order (Coach Awards and Goals Stage 2, rulings
 * A1–A5, owner 2026-12-06).
 *
 * One home for the facts three screens read: Insights › Awards' "By player" table, the Give an
 * award window's Player list, and the Insights dashboard's one nameless line.
 *
 * ⚖ The rules this module keeps (plan §3, "the five rules the drawings keep"):
 *   · A FACT MAY SIT BESIDE A CHILD'S NAME, A JUDGEMENT MAY NOT. The last-given DATE is a fact about
 *     what the coach did (A2). No total beside a name: the chips already count each award, and a
 *     single total is what made the old table a ranking (A1).
 *   · NOTHING SORTS BY MOST OR LEAST. The order is the roster's, as the server hands it over
 *     (`getRepRosterPlayers`: display order, then last name) — the same order Coverage reads. There
 *     is no sort here and there must never be one; `tests/unit/awards-by-player.test.ts` holds it.
 *   · NO "DUE". A player with none reads "No award yet this season" — never "overdue", "waiting".
 *
 * Pure: no React, no database. The callers pass the season's awards (already narrowed to the
 * season's roster by the awards GET) and the roster in roster order.
 */
import { formatStoredDate } from './timezone';
import { COVERAGE_ORDER_NOTE, playersHave } from './development-report.ts';
import { awardTypeLabel } from './rep-award-occasion.ts';

/** The words, said once each. */
export const AWARDS_BY_PLAYER_WORDS = {
  /** The table's heading — the screen's word for it, and help's (it was "Leaderboard"). */
  heading: 'By player',
  /** An empty Awards cell, and the Give list's second line, when no award filter is set. */
  noAwardYet: 'No award yet this season',
  /** An empty cell with an award filter set — the column already names the award. */
  noneYet: 'None yet this season',
  /** The line under a former player's name. The session grid's own wording for a departed player. */
  former: 'No longer on the roster',
  /** A table the two filters left with no rows. */
  noMatch: 'No awards for these choices.',
  /** Coverage's own words. */
  orderNote: COVERAGE_ORDER_NOTE,
} as const;

export interface AwardsRosterPlayer {
  id: string;
  name: string;
  number: string | null;
  /** The first name alone and the L4 mark — what the award share door reads (Stage 4; the awards list sends both). */
  firstName?: string;
  leftOutOfPictures?: boolean;
}

/** The fields this module reads off an award (`RepPlayerAward` carries them all). */
export interface AwardForRoster {
  playerId: string;
  awardTypeId: string;
  awardedAt: string;
  createdAt?: string;
  awardType?: { name: string; emoji?: string | null } | null;
}

export interface AwardsByPlayerChip {
  awardTypeId: string;
  name: string | null;
  emoji: string | null;
  count: number;
}

export interface AwardsByPlayerRow {
  playerId: string;
  name: string;
  number: string | null;
  /** Off the roster now, listed below it because they hold an award this season. */
  former: boolean;
  /** One chip per award, in the library's order (never by count). Empty = "No award yet". */
  chips: AwardsByPlayerChip[];
  /** The newest award's day (YYYY-MM-DD), or null with none. */
  lastGiven: string | null;
}

/** Newer first: the later day, then the later save on the same day. */
function isNewer(a: AwardForRoster, b: AwardForRoster): boolean {
  if (a.awardedAt !== b.awardedAt) return a.awardedAt > b.awardedAt;
  return (a.createdAt ?? '') > (b.createdAt ?? '');
}

/**
 * The "By player" rows: every roster player in the order given, then each former player who holds
 * one of `awards` (in the order given). `awards` is what the Award filter left — so with Hustle
 * ticked, a row's chips and its date speak about Hustle only, and every roster player keeps a row.
 *
 * `typeOrder` is the award library's order (ids); a chip whose type is not in it goes last, in the
 * order first met.
 */
export function awardsByPlayer(
  roster: readonly AwardsRosterPlayer[],
  formerPlayers: readonly AwardsRosterPlayer[],
  awards: readonly AwardForRoster[],
  typeOrder: readonly string[] = [],
): AwardsByPlayerRow[] {
  const byPlayer = new Map<string, AwardForRoster[]>();
  for (const a of awards) {
    const list = byPlayer.get(a.playerId);
    if (list) list.push(a); else byPlayer.set(a.playerId, [a]);
  }
  const rank = (id: string) => {
    const i = typeOrder.indexOf(id);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const row = (p: AwardsRosterPlayer, former: boolean): AwardsByPlayerRow => {
    const mine = byPlayer.get(p.id) ?? [];
    const chips = new Map<string, AwardsByPlayerChip>();
    let last: AwardForRoster | null = null;
    for (const a of mine) {
      const chip = chips.get(a.awardTypeId)
        ?? { awardTypeId: a.awardTypeId, name: a.awardType?.name ?? null, emoji: a.awardType?.emoji ?? null, count: 0 };
      chip.count += 1;
      chips.set(a.awardTypeId, chip);
      if (!last || isNewer(a, last)) last = a;
    }
    // A stable sort keeps first-met order among types the library does not list.
    const ordered = [...chips.values()].sort((x, y) => rank(x.awardTypeId) - rank(y.awardTypeId));
    return { playerId: p.id, name: p.name, number: p.number, former, chips: ordered, lastGiven: last?.awardedAt ?? null };
  };
  return [
    ...roster.map(p => row(p, false)),
    ...formerPlayers.filter(p => byPlayer.has(p.id)).map(p => row(p, true)),
  ];
}

/** What the Award filter says, for the count line and the column heading. */
export type AwardsFilterShape =
  | { kind: 'all' }
  | { kind: 'one'; name: string }
  | { kind: 'some' };

/** The Awards column's heading: "Awards", or the one chosen award's name. */
export function awardsColumnHeading(filter: AwardsFilterShape): string {
  return filter.kind === 'one' ? filter.name : 'Awards';
}

/** An empty Awards cell: "No award yet this season", or "None yet this season" under a filter. */
export function emptyAwardsCell(filter: AwardsFilterShape): string {
  return filter.kind === 'all' ? AWARDS_BY_PLAYER_WORDS.noAwardYet : AWARDS_BY_PLAYER_WORDS.noneYet;
}

/**
 * The count line, Coverage's sentence reused: "6 of 12 players have an award this season" ·
 * "2 of 12 players have the Hustle Award this season". `coverage` counts the ROSTER only — a former
 * player listed below it is not one of the twelve. The caller adds " · roster order, not a ranking".
 */
export function awardsCountLine(coverage: AwardsCoverage, filter: AwardsFilterShape): string {
  const what = filter.kind === 'one'
    ? `the ${filter.name}`
    : filter.kind === 'some' ? 'one of the chosen awards' : 'an award';
  return `${playersHave(coverage.withAward, coverage.rosterCount)} ${what} this season`;
}

/** A player's last award, for the Give window's Player list. */
export interface LastAward {
  /** "🏅 Player of the Game" — the award's own name, emoji first, as the chips print it. */
  label: string;
  /** "Sep 12". */
  date: string;
}

/**
 * Each player's newest award of ANY kind (the Give window never filters), keyed by player id.
 * A player with none is absent — the list says "No award yet this season".
 */
export function lastAwardByPlayer(awards: readonly AwardForRoster[]): Map<string, LastAward> {
  const newest = new Map<string, AwardForRoster>();
  for (const a of awards) {
    const held = newest.get(a.playerId);
    if (!held || isNewer(a, held)) newest.set(a.playerId, a);
  }
  const out = new Map<string, LastAward>();
  for (const [playerId, a] of newest) {
    out.set(playerId, {
      label: awardTypeLabel(a.awardType),
      date: formatStoredDate(a.awardedAt, { withYear: false }),
    });
  }
  return out;
}

/** "#7 Ava Mendoza" — the Give list's and the Player filter's one spelling of a player. */
export function playerWithNumber(p: { name: string; number: string | null }): string {
  return `${p.number ? `#${p.number} ` : ''}${p.name}`;
}

/** The roster's size and how many of it hold an award — the count line, and the dashboard's one nameless line. */
export interface AwardsCoverage {
  rosterCount: number;
  withAward: number;
}

export function awardsCoverage(roster: readonly { id: string }[], awards: readonly { playerId: string }[]): AwardsCoverage {
  const holders = new Set(awards.map(a => a.playerId));
  return { rosterCount: roster.length, withAward: roster.filter(p => holders.has(p.id)).length };
}

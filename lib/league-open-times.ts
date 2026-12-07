/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * OPEN TIMES — a game's window lists its division's open game time (Scheduling, end to end, Stage 5: ruling 8 and asks
 * S5·1 to S5·5, ruled A by the owner 2026-11-29; drawing https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA, source
 * docs/projects/active/SCHEDULING_STAGE5_DRAWINGS.html). Pure: the page, the season's read and Generate all use it.
 *
 * ⚖ OPEN is `openGameSlots`' (lib/league-team-facts.ts): the division's game slots that have not begun, that no live game
 * holds, and (S5·3c) that no booking made by hand uses — a league game or practice on the slot's place and time that
 * holds no slot, which the save's booking check would refuse it against (`slotsUsedByHand`, below). The list, the Open
 * game slots figure and Generate the rest read the same rule, so all three agree with what the save allows when they
 * read (a booking made by hand after the read meets the save's own check; only "another game holds it" is re-checked under
 * the division's lock, mig 570). Other programs' bookings warn and never refuse a league save, so they leave a slot open.
 * ⚖ STAGE 8 (S8·GL1, GL7): an open time is an open GAME SLOT — each slot cut to its division's game length (`gameMinutes`;
 *   null = the whole slot, as before), free where no live game on the slot overlaps it. A row's end is the game slot's, so
 *   picking it fills a game of the division's length.
 * ⚖ A ROW (`openTimeRows`) is an open game slot for this game's two teams:
 *   · off when either team is in another game at an overlapping time (S5·3a; a typed time is still not refused);
 *   · "That day" says who already plays that day (screen G: amber, still pickable), a dash when both are free;
 *   · both sides of one field open at one time are ONE row (S5·3b): the form sends no side and the save picks it, as
 *     ruled 2026-11-27 ("the side follows the time");
 *   · a postponed game's old slot is listed, marked "Its time before".
 *   Order: both teams free first, then one plays that day, then both; each by date, time and place (the drawing's).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { bookingKey, bookingWindow, findLeagueBookingConflicts, isBlockingConflict, type LeagueBooking } from './league-schedule-conflict.ts';
import { holdsSlot, openGameSlots } from './league-team-facts.ts';
import { orgDayKey, utcToZonedInputs } from './timezone.ts';
import { maskOf } from './field-parts.ts';
import { formatTime, possessive } from './utils.ts';

/** The list's words (settled by `/marketing` 2026-11-30 from the drawing's placeholders). A team name is the singular
 *  subject, as in Generate games' "Cubs plays twice on…". */
export const OPEN_TIMES_WORDS = {
  head: (division: string) => `Open times for ${division}`,
  door: (division: string) => `See ${possessive(division)} open times`,
  allAt: (park: string) => `All at ${park}`,
  showAll: (n: number) => `Show all ${n}`,
  showFewer: 'Show fewer',
  date: 'Date',
  time: 'Time',
  where: 'Where',
  thatDay: 'That day',
  pick: 'Pick',
  before: 'Its time before',
  plays: (team: string, startsAt: string) => `${team} plays at ${formatTime(utcToZonedInputs(startsAt).time)}`,
  both: 'Both play that day',
  // The empty states (the drawing's tab 5), in Practice time's words-and-link pattern.
  none: (division: string) => `${division} has no open game time.`,
  noneLeft: (division: string) => `${division} has no game time left this season.`,
  noneForThese: (division: string) => `None of ${possessive(division)} open times works for this game.`,
  never: (division: string) => `${division} has no game time yet.`,
  typeAny: 'You can still type any date, time and place.',
  giveMore: (division: string) => `+ Give ${division} more time`,
  giveSome: 'Give it some of house league’s time.',
  failed: (division: string) => `${possessive(division)} open times couldn’t be read.`,
  failedSave: 'The time is still checked when you save.',
  tryAgain: 'Try again',
  /** The Open game slots figure on a failed read (S5·5). */
  figureFailed: 'Couldn’t be read',
  /** Generate games' and Generate the rest's save, when the open times can't be read. */
  failedNothingSaved: (division: string) => `${possessive(division)} open times couldn’t be read, so nothing was saved.`,
  /** The save's refusal when the slot was lost between the route's own checks and the locked write (another save, Generate
   *  the rest, or the club taking the time back). */
  taken: 'That time is no longer open. Pick another one.',
} as const;

/** A slot as the rule reads it (`SeasonGameSlot` carries these). */
export interface OpenTimeSlot {
  slotId: string;
  divisionId: string;
  startsAt: string;
  endsAt?: string;
  venueId: string;
  facilityId: string | null;
  sectionMask?: number;
  usedBy?: readonly string[];
}

/** A league booking in the pool; a game names the slot it holds (its own slot is held, never "used by hand"). */
export type PoolBooking = LeagueBooking & { slotUseId?: string | null };

const DAY_MS = 24 * 60 * 60_000;

/**
 * S5·3c: each slot's league bookings made by hand — by booking key ("game:{id}", "practice:{id}") — on its place and time,
 * by the save's own rule (`findLeagueBookingConflicts`, blocking matches only). A game that holds THIS slot is the slot's
 * own use, not a booking by hand. Slots none uses are absent from the answer.
 */
export function slotsUsedByHand(slots: readonly OpenTimeSlot[], pool: readonly PoolBooking[]): Map<string, string[]> {
  // Bucketed by the UTC day a booking starts: a slot meets what starts from the day before it begins to the day it ends.
  // ⚠ An evening slot ends on the NEXT UTC day (6:30 to 8:30 p.m. in Toronto is 22:30 to 00:30 UTC), so the bookings that
  // start inside it can be filed under that day (/review 2026-11-30).
  const byDay = new Map<number, PoolBooking[]>();
  for (const b of pool) {
    if (!b.startsAt) continue;
    const d = Math.floor(Date.parse(b.startsAt) / DAY_MS);
    (byDay.get(d) ?? byDay.set(d, []).get(d)!).push(b);
  }
  const out = new Map<string, string[]>();
  for (const s of slots) {
    const { startMs, endMs } = windowOf(s.startsAt, s.endsAt);
    const near: PoolBooking[] = [];
    for (let d = Math.floor(startMs / DAY_MS) - 1; d <= Math.floor(endMs / DAY_MS); d++) near.push(...(byDay.get(d) ?? []));
    if (!near.length) continue;
    const proposed: LeagueBooking = {
      id: `slot:${s.slotId}`, kind: 'game', startsAt: s.startsAt, endsAt: s.endsAt ?? null, status: 'scheduled',
      orgVenueId: s.venueId, orgVenueFacilityId: s.facilityId, sectionMask: maskOf(s.sectionMask),
    };
    const used = findLeagueBookingConflicts(proposed, near)
      .filter(c => isBlockingConflict(c) && !(c.partner.kind === 'game' && (c.partner as PoolBooking).slotUseId === s.slotId))
      .map(c => bookingKey(c.partner));
    if (used.length) out.set(s.slotId, [...new Set(used)]);
  }
  return out;
}

/** A game as the rows read it (`LeagueGame` carries these). */
export interface OpenTimeGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt: string | null;
  endsAt: string | null;
  status: string;
  slotUseId?: string | null;
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
}

/** What a row's two teams have that day: nothing (a dash), one team's other game (its start), or both. */
export type ThatDay = { kind: 'free' } | { kind: 'one'; teamId: string; startsAt: string } | { kind: 'both' };

export interface OpenTimeRow {
  /** The row's key: its first game slot's (the piece's id, or the slot's when it is taken whole). */
  key: string;
  slotIds: string[];
  startsAt: string;
  endsAt: string | null;
  venueId: string;
  facilityId: string | null;
  /** The open parts of the field at this time (several = "side A or B"); [0] alone = the whole field. */
  masks: number[];
  thatDay: ThatDay;
  /** A postponed game's own old time ("Its time before"). */
  before: boolean;
}

const RANK = { free: 0, one: 1, both: 2 } as const;
/** [start, end) of a booking, by the save's own rule (no end recorded: the one booking length). */
const windowOf = (startsAt: string, endsAt?: string | null) => bookingWindow({ id: '', kind: 'game', startsAt, endsAt })!;

/**
 * THE ROWS (S5·1 to S5·3): the division's open slots for a game between `homeTeamId` and `awayTeamId`. `gameId` is the
 * game being moved (null for Add game): its own booking never makes a slot used. A game that is on is already at its own
 * time and place, so nothing there is listed — not the slot it holds, and not the other side of that field, which the form
 * cannot ask for (it sends no side). `games` is the season's (a team plays only in its own division). `nameOf` orders
 * places within a time ("Diamond 1" before "Diamond 2").
 */
export function openTimeRows(p: {
  slots: readonly OpenTimeSlot[];
  games: readonly OpenTimeGame[];
  divisionId: string;
  gameId: string | null;
  homeTeamId: string;
  awayTeamId: string;
  nowMs: number;
  /** The division's game length (S8·GL1), already fitted to its time (`fittingGameMinutes`); null = the whole slot. */
  gameMinutes?: number | null;
  nameOf?: (venueId: string, facilityId: string | null) => string;
}): OpenTimeRow[] {
  const live = p.games.filter(holdsSlot);
  const open = openGameSlots(p.slots.filter(s => s.divisionId === p.divisionId), p.games, p.nowMs,
    { exceptGameId: p.gameId, minutes: p.gameMinutes });
  const self = p.gameId ? p.games.find(g => g.id === p.gameId) ?? null : null;
  const teams = [p.homeTeamId, p.awayTeamId].filter((t, i, a) => !!t && a.indexOf(t) === i);
  // The two teams' other games, each worked out once: its window and its day, earliest first.
  const others = live.filter(g => g.id !== p.gameId && teams.some(t => g.homeTeamId === t || g.awayTeamId === t))
    .sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!))
    .map(g => ({ g, w: windowOf(g.scheduledAt!, g.endsAt), day: orgDayKey(g.scheduledAt) }));
  const plays = (team: string, g: OpenTimeGame) => g.homeTeamId === team || g.awayTeamId === team;

  /** The game's kept time and place are this start, venue and field. */
  const isAt = (g: OpenTimeGame, s: OpenTimeSlot, start: number) => !!g.scheduledAt && Date.parse(g.scheduledAt) === start
    && g.orgVenueId === s.venueId && (g.orgVenueFacilityId ?? null) === (s.facilityId ?? null);

  const rows = new Map<string, OpenTimeRow>();
  for (const s of open) {
    const { startMs: start, endMs: end } = windowOf(s.startsAt, s.endsAt);
    // S5·3a: a team already in another game at this very time — the row is left off.
    if ((self && holdsSlot(self) && isAt(self, s, start)) || others.some(o => o.w.startMs < end && o.w.endMs > start)) continue;
    const day = orgDayKey(s.startsAt);
    const sameDay = others.filter(o => o.day === day).map(o => o.g);
    const busy = teams.filter(t => sameDay.some(g => plays(t, g)));
    const thatDay: ThatDay = busy.length >= 2 ? { kind: 'both' }
      : busy.length === 1 ? { kind: 'one', teamId: busy[0], startsAt: sameDay.find(g => plays(busy[0], g))!.scheduledAt! }
      : { kind: 'free' };
    // By the time it kept, not its slot link: the club can move its time under a postponed game, and the link follows.
    const before = !!self && self.status === 'postponed' && isAt(self, s, start);
    // S5·3b: both sides of one field at one time are one row.
    const k = `${start}|${s.endsAt ?? ''}|${s.venueId}|${s.facilityId ?? ''}`;
    const row = rows.get(k);
    if (row) {
      row.slotIds.push(s.slotId);
      row.masks.push(maskOf(s.sectionMask));
      row.before ||= before;
      continue;
    }
    rows.set(k, {
      key: s.key, slotIds: [s.slotId], startsAt: s.startsAt, endsAt: s.endsAt ?? null, venueId: s.venueId,
      facilityId: s.facilityId ?? null, masks: [maskOf(s.sectionMask)], thatDay, before,
    });
  }
  // Each row's place named once for the sort.
  return [...rows.values()]
    .map(r => ({ r: { ...r, masks: [...r.masks].sort((a, b) => a - b) }, at: Date.parse(r.startsAt), name: p.nameOf?.(r.venueId, r.facilityId) ?? `${r.venueId}|${r.facilityId ?? ''}` }))
    .sort((a, b) => RANK[a.r.thatDay.kind] - RANK[b.r.thatDay.kind] || a.at - b.at || a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map(x => x.r);
}

/** Which empty state the list says (S5·5 and the drawing's tab 5), or null when it has rows. */
export type OpenTimesEmpty = 'never' | 'none' | 'none_left' | 'none_for_these' | null;

/**
 * Never given game time; every slot left is held or used; or every slot left has begun. `none_for_these` (/review
 * 2026-11-30): the division has open times and none can take THIS game (a team is in another game then, or the one open
 * time is where it already is), so the list never says "no open game time" beside an Open game slots figure above zero.
 */
export function openTimesEmpty(p: {
  rows: readonly OpenTimeRow[];
  slots: readonly OpenTimeSlot[];
  games: readonly OpenTimeGame[];
  divisionId: string;
  gameId: string | null;
  nowMs: number;
  gameMinutes?: number | null;
}): OpenTimesEmpty {
  if (p.rows.length) return null;
  const mine = p.slots.filter(s => s.divisionId === p.divisionId);
  if (!mine.length) return 'never';
  // "Left" is a game slot still to begin, whoever holds it: a slot under way can still have a later one (Stage 8).
  if (!openGameSlots(mine.map(s => ({ ...s, usedBy: undefined })), [], p.nowMs, { minutes: p.gameMinutes }).length) return 'none_left';
  return openGameSlots(mine, p.games, p.nowMs, { exceptGameId: p.gameId, minutes: p.gameMinutes }).length
    ? 'none_for_these' : 'none';
}

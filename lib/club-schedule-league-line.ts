/**
 * THE CLUB SCHEDULE'S QUIET LINE ABOUT HOUSE LEAGUE (Scheduling end to end Stage 7; S7·4, S7·10). One plain fact in slots,
 * once the schedule is final and holds house league time: how many slots house league holds, how many of them its league
 * admins have divided into games or practices, and how many are not given to a division yet. No colour, no deadline, no
 * "waiting on" (F11 stays: the club is told by a bell, never an email, and this line makes no promise about either).
 * Client-safe and pure: it reads the `houseLeague` mark each slot of the schedule's view already carries; nothing is read here.
 *
 * Only slots still to come count: a slot that has started is history (the same rule House league's time uses), and a season's
 * own time is not the club's to divide, so the page does not call this for one. Words settled by /marketing 2026-12-03
 * (unchanged: "holds" is the club's word for time it has, as the Permits step says; "divided into games or practices" is the
 * start-from sentence's own).
 */
import { pluralize } from './utils.ts';

export interface LeagueLine {
  held: number;
  divided: number;
  notGiven: number;
  words: string;
}

/** The slice of a slot this reads: when it starts, and the house league mark (null when house league does not hold it). */
export interface LeagueLineSlot {
  startsAt: string;
  houseLeague?: { use: string | null } | null;
}

export const LEAGUE_LINE_WORDS = {
  none: (held: number) => `House league holds ${pluralize(held, 'slot')}. None is divided into games or practices yet.`,
  part: (held: number, divided: number, notGiven: number) =>
    `House league holds ${pluralize(held, 'slot')}. ${divided} ${divided === 1 ? 'is' : 'are'} divided into games or practices; ${notGiven} ${notGiven === 1 ? 'is' : 'are'} not given to a division yet.`,
  all: (held: number) => `House league holds ${pluralize(held, 'slot')}. ${held === 1 ? 'It is' : 'All are'} divided into games or practices.`,
  door: 'Open House league',
} as const;

/** Null when house league holds nothing still to come on this schedule (no line). */
export function leagueLine(slots: readonly LeagueLineSlot[], nowMs: number): LeagueLine | null {
  const mine = slots.filter(s => s.houseLeague && Date.parse(s.startsAt) > nowMs);
  if (mine.length === 0) return null;
  const divided = mine.filter(s => !!s.houseLeague!.use).length;
  const held = mine.length;
  const notGiven = held - divided;
  const words = divided === 0 ? LEAGUE_LINE_WORDS.none(held)
    : notGiven === 0 ? LEAGUE_LINE_WORDS.all(held)
    : LEAGUE_LINE_WORDS.part(held, divided, notGiven);
  return { held, divided, notGiven, words };
}

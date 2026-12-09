/**
 * club-own-screens-words.ts — THE CLUB'S OWN SCREENS, IN ONE PLACE (Scheduling simplicity pass, stage 5 = Session C; owner
 * rulings 2026-12-07 asks 9, 11 and 12, open points P1–P6 ruled 2026-12-09 as recommended; hub 7XsduQX9bKUCbAGyWA2DgT
 * tab 6). Client-safe, pure.
 *
 *   · A DATE OFF, said on the booking it is about ("On a date off"), and the one count the Permits list, the permit's own
 *     window and the Overview read. "Outside the permit" is kept for nothing (hub note cl2); hours the club doesn't hold say
 *     nothing at all (§6a, `dateOffSaid`).
 *   · A SCHEDULE'S TOP: its facts as labelled columns (no dotted run-on line), its four tiles, its rows' marks.
 *   · ADD PERMIT: the labels in the order a person says them, the paperwork behind More.
 *   · HOUSE LEAGUE'S TIME as a league admin reads it: the club GIVES; house league USES (ask 7, one word per act).
 *   · A CLUB WITH NO PERMITS: the setup step as a choice; no "comes from a permit".
 *
 * ⚖ Only someone who can open Permits ever reads the word "permit": every sentence here that says it is drawn only for a
 * Permits reader (the calendar's mark, the permit's own count, the schedule's Permit fact) — never for a coach, a league
 * admin or a family.
 * Copy status: the hub's words, placeholders until /marketing has read them on the built screen.
 */
import { joinWithAnd, pluralize, possessive } from './utils.ts';
import { formatStoredDate } from './timezone.ts';
import { KIND_WORD } from './venue-clash-words.ts';

/** "Dec 12" — a club day, short. */
const short = (day: string) => formatStoredDate(day, { withYear: false });

export const CLUB_SCREENS_WORDS = {
  /** The club calendar (ask 9 = A): the words move onto each booking a date off took; the day chip is gone. */
  calendar: {
    onDateOff: 'On a date off',
    /** The booking window's quiet line: "Dec 12 is a date off on the club’s permit for Diamond B." ("on", as the schedule's
     *  own row says "are dates off on the permit".) */
    windowLine: (day: string, about: string) => `${short(day)} is a date off on ${about}.`,
    seePermit: 'See the permit',
  },

  /** One fact, one count, in the Permits list, the permit's own window and the Overview (the walk saw 3 against 5). */
  dateOffCount: {
    /** Under the permit's name in the Permits list: "1 date off, with 3 bookings on it". */
    flag: (dates: number, bookings: number) =>
      `${pluralize(dates, 'date off', 'dates off')}, with ${pluralize(bookings, 'booking')} on ${dates === 1 ? 'it' : 'them'}`,
    /** Under that flag when another permit took the same bookings too (two permits on one hour): "2 of them are also on Halton Hills spring 2027." The club's own count counts each booking once. */
    also: (count: number, bookings: number, permits: readonly string[]) =>
      `${count >= bookings ? (bookings === 1 ? 'It is' : 'All of them are') : `${count} of them ${count === 1 ? 'is' : 'are'}`} also on ${joinWithAnd([...permits])}.`,
    /** The permit's own window: "3 bookings are on a date off: Dec 12." · "8 bookings are on dates off: Dec 5 and Dec 12." */
    heading: (count: number, days: readonly string[]) =>
      `${pluralize(count, 'booking')} ${count === 1 ? 'is' : 'are'} on ${days.length === 1 ? 'a date off' : 'dates off'}: ${joinWithAnd(days.map(short))}.`,
    /** The Overview's card and the menu count's label. */
    cardLabel: 'On a date off',
    countLabel: (n: number) => `${pluralize(n, 'booking')} on a date off`,
  },

  /** A club schedule's page: the facts, the tiles, the rows' marks (hub tab 6, notes cs1–cs5). */
  schedule: {
    facts: {
      place: 'Place',
      days: 'Days',
      dates: 'Dates',
      sent: 'Sent',
      sentForReview: 'Sent for review',
      teams: 'Teams',
      /** The last and quietest fact, a door — only for a Permits reader, only when the schedule has one. */
      permit: 'Permit',
      permits: 'Permits',
      /** "Dec 5 by Morgan Ellis". */
      sentOn: (day: string, by: string | null) => (by ? `${day} by ${by}` : day),
      /** A schedule's fact row, read aloud as one group. */
      label: 'The schedule’s facts',
    },
    tiles: {
      given: 'Given',
      shortTeams: 'Teams short of time',
      clashes: 'Clashes',
      billed: 'Billed to teams',
      /** The fourth tile for a reader who cannot open Money: the same figure as before. */
      open: 'Open',
      notBilled: 'Not billed',
      /** "268 of 300". */
      of: (a: number, b: number) => `${a} of ${b}`,
    },
    marks: {
      /** One mark for a slot someone placed or locked (P3 = one mark): a regenerate keeps it only while the time still holds it, said in its hint. */
      setByHand: 'Set by hand',
      setByHandHint: 'A regenerate keeps it here while the time still holds it. Unlock it to let a regenerate move it.',
      /** A date the schedule's time is closed — the permit's own word for it. */
      dateOff: 'Date off',
      /** An Overview row with no slot on a date that is not one of the schedule's dates off (the row simply does not run). */
      nothingOn: 'Nothing on this date',
      /** A permit's date off with this schedule's slots still on it (the permit counts every club booking that day;
       *  this counts the schedule's own slots, so it says whose). */
      dateOffSlots: (n: number) => `Date off, with ${pluralize(n, 'slot')} of this schedule still on it`,
    },
    /** The needs-attention chip and the warning's lead where a date off took the schedule's slots. */
    dateOffChip: 'On a date off',
    /** A clash on the schedule, in the one clash sentence a coach, a league admin and a tournament already read (hub cs5):
     *  "Sun, Dec 13: Field 1 is booked by 15U AAA practice, 9:30–11:00 a.m." A club event is named only where the read
     *  names it (its owner comes empty to a reader who can't open Events). */
    clashLine: (day: string, place: string, holder: { ownerName: string; kind: string | null }, time: string | null) => {
      const word = (KIND_WORD as Record<string, string | undefined>)[holder.kind ?? ''] ?? null;
      const who = holder.kind === 'club_event' ? (holder.ownerName ? `${holder.ownerName} (a club event)` : 'a club event')
        : word ? `${holder.ownerName} ${word}`.trim() : holder.ownerName || 'a booking';
      return `${day}: ${place} is booked by ${who}${time ? `, ${time}` : ''}${time?.endsWith('.') ? '' : '.'}`;
    },
  },

  /** Add permit (ask 12 = A): the labels as drawn; nothing removed, nothing saved differently. */
  addPermit: {
    startTime: 'Start time',
    endTime: 'End time',
    firstDay: 'First day',
    lastDay: 'Last day',
    moreTitle: 'More',
    more: 'More — issuer, reference, who it’s for, document, notes',
    /** The collapsed More's own count, so it never hides a value in effect (the shipped disclosure's contract). */
    moreFilled: (n: number) => `${n} filled in`,
  },

  /** House league's time, as a league admin reads it (hub tab 6, notes ch1–ch2; P2 = a door for everyone who reads it). */
  leagueTime: {
    /** "From the club, at Generate Walk Park, Jul 5 – Aug 29, 2027." */
    source: (places: readonly string[], dates: string) => `From the club${places.length ? `, at ${joinWithAnd([...places])}` : ''}, ${dates}.`,
    /** The door to the club's schedule a week at a time, the one the schedule's name used to be. */
    weekDoor: 'See it a week at a time',
    notUsed: 'Not used yet',
    useItFor: 'Use it for',
    /** The piece's tick hint: "Tick the time U10's games use. Nothing changes until you save." (/marketing 2026-12-09) */
    pieceHint: (division: string, kind: 'games' | 'practices') => {
      const what = `${possessive(division)} ${kind === 'games' ? 'games' : 'practices'}`;
      return `Tick the time ${what} use. Nothing changes until you save. Unticked time goes back to Not used yet.`;
    },
    /** The question's body when time is taken off a division. */
    backTo: (hours: string) => `That time, ${hours}, goes back to Not used yet.`,
  },

  /** A club with no permits (ask 11 = A): two doors kept, three places cleared. */
  noPermit: {
    setupTitle: 'Hold a permit?',
    setupAsk: 'Add it, and the club’s time is tracked for you.',
    /** Permits, reached by an older house league door with no permit at the club: the one door that gives the time. */
    giveLeague: 'Give house league its time',
    newSchedule: 'New schedule',
  },
} as const;

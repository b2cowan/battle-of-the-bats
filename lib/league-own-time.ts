import { formatTime, isUuid, joinWithAnd, pluralize, possessive } from './utils';
import { formatStoredDate, isCalendarDate } from './timezone';
import { weekdayCount, weekdayOne } from './permit-words';
import { SETTINGS_LIMITS, isClock } from './club-schedule-settings';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * HOUSE LEAGUE'S OWN TIME — the form's request, the server's answers and the words (Scheduling end to end Stage 6; plan
 * docs/projects/active/SCHEDULING_END_TO_END_PLAN.md §5 Stage 6, rulings S6·1–S6·9; drawing
 * SCHEDULING_STAGE6_DRAWINGS.html tabs 1, 2, 3, 5 and 8). Client-safe: the window reads it, and so does the route.
 *
 * ⚖ ONE MODEL OF TIME (/dba Finding #62): the time a season adds is a club schedule, final when added, with no permit, held
 * by house league and marked with the season (`club_schedules.league_season_id`). The server side is
 * lib/league-own-time-server.ts; the route is app/api/admin/house-league/seasons/[seasonId]/time/own.
 * ⚖ A PERMITTED PLACE (S6·1): a venue on any date a club permit there runs refuses a league admin WHOLE, by the permit's
 * name. An owner or an admin (S6·9) gives the club's time from the permit there instead.
 *
 * The words were settled by /marketing and accepted by the owner on 2026-11-30 (build prompt, Session F step 11).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The form, as the window sends it: one row of hours at one venue (no name, no changeover, no dates off — S6 drawing). */
export interface OwnTimeForm {
  venueId: string;
  facilityIds: string[];
  weekdays: number[];
  /** "HH:MM", 24-hour, as New schedule's row sends it. */
  startTime: string;
  endTime: string;
  slotMinutes: number;
  startsOn: string;
  endsOn: string;
}

/** The slot lengths the form offers (New schedule's Each slot reads 15 minutes to 8 hours; the form offers the common ones). */
export const OWN_TIME_SLOT_MINUTES = [30, 45, 60, 75, 90, 120, 150, 180] as const;

/** A slot another booking already holds — left out, and listed (drawing tab 2). */
export interface OwnTimeHeld { startsAt: string; endsAt: string; ownerName: string; kind: string | null }

/** What comes off a change or a removal — the question's counts (S6·3, drawing tab 5). */
export interface OwnTimeComingOff {
  slots: number;
  /** Games on that time, by division: they stay where they are and leave the division's game time. */
  games: { divisionName: string; count: number }[];
  /** Practices still to come on it, by division: removed. Past ones stay. */
  practices: { divisionName: string; count: number }[];
}

/** The preview the form's live lines read (the count, the held box, the permit answer, the question). */
export interface OwnTimePreview {
  /** Slots the time cuts (kept past ones included on a change). */
  slots: number;
  /** Of those, the ones no other booking holds: what Add adds. */
  free: number;
  /** Each free slot's weekday, with how many days and slots fall on it — the count line. */
  byWeekday: { weekday: number; days: number; slots: number }[];
  /** Every slot left out, earliest first. */
  held: OwnTimeHeld[];
  /** 'own': the season's own time. 'club': an owner or an admin on a permitted place gives the club's time from it (S6·9).
   *  'refused': a league admin on a permitted place (S6·1). */
  gives: 'own' | 'club' | 'refused';
  /** The permit that holds the place on one of the dates (null: the place is free). */
  permit: { name: string; endsOn: string } | null;
  /** On a change or a removal only. */
  comingOff?: OwnTimeComingOff;
}

/** A real calendar day (2026-02-31 is not): the house's one check. */
const isDay = (v: unknown): v is string => typeof v === 'string' && isCalendarDate(v);

/** The form off a request body, or the first thing wrong with it in words. The server checks the place and the cut. */
export function readOwnTimeForm(raw: unknown): { ok: true; form: OwnTimeForm } | { ok: false; error: string } {
  const b = (raw ?? {}) as Record<string, unknown>;
  if (!isUuid(b.venueId)) return { ok: false, error: OWN_TIME_WORDS.pickVenue };
  if (!Array.isArray(b.facilityIds) || !b.facilityIds.every(isUuid) || b.facilityIds.length > 40) return { ok: false, error: OWN_TIME_WORDS.pickFacilities };
  if (!Array.isArray(b.weekdays) || !b.weekdays.length || !b.weekdays.every(d => Number.isInteger(d) && d >= 1 && d <= 7)) return { ok: false, error: OWN_TIME_WORDS.pickDays };
  if (!isClock(b.startTime) || !isClock(b.endTime) || b.endTime <= b.startTime) return { ok: false, error: OWN_TIME_WORDS.pickHours };
  const slotMinutes = Number(b.slotMinutes);
  const { min, max } = SETTINGS_LIMITS.slotMinutes;
  if (!Number.isInteger(slotMinutes) || slotMinutes < min || slotMinutes > max) return { ok: false, error: OWN_TIME_WORDS.pickSlot };
  if (!isDay(b.startsOn) || !isDay(b.endsOn)) return { ok: false, error: OWN_TIME_WORDS.pickDates };
  if (b.endsOn < b.startsOn) return { ok: false, error: OWN_TIME_WORDS.lastBeforeFirst };
  return {
    ok: true,
    form: {
      venueId: b.venueId, facilityIds: [...new Set(b.facilityIds as string[])], weekdays: [...new Set(b.weekdays as number[])].sort((x, y) => x - y),
      startTime: b.startTime, endTime: b.endTime, slotMinutes, startsOn: b.startsOn, endsOn: b.endsOn,
    },
  };
}

/** "39 slots: 3 each Saturday, 13 Saturdays." — or, when the days don't share one shape, "52 slots over 26 days." */
export function ownTimeCountLine(p: Pick<OwnTimePreview, 'free' | 'byWeekday'>): string {
  const total = pluralize(p.free, 'slot');
  const w = p.byWeekday.filter(x => x.slots > 0);
  if (w.length === 1 && w[0].days > 0 && w[0].slots % w[0].days === 0) {
    return `${total}: ${w[0].slots / w[0].days} each ${weekdayOne(w[0].weekday)}, ${weekdayCount(w[0].days, w[0].weekday)}.`;
  }
  const days = w.reduce((n, x) => n + x.days, 0);
  return `${total} over ${pluralize(days, 'day')}.`;
}

/** One held slot, as the amber box lists it: "Sat, Jun 19, 9:00 a.m.: U13 Hawks practice". */
export function ownTimeHeldLine(h: OwnTimeHeld, dayOf: (iso: string) => { date: string; time: string }): string {
  const at = dayOf(h.startsAt);
  const what = h.kind ? `${h.ownerName} ${h.kind.replace(/_/g, ' ')}` : h.ownerName;
  return `${formatStoredDate(at.date)}, ${formatTime(at.time)}: ${what}`;
}

/** The question's body on a change or a removal (S6·3): what is on the time and what happens to it. Null: nothing on it. */
export function ownTimeComingOffLine(c: OwnTimeComingOff): string | null {
  const parts: string[] = [];
  for (const g of c.games) parts.push(`${g.divisionName} has ${pluralize(g.count, 'game')} on it. ${g.count === 1 ? 'It stays where it is' : 'They stay where they are'}, but the time leaves ${possessive(g.divisionName)} game time.`);
  for (const p of c.practices) parts.push(`${p.divisionName} has ${pluralize(p.count, 'practice')} still to come on it. ${p.count === 1 ? 'It is' : 'They are'} removed with it.`);
  return parts.length ? parts.join(' ') : null;
}

/** How many practices a change or a removal takes off — the red button's number. */
export const ownTimePracticesOff = (c: OwnTimeComingOff | undefined) => (c?.practices ?? []).reduce((n, p) => n + p.count, 0);

/** The words (settled by /marketing, accepted by the owner 2026-11-30: "your own time" here, where the reader added it;
 *  "house league's own time" in the club's Schedules, where the reader is the club). */
export const OWN_TIME_WORDS = {
  door: 'Add your own time',
  doorGives: 'Give house league time',
  title: 'Add your own time',
  titleGives: 'Give house league time',
  hint: 'For a venue the club holds no permit for, such as a school field you book yourselves.',
  hintGives: 'From one of the club’s permits, or at a venue the club holds no permit for, such as a school field.',
  // Scheduling simplicity pass 4a: the row's name is "Not used yet" since stage 5 (only the club gives; house league uses).
  joins: 'They join house league’s time, marked “Not used yet”.',
  checked: (venue: string) => `Checked against every booking at ${venue}.`,
  add: (n: number) => `Add ${pluralize(n, 'slot')}`,
  give: (n: number) => `Give ${pluralize(n, 'slot')}`,
  addWaiting: 'Add slots',
  heldSome: (free: number, total: number) => `${free} of the ${pluralize(total, 'slot')} are free.`,
  heldSub: (n: number) => `${n === 1 ? '1 is' : `${n} are`} left out because another booking has ${n === 1 ? 'it' : 'them'}:`,
  heldNone: 'None of these times is free.',
  heldNoneSub: 'Another booking has every slot. Pick other days or hours.',
  heldMore: (n: number) => `and ${n} more`,
  permitTitle: (venue: string, permit: string, endsOn: string) => `${venue} is on the club’s ${permit} permit until ${formatStoredDate(endsOn)}.`,
  permitSub: 'Time there comes from the club. Ask for it, and an owner or an admin is told.',
  fromPermit: (permit: string) => `From the club’s ${permit} permit.`,
  fromPermitSub: 'This gives house league that time, marked “Not used yet”.',
  /** "Your own time at " + the place's name (a door) + " · Jun 5 to Aug 28" (drawing tab 1, the saved window). */
  sectionLead: 'Your own time at ',
  // dot-join-ok: the section's tag: whose time and how many slots (two items)
  sectionTag: (n: number) => `Your own time · ${pluralize(n, 'slot')}`,
  foot: 'The club’s time changes in the club’s schedule. Your own time changes here.',
  change: 'Save',
  remove: 'Remove this time',
  changeOff: (n: number) => `${pluralize(n, 'slot')} come${n === 1 ? 's' : ''} off. If games or practices are on ${n === 1 ? 'it' : 'them'}, Save asks first.`,
  askChange: (n: number) => `Take ${pluralize(n, 'slot')} off?`,
  askChangeBody: (n: number, venue: string) => `${pluralize(n, 'slot')} at ${venue} ${n === 1 ? 'leaves' : 'leave'} house league’s time.`,
  askRemove: (venue: string) => `Remove the time at ${venue}?`,
  askRemoveEmpty: (n: number) => `Nothing is on it yet. Its ${pluralize(n, 'slot')} ${n === 1 ? 'leaves' : 'leave'} house league’s time.`,
  saveAndRemove: (n: number) => `Save and remove ${pluralize(n, 'practice')}`,
  removeAnd: (n: number) => (n ? `Remove, with ${pluralize(n, 'practice')}` : 'Remove'),
  // Refusals (the route's, said in the form's red line).
  pickVenue: 'Choose a venue.',
  pickFacilities: 'Pick the facilities again.',
  pickDays: 'Choose the days.',
  pickHours: 'Give a start and a later end.',
  pickSlot: 'A slot is between 15 minutes and 8 hours long.',
  pickDates: 'Give the first and the last day.',
  lastBeforeFirst: 'The last day is before the first.',
  beforeToday: 'Pick days from today on.',
  outsideSeason: (from: string | null, until: string | null) =>
    from && until ? `Pick days inside the season, ${formatStoredDate(from)} to ${formatStoredDate(until)}.` : 'Pick days inside the season.',
  noneFree: 'Another booking has every one of these times. Pick other days or hours.',
  permitRefused: (venue: string, permit: string, endsOn: string) =>
    `${venue} is on the club’s ${permit} permit until ${formatStoredDate(endsOn)}. Time there comes from the club: ask for it.`,
  notOwn: 'That time isn’t this season’s own any more. Open House league’s time again.',
  changed: 'The time changed since you opened it. Open House league’s time again.',
  noScheduler: 'Your club’s plan doesn’t include club schedules, so time can’t be added here.',
  notSaved: 'The time wasn’t saved. Try again.',
  /** The send was refused after the save: the draft is deleted before this is said, so a retry adds it once. */
  notSent: 'The time wasn’t added. Try again in a moment.',
  // The club's Schedules (S6·10): a season's own time is marked, read there, and changed only in House league's time.
  schedulesMark: (season: string) => `House league’s own time for ${season}`,
  schedulesReadOnly: (season: string) => `This is house league’s own time for ${season}. Change it in House league’s time.`,
  schedulesDoor: 'Open House league’s time',
  // Completing the season (S6·12): its own time ends from tomorrow, the way Remove does. /marketing 2026-11-30 (Session F's
  // sixth build session): finishEnds and Done kept; finishNotEnded says "your" and names the Remove this time button.
  /** The Complete window's "what changes" line, one per place with anything after today. */
  finishEnds: (venue: string, practices: number) => {
    const ends = venue ? `Your own time at ${venue} ends after today.` : 'Your own time ends after today.';
    return practices ? `${ends} ${pluralize(practices, 'practice')} still to come ${practices === 1 ? 'is' : 'are'} removed with it.` : ends;
  },
  /** Said in the Complete window after the finish, when ending the time failed (the season is complete either way). */
  finishNotEnded: (venues: readonly string[]) => {
    const named = venues.filter(Boolean);
    const where = named.length ? `at ${joinWithAnd([...new Set(named)])} ` : '';
    return `The season is complete, but your own time ${where}couldn’t be ended. Reopen the season, choose Remove this time in House league’s time, then complete it again.`;
  },
  finishDone: 'Done',
  /** The window's title once the season HAS completed (it no longer asks; /design 2026-11-30). */
  finishTitle: (season: string) => `${season} is complete`,
  finishPhoneTitle: 'The season is complete',
} as const;

/** Where a season's own time is changed: that season's House league's time (S6·10's door, the server's refusal). */
export const ownTimeHref = (orgSlug: string, seasonId: string) => `/${orgSlug}/admin/house-league/seasons/${seasonId}/schedule?time=1`;

/** "Field" / "Field 1 and Field 2" — the facilities a row names, for the section's line. */
export const facilitiesLine = (names: readonly string[]) => joinWithAnd(names.filter(Boolean));

/**
 * club-time-words.ts — EVERY SENTENCE ABOUT WHOSE TIME IT IS, in one place (Scheduling simplicity pass, Session A; owner
 * rulings 2026-12-07, asks 2, 3 and 4; hub 7XsduQX9bKUCbAGyWA2DgT tabs 4 and 8). Client-safe, pure. Built from the one
 * answer (`lib/club-time.ts`); every booking form, every save's refusal and the club calendar's mark speak through here.
 *
 * ⚖ ONLY SOMEONE WHO CAN OPEN PERMITS EVER READS THE WORD "PERMIT" (ask 3). Everyone else reads "the club's time". So no
 * sentence here says it: a Permits reader gets the same sentence, and the form puts a door after it ("See the permit",
 * `CLUB_TIME_WORDS.seePermit`). A guard test holds every sentence to that.
 * ⚖ Every line that lets a booking through says so ("You can still add the game."); a refusal reads first and offers the
 * team's own time that day (tab 4 note 6). Times only through `formatTime` (via `formatTimeRange`). The field in the
 * sport's word (`facilityWords`).
 *
 * Copy status: the hub's words, placeholders until /marketing has read them on the built screen.
 */
import { endSentence, formatTimeRange, joinWithAnd, possessive } from './utils.ts';
import { formatStoredDate, utcToZonedInputs } from './timezone.ts';
import { facilityWords } from './venue-clash-words.ts';
import { weekdayPlural } from './permit-words.ts';
import { nearestOwn, type ClubCover, type ClubTime } from './club-time.ts';

/** What a sentence needs besides the answer. */
export interface ClubTimeWordsContext {
  sport: string | null | undefined;
  /** The booker's name: a team ("15U AAA") or a division ("U10"). Empty for a booker the club never gives time to. */
  booker: string;
  /** "game", "practice", "day" (a tryout day), and its plural for a weekly run. */
  noun: string;
  nounPlural?: string;
  /** Adding, or saving a change to one that stands. */
  mode?: 'add' | 'save';
}

/** One line under the place. `tone`: quiet (grey, the hours the club has), warn (amber, told), refuse (red, the save is
 *  greyed). `permitId`: the one permit it is about, for a Permits reader's door; `offer`: the team's own time to use. */
export interface ClubTimeLine {
  tone: 'quiet' | 'warn' | 'refuse';
  text: string;
  permitId: string | null;
  offer: { startMs: number; endMs: number; label: string } | null;
}

/** A coach's event type as a sentence's noun: "practice", "event", "day" (a tryout day), else "game". */
export const coachNoun = (eventType: string): string =>
  eventType === 'practice' ? 'practice' : eventType === 'team_event' ? 'event' : eventType === 'tryout' ? 'day' : 'game';

/** The refusal's offer ("Use 9:30–11:00 a.m.") as a form's inputs, in the club's zone: a date and time each end. */
export function ownTimeInputs(o: { startMs: number; endMs: number }) {
  const s = utcToZonedInputs(new Date(o.startMs).toISOString());
  const e = utcToZonedInputs(new Date(o.endMs).toISOString());
  return { startsAt: `${s.date}T${s.time}`, endsAt: `${e.date}T${e.time}`, startTime: s.time, endTime: e.time };
}

export const CLUB_TIME_WORDS = {
  /** The Permits reader's door after the sentence (ask 3). Nobody else is shown it. */
  seePermit: 'See the permit',
  /** The calendar's mark on a booking made on time the club didn't give (ask 9, second choice). */
  notTheirs: (booker: string) => `Not ${possessive(booker)} time`,
  /** The booker's name in the calendar's mark when the booking is house league's (its time is given to house league). */
  houseLeague: 'house league',
  /** House league's two doors under its told line (tab 4). */
  openTimes: (division: string) => `See ${possessive(division)} open times there`,
  askForTime: 'Ask the club for this time',
  /** Organization › Settings (tab 6). */
  settingTitle: 'Booking on the club’s time',
  settingLabel: 'Let coaches and house league book club time you haven’t given them',
  settingHint: 'On a field you hold a permit for, inside its hours. They’re told it isn’t their time, and your calendar marks the booking. The club’s owner and admins can always book.',
  settingSaved: (on: boolean) => on
    ? 'Coaches and house league can book club time you haven’t given them.'
    : 'Coaches and house league can book only the club time you’ve given them.',
  settingFailed: 'That didn’t save. Try again.',
  /** The one-time pointer on the club's first permit (tab 6). The door's words are `pointerDoor`. */
  pointer: 'Permit added. Coaches and house league can still book this time, and are told it isn’t theirs.',
  pointerDoor: 'Change this in Settings ›',
} as const;

/** The place as a reader says it: "Field 1" in the sport's word, or the venue's name when no field was picked. */
const placeWords = (t: Pick<ClubTime, 'placeName' | 'onField'>, sport: string | null | undefined) =>
  t.onField ? facilityWords(sport, t.placeName) || t.placeName : t.placeName;

/** The one permit an answer is about (a Permits reader's door), or null. */
const permitOf = (t: ClubTime) => (t.kind === 'yours' ? null : t.permitId);

const outcome = (ctx: ClubTimeWordsContext, many = false) =>
  `You can still ${ctx.mode === 'save' ? 'save' : 'add'} the ${many ? ctx.nounPlural ?? `${ctx.noun}s` : ctx.noun}.`;

/** "Sundays, 8:00 a.m.–2:00 p.m." — the hours the club has, one stretch or several. */
export function coversWords(covers: readonly ClubCover[]): string {
  const one = (c: ClubCover) => {
    const days = [...new Set(c.weekdays)].sort((a, b) => a - b);
    return `${days.length === 7 ? 'every day' : joinWithAnd(days.map(weekdayPlural))}, ${formatTimeRange(c.startTime, c.endTime)}`;
  };
  const parts = covers.map(one);
  return parts.length <= 1 ? parts[0] ?? '' : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

const clubClock = (ms: number) => utcToZonedInputs(new Date(ms).toISOString()).time;

/** "Use 9:30–11:00 a.m." — the refusal's offer, from the team's own time that day, nearest to what was typed (A3). */
function offerOf(t: ClubTime, startMs: number | undefined): ClubTimeLine['offer'] {
  // A start that isn't a time yet (NaN from an unparseable field) offers nothing, rather than an arbitrary slot.
  if (t.kind !== 'not_given' || !t.refused || startMs === undefined || !Number.isFinite(startMs)) return null;
  const o = nearestOwn(t.own, startMs);
  return o ? { ...o, label: `Use ${formatTimeRange(clubClock(o.startMs), clubClock(o.endMs))}` } : null;
}

/** The refusal's sentence: "15U AAA can only use Field 1 at times the club has given it." The booker opens it, so a
 *  lower-case one ("house league", a practice asked for no division) takes a capital here. */
const refusalLead = (place: string, ctx: ClubTimeWordsContext) =>
  `${ctx.booker.charAt(0).toUpperCase()}${ctx.booker.slice(1)} can only use ${place} at times the club has given it.`;

/**
 * THE SECOND LINE for one booking (tab 4), or null when there is nothing to say (`yours`).
 *   outside:   "The club doesn’t have Field 1 at this time. It has it Sundays, 8:00 a.m.–2:00 p.m. You can still add the game."
 *   date off:  "The club doesn’t have Field 1 on Oct 12 (Thanksgiving). You can still add the game."
 *   told:      "The club hasn’t given 15U AAA Field 1 at this time. You can still add the game."
 *   refused:   "15U AAA can only use Field 1 at times the club has given it. This isn’t one of them."  (+ "Use 9:30–11:00 a.m.")
 * `startMs`: the booking's start, for the refusal's nearest offer.
 */
export function clubTimeLine(t: ClubTime | null | undefined, ctx: ClubTimeWordsContext, startMs?: number): ClubTimeLine | null {
  if (!t || t.kind === 'yours') return null;
  const place = placeWords(t, ctx.sport);
  if (t.kind === 'outside') {
    const has = coversWords(t.covers);
    return {
      tone: 'quiet',
      text: `The club doesn’t have ${place} at this time.${has ? ` ${endSentence(`It has it ${has}`)}` : ''} ${outcome(ctx)}`,
      permitId: t.permitId, offer: null,
    };
  }
  if (t.kind === 'date_off') {
    return {
      tone: 'quiet',
      text: `The club doesn’t have ${place} on ${formatStoredDate(t.day, { withYear: false })}${t.note ? ` (${t.note})` : ''}. ${outcome(ctx)}`,
      permitId: t.permitId, offer: null,
    };
  }
  if (t.refused) {
    return { tone: 'refuse', text: `${refusalLead(place, ctx)} This isn’t one of them.`, permitId: t.permitId, offer: offerOf(t, startMs) };
  }
  return { tone: 'warn', text: `The club hasn’t given ${ctx.booker} ${place} at this time. ${outcome(ctx)}`, permitId: t.permitId, offer: null };
}

/** "Nov 3 and Nov 10", "Nov 3, Nov 10, Nov 17, Nov 24 and 2 more" — the dates a weekly run's line names. */
function dateList(days: readonly string[]): string {
  const named = days.slice(0, 4).map(d => formatStoredDate(d, { withYear: false }));
  const rest = days.length - named.length;
  return rest > 0 ? `${named.join(', ')} and ${rest} more` : joinWithAnd(named);
}

/**
 * THE SECOND LINE for a weekly run, checked date by date (ruling 8): the strongest state among the dates (refused, then told,
 * then the hours the club has), naming the dates it is about. `perDate[i]` answers `days[i]` (a club day "YYYY-MM-DD").
 * One date reads as `clubTimeLine`.
 */
export function clubTimeSeriesLine(
  perDate: readonly (ClubTime | null | undefined)[],
  days: readonly string[],
  ctx: ClubTimeWordsContext,
): ClubTimeLine | null {
  if (perDate.length <= 1) return clubTimeLine(perDate[0], ctx);
  const n = perDate.length;
  const pick = (want: (t: ClubTime) => boolean) => perDate.flatMap((t, i) => (t && want(t) ? [{ t, day: days[i] }] : []));
  const refused = pick(t => t.kind === 'not_given' && t.refused);
  const told = pick(t => t.kind === 'not_given' && !t.refused);
  const lacks = pick(t => t.kind === 'outside' || t.kind === 'date_off');
  const which = (k: number, list: { day: string }[]) =>
    k === n ? `on all ${n} dates` : `on ${k} of the ${n} dates: ${dateList(list.map(x => x.day))}`;
  if (refused.length) {
    const place = placeWords(refused[0].t, ctx.sport);
    const k = refused.length;
    const tail = k === n ? `None of the ${n} dates is.` : `${k} of the ${n} dates aren’t: ${dateList(refused.map(x => x.day))}.`;
    return { tone: 'refuse', text: `${refusalLead(place, ctx)} ${tail}`, permitId: permitOf(refused[0].t), offer: null };
  }
  if (told.length) {
    const place = placeWords(told[0].t, ctx.sport);
    return {
      tone: 'warn',
      text: `The club hasn’t given ${ctx.booker} ${place} at this time ${which(told.length, told)}. ${outcome(ctx, true)}`,
      permitId: permitOf(told[0].t), offer: null,
    };
  }
  if (lacks.length) {
    const first = lacks[0].t;
    const place = placeWords(first, ctx.sport);
    const hours = lacks.find(x => x.t.kind === 'outside')?.t;
    const has = hours?.kind === 'outside' ? coversWords(hours.covers) : '';
    return {
      tone: 'quiet',
      text: `The club doesn’t have ${place} at this time ${which(lacks.length, lacks)}.${has ? ` ${endSentence(`It has it ${has}`)}` : ''} ${outcome(ctx, true)}`,
      permitId: permitOf(first), offer: null,
    };
  }
  return null;
}

/** A weekly run's per-date mark in its list of dates: "Not 15U AAA’s time", "Outside the club’s time", "The club’s date off
 *  (Thanksgiving)". Null for nothing to say. */
export function clubTimeDateMark(t: ClubTime | null | undefined, booker: string): string | null {
  if (!t || t.kind === 'yours') return null;
  if (t.kind === 'not_given') return CLUB_TIME_WORDS.notTheirs(booker);
  if (t.kind === 'date_off') return `The club’s date off${t.note ? ` (${t.note})` : ''}`;
  return 'Outside the club’s time';
}

/** The server's refusal (a save route's 409): the same words the form shows in red. */
export function clubTimeRefusalWords(refused: readonly ClubTime[], total: number, ctx: ClubTimeWordsContext): string {
  if (total <= 1) return clubTimeLine(refused[0], ctx)?.text ?? '';
  // A weekly run's refusal names its refused dates out of the whole run; the dates that are fine add nothing to say.
  const rest = Math.max(0, total - refused.length);
  const perDate: (ClubTime | null)[] = [...refused, ...Array.from({ length: rest }, () => null)];
  const days = [...refused.map(t => t.day), ...Array.from({ length: rest }, () => '')];
  return clubTimeSeriesLine(perDate, days, ctx)?.text ?? '';
}

/**
 * ⚖ "Only the first line shows" (tab 4 note 2): when the booking already there belongs to whom the club gave the time to,
 * the clash line says it, and the told line would repeat it. A refusal always shows: the save hangs on it.
 */
export function clashSaysIt(t: ClubTime | null | undefined, clashOwnerNames: readonly string[]): boolean {
  return t?.kind === 'not_given' && !t.refused && t.givenToNames.some(n => clashOwnerNames.includes(n));
}

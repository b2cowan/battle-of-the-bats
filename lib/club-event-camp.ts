/**
 * CAMPS AND CLINICS — THE PURE RULES (Board Ready Stage 7, Session 2; plan BOARD_READY_PLAN.md §5 Stage 7, rulings 11, 12, 14, 17;
 * Session 1 asks C2, C3, C10, C14 and C16, all ruled A 2026-12-17; mig 660). No server imports, so the window, the session window,
 * the camp's page, the calendar, the public page, the routes and the unit tests read one statement of: what a session holds, what
 * makes it whole, the camp's own settings, its span, and how its days, time and price are written.
 *
 *   · C2 — Camp and Clinic are one thing, two labels. Any session is a run of days or chosen dates; a new camp's first session
 *     starts on "A run of days", a new clinic's on "Chosen dates".
 *   · ruling 11 / C3 — a session has a name, its days, one time each day, its own spots and price, and an optional early-bird
 *     price. A new session starts with the last one's. A camp needs at least one. The event's first and last day are READ from
 *     its sessions (the database keeps the event row in step, mig 660).
 *   · ruling 12 — Who it's for is birth years (January 1), either side open; Overnight yes or no.
 *   · C10 — a deposit on each session that has one (mig 667; owner 2026-12-21) and the camp's "The rest is due by" (asked once any
 *     session has a deposit), and an early-bird date, on a priced camp only.
 *   · C14 / ruling 17 — Camp and Clinic start Exempt; the 15-and-older, overnight and one-session-clinic warnings never block.
 */
import { formatTimeRange, isUuid, joinWithAnd } from './utils';
import { addCalendarDays, formatEventDateRange, formatShortWeekdayDate, formatStoredDate, isCalendarDate, zonedWallClockToUtc } from './timezone';
import { checkBornYears, JAN_1, bornMeta } from './born-years';
import { money, moneyField, parseMoney } from './club-event-price';
import { CAMP_WORDS as C } from './club-event-camp-words';
import { weekdayOf } from './permit-time';
import { weekdayPlural } from './permit-words';
import type { ClubEventKind } from './club-events';

export const isCampKind = (kind: string | null | undefined): kind is 'camp' | 'clinic' => kind === 'camp' || kind === 'clinic';

export const SESSION_NAME_MAX = 60;
/** The most days in one session (mig 660's CHECK). */
export const SESSION_DAYS_MAX = 120;
/** The most spots a session offers (mig 660's CHECK, as an event's). */
const SESSION_SPOTS_MAX = 5000;
/** The most sessions one camp holds (not a database limit: the window's list stays a list). */
export const CAMP_SESSIONS_MAX = 40;

type SessionDayMode = 'run' | 'dates';

/** A stored session. */
export type CampSession = {
  id: string;
  name: string;
  mode: SessionDayMode;
  /** Every day it runs, YYYY-MM-DD, sorted. */
  days: string[];
  /** HH:MM. */
  startTime: string;
  endTime: string;
  spots: number;
  /** Cents, or null for free. */
  priceCents: number | null;
  earlyPriceCents: number | null;
  /** Cents a family may pay first (C10, mig 667), or null: all of it is asked. Never above the lowest price. */
  depositCents: number | null;
  /** The club cancelled it (the event read says so; a session typed in the window never does). */
  cancelled?: boolean;
};

/** A camp's own settings (mig 660's club_events columns). */
export type CampSettings = {
  bornFrom: number | null;
  bornTo: number | null;
  overnight: boolean;
  earlyBirdUntil: string | null;
  restDueOn: string | null;
  /** Session 3 (mig 666, C8): "Accept sign-ups while there are spots" — off by default. */
  autoAccept: boolean;
  /** Session 3 (mig 666, C9): "Offer a freed spot for N days", 1 to 14, 3 by default. */
  offerDays: number;
};

export const OFFER_DAYS_DEFAULT = 3;
export const OFFER_DAYS_MAX = 14;

export const NO_CAMP_SETTINGS: CampSettings = {
  bornFrom: null, bornTo: null, overnight: false, earlyBirdUntil: null, restDueOn: null,
  autoAccept: false, offerDays: OFFER_DAYS_DEFAULT,
};

/** What a camp or clinic carries beside the event's own fields. */
export type CampFacts = { settings: CampSettings; sessions: CampSession[] };

/** What the session window sends: every field as typed. `id` is made by the window for a new session (a save sent twice adds it
 *  once, mig 660 `club_event_sessions_set`). */
export type SessionDraft = {
  id: string;
  name: string;
  mode: string;
  firstDay: string;
  lastDay: string;
  dates: string[];
  startTime: string;
  endTime: string;
  spots: string;
  price: string;
  earlyPrice: string;
  /** Absent in a window opened before mig 667: read as none. */
  deposit?: string;
};

export type SessionField = 'name' | 'firstDay' | 'lastDay' | 'dates' | 'startTime' | 'endTime' | 'spots' | 'price' | 'earlyPrice' | 'deposit';
export type SessionFieldErrors = Partial<Record<SessionField, string>>;

export const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Every day from `first` to `last`, both included (never more than SESSION_DAYS_MAX + 1, so a bad range can't run away). */
function runDays(first: string, last: string): string[] {
  const out: string[] = [];
  for (let d = first; d <= last && out.length <= SESSION_DAYS_MAX; d = addCalendarDays(d, 1)) out.push(d);
  return out;
}

/** Prove a session. The errors are keyed by field, so the window's line and the route's refusal are the same words. */
export function checkSessionDraft(draft: SessionDraft): { ok: true; value: CampSession } | { ok: false; errors: SessionFieldErrors } {
  const errors: SessionFieldErrors = {};
  const name = str(draft.name).trim().replace(/\s+/g, ' ');
  if (!name) errors.name = C.check.name;
  else if (name.length > SESSION_NAME_MAX) errors.name = C.check.nameLong;

  const mode: SessionDayMode = draft.mode === 'dates' ? 'dates' : 'run';
  let days: string[] = [];
  if (mode === 'run') {
    const first = str(draft.firstDay).trim();
    const last = str(draft.lastDay).trim() || first;
    if (!isCalendarDate(first)) errors.firstDay = C.check.firstDay;
    else if (!isCalendarDate(last)) errors.lastDay = C.check.lastDay;
    else if (last < first) errors.lastDay = C.check.lastBeforeFirst;
    else {
      days = runDays(first, last);
      if (days.length > SESSION_DAYS_MAX) errors.lastDay = C.check.runLong;
    }
  } else {
    const picked = (Array.isArray(draft.dates) ? draft.dates : []).map(d => str(d).trim());
    days = [...new Set(picked.filter(d => isCalendarDate(d)))].sort();
    if (!days.length) errors.dates = C.check.dates;
    else if (days.length > SESSION_DAYS_MAX) errors.dates = C.check.datesMany;
  }

  const startTime = str(draft.startTime).trim().slice(0, 5);
  const endTime = str(draft.endTime).trim().slice(0, 5);
  if (!CLOCK.test(startTime)) errors.startTime = C.check.startTime;
  if (!CLOCK.test(endTime)) errors.endTime = C.check.endTime;
  else if (CLOCK.test(startTime) && endTime <= startTime) errors.endTime = C.check.endBeforeStart;

  const spotsText = str(draft.spots).trim();
  const spots = /^\d{1,5}$/.test(spotsText) ? Number(spotsText) : NaN;
  if (!(spots >= 1 && spots <= SESSION_SPOTS_MAX)) errors.spots = C.check.spots;

  const priceText = str(draft.price).trim();
  const price = priceText ? parseMoney(priceText) : null;
  if (priceText && price == null) errors.price = C.check.price;
  const earlyText = str(draft.earlyPrice).trim();
  const early = earlyText ? parseMoney(earlyText) : null;
  if (earlyText && early == null) errors.earlyPrice = C.check.earlyPrice;
  else if (early != null && !(price != null && early < price)) errors.earlyPrice = C.check.earlyNotLower;
  // A free session has no deposit: one left behind is dropped, never refused (the settings' own rule for a hidden field).
  const depositText = price ? str(draft.deposit).trim() : '';
  const deposit = depositText ? parseMoney(depositText) : null;
  if (depositText && !deposit) errors.deposit = C.check.deposit;
  else if (deposit != null && deposit > (early || price!)) errors.deposit = C.check.depositHigh;

  if (!isUuid(str(draft.id))) errors.name = errors.name ?? C.check.sessionFix;
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { id: draft.id, name, mode, days, startTime, endTime, spots, priceCents: price, earlyPriceCents: early, depositCents: deposit },
  };
}

/** The window's draft of a stored session. */
export function sessionDraftOf(s: CampSession): SessionDraft {
  return {
    id: s.id, name: s.name, mode: s.mode,
    firstDay: s.mode === 'run' ? s.days[0] ?? '' : '', lastDay: s.mode === 'run' ? s.days[s.days.length - 1] ?? '' : '',
    dates: s.mode === 'dates' ? [...s.days] : [],
    startTime: s.startTime, endTime: s.endTime, spots: String(s.spots),
    price: moneyField(s.priceCents), earlyPrice: moneyField(s.earlyPriceCents), deposit: moneyField(s.depositCents),
  };
}

/**
 * A new session's draft (ruling 11: it starts with the last one's time, spots, price and deposit; C2: a camp's first starts on "A run of
 * days", a clinic's on "Chosen dates"). The days start empty: the club picks them. `newId` is the window's id maker.
 */
export function newSessionDraft(kind: string, last: SessionDraft | null, newId: string): SessionDraft {
  if (last) return { ...last, id: newId, name: '', firstDay: '', lastDay: '', dates: [] };
  return {
    id: newId, name: '', mode: kind === 'clinic' ? 'dates' : 'run', firstDay: '', lastDay: '', dates: [],
    startTime: '', endTime: '', spots: '', price: '', earlyPrice: '', deposit: '',
  };
}

/** The camp's first and last day, from its sessions (C3). Null with no session. */
export function campSpan(sessions: readonly Pick<CampSession, 'days'>[]): { first: string; last: string } | null {
  const days = sessions.flatMap(s => s.days).sort();
  return days.length ? { first: days[0], last: days[days.length - 1] } : null;
}

export const sessionFirstDay = (s: Pick<CampSession, 'days'>): string => [...s.days].sort()[0];

/** When a session starts: its first day at its start time, in the club's zone (mig 666 `club_camp_session_starts_at`). */
export const sessionStartsAt = (s: Pick<CampSession, 'days' | 'startTime'>): string =>
  zonedWallClockToUtc(sessionFirstDay(s), s.startTime) ?? `${sessionFirstDay(s)}T00:00:00Z`; // tz-default: enforced by club_camp_session_starts_at (mig 666) until Stage 3b
export const sessionStarted = (s: Pick<CampSession, 'days' | 'startTime'>, now = new Date().toISOString()): boolean => now >= sessionStartsAt(s);

/** The latest first day among these sessions: the last day a family could sign up on (owner 2026-12-25). Null with no session. */
export const lastSessionStartDay = (sessions: readonly Pick<CampSession, 'days'>[]): string | null =>
  sessions.map(sessionFirstDay).filter(Boolean).sort().at(-1) ?? null;

/**
 * When a camp stops taking sign-ups (owner 2026-12-25): when its last session still on starts, or the end of the club's "Sign up by"
 * day when that is earlier (`signupClosesAt` in lib/club-event-signup.ts puts the two together). Null with every session cancelled:
 * nothing is open then anyway. A started session closes itself. The database asks the same (mig 679 `club_event_signups_close_at`).
 */
export const lastSessionStartsAt = (sessions: readonly Pick<CampSession, 'days' | 'startTime' | 'cancelled'>[]): string | null =>
  sessions.filter(s => !s.cancelled).map(sessionStartsAt).sort().at(-1) ?? null;

/** The last day a family can sign up on: the club's "Sign up by", or the first day of the last session still on when that is
 *  sooner (a session cancelled since can leave the club's day after it). */
export function campSignupByDay(closesOn: string | null, sessions: readonly Pick<CampSession, 'days' | 'cancelled'>[]): string | null {
  const last = lastSessionStartDay(sessions.filter(s => !s.cancelled));
  if (!closesOn || !last) return closesOn ?? last;
  return last < closesOn ? last : closesOn;
}

/** Sessions in the order a family reads them: by first day, then start, then name. */
export function sortSessions<T extends Pick<CampSession, 'days' | 'startTime' | 'name'>>(sessions: readonly T[]): T[] {
  return [...sessions].sort((a, b) => (a.days[0] ?? '').localeCompare(b.days[0] ?? '') || a.startTime.localeCompare(b.startTime)
    || a.name.localeCompare(b.name, 'en-CA', { numeric: true }));
}

/** The earliest session (its time is the event row's, mig 660). */
export const firstSession = <T extends Pick<CampSession, 'days' | 'startTime' | 'name'>>(sessions: readonly T[]): T | null => sortSessions(sessions)[0] ?? null;

/** Is this a priced camp (any session with a price above $0.00)? The deposit, due day and early-bird date show only then. */
export const campIsPriced = (sessions: readonly Pick<CampSession, 'priceCents'>[]): boolean => sessions.some(s => (s.priceCents ?? 0) > 0);

const weekdayShort = (day: string): string => formatShortWeekdayDate(day).split(',')[0];

/**
 * A session's days: "Mon to Fri, Jul 5–9" (a run of up to a week) · "Every day, Jul 5–18" (a longer run) · "Mon, Jul 5" (one
 * day) · "Tuesdays, May 4, 11, 18 and 25" (chosen dates on one weekday) · "May 4, 6, 11 and 13" (chosen dates).
 */
export function sessionDaysLine(s: Pick<CampSession, 'mode' | 'days'>): string {
  const days = [...s.days].sort();
  if (!days.length) return '';
  if (days.length === 1) return formatShortWeekdayDate(days[0]);
  const first = days[0];
  const last = days[days.length - 1];
  if (s.mode === 'run') {
    const range = formatEventDateRange(first, last, false) ?? first;
    return days.length <= 7 ? `${weekdayShort(first)} to ${weekdayShort(last)}, ${range}` : `${C.everyDay}, ${range}`;
  }
  // Chosen dates: the month once, then its days ("May 25, Jun 1 and 8").
  const parts: string[] = [];
  let month = '';
  for (const d of days) {
    const words = formatStoredDate(d, { withYear: false }); // "May 4" (tz-default: a stored day (date-only), never re-zoned)
    const [m, n] = words.split(' ');
    parts.push(m === month ? n : words);
    month = m;
  }
  const oneWeekday = days.every(d => weekdayOf(d) === weekdayOf(first));
  const list = joinWithAnd(parts);
  return oneWeekday ? `${weekdayPlural(weekdayOf(first))}, ${list}` : list;
}

/** "9:00 a.m.–3:00 p.m." */
export const sessionTimeLine = (s: Pick<CampSession, 'startTime' | 'endTime'>): string => formatTimeRange(s.startTime, s.endTime);

/** A session's days and time as the admin row's caption: "Mon to Fri, Jul 5–9 · 9:00 a.m.–3:00 p.m.". */
export const sessionWhenLine = (s: Pick<CampSession, 'mode' | 'days' | 'startTime' | 'endTime'>): string =>
  `${sessionDaysLine(s)} · ${sessionTimeLine(s)}`; // dot-join-ok: drawn (tab 2, the Sessions rows)

/** Does the early bird apply on `today`? Callers pass the day the database charges it on (`club_camp_signup_place` reads
 *  Toronto's until Club time zone Stage 3b), so the price a family reads is the price it pays. */
const earlyBirdRunning = (settings: Pick<CampSettings, 'earlyBirdUntil'>, today: string): boolean =>
  !!settings.earlyBirdUntil && today <= settings.earlyBirdUntil;

/** What a session costs a child who signed up on `signedUpOn` (mig 683 `club_camp_move_child` charges by the same rule: change both). */
export function sessionPriceFor(s: Pick<CampSession, 'priceCents' | 'earlyPriceCents'>, settings: Pick<CampSettings, 'earlyBirdUntil'>, signedUpOn: string): { cents: number; early: boolean } {
  const early = s.earlyPriceCents != null && earlyBirdRunning(settings, signedUpOn);
  return { cents: (early ? s.earlyPriceCents : s.priceCents) ?? 0, early };
}

type Priced = Pick<CampSession, 'priceCents' | 'earlyPriceCents'> & { depositCents?: number | null };
/** A session's own deposit, said on its row only when the camp's sessions ask different ones (one deposit is the money line's). */
const rowDeposit = (s: Priced, all: readonly Priced[]): string | null => {
  const priced = all.filter(x => (x.priceCents ?? 0) > 0);
  return s.depositCents && priced.some(x => (x.depositCents ?? null) !== s.depositCents) ? money(s.depositCents) : null;
};

/** The admin's price words: "$225.00" · "$225.00, $200.00 until May 31" · "Free"; its deposit too where the sessions' (`all`) differ. */
export function sessionPriceAdmin(s: Priced, settings: Pick<CampSettings, 'earlyBirdUntil'>, all: readonly Priced[] = []): string {
  if (!s.priceCents) return C.page.free;
  const price = s.earlyPriceCents != null && settings.earlyBirdUntil
    ? C.page.priceWithEarly(money(s.priceCents), money(s.earlyPriceCents), formatStoredDate(settings.earlyBirdUntil, { withYear: false })) // tz-default: a stored day (date-only), never re-zoned
    : money(s.priceCents);
  const deposit = rowDeposit(s, all);
  return deposit ? C.page.withDeposit(price, deposit) : price;
}

/** The family's price words (C16): "$225.00" · "$200.00 until May 31, then $225.00" while the early bird runs · "Free". */
export function sessionPricePublic(s: Priced, settings: Pick<CampSettings, 'earlyBirdUntil'>, today: string, all: readonly Priced[] = []): string {
  if (!s.priceCents) return C.page.free;
  const price = s.earlyPriceCents != null && earlyBirdRunning(settings, today)
    ? C.public.earlyBird(money(s.earlyPriceCents), formatStoredDate(settings.earlyBirdUntil!, { withYear: false }), money(s.priceCents)) // tz-default: a stored day (date-only), never re-zoned
    : money(s.priceCents);
  const deposit = rowDeposit(s, all);
  return deposit ? C.page.withDeposit(price, deposit) : price;
}

/** "born 2015–2019" (the shipped birth-years words, January 1), or null for any age. */
const campBornWords = (settings: Pick<CampSettings, 'bornFrom' | 'bornTo'>): string | null =>
  bornMeta({ from: settings.bornFrom, to: settings.bornTo }, JAN_1);

/** "day camp" · "overnight camp" (a camp); a clinic says only "overnight" when it is. */
function campDayWord(kind: ClubEventKind, overnight: boolean): string | null {
  if (kind === 'clinic') return overnight ? C.page.overnight : null;
  return overnight ? C.page.overnightCamp : C.page.dayCamp;
}

/** The admin's Who it's for: "Born 2015–2019 · day camp" · "Any age · day camp". */
export function campWhoLine(kind: ClubEventKind, settings: CampSettings): string {
  const born = campBornWords(settings);
  const who = born ? `${born.charAt(0).toUpperCase()}${born.slice(1)}` : C.page.anyAge;
  const day = campDayWord(kind, settings.overnight);
  return day ? `${who} · ${day}` : who; // dot-join-ok: drawn (tab 2, About the camp)
}

/** The public meta's second line (C16): "For children born 2015–2019 · day camp"; null when there is nothing to say. */
export function campPublicWho(kind: ClubEventKind, settings: CampSettings): string | null {
  return C.public.forWhom(campBornWords(settings), campDayWord(kind, settings.overnight)) || null;
}

/** The camp's deposits, read once for every line that says them: null when no session has one (or the due day is missing). `each`
 *  is the one amount every priced session asks, or null when they differ. */
export function campDeposits(sessions: readonly Pick<CampSession, 'priceCents' | 'depositCents'>[], restDueOn: string | null): { each: number | null; due: string } | null {
  const priced = sessions.filter(s => (s.priceCents ?? 0) > 0);
  if (!restDueOn || !priced.some(s => s.depositCents)) return null;
  const first = priced[0].depositCents;
  return { each: first && priced.every(s => s.depositCents === first) ? first : null, due: formatShortWeekdayDate(restDueOn) };
}

/** The About card's Paying line: "$50.00 deposit a session · the rest by Mon, Jun 28" ("Deposits by session · …" when they
 *  differ, each on its own row); null for a free camp. */
export function campPayingLine(facts: CampFacts): string | null {
  if (!campIsPriced(facts.sessions)) return null;
  const d = campDeposits(facts.sessions, facts.settings.restDueOn);
  return !d ? C.page.allOfIt : d.each ? C.page.deposit(money(d.each), d.due) : C.page.deposits(d.due);
}

/** The public page's money line (C16, drawing tab 3): what is owed, and when; null for a free camp. */
export function campOwedLine(facts: CampFacts): string | null {
  if (!campIsPriced(facts.sessions)) return null;
  const d = campDeposits(facts.sessions, facts.settings.restDueOn);
  return !d ? C.public.owedAll : d.each ? C.public.owedDeposit(money(d.each), d.due) : C.public.owedDeposits(d.due);
}

/**
 * /accounting's GST/HST warnings (C14), in the drawing's order. Never a block; the default never flips. `year` is the camp's own
 * year (its first day's), so a child's age is the age they turn that year.
 */
export function campTaxWarnings(kind: ClubEventKind, settings: Pick<CampSettings, 'bornFrom' | 'bornTo' | 'overnight'>,
  sessions: readonly Pick<CampSession, 'days'>[], year: number): string[] {
  const out: string[] = [];
  const oldest = settings.bornFrom ?? settings.bornTo;
  if (oldest != null && year - oldest >= 15) out.push(C.tax.olderYears);
  if (settings.overnight) out.push(C.tax.overnight);
  if (kind === 'clinic' && sessions.some(s => s.days.length === 1)) out.push(C.tax.oneSession);
  return out;
}

/** The camp settings' fields as the window holds them (the draft's own keys). */
export type CampSettingsDraft = {
  bornFrom?: string; bornTo?: string; overnight?: boolean; earlyBirdUntil?: string; restDueOn?: string;
  autoAccept?: boolean; offerDays?: string;
};
export type CampSettingsField = 'bornFrom' | 'bornTo' | 'earlyBirdUntil' | 'restDueOn' | 'offerDays';

/** The draft of a stored camp's settings. */
export function campSettingsDraftOf(s: CampSettings): Required<CampSettingsDraft> {
  return {
    bornFrom: s.bornFrom == null ? '' : String(s.bornFrom), bornTo: s.bornTo == null ? '' : String(s.bornTo), overnight: s.overnight,
    earlyBirdUntil: s.earlyBirdUntil ?? '', restDueOn: s.restDueOn ?? '',
    autoAccept: s.autoAccept, offerDays: String(s.offerDays),
  };
}

/**
 * Prove a camp's settings against its proved sessions. Birth years by January 1 (the shipped check). On a free camp the due day
 * and early-bird date are dropped, never refused (they show only on a priced camp, C10). An early-bird price needs the date; a
 * session's deposit needs the due day; both fall on or before the first day.
 */
export function checkCampSettings(draft: CampSettingsDraft, sessions: readonly CampSession[], thisYear: number):
  { ok: true; value: CampSettings } | { ok: false; errors: Partial<Record<CampSettingsField, string>> } {
  const errors: Partial<Record<CampSettingsField, string>> = {};
  const born = checkBornYears(str(draft.bornFrom), str(draft.bornTo), JAN_1, thisYear);
  if (!born.ok) errors[str(draft.bornFrom).trim() && !/^(?:19|20)\d{2}$/.test(str(draft.bornFrom).trim()) ? 'bornFrom' : 'bornTo'] = born.held;
  const span = campSpan(sessions);
  const priced = campIsPriced(sessions);
  const onOrBeforeFirst = (day: string) => !span || day <= span.first;

  let earlyBirdUntil: string | null = null;
  const early = str(draft.earlyBirdUntil).trim();
  const needsEarly = priced && sessions.some(s => s.earlyPriceCents != null);
  // The early-bird date shows only while a session has an early price; with none, a date left behind is dropped, never refused.
  if (needsEarly && early) {
    if (!isCalendarDate(early)) errors.earlyBirdUntil = C.check.day;
    else if (!onOrBeforeFirst(early)) errors.earlyBirdUntil = C.check.earlyBirdAfter;
    else earlyBirdUntil = early;
  } else if (needsEarly) errors.earlyBirdUntil = C.check.earlyBirdNeeded;

  let restDueOn: string | null = null;
  if (sessions.some(s => s.depositCents)) {
    const due = str(draft.restDueOn).trim();
    if (!due) errors.restDueOn = C.check.restDueNeeded;
    else if (!isCalendarDate(due)) errors.restDueOn = C.check.day;
    else if (!onOrBeforeFirst(due)) errors.restDueOn = C.check.restDueAfter;
    else restDueOn = due;
  }
  // Session 3 (C9): blank (a window from before Session 3) keeps the default; anything else is a whole 1 to 14.
  const offerText = str(draft.offerDays).trim();
  let offerDays = OFFER_DAYS_DEFAULT;
  if (offerText) {
    const n = /^\d{1,2}$/.test(offerText) ? Number(offerText) : NaN;
    if (!(n >= 1 && n <= OFFER_DAYS_MAX)) errors.offerDays = C.check.offerDays;
    else offerDays = n;
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      bornFrom: born.ok ? born.years.from : null, bornTo: born.ok ? born.years.to : null, overnight: draft.overnight === true,
      earlyBirdUntil, restDueOn,
      autoAccept: draft.autoAccept === true, offerDays,
    },
  };
}

/** One calendar entry per session day (C3): the day, the session, and its time. */
export function campDays(sessions: readonly CampSession[]): { day: string; session: CampSession }[] {
  return sortSessions(sessions).flatMap(s => s.days.map(day => ({ day, session: s })))
    .sort((a, b) => a.day.localeCompare(b.day) || a.session.startTime.localeCompare(b.session.startTime));
}

/** Every day a camp meets, sorted (a day with two sessions repeats): what the calendar, field time and closures walk. */
export const campDayList = (sessions: readonly CampSession[]): string[] => campDays(sessions).map(d => d.day);

/** The session list as the sessions route and the database take it (mig 660 `club_event_sessions_set`). */
export const sessionsForDatabase = (sessions: readonly CampSession[]) => sessions.map(s => ({
  id: s.id, name: s.name, mode: s.mode, days: s.days, start: s.startTime, end: s.endTime, spots: s.spots,
  price: s.priceCents, earlyPrice: s.earlyPriceCents, deposit: s.depositCents,
}));

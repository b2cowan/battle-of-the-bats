/**
 * A CLUB'S OWN EVENTS — the pure rules (Board Ready Stage 5, Part 1). No imports beyond formatters, so the window, the list, the
 * page, the routes and the unit tests all read one statement of: what an event holds, what makes it whole, when it is past,
 * how the list groups it, and how its day and time are written.
 *
 * Rulings (plan BOARD_READY_PLAN.md §5 Stage 5; round 1 2026-11-24, Part 1 Session 1 2026-11-27, all A):
 *   · round 1 ask 2 — name, kind, one day or several, a time or All day, a venue from the venue library, who it is shown to,
 *     a few lines. Part 1 ask 6 — the kinds OFFERED are Banquet, AGM and Other; Champs day, Clinic and Camp join with their parts.
 *   · ask 3 / 19 — "Shown to": Everyone or Club staff ("Our families" joins with the family app).
 *   · Part 1 ask 8 — several days are First day and Last day with ONE time for every day (or All day); days that aren't back to
 *     back are separate events.
 *   · Part 1 ask 9 — a start time or All day is required, the end is optional, an end before the start is held, nothing runs
 *     past midnight.
 *   · Part 1 ask 13 — coming events by month; an event is past the DAY AFTER its last day (club zone) and is listed under its
 *     first day's month; past months newest first.
 *   · Part 3 ruling 5 (mig 569) — an Everyone event may take free sign-ups: the tick, optional Spots (people) and an optional
 *     Sign up by day (on or before the first day; blank closes when the event starts). Club staff takes none.
 *   · Part 5 rulings 34, 52 (mig 625) — Who signs up: Each family, Each team, Families and teams. Each team works with any Shown
 *     to; family sign-ups need Everyone. Session 2: team lists are for a free event only (the bill is Session 3).
 */
import { formatTime, formatTimeRange } from './utils';
import { formatEventDateRange, formatMonthYear, formatShortWeekdayDate, tournamentToday } from './timezone';
import { EVENTS_WORDS as W } from './club-events-words';
import { EVENT_PRICE_KINDS, FREE_EVENT, HOLD_DAYS_MAX, HOLD_DAYS_MIN, HOW_TO_PAY_MAX, moneyField, parseMoney, type EventPaidSettings, type EventPriceKind } from './club-event-price';
import { PAID_WORDS as PW } from './club-event-paid-words';
import { campsOpen } from './camps-open';
import {
  CAMP_SESSIONS_MAX, campSettingsDraftOf, campSpan, checkCampSettings, checkSessionDraft, firstSession, isCampKind, lastSessionStartDay, sessionDraftOf, sortSessions,
  type CampFacts, type CampSession, type CampSettingsDraft, type CampSettingsField, type SessionDraft,
} from './club-event-camp';
import { CAMP_WORDS as CW } from './club-event-camp-words';

export type ClubEventKind = 'banquet' | 'agm' | 'other' | 'champs_day' | 'clinic' | 'camp';
/** The kinds the window offers in Part 1 (ask 6), in the window's order. */
export const OFFERED_EVENT_KINDS = ['banquet', 'agm', 'other'] as const satisfies readonly ClubEventKind[];
/** Board Ready Stage 7 (C2, drawing tab 2): with camps open (lib/camps-open.ts), Camp and Clinic join, in the drawing's order. */
export const CAMP_OFFERED_KINDS = ['banquet', 'agm', 'camp', 'clinic', 'other'] as const satisfies readonly ClubEventKind[];
/** The kinds the window offers and the server takes for a NEW event: camps only while their switch is open (C18's hold). */
export const offeredEventKinds = (): readonly ClubEventKind[] => (campsOpen() ? CAMP_OFFERED_KINDS : OFFERED_EVENT_KINDS);

export type ClubEventShownTo = 'everyone' | 'staff';
export const EVENT_SHOWN_TO = ['everyone', 'staff'] as const satisfies readonly ClubEventShownTo[];

/** Who signs up (Part 5 rulings 34, 52; mig 625): each family on the event's page, each team from its schedule, or both. */
export type EventWhoSignsUp = 'family' | 'team' | 'both';
export const EVENT_WHO_SIGNS_UP = ['family', 'team', 'both'] as const satisfies readonly EventWhoSignsUp[];
/** Do teams send lists for it / do families sign up on its page? (Read only while the sign-up is on.) */
export const teamsSignUp = (s: { on: boolean; who: EventWhoSignsUp }): boolean => s.on && s.who !== 'family';
export const familiesSignUp = (s: { on: boolean; who: EventWhoSignsUp }): boolean => s.on && s.who !== 'team';

export const EVENT_NAME_MAX = 100;
/** The most spots an event offers (mig 569's CHECK). */
export const EVENT_SPOTS_MAX = 5000;
export const EVENT_ABOUT_MAX = 2000;

export type ClubEvent = {
  id: string;
  name: string;
  kind: ClubEventKind;
  /** YYYY-MM-DD, club zone. */
  startsOn: string;
  /** YYYY-MM-DD, the last day (inclusive). Equal to `startsOn` for one day. */
  endsOn: string;
  allDay: boolean;
  /** HH:MM, or null when All day. */
  startTime: string | null;
  /** HH:MM, or null (optional, or All day). */
  endTime: string | null;
  /** The venue library venue, or null if that venue has since gone (the words stay). */
  venueId: string | null;
  location: string;
  locationAddress: string | null;
  shownTo: ClubEventShownTo;
  about: string | null;
  /** When the club cancelled it (Part 2 ruling 11, mig 562): it stays listed, struck through. Null = on. */
  cancelledAt: string | null;
  /** Its free sign-up (Part 3 ruling 5, mig 569). */
  signup: EventSignupSettings;
  /** Its price (Part 4 ruling 5, mig 578): Free unless the club sets one while paid events are open. */
  paid: EventPaidSettings;
  /** Board Ready Stage 7 (mig 660): a camp or clinic's own settings and sessions; absent on every other kind, and on a read that
   *  didn't ask for them (the server's `withCamps`). */
  camp?: CampFacts | null;
};

/** An event's sign-up settings, as stored. */
export type EventSignupSettings = {
  /** "Take sign-ups on the event's page" (Everyone events only). Off closes the sign-up and keeps who's coming. */
  on: boolean;
  /** People, or null for no limit. */
  spots: number | null;
  /** "Sign up by" (YYYY-MM-DD), or null to close when the event starts. */
  closesOn: string | null;
  /** Who signs up (Part 5, mig 625). Family unless the club chose teams. */
  who: EventWhoSignsUp;
  /** People coming when the clean-up removed the sign-ups (ruling 6), and when; null before. */
  removedCount: number | null;
  removedAt: string | null;
};

export const NO_SIGNUP: EventSignupSettings = { on: false, spots: null, closesOn: null, who: 'family', removedCount: null, removedAt: null };

/** What the window sends: every field as typed. The server proves it (`checkEventDraft`) and fills the venue's words. */
export type ClubEventDraft = {
  name: string;
  kind: string;
  startsOn: string;
  /** Equal to `startsOn` (or empty) unless "Several days". */
  endsOn: string;
  severalDays: boolean;
  allDay: boolean;
  startTime: string;
  endTime: string;
  venueId: string;
  shownTo: string;
  about: string;
  /** The Sign-up section (Everyone only). Spots and Sign up by as typed; blank is no limit / when the event starts. */
  signupsOn: boolean;
  signupSpots: string;
  signupClosesOn: string;
  /** Part 5: Who signs up ('family' | 'team' | 'both'); a missing one is Each family. */
  signupWho?: string;
  /** Part 4 (ruling 5): the price section, as typed. Saved only while paid events are open (the server's rule); prices are
   *  dollars as typed ("40.00"), hold days digits. */
  priceKind: string;
  price: string;
  priceAdult: string;
  priceChild: string;
  taxClass: string;
  holdDays: string;
  /** Release spots by hand (mig 644): true = a hold never runs out. A missing one is false. */
  holdManual?: boolean;
  howToPay: string;
  /** Part 5 part 2a (ask 72): "Teams pay by" as typed (YYYY-MM-DD); blank = the Sign up by day. A missing one is blank. */
  teamsPayBy?: string;
  /** Board Ready Stage 7 (C3): a camp or clinic's sessions, each as its window typed it. Read only for Camp and Clinic. */
  sessions?: SessionDraft[];
} & CampSettingsDraft;

export type EventField = 'name' | 'kind' | 'startsOn' | 'endsOn' | 'startTime' | 'endTime' | 'venueId' | 'shownTo' | 'about' | 'fieldTime'
  | 'signupSpots' | 'signupClosesOn' | 'signupWho' | 'priceKind' | 'price' | 'priceAdult' | 'priceChild' | 'holdDays' | 'howToPay' | 'teamsPayBy'
  | 'sessions' | 'taxClass' | CampSettingsField;
export type EventFieldErrors = Partial<Record<EventField, string>>;

/** The proved shape, before the server adds the venue's words. A camp's `camp` holds its proved settings and sessions. */
export type CheckedEventDraft = Omit<ClubEvent, 'id' | 'location' | 'locationAddress' | 'venueId' | 'cancelledAt' | 'signup' | 'camp'> & {
  venueId: string;
  signup: Pick<EventSignupSettings, 'on' | 'spots' | 'closesOn' | 'who'>;
  camp: CampFacts | null;
};

/** The draft's price fields for a stored event's settings (and a new event's: Free, taxable, 7 days). */
export function priceDraftOf(p: EventPaidSettings): Pick<ClubEventDraft, 'priceKind' | 'price' | 'priceAdult' | 'priceChild' | 'taxClass' | 'holdDays' | 'holdManual' | 'howToPay' | 'teamsPayBy'> {
  return {
    priceKind: p.kind, price: moneyField(p.cents), priceAdult: moneyField(p.adultCents), priceChild: moneyField(p.childCents),
    taxClass: p.taxClass, holdDays: String(p.holdDays), holdManual: p.holdManual, howToPay: p.howToPay ?? '', teamsPayBy: p.teamsPayBy ?? '',
  };
}
export const FREE_PRICE_DRAFT = priceDraftOf(FREE_EVENT);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "18:00:00" or "18:00" → "18:00"; anything else → null. */
export function clockOf(value: string | null | undefined): string | null {
  const m = /^(\d{2}:\d{2})(:\d{2})?$/.exec((value ?? '').trim());
  return m && CLOCK.test(m[1]) ? m[1] : null;
}

const isRealDay = (value: string): boolean => {
  if (!DAY.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};

/**
 * Prove a draft. Every field the window shows is checked here and the errors are keyed by field, so the window's line under a
 * field and the route's refusal are the same words. `allowKind` lets a stored kind Part 1 doesn't offer keep its kind on edit.
 */
export function checkEventDraft(draft: ClubEventDraft, opts: { allowKind?: ClubEventKind } = {}):
  { ok: true; value: CheckedEventDraft } | { ok: false; errors: EventFieldErrors } {
  const errors: EventFieldErrors = {};
  // A body from the API may carry anything: a field that isn't text reads as blank, never a thrown 500 (/review 2026-11-27).
  const str = (v: unknown): string => (typeof v === 'string' ? v : '');
  const name = str(draft.name).trim().replace(/\s+/g, ' ');
  if (!name) errors.name = W.check.name;
  else if (name.length > EVENT_NAME_MAX) errors.name = W.check.nameLong;

  const kind = draft.kind as ClubEventKind;
  // Stage 7 (C18's hold): Camp and Clinic are offered only while camps are open; a stored kind keeps its kind on edit.
  const kindOk = (offeredEventKinds() as readonly string[]).includes(kind) || (opts.allowKind !== undefined && kind === opts.allowKind);
  if (!kindOk) errors.kind = W.check.kind;

  // Stage 7 (C3): a camp or clinic's days and time are READ from its sessions, never typed (the database keeps the event row in
  // step, mig 660). Its sessions and settings are proved here instead of a day and a time.
  const isCamp = isCampKind(kind);
  const camp = isCamp ? checkCampDraft(draft, errors) : null;
  let startsOn = str(draft.startsOn).trim();
  let endsOn = draft.severalDays === true ? str(draft.endsOn).trim() : startsOn;
  let allDay = draft.allDay === true;
  let startTime = allDay ? null : clockOf(str(draft.startTime));
  let endTime = allDay ? null : clockOf(str(draft.endTime));
  if (camp) {
    const span = campSpan(camp.sessions);
    const first = firstSession(camp.sessions);
    startsOn = span?.first ?? ''; endsOn = span?.last ?? '';
    allDay = false; startTime = first?.startTime ?? null; endTime = first?.endTime ?? null;
  } else if (!isCamp) {
    if (!isRealDay(startsOn)) errors.startsOn = draft.severalDays ? W.check.firstDay : W.check.day;
    if (draft.severalDays === true) {
      if (!isRealDay(endsOn)) errors.endsOn = W.check.lastDay;
      else if (isRealDay(startsOn) && endsOn <= startsOn) errors.endsOn = W.check.lastDayAfter;
    }
    if (!allDay) {
      if (!startTime) errors.startTime = W.check.startTime;
      if (str(draft.endTime).trim() && !endTime) errors.endTime = W.check.endTime;
      else if (startTime && endTime && endTime <= startTime) errors.endTime = W.check.endBeforeStart;
    }
  }

  const venueId = str(draft.venueId).trim();
  if (!venueId) errors.venueId = W.check.venue;

  const shownTo = draft.shownTo as ClubEventShownTo;
  if (!(EVENT_SHOWN_TO as readonly string[]).includes(shownTo)) errors.shownTo = W.check.shownTo;

  const about = str(draft.about).trim();
  if (about.length > EVENT_ABOUT_MAX) errors.about = W.check.aboutLong;

  // Part 5 (rulings 34, 52): Each team works with any Shown to; family sign-ups need Everyone. On Club staff, "Families and
  // teams" reads as Each team and Each family closes the sign-up (as the database does: mig 625 club_events_signups_guard,
  // which also refuses Club staff while a FAMILY is coming, ES010, worded by the route).
  const asked = (EVENT_WHO_SIGNS_UP as readonly string[]).includes(str(draft.signupWho)) ? draft.signupWho as EventWhoSignsUp : 'family';
  const who: EventWhoSignsUp = shownTo === 'staff' && asked === 'both' ? 'team' : asked;
  // Stage 7 Session 3 (drawing tab 2): a camp takes its OWN sign-up ("Take sign-ups on the camp's page"), families only, on an
  // Everyone camp, while camps are open; its spots are its sessions' (mig 666 club_events_camp_family_only).
  const signupsOn = isCamp
    ? campsOpen() && draft.signupsOn === true && shownTo === 'everyone'
    : draft.signupsOn === true && (shownTo === 'everyone' || who === 'team');
  const spotsText = str(draft.signupSpots).trim();
  const spots = spotsText ? Number(spotsText) : null;
  const spotsOk = spots != null && Number.isInteger(spots) && spots >= 1 && spots <= EVENT_SPOTS_MAX;
  if (signupsOn && !isCamp && spotsText && !spotsOk) errors.signupSpots = W.check.spots;
  const closesOn = str(draft.signupClosesOn).trim() || null;
  // A camp takes sign-ups until its last session starts (owner 2026-12-25, mig 679); every other event until its first day.
  const lastClose = (camp && lastSessionStartDay(camp.sessions)) || startsOn;
  const closesLate = !!closesOn && isRealDay(lastClose) && closesOn > lastClose;
  if (signupsOn && closesOn) {
    if (!isRealDay(closesOn)) errors.signupClosesOn = W.check.closesOn;
    else if (closesLate) errors.signupClosesOn = isCamp ? CW.check.signUpByAfter : W.check.closesOnAfter;
  }

  // Part 4 (ruling 5): the price. Checked only while the sign-up is on and priced; a price kept behind Free (or behind the tick)
  // is kept as typed when it reads, dropped when it doesn't. Whether it is SAVED is the server's switch (paidEventsOpen).
  // A camp's prices are its sessions' (C3); the event row stays Free, with the camp's tax class (C14: Exempt to start).
  const paid = isCamp
    ? { ...checkPriceDraft({ ...draft, priceKind: 'free' }, {}), taxClass: draft.taxClass === 'taxable' ? 'taxable' as const : 'exempt' as const }
    : checkPriceDraft(draft, errors);
  // Part 5 part 2a (ask 72): Teams pay by, never after Sign up by (or the event's first day with none). Checked where the window
  // shows it (teams sign up, the event is priced); a day kept behind it that no longer fits is dropped, never saved (mig 629's CHECK).
  const payBy = str(draft.teamsPayBy).trim() || null;
  const lastPayDay = (closesOn && isRealDay(closesOn) ? closesOn : null) ?? (isRealDay(startsOn) ? startsOn : null);
  const payByFits = !!payBy && isRealDay(payBy) && (!lastPayDay || payBy <= lastPayDay);
  if (payBy && !payByFits && signupsOn && who !== 'family' && paid.kind !== 'free') {
    errors.teamsPayBy = !isRealDay(payBy) ? W.check.closesOn : closesOn ? PW.check.teamsPayByAfter(formatShortWeekdayDate(closesOn)) : PW.check.teamsPayByAfterEvent;
  }
  paid.teamsPayBy = payByFits ? payBy : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name, kind, startsOn, endsOn, allDay, startTime, endTime, venueId, shownTo, about: about || null,
      // Settings are kept while the tick is off (unticking closes the sign-up; ticking again opens it as it was).
      signup: {
        on: signupsOn, who: isCamp ? 'family' : who, spots: !isCamp && spotsOk ? spots : null,
        closesOn: closesOn && isRealDay(closesOn) && !closesLate ? closesOn : null,
      },
      paid,
      camp,
    },
  };
}

/**
 * A camp or clinic's sessions and settings, proved (Stage 7 Session 2). The errors go into `errors`: `sessions` for the list as a
 * whole (none, too many, or one that needs fixing, whose own window says what), and the settings' own fields. Null while either
 * fails, so the caller keeps the event's own day and time checks off a camp.
 */
function checkCampDraft(draft: ClubEventDraft, errors: EventFieldErrors): CampFacts | null {
  const drafts = Array.isArray(draft.sessions) ? draft.sessions : [];
  const sessions: CampSession[] = [];
  if (!drafts.length) errors.sessions = CW.check.sessions;
  else if (drafts.length > CAMP_SESSIONS_MAX) errors.sessions = CW.check.sessionFix;
  else {
    for (const d of drafts) {
      const c = d && typeof d === 'object' ? checkSessionDraft(d) : null;
      if (!c || !c.ok) { errors.sessions = CW.check.sessionFix; break; }
      sessions.push(c.value);
    }
    if (new Set(sessions.map(s => s.id)).size !== sessions.length) errors.sessions = CW.check.sessionFix;
  }
  if (errors.sessions) return null;
  const settings = checkCampSettings(draft, sessions, Number(tournamentToday().slice(0, 4)));
  if (!settings.ok) { Object.assign(errors, settings.errors); return null; }
  return { settings: settings.value, sessions };
}

/** The price section proved (ruling 5): Free, One price or Adult and Child ($0.00 to $10,000.00), Taxable or Exempt, Hold spots
 *  for 1–60 days, How families pay up to 300 characters. Errors are written into `errors` only for a priced event. */
function checkPriceDraft(draft: ClubEventDraft, errors: EventFieldErrors): EventPaidSettings {
  const str = (v: unknown): string => (typeof v === 'string' ? v : '');
  const kind = ((EVENT_PRICE_KINDS as readonly string[]).includes(str(draft.priceKind)) ? draft.priceKind : 'free') as EventPriceKind;
  // A chosen price is checked whether or not the tick is on (the database refuses a priced event without its prices); the window
  // puts the stored price back when the tick goes off, so a hidden field never holds a save.
  const asking = kind !== 'free';
  const cents = (field: 'price' | 'priceAdult' | 'priceChild', needed: boolean): number | null => {
    const text = str(draft[field]).trim();
    const value = text ? parseMoney(text) : null;
    if (needed && asking && value == null) errors[field] = PW.check.price;
    return value;
  };
  const one = cents('price', kind === 'one');
  const adult = cents('priceAdult', kind === 'adult_child');
  const child = cents('priceChild', kind === 'adult_child');
  const holdText = str(draft.holdDays).trim();
  const hold = /^\d{1,3}$/.test(holdText) ? Number(holdText) : NaN;
  const holdOk = hold >= HOLD_DAYS_MIN && hold <= HOLD_DAYS_MAX;
  const holdManual = draft.holdManual === true;
  if (asking && !holdOk && !holdManual) errors.holdDays = PW.check.holdDays;
  const howToPay = str(draft.howToPay).trim();
  if (asking && howToPay.length > HOW_TO_PAY_MAX) errors.howToPay = PW.check.howToPayLong;
  return {
    kind, cents: one, adultCents: adult, childCents: child,
    taxClass: draft.taxClass === 'exempt' ? 'exempt' : 'taxable',
    holdDays: holdOk ? hold : FREE_EVENT.holdDays,
    holdManual,
    howToPay: howToPay ? howToPay.slice(0, HOW_TO_PAY_MAX) : null,
    // Checked against Sign up by by the caller (checkEventDraft), which has the days.
    teamsPayBy: null,
  };
}

/** The draft a stored event opens with in the window. */
export function draftOf(e: ClubEvent): ClubEventDraft {
  return {
    name: e.name, kind: e.kind, startsOn: e.startsOn, endsOn: e.endsOn, severalDays: e.endsOn !== e.startsOn,
    allDay: e.allDay, startTime: e.startTime ?? '', endTime: e.endTime ?? '', venueId: e.venueId ?? '',
    shownTo: e.shownTo, about: e.about ?? '',
    signupsOn: e.signup.on, signupSpots: e.signup.spots == null ? '' : String(e.signup.spots), signupClosesOn: e.signup.closesOn ?? '',
    signupWho: e.signup.who,
    ...priceDraftOf(e.paid),
    // Stage 7: a camp opens with its sessions and settings as stored.
    ...(e.camp ? { sessions: sortSessions(e.camp.sessions).map(sessionDraftOf), ...campSettingsDraftOf(e.camp.settings) } : {}),
  };
}

/** Is it past? The day after its last day, in the club's zone (`today` is the club's YYYY-MM-DD). */
export function isPastEvent(e: Pick<ClubEvent, 'endsOn'>, today: string): boolean {
  return e.endsOn < today;
}

export type EventMonth = { month: string; label: string; events: ClubEvent[] };

const startKey = (e: ClubEvent) => `${e.startsOn} ${e.allDay ? '00:00' : (e.startTime ?? '00:00')} ${e.name}`;

/**
 * The list (ask 13): coming events by their first day's month, soonest first; past events by month, newest month first and
 * newest first inside it. An event that has started but not ended is coming (it stays in its month).
 */
export function groupEvents(events: readonly ClubEvent[], today: string): { coming: EventMonth[]; past: EventMonth[]; pastCount: number } {
  const coming = events.filter(e => !isPastEvent(e, today)).sort((a, b) => startKey(a).localeCompare(startKey(b)));
  const past = events.filter(e => isPastEvent(e, today)).sort((a, b) => startKey(b).localeCompare(startKey(a)));
  const byMonth = (list: ClubEvent[]): EventMonth[] => {
    const out: EventMonth[] = [];
    for (const e of list) {
      const month = e.startsOn.slice(0, 7);
      const last = out[out.length - 1];
      if (last && last.month === month) last.events.push(e);
      else out.push({ month, label: formatMonthYear(month), events: [e] });
    }
    return out;
  };
  return { coming: byMonth(coming), past: byMonth(past), pastCount: past.length };
}

/** "7:00–8:30 p.m." · "7:00 p.m." · "All day". */
export function eventTime(e: Pick<ClubEvent, 'allDay' | 'startTime' | 'endTime'>): string {
  if (e.allDay || !e.startTime) return W.allDay;
  return formatTimeRange(e.startTime, e.endTime);
}

/** An event's day as a row names it: "Wed, Apr 21" (one day) · "Jun 12–13" (several days: no weekday). */
function eventShortDay(e: Pick<ClubEvent, 'startsOn' | 'endsOn'>): string {
  return e.endsOn === e.startsOn
    ? formatShortWeekdayDate(e.startsOn)
    : (formatEventDateRange(e.startsOn, e.endsOn, false) ?? e.startsOn);
}

/** Search (the list's box): the event's name, its venue and its kind in words ("Banquet"), any case, accents ignored. */
export function eventMatches(e: Pick<ClubEvent, 'name' | 'location' | 'kind'>, query: string): boolean {
  const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  return fold([e.name, e.location, W.kinds[e.kind as ClubEventKind] ?? ''].join(' ')).includes(q);
}

/** An event's day and time as two lines, never joined by a dot (owner 2026-12-24, on the camp row that ran into its title):
 *  "Wed, Apr 21" over "7:00–8:30 p.m." · "Jun 12–13" over "9:00 a.m.–4:00 p.m." · a camp's "Jul 5–16" over "2 sessions" (Stage 7:
 *  its sessions each keep their own days and time). The Events list's date column and the Close a place window's events. */
export function eventRowLead(e: ClubEvent): { day: string; sub: string } {
  return { day: eventShortDay(e), sub: e.camp ? CW.sessionCount(e.camp.sessions.length) : eventTime(e) };
}

/** A Coming up row's caption on the club's News (Club Website Stage 4, drawing tabs 3–4): "Sun, Dec 13, 6:00 p.m., Harbourview
 *  Hall" · "Jun 12–13, 9:00 a.m., Field 2" (several days: no weekday) · an All day event names no time. */
export function comingUpWhen(e: Pick<ClubEvent, 'startsOn' | 'endsOn' | 'allDay' | 'startTime' | 'location'>): string {
  return [eventShortDay(e), e.allDay || !e.startTime ? null : formatTime(e.startTime), e.location.trim() || null].filter(Boolean).join(', ');
}

const yearOf = (day: string) => day.slice(0, 4);

/** The page's When, first line (ask 2): "Sat, Jun 26, 2027" · "Sat, Jun 12 – Sun, Jun 13, 2027". */
export function eventDayLine(e: Pick<ClubEvent, 'startsOn' | 'endsOn'>): string {
  if (e.endsOn === e.startsOn) return `${formatShortWeekdayDate(e.startsOn)}, ${yearOf(e.startsOn)}`;
  const sameYear = yearOf(e.startsOn) === yearOf(e.endsOn);
  const first = `${formatShortWeekdayDate(e.startsOn)}${sameYear ? '' : `, ${yearOf(e.startsOn)}`}`;
  return `${first} – ${formatShortWeekdayDate(e.endsOn)}, ${yearOf(e.endsOn)}`;
}

/**
 * The day, last day, all-day flag, start time and venue as one short text (Part 4 Session 5, gap 1; mig 594's club_event_when_stamp
 * builds the same text in the database). The sign-up's check step carries it and the press sends it back: a different text inside
 * the event's lock means the club moved the event while the page was open. The end time alone is not a move, so it is not in it.
 */
export function eventWhenStamp(e: Pick<ClubEvent, 'startsOn' | 'endsOn' | 'allDay' | 'startTime' | 'venueId'>): string {
  return [e.startsOn, e.endsOn || e.startsOn, String(e.allDay), e.allDay ? '' : (e.startTime ?? ''), e.venueId ?? ''].join('|');
}

/** The event's day and start, as an email and the confirmation read it: "Sat, Jun 26, 2027 at 6:00 p.m.". */
export function emailWhen(e: ClubEvent): string {
  const day = eventDayLine(e);
  return e.allDay || !e.startTime ? day : `${day} at ${formatTime(e.startTime)}`;
}

/** The page's When, second line: "6:00–10:00 p.m." · "9:00 a.m.–4:00 p.m. each day" · "All day". */
export function eventTimeLine(e: ClubEvent): string {
  const t = eventTime(e);
  return e.endsOn !== e.startsOn && !e.allDay ? `${t} ${W.eachDay}` : t;
}

/** The sign-up page's When line, day then time on one line: "Sat, Jun 26, 2027, 6:00–10:00 p.m." (the page's header and the check
 *  step's moved note say it the same way, so a move reads like the page did). All day: the day alone. */
export function eventWhenLine(e: ClubEvent): string {
  return `${eventDayLine(e)}${e.allDay || !e.startTime ? '' : `, ${eventTimeLine(e)}`}`;
}

/** The bar's quiet line beside the name: "Banquet · Sat, Jun 26, 2027" · "Other · Jun 12–13, 2027". */
export function eventHeadLine(e: ClubEvent): string {
  const day = e.endsOn === e.startsOn
    ? `${formatShortWeekdayDate(e.startsOn)}, ${yearOf(e.startsOn)}`
    : (formatEventDateRange(e.startsOn, e.endsOn, true) ?? e.startsOn);
  // dot-join-ok: the bar's quiet caption beside the name, two items (drawn and ruled, Part 1 ask 2). A cancelled event says
  // Cancelled in the kind's place (Part 2 drawing tab 7: "Cancelled · Sat, Apr 24, 2027").
  return `${e.cancelledAt ? W.page.cancelled : W.kinds[e.kind]} · ${day}`;
}

/**
 * A CLUB EVENT'S FREE SIGN-UP — the pure rules and the family's words (Board Ready Stage 5 Part 3 Session 3; Session 1 rulings
 * 5, 6 and 11, all A 2026-11-28; Session 3's calls 2026-11-29; drawing BOARD_READY_STAGE5_P3_DRAWINGS.html tabs 2, 3, 5, 6 and
 * 8). No server imports, so the event page's box, the form, Your sign-up, the routes and the unit tests read one statement of:
 * when a sign-up closes, what the box says, when the family's link stops, when the clean-up removes it, and what a sign-up
 * must hold.
 *
 *   · ruling 5 — each person: first name, last name (a child's first letter is enough), Adult or Child; the club's own
 *     questions; a contact name and email. Nothing else is ever asked: no phone, no date of birth, no division.
 *   · ruling 5 — sign-ups close at the end of "Sign up by", or when the event starts (an all-day event: at the end of its
 *     first day); a cancelled event takes none. Spots
 *     count people and are checked again on the press (the database, mig 569 `club_event_signup_place`).
 *   · ruling 5 — the link stops 30 days after the event. ruling 6 — the sign-up is removed 90 days after the event's last
 *     day, 30 after a cancel (mig 569 `club_event_signup_sweep`; these dates only SAY it).
 * The database's moments (`club_event_starts_at`, `club_event_family_until`, `club_event_signups_close_at`, the sweep) are the same
 * rule, and the database reads them on Toronto's clock until Club time zone Stage 3b; so these do too (each `tz-default`
 * below), or a page would say "open" to a family the database refuses. They move with 3b, together.
 */
import { addCalendarDays, formatShortWeekdayDate, orgDayKey, zonedWallClockToUtc } from './timezone';
import type { ClubEvent } from './club-events';
import { campSignupByDay, lastSessionStartsAt } from './club-event-camp';
import { checkAnswers, type AnswerOut, type SignupQuestion } from './club-form-signup';
import { endSentence, formatTime, joinWithAnd } from './utils';
import { isValidEmail } from './auth-errors';

type SignupEvent = Pick<ClubEvent, 'startsOn' | 'endsOn' | 'allDay' | 'startTime' | 'cancelledAt' | 'shownTo' | 'signup' | 'camp'>;

/** At most this many people on one sign-up (mig 569's CHECK). */
export const SIGNUP_PEOPLE_MAX = 50;
export const SIGNUP_NAME_MAX = 60;
export const SIGNUP_CONTACT_MAX = 100;

/** When the event starts: its first day at its start time, or the first day's start when All day. */
export function eventStartsAt(e: Pick<ClubEvent, 'startsOn' | 'allDay' | 'startTime'>): string {
  return zonedWallClockToUtc(e.startsOn, e.allDay ? '00:00' : (e.startTime ?? '00:00')) ?? `${e.startsOn}T00:00:00.000Z`; // tz-default: enforced by club_event_starts_at (mig 569) until Stage 3b
}

/** The family's last moment: when the event starts, or the end of an ALL-DAY event's first day (3B question 2, and the
 *  close's ruling 2026-11-30). Sign-ups close no later, and "Can't come anymore" ends then. */
export function familyActsUntil(e: Pick<ClubEvent, 'startsOn' | 'allDay' | 'startTime'>): string {
  return e.allDay ? (zonedWallClockToUtc(addCalendarDays(e.startsOn, 1), '00:00') ?? eventStartsAt(e)) : eventStartsAt(e); // tz-default: enforced by club_event_family_until (mig 569) until Stage 3b
}

/** May a family still say Can't come anymore? (Mig 569 `club_event_signup_end` refuses at the same moment.) */
export const familyCanEnd = (e: Pick<ClubEvent, 'startsOn' | 'allDay' | 'startTime' | 'cancelledAt'>, now = new Date().toISOString()): boolean =>
  !e.cancelledAt && now < familyActsUntil(e);

/** When sign-ups close: the end of the "Sign up by" day, or the family's last moment; never after it. An all-day event so
 *  takes sign-ups through the end of its first day, and "Sign up by {day}" means it. A camp's or clinic's last moment is when its
 *  last session still on starts (owner 2026-12-25, mig 679): the event's own start is only its FIRST session's. */
export function signupClosesAt(e: SignupEvent): string {
  const latest = (e.camp && lastSessionStartsAt(e.camp.sessions)) || familyActsUntil(e);
  if (!e.signup.closesOn) return latest;
  const endOfDay = zonedWallClockToUtc(addCalendarDays(e.signup.closesOn, 1), '00:00') ?? latest; // tz-default: enforced by club_event_signups_close_at (mig 679) until Stage 3b
  return endOfDay < latest ? endOfDay : latest;
}

/** The day the box names: "Sign up by {day}." and "Sign-ups closed on {day}." — the closing day, or the first day (a camp's or
 *  clinic's: the first day of its last session still on, when that is sooner or the club set none). */
export const signupByDay = (e: SignupEvent): string =>
  (e.camp ? campSignupByDay(e.signup.closesOn, e.camp.sessions) : e.signup.closesOn) ?? e.startsOn;

/** The time the box names beside the day (3B question 2, ruled A): whenever the sign-up closes at a timed event's start (no
 *  "Sign up by" day, or that day IS the first day), so "Sign up by 6:00 p.m. Sat, Jun 26." says when it really closes. */
export const signupByTime = (e: SignupEvent): string | null =>
  (!e.allDay && e.startTime && (!e.signup.closesOn || e.signup.closesOn >= e.startsOn) ? e.startTime : null);

/** The day the family's link stops opening their sign-up (ruling 5: 30 days after the event). */
export const signupLinkLastDay = (e: Pick<ClubEvent, 'endsOn'>): string => addCalendarDays(e.endsOn, 30);
export const signupLinkWorks = (e: Pick<ClubEvent, 'endsOn'>, today: string): boolean => today <= signupLinkLastDay(e);

/** Does a cancel or put-back of this event still email the people signed up? Never once it has ended (/legal). The route's
 *  rule and the question's. */
export const eventStillEmails = (e: Pick<ClubEvent, 'endsOn'>, today: string): boolean => today <= e.endsOn;

/** Why "Send the link again" is refused, or null: the button and the route's one rule. A cancelled event never says "You're
 *  signed up" again (its families got the cancel notice, which carries the link). */
export function signupSendAgainRefusal(e: Pick<ClubEvent, 'endsOn' | 'cancelledAt'>, state: string, today: string): 'gone' | 'cancelled' | 'link_stopped' | null {
  if (state !== 'coming') return 'gone';
  if (e.cancelledAt) return 'cancelled';
  return signupLinkWorks(e, today) ? null : 'link_stopped';
}

/** Spots left, or null with no limit: the public box's figure and the club's. */
export const signupSpotsLeft = (spots: number | null, coming: number): number | null => (spots == null ? null : Math.max(0, spots - coming));

/** The day the clean-up removes the event's sign-ups (ruling 6): 90 days after the last day, or 30 after a cancel. */
export function signupsRemovedOn(e: Pick<ClubEvent, 'endsOn' | 'cancelledAt'>): string {
  const after = addCalendarDays(e.endsOn, 90);
  if (!e.cancelledAt) return after;
  const cancel = addCalendarDays(orgDayKey(e.cancelledAt), 30); // tz-default: enforced by club_event_signup_sweep (mig 644) until Stage 3b
  return cancel < after ? cancel : after;
}

/**
 * The event page's sign-up box (drawing tabs 2 and 3). `none`: no box (no sign-up, Club staff, cancelled: a cancelled page
 * keeps no box). `open` with the spots left (null = no limit); `full` ("This event is full."); `closed` ("Sign-ups closed on
 * {day}."). An event the club unticked shows no box when nobody signed up, and `closed` when someone did.
 */
export type SignupBox =
  | { kind: 'none' }
  | { kind: 'open'; spotsLeft: number | null; byDay: string; byTime: string | null; price: PublicPrice | null }
  /** `soldOut`: a priced event reads "Sold out" (Part 4 ruling 24); a free one keeps "This event is full." */
  | { kind: 'full'; soldOut: boolean;
    /** Session 3 (/legal MUST 7): full only because families are on the card page — "Full for now", never "Sold out". */
    forNow?: boolean }
  /** `notOpen`: the club means to take sign-ups and can't yet (money set-up) — the page says so, never "closed". */
  | { kind: 'closed'; onDay: string | null; notOpen?: true };

/** A priced event's price on its page (Part 4 drawing tab 3): the unit prices (One price is both), and whether tax is inside
 *  ("Tax included." only when taxed). */
export type PublicPrice = { adult: number; child: number; one: boolean; taxed: boolean };

/** How a priced event meets the box (the server decides, `readSignupBox`): null for a free event; 'closed' while paid events
 *  are closed or the event isn't ready (no policy, no How families pay, no rate) — a priced event NEVER falls back to free;
 *  else its price. */
export type BoxPricing = null | 'closed' | PublicPrice;

export function signupBox(e: SignupEvent, peopleComing: number, now: string, everSignedUp = peopleComing > 0, pricing: BoxPricing = null): SignupBox {
  // Part 5 (ruling 34): "Each team" on an Everyone event still has its page, with no sign-up box.
  // (The club can't choose Each team while a family is coming: mig 625, ES065.)
  if (e.shownTo !== 'everyone' || e.cancelledAt || e.signup.who === 'team') return { kind: 'none' };
  if (!e.signup.on) return everSignedUp ? { kind: 'closed', onDay: null } : { kind: 'none' };
  if (now >= signupClosesAt(e)) return { kind: 'closed', onDay: signupByDay(e) };
  if (pricing === 'closed') return { kind: 'closed', onDay: null, notOpen: true };
  const spotsLeft = signupSpotsLeft(e.signup.spots, peopleComing);
  if (spotsLeft === 0) return { kind: 'full', soldOut: pricing !== null };
  return { kind: 'open', spotsLeft, byDay: signupByDay(e), byTime: signupByTime(e), price: pricing };
}

/** May a family still change their answers (and is the club "taking sign-ups"): the tick on, not cancelled, before the
 *  closing time. A full event still takes changes. The database asks the same inside its lock. */
export const signupTakesChanges = (e: SignupEvent, now = new Date().toISOString()): boolean =>
  e.shownTo === 'everyone' && !e.cancelledAt && e.signup.on && now < signupClosesAt(e);

/** The small print under a sign-up email's button offers only what the page still does: change answers while the sign-up is
 *  open, "can't come" until the family's last moment, after that only a look. */
export const signupEmailSmall = (e: SignupEvent, now = new Date().toISOString()): string =>
  (signupTakesChanges(e, now) ? EVENT_SIGNUP_WORDS.email.small
    : now < familyActsUntil(e) ? EVENT_SIGNUP_WORDS.email.smallClosed : EVENT_SIGNUP_WORDS.email.smallStarted);

/** One answer's place, as the form, Your sign-up and the server's errors all key it (`person` = their position, 1-based). */
export const answerKey = (person: number | null, questionId: string) => (person == null ? `q.${questionId}` : `p${person}.${questionId}`);

// ─── What a family sends ────────────────────────────────────────────────────────────────────────────────────────────

export type SignupPersonDraft = { firstName: string; lastName: string; child: boolean | null };
export type SignupContactDraft = { name: string; email: string };
export type SignupPerson = { firstName: string; lastName: string; child: boolean };

export type SignupDraftErrors = {
  people?: string;
  person?: Record<number, Partial<Record<'firstName' | 'lastName' | 'child', string>>>;
  contactName?: string;
  contactEmail?: string;
};

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const tidy = (v: unknown): string => str(v).trim().replace(/\s+/g, ' ');

/** An answer as a sign-up form sends it: `person` is the place on the form, null for a once-per-sign-up question. */
export type RawSignupAnswer = { questionId: string; person?: number | null; text?: string; choiceIds?: string[]; bool?: boolean | null; date?: string; fileId?: string };
export const rawSignupAnswers = (v: unknown, peopleMax: number): RawSignupAnswer[] =>
  (Array.isArray(v) ? v.filter((a): a is RawSignupAnswer => !!a && typeof a === 'object' && typeof (a as RawSignupAnswer).questionId === 'string').slice(0, peopleMax * 200) : []);

/** Check the club's questions for each person and once (the shipped checker; the person's first name in its words). A banquet's
 *  and a camp's sign-up both. `kept` names the places where a stored health answer stands (Change your answers). */
export function checkPeopleAnswers(questions: readonly SignupQuestion[], people: readonly { firstName: string; position: number }[],
  raw: RawSignupAnswer[], kept: ReadonlySet<string> = new Set()):
  { answers: (AnswerOut & { person: number | null })[]; errors: Record<string, string> } {
  const asked = (person: number | null) => questions.filter(q => q.asked === (person == null ? 'once' : 'per_subject') && !kept.has(answerKey(person, q.id)));
  const out: (AnswerOut & { person: number | null })[] = [];
  let errors: Record<string, string> = {};
  for (const p of people) {
    const c = checkAnswers(asked(p.position), raw.filter(a => a.person === p.position), p.firstName, qid => answerKey(p.position, qid));
    out.push(...c.answers.map(a => ({ ...a, person: p.position })));
    errors = { ...errors, ...c.errors };
  }
  const c = checkAnswers(asked(null), raw.filter(a => a.person == null), null, qid => answerKey(null, qid));
  out.push(...c.answers.map(a => ({ ...a, person: null })));
  return { answers: out, errors: { ...errors, ...c.errors } };
}

/** A person leaves a form: their answers go, and later people's move up a place (answers are keyed by place, `answerKey`). */
export function answersWithoutPlace<T>(answers: Readonly<Record<string, T>>, place: number): Record<string, T> {
  const next: Record<string, T> = {};
  for (const [k, v] of Object.entries(answers)) {
    const m = /^p(\d+)\.(.+)$/.exec(k);
    if (!m) { next[k] = v; continue; }
    const at = Number(m[1]);
    if (at !== place) next[at > place ? answerKey(at - 1, m[2]) : k] = v;
  }
  return next;
}

/** Prove the people and the contact (the club's questions are proved by the shipped form checker). */
export function checkSignupPeople(people: unknown, contact: unknown):
  { ok: true; people: SignupPerson[]; contact: SignupContactDraft } | { ok: false; errors: SignupDraftErrors } {
  const errors: SignupDraftErrors = {};
  const list = Array.isArray(people) ? people : [];
  if (list.length < 1) errors.people = EVENT_SIGNUP_WORDS.check.noPeople;
  else if (list.length > SIGNUP_PEOPLE_MAX) errors.people = EVENT_SIGNUP_WORDS.check.tooMany;
  const out: SignupPerson[] = [];
  list.slice(0, SIGNUP_PEOPLE_MAX).forEach((raw, i) => {
    const p = (raw ?? {}) as Record<string, unknown>;
    const firstName = tidy(p.firstName);
    const lastName = tidy(p.lastName);
    const child = p.child === true ? true : p.child === false ? false : null;
    const e: Partial<Record<'firstName' | 'lastName' | 'child', string>> = {};
    if (!firstName) e.firstName = EVENT_SIGNUP_WORDS.check.firstName;
    else if (firstName.length > SIGNUP_NAME_MAX) e.firstName = EVENT_SIGNUP_WORDS.check.nameLong;
    if (!lastName) e.lastName = EVENT_SIGNUP_WORDS.check.lastName;
    else if (lastName.length > SIGNUP_NAME_MAX) e.lastName = EVENT_SIGNUP_WORDS.check.nameLong;
    if (child === null) e.child = EVENT_SIGNUP_WORDS.check.adultOrChild;
    if (Object.keys(e).length) (errors.person ??= {})[i] = e;
    else out.push({ firstName, lastName, child: child! });
  });
  const c = (contact ?? {}) as Record<string, unknown>;
  const name = tidy(c.name);
  const email = str(c.email).trim().toLowerCase();
  if (!name) errors.contactName = EVENT_SIGNUP_WORDS.check.contactName;
  else if (name.length > SIGNUP_CONTACT_MAX) errors.contactName = EVENT_SIGNUP_WORDS.check.contactNameLong;
  if (!isValidEmail(email) || email.length > 254) errors.contactEmail = EVENT_SIGNUP_WORDS.check.email;
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, people: out, contact: { name, email } };
}

const day = (d: string) => formatShortWeekdayDate(d);
const count = (n: number) => n.toLocaleString('en-CA');

/** Every word the family reads (drawing tabs 2, 3, 5, 6; `/marketing` on the undrawn ones, marked). */
/** The emails' small print once answers can't be changed. */
const SMALL_CLOSED = 'Open it to see your sign-up or to say you can’t come. Anyone with this link can open your sign-up, so keep it to yourself.';

export const EVENT_SIGNUP_WORDS = {
  box: {
    spotsLeft: (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'} left`,
    by: (d: string, time: string | null = null) => `Sign up by ${time ? `${formatTime(time)} ` : ''}${day(d)}.`,
    signUp: 'Sign up',
    full: 'This event is full.',
    closedOn: (d: string) => `Sign-ups closed on ${day(d)}.`,
    closed: 'Sign-ups are closed.', // (not drawn) the club closed it early
    /** Money set-up is in the way, not the club's choice (owner 2026-12-16): no reason given to a family. */
    notOpen: 'Sign-ups aren’t open right now.',
  },
  form: {
    back: (event: string) => `Back to ${event}`,
    title: (event: string) => `Sign up — ${event}`,
    person: (n: number) => `Person ${n}`,
    remove: 'Remove',
    firstName: 'First name',
    lastName: 'Last name',
    lastNameHint: 'For a child, the first letter of the last name is enough.',
    adult: 'Adult',
    child: 'Child',
    adultOrChild: 'Adult or child',
    addPerson: 'Add another person',
    contact: 'Your contact',
    contactName: 'Your name',
    email: 'Email',
    emailHint: 'We email your sign-up link here.',
    questions: 'A few questions',
    /** Who a Once per sign-up health question's line names (drawing tab 5: "to keep your family safe"). */
    healthWhoOnce: 'your family',
    keptFor: (club: string) => `${club} removes this sign-up 90 days after the event.`,
    go: (n: number) => (n === 1 ? 'Sign up' : `Sign up ${count(n)} people`),
    busy: 'Signing up…', // (not drawn)
    onlyLeft: (n: number) => `Only ${count(n)} ${n === 1 ? 'spot' : 'spots'} left. Remove a person to sign up.`,
    nowClosed: 'Sign-ups for this event have closed.',
    failed: 'That didn’t go through. Try again.', // (not drawn)
    tooFast: 'Too many tries. Wait a few minutes, then try again.', // (not drawn)
  },
  done: {
    title: 'You’re signed up',
    reference: 'Your reference:',
    // A time ends in its own period ("6:00 p.m."), so the sentence never doubles it.
    onList: (names: string, when: string) => endSentence(`${names} ${names.includes(' and ') ? 'are' : 'is'} on the list for ${when}`),
    sent: (email: string) => `We sent your sign-up link to ${email}. Keep it to change your answers or to say you can’t come.`,
    notSent: (email: string) => `We couldn’t email your sign-up link to ${email}. Open your sign-up now and bookmark it, so you can change your answers or say you can’t come.`, // (not drawn)
    notSentNoLink: (email: string, club: string) => `We couldn’t email your sign-up link to ${email}. To change anything, ask ${club} and quote your reference.`, // (not drawn)
    open: 'Open your sign-up',
  },
  email: {
    subject: (event: string) => `You’re signed up: ${event}`,
    // A time ends in its own period and an address may ("King St."); an event may have no place.
    body: (event: string, when: string, where: string) => endSentence(`You’re signed up for ${event} on ${when}${where ? `, ${where}` : ''}`),
    button: 'Your sign-up',
    small: 'Open it to change your answers or to say you can’t come. Anyone with this link can open your sign-up, so keep it to yourself.',
    /** Once answers can't be changed (Send the link again after sign-ups close; the put-back notice says the same). */
    smallClosed: SMALL_CLOSED,
    /** Once "Can't come anymore" has gone too. */
    smallStarted: 'Open it to see your sign-up. Anyone with this link can open your sign-up, so keep it to yourself.',
    reference: (ref: string) => `Reference ${ref}.`,
    /** Completes the house account notice's "Sent by {club} because …" (the drawing's footer, in the one footer's words). */
    because: 'you signed up for this event',
  },
  /** Ruling 11: the cancel and put-back notices, one fixed email to each sign-up still coming — no names, no message from
   *  the club, the Your sign-up link only. (not drawn: the drawing's model is the confirmation, tab 5) */
  notice: {
    cancelled: {
      subject: (event: string) => `Cancelled: ${event}`,
      heading: (event: string) => `${event} is cancelled`,
      body: (club: string, event: string, when: string) => `${club} has cancelled ${event} (${when}). There’s nothing you need to do.`,
      small: 'Anyone with this link can open your sign-up, so keep it to yourself.',
    },
    back_on: {
      subject: (event: string) => `Back on: ${event}`,
      heading: (event: string) => `${event} is back on`,
      body: (club: string, event: string, when: string) => `${club} has put ${event} back on (${when}). You’re still signed up.`,
      small: SMALL_CLOSED,
    },
  },
  mine: {
    title: 'Your sign-up',
    reference: (ref: string) => `Reference: ${ref}. Quote it if you contact the club.`,
    coming: 'Coming',
    notComing: 'Not coming',
    change: 'Change your answers',
    cantCome: 'Can’t come anymore',
    linkLine: 'Anyone with this link can open this page. It stops working 30 days after the event.',
    askTitle: (names: string) => `Take ${names} off the list?`,
    askBody: (club: string) => `They come off the list now and ${club} sees it. To come after all, sign up again.`,
    keep: 'Keep the sign-up',
    takeOff: 'Take us off the list',
    ended: (club: string) => `You told ${club} you can’t come.`,
    again: 'Sign up again',
    takenOff: (club: string) => `${club} took this sign-up off the list.`,
    save: 'Save changes', // (not drawn) the Change your answers form's button
    saved: 'Your changes are saved.', // (not drawn)
    keepOne: 'At least one person stays on here. To take everyone off, use Can’t come anymore.', // (not drawn)
    comingTick: 'Coming', // (not drawn) the per-person tick in Change your answers
    /** Change your answers, under a question whose stored answer names a choice the club has removed (owner 2026-11-30):
     *  the form can't show it, and the change keeps it unless the family picks differently. `gone` is each one, marked. */
    choiceKept: (gone: readonly string[], many: boolean) =>
      `${joinWithAnd([...gone])} ${gone.length > 1 ? 'stay' : 'stays'} unless you ${many ? 'change your picks' : 'pick another'}.`,
    noLonger: 'This link no longer works.',
    /** The page's title for a link that opens nothing (the house league's own words). */
    noLongerTitle: 'This link no longer works',
    yes: 'Yes',
    no: 'No',
    onceTitle: 'Questions for your sign-up', // (not drawn) the sign-up's own answers, under the people
    answered: 'Answered', // /legal: all a health answer ever says on this page
    noLongerBody: 'Check that you opened the whole link from your email, or ask the club for help.', // (not drawn)
  },
  check: {
    noPeople: 'Add at least one person.', // (not drawn)
    tooMany: 'Sign up at most 50 people at once.', // (not drawn)
    firstName: 'Enter a first name.', // (not drawn)
    lastName: 'Enter a last name, or its first letter.', // (not drawn)
    nameLong: 'Keep this to 60 characters.', // (not drawn)
    contactNameLong: 'Keep this to 100 characters.', // (not drawn)
    adultOrChild: 'Choose Adult or Child.', // (not drawn)
    contactName: 'Enter your name.', // (not drawn)
    email: 'Enter an email address we can send your sign-up link to.', // (not drawn)
  },
} as const;

/** "Sat, Jun 26 at 6:00 p.m." (the confirmation) — the first day and the start, or the day alone when All day. */
export function signupWhenLine(e: Pick<ClubEvent, 'startsOn' | 'allDay' | 'startTime'>): string {
  return e.allDay || !e.startTime ? day(e.startsOn) : `${day(e.startsOn)} at ${formatTime(e.startTime)}`;
}

/** An answer as the family reads it back on Your sign-up: the text, the chosen choices, Yes or No, the day. */
export function answerDisplay(q: Pick<SignupQuestion, 'type' | 'choices'>, a: { hidden?: true; text?: string; choiceIds?: string[]; bool?: boolean; date?: string } | undefined): string | null {
  if (!a) return null;
  if (a.hidden) return EVENT_SIGNUP_WORDS.mine.answered;
  if (a.text != null) return a.text;
  if (a.choiceIds) {
    const labels = a.choiceIds.map(id => q.choices.find(c => c.id === id)?.label).filter((l): l is string => !!l);
    return labels.length ? labels.join(', ') : null;
  }
  if (a.bool != null) return a.bool ? EVENT_SIGNUP_WORDS.mine.yes : EVENT_SIGNUP_WORDS.mine.no;
  if (a.date) return formatShortWeekdayDate(a.date);
  return null;
}

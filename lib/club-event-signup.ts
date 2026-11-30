/**
 * A CLUB EVENT'S FREE SIGN-UP — the pure rules and the family's words (Board Ready Stage 5 Part 3 Session 3; Session 1 rulings
 * 5, 6 and 11, all A 2026-11-28; Session 3's calls 2026-11-29; drawing BOARD_READY_STAGE5_P3_DRAWINGS.html tabs 2, 3, 5, 6 and
 * 8). No server imports, so the event page's box, the form, Your sign-up, the routes and the unit tests read one statement of:
 * when a sign-up closes, what the box says, when the family's link stops, when the clean-up removes it, and what a sign-up
 * must hold.
 *
 *   · ruling 5 — each person: first name, last name (a child's first letter is enough), Adult or Child; the club's own
 *     questions; a contact name and email. Nothing else is ever asked: no phone, no date of birth, no division.
 *   · ruling 5 — sign-ups close at the end of "Sign up by", or when the event starts; a cancelled event takes none. Spots
 *     count people and are checked again on the press (the database, mig 569 `club_event_signup_place`).
 *   · ruling 5 — the link stops 30 days after the event. ruling 6 — the sign-up is removed 90 days after the event's last
 *     day, 30 after a cancel (mig 569 `club_event_signup_sweep`; these dates only SAY it).
 * The database's moments (`club_event_starts_at`, `club_event_signups_close_at`) are the same rule in the club's zone.
 */
import { addCalendarDays, formatShortWeekdayDate, orgDayKey, zonedWallClockToUtc } from './timezone';
import type { ClubEvent } from './club-events';
import type { SignupQuestion } from './club-form-signup';
import { endSentence, formatTime } from './utils';
import { isValidEmail } from './auth-errors';

type SignupEvent = Pick<ClubEvent, 'startsOn' | 'endsOn' | 'allDay' | 'startTime' | 'cancelledAt' | 'shownTo' | 'signup'>;

/** At most this many people on one sign-up (mig 569's CHECK). */
export const SIGNUP_PEOPLE_MAX = 50;
export const SIGNUP_NAME_MAX = 60;
export const SIGNUP_CONTACT_MAX = 100;

/** When the event starts: its first day at its start time, or the first day's start when All day. */
export function eventStartsAt(e: Pick<ClubEvent, 'startsOn' | 'allDay' | 'startTime'>): string {
  return zonedWallClockToUtc(e.startsOn, e.allDay ? '00:00' : (e.startTime ?? '00:00')) ?? `${e.startsOn}T00:00:00.000Z`;
}

/** When sign-ups close: the end of the "Sign up by" day, or when the event starts; never after it starts. */
export function signupClosesAt(e: SignupEvent): string {
  const start = eventStartsAt(e);
  if (!e.signup.closesOn) return start;
  const endOfDay = zonedWallClockToUtc(addCalendarDays(e.signup.closesOn, 1), '00:00') ?? start;
  return endOfDay < start ? endOfDay : start;
}

/** The day the box names: "Sign up by {day}." and "Sign-ups closed on {day}." — the closing day, or the first day. */
export const signupByDay = (e: SignupEvent): string => e.signup.closesOn ?? e.startsOn;

/** The day the family's link stops opening their sign-up (ruling 5: 30 days after the event). */
export const signupLinkLastDay = (e: Pick<ClubEvent, 'endsOn'>): string => addCalendarDays(e.endsOn, 30);

/** The day the clean-up removes the event's sign-ups (ruling 6): 90 days after the last day, or 30 after a cancel. */
export function signupsRemovedOn(e: Pick<ClubEvent, 'endsOn' | 'cancelledAt'>): string {
  const after = addCalendarDays(e.endsOn, 90);
  if (!e.cancelledAt) return after;
  const cancel = addCalendarDays(orgDayKey(e.cancelledAt), 30);
  return cancel < after ? cancel : after;
}

/**
 * The event page's sign-up box (drawing tabs 2 and 3). `none`: no box (no sign-up, Club staff, cancelled: a cancelled page
 * keeps no box). `open` with the spots left (null = no limit); `full` ("This event is full."); `closed` ("Sign-ups closed on
 * {day}."). An event the club unticked shows no box when nobody signed up, and `closed` when someone did.
 */
export type SignupBox =
  | { kind: 'none' }
  | { kind: 'open'; spotsLeft: number | null; byDay: string }
  | { kind: 'full' }
  | { kind: 'closed'; onDay: string | null };

export function signupBox(e: SignupEvent, peopleComing: number, now: string, everSignedUp = peopleComing > 0): SignupBox {
  if (e.shownTo !== 'everyone' || e.cancelledAt) return { kind: 'none' };
  if (!e.signup.on) return everSignedUp ? { kind: 'closed', onDay: null } : { kind: 'none' };
  if (now >= signupClosesAt(e)) return { kind: 'closed', onDay: signupByDay(e) };
  const spotsLeft = e.signup.spots == null ? null : Math.max(0, e.signup.spots - peopleComing);
  if (spotsLeft === 0) return { kind: 'full' };
  return { kind: 'open', spotsLeft, byDay: signupByDay(e) };
}

/** May a family still change their answers (and is the club "taking sign-ups"): the tick on, not cancelled, before the
 *  closing time. A full event still takes changes. The database asks the same inside its lock. */
export const signupTakesChanges = (e: SignupEvent, now = new Date().toISOString()): boolean =>
  e.shownTo === 'everyone' && !e.cancelledAt && e.signup.on && now < signupClosesAt(e);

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
export const EVENT_SIGNUP_WORDS = {
  box: {
    spotsLeft: (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'} left`,
    by: (d: string) => `Sign up by ${day(d)}.`,
    signUp: 'Sign up',
    full: 'This event is full.',
    closedOn: (d: string) => `Sign-ups closed on ${day(d)}.`,
    closed: 'Sign-ups are closed.', // (not drawn) the club closed it early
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
    reference: (ref: string) => `Reference ${ref}.`,
    /** Completes the house account notice's "Sent by {club} because …" (the drawing's footer, in the one footer's words). */
    because: 'you signed up for this event',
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

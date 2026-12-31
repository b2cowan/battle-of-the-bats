/**
 * A CAMP SIGN-UP'S PURE RULES AND WORDS (Board Ready Stage 7 Session 3; plan BOARD_READY_PLAN.md §5 Stage 7; drawing
 * BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tabs 2 to 5, asks C5 to C9, C11, C13, C16, C22, ruled A 2026-12-17).
 *
 * The family's form, Your sign-up, the club's Sign-ups and every email about a camp sign-up read their words here. Drawn words
 * are the drawing's, verbatim; a line marked "(not drawn)" is this build's and goes through `/marketing` with Session 6's help.
 * No email ever names a child, and a year of birth is never in an email or on a receipt (/legal MUST 1; C5).
 *
 * No `server-only` import: the family's form, Your sign-up and the club's screens render these. It reads nothing.
 */
import { addCalendarDays, formatShortWeekdayDate, formatStoredDate, orgDayKey } from './timezone';
import { endSentence, possessive } from './utils';
import { isValidEmail } from './auth-errors';
import { ordinal } from './league-signup';
import { bornMeta, JAN_1 } from './born-years';
import { money } from './club-event-price';
import { sessionPriceFor, type CampSettings } from './club-event-camp';
import type { CampAdminMoney } from './club-camp-money';
import type { RecordDocument } from './club-form-staff-words';
import type { SignupQuestion } from './club-form-signup';
import type { FamilyAnswer } from './club-form-family';

/** One child's state in one session (mig 666 `club_camp_child_sessions.state`). */
export type CampChildState = 'review' | 'accepted' | 'waitlist' | 'offered' | 'declined' | 'withdrawn' | 'lapsed';
/** The states that hold a spot: a child waiting for review holds one (Session 3 call, 2026-12-19, as house league). */
export const CAMP_HOLDING: readonly CampChildState[] = ['review', 'accepted', 'offered'];
/** Every state still in play: holding a spot, or waiting for one. */
export const CAMP_LIVE: readonly CampChildState[] = [...CAMP_HOLDING, 'waitlist'];
export const CAMP_ENDED: readonly CampChildState[] = ['declined', 'withdrawn', 'lapsed'];
export const isCampEnded = (s: CampChildState): boolean => CAMP_ENDED.includes(s);

/** The club's Sign-ups views (C8): To review, Accepted, Waitlist (offers at the top), Ended. */
export type CampSignupView = 'review' | 'accepted' | 'waitlist' | 'ended';
export const CAMP_SIGNUP_VIEWS: readonly CampSignupView[] = ['review', 'accepted', 'waitlist', 'ended'];
export function viewOfState(s: CampChildState): CampSignupView {
  if (s === 'review' || s === 'accepted') return s;
  if (s === 'waitlist' || s === 'offered') return 'waitlist';
  return 'ended';
}

/**
 * THE FIXED GUARDIAN LINE (C7; /legal MUST 6 of the S1 review, L:25): first on every camp form, one tick for the whole
 * sign-up, never removed or reworded by the club; stored with its words and version. Never "signed waiver" or "legally
 * binding". ⚠ Changing the sentence is a NEW VERSION (tests/unit/camp-signup.test.ts pins the pair).
 */
export const GUARDIAN_LINE = 'I am the parent or legal guardian of each child on this sign-up, or have their authority.';
export const GUARDIAN_LINE_VERSION = '2026-12-17';

/** Children on one press: a family's form (owner 2026-12-30, house league's 8), and the club's "+ Add a sign-up" (the database's 20). */
export const CAMP_CHILDREN_MAX = 8;
export const CAMP_CHILDREN_MAX_CLUB = 20;
const NAME_MAX = 60;
const CONTACT_NAME_MAX = 100;

const day = (d: string) => formatShortWeekdayDate(d);
const count = (n: number) => n.toLocaleString('en-CA');

/** "10 this year" — what the club and the instructor read for a year of birth (C5). */
export const yearsThisYear = (birthYear: number, thisYear: number): string => `${thisYear - birthYear} this year`;

/** An offer's last day (the club's day): `offer_until` is the midnight AFTER it (mig 666), so it is the day a second before. */
export function offerLastDay(offerUntil: string): string {
  return orgDayKey(new Date(Date.parse(offerUntil) - 1000).toISOString());
}

/** A session as a family meets it on the public page and the form: its live count, at this request (/legal: never cached). */
export type CampSessionBox = {
  id: string;
  /** Spots left (never below 0). */
  left: number;
  /** Anyone waiting: a new child joins the back, whatever is left (nobody jumps the line). */
  waiting: boolean;
  /** The club cancelled it. */
  cancelled: boolean;
  /** Cancelled, or already started: it takes no sign-up. */
  closed: boolean;
};
/** A camp's public box (drawing tab 3; lib/club-camp-signup-server.ts `readCampBox`): each session's live spots, and whether
 *  the camp takes a sign-up now. `none`: the page shows no box (the hold, Club staff, cancelled, sign-ups off). */
export type CampBox =
  | { kind: 'none' }
  | { kind: 'open' | 'closed'; byDay: string | null; auto: boolean; sessions: Record<string, CampSessionBox>; allFull: boolean;
      /** Session 4: its prices hold tax ("Tax included."). */
      taxed: boolean;
      /** Session 5 second half (owner ruling 2026-12-21, item 8): a priced camp's seller line (the club's mailing address) and whether
       *  paying online adds a fee the family pays, as Your sign-up's pay box says them. Null for a free camp. */
      money: { address: string | null; feeOnline: boolean } | null };

/** Does a new child in this session join its waitlist? */
export const joinsWaitlist = (b: CampSessionBox): boolean => b.waiting || b.left <= 0;

/** The words of the money a session costs a family, frozen as the sign-up kept it ("$200.00", "$200.00 · early bird"). */
export function campFeeWords(priceCents: number | null): string {
  return priceCents ? money(priceCents) : CAMP_SIGNUP_WORDS.list.free;
}

/** Can this child be signed up online? A year outside the born years is refused (C5); the club may add one by hand. */
export function bornFits(year: number, s: Pick<CampSettings, 'bornFrom' | 'bornTo'>): boolean {
  return (s.bornFrom == null || year >= s.bornFrom) && (s.bornTo == null || year <= s.bornTo);
}

// ─── The family's press, proved ──────────────────────────────────────────────────────────────────────────────────────

export type CampChildDraft = { firstName: string; lastName: string; birthYear: number; sessions: string[] };
export type CampContact = { name: string; email: string; phone: string };
export type CampSignupErrors = Record<string, string>;

const str = (v: unknown) => (typeof v === 'string' ? v : '');
/** A phone a person can be called on: 10 to 15 digits, any spacing or dashes. */
export const phoneOk = (v: string): boolean => { const d = v.replace(/[^\d]/g, ''); return d.length >= 10 && d.length <= 15; };

/**
 * The children, the contact and the guardian tick, as the family typed them. Errors are keyed for the form:
 * `child.{i}.firstName` · `child.{i}.lastName` · `child.{i}.birthYear` · `child.{i}.sessions` · `contact.name` · `contact.email` ·
 * `contact.phone` · `guardian`. `byClub`: the club's "+ Add a sign-up" (no born-years check, no guardian tick, phone optional).
 */
export function checkCampSignup(
  raw: { children?: unknown; contact?: unknown; guardian?: unknown },
  camp: { settings: Pick<CampSettings, 'bornFrom' | 'bornTo'>; sessionIds: readonly string[] },
  byClub = false,
): { ok: true; children: CampChildDraft[]; contact: CampContact } | { ok: false; errors: CampSignupErrors } {
  const W = CAMP_SIGNUP_WORDS.check;
  const errors: CampSignupErrors = {};
  const list = Array.isArray(raw.children) ? raw.children : [];
  const max = byClub ? CAMP_CHILDREN_MAX_CLUB : CAMP_CHILDREN_MAX;
  if (list.length === 0) errors.children = W.noChildren;
  if (list.length > max) errors.children = byClub ? W.tooManyClub : CAMP_SIGNUP_WORDS.form.most;
  const known = new Set(camp.sessionIds);
  const children: CampChildDraft[] = [];
  list.slice(0, max).forEach((c, i) => {
    const o = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    const firstName = str(o.firstName).trim();
    const lastName = str(o.lastName).trim();
    const yearText = String(o.birthYear ?? '').trim();
    const year = /^(19|20)\d{2}$/.test(yearText) ? Number(yearText) : NaN;
    const sessions = Array.isArray(o.sessions) ? [...new Set(o.sessions.filter((s): s is string => typeof s === 'string' && known.has(s)))] : [];
    const k = `child.${i}`;
    if (!firstName) errors[`${k}.firstName`] = W.firstName;
    else if (firstName.length > NAME_MAX) errors[`${k}.firstName`] = W.nameLong;
    if (!lastName) errors[`${k}.lastName`] = W.lastName;
    else if (lastName.length > NAME_MAX) errors[`${k}.lastName`] = W.nameLong;
    if (Number.isNaN(year)) errors[`${k}.birthYear`] = W.birthYear;
    // C5: outside the born years the child can't be added online (the form shows the drawn refusal; this is the backstop).
    else if (!byClub && !bornFits(year, camp.settings)) errors[`${k}.birthYear`] = W.bornOutside(bornWords(camp.settings) ?? '', firstName || W.thisChild);
    if (sessions.length === 0) errors[`${k}.sessions`] = W.sessions(firstName || W.thisChild);
    children.push({ firstName, lastName, birthYear: year, sessions });
  });
  const contactRaw = (raw.contact && typeof raw.contact === 'object' ? raw.contact : {}) as Record<string, unknown>;
  const contact: CampContact = { name: str(contactRaw.name).trim(), email: str(contactRaw.email).trim().toLowerCase(), phone: str(contactRaw.phone).trim() };
  if (!contact.name) errors['contact.name'] = W.contactName;
  else if (contact.name.length > CONTACT_NAME_MAX) errors['contact.name'] = W.contactNameLong;
  if (!isValidEmail(contact.email)) errors['contact.email'] = W.email;
  // C6: required on a family's camp sign-up; the club may add one without.
  if (contact.phone ? !phoneOk(contact.phone) : !byClub) errors['contact.phone'] = W.phone;
  if (!byClub && raw.guardian !== true) errors.guardian = W.guardian;
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, children, contact };
}

/** "born 2015–2019" (the shipped birth-years words, owner 2026-12-18: keep the dash), or null for any age. */
export const bornWords = (s: Pick<CampSettings, 'bornFrom' | 'bornTo'>): string | null => bornMeta({ from: s.bornFrom, to: s.bornTo }, JAN_1);

/** Your sign-up's read (lib/club-camp-signup-server.ts `openCampSignup`): first names only, no year, no answer. */
export type MyCampSession = {
  row: string; sessionId: string; name: string; when: string;
  state: CampChildState; waitlistPosition: number | null; offerUntil: string | null; endedBy: 'family' | 'club' | 'lapse' | null;
  /** Declined after they were in: the club took them off (mig 683). */
  takenOff: boolean;
  /** The pill's words (Received, Accepted, Waitlist · 2nd, Spot offered until Sun, Jun 6, …). */
  stateWords: string;
  /** The session was cancelled, or has started: the family's doors are shut on it. */
  cancelled: boolean; started: boolean;
};
export type MyCampChild = { id: string; position: number; firstName: string; withdrawn: boolean; sessions: MyCampSession[] };
export type MyCampSignup = { id: string; version: number; ref: string; children: MyCampChild[] };

/** Why a camp family's answers no longer change (lib/club-camp-family-edit.ts). */
export type CampAnswersShut = 'ended' | 'cancelled';
/** Your sign-up's answers and phone: what is held, and what can change now. A health answer is `hidden`: held, never its words. */
export type CampAnswersState = {
  shut: CampAnswersShut | null;
  /** Something here can change: the camp isn't over or cancelled, and a child is still in it. */
  open: boolean;
  lastDay: string; questions: SignupQuestion[];
  children: { child: string; firstName: string; open: boolean; answers: FamilyAnswer[] }[];
  once: FamilyAnswer[]; phone: string | null;
};

/** Who reads a camp question's answer, said under it wherever a family answers it: the sign-up form and Your sign-up. */
export const campQuestionNotes = (q: Pick<SignupQuestion, 'instructorSees'>, club: string) => ({
  healthNote: q.instructorSees ? CAMP_SIGNUP_WORDS.form.healthInstructor(club) : CAMP_SIGNUP_WORDS.form.healthStaff(club),
  shareNote: q.instructorSees ? CAMP_SIGNUP_WORDS.form.instructorNote(club) : undefined,
});

/** Why a camp's answers don't change now, in the family's words; null when only this child (or everyone) is out of the camp. */
export const campShutWords = (shut: CampAnswersShut | null, club: string): string => {
  const M = CAMP_SIGNUP_WORDS.mine;
  return shut === 'cancelled' ? M.answersCancelled : shut === 'ended' ? M.answersEnded : M.answersGone(club);
};
/** This child is still in a session, so their answers can change while the camp runs. */
export const campChildLive = (c: Pick<MyCampChild, 'sessions'>): boolean => c.sessions.some(s => CAMP_LIVE.includes(s.state));

/** What a family reads for one child's state in one session (Your sign-up's pill; the confirmation's line). */
export function familyStateWords(s: { state: CampChildState; waitlistPosition: number | null; offerUntil: string | null; takenOff?: boolean }): string {
  const M = CAMP_SIGNUP_WORDS.state;
  switch (s.state) {
    case 'review': return M.review;
    case 'accepted': return M.accepted;
    case 'waitlist': return M.waitlist(s.waitlistPosition ?? 1);
    case 'offered': return M.offered(day(offerLastDay(s.offerUntil!)));
    case 'declined': return s.takenOff ? M.takenOff : M.declined;
    case 'withdrawn': return M.withdrawn;
    case 'lapsed': return M.lapsed;
  }
}

// ─── The club's Sign-ups (lib/club-camp-admin-server.ts reads them; drawing tab 5) ────────────────────────────────────

/** One child in one session, as the club's list reads it (drawing tab 5). */
export type CampAdminRow = {
  id: string; eventId: string; sessionId: string; state: CampChildState;
  waitlistPosition: number | null; waitlistSince: string | null;
  /** An offer's last day (the club's day), or null. */
  offerLastDay: string | null;
  endedBy: 'family' | 'club' | 'lapse' | null; endedAt: string | null;
  /** Declined after they were in: the club took them off (mig 683). */
  takenOff: boolean;
  signedUpOn: string; priceCents: number | null; earlyBird: boolean;
  /** "10 this year": the year itself never leaves the server (C5). */
  child: { id: string; firstName: string; lastName: string; age: string; byHand: boolean };
  signup: { id: string; ref: string; name: string; email: string; byHand: boolean };
  /** Session 4: what was paid and what is owed for this session (null: it has no price). */
  money: CampAdminMoney | null;
};
export type CampAdminSession = {
  id: string; name: string; when: string; spots: number; held: number; waiting: number; cancelled: boolean; started: boolean;
  firstDay: string; priceCents: number | null; earlyPriceCents: number | null;
};
export type CampAdminCamp = {
  id: string; name: string; kind: 'camp' | 'clinic'; endsOn: string; cancelled: boolean;
  /** Its last day has passed: nothing is left to approve or decline. */
  ended: boolean;
  signupsOn: boolean; closesOn: string | null; autoAccept: boolean; offerDays: number; earlyBirdUntil: string | null;
  sessions: CampAdminSession[];
};
export type CampSignupsRead = { camps: CampAdminCamp[]; rows: CampAdminRow[]; today: string };

/** What a family did to an answer since signing up (owner 2026-12-30, question 5: said on the record, never emailed). */
export type CampAnswerMark = { kind: 'changed' | 'cleared' | 'answered'; on: string };
/**
 * The mark an answer carries. `answer`: its row's own times, or null when nothing is held; `clearedAt`: when the family last emptied it.
 * Emptied and never answered again: cleared. Emptied then answered, or saved again since it was given: changed. First answered on Your
 * sign-up (the club asked it later, or the family left it blank): answered. As given at the sign-up: none.
 */
export function campAnswerMark(signedUpAt: string, answer: { createdAt: string; updatedAt: string } | null, clearedAt: string | null): CampAnswerMark | null {
  if (!answer) return clearedAt ? { kind: 'cleared', on: clearedAt } : null;
  const at = (iso: string) => Date.parse(iso);
  if (clearedAt || at(answer.updatedAt) > at(answer.createdAt)) return { kind: 'changed', on: answer.updatedAt };
  return at(answer.createdAt) > at(signedUpAt) ? { kind: 'answered', on: answer.createdAt } : null;
}
/** The mark in words, for the club's record and the instructor's health sheet. */
export const campMarkWords = (m: CampAnswerMark): string => CAMP_SIGNUP_WORDS.record.mark[m.kind](formatStoredDate(m.on));

export type CampRecordAnswer = { label: string; text: string; health: boolean; mark: CampAnswerMark | null; file?: { id: string; name: string; size: number } };
/** A child's photo answer as the club's window says it (question 1: everyone who opens Events). `by`: who recorded it, null = the family's
 *  own; `answer` null: No answer, which counts as No. */
export type CampPhotoLine = { answer: 'yes' | 'no' | null; on: string | null; by: string | null };
export type CampRecord = {
  id: string; ref: string; name: string; email: string; phone: string | null; phoneCleared: boolean; byHand: boolean; guardianAt: string | null;
  /** The day the family last changed the phone on Your sign-up. */
  phoneChangedAt: string | null;
  children: { id: string; position: number; firstName: string; lastName: string; age: string; byHand: boolean; cleared: boolean; answers: CampRecordAnswer[];
    /** /legal S3 A3 (Session 5 second half): each document of the camp form, with this child's newest tick (house league's lines). */
    documents: RecordDocument[];
    /** Null: the club asks no photo question and holds no answer, or the child's answers are removed. */
    photo: CampPhotoLine | null }[];
  once: CampRecordAnswer[];
  /** This reader may read health answers, but the opening couldn't be recorded, so none are shown (C12c fail-closed). */
  healthUnrecorded?: boolean;
};

export type CampDecideAct = 'approve' | 'decline' | 'waitlist' | 'offer' | 'more_time' | 'take_back' | 'take_off';
export const CAMP_DECIDE_ACTS: readonly CampDecideAct[] = ['approve', 'decline', 'waitlist', 'offer', 'more_time', 'take_back', 'take_off'];

/** A row's press: one of the decisions, a move, or the link again (the ⋯ menu's and the row's own button). */
export type CampRowAct = CampDecideAct | 'move' | 'send_link' | 'received' | 'refund' | 'answer' | 'decline_all';

/** The views' counts (C8), over the rows the camp and session filters leave. */
export function campViewCounts(rows: readonly Pick<CampAdminRow, 'state'>[]): Record<CampSignupView, number> {
  const out: Record<CampSignupView, number> = { review: 0, accepted: 0, waitlist: 0, ended: 0 };
  for (const r of rows) out[viewOfState(r.state)] += 1;
  return out;
}

/** One session as Move to another session offers it to one child: what it would cost them, and what the move would do. */
export type CampMoveChoice = {
  session: CampAdminSession; cents: number; early: boolean; full: boolean;
  /** Full, and the club holds money for this child: the database refuses it (mig 668 ES096), so it can't be picked. */
  blocked: boolean;
  /** Where the child would land (mig 683 `club_camp_move_child`: change both). */
  lands: 'accepted' | 'review' | 'waitlist';
};
export function campMoveChoice(r: Pick<CampAdminRow, 'state' | 'signedUpOn' | 'money'>, s: CampAdminSession, camp: Pick<CampAdminCamp, 'autoAccept' | 'earlyBirdUntil'>): CampMoveChoice {
  const { cents, early } = sessionPriceFor(s, camp, r.signedUpOn);
  const full = s.waiting > 0 || s.held >= s.spots;
  return {
    session: s, cents, early, full, blocked: full && (r.money?.heldCents ?? 0) > 0,
    lands: full ? 'waitlist' : r.state === 'accepted' || r.state === 'offered' || camp.autoAccept ? 'accepted' : 'review',
  };
}

/** Will the family owe more than now (owner 2026-12-30: their email then always goes), and are they promised everything back if they'd
 *  rather leave, unless they asked for the move? The club holds money for the child, something is owed after the move, and either this
 *  move raises it or an earlier one did and that promise still stands. The database answers the same after the move (mig 683
 *  `club_camp_move_child`: change both). */
export function campMoveOwes(r: Pick<CampAdminRow, 'state' | 'money'>, c: Pick<CampMoveChoice, 'cents' | 'lands'>): { more: boolean; promise: boolean } {
  const now = r.state === 'accepted' ? r.money?.owedCents ?? 0 : 0;
  const after = c.lands === 'accepted' ? Math.max(0, c.cents - (r.money?.countedCents ?? 0)) : 0;
  const more = after > now;
  return { more, promise: after > 0 && (r.money?.heldCents ?? 0) > 0 && (more || !!r.money?.fullBack) };
}

/** What picking that session does to the family's money, said before the press; its email says the same after
 *  (`campChangeMoneyLine`). Null: nothing to say (no price on either side, and no line to join). */
export function campMoveLine(r: Pick<CampAdminRow, 'priceCents' | 'money'>, c: Pick<CampMoveChoice, 'cents' | 'lands'>, child: string): string | null {
  const M = CAMP_SIGNUP_WORDS.move, was = r.priceCents ?? 0;
  if (c.lands === 'waitlist') return M.toLine(child, c.cents);
  const held = r.money?.heldCents ?? 0, counted = r.money?.countedCents ?? 0;
  if (!was && !c.cents && !held) return null;
  if (c.lands === 'review') return c.cents ? M.ifAccepted(child, c.cents) : M.free;
  if (held > c.cents) return M.back(child, held - c.cents, (r.money?.clearingCents ?? 0) > 0);
  const owed = Math.max(0, c.cents - counted);
  if (!c.cents) return M.free;
  if (c.cents === was) return owed ? M.sameOwes(child, owed) : M.same;
  return M.differs(child, c.cents - was, owed);
}

/** Can a child waiting for review here still be approved or declined? A session under way is no bar (owner 2026-12-25: a child is
 *  never left waiting with nothing to press); a cancelled session or camp, or a camp that has ended, is. */
export const campReviewOpen = (s: Pick<CampAdminSession, 'cancelled'> | undefined, camp: Pick<CampAdminCamp, 'cancelled' | 'ended'>): boolean =>
  !!s && !s.cancelled && !camp.cancelled && !camp.ended;

/** The server's check on a press (`campClubDecide`, `campClubMove`), so a page left open can't press what the list no longer offers:
 *  everything before the session starts; after it, only Approve and Decline on a child still waiting for review, and Take off on one
 *  who is in (their fee stays owed until then, so it outlives the camp too). */
export const campPressOpen = (act: CampDecideAct | 'move', state: CampChildState, s: Pick<CampAdminSession, 'cancelled' | 'started'> | undefined, camp: Pick<CampAdminCamp, 'cancelled' | 'ended'>): boolean =>
  act === 'take_off' ? state === 'accepted' && !!s && s.started && !s.cancelled && !camp.cancelled
  : campReviewOpen(s, camp) && (!s!.started || (state === 'review' && (act === 'approve' || act === 'decline')));

/** The sign-ups WAITING ON THE CLUB (owner 2026-12-21: the amber count on the Sign-ups tab and the sidebar's Events row):
 *  unreviewed, in a session that can still take the decision (`campReviewOpen`). Every screen's count is this one, and the
 *  server's (`countCampToReview`: the sidebar, This morning, Today) asks the same. */
export function campWaitingCount(camps: readonly Pick<CampAdminCamp, 'cancelled' | 'ended' | 'sessions'>[], rows: readonly Pick<CampAdminRow, 'state' | 'sessionId'>[]): number {
  const open = new Set(camps.flatMap(c => c.sessions.filter(s => campReviewOpen(s, c)).map(s => s.id)));
  return rows.filter(r => r.state === 'review' && open.has(r.sessionId)).length;
}

/** Does the search find this row? The child's name, the guardian's name or email (drawing: "Search children or guardians"). */
export function campRowMatches(r: Pick<CampAdminRow, 'child' | 'signup'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [`${r.child.firstName} ${r.child.lastName}`, r.signup.name, r.signup.email].some(t => t.toLowerCase().includes(q));
}

/** A session has a spot the club can offer (C9, switch off): a spot left, someone waiting, and it still takes sign-ups. With
 *  the switch on the database offers it by itself, so the club is never asked. */
export function sessionOffersByHand(s: Pick<CampAdminSession, 'spots' | 'held' | 'waiting' | 'cancelled' | 'started'>, autoAccept: boolean): boolean {
  return !autoAccept && !s.cancelled && !s.started && s.waiting > 0 && s.held < s.spots;
}

/** Each view's rows in its order: To review and Accepted by sign-up day, then name; Waitlist the offers first, then by place;
 *  Ended the latest first. */
export function sortCampRows<T extends Pick<CampAdminRow, 'state' | 'waitlistPosition' | 'signedUpOn' | 'endedAt' | 'child'>>(rows: readonly T[]): T[] {
  const name = (r: T) => `${r.child.lastName} ${r.child.firstName}`;
  return [...rows].sort((a, b) => {
    const va = viewOfState(a.state);
    if (va === 'waitlist') {
      const oa = a.state === 'offered' ? 0 : 1, ob = b.state === 'offered' ? 0 : 1;
      return oa - ob || (a.waitlistPosition ?? 0) - (b.waitlistPosition ?? 0) || name(a).localeCompare(name(b));
    }
    if (va === 'ended') return (b.endedAt ?? '').localeCompare(a.endedAt ?? '') || name(a).localeCompare(name(b));
    return a.signedUpOn.localeCompare(b.signedUpOn) || name(a).localeCompare(name(b));
  });
}

/**
 * What one row can do (drawing tab 5): its own button (`primary`) and the ⋯ menu, in the drawn order. A cancelled or started
 * session takes no decision, except Approve and Decline on a child still waiting for review, which stay until the camp ends (owner
 * 2026-12-25); an ended row takes none. Offer the spot is the first in line's, while a spot is free (switch off).
 *
 * Session 4 (C10, C11): money leads. A family asking to withdraw is answered first; an accepted child still owing has Mark received; a
 * child whose money the club holds leaves by Refund, never by Decline or the waitlist (mig 668 refuses those). Money acts outlive the
 * session: a late cheque and a refund after the camp are ordinary. So does Take off (owner 2026-12-30): a child in a started session who
 * owes for it and has paid nothing comes off, and the fee with them.
 */
export function campRowActs(r: Pick<CampAdminRow, 'state' | 'waitlistPosition'> & { money?: CampAdminMoney | null }, s: Pick<CampAdminSession, 'spots' | 'held' | 'waiting' | 'cancelled' | 'started'> | undefined,
  camp: Pick<CampAdminCamp, 'autoAccept' | 'cancelled' | 'ended' | 'sessions'>): { primary: CampRowAct | null; menu: CampRowAct[] } {
  const m = r.money ?? null;
  const base = campDecisionActs(r, s, camp);
  if (!m) return base;
  const runs = !!s && !s.cancelled && !camp.cancelled;
  const lead: CampRowAct | null = m.asks ? 'answer' : m.giveBackCents > 0 ? 'refund' : r.state === 'accepted' && m.owedCents > 0 && runs ? 'received' : null;
  const more: CampRowAct[] = [
    ...((r.state === 'offered' || (r.state === 'accepted' && m.owedCents > 0)) && runs ? ['received' as const] : []),
    ...(m.heldCents > 0 && (!isCampEnded(r.state) || m.giveBackCents > 0) ? ['refund' as const] : []),
    ...(campPressOpen('take_off', r.state, s, camp) && m.owedCents > 0 && m.heldCents <= 0 && !m.paying ? ['take_off' as const] : []),
  ];
  const paid = m.heldCents > 0 || m.paying;
  const rest = base.menu.filter(a => !(paid && (a === 'decline' || a === 'waitlist')));
  const primary = lead ?? base.primary;
  return { primary, menu: [...more, ...(lead && base.primary ? [base.primary] : []), ...rest].filter(a => a !== primary) };
}

/** The decisions a row takes, its money aside. */
function campDecisionActs(r: Pick<CampAdminRow, 'state' | 'waitlistPosition'>, s: Pick<CampAdminSession, 'spots' | 'held' | 'waiting' | 'cancelled' | 'started'> | undefined,
  camp: Pick<CampAdminCamp, 'autoAccept' | 'cancelled' | 'ended' | 'sessions'>): { primary: CampRowAct | null; menu: CampRowAct[] } {
  if (isCampEnded(r.state)) return { primary: null, menu: [] };
  const live = !!s && !s.cancelled && !s.started && !camp.cancelled;
  const canMove = live && camp.sessions.filter(x => !x.cancelled && !x.started).length > 1;
  if (!live) return campPressOpen('approve', r.state, s, camp) ? { primary: 'approve', menu: ['decline', 'send_link'] } : { primary: null, menu: ['send_link'] };
  // With the switch on and nobody waiting, the freed spot would go straight back to the same child (mig 666 refuses it).
  const line = camp.autoAccept && s!.waiting === 0 ? [] : ['waitlist' as const];
  switch (r.state) {
    case 'review': return { primary: 'approve', menu: ['decline', ...(canMove ? ['move' as const] : []), ...line, 'send_link'] };
    case 'accepted': return { primary: null, menu: ['decline', ...(canMove ? ['move' as const] : []), ...line, 'send_link'] };
    case 'waitlist': {
      const offer = r.waitlistPosition === 1 && sessionOffersByHand(s!, camp.autoAccept);
      return { primary: offer ? 'offer' : null, menu: ['decline', ...(canMove ? ['move' as const] : []), 'send_link'] };
    }
    case 'offered': return { primary: null, menu: ['more_time', 'take_back', 'send_link'] };
    default: return { primary: null, menu: [] };
  }
}

/** Why a child stays when the whole sign-up is declined. */
export type CampStayWhy = 'money' | 'started' | 'off';
/**
 * "Decline the whole sign-up" (owner 2026-12-30, answer 6): every child and session it ends, and who stays and why, named before the
 * press. Each row by the rule its own press has (`campPressOpen`, and money held leaves only by Refund); a family merely on the payment
 * page doesn't keep a row here, the server closes that page first. The database ends the same rows or refuses (mig 684
 * `club_camp_decline_signup`: change both). `rows`: one sign-up's.
 */
export function campDeclineAll<T extends Pick<CampAdminRow, 'state' | 'sessionId'> & { money?: Pick<CampAdminMoney, 'owedCents' | 'heldCents'> | null }>(
  rows: readonly T[], sessions: readonly Pick<CampAdminSession, 'id' | 'cancelled' | 'started'>[], camp: Pick<CampAdminCamp, 'cancelled' | 'ended'>,
): { off: T[]; stay: { row: T; why: CampStayWhy }[]; fee: boolean } {
  const off: T[] = [], stay: { row: T; why: CampStayWhy }[] = [];
  let fee = false;
  for (const row of rows) {
    if (!CAMP_LIVE.includes(row.state)) continue;
    const s = sessions.find(x => x.id === row.sessionId);
    const owes = (row.money?.owedCents ?? 0) > 0;
    if ((row.money?.heldCents ?? 0) > 0) stay.push({ row, why: 'money' });
    else if (campPressOpen('decline', row.state, s, camp) || (owes && campPressOpen('take_off', row.state, s, camp))) {
      off.push(row);
      fee ||= owes && row.state === 'accepted';
    } else stay.push({ row, why: s?.started && !s.cancelled && !camp.cancelled ? 'started' : 'off' });
  }
  return { off, stay, fee };
}
/** The press shows while the sign-up has more than one child or session in play, and at least one of them can be declined. */
export const campDeclineAllShows = (d: { off: readonly unknown[]; stay: readonly unknown[] }): boolean => d.off.length > 0 && d.off.length + d.stay.length > 1;
/** A row's ⋯ menu with it: after Decline, or ahead of Send the link again. */
export function withDeclineAll(menu: readonly CampRowAct[]): CampRowAct[] {
  const at = menu.includes('decline') ? menu.indexOf('decline') + 1 : menu.includes('send_link') ? menu.indexOf('send_link') : menu.length;
  return [...menu.slice(0, at), 'decline_all', ...menu.slice(at)];
}

/** The child the spot goes to if an offer isn't kept (drawing tab 5's line under the waitlist): the first still waiting. */
export function nextInLine<T extends Pick<CampAdminRow, 'sessionId' | 'state' | 'waitlistPosition'>>(rows: readonly T[], sessionId: string): T | null {
  return rows.filter(r => r.sessionId === sessionId && r.state === 'waitlist')
    .sort((a, b) => (a.waitlistPosition ?? 0) - (b.waitlistPosition ?? 0))[0] ?? null;
}

/** An offer's last day after Give more time (mig 666's rule): the camp's days on from the current last day, never past the
 *  session's first day. */
export const moreTimeDay = (lastDay: string, offerDays: number, sessionFirstDay?: string): string => {
  const on = addCalendarDays(lastDay, offerDays);
  return sessionFirstDay && sessionFirstDay < on ? sessionFirstDay : on;
};
// ─── Every word ──────────────────────────────────────────────────────────────────────────────────────────────────────

export const CAMP_SIGNUP_WORDS = {
  /** The camp's public page (drawing tab 3; C16). */
  box: {
    signUp: 'Sign up',
    spotsLeft: (n: number) => `${count(n)} ${n === 1 ? 'spot' : 'spots'} left`,
    full: 'Full · waitlist open', // dot-join-ok: drawn (tab 3, the session's chip)
    cancelled: 'Cancelled', // (not drawn) a session the club cancelled
    started: 'Started', // (not drawn) a session already under way
    allFull: 'Every session is full. Sign up and you join the waitlist.',
    by: (d: string) => `Sign up by ${day(d)}.`,
    accepts: (club: string) => `${club} accepts each child.`,
    auto: 'A child is accepted while their session has a spot left.',
    closed: 'Sign-ups are closed.', // (not drawn)
  },
  /** The club's "Every sign-up asks" card on a camp's Sign-up questions page (Session 3, second half): what the form asks that the
   *  club can't remove. The guardian line is the fixed sentence, word for word (C7). */
  formFixed: [
    GUARDIAN_LINE,
    'Each child’s first and last name and year of birth',
    'The sessions for each child',
    'A contact name, email and phone',
  ],
  /** The family's form (drawing tab 4). */
  form: {
    back: (camp: string) => `Back to ${camp}`,
    title: (camp: string) => `Sign up for ${camp}`,
    child: (n: number) => `Child ${n}`,
    firstName: 'First name',
    lastName: 'Last name',
    yearOfBirth: 'Year of birth',
    sessions: 'Sessions',
    waitlistPill: 'Waitlist',
    fullHint: (child: string, days: number) => `Full. ${child} joins the waitlist. If a spot opens we email you, and it’s ${possessive(child)} for ${days} ${days === 1 ? 'day' : 'days'}.`,
    /** "17 spots left · $200.00 until May 31" */
    openHint: (left: number, price: string) => `${CAMP_SIGNUP_WORDS.box.spotsLeft(left)} · ${price}`, // dot-join-ok: drawn (tab 4)
    bornOutside: (born: string, child: string, club: string) =>
      `This camp is for children ${born}, so ${child} can’t be signed up here. If you think ${child} should come, ask ${club}.`,
    writeTo: (club: string) => `Write to ${club}`,
    remove: (child: string) => `Remove ${child}`,
    thisChild: 'this child',
    addChild: 'Add a child',
    /** In Add a child's place at the eighth (house league's words). */
    most: `You can sign up ${CAMP_CHILDREN_MAX} children at once. Sign up again for more.`,
    yourDetails: 'Your details',
    yourName: 'Your name',
    email: 'Email',
    emailHint: 'We email your sign-up link here.', // the shipped event form's hint
    phone: 'Phone',
    phoneHint: 'Your phone is for the camp’s staff, and an instructor of your child’s session, to reach you during the camp.',
    before: 'Before you sign up',
    guardianHint: (club: string) => `${club} needs this to sign up a child.`,
    questionsFor: (club: string, child: string) => `Questions from ${club} · ${child}`, // dot-join-ok: drawn (tab 4)
    questionsOnce: (club: string) => `Questions from ${club}`, // (not drawn) the once-per-sign-up questions
    healthWhoOnce: 'your family',
    /** C7, /legal MUST 4: the health hint follows who can read it. */
    healthStaff: (club: string) => `A health answer. Only the staff at ${club} who run sign-ups can read it.`,
    /** Session 5 (C20): a question the club marked "An instructor may see this answer" (/legal S1 MUST 4's words). */
    healthInstructor: (club: string) => `A health answer. ${possessive(club)} staff, and your child’s instructor on the days of the camp, can read it.`,
    // /legal S5 M1: a question that isn't a health one, marked for the instructor, tells the family too.
    instructorNote: (club: string) => `${possessive(club)} staff, and your child’s instructor on the days of the camp, can read this answer.`,
    photoFoot: 'Optional. Your choice doesn’t affect the sign-up. You can change it on your sign-up page until 30 days after the camp. After that, write to the club.',
    nothingToPay: (club: string) => `Nothing to pay yet. ${club} accepts each child, then your sign-up page shows what to pay.`,
    keptFor: (club: string) => `${club} removes this sign-up 90 days after the camp.`, // (not drawn) the event form's line
    check: 'Check your sign-up',
    /** The check step (the shipped "Check your sign-up", drawing tab 4's note). */
    checkTitle: 'Check your sign-up', // (not drawn)
    change: 'Change something', // (not drawn)
    go: 'Sign up', // (not drawn)
    busy: 'Signing up…', // (not drawn)
    willBe: (state: 'review' | 'accepted' | 'waitlist') =>
      state === 'waitlist' ? 'Waitlist' : state === 'accepted' ? 'Accepted' : 'To be reviewed', // (not drawn)
    nowClosed: 'Sign-ups for this camp have closed.', // (not drawn)
    sessionClosed: (session: string) => `${session} can’t take a sign-up anymore. Untick it to sign up.`, // (not drawn)
    failed: 'That didn’t go through. Try again.',
    tooFast: 'Too many tries. Wait a few minutes, then try again.',
    formChanged: 'The club changed its questions while this page was open. Check your answers, then sign up.', // (not drawn)
  },
  /** After the press (the shipped confirmation; drawing tab 4's note). */
  done: {
    title: 'You’re signed up',
    reference: 'Your reference:',
    sent: (email: string) => `We sent your sign-up link to ${email}. Keep it: it shows each child’s sessions as they change.`, // (not drawn)
    notSent: (email: string) => `We couldn’t email your sign-up link to ${email}. Open your sign-up now and bookmark it.`, // (not drawn)
    notSentNoLink: (email: string, club: string) => `We couldn’t email your sign-up link to ${email}. To change anything, ask ${club} and quote your reference.`, // (not drawn)
    open: 'Open your sign-up',
  },
  /** The family's state words (Your sign-up's pills; drawing tabs 4 and 5). */
  state: {
    review: 'Received',
    accepted: 'Accepted',
    waitlist: (n: number) => `Waitlist · ${ordinal(n)}`, // dot-join-ok: drawn ("Waitlist · 2nd")
    offered: (d: string) => `Spot offered until ${d}`,
    declined: 'Not accepted', // (not drawn) the drawn line under it says the club couldn't take the child
    takenOff: 'Taken off', // (not drawn)
    withdrawn: 'Withdrawn', // (not drawn)
    lapsed: 'Offer ended', // (not drawn)
  },
  /** Your sign-up (drawing tab 5; C11, C16, C22). */
  mine: {
    title: 'Your sign-up',
    meta: (camp: string, ref: string) => `${camp} · Reference ${ref} · quote it if you contact the club`, // dot-join-ok: drawn (tab 5)
    keepSpot: 'Keep the spot',
    keepSpotHint: (club: string) => `It’s then yours, and its fee is owed to ${club}. This page shows how to pay.`, // (not drawn) Session 4: a club taking no online payments
    giveUpDoor: (child: string, session: string) => `Give up ${possessive(child)} spot in ${session}`,
    giveUpTitle: (child: string, session: string) => `Give up ${possessive(child)} spot in ${session}?`,
    giveUpBody: (child: string, session: string, others: string[]) =>
      `The spot goes to the next child, and ${child} comes off ${possessive(session)} waitlist.${others.length ? ` ${others.join(' and ')} ${others.length === 1 ? 'stays' : 'stay'} as ${others.length === 1 ? 'it is' : 'they are'}.` : ''}`,
    giveUp: 'Give up the spot',
    takeOffDoor: (child: string, session: string) => `Take ${child} off ${session}`,
    takeOffTitle: (child: string, session: string) => `Take ${child} off ${session}?`, // (not drawn: the Give up card's pattern)
    takeOffBody: (child: string, club: string) => `${child} comes off it now, and a freed spot goes to the next child. ${club} sees it.`, // (not drawn)
    /** Added to Take off and Give up when it is the child's last session: they are out of the camp, so their answers go. */
    lastSessionLine: (child: string) => `This is ${possessive(child)} only session, so ${possessive(child)} answers are removed too.`, // (not drawn)
    takeOff: 'Take off', // (not drawn)
    /** Take off's verb at the whole camp's size (owner 2026-12-21): shown only while the child has two or more sessions to come off. */
    withdrawDoor: (child: string) => `Take ${child} off every session`,
    withdrawTitle: (child: string) => `Take ${child} off every session?`, // (not drawn: the Give up card's pattern)
    withdrawBody: (child: string) => `${child} comes off every session now, and ${possessive(child)} answers are removed. To come back, sign up again.`, // (not drawn)
    /** The same once a session is under way: that one stays on the camp's record, with the answers. */
    withdrawStartedBody: (child: string) => `${child} comes off every session that hasn’t started. A session already under way stays, with ${possessive(child)} answers. To come back, sign up again.`, // (not drawn)
    withdraw: 'Take off every session', // (not drawn)
    /** The whole-camp door when the child's one session has no door of its own (an ended offer): it names the session. */
    onlyBody: (child: string, session: string) => `${child} comes off ${session}, and ${possessive(child)} answers are removed. To come back, sign up again.`, // (not drawn)
    keepSignup: 'Keep the sign-up',
    rejoin: 'Join the waitlist again',
    rejoinHint: 'At the back of the line.', // (not drawn)
    declinedLine: (club: string, child: string, session: string) => `${club} couldn’t take ${child} in ${session}.`,
    takenOffLine: (club: string, child: string, session: string) => `${club} took ${child} off ${session}.`, // (not drawn)
    cancelledLine: (session: string) => `${session} is cancelled.`, // (not drawn)
    withdrawnAll: (child: string) => `${child} is withdrawn from the camp.`, // (not drawn)
    /** Change your answers (owner 2026-12-30, answer 1): the club's questions and the phone, until the camp's last day ends. (not drawn) */
    answers: 'Your answers',
    phoneRow: 'Your phone',
    answersUntil: (d: string) => `You can change these until the end of ${day(d)}, the camp’s last day.`,
    answersEnded: 'The camp is over, so these can’t change anymore.',
    answersCancelled: 'The camp is cancelled, so these can’t change.',
    answersGone: (club: string) => `These can’t be changed now. If something is wrong, contact ${club}.`,
    healthTold: (club: string) => `If you change a health answer once the camp has started, tell ${possessive(club)} staff too.`,
    /** A second sign-up, never this page's next step (owner 2026-12-21): a quiet link, and what it starts. */
    another: 'Sign up another child or session',
    anotherHint: 'It’s a separate sign-up, with its own link.',
    linkLine: 'Anyone with this link can open this page. It stops working 30 days after the camp.',
    noLonger: 'This link no longer works.',
    noLongerTitle: 'This link no longer works',
    noLongerBody: 'Check that you opened the whole link from your email, or ask the club for help.',
    changed: 'This sign-up changed. Here it is as it is now.', // (not drawn)
    done: { keep: 'The spot is yours.', giveUp: 'The spot is given up.', off: 'Done. The change is saved.', rejoin: 'You’re back on the waitlist.', withdraw: 'Done. The change is saved.' }, // (not drawn)
  },
  /** Every email: an account notice in the club's band, the Your sign-up link only, no child's name (/legal MUST 1). */
  email: {
    because: 'you signed up for this camp',
    button: 'Your sign-up',
    small: 'Anyone with this link can open your sign-up, so keep it to yourself.',
    reference: (ref: string) => `Reference ${ref}.`,
    confirm: {
      subject: (camp: string) => `Your sign-up for ${camp}`, // (not drawn)
      heading: 'You’re signed up',
      body: 'This is your copy of your sign-up. Keep it.',
      after: (club: string) => `${club} accepts each child. Your sign-up page shows each child’s sessions as they change.`, // (not drawn)
    },
    accepted: {
      subject: (session: string, camp: string) => `Accepted: ${session} of ${camp}`, // (not drawn)
      body: (session: string, camp: string, when: string) => endSentence(`A child on your sign-up is accepted in ${session} of ${camp}, ${when}`), // (not drawn)
      after: 'Your sign-up page shows each child’s sessions.', // (not drawn)
      /** Approved once the session is under way (owner 2026-12-25; /legal the same day). (not drawn) */
      started: (session: string, club: string, owes: boolean) => `${session} has already started. If your child can’t attend, contact ${club}${owes ? ' before you pay' : ''}.`,
    },
    declined: {
      subject: (camp: string) => `About your sign-up for ${camp}`, // (not drawn)
      body: (club: string, session: string) => `${club} couldn’t take a child on your sign-up in ${session}. Your sign-up page shows each child’s sessions.`, // (not drawn)
    },
    /** Decline the whole sign-up: one email for all of it (owner 2026-12-30). `part`: some of it stays. (not drawn) */
    declinedAll: {
      body: (club: string, camp: string, part: boolean) => (part ? `${club} couldn’t take some of the children or sessions on your sign-up for ${camp}.` : `${club} couldn’t take your sign-up for ${camp}.`),
      owed: (part: boolean) => (part ? 'Nothing is owed for those.' : 'Nothing is owed for it.'),
      page: 'Your sign-up page shows each child’s sessions.',
    },
    /** Take off: a child in a started session who paid nothing (owner 2026-12-30). (not drawn) */
    takenOff: (club: string, session: string) => `${club} took a child on your sign-up off ${session}. Nothing is owed for it. Your sign-up page shows each child’s sessions.`,
    offer: {
      subject: (session: string, camp: string) => `A spot opened in ${session} of ${camp}`,
      body: (session: string, when: string, place: string) => endSentence(`A spot opened for a child on your sign-up: ${session}, ${when}${place ? `, at ${place}` : ''}`),
      /** Session 3: nobody pays yet, so the drawn "no online payments, or a free camp" version. */
      keep: (d: string) => `It’s kept for your child until ${d}. To keep it, choose Keep the spot on your sign-up page.`,
      /** A session with a price (/legal S4, CASL: the price they already read, one link, no pay button). `rest`: what's left after a
       *  deposit is due by that day. Paying keeps it where the club takes online payments; elsewhere the press on the page does. */
      kept: (d: string) => `It’s kept for your child until ${d}.`,
      keepOnline: (session: string, price: string, deposit: string | null, d: string, rest: string | null) => (deposit
        ? `${session} costs ${price}. To keep the spot, pay the deposit, ${deposit}, on your sign-up page by the end of ${d}.${rest ? ` The rest is due by ${rest}.` : ''}`
        : `${session} costs ${price}. To keep the spot, pay it on your sign-up page by the end of ${d}.`),
      keepDirect: (club: string, price: string) => `To keep it, choose Keep the spot on your sign-up page. Keeping the spot means ${price} is owed to ${club}. Your sign-up page shows how to pay.`,
      giveUp: 'If you don’t want it, give it up so the next child can have it.',
    },
    lapsed: {
      subject: (session: string, camp: string) => `The spot in ${session} of ${camp} went to the next child`,
      body: (session: string, d: string) => `The spot you were offered in ${session} was given to the next child, because it wasn’t kept by ${d}.`,
      again: 'Your sign-up page can put your child back on the waitlist, at the back.', // (not drawn)
    },
    /** The club moved a child, or put them on the waitlist (owner 2026-12-25). The money line is `campChangeMoneyLine`'s. (not drawn) */
    changed: {
      subject: (camp: string) => `A change to your sign-up for ${camp}`,
      heading: 'A change to your sign-up',
      moved: (club: string, from: string, to: string, camp: string, when: string) => endSentence(`${club} moved a child on your sign-up from ${from} to ${to} of ${camp}, ${when}`),
      waitlisted: (club: string, session: string, camp: string, when: string) => endSentence(`${club} put a child on your sign-up on the waitlist for ${session} of ${camp}, ${when}`),
      place: (state: CampChildState, club: string, session: string, position: number | null): string | null =>
        state === 'accepted' ? `Your child is accepted in ${session}.`
          : state === 'review' ? `${club} hasn’t accepted your child in ${session} yet. We’ll email you when they decide.`
            : state === 'waitlist' ? `Your child is ${ordinal(position ?? 1)} on the waitlist for ${session}. We’ll email you if a spot opens.` : null,
      page: 'Your sign-up page shows each child’s sessions.',
      /** The club's move to a dearer session (/legal 2026-12-25): the family didn't ask for it. */
      dearer: (club: string, owes: boolean) => `If you don’t want this change, contact ${club}${owes ? ' before you pay' : ''}. You can also take your child off, or ask to withdraw, on your sign-up page.`,
      /** The same, for a family that has paid (owner 2026-12-30: a full refund is promised). The club's Refund holds to it (mig 683). */
      fullBack: (club: string, session: string) => `If you don’t want this change, ask to withdraw on your sign-up page before you pay more for this child’s place and before ${session} starts. ${club} will give back everything you paid for it, any card fee included.`,
      /** The club says the family asked for it, and they owe more. */
      asked: (club: string) => `If you didn’t ask for this change, contact ${club}.`,
      /** A move the family asked for, after one it didn't: the full refund promised then is over (owner 2026-12-30). */
      promiseEnded: (club: string) => `Because you asked for this change, the full refund ${club} promised after the earlier move no longer applies. If you didn’t ask for it, contact ${club}.`,
    },
    moved: {
      subject: (session: string, camp: string) => `Moved: ${session} of ${camp}`, // (not drawn: the event's moved notice)
      body: (club: string, session: string, camp: string, when: string) => endSentence(`${club} has moved ${session} of ${camp}. It now runs ${when}`), // (not drawn)
      after: 'Your child keeps their place.', // (not drawn)
    },
    cancelled: {
      subject: (session: string, camp: string) => `Cancelled: ${session} of ${camp}`, // (not drawn: the event's cancel notice)
      body: (club: string, session: string, camp: string, when: string) => `${club} has cancelled ${session} of ${camp} (${when}). There’s nothing you need to do.`, // (not drawn)
    },
    backOn: {
      subject: (session: string, camp: string) => `Back on: ${session} of ${camp}`, // (not drawn)
      body: (club: string, session: string, camp: string, when: string) => `${club} has put ${session} of ${camp} back on (${when}). Your child keeps their place.`, // (not drawn)
    },
    campCancelled: {
      subject: (camp: string) => `Cancelled: ${camp}`, // (not drawn: the event's cancel notice)
      body: (club: string, camp: string, when: string) => `${club} has cancelled ${camp} (${when}). There’s nothing you need to do.`, // (not drawn)
    },
    campBackOn: {
      subject: (camp: string) => `Back on: ${camp}`, // (not drawn)
      body: (club: string, camp: string, when: string) => `${club} has put ${camp} back on (${when}). Your sign-up is as it was.`, // (not drawn)
    },
    sendAgain: {
      subject: (camp: string) => `Your sign-up link for ${camp}`, // (not drawn)
      body: 'Here’s the link to your sign-up.', // (not drawn)
    },
  },
  /** The club's Sign-ups (drawing tab 5; C8, C9). */
  list: {
    title: 'Sign-ups',
    allCamps: 'All camps', // (not drawn)
    allSessions: 'All sessions',
    loading: 'Loading sign-ups…' as const, // (not drawn)
    campLabel: 'Camp', // (not drawn) the camp picker's name for assistive tech
    campToReview: (n: number) => (n === 1 ? '1 sign-up to review' : `${n} sign-ups to review`),
    campElsewhere: 'Sign-ups to review in another camp',
    viewLabel: 'View', // the shipped View pill (Registrations)
    barAria: 'Actions for the selected sign-ups',
    views: { review: 'To review', accepted: 'Accepted', waitlist: 'Waitlist', ended: 'Ended' } satisfies Record<CampSignupView, string>,
    search: 'Search children or guardians',
    add: 'Add a sign-up',
    cols: { child: 'Child', session: 'Session', guardian: 'Guardian', fee: 'Fee', place: 'Place', state: 'State', ended: 'Ended' },
    childLine: (age: string, on: string) => `${age} · signed up ${day(on)}`, // dot-join-ok: drawn ("10 this year · signed up May 20")
    byHand: (age: string) => `${age} · added by hand`, // dot-join-ok: drawn ("7 this year · added by hand")
    waitingSince: (age: string, on: string) => `${age} · on the waitlist since ${day(on)}`, // dot-join-ok: drawn
    earlyBird: 'early bird',
    free: 'Free', // (not drawn)
    approve: 'Approve',
    menu: { decline: 'Decline', move: 'Move to another session', waitlist: 'Put on the waitlist', sendAgain: 'Send the link again', moreTime: 'Give more time', takeBack: 'Take the offer back', takeOff: 'Take off', declineAll: 'Decline the whole sign-up' },
    offerSpot: 'Offer the spot',
    offeredUntil: (d: string) => `Offered until ${d}`,
    nextInLine: (child: string, d: string, next: string) => `If ${possessive(child)} family doesn’t take it by ${d}, it goes to ${next}.`,
    freeHead: (session: string) => `A spot is free in ${session}`,
    freeBody: 'Offer it to the first child on the waitlist.', // the drawn line, without the withdrawal's name
    endedWords: { declined: 'Declined', takenOff: 'Taken off', withdrawn: 'Withdrawn by the family', lapsed: 'Offer not kept', lapsedByClub: 'Offer taken back' } as const, // (not drawn)
    empty: {
      review: 'Nobody is waiting for review.', accepted: 'Nobody is accepted yet.', waitlist: 'Nobody is on a waitlist.', ended: 'Nothing has ended.',
      noCamps: 'Add a camp or clinic to take sign-ups.', search: 'No sign-ups match that search.',
    }, // (not drawn)
    selected: (n: number) => `${count(n)} selected`, // (not drawn) the bulk bar
    approveMany: (n: number) => `Approve ${count(n)}`, // (not drawn)
    saved: 'Saved.', // (not drawn)
    savedNotTold: 'Saved, but the family’s email didn’t send. Let them know yourself.', // (not drawn)
    sent: 'The link is on its way.', // (not drawn)
    notSent: 'The link didn’t send. Check the email address and try again.', // (not drawn)
  },
  /** The club's confirms (drawing tab 5: "Approve with its confirm", "Approve 3 sign-ups?"). */
  confirm: {
    approveOne: { title: (child: string, session: string) => `Approve ${child} for ${session}?`, body: 'The family is emailed that their child is accepted.', bodyPriced: 'The family is emailed that their child is accepted, and what to pay.', go: 'Approve' }, // (not drawn)
    approveMany: { title: (n: number) => `Approve ${count(n)} sign-ups?`, body: 'Each family is emailed that their child is accepted.', go: (n: number) => `Approve ${count(n)}` },
    decline: { title: (child: string, session: string) => `Decline ${child} for ${session}?`, body: 'The family is emailed that their child wasn’t accepted, and a freed spot goes to the next child.', bodyStarted: 'The family is emailed that their child wasn’t accepted.', go: 'Decline' }, // (not drawn)
    /** The whole sign-up: who comes off, and who stays and why, named before the press (owner 2026-12-30). (not drawn) */
    declineAll: {
      title: (guardian: string) => `Decline ${possessive(guardian)} sign-up?`,
      body: (fee: boolean) => `Each child below comes off, and a freed spot may be offered to the next family in line.${fee ? ' Their fees are no longer owed.' : ''}`,
      off: 'Comes off', stays: 'Stays',
      why: { money: 'Money was received. Use Refund.', started: 'The session has started.', off: 'The session is cancelled or over.' } satisfies Record<CampStayWhy, string>,
      tellHint: 'One email for the whole sign-up. It names no child.',
      go: (n: number) => `Decline ${count(n)}`,
    },
    waitlist: { title: (child: string) => `Put ${child} on the waitlist?`, body: (child: string, session: string) => `${child} goes to the back of ${possessive(session)} line, and a freed spot goes to the next child.`, go: 'Put on the waitlist' }, // (not drawn)
    moreTime: { title: (child: string, d: string) => `Give ${possessive(child)} family until ${d}?`, body: 'The offer stays open to the end of that day.', go: 'Give more time' }, // (not drawn)
    takeBack: { title: (child: string) => `Take the offer back from ${child}?`, body: (child: string, session: string) => `The spot is offered to the next child on the waitlist, and ${child} comes off ${possessive(session)} waitlist.`, go: 'Take the offer back' }, // (not drawn)
    takeOff: { title: (child: string, session: string) => `Take ${child} off ${session}?`, body: (child: string) => `The fee is no longer owed, and ${possessive(child)} family is emailed.`, go: 'Take off' }, // (not drawn)
    cancel: 'Cancel',
    /** Put on the waitlist and Move: ticked to start (owner 2026-12-25). */
    tellFamily: 'Email the family', // (not drawn)
  },
  /** Move to another session (the row's ⋯; not drawn: the shipped Move window's pattern). */
  move: {
    title: (child: string) => `Move ${child} to another session`, // (not drawn)
    from: (session: string) => `Now in ${session}.`, // (not drawn)
    to: 'Move to', // (not drawn)
    full: 'Full · waitlist', // (not drawn) dot-join-ok: the form's chip shape
    fullOnly: 'Full', // (not drawn)
    paidFull: (child: string) => `Money was received for ${child}, so choose a session with a spot.`, // (not drawn)
    // What the picked session does to the family's money (owner yes 2026-12-30; `campMoveLine` picks one). (not drawn)
    same: 'Same price. Nothing more is owed.',
    sameOwes: (child: string, owed: number) => `Same price. ${possessive(child)} family will owe ${money(owed)}.`,
    differs: (child: string, by: number, owed: number) => `${money(Math.abs(by))} ${by > 0 ? 'more' : 'less'}. ${owed ? `${possessive(child)} family will owe ${money(owed)}.` : 'What you received covers it.'}`,
    back: (child: string, cents: number, clearing: boolean) => `${money(cents)} less than ${possessive(child)} family paid. You’ll owe them ${money(cents)} back${clearing ? ' once their bank payment clears' : ''}.`,
    free: 'This session is free. Nothing is owed for it.',
    ifAccepted: (child: string, cents: number) => `${money(cents)} is owed only if ${child} is accepted.`,
    toLine: (child: string, cents: number) => `${child} goes to the back of its waitlist.${cents ? ` ${money(cents)} is owed only if ${child} gets a spot.` : ''}`,
    // The family will owe more (owner 2026-12-30): the email isn't a choice, and a family that has paid may leave with everything back.
    mustTell: 'The family is emailed, because they’ll owe more.', // (not drawn)
    mustTellEnds: 'The family is emailed, because this ends the full refund they were promised.', // (not drawn)
    asked: 'The family asked for this move', // (not drawn)
    askedHint: 'If they didn’t, they can withdraw before they pay more and get back everything they paid, any card fee included.', // (not drawn)
    go: 'Move', // (not drawn)
    busy: 'Moving…', // (not drawn)
    none: 'There’s no other session to move to.', // (not drawn)
  },
  /** The club's "+ Add a sign-up" (C5: "the club adds the child by hand"; not drawn). */
  add: {
    title: 'Add a sign-up',
    guardian: 'Parent or guardian',
    name: 'Name', email: 'Email', phone: 'Phone',
    phoneHint: 'Optional when you add a sign-up.',
    child: 'Child',
    hint: 'Added by hand: the birth years aren’t checked, and nothing is emailed until you send the link. The family hasn’t ticked the guardian line or your documents, so add a child only with their say-so.', // /legal S3 (2) SHOULD
    go: 'Add sign-up',
    sendLink: 'Email the family their sign-up link',
    camp: 'Camp', // (not drawn) when Sign-ups shows every camp
    pickCamp: 'Choose a camp', // (not drawn)
    removeChild: (n: number) => `Remove child ${n}`, // (not drawn)
    addChild: 'Add a child', // the form's
    sessions: 'Sessions',
    yearHint: 'Like 2017. It shows to staff as an age.', // (not drawn)
    busy: 'Adding…', // (not drawn)
    done: (n: number) => `${n === 1 ? 'Sign-up' : `${n} children`} added.`, // (not drawn)
    doneSent: 'Added. The family has their link.', // (not drawn)
    doneNotSent: 'Added, but the link didn’t send. Try Send the link again.', // (not drawn)
    missing: 'Fill in the starred boxes.', // (not drawn)
  },
  /** One sign-up, opened from a child's name on Sign-ups (not drawn: house league's record window, read only). */
  record: {
    aFile: 'A file', // (not drawn)
    more: 'More', // the foot's menu of rarer presses (owner 2026-12-21)
    open: (child: string) => `Open ${possessive(child)} sign-up`, // (not drawn)
    title: (name: string) => `${possessive(name)} sign-up`, // (not drawn) the guardian's name
    guardian: 'Parent or guardian', // (not drawn)
    email: 'Email', phone: 'Phone', reference: 'Reference', // (not drawn)
    noPhone: 'None given', // (not drawn)
    phoneCleared: 'No longer kept', // (not drawn) mig 677: the clean-up kept the sign-up, not its phone
    guardianLine: 'Guardian line', // (not drawn)
    guardianTicked: (d: string) => `Ticked ${d}`, // (not drawn)
    byHand: 'Added by hand: not ticked by the family', // (not drawn) /legal S3 (2) SHOULD
    once: 'For the whole sign-up', // (not drawn)
    noAnswers: 'No answers.', // (not drawn)
    /** Beside an answer the family changed, emptied, or first gave after signing up (owner 2026-12-30). (not drawn) */
    mark: { changed: (d: string) => `Changed ${d}`, cleared: (d: string) => `Cleared by the family ${d}`, answered: (d: string) => `Answered ${d}` } satisfies Record<CampAnswerMark['kind'], (d: string) => string>,
    notAnswered: 'Not answered', // (not drawn)
    theClub: 'the club', // (not drawn) who recorded a photo answer, once that person has left
    answersCleared: 'Their answers are removed.', // (not drawn) withdrawn, declined, or a kept sign-up after the clean-up (mig 677)
    healthHidden: 'Health answers aren’t shown: only staff who run sign-ups can read them.', // (not drawn)
    loadFailed: 'This sign-up didn’t load. Try again.', // (not drawn)
    loading: 'Loading the sign-up…' as const, // (not drawn)
    close: 'Close', // (not drawn)
  },
  /** The camp's own page (drawing tab 2). */
  page: {
    /** The Sessions card's one door: the whole camp's list, every session (owner 2026-12-24: one door, not one a session). */
    signups: 'Sign-ups',
    sessionTaken: (taken: number, spots: number, waiting: number) =>
      `${count(taken)} of ${count(spots)}${waiting ? ` · ${count(waiting)} on the waitlist` : ''}`, // dot-join-ok: drawn ("24 of 24 · 3 on the waitlist")
    spotsTaken: 'Spots taken',
    spotsTakenValue: (taken: number, spots: number) => `${count(taken)} of ${count(spots)}`,
    full: (session: string) => `${session} full`,
    toReview: 'To review',
    waitlist: 'Waitlist',
    reviewHead: (n: number) => `${count(n)} ${n === 1 ? 'sign-up' : 'sign-ups'} to review`,
    reviewBody: 'Approve or decline them on Sign-ups.',
    review: 'Review',
    // How the camp takes sign-ups: rows of the camp's facts card, a label and its answer each (owner 2026-12-24; they were one
    // dotted line under the Sessions card, three different rules in one slot).
    factSignups: 'Sign-ups',
    factHow: (auto: boolean) => (auto ? 'Accepted while there are spots' : 'You approve each child'),
    factOffers: 'Offers last',
    factOffersValue: (days: number) => `${count(days)} ${days === 1 ? 'day' : 'days'}`,
    factBy: 'Sign up by',
    factByValue: (closesOn: string) => day(closesOn),
    signupsOff: 'Not taking sign-ups', // (not drawn)
    cancelSession: 'Cancel this session', // C3
    putBack: 'Put it back', // (not drawn)
    cancelTitle: (session: string) => `Cancel ${session}?`, // (not drawn)
    /** The whole camp's cancel, when money was received (its own question is the event's). */
    cancelMoney: (held: number) => `${money(held)} was received. Card and bank payments are refunded now, card fees included, and you send back what you were paid directly. Stripe’s fee and FieldLogicHQ’s fee on them aren’t returned to you, so you carry the card fees families paid.`, // (not drawn; the fee sentence matches a paid event's cancel, /accounting S4)
    cancelBody: (n: number, held = 0) => (n ? `${count(n)} ${n === 1 ? 'family is' : 'families are'} emailed that it’s cancelled. Nobody is named.${held > 0 ? ` ${money(held)} was received for it. Card and bank payments are refunded now, and you send back what you were paid directly.` : ''}` : 'Nobody is signed up for it yet.'), // (not drawn)
    putBackTitle: (session: string) => `Put ${session} back on?`, // (not drawn)
    putBackBody: (n: number) => (n ? `${count(n)} ${n === 1 ? 'family is' : 'families are'} emailed that it’s back on.` : 'Nobody is signed up for it.'), // (not drawn)
    cancelledPill: 'Cancelled', // (not drawn)
  },
  /** Refusals. */
  check: {
    noChildren: 'Add at least one child.', // (not drawn)
    tooManyClub: `Add at most ${CAMP_CHILDREN_MAX_CLUB} children at once.`, // (not drawn)
    firstName: 'Enter a first name.',
    lastName: 'Enter a last name.', // (not drawn)
    nameLong: 'Keep this to 60 characters.',
    birthYear: 'Enter the year of birth, like 2017.', // (not drawn)
    thisChild: 'this child',
    bornOutside: (born: string, child: string) => `This camp is for children ${born}, so ${child} can’t be signed up here.`,
    sessions: (child: string) => `Tick at least one session for ${child}.`, // (not drawn)
    contactName: 'Enter your name.',
    contactNameLong: 'Keep this to 100 characters.',
    email: 'Enter an email address we can send your sign-up link to.',
    phone: 'Enter a phone number the camp’s staff can reach you on.', // (not drawn)
    guardian: 'Tick this to sign up.', // (not drawn)
    noSpot: 'There’s no free spot in this session yet.', // (not drawn)
    notFirst: 'Offer the spot to the first child in line.', // (not drawn)
    wrongState: 'This sign-up changed. Here it is as it is now.', // (not drawn)
    alreadyIn: (child: string, session: string) => `${child} is already in ${session}.`, // (not drawn)
    sessionClosed: (session: string) => `${session} can’t take a sign-up anymore.`, // (not drawn) cancelled, started, or sign-ups closed
  },
} as const;


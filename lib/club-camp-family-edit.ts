import 'server-only';
/**
 * A CAMP FAMILY'S OWN ANSWERS, CHANGED ON YOUR SIGN-UP (Board Ready Stage 7, camps answers Session 2; owner rulings 2026-12-30, answers 1
 * and 2; mig 684). Reached only by the family's page and its routes, by their signed link (`openCampSignup`): it writes the photo answer, so
 * it stays out of every module a coach screen reaches (tests/unit/club-photos-guard.test.ts).
 *
 *   · THE HOLD: every door asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts names this file).
 *   · THE CLUB'S QUESTIONS AND THE GUARDIAN'S PHONE change until the camp's last day ends (`eventDayPassed`, the club's Approve and Decline
 *     test), never on a cancelled camp, and only for a child still in a session whose answers are still held. After that they show and don't
 *     change. Not a name, a year of birth, the guardian line or a document tick.
 *   · A HEALTH ANSWER'S WORDS NEVER GO TO THE PAGE: it says one is held (`familyAnswerShown`), and the family types a new one or clears it.
 *   · FILES have their own door here: the sign-up form's shuts when sign-ups close, before the camp ends.
 *   · THE PHOTO ANSWER is its own row, open for as long as the link works: photos outlive the camp (/legal E9, points 4 and 5).
 *   · The club is told on the record ("Changed {date}"), never by email (question 5).
 */
import { supabaseAdmin } from './supabase-admin';
import { campsOpen } from './camps-open';
import { eventDayPassed } from './club-event-refund';
import { eventFormId } from './club-form-server';
import { ANSWER_COLS, checkFamilyChange, dropReplacedFiles, familyAnswerShown, formGoneError, type AnswerRow, type FamilyAnswer } from './club-form-family';
import type { SignupQuestion } from './club-form-signup';
import { YOUR_SIGNUP_FORM_WORDS as Y } from './club-form-family-words';
import { CAMP_SIGNUP_WORDS as W, campChildLive, campShutWords, phoneOk, type CampAnswersShut, type CampAnswersState, type MyCampSignup } from './club-camp-signup';
import { openCampSignup, readCampSignupForm } from './club-camp-signup-server';
import { readClubEventPage } from './club-event-public-server';
import { isCampKind } from './club-event-camp';
import { appendFamilyPhotoAnswers, photoPickIn, yourCampPhotos, type PhotoAnswer, type YourSignupPhotos } from './club-photo-answers';
import { PHOTO_YOUR_SIGNUP as P } from './club-photo-words';
import { orgTimeZone, tournamentToday } from './timezone';
import type { ClubEvent } from './club-events';
import type { Organization } from './types';

/** One family at their own sign-up: the link has already opened it. */
export type CampFamilyAt = { org: Pick<Organization, 'id' | 'name' | 'timeZone'>; event: ClubEvent; mine: MyCampSignup };

/** The sign-up a link opens, at this public address; null for anything it doesn't. */
export async function openCampFamily(orgSlug: string, eventSlug: string, token: string): Promise<(CampFamilyAt & { org: Organization }) | null> {
  if (!campsOpen()) return null;
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found || !isCampKind(found.event.kind)) return null;
  const mine = await openCampSignup(token, { orgId: found.org.id, event: found.event });
  return mine.ok ? { ...found, mine: mine.signup } : null;
}

/** Why a camp's answers don't change now, or null while they do. The database asks the same inside its lock (mig 684: change both). */
export const campAnswersShut = (event: Pick<ClubEvent, 'cancelledAt' | 'endsOn'>, today = tournamentToday()): CampAnswersShut | null =>
  event.cancelledAt ? 'cancelled' : eventDayPassed(event.endsOn, today) ? 'ended' : null;

type SignupRow = { guardian_phone: string | null; submission_id: string | null };

/** The sign-up's own row, and the children whose answers are still held (the clean-up, or coming off everything, removes them for good). */
async function readHeld(at: CampFamilyAt): Promise<{ row: SignupRow; held: MyCampSignup['children'] }> {
  const [signup, children] = await Promise.all([
    supabaseAdmin.from('club_camp_signups').select('guardian_phone, submission_id').eq('id', at.mine.id).eq('org_id', at.org.id).single(),
    supabaseAdmin.from('club_camp_children').select('id').eq('signup_id', at.mine.id).is('answers_cleared_at', null),
  ]);
  if (signup.error) throw signup.error;
  if (children.error) throw children.error;
  const ids = new Set((children.data as { id: string }[]).map(c => c.id));
  return { row: signup.data as SignupRow, held: at.mine.children.filter(c => ids.has(c.id)) };
}

/** A held answer as the page gets it. A choice the club has since removed isn't offered, so it isn't sent: the answer stands until the
 *  family picks another. */
function shownFor(a: AnswerRow, byId: ReadonlyMap<string, SignupQuestion>, health: ReadonlyMap<string, boolean>): FamilyAnswer[] {
  return familyAnswerShown(a, health).map(x => {
    if (!x.choiceIds) return x;
    const offered = new Set(byId.get(x.questionId)!.choices.map(c => c.id));
    return { ...x, choiceIds: x.choiceIds.filter(id => offered.has(id)) };
  });
}

/** What the page shows of the answers and the phone, and whether each can change now. Null once every child's answers are removed. `asks`:
 *  the camp's form, when it is already read. */
export async function readCampAnswers(at: CampFamilyAt, asks?: Pick<CampAnswersState, 'questions'>): Promise<CampAnswersState | null> {
  if (!campsOpen()) return null;
  const [{ row, held }, form] = await Promise.all([readHeld(at), asks ?? readCampSignupForm(at.event.id)]);
  if (held.length === 0) return null;
  const byId = new Map(form.questions.map(q => [q.id, q]));
  const health = new Map(form.questions.map(q => [q.id, q.health]));
  const { data, error } = row.submission_id && byId.size
    ? await supabaseAdmin.from('club_form_answers').select(ANSWER_COLS).eq('submission_id', row.submission_id).is('removed_at', null).limit(1000)
    : { data: [], error: null };
  if (error) throw error;
  const answers = data as unknown as AnswerRow[];
  const shut = campAnswersShut(at.event);
  const open = !shut && held.some(campChildLive);
  return {
    shut, open, lastDay: at.event.endsOn, questions: form.questions,
    children: held.map(c => ({ child: c.id, firstName: c.firstName, open: !shut && campChildLive(c), answers: answers.filter(a => a.subject_id === c.id).flatMap(a => shownFor(a, byId, health)) })),
    once: answers.filter(a => a.subject_id === null).flatMap(a => shownFor(a, byId, health)),
    phone: row.guardian_phone,
  };
}

export type CampEditResult =
  | { ok: true; state: CampAnswersState | null }
  | { ok: false; status: number; error?: string; errors?: Record<string, string> };

/** A change the database refused, in words. Anything it doesn't name is thrown. */
function editRefusal(error: { code?: string; details?: string }, club: string): CampEditResult {
  if (error.code === 'ES003') return { ok: false, status: 410, error: W.mine.noLonger };
  if (error.code === 'ES092') return { ok: false, status: 409, error: campShutWords(error.details as CampAnswersShut, club) };
  if (formGoneError(error)) return { ok: false, status: 409, error: Y.questionGone };
  throw error;
}

/**
 * One saved change: { phone }, or { child: id | null, answers, clear } (one child's, or the sign-up's own), by house league's
 * rules (`checkFamilyChange`). All of it, or none.
 */
export async function saveCampAnswers(at: CampFamilyAt, body: { phone?: unknown; child?: unknown; answers?: unknown; clear?: unknown }): Promise<CampEditResult> {
  if (!campsOpen()) return { ok: false, status: 404, error: 'Not found' };
  const before = await readCampAnswers(at);
  if (!before?.open) return { ok: false, status: 409, error: campShutWords(before?.shut ?? null, at.org.name) };
  const write = async (child: string | null, answers: unknown[] | null, phone: string | null): Promise<CampEditResult> => {
    const { data, error } = await supabaseAdmin.rpc('club_camp_family_answers', {
      p_org: at.org.id, p_signup: at.mine.id, p_version: at.mine.version, p_child: child, p_answers: answers, p_phone: phone,
    });
    if (error) return editRefusal(error, at.org.name);
    await dropReplacedFiles(data);
    return { ok: true, state: await readCampAnswers(at, before) };
  };
  if ('phone' in body) {
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    // Always one to call (C6): it is changed, never emptied.
    return phoneOk(phone) && phone.length <= 30 ? write(null, null, phone) : { ok: false, status: 400, errors: { phone: W.check.phone } };
  }

  const child = body.child == null ? null : before.children.find(c => c.child === body.child);
  if (child === undefined || (child && !child.open)) return { ok: false, status: 409, error: W.mine.answersGone(at.org.name) };
  const formId = await eventFormId(at.event.id);
  const change = formId ? await checkFamilyChange({
    formId, questions: before.questions.filter(q => q.asked === (child ? 'per_subject' : 'once')), who: child?.firstName ?? null, held: child ? child.answers : before.once,
  }, body) : null;
  if (!change) return { ok: false, status: 409, error: Y.questionGone };
  const { answers, toClear, errors } = change;
  if (Object.keys(errors).length) return { ok: false, status: 400, errors };
  if (answers.length + toClear.length === 0) return { ok: true, state: before };
  return write(child?.child ?? null, [...answers, ...toClear.map(questionId => ({ questionId, clear: true }))], null);
}

/** The form a family's file is attached to from Your sign-up: only while an answer can change. Null: nothing takes a file here now. */
export async function campEditFormId(at: CampFamilyAt): Promise<string | null> {
  if (!campsOpen() || campAnswersShut(at.event) || !(await readHeld(at)).held.some(campChildLive)) return null;
  return eventFormId(at.event.id);
}

// ─── The photo answer ──────────────────────────────────────────────────────────────────────────────────────────────

/** The Photos block: each child whose answers are still held. Null when the club doesn't ask, or it couldn't be read. */
export async function readCampFamilyPhotos(at: CampFamilyAt): Promise<YourSignupPhotos | null> {
  if (!campsOpen()) return null;
  return yourCampPhotos(at.org.id, { id: at.event.id, name: at.event.name }, (await readHeld(at)).held, orgTimeZone(at.org));
}

/** A family answers, or changes, one child's photo answer: a new row, for as long as the link works. Nothing is emailed. */
export async function saveCampFamilyPhoto(at: CampFamilyAt, body: { child?: unknown; answer?: unknown }):
  Promise<{ ok: true; answer: PhotoAnswer; on: string } | { ok: false; status: number; error: string }> {
  if (!campsOpen()) return { ok: false, status: 404, error: 'Not found' };
  const answer = photoPickIn(body.answer);
  if (!answer) return { ok: false, status: 400, error: P.pickOne };
  const child = (await readHeld(at)).held.find(c => c.id === body.child);
  if (!child) return { ok: false, status: 409, error: W.mine.answersGone(at.org.name) };
  const saved = await appendFamilyPhotoAnswers(at.org.id, at.org.name, [{
    subject: { campChildId: child.id }, answer, door: { kind: 'camp', child: child.firstName, camp: at.event.name },
  }]);
  if (saved !== 'saved') return { ok: false, status: saved === 'closed' ? 409 : 500, error: P.failed };
  return { ok: true, answer, on: tournamentToday(undefined, orgTimeZone(at.org)) };
}

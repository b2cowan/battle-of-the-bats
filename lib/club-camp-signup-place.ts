import 'server-only';
/**
 * A FAMILY SIGNS UP FOR A CAMP — the form's press (Board Ready Stage 7 Session 3; drawing tab 4; asks C5 to C7). Its own module,
 * reached only by the public sign-up route, because it writes the photo answer (C7): the photo answers module stays out of
 * every module a coach screen reaches (tests/unit/club-photos-guard.test.ts), and the camp's other door
 * (lib/club-camp-signup-server.ts) is reached from the events module the coaches portal reads.
 * Asks the camps hold first (tests/unit/camps-switch-guard.test.ts names this file).
 *
 * The camp's form takes File questions and documents to read (Session 3, second half): a file answer must be one this form is still
 * holding (`checkFileUses`, the season's rule), and each live document must be ticked, a PDF only with the hand-over receipt its open
 * route left (`handoversFrom`, the cookie reader the sign-up route passes); the ticks go to the database with the answers, one per
 * document for each child (mig 666 attaches the files and inserts the ticks inside the camp's row lock).
 */
import { supabaseAdmin } from './supabase-admin';
import type { SignupFormView } from './club-form-signup';
import { eventFormId } from './club-form-server';
import { checkFileUses, handoversFrom } from './club-form-family';
import { FAMILY_FORM_WORDS as FW_FORM } from './club-form-family-words';
import { answerKey, checkPeopleAnswers, rawSignupAnswers } from './club-event-signup';
import { newSignupReference } from './club-event-signup-link';
import { campSignupToken } from './club-camp-link';
import { CAMP_CHILDREN_MAX, CAMP_SIGNUP_WORDS as W, GUARDIAN_LINE, GUARDIAN_LINE_VERSION, bornWords, checkCampSignup } from './club-camp-signup';
import { appendFamilyPhotoAnswers, photoPickIn } from './club-photo-answers';
import { campsOpen } from './camps-open';
import { readCampSignupForm, sendCampConfirmation } from './club-camp-signup-server';
import { readCampTerms } from './club-camp-terms-server';
import type { EntitlementOrg } from './module-entitlements';
import type { ClubEvent } from './club-events';

type Org = EntitlementOrg & { id: string; name: string; slug: string };

export type CampPlaceBody = { children?: unknown; contact?: unknown; guardian?: unknown; answers?: unknown; photos?: unknown; documents?: unknown; stamp?: unknown; refundWords?: unknown };

/** Reads one cookie by name (Next's own parser: `(await cookies()).get(name)?.value`): the hand-over receipts a PDF's open left. */
export type CookieReader = (name: string) => string | undefined;

/** The documents ticked: `[{ id, versionId }]`, as the season's press reads them (Stage 4 Part 2). */
function ticksSent(v: unknown): Map<string, string> {
  const out = new Map<string, string>();
  if (!Array.isArray(v)) return out;
  for (const t of v.slice(0, 50)) {
    const r = (t ?? {}) as Record<string, unknown>;
    if (typeof r.id === 'string' && typeof r.versionId === 'string') out.set(r.id, r.versionId);
  }
  return out;
}

export type CampPlacedSession = { name: string; state: 'review' | 'accepted' | 'waitlist'; position: number | null };
export type CampPlaceResult =
  | { ok: true; ref: string; email: string; token: string | null; emailSent: boolean; children: { firstName: string; sessions: CampPlacedSession[] }[] }
  | { ok: false; status: number; error: string; errors?: Record<string, string | Record<string, string>>; form?: Pick<SignupFormView, 'questions' | 'documents' | 'stamp'>; policy?: { text: string; fixed: string } };

/**
 * A family's camp sign-up (the form's press). Proves the children, the contact, the guardian tick and the club's questions;
 * then mig 666 places each child in each ticked session inside the camp's row lock (accepted, to review, or the back of the
 * line: the database's answer, never this file's guess). The photo answers are written after, fail-closed; the confirmation is
 * awaited in its own try.
 */
export async function placeCampSignup(org: Org, event: ClubEvent, body: CampPlaceBody, limit: (email: string) => Response | null, cookie: CookieReader):
  Promise<CampPlaceResult | { ok: 'limited'; response: Response }> {
  if (!campsOpen() || !event.camp) return { ok: false, status: 409, error: W.form.nowClosed };
  const camp = event.camp;
  const proved = checkCampSignup({ children: body.children, contact: body.contact, guardian: body.guardian },
    { settings: camp.settings, sessionIds: camp.sessions.map(s => s.id) });
  const form = await readCampSignupForm(event.id);
  if (typeof body.stamp === 'string' && body.stamp !== form.stamp) return { ok: false, status: 409, error: 'form_changed', form: formOf(form) };
  const placed = proved.ok ? proved.children.map((c, i) => ({ firstName: c.firstName, position: i + 1 })) : [];
  const checked = checkPeopleAnswers(form.questions, placed, rawSignupAnswers(body.answers, CAMP_CHILDREN_MAX));
  // The database names the child by its place (mig 666 reads `child`).
  const answers = { answers: checked.answers.map(({ person, ...a }) => ({ ...a, child: person })), errors: checked.errors };
  // A file must be one this form is still holding, for that question, used once; at most five a child (the season's rule, ruling 9).
  const formId = form.questions.some(q => q.type === 'file') ? await eventFormId(event.id) : null;
  if (formId && Object.keys(answers.errors).length === 0) {
    const nameAt = new Map(placed.map(c => [c.position, c.firstName]));
    Object.assign(answers.errors, await checkFileUses(formId, answers.answers.map(answer => ({
      answer, key: answerKey(answer.child, answer.questionId), who: answer.child == null ? null : nameAt.get(answer.child) ?? null,
      set: answer.child == null ? 'once' : `p${answer.child}`,
    })), new Map(form.questions.map(q => [q.id, q]))));
  }
  // Every live document ticked; a PDF only once OUR SERVER handed it over (the receipt the camp's open route gave this browser).
  const ticked = ticksSent(body.documents);
  const handedOver = handoversFrom(cookie, form.documents);
  const docErrors: Record<string, string> = {};
  for (const d of form.documents) {
    if (ticked.get(d.id) !== d.versionId) docErrors[`documents.${d.id}`] = FW_FORM.docMissing(d.name, d.tickKind, d.source === 'pdf');
    else if (d.source === 'pdf' && !handedOver.has(d.id)) docErrors[`documents.${d.id}`] = FW_FORM.docNotOpened(d.name);
  }
  if (!proved.ok || Object.keys(answers.errors).length || Object.keys(docErrors).length) {
    return { ok: false, status: 400, error: 'invalid', errors: { ...(proved.ok ? {} : proved.errors), ...docErrors, answers: answers.errors } };
  }
  const limited = limit(proved.contact.email);
  if (limited) return { ok: 'limited', response: limited };
  // Session 4: a priced camp's terms are kept with the sign-up as they are at this press (mig 668).
  const terms = await readCampTerms(org, event);
  if (terms === 'shut') return { ok: false, status: 409, error: W.form.nowClosed };
  // The policy kept with a sign-up is the one the family read (paid events' rule): one the club changed meanwhile is shown first.
  if (terms && body.refundWords !== terms.refundPolicy) {
    return { ok: false, status: 409, error: 'policy_changed', policy: { text: String(terms.refundPolicy), fixed: String(terms.refundFixedLine) } };
  }
  const ref = newSignupReference();
  const { data, error } = await supabaseAdmin.rpc('club_camp_signup_on_terms', {
    p_org: org.id, p_event: event.id, p_ref: ref,
    p_contact: proved.contact,
    p_guardian: { words: GUARDIAN_LINE, version: GUARDIAN_LINE_VERSION },
    p_children: proved.children,
    // One tick per document, for each child placed (mig 666 inserts them inside the camp's row lock, CF002 if a document went).
    p_form: { answers: answers.answers, ticks: form.documents.map(d => ({ documentId: d.id, versionId: d.versionId, sentence: d.sentence, handedOverAt: handedOver.get(d.id)?.toISOString() ?? null })) },
    p_club: null, p_terms: terms,
  });
  if (error) return placeRefusal(error, event, proved.children, form);
  const out = data as { signup: string; children: { id: string; position: number; sessions: { session: string; state: CampPlacedSession['state']; position: number | null }[] }[] };
  // C7 (owner 2026-12-19, O4: cleared with the sign-up): the photo question per child, blank = No, never written blank.
  const picks = (body.photos && typeof body.photos === 'object' ? body.photos : {}) as Record<string, unknown>;
  const photoRows = out.children.flatMap(c => {
    const answer = photoPickIn(picks[String(c.position)]);
    const child = proved.children[c.position - 1];
    return answer && child ? [{ subject: { campChildId: c.id }, answer, door: { kind: 'camp' as const, child: child.firstName, camp: event.name } }] : [];
  });
  if (photoRows.length) await appendFamilyPhotoAnswers(org.id, org.name, photoRows);
  const token = campSignupToken(out.signup, 0);
  const nameOf = new Map(camp.sessions.map(s => [s.id, s.name]));
  const children = out.children.map(c => ({
    firstName: proved.children[c.position - 1]?.firstName ?? '',
    sessions: c.sessions.map(s => ({ name: nameOf.get(s.session) ?? '', state: s.state, position: s.position })),
  }));
  let emailSent = false;
  try {
    emailSent = await sendCampConfirmation(org, event, { id: out.signup, ref, contactEmail: proved.contact.email, linkVersion: 0 });
  } catch (e) {
    console.error('[camp-signup] the confirmation did not send:', e instanceof Error ? e.message : String(e));
  }
  return { ok: true, ref, email: proved.contact.email, token, emailSent, children };
}

/** What a page needs to redraw a form that changed under it: the questions, the documents and the new stamp. */
const formOf = (f: SignupFormView): Pick<SignupFormView, 'questions' | 'documents' | 'stamp'> => ({ questions: f.questions, documents: f.documents, stamp: f.stamp });

function placeRefusal(error: { code?: string; details?: string; message?: string }, event: ClubEvent,
  children: readonly { firstName: string }[], form: SignupFormView): CampPlaceResult {
  if (error.code === 'ES001') return { ok: false, status: 409, error: W.form.nowClosed };
  if (error.code === 'ES090') {
    const i = Math.max(0, (Number(error.details) || 1) - 1);
    const born = event.camp ? bornWords(event.camp.settings) ?? '' : '';
    return { ok: false, status: 400, error: 'invalid', errors: { [`child.${i}.birthYear`]: W.check.bornOutside(born, children[i]?.firstName || W.check.thisChild) } };
  }
  if (error.code === 'ES091') {
    const s = event.camp?.sessions.find(x => x.id === error.details);
    return { ok: false, status: 409, error: W.form.sessionClosed(s?.name ?? '') };
  }
  if (error.code === 'CF001' || error.code === 'CF002' || error.code === 'CF003') {
    return { ok: false, status: 409, error: 'form_changed', form: formOf(form) };
  }
  throw error;
}


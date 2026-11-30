import 'server-only';
/**
 * A CLUB EVENT'S FREE SIGN-UP — the server's one door (Board Ready Stage 5 Part 3 Session 3; rulings 5, 6 and 11, all A
 * 2026-11-28; Session 3's calls 2026-11-29). Every read and write of `club_event_signups` / `club_event_signup_people` goes
 * through here (mig 569's functions do the writes; this file proves the request first). The public callers reach the event
 * only through `lib/club-event-public-server.ts` (the page rule and an Everyone event), so a Club staff event, a plan without
 * Events and the hold never get this far.
 *
 *   · ruling 5 — no account: a signed link (`lib/club-event-signup-link.ts`) is the family's only key, and the email carries
 *     only it. Spots are counted live and checked again inside the event's row lock on the press.
 *   · ruling 5 — Your sign-up shows first names only; the family can change answers while it is open, and say Can't come
 *     anymore until the event starts. The link stops 30 days after the event.
 *   · ruling 6 — the clean-up (`club_event_signup_sweep`) runs in the shipped six-hourly job.
 *   · Session 3 call 1 — the bot check is the throttles plus a hidden trap field (the routes), no outside service.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { escapeHtml } from './email';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { familySenderName } from './email-club-identity';
import { sendFamilyServiceBatch } from './family-email';
import { emptySignupFormView, eventFormId, readChoices, signupFormView } from './club-form-server';
import { answerCellText } from './club-form-staff-words';
import { accountNoticeFootnoteHtml } from './family-mail-footer';
import { checkAnswers, type AnswerOut, type SignupFormView, type SignupQuestion } from './club-form-signup';
import { eventSignupPath, eventSignupToken, payLinkSecret, readEventSignupToken } from './club-event-signup-link';
import {
  EVENT_SIGNUP_WORDS as SW, answerDisplay, answerKey, checkSignupPeople, signupBox, SIGNUP_PEOPLE_MAX, eventStillEmails, familyActsUntil, signupClosesAt, signupEmailSmall, signupLinkWorks, signupSendAgainRefusal, type SignupBox, type SignupDraftErrors,
} from './club-event-signup';
import { eventDayLine } from './club-events';
import { EVENTS_WORDS } from './club-events-words';
import type { ClubEvent } from './club-events';
import { tournamentToday } from './timezone';
import { formatTime } from './utils';
import { randomBytes } from 'crypto';
import { canonicalAppOrigin } from './app-origin';

type Org = { id: string; name: string; slug: string };
const CW = EVENTS_WORDS.whosComing.say;

/** People coming on an event (mig 569 `club_event_people_coming`): the one count spots, the box and the club read. */
export async function readPeopleComing(eventId: string): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_event_people_coming', { p_event: eventId });
  if (error) throw error;
  return Number(data ?? 0);
}

async function anySignup(eventId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('club_event_signups').select('id', { count: 'exact', head: true }).eq('event_id', eventId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** The event page's box, counted now (ruling 5: "spots computed live"). An event with no sign-up reads nothing. */
export async function readSignupBox(event: ClubEvent, now = new Date().toISOString()): Promise<SignupBox> {
  if (event.shownTo !== 'everyone' || event.cancelledAt) return { kind: 'none' };
  // Unticked, the box only says whether anyone ever signed up; ticked, it counts the people.
  if (!event.signup.on) return signupBox(event, 0, now, await anySignup(event.id));
  // With no limit, or once closed, the count changes nothing: the club home asks this for every event on Open now.
  if (event.signup.spots == null || now >= signupClosesAt(event)) return signupBox(event, 0, now);
  return signupBox(event, await readPeopleComing(event.id), now);
}

/** The club's questions as the family meets them (no counts, no draft-board mark), or none before the form exists. */
export async function readEventSignupForm(eventId: string): Promise<SignupFormView> {
  const formId = await eventFormId(eventId);
  return formId ? signupFormView(formId) : emptySignupFormView();
}

/** A family's reference: eight characters they can read back, to quote to the club (it opens nothing). */
const newReference = (): string => randomBytes(4).toString('hex').toUpperCase();

export type PlaceBody = { people?: unknown; contact?: unknown; answers?: unknown; stamp?: unknown };

type AnswerRow = { question_id: string; subject_id: string | null; value_text: string | null; value_choice_ids: string[] | null; value_bool: boolean | null; value_date: string | null };

const readAnswerRows = (submissionId: string) => fetchAll<AnswerRow>((a, b) => supabaseAdmin
  .from('club_form_answers').select('question_id, subject_id, value_text, value_choice_ids, value_bool, value_date')
  .eq('submission_id', submissionId).order('id').range(a, b));

const answerValue = (a: AnswerRow) => ({
  ...(a.value_text != null ? { text: a.value_text } : {}), ...(a.value_choice_ids ? { choiceIds: a.value_choice_ids } : {}),
  ...(a.value_bool != null ? { bool: a.value_bool } : {}), ...(a.value_date ? { date: a.value_date } : {}),
});

type RawAnswer = { questionId: string; person?: number | null; text?: string; choiceIds?: string[]; bool?: boolean | null; date?: string };
const rawAnswers = (v: unknown): RawAnswer[] =>
  (Array.isArray(v) ? v.filter((a): a is RawAnswer => !!a && typeof a === 'object' && typeof (a as RawAnswer).questionId === 'string').slice(0, SIGNUP_PEOPLE_MAX * 200) : []);

/** Check the club's questions for each person and once (the shipped checker; the person's first name in its words).
 *  `kept` names the places where a stored health answer stands (Change your answers): the request isn't asked for them. */
function checkEventAnswers(questions: readonly SignupQuestion[], people: readonly { firstName: string; position: number }[], raw: RawAnswer[], kept: ReadonlySet<string> = new Set()):
  { answers: (AnswerOut & { person: number | null })[]; errors: Record<string, string> } {
  const asked = (person: number | null) => questions.filter(q => q.asked === (person == null ? 'once' : 'per_subject') && !kept.has(answerKey(person, q.id)));
  const out: (AnswerOut & { person: number | null })[] = [];
  let errors: Record<string, string> = {};
  for (const p of people) {
    const mine = raw.filter(a => a.person === p.position);
    const c = checkAnswers(asked(p.position), mine, p.firstName, qid => answerKey(p.position, qid));
    out.push(...c.answers.map(a => ({ ...a, person: p.position })));
    errors = { ...errors, ...c.errors };
  }
  const c = checkAnswers(asked(null), raw.filter(a => a.person == null), null, qid => answerKey(null, qid));
  out.push(...c.answers.map(a => ({ ...a, person: null })));
  return { answers: out, errors: { ...errors, ...c.errors } };
}

export type PlaceResult =
  | { ok: true; ref: string; firstNames: string[]; email: string; token: string | null; emailSent: boolean }
  | { ok: false; status: number; error: string; errors?: SignupDraftErrors & { answers?: Record<string, string> }; spotsLeft?: number; form?: Pick<SignupFormView, 'questions' | 'stamp'> };

/**
 * A family's sign-up (the form's press). Proves the people, the contact and the club's questions; then the database places
 * it inside the event's row lock (closed and full are its answers, never this file's guess). The confirmation email is
 * awaited in its own try: a sign-up that saved is never refused because the email didn't go.
 */
export async function placeEventSignup(org: Org, event: ClubEvent, eventSlug: string, body: PlaceBody,
  /** The per-recipient limit, asked once everything is proved: a refused press never spends one of the address's tries. */
  limit: (email: string) => Response | null): Promise<PlaceResult | { ok: 'limited'; response: Response }> {
  const people = checkSignupPeople(body.people, body.contact);
  const form = await readEventSignupForm(event.id);
  if (typeof body.stamp === 'string' && body.stamp !== form.stamp) return { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
  const placed = people.ok ? people.people.map((p, i) => ({ firstName: p.firstName, position: i + 1 })) : [];
  const answers = checkEventAnswers(form.questions, placed, rawAnswers(body.answers));
  if (!people.ok || Object.keys(answers.errors).length) {
    return { ok: false, status: 400, error: 'invalid', errors: { ...(people.ok ? {} : people.errors), answers: answers.errors } };
  }
  const limited = limit(people.contact.email);
  if (limited) return { ok: 'limited', response: limited };
  const ref = newReference();
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_place', {
    p_org: org.id, p_event: event.id, p_ref: ref,
    p_contact: people.contact,
    p_people: people.people.map(p => ({ firstName: p.firstName, lastName: p.lastName, child: p.child })),
    p_answers: answers.answers,
  });
  if (error) {
    if (error.code === 'ES001') return { ok: false, status: 409, error: SW.form.nowClosed };
    if (error.code === 'ES002') {
      const left = Number(error.details) || 0;
      return { ok: false, status: 409, error: left > 0 ? SW.form.onlyLeft(left) : SW.box.full, spotsLeft: left };
    }
    if (error.code === 'CF001') return { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
    throw error;
  }
  const signupId = data as string;
  const token = eventSignupToken(signupId, 0);
  let emailSent = false;
  try {
    emailSent = await sendSignupConfirmation(org, event, { to: people.contact.email, ref, token, eventSlug });
  } catch (e) {
    console.error('[event-signup] the confirmation did not send:', e instanceof Error ? e.message : String(e));
  }
  return { ok: true, ref, firstNames: people.people.map(p => p.firstName), email: people.contact.email, token, emailSent };
}

/** The event's day and start, as the email and the confirmation read it: "Sat, Jun 26, 2027 at 6:00 p.m.". */
function emailWhen(e: ClubEvent): string {
  const day = eventDayLine(e);
  return e.allDay || !e.startTime ? day : `${day} at ${formatTime(e.startTime)}`;
}

/**
 * THE CONFIRMATION (drawing tab 5). No secret, no link, no email: a link-less confirmation would promise what it can't give.
 * Send the link again sends this too, so its small print offers only what the page still does (`signupEmailSmall`).
 */
async function sendSignupConfirmation(org: Org, event: ClubEvent, m: { to: string; ref: string; token: string | null; eventSlug: string }): Promise<boolean> {
  if (!m.token) return false;
  const face = await systemMailFace(await readClubEmailOrg(org.id));
  const where = [event.location, event.locationAddress].filter(Boolean).join(', ');
  const subject = SW.email.subject(event.name);
  const sent = await sendTransactionalEmail({
    key: 'club_event_signup', orgId: org.id, to: m.to,
    vars: { eventName: event.name },
    defaultSubject: subject,
    defaultHtml: signupMailHtml(org, face, { ...m, token: m.token }, {
      heading: SW.done.title, body: SW.email.body(event.name, emailWhen(event), where), small: signupEmailSmall(event),
    }),
    family: face ? { face, reason: SW.email.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

/**
 * Every email about one sign-up: an account notice like the house league's, in the club's band. It names no one and carries
 * ONLY the Your sign-up link (rulings 5 and 11). Built only: a customised template could add a name.
 */
function signupMailHtml(org: Org, face: Awaited<ReturnType<typeof systemMailFace>>,
  m: { ref: string; token: string; eventSlug: string }, w: { heading: string; body: string; small: string }): string {
  const href = `${canonicalAppOrigin().replace(/\/$/, '')}${eventSignupPath(org.slug, m.eventSlug, m.token)}`;
  return warmEmailDocument([
    warmEmailHeading(escapeHtml(w.heading)),
    warmEmailParagraph(escapeHtml(w.body)),
    warmEmailButton(SW.email.button, href),
    warmEmailSmall(escapeHtml(w.small)),
    warmEmailSmall(escapeHtml(SW.email.reference(m.ref))),
    accountNoticeFootnoteHtml({ clubName: org.name, reason: SW.email.because, replyLine: face?.replyLine ?? null }),
  ].join('\n'), face?.club ?? null);
}

// ─── Your sign-up ──────────────────────────────────────────────────────────────────────────────────────────────────

export type MySignupPerson = { position: number; firstName: string; child: boolean; coming: boolean };
export type MySignup = {
  id: string; version: number; ref: string; state: 'coming' | 'not_coming' | 'taken_off';
  people: MySignupPerson[];
  /** The answers, keyed as the form keys them (`answerKey`). A health answer's words never reach this page, which needs no
   *  sign-in (/legal, as house league): it is only `hidden` ("Answered"), kept unless the family replaces or clears it. */
  answers: Record<string, { hidden?: true; text?: string; choiceIds?: string[]; bool?: boolean; date?: string }>;
  /** The answers naming a choice the club has since removed, keyed the same way (walk §599's call, ruled A 2026-11-30):
   *  the whole answer in the club's own words, and each removed choice on its own ("Pasta (no longer offered)"). For
   *  reading only: the form is never given a removed choice. */
  removedChoices: Record<string, { words: string; gone: string[] }>;
};
/** `form` rides beside the sign-up so the page doesn't read the club's questions twice. */
export type OpenedSignup = { ok: true; signup: MySignup; form: SignupFormView } | { ok: false };

type SignupRow = { id: string; org_id: string; event_id: string; submission_id: string | null; ref: string; link_version: number; state: MySignup['state'] };

/**
 * THE ONE DOOR A FAMILY'S LINK GOES THROUGH: the signature, the sign-up of THIS club's THIS event, the link's version, and the
 * 30 days after the event (ruling 5). Anything else is "This link no longer works." — the family cannot tell a mangled link
 * from an old one, which is the house league's rule too.
 */
export async function openEventSignup(token: string, at: { orgId: string; event: ClubEvent }, today = tournamentToday()): Promise<OpenedSignup> {
  const secret = payLinkSecret();
  const read = secret ? readEventSignupToken(token, secret) : null;
  if (!read) return { ok: false };
  if (!signupLinkWorks(at.event, today)) return { ok: false };
  const { data, error } = await supabaseAdmin.from('club_event_signups')
    .select('id, org_id, event_id, submission_id, ref, link_version, state').eq('id', read.signupId).maybeSingle();
  if (error) throw error;
  const row = data as SignupRow | null;
  if (!row || row.org_id !== at.orgId || row.event_id !== at.event.id || row.link_version !== read.version) return { ok: false };
  const [people, answers, form] = await Promise.all([
    fetchAll<{ id: string; position: number; first_name: string; is_child: boolean; coming: boolean }>((a, b) => supabaseAdmin
      .from('club_event_signup_people').select('id, position, first_name, is_child, coming').eq('signup_id', row.id).order('position').range(a, b)),
    row.submission_id ? readAnswerRows(row.submission_id) : Promise.resolve([] as AnswerRow[]),
    readEventSignupForm(at.event.id),
  ]);
  const questionOf = new Map(form.questions.map(q => [q.id, q]));
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  const byKey: MySignup['answers'] = {};
  const removed: { key: string; questionId: string; stored: string[]; gone: string[] }[] = [];
  for (const a of answers) {
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (a.subject_id && person == null) continue;
    // A question the club no longer asks isn't sent at all.
    const q = questionOf.get(a.question_id);
    if (!q) continue;
    if (q.health) { byKey[answerKey(person, q.id)] = { hidden: true }; continue; }
    const value = answerValue(a);
    // A choice the club no longer offers isn't sent to the form: it couldn't untick it, and every save would be refused.
    if (value.choiceIds) {
      const offered = value.choiceIds.filter(id => q.choices.some(c => c.id === id));
      if (offered.length) byKey[answerKey(person, q.id)] = { ...value, choiceIds: offered };
      const gone = value.choiceIds.filter(id => !offered.includes(id));
      if (gone.length) removed.push({ key: answerKey(person, q.id), questionId: q.id, stored: value.choiceIds, gone });
      continue;
    }
    byKey[answerKey(person, q.id)] = value;
  }
  const removedChoices: MySignup['removedChoices'] = {};
  if (removed.length) {
    const choices = await readAllChoices([...new Set(removed.map(r => r.questionId))]);
    for (const r of removed) {
      const say = (ids: string[]) => choiceWords(questionOf.get(r.questionId)!.type, ids, choices.get(r.questionId));
      const words = say(r.stored);
      if (words) removedChoices[r.key] = { words, gone: r.gone.map(id => say([id])).filter(Boolean) };
    }
  }
  return {
    ok: true,
    form,
    signup: {
      id: row.id, version: row.link_version, ref: row.ref, state: row.state,
      // First names only, ever (ruling 5, /legal): the last name never leaves the server on the family's page.
      people: people.map(p => ({ position: p.position, firstName: p.first_name, child: p.is_child, coming: p.coming })),
      answers: byKey,
      removedChoices,
    },
  };
}

export type ChangeResult = { ok: true; state: 'coming' | 'not_coming' }
  | { ok: false; status: number; error: string; errors?: { answers: Record<string, string> }; form?: Pick<SignupFormView, 'questions' | 'stamp'> };

/**
 * The stored answers a change leaves standing though the page couldn't send them back (the database replaces the whole set
 * of live questions), for the people still coming:
 *   · a health answer, whose words never went to the page: unless retyped, or cleared (an optional question only);
 *   · an answer naming a choice the club has since removed ("stays on the answers that chose it"): unless the family picked
 *     something else.
 */
async function keptAnswers(signupId: string, questions: readonly SignupQuestion[], coming: readonly number[], sent: RawAnswer[], clear: ReadonlySet<string>):
  Promise<{ keys: Set<string>; answers: RawAnswer[] }> {
  const kept = { keys: new Set<string>(), answers: [] as RawAnswer[] };
  const byId = new Map(questions.map(q => [q.id, q]));
  if (!byId.size) return kept;
  const { data, error } = await supabaseAdmin.from('club_event_signups').select('submission_id').eq('id', signupId).maybeSingle();
  if (error) throw error;
  const submissionId = data?.submission_id as string | null | undefined;
  if (!submissionId) return kept;
  const [rows, people] = await Promise.all([
    readAnswerRows(submissionId),
    fetchAll<{ id: string; position: number }>((a, b) => supabaseAdmin
      .from('club_event_signup_people').select('id, position').eq('signup_id', signupId).order('position').range(a, b)),
  ]);
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  const retyped = new Map(sent.map(a => [answerKey(a.person ?? null, a.questionId), a]));
  for (const a of rows) {
    const q = byId.get(a.question_id);
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (!q || (a.subject_id && (person == null || !coming.includes(person)))) continue;
    const key = answerKey(person, q.id);
    const typed = retyped.get(key);
    if (q.health) {
      if (typed || (clear.has(key) && !q.required)) continue;
    } else {
      const stored = a.value_choice_ids ?? [];
      const shown = stored.filter(id => q.choices.some(c => c.id === id));
      if (shown.length === stored.length) continue;
      // Untouched: nothing was shown and nothing sent, or exactly what was shown came back.
      const picked = typed?.choiceIds ?? [];
      if (picked.length !== shown.length || !shown.every(id => picked.includes(id))) continue;
    }
    kept.keys.add(key);
    kept.answers.push({ questionId: q.id, person, ...answerValue(a) });
  }
  return kept;
}

/** Change your answers (ruling 5): the positions still coming and their answers to the club's live questions. `clear` names
 *  the hidden health answers the family cleared. */
export async function changeEventSignup(org: Org, event: ClubEvent, mine: MySignup, body: { coming?: unknown; answers?: unknown; clear?: unknown; stamp?: unknown }): Promise<ChangeResult> {
  const form = await readEventSignupForm(event.id);
  const changed: ChangeResult = { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
  if (typeof body.stamp === 'string' && body.stamp !== form.stamp) return changed;
  const wanted = new Set((Array.isArray(body.coming) ? body.coming : []).filter((n): n is number => Number.isInteger(n)));
  const coming = mine.people.filter(p => p.coming && wanted.has(p.position));
  // The whole sign-up ends only with Can't come anymore (drawing tab 6), which asks first.
  if (!coming.length) return { ok: false, status: 409, error: SW.mine.keepOne };
  const sent = rawAnswers(body.answers);
  const clear = new Set((Array.isArray(body.clear) ? body.clear : []).filter((k): k is string => typeof k === 'string'));
  const kept = await keptAnswers(mine.id, form.questions, coming.map(p => p.position), sent, clear);
  const checked = checkEventAnswers(form.questions, coming, sent, kept.keys);
  if (Object.keys(checked.errors).length) return { ok: false, status: 400, error: 'invalid', errors: { answers: checked.errors } };
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_change', {
    p_org: org.id, p_signup: mine.id, p_version: mine.version, p_coming: coming.map(p => p.position),
    p_answers: [...checked.answers, ...kept.answers],
  });
  if (error) return error.code === 'CF001' ? changed : refusal(error);
  return { ok: true, state: data === 'not_coming' ? 'not_coming' : 'coming' };
}

/** Can't come anymore (ruling 5): the whole sign-up ends at once, and the club sees it. */
export async function endEventSignupByFamily(org: Org, mine: MySignup): Promise<ChangeResult> {
  const { error } = await supabaseAdmin.rpc('club_event_signup_end', { p_org: org.id, p_signup: mine.id, p_version: mine.version, p_by: 'family' });
  if (error) return refusal(error);
  return { ok: true, state: 'not_coming' };
}

function refusal(error: { code?: string; message?: string }): ChangeResult {
  if (error.code === 'ES001') return { ok: false, status: 409, error: SW.form.nowClosed };
  if (error.code === 'ES003') return { ok: false, status: 410, error: SW.mine.noLonger };
  if (error.code === 'ES004') return { ok: false, status: 409, error: SW.form.nowClosed };
  if (error.code === 'ES005') return { ok: false, status: 409, error: SW.mine.keepOne };
  throw error;
}

// ─── The clean-up ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Ruling 6's clock (mig 569 `club_event_signup_sweep`): how many sign-ups it removed. */
export async function runEventSignupSweep(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_sweep');
  if (error) throw error;
  return Number(data ?? 0);
}

// ─── The club's side (Session 3B; drawing tab 7, rulings 5, 6 and 11) ─────────────────────────────────────────────────────
// For anyone who opens Events (the routes ask `requireEvents`). Health answers never ride the list: they open only for
// someone who also opens Registrations (the published Data Terms §12), read apart (`readSignupHealth`), and an export of
// them is logged first and refused when it can't be (the route).

export type ClubSignupPerson = { position: number; firstName: string; lastName: string; child: boolean; coming: boolean };
export type ClubSignup = {
  id: string; ref: string; state: 'coming' | 'not_coming';
  contactName: string; contactEmail: string;
  createdAt: string; endedAt: string | null;
  people: ClubSignupPerson[];
  /** The club's own answers that aren't about health, in words, keyed as the form keys them (`answerKey`). */
  answers: Record<string, string>;
};
export type WhosComing = {
  coming: number;
  questions: Pick<SignupQuestion, 'id' | 'label' | 'asked' | 'health'>[];
  /** Coming and Can't come anymore; a sign-up the club took off the list keeps no names, so it isn't here. */
  signups: ClubSignup[];
  /** The clean-up's record once it ran (ruling 6: the club keeps the count). */
  removed: { count: number; on: string } | null;
  health: { asked: boolean; readable: boolean };
};

type ClubSignupRow = {
  id: string; ref: string; state: 'coming' | 'not_coming' | 'taken_off'; contact_name: string | null; contact_email: string | null;
  submission_id: string | null; created_at: string; ended_at: string | null; link_version: number;
};
type PersonRow = { id: string; signup_id: string; position: number; first_name: string; last_name: string; is_child: boolean; coming: boolean };
const SIGNUP_COLUMNS = 'id, ref, state, contact_name, contact_email, submission_id, created_at, ended_at, link_version';
const PERSON_COLUMNS = 'id, signup_id, position, first_name, last_name, is_child, coming';

const readEventSignupRows = (eventId: string, signupId: string | null = null) => fetchAll<ClubSignupRow>((a, b) => {
  const all = supabaseAdmin.from('club_event_signups').select(SIGNUP_COLUMNS).eq('event_id', eventId);
  return (signupId ? all.eq('id', signupId) : all).order('created_at').order('id').range(a, b);
});

/** The club's view of its questions' choices: one it has since removed stays on the answers that chose it, so the list and
 *  the files never lose an answer (house league's rule and words, `answerCellText`). */
async function readAllChoices(questionIds: readonly string[]) {
  const rows = await fetchAllIn<{ id: string; choices: unknown }>([...questionIds], (chunk, a, b) => supabaseAdmin
    .from('club_form_questions').select('id, choices').in('id', chunk).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, readChoices(r.choices)]));
}

/** A choice answer in words, a removed choice marked: one wording for the club's list and files and the family's page. */
const choiceWords = (type: SignupQuestion['type'], ids: readonly string[], choices: ReturnType<typeof readChoices> = []) =>
  answerCellText({ type, text: null, bool: null, date: null, file: false,
    choices: ids.map(id => choices.find(c => c.id === id) ?? { label: null, offered: false }) });

/** The answers of these sign-ups to the club's live questions of one kind (health or not), in words, by sign-up. */
async function readSignupAnswers(signups: readonly ClubSignupRow[], people: readonly PersonRow[], questions: readonly SignupQuestion[], health: boolean):
  Promise<Map<string, Record<string, string>>> {
  const asked = new Map(questions.filter(q => q.health === health).map(q => [q.id, q]));
  const out = new Map<string, Record<string, string>>();
  const bySubmission = new Map(signups.filter(s => s.submission_id).map(s => [s.submission_id!, s.id]));
  if (!asked.size || !bySubmission.size) return out;
  const [rows, choices] = await Promise.all([
    fetchAllIn<AnswerRow & { submission_id: string }>([...bySubmission.keys()], (chunk, a, b) => supabaseAdmin
      .from('club_form_answers').select('submission_id, question_id, subject_id, value_text, value_choice_ids, value_bool, value_date')
      .in('submission_id', chunk).in('question_id', [...asked.keys()]).order('id').range(a, b)),
    readAllChoices([...asked.values()].filter(q => q.type === 'one_choice' || q.type === 'many_choices').map(q => q.id)),
  ]);
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  for (const a of rows) {
    const signupId = bySubmission.get(a.submission_id);
    const q = asked.get(a.question_id);
    if (!signupId || !q) continue;
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (a.subject_id && person == null) continue;
    const words = a.value_choice_ids
      ? choiceWords(q.type, a.value_choice_ids, choices.get(q.id))
      : answerDisplay(q, answerValue(a));
    if (!words) continue;
    const mine = out.get(signupId) ?? {};
    mine[answerKey(person, q.id)] = words;
    out.set(signupId, mine);
  }
  return out;
}

/** Who's coming (drawing tab 7): the people coming, the club's questions, and every sign-up that still has names. */
export async function readWhosComing(event: ClubEvent, healthReadable: boolean): Promise<WhosComing> {
  const [rows, form, coming, people] = await Promise.all([
    readEventSignupRows(event.id), readEventSignupForm(event.id), readPeopleComing(event.id),
    fetchAll<PersonRow>((a, b) => supabaseAdmin.from('club_event_signup_people')
      .select(PERSON_COLUMNS).eq('event_id', event.id).order('signup_id').order('position').range(a, b)),
  ]);
  const kept = rows.filter((r): r is ClubSignupRow & { state: 'coming' | 'not_coming' } => r.state !== 'taken_off' && !!r.contact_email);
  const peopleOf = new Map<string, ClubSignupPerson[]>();
  for (const p of people) {
    const mine = peopleOf.get(p.signup_id) ?? [];
    mine.push({ position: p.position, firstName: p.first_name, lastName: p.last_name, child: p.is_child, coming: p.coming });
    peopleOf.set(p.signup_id, mine);
  }
  const answers = await readSignupAnswers(kept, people, form.questions, false);
  return {
    coming,
    questions: form.questions.map(q => ({ id: q.id, label: q.label, asked: q.asked, health: q.health })),
    signups: kept.map(r => ({
      id: r.id, ref: r.ref, state: r.state, contactName: r.contact_name ?? '', contactEmail: r.contact_email ?? '',
      createdAt: r.created_at, endedAt: r.ended_at,
      people: peopleOf.get(r.id) ?? [],
      answers: answers.get(r.id) ?? {},
    })),
    removed: event.signup.removedAt ? { count: event.signup.removedCount ?? 0, on: event.signup.removedAt } : null,
    health: { asked: form.questions.some(q => q.health), readable: healthReadable },
  };
}

/**
 * The health answers, ONLY for someone who also opens Registrations (the caller asks; the published Data Terms §12): one
 * sign-up's (its window) or every sign-up's (the export, which the route logs first). In words, keyed as the form keys them.
 */
export async function readSignupHealth(event: ClubEvent, signupId: string | null): Promise<Record<string, Record<string, string>>> {
  const [rows, form] = await Promise.all([readEventSignupRows(event.id, signupId), readEventSignupForm(event.id)]);
  const kept = rows.filter(r => r.state !== 'taken_off');
  if (!kept.length || !form.questions.some(q => q.health)) return {};
  const people = await fetchAllIn<PersonRow>(kept.map(r => r.id), (chunk, a, b) => supabaseAdmin.from('club_event_signup_people')
    .select(PERSON_COLUMNS).in('signup_id', chunk).order('id').range(a, b));
  return Object.fromEntries(await readSignupAnswers(kept, people, form.questions, true));
}

export type ClubSignupAct = { ok: true } | { ok: false; status: number; error: string };

/** Take off the list (ruling 5, drawing tab 7): the people and answers go at once; the family's page says the club took it
 *  off. No email is sent. */
export async function takeSignupOff(orgId: string, eventId: string, signupId: string): Promise<ClubSignupAct> {
  const { data, error: readError } = await supabaseAdmin.from('club_event_signups').select('id')
    .eq('id', signupId).eq('org_id', orgId).eq('event_id', eventId).maybeSingle();
  if (readError) throw readError;
  if (!data) return { ok: false, status: 404, error: CW.gone };
  const { error } = await supabaseAdmin.rpc('club_event_signup_end', { p_org: orgId, p_signup: signupId, p_version: null, p_by: 'club' });
  if (error?.code === 'ES003') return { ok: false, status: 404, error: CW.gone };
  if (error) throw error;
  return { ok: true };
}

/** Send the link again (3B question 3, ruled A): the same confirmation to the same address with the same link, at the
 *  club's press only, while the link still opens the sign-up. */
export async function sendLinkAgain(org: Org, event: ClubEvent, signupId: string, today = tournamentToday()): Promise<ClubSignupAct> {
  const { data, error } = await supabaseAdmin.from('club_event_signups').select(SIGNUP_COLUMNS)
    .eq('id', signupId).eq('org_id', org.id).eq('event_id', event.id).maybeSingle();
  if (error) throw error;
  const row = data as ClubSignupRow | null;
  if (!row || !row.contact_email) return { ok: false, status: 404, error: CW.gone };
  const refused = signupSendAgainRefusal(event, row.state, today);
  if (refused === 'gone') return { ok: false, status: 404, error: CW.gone };
  if (refused) return { ok: false, status: 409, error: refused === 'cancelled' ? CW.cancelledNothing : CW.linkStopped };
  const slug = await eventAddress(org.id, event.id);
  const token = eventSignupToken(row.id, row.link_version);
  if (!slug || !token) return { ok: false, status: 503, error: CW.notSent };
  const sent = await sendSignupConfirmation(org, event, { to: row.contact_email, ref: row.ref, token, eventSlug: slug }).catch(() => false);
  return sent ? { ok: true } : { ok: false, status: 503, error: CW.notSent };
}

async function eventAddress(orgId: string, eventId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_event_addresses').select('slug').eq('org_id', orgId).eq('event_id', eventId).maybeSingle();
  if (error) throw error;
  return (data?.slug as string | undefined) ?? null;
}

export type NoticeResult = { sent: number; failed: number };

/**
 * The cancel and put-back notices (ruling 11): one fixed email to each sign-up still coming, about their own sign-up — no
 * names, no message from the club, the Your sign-up link only — sent at the club's press, never by itself. The club reads
 * what went and what couldn't ("Sent to 84. 2 couldn't be sent."). Never for an event that has ended (/legal): tidying up
 * last month's banquet emails no one.
 */
export async function sendEventNotices(org: Org, event: ClubEvent, kind: 'cancelled' | 'back_on', today = tournamentToday()): Promise<NoticeResult> {
  if (!eventStillEmails(event, today)) return { sent: 0, failed: 0 };
  const rows = (await readEventSignupRows(event.id)).filter(r => r.state === 'coming' && r.contact_email);
  if (!rows.length) return { sent: 0, failed: 0 };
  const [slug, face] = await Promise.all([eventAddress(org.id, event.id), readClubEmailOrg(org.id).then(systemMailFace)]);
  const N = SW.notice[kind];
  // Once "Can't come anymore" has gone, the put-back notice offers only a look.
  const small = kind === 'back_on' && new Date().toISOString() >= familyActsUntil(event) ? SW.email.smallStarted : N.small;
  const words = { heading: N.heading(event.name), body: N.body(org.name, event.name, emailWhen(event)), small };
  const subject = N.subject(event.name);
  const messages = rows.flatMap(r => {
    const token = slug ? eventSignupToken(r.id, r.link_version) : null;
    return token && slug
      ? [{ to: r.contact_email!, subject, html: signupMailHtml(org, face, { ref: r.ref, token, eventSlug: slug }, words) }]
      : [];
  });
  // The provider's batch door (a hundred to a request): one request each would meet its per-second limit partway through a
  // real list, and a cancelled event has no second press to reach the rest.
  const done = await sendFamilyServiceBatch({
    kind: kind === 'cancelled' ? 'club_event_cancelled' : 'club_event_back_on', orgId: org.id, messages,
    fromName: face ? familySenderName(face.club.name) : null, replyTo: face?.replyTo ?? null,
  });
  const sent = done.filter(d => d.status !== 'provider_error').length;
  const result: NoticeResult = { sent, failed: rows.length - sent };
  if (result.failed) console.error('[event-signup] notices not sent', { eventId: event.id, kind, failed: result.failed });
  return result;
}

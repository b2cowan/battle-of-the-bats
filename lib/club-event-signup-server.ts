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
import { fetchAll } from './supabase-paging';
import { escapeHtml } from './email';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { emptySignupFormView, eventFormId, signupFormView } from './club-form-server';
import { accountNoticeFootnoteHtml } from './family-mail-footer';
import { checkAnswers, type AnswerOut, type SignupFormView, type SignupQuestion } from './club-form-signup';
import { eventSignupPath, eventSignupToken, payLinkSecret, readEventSignupToken } from './club-event-signup-link';
import {
  EVENT_SIGNUP_WORDS as SW, answerKey, checkSignupPeople, signupBox, SIGNUP_PEOPLE_MAX, signupLinkLastDay, type SignupBox, type SignupDraftErrors,
} from './club-event-signup';
import { eventDayLine } from './club-events';
import type { ClubEvent } from './club-events';
import { tournamentToday } from './timezone';
import { formatTime } from './utils';
import { randomBytes } from 'crypto';
import { canonicalAppOrigin } from './app-origin';

type Org = { id: string; name: string; slug: string };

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
 * THE CONFIRMATION (drawing tab 5): an account notice like the house league's, in the club's band, from "{club} via
 * FieldLogicHQ", replying to the club. It names no one and carries ONLY the Your sign-up link (ruling 5). No secret, no link,
 * no email: a link-less confirmation would promise what it can't give.
 */
async function sendSignupConfirmation(org: Org, event: ClubEvent, m: { to: string; ref: string; token: string | null; eventSlug: string }): Promise<boolean> {
  if (!m.token) return false;
  const clubOrg = await readClubEmailOrg(org.id);
  const face = await systemMailFace(clubOrg);
  const href = `${canonicalAppOrigin().replace(/\/$/, '')}${eventSignupPath(org.slug, m.eventSlug, m.token)}`;
  const where = [event.location, event.locationAddress].filter(Boolean).join(', ');
  const html = warmEmailDocument([
    warmEmailHeading(escapeHtml(SW.done.title)),
    warmEmailParagraph(escapeHtml(SW.email.body(event.name, emailWhen(event), where))),
    warmEmailButton(SW.email.button, href),
    warmEmailSmall(escapeHtml(SW.email.small)),
    warmEmailSmall(escapeHtml(SW.email.reference(m.ref))),
    accountNoticeFootnoteHtml({ clubName: org.name, reason: SW.email.because, replyLine: face?.replyLine ?? null }),
  ].join('\n'), face?.club ?? null);
  const sent = await sendTransactionalEmail({
    key: 'club_event_signup', orgId: org.id, to: m.to,
    vars: { eventName: event.name },
    defaultSubject: SW.email.subject(event.name),
    defaultHtml: html,
    family: face ? { face, reason: SW.email.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

// ─── Your sign-up ──────────────────────────────────────────────────────────────────────────────────────────────────

export type MySignupPerson = { position: number; firstName: string; child: boolean; coming: boolean };
export type MySignup = {
  id: string; version: number; ref: string; state: 'coming' | 'not_coming' | 'taken_off';
  people: MySignupPerson[];
  /** The answers, keyed as the form keys them (`answerKey`). A health answer's words never reach this page, which needs no
   *  sign-in (/legal, as house league): it is only `hidden` ("Answered"), kept unless the family replaces or clears it. */
  answers: Record<string, { hidden?: true; text?: string; choiceIds?: string[]; bool?: boolean; date?: string }>;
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
  if (today > signupLinkLastDay(at.event)) return { ok: false };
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
  for (const a of answers) {
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (a.subject_id && person == null) continue;
    // A question the club no longer asks isn't sent at all.
    const q = questionOf.get(a.question_id);
    if (!q) continue;
    if (q.health) { byKey[answerKey(person, q.id)] = { hidden: true }; continue; }
    const value = answerValue(a);
    // A choice the club no longer offers isn't sent: the form couldn't untick it, and every save would be refused.
    if (value.choiceIds) {
      const offered = value.choiceIds.filter(id => q.choices.some(c => c.id === id));
      if (offered.length) byKey[answerKey(person, q.id)] = { ...value, choiceIds: offered };
      continue;
    }
    byKey[answerKey(person, q.id)] = value;
  }
  return {
    ok: true,
    form,
    signup: {
      id: row.id, version: row.link_version, ref: row.ref, state: row.state,
      // First names only, ever (ruling 5, /legal): the last name never leaves the server on the family's page.
      people: people.map(p => ({ position: p.position, firstName: p.first_name, child: p.is_child, coming: p.coming })),
      answers: byKey,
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

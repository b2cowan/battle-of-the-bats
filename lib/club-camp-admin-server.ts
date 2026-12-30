import 'server-only';
/**
 * A CAMP'S SIGN-UPS, THE CLUB'S SIDE (Board Ready Stage 7 Session 3, second half; drawing BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html
 * tabs 2 and 5; asks C5, C8, C9, C22, ruled A 2026-12-17). Events › Sign-ups and a camp page's Sign-ups half read here; every
 * club press (Approve, Decline, Put on the waitlist, Offer the spot, Give more time, Take the offer back, Move to another
 * session, + Add a sign-up, Send the link again) goes through here to mig 666's functions, then sends its email.
 *
 *   · THE HOLD: every door asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts names this file).
 *   · A year of birth never leaves the server: the club reads "10 this year" (C5).
 *   · A health answer is read only for staff who may read an event's (`readsEventHealth`, the event's rule): the route decides.
 *   · Every press records who did it (mig 666 `decided_by` / `added_by_user_id`) and writes one line to the club's audit log, with
 *     ids only (never a name). Every email is awaited, each in its own try: a change that saved is never refused because an email
 *     didn't go.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { writeOrgAudit } from './org-audit';
import { choiceWords, emptySignupFormView, eventFormId, readAllChoices, signupFormView, CLUB_FORM_BUCKET } from './club-form-server';
import { readSubjectDocuments } from './club-form-staff';
import type { RecordDocument } from './club-form-staff-words';
import { answerDisplay } from './club-event-signup';
import { newSignupReference } from './club-event-signup-link';
import { isCampKind, sessionDaysLine, sessionFirstDay, sessionStarted, sortSessions } from './club-event-camp';
import { eventDayPassed } from './club-event-refund';
import {
  CAMP_SIGNUP_WORDS as W, campPressOpen, checkCampSignup, offerLastDay, yearsThisYear,
  type CampAdminCamp, type CampAdminRow, type CampChildState, type CampDecideAct, type CampRecord, type CampRecordAnswer, type CampSignupErrors, type CampSignupsRead,
} from './club-camp-signup';

export { CAMP_DECIDE_ACTS } from './club-camp-signup';
export type { CampAdminCamp, CampAdminRow, CampAdminSession, CampDecideAct, CampRecord, CampSignupsRead } from './club-camp-signup';
import { campsOpen } from './camps-open';
import {
  cancelCampSession, readCampSignupForm, sendCampChange, sendCampDecision, sendCampLinkAgain, sendCampOffersQuietly, tallyCampSessions, type CampSessionLive,
} from './club-camp-signup-server';
import { readClubEvent, readClubEvents } from './club-events-server';
import { readCampTerms } from './club-camp-terms-server';
import { CAMP_MONEY_WORDS as MW } from './club-camp-money-words';
import { readCampListMoney } from './club-camp-money-club-server';
import { campRecordOfSignup, closeCampPageOf } from './club-camp-money-server';
import type { EntitlementOrg } from './module-entitlements';
import type { ClubEvent } from './club-events';
import { tournamentToday } from './timezone';
import { FILE_OPENED_ACTION } from './member-audit';
import { writeOrgAuditFirst } from './org-audit';

type Org = { id: string; name: string; slug: string };

// ─── The read ──────────────────────────────────────────────────────────────────────────────────────────────────────

type RowDb = {
  id: string; event_id: string; session_id: string; state: CampChildState; waitlist_position: number | null; waitlist_since: string | null;
  offer_until: string | null; ended_by: CampAdminRow['endedBy']; ended_at: string | null; taken_off: boolean; decided_at: string | null; signed_up_on: string; price_cents: number | null;
  early_bird: boolean;
  child: { id: string; first_name: string; last_name: string; birth_year: number; added_by_club: boolean } | null;
  signup: { id: string; ref: string; contact_name: string; contact_email: string; added_by_club: boolean } | null;
};
const ROW_COLUMNS = 'id, event_id, session_id, state, waitlist_position, waitlist_since, offer_until, ended_by, ended_at, taken_off, decided_at, signed_up_on, price_cents, early_bird, '
  + 'child:club_camp_children(id, first_name, last_name, birth_year, added_by_club), signup:club_camp_signups(id, ref, contact_name, contact_email, added_by_club)';

const thisYear = (today: string) => Number(today.slice(0, 4));

function campOf(e: ClubEvent, live: ReadonlyMap<string, CampSessionLive>, now: string, today: string): CampAdminCamp | null {
  if (!isCampKind(e.kind) || !e.camp) return null;
  return {
    id: e.id, name: e.name, kind: e.kind as 'camp' | 'clinic', endsOn: e.endsOn, cancelled: !!e.cancelledAt, ended: eventDayPassed(e.endsOn, today),
    signupsOn: e.signup.on, closesOn: e.signup.closesOn, autoAccept: e.camp.settings.autoAccept, offerDays: e.camp.settings.offerDays,
    earlyBirdUntil: e.camp.settings.earlyBirdUntil,
    sessions: sortSessions(e.camp.sessions).map(s => {
      const l = live.get(s.id);
      return {
        id: s.id, name: s.name, when: sessionDaysLine(s), spots: s.spots, held: l?.held ?? 0, waiting: l?.waiting ?? 0,
        cancelled: !!s.cancelled, started: sessionStarted(s, now), firstDay: sessionFirstDay(s),
        priceCents: s.priceCents, earlyPriceCents: s.earlyPriceCents,
      };
    }),
  };
}

/**
 * Every camp and clinic of the club (or one), each session counted now, and every child in every session (drawing tab 5). The
 * views, the filters and the search are the screen's: the list is small (the clean-up keeps it to this year's camps).
 */
export async function readCampSignups(orgId: string, eventId?: string, today = tournamentToday()): Promise<CampSignupsRead> {
  if (!campsOpen()) return { camps: [], rows: [], today };
  const events = (eventId ? [await readClubEvent(orgId, eventId)] : await readClubEvents(orgId))
    .filter((e): e is ClubEvent => !!e && isCampKind(e.kind) && !!e.camp);
  if (events.length === 0) return { camps: [], rows: [], today };
  // One read of the children's rows, however many camps: the counts come from the same rows the list shows.
  const rows = await fetchAllIn<RowDb>(events.map(e => e.id), (chunk, a, b) => supabaseAdmin.from('club_camp_child_sessions')
    .select(ROW_COLUMNS).eq('org_id', orgId).in('event_id', chunk).order('id').range(a, b));
  const live = tallyCampSessions(rows);
  const now = new Date().toISOString();
  const camps = events.map(e => campOf(e, live, now, today)).filter((c): c is CampAdminCamp => !!c);
  const year = thisYear(today);
  const money = await readCampListMoney(orgId, events.map(e => ({ id: e.id, restDueOn: e.camp!.settings.restDueOn })), rows, today);
  return {
    camps, today,
    rows: rows.filter(r => r.child && r.signup).map(r => ({
      id: r.id, eventId: r.event_id, sessionId: r.session_id, state: r.state,
      waitlistPosition: r.waitlist_position, waitlistSince: r.waitlist_since,
      offerLastDay: r.offer_until ? offerLastDay(r.offer_until) : null,
      endedBy: r.ended_by, endedAt: r.ended_at, takenOff: r.taken_off, signedUpOn: r.signed_up_on, priceCents: r.price_cents, earlyBird: r.early_bird,
      child: { id: r.child!.id, firstName: r.child!.first_name, lastName: r.child!.last_name, age: yearsThisYear(r.child!.birth_year, year), byHand: r.child!.added_by_club },
      signup: { id: r.signup!.id, ref: r.signup!.ref, name: r.signup!.contact_name, email: r.signup!.contact_email, byHand: r.signup!.added_by_club },
      money: money.get(r.id) ?? null,
    })),
  };
}

// ─── One sign-up, opened (the row's name) ──────────────────────────────────────────────────────────────────────────

/**
 * One sign-up as the club opens it: the guardian (name, email, phone, the guardian line's tick), each child ("10 this year"), and
 * the answers to the club's live questions. A health answer only when `health` (the route asks `readsEventHealth`). A file
 * question's answer carries its file's name and size; `openCampFile` opens it (a file no longer attached reads "A file").
 */
export async function readCampRecord(orgId: string, eventId: string, signupId: string, health: boolean, today = tournamentToday()): Promise<CampRecord | null> {
  if (!campsOpen()) return null;
  const { data, error } = await supabaseAdmin.from('club_camp_signups')
    .select('id, event_id, ref, contact_name, contact_email, guardian_phone, guardian_phone_cleared_at, added_by_club, guardian_at, submission_id')
    .eq('id', signupId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  const s = data as { id: string; event_id: string; ref: string; contact_name: string; contact_email: string; guardian_phone: string | null;
    guardian_phone_cleared_at: string | null; added_by_club: boolean; guardian_at: string | null; submission_id: string | null } | null;
  if (!s || s.event_id !== eventId) return null;
  const [children, formId] = await Promise.all([
    fetchAll<{ id: string; position: number; first_name: string; last_name: string; birth_year: number; added_by_club: boolean; answers_cleared_at: string | null }>((a, b) => supabaseAdmin
      .from('club_camp_children').select('id, position, first_name, last_name, birth_year, added_by_club, answers_cleared_at')
      .eq('signup_id', s.id).order('position').range(a, b)),
    eventFormId(eventId),
  ]);
  // /legal S3 A3 (Session 5 second half): each child's document ticks, as house league's record shows them. A withdrawn child's
  // ticks went with their answers.
  const [form, docsOf] = await Promise.all([
    formId ? signupFormView(formId) : emptySignupFormView(),
    formId ? readSubjectDocuments(formId, 'club_camp_children', children.filter(c => !c.answers_cleared_at).map(c => c.id)) : new Map<string, RecordDocument[]>(),
  ]);
  const asked = new Map(form.questions.filter(q => health || !q.health).map(q => [q.id, q]));
  const rows = s.submission_id && asked.size ? await fetchAll<{ question_id: string; subject_id: string | null; value_text: string | null;
    value_choice_ids: string[] | null; value_bool: boolean | null; value_date: string | null; file_id: string | null }>((a, b) => supabaseAdmin
    .from('club_form_answers').select('question_id, subject_id, value_text, value_choice_ids, value_bool, value_date, file_id')
    .eq('submission_id', s.submission_id!).in('question_id', [...asked.keys()]).order('id').range(a, b)) : [];
  const fileIds = rows.map(r => r.file_id).filter((x): x is string => !!x);
  const files = new Map<string, { id: string; name: string; size: number }>();
  if (fileIds.length) {
    const { data: held, error: fErr } = await supabaseAdmin.from('club_form_files')
      .select('id, file_name, size_bytes').in('id', fileIds).eq('org_id', orgId).eq('status', 'attached');
    if (fErr) throw fErr;
    for (const f of (held ?? []) as { id: string; file_name: string; size_bytes: number }[]) files.set(f.id, { id: f.id, name: f.file_name, size: f.size_bytes });
  }
  const choiceIds = [...asked.values()].filter(q => q.type === 'one_choice' || q.type === 'many_choices').map(q => q.id);
  const choicesOf = await readAllChoices(choiceIds);
  const order = new Map(form.questions.map((q, i) => [q.id, i]));
  const words = (r: (typeof rows)[number]): string | null => {
    const q = asked.get(r.question_id)!;
    if (r.file_id) return W.record.aFile;
    if (r.value_choice_ids) return choiceWords(q.type, r.value_choice_ids, choicesOf.get(q.id));
    return answerDisplay(q, {
      ...(r.value_text != null ? { text: r.value_text } : {}), ...(r.value_bool != null ? { bool: r.value_bool } : {}),
      ...(r.value_date ? { date: r.value_date } : {}),
    });
  };
  const answersFor = (subject: string | null): CampRecordAnswer[] => rows
    .filter(r => r.subject_id === subject && asked.has(r.question_id))
    .sort((a, b) => (order.get(a.question_id) ?? 0) - (order.get(b.question_id) ?? 0))
    .flatMap((r): CampRecordAnswer[] => {
      const text = words(r);
      if (!text) return [];
      const file = r.file_id ? files.get(r.file_id) : undefined;
      return [{ label: asked.get(r.question_id)!.label, text, health: asked.get(r.question_id)!.health, ...(file ? { file } : {}) }];
    });
  const year = thisYear(today);
  return {
    id: s.id, ref: s.ref, name: s.contact_name, email: s.contact_email, phone: s.guardian_phone, phoneCleared: !!s.guardian_phone_cleared_at, byHand: s.added_by_club, guardianAt: s.guardian_at,
    children: children.map(c => ({
      id: c.id, position: c.position, firstName: c.first_name, lastName: c.last_name, age: yearsThisYear(c.birth_year, year),
      byHand: c.added_by_club, cleared: !!c.answers_cleared_at, answers: answersFor(c.id), documents: docsOf.get(c.id) ?? [],
    })),
    once: answersFor(null),
  };
}

/** A reader's own opening within this long is not recorded twice (the window reads again after each press). */
const OPENING_AGAIN_MS = 30 * 60 * 1000;

/**
 * The sign-up's window for the club (C12c, mig 671). For a reader who may read health answers, opening a sign-up that HAS one
 * is recorded first, with its audit line (`club_camp_health_opened`, the person, the time, the sign-up's reference, never a child's
 * name); if that can't be written the health answers are left out and `healthUnrecorded` says why. The same reader opening it
 * again within half an hour is not recorded twice. The openings are read in the Audit log, not in the window (owner 2026-12-22).
 */
export async function openCampRecordForClub(input: { orgId: string; eventId: string; signupId: string; health: boolean; userId: string; name: string }): Promise<CampRecord | null> {
  if (!campsOpen()) return null;
  const record = await readCampRecord(input.orgId, input.eventId, input.signupId, input.health);
  if (!record || !input.health) return record;
  const hasHealth = record.once.some(a => a.health) || record.children.some(c => c.answers.some(a => a.health));
  if (hasHealth) {
    const since = new Date(Date.now() - OPENING_AGAIN_MS).toISOString();
    const { data: recent, error: rErr } = await supabaseAdmin.from('club_camp_health_openings').select('id')
      .eq('org_id', input.orgId).eq('signup_id', record.id).eq('opened_by', input.userId).eq('opened_as', 'club').gte('opened_at', since).limit(1);
    if (rErr) throw rErr;
    if (!recent?.length) {
      const { error } = await supabaseAdmin.rpc('club_camp_health_opened', {
        p_org: input.orgId, p_event: input.eventId, p_signup: record.id, p_child: null, p_session: null, p_user: input.userId,
        p_name: input.name, p_as: 'club',
      });
      if (error) {
        console.error('[club-camp-admin] a health opening could not be recorded; the answers stay closed:', error.message);
        return {
          ...record, healthUnrecorded: true,
          once: record.once.filter(a => !a.health),
          children: record.children.map(c => ({ ...c, answers: c.answers.filter(a => !a.health) })),
        };
      }
    }
  }
  return record;
}

/**
 * A one-hour DOWNLOAD link to a file a family attached to this camp sign-up (house league's `openFamilyFile`, for camps), or
 * null. Only a file the sign-up's window shows opens: an attached file answering a live question of this camp's form, a health
 * one only when `health`, never a withdrawn child's. Each opening is written to the club's audit log FIRST (ids only, never the
 * file's name), and no link is made when that line can't be written ('unrecorded').
 */
export async function openCampFile(input: { orgId: string; actorId: string; eventId: string; signupId: string; fileId: string; health: boolean }):
  Promise<string | 'unrecorded' | null> {
  if (!campsOpen()) return null;
  const { data: sRow, error: sErr } = await supabaseAdmin.from('club_camp_signups')
    .select('event_id, submission_id').eq('id', input.signupId).eq('org_id', input.orgId).maybeSingle();
  if (sErr) throw sErr;
  const s = sRow as { event_id: string; submission_id: string | null } | null;
  if (!s || s.event_id !== input.eventId || !s.submission_id) return null;
  const { data: aRow, error: aErr } = await supabaseAdmin.from('club_form_answers')
    .select('question_id, subject_id').eq('submission_id', s.submission_id).eq('file_id', input.fileId).limit(1).maybeSingle();
  if (aErr) throw aErr;
  const answer = aRow as { question_id: string; subject_id: string | null } | null;
  if (!answer) return null;
  const question = (await readCampSignupForm(input.eventId)).questions.find(q => q.id === answer.question_id);
  if (!question || (question.health && !input.health)) return null;
  if (answer.subject_id) {
    const { data: child, error: cErr } = await supabaseAdmin.from('club_camp_children')
      .select('answers_cleared_at').eq('id', answer.subject_id).eq('signup_id', input.signupId).maybeSingle();
    if (cErr) throw cErr;
    if (!child || (child as { answers_cleared_at: string | null }).answers_cleared_at) return null;
  }
  const { data: fRow, error: fErr } = await supabaseAdmin.from('club_form_files')
    .select('id, path, file_name, status').eq('id', input.fileId).eq('org_id', input.orgId).maybeSingle();
  if (fErr) throw fErr;
  const f = fRow as { id: string; path: string; file_name: string; status: string } | null;
  if (!f || f.status !== 'attached') return null;
  if (!(await writeOrgAuditFirst(input.orgId, input.actorId, null, FILE_OPENED_ACTION,
    { eventId: input.eventId, signupId: input.signupId, campChildId: answer.subject_id, fileId: f.id }))) return 'unrecorded';
  const { data: signed, error: uErr } = await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).createSignedUrl(f.path, 3600, { download: f.file_name });
  if (uErr || !signed?.signedUrl) throw uErr ?? new Error('club-camp: no signed link');
  return signed.signedUrl;
}

// ─── The club's presses ────────────────────────────────────────────────────────────────────────────────────────────

/** `told`: the email the club ticked, sent or not. Absent: none was asked for, or the press has its own. */
export type CampClubResult = { ok: true; told?: boolean } | { ok: false; status: number; error: string };

/** The row is this club's, of this camp: its state and session, and its child's first name for a refusal's words. */
async function readRowOf(orgId: string, eventId: string, rowId: string): Promise<{ sessionId: string; signupId: string; state: CampChildState; priceCents: number; child: string } | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_child_sessions')
    .select('id, event_id, session_id, signup_id, state, price_cents, child:club_camp_children(first_name)').eq('id', rowId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  const r = data as { event_id: string; session_id: string; signup_id: string; state: CampChildState; price_cents: number | null; child: { first_name: string } | null } | null;
  return r && r.event_id === eventId ? { sessionId: r.session_id, signupId: r.signup_id, state: r.state, priceCents: r.price_cents ?? 0, child: r.child?.first_name ?? '' } : null;
}

/** May this press still be made on this row (`campPressOpen`), with the camp as it is now? */
function pressOpen(event: ClubEvent, row: { sessionId: string; state: CampChildState }, act: CampDecideAct | 'move'): boolean {
  const s = event.camp?.sessions.find(x => x.id === row.sessionId);
  return campPressOpen(act, row.state, s && { cancelled: !!s.cancelled, started: sessionStarted(s) }, { cancelled: !!event.cancelledAt, ended: eventDayPassed(event.endsOn, tournamentToday()) });
}

function clubRefusal(error: { code?: string; details?: string }, event: ClubEvent, child: string): CampClubResult {
  const sessionName = (id?: string) => event.camp?.sessions.find(s => s.id === id)?.name ?? '';
  if (error.code === 'ES092') return { ok: false, status: 409, error: W.check.wrongState };
  if (error.code === 'ES093') return { ok: false, status: 409, error: W.check.noSpot };
  if (error.code === 'ES094') return { ok: false, status: 409, error: W.check.notFirst };
  if (error.code === 'ES095') return { ok: false, status: 409, error: W.check.alreadyIn(child, sessionName(error.details)) };
  if (error.code === 'ES091') return { ok: false, status: 409, error: W.check.sessionClosed(sessionName(error.details)) };
  if (error.code === 'ES001') return { ok: false, status: 409, error: MW.check.noTerms }; // a first priced session, and the club's terms aren't set
  // Session 4 (mig 668): a child whose money the club holds leaves by Refund, and nobody moves while the family pays.
  if (error.code === 'ES096') {
    return { ok: false, status: 409, error: error.details === 'open' ? MW.check.childPaying(child) : error.details === 'full' ? MW.check.moveFull : MW.check.childPaid(child) };
  }
  throw error;
}

/** Before a child comes off or moves: a payment page the family left open is closed, so it never blocks the club for half an hour.
 *  A family paying right now keeps it, and the press is refused in words (mig 668 ES096). */
async function closeOpenCampPage(orgId: string, signupId: string): ReturnType<typeof campRecordOfSignup> {
  const record = await campRecordOfSignup(orgId, signupId);
  if (record) await closeCampPageOf(record.id);
  return record;
}

/** The presses whose email always goes, and the email each one sends. */
const DECISION_MAIL: Partial<Record<CampDecideAct, Parameters<typeof sendCampDecision>[1]>> = { approve: 'accepted', decline: 'declined', take_off: 'taken_off' };

/**
 * One club press on one child in one session (C8, C9, C22): Approve emails "accepted", Decline emails "not accepted", and a spot
 * any press frees is offered to the next child (by itself with the switch on; Offer the spot, Take the offer back always), whose
 * family is emailed now. Put on the waitlist emails the child's own family when `tell` (the window's tick, owner 2026-12-25).
 * Take off (owner 2026-12-30): a child in a started session who paid nothing comes off, and the family is emailed that nothing is
 * owed for it.
 */
export async function campClubDecide(org: Org, event: ClubEvent, rowId: string, act: CampDecideAct, userId: string, tell = false): Promise<CampClubResult> {
  if (!campsOpen()) return { ok: false, status: 404, error: W.check.wrongState };
  const row = await readRowOf(org.id, event.id, rowId);
  if (!row) return { ok: false, status: 404, error: W.check.wrongState };
  if (!pressOpen(event, row, act)) return { ok: false, status: 409, error: W.check.wrongState };
  if (act === 'decline' || act === 'waitlist' || act === 'take_back' || act === 'take_off') await closeOpenCampPage(org.id, row.signupId);
  const { data, error } = await supabaseAdmin.rpc('club_camp_decide', { p_org: org.id, p_row: rowId, p_act: act, p_user: userId });
  if (error) return clubRefusal(error, event, row.child);
  const offered = ((data as { offered?: string[] } | null)?.offered) ?? [];
  await writeOrgAudit(org.id, userId, null, `camp_signup_${act}`, { eventId: event.id, row: rowId });
  const mail = DECISION_MAIL[act];
  if (mail) {
    try { await sendCampDecision(rowId, mail); } catch (e) {
      console.error('[camp-admin] a decision email did not send:', e instanceof Error ? e.message : String(e));
    }
  }
  const told = act === 'waitlist' && tell ? await sendCampChange(rowId, { kind: 'waitlisted' }) : undefined;
  await sendCampOffersQuietly(offered);
  return { ok: true, told };
}

/** "Move to another session": the child leaves this session and joins the other by the sign-up's rules (the back of its line
 *  when it is full or anyone waits), at the new session's price. The family is emailed when `tell` (the window's tick, owner
 *  2026-12-25), and always when they'll owe more or lose a full refund they were promised (owner 2026-12-30). `asked`: the family asked for this move, so no full refund is
 *  promised for it. A sign-up that never had a priced session takes its terms now, so it can pay. A spot freed here is offered on. */
export async function campClubMove(org: Org & EntitlementOrg, event: ClubEvent, rowId: string, sessionId: string, userId: string, tell = false, asked = false): Promise<CampClubResult> {
  if (!campsOpen()) return { ok: false, status: 404, error: W.check.wrongState };
  const row = await readRowOf(org.id, event.id, rowId);
  const to = event.camp?.sessions.find(s => s.id === sessionId);
  if (!row || !to) return { ok: false, status: 404, error: W.check.wrongState };
  if (!pressOpen(event, row, 'move')) return { ok: false, status: 409, error: W.check.wrongState };
  if (to.cancelled || sessionStarted(to)) return { ok: false, status: 409, error: W.check.sessionClosed(to.name) };
  const record = await closeOpenCampPage(org.id, row.signupId);
  // Without terms (the club's policy, address or rate is missing) the database refuses a session with a price (ES001), never a free one.
  const terms = record ? null : await readCampTerms(org, event);
  const { data, error } = await supabaseAdmin.rpc('club_camp_move_child', {
    p_org: org.id, p_row: rowId, p_session: sessionId, p_user: userId, p_terms: terms === 'shut' ? null : terms, p_asked: asked,
  });
  if (error) return clubRefusal(error, event, row.child);
  const out = data as { offered?: string[]; row: string; owesMore: boolean; fullBack: boolean; promiseEnded: boolean };
  await writeOrgAudit(org.id, userId, null, 'camp_signup_move', { eventId: event.id, row: rowId, session: sessionId, asked, fullBack: out.fullBack });
  // The move made a NEW row (one a child and session): the email is about that one.
  const told = tell || out.owesMore || out.promiseEnded ? await sendCampChange(out.row, {
    kind: 'moved', from: event.camp?.sessions.find(s => s.id === row.sessionId)?.name ?? '', fromPriceCents: row.priceCents, asked, fullBack: out.fullBack, promiseEnded: out.promiseEnded,
  }) : undefined;
  await sendCampOffersQuietly(out.offered ?? []);
  return { ok: true, told };
}

/**
 * "+ Add a sign-up" (C5: the club adds a child by hand): no born-years check, no guardian tick, the phone optional, closed
 * sign-ups allowed (mig 666 `p_club`). Nothing is emailed unless the club asks for the link to go (`sendLink`).
 */
export async function campClubAdd(org: Org & EntitlementOrg, event: ClubEvent, body: { children?: unknown; contact?: unknown; sendLink?: unknown }, userId: string):
  Promise<{ ok: true; sent: boolean | null } | { ok: false; status: number; error?: string; errors?: CampSignupErrors }> {
  if (!campsOpen() || !event.camp) return { ok: false, status: 404 };
  if (event.cancelledAt) return { ok: false, status: 409, error: W.check.wrongState };
  const sessionIds = event.camp.sessions.map(s => s.id);
  const checked = checkCampSignup({ children: body.children, contact: body.contact }, { settings: event.camp.settings, sessionIds }, true);
  if (!checked.ok) return { ok: false, status: 400, errors: checked.errors };
  // Session 4: a priced camp keeps its terms with every sign-up, the club's own included (the refunds and receipts read them).
  const terms = await readCampTerms(org, event);
  if (terms === 'shut') return { ok: false, status: 409, error: MW.check.noTerms };
  let placed: { signup: string } | null = null;
  for (let attempt = 0; attempt < 3 && !placed; attempt++) {
    const { data, error } = await supabaseAdmin.rpc('club_camp_signup_on_terms', {
      p_org: org.id, p_event: event.id, p_ref: newSignupReference(),
      p_contact: checked.contact, p_guardian: null,
      p_children: checked.children.map(c => ({ firstName: c.firstName, lastName: c.lastName, birthYear: c.birthYear, sessions: c.sessions })),
      p_form: { answers: [], ticks: [] }, p_club: { userId }, p_terms: terms,
    });
    if (!error) { placed = data as { signup: string }; break; }
    if (error.code === '23505') continue; // two references alike: try another
    if (error.code === 'ES001') return { ok: false, status: 409, error: W.check.wrongState };
    if (error.code === 'ES091') {
      const s = event.camp.sessions.find(x => x.id === error.details);
      return { ok: false, status: 409, error: W.check.sessionClosed(s?.name ?? '') };
    }
    throw error;
  }
  if (!placed) return { ok: false, status: 409, error: W.check.wrongState };
  await writeOrgAudit(org.id, userId, null, 'camp_signup_add', { eventId: event.id, signup: placed.signup });
  let sent: boolean | null = null;
  if (body.sendLink === true) {
    try { sent = await sendCampLinkAgain(org, event, placed.signup); } catch (e) {
      sent = false;
      console.error('[camp-admin] the link did not send:', e instanceof Error ? e.message : String(e));
    }
  }
  return { ok: true, sent };
}

/** "Send the link again" (the row's ⋯): the family's Your sign-up link, to the sign-up's email. */
export async function campClubSendLink(org: Org, event: ClubEvent, signupId: string, userId: string): Promise<CampClubResult> {
  if (!campsOpen()) return { ok: false, status: 404, error: W.check.wrongState };
  const sent = await sendCampLinkAgain(org, event, signupId);
  if (sent === null) return { ok: false, status: 404, error: W.check.wrongState };
  await writeOrgAudit(org.id, userId, null, 'camp_signup_send_link', { eventId: event.id, signup: signupId });
  return sent ? { ok: true } : { ok: false, status: 502, error: W.list.notSent };
}

/** Cancel one session, or put it back (C3), and log the press. The families in it are emailed (`cancelCampSession`). */
export async function campClubSessionCancel(orgId: string, eventId: string, sessionId: string, cancel: boolean, userId: string):
  Promise<{ ok: true; notices: { sent: number; failed: number } } | { ok: false }> {
  if (!campsOpen()) return { ok: false };
  const r = await cancelCampSession(orgId, eventId, sessionId, cancel);
  if (r.ok) await writeOrgAudit(orgId, userId, null, cancel ? 'camp_session_cancel' : 'camp_session_put_back', { eventId, session: sessionId });
  return r;
}

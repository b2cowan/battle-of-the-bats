import 'server-only';
/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CAMP INSTRUCTOR — THEIR INVITE AND THEIR PHONE (Board Ready Stage 7, Session 5; ruling 15; drawing tab 8, asks C12b, C12c,
 * C20, C23, C24; mig 671).
 *
 *   · THE INVITE (C12b) is the house-league coach's: one email, a 7-day link, accepted only while signed in with the invited
 *     address, "I am 18 or older." ticked, and NO club membership made. The token is made and hashed as the coach invite's.
 *   · WHAT THEY SEE: only their sessions' ACCEPTED children, only from the day before a session to the day after (the window).
 *     Each child: the name, "10 this year", the guardian's phone behind a tap, any answer the club marked for instructors that is
 *     not a health one (unrecorded), a Health button when a marked health answer is filled and is not a "no", and a Here tick.
 *     Never money, an email, an address, another session, a child not accepted, a birth year, a file, a download or a print.
 *   · A HEALTH OPENING is recorded FIRST, with its audit line, in one statement (`club_camp_health_opened`); if that fails nothing
 *     opens, and the guardian's phone still works (C12c, /legal F2). A guardian phone tap is logged best-effort, never blocking.
 *   · REMOVE ends access at once: every read here asks for a live line (C23 as changed 2026-12-21: nobody is signed out).
 *   · Every export asks `campsOpen()` first.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { campsOpen } from './camps-open';
import { writeOrgAudit } from './org-audit';
import { hashAssistantInviteToken } from './assistant-invite-token';
import { choiceWords, readAllChoices } from './club-form-server';
import { answerDisplay } from './club-event-signup';
import { readCampSignupForm } from './club-camp-signup-server';
import { readSessionHelpers } from './club-camp-staff-server';
import { fullName } from './club-people-model';
import { dayOf, healthAnswerShows, hereDayAllowed, orderStaffSessions, staffWindow, windowState, type WindowState } from './club-camp-staff';
import { STAFF_WORDS as S, sessionsList } from './club-camp-staff-words';
import { CAMP_SIGNUP_WORDS, campAnswerMark, yearsThisYear, type CampAnswerMark } from './club-camp-signup';
import { readCampPhotoAnswers } from './club-photo-answers';
import { tournamentToday } from './timezone';
import { isUuid } from './utils';
import type { SignupQuestion } from './club-form-signup';

export const CAMP_GUARDIAN_PHONE_ACTION = 'camp_guardian_phone_opened';

// ─── The invite ──────────────────────────────────────────────────────────────────────────────────────────────────────

export interface CampInvite {
  staffId: string;
  status: 'pending' | 'accepted' | 'removed';
  expired: boolean;
  invitedEmail: string;
  firstName: string;
  lastName: string;
  campName: string;
  orgName: string;
  orgSlug: string;
  sessions: string;
  /** "Jul 12 to 16" style days are worded by the page from these. */
  firstDay: string | null;
  lastDay: string | null;
  lastSession: string;
}

type InviteRow = {
  id: string; email: string | null; event_id: string; accepted_at: string | null; removed_at: string | null; expires_at: string | null;
  club_helpers: { first_name: string; last_name: string } | null;
  club_events: { name: string; organizations: { name: string; slug: string } | null } | null;
};

const INVITE_COLS = 'id, email, event_id, accepted_at, removed_at, expires_at, club_helpers(first_name, last_name), club_events(name, organizations(name, slug))';

/** By the emailed link's token, or by the line's id (the card on Home and Today; the caller then checks the address). */
async function inviteRow(by: { token: string } | { staffId: string }): Promise<InviteRow | null> {
  const q = supabaseAdmin.from('club_camp_staff').select(INVITE_COLS).eq('kind', 'instructor');
  if ('token' in by) {
    if (!by.token) return null;
    q.eq('token_hash', hashAssistantInviteToken(by.token));
  } else {
    if (!isUuid(by.staffId)) return null;
    q.eq('id', by.staffId);
  }
  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(`Couldn't read the invite: ${error.message}`);
  return (data as unknown as InviteRow | null) ?? null;
}

/** The invite's sessions, cancelled ones left out (as the card on Home and Today words them, /review 2026-12-23). */
async function sessionsOfLine(staffId: string): Promise<{ id: string; name: string; days: string[] }[]> {
  const { data, error } = await supabaseAdmin.from('club_camp_staff_sessions')
    .select('club_event_sessions(id, name, days, cancelled_at)').eq('staff_id', staffId);
  if (error) throw error;
  type Row = { id: string; name: string; days: string[]; cancelled_at: string | null };
  return ((data ?? []) as unknown as { club_event_sessions: Row | null }[])
    .map(r => r.club_event_sessions).filter((s): s is Row => !!s && !s.cancelled_at)
    .sort((a, b) => ([...a.days].sort()[0] ?? '').localeCompare([...b.days].sort()[0] ?? ''));
}

export async function getCampInviteByToken(token: string, now = new Date()): Promise<CampInvite | null> {
  if (!campsOpen()) return null;
  return inviteFromRow(await inviteRow({ token }), now);
}

/**
 * The invite on its line's id, for the signed-in person it is addressed to (the card on Home and Today, owner 2026-12-22). Null
 * for anyone else, so an id tells a stranger nothing. The caller passes a CONFIRMED address: the account's own inbox is the proof
 * here, where the emailed link's token is the proof on the other door (a club's coach invitation accepts by id the same way).
 */
export async function getCampInviteForUser(staffId: string, email: string, now = new Date()): Promise<CampInvite | null> {
  if (!campsOpen()) return null;
  const invite = await inviteFromRow(await inviteRow({ staffId }), now);
  return invite && invite.invitedEmail.trim().toLowerCase() === email.trim().toLowerCase() ? invite : null;
}

async function inviteFromRow(row: InviteRow | null, now: Date): Promise<CampInvite | null> {
  if (!row || !row.email) return null;
  const sessions = await sessionsOfLine(row.id);
  const days = sessions.flatMap(s => s.days).sort();
  return {
    staffId: row.id,
    status: row.removed_at ? 'removed' : row.accepted_at ? 'accepted' : 'pending',
    expired: !row.expires_at || new Date(row.expires_at).getTime() <= now.getTime(),
    // Lower-cased: People keeps the address as typed, and every door compares it to a lower-cased sign-in (/review 2026-12-23).
    invitedEmail: row.email.trim().toLowerCase(),
    firstName: row.club_helpers?.first_name ?? '', lastName: row.club_helpers?.last_name ?? '',
    campName: row.club_events?.name ?? '', orgName: row.club_events?.organizations?.name ?? '', orgSlug: row.club_events?.organizations?.slug ?? '',
    sessions: sessionsList(sessions.map(s => s.name)), firstDay: days[0] ?? null, lastDay: days[days.length - 1] ?? null,
    lastSession: sessions[sessions.length - 1]?.name ?? '',
  };
}

/** Does this token prove this inbox (a live instructor invite addressed to it)? The coach sign-up skips its email link then. */
export async function campInviteProvesEmail(token: unknown, email: string): Promise<boolean> {
  if (!campsOpen()) return false;
  if (typeof token !== 'string' || !token) return false;
  const invite = await getCampInviteByToken(token);
  return !!invite && invite.status === 'pending' && !invite.expired && invite.invitedEmail === email.trim().toLowerCase();
}

export type AcceptCampInvite = { ok: true; orgSlug: string } | { ok: false; status: number; error: string };

/** Accept, signed in with the invited address, "I am 18 or older." ticked. One conditional write; no club membership. */
export async function acceptCampInvite(token: string, userId: string, email: string, ageTicked: boolean, now = new Date()): Promise<AcceptCampInvite> {
  if (!campsOpen()) return { ok: false, status: 404, error: S.accept.bad };
  const invite = await getCampInviteByToken(token, now);
  if (!invite) return { ok: false, status: 404, error: S.accept.bad };
  if (invite.status === 'accepted') return { ok: false, status: 409, error: S.accept.used };
  if (invite.status === 'removed' || invite.expired) return { ok: false, status: 410, error: S.accept.gone(invite.orgName || 'the club') };
  if (invite.invitedEmail !== email.trim().toLowerCase()) return { ok: false, status: 403, error: S.accept.wrongEmail(invite.invitedEmail) };
  if (!ageTicked) return { ok: false, status: 400, error: S.accept.noAge };
  return writeAccept(invite, userId, now, hashAssistantInviteToken(token));
}

/** Accept from the card (by the line's id), signed in with the invited, confirmed address and "I am 18 or older." ticked. */
export async function acceptCampInviteById(staffId: string, userId: string, email: string, ageTicked: boolean, now = new Date()): Promise<AcceptCampInvite> {
  if (!campsOpen()) return { ok: false, status: 404, error: S.accept.badCard };
  const invite = await getCampInviteForUser(staffId, email, now);
  if (!invite) return { ok: false, status: 404, error: S.accept.badCard };
  if (invite.status === 'accepted') return { ok: false, status: 409, error: S.accept.used };
  if (invite.status === 'removed' || invite.expired) return { ok: false, status: 410, error: S.accept.gone(invite.orgName || 'the club') };
  if (!ageTicked) return { ok: false, status: 400, error: S.accept.noAge };
  return writeAccept(invite, userId, now, null);
}

/**
 * The one conditional write both doors make: still live, still unaccepted, not expired. The token stays on the line (Remove clears it):
 * the accept itself is the one-time step (`accepted_at is null`), and the emailed link must keep answering "Already accepted, open your
 * sessions" when it is opened again, not "not valid" (/review 2026-12-23).
 */
async function writeAccept(invite: CampInvite, userId: string, now: Date, tokenHash: string | null): Promise<AcceptCampInvite> {
  const at = now.toISOString();
  const q = supabaseAdmin.from('club_camp_staff')
    .update({ user_id: userId, accepted_at: at, self_age_at: at, updated_at: at })
    .eq('id', invite.staffId);
  if (tokenHash) q.eq('token_hash', tokenHash);
  const { data, error } = await q.is('accepted_at', null).is('removed_at', null).gt('expires_at', at).select('id');
  if (error) throw new Error(`Couldn't accept the invite: ${error.message}`);
  if ((data ?? []).length === 0) return { ok: false, status: 409, error: S.accept.used };
  return { ok: true, orgSlug: invite.orgSlug };
}

/** Where an instructor's sessions live: one definition, beside the door that opens it. */
export { instructorPath } from './club-camp-instructor-places';

// ─── What the instructor sees ────────────────────────────────────────────────────────────────────────────────────────

export interface RosterChild {
  /** The child's session row (a Here tick's key). */
  rowId: string;
  childId: string;
  name: string;
  age: string;
  guardian: string;
  phone: string | null;
  /** Show "No photos": the family's answer isn't Yes (owner 2026-12-30). Only whether to show it: never the answer, nor who gave it. */
  noPhotos: boolean;
  /** A marked health answer is filled and is not a "no", or the family changed or emptied one: the Health button shows (its words open only on a recorded tap). */
  health: boolean;
  /** Answers marked for instructors that are not health ones (C20), shown on a tap on the name, unrecorded. */
  notes: { label: string; text: string }[];
  /** Ticked Here today. */
  here: boolean;
}

export interface InstructorSession {
  sessionId: string;
  staffId: string;
  campName: string;
  sessionName: string;
  days: string[];
  state: WindowState | 'cancelled';
  opens: string | null;
  closes: string | null;
  /** Today is one of its days: "day 1 of 5". */
  today: { n: number; of: number } | null;
  helpers: string[];
  /** Only while the window is open. */
  children: RosterChild[] | null;
}

export type InstructorHome =
  | { kind: 'sessions'; sessions: InstructorSession[]; today: string }
  | { kind: 'removed'; campName: string }
  | { kind: 'none' };

type LineRow = { id: string; event_id: string; helper_id: string; removed_at: string | null; club_events: { name: string; cancelled_at: string | null } | null;
  club_helpers: { under_18: boolean } | null };

/**
 * The person's accepted instructor lines. A line whose People person has since been ticked Under 18 reads as removed (Session 5
 * second half, from the first half's /review): an instructor is 18 or older (C12a), so the club's tick in People ends access at
 * once, as Remove does.
 */
async function linesOf(userId: string, orgId: string): Promise<LineRow[]> {
  const rows = await fetchAll<LineRow>((a, b) => supabaseAdmin.from('club_camp_staff')
    .select('id, event_id, helper_id, removed_at, club_events(name, cancelled_at), club_helpers(under_18)')
    .eq('org_id', orgId).eq('user_id', userId).eq('kind', 'instructor').not('accepted_at', 'is', null).order('id').range(a, b));
  return rows.map(l => (l.club_helpers?.under_18 && !l.removed_at ? { ...l, removed_at: 'under_18' } : l));
}

type SessionRow = { staff_id: string; club_event_sessions: { id: string; name: string; days: string[]; cancelled_at: string | null } | null };

/** The live lines' sessions, each with its window state (no children). */
async function mySessions(userId: string, orgId: string, today: string): Promise<{ lines: LineRow[]; sessions: Omit<InstructorSession, 'helpers' | 'children'>[] }> {
  const lines = (await linesOf(userId, orgId)).filter(l => !l.removed_at);
  if (lines.length === 0) return { lines, sessions: [] };
  const rows = await fetchAllIn<SessionRow>(lines.map(l => l.id), (ids, a, b) => supabaseAdmin.from('club_camp_staff_sessions')
    .select('staff_id, club_event_sessions(id, name, days, cancelled_at)').in('staff_id', ids).order('staff_id').order('session_id').range(a, b));
  const lineOf = new Map(lines.map(l => [l.id, l]));
  const sessions = rows.flatMap(r => {
    const s = r.club_event_sessions;
    const line = lineOf.get(r.staff_id);
    if (!s || !line) return [];
    const w = staffWindow(s.days);
    const cancelled = !!s.cancelled_at || !!line.club_events?.cancelled_at;
    return [{
      sessionId: s.id, staffId: line.id, campName: line.club_events?.name ?? '', sessionName: s.name, days: [...s.days].sort(),
      state: cancelled ? 'cancelled' as const : windowState(s.days, today), opens: w?.opens ?? null, closes: w?.closes ?? null,
      today: dayOf(s.days, today),
    }];
  });
  return { lines, sessions: orderStaffSessions(sessions, today) };
}

/** A live, accepted instructor line of this person on this session, with the session open today; null otherwise. */
async function openSession(userId: string, orgId: string, sessionId: string, today: string) {
  if (!isUuid(sessionId)) return null;
  const { lines, sessions } = await mySessions(userId, orgId, today);
  const s = sessions.find(x => x.sessionId === sessionId && x.state === 'open');
  if (!s) return null;
  return { session: s, line: lines.find(l => l.id === s.staffId)! };
}

type Answer = { question_id: string; subject_id: string | null; value_text: string | null; value_choice_ids: string[] | null; value_bool: boolean | null; value_date: string | null; file_id: string | null; created_at: string; updated_at: string };

/** The words of one answer, as the club's record shows them; null for a file (an instructor never sees a file) or a blank. */
function answerWords(q: SignupQuestion, r: Answer, choices: Map<string, import('./club-form').QuestionChoice[]>): string | null {
  if (r.file_id || q.type === 'file') return null;
  if (r.value_choice_ids) return choiceWords(q.type, r.value_choice_ids, choices.get(q.id));
  return answerDisplay(q, {
    ...(r.value_text != null ? { text: r.value_text } : {}), ...(r.value_bool != null ? { bool: r.value_bool } : {}),
    ...(r.value_date ? { date: r.value_date } : {}),
  });
}

/** The marked answers of these sign-ups, per child: the health flag per child, and the non-health notes' words. */
async function markedAnswers(eventId: string, submissions: readonly string[]) {
  const form = await readCampSignupForm(eventId);
  // The form's live questions only (an archived one is no longer asked, so no longer shown).
  const marked = form.questions.filter(q => q.instructorSees && q.type !== 'file');
  // A health answer the family emptied since (mig 684) is read too: said, so an allergy never just disappears.
  const healthIds = marked.filter(q => q.health).map(q => q.id);
  const [rows, clears, choices] = await Promise.all([marked.length && submissions.length ? fetchAllIn<Answer & { submission_id: string }>([...submissions], (ids, a, b) => supabaseAdmin
    .from('club_form_answers').select('submission_id, question_id, subject_id, value_text, value_choice_ids, value_bool, value_date, file_id, created_at, updated_at')
    .in('submission_id', ids).in('question_id', marked.map(q => q.id)).order('id').range(a, b)) : [],
  healthIds.length && submissions.length ? fetchAllIn<{ submission_id: string; question_id: string; subject_id: string | null; cleared_at: string }>([...submissions], (ids, a, b) => supabaseAdmin
    .from('club_form_answer_clears').select('submission_id, question_id, subject_id, cleared_at')
    .in('submission_id', ids).in('question_id', healthIds).order('id').range(a, b)) : [],
  readAllChoices(marked.filter(q => q.type === 'one_choice' || q.type === 'many_choices').map(q => q.id))]);
  return { marked, rows, clears, choices };
}

export type HealthLine = { label: string; text: string; mark: CampAnswerMark | null };
/** One child's marked health answers, in the form's order: each answered, or emptied by the family since. `shows`: the row has a Health
 *  button (something other than "no", or an answer the family changed or emptied). */
function healthLines(a: Awaited<ReturnType<typeof markedAnswers>>, submissionId: string | null, childId: string, signedUpAt: string): { lines: HealthLine[]; shows: boolean } {
  const lines: HealthLine[] = [];
  let shows = false;
  const mine = (x: { submission_id: string; question_id: string; subject_id: string | null }, q: SignupQuestion) =>
    x.submission_id === submissionId && x.question_id === q.id && (x.subject_id === childId || x.subject_id === null);
  for (const q of a.marked) {
    if (!q.health) continue;
    const x = a.rows.find(r => mine(r, q));
    const text = x ? answerWords(q, x, a.choices) : null;
    const mark = campAnswerMark(signedUpAt, x && text ? { createdAt: x.created_at, updatedAt: x.updated_at } : null, a.clears.find(c => mine(c, q))?.cleared_at ?? null);
    if (!text && !mark) continue;
    lines.push({ label: q.label, text: text ?? CAMP_SIGNUP_WORDS.record.notAnswered, mark });
    if ((mark && mark.kind !== 'answered') || (x && text && healthAnswerShows({ bool: x.value_bool, text }))) shows = true;
  }
  return { lines, shows };
}

/** The children of one camp who show "No photos": every one whose newest answer isn't Yes, or everyone when the answers can't be read.
 *  Nobody when the club asks no photo question and holds no answer. */
async function noPhotosOf(orgId: string, eventId: string, childIds: string[]): Promise<(childId: string) => boolean> {
  try {
    const { counts, answers } = await readCampPhotoAnswers(orgId, eventId, childIds);
    return id => counts && answers.get(id)?.answer !== 'yes';
  } catch (e) {
    console.error('[club-camp-instructor] the photo answers could not be read; every child is marked:', e instanceof Error ? e.message : String(e));
    return () => true;
  }
}

/** Everything the instructor's phone shows. Null while camps are held. */
export async function readInstructorHome(userId: string, orgId: string, now = new Date()): Promise<InstructorHome | null> {
  if (!campsOpen()) return null;
  const today = tournamentToday(now);
  const { lines, sessions } = await mySessions(userId, orgId, today);
  if (sessions.length === 0) {
    const all = await linesOf(userId, orgId);
    const gone = all.find(l => l.removed_at);
    return lines.length === 0 && gone ? { kind: 'removed', campName: gone.club_events?.name ?? '' } : { kind: 'none' };
  }
  const open = sessions.filter(s => s.state === 'open');
  const helpers = await readSessionHelpers(orgId, sessions.map(s => s.sessionId));
  const rosters = new Map<string, RosterChild[]>();
  if (open.length) {
    const rows = await fetchAllIn<{ id: string; session_id: string; child_id: string; signup_id: string; event_id: string }>(open.map(s => s.sessionId), (ids, a, b) => supabaseAdmin
      .from('club_camp_child_sessions').select('id, session_id, child_id, signup_id, event_id').eq('org_id', orgId).in('session_id', ids)
      .eq('state', 'accepted').order('id').range(a, b));
    const childIds = [...new Set(rows.map(r => r.child_id))];
    const signupIds = [...new Set(rows.map(r => r.signup_id))];
    const [children, signups, ticks] = await Promise.all([
      fetchAllIn<{ id: string; first_name: string; last_name: string; birth_year: number }>(childIds, (ids, a, b) => supabaseAdmin
        .from('club_camp_children').select('id, first_name, last_name, birth_year').in('id', ids).order('id').range(a, b)),
      fetchAllIn<{ id: string; contact_name: string; guardian_phone: string | null; submission_id: string | null; created_at: string }>(signupIds, (ids, a, b) => supabaseAdmin
        .from('club_camp_signups').select('id, contact_name, guardian_phone, submission_id, created_at').in('id', ids).order('id').range(a, b)),
      fetchAllIn<{ child_session_id: string }>(rows.map(r => r.id), (ids, a, b) => supabaseAdmin.from('club_camp_here')
        .select('child_session_id').in('child_session_id', ids).eq('day', today).order('child_session_id').range(a, b)),
    ]);
    const childOf = new Map(children.map(c => [c.id, c]));
    const signupOf = new Map(signups.map(s => [s.id, s]));
    const ticked = new Set(ticks.map(t => t.child_session_id));
    const byEvent = new Map<string, string[]>();
    for (const r of rows) {
      const sub = signupOf.get(r.signup_id)?.submission_id;
      if (sub) byEvent.set(r.event_id, [...new Set([...(byEvent.get(r.event_id) ?? []), sub])]);
    }
    const answersByEvent = new Map<string, Awaited<ReturnType<typeof markedAnswers>>>();
    const noPhotosIn = new Map<string, (childId: string) => boolean>();
    await Promise.all([...new Set(rows.map(r => r.event_id))].flatMap(eventId => [
      markedAnswers(eventId, byEvent.get(eventId) ?? []).then(a => { answersByEvent.set(eventId, a); }),
      noPhotosOf(orgId, eventId, [...new Set(rows.filter(r => r.event_id === eventId).map(r => r.child_id))]).then(f => { noPhotosIn.set(eventId, f); }),
    ]));
    const year = Number(today.slice(0, 4));
    for (const r of rows) {
      const c = childOf.get(r.child_id);
      const s = signupOf.get(r.signup_id);
      if (!c || !s) continue;
      const a = answersByEvent.get(r.event_id);
      const notes = (a?.marked ?? []).filter(q => !q.health).flatMap(q => {
        const x = a!.rows.find(r => r.submission_id === s.submission_id && r.question_id === q.id && (r.subject_id === c.id || r.subject_id === null));
        const text = x ? answerWords(q, x, a!.choices) : null;
        return text ? [{ label: q.label, text }] : [];
      });
      const list = rosters.get(r.session_id) ?? [];
      list.push({
        rowId: r.id, childId: c.id, name: fullName({ first: c.first_name, last: c.last_name }), age: yearsThisYear(c.birth_year, year),
        guardian: s.contact_name, phone: s.guardian_phone, health: !!a && healthLines(a, s.submission_id, c.id, s.created_at).shows,
        notes, here: ticked.has(r.id), noPhotos: noPhotosIn.get(r.event_id)?.(c.id) ?? true,
      });
      rosters.set(r.session_id, list);
    }
    for (const list of rosters.values()) list.sort((p, q) => p.name.localeCompare(q.name));
  }
  return {
    kind: 'sessions', today,
    sessions: sessions.map(s => ({ ...s, helpers: helpers.get(s.sessionId) ?? [], children: s.state === 'open' ? rosters.get(s.sessionId) ?? [] : null })),
  };
}

export type HealthOpen =
  | { kind: 'open'; answers: HealthLine[]; until: string }
  | { kind: 'unrecorded' }
  | { kind: 'refused' };

/**
 * Tap on Health: the opening is recorded first (with its audit line, one statement); only then are the child's marked health
 * answers read and sent. A child not accepted in this session, a session outside its window, or a removed line is refused.
 */
export async function openChildHealth(user: { id: string }, orgId: string, sessionId: string, childId: string, now = new Date()): Promise<HealthOpen> {
  if (!campsOpen()) return { kind: 'refused' };
  const today = tournamentToday(now);
  const at = await openSession(user.id, orgId, sessionId, today);
  if (!at || !isUuid(childId)) return { kind: 'refused' };
  const { data: row, error } = await supabaseAdmin.from('club_camp_child_sessions').select('signup_id, event_id')
    .eq('org_id', orgId).eq('session_id', sessionId).eq('child_id', childId).eq('state', 'accepted').maybeSingle();
  if (error) throw error;
  const r = row as { signup_id: string; event_id: string } | null;
  if (!r) return { kind: 'refused' };
  const { data: person } = await supabaseAdmin.from('club_helpers').select('first_name, last_name').eq('id', at.line.helper_id).maybeSingle();
  const name = person ? fullName({ first: String(person.first_name ?? ''), last: String(person.last_name ?? '') }) : '';
  const { error: recErr } = await supabaseAdmin.rpc('club_camp_health_opened', {
    p_org: orgId, p_event: r.event_id, p_signup: r.signup_id, p_child: childId, p_session: sessionId, p_user: user.id,
    p_name: name || 'Instructor', p_as: 'instructor',
  });
  if (recErr) {
    console.error('[club-camp-instructor] a health opening could not be recorded; nothing opened:', recErr.message);
    return { kind: 'unrecorded' };
  }
  const { data: s, error: signupErr } = await supabaseAdmin.from('club_camp_signups').select('submission_id, created_at').eq('id', r.signup_id).maybeSingle();
  if (signupErr) throw signupErr; // never an empty sheet for a child who has something on it
  const signup = s as { submission_id: string | null; created_at: string } | null;
  const answers = signup?.submission_id
    ? healthLines(await markedAnswers(r.event_id, [signup.submission_id]), signup.submission_id, childId, signup.created_at).lines : [];
  return { kind: 'open', answers, until: at.session.closes ?? today };
}

/** A Here tick on or off, for a day of the session up to today, inside the window. */
export async function setChildHere(user: { id: string }, orgId: string, input: { sessionId: string; rowId: string; day: string; here: boolean }, now = new Date()):
  Promise<{ ok: true } | { ok: false; status: number }> {
  if (!campsOpen()) return { ok: false, status: 404 };
  const today = tournamentToday(now);
  const at = await openSession(user.id, orgId, input.sessionId, today);
  if (!at || !isUuid(input.rowId) || !/^\d{4}-\d{2}-\d{2}$/.test(input.day)) return { ok: false, status: 404 };
  if (!hereDayAllowed(at.session.days, input.day, today)) return { ok: false, status: 409 };
  const { data: row, error } = await supabaseAdmin.from('club_camp_child_sessions').select('id')
    .eq('org_id', orgId).eq('id', input.rowId).eq('session_id', input.sessionId).eq('state', 'accepted').maybeSingle();
  if (error) throw error;
  if (!row) return { ok: false, status: 404 };
  if (input.here) {
    const { error: upErr } = await supabaseAdmin.from('club_camp_here').upsert(
      { child_session_id: input.rowId, day: input.day, org_id: orgId, set_by: user.id, set_at: now.toISOString() },
      { onConflict: 'child_session_id,day' });
    if (upErr) throw upErr;
  } else {
    const { error: delErr } = await supabaseAdmin.from('club_camp_here').delete().eq('org_id', orgId).eq('child_session_id', input.rowId).eq('day', input.day);
    if (delErr) throw delErr;
  }
  return { ok: true };
}

/** A tap on a child's name opened the guardian's phone: logged where it can be, never blocking (the phone is already on screen). */
export async function logGuardianPhone(user: { id: string }, orgId: string, sessionId: string, childId: string, now = new Date()): Promise<void> {
  if (!campsOpen()) return;
  const at = await openSession(user.id, orgId, sessionId, tournamentToday(now)).catch(() => null);
  if (!at || !isUuid(childId)) return;
  // Only a child accepted in this session (the first half's /review: the tap is the phone's word, so the line is checked here).
  const { data: row } = await supabaseAdmin.from('club_camp_child_sessions').select('id')
    .eq('org_id', orgId).eq('session_id', sessionId).eq('child_id', childId).eq('state', 'accepted').maybeSingle();
  if (!row) return;
  await writeOrgAudit(orgId, user.id, at.line.event_id, CAMP_GUARDIAN_PHONE_ACTION, { eventId: at.line.event_id, sessionId, staffId: at.line.id });
}

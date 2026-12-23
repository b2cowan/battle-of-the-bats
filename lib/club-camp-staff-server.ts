import 'server-only';
/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CAMP'S INSTRUCTORS AND HELPERS — THE CLUB'S SIDE (Board Ready Stage 7, Session 5; drawing tab 8, asks C12a, C12b, C12d, C19;
 * mig 671). The camp page's "Instructors and helpers" part and its window: put a People person on sessions as Instructor or
 * Helper, change their sessions, send an instructor's invite again, Remove.
 *
 *   · Every export asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts holds the census and the first-lines rule).
 *   · An instructor: 18 or older (the club's tick here, the person's own on accepting), with their own address in People; one
 *     email invites them as the house-league coach is (a 7-day link, the signed-in address must match, no club membership).
 *   · A helper: a name only. No invite, no sign-in, no child's information. Any age.
 *   · Each line is a People role (club_helper_roles source 'camp'), live until the person is removed or the day after their last
 *     session (People's sync ends it then: `endFinishedCampRoles`), so the document groups and the file clock count camp staff.
 *   · Remove ends an instructor's camp access at once (every instructor read checks the line). It signs nobody out (C23 as
 *     changed 2026-12-21): the person's account and any club of their own are untouched.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { campsOpen } from './camps-open';
import { writeOrgAudit } from './org-audit';
import { sendEmail, campInstructorInviteHtml } from './email';
import { generateAssistantInviteToken, hashAssistantInviteToken } from './assistant-invite-token';
import { findOrAddCampPerson, type Actor } from './club-people-server';
import { fullName, rootOf } from './club-people-model';
import { readCampSignupForm } from './club-camp-signup-server';
import { choiceWords, readAllChoices } from './club-form-server';
import {
  CAMP_INVITE_DAYS, campRoleSeat, healthAnswerShows, staffLineState, staffRoleLastDay, type CampStaffKind, type StaffLineState,
} from './club-camp-staff';
import { STAFF_WORDS as S, sessionsList } from './club-camp-staff-words';
import { CAMP_HOLDING } from './club-camp-signup';
import { tournamentToday } from './timezone';
import { isUuid } from './utils';
import type { ClubEvent } from './club-events';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';

/** The accept link of a camp instructor's invite. */
export const campInviteUrl = (rawToken: string) => `${SITE_URL}/auth/accept-camp-instructor?token=${encodeURIComponent(rawToken)}`;

export const CAMP_STAFF_ADDED_ACTION = 'camp_staff_added';
export const CAMP_STAFF_REMOVED_ACTION = 'camp_staff_removed';
export const CAMP_STAFF_SESSIONS_ACTION = 'camp_staff_sessions_changed';

export interface CampStaffLine {
  id: string;
  kind: CampStaffKind;
  personId: string;
  name: string;
  first: string;
  under18: boolean;
  sessionIds: string[];
  state: StaffLineState;
}

/** A People person the window may pick: their name, and an adult's own address to tell two of a name apart. */
// `hasEmail`: a yes or no only, so the window can say before Add that an instructor needs their own address.
export interface CampStaffPerson { id: string; name: string; first: string; email: string | null; under18: boolean; hasEmail: boolean }

export interface CampStaffRead {
  lines: CampStaffLine[];
  people: CampStaffPerson[];
  /** C19: children holding a spot with a health answer no instructor may see, until the camp starts; null after. */
  hiddenHealth: number | null;
  /** This reader may add an instructor, give one more sessions or send their invite again (owner ruling 2026-12-23: only staff
   *  who may read event health answers, `readsEventHealth`, because an instructor may see them). Helpers and Remove: anyone. */
  instructors: boolean;
}

/** Who is putting a person on a camp: the actor, and whether they may read event health answers (the route asks it). */
export type StaffActor = Actor & { readsHealth: boolean };

export type StaffOutcome<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const refuse = (status: number, error: string): StaffOutcome<never> => ({ ok: false, status, error });

type StaffRow = {
  id: string; event_id: string; helper_id: string; kind: CampStaffKind; email: string | null; accepted_at: string | null;
  invite_failed_at: string | null; expires_at: string | null; removed_at: string | null;
};
const STAFF_COLS = 'id, event_id, helper_id, kind, email, accepted_at, invite_failed_at, expires_at, removed_at';

type HelperLite = { id: string; first_name: string; last_name: string; email: string | null; under_18: boolean; joined_into: string | null };

async function readHelpers(orgId: string): Promise<HelperLite[]> {
  return fetchAll<HelperLite>((a, b) => supabaseAdmin.from('club_helpers')
    .select('id, first_name, last_name, email, under_18, joined_into').eq('org_id', orgId).order('id').range(a, b));
}

const firstOf = (h: Pick<HelperLite, 'first_name' | 'last_name'>) => h.first_name.trim() || h.last_name.trim();
const nameOf = (h: Pick<HelperLite, 'first_name' | 'last_name'>) => fullName({ first: h.first_name, last: h.last_name });

/** The camp's live staff lines with their sessions. */
async function readLines(orgId: string, eventId: string): Promise<{ rows: StaffRow[]; sessionsOf: Map<string, string[]> }> {
  const rows = await fetchAll<StaffRow>((a, b) => supabaseAdmin.from('club_camp_staff').select(STAFF_COLS)
    .eq('org_id', orgId).eq('event_id', eventId).is('removed_at', null).order('created_at').order('id').range(a, b));
  const links = rows.length ? await fetchAllIn<{ staff_id: string; session_id: string }>(rows.map(r => r.id), (ids, a, b) => supabaseAdmin
    .from('club_camp_staff_sessions').select('staff_id, session_id').in('staff_id', ids).order('staff_id').order('session_id').range(a, b)) : [];
  const sessionsOf = new Map<string, string[]>();
  for (const l of links) sessionsOf.set(l.staff_id, [...(sessionsOf.get(l.staff_id) ?? []), l.session_id]);
  return { rows, sessionsOf };
}

/** The camp page's part: its lines, the People the window picks from, and C19's count. Null while camps are held. */
export async function readCampStaff(orgId: string, event: ClubEvent, readsHealth: boolean, now = new Date()): Promise<CampStaffRead | null> {
  if (!campsOpen()) return null;
  const [{ rows, sessionsOf }, helpers, hiddenHealth] = await Promise.all([
    readLines(orgId, event.id), readHelpers(orgId), countHiddenHealth(orgId, event, tournamentToday(now)),
  ]);
  const byId = new Map(helpers.map(h => [h.id, h]));
  const order = new Map((event.camp?.sessions ?? []).map((s, i) => [s.id, i]));
  const lines = rows.map((r): CampStaffLine => {
    const h = byId.get(r.helper_id);
    return {
      id: r.id, kind: r.kind, personId: r.helper_id, name: h ? nameOf(h) : '', first: h ? firstOf(h) : '', under18: !!h?.under_18,
      sessionIds: (sessionsOf.get(r.id) ?? []).sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)),
      state: staffLineState({ kind: r.kind, acceptedAt: r.accepted_at, inviteFailedAt: r.invite_failed_at, expiresAt: r.expires_at }, now),
    };
  });
  // The window is open to anyone who opens Events, who may not open People: an adult's address shows only to tell two people
  // of one name apart, never as a list of People's emails.
  const listed = helpers.filter(h => !h.joined_into && (h.first_name.trim() || h.last_name.trim()));
  const nameCount = new Map<string, number>();
  for (const h of listed) nameCount.set(nameOf(h).toLowerCase(), (nameCount.get(nameOf(h).toLowerCase()) ?? 0) + 1);
  const people = listed
    .map(h => ({ id: h.id, name: nameOf(h), first: firstOf(h), under18: h.under_18, hasEmail: !h.under_18 && !!h.email?.trim(),
      email: !h.under_18 && (nameCount.get(nameOf(h).toLowerCase()) ?? 0) > 1 ? h.email : null }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { lines, people, hiddenHealth, instructors: readsHealth };
}

/**
 * C19: how many children holding a spot (to review, accepted or offered) in a session still running have a filled health answer,
 * not a "no", to a health question no instructor may see. Counted until the camp's first day; null from then on (the line goes).
 * A count, never a name.
 */
async function countHiddenHealth(orgId: string, event: ClubEvent, today: string): Promise<number | null> {
  const sessions = event.camp?.sessions ?? [];
  const first = sessions.flatMap(s => s.days).sort()[0];
  if (!first || today >= first) return null;
  const form = await readCampSignupForm(event.id);
  const hidden = form.questions.filter(q => q.health && !q.instructorSees);
  if (hidden.length === 0) return 0;
  const { data: cancelledRows, error: cErr } = await supabaseAdmin.from('club_event_sessions').select('id')
    .eq('event_id', event.id).not('cancelled_at', 'is', null);
  if (cErr) throw cErr;
  const cancelled = new Set((cancelledRows ?? []).map(r => String(r.id)));
  const holding = await fetchAll<{ child_id: string; signup_id: string; session_id: string }>((a, b) => supabaseAdmin
    .from('club_camp_child_sessions').select('child_id, signup_id, session_id').eq('org_id', orgId).eq('event_id', event.id)
    .in('state', [...CAMP_HOLDING]).order('id').range(a, b));
  const live = holding.filter(h => !cancelled.has(h.session_id));
  if (live.length === 0) return 0;
  const signupIds = [...new Set(live.map(h => h.signup_id))];
  const signups = await fetchAllIn<{ id: string; submission_id: string | null }>(signupIds, (ids, a, b) => supabaseAdmin
    .from('club_camp_signups').select('id, submission_id').in('id', ids).order('id').range(a, b));
  const submissionOf = new Map(signups.filter(s => s.submission_id).map(s => [s.id, s.submission_id!]));
  const subs = [...new Set(submissionOf.values())];
  if (subs.length === 0) return 0;
  const answers = await fetchAllIn<{ submission_id: string; question_id: string; subject_id: string | null; value_text: string | null;
    value_bool: boolean | null; value_choice_ids: string[] | null }>(subs, (ids, a, b) => supabaseAdmin.from('club_form_answers')
    .select('submission_id, question_id, subject_id, value_text, value_bool, value_choice_ids').in('submission_id', ids)
    .in('question_id', hidden.map(q => q.id)).order('id').range(a, b));
  const choicesOf = await readAllChoices(hidden.filter(q => q.type === 'one_choice' || q.type === 'many_choices').map(q => q.id));
  const qOf = new Map(hidden.map(q => [q.id, q]));
  const shows = (r: (typeof answers)[number]) => healthAnswerShows({
    bool: r.value_bool,
    text: r.value_choice_ids ? choiceWords(qOf.get(r.question_id)!.type, r.value_choice_ids, choicesOf.get(r.question_id)) : r.value_text,
  });
  // A per-child answer names its child; a once-per-sign-up answer stands for every child on that sign-up.
  const childHit = new Set<string>();
  const onceHit = new Set<string>();
  for (const r of answers) {
    if (!shows(r)) continue;
    if (r.subject_id) childHit.add(r.subject_id);
    else onceHit.add(r.submission_id);
  }
  const children = new Set<string>();
  for (const h of live) {
    const sub = submissionOf.get(h.signup_id);
    if (childHit.has(h.child_id) || (sub && onceHit.has(sub))) children.add(h.child_id);
  }
  return children.size;
}

// ─── The People role ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Write (or refresh) a staff line's People role: "Camp instructor" / "Camp helper", the camp's name and its sessions. */
async function writeRole(orgId: string, actor: Actor | null, row: { id: string; helper_id: string; kind: CampStaffKind },
  event: ClubEvent, sessionIds: readonly string[]): Promise<void> {
  const sessions = (event.camp?.sessions ?? []).filter(s => sessionIds.includes(s.id));
  const label = row.kind === 'instructor' ? 'Camp instructor' : 'Camp helper';
  const team = event.name.slice(0, 120);
  const season = sessionsList(sessions.map(s => s.name)).slice(0, 120) || null;
  const last = staffRoleLastDay(sessions.map(s => s.days));
  const ended = last && tournamentToday(new Date()) > last ? `${last}T17:00:00.000Z` : null;
  const now = new Date().toISOString();
  const { data: have, error } = await supabaseAdmin.from('club_helper_roles').select('id, started_at')
    .eq('org_id', orgId).eq('source', 'camp').eq('source_key', row.id).maybeSingle();
  if (error) throw error;
  if (have) {
    const startedAt = String((have as { started_at: string }).started_at);
    const { error: upErr } = await supabaseAdmin.from('club_helper_roles').update({
      role_label: label, team_label: team, season_label: season, updated_at: now,
      ended_at: ended && ended < startedAt ? startedAt : ended,
    }).eq('org_id', orgId).eq('id', (have as { id: string }).id);
    if (upErr) throw upErr;
    return;
  }
  const { error: insErr } = await supabaseAdmin.from('club_helper_roles').insert({
    org_id: orgId, helper_id: row.helper_id, source: 'camp', source_key: row.id, seat: campRoleSeat(row.kind),
    role_label: label, team_label: team, season_label: season, created_by: actor?.userId ?? null,
    added_by_name: actor?.name.slice(0, 120) ?? null,
  });
  if (insErr && insErr.code !== '23505') throw insErr;
}

async function endRole(orgId: string, staffId: string, at: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_helper_roles').update({ ended_at: at, updated_at: at })
    .eq('org_id', orgId).eq('source', 'camp').eq('source_key', staffId).is('ended_at', null);
  if (error) throw error;
}

// ─── The invite ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** A fresh 7-day invite on a live, not-yet-accepted instructor line, emailed. False when the send failed (the line says so). */
async function issueInvite(org: { id: string; name: string }, event: ClubEvent, staffId: string, actorId: string): Promise<boolean> {
  const token = generateAssistantInviteToken();
  const now = new Date();
  const expires = new Date(now.getTime() + CAMP_INVITE_DAYS * 24 * 60 * 60 * 1000);
  const { data, error } = await supabaseAdmin.from('club_camp_staff').update({
    token_hash: hashAssistantInviteToken(token), invited_at: now.toISOString(), expires_at: expires.toISOString(),
    invited_by: actorId, invite_failed_at: null, updated_at: now.toISOString(),
  }).eq('org_id', org.id).eq('id', staffId).eq('kind', 'instructor').is('removed_at', null).is('accepted_at', null).select('email');
  if (error) throw error;
  const email = ((data ?? [])[0] as { email: string | null } | undefined)?.email;
  if (!email) return false;
  const sessionIds = (await supabaseAdmin.from('club_camp_staff_sessions').select('session_id').eq('staff_id', staffId)).data ?? [];
  const names = (event.camp?.sessions ?? []).filter(s => sessionIds.some(x => x.session_id === s.id)).map(s => s.name);
  let ok = false;
  try {
    const result = await sendEmail(email, S.mail.subject(org.name, event.name), campInstructorInviteHtml({
      clubName: org.name, campName: event.name, sessions: sessionsList(names), invitedEmail: email, inviteUrl: campInviteUrl(token),
    }), { kind: 'camp_instructor_invite', orgId: org.id });
    ok = result.status !== 'provider_error';
  } catch (err) {
    console.error('[club-camp-staff] an instructor invite did not send:', err instanceof Error ? err.message : String(err));
  }
  if (!ok) {
    const { error: markErr } = await supabaseAdmin.from('club_camp_staff').update({ invite_failed_at: new Date().toISOString() })
      .eq('org_id', org.id).eq('id', staffId);
    if (markErr) console.error('[club-camp-staff] the invite outcome was not recorded:', markErr.message);
  }
  return ok;
}

// ─── The club's presses ──────────────────────────────────────────────────────────────────────────────────────────────

export interface AddStaffInput {
  kind: CampStaffKind;
  /** A person already in People… */
  personId?: string | null;
  /** …or one added here ("Add them here"). */
  add?: { first?: string; last?: string; email?: string; under18?: boolean } | null;
  sessionIds: string[];
}

const sessionsValid = (event: ClubEvent, ids: readonly string[]) => {
  const own = new Set((event.camp?.sessions ?? []).map(s => s.id));
  const clean = [...new Set(ids.filter(id => isUuid(id) && own.has(id)))];
  return clean.length > 0 && clean.length === new Set(ids).size ? clean : null;
};

/** Put a person on the camp (the window's Add). An instructor is invited by one email; a helper gets nothing. */
export async function addCampStaff(actor: StaffActor, org: { id: string; name: string }, event: ClubEvent, input: AddStaffInput):
  Promise<StaffOutcome<{ line: CampStaffLine; mailed: boolean | null }>> {
  if (!campsOpen()) return refuse(404, S.say.gone);
  if (input.kind !== 'instructor' && input.kind !== 'helper') return refuse(400, S.say.failed);
  if (input.kind === 'instructor' && !actor.readsHealth) return refuse(403, S.say.instructorHealthOnly);
  const sessionIds = sessionsValid(event, input.sessionIds ?? []);
  if (!sessionIds) return refuse(400, S.say.noSessions);

  let personId: string;
  if (input.personId) {
    if (!isUuid(input.personId)) return refuse(400, S.say.noPerson);
    const helpers = await readHelpers(org.id);
    const byId = new Map(helpers.map(h => [h.id, { id: h.id, joinedInto: h.joined_into }]));
    if (!byId.has(input.personId)) return refuse(404, S.say.gone);
    personId = rootOf(input.personId, byId);
  } else if (input.add) {
    const a = input.add;
    if (!(a.first ?? '').trim() || !(a.last ?? '').trim()) return refuse(400, S.say.noName);
    if (input.kind === 'instructor' && a.under18) return refuse(400, S.say.under18);
    const made = await findOrAddCampPerson(actor, a);
    if (!made.ok) return refuse(made.status, made.code === 'bad_email' ? S.say.badEmail : made.code === 'no_email' ? S.say.noEmail : made.code === 'no_name' ? S.say.noName : S.say.failed);
    personId = made.value.personId;
  } else return refuse(400, S.say.noPerson);

  const { data: hRow, error: hErr } = await supabaseAdmin.from('club_helpers').select('id, first_name, last_name, email, under_18')
    .eq('org_id', org.id).eq('id', personId).maybeSingle();
  if (hErr) throw hErr;
  const h = hRow as HelperLite | null;
  if (!h) return refuse(404, S.say.gone);
  if (input.kind === 'instructor') {
    if (h.under_18) return refuse(400, S.say.under18);
    if (!h.email) return refuse(400, S.say.noOwnEmail);
  }
  // No club-side age statement (owner 2026-12-22): the instructor's own "I am 18 or older" on accepting is the record, and
  // People's Under 18 tick above is the club-side guard. `club_age_by`/`club_age_at` are no longer written (mig 672).
  const { data: made, error: insErr } = await supabaseAdmin.from('club_camp_staff').insert({
    org_id: org.id, event_id: event.id, helper_id: personId, kind: input.kind, added_by: actor.userId,
    ...(input.kind === 'instructor' ? { email: h.email } : {}),
  }).select(STAFF_COLS).single();
  if (insErr?.code === '23505') return refuse(409, S.say.already(nameOf(h)));
  if (insErr || !made) throw insErr;
  const row = made as StaffRow;
  const { error: linkErr } = await supabaseAdmin.from('club_camp_staff_sessions')
    .insert(sessionIds.map(session_id => ({ staff_id: row.id, session_id, org_id: org.id })));
  if (linkErr) {
    await supabaseAdmin.from('club_camp_staff').delete().eq('org_id', org.id).eq('id', row.id);
    throw linkErr;
  }
  await writeRole(org.id, actor, row, event, sessionIds);
  await writeOrgAudit(org.id, actor.userId, event.id, CAMP_STAFF_ADDED_ACTION, { eventId: event.id, staffId: row.id, kind: input.kind, sessions: sessionIds.length });
  const mailed = input.kind === 'instructor' ? await issueInvite(org, event, row.id, actor.userId) : null;
  const now = new Date();
  const fresh = (await supabaseAdmin.from('club_camp_staff').select(STAFF_COLS).eq('id', row.id).maybeSingle()).data as StaffRow | null ?? row;
  return { ok: true, value: { mailed, line: {
    id: row.id, kind: row.kind, personId, name: nameOf(h), first: firstOf(h), under18: h.under_18, sessionIds,
    state: staffLineState({ kind: fresh.kind, acceptedAt: fresh.accepted_at, inviteFailedAt: fresh.invite_failed_at, expiresAt: fresh.expires_at }, now),
  } } };
}

async function liveLine(orgId: string, eventId: string, staffId: string): Promise<StaffRow | null> {
  if (!isUuid(staffId)) return null;
  const { data, error } = await supabaseAdmin.from('club_camp_staff').select(STAFF_COLS)
    .eq('org_id', orgId).eq('event_id', eventId).eq('id', staffId).is('removed_at', null).maybeSingle();
  if (error) throw error;
  return data as StaffRow | null;
}

/** Change a line's sessions (the window opened from the row). The People role's words follow. */
export async function changeCampStaffSessions(actor: StaffActor, event: ClubEvent, staffId: string, ids: string[]): Promise<StaffOutcome<{ sessionIds: string[] }>> {
  if (!campsOpen()) return refuse(404, S.say.gone);
  const row = await liveLine(actor.orgId, event.id, staffId);
  if (!row) return refuse(404, S.say.gone);
  const sessionIds = sessionsValid(event, ids ?? []);
  if (!sessionIds) return refuse(400, S.say.noSessions);
  const { data: have, error } = await supabaseAdmin.from('club_camp_staff_sessions').select('session_id').eq('staff_id', row.id);
  if (error) throw error;
  const had = new Set((have ?? []).map(r => String(r.session_id)));
  const add = sessionIds.filter(id => !had.has(id));
  const drop = [...had].filter(id => !sessionIds.includes(id));
  // A session added to an instructor opens more children to them: only a health reader (owner ruling 2026-12-23). Taking
  // sessions away, and any change to a helper, stays open to anyone who opens Events.
  if (add.length && row.kind === 'instructor' && !actor.readsHealth) return refuse(403, S.say.instructorHealthOnly);
  if (add.length) {
    const { error: aErr } = await supabaseAdmin.from('club_camp_staff_sessions').upsert(
      add.map(session_id => ({ staff_id: row.id, session_id, org_id: actor.orgId })), { onConflict: 'staff_id,session_id', ignoreDuplicates: true });
    if (aErr) throw aErr;
  }
  if (drop.length) {
    const { error: dErr } = await supabaseAdmin.from('club_camp_staff_sessions').delete().eq('staff_id', row.id).in('session_id', drop);
    if (dErr) throw dErr;
  }
  await writeRole(actor.orgId, actor, row, event, sessionIds);
  if (add.length || drop.length) await writeOrgAudit(actor.orgId, actor.userId, event.id, CAMP_STAFF_SESSIONS_ACTION, { eventId: event.id, staffId: row.id, kind: row.kind, sessions: sessionIds.length });
  return { ok: true, value: { sessionIds } };
}

/** Send an instructor who hasn't signed in yet a fresh 7-day invite. */
export async function resendCampInvite(actor: StaffActor, org: { id: string; name: string }, event: ClubEvent, staffId: string): Promise<StaffOutcome<{ mailed: boolean }>> {
  if (!campsOpen()) return refuse(404, S.say.gone);
  if (!actor.readsHealth) return refuse(403, S.say.instructorHealthOnly);
  const row = await liveLine(org.id, event.id, staffId);
  if (!row) return refuse(404, S.say.gone);
  if (row.kind !== 'instructor' || row.accepted_at) return refuse(409, S.say.notAccepted);
  return { ok: true, value: { mailed: await issueInvite(org, event, row.id, actor.userId) } };
}

/** Remove: the line ends (an instructor's camp access with it, at once; nobody is signed out) and the People role ends today. */
export async function removeCampStaff(actor: Actor, event: ClubEvent, staffId: string): Promise<StaffOutcome<{ removed: true }>> {
  if (!campsOpen()) return refuse(404, S.say.gone);
  const row = await liveLine(actor.orgId, event.id, staffId);
  if (!row) return refuse(404, S.say.gone);
  const at = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_camp_staff').update({ removed_at: at, removed_by: actor.userId, token_hash: null, updated_at: at })
    .eq('org_id', actor.orgId).eq('id', row.id).is('removed_at', null).select('id');
  if (error) throw error;
  if (!data?.length) return refuse(404, S.say.gone);
  await endRole(actor.orgId, row.id, at);
  await writeOrgAudit(actor.orgId, actor.userId, event.id, CAMP_STAFF_REMOVED_ACTION, { eventId: event.id, staffId: row.id, kind: row.kind });
  return { ok: true, value: { removed: true } };
}

/** The helpers on these sessions, by name (the instructor's roster lists them; club staff see them on the camp page). */
export async function readSessionHelpers(orgId: string, sessionIds: readonly string[]): Promise<Map<string, string[]>> {
  if (!campsOpen()) return new Map();
  const out = new Map<string, string[]>();
  if (sessionIds.length === 0) return out;
  const links = await fetchAllIn<{ session_id: string; club_camp_staff: { kind: string; removed_at: string | null; helper_id: string } | null }>(
    [...sessionIds], (ids, a, b) => supabaseAdmin.from('club_camp_staff_sessions')
      .select('session_id, club_camp_staff(kind, removed_at, helper_id)').eq('org_id', orgId).in('session_id', ids)
      .order('session_id').order('staff_id').range(a, b));
  const helperIds = [...new Set(links.filter(l => l.club_camp_staff?.kind === 'helper' && !l.club_camp_staff.removed_at).map(l => l.club_camp_staff!.helper_id))];
  if (helperIds.length === 0) return out;
  const helpers = await fetchAllIn<{ id: string; first_name: string; last_name: string }>(helperIds, (ids, a, b) => supabaseAdmin
    .from('club_helpers').select('id, first_name, last_name').in('id', ids).order('id').range(a, b));
  const name = new Map(helpers.map(h => [h.id, nameOf(h)]));
  for (const l of links) {
    const st = l.club_camp_staff;
    if (!st || st.kind !== 'helper' || st.removed_at) continue;
    const n = name.get(st.helper_id);
    if (n) out.set(l.session_id, [...(out.get(l.session_id) ?? []), n].sort((a, b) => a.localeCompare(b)));
  }
  return out;
}

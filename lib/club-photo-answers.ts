import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import {
  PHOTO_QUESTION_VERSION, PHOTO_WRITTEN_NO_VERSION, photoWordsShown, photoWrittenNoTick, type PhotoQuestionDoor,
} from './club-photo-words';
import { photoQuestionContact, readPhotoQuestionContact } from './club-photos';
import { clubPhotosOn } from './club-photos-switch';
import { liveRow, type FamilyRow } from './club-form-family';
import { getOrgMemberDisplayNames } from './db';
import { isValidEmail } from './auth-errors';
import { cleanNamePart, playerName } from './coach-roster-name';
import { chunked, fetchAll, fetchAllIn } from './supabase-paging';
import { isCalendarDate, orgDayKey, tournamentToday } from './timezone';
import { isUuid, registrationReference } from './utils';
import type { ClubAnswerHow } from './club-photo-words';

/**
 * THE PHOTO ANSWERS (Club Website Stage 3, Session 3B; mig 559 `photo_answers`). The only module that reads or writes a
 * family's photo answer.
 *
 * ⚠ NO COACH ROUTE OR COACH SCREEN IMPORTS THIS MODULE, directly or through another (`tests/unit/club-photos-guard.test.ts`).
 *   A coach never learns an answer, which player holds a photo back, or why: on a two-player photo any cause names the family.
 *   The tryout's answer never reaches the evaluators' scorecards either (/legal MUST-FIX 1). Who may read answers by name:
 *   owners, admins and the News and Photos holder (Q5). Who may RECORD one for a family: owners and admins only (/legal S2).
 *   The callers check that; this module does not know who is asking.
 *   A CAMP child's answer (Board Ready Stage 7, owner 2026-12-30): everyone who opens Events reads it on the sign-up window and may
 *   record a No; a Yes is an owner's or admin's. The camp's instructor learns only "No photos" (lib/club-camp-instructor-server.ts).
 *
 * Append-only: a change or a withdrawal is a new row; the database refuses an UPDATE. The current answer is the subject's
 * latest row. A roster place's answer is read through `photo_effective_answer` (the latest row of its own and its source
 * tryout's, the tryout counting only for the same team and season, P3/R1), at query time, never copied. A club record for
 * a roster place that came from this season's tryout is stored ON THE TRYOUT by the database (so undoing an acceptance
 * never loses it) — read a roster place's history through both, never by its own rows alone.
 */

export type PhotoAnswer = 'yes' | 'no';

export type PhotoAnswerSubject =
  | { leagueRegistrationId: string }
  | { tryoutRegistrationId: string }
  | { rosterPlayerId: string }
  /** Board Ready Stage 7 Session 3 (mig 666): a camp child, answered on the camp form; deleted with the child (O4). */
  | { campChildId: string };

/** A family's own answer keeps no email: the sign-up already holds it (Privacy 2026-12-01: only a WRITTEN answer keeps one). */
export type FamilyAnswerRecord = { by: 'family' };
export type ClubAnswerRecord = {
  by: 'club'; userId: string; writtenGuardianName: string; writtenOn: string /* YYYY-MM-DD */; guardianEmail: string | null;
};
export type PhotoAnswerRecord = FamilyAnswerRecord | ClubAnswerRecord;

/** A roster place is answered only by the club, recording what the family wrote (R1, R3); the database refuses a family row. */
type SubjectAndRecord =
  | { subject: { leagueRegistrationId: string } | { tryoutRegistrationId: string } | { campChildId: string }; record: PhotoAnswerRecord }
  | { subject: { rosterPlayerId: string }; record: ClubAnswerRecord };

/** The columns' limits, so a long or blank value is fixed here instead of failing the insert's CHECK. */
const clip = (v: string | null, max: number): string | null => {
  const t = v?.trim() ?? '';
  return t ? t.slice(0, max) : null;
};

function subjectColumns(subject: PhotoAnswerSubject) {
  return {
    league_registration_id: 'leagueRegistrationId' in subject ? subject.leagueRegistrationId : null,
    tryout_registration_id: 'tryoutRegistrationId' in subject ? subject.tryoutRegistrationId : null,
    roster_player_id: 'rosterPlayerId' in subject ? subject.rosterPlayerId : null,
    ...('campChildId' in subject ? { camp_child_id: subject.campChildId } : {}),
  };
}

/** Write one answer as a new row, with the fixed words' version and the exact sentence shown. */
export async function appendPhotoAnswer(input: SubjectAndRecord & {
  orgId: string;
  answer: PhotoAnswer;
  club: string;
  door: PhotoQuestionDoor;
}): Promise<{ ok: true; id: string } | { ok: false }> {
  const { record } = input;
  const writtenName = record.by === 'club' ? clip(record.writtenGuardianName, 200) : null;
  if (record.by === 'club' && !writtenName) return { ok: false }; // a written answer names who wrote it
  const { data, error } = await supabaseAdmin.from('photo_answers').insert({
    org_id: input.orgId,
    ...subjectColumns(input.subject),
    answer: input.answer,
    words_version: PHOTO_QUESTION_VERSION,
    words_shown: photoWordsShown(input.club, input.door),
    recorded_by_kind: record.by,
    recorded_by_user_id: record.by === 'club' ? record.userId : null,
    written_guardian_name: writtenName,
    written_on: record.by === 'club' ? record.writtenOn : null,
    guardian_email: record.by === 'club' ? clip(record.guardianEmail, 320) : null,
  }).select('id').single();
  if (error || !data) {
    console.error('[club-photo-answers] append failed:', error?.message ?? 'no row');
    return { ok: false };
  }
  return { ok: true, id: data.id as string };
}

/** A family's pick as a request carries it: 'yes', 'no', or null for anything else (a blank, which is never written). */
export const photoPickIn = (v: unknown): PhotoAnswer | null => (v === 'yes' || v === 'no' ? v : null);

/**
 * THE ONE WAY A FAMILY'S OWN ANSWER IS WRITTEN (Session 3C: both forms and Your sign-up), each a new row. It asks itself
 * whether the club asks the question (`photoQuestionContact`), so no caller can write one the club doesn't ask: 'closed'
 * then, and nothing is written. Fail-closed: a row that fails is logged and left blank, and a blank counts as No, so a
 * failure can only ever hold a photo back. Never throws: a form's sign-up already stands.
 */
export async function appendFamilyPhotoAnswers(orgId: string, club: string, rows: {
  subject: { leagueRegistrationId: string } | { tryoutRegistrationId: string } | { campChildId: string };
  answer: PhotoAnswer;
  door: PhotoQuestionDoor;
}[]): Promise<'saved' | 'closed' | 'failed'> {
  if (rows.length === 0) return 'saved';
  if ((await photoQuestionContact(orgId).catch(() => null)) === null) return 'closed';
  const done = await Promise.all(rows.map(r => appendPhotoAnswer({
    orgId, club, subject: r.subject, answer: r.answer, door: r.door, record: { by: 'family' },
  }).catch(() => ({ ok: false as const }))));
  return done.every(d => d.ok) ? 'saved' : 'failed';
}

/** A house league sign-up's current answer, as Your sign-up shows it to the family who made it. */
type SignupPhotoAnswer = { answer: PhotoAnswer; by: 'family' | 'club'; on: string /* YYYY-MM-DD, the club's day */ };

/**
 * The current answer of each house league sign-up (its latest row), for the family's own Your sign-up page (Session 3C, P4).
 * Absent from the map = no answer yet (counts as No). Throws on a failed read: the page then shows no Photos block rather
 * than a wrong one.
 */
async function signupPhotoAnswers(orgId: string, leagueRegistrationIds: string[], timeZone?: string): Promise<Map<string, SignupPhotoAnswer>> {
  const out = new Map<string, SignupPhotoAnswer>();
  if (leagueRegistrationIds.length === 0) return out;
  const { data, error } = await supabaseAdmin
    .from('photo_answers')
    .select('league_registration_id, answer, recorded_by_kind, created_at')
    .eq('org_id', orgId)
    .in('league_registration_id', leagueRegistrationIds)
    .order('seq', { ascending: false });
  if (error) throw new Error(`photo_answers: ${error.message}`);
  for (const r of data ?? []) {
    const id = r.league_registration_id as string;
    if (out.has(id) || (r.answer !== 'yes' && r.answer !== 'no')) continue; // the first row per sign-up is its latest
    out.set(id, { answer: r.answer, by: r.recorded_by_kind === 'club' ? 'club' : 'family', on: orgDayKey(r.created_at as string, timeZone) });
  }
  return out;
}

/** Your sign-up's Photos block (Session 3C, drawing tab 4): one row per child still on the sign-up. `season`, or the camp it is for. */
export type YourSignupPhotos = {
  /** The families' email the saved line names. */
  email: string;
  about: { season: string } | { camp: string };
  children: { child: string /* the registration code */; name: string; answer: PhotoAnswer | null; by: 'family' | 'club' | null; on: string | null /* YYYY-MM-DD */ }[];
};

/**
 * What Your sign-up shows of the photo answers, for a link already opened (both pages). Null when the club doesn't ask the
 * question, when no child is still on the sign-up, and on any failure: the page around it never breaks for it, and the
 * block is left out rather than shown wrong. `timeZone` is the club's (the answer's day reads on its clock); Toronto's when none is given.
 */
export async function yourSignupPhotos(
  orgId: string,
  seasonName: string,
  rows: readonly Pick<FamilyRow, 'id' | 'status' | 'player_first_name'>[],
  timeZone?: string,
): Promise<YourSignupPhotos | null> {
  if (!clubPhotosOn()) return null; // the switch off: no question, so no read
  try {
    const live = rows.filter(liveRow);
    if (live.length === 0) return null;
    const [email, answers] = await Promise.all([photoQuestionContact(orgId), signupPhotoAnswers(orgId, live.map(r => r.id), timeZone)]);
    if (email === null) return null;
    return {
      email, about: { season: seasonName },
      children: live.map(r => {
        const a = answers.get(r.id);
        return { child: registrationReference(r.id), name: r.player_first_name, answer: a?.answer ?? null, by: a?.by ?? null, on: a?.on ?? null };
      }),
    };
  } catch (e) {
    console.error('[club-photo-answers] Your sign-up photos could not be read (block left out):', e instanceof Error ? e.message : String(e));
    return null;
  }
}

/** A roster place's effective answer: 'yes', 'no', or null (blank, which counts as No). */
export async function effectivePhotoAnswer(rosterPlayerId: string): Promise<PhotoAnswer | null> {
  const { data, error } = await supabaseAdmin.rpc('photo_effective_answer', { p_roster_player_id: rosterPlayerId });
  if (error) throw new Error(`photo_effective_answer: ${error.message}`);
  return data === 'yes' || data === 'no' ? data : null;
}

// ── The club's side (Session 3E): the Answers list, a player's history, and recording a written answer or change ─────────
// ⚠ Read by name only on the club's Photos screens (owners, admins, the News and Photos holder — Q5). Recording is owners and
//   admins only (/legal S2): the routes check who asks. The roster only (R2, and the 3C switch-on gate: a tryout applicant is
//   never listed, so a coach who also holds News and Photos never sees a tryout answer while the team is being picked).

/** A roster place as the photo screens read it: the whole team that season, call-ups included (W1). */
export interface PhotoRosterPlace {
  id: string;
  name: string;
  first: string;
  callUp: boolean;
  /** Marked as having left the team (inactive): a photo's subjects keep holding, and the window says so (3F-2). */
  left: boolean;
}

type PlaceRow = { id: string; player_first_name: string; player_last_name: string | null; status: string };
const PLACE_COLUMNS = 'id, player_first_name, player_last_name, status';
type AnswerRow = {
  id: string; seq: number; roster_player_id: string | null; tryout_registration_id: string | null; child_id: string | null; answer: PhotoAnswer;
  recorded_by_kind: 'family' | 'club'; recorded_by_user_id: string | null; written_guardian_name: string | null;
  written_on: string | null; guardian_email: string | null; created_at: string;
};
const ANSWER_COLUMNS = 'id, seq, roster_player_id, tryout_registration_id, child_id, answer, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on, guardian_email, created_at';

const nameOf = (p: Pick<PlaceRow, 'player_first_name' | 'player_last_name'>) =>
  playerName({ playerFirstName: p.player_first_name, playerLastName: p.player_last_name ?? '' });

/** Roster rows as the photo screens read them, alphabetical (the drawing's order). */
const asPlaces = (rows: readonly PlaceRow[]): PhotoRosterPlace[] => rows
  .map(p => ({ id: p.id, name: nameOf(p), first: cleanNamePart(p.player_first_name), callUp: p.status === 'callup', left: p.status === 'inactive' }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { sensitivity: 'base' }));

/** The team's roster that season, call-ups included. */
export async function photoRoster(orgId: string, teamId: string, programYearId: string): Promise<PhotoRosterPlace[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select(PLACE_COLUMNS)
    .eq('org_id', orgId).eq('team_id', teamId).eq('program_year_id', programYearId)
    .in('status', ['active', 'callup']);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  return asPlaces((data ?? []) as PlaceRow[]);
}

/** Roster places by id, any status: a photo's subjects keep holding after a player leaves. */
export async function photoPlacesById(orgId: string, ids: readonly string[]): Promise<PhotoRosterPlace[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select(PLACE_COLUMNS)
    .eq('org_id', orgId).in('id', [...new Set(ids)]);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  return asPlaces((data ?? []) as PlaceRow[]);
}

/** One season of one team, as the counts are keyed. */
export const photoSeasonKey = (teamId: string, programYearId: string): string => `${teamId}|${programYearId}`;

/**
 * How many players on each team's roster that season have no answer on file (A2's pill, k2's warn line), for as many teams
 * as asked in one pass: the club's screens ask about every team at once. Keyed by `photoSeasonKey`; counts only.
 */
export async function noAnswerCounts(
  orgId: string, seasons: ReadonlyArray<{ teamId: string; programYearId: string }>,
): Promise<Map<string, number>> {
  const out = new Map<string, number>(seasons.map(s => [photoSeasonKey(s.teamId, s.programYearId), 0]));
  if (seasons.length === 0) return out;
  const roster = await fetchAllIn<{ id: string; team_id: string; program_year_id: string }>(
    seasons.map(s => s.programYearId),
    (ids, from, to) => supabaseAdmin.from('rep_roster_players').select('id, team_id, program_year_id')
      .eq('org_id', orgId).in('program_year_id', ids).in('status', ['active', 'callup']).order('id').range(from, to),
  );
  const wanted = roster.filter(p => out.has(photoSeasonKey(p.team_id, p.program_year_id)));
  // In slices: a whole club's roster ids would overflow one request's address.
  await Promise.all(chunked(wanted).map(async slice => {
    const { rows } = await answersForPlaces(orgId, slice);
    for (const p of slice) {
      if (rows.get(p.id)?.length) continue;
      const key = photoSeasonKey(p.team_id, p.program_year_id);
      out.set(key, (out.get(key) ?? 0) + 1);
    }
  }));
  return out;
}

/**
 * Every answer row that speaks for each roster place, NEWEST FIRST: its own rows and its source tryout's (only a tryout for
 * the same team and season counts, P3/R1) — the same two sources `photo_effective_answer` reads, so the list and the rule
 * cannot disagree. Also which places came from such a tryout (the "No answer from the tryout" line, A4).
 */
async function answersForPlaces(orgId: string, places: readonly { id: string }[], timeZone?: string): Promise<{
  rows: Map<string, AnswerRow[]>; fromTryout: Map<string, { tryoutId: string; on: string }>;
}> {
  const rows = new Map<string, AnswerRow[]>(places.map(p => [p.id, []]));
  const fromTryout = new Map<string, { tryoutId: string; on: string }>();
  if (places.length === 0) return { rows, fromTryout };
  const ids = places.map(p => p.id);
  const { data: placeRows, error: placeError } = await supabaseAdmin
    .from('rep_roster_players')
    .select('id, team_id, program_year_id, tryout_registration_id')
    .eq('org_id', orgId).in('id', ids);
  if (placeError) throw new Error(`rep_roster_players: ${placeError.message}`);
  const tryoutIds = [...new Set((placeRows ?? []).map(p => p.tryout_registration_id as string | null).filter((t): t is string => !!t))];
  const { data: tryouts, error: tryoutError } = tryoutIds.length
    ? await supabaseAdmin.from('rep_tryout_registrations').select('id, team_id, program_year_id, submitted_at').eq('org_id', orgId).in('id', tryoutIds)
    : { data: [], error: null };
  if (tryoutError) throw new Error(`rep_tryout_registrations: ${tryoutError.message}`);
  const tryoutOf = new Map((tryouts ?? []).map(t => [t.id as string, t as { id: string; team_id: string; program_year_id: string; submitted_at: string }]));
  const placeOfTryout = new Map<string, string>();
  for (const p of placeRows ?? []) {
    const t = p.tryout_registration_id ? tryoutOf.get(p.tryout_registration_id as string) : undefined;
    if (t && t.team_id === p.team_id && t.program_year_id === p.program_year_id) {
      fromTryout.set(p.id as string, { tryoutId: t.id, on: orgDayKey(t.submitted_at, timeZone) });
      placeOfTryout.set(t.id, p.id as string);
    }
  }
  const [own, viaTryout] = await Promise.all([
    supabaseAdmin.from('photo_answers').select(ANSWER_COLUMNS).eq('org_id', orgId).in('roster_player_id', ids),
    placeOfTryout.size
      ? supabaseAdmin.from('photo_answers').select(ANSWER_COLUMNS).eq('org_id', orgId).in('tryout_registration_id', [...placeOfTryout.keys()])
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (own.error) throw new Error(`photo_answers: ${own.error.message}`);
  if (viaTryout.error) throw new Error(`photo_answers: ${viaTryout.error.message}`);
  for (const r of (own.data ?? []) as AnswerRow[]) rows.get(r.roster_player_id!)?.push(r);
  for (const r of (viaTryout.data ?? []) as AnswerRow[]) {
    const place = placeOfTryout.get(r.tryout_registration_id!);
    if (place) rows.get(place)?.push(r);
  }
  for (const list of rows.values()) list.sort((a, b) => b.seq - a.seq);
  return { rows, fromTryout };
}

/** The day an answer was given: a written answer's own date, else the day it was made (the club's day). */
const answerDay = (r: AnswerRow, timeZone?: string): string => (r.recorded_by_kind === 'club' && r.written_on ? r.written_on : orgDayKey(r.created_at, timeZone));

/** How a row came (A1): the tryout form, or the club recording a first answer or a change. */
function howOf(r: AnswerRow, hadEarlier: boolean, names: Record<string, string>): ClubAnswerHow {
  if (r.recorded_by_kind === 'family') return { kind: 'tryout_form' };
  const by = (r.recorded_by_user_id && names[r.recorded_by_user_id]) || 'the club';
  return hadEarlier ? { kind: 'changed', by } : { kind: 'recorded', by };
}

/** A no-answer place's one line (A4): only what the record backs. */
function blankHow(place: Pick<PhotoRosterPlace, 'callUp'>, cameFromTryout: boolean): ClubAnswerHow {
  if (place.callUp) return { kind: 'call_up' };
  return cameFromTryout ? { kind: 'left_blank' } : { kind: 'no_tryout' };
}

export interface RosterPhotoAnswer extends PhotoRosterPlace {
  answer: PhotoAnswer | null;
  /** YYYY-MM-DD; null with no answer. */
  on: string | null;
  how: ClubAnswerHow;
}

async function recorderNames(orgId: string, rows: Iterable<AnswerRow[]>): Promise<Record<string, string>> {
  const users = new Set<string>();
  for (const list of rows) for (const r of list) if (r.recorded_by_user_id) users.add(r.recorded_by_user_id);
  return users.size ? getOrgMemberDisplayNames(orgId, [...users]) : {};
}

/** The current answer of each roster place, with how it came. Throws on a failed read (the page shows its load error). */
export async function rosterPhotoAnswers(orgId: string, places: readonly PhotoRosterPlace[], timeZone?: string): Promise<RosterPhotoAnswer[]> {
  const { rows, fromTryout } = await answersForPlaces(orgId, places, timeZone);
  const names = await recorderNames(orgId, rows.values());
  return places.map(p => {
    const list = rows.get(p.id) ?? [];
    const latest = list[0];
    if (!latest) return { ...p, answer: null, on: null, how: blankHow(p, fromTryout.has(p.id)) };
    return { ...p, answer: latest.answer, on: answerDay(latest, timeZone), how: howOf(latest, list.length > 1, names) };
  });
}

/** One team's Answers list for a season (A1–A4). */
export async function teamPhotoAnswers(orgId: string, teamId: string, programYearId: string, timeZone?: string): Promise<RosterPhotoAnswer[]> {
  return rosterPhotoAnswers(orgId, await photoRoster(orgId, teamId, programYearId), timeZone);
}

/** One entry of a player's history, oldest last. `from` (the guardian's name and email) only for owners and admins. */
export interface PhotoAnswerHistoryEntry {
  answer: PhotoAnswer | null;
  on: string;
  how: ClubAnswerHow;
  from: { name: string; email: string | null } | null;
}

/**
 * A roster place's answer and history, for the player's window (3E tab 3). `withContact` (owners and admins) adds the
 * guardian's name and email a written answer keeps; the News and Photos holder never receives them (/legal: the holder sees
 * no family contact details). Null when the place is not this club's team's roster that season.
 */
export async function playerPhotoAnswerHistory(
  orgId: string, teamId: string, programYearId: string, rosterPlayerId: string, withContact: boolean, timeZone?: string,
): Promise<{ place: PhotoRosterPlace; history: PhotoAnswerHistoryEntry[] } | null> {
  if (!isUuid(rosterPlayerId)) return null;
  const place = (await photoRoster(orgId, teamId, programYearId)).find(p => p.id === rosterPlayerId);
  if (!place) return null;
  const { rows, fromTryout } = await answersForPlaces(orgId, [place], timeZone);
  const list = rows.get(place.id) ?? [];
  const names = await recorderNames(orgId, [list]);
  const oldestFirst = [...list].reverse();
  const history: PhotoAnswerHistoryEntry[] = oldestFirst.map((r, i) => {
    return {
      answer: r.answer, on: answerDay(r, timeZone), how: howOf(r, i > 0, names),
      from: withContact && r.recorded_by_kind === 'club' && r.written_guardian_name
        ? { name: r.written_guardian_name, email: r.guardian_email } : null,
    };
  });
  // A tryout with no answer is part of the story (3E tab 3's "Earlier" line; owner 2026-11-28: worded so it is true
  // whether or not that tryout asked the question, which nothing records).
  const tryout = fromTryout.get(place.id);
  if (tryout && !oldestFirst.some(r => r.recorded_by_kind === 'family')) {
    history.unshift({ answer: null, on: tryout.on, how: { kind: 'left_blank' }, from: null });
  }
  return { place, history: history.reverse() };
}

// ── A written No for a player not on the list (3F-2, 4b; ruled 2026-11-30 B1–B4 A) ────────────────────────────────────
// ⚠ THE ONE PLACE a left or past roster place is read for answers. `photoRoster` stays the working roster only (the Answers
//   list, R2/T1); these read every rep roster place of a child, any team, any season, any status, by the Stage 14 child
//   (`rep_roster_players.child_id`). Owners and admins only (the route asks `clubPhotoRoute(req, { record: true })`).

/** One child found by name: their places, and (4h, N1) each team and season a photo still counts them in after their place
 *  there was removed, newest season first. `mark`: 'left' = marked as having left the team; 'removed' = no place, a photo's. */
export interface WrittenNoMatch {
  childId: string;
  name: string;
  seasons: { team: string; year: number; mark: 'left' | 'removed' | null }[];
}

type ChildPlaceRow = {
  id: string; child_id: string; team_id: string; program_year_id: string; status: string;
  player_first_name: string; player_last_name: string | null;
};
const CHILD_PLACE_COLUMNS = 'id, child_id, team_id, program_year_id, status, player_first_name, player_last_name';

/** One apostrophe: a phone types the curly one, a roster may hold either. */
const plainApostrophes = (s: string): string => s.replace(/[\u2018\u2019\u02BC]/g, "'");

/** A typed name made safe for a PostgREST filter: letters (any script), spaces, hyphens and apostrophes only. */
const nameTerms = (q: string): string[] => plainApostrophes(q.normalize('NFC')).replace(/[^\p{L}\p{M}' -]/gu, ' ').toLowerCase()
  .split(/\s+/).filter(t => t.length > 0).slice(0, 4);

async function teamsAndYears(orgId: string, places: readonly { team_id: string; program_year_id: string }[]): Promise<{ team: Map<string, string>; year: Map<string, number> }> {
  const teamIds = [...new Set(places.map(p => p.team_id))];
  const yearIds = [...new Set(places.map(p => p.program_year_id))];
  const [teams, years] = await Promise.all([
    teamIds.length ? supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).in('id', teamIds) : Promise.resolve({ data: [], error: null }),
    yearIds.length ? supabaseAdmin.from('rep_program_years').select('id, year').eq('org_id', orgId).in('id', yearIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (teams.error) throw new Error(`rep_teams: ${teams.error.message}`);
  if (years.error) throw new Error(`rep_program_years: ${years.error.message}`);
  return {
    team: new Map((teams.data ?? []).map(t => [t.id as string, (t.name as string) || 'Team'])),
    year: new Map((years.data ?? []).map(y => [y.id as string, y.year as number])),
  };
}

/** The row from the child's newest season: the name the club knows them by now. */
const newestOf = (rows: readonly ChildPlaceRow[], year: ReadonlyMap<string, number>): ChildPlaceRow =>
  [...rows].sort((a, b) => (year.get(b.program_year_id) ?? 0) - (year.get(a.program_year_id) ?? 0))[0];

/** Every rep roster place of a child at this club, any team, season or status. */
async function childPlaceRows(orgId: string, childId: string): Promise<ChildPlaceRow[]> {
  if (!isUuid(childId)) return [];
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select(CHILD_PLACE_COLUMNS)
    .eq('org_id', orgId).eq('child_id', childId);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  return (data ?? []) as ChildPlaceRow[];
}

// ── A child no roster lists (item 4h; ruled 2026-11-30 N1–N4 A) ─────────────────────────────────────────────────────────
// A photo keeps the child it counted after the roster place is removed (mig 572). Those photos, grouped by the team and season
// they are filed under, are what a No kept on the child's own record covers (mig 576, `photo_answers.child_id`): never a
// season's answer, so nothing here is read by `photo_effective_answer` or the Answers list.

type ChildNameRow = { id: string; first_name: string; last_name: string | null };
const childNameOf = (c: ChildNameRow) => playerName({ playerFirstName: c.first_name, playerLastName: c.last_name ?? '' });

/** The club's record of each child: the name a child with no roster place is known by. */
async function childNames(orgId: string, ids: readonly string[]): Promise<Map<string, ChildNameRow>> {
  const list = [...new Set(ids)].filter(isUuid);
  if (list.length === 0) return new Map();
  const rows = await fetchAllIn<ChildNameRow>(list, (chunk, from, to) => supabaseAdmin.from('org_children')
    .select('id, first_name, last_name').eq('org_id', orgId).in('id', chunk).order('id').range(from, to));
  return new Map(rows.map(r => [r.id, r]));
}

/** The photos still counting a child through a removed roster place: one team and season. */
export interface RemovedPlaceGroup { key: string; teamId: string; programYearId: string; team: string; year: number; photoIds: string[] }

/** By child, newest season first: every photo (not deleted) with a subject naming the child, no roster place, not unticked. */
async function removedPlaceGroups(orgId: string, childIds: readonly string[]): Promise<Map<string, RemovedPlaceGroup[]>> {
  const out = new Map<string, RemovedPlaceGroup[]>();
  const ids = [...new Set(childIds)].filter(isUuid);
  if (ids.length === 0) return out;
  const subjects = await fetchAllIn<{ child_id: string; photo_id: string }>(ids, (chunk, from, to) => supabaseAdmin.from('photo_subjects')
    .select('child_id, photo_id').eq('org_id', orgId).in('child_id', chunk).is('roster_player_id', null).is('unticked_at', null)
    .order('id').range(from, to));
  if (subjects.length === 0) return out;
  const photos = await fetchAllIn<{ id: string; team_id: string; program_year_id: string }>(subjects.map(s => s.photo_id), (chunk, from, to) =>
    supabaseAdmin.from('photos').select('id, team_id, program_year_id').eq('org_id', orgId).in('id', chunk).neq('state', 'removed')
      .not('team_id', 'is', null).order('id').range(from, to));
  const photoOf = new Map(photos.map(p => [p.id, p]));
  const { team, year } = await teamsAndYears(orgId, photos);
  for (const s of subjects) {
    const p = photoOf.get(s.photo_id);
    if (!p) continue;
    const key = photoSeasonKey(p.team_id, p.program_year_id);
    const list = out.get(s.child_id) ?? out.set(s.child_id, []).get(s.child_id)!;
    let g = list.find(x => x.key === key);
    if (!g) {
      g = { key, teamId: p.team_id, programYearId: p.program_year_id, team: team.get(p.team_id) ?? 'Team', year: year.get(p.program_year_id) ?? 0, photoIds: [] };
      list.push(g);
    }
    if (!g.photoIds.includes(s.photo_id)) g.photoIds.push(s.photo_id);
  }
  for (const list of out.values()) list.sort((a, b) => b.year - a.year || a.team.localeCompare(b.team, 'en-CA', { numeric: true }));
  return out;
}

/** Players found by name across every rep roster the club has had (step 1), and (N1) children a photo still counts after their
 *  roster place was removed, named from the club's record of the child. A child removed and in no photo isn't listed. At most
 *  20 children. */
export async function searchWrittenNoPlayers(orgId: string, q: string): Promise<WrittenNoMatch[]> {
  const terms = nameTerms(q);
  if (terms.length === 0) return [];
  let query = supabaseAdmin.from('rep_roster_players').select(CHILD_PLACE_COLUMNS).eq('org_id', orgId).not('child_id', 'is', null);
  // Each word is its own filter (they add up), so the 400 rows are 400 matches: a common first word can't crowd the player out.
  // An apostrophe is any one character to the database, then both kinds are read as one below.
  for (const t of terms) {
    const like = t.replace(/'/g, '_');
    query = query.or(`player_first_name.ilike.%${like}%,player_last_name.ilike.%${like}%`);
  }
  // N1: the children a photo still counts through a removed place — a short list, so they are named and matched here rather
  // than searched among every child the club has (a common word would fill any limit with children in no photo; /review 4h).
  const [placeRead, counted] = await Promise.all([
    query.order('id').limit(400),
    fetchAll<{ child_id: string }>((from, to) => supabaseAdmin.from('photo_subjects').select('child_id').eq('org_id', orgId)
      .is('roster_player_id', null).not('child_id', 'is', null).is('unticked_at', null).order('id').range(from, to)),
  ]);
  if (placeRead.error) throw new Error(`rep_roster_players: ${placeRead.error.message}`);
  const matches = (first: string, last: string | null) => {
    const full = plainApostrophes(`${first} ${last ?? ''}`).toLowerCase();
    return terms.every(t => full.includes(t));
  };
  const found = ((placeRead.data ?? []) as ChildPlaceRow[]).filter(r => matches(r.player_first_name, r.player_last_name));
  const named = [...(await childNames(orgId, counted.map(s => s.child_id))).values()]
    .filter(c => matches(c.first_name, c.last_name) && !found.some(r => r.child_id === c.id));
  // A child found by the club's record of them still lists their roster places, whatever name those were entered under.
  const theirPlaces = named.length
    ? await fetchAllIn<ChildPlaceRow>(named.map(c => c.id), (chunk, from, to) => supabaseAdmin.from('rep_roster_players')
      .select(CHILD_PLACE_COLUMNS).eq('org_id', orgId).in('child_id', chunk).order('id').range(from, to))
    : [];
  const rows = [...found, ...theirPlaces];
  const { team, year } = await teamsAndYears(orgId, rows);
  const byChild = new Map<string, ChildPlaceRow[]>();
  for (const r of rows) (byChild.get(r.child_id) ?? byChild.set(r.child_id, []).get(r.child_id)!).push(r);
  const removed = await removedPlaceGroups(orgId, [...byChild.keys(), ...named.map(c => c.id)]);
  const out: WrittenNoMatch[] = [];
  const seasonsOf = (list: readonly ChildPlaceRow[], groups: readonly RemovedPlaceGroup[]): WrittenNoMatch['seasons'] => {
    const placed = list.map(r => ({ key: photoSeasonKey(r.team_id, r.program_year_id), team: team.get(r.team_id) ?? 'Team', year: year.get(r.program_year_id) ?? 0, mark: r.status === 'inactive' ? 'left' as const : null }));
    const gone = groups.filter(g => !placed.some(p => p.key === g.key)).map(g => ({ team: g.team, year: g.year, mark: 'removed' as const }));
    return [...placed.map(({ team: t, year: y, mark }) => ({ team: t, year: y, mark })), ...gone]
      .sort((a, b) => b.year - a.year || a.team.localeCompare(b.team, 'en-CA', { numeric: true }));
  };
  const byRecord = new Map(named.map(c => [c.id, c]));
  for (const [childId, list] of byChild) {
    // Found by the club's record (not a roster name): named as the club knows them.
    const known = byRecord.get(childId);
    out.push({ childId, name: known ? childNameOf(known) : nameOf(newestOf(list, year)), seasons: seasonsOf(list, removed.get(childId) ?? []) });
  }
  for (const c of named) {
    if (byChild.has(c.id)) continue;
    const groups = removed.get(c.id);
    if (groups?.length) out.push({ childId: c.id, name: childNameOf(c), seasons: seasonsOf([], groups) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { sensitivity: 'base' })).slice(0, 20);
}

/** The child a roster place is one season of (the pick's row on a past season's photo). Null when not this club's. */
export async function childOfPlace(orgId: string, placeId: string): Promise<string | null> {
  if (!isUuid(placeId)) return null;
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select('child_id').eq('org_id', orgId).eq('id', placeId).maybeSingle();
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  return (data?.child_id as string | null | undefined) ?? null;
}

/** The latest answer of each of these children's tryouts for one team and season, by child: a removed tryout place's answers
 *  live on its tryout (mig 559), so this is what that place said. */
async function tryoutAnswersFor(orgId: string, childIds: readonly string[], season: { teamId: string; programYearId: string }): Promise<Map<string, AnswerRow[]>> {
  const out = new Map<string, AnswerRow[]>();
  if (childIds.length === 0) return out;
  const { data, error } = await supabaseAdmin.from('rep_tryout_registrations').select('id, child_id').eq('org_id', orgId)
    .in('child_id', [...childIds]).eq('team_id', season.teamId).eq('program_year_id', season.programYearId);
  if (error) throw new Error(`rep_tryout_registrations: ${error.message}`);
  const tryouts = (data ?? []) as Array<{ id: string; child_id: string }>;
  if (tryouts.length === 0) return out;
  const answers = await supabaseAdmin.from('photo_answers').select(ANSWER_COLUMNS).eq('org_id', orgId).in('tryout_registration_id', tryouts.map(t => t.id));
  if (answers.error) throw new Error(`photo_answers: ${answers.error.message}`);
  const childOf = new Map(tryouts.map(t => [t.id, t.child_id]));
  for (const r of (answers.data ?? []) as AnswerRow[]) {
    const child = childOf.get(r.tryout_registration_id!);
    if (child) (out.get(child) ?? out.set(child, []).get(child)!).push(r);
  }
  for (const list of out.values()) list.sort((a, b) => b.seq - a.seq);
  return out;
}

/** A No kept on each child's own record (mig 576; only ever No), newest first, by child. */
async function childRecordNos(orgId: string, childIds: readonly string[]): Promise<Map<string, AnswerRow[]>> {
  const out = new Map<string, AnswerRow[]>();
  if (childIds.length === 0) return out;
  const { data, error } = await supabaseAdmin.from('photo_answers').select(ANSWER_COLUMNS).eq('org_id', orgId).in('child_id', [...childIds]);
  if (error) throw new Error(`photo_answers: ${error.message}`);
  for (const r of (data ?? []) as AnswerRow[]) (out.get(r.child_id!) ?? out.set(r.child_id!, []).get(r.child_id!)!).push(r);
  for (const list of out.values()) list.sort((a, b) => b.seq - a.seq);
  return out;
}

/**
 * Of these children, those a photo of this team and season holds back as having said No, though their own place on it was
 * removed (/review 3F, 2A; item 4h tab 4): a No kept on the child's own record (mig 576), the latest answer on any roster place
 * they still have, or the latest on their tryout for the photo's team and season (where a removed tryout place's answers live).
 */
export async function childrenWhoSaidNo(orgId: string, childIds: readonly string[], season: { teamId: string; programYearId: string }): Promise<Set<string>> {
  const said = new Set<string>();
  if (childIds.length === 0) return said;
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select('id, child_id').eq('org_id', orgId).in('child_id', [...childIds]);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  const places = (data ?? []) as Array<{ id: string; child_id: string }>;
  const [{ rows }, kept, tryouts] = await Promise.all([
    answersForPlaces(orgId, places), childRecordNos(orgId, childIds), tryoutAnswersFor(orgId, childIds, season),
  ]);
  for (const childId of childIds) {
    const latest = places.filter(p => p.child_id === childId).flatMap(p => rows.get(p.id) ?? []).sort((a, b) => b.seq - a.seq)[0];
    if (kept.has(childId) || latest?.answer === 'no' || tryouts.get(childId)?.[0]?.answer === 'no') said.add(childId);
  }
  return said;
}

/** One of the child's places, with its answer now and its history (newest first), for step 2 and the reopened window. */
export interface WrittenNoPlace {
  id: string; team: string; year: number;
  answer: PhotoAnswer | null; how: ClubAnswerHow;
  history: { answer: PhotoAnswer; on: string; how: ClubAnswerHow }[];
}

/** A team and season a photo still counts the child in after their place there was removed (4h tab 3), and the No that covers
 *  it: the one kept on the child's own record, else their tryout's for that team and season (newest first). */
export interface WrittenNoRemoved extends RemovedPlaceGroup {
  answer: 'no' | null;
  history: { answer: PhotoAnswer; on: string; how: ClubAnswerHow }[];
}

/** A child's every rep roster place with this club and what each has on file, and (4h) the photos still counting them through
 *  a removed place. Null when the child has neither here. */
export async function writtenNoPlaces(orgId: string, childId: string): Promise<{
  name: string; first: string; places: WrittenNoPlace[]; removed: WrittenNoRemoved[];
} | null> {
  const [rows, groups] = await Promise.all([childPlaceRows(orgId, childId), removedPlaceGroups(orgId, [childId])]);
  const removedGroups = groups.get(childId) ?? [];
  if (rows.length === 0 && removedGroups.length === 0) return null;
  const [{ team, year }, { rows: answers, fromTryout }, kept, tryoutRows, known] = await Promise.all([
    teamsAndYears(orgId, rows), answersForPlaces(orgId, rows), childRecordNos(orgId, [childId]),
    Promise.all(removedGroups.map(g => tryoutAnswersFor(orgId, [childId], g))),
    rows.length === 0 ? childNames(orgId, [childId]) : Promise.resolve(new Map<string, ChildNameRow>()),
  ]);
  const keptRows = kept.get(childId) ?? [];
  const names = await recorderNames(orgId, [...answers.values(), keptRows, ...tryoutRows.flatMap(m => [...m.values()])]);
  const historyOf = (list: readonly AnswerRow[]) => list.map((a, i) => ({ answer: a.answer, on: answerDay(a), how: howOf(a, i < list.length - 1, names) }));
  const removed: WrittenNoRemoved[] = removedGroups.map((g, i) => {
    // N2: the No on the child's own record covers every one of these; else what the child's tryout for it says, if No.
    const tryout = tryoutRows[i].get(childId) ?? [];
    const list = keptRows.length > 0 ? keptRows : tryout[0]?.answer === 'no' ? tryout : [];
    return { ...g, answer: list.length > 0 ? 'no' : null, history: historyOf(list) };
  });
  if (rows.length === 0) {
    const child = known.get(childId);
    if (!child) return null;
    return { name: childNameOf(child), first: cleanNamePart(child.first_name), places: [], removed };
  }
  const places = rows.map(r => {
    const list = answers.get(r.id) ?? [];
    const latest = list[0];
    const history = historyOf(list);
    return {
      id: r.id, team: team.get(r.team_id) ?? 'Team', year: year.get(r.program_year_id) ?? 0,
      answer: latest?.answer ?? null,
      how: latest ? howOf(latest, list.length > 1, names) : blankHow({ callUp: r.status === 'callup' }, fromTryout.has(r.id)),
      history,
    };
  }).sort((a, b) => b.year - a.year || a.team.localeCompare(b.team, 'en-CA', { numeric: true }));
  const newest = newestOf(rows, year);
  return { name: nameOf(newest), first: cleanNamePart(newest.player_first_name), places, removed };
}

/**
 * THE CLUB RECORDS A WRITTEN NO FOR A CHILD (4b; B2 A: every team and season the child has had with the club, the working season
 * included; owners and admins only — the route checks). One transaction (`photo_record_written_no`, migs 572 and 576) writes a
 * club No on each place not already No, and (4h, N2) one on the child's own record for the photos still counting them through a
 * removed place, unless one is on file; the triggers take every photo it reaches off the site at once. The stored words are the tick
 * the club confirmed, with its own version (/legal 3F-2 MUST-FIX 1). `tookOff` counts the photos taken off a page. Nothing is
 * emailed to anyone.
 */
export async function recordWrittenNo(input: {
  orgId: string; childId: string; userId: string; guardianName: string; guardianEmail: string | null; writtenOn: string;
  /** The club's zone: "not in the future" is the club's today. Toronto's when none is given. */
  timeZone?: string;
}): Promise<{ ok: true; first: string; tookOff: number } | { ok: false; reason: 'not_found' | 'bad_email' | 'bad_date' | 'bad_name' | 'failed' }> {
  const from = writtenFrom(input, tournamentToday(undefined, input.timeZone));
  if (!from.ok) return from;
  const { name, email } = from;
  const rows = await childPlaceRows(input.orgId, input.childId);
  let first: string;
  if (rows.length > 0) {
    const { year } = await teamsAndYears(input.orgId, rows);
    first = cleanNamePart(newestOf(rows, year).player_first_name);
  } else {
    // 4h: a child with no roster place is named from the club's record (the database refuses one no photo counts).
    const known = (await childNames(input.orgId, [input.childId])).get(input.childId);
    if (!known) return { ok: false, reason: 'not_found' };
    first = cleanNamePart(known.first_name);
  }
  const child = { first };
  const { data, error } = await supabaseAdmin.rpc('photo_record_written_no', {
    p_org_id: input.orgId, p_child_id: input.childId, p_user_id: input.userId, p_guardian_name: name,
    p_guardian_email: email, p_written_on: input.writtenOn,
    p_words_version: PHOTO_WRITTEN_NO_VERSION, p_words_shown: photoWrittenNoTick(child.first),
  });
  if (error) {
    console.error('[club-photo-answers] the written No failed:', error.message);
    return { ok: false, reason: 'failed' };
  }
  if (!data) return { ok: false, reason: 'not_found' };
  return { ok: true, first: child.first, tookOff: Number((data as { took_down?: unknown }).took_down ?? 0) };
}

/**
 * THE CLUB RECORDS A FAMILY'S WRITTEN ANSWER OR CHANGE (R1, R3; owners and admins only — the route checks). A new row on the
 * roster place (the database stores it on the place's tryout when the place came from this season's tryout, so undoing an
 * acceptance never loses it). The stored words are the roster question "Copy the question" gives, with its version (A7).
 * A No takes every photo the player is counted in off the site at once, in the database (mig 566), and `tookOff` says how
 * many. A Yes brings nothing back by itself. Nothing is emailed to anyone.
 */
export async function recordClubPhotoAnswer(input: {
  orgId: string; club: string; teamId: string; programYearId: string; team: string; year: number;
  rosterPlayerId: string; answer: PhotoAnswer; userId: string;
  guardianName: string; guardianEmail: string | null; writtenOn: string;
  /** The club's zone: "not in the future" is the club's today. Toronto's when none is given. */
  timeZone?: string;
}): Promise<{ ok: true; tookOff: number } | { ok: false; reason: 'not_found' | 'bad_email' | 'bad_date' | 'bad_name' | 'failed' }> {
  const from = writtenFrom(input, tournamentToday(undefined, input.timeZone));
  if (!from.ok) return from;
  const { name, email } = from;
  const place = (await photoRoster(input.orgId, input.teamId, input.programYearId)).find(p => p.id === input.rosterPlayerId);
  if (!place) return { ok: false, reason: 'not_found' };
  const saved = await appendPhotoAnswer({
    orgId: input.orgId, club: input.club, answer: input.answer,
    door: { kind: 'roster', team: input.team, year: input.year },
    subject: { rosterPlayerId: place.id },
    record: { by: 'club', userId: input.userId, writtenGuardianName: name, writtenOn: input.writtenOn, guardianEmail: email },
  });
  if (!saved.ok) return { ok: false, reason: 'failed' };
  if (input.answer === 'yes') return { ok: true, tookOff: 0 };
  // Photos, not places: a photo on its team page and in a News post (mig 585) is two rows and one photo.
  const { data, error } = await supabaseAdmin
    .from('photo_placements').select('photo_id')
    .eq('org_id', input.orgId).eq('taken_down_answer_id', saved.id).limit(5000);
  if (error) console.error('[club-photo-answers] the take-down count could not be read:', error.message);
  return { ok: true, tookOff: new Set((data ?? []).map(p => p.photo_id as string)).size };
}

/**
 * Who each No that took photos down speaks for, for the club's withdrawn-answer callout and a held photo's line (3E tab 9:
 * "Ava Chen's answer changed to No on Nov 27"). The player's name and the No's day, by answer id. The club already holds the
 * answer, so naming the player there tells it nothing new (d2); never for a coach.
 */
export async function answersNaming(orgId: string, answerIds: readonly string[], timeZone?: string): Promise<Map<string, { name: string; first: string; on: string }>> {
  const out = new Map<string, { name: string; first: string; on: string }>();
  const ids = [...new Set(answerIds)].filter(isUuid);
  if (ids.length === 0) return out;
  const { data, error } = await supabaseAdmin.from('photo_answers')
    .select('id, roster_player_id, tryout_registration_id, child_id, recorded_by_kind, written_on, created_at').eq('org_id', orgId).in('id', ids);
  if (error) throw new Error(`photo_answers: ${error.message}`);
  const rows = (data ?? []) as Array<Pick<AnswerRow, 'id' | 'roster_player_id' | 'tryout_registration_id' | 'child_id' | 'recorded_by_kind' | 'written_on' | 'created_at'>>;
  const placeIds = rows.map(r => r.roster_player_id).filter((x): x is string => !!x);
  const tryoutIds = rows.map(r => r.tryout_registration_id).filter((x): x is string => !!x);
  const [byPlace, byTryout, byChild] = await Promise.all([
    placeIds.length
      ? supabaseAdmin.from('rep_roster_players').select('id, player_first_name, player_last_name').eq('org_id', orgId).in('id', placeIds)
      : Promise.resolve({ data: [], error: null }),
    tryoutIds.length
      ? supabaseAdmin.from('rep_roster_players').select('tryout_registration_id, player_first_name, player_last_name').eq('org_id', orgId).in('tryout_registration_id', tryoutIds)
      : Promise.resolve({ data: [], error: null }),
    // A No kept on the child's own record (4h): named from the club's record of the child.
    childNames(orgId, rows.map(r => r.child_id).filter((x): x is string => !!x)),
  ]);
  if (byPlace.error) throw new Error(`rep_roster_players: ${byPlace.error.message}`);
  if (byTryout.error) throw new Error(`rep_roster_players: ${byTryout.error.message}`);
  const players = new Map<string, { name: string; first: string }>();
  for (const p of (byPlace.data ?? []) as Array<{ id: string; player_first_name: string; player_last_name: string | null }>) {
    players.set(`p:${p.id}`, { name: nameOf(p), first: cleanNamePart(p.player_first_name) });
  }
  for (const p of (byTryout.data ?? []) as Array<{ tryout_registration_id: string; player_first_name: string; player_last_name: string | null }>) {
    players.set(`t:${p.tryout_registration_id}`, { name: nameOf(p), first: cleanNamePart(p.player_first_name) });
  }
  for (const [id, c] of byChild) players.set(`c:${id}`, { name: childNameOf(c), first: cleanNamePart(c.first_name) });
  for (const r of rows) {
    const who = players.get(r.roster_player_id ? `p:${r.roster_player_id}` : r.child_id ? `c:${r.child_id}` : `t:${r.tryout_registration_id}`);
    if (who) out.set(r.id, { ...who, on: r.recorded_by_kind === 'club' && r.written_on ? r.written_on : orgDayKey(r.created_at, timeZone) });
  }
  return out;
}

// ─── A camp child's answer (Board Ready Stage 7, owner 2026-12-30: answer 2) ───────────────────────────────────────

/** One camp child's current answer (the latest row). `byUserId`: the staff member who recorded a written one. */
export type CampPhotoAnswer = { answer: PhotoAnswer; by: 'family' | 'club'; byUserId: string | null; at: string };

/**
 * These camp children's current answers, and whether the question counts in this camp at all: the club asks it now, or the camp holds an
 * answer from when it did (then a blank still counts as No). `counts` false: no mark and no line for anyone. A failed "is it asked" reads
 * as asked. Throws on a failed read of the answers: the caller decides, and never reads it as a Yes.
 */
export async function readCampPhotoAnswers(orgId: string, eventId: string, childIds: readonly string[]): Promise<{ counts: boolean; answers: Map<string, CampPhotoAnswer>;
  /** Where a family writes about photos; null when the club doesn't ask, and when that couldn't be read. */
  email: string | null }> {
  const [asked, rows] = await Promise.all([
    readPhotoQuestionContact(orgId).then(email => ({ asks: email !== null, email }), () => ({ asks: true, email: null })),
    fetchAllIn<{ camp_child_id: string; answer: string; recorded_by_kind: string; recorded_by_user_id: string | null; created_at: string; seq: number }>([...childIds], (ids, a, b) => supabaseAdmin
      .from('photo_answers').select('camp_child_id, answer, recorded_by_kind, recorded_by_user_id, created_at, seq')
      .eq('org_id', orgId).in('camp_child_id', ids).order('seq', { ascending: false }).range(a, b)),
  ]);
  const answers = new Map<string, CampPhotoAnswer>();
  for (const r of rows) {
    if (answers.has(r.camp_child_id) || (r.answer !== 'yes' && r.answer !== 'no')) continue; // the first row per child is its latest
    answers.set(r.camp_child_id, { answer: r.answer, by: r.recorded_by_kind === 'club' ? 'club' : 'family', byUserId: r.recorded_by_user_id, at: r.created_at });
  }
  const { email } = asked;
  if (asked.asks || answers.size) return { counts: true, answers, email };
  const { data, error } = await supabaseAdmin.from('photo_answers').select('id, club_camp_children!inner(event_id)')
    .eq('org_id', orgId).eq('club_camp_children.event_id', eventId).limit(1);
  if (error) throw error;
  return { counts: !!data?.length, answers, email };
}

/** The Photos block of a camp's Your sign-up, for a link already opened: the children whose answers are still held. Null as
 *  `yourSignupPhotos` is: not asked, nobody left, or a failed read. */
export async function yourCampPhotos(orgId: string, camp: { id: string; name: string }, children: readonly { id: string; firstName: string }[],
  timeZone?: string): Promise<YourSignupPhotos | null> {
  if (!clubPhotosOn() || children.length === 0) return null;
  try {
    const { email, answers } = await readCampPhotoAnswers(orgId, camp.id, children.map(c => c.id));
    if (email === null) return null;
    return {
      email, about: { camp: camp.name },
      children: children.map(c => {
        const a = answers.get(c.id);
        return { child: c.id, name: c.firstName, answer: a?.answer ?? null, by: a?.by ?? null, on: a ? orgDayKey(a.at, timeZone) : null };
      }),
    };
  } catch (e) {
    console.error('[club-photo-answers] a camp sign-up’s photos could not be read (block left out):', e instanceof Error ? e.message : String(e));
    return null;
  }
}

/** The written half of a club's record (`recordClubPhotoAnswer`'s rules): who wrote it, their email if they gave one, and the day, never in the future. */
export function writtenFrom(input: { guardianName: string; guardianEmail: string | null; writtenOn: string }, today: string):
  { ok: true; name: string; email: string | null } | { ok: false; reason: 'bad_name' | 'bad_email' | 'bad_date' } {
  const name = clip(input.guardianName, 200);
  if (!name) return { ok: false, reason: 'bad_name' };
  const email = input.guardianEmail?.trim() || null;
  if (email && (!isValidEmail(email) || email.length > 320)) return { ok: false, reason: 'bad_email' };
  if (!isCalendarDate(input.writtenOn) || input.writtenOn > today) return { ok: false, reason: 'bad_date' };
  return { ok: true, name, email };
}

/** The club records what a camp child's guardian wrote: a new row, never an edit. The caller has proved the child is this sign-up's and
 *  still holds answers, and that this person may record this answer (a Yes: an owner or admin). */
export async function recordCampPhotoAnswer(input: {
  orgId: string; club: string; camp: string; child: { id: string; firstName: string }; answer: PhotoAnswer; userId: string;
  guardianName: string; guardianEmail: string | null; writtenOn: string; timeZone?: string;
}): Promise<{ ok: true } | { ok: false; reason: 'bad_name' | 'bad_email' | 'bad_date' | 'failed' }> {
  const from = writtenFrom(input, tournamentToday(undefined, input.timeZone));
  if (!from.ok) return from;
  const saved = await appendPhotoAnswer({
    orgId: input.orgId, club: input.club, answer: input.answer, door: { kind: 'camp', child: input.child.firstName, camp: input.camp },
    subject: { campChildId: input.child.id },
    record: { by: 'club', userId: input.userId, writtenGuardianName: from.name, writtenOn: input.writtenOn, guardianEmail: from.email },
  });
  return saved.ok ? { ok: true } : { ok: false, reason: 'failed' };
}

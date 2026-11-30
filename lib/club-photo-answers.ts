import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import {
  PHOTO_QUESTION_VERSION, PHOTO_WRITTEN_NO_VERSION, photoWordsShown, photoWrittenNoTick, type PhotoQuestionDoor,
} from './club-photo-words';
import { photoQuestionContact } from './club-photos';
import { clubPhotosOn } from './club-photos-switch';
import { liveRow, type FamilyRow } from './club-form-family';
import { getOrgMemberDisplayNames } from './db';
import { isValidEmail } from './auth-errors';
import { cleanNamePart, playerName } from './coach-roster-name';
import { chunked, fetchAllIn } from './supabase-paging';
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
  | { rosterPlayerId: string };

/** A family's own answer keeps no email: the sign-up already holds it (Privacy 2027-01-11: only a WRITTEN answer keeps one). */
export type FamilyAnswerRecord = { by: 'family' };
export type ClubAnswerRecord = {
  by: 'club'; userId: string; writtenGuardianName: string; writtenOn: string /* YYYY-MM-DD */; guardianEmail: string | null;
};
export type PhotoAnswerRecord = FamilyAnswerRecord | ClubAnswerRecord;

/** A roster place is answered only by the club, recording what the family wrote (R1, R3); the database refuses a family row. */
type SubjectAndRecord =
  | { subject: { leagueRegistrationId: string } | { tryoutRegistrationId: string }; record: PhotoAnswerRecord }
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
  subject: { leagueRegistrationId: string } | { tryoutRegistrationId: string };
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
async function signupPhotoAnswers(orgId: string, leagueRegistrationIds: string[]): Promise<Map<string, SignupPhotoAnswer>> {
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
    out.set(id, { answer: r.answer, by: r.recorded_by_kind === 'club' ? 'club' : 'family', on: orgDayKey(r.created_at as string) });
  }
  return out;
}

/** Your sign-up's Photos block (Session 3C, drawing tab 4): one row per child still on the sign-up. */
export type YourSignupPhotos = {
  /** The families' email the saved line names. */
  email: string;
  season: string;
  children: { child: string /* the registration code */; name: string; answer: PhotoAnswer | null; by: 'family' | 'club' | null; on: string | null /* YYYY-MM-DD */ }[];
};

/**
 * What Your sign-up shows of the photo answers, for a link already opened (both pages). Null when the club doesn't ask the
 * question, when no child is still on the sign-up, and on any failure: the page around it never breaks for it, and the
 * block is left out rather than shown wrong.
 */
export async function yourSignupPhotos(
  orgId: string,
  seasonName: string,
  rows: readonly Pick<FamilyRow, 'id' | 'status' | 'player_first_name'>[],
): Promise<YourSignupPhotos | null> {
  if (!clubPhotosOn()) return null; // the switch off: no question, so no read
  try {
    const live = rows.filter(liveRow);
    if (live.length === 0) return null;
    const [email, answers] = await Promise.all([photoQuestionContact(orgId), signupPhotoAnswers(orgId, live.map(r => r.id))]);
    if (email === null) return null;
    return {
      email, season: seasonName,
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
  id: string; seq: number; roster_player_id: string | null; tryout_registration_id: string | null; answer: PhotoAnswer;
  recorded_by_kind: 'family' | 'club'; recorded_by_user_id: string | null; written_guardian_name: string | null;
  written_on: string | null; guardian_email: string | null; created_at: string;
};
const ANSWER_COLUMNS = 'id, seq, roster_player_id, tryout_registration_id, answer, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on, guardian_email, created_at';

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
async function answersForPlaces(orgId: string, places: readonly { id: string }[]): Promise<{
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
      fromTryout.set(p.id as string, { tryoutId: t.id, on: orgDayKey(t.submitted_at) });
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
const answerDay = (r: AnswerRow): string => (r.recorded_by_kind === 'club' && r.written_on ? r.written_on : orgDayKey(r.created_at));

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
export async function rosterPhotoAnswers(orgId: string, places: readonly PhotoRosterPlace[]): Promise<RosterPhotoAnswer[]> {
  const { rows, fromTryout } = await answersForPlaces(orgId, places);
  const names = await recorderNames(orgId, rows.values());
  return places.map(p => {
    const list = rows.get(p.id) ?? [];
    const latest = list[0];
    if (!latest) return { ...p, answer: null, on: null, how: blankHow(p, fromTryout.has(p.id)) };
    return { ...p, answer: latest.answer, on: answerDay(latest), how: howOf(latest, list.length > 1, names) };
  });
}

/** One team's Answers list for a season (A1–A4). */
export async function teamPhotoAnswers(orgId: string, teamId: string, programYearId: string): Promise<RosterPhotoAnswer[]> {
  return rosterPhotoAnswers(orgId, await photoRoster(orgId, teamId, programYearId));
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
  orgId: string, teamId: string, programYearId: string, rosterPlayerId: string, withContact: boolean,
): Promise<{ place: PhotoRosterPlace; history: PhotoAnswerHistoryEntry[] } | null> {
  if (!isUuid(rosterPlayerId)) return null;
  const place = (await photoRoster(orgId, teamId, programYearId)).find(p => p.id === rosterPlayerId);
  if (!place) return null;
  const { rows, fromTryout } = await answersForPlaces(orgId, [place]);
  const list = rows.get(place.id) ?? [];
  const names = await recorderNames(orgId, [list]);
  const oldestFirst = [...list].reverse();
  const history: PhotoAnswerHistoryEntry[] = oldestFirst.map((r, i) => {
    return {
      answer: r.answer, on: answerDay(r), how: howOf(r, i > 0, names),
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

/** One child found by name: their places, newest season first. */
export interface WrittenNoMatch {
  childId: string;
  name: string;
  seasons: { team: string; year: number; left: boolean }[];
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

async function teamsAndYears(orgId: string, places: readonly ChildPlaceRow[]): Promise<{ team: Map<string, string>; year: Map<string, number> }> {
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

/** Players found by name across every rep roster the club has had (step 1). At most 20 children. */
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
  const { data, error } = await query.order('id').limit(400);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  const rows = ((data ?? []) as ChildPlaceRow[]).filter(r => {
    const full = plainApostrophes(`${r.player_first_name} ${r.player_last_name ?? ''}`).toLowerCase();
    return terms.every(t => full.includes(t));
  });
  const { team, year } = await teamsAndYears(orgId, rows);
  const byChild = new Map<string, ChildPlaceRow[]>();
  for (const r of rows) (byChild.get(r.child_id) ?? byChild.set(r.child_id, []).get(r.child_id)!).push(r);
  const out: WrittenNoMatch[] = [];
  for (const [childId, list] of byChild) {
    const seasons = list.map(r => ({ team: team.get(r.team_id) ?? 'Team', year: year.get(r.program_year_id) ?? 0, left: r.status === 'inactive' }))
      .sort((a, b) => b.year - a.year || a.team.localeCompare(b.team, 'en-CA', { numeric: true }));
    out.push({ childId, name: nameOf(newestOf(list, year)), seasons });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { sensitivity: 'base' })).slice(0, 20);
}

/** The child a roster place is one season of (the pick's link for a past season's photo). Null when not this club's. */
export async function childOfPlace(orgId: string, placeId: string): Promise<string | null> {
  if (!isUuid(placeId)) return null;
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select('child_id').eq('org_id', orgId).eq('id', placeId).maybeSingle();
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  return (data?.child_id as string | null | undefined) ?? null;
}

/** Of these children, those whose LATEST answer on any of their roster places is No: what a photo says of a player whose own
 *  place on it has been removed (/review 3F, 2A). */
export async function childrenWhoSaidNo(orgId: string, childIds: readonly string[]): Promise<Set<string>> {
  const said = new Set<string>();
  if (childIds.length === 0) return said;
  const { data, error } = await supabaseAdmin.from('rep_roster_players').select('id, child_id').eq('org_id', orgId).in('child_id', [...childIds]);
  if (error) throw new Error(`rep_roster_players: ${error.message}`);
  const places = (data ?? []) as Array<{ id: string; child_id: string }>;
  const { rows } = await answersForPlaces(orgId, places);
  for (const childId of childIds) {
    const latest = places.filter(p => p.child_id === childId).flatMap(p => rows.get(p.id) ?? []).sort((a, b) => b.seq - a.seq)[0];
    if (latest?.answer === 'no') said.add(childId);
  }
  return said;
}

/** One of the child's places, with its answer now and its history (newest first), for step 2 and the reopened window. */
export interface WrittenNoPlace {
  id: string; team: string; year: number;
  answer: PhotoAnswer | null; how: ClubAnswerHow;
  history: { answer: PhotoAnswer; on: string; how: ClubAnswerHow }[];
}

/** A child's every rep roster place with this club and what each has on file. Null when the child has none here. */
export async function writtenNoPlaces(orgId: string, childId: string): Promise<{ name: string; first: string; places: WrittenNoPlace[] } | null> {
  const rows = await childPlaceRows(orgId, childId);
  if (rows.length === 0) return null;
  const [{ team, year }, { rows: answers, fromTryout }] = await Promise.all([teamsAndYears(orgId, rows), answersForPlaces(orgId, rows)]);
  const names = await recorderNames(orgId, answers.values());
  const places = rows.map(r => {
    const list = answers.get(r.id) ?? [];
    const latest = list[0];
    const history = list.map((a, i) => ({ answer: a.answer, on: answerDay(a), how: howOf(a, i < list.length - 1, names) }));
    return {
      id: r.id, team: team.get(r.team_id) ?? 'Team', year: year.get(r.program_year_id) ?? 0,
      answer: latest?.answer ?? null,
      how: latest ? howOf(latest, list.length > 1, names) : blankHow({ callUp: r.status === 'callup' }, fromTryout.has(r.id)),
      history,
    };
  }).sort((a, b) => b.year - a.year || a.team.localeCompare(b.team, 'en-CA', { numeric: true }));
  const newest = newestOf(rows, year);
  return { name: nameOf(newest), first: cleanNamePart(newest.player_first_name), places };
}

/**
 * THE CLUB RECORDS A WRITTEN NO FOR A CHILD (4b; B2 A: every team and season the child has had with the club, the working season
 * included; owners and admins only — the route checks). One transaction (`photo_record_written_no`, mig 572) writes a club No on
 * each place not already No; mig 566's trigger takes every photo it reaches off the site at once. The stored words are the tick
 * the club confirmed, with its own version (/legal 3F-2 MUST-FIX 1). `tookOff` counts the photos taken off a page. Nothing is
 * emailed to anyone.
 */
export async function recordWrittenNo(input: {
  orgId: string; childId: string; userId: string; guardianName: string; guardianEmail: string | null; writtenOn: string;
}): Promise<{ ok: true; first: string; tookOff: number } | { ok: false; reason: 'not_found' | 'bad_email' | 'bad_date' | 'bad_name' | 'failed' }> {
  const name = clip(input.guardianName, 200);
  if (!name) return { ok: false, reason: 'bad_name' };
  const email = input.guardianEmail?.trim() || null;
  if (email && (!isValidEmail(email) || email.length > 320)) return { ok: false, reason: 'bad_email' };
  if (!isCalendarDate(input.writtenOn) || input.writtenOn > tournamentToday()) return { ok: false, reason: 'bad_date' };
  const rows = await childPlaceRows(input.orgId, input.childId);
  if (rows.length === 0) return { ok: false, reason: 'not_found' };
  const { year } = await teamsAndYears(input.orgId, rows);
  const child = { first: cleanNamePart(newestOf(rows, year).player_first_name) };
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
}): Promise<{ ok: true; tookOff: number } | { ok: false; reason: 'not_found' | 'bad_email' | 'bad_date' | 'bad_name' | 'failed' }> {
  const name = input.guardianName.trim();
  if (!name) return { ok: false, reason: 'bad_name' };
  const email = input.guardianEmail?.trim() || null;
  if (email && !isValidEmail(email)) return { ok: false, reason: 'bad_email' };
  if (!isCalendarDate(input.writtenOn) || input.writtenOn > tournamentToday()) return { ok: false, reason: 'bad_date' };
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
  const { count, error } = await supabaseAdmin
    .from('photo_placements').select('id', { count: 'exact', head: true })
    .eq('org_id', input.orgId).eq('taken_down_answer_id', saved.id);
  if (error) console.error('[club-photo-answers] the take-down count could not be read:', error.message);
  return { ok: true, tookOff: count ?? 0 };
}

/**
 * Who each No that took photos down speaks for, for the club's withdrawn-answer callout and a held photo's line (3E tab 9:
 * "Ava Chen's answer changed to No on Nov 27"). The player's name and the No's day, by answer id. The club already holds the
 * answer, so naming the player there tells it nothing new (d2); never for a coach.
 */
export async function answersNaming(orgId: string, answerIds: readonly string[]): Promise<Map<string, { name: string; first: string; on: string }>> {
  const out = new Map<string, { name: string; first: string; on: string }>();
  const ids = [...new Set(answerIds)].filter(isUuid);
  if (ids.length === 0) return out;
  const { data, error } = await supabaseAdmin.from('photo_answers')
    .select('id, roster_player_id, tryout_registration_id, recorded_by_kind, written_on, created_at').eq('org_id', orgId).in('id', ids);
  if (error) throw new Error(`photo_answers: ${error.message}`);
  const rows = (data ?? []) as Array<Pick<AnswerRow, 'id' | 'roster_player_id' | 'tryout_registration_id' | 'recorded_by_kind' | 'written_on' | 'created_at'>>;
  const placeIds = rows.map(r => r.roster_player_id).filter((x): x is string => !!x);
  const tryoutIds = rows.map(r => r.tryout_registration_id).filter((x): x is string => !!x);
  const [byPlace, byTryout] = await Promise.all([
    placeIds.length
      ? supabaseAdmin.from('rep_roster_players').select('id, player_first_name, player_last_name').eq('org_id', orgId).in('id', placeIds)
      : Promise.resolve({ data: [], error: null }),
    tryoutIds.length
      ? supabaseAdmin.from('rep_roster_players').select('tryout_registration_id, player_first_name, player_last_name').eq('org_id', orgId).in('tryout_registration_id', tryoutIds)
      : Promise.resolve({ data: [], error: null }),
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
  for (const r of rows) {
    const who = players.get(r.roster_player_id ? `p:${r.roster_player_id}` : `t:${r.tryout_registration_id}`);
    if (who) out.set(r.id, { ...who, on: r.recorded_by_kind === 'club' && r.written_on ? r.written_on : orgDayKey(r.created_at) });
  }
  return out;
}

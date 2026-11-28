import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { PHOTO_QUESTION_VERSION, photoWordsShown, type PhotoQuestionDoor } from './club-photo-words';
import { photoQuestionContact } from './club-photos';
import { clubPhotosOn } from './club-photos-switch';
import { liveRow, type FamilyRow } from './club-form-family';
import { orgDayKey } from './timezone';
import { registrationReference } from './utils';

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
}): Promise<{ ok: true } | { ok: false }> {
  const { record } = input;
  const writtenName = record.by === 'club' ? clip(record.writtenGuardianName, 200) : null;
  if (record.by === 'club' && !writtenName) return { ok: false }; // a written answer names who wrote it
  const { error } = await supabaseAdmin.from('photo_answers').insert({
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
  });
  if (error) {
    console.error('[club-photo-answers] append failed:', error.message);
    return { ok: false };
  }
  return { ok: true };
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

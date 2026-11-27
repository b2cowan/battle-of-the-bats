import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { PHOTO_QUESTION_VERSION, photoWordsShown, type PhotoQuestionDoor } from './club-photo-words';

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
 * latest row. A roster place's answer is read through `photo_effective_answer` (its club-recorded row, else its source
 * tryout's answer for the same team and season, P3/R1), at query time, never copied.
 */

export type PhotoAnswer = 'yes' | 'no';

export type PhotoAnswerSubject =
  | { leagueRegistrationId: string }
  | { tryoutRegistrationId: string }
  | { rosterPlayerId: string };

export type PhotoAnswerRecord =
  | { by: 'family'; guardianEmail: string | null }
  | { by: 'club'; userId: string; writtenGuardianName: string; writtenOn: string /* YYYY-MM-DD */; guardianEmail: string | null };

function subjectColumns(subject: PhotoAnswerSubject) {
  return {
    league_registration_id: 'leagueRegistrationId' in subject ? subject.leagueRegistrationId : null,
    tryout_registration_id: 'tryoutRegistrationId' in subject ? subject.tryoutRegistrationId : null,
    roster_player_id: 'rosterPlayerId' in subject ? subject.rosterPlayerId : null,
  };
}

/** Write one answer as a new row, with the fixed words' version and the exact sentence shown. */
export async function appendPhotoAnswer(input: {
  orgId: string;
  subject: PhotoAnswerSubject;
  answer: PhotoAnswer;
  club: string;
  door: PhotoQuestionDoor;
  record: PhotoAnswerRecord;
}): Promise<{ ok: true } | { ok: false }> {
  const { record } = input;
  const { error } = await supabaseAdmin.from('photo_answers').insert({
    org_id: input.orgId,
    ...subjectColumns(input.subject),
    answer: input.answer,
    words_version: PHOTO_QUESTION_VERSION,
    words_shown: photoWordsShown(input.club, input.door),
    recorded_by_kind: record.by,
    recorded_by_user_id: record.by === 'club' ? record.userId : null,
    written_guardian_name: record.by === 'club' ? record.writtenGuardianName : null,
    written_on: record.by === 'club' ? record.writtenOn : null,
    guardian_email: record.guardianEmail,
  });
  if (error) {
    console.error('[club-photo-answers] append failed:', error.message);
    return { ok: false };
  }
  return { ok: true };
}

/** A roster place's effective answer: 'yes', 'no', or null (blank, which counts as No). */
export async function effectivePhotoAnswer(rosterPlayerId: string): Promise<PhotoAnswer | null> {
  const { data, error } = await supabaseAdmin.rpc('photo_effective_answer', { p_roster_player_id: rosterPlayerId });
  if (error) throw new Error(`photo_effective_answer: ${error.message}`);
  return data === 'yes' || data === 'no' ? data : null;
}

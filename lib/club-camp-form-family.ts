import 'server-only';
/**
 * A CAMP'S FORM, WHAT A FAMILY'S REQUESTS READ AND DO (Board Ready Stage 7 Session 3, second half; mig 666). A camp or clinic's
 * sign-up form takes File questions and documents to read, which a banquet's never does. The three family routes under
 * `app/api/public/events/[orgSlug]/[eventSlug]/form/` (upload, remove, open a document) are the season's three (Stage 4 Part 2)
 * with the camp's address, and read the camp through here: the club's page rule, an Everyone camp that is taking sign-ups.
 * The handover receipt cookie's path is `/api/public/events/{club}/{camp}`, which the camp's sign-up press also falls under.
 *
 *   · THE HOLD: every door asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts names this file).
 *   · The question must be a live FILE question of THIS camp's form; the remove only touches a PENDING file of this camp's form.
 */
import { campsOpen } from './camps-open';
import { supabaseAdmin } from './supabase-admin';
import { isUuid } from './utils';
import { readClubEventPage } from './club-event-public-server';
import { eventFormId } from './club-form-server';
import { isCampKind } from './club-event-camp';
import { signupClosesAt } from './club-event-signup';
import { removeWaitingFileOfForm } from './club-form-family';
import type { ClubEvent } from './club-events';
import type { Organization } from './types';

export type CampFormDoor = { org: Organization; event: ClubEvent; formId: string };

/** The camp at a public address with its form, or null for every address that shows nothing: the hold shut, a closed site, a
 *  banquet, a Club staff camp, a cancelled one, one not taking sign-ups or past closing, or one whose form was never made. */
export async function readCampFormDoor(orgSlug: string, eventSlug: string): Promise<CampFormDoor | null> {
  if (!campsOpen()) return null;
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found || !isCampKind(found.event.kind) || !found.event.camp || found.event.cancelledAt || !found.event.signup.on) return null;
  // Closed sign-ups take no more files: the same moment the sign-up page stops.
  if (new Date().toISOString() >= signupClosesAt(found.event)) return null;
  const formId = await eventFormId(found.event.id);
  return formId ? { ...found, formId } : null;
}

/** A live FILE question of this camp's form (its id), or null: a question gone, archived, of another type or of another form. */
export async function readCampFileQuestion(formId: string, questionId: string): Promise<string | null> {
  if (!campsOpen() || !isUuid(questionId)) return null;
  const { data, error } = await supabaseAdmin.from('club_form_questions').select('id')
    .eq('id', questionId).eq('form_id', formId).eq('question_type', 'file').is('archived_at', null).maybeSingle();
  if (error) throw error;
  return (data as { id: string } | null)?.id ?? null;
}

/** Remove deletes at once: a WAITING file of this camp's form, stored file and row. False when there was none (or the hold is shut). */
export async function removeCampWaitingFile(formId: string, fileId: string): Promise<boolean> {
  if (!campsOpen()) return false;
  return removeWaitingFileOfForm(formId, fileId);
}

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
import { NextResponse } from 'next/server';
import { campsOpen } from './camps-open';
import { supabaseAdmin } from './supabase-admin';
import { isUuid } from './utils';
import { readClubEventPage } from './club-event-public-server';
import { eventFormId } from './club-form-server';
import { isCampKind } from './club-event-camp';
import { signupClosesAt } from './club-event-signup';
import { FAMILY_FILE_KINDS, removeWaitingFileOfForm, storeFamilyFile, sweepWaitingFiles } from './club-form-family';
import { FAMILY_FORM_WORDS as FW } from './club-form-family-words';
import { isPhoto, sizeLine } from './club-form-signup';
import { checkDocumentUpload } from './document-upload';
import { FORM_LIMITS } from './club-form';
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

/**
 * ONE FILE TAKEN IN, for the sign-up form's door and Your sign-up's (each proves who may ask first, and throttles). Up to 8 MB, a live
 * FILE question of THIS form, a PDF, JPEG, PNG or HEIC as read FROM ITS BYTES, stored WAITING: it joins a sign-up only inside the
 * placement or a family's saved change, and one that never does is deleted within a day.
 */
export async function takeCampFile(req: Request, door: { orgId: string; formId: string }): Promise<Response> {
  if (!campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // A body far over the limit is refused before it is read into memory (the form's own fields fit well inside 64 KB).
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > FORM_LIMITS.fileBytes + 64 * 1024) return NextResponse.json({ error: FW.fileTooBig(sizeLine(declared), false), code: 'too_big' }, { status: 413 });

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: FW.fileFailed }, { status: 400 }); }
  const questionId = String(form.get('questionId') ?? '');
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: FW.fileFailed }, { status: 400 });
  if (file.size > FORM_LIMITS.fileBytes) return NextResponse.json({ error: FW.fileTooBig(sizeLine(file.size), isPhoto(file)), code: 'too_big' }, { status: 413 });

  // One read: a live FILE question of this camp's form (a question gone or changed is refused, never stored against).
  const question = await readCampFileQuestion(door.formId, questionId);
  if (!question) return NextResponse.json({ error: 'The club changed this question. Reload the page.', code: 'question_gone' }, { status: 409 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const checked = checkDocumentUpload(bytes, file.name || 'file', FAMILY_FILE_KINDS);
  if (!checked) return NextResponse.json({ error: FW.fileWrongType, code: 'type' }, { status: 415 });

  try {
    const stored = await storeFamilyFile({ orgId: door.orgId, formId: door.formId, questionId: question, bytes, ...checked });
    // The backstop for files that never joined a sign-up (the scheduled job is the main sweep). Awaited: work left running
    // after the answer can be dropped on the host. A failure here never fails the upload.
    await sweepWaitingFiles({ limit: 20 }).catch(e => console.error('[club-form-files] backstop sweep failed:', (e as { code?: string })?.code ?? 'no code'));
    return NextResponse.json({ id: stored.id, name: stored.name, size: stored.size }, { status: 201 });
  } catch (e) {
    // Never the error object: a storage error can echo the file's name, which a family typed.
    console.error('[club-form-files] storing a camp family file failed:', (e as { code?: string; statusCode?: string })?.code ?? (e as { statusCode?: string })?.statusCode ?? 'no code');
    return NextResponse.json({ error: FW.fileFailed }, { status: 500 });
  }
}

/** Remove deletes at once: a WAITING file of this camp's form, stored file and row. False when there was none (or the hold is shut). */
export async function removeCampWaitingFile(formId: string, fileId: string): Promise<boolean> {
  if (!campsOpen()) return false;
  return removeWaitingFileOfForm(formId, fileId);
}

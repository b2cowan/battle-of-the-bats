import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttleSignupFiles } from '@/lib/public-form-throttle';
import { readCampFormDoor, takeCampFile } from '@/lib/club-camp-form-family';
import { campsOpen } from '@/lib/camps-open';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';

export const dynamic = 'force-dynamic';

/**
 * POST /api/public/events/[orgSlug]/[eventSlug]/form/files — a family attaches ONE file to a file question of a CAMP's sign-up,
 * the moment it is chosen (Board Ready Stage 7 Session 3, second half; the season's door, Stage 4 Part 2 ruling 9, with the
 * camp's address). Multipart: `questionId`, `file`. Public, no sign-in. Asks the camps hold first (a 404 while it is shut).
 *
 *   • rate-limited on its own budget (`throttleSignupFiles`);
 *   • the question must be a live FILE question of THIS camp's form (a banquet has none; a camp not taking sign-ups is a 404);
 *   • up to 8 MB, and a PDF, JPEG, PNG or HEIC as read FROM ITS BYTES (`checkDocumentUpload`), never from its name or the type
 *     the browser claimed;
 *   • stored WAITING: it joins a sign-up only inside the placement (mig 666 `club_camp_signup_place`), and a file that never does
 *     is deleted within a day (`sweepWaitingFiles`, which also runs here as a backstop, a few at a time).
 * The answer names the file only by its id: nothing about any other family's file is ever said.
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; eventSlug: string }> },) => {
  if (!campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, eventSlug } = await params;
  const throttled = throttleSignupFiles(req);
  if (throttled) return throttled;

  const door = await readCampFormDoor(orgSlug, eventSlug);
  if (!door) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const previewClosed = previewWriteRefusal(door.org); if (previewClosed) return previewClosed;

  return takeCampFile(req, { orgId: door.org.id, formId: door.formId });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/form/files' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttleSignupFiles } from '@/lib/public-form-throttle';
import { readCampFormDoor, removeCampWaitingFile } from '@/lib/club-camp-form-family';
import { campsOpen } from '@/lib/camps-open';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';

export const dynamic = 'force-dynamic';

/**
 * DELETE /api/public/events/[orgSlug]/[eventSlug]/form/files/[fileId] — Remove (and Cancel after the file arrived) deletes a
 * family's WAITING file of a CAMP's form at once, stored file and row (Board Ready Stage 7 Session 3, second half; the season's
 * door, ruling 9). Only a file still waiting for its sign-up and only on THIS camp's form. Answers the same whether or not there
 * was one, so the door says nothing about anyone else's files. Asks the camps hold first (a 404 while it is shut).
 */
export const DELETE = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; eventSlug: string; fileId: string }> },) => {
  if (!campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, eventSlug, fileId } = await params;
  const throttled = throttleSignupFiles(req);
  if (throttled) return throttled;
  const door = await readCampFormDoor(orgSlug, eventSlug);
  if (!door) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const previewClosed = previewWriteRefusal(door.org); if (previewClosed) return previewClosed;
  try {
    await removeCampWaitingFile(door.formId, fileId);
  } catch (e) {
    console.error('[club-form-files] removing a camp family file failed:', (e as { code?: string })?.code ?? 'no code');
    return NextResponse.json({ error: 'It didn’t remove. Try again.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/form/files/[fileId]' });

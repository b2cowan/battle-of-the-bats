import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttleSignupFiles } from '@/lib/public-form-throttle';
import { removeCampWaitingFile } from '@/lib/club-camp-form-family';
import { campEditFormId, openCampFamily } from '@/lib/club-camp-family-edit';
import { campsOpen } from '@/lib/camps-open';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';

export const dynamic = 'force-dynamic';

/**
 * DELETE …/your-sign-up/[token]/files/[fileId] — Remove on a file the family attached while changing their answers and hasn't saved: a WAITING
 * file of this camp's form, stored file and row. Answers the same whether or not there was one. A saved file goes by the saved change
 * instead. Asks the camps hold first (a 404 while it is shut).
 */
export const DELETE = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; eventSlug: string; token: string; fileId: string }> },) => {
  if (!campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, eventSlug, token, fileId } = await params;
  const throttled = throttleSignupFiles(req);
  if (throttled) return throttled;
  const at = await openCampFamily(orgSlug, eventSlug, token);
  const formId = at && await campEditFormId(at);
  if (!at || !formId) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const previewClosed = previewWriteRefusal(at.org); if (previewClosed) return previewClosed;
  try {
    await removeCampWaitingFile(formId, fileId);
  } catch (e) {
    console.error('[club-form-files] removing a camp family file failed:', (e as { code?: string })?.code ?? 'no code');
    return NextResponse.json({ error: 'It didn’t remove. Try again.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/files/[fileId]' });

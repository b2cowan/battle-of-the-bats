import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttleSignupFiles } from '@/lib/public-form-throttle';
import { takeCampFile } from '@/lib/club-camp-form-family';
import { campEditFormId, openCampFamily } from '@/lib/club-camp-family-edit';
import { campsOpen } from '@/lib/camps-open';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';

export const dynamic = 'force-dynamic';

/**
 * POST …/your-sign-up/[token]/files — a camp family attaches ONE file to a file question while changing their answers (Board Ready Stage 7,
 * owner 2026-12-30). The sign-up form's own upload (`takeCampFile`: its size, its type from its bytes, stored waiting), keyed to the family's
 * link: that door shuts when sign-ups close, and this one when the camp's last day ends. Asks the camps hold first (a 404 while it is shut).
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; eventSlug: string; token: string }> },) => {
  if (!campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, eventSlug, token } = await params;
  const throttled = throttleSignupFiles(req);
  if (throttled) return throttled;
  const at = await openCampFamily(orgSlug, eventSlug, token);
  const formId = at && await campEditFormId(at);
  if (!at || !formId) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const previewClosed = previewWriteRefusal(at.org); if (previewClosed) return previewClosed;
  return takeCampFile(req, { orgId: at.org.id, formId });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/files' });

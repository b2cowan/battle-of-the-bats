import { withObservability } from '@/lib/observability';
import { addDocument } from '@/lib/club-form-editor';
import { campFormAt } from '@/lib/club-camp-form-admin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

/**
 * ADD A DOCUMENT to a camp's sign-up (Board Ready Stage 7 Session 3, second half): the season's add (Stage 4 Part 1) behind the
 * Events gate. A PDF (multipart, up to 8 MB) or typed text; its words are version 1; never behind a plan gate. 404 for any event
 * that is not a camp, and while the camps hold is shut.
 */
export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { eventId } = await params;
  const at = await campFormAt(req, eventId);
  if ('failure' in at) return at.failure;
  return addDocument(at.ctx, at.formId, req);
}, { route: '/api/admin/events/[eventId]/form/documents' });

import { withObservability } from '@/lib/observability';
import { openDocumentFile } from '@/lib/club-form-editor';
import { campFormAt } from '@/lib/club-camp-form-admin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; documentId: string }> };

/** A DOCUMENT'S PDF, FOR THE CLUB: `?version=` names a version (the current one without it); a one-hour signed link. */
export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, documentId } = await params;
  const at = await campFormAt(req, eventId);
  if ('failure' in at) return at.failure;
  return openDocumentFile(at.formId, documentId, req);
}, { route: '/api/admin/events/[eventId]/form/documents/[documentId]/file' });

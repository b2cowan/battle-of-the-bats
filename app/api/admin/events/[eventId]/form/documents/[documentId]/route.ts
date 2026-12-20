import { withObservability } from '@/lib/observability';
import { patchDocument } from '@/lib/club-form-editor';
import { campFormAt } from '@/lib/club-camp-form-admin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; documentId: string }> };

/** ONE DOCUMENT of a camp's sign-up: the record's autosave (name, the tick) or { archived: true }. The season's rule exactly. */
export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, documentId } = await params;
  const at = await campFormAt(req, eventId);
  if ('failure' in at) return at.failure;
  return patchDocument(at.formId, documentId, req);
}, { route: '/api/admin/events/[eventId]/form/documents/[documentId]' });

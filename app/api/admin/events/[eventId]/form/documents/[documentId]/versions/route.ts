import { withObservability } from '@/lib/observability';
import { addDocumentVersion } from '@/lib/club-form-editor';
import { campFormAt } from '@/lib/club-camp-form-admin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; documentId: string }> };

/** REPLACE WITH A NEW VERSION: the season's rule (the club says whether earlier ticks stand); every earlier version is kept. */
export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, documentId } = await params;
  const at = await campFormAt(req, eventId);
  if ('failure' in at) return at.failure;
  return addDocumentVersion(at.ctx, at.formId, documentId, req);
}, { route: '/api/admin/events/[eventId]/form/documents/[documentId]/versions' });

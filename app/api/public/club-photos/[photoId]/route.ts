import { withObservability } from '@/lib/observability';
import { photoToServe, readPhotoBytes } from '@/lib/club-photos';
import { servePhoto } from '@/lib/club-photos-serve';

/**
 * GET /api/public/club-photos/{photoId} : a club photo's bytes (Club Website Stage 3, Session 3B, Q2).
 *
 * Public on purpose (a club's site embeds it), so the ONE RULE runs on every request: `photoToServe` (both halves, in
 * lib/club-photos.ts). The bytes stream from the private bucket; nothing here or
 * anywhere signs a link to it. One "not found" for missing and not allowed; `Cache-Control: no-store` and
 * `X-Robots-Tag: noindex` on every answer (lib/club-photos-serve.ts).
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (_req: Request, { params }: { params: Promise<{ photoId: string }> }) => {
  const { photoId } = await params;
  return servePhoto(photoId, { photoToServe, readPhoto: readPhotoBytes });
}, { route: '/api/public/club-photos/[photoId]' });

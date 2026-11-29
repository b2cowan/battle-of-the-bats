import { withObservability } from '@/lib/observability';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { photoPreviewBytes, readPhotoBytes } from '@/lib/club-photos';
import { photoNotFound, servePhoto } from '@/lib/club-photos-serve';
import { coachPhotoShelf, teamPhotoFile } from '@/lib/club-photos-coach';
import { canSendPhotos } from '@/lib/coach-capabilities';

/**
 * GET — one of the team's own photos, for the coach's Photos page (Club Website Stage 3, Session 3D). A staff member of the
 * team who holds "Send photos to the club" (it decides seeing too, owner 2026-11-28); a photo filed under this team only,
 * never a removed one. `?size=preview` answers a 480 copy made as it is served (the page's grid), never kept. Streamed
 * through the photo route's one answer: no signed
 * link, `no-store`, `noindex`, and one "not found" for missing and not allowed (lib/club-photos-serve.ts).
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ orgSlug: string; teamId: string; photoId: string }> }) => {
  const { orgSlug, teamId, photoId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return photoNotFound();
  const { ctx, assignment } = resolved;
  if (!canSendPhotos(assignment.capabilities) || !(await coachPhotoShelf(ctx.org))) return photoNotFound();
  const preview = new URL(req.url).searchParams.get('size') === 'preview';
  const readPhoto = preview ? async (path: string) => photoPreviewBytes(await readPhotoBytes(path)) : readPhotoBytes;
  return servePhoto(photoId, { photoToServe: id => teamPhotoFile(ctx.org.id, teamId, id), readPhoto });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/photos/[photoId]' });

import { NextRequest } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { photoPreviewBytes, readPhotoBytes } from '@/lib/club-photos';
import { photoNotFound, servePhoto } from '@/lib/club-photos-serve';
import { staffPhotoToView } from '@/lib/club-photos-staff';
import { withObservability } from '@/lib/observability';

/**
 * A club's photo for our staff, in the support console (Club Website Stage 3, Session 3E; the Data Terms let staff see a photo
 * to investigate a problem, and the take-down door needs it to pick the right one). Streams through `servePhoto`, so it answers
 * as the public photo route does: no-store, noindex, and ONE not-found for every refusal (no staff power, a bad id, a photo that
 * isn't this club's or isn't one the door lists). `?size=preview` is the small copy for the 64×40 thumbnail.
 */
export const GET = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return photoNotFound();
  const { id, photoId } = await params;
  const preview = new URL(req.url).searchParams.get('size') === 'preview';
  return servePhoto(photoId, {
    photoToServe: () => staffPhotoToView(id, photoId),
    readPhoto: async storagePath => {
      const stored = await readPhotoBytes(storagePath);
      return preview ? photoPreviewBytes(stored) : stored;
    },
  });
}, { route: '/api/platform-admin/orgs/[id]/photos/[photoId]' });

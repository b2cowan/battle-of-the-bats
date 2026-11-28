import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { takeTeamPhotoOff } from '@/lib/club-photos-coach';
import { canSendPhotos, denyUnless } from '@/lib/coach-capabilities';
import { COACH_PHOTO_WORDS as W } from '@/lib/club-photo-words';

/**
 * POST — a coach takes the team's photo off the site (Club Website Stage 3, Session 3D; D1, drawing tab 9). Any coach or staff
 * member of the team who holds "Send photos to the club", which decides who sees the team's photos (owner 2026-11-28)
 * ("for their own team's photos only"); protective and one-way: it comes off at once, lands first in the
 * club's Photos as "needs your decision", and only the club can put it back. Not gated on the photo switch: taking a photo
 * down is always allowed.
 */
export const dynamic = 'force-dynamic';

export const POST = withObservability(async (_req: Request, { params }: { params: Promise<{ orgSlug: string; teamId: string; photoId: string }> }) => {
  const { orgSlug, teamId, photoId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, assignment } = resolved;
  const denied = denyUnless(canSendPhotos(assignment.capabilities), W.sendingOff);
  if (denied) return denied;
  const done = await takeTeamPhotoOff(ctx.org.id, teamId, photoId, ctx.user.id);
  if (!done) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/photos/[photoId]/take-off' });

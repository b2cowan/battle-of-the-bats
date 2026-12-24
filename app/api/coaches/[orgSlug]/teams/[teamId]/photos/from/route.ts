import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { canSendPhotos, denyUnless } from '@/lib/coach-capabilities';
import { coachPhotoShelf, photoFromOptions } from '@/lib/club-photos-coach';
import { COACH_PHOTO_WORDS as W } from '@/lib/club-photo-words';
import { orgTimeZone } from '@/lib/timezone';

/**
 * GET — the send window's "From" choices (Club Website Stage 3, Session 3D; tab 5): this season's games up to today, the
 * team's tournaments that have started, and "No game", with the one picked for you. `?game={eventId}` or `?trip={entryId}`
 * names the door the window was opened from (a game's row, a tournament record's header).
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ orgSlug: string; teamId: string }> }) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, assignment, programYear } = resolved;
  const denied = denyUnless(canSendPhotos(assignment.capabilities), W.sendingOff);
  if (denied) return denied;
  if (!(await coachPhotoShelf(ctx.org))) return NextResponse.json({ error: W.closed, code: 'closed' }, { status: 409 });
  const url = new URL(req.url);
  const game = url.searchParams.get('game') ?? undefined;
  const trip = url.searchParams.get('trip') ?? undefined;
  return NextResponse.json(await photoFromOptions(ctx.org.id, teamId, programYear, { game, trip }, orgTimeZone(ctx.org)));
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/photos/from' });

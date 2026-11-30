import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubPhotoPickRoster, teamPhotoPlacedNow } from '@/lib/club-photos-club';

/**
 * Who is in a waiting team photo (Look at these, W1): the team's roster for the photo's season, call-ups included, each with
 * their answer, so the pick marks "No answer on file" and "Said no" by name (k4 — here only, never on a coach's screen).
 * GET ?teamId&programYearId.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const url = new URL(req.url);
  const teamId = url.searchParams.get('teamId') ?? '';
  const programYearId = url.searchParams.get('programYearId') ?? '';
  const [roster, teamPhotoNow] = await Promise.all([
    clubPhotoPickRoster(door.ctx.org.id, teamId, programYearId),
    teamPhotoPlacedNow(door.ctx.org.id, teamId, programYearId),
  ]);
  // teamPhotoNow: the pick's "Replaces the team photo there now" shows only when there is one.
  return NextResponse.json({ roster, records: door.records, teamPhotoNow });
}, { route: '/api/admin/photos/roster' });

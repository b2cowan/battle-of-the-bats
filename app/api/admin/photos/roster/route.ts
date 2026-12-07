import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubPhotoPickRoster, clubPhotoTeams, teamPhotoPlacedNow } from '@/lib/club-photos-club';

/**
 * Who is in a waiting team photo (Look at these, W1): the team's roster for the photo's season, call-ups included, each with
 * their answer, so the pick marks "No answer on file" and "Said no" by name (k4 — here only, never on a coach's screen).
 * GET ?teamId&programYearId. `working`: the photo's season is the team's working season, so a blank row records a player's
 * written answer; otherwise (a photo still waiting from a season that has rolled over) it records a written No only
 * (3F-2, 4b): an answer is recorded for the working season only.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const url = new URL(req.url);
  const teamId = url.searchParams.get('teamId') ?? '';
  const programYearId = url.searchParams.get('programYearId') ?? '';
  const [roster, teamPhotoNow, teams] = await Promise.all([
    clubPhotoPickRoster(door.ctx.org.id, teamId, programYearId),
    teamPhotoPlacedNow(door.ctx.org.id, teamId, programYearId),
    clubPhotoTeams(door.ctx.org, { order: false }),
  ]);
  const working = teams.some(t => t.id === teamId && t.programYearId === programYearId);
  // teamPhotoNow: the pick's "Replaces the team photo there now" shows only when there is one.
  return NextResponse.json({ roster, records: door.records, teamPhotoNow, working });
}, { route: '/api/admin/photos/roster' });

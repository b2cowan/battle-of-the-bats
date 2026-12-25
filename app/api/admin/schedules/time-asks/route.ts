import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { resolveScheduler, schedulerRefusal } from '@/lib/club-schedule-server';
import { SCHEDULE_REFUSALS as R } from '@/lib/club-schedule-words';
import { leaveTeamTimeAsk } from '@/lib/team-time-asks-server';

/**
 * LEAVE IT on a team's ask for field time (Club seats Stage 4, ruling 14; legal MUST A3). The asks themselves are read with the
 * Schedules list (`GET /api/admin/schedules`), behind the same gate: an owner, an admin or a Fields and permits holder who can hand
 * rep teams time. The ask hides for everyone at once and the team isn't told.
 *
 * DELETE ?orgSlug=  { teamId } → { left } (false when it was answered or left a moment ago: the list just reads again)
 */
export const DELETE = withObservability(async (req: Request) => {
  const r = await resolveScheduler(req);
  if ('error' in r) return r.error;
  if (!r.repTeams) return schedulerRefusal(403, 'rep_teams_closed', R.repTeamsClosed);
  const body = await req.json().catch(() => null) as { teamId?: unknown } | null;
  if (!isUuid(body?.teamId)) return NextResponse.json({ error: 'Nothing to leave.', code: 'bad_request' }, { status: 400 });
  return NextResponse.json({ left: await leaveTeamTimeAsk(r.ctx.org.id, body!.teamId as string) });
}, { route: '/api/admin/schedules/time-asks' });

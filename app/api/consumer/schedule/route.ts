/**
 * GET /api/consumer/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD — one window of one person's schedule (One app R1, Session 3):
 * every team, club and followed team they can already open, in one request however many there are (ruling 4). What it reads,
 * and for whom, is lib/my-schedule.ts. Left out, the window is today and the next four weeks.
 *
 * Signed in only; per-user, so never cached.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { getUserAccessContextsCached } from '@/lib/user-contexts';
import { readMySchedule } from '@/lib/my-schedule';
import { addCalendarDays, isCalendarDate, tournamentToday } from '@/lib/timezone';
import { SCHEDULE_MAX_SPAN_DAYS, SCHEDULE_WINDOW_DAYS, type SchedulePayload } from '@/lib/my-schedule-view';

const NO_STORE = { 'Cache-Control': 'no-store' };

export const GET = withObservability(async (req: NextRequest) => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return NextResponse.json({ error: 'Sign in to see your schedule.' }, { status: 401, headers: NO_STORE });

  const today = tournamentToday();
  const from = req.nextUrl.searchParams.get('from') ?? today;
  const to = req.nextUrl.searchParams.get('to') ?? addCalendarDays(from, SCHEDULE_WINDOW_DAYS - 1);
  if (!isCalendarDate(from) || !isCalendarDate(to) || to < from || addCalendarDays(from, SCHEDULE_MAX_SPAN_DAYS - 1) < to) {
    return NextResponse.json({ error: 'That is not a window of days this schedule reads.' }, { status: 400, headers: NO_STORE });
  }

  const contexts = await getUserAccessContextsCached(user.id, user.email);
  // Only the schedule goes to the phone: the rest of the read is Today's, and stays on the server.
  const { schedule } = await readMySchedule(user as typeof user & { email: string }, contexts, { from, to });
  return NextResponse.json(schedule satisfies SchedulePayload, { headers: NO_STORE });
}, { route: '/api/consumer/schedule' });

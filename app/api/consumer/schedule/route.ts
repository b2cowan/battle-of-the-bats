/**
 * GET /api/consumer/schedule — one person's schedule (One app R1, Session 3): every team, club and followed team they can
 * already open, in one request however many there are. What it reads, and for whom, is lib/my-schedule.ts.
 *
 * Twenty at a time (owner 2026-12-18, replacing ruling 4's four weeks):
 *   ?group=<pick>                       what Schedule opens with: the page from today and the page before it (held)
 *   ?dir=after&day=YYYY-MM-DD&group=…   the page from that day on (Show later asks with the day after the last one read)
 *   ?dir=before&day=YYYY-MM-DD&group=…  the page before that day (Show earlier asks with the first day read)
 * No group is Everything. A group narrows the read; it never widens it (the rows are still the person's own).
 *
 * Signed in only; per-user, so never cached.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { getUserAccessContextsCached } from '@/lib/user-contexts';
import { readScheduleFirst, readSchedulePage } from '@/lib/my-schedule';
import { addCalendarDays, isCalendarDate, tournamentToday } from '@/lib/timezone';
import { PICK_ALL, type SchedulePage, type SchedulePayload } from '@/lib/my-schedule-view';

const NO_STORE = { 'Cache-Control': 'no-store' };
/** How far from today a page may start: a schedule is this year's and next, and a year at either end of the calendar breaks the
 *  date arithmetic every read leans on (/review 2026-12-18). */
const REACH_DAYS = 3 * 366;
const refuse = () => NextResponse.json({ error: 'That is not a page this schedule reads.' }, { status: 400, headers: NO_STORE });

export const GET = withObservability(async (req: NextRequest) => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return NextResponse.json({ error: 'Sign in to see your schedule.' }, { status: 401, headers: NO_STORE });

  const q = req.nextUrl.searchParams;
  // Everything is no group (the pill's own id for it is accepted as the same thing).
  const asked = q.get('group');
  if (asked !== null && (asked.length === 0 || asked.length > 120)) return refuse();
  const group = asked === PICK_ALL ? null : asked;
  const dir = q.get('dir');
  const day = q.get('day');
  if (dir !== null && ((dir !== 'after' && dir !== 'before') || !day || !isCalendarDate(day))) return refuse();
  if (day !== null && dir === null) return refuse();
  if (day) {
    const today = tournamentToday();
    if (day < addCalendarDays(today, -REACH_DAYS) || day > addCalendarDays(today, REACH_DAYS)) return refuse();
  }

  const contexts = await getUserAccessContextsCached(user.id, user.email);
  const who = user as typeof user & { email: string };
  // Only the schedule goes to the phone: the page reads keep the rest of the read (Today's) on the server.
  if (dir === 'after' || dir === 'before') {
    const page = await readSchedulePage(who, contexts, { dir, day: day!, group });
    return NextResponse.json(page satisfies SchedulePage, { headers: NO_STORE });
  }
  const first = await readScheduleFirst(who, contexts, group);
  return NextResponse.json(first satisfies SchedulePayload, { headers: NO_STORE });
}, { route: '/api/consumer/schedule' });

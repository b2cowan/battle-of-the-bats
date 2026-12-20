import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readCampSignups } from '@/lib/club-camp-admin-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * EVENTS › SIGN-UPS, READ (Board Ready Stage 7 Session 3, second half; drawing tab 5; C8). Anyone who opens Events.
 * GET ?eventId= — every camp and clinic of the club (or one), each session counted now, and every child in every session. A year
 * of birth reads "10 this year"; no answer is in this read. While camps are held it answers no camps and no rows.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const eventId = new URL(req.url).searchParams.get('eventId');
  try {
    const read = await readCampSignups(gate.ctx.org.id, eventId && isUuid(eventId) ? eventId : undefined);
    return NextResponse.json(read, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/camp-signups' });

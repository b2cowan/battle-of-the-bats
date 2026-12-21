import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readsEventHealth } from '@/lib/club-events-place';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { openCampFile } from '@/lib/club-camp-admin-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { STAFF_FORM_WORDS as FW } from '@/lib/club-form-staff-words';

/**
 * Open a family's file on a camp sign-up (house league's registration file door, for camps): anyone who opens Events, a health
 * question's file only for staff who may read health answers. A one-hour DOWNLOAD link, each opening in the club's audit log.
 * POST, so a link prefetch never counts as an opening.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string; fileId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const gate = await requireEvents(req);
    if ('failure' in gate) return gate.failure;
    const { ctx } = gate;
    const { eventId, signupId, fileId } = await params;
    const gone = () => NextResponse.json({ error: 'That file is no longer here.' }, { status: 404 });
    if (![eventId, signupId, fileId].every(isUuid)) return gone();
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind)) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
    const health = readsEventHealth({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org);
    const url = await openCampFile({ orgId: ctx.org.id, actorId: ctx.user.id, eventId: event.id, signupId, fileId, health });
    if (!url) return gone();
    // The audit log couldn't record the opening, so the file doesn't open.
    if (url === 'unrecorded') return NextResponse.json({ error: FW.fileFailed }, { status: 503 });
    return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]/files/[fileId]' });

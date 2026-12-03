import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { requireEvents } from '@/lib/club-events-auth';
import { TOO_MANY } from '@/lib/public-form-throttle';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { eventReceiptPdf, listEventReceiptVersions, paymentIdForSignup, resendEventReceipt } from '@/lib/club-event-receipt-server';
import { invoicePdfResponse } from '@/lib/club-sponsor-invoice-pdf';
import { RECEIPT_WORDS } from '@/lib/club-event-receipt-words';

/**
 * ONE SIGN-UP'S RECEIPT, THE CLUB'S DOOR (Board Ready Stage 5 Part 4 Session 4B, ruling 4; /accounting 4B SHOULD 4). Anyone who
 * opens Events (event money follows Events). The club can open and resend EVERY version and every credit note of a record.
 *   GET                 — the current version as a PDF, with every live credit note printed underneath.
 *   GET ?version=N      — that version's PDF.
 *   GET ?list=1         — JSON { versions: [{ version, issuedOn }] }: what the club can open.
 *   POST { act: 'email', version? } — emails the contact the receipt's words (no link to a bearer page) and every credit note it
 *                         lists, each whole. At most three an hour for one sign-up.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string }> };

const resendLimiter = new FixedWindowRateLimiter(60 * 60 * 1000, 3);

/** The sign-up's payment record, filtered by the club and its event (a stranger's ids read nothing), or null. */
async function recordOf(orgId: string, eventId: string, signupId: string): Promise<string | null> {
  if (!isUuid(eventId) || !isUuid(signupId)) return null;
  return paymentIdForSignup(orgId, signupId, eventId);
}

const noReceipt = () => NextResponse.json({ error: RECEIPT_WORDS.say.noReceipt, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { org } = gate.ctx;
  const { eventId, signupId } = await params;
  const url = new URL(req.url);
  const rawVersion = url.searchParams.get('version');
  const version = rawVersion == null ? undefined : Number(rawVersion);
  if (version !== undefined && (!Number.isInteger(version) || version < 1)) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const paymentId = await recordOf(org.id, eventId, signupId);
    if (!paymentId) return noReceipt();
    if (url.searchParams.get('list') === '1') {
      const versions = await listEventReceiptVersions(org.id, paymentId);
      if (!versions.length) return noReceipt();
      return NextResponse.json({ versions });
    }
    const file = await eventReceiptPdf(org, paymentId, version);
    return file ? invoicePdfResponse(file) : noReceipt();
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/signups/[signupId]/receipt' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { org } = gate.ctx;
  const { eventId, signupId } = await params;
  const body = await req.json().catch(() => null) as { act?: unknown; version?: unknown } | null;
  if (body?.act !== 'email') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  const version = body.version == null ? undefined : Number(body.version);
  if (version !== undefined && (!Number.isInteger(version) || version < 1)) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const paymentId = await recordOf(org.id, eventId, signupId);
    if (!paymentId) return noReceipt();
    if (!resendLimiter.take(paymentId)) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
    const sent = await resendEventReceipt({ id: org.id, name: org.name, slug: org.slug }, paymentId, version);
    return sent.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: sent.error }, { status: sent.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/signups/[signupId]/receipt' });

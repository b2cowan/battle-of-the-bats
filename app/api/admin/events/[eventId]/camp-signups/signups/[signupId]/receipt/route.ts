import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { campsOpen } from '@/lib/camps-open';
import { requireEvents } from '@/lib/club-events-auth';
import { campRecordOfSignup } from '@/lib/club-camp-money-server';
import { campReceiptPdf } from '@/lib/club-camp-receipt-server';
import { invoicePdfResponse } from '@/lib/club-sponsor-invoice-pdf';
import { RECEIPT_WORDS } from '@/lib/club-event-receipt-words';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE CHILD'S RECEIPT, THE CLUB'S DOOR (Board Ready Stage 7 Session 4; C15). Anyone who opens Events; behind the camps hold.
 * GET ?child=KEY[&version=N] — the newest version as a PDF, or that one.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string }> };
const noReceipt = () => NextResponse.json({ error: RECEIPT_WORDS.say.noReceipt, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!campsOpen()) return noReceipt();
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId, signupId } = await params;
  const url = new URL(req.url), child = url.searchParams.get('child') ?? '', raw = url.searchParams.get('version');
  const version = raw == null ? undefined : Number(raw);
  if (!isUuid(eventId) || !isUuid(signupId) || !isUuid(child)) return noReceipt();
  if (version !== undefined && (!Number.isInteger(version) || version < 1)) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const record = await campRecordOfSignup(gate.ctx.org.id, signupId);
    if (!record || record.event_id !== eventId) return noReceipt();
    const file = await campReceiptPdf(gate.ctx.org, record.id, child, version);
    return file ? invoicePdfResponse(file) : noReceipt();
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]/receipt' });

import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { canViewMoney, canWriteMoney, denyUnless } from '@/lib/coach-capabilities';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readTeamBill } from '@/lib/club-event-team-bill-server';
import { teamBillPdf } from '@/lib/club-event-receipt-server';
import { invoicePdfResponse } from '@/lib/club-sponsor-invoice-pdf';
import { coachSendTeamBill, coachTakeBackTeamBill } from '@/lib/club-event-team-bill-coach';
import { moveRefused } from '@/lib/club-money-route';
import { resolveCoachUserIdentities } from '@/lib/db';
import { isUuid } from '@/lib/utils';
import { TEAM_BILL_WORDS as BW } from '@/lib/club-event-team-bill-words';

// ---------------------------------------------------------------------------
// A TEAM'S BILL FOR EVENT TICKETS, THE COACH'S DOOR (Board Ready Stage 5 Part 5 Session 3, part 2b; ruling 55; asks 70, 75).
//
// GET ?doc=1 — the bill as a PDF: "Bill for event tickets" until the club confirms it, then the Receipt for event tickets (2a's
//              document, its Contact the head coach who sent the list, then whoever said We've sent it). Anyone who reads the
//              team's money.
// PATCH { sentOn, method?, reference? } — We've sent it: written once, on a bill still owed. Nothing reaches any book; the club
//              confirms it received. No notice (ask 75): the club's Coming due shows it in its Sent band at once.
// DELETE     — Take it back: the team's own "sent", before the club confirms (owner 2026-12-11, call 3).
//
// ⚖ WHO WRITES: the team's money people only (ruling 54: "We've sent it stays with whoever can move the team's money, as shipped";
// owner 2026-12-11, call 2), on a live season, as on a club bill. The bill's team and club are re-asserted in every write.
// File it is the Club tab's one filing door (PATCH allocations, `eventBillId`). Only while paid events are open (a team bill
// exists only then). No year parameter: the bill is addressed by its id (`coach-history-endpoint-guard`).
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ orgSlug: string; teamId: string; paymentId: string }> };
const gone = () => NextResponse.json({ error: BW.coach.refused.gone, code: 'not_found' }, { status: 404 });
const NO_MONEY = 'You do not have access to team finances. Ask the head coach to grant it.';

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { orgSlug, teamId, paymentId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const denied = denyUnless(canViewMoney(resolved.capabilities), NO_MONEY);
  if (denied) return denied;
  if (new URL(req.url).searchParams.get('doc') !== '1') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const bill = await readTeamBill(resolved.ctx.org.id, paymentId);
    if (!bill || bill.teamId !== teamId) return gone();
    const file = await teamBillPdf(resolved.ctx.org, bill.id, new URL(req.url).searchParams.get('version'));
    return file ? invoicePdfResponse(file) : gone();
  } catch (err) {
    return captureAndJson(err, { error: BW.club.failed, code: 'failed' }, 500);
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/event-bills/[paymentId]' });

/** A money person on the team's live season, and this team's bill in this club — or the refusal. */
async function writer(orgSlug: string, teamId: string, paymentId: string) {
  if (!paidEventsOpen()) return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return { error: resolved.error };
  const denied = denyUnless(canWriteMoney(resolved.assignment.capabilities), NO_MONEY);
  if (denied) return { error: denied };
  // No pre-read: the write's database function re-asserts the bill's club and team under its lock and answers not_found.
  if (!isUuid(paymentId)) return { error: gone() };
  return { ctx: resolved.ctx, who: { orgId: resolved.ctx.org.id, orgName: resolved.ctx.org.name, teamId, paymentId } };
}

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, paymentId } = await params;
  const w = await writer(orgSlug, teamId, paymentId);
  if ('error' in w) return w.error!;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  try {
    // Their name as it is now, kept on the bill (/legal 2a MUST-FIX 2: kept for the life of the club, ruled 2026-12-11).
    const me = (await resolveCoachUserIdentities(w.ctx.org.id, [w.ctx.user.id])).get(w.ctx.user.id);
    const moved = await coachSendTeamBill({
      ...w.who, userId: w.ctx.user.id, userName: me?.displayName ?? null,
      on: body.sentOn, method: body.method, reference: body.reference, expectCents: body.expectCents,
    });
    return moved.ok ? NextResponse.json({ ok: true }) : moveRefused(moved);
  } catch (err) {
    return captureAndJson(err, { error: BW.club.failed, code: 'failed' }, 500);
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/event-bills/[paymentId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, paymentId } = await params;
  const w = await writer(orgSlug, teamId, paymentId);
  if ('error' in w) return w.error!;
  try {
    // Which amount (part 3: a bill may be sent in two); none = the latest still waiting.
    const moved = await coachTakeBackTeamBill({ ...w.who, payId: new URL(req.url).searchParams.get('pay') });
    return moved.ok ? NextResponse.json({ ok: true }) : moveRefused(moved);
  } catch (err) {
    return captureAndJson(err, { error: BW.club.failed, code: 'failed' }, 500);
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/event-bills/[paymentId]' });

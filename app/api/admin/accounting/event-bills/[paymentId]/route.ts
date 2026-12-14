import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { getAuthContextWithRole, unauthorized, forbidden, type AuthContextWithRole } from '@/lib/api-auth';
import { opensEvents } from '@/lib/club-events-place';
import { canMoveClubMoney, canOpenRepMoney } from '@/lib/member-access';
import { teamIdsInScope } from '@/lib/club-team-route';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readTeamBill, teamBillDaysLate, type TeamBill } from '@/lib/club-event-team-bill-server';
import { tournamentToday } from '@/lib/timezone';
import { markTeamBillReceived, undoPaymentReceived } from '@/lib/club-event-money-server';
import { teamBillPdf } from '@/lib/club-event-receipt-server';
import { invoicePdfResponse } from '@/lib/club-sponsor-invoice-pdf';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { TEAM_BILL_WORDS as BW } from '@/lib/club-event-team-bill-words';

/**
 * A TEAM'S BILL FOR EVENT TICKETS, THE CLUB'S DOOR (Board Ready Stage 5 Part 5 Session 3, part 2a; ask 68, 69, 70). Keyed on the
 * BILL, never its list: the 90-day clean-up deletes the list and the bill stays (mig 629).
 *   GET              — the bill (JSON) and whether this member may confirm it.
 *   GET ?doc=1       — the bill as a PDF: "Bill for event tickets" until confirmed, then the Receipt for event tickets.
 *   POST { act: 'received', on, method, reference? } — Confirm received (Record received when the team never said it sent it): the
 *                      whole bill (ask 69), filed by the team or not (ask 70). The club's two lines and the team's one are written.
 *   POST { act: 'undo_received' } — a mistaken confirm undone by a visible entry (all three lines voided, kept), never deleted.
 * Who: anyone who opens Events (event money follows Events, as a family's Mark received), or anyone who moves the club's money
 * in Allocations (Coming due opens it there), limited to their team groups. Only while paid events are open.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ paymentId: string }> };

/** Events, or the club's money loop (write = may move it). A member limited to some team groups reads only their teams' bills. */
async function access(req: Request, write: boolean): Promise<{ failure: Response } | { ctx: AuthContextWithRole; mayMove: boolean; events: boolean; inScope: (b: TeamBill) => Promise<boolean> }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { failure: unauthorized() };
  const events = opensEvents({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org);
  // Events staff, or the club's money loop (Coming due): anyone else is refused.
  if (!events && !canOpenRepMoney(ctx, ctx.org)) return { failure: forbidden() };
  const mayMove = events || canMoveClubMoney(ctx, ctx.org);
  if (write && !mayMove) return { failure: forbidden() };
  const inScope = async (b: TeamBill) => {
    if (events) return true;
    const scope = await teamIdsInScope(ctx);
    return !scope || (!!b.teamId && scope.has(b.teamId));
  };
  return { ctx, mayMove, events, inScope };
}

const gone = () => NextResponse.json({ error: BW.club.gone, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await access(req, false);
  if ('failure' in gate) return gate.failure;
  const { paymentId } = await params;
  try {
    const bill = await readTeamBill(gate.ctx.org.id, paymentId);
    if (!bill || !(await gate.inScope(bill))) return gone();
    if (new URL(req.url).searchParams.get('doc') === '1') {
      const file = await teamBillPdf(gate.ctx.org, bill.id, new URL(req.url).searchParams.get('version'));
      return file ? invoicePdfResponse(file) : gone();
    }
    // Late days by Coming due's own rule, so the bill window and its Coming due row never disagree.
    return NextResponse.json({ bill, daysLate: teamBillDaysLate(bill, tournamentToday()), canMove: gate.mayMove, opensEvents: gate.events });
  } catch (err) {
    return captureAndJson(err, { error: BW.club.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/accounting/event-bills/[paymentId]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await access(req, true);
  if ('failure' in gate) return gate.failure;
  const { paymentId } = await params;
  const body = await req.json().catch(() => null) as { act?: unknown; on?: unknown; method?: unknown; reference?: unknown; expectCents?: unknown } | null;
  if (body?.act !== 'received' && body?.act !== 'undo_received') return NextResponse.json({ error: BW.club.failed, code: 'bad_request' }, { status: 400 });
  try {
    const bill = await readTeamBill(gate.ctx.org.id, paymentId);
    if (!bill || !(await gate.inScope(bill))) return gone();
    // Part 4 (mig 641): a cancelled bill's received money is already on Pending refunds; it is given back there, never undone.
    if (body.act === 'undo_received' && bill.cancelledOn) return NextResponse.json({ error: BW.cancelled.undoCancelled, code: 'cancelled' }, { status: 409 });
    // Every money act records who and when (/legal AMEND 3): the member's name as it is now, kept on the mark.
    const who = await actorOf(gate.ctx);
    const actor = { id: who.userId, name: who.name };
    const acted = body.act === 'received'
      ? await markTeamBillReceived(gate.ctx.org.id, bill.id, body, actor)
      : await undoPaymentReceived(gate.ctx.org.id, bill.id, actor);
    return acted.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: acted.error }, { status: acted.status });
  } catch (err) {
    return captureAndJson(err, { error: BW.club.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/accounting/event-bills/[paymentId]' });

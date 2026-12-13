import { NextResponse } from 'next/server';
import { getAuthContextWithRole, forbidden, unauthorized } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { hasPlanFeature } from '@/lib/plan-features';
import { onlinePaymentsOn, ONLINE_PAYMENTS_OFF_ERROR } from '@/lib/online-payments-switch';
import { canConnectPayouts, canRefundEventOnline, canRefundLeagueOnline, canRefundOnline, canSeePayouts } from '@/lib/online-payment-access';
import { factsFromRow, PAYOUTS_ACCOUNT_COLUMNS, type PayoutsAccountRow } from '@/lib/online-payment-account';
import { PAYOUTS_PROGRAMS, staffPayoutsState, type PayoutsProgram, type PayoutsStaffRead } from '@/lib/online-payment-staff-state';
import { eventTermsAgreed } from '@/lib/club-event-card';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { refundCardShows } from '@/lib/refund-words';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/payouts/state?orgSlug=…&program=tournament|league|event — the Payouts STATE and its reason, nothing else
 * (Online payments, one standard, Stage 3 Session B; U3, U6). For whoever can refund in that program (the access helpers:
 * tournaments `canRefundOnline`, house league `canRefundLeagueOnline`, events `canRefundEventOnline`), and for the owner and
 * the treasurer, who can see the card anyway. Never the card's read: no bank, no terms, no names, no deadline — the payouts
 * route stays the owner's and the treasurer's (`lib/online-payment-staff-state.ts`).
 */
/** Who may read, by program — the access helpers' own answer, one per program. */
const CAN_REFUND: Record<PayoutsProgram, typeof canRefundOnline> = {
  tournament: canRefundOnline,
  league: canRefundLeagueOnline,
  event: canRefundEventOnline,
};

const refused = () => NextResponse.json({ error: ONLINE_PAYMENTS_OFF_ERROR }, { status: 404 });

export const GET = withObservability(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  const program = params.get('program') as PayoutsProgram | null;
  if (!program || !PAYOUTS_PROGRAMS.includes(program)) return NextResponse.json({ error: 'Say which program.' }, { status: 400 });
  const ctx = await getAuthContextWithRole({ orgSlug: params.get('orgSlug') ?? undefined, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!onlinePaymentsOn()) return refused();
  // Who may read is asked FIRST, so a role without it learns nothing about the account (the payouts route's order).
  const member = { role: ctx.role, capabilities: ctx.capabilities };
  if (!CAN_REFUND[program](member, ctx.org) && !canSeePayouts(member, ctx.org)) return forbidden();

  const { data, error } = await supabaseAdmin.from('org_payment_accounts')
    .select(`${PAYOUTS_ACCOUNT_COLUMNS}, terms_version`).eq('org_id', ctx.org.id).maybeSingle();
  if (error) throw error;
  const row = data as (PayoutsAccountRow & { terms_version: string | null }) | null;
  const planOffers = hasPlanFeature(ctx.org.planId, 'online_payments');
  // A plan without online payments, on a club that never connected: nothing is offered, so there is no state to tell.
  if (!planOffers && !row) return refused();

  const facts = factsFromRow(row);
  const read: PayoutsStaffRead = {
    state: staffPayoutsState(facts, {
      planOffers,
      eventTermsClosed: program === 'event' && paidEventsOpen() && !eventTermsAgreed(row?.terms_version),
    }),
    isOwner: canConnectPayouts(member),
    disconnectedOn: row?.disconnected_at ?? null,
    policyElsewhere: refundCardShows(ctx.org),
  };
  return NextResponse.json(read);
}, { route: '/api/admin/payouts/state' });

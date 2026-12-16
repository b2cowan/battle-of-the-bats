import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { confirmReturnedPayment } from '@/lib/pay-return';
import { openSignupLink } from '@/lib/league-signup-link';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * "Confirming your payment" on a family's status page polls here (Club Tier Stage 12b; the team status route's rule). This
 * route checks the payment is this sign-up's (a session that belongs to another sign-up is unknown here); the answer is the
 * one return (lib/pay-return.ts).
 */
export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ token: string }> }) => {
  const { token } = await params;
  if (!onlinePaymentsOn()) return NextResponse.json({ state: 'unknown' }, { status: 404 });
  const sessionId = new URL(req.url).searchParams.get('session');
  if (!sessionId) return NextResponse.json({ state: 'unknown' }, { status: 404 });
  // Stage 1: the one door, past the season's clock — a family who paid the last dollar still sees it confirmed.
  const [link, { data: op }] = await Promise.all([
    openSignupLink(token, { afterCheckout: true }),
    supabaseAdmin.from('online_payments')
      .select('id, flow, season_id, signup_key, status, landed_at, stripe_account_id, updated_at')
      .eq('stripe_checkout_session_id', sessionId).maybeSingle(),
  ]);
  if (!link.ok || !op || op.flow !== 'league_signup' || op.season_id !== link.seasonId || op.signup_key !== link.signupKey) {
    return NextResponse.json({ state: 'unknown' }, { status: 404 });
  }
  return NextResponse.json({ state: await confirmReturnedPayment(op, sessionId) });
}, { route: '/api/pay/league/[token]/status' });

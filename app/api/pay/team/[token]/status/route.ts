import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { confirmReturnedPayment } from '@/lib/pay-return';
import { teamFromPayToken } from '@/lib/team-pay-view';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * "Confirming your payment" polls here (Club Tier Stage 12a). This route checks the payment is this team's; the answer —
 * the RECORD, never the redirect, and Stripe asked when the webhook is late — is the one return (lib/pay-return.ts).
 */
export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ token: string }> }) => {
  const { token } = await params;
  if (!onlinePaymentsOn()) return NextResponse.json({ state: 'unknown' }, { status: 404 });
  // The poll after Checkout: a link replaced mid-payment still confirms its own payment (see teamFromPayToken).
  const teamId = await teamFromPayToken(token, { afterCheckout: true });
  const sessionId = new URL(req.url).searchParams.get('session');
  if (!teamId || !sessionId) return NextResponse.json({ state: 'unknown' }, { status: 404 });
  const { data: op } = await supabaseAdmin.from('online_payments')
    .select('id, team_id, status, landed_at, land_error, stripe_account_id, created_at, updated_at')
    .eq('stripe_checkout_session_id', sessionId).maybeSingle();
  if (!op || op.team_id !== teamId) return NextResponse.json({ state: 'unknown' }, { status: 404 });
  return NextResponse.json({ state: await confirmReturnedPayment(op, sessionId) });
}, { route: '/api/pay/team/[token]/status' });

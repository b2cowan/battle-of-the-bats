import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { isBillingMockEnabled, isStripeConfigured } from '@/lib/billing-mock';
import { withObservability } from '@/lib/observability';
import { ourPayerPortalConfigurationId } from '@/lib/stripe-portal-config';
import { payerAccessFor } from '@/lib/team-payer-server';
import { PLANS_YOU_PAY_FOR_WORDS as W } from '@/lib/team-payer';
import { isUuid } from '@/lib/utils';

const RETURN_PATH = '/account/plans';

/**
 * POST /api/account/plans-you-pay-for/portal { orgId } — "Invoices and card" on Account › Plans you pay for (Close my account
 * S3-6, drawing tab 3). Opens Stripe's own billing page on the person's OWN billing record, for a coach team whose plan they
 * pay for, or paid for, and no longer own (lib/team-payer-server.ts `payerAccessFor`; anyone else is refused). Always the
 * payer's narrower Stripe setup (invoices, card and billing name; no cancel, no Renew, no plan buttons, ask 1), and it
 * returns to the same page, never to a team page the person can no longer open.
 */
export const POST = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { orgId?: unknown };
  const orgId = typeof body.orgId === 'string' && isUuid(body.orgId) ? body.orgId : null;
  if (!orgId) return NextResponse.json({ error: W.refused, code: 'not_the_payer' }, { status: 403 });

  const access = await payerAccessFor(user.id, orgId);
  if (!access) return NextResponse.json({ error: W.refused, code: 'not_the_payer' }, { status: 403 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
  // Dev mock: there is no Stripe page; come straight back (card and invoices are exercised in Stripe test mode).
  if (isBillingMockEnabled()) return NextResponse.json({ url: `${appUrl}${RETURN_PATH}` });
  if (!isStripeConfigured()) return NextResponse.json({ error: 'Billing portal is not configured.' }, { status: 503 });

  const { stripe } = await import('@/lib/stripe');
  let configuration: string;
  try {
    configuration = await ourPayerPortalConfigurationId(stripe);
  } catch (error) {
    // Never Stripe's dashboard default: it offers Cancel and Renew, which this page deliberately does not.
    console.error('[plans you pay for] the payer portal configuration could not be found or created:', error);
    return NextResponse.json({ error: 'Billing portal is not configured.' }, { status: 503 });
  }
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: access.customerId,
      configuration,
      return_url: `${appUrl}${RETURN_PATH}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[plans you pay for] Stripe refused the billing page:', error);
    return NextResponse.json({ error: W.failedToOpen }, { status: 502 });
  }
}, { route: '/api/account/plans-you-pay-for/portal' });

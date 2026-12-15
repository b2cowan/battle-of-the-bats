import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { deleteOrganization } from '@/lib/org-delete-server';
import { PLAN_CONFIG } from '@/lib/plan-config';
import type { OrgPlan } from '@/lib/types';
import { withObservability } from '@/lib/observability';
import { inFlightRefusal, moneyInFlight, readOutstanding } from '@/lib/online-payment-endings';
import { countOrgFiles, type OrgFilesResult } from '@/lib/org-storage-purge';
import { readOrgLegacyResourceKeys } from '@/lib/resource-file-server';

/**
 * The delete now removes the club's stored files after its rows (Board Ready Stage 0a): six stores walked and emptied, which
 * for a large club takes longer than an ordinary request. The same ceiling as the console's other long jobs.
 */
export const maxDuration = 300;

type OrgRow = {
  id: string;
  name: string;
  slug: string;
  plan_id: string;
  subscription_status: string | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
};

export const GET = withObservability(async (_req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('delete_records');
  if (auth.response) return auth.response;

  const { id } = await params;

  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .select('id, name, slug, plan_id, subscription_status, stripe_subscription_id, stripe_customer_id')
    .eq('id', id)
    .single<OrgRow>();

  if (orgError || !org) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }

  const [memberCount, tournamentCount, coachesLinkCount, retentionCount] = await Promise.all([
    supabaseAdmin
      .from('organization_members')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', id),
    supabaseAdmin
      .from('tournaments')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', id)
      .neq('status', 'archived'),
    supabaseAdmin
      .from('team_org_links')
      .select('*', { count: 'exact', head: true })
      .eq('linked_org_id', id),
    supabaseAdmin
      .from('billing_retained_records')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', id)
      .eq('retained_state', 'retained_inactive'),
  ]);

  const hasActiveSubscription =
    !!org.stripe_subscription_id && org.subscription_status !== 'canceled';
  // 12d-2 (owner ruling 2): the window names the money in flight before Delete is pressed, as the refusal will.
  const outstanding = await readOutstanding(id).catch(() => null);
  const inFlight = outstanding ? moneyInFlight(outstanding) : [];
  // Board Ready Stage 0a: the window names the stored files the delete removes. A count that can't be read says so (null);
  // it never blocks the window, and the delete itself still removes what it finds.
  const legacyKeys = await readOrgLegacyResourceKeys(id).catch(() => null);
  const files = await countOrgFiles({ storage: supabaseAdmin.storage, orgId: id, legacyResourceKeys: legacyKeys ?? [] })
    .catch((): OrgFilesResult => ({ removed: 0, byBucket: {}, failed: [{ bucket: '*', keyOrPrefix: `${id}/`, message: 'count failed' }] }));
  const filesCounted = !!legacyKeys && files.failed.length === 0;

  return NextResponse.json({
    orgName: org.name,
    orgSlug: org.slug,
    planLabel: PLAN_CONFIG[org.plan_id as OrgPlan]?.label ?? org.plan_id,
    subscriptionStatus: org.subscription_status,
    stripeSubscriptionId: org.stripe_subscription_id,
    stripeCustomerId: org.stripe_customer_id,
    hasActiveSubscription,
    memberCount: memberCount.count ?? 0,
    tournamentCount: tournamentCount.count ?? 0,
    coachesLinkCount: coachesLinkCount.count ?? 0,
    retentionRecordCount: retentionCount.count ?? 0,
    paymentsInFlight: !outstanding ? 'Couldn’t read this club’s online payments. Try again.' : inFlight.length ? inFlightRefusal(inFlight) : null,
    fileCount: filesCounted ? files.removed : null,
    filesByBucket: filesCounted ? files.byBucket : null,
  });
}, { route: '/api/platform-admin/orgs/[id]/delete' });

export const DELETE = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('delete_records');
  if (auth.response) return auth.response;

  const { id } = await params;
  const body = await req.json().catch(() => ({})) as {
    reason?: string;
    confirmSlug?: string;
    notifyOwner?: boolean;
    deleteStripeCustomer?: boolean;
  };
  const reason = typeof body.reason === 'string' && body.reason.trim()
    ? body.reason.trim()
    : null;
  const confirmSlug = typeof body.confirmSlug === 'string' ? body.confirmSlug.trim() : '';
  const notifyOwner = body.notifyOwner === true;
  const deleteStripeCustomer = body.deleteStripeCustomer === true;

  if (!reason) {
    return NextResponse.json({ error: 'Reason is required.' }, { status: 400 });
  }

  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .select('id, name, slug, plan_id, subscription_status, stripe_subscription_id, stripe_customer_id')
    .eq('id', id)
    .single<OrgRow>();

  if (orgError || !org) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }

  if (confirmSlug !== org.slug) {
    return NextResponse.json(
      { error: `Slug confirmation does not match. Expected "${org.slug}".` },
      { status: 400 }
    );
  }

  // The delete itself is one lib function (Close my account Stage 6, S2-1): the nightly wipe deletes a paid coach team through
  // the same path. Staff's refusals are unchanged: a live subscription, money in flight, a pay page still open.
  const result = await deleteOrganization(id, { email: auth.user.email!, userId: auth.user.id, label: 'operator delete' }, {
    reason, notifyOwner, deleteStripeCustomer,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, ...(result.inFlight !== undefined ? { inFlight: result.inFlight } : {}) },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    deletedSlug: result.deletedSlug,
    stripeCustomerWarning: result.stripeCustomerWarning,
    filesRemoved: result.filesRemoved,
    filesFailed: result.filesFailed,
  });
}, { route: '/api/platform-admin/orgs/[id]/delete' });

import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getStripe } from './stripe';
import { captureError } from './observability';
import { getOrgMemberDisplayNames } from './db';
import { reachableEmail } from './account-reachable';
import { sendEmail, ownerSteppedDownHtml } from './email';
import { membersLabel } from './member-access';
import { writeOrgAudit } from './org-audit';
import { hasOpenClosure } from './account-close-server';
import { longestStandingFirst, type OtherOwner, type StepDownFacts, type StepDownThen } from './owner-step-down';

/** Server half of Step down as owner (rules and words: lib/owner-step-down.ts; the door: app/api/admin/members/step-down). */

type OwnerRow = { id: string; user_id: string; accepted_at: string | null; invited_at: string | null };

/** The club's other ACTIVE owners, longest-standing first, named as the board names them. Throws on a failed read. */
export async function otherActiveOwners(orgId: string, callerUserId: string): Promise<OtherOwner[]> {
  const { data, error } = await supabaseAdmin.from('organization_members')
    .select('id, user_id, accepted_at, invited_at')
    .eq('organization_id', orgId).eq('role', 'owner').eq('status', 'active')
    .neq('user_id', callerUserId);
  if (error) throw error;
  // An owner whose account is closing is no one to hand the club to (/review 2026-12-23, as the co-owner door refuses one).
  const candidates = ((data ?? []) as OwnerRow[]).filter(r => !!r.user_id);
  const closing = await Promise.all(candidates.map(r => hasOpenClosure(r.user_id)));
  const rows = longestStandingFirst(candidates.filter((_, i) => !closing[i]));
  const names = await getOrgMemberDisplayNames(orgId, rows.map(r => r.user_id)).catch(() => ({} as Record<string, string>));
  return rows.map(r => ({ memberId: r.id, userId: r.user_id, name: names[r.user_id] ?? 'Another owner' }));
}

/** The plan's billing email: the club's Stripe customer's address, or null with no customer (or one Stripe deleted). */
async function billingEmail(orgId: string): Promise<{ customerId: string; email: string | null; charged: boolean } | null> {
  const { data: org, error } = await supabaseAdmin.from('organizations').select('stripe_customer_id, stripe_subscription_id').eq('id', orgId)
    .maybeSingle<{ stripe_customer_id: string | null; stripe_subscription_id: string | null }>();
  if (error) throw error;
  if (!org?.stripe_customer_id) return null;
  const customer = await getStripe().customers.retrieve(org.stripe_customer_id);
  if ('deleted' in customer && customer.deleted) return null;
  // The webhook clears the subscription id when a subscription ends, so a kept customer with none charges nothing.
  return { customerId: org.stripe_customer_id, email: (customer as { email?: string | null }).email ?? null, charged: !!org.stripe_subscription_id };
}

const same = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** The move happens only to an address that takes mail (the route's reachableEmail): the window promises no more. */
async function movesToReachable(to: OtherOwner | undefined): Promise<boolean> {
  if (!to) return false;
  const { data } = await supabaseAdmin.auth.admin.getUserById(to.userId).catch(() => ({ data: null }));
  return !!reachableEmail(data?.user ?? null);
}

/** What the window reads before it opens. A failed Stripe read leaves the plan line out rather than failing the window. */
export async function readStepDownFacts(orgId: string, callerUserId: string): Promise<StepDownFacts> {
  const [otherOwners, admins, caller] = await Promise.all([
    otherActiveOwners(orgId, callerUserId),
    supabaseAdmin.from('organization_members').select('user_id')
      .eq('organization_id', orgId).eq('role', 'admin').eq('status', 'active'),
    supabaseAdmin.auth.admin.getUserById(callerUserId),
  ]);
  if (admins.error) throw admins.error;
  const adminIds = (admins.data ?? []).map(a => a.user_id as string).filter(Boolean);
  const adminNames = adminIds.length
    ? await getOrgMemberDisplayNames(orgId, adminIds.slice(0, 1)).catch(() => ({} as Record<string, string>))
    : {};
  let billed: Awaited<ReturnType<typeof billingEmail>> = null;
  try {
    billed = await billingEmail(orgId);
  } catch (e) {
    console.error('[step-down] reading the billing email failed:', e);
  }
  return {
    otherOwners,
    adminCount: adminIds.length,
    firstAdminName: adminIds[0] ? adminNames[adminIds[0]] ?? null : null,
    billedTo: billed?.email ?? null,
    charged: !!billed?.charged,
    billingMoves: same(billed?.email, caller.data?.user?.email) && await movesToReachable(otherOwners[0]),
  };
}

/**
 * ⚖ Ruling 7: the billing email moves to the remaining owner only when it is the stepping-down owner's own address, as
 * closing an account moves it (lib/account-close-server.ts `moveStripeCustomerEmails`, which matches by address across
 * every customer; this one is scoped to the one club). The card is never touched. True when it moved. Never throws: the
 * owner has already stepped down, and a failure is reported for us to fix, not shown as a failed step-down.
 */
export async function moveBillingEmail(orgId: string, fromEmail: string | null | undefined, toEmail: string | null): Promise<boolean> {
  if (!fromEmail || !toEmail) return false;
  try {
    const billed = await billingEmail(orgId);
    if (!billed || !same(billed.email, fromEmail)) return false;
    await getStripe().customers.update(billed.customerId, { email: toEmail });
    return true;
  } catch (e) {
    await captureError(e, {
      title: 'Step down as owner: the billing email did not move', org: { id: orgId },
      requestContext: { step: 'owner_step_down_billing_email' }, marksRequestCaptured: false,
    });
    return false;
  }
}

/**
 * Ruling 6: every other active owner gets an email, and the one who stepped down a copy. AWAITED (Amplify drops an
 * un-awaited send), each send on its own, best effort: the step-down has happened whatever the mail does.
 */
export async function tellOwnersOfStepDown(p: {
  org: { id: string; name: string; slug: string } & NonNullable<Parameters<typeof membersLabel>[0]>;
  stepperUserId: string;
  stepperName: string | null;
  then: StepDownThen;
  remaining: OtherOwner[];
  billingMovedTo: OtherOwner | null;
}): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
  const membersUrl = `${appUrl}/auth/login?next=${encodeURIComponent(`/${p.org.slug}/admin/org/members`)}`;
  const subjectWho = p.stepperName ?? 'An owner';
  const send = async (userId: string, toStepper: boolean) => {
    try {
      const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
      const to = reachableEmail(data?.user ?? null);
      if (!to) return;
      const moved = p.billingMovedTo ? { name: p.billingMovedTo.name, toYou: p.billingMovedTo.userId === userId } : null;
      await sendEmail(
        to,
        toStepper ? `You stepped down as an owner of ${p.org.name}` : `${subjectWho} stepped down as an owner of ${p.org.name}`,
        ownerSteppedDownHtml({
          orgName: p.org.name, stepperName: p.stepperName, then: p.then, toStepper,
          billingMovedTo: moved, openUrl: toStepper ? `${appUrl}/auth/login?next=${encodeURIComponent(`/${p.org.slug}/admin`)}` : membersUrl,
          boardWord: membersLabel(p.org),
        }),
        { kind: 'org_owner_stepped_down', orgId: p.org.id, askedBy: p.stepperUserId },
      );
    } catch (e) {
      console.error('[step-down] an owner notice failed:', e);
    }
  };
  for (const owner of p.remaining) await send(owner.userId, false);
  await send(p.stepperUserId, true);
}

/** The club's record of a step-down that was put back (another owner stepped down at the same moment). Best effort. */
export async function recordStepDownUndone(orgId: string, userId: string, why: 'another_owner' | 'not_counted' | 'not_done'): Promise<void> {
  await writeOrgAudit(orgId, userId, userId, 'role_changed', why === 'not_done'
    ? { before: 'owner', after: 'owner', stepDownNotDone: true }
    : { before: 'admin', after: 'owner', stepDownPutBack: true, ...(why === 'not_counted' ? { notCounted: true } : {}) });
}

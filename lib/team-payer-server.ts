import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrgMemberDisplayNames } from './db';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { TEAM_PAYER_WORDS, payerGateRefusal, type TeamBillingFacts, type TeamPayerView } from './team-payer';

/**
 * The payer gate's reads (Close my account, Stage 3; the rule is lib/team-payer.ts). A coach team's card, invoices and plan
 * belong to its billing owner, who may no longer be its owner after a handover or a head coach stepping in.
 */

/** A coach team's billing facts, or null for anything that is not a coach team's own organization. */
export async function readTeamBillingFacts(orgId: string): Promise<(TeamBillingFacts & { stripeCustomerId: string | null }) | null> {
  const { data, error } = await supabaseAdmin
    .from('team_workspaces')
    .select('billing_mode, billing_owner_user_id, stripe_customer_id')
    .eq('workspace_org_id', orgId)
    .maybeSingle<{ billing_mode: string | null; billing_owner_user_id: string | null; stripe_customer_id: string | null }>();
  if (error) throw new Error(`Couldn’t read the team’s billing: ${error.message}`);
  if (!data) return null;
  return { billingMode: data.billing_mode, billingOwnerUserId: data.billing_owner_user_id, stripeCustomerId: data.stripe_customer_id };
}

/**
 * The route half of must-fix 1: on a coach team, a door into the billing record (the card and invoices, a plan move on the
 * running subscription, a club purchase) answers 403 to anyone but the payer. Null = go on. A club is never refused here.
 */
export async function refuseNonPayer(
  org: { id: string; accountKind?: string | null; planId?: string | null },
  viewerUserId: string,
): Promise<Response | null> {
  if (!isTeamWorkspaceOrg(org)) return null;
  const facts = await readTeamBillingFacts(org.id);
  if (!payerGateRefusal(facts, viewerUserId)) return null;
  return Response.json({ error: TEAM_PAYER_WORDS.refused, code: 'not_the_payer' }, { status: 403 });
}

/** What the plan page says in place of the payer's panels (the cancel preflight carries it). Null for a club. */
export async function readTeamPayerView(
  org: { id: string; accountKind?: string | null; planId?: string | null },
  viewerUserId: string,
): Promise<TeamPayerView | null> {
  if (!isTeamWorkspaceOrg(org)) return null;
  const facts = await readTeamBillingFacts(org.id);
  // The page's panels follow a coach-paid plan only: on staff free time the Keep Premium door stays (the route still refuses
  // the old payer's card and invoices if the team was paid for before its free time).
  if (!facts || facts.billingMode !== 'team_direct') return null;
  const you = !payerGateRefusal(facts, viewerUserId);
  let name: string | null = null;
  if (!you && facts.billingOwnerUserId) {
    // The name the team knows them by (they stay on its staff after handing over, S3-4); none once they have left it.
    const names = await getOrgMemberDisplayNames(org.id, [facts.billingOwnerUserId]).catch(() => ({} as Record<string, string>));
    name = names[facts.billingOwnerUserId] ?? null;
  }
  return { you, name, billed: !!facts.stripeCustomerId };
}

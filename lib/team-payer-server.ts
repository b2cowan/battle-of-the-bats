import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrgMemberDisplayNames } from './db';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { cache } from 'react';
import {
  PAYER_STOPPED_REASON, TEAM_PAYER_WORDS, payerCardState, payerGateRefusal, teamWasPaidFor,
  type PlanYouPayFor, type TeamBillingFacts, type TeamPayerView,
} from './team-payer';
import { readPendingEnding } from './plan-ending-server';
import { hasRealSubscription } from './plan-ending';
import { formatStoredDate } from './timezone';
import { PLAN_CONFIG } from './plan-config';
import { orgOwnerEmails } from './notify-recipients';
import { planStanding } from './account-close';
import { sendEmail, teamPlanRenewsAgainHtml, teamPlanStoppedByPayerHtml } from './email';
import { possessive } from './utils';
import type { OrgPlan } from './types';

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
 * Was the coach team a checkout names for reactivation paid for before (S3-7)? False when no team is named (a brand-new team
 * has no workspace yet) or the slug names no coach team. The checkout's own reactivation check has already refused a slug
 * the buyer may not take up.
 */
export async function reactivatedTeamWasPaidFor(reactivateOrgSlug: string | null | undefined): Promise<boolean> {
  if (!reactivateOrgSlug) return false;
  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations').select('id').eq('slug', reactivateOrgSlug).maybeSingle<{ id: string }>();
  if (orgError) throw new Error(`Couldn’t read the team: ${orgError.message}`);
  if (!org) return false;
  const { data, error } = await supabaseAdmin
    .from('team_workspaces').select('stripe_subscription_id').eq('workspace_org_id', org.id)
    .maybeSingle<{ stripe_subscription_id: string | null }>();
  if (error) throw new Error(`Couldn’t read the team’s billing: ${error.message}`);
  return teamWasPaidFor(data ? { stripeSubscriptionId: data.stripe_subscription_id } : null);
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
  let payerOwns = false;
  if (!you && facts.billingOwnerUserId) {
    const { data: seat } = await supabaseAdmin.from('organization_members').select('id').eq('organization_id', org.id)
      .eq('user_id', facts.billingOwnerUserId).eq('role', 'owner').eq('status', 'active').maybeSingle<{ id: string }>();
    payerOwns = !!seat;
    // The name the team knows them by (they stay on its staff after handing over, S3-4); none once they have left it.
    const names = await getOrgMemberDisplayNames(org.id, [facts.billingOwnerUserId]).catch(() => ({} as Record<string, string>));
    name = names[facts.billingOwnerUserId] ?? null;
  }
  return { you, name, billed: !!facts.stripeCustomerId, payerOwns };
}

/* ════════════════════════════════════════════════════════════════════════════════════════════════
 * ACCOUNT › PLANS YOU PAY FOR (S3-6; the rules and words are lib/team-payer.ts). Two sources, because the team's own row
 * forgets the payer the moment the new owner takes the plan up with their own card:
 *   - LIVE: the coach team rows whose billing record is still the person's (`team_direct`, a Stripe customer, billing owner =
 *     them) on a team they do not own;
 *   - ENDED: the hand-over's own record line (`org_audit_log` 'team_handed_over'), which keeps the payer and their Stripe
 *     customer (/accounting recommendation 5), for a team whose row no longer names them.
 * A team the person owns again is on neither list: its own plan page shows it, as for any owner. Every organization is
 * checked to be a coach team by the one test (a club that was once a portal keeps a tombstone workspace row).
 * ════════════════════════════════════════════════════════════════════════════════════════════════ */

type PayerLiveRow = {
  workspace_org_id: string; rep_team_id: string | null; primary_owner_user_id: string | null;
  stripe_customer_id: string | null; stripe_subscription_id: string | null; current_period_end: string | null;
};
type HandoverAuditRow = { org_id: string; created_at: string; payload: Record<string, unknown> | null };
type PayerOrg = { id: string; name: string; plan_id: string | null; account_kind: string | null; subscription_status: string | null };

/** What the payer reads, before dates and names: the team, its live row (if still theirs) or the hand-over's line. */
type PayerSource = {
  orgId: string;
  org: PayerOrg;
  live: PayerLiveRow | null;
  handover: { customerId: string; paidThrough: string | null; endedAt: string | null } | null;
  ownerUserIds: string[];
  primaryOwnerUserId: string | null;
};

async function readPayerSources(userId: string, onlyOrgId?: string): Promise<PayerSource[]> {
  let liveQuery = supabaseAdmin.from('team_workspaces')
    .select('workspace_org_id, rep_team_id, primary_owner_user_id, stripe_customer_id, stripe_subscription_id, current_period_end')
    .eq('billing_owner_user_id', userId).eq('billing_mode', 'team_direct').not('stripe_customer_id', 'is', null);
  let auditQuery = supabaseAdmin.from('org_audit_log').select('org_id, created_at, payload')
    .eq('action', 'team_handed_over').eq('payload->>billingOwnerUserId', userId).order('created_at', { ascending: false });
  if (onlyOrgId) {
    liveQuery = liveQuery.eq('workspace_org_id', onlyOrgId);
    auditQuery = auditQuery.eq('org_id', onlyOrgId);
  }
  const [{ data: liveRows, error: liveError }, { data: auditRows, error: auditError }] = await Promise.all([
    liveQuery.returns<PayerLiveRow[]>(), auditQuery.returns<HandoverAuditRow[]>(),
  ]);
  if (liveError) throw new Error(`Couldn’t read the plans you pay for: ${liveError.message}`);
  if (auditError) throw new Error(`Couldn’t read the plans you paid for: ${auditError.message}`);

  const live = new Map((liveRows ?? []).map(r => [r.workspace_org_id, r]));
  const handover = new Map<string, NonNullable<PayerSource['handover']>>();
  for (const row of auditRows ?? []) {
    const p = row.payload ?? {};
    const customerId = typeof p.previousStripeCustomerId === 'string' ? p.previousStripeCustomerId : null;
    const plan = (p.plan ?? null) as { kind?: string; paidThrough?: string | null } | null;
    // Any hand-over of a team this person paid for, whatever it did to the plan: when the payer stayed on (the plan was already
    // ending, or they were not the one handing over), the live list shows it until the new owner takes the plan up, and this
    // line keeps their invoices after. The ended date is known only when the hand-over ended the plan itself.
    if (p.billingMode !== 'team_direct' || !customerId) continue;
    if (live.has(row.org_id) || handover.has(row.org_id)) continue; // newest first: the latest hand-over wins
    handover.set(row.org_id, {
      customerId,
      paidThrough: plan?.kind === 'ends' ? plan.paidThrough ?? null : null,
      endedAt: plan?.kind === 'ended_now' ? row.created_at : null,
    });
  }

  const orgIds = [...new Set([...live.keys(), ...handover.keys()])];
  if (orgIds.length === 0) return [];
  const [{ data: orgs, error: orgError }, { data: owners, error: ownerError }] = await Promise.all([
    supabaseAdmin.from('organizations').select('id, name, plan_id, account_kind, subscription_status').in('id', orgIds).returns<PayerOrg[]>(),
    supabaseAdmin.from('organization_members').select('organization_id, user_id')
      .in('organization_id', orgIds).eq('role', 'owner').eq('status', 'active')
      .returns<{ organization_id: string; user_id: string | null }[]>(),
  ]);
  if (orgError) throw new Error(`Couldn’t read the teams: ${orgError.message}`);
  if (ownerError) throw new Error(`Couldn’t read the teams’ owners: ${ownerError.message}`);

  const out: PayerSource[] = [];
  for (const org of orgs ?? []) {
    if (!isTeamWorkspaceOrg({ accountKind: org.account_kind, planId: org.plan_id })) continue;
    const ownerUserIds = (owners ?? []).filter(o => o.organization_id === org.id && o.user_id).map(o => o.user_id!);
    if (ownerUserIds.includes(userId)) continue; // an owner again: the plan page is theirs
    const row = live.get(org.id) ?? null;
    out.push({
      orgId: org.id, org, live: row, handover: row ? null : handover.get(org.id) ?? null, ownerUserIds,
      primaryOwnerUserId: row?.primary_owner_user_id ?? null,
    });
  }
  return out;
}

/** The team names, for a set of coach team organizations (the rep team's name, else the organization's). */
async function teamNamesOf(sources: PayerSource[]): Promise<Record<string, string>> {
  const { data, error } = await supabaseAdmin.from('team_workspaces').select('workspace_org_id, rep_team_id, primary_owner_user_id')
    .in('workspace_org_id', sources.map(x => x.orgId))
    .returns<{ workspace_org_id: string; rep_team_id: string | null; primary_owner_user_id: string | null }[]>();
  if (error) throw new Error(`Couldn’t read the teams: ${error.message}`);
  const teamIds = (data ?? []).map(r => r.rep_team_id).filter((id): id is string => !!id);
  const { data: teams, error: teamError } = teamIds.length
    ? await supabaseAdmin.from('rep_teams').select('id, name').in('id', teamIds).returns<{ id: string; name: string }[]>()
    : { data: [] as { id: string; name: string }[], error: null };
  if (teamError) throw new Error(`Couldn’t read the teams: ${teamError.message}`);
  const out: Record<string, string> = {};
  for (const x of sources) {
    const ws = (data ?? []).find(r => r.workspace_org_id === x.orgId);
    if (ws && !x.primaryOwnerUserId) x.primaryOwnerUserId = ws.primary_owner_user_id;
    out[x.orgId] = (ws?.rep_team_id && teams?.find(t => t.id === ws.rep_team_id)?.name) || x.org.name;
  }
  return out;
}

/**
 * The phone row's question: does this person pay, or did they pay, for a coach team plan they don't own? Their team names
 * (sorted), or an empty list. One read per request (the Account page and its layout both ask). Never throws: a failed read
 * hides the row, and the page itself says so if opened.
 */
export const readPlansYouPayForTeams = cache(async (userId: string): Promise<string[]> => {
  try {
    const sources = await readPayerSources(userId);
    if (sources.length === 0) return [];
    const names = await teamNamesOf(sources);
    // The phone row names the plans still on the card first, as the page lists them.
    return [...sources.filter(x => x.live), ...sources.filter(x => !x.live)].map(x => names[x.orgId]);
  } catch (error) {
    console.error('[plans you pay for] the row could not be read:', error);
    return [];
  }
});

const day = (iso: string | null | undefined) => (iso ? formatStoredDate(iso, { withYear: true }) : null);

/** The page's cards: the plans still on the person's card first, then the ended ones, each by team name. */
export async function readPlansYouPayFor(userId: string): Promise<(PlanYouPayFor & { canStop: boolean })[]> {
  const sources = await readPayerSources(userId);
  if (sources.length === 0) return [];
  const teamNames = await teamNamesOf(sources);
  const cards = await Promise.all(sources.map(async x => {
    const pending = x.live ? await readPendingEnding(x.orgId) : null;
    const state = payerCardState({ live: !!x.live, subscriptionStatus: x.org.subscription_status, pendingEnding: !!pending });
    const ownerId = x.primaryOwnerUserId && x.ownerUserIds.includes(x.primaryOwnerUserId) ? x.primaryOwnerUserId : x.ownerUserIds[0] ?? null;
    const names = ownerId ? await getOrgMemberDisplayNames(x.orgId, [ownerId]).catch(() => ({} as Record<string, string>)) : {};
    const plan = x.org.plan_id && x.org.plan_id in PLAN_CONFIG ? PLAN_CONFIG[x.org.plan_id as OrgPlan].label : null;
    const date = state === 'wont_renew' ? day(pending?.effectiveAt)
      : state === 'ended' ? (x.live ? day(x.live.current_period_end) : day(x.handover?.paidThrough ?? x.handover?.endedAt))
        : day(x.live?.current_period_end);
    const stoppedOn = pending && pending.reason === PAYER_STOPPED_REASON && pending.createdBy === userId
      ? formatStoredDate(pending.createdAt, { withYear: false }) : null;
    return {
      orgId: x.orgId,
      teamName: teamNames[x.orgId],
      state,
      planLabel: x.live ? plan : null,
      date,
      ownerName: ownerId ? names[ownerId] ?? null : null,
      stoppedOn,
      standing: planStanding(x.org.subscription_status),
      // Stop renewing runs the ending at Stripe's renewal date: a plan with no real subscription (a dev mock) has none.
      canStop: state === 'renews' && hasRealSubscription({ subscriptionId: x.live?.stripe_subscription_id ?? null, subscriptionStatus: x.org.subscription_status }),
    };
  }));
  const order = (c: PlanYouPayFor) => (c.state === 'ended' ? 1 : 0);
  return [...cards.filter(c => order(c) === 0), ...cards.filter(c => order(c) === 1)];
}

/**
 * The team's owners hear that the plan won't renew on the payer's card (team_plan_stopped_by_payer): the payer's own Stop
 * renewing (S3-6) and a close that stops it (Close my account, Stage 4 ask). Each send AWAITED (Amplify drops an un-awaited
 * send) and best effort: the plan IS stopped either way, so nothing here throws.
 */
export async function tellOwnersPayerStopped(p: { orgId: string; payerUserId: string; teamName: string; slug?: string | null; endsAt: string | null; unpaid?: boolean }): Promise<void> {
  try {
    const [owners, names, slug] = await Promise.all([
      orgOwnerEmails(p.orgId),
      getOrgMemberDisplayNames(p.orgId, [p.payerUserId]).catch(() => ({} as Record<string, string>)),
      p.slug !== undefined ? Promise.resolve(p.slug)
        : supabaseAdmin.from('organizations').select('slug').eq('id', p.orgId).maybeSingle<{ slug: string }>().then(r => r.data?.slug ?? null),
    ]);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
    const paidThrough = p.endsAt ? formatStoredDate(p.endsAt, { withYear: true, longMonth: true }) : null;
    for (const owner of owners) {
      await sendEmail(
        owner.email,
        `${possessive(p.teamName)} plan won’t renew`,
        teamPlanStoppedByPayerHtml({
          teamName: p.teamName, payerName: names[p.payerUserId] ?? null, paidThrough, unpaid: p.unpaid,
          openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${slug ?? ''}/coaches`)}`,
        }),
        { kind: 'team_plan_stopped_by_payer', orgId: p.orgId, askedBy: p.payerUserId },
      ).catch(error => console.error('[plans you pay for] an owner email failed:', error));
    }
  } catch (error) {
    console.error('[plans you pay for] the owners could not be emailed:', error);
  }
}

/**
 * Close my account Stage 4 (owner 2026-12-15): an undo kept a plan renewing again on the payer's card, after the close told the
 * team's owners it won't renew (`tellOwnersPayerStopped`). The same owners hear it renews again. Awaited, one by one (Amplify
 * drops an un-awaited send); best effort: an email that fails never fails the undo.
 */
export async function tellOwnersPayerResumed(p: { orgId: string; payerUserId: string; teamName: string; renewsOn: string | null }): Promise<void> {
  try {
    const [owners, names, org] = await Promise.all([
      orgOwnerEmails(p.orgId),
      getOrgMemberDisplayNames(p.orgId, [p.payerUserId]).catch(() => ({} as Record<string, string>)),
      supabaseAdmin.from('organizations').select('slug').eq('id', p.orgId).maybeSingle<{ slug: string }>().then(r => r.data?.slug ?? null),
    ]);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
    const renewsOn = p.renewsOn ? formatStoredDate(p.renewsOn, { withYear: true, longMonth: true }) : null;
    for (const owner of owners) {
      await sendEmail(
        owner.email,
        `${possessive(p.teamName)} plan renews again`,
        teamPlanRenewsAgainHtml({
          teamName: p.teamName, payerName: names[p.payerUserId] ?? null, renewsOn,
          openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org ?? ''}/coaches`)}`,
        }),
        { kind: 'team_plan_renews_again', orgId: p.orgId, askedBy: p.payerUserId },
      ).catch(error => console.error('[account-close] an owner email failed:', error));
    }
  } catch (error) {
    console.error('[account-close] the owners could not be told the plan renews again:', error);
  }
}

/**
 * The two routes' gate (S3-6): is this person the payer of this coach team's plan (its live billing record), or were they
 * (the hand-over's record), on a team they do not own? Their Stripe customer, or null. The customer is always the person's
 * OWN (one per buyer, lib/team-checkout-customer.ts), so Stripe's page never shows anyone else's billing.
 */
export async function payerAccessFor(userId: string, orgId: string): Promise<{ customerId: string; live: boolean; teamName: string } | null> {
  const [source] = await readPayerSources(userId, orgId);
  if (!source) return null;
  const customerId = source.live?.stripe_customer_id ?? source.handover?.customerId ?? null;
  if (!customerId) return null;
  const names = await teamNamesOf([source]);
  return { customerId, live: !!source.live?.stripe_customer_id, teamName: names[source.orgId] };
}

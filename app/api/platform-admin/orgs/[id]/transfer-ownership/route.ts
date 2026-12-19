import { NextRequest, NextResponse } from 'next/server';
import { planStanding } from '@/lib/account-close';
import { requirePlatformPower } from '@/lib/platform-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { WAITING_ROLE_CLEARED } from '@/lib/waiting-board-role';
import { LEVEL_LIMIT_CLEARED, TOURNAMENT_LIMIT_CLEARED } from '@/lib/member-access';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';
import { getOrgMemberDisplayNames } from '@/lib/db';
import { getActiveTeamMembership, syncTournamentGrantProjection } from '@/lib/coach-membership';
import { readPendingEnding } from '@/lib/plan-ending-server';
import { formatStoredDate } from '@/lib/timezone';
import { reachableEmail } from '@/lib/account-reachable';
import { sendEmail, teamHandedOverByYouHtml, teamHandedOverToYouHtml, type HandoverPlanLine } from '@/lib/email';
import { HANDOVER_REFUSAL, HANDOVER_STATUS, handOverTeam, type HandoverPlan, type HandoverRefusal, type HandoverWorkspace } from '@/lib/team-handover';
import { SUPPORT_TRANSFER_REFUSAL, SUPPORT_TRANSFER_WORDS, type SupportTransferPlan } from '@/lib/team-handover-words';
import { handoverDeps } from '@/lib/team-handover-server';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { isUuid } from '@/lib/utils';

type MemberRow = {
  user_id: string;
  role: string;
  status: string;
};

/**
 * Support's Make owner (the support console's People tab). On a CLUB: the chosen member becomes owner and every owner before
 * them an admin, as it always has. On a COACH TEAM (Close my account S3-8, owner 2026-12-14; drawing tab 6) it is the owner's
 * own handover (lib/team-handover.ts), run for every active owner: the new owner must be one of the team's active coaches,
 * the old owners become coaches, the team's owner record moves, and a plan an outgoing owner pays for stops renewing (the
 * operator door), paid through its date. GET answers what the window says before the press: the same checks, nothing written.
 */

const dateOf = (iso: string | null) => (iso ? formatStoredDate(iso, { withYear: true, longMonth: true }) : null);

/**
 * The coach team's facts both doors need, or null when the organization is not a coach team (a club keeps its old path). The
 * organization's own kind decides first: a club that was a portal keeps its workspace row as a tombstone (the flip), and it
 * is a club.
 */
async function readCoachTeam(orgId: string, members: MemberRow[]) {
  const { data: org, error: orgError } = await supabaseAdmin.from('organizations').select('account_kind, plan_id').eq('id', orgId)
    .maybeSingle<{ account_kind: string | null; plan_id: string | null }>();
  if (orgError) throw new Error(`Couldn’t read the organization: ${orgError.message}`);
  if (!isTeamWorkspaceOrg(org ? { accountKind: org.account_kind, planId: org.plan_id } : null)) return null;
  const ws = await handoverDeps.readWorkspace(orgId);
  if (!ws?.teamId) return null;
  const outgoing = members.filter(m => m.role === 'owner' && m.status === 'active').map(m => m.user_id);
  const [{ data: team }, { data: billing }] = await Promise.all([
    supabaseAdmin.from('rep_teams').select('name').eq('id', ws.teamId).maybeSingle<{ name: string }>(),
    supabaseAdmin.from('team_workspaces').select('current_period_end').eq('workspace_org_id', orgId)
      .maybeSingle<{ current_period_end: string | null }>(),
  ]);
  // Whether the plan still runs: the ending engine's own account read (the one the handover's plan end asks), never a raw status.
  const account = await handoverDeps.plans.readEndingAccount(orgId);
  return {
    ws, teamId: ws.teamId, teamName: team?.name ?? 'the team', outgoing,
    billing: { subscription_status: account?.subscriptionStatus ?? null, current_period_end: billing?.current_period_end ?? null },
  };
}

/** What the window's plan line says (drawing tab 6's table). */
async function planWillDo(orgId: string, ws: HandoverWorkspace, billing: { subscription_status: string | null; current_period_end: string | null } | null,
  payerUserId: string | null, endsPlan: boolean, names: Record<string, string>): Promise<SupportTransferPlan> {
  if (ws.billingMode === 'org_team_addon' || ws.billingMode === 'club_included' || ws.workspaceState === 'org_owned') return { kind: 'club_pays' };
  if (ws.billingMode !== 'team_direct') return ws.freeTimeGivenAt ? { kind: 'free_time' } : { kind: 'none' };
  if (billing?.subscription_status === 'canceled' || !ws.stripeSubscriptionId) return { kind: 'none' };
  const payerName = ws.billingOwnerUserId ? names[ws.billingOwnerUserId] ?? 'The payer' : 'The payer';
  if (!endsPlan || !payerUserId) return { kind: 'payer_stays', payerName };
  const pending = await readPendingEnding(orgId).catch(() => null);
  const standing = planStanding(billing?.subscription_status ?? null);
  if (pending) return { kind: 'already_ending', paidThrough: dateOf(pending.effectiveAt), standing };
  return { kind: 'ends', payerName, paidThrough: dateOf(billing?.current_period_end ?? null), standing };
}

function planLine(plan: HandoverPlan): HandoverPlanLine {
  if (plan.kind === 'ends') return { kind: 'ends', paidThrough: dateOf(plan.paidThrough), standing: plan.standing };
  return plan.kind === 'ended_now' ? { kind: 'ended' } : { kind: 'none' };
}

async function readMembers(orgId: string) {
  return supabaseAdmin.from('organization_members').select('user_id, role, status').eq('organization_id', orgId).returns<MemberRow[]>();
}

export const GET = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  const newOwnerUserId = (req.nextUrl.searchParams.get('newOwnerUserId') ?? '').trim();
  if (!newOwnerUserId) return NextResponse.json({ error: 'New owner user ID is required.' }, { status: 400 });
  if (!isUuid(id) || !isUuid(newOwnerUserId)) return NextResponse.json({ error: 'Not a valid organization or person.' }, { status: 400 });

  const { data: members, error } = await readMembers(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const team = await readCoachTeam(id, members ?? []);
  if (!team) return NextResponse.json({ coachTeam: false });

  const names = await getOrgMemberDisplayNames(id, [newOwnerUserId, ...team.outgoing, ...(team.ws.billingOwnerUserId ? [team.ws.billingOwnerUserId] : [])])
    .catch(() => ({} as Record<string, string>));
  const newOwner = names[newOwnerUserId] ?? 'They';
  const refusalWords = (reason: HandoverRefusal) => SUPPORT_TRANSFER_REFUSAL[reason]?.(newOwner, team.teamName) ?? HANDOVER_REFUSAL[reason];

  const seat = await getActiveTeamMembership(id, team.teamId, newOwnerUserId);
  if (!seat) return NextResponse.json({ coachTeam: true, refusal: refusalWords('not_on_team') });
  const check = await handOverTeam({
    orgId: id, teamId: team.teamId, staffMemberId: seat.id, callerUserId: auth.user.id, callerEmail: auth.user.email ?? null,
    outgoingUserIds: team.outgoing, door: 'operator', checkOnly: true,
  }, handoverDeps);
  if (check.outcome === 'refused') return NextResponse.json({ coachTeam: true, refusal: refusalWords(check.reason) });
  if (check.outcome !== 'would_hand_over') return NextResponse.json({ error: SUPPORT_TRANSFER_WORDS.failed }, { status: 500 });

  const plan = await planWillDo(id, team.ws, team.billing, check.payerUserId, check.endsPlan, names);
  return NextResponse.json({
    coachTeam: true,
    refusal: null,
    sentence: SUPPORT_TRANSFER_WORDS.sentence(newOwner, team.teamName, team.outgoing.map(u => names[u] ?? 'the owner')),
    plan: SUPPORT_TRANSFER_WORDS.plan(plan, newOwner),
  });
}, { route: '/api/platform-admin/orgs/[id]/transfer-ownership' });

export const POST = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;

  const { id } = await params;
  const body = await req.json().catch(() => ({})) as {
    newOwnerUserId?: string;
    reason?: string;
  };
  const newOwnerUserId = typeof body.newOwnerUserId === 'string' ? body.newOwnerUserId.trim() : '';
  const reason = typeof body.reason === 'string' && body.reason.trim()
    ? body.reason.trim()
    : null;

  if (!newOwnerUserId) {
    return NextResponse.json({ error: 'New owner user ID is required.' }, { status: 400 });
  }
  if (!reason) {
    return NextResponse.json({ error: 'Reason is required.' }, { status: 400 });
  }

  const { data: members, error: memberError } = await readMembers(id);

  if (memberError) {
    return NextResponse.json({ error: memberError.message }, { status: 500 });
  }

  const newOwnerMember = members?.find(m => m.user_id === newOwnerUserId);
  if (!newOwnerMember) {
    return NextResponse.json(
      { error: 'The selected user is not a member of this organization.' },
      { status: 400 }
    );
  }
  if (newOwnerMember.role === 'owner') {
    return NextResponse.json(
      { error: 'This user is already an owner.' },
      { status: 400 }
    );
  }

  // A COACH TEAM is handed over, never transferred the club way (S3-8).
  const team = await readCoachTeam(id, members ?? []);
  if (team) return handOverAsSupport(id, team, newOwnerUserId, reason, auth.user);

  const currentOwners = (members ?? []).filter(m => m.role === 'owner');

  // Handing someone a club asks for a code (Board Ready two-step, Part 2: staff doors ask too, owner 2026-11-11), after
  // every check above and before the first write.
  const stale = await requireFreshCode();
  if (stale) return stale;

  // Promote the new owner first so the org is never briefly ownerless. A board role waiting on a coach's row (trust
  // close-out 13 P2b, mig 503) is moot once they own the club, and the row's CHECK allows a waiting role on a coach row only.
  const { error: promoteError } = await supabaseAdmin
    .from('organization_members')
    // An owner is never limited to some levels (mig 605's CHECK refuses it): the limit goes in the same write (Stage 3a).
    .update({ role: 'owner', ...WAITING_ROLE_CLEARED, ...LEVEL_LIMIT_CLEARED, ...TOURNAMENT_LIMIT_CLEARED })
    .eq('organization_id', id)
    .eq('user_id', newOwnerUserId);

  if (promoteError) {
    return NextResponse.json({ error: promoteError.message }, { status: 500 });
  }

  // Two-step (Board Ready, Part 3): an active member moved under the board's switch from outside it gets their own 14 days.
  if (newOwnerMember.status === 'active' && roleChangeStartsGrace(newOwnerMember.role, 'owner')) {
    await startTwoStepGrace(newOwnerUserId, id, 'owner');
  }

  // Demote all previous owners to admin.
  if (currentOwners.length > 0) {
    const prevOwnerIds = currentOwners.map(m => m.user_id);
    const { error: demoteError } = await supabaseAdmin
      .from('organization_members')
      .update({ role: 'admin' })
      .eq('organization_id', id)
      .in('user_id', prevOwnerIds);

    if (demoteError) {
      return NextResponse.json({ error: demoteError.message }, { status: 500 });
    }
  }

  await writePlatformAuditLog(
    auth.user.email!,
    id,
    'transfer_org_ownership',
    'owner_user_id',
    currentOwners.map(m => m.user_id).join(', ') || null,
    {
      newOwnerUserId,
      demotedOwnerIds: currentOwners.map(m => m.user_id),
    },
    { reason },
  );

  return NextResponse.json({
    ok: true,
    newOwnerUserId,
    demotedCount: currentOwners.length,
  });
}, { route: '/api/platform-admin/orgs/[id]/transfer-ownership' });

/** The coach team's Make owner: the handover, by support, for every active owner (S3-8). The code is asked inside it. */
async function handOverAsSupport(
  id: string,
  team: NonNullable<Awaited<ReturnType<typeof readCoachTeam>>>,
  newOwnerUserId: string,
  reason: string,
  staff: { id: string; email?: string | null },
) {
  const names = await getOrgMemberDisplayNames(id, [newOwnerUserId, ...team.outgoing]).catch(() => ({} as Record<string, string>));
  const newOwner = names[newOwnerUserId] ?? 'They';
  const refuse = (r: HandoverRefusal) => NextResponse.json(
    { error: SUPPORT_TRANSFER_REFUSAL[r]?.(newOwner, team.teamName) ?? HANDOVER_REFUSAL[r], code: r }, { status: HANDOVER_STATUS[r] });

  const seat = await getActiveTeamMembership(id, team.teamId, newOwnerUserId);
  if (!seat) return refuse('not_on_team');
  let result;
  try {
    result = await handOverTeam({
      orgId: id, teamId: team.teamId, staffMemberId: seat.id, callerUserId: staff.id, callerEmail: staff.email ?? null,
      outgoingUserIds: team.outgoing, door: 'operator',
    }, handoverDeps);
  } catch (e) {
    console.error('[transfer-ownership] the coach team handover failed:', e);
    return NextResponse.json({ error: SUPPORT_TRANSFER_WORDS.failed, code: 'failed' }, { status: 500 });
  }
  if (result.outcome === 'refused') return refuse(result.reason);
  if (result.outcome === 'code_needed') return result.response as Response;
  if (result.outcome === 'plan_refused') return NextResponse.json({ error: SUPPORT_TRANSFER_WORDS.planRefused, code: 'plan_refused' }, { status: 502 });
  if (result.outcome !== 'handed_over') return NextResponse.json({ error: SUPPORT_TRANSFER_WORDS.failed, code: 'failed' }, { status: 500 });
  const { targetEmail, plan } = result;

  // Two-step (Board Ready, Part 3): a coach team's seats never require a code today; the rule, not this route, decides.
  if (roleChangeStartsGrace('coach', 'owner')) {
    await startTwoStepGrace(newOwnerUserId, id, 'owner');
  }
  // Their tournament right follows their seats now that their organization roles changed (best effort, as the handover does).
  for (const userId of [newOwnerUserId, ...team.outgoing]) {
    await syncTournamentGrantProjection(id, userId).catch(e => console.error('[transfer-ownership] tournament-grant projection failed:', e));
  }

  // Both emails, AWAITED (Amplify drops an un-awaited send), best effort: the team IS handed over. The outgoing payer learns
  // here that their card won't be charged again (the plan's own ending email is not sent on a handover).
  try {
    const line = planLine(plan);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
    const { data: org } = await supabaseAdmin.from('organizations').select('slug').eq('id', id).maybeSingle<{ slug: string }>();
    await sendEmail(
      targetEmail,
      `You now own ${team.teamName}`,
      teamHandedOverToYouHtml({
        teamName: team.teamName, byName: null, bySupport: true, plan: line,
        openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org?.slug ?? ''}/coaches`)}`,
      }),
      { kind: 'team_handed_over_to_you', orgId: id, askedBy: staff.id },
    ).catch(e => console.error('[transfer-ownership] the new owner’s email failed:', e));
    // Each outgoing owner on their own: the payer must hear that their card won't be charged again even if another send fails.
    for (const userId of team.outgoing) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
      const to = reachableEmail(data.user);
      if (!to) continue;
      await sendEmail(
        to,
        `${team.teamName} has a new owner`,
        teamHandedOverByYouHtml({ teamName: team.teamName, toName: names[newOwnerUserId] ?? null, bySupport: true, plan: userId === team.ws.billingOwnerUserId ? line : { kind: 'none' } }),
        { kind: 'team_handed_over_by_you', orgId: id, askedBy: staff.id },
      ).catch(e => console.error('[transfer-ownership] an old owner’s email failed:', e));
    }
  } catch (e) {
    console.error('[transfer-ownership] an email failed:', e);
  }

  await writePlatformAuditLog(
    staff.email ?? '',
    id,
    'transfer_org_ownership',
    'owner_user_id',
    team.outgoing.join(', ') || null,
    {
      newOwnerUserId,
      demotedOwnerIds: team.outgoing,
      demotedTo: 'coach',
      coachTeam: true,
      plan,
      // /accounting recommendation 5, as the handover keeps it: the billing record as it stood.
      previousStripeCustomerId: team.ws.stripeCustomerId,
      previousStripeSubscriptionId: team.ws.stripeSubscriptionId,
      billingOwnerUserId: team.ws.billingOwnerUserId,
    },
    { reason },
  );

  return NextResponse.json({ ok: true, newOwnerUserId, demotedCount: team.outgoing.length, plan, notice: SUPPORT_TRANSFER_WORDS.done(newOwner) });
}

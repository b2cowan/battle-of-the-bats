import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { reachableEmail } from '@/lib/account-reachable';
import { getOrgMemberDisplayNames } from '@/lib/db';
import { syncTournamentGrantProjection } from '@/lib/coach-membership';
import { sendEmail, teamHandedOverByYouHtml, teamHandedOverToYouHtml, type HandoverPlanLine } from '@/lib/email';
import { withObservability } from '@/lib/observability';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';
import { formatStoredDate } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import {
  HANDOVER_REFUSAL, HANDOVER_STATUS, HANDOVER_WORDS, handOverTeam, handoverCallerRefusal, type HandoverPlan, type HandoverRefusal,
} from '@/lib/team-handover';
import { handoverDeps } from '@/lib/team-handover-server';

/**
 * POST — the owner of a coach team hands it to one of its coaches (Close my account, Stage 3 B; plan §6.2, rulings S3-1 and
 * S3-4; the rule, its order and its words: lib/team-handover.ts). `coachId` is the target's staff seat on this team.
 * The window is components/coaches/HandOverTeamDialog.tsx, opened from a coach's access window on the Staff page.
 */
type Params = { params: Promise<{ orgSlug: string; teamId: string; coachId: string }> };

function refuse(reason: HandoverRefusal) {
  return NextResponse.json({ error: HANDOVER_REFUSAL[reason], code: reason }, { status: HANDOVER_STATUS[reason] });
}

function planLine(plan: HandoverPlan): HandoverPlanLine {
  if (plan.kind === 'ends') {
    return { kind: 'ends', paidThrough: plan.paidThrough ? formatStoredDate(plan.paidThrough, { withYear: true, longMonth: true }) : null, standing: plan.standing };
  }
  return plan.kind === 'ended_now' ? { kind: 'ended' } : { kind: 'none' };
}

export const POST = withObservability(async (_req: Request, { params }: Params) => {
  const { orgSlug, teamId, coachId } = await params;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.org.slug !== orgSlug) return forbidden();
  const { org } = ctx;

  // The caller: an ACTIVE owner (the auth context reads only an active membership) of a coach team's own organization.
  const callerRefusal = handoverCallerRefusal(ctx.role, isTeamWorkspaceOrg(org));
  if (callerRefusal) return refuse(callerRefusal);
  // A seat id is a uuid; anything else is "not on this team", never a database error (/review 2026-12-14).
  if (!isUuid(coachId)) return refuse('not_on_team');

  let result;
  try {
    result = await handOverTeam(
      { orgId: org.id, teamId, staffMemberId: coachId, callerUserId: ctx.user.id, callerEmail: ctx.user.email ?? null },
      handoverDeps,
    );
  } catch (e) {
    console.error('[team-handover] failed:', e);
    return NextResponse.json({ error: HANDOVER_WORDS.failed, code: 'failed' }, { status: 500 });
  }
  if (result.outcome === 'refused') return refuse(result.reason);
  if (result.outcome === 'code_needed') return result.response as Response;
  if (result.outcome === 'plan_refused') return NextResponse.json({ error: HANDOVER_WORDS.planRefused, code: 'plan_refused' }, { status: 502 });
  // checkOnly is support's preview; this route never asks for it.
  if (result.outcome !== 'handed_over') return NextResponse.json({ error: HANDOVER_WORDS.failed, code: 'failed' }, { status: 500 });
  const { targetUserId, targetEmail, plan } = result;

  // Two-step (Board Ready, Part 3): a coach team's seats never require a code today (seatTwoStepRequirement: none), so this
  // starts nothing. Kept so the rule, not this route, decides (tests/unit/two-step-part3.test.ts lists every place a seat
  // begins). It never throws.
  if (roleChangeStartsGrace('coach', 'owner')) {
    await startTwoStepGrace(targetUserId, org.id, 'owner');
  }
  // Their tournament right follows their seats now that their organization roles changed (best effort, like a staff change).
  for (const userId of [targetUserId, ctx.user.id]) {
    await syncTournamentGrantProjection(org.id, userId).catch(e => console.error('[team-handover] tournament-grant projection failed:', e));
  }

  // The two emails, AWAITED (Amplify drops an un-awaited send), best effort: the team IS handed over, and a failed email must
  // not read as a failed handover. The window tells the old owner when the new owner's did not go.
  const names = await getOrgMemberDisplayNames(org.id, [ctx.user.id, targetUserId]).catch(() => ({} as Record<string, string>));
  let emailed = false;
  try {
    const team = await supabaseAdmin.from('rep_teams').select('name').eq('id', teamId).maybeSingle<{ name: string }>();
    const teamName = team.data?.name ?? org.name;
    const line = planLine(plan);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
    const toNew = await sendEmail(
      targetEmail,
      `You now own ${teamName}`,
      teamHandedOverToYouHtml({
        teamName, byName: names[ctx.user.id] ?? null, plan: line,
        openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org.slug}/coaches`)}`,
      }),
      { kind: 'team_handed_over_to_you', orgId: org.id, askedBy: ctx.user.id },
    );
    emailed = toNew.status === 'sent' || (toNew.status === 'skipped' && !toNew.preview);
    const toOld = reachableEmail(ctx.user);
    if (toOld) {
      await sendEmail(
        toOld,
        `You handed ${teamName} over`,
        teamHandedOverByYouHtml({ teamName, toName: names[targetUserId] ?? null, plan: line }),
        { kind: 'team_handed_over_by_you', orgId: org.id, askedBy: ctx.user.id },
      );
    }
  } catch (e) {
    console.error('[team-handover] an email failed:', e);
  }

  return NextResponse.json({ ok: true, emailed, plan, notice: HANDOVER_WORDS.done(names[targetUserId] ?? 'The new owner', emailed) });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/staff/[coachId]/hand-over' });

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { writeOrgBillingAudit } from '@/lib/billing-retention';
import { captureAndJson, withObservability } from '@/lib/observability';
import { hasRealSubscription, scheduleEnding } from '@/lib/plan-ending';
import { endingDeps, readEndingAccount, readPendingEnding } from '@/lib/plan-ending-server';
import { payerAccessFor } from '@/lib/team-payer-server';
import { PAYER_STOPPED_REASON, PLANS_YOU_PAY_FOR_WORDS as W } from '@/lib/team-payer';
import { orgOwnerEmails } from '@/lib/notify-recipients';
import { sendEmail, teamPlanStoppedByPayerHtml } from '@/lib/email';
import { getOrgMemberDisplayNames } from '@/lib/db';
import { formatStoredDate } from '@/lib/timezone';
import { isUuid, possessive } from '@/lib/utils';

/**
 * POST /api/account/plans-you-pay-for/stop { orgId } — Stop renewing on Account › Plans you pay for (Close my account S3-6,
 * ask 3, drawing tab 4). The person whose card still renews a coach team's plan, on a team they no longer own, stops it
 * renewing: the same ending an owner's Cancel runs, at its gentlest (Stripe first, at the renewal date; the plan stays paid
 * through it; nothing is refunded). Its own reason, so no one but the payer may undo it (lib/team-payer.ts
 * PAYER_ONLY_REASONS), and there is no Keep on this page (ask 1).
 *
 * The owners hear it from their own email (team_plan_stopped_by_payer), never the owner's "Your plan ends on" email, which
 * is written to the person who cancelled and offers Keep my plan.
 */
export const POST = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { orgId?: unknown };
  const orgId = typeof body.orgId === 'string' && isUuid(body.orgId) ? body.orgId : null;
  if (!orgId) return NextResponse.json({ error: W.refused, code: 'not_the_payer' }, { status: 403 });

  const access = await payerAccessFor(user.id, orgId);
  if (!access) return NextResponse.json({ error: W.refused, code: 'not_the_payer' }, { status: 403 });
  if (!access.live) return NextResponse.json({ error: W.notRenewing, code: 'not_renewing' }, { status: 409 });

  try {
    const account = await readEndingAccount(orgId);
    // Only a plan that renews on THIS person's card: a real paying subscription, theirs, with no ending waiting. A plan with no
    // real subscription would end today rather than at a date, which is not what the window promised.
    if (!account || account.coachPayerUserId !== user.id || !hasRealSubscription(account) || await readPendingEnding(orgId)) {
      return NextResponse.json({ error: W.notRenewing, code: 'not_renewing' }, { status: 409 });
    }
    const result = await scheduleEnding(
      account,
      { door: 'owner', userId: user.id, email: user.email ?? null },
      { reason: PAYER_STOPPED_REASON, notifyOwner: false },
      endingDeps,
    );
    if (result.outcome === 'refused') return NextResponse.json({ error: result.error }, { status: result.status });
    if (result.outcome === 'ended') {
      // Stripe had already ended it (our record lagged): nothing was left to stop.
      return NextResponse.json({ error: W.notRenewing, code: 'not_renewing' }, { status: 409 });
    }

    await writeOrgBillingAudit(orgId, user.id, 'coaches_portal_cancellation_scheduled', {
      fromPlan: account.ownPlan,
      endsAt: result.endsAt,
      heldMovePlan: result.heldMovePlan,
      recorded: result.recorded,
      byPayer: true,
      reason: PAYER_STOPPED_REASON,
    });

    // The owners' email, AWAITED (Amplify drops an un-awaited send), best effort: the plan IS stopped either way.
    try {
      const [owners, names, team] = await Promise.all([
        orgOwnerEmails(orgId),
        getOrgMemberDisplayNames(orgId, [user.id]).catch(() => ({} as Record<string, string>)),
        access.teamName,
      ]);
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
      const paidThrough = result.endsAt ? formatStoredDate(result.endsAt, { withYear: true, longMonth: true }) : null;
      for (const owner of owners) {
        await sendEmail(
          owner.email,
          `${possessive(team)} plan won’t renew`,
          teamPlanStoppedByPayerHtml({
            teamName: team, payerName: names[user.id] ?? null, paidThrough,
            openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${account.slug}/coaches`)}`,
          }),
          { kind: 'team_plan_stopped_by_payer', orgId, askedBy: user.id },
        ).catch(error => console.error('[plans you pay for] an owner email failed:', error));
      }
    } catch (error) {
      console.error('[plans you pay for] the owners could not be emailed:', error);
    }

    return NextResponse.json({ ok: true, endsAt: result.endsAt, recorded: result.recorded });
  } catch (error) {
    return captureAndJson(error, { error: W.failedToStop }, 500);
  }
}, { route: '/api/account/plans-you-pay-for/stop' });


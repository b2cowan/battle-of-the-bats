import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { withObservability } from '@/lib/observability';
import { endingSection } from '@/lib/online-payment-endings';
import { hasRealSubscription } from '@/lib/plan-ending';
import { readEndingAccount, readPendingEnding } from '@/lib/plan-ending-server';
import {
  readOpenDeletionRequest, ownerView, deletionOwnerCount, deletionExportFrom, sendDeletionRequest,
} from '@/lib/org-deletion-requests';

/**
 * THE DELETION REQUEST (Settings in both workspaces Session 1; mig 514). Owner only, every workspace: the Premium Coaches
 * Portal's and the Tournament plans' Plan & billing, and the club's Settings card.
 *
 * GET — what the section and the window read: the open request (the "Request sent" line), how many owners the reply goes
 *       to, the online-payments part (12d-2, words §4.4), which page its export line names, and whether the plan would
 *       still renew (the window then says sending the request doesn't stop it).
 * POST — records the request, emails privacy@, acknowledges it to every active owner. A second request while one is open
 *       returns the open one (200, `alreadyOpen`), never a second record or a second email.
 *
 * Both stay open while the plan is cancelled (`allowSuspendedOrg`, owner 2026-12-16): someone who has just cancelled must
 * still be able to ask us to delete. Owner only; nothing else about the workspace opens.
 */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true, allowSuspendedOrg: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner') return forbidden();
  const [open, ownerCount, onlinePayments, renews] = await Promise.all([
    readOpenDeletionRequest(ctx.org.id),
    deletionOwnerCount(ctx.org.id),
    endingSection(ctx.org.id, { includeDisconnected: true }),
    // One line in the window, so a failed read leaves it out rather than taking the request button with it.
    Promise.all([readEndingAccount(ctx.org.id), readPendingEnding(ctx.org.id)])
      .then(([account, ending]) => !!account && hasRealSubscription(account) && !ending)
      .catch(error => { console.error('[request-deletion] the plan could not be read:', ctx.org.id, error); return false; }),
  ]);
  return NextResponse.json({
    request: ownerView(open),
    ownerCount,
    viewerEmail: ctx.user.email ?? '',
    onlinePayments,
    exportFrom: deletionExportFrom(ctx.org),
    renews,
  });
}, { route: '/api/admin/org/request-deletion' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true, allowSuspendedOrg: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner') return forbidden();

  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';
  const email = ctx.user.email?.trim();
  if (!email) return NextResponse.json({ error: 'Your account has no email address to reply to.' }, { status: 400 });

  const result = await sendDeletionRequest({ org: ctx.org, userId: ctx.user.id, email, reason });
  return NextResponse.json({ ok: true, request: ownerView(result.request), alreadyOpen: result.status === 'already_open' });
}, { route: '/api/admin/org/request-deletion' });

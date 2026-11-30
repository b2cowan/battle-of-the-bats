import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { withObservability, captureAndJson } from '@/lib/observability';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readClubRefundPolicy, saveClubRefundPolicy, REFUND_POLICY_MAX } from '@/lib/club-money-settings-server';

/**
 * ORGANIZATION › SETTINGS › REFUND POLICY — the club's ONE refund policy (Board Ready Stage 5 Part 4, ruling 4, 2026-11-30).
 * Stored apart from Stripe (`club_refund_policies`, mig 578), so a club that only records payments has one; the payouts row
 * keeps the same words by the migration's two triggers, so the Payouts card shows what is saved here.
 *
 *   - The OWNER changes it (PATCH). The owner and admins read it (GET); every other seat is refused here, not only hidden.
 *   - PATCH `{ policy: string }`: trimmed, required (a blank is refused — a refund policy is required once a club takes
 *     payments), at most 300 characters.
 *   - Answers 404 while paid events are closed (`paidEventsOpen()`): no paid route answers while closed.
 */
export const dynamic = 'force-dynamic';

const closed = () => NextResponse.json({ error: 'Not found' }, { status: 404 });

type Ctx = NonNullable<Awaited<ReturnType<typeof getAuthContextWithRole>>>;

async function seat(req: Request, ownerOnly: boolean): Promise<{ ctx: Ctx; refused: null } | { ctx: null; refused: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { ctx: null, refused: unauthorized() };
  if (ctx.role !== 'owner' && (ownerOnly || ctx.role !== 'admin')) return { ctx: null, refused: forbidden() };
  return { ctx, refused: null };
}

export const GET = withObservability(async (req: Request) => {
  if (!paidEventsOpen()) return closed();
  const s = await seat(req, false);
  if (s.refused) return s.refused;
  try {
    return NextResponse.json({ policy: await readClubRefundPolicy(s.ctx.org.id) });
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t read the refund policy.' }, 500);
  }
}, { route: '/api/admin/org-settings/refund-policy' });

export const PATCH = withObservability(async (req: Request) => {
  if (!paidEventsOpen()) return closed();
  const s = await seat(req, true);
  if (s.refused) return s.refused;

  const body = await req.json().catch(() => null) as { policy?: unknown } | null;
  if (!body || typeof body !== 'object' || !('policy' in body)) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  const policy = typeof body.policy === 'string' ? body.policy.trim() : '';
  // (not drawn)
  if (!policy) return NextResponse.json({ error: 'Write your refund policy, or keep the one you have.' }, { status: 400 });
  if (policy.length > REFUND_POLICY_MAX) return NextResponse.json({ error: `Keep the refund policy to ${REFUND_POLICY_MAX} characters.` }, { status: 400 });

  try {
    await saveClubRefundPolicy(s.ctx.org.id, s.ctx.user.id, policy);
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t save that. Try again.' }, 500);
  }
  return NextResponse.json({ policy });
}, { route: '/api/admin/org-settings/refund-policy' });

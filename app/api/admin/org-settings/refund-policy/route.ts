import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { withObservability, captureAndJson } from '@/lib/observability';
import { readClubRefundPolicy, saveClubRefundPolicy, REFUND_POLICY_MAX } from '@/lib/club-money-settings-server';
import { readRefundSourceWords, saveRefundSourceWords } from '@/lib/refund-words-server';
import { isRefundSource, refundCardShows, refundSourceShows, refundSourcesShown } from '@/lib/refund-words';
import { clearSettled } from '@/lib/needs-attention';
import { canOpenModule } from '@/lib/member-access';
import { moneySetupHome } from '@/lib/money-setup';

/**
 * THE REFUND POLICY (Accounting › Setup; Settings › Money without Accounting — Club seats Stage 2) — the club's one refund policy and its optional words per source (Board Ready
 * Stage 5 Part 4 ruling 4; amended by "Refund wording per source", owner 2026-11-30). The policy is stored apart from Stripe
 * (`club_refund_policies`, mig 578; the payouts row keeps the same words by its two triggers), the source words in
 * `club_refund_source_words` (mig 580). Where this answers, the Payouts card reads the policy only (lib/refund-words.ts).
 *
 *   - The OWNER changes it (PATCH). Club seats Stage 2 (ruling 3, reads widen): the owner and anyone who opens Accounting read it
 *     (GET); on a plan without Accounting (League Plus, where the row sits on Settings) the owner and admins, as before. An
 *     Admin the owner keeps out of Accounting no longer reads it (the accepted edge). Every other seat is refused here.
 *   - Answers 404 where the card doesn't show (a tournament plan, or a plan without online payments): `refundCardShows`.
 *   - GET: { policy, sources: [{ source, words }] } — only the sources this club can show now.
 *   - PATCH `{ policy }`: the club policy — trimmed, required (a blank is refused), at most 300 characters.
 *   - PATCH `{ source, words }`: one source's own words — refused for a source the club can't show; a blank goes back to
 *     the club policy; at most 300 characters.
 */
export const dynamic = 'force-dynamic';

type Ctx = NonNullable<Awaited<ReturnType<typeof getAuthContextWithRole>>>;

async function seat(req: Request, ownerOnly: boolean): Promise<{ ctx: Ctx; refused: null } | { ctx: null; refused: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { ctx: null, refused: unauthorized() };
  if (ctx.role !== 'owner') {
    const reads = moneySetupHome(ctx.org) === 'accounting' ? canOpenModule(ctx, ctx.org, 'module_accounting') : ctx.role === 'admin';
    if (ownerOnly || !reads) return { ctx: null, refused: forbidden() };
  }
  if (!refundCardShows(ctx.org)) return { ctx: null, refused: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  return { ctx, refused: null };
}

export const GET = withObservability(async (req: Request) => {
  const s = await seat(req, false);
  if (s.refused) return s.refused;
  try {
    const [policy, own] = await Promise.all([readClubRefundPolicy(s.ctx.org.id), readRefundSourceWords(s.ctx.org.id)]);
    return NextResponse.json({ policy, sources: refundSourcesShown(s.ctx.org).map(source => ({ source, words: own[source] ?? null })) });
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t read the refund policy.' }, 500);
  }
}, { route: '/api/admin/org-settings/refund-policy' });

export const PATCH = withObservability(async (req: Request) => {
  const s = await seat(req, true);
  if (s.refused) return s.refused;

  const body = await req.json().catch(() => null) as { policy?: unknown; source?: unknown; words?: unknown } | null;

  if (body && typeof body === 'object' && 'source' in body) {
    if (!isRefundSource(body.source) || !refundSourceShows(s.ctx.org, body.source)) {
      return NextResponse.json({ error: 'That isn’t something your club takes payments for.' }, { status: 400 });
    }
    if (typeof body.words !== 'string') return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    const words = body.words.trim();
    if (words.length > REFUND_POLICY_MAX) return NextResponse.json({ error: `Keep these words to ${REFUND_POLICY_MAX} characters.` }, { status: 400 });
    try {
      await saveRefundSourceWords(s.ctx.org.id, s.ctx.user.id, body.source, words);
    } catch (err) {
      return captureAndJson(err, { error: 'We couldn’t save that. Try again.' }, 500);
    }
    return NextResponse.json({ source: body.source, words: words || null });
  }

  if (!body || typeof body !== 'object' || !('policy' in body)) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  const policy = typeof body.policy === 'string' ? body.policy.trim() : '';
  // (not drawn)
  if (!policy) return NextResponse.json({ error: 'Write your refund policy, or keep the one you have.' }, { status: 400 });
  if (policy.length > REFUND_POLICY_MAX) return NextResponse.json({ error: `Keep the refund policy to ${REFUND_POLICY_MAX} characters.` }, { status: 400 });

  try {
    await saveClubRefundPolicy(s.ctx.org.id, s.ctx.user.id, policy);
    // A club paused for want of a policy is back on: its Needs-attention item settles now, as the Payouts card's save does.
    await clearSettled({ orgIds: [s.ctx.org.id], kinds: ['payouts_need_attention'] });
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t save that. Try again.' }, 500);
  }
  return NextResponse.json({ policy });
}, { route: '/api/admin/org-settings/refund-policy' });

import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability, captureAndJson } from '@/lib/observability';
import { readTwoStepOverview, TwoStepOverviewReadError } from '@/lib/two-step-overview';

/**
 * THE OVERVIEW'S TWO-STEP NOTICE (Board Ready · two-step sign-in, Part 4; drawings tab 8; asks 1 and F; owner ruling
 * 2026-11-12: one notice spot, two-step first).
 *
 *   GET  → `{ prompt, waiting }` for the club's owners and admins:
 *          - `prompt`: the OWNER's one-time card ("Your club can require two-step sign-in for the board"), while neither
 *            switch is on and they have not closed it (Open Settings, the ×, or turning a switch on closes it for good);
 *          - `waiting`: while a switch is on, the people who still need to set it up (in their 14 days or past them),
 *            soonest deadline first; null when nobody is waiting. Gone when the last person sets it up.
 *   POST → the owner closes the card (idempotent: the first close is the one kept).
 *
 * Never for a test organization or a coach's own team workspace (the rule never requires it there).
 *
 * ⚖ ONE READER (Lighter page loads 4a): the hub page hands the same answer to the notice from the server through
 * `readTwoStepOverview`; this GET stays for any caller without it.
 */

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();

  try {
    return NextResponse.json(await readTwoStepOverview(ctx.org.id, ctx.role));
  } catch (e) {
    const people = e instanceof TwoStepOverviewReadError && e.part === 'people';
    return captureAndJson(e instanceof TwoStepOverviewReadError ? e.failure : e,
      { error: people ? 'We couldn’t read who still needs it.' : 'We couldn’t read the setting.' }, 500);
  }
}, { route: '/api/admin/org-settings/two-step/overview' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner') return forbidden();
  const { error } = await supabaseAdmin
    .from('organizations')
    .update({ two_step_prompt_closed_at: new Date().toISOString() })
    .eq('id', ctx.org.id)
    .is('two_step_prompt_closed_at', null);
  if (error) return captureAndJson(error, { error: 'We couldn’t close it. Try again.' }, 500);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/org-settings/two-step/overview' });

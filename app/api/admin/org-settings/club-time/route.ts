import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability, captureAndJson } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';
import { hasOrgVenueLibrary } from '@/lib/plan-features';

/**
 * ORGANIZATION › SETTINGS › BOOKING ON THE CLUB'S TIME — the club's one switch (Scheduling simplicity pass, Session A, stage
 * 2; owner rulings 2026-12-07: ask 2, and A4 "the owner and admins can both change it, through a small route of its own").
 *
 *   - `organizations.is_club_time_open` (mig 613): ON by default — coaches and house league may book club time the club
 *     hasn't given them, and are told it isn't theirs. OFF — the same booking is refused by the save routes.
 *   - Shown, and changed, by the owner and admins (both run permits and schedules), and only once the club has a permit
 *     (`hasPermit`): a club with none sees nothing. A route of its own, so nothing else an admin may change in Settings
 *     widens (the main PATCH keeps an admin to the club's-look fields).
 *   - Every change is a line in the club's audit log.
 */

type Row = { is_club_time_open: boolean | null };

async function read(orgId: string) {
  const [org, permits] = await Promise.all([
    supabaseAdmin.from('organizations').select('is_club_time_open').eq('id', orgId).maybeSingle<Row>(),
    supabaseAdmin.from('org_permits').select('id', { count: 'exact', head: true }).eq('org_id', orgId),
  ]);
  if (org.error || permits.error || !org.data) return null;
  return { on: org.data.is_club_time_open !== false, hasPermit: (permits.count ?? 0) > 0 };
}

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the club-time switch is a CLUB SETTING, so it stays the owner's and an
  // admin's — the Fields and permits holder (a schedule builder) does not read or change it.
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();
  // Permits ride the Venue library's plans: a plan without them has no club's time to decide about.
  if (!hasOrgVenueLibrary(ctx.org.planId)) return NextResponse.json({ on: true, hasPermit: false });
  const state = await read(ctx.org.id);
  if (!state) return NextResponse.json({ error: 'We couldn’t read the setting.' }, { status: 500 });
  return NextResponse.json(state);
}, { route: '/api/admin/org-settings/club-time' });

/** PATCH `{ on: boolean }` — the owner's or an admin's change. */
export const PATCH = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return NextResponse.json({ error: 'Only the owner or an admin changes this.' }, { status: 403 });
  if (!hasOrgVenueLibrary(ctx.org.planId)) return forbidden();
  const body = await req.json().catch(() => null) as { on?: unknown } | null;
  if (typeof body?.on !== 'boolean') return NextResponse.json({ error: 'Say whether it is on or off.' }, { status: 400 });
  const on = body.on;

  // Only from the other state, so a double press or a second tab writes nothing and logs nothing.
  const { data: written, error } = await supabaseAdmin.from('organizations')
    .update({ is_club_time_open: on }).eq('id', ctx.org.id).eq('is_club_time_open', !on).select('id');
  if (error) return captureAndJson(error, { error: 'We couldn’t save that. Try again.' }, 500);
  if (written?.length) await writeOrgAudit(ctx.org.id, ctx.user.id, null, on ? 'club_time_open_on' : 'club_time_open_off', {});
  const state = await read(ctx.org.id);
  if (!state) return NextResponse.json({ error: 'We couldn’t read the setting.' }, { status: 500 });
  return NextResponse.json(state);
}, { route: '/api/admin/org-settings/club-time' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writeOrgAudit } from '@/lib/org-audit';
import { checkAgeList } from '@/lib/team-age-group';
import { isAgeListChecked } from '@/lib/team-age-group-server';

/**
 * "Looks right" / "Use it" (Team Structure Stage 1 ruling r): stores the club's age list AND marks it checked, in one
 * transaction (`rep_age_groups_check`, mig 596), so a failure never leaves a list nobody checked. Owner or admin; refused
 * once the club is checked (after that the list changes row by row). An empty list is a valid choice. Audited.
 */
export const POST = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  if (isAgeListChecked(ctx.org)) {
    return NextResponse.json({ error: 'Your age groups are already checked.', code: 'already_checked' }, { status: 409 });
  }
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body?.list)) return NextResponse.json({ error: 'list is required' }, { status: 400 });
  const c = checkAgeList(body.list);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const { data, error } = await supabaseAdmin.rpc('rep_age_groups_check', { p_org: ctx.org.id, p_list: c.value });
  if (error) {
    if (error.code === 'RT011') {
      return NextResponse.json({ error: 'Your age groups are already checked.', code: 'already_checked' }, { status: 409 });
    }
    // The database refused the list itself (an overlap, a name twice, an age out of range): words, never a 500.
    if (['23514', '23P01', '23505', '22003'].includes(error.code ?? '')) {
      return NextResponse.json({ error: 'Two age groups share an age or a name. Change the list and try again.' }, { status: 400 });
    }
    throw error;
  }
  await writeOrgAudit(ctx.org.id, ctx.user.id, null, 'rep_age_groups_checked', {
    ageGroups: c.value, from: typeof body.from === 'string' ? body.from.slice(0, 20) : null,
  });
  return NextResponse.json({ ok: true, count: data as number });
}, { route: '/api/admin/rep-teams/age-groups/check' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writeOrgAudit } from '@/lib/org-audit';
import { checkAgeGroupInput } from '@/lib/team-age-group';
import { loadAgeList, readClubTeamAges, isAgeListChecked } from '@/lib/team-age-group-server';

/**
 * One age group (Team Structure Stage 1): rename or re-age it (PATCH), or delete it while no team falls in it (DELETE).
 * Owner or admin; scoped to the club (another club's id is not found); audited. "In use" is read, not stored: the teams
 * whose birth years land in this age group today.
 */
type Params = { params: Promise<{ ageGroupId: string }> };

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { ageGroupId } = await params;
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  if (!isAgeListChecked(ctx.org)) {
    return NextResponse.json({ error: 'Check your age groups first.', code: 'not_checked' }, { status: 409 });
  }
  const list = await loadAgeList(ctx.org.id);
  const before = list.find(a => a.id === ageGroupId);
  if (!before) return NextResponse.json({ error: 'Age group not found' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const c = checkAgeGroupInput({
    name: body?.name ?? before.name,
    youngestAge: body?.youngestAge ?? before.youngestAge,
    oldestAge: body?.oldestAge ?? before.oldestAge,
  }, list, ageGroupId);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from('rep_age_groups')
    .update({ name: c.value.name, youngest_age: c.value.youngestAge, oldest_age: c.value.oldestAge })
    .eq('id', ageGroupId)
    .eq('org_id', ctx.org.id)
    .select('id, name, youngest_age, oldest_age')
    .maybeSingle();
  if (error) {
    if (error.code === '23505' || error.code === '23P01') {
      return NextResponse.json({ error: 'Another age group already has that name or those ages. Refresh to see it.' }, { status: 409 });
    }
    throw error;
  }
  if (!data) return NextResponse.json({ error: 'Age group not found' }, { status: 404 });
  await writeOrgAudit(ctx.org.id, ctx.user.id, ageGroupId, 'rep_age_group_changed', {
    before: { name: before.name, youngestAge: before.youngestAge, oldestAge: before.oldestAge },
    after: c.value,
  });
  return NextResponse.json({
    ageGroup: { id: data.id, name: data.name, youngestAge: data.youngest_age, oldestAge: data.oldest_age },
  });
}, { route: '/api/admin/rep-teams/age-groups/[ageGroupId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { ageGroupId } = await params;
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  const list = await loadAgeList(ctx.org.id);
  const row = list.find(a => a.id === ageGroupId);
  if (!row) return NextResponse.json({ error: 'Age group not found' }, { status: 404 });

  // Archived teams count: they come back reading the list, as a label in use counts them.
  const reads = await readClubTeamAges(ctx.org, { list, includeArchived: true });
  const using = [...reads.values()].filter(r => r.age.group?.id === ageGroupId);
  if (using.length > 0) {
    return NextResponse.json({
      error: `${row.name} is used by ${using.length === 1 ? using[0].name : `${using.length} teams`}.`,
      code: 'age_group_in_use',
      teams: using.map(r => r.name),
    }, { status: 409 });
  }
  const { error } = await supabaseAdmin.from('rep_age_groups').delete().eq('id', ageGroupId).eq('org_id', ctx.org.id);
  if (error) throw error;
  await writeOrgAudit(ctx.org.id, ctx.user.id, ageGroupId, 'rep_age_group_deleted', {
    name: row.name, youngestAge: row.youngestAge, oldestAge: row.oldestAge,
  });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/age-groups/[ageGroupId]' });

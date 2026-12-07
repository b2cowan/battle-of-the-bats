import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writeOrgAudit } from '@/lib/org-audit';
import { cleanLabelName } from '@/lib/team-age-group';
import { loadTeamLabels } from '@/lib/team-age-group-server';
import { orderTeams, placeOr } from '@/lib/team-order';
import { readTeamPlaces, PLACE_TEAM_COLUMNS, placeTeamOf } from '@/lib/team-order-server';

/**
 * One label (Team Structure Stage 1): rename it (PATCH) or delete it while no team carries it (DELETE; the refusal names
 * the team, and the foreign key is the backstop). Owner or admin; scoped to the club; audited.
 */
type Params = { params: Promise<{ labelId: string }> };

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { labelId } = await params;
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  const labels = await loadTeamLabels(ctx.org.id);
  const before = labels.find(l => l.id === labelId);
  if (!before) return NextResponse.json({ error: 'Label not found' }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const n = cleanLabelName(body?.name);
  if (!n.ok) return NextResponse.json({ error: n.error }, { status: 400 });
  const same = labels.find(l => l.id !== labelId && l.name.toLowerCase() === n.name.toLowerCase());
  if (same) return NextResponse.json({ error: `There’s already a label called ${same.name}.` }, { status: 409 });
  const { data, error } = await supabaseAdmin
    .from('rep_team_labels').update({ name: n.name }).eq('id', labelId).eq('org_id', ctx.org.id)
    .select('id, name, display_order').maybeSingle();
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'There’s already a label with that name.' }, { status: 409 });
    throw error;
  }
  if (!data) return NextResponse.json({ error: 'Label not found' }, { status: 404 });
  await writeOrgAudit(ctx.org.id, ctx.user.id, labelId, 'rep_label_renamed', { from: before.name, to: n.name });
  return NextResponse.json({ label: { id: data.id, name: data.name, displayOrder: data.display_order } });
}, { route: '/api/admin/rep-teams/labels/[labelId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { labelId } = await params;
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  const labels = await loadTeamLabels(ctx.org.id);
  const row = labels.find(l => l.id === labelId);
  if (!row) return NextResponse.json({ error: 'Label not found' }, { status: 404 });

  // Archived teams count: they still carry the label, and the foreign key would refuse the delete anyway.
  const { data: using, error: usingError } = await supabaseAdmin
    .from('rep_teams').select(PLACE_TEAM_COLUMNS).eq('org_id', ctx.org.id).eq('label_id', labelId);
  if (usingError) throw usingError;
  if ((using ?? []).length > 0) {
    // Named in the club's one order (Team Structure Stage 3b).
    const read = (using ?? []).map(placeTeamOf);
    const placed = await readTeamPlaces(ctx.org, read);
    const names = orderTeams(read, t => placeOr(placed.places, t.id, t.name), placed.ordered).map(t => t.name);
    return NextResponse.json({
      error: `${row.name} is on ${names.length === 1 ? names[0] : `${names.length} teams`}.`,
      code: 'label_in_use',
      teams: names,
    }, { status: 409 });
  }
  const { error } = await supabaseAdmin.from('rep_team_labels').delete().eq('id', labelId).eq('org_id', ctx.org.id);
  if (error) {
    if (error.code === '23503') return NextResponse.json({ error: `${row.name} is on a team. Refresh to see it.` }, { status: 409 });
    throw error;
  }
  await writeOrgAudit(ctx.org.id, ctx.user.id, labelId, 'rep_label_deleted', { name: row.name });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/labels/[labelId]' });

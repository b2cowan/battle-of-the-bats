import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams, saveClubOrder } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writeOrgAudit } from '@/lib/org-audit';
import { loadTeamLabels } from '@/lib/team-age-group-server';
import { cleanLabelName } from '@/lib/team-age-group';

/**
 * The club's team labels (Purple, White; Team Structure Stage 1). GET lists them in the club's order; POST adds one at the
 * end; PUT reorders them ({ order: [ids] }, every label once). Owner or admin for writes; scoped to the club; audited.
 */

export const GET = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: false });
  if ('error' in g) return g.error;
  return NextResponse.json({ labels: await loadTeamLabels(g.ctx.org.id) });
}, { route: '/api/admin/rep-teams/labels' });

export const POST = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  const body = await req.json().catch(() => ({}));
  const n = cleanLabelName(body?.name);
  if (!n.ok) return NextResponse.json({ error: n.error }, { status: 400 });
  const labels = await loadTeamLabels(ctx.org.id);
  const same = labels.find(l => l.name.toLowerCase() === n.name.toLowerCase());
  if (same) return NextResponse.json({ error: `There’s already a label called ${same.name}.` }, { status: 409 });
  const displayOrder = labels.reduce((m, l) => Math.max(m, l.displayOrder + 1), 0);
  const { data, error } = await supabaseAdmin
    .from('rep_team_labels')
    .insert({ org_id: ctx.org.id, name: n.name, display_order: displayOrder })
    .select('id, name, display_order')
    .single();
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'There’s already a label with that name.' }, { status: 409 });
    throw error;
  }
  await writeOrgAudit(ctx.org.id, ctx.user.id, data.id, 'rep_label_created', { name: n.name });
  return NextResponse.json({ label: { id: data.id, name: data.name, displayOrder: data.display_order } }, { status: 201 });
}, { route: '/api/admin/rep-teams/labels' });

export const PUT = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  const body = await req.json().catch(() => ({}));
  const saved = await saveClubOrder('rep_team_labels', ctx.org.id, await loadTeamLabels(ctx.org.id), body?.order);
  if ('error' in saved) return saved.error;
  await writeOrgAudit(ctx.org.id, ctx.user.id, null, 'rep_labels_reordered', { order: saved.names });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/labels' });

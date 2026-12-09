import { NextResponse } from 'next/server';
import { getAuthContextWithScope, unauthorized, scopeGuard, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { hasPlanFeature, requiresTournamentPlusCopy } from '@/lib/plan-features';
import { withObservability } from '@/lib/observability';
import { readSealPicture, sealRecord } from '@/lib/tournament-seal';
import { sealHeldBack, sealPreview } from '@/lib/tournament-seal-preview';
import { publishedDivisionIds } from '@/lib/public-games';

/**
 * SEALING A TOURNAMENT. GET is the seal window's preview (who will be recorded as champion, why a division or tier
 * has none, and what the public record would hold back); POST seals. Both read through lib/tournament-seal.ts, so the window lists exactly what the seal writes.
 * A failed read refuses the seal: the record is permanent (Club Website Stage 8 follow-ups A).
 */

type Gate = { ctx: NonNullable<Awaited<ReturnType<typeof getAuthContextWithScope>>> } | { refusal: Response };

async function gate(req: Request, tournamentId: unknown): Promise<Gate> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { refusal: unauthorized() };
  if (!hasCapability(ctx.role, ctx.capabilities, 'seal_tournaments')) {
    return { refusal: forbidden() };
  }
  if (!hasPlanFeature(ctx.org.planId, 'sealed_archives')) {
    return { refusal: NextResponse.json({ error: requiresTournamentPlusCopy('sealed_archives') }, { status: 403 }) };
  }
  if (!tournamentId || typeof tournamentId !== 'string') {
    return { refusal: NextResponse.json({ error: 'tournamentId is required' }, { status: 400 }) };
  }
  // Scope check: scoped users may only seal their assigned tournaments
  const scopeDenied = scopeGuard(ctx, tournamentId);
  if (scopeDenied) return { refusal: scopeDenied };
  return { ctx };
}

const NOT_FINISHED = 'Tournament must be completed or archived before sealing.';
const isFinished = (status: unknown) => status === 'completed' || status === 'archived';

export const GET = withObservability(async (req: Request) => {
  const tournamentId = new URL(req.url).searchParams.get('tournamentId');
  const g = await gate(req, tournamentId);
  if ('refusal' in g) return g.refusal;
  const picture = await readSealPicture(g.ctx.org.id, tournamentId!);
  if (!picture) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
  const divisions = picture.divisions.map(d => ({ id: d.id, name: d.name, scheduleVisibility: d.schedule_visibility }));
  return NextResponse.json({
    rows: sealPreview(picture.verdicts),
    heldBack: sealHeldBack(
      { status: picture.tournament.status, hiddenPages: picture.tournament.public_hidden_pages },
      divisions, publishedDivisionIds(divisions),
    ),
  });
}, { route: '/api/admin/seal-tournament' });

export const POST = withObservability(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const tournamentId = body?.tournamentId;
  const g = await gate(req, tournamentId);
  if ('refusal' in g) return g.refusal;
  const { ctx } = g;

  // Already sealed? (the unique index would refuse anyway, but say so with a clear 409) — read beside the picture. Any
  // failed read throws out of here: nothing is sealed.
  const [existing, picture] = await Promise.all([
    // Scoped to this org: another club's tournament id must learn nothing (not even that it is sealed).
    supabaseAdmin.from('tournament_archives').select('id').eq('tournament_id', tournamentId).eq('org_id', ctx.org.id).maybeSingle(),
    readSealPicture(ctx.org.id, tournamentId),
  ]);
  if (existing.error) throw existing.error;
  if (existing.data) {
    return NextResponse.json({ error: 'Tournament already sealed', archiveId: existing.data.id }, { status: 409 });
  }
  if (!picture) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
  if (!isFinished(picture.tournament.status)) return NextResponse.json({ error: NOT_FINISHED }, { status: 400 });

  const { data: archive, error: insertError } = await supabaseAdmin
    .from('tournament_archives')
    .insert({ tournament_id: tournamentId, org_id: ctx.org.id, ...sealRecord(picture), sealed_by: ctx.user.id })
    .select('id, sealed_at')
    .single();

  if (insertError) {
    console.error('seal-tournament insert error', insertError);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ archive });
}, { route: '/api/admin/seal-tournament' });

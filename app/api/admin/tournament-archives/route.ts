import { NextResponse } from 'next/server';
import { getAuthContextWithScope, forbidden } from '@/lib/api-auth';
import { canOpenModule } from '@/lib/member-access';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  // An ACCEPTED member who can open the tournaments area, within their assigned tournaments — the Past tournaments list's
  // reader. Before, any membership row passed, a pending invitee's included (sweep 3, 2026-11-10).
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canOpenModule(ctx, ctx.org, 'module_tournaments')) return forbidden();

  // The list's five facts only (components/admin/tournament/useTournamentLists.ts): never the snapshot, which on a record
  // sealed before mig 618 still holds every coach's name and email (Stage 8 follow-ups A, /review 2026-12-08). Every
  // record, the ones taken off the club's site included (Phase E): this band is where the club puts one back.
  // Limited to NO tournament (mig 665): nothing to list, and never an empty `in ()` filter.
  if (ctx.assignedTournamentIds?.length === 0) return NextResponse.json([]);
  let query = supabaseAdmin
    .from('tournament_archives')
    .select('id, tournament_id, tournament_name, sealed_at, taken_off_site_at')
    .eq('org_id', ctx.org.id);
  if (ctx.assignedTournamentIds !== null) query = query.in('tournament_id', ctx.assignedTournamentIds);
  const { data, error } = await query
    .order('sealed_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json((data ?? []).map(r => ({
    id: r.id, tournamentId: r.tournament_id ?? null, tournamentName: r.tournament_name, sealedAt: r.sealed_at,
    takenOffSiteAt: r.taken_off_site_at ?? null,
  })));
}, { route: '/api/admin/tournament-archives' });

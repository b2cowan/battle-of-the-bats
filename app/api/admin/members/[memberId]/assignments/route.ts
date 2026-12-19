import { NextResponse } from 'next/server';
import { getAuthContextWithRole, getAuthContextWithScope, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { isLimitedToTournaments } from '@/lib/member-access';

type Params = { params: Promise<{ memberId: string }> };

/** GET /api/admin/members/[memberId]/assignments — the member's tournament limit: `limited` (the one rule, mig 665: the
 *  club's fact or any tick) and the ticked tournament IDs. `limited` with no IDs = NO tournament. */
export const GET = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  // An ACCEPTED member who manages members, or the member reading their own row. Before, any membership row passed — a
  // pending invitee's included — and read anyone's assignments (sweep 3 finding 3, 2026-11-10).
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  const { memberId } = await params;

  // Verify the target member belongs to the caller's org
  const { data: target } = await supabaseAdmin
    .from('organization_members')
    .select('id, user_id, role, limited_to_tournaments')
    .eq('id', memberId)
    .eq('organization_id', ctx.org.id)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }
  if (target.user_id !== ctx.user.id && !hasCapability(ctx.role, ctx.capabilities, 'manage_members')) return forbidden();

  const { data: assignments, error } = await supabaseAdmin
    .from('org_member_tournament_assignments')
    .select('tournament_id')
    .eq('org_member_id', memberId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const tournamentIds = (assignments ?? []).map(a => a.tournament_id as string);
  return NextResponse.json({
    limited: target.role !== 'owner' && isLimitedToTournaments(target.limited_to_tournaments, tournamentIds.length),
    tournamentIds,
  });
}, { route: '/api/admin/members/[memberId]/assignments' });

/**
 * PUT /api/admin/members/[memberId]/assignments
 * Body: { limited: boolean, tournamentIds: string[] }
 * Sets the member's tournament limit (owner ruling 2026-12-18, mig 665): `limited: false` = every tournament (the ticks are
 * taken away); `limited: true` = only the ticked ones, possibly NONE. A body without `limited` (a page from before) reads the
 * old way: ticks = limited to them, none = every tournament.
 * Requires manage_members capability. Below the owner, never on your OWN row, and a manager limited to some tournaments
 * gives only those (and never "every tournament"; limiting someone to none narrows, so it is allowed) — the member route's own-role rule, applied to access (sweep 3 /review,
 * 2026-11-10: a limited admin could PUT [] on their own row and lift their limit).
 */
export const PUT = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'manage_members')) return forbidden();

  const { memberId } = await params;

  // Verify the target member belongs to this org
  const { data: target } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, user_id')
    .eq('id', memberId)
    .eq('organization_id', ctx.org.id)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }
  if (target.user_id === ctx.user.id && ctx.role !== 'owner') {
    return NextResponse.json({ error: 'You can’t change your own tournament access. Ask the club’s owner.', code: 'own_access' }, { status: 403 });
  }

  // Owners cannot be scoped
  if (target.role === 'owner') {
    return NextResponse.json({ error: 'Owners cannot have tournament assignments' }, { status: 400 });
  }

  const body = await req.json();
  const ticked: string[] = Array.isArray(body.tournamentIds) ? body.tournamentIds.filter((id: unknown) => typeof id === 'string') : [];
  const limited: boolean = typeof body.limited === 'boolean' ? body.limited : ticked.length > 0;
  // Every tournament holds no ticks.
  const tournamentIds = limited ? [...new Set(ticked)] : [];
  const mine = ctx.assignedTournamentIds;
  if (mine !== null && (!limited || tournamentIds.some(id => !mine.includes(id)))) {
    return NextResponse.json({ error: 'You can give access only to the tournaments you can open yourself.', code: 'beyond_own_access' }, { status: 403 });
  }

  // Validate all provided tournament IDs belong to this org
  if (tournamentIds.length > 0) {
    const { data: validTournaments } = await supabaseAdmin
      .from('tournaments')
      .select('id')
      .eq('org_id', ctx.org.id)
      .in('id', tournamentIds);

    const validIds = new Set((validTournaments ?? []).map(t => t.id));
    const invalid = tournamentIds.filter(id => !validIds.has(id));
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: `Invalid tournament IDs: ${invalid.join(', ')}` },
        { status: 400 }
      );
    }
  }

  // Fail closed at every step (owner ruling 2026-11-27): a failure part-way always leaves LESS access, never more.
  //   Limited: the fact goes on FIRST (from then on no rows means none), then the ticks are replaced.
  //   Every tournament: the ticks come off FIRST (while the fact still limits: none), and only then the fact comes off.
  const setFact = async (value: boolean) => (await supabaseAdmin
    .from('organization_members')
    .update({ limited_to_tournaments: value })
    .eq('id', memberId)
    .eq('organization_id', ctx.org.id)).error;

  if (limited) {
    const factError = await setFact(true);
    // 23514: they were made an owner while this was open (an owner is never limited, mig 665's CHECK). Nothing was written.
    if (factError?.code === '23514') {
      return NextResponse.json({ error: 'They’re an owner now, so they open every tournament. Close this and open them again.', code: 'role_changed' }, { status: 409 });
    }
    if (factError) return NextResponse.json({ error: factError.message }, { status: 500 });
  }

  // Replace the ticks: the new ones go in FIRST (a tick already held is kept), and only then are the others taken away.
  const rows = tournamentIds.map(tid => ({ org_member_id: memberId, tournament_id: tid }));
  const putTicks = async () => rows.length === 0 ? null : (await supabaseAdmin
    .from('org_member_tournament_assignments')
    .upsert(rows, { onConflict: 'org_member_id,tournament_id', ignoreDuplicates: true })).error;

  const insertError = await putTicks();
  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  let others = supabaseAdmin
    .from('org_member_tournament_assignments')
    .delete()
    .eq('org_member_id', memberId);
  if (tournamentIds.length > 0) others = others.not('tournament_id', 'in', `(${tournamentIds.join(',')})`);
  const { error: deleteError } = await others;

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  // Two saves of the same person at once could each take the other's ticks away. Every save therefore ENDS by putting its
  // own ticks back (a no-op when nothing raced it). Two "only these" saves at once can keep both lists' ticks (each puts its
  // own back), but since the fact (mig 665) a race never leaves a limited person with every tournament.
  const confirmError = await putTicks();
  if (confirmError) {
    return NextResponse.json({ error: confirmError.message }, { status: 500 });
  }

  if (!limited) {
    const factError = await setFact(false);
    if (factError) return NextResponse.json({ error: factError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, limited, tournamentIds });
}, { route: '/api/admin/members/[memberId]/assignments' });

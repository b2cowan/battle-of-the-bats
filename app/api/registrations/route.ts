import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAuthContextWithScope, unauthorized, forbidden, scopeGuard } from '@/lib/api-auth';
import { canOpenModule } from '@/lib/member-access';
import { canManageRegistrations } from '@/lib/registration-access';
import { captureError, withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

/**
 * The Teams screen's registration list (app/[orgSlug]/admin/tournaments/registrations, its one caller): every team of
 * the requested tournament — or of every tournament the caller may see — with its contact emails, payment and admin
 * notes.
 *
 * Until 2026-10-16 it answered any non-suspended member of the club, a pending invitee, a scorekeeper or a
 * coach-role member included, for every tournament of the club (the second sweep's fourth finding). Now it answers the
 * Teams screen's own audience — an ACCEPTED member who can open the tournaments area (`canOpenModule`, as the
 * tournament dashboard asks) — within their assigned tournaments, and its name lookups read only this club's rows.
 */
export const GET = withObservability(async (req: NextRequest) => {
  const searchParams = req.nextUrl.searchParams;
  const orgSlug = searchParams.get('orgSlug') ?? undefined;
  const requestedTournamentId = searchParams.get('tournamentId');
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!canOpenModule(ctx, ctx.org, 'module_tournaments')) return forbidden();
  if (requestedTournamentId) {
    const denied = scopeGuard(ctx, requestedTournamentId);
    if (denied) return denied;
  }

  try {
    // This club's tournaments — the one asked for, or every one the caller is assigned (all, when unrestricted).
    let tournamentQuery = supabaseAdmin
      .from('tournaments')
      .select('id, name')
      .eq('org_id', ctx.org.id);

    if (requestedTournamentId) {
      tournamentQuery = tournamentQuery.eq('id', requestedTournamentId);
    } else if (ctx.assignedTournamentIds !== null) {
      tournamentQuery = tournamentQuery.in('id', ctx.assignedTournamentIds);
    }

    const { data: orgTournaments } = await tournamentQuery;
    const tournamentIds = (orgTournaments ?? []).map((t: { id: string }) => t.id);

    if (tournamentIds.length === 0) {
      return NextResponse.json([]);
    }

    const [teamsRes, groupsRes, clearingRes, unrecordedRes, typedRes] = await Promise.all([
      supabaseAdmin
        .from('teams')
        .select('*')
        .in('tournament_id', tournamentIds)
        .order('registered_at', { ascending: false }),
      supabaseAdmin.from('divisions').select('id, name').in('tournament_id', tournamentIds),
      // 12c Part 6: a team's bank debit on its way — not paid, not past due, said as "clearing" (words §3.7).
      supabaseAdmin.from('online_payments').select('team_id, base_amount').in('tournament_id', tournamentIds).eq('status', 'clearing'),
      // O0-4 (Online payments Stage 1, R1–R2): what Stripe took that couldn't go on a team's record — still to refund
      // (status paid) or refunded since (history). The list's "To refund" chip and the record's own group read it.
      supabaseAdmin.from('online_payments').select('team_id, status, total_amount').in('tournament_id', tournamentIds)
        .is('landed_at', null).not('team_id', 'is', null).not('paid_at', 'is', null).in('status', ['paid', 'partly_refunded', 'refunded']),
      // Teams with a typed-in payment: the finished tournament's Refund… door (typed-in money only, and it stays open after a
      // full refund so the refund stays on the record).
      supabaseAdmin.from('tournament_team_payments').select('team_id').in('tournament_id', tournamentIds)
        .eq('status', 'posted').is('online_payment_id', null),
    ]);

    if (teamsRes.error) throw teamsRes.error;

    const groupsMap = new Map((groupsRes.data || []).map((g: { id: string; name: string }) => [g.id, g.name]));
    const tournsMap = new Map((orgTournaments || []).map((t: { id: string; name: string }) => [t.id, t.name]));

    const clearing = new Map<string, number>();
    for (const c of (clearingRes.data ?? []) as Array<{ team_id: string | null; base_amount: number }>) {
      if (c.team_id) clearing.set(c.team_id, (clearing.get(c.team_id) ?? 0) + Number(c.base_amount));
    }
    // A failed read leaves the chips off rather than the list empty; say so in the log, since the refund then goes unseen.
    if (unrecordedRes.error) console.error('[registrations] unrecorded online payments read failed', unrecordedRes.error.message);
    const unrecorded = new Map<string, { toRefund: number; count: number }>();
    for (const u of (unrecordedRes.data ?? []) as Array<{ team_id: string; status: string; total_amount: number }>) {
      const cur = unrecorded.get(u.team_id) ?? { toRefund: 0, count: 0 };
      unrecorded.set(u.team_id, { toRefund: cur.toRefund + (u.status === 'paid' ? Number(u.total_amount) : 0), count: cur.count + 1 });
    }
    if (typedRes.error) console.error('[registrations] typed-in payments read failed', typedRes.error.message);
    const typed = new Set(((typedRes.data ?? []) as Array<{ team_id: string }>).map(p => p.team_id));
    // The private admin notes are the registrations manager's (owner 2026-11-11, sweep 3 finding 5); the team list stays the
    // tournaments area's, which is what schedule and check-in volunteers use.
    const mayReadNotes = canManageRegistrations(ctx.role, ctx.capabilities);
    const flattened = teamsRes.data?.map((r: any) => ({
      ...r,
      admin_notes: mayReadNotes ? r.admin_notes : null,
      clearing_amount: clearing.get(r.id) ?? 0,
      unrecorded_to_refund: unrecorded.get(r.id)?.toRefund ?? 0,
      unrecorded_count: unrecorded.get(r.id)?.count ?? 0,
      has_hand_payment: typed.has(r.id),
      division_name: groupsMap.get(r.division_id) || 'Unknown Division',
      tournament_name: r.tournament_id ? tournsMap.get(r.tournament_id) : 'Internal',
    }));

    return NextResponse.json(flattened);
  } catch (err: any) {
    console.error('Registrations Route Error:', err);
    void captureError(err, { route: '/api/registrations', method: 'GET', statusCode: 500 });
    return NextResponse.json({ error: 'Server error', message: err?.message }, { status: 500 });
  }
}, { route: '/api/registrations' });

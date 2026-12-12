import { NextResponse } from 'next/server';
import { getAuthContextWithScope, unauthorized, scopeGuard, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { switchSealedRecord } from '@/lib/sealed-record-site';

/**
 * A CLUB TAKES A SEALED RECORD OFF ITS PUBLIC SITE, OR PUTS IT BACK (Club Website Stage 8 follow-ups, Phase E; owner
 * rulings E1-E4, 2026-12-09). POST { archiveId, onSite }. Who: anyone who can seal (`seal_tournaments`), within their
 * assigned tournaments. **No plan gate**: a club that moved below Tournament Plus still controls what its site shows.
 * Org-scoped exactly like the seal route: another club's record id learns nothing (a 404, as a record that isn't there).
 * Idempotent: a repeat answers with the record's state and no 409. Sends nothing to anyone. No audit line (/legal
 * 2026-12-09: the two columns are the whole log).
 */
export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'seal_tournaments')) return forbidden();

  const body = await req.json().catch(() => ({}));
  const archiveId = body?.archiveId;
  const onSite = body?.onSite;
  if (!archiveId || typeof archiveId !== 'string' || typeof onSite !== 'boolean') {
    return NextResponse.json({ error: 'archiveId and onSite are required' }, { status: 400 });
  }

  const { data: record, error } = await supabaseAdmin
    .from('tournament_archives')
    .select('id, tournament_id')
    .eq('id', archiveId)
    .eq('org_id', ctx.org.id)
    .maybeSingle();
  if (error) throw error;
  if (!record) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
  // A user scoped to assigned tournaments reaches only their own tournament's record; once it is deleted the record
  // belongs to no tournament they hold, and their list no longer shows it (the delete window was their moment).
  if (ctx.assignedTournamentIds !== null) {
    if (!record.tournament_id) return forbidden();
    const denied = scopeGuard(ctx, record.tournament_id);
    if (denied) return denied;
  }

  await switchSealedRecord(ctx.org.id, { archiveId }, onSite, ctx.user.id);
  return NextResponse.json({ archiveId, onSite });
}, { route: '/api/admin/sealed-record-site' });

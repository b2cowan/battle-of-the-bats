import { NextRequest, NextResponse } from 'next/server';
import { getAuthContextWithScope, forbidden, scopeGuard, unauthorized, type AuthContextWithScope } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { writeOrgAuditFirst } from '@/lib/org-audit';
import { TEAM_DETAILS_CLEARED_ACTION } from '@/lib/member-audit';
import { teamsWithMoney } from '@/lib/team-money-guard';
import { isOurTournamentTeam } from '@/lib/club-own-tournament-team';
import { closeTeamPayPages } from '@/lib/online-pay-pages';
import { replaceTeamPayLink } from '@/lib/online-payment-receipt';
import { cancelQueuedEmailsFor, COACH_GAME_DAY_REMINDER_EMAIL_KEY } from '@/lib/email-sender';
import { memberPersonName } from '@/lib/member-names';
import { removeFolderFiles } from '@/lib/org-storage-purge';
import { REGISTRATION_FILES_BUCKET, registrationFileFolder } from '@/lib/registration-answers';
import { CLEAR_DETAILS_WORDS as W } from '@/lib/registration-words';
import { clearRefusal, mayClearTeamDetails, type ClearDoor } from '@/lib/team-clear-details';

/**
 * CLEAR PERSONAL DETAILS on one tournament team (Online payments, one standard, Stage 3 Session B2, ruling P2; drawing
 * ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html; /legal ONLINE_PAYMENTS_STAGE3_SESSION_B2_CLEAR_DETAILS_REVIEW.md). Its OWN route and
 * permission test: never the teams route, which refuses a finished tournament and whose allowlist can't reach the coach's
 * email, the answers, the roster or the payments. Who and which team: `lib/team-clear-details.ts`.
 *
 *   GET  → { door, linked }: whether the record draws the door, and the linked-coach line. 403 for anyone else.
 *   POST → clears. Nothing is emailed to anyone. In order, each step before the first that changes anything:
 *     1 · cancel every queued game-day reminder to the team's email AND the coach's email; one that can't be confirmed
 *         stops everything (owner call 2026-12-13): nothing has changed yet, so a retry is clean;
 *     2 · the activity log line, FIRST (it says only who, when, which team and tournament: never a value or a count);
 *     3 · close any open pay page, and stop the pay link (old links stop working; works on a finished tournament);
 *     4 · delete the team's uploaded files from storage (the files themselves, not only their links);
 *     5 · `tournament_team_clear_details` (mig 640), one transaction: the coach's name (team + ledger lines), both emails,
 *         every answer, the roster and its dates, the payers' emails; stamps who and when (the door is gone after).
 */

type RouteParams = { params: Promise<{ tournamentId: string; regId: string }> };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

type TeamRow = { id: string; tournament_id: string; email: string | null; coach_email: string | null; contact_cleared_at: string | null };

/** The team, in this tournament of this club, and why it can't be cleared (null = it can). */
async function readTeam(ctx: AuthContextWithScope, tournamentId: string, regId: string) {
  // Independent reads, at once; the club and tournament checks below decide whether any of them is used.
  const [{ data: team, error: teamError }, { data: tournament, error: tournamentError }, ourTeam, money] = await Promise.all([
    supabaseAdmin.from('teams').select('id, tournament_id, email, coach_email, contact_cleared_at').eq('id', regId).maybeSingle<TeamRow>(),
    supabaseAdmin.from('tournaments').select('id, org_id, status').eq('id', tournamentId).maybeSingle(),
    isOurTournamentTeam(ctx.org.id, regId),
    teamsWithMoney({ teamIds: [regId] }),
  ]);
  if (teamError) throw teamError;
  if (tournamentError) throw tournamentError;
  if (!tournament || tournament.org_id !== ctx.org.id) return { missing: 'tournament' as const };
  if (!team || team.tournament_id !== tournamentId) return { missing: 'team' as const };
  const refusal = clearRefusal({
    alreadyCleared: !!team.contact_cleared_at,
    ourTeam,
    hasMoney: money.length > 0,
    tournamentFinished: tournament.status === 'completed',
  });
  return { team, refusal };
}

/** Linked to a coach's own account, or to another club's team: the confirm's linked line (Ask 2). */
async function isLinked(orgId: string, regId: string): Promise<boolean> {
  const [{ data: coachLink, error: coachError }, { data: repLinks, error: repError }] = await Promise.all([
    supabaseAdmin.from('basic_coach_team_registrations').select('tournament_team_id').eq('tournament_team_id', regId).limit(1),
    supabaseAdmin.from('rep_team_tournament_registrations').select('tournament_team_id, org_id').eq('tournament_team_id', regId),
  ]);
  if (coachError) throw coachError;
  if (repError) throw repError;
  return (coachLink?.length ?? 0) > 0 || (repLinks ?? []).some(link => link.org_id !== orgId);
}

/** The person who pressed it, by the name they go by here; names only, never an email (the record prints it). */
async function staffName(ctx: AuthContextWithScope): Promise<string | null> {
  const { data } = await supabaseAdmin.from('organization_members').select('display_name')
    .eq('organization_id', ctx.org.id).eq('user_id', ctx.user.id).maybeSingle();
  return memberPersonName(data?.display_name as string | null | undefined, ctx.user.id);
}

async function auth(req: NextRequest, params: RouteParams['params']) {
  const orgSlug = req.nextUrl.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { denied: unauthorized() };
  if (!mayClearTeamDetails(ctx.role, ctx.assignedTournamentIds)) return { denied: forbidden() };
  const { tournamentId, regId } = await params;
  const scoped = scopeGuard(ctx, tournamentId);
  if (scoped) return { denied: scoped };
  return { ctx, tournamentId, regId };
}

export const GET = withObservability(async (req: NextRequest, { params }: RouteParams) => {
  const a = await auth(req, params);
  if (a.denied) return a.denied;
  const { ctx, tournamentId, regId } = a;
  const [read, linked] = await Promise.all([readTeam(ctx, tournamentId, regId), isLinked(ctx.org.id, regId)]);
  if ('missing' in read) return json({ error: 'Not found' }, 404);
  const door: ClearDoor = { door: read.refusal === null, linked: read.refusal === null && linked };
  return json(door);
}, { route: '/api/admin/tournaments/[tournamentId]/registrations/[regId]/clear-details' });

export const POST = withObservability(async (req: NextRequest, { params }: RouteParams) => {
  const a = await auth(req, params);
  if (a.denied) return a.denied;
  const { ctx, tournamentId, regId } = a;
  // The name is only read here; started now so the write path below waits for it once, at the end.
  const name = staffName(ctx).catch(() => null);
  const read = await readTeam(ctx, tournamentId, regId);
  if ('missing' in read) return json({ error: 'Not found' }, 404);
  if (read.refusal) return json({ error: W.errorGeneric, code: read.refusal }, 409);
  const { team } = read;

  // 1 · No email after this: a reminder already queued to either address is cancelled, or nothing happens.
  if (!await cancelQueuedEmailsFor(ctx.org.id, COACH_GAME_DAY_REMINDER_EMAIL_KEY, [team.email, team.coach_email])) {
    return json({ error: W.errorTryAgain, code: 'reminder_not_cancelled' }, 503);
  }

  // 2 · The log line first: ids only.
  if (!await writeOrgAuditFirst(ctx.org.id, ctx.user.id, null, TEAM_DETAILS_CLEARED_ACTION, { tournamentId, teamId: regId })) {
    return json({ error: W.errorGeneric }, 500);
  }

  // 3 · No page left to pay, and no link that opens one. A page Stripe won't close yet carries no email after step 5.
  await closeTeamPayPages([regId], 'team details cleared');
  const stop = await replaceTeamPayLink(regId, { mode: 'stop' });
  // No secret on this server means no link can work, so there is nothing to stop. Another press in the same moment: retry.
  if (!stop.stopped && stop.changedMeanwhile) return json({ error: W.errorGeneric, code: 'pay_link_changed' }, 409);

  // 4 · The files themselves.
  if (!await removeFolderFiles(supabaseAdmin.storage, REGISTRATION_FILES_BUCKET, registrationFileFolder(ctx.org.id, tournamentId, regId))) {
    return json({ error: W.errorGeneric, code: 'files' }, 500);
  }

  // 5 · The database half, in one transaction.
  const { error } = await supabaseAdmin.rpc('tournament_team_clear_details', {
    p_team_id: regId, p_by: ctx.user.id, p_by_name: await name,
  });
  if (error) {
    if (error.message.includes('TC002')) return json({ error: W.errorGeneric, code: 'cleared' }, 409);
    console.error('[clear-details] the clear failed:', error.message);
    return json({ error: W.errorGeneric }, 500);
  }
  return json({ ok: true });
}, { route: '/api/admin/tournaments/[tournamentId]/registrations/[regId]/clear-details' });

import { NextResponse } from 'next/server';
import {
  getAuthContextWithScope,
  getAuthContextWithRole,
  unauthorized,
  forbidden,
  scopeGuard,
  requireTournamentInOrg,
  repGroupScopeGuard,
  GROUP_UNSCOPED_ROLES,
} from '@/lib/api-auth';
import { withObservability } from '@/lib/observability';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { auditClubTeam } from '@/lib/club-team-audit';
import { isEventFinished } from '@/lib/coach-event-head-coach';
import {
  getRepTeamLinksForTournament,
  linkRepTeamToRegistration,
  unlinkRepTeamFromRegistration,
  repTeamBelongsToOrg,
  registrationBelongsToTournament,
  repTeamGroupId,
  linkedRepTeamIdOfRegistration,
  repTeamIdsInGroups,
} from '@/lib/rep-team-tournament-links';
import { mayLinkRepTeams } from '@/lib/registration-access';

/**
 * Admin control behind WI-2C.3 — links a tournament registration (`teams` row) to a rep
 * team so the public tournament page recognizes that team's paid-portal coaches. Mirrors
 * the `/api/admin/teams` auth chain (scope guard → tournament-in-org) and additionally
 * requires the rep-teams module AND asserts `rep_teams.org_id === ctx.org.id`, so
 * cross-tenant linking is structurally impossible.
 *
 * ⚖ PASSIVE: no proactive match prompts (owner ruling 2026-07-22). ONE ruled exception (follow-ups ruling B1, 2026-12-08): the
 *   trophy case's quiet line for a finished tournament ("If one of your rep teams won, link the winning registration…",
 *   lib/club-trophy-offers.ts readTournamentLines). It names no team and no person and matches nothing. Do not widen it.
 * ⚖ A FINISHED (completed) tournament links too (B1, a late link): the record's pencil opens only Rep team, and the page asks
 *   first (B2). Nothing here checks the status on purpose; a fee or paid status still refuses (the database's guard).
 * ⚖ Every link and unlink is in the club's change log (`auditClubTeam`, the team's own row): a link opens the entry, its
 *   coach's name and email and any roster, to that team's staff.
 *
 * ⚖ A member limited to some team groups links, unlinks and lists only those groups' teams (Board Ready W2 fix E, sweep 3
 * small finding — `repGroupScopeGuard`, the rep-teams routes' rule; `our-teams` narrows its list the same way).
 */

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** A refusal the database raises on purpose (Stage 7a: a club team with a recorded fee or a paid status cannot change
 *  sides until the payment is undone) is a sentence written for the club admin. It reaches the window as a 409, the
 *  way the fee routes already send theirs. Anything else is a real failure and keeps throwing. */
const DELIBERATE_REFUSALS: Array<[RegExp, string]> = [
  [/^Undo this team's paid status before removing its club-team link/, 'paid_status'],
  // Follow-ups B1: the page reads this code (never the wording) to point a finished tournament's club at the trophy case.
  [/^Undo the recorded entry fee before linking this as our team/, 'fee_recorded'],
  [/^The rep team and tournament must belong to the same club/, 'other_club'],
  // Stage 7b (mig 346): one entry per rep team per tournament, whichever door made the first.
  [/ is already in this tournament\.$/, 'already_entered'],
];

function refusalOf(err: unknown): Response | null {
  const e = err as { code?: string; message?: string } | null;
  const hit = e?.code === 'P0001' && e.message ? DELIBERATE_REFUSALS.find(([r]) => r.test(e.message!)) : undefined;
  return hit ? NextResponse.json({ error: e!.message, code: hit[1] }, { status: 409 }) : null;
}

/**
 * The change log's rows for a link or unlink (follow-ups B, /legal's flag): on the TEAM's own row (`auditClubTeam`), saying the
 * tournament, the entry's team name (a team, never a person) and whether the tournament had finished. Read after the change
 * landed; a failed read or write is logged and swallowed, never turned into a failed link.
 */
async function auditLinks(
  ctx: Parameters<typeof auditClubTeam>[0], tournamentId: string, registrationId: string,
  { linked, unlinked }: { linked: string | null; unlinked: string | null },
): Promise<void> {
  try {
    const ids = [linked, unlinked].filter((x): x is string => !!x);
    const [entry, tournament, teams] = await Promise.all([
      supabaseAdmin.from('teams').select('name').eq('id', registrationId).eq('tournament_id', tournamentId).maybeSingle(),
      supabaseAdmin.from('tournaments').select('name, status').eq('id', tournamentId).eq('org_id', ctx.org.id).maybeSingle(),
      supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', ctx.org.id).in('id', ids),
    ]);
    const failed = entry.error ?? tournament.error ?? teams.error;
    if (failed) throw failed;
    const teamOf = (id: string) => ({ id, name: (teams.data ?? []).find(t => t.id === id)?.name ?? '' });
    const detail = { tournament: tournament.data?.name ?? null, entry: entry.data?.name ?? null, afterFinish: isEventFinished(tournament.data?.status) };
    await Promise.all([
      unlinked ? auditClubTeam(ctx, teamOf(unlinked), 'club_team_tournament_unlinked', detail) : null,
      linked ? auditClubTeam(ctx, teamOf(linked), 'club_team_tournament_linked', detail) : null,
    ]);
  } catch (e) {
    console.error('[rep-team-link] the change log row was not written:', e);
  }
}

/** Shared gate: auth + tournament scope + rep-teams entitlement + registration binding. */
async function guardTournamentRepAccess(req: Request, tournamentId: string | null) {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() as Response };
  // Create tournaments, and the same two-axis reserved-module check the rep-teams routes use — linking only exists for
  // League/Club orgs that actually run rep teams (`mayLinkRepTeams`, which the trophy case's line shares).
  if (!mayLinkRepTeams(ctx)) return { error: forbidden() };

  if (!tournamentId) return { error: badRequest('tournamentId is required.') };
  const denied = scopeGuard(ctx, tournamentId);
  if (denied) return { error: denied };
  const wrongOrg = await requireTournamentInOrg(ctx, tournamentId);
  if (wrongOrg) return { error: wrongOrg };

  // The member's team-group limit (null = every team). The roles a group never limits skip the lookup.
  const roleCtx = GROUP_UNSCOPED_ROLES.includes(ctx.role)
    ? { ...ctx, repGroupIds: null as string[] | null, runsRepGroups: false }
    : await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!roleCtx) return { error: unauthorized() as Response };

  return { ctx, roleCtx };
}

export const GET = withObservability(async (req: Request) => {
  const tournamentId = new URL(req.url).searchParams.get('tournamentId');
  const gate = await guardTournamentRepAccess(req, tournamentId);
  if (gate.error) return gate.error;

  const all = await getRepTeamLinksForTournament(tournamentId!);
  const limit = gate.roleCtx.repGroupIds;
  const inScope = limit ? await repTeamIdsInGroups([...new Set(all.map(l => l.repTeamId))], limit, gate.ctx.org.id) : null;
  const links = inScope ? all.filter(l => inScope.has(l.repTeamId)) : all;
  return NextResponse.json({ links });
}, { route: '/api/admin/teams/rep-team-link' });

export const POST = withObservability(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const tournamentId = typeof body.tournamentId === 'string' ? body.tournamentId : null;
  const registrationId = typeof body.registrationId === 'string' ? body.registrationId : '';
  const repTeamId = typeof body.repTeamId === 'string' ? body.repTeamId : '';

  const gate = await guardTournamentRepAccess(req, tournamentId);
  if (gate.error) return gate.error;
  const { ctx, roleCtx } = gate;

  if (!registrationId || !repTeamId) return badRequest('registrationId and repTeamId are required.');

  // The registration must belong to THIS (scope-checked) tournament...
  if (!(await registrationBelongsToTournament(registrationId, tournamentId!))) {
    return NextResponse.json({ error: 'That registration is not part of this tournament.' }, { status: 404 });
  }
  // ...and the rep team must belong to the caller's org (cross-tenant linking impossible).
  if (!(await repTeamBelongsToOrg(repTeamId, ctx.org.id))) {
    return NextResponse.json({ error: 'That rep team is not in your organization.' }, { status: 404 });
  }
  // ...and, for a member limited to some team groups, in one of their groups.
  const groupId = await repTeamGroupId(repTeamId, ctx.org.id);
  const outOfGroup = repGroupScopeGuard(roleCtx, groupId ?? null);
  if (outOfGroup) return outOfGroup;
  // Linking REPLACES a registration's existing link (one per registration), so a member limited to some groups may not
  // replace one that points at a team outside them — the list hides it from them, and the save would silently destroy it.
  // The link it replaces is also what the change log says was unlinked.
  const before = await linkedRepTeamIdOfRegistration(registrationId);
  if (roleCtx.repGroupIds && before && before !== repTeamId) {
    const replacing = repGroupScopeGuard(roleCtx, (await repTeamGroupId(before, ctx.org.id)) ?? null);
    if (replacing) return replacing;
  }

  try {
    await linkRepTeamToRegistration({
      registrationId,
      repTeamId,
      orgId: ctx.org.id,
      userId: ctx.user.id,
    });
  } catch (err) {
    const refusal = refusalOf(err);
    if (refusal) return refusal;
    throw err;
  }
  // A relink ends the old team's link as it makes the new one: both teams' logs say so.
  if (before !== repTeamId) await auditLinks(ctx, tournamentId!, registrationId, { linked: repTeamId, unlinked: before });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/teams/rep-team-link' });

export const DELETE = withObservability(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const tournamentId = typeof body.tournamentId === 'string' ? body.tournamentId : null;
  const registrationId = typeof body.registrationId === 'string' ? body.registrationId : '';

  const gate = await guardTournamentRepAccess(req, tournamentId);
  if (gate.error) return gate.error;

  if (!registrationId) return badRequest('registrationId is required.');
  // Scope: only unlink a registration that belongs to this scope-checked tournament.
  if (!(await registrationBelongsToTournament(registrationId, tournamentId!))) {
    return NextResponse.json({ error: 'That registration is not part of this tournament.' }, { status: 404 });
  }
  const linkedTo = await linkedRepTeamIdOfRegistration(registrationId);
  // A member limited to some team groups ends only a link to one of their groups' teams.
  if (gate.roleCtx.repGroupIds && linkedTo) {
    const outOfGroup = repGroupScopeGuard(gate.roleCtx, (await repTeamGroupId(linkedTo, gate.ctx.org.id)) ?? null);
    if (outOfGroup) return outOfGroup;
  }

  try {
    await unlinkRepTeamFromRegistration(registrationId);
  } catch (err) {
    const refusal = refusalOf(err);
    if (refusal) return refusal;
    throw err;
  }
  if (linkedTo) await auditLinks(gate.ctx, tournamentId!, registrationId, { linked: null, unlinked: linkedTo });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/teams/rep-team-link' });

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
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { withObservability } from '@/lib/observability';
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

/**
 * Admin control behind WI-2C.3 — links a tournament registration (`teams` row) to a rep
 * team so the public tournament page recognizes that team's paid-portal coaches. Mirrors
 * the `/api/admin/teams` auth chain (scope guard → tournament-in-org) and additionally
 * requires the rep-teams module AND asserts `rep_teams.org_id === ctx.org.id`, so
 * cross-tenant linking is structurally impossible. Passive: no proactive match prompts.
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
const DELIBERATE_REFUSALS = [
  /^Undo this team's paid status before removing its club-team link/,
  /^Undo the recorded entry fee before linking this as our team/,
  /^The rep team and tournament must belong to the same club/,
  // Stage 7b (mig 346): one entry per rep team per tournament, whichever door made the first.
  / is already in this tournament\.$/,
];

function refusalOf(err: unknown): Response | null {
  const e = err as { code?: string; message?: string } | null;
  if (e?.code !== 'P0001' || !e.message || !DELIBERATE_REFUSALS.some(r => r.test(e.message!))) return null;
  return NextResponse.json({ error: e.message }, { status: 409 });
}

/** Shared gate: auth + tournament scope + rep-teams entitlement + registration binding. */
async function guardTournamentRepAccess(req: Request, tournamentId: string | null) {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() as Response };
  if (!hasCapability(ctx.role, ctx.capabilities, 'create_tournaments')) return { error: forbidden() };
  // Same two-axis reserved-module check the rep-teams routes use — linking only exists for
  // League/Club orgs that actually run rep teams.
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return { error: forbidden() };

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
  if (roleCtx.repGroupIds) {
    const current = await linkedRepTeamIdOfRegistration(registrationId);
    if (current && current !== repTeamId) {
      const replacing = repGroupScopeGuard(roleCtx, (await repTeamGroupId(current, ctx.org.id)) ?? null);
      if (replacing) return replacing;
    }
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
  // A member limited to some team groups ends only a link to one of their groups' teams.
  if (gate.roleCtx.repGroupIds) {
    const linkedTo = await linkedRepTeamIdOfRegistration(registrationId);
    if (linkedTo) {
      const outOfGroup = repGroupScopeGuard(gate.roleCtx, (await repTeamGroupId(linkedTo, gate.ctx.org.id)) ?? null);
      if (outOfGroup) return outOfGroup;
    }
  }

  try {
    await unlinkRepTeamFromRegistration(registrationId);
  } catch (err) {
    const refusal = refusalOf(err);
    if (refusal) return refusal;
    throw err;
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/teams/rep-team-link' });

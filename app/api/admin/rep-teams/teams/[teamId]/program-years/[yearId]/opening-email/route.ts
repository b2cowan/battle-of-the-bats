import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepTeam, getRepProgramYear } from '@/lib/db';
import { isValidEmail } from '@/lib/auth-errors';
import { withObservability } from '@/lib/observability';
import { refuseUnlessMayChangeTeam } from '@/lib/club-team-route';
import { OPENING_EMAIL_ADMIN_WORDS as AW, openingEmailAddress } from '@/lib/opening-email';
import { openingEmailCounts, stopOpeningEmailAddress } from '@/lib/opening-email-server';
import { openingEmailOn } from '@/lib/opening-email-switch';

/**
 * A CLUB TEAM'S TRYOUT "EMAIL ME WHEN SIGN-UPS OPEN" COUNT (Club Website Stage 9, Session 9A; q4 = A; /legal MUSTs 10, 11).
 *
 *   GET  — `{ waiting, sent }` for this program year: a COUNT, never a list (q4). Behind the program year's own read (the
 *          rep teams module, the caller's level scope).
 *   POST — "Remove an address" `{ email }`: onto the club's stop list, any waiting sign-up removed, the same answer either
 *          way. Behind the team's change right (whoever can open and close its sign-ups).
 */
function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

type Params = { params: Promise<{ teamId: string; yearId: string }> };

/** The team and program year the caller may read, or the refusal. */
async function readYear(req: Request, params: Params['params']) {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;
  const { teamId, yearId } = await params;
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx!.org.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const scope = repGroupScopeGuard(ctx!, team.groupId);
  if (scope) return scope;
  const year = await getRepProgramYear(yearId);
  if (!year || year.teamId !== team.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return { ctx: ctx!, team, year };
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const r = await readYear(req, params);
  if (r instanceof Response) return r;
  return NextResponse.json(await openingEmailCounts(r.ctx.org.id, { programYearId: r.year.id }));
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/opening-email' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const r = await readYear(req, params);
  if (r instanceof Response) return r;
  const mayNot = refuseUnlessMayChangeTeam(r.ctx, r.team);
  if (mayNot) return mayNot;
  const body = await req.json().catch(() => null) as { email?: unknown } | null;
  const email = openingEmailAddress(body?.email);
  if (!isValidEmail(email) || email.length > 254) return NextResponse.json({ error: AW.invalid }, { status: 400 });
  // /legal 9A SHOULD 1: nothing is written before the policy that names this list is in force (MUST 13).
  if (openingEmailOn()) await stopOpeningEmailAddress(r.ctx.org.id, email, 'club');
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/opening-email' });

import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import {
  getRepTeam,
  getRepProgramYear,
  getRepTryoutRegistrations,
  createRepTryoutRegistration,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { refuseUnlessLiveSeason, refuseUnlessMayChangeTeam } from '@/lib/club-team-route';
import { auditClubTeam, clubTryoutRow } from '@/lib/club-team-audit';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string; yearId: string }> },) => {
  const url = new URL(req.url);
  const orgSlug = url.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const { teamId, yearId } = await params;
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx!.org.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const groupErr = repGroupScopeGuard(ctx!, team.groupId);
  if (groupErr) return groupErr;

  const programYear = await getRepProgramYear(yearId);
  if (!programYear || programYear.teamId !== team.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { searchParams } = url;
  const statusFilter = searchParams.get('status') ?? undefined;

  let registrations = await getRepTryoutRegistrations(programYear.id);

  if (statusFilter) {
    registrations = registrations.filter(r => r.status === statusFilter);
  }

  const search = searchParams.get('search')?.toLowerCase();
  if (search) {
    registrations = registrations.filter(r =>
      `${r.playerFirstName} ${r.playerLastName}`.toLowerCase().includes(search) ||
      r.guardianEmail.toLowerCase().includes(search),
    );
  }

  // ⚖ Ruling ac: the consent IP never reaches a club screen (kept stored as the consent's proof).
  return NextResponse.json({ registrations: registrations.map(clubTryoutRow) });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts' });

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string; yearId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const { teamId, yearId } = await params;
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx!.org.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const groupErr = repGroupScopeGuard(ctx!, team.groupId);
  if (groupErr) return groupErr;
  // The one rule (Team Structure Stage 2a): the owner, an admin, or someone who runs this team's level.
  const mayNot = refuseUnlessMayChangeTeam(ctx!, team);
  if (mayNot) return mayNot;

  const programYear = await getRepProgramYear(yearId);
  if (!programYear || programYear.teamId !== team.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Tryouts run on the team's LIVE season only (Club Tier B07) — never onto a finished roster.
  const notLive = await refuseUnlessLiveSeason(team, programYear, 'its tryouts can’t take new applications');
  if (notLive) return notLive;

  const body = await req.json();

  const errors: Record<string, string> = {};
  if (!body.playerFirstName?.trim()) errors.playerFirstName = 'Required';
  if (!body.playerLastName?.trim()) errors.playerLastName = 'Required';
  if (!body.guardianFirstName?.trim()) errors.guardianFirstName = 'Required';
  if (!body.guardianLastName?.trim()) errors.guardianLastName = 'Required';
  if (!body.guardianEmail?.trim()) errors.guardianEmail = 'Required';

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const registration = await createRepTryoutRegistration({
    programYearId: programYear.id,
    teamId: team.id,
    orgId: ctx!.org.id,
    playerFirstName: body.playerFirstName.trim(),
    playerLastName: body.playerLastName.trim(),
    playerDateOfBirth: body.playerDateOfBirth?.trim() || null,
    playerNotes: body.playerNotes?.trim() || null,
    guardianFirstName: body.guardianFirstName.trim(),
    guardianLastName: body.guardianLastName.trim(),
    guardianEmail: body.guardianEmail.trim().toLowerCase(),
    guardianPhone: body.guardianPhone?.trim() || null,
  });

  await auditClubTeam(ctx!, team, 'club_team_tryout_added', { season: programYear.name });
  return NextResponse.json({ registration: clubTryoutRow(registration) }, { status: 201 });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts' });

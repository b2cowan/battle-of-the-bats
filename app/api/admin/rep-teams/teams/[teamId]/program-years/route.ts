import { NextResponse } from 'next/server';
import { getRepProgramYears } from '@/lib/db';
import { startFirstSeason } from '@/lib/rep-first-season';
import { resolveClubTeam } from '@/lib/club-team-route';
import { auditClubTeam } from '@/lib/club-team-audit';
import { blurbFromBody } from '@/lib/program-year-patch';
import { withObservability } from '@/lib/observability';

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ teamId: string }> },) => {
  const { teamId } = await params;
  const resolved = await resolveClubTeam(_req, teamId, { write: false });
  if ('error' in resolved) return resolved.error;
  const { team } = resolved;

  const programYears = await getRepProgramYears(team.id);
  return NextResponse.json({ programYears });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years' });

/**
 * "Start the first season". ONE path for a club team's first season, shared with Add team (Team Structure Stage 1,
 * ruling 4): the first-season-only rule, the active status, the staff record with its delete-on-failure, the second
 * check and the staff told all live in lib/rep-first-season.ts. Never copy them back here.
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string }> },) => {
  const { teamId } = await params;
  const resolved = await resolveClubTeam(req, teamId, { write: true });
  if ('error' in resolved) return resolved.error;
  const { ctx, team } = resolved;

  const body = await req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const year = typeof body.year === 'number' ? Math.floor(body.year) : null;

  if (!name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }
  if (!year || year < 2000 || year > 2100) {
    return NextResponse.json({ error: 'year must be a valid calendar year' }, { status: 400 });
  }

  // The tryout blurb (E10/E11): over the cap or not text is a worded 400, never the database's 500.
  const blurb = blurbFromBody(body.tryoutDescription);
  if ('error' in blurb) return NextResponse.json({ error: blurb.error }, { status: 400 });

  const started = await startFirstSeason({
    org: ctx.org, team, actorUserId: ctx.user.id, name, year,
    tryoutOpen: body.tryoutOpen === true, tryoutDescription: blurb.text,
  });
  if (!started.ok) {
    return NextResponse.json({ error: started.error, ...(started.code ? { code: started.code } : {}) }, { status: started.status });
  }
  await auditClubTeam(ctx, team, 'club_team_season_started', { season: started.programYear.name, first: true });
  return NextResponse.json({ programYear: started.programYear }, { status: 201 });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years' });

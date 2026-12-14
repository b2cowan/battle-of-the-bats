import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getRepTeam, getRepProgramYear, getRepTeamCoaches, getOrgMemberDisplayNames } from '@/lib/db';
import { shownEmail } from '@/lib/kept-names';
import { withObservability } from '@/lib/observability';
import { peopleSignInFacts } from '@/lib/two-step-club-status';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

/**
 * ONE SEASON'S STAFF RECORD — read-only (the past-season page reads who coached that season).
 *
 * ⚖ Its writes are RETIRED (Club Tier Stage 2, session 3 — session 1's retire list): the assign and
 * remove that lived here could only name someone already an active club member, sent nothing,
 * refused everyone between seasons, and removed a team's last head coach without asking. A club
 * names and removes coaches on the TEAM's Coaches page (`…/teams/[teamId]/coaches`), which works in
 * every season and asks. Retired, not copied.
 */
export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ teamId: string; yearId: string }> },) => {
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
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

  const coaches = await getRepTeamCoaches(programYear.id);

  // Enrich with display names from org members
  const userIds = coaches.map(c => c.userId);
  const memberRows = userIds.length > 0
    ? (await supabaseAdmin
        .from('organization_members')
        .select('user_id, display_name')
        .eq('organization_id', ctx!.org.id)
        .in('user_id', userIds)).data ?? []
    : [];

  // ⚖ Leftover call 9 (owner 2026-11-19): the emails come from the Members screen's reader, ONE read of just these people
  // (people_sign_in_facts), never the platform-wide account list, which stopped at 1,000 accounts and whose failed read
  // was ignored (every email then read blank). A failed read refuses; it never answers with blanks.
  let people: Awaited<ReturnType<typeof peopleSignInFacts>>;
  try {
    people = await peopleSignInFacts(userIds);
  } catch (e) {
    console.error('[program-year coaches] the sign-in facts read failed:', e);
    return NextResponse.json({ error: 'We couldn’t read this season’s coaches just now. Try again.' }, { status: 503 });
  }

  // ⚖ Close my account §6.4 (owner 2026-12-14): a past season's coach who has left the club reads as the name the club
  // knew them by (or their own), NEVER their address; the email shows only for someone still in the club.
  const memberIds = new Set(memberRows.map(m => m.user_id as string));
  const names = await getOrgMemberDisplayNames(ctx!.org.id, userIds);

  const enriched = coaches.map(c => ({
    ...c,
    displayName: names[c.userId] ?? null,
    email: memberIds.has(c.userId) ? (shownEmail(people.get(c.userId)?.email) ?? '') : '',
  }));

  return NextResponse.json({ coaches: enriched });
}, { route: '/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/coaches' });

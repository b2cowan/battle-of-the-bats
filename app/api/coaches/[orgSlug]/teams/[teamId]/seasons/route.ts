import { NextResponse } from 'next/server';
import { getAuthContext, getAcceptedMember, unauthorized, forbidden } from '@/lib/api-auth';
import { getRepTeam, getActiveRepProgramYear } from '@/lib/db';
import {
  getEntitledTeamMembership,
  resolveMembershipCapabilities,
  resolveWorkingProgramYear,
} from '@/lib/coach-membership';
import { canViewMoney } from '@/lib/coach-capabilities';
import { loadSeasonSettlement } from '@/lib/coach-season-settlement';
import { unsettledFamilyCounts } from '@/lib/season-close-warning';
import { mayManageSeasons } from '@/lib/season-doors';
import {
  closeOpenSeason, reopenLatestClosedSeason, seasonWindowFacts, startNextRepSeason, SeasonRolloverError,
  type SeasonCarryChoice,
} from '@/lib/rep-season-rollover';
import { parseRollChoice } from '@/lib/season-roll-path';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { cleanName, mayChangeWorkspaceIdentity } from '@/lib/workspace-identity';

async function resolveCoachContext(orgSlug: string, teamId: string) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  // M1 (2026-08-16): standing to roll a season is TEAM MEMBERSHIP — one gate for the mid-season
  // and the between-seasons ("stranded") states alike. The old two-branch dance (live assignment,
  // else a closed assignment on exactly the latest closed year) existed because standing itself
  // was per-season; membership answers both of its hardening checks for free — former staff hold
  // no membership, and a coach from a bygone year holds no membership either.
  // All three lookups are independent — one round trip. The roll runs FROM the live season when
  // there is one, else from the newest closed one (the Season's End recovery state — that CTA is
  // the whole way forward on that screen).
  const [team, membership, programYear] = await Promise.all([
    getRepTeam(teamId),
    getEntitledTeamMembership(ctx.org, teamId, ctx.user.id),
    resolveWorkingProgramYear(teamId),
  ]);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  if (!membership) return { error: forbidden() };
  if (!programYear) {
    return { error: NextResponse.json({ error: 'No program year found for this team' }, { status: 404 }) };
  }

  return {
    ctx,
    team,
    assignment: { coachRole: membership.coachRole },
    capabilities: resolveMembershipCapabilities(membership),
    programYear,
  };
}

/*
 * ⚠ **WHO MAY END A SEASON — ONE ANSWER, THREE DOORS.** Starting the next season, closing this one
 * and reopening a closed one are the same power wearing three labels, so they resolve through one
 * predicate rather than three hand-copied conjunctions. A club-owned team gets none of them: its
 * club manages seasons (its own route, `app/api/admin/rep-teams/teams/[teamId]/seasons`), and the
 * screens say so in their own words.
 *
 * The predicate moved to the pure `lib/season-doors.ts` (Club Tier S2-01) so the closed-season
 * page asks the SAME function — it had its own looser copy and offered doors this route refused.
 */
const NOT_YOURS_TO_MANAGE = {
  error: 'Only the head coach of a standalone Premium team can manage seasons. For org-owned teams, '
    + 'your club admin manages seasons.',
};

/**
 * GET — what the "Close the season" dialog needs to warn with, and whether reopening is on offer.
 *
 * ⚠ **IT WARNS; IT NEVER DECIDES** (owner ruling 2026-08-18). `closeOutBlockers` next door answers
 * a different question — may the team pay its settlement out — and BLOCKS on the answer. This one
 * names the same two facts and returns nothing that could refuse a close: the coach may settle in
 * cash, forgive the balance, or simply know something the product cannot see. A gate here would
 * make the product the arbiter of a real-world debt.
 *
 * ⚠ The money figures are MONEY-GATED and simply absent otherwise, rather than zeroed. An assistant
 * without the books reading "0 families still owe" would be a confident wrong answer; saying
 * nothing is the honest shape, and the same posture the money shelf on Season's End takes.
 */
export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, programYear, assignment, capabilities, team } = resolved;

  if (!mayManageSeasons(ctx.org, assignment.coachRole)) {
    return NextResponse.json(NOT_YOURS_TO_MANAGE, { status: 403 });
  }

  const isLive = programYear.status === 'draft' || programYear.status === 'active';
  /**
   * ⚠ Reopening is offered ONLY when the team holds no live season — the safe half (plan §3.4).
   * With a newer season started, giving the old one back would mean deleting the new one, which is
   * logged as deliberately unbuilt. Resolved here rather than inferred on the client from "is the
   * page showing a closed season?", which is a different question the moment a coach opens an
   * OLDER year from the compare list.
   */
  const canReopen = !isLive && programYear.status === 'completed';

  /* What Start next season asks with (Stage 14a): last season's players, the division, the birth years. Quiet like
     the money read — a window that cannot list the players says so and refuses to start, it never guesses.
     Started now, awaited after the money read: the two are independent, so they run side by side. */
  const rollRead = seasonWindowFacts({ season: programYear, team, cutoffs: ctx.org.birthdayCutoffs })
    .catch(e => { console.error('[seasons GET] season window facts failed:', e); return null; });
  // Who may name next year's team (below): started now too, beside the money read.
  const memberRead = getAcceptedMember(ctx.org.id, ctx.user.id);

  let money: { familiesOwing: number; duesOutstanding: number; waitingToReturn: number } | null = null;
  if (isLive && canViewMoney(capabilities)) {
    try {
      const sheet = await loadSeasonSettlement({ programYear, capabilities });
      money = {
        familiesOwing: unsettledFamilyCounts(sheet.rows).familiesOwing,
        duesOutstanding: sheet.pot.expectedIn > 0.005 ? sheet.pot.expectedIn : 0,
        waitingToReturn: sheet.totals.payable > 0.005 ? sheet.totals.payable : 0,
      };
    } catch (e) {
      /* ⚠ QUIET. A settlement read that failed must not stop a coach ending their season — the
         dialog then warns about nothing, which is exactly what it does for a team with no money
         recorded at all. Blocking the door on a secondary read is the failure mode the shelves on
         Season's End are written to avoid. */
      console.error('[seasons GET] settlement preflight failed:', e);
    }
  }

  const [roll, member] = await Promise.all([rollRead, memberRead]);

  return NextResponse.json({
    /* Next year's team name (owner 2026-12-11): offered in the Start window only to the person who may rename the team (the
       workspace owner, as Team settings asks). */
    team: { name: team.name, mayRename: mayChangeWorkspaceIdentity(ctx.org, member?.role) },
    season: {
      id: programYear.id,
      name: programYear.name,
      year: programYear.year,
      status: programYear.status,
      isLive,
    },
    canReopen,
    money,
    roll,
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/seasons' });

/**
 * PATCH — close the season, or reopen the one just closed.
 *
 * ⚠ **NOTHING IS CREATED, MOVED OR DELETED.** Both actions are a status flip on one row. That is
 * what makes closing a low-stakes decision and reopening a genuine undo (plan §3.1, §3.4).
 *
 * ⚠ **EVERY CONDITION IS RE-ASSERTED IN THE WHERE**, not merely checked above it. Two coaches on
 * one team, or one coach on two tabs, can close and roll forward within the same second — and a
 * status flip decided from a row read a moment ago would close the season the rollover had already
 * closed, or reopen a season the rollover has just superseded. The update matches on the team AND
 * the status it expects, so a losing race changes nothing and says so.
 */
export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, assignment } = resolved;

  if (!mayManageSeasons(ctx.org, assignment.coachRole)) {
    return NextResponse.json(NOT_YOURS_TO_MANAGE, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body.action;
  if (action !== 'close' && action !== 'reopen') {
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  }

  try {
    if (action === 'close') {
      /**
       * ⚠ The LIVE season, resolved fresh — never `programYear` above, which falls back to the newest
       * finished one for a team between seasons. Closing a season that has already ended is a no-op
       * dressed as an action.
       */
      const live = await getActiveRepProgramYear(teamId);
      if (!live) {
        return NextResponse.json(
          { error: 'This team has no season running, so there is nothing to close.' },
          { status: 409 },
        );
      }
      const closed = await closeOpenSeason(teamId, live.id);
      if (!closed) {
        return NextResponse.json(
          { error: 'This season has already finished — refresh to see where the team is now.' },
          { status: 409 },
        );
      }
      return NextResponse.json({ season: closed, action: 'close' });
    }

    /**
     * REOPEN — the safe half only. Refused the moment the team holds a live season, because giving
     * the old one back would then mean deleting the new one (plan §3.4, logged and not built). The
     * shared function also re-seats the team's CURRENT staff on the reopened season.
     */
    const outcome = await reopenLatestClosedSeason(teamId, ctx.org.id);
    if (!outcome.ok) {
      if (outcome.reason === 'live_season_exists') {
        return NextResponse.json(
          {
            error: `${outcome.liveSeasonName} has already started, so the season before it cannot be reopened here. `
              + 'Ask support if you need last season back.',
            code: 'live_season_exists',
          },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: outcome.reason === 'nothing_to_reopen'
          ? 'There is no closed season to reopen.'
          : 'This season is no longer closed — refresh to see where the team is now.' },
        { status: 409 },
      );
    }
    return NextResponse.json({ season: outcome.season, action: 'reopen' });
  } catch (e) {
    console.error(`[seasons PATCH ${action}] failed:`, e);
    return NextResponse.json(
      { error: action === 'close' ? 'Could not close the season. Please try again.' : 'Could not reopen the season. Please try again.' },
      { status: 500 },
    );
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/seasons' });

// POST /api/coaches/[orgSlug]/teams/[teamId]/seasons — coach starts the team's next season
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, programYear, assignment } = resolved;

  // Scope: standalone Team workspace (not org-owned/adopted) + head coach only — the SAME
  // predicate closing and reopening ask, so the three doors can never disagree about who holds
  // this power.
  if (!mayManageSeasons(ctx.org, assignment.coachRole)) {
    return NextResponse.json(NOT_YOURS_TO_MANAGE, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const yearNum = Number(body.year);
  if (!Number.isInteger(yearNum) || yearNum < 2000 || yearNum > 2100) {
    return NextResponse.json({ error: 'A valid four-digit season year is required.' }, { status: 400 });
  }
  if (yearNum <= programYear.year) {
    return NextResponse.json({ error: 'The new season year must be later than the current season.' }, { status: 400 });
  }
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : `${yearNum} Season`;
  if (name.length > 100) {
    return NextResponse.json({ error: 'Season name must be 100 characters or fewer.' }, { status: 400 });
  }
  /* NEXT YEAR'S TEAM NAME (owner 2026-12-11). Absent or unchanged = the team keeps its name. Checked here, before anything
     starts, with Team settings' own rule (the workspace owner); saved after the season has started, when last season is
     closed and so keeps the name it was played under. */
  // The workspace row (read below for the roll) is asked now, so the owner check beside it costs no extra wait. A query
  // only goes out when something awaits it, so Promise.resolve sends it now rather than at the await below.
  const workspaceRead = Promise.resolve(supabaseAdmin
    .from('team_workspaces')
    .select('id')
    .eq('rep_team_id', teamId)
    .eq('workspace_org_id', ctx.org.id)
    .maybeSingle());
  let newTeamName: string | undefined;
  if (body.teamName !== undefined) {
    const cleaned = cleanName(body.teamName);
    if ('error' in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
    if (cleaned.name !== resolved.team.name) {
      const member = await getAcceptedMember(ctx.org.id, ctx.user.id);
      if (!mayChangeWorkspaceIdentity(ctx.org, member?.role)) {
        return NextResponse.json({ error: 'Only the owner can rename the team.' }, { status: 403 });
      }
      newTeamName = cleaned.name;
    }
  }
  const carryBudget = body.carryBudget !== false; // default on
  const carryFees = body.carryFees !== false; // default on
  // ⚖ What is the team doing next season? (Stage 14a) — asked, never assumed: no path, no roll.
  const choice = parseRollChoice(body);
  if (!choice.ok) return NextResponse.json({ error: choice.error, code: 'roll_choice' }, { status: 400 });

  /* ── What happens to the money the closing season is holding (mig 262) ──────────────────────
     ⚠⚠ THE MODE IS THE CLIENT'S; THE FIGURE FOR "carry all" IS NOT. The dialog shows a coach the
     register's closing number, and the server works it out again from the same walk at the moment
     the season is created — a stale tab or a payment recorded in another window would otherwise
     open the new season on a balance the team never had, permanently.
     ⚠ DEFAULTS TO 'all', which is the dialog's own default and the honest one: the team really is
     holding that money on day one of the new season. A client that says nothing gets the same
     answer the coach would have seen pre-selected. */
  const rawMode = body.carryCash?.mode;
  if (rawMode !== undefined && rawMode !== 'all' && rawMode !== 'amount' && rawMode !== 'none') {
    return NextResponse.json({ error: 'Unknown carry-forward choice.' }, { status: 400 });
  }
  let carryCash: SeasonCarryChoice = { mode: 'all' };
  if (rawMode === 'none') carryCash = { mode: 'none' };
  else if (rawMode === 'amount') {
    const amount = Number(body.carryCash?.amount);
    if (!Number.isFinite(amount) || Math.abs(amount) > 100_000_000) {
      return NextResponse.json(
        { error: 'Enter how much to carry into the new season, or choose one of the other options.' },
        { status: 400 },
      );
    }
    carryCash = { mode: 'amount', amount: Math.round(amount * 100) / 100 };
  }

  // Resolve the workspace row so we can re-point its active-season pointer (hygiene).
  const { data: workspace } = await workspaceRead;

  try {
    const summary = await startNextRepSeason({
      managedBy: 'coach',
      teamName: resolved.team.name,
      orgId: ctx.org.id,
      teamId,
      workspaceId: (workspace?.id as string | undefined) ?? null,
      currentSeason: programYear,
      initiatorUserId: ctx.user.id,
      newName: name,
      newYear: yearNum,
      carryBudget,
      carryFees,
      carryCash,
      path: choice.path,
      carryPlayerIds: choice.carryPlayerIds,
      // The division box is path (a)'s; a standalone head coach is the person Team settings lets edit it.
      division: choice.division, // the roll writes it on path (a) only
      currentDivision: resolved.team.division ?? null,
      newTeamName,
    });
    return NextResponse.json({ summary }, { status: 201 });
  } catch (e) {
    if (e instanceof SeasonRolloverError) {
      return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    }
    console.error('[seasons POST] unexpected error:', e);
    return NextResponse.json({ error: 'Could not start the new season. Please try again.' }, { status: 500 });
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/seasons' });

import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getDrillsForTeam,
  getPastSeasonPracticePlans,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { denyUnless, canWritePracticePlans, canReadPastPracticePlans } from '@/lib/coach-capabilities';
import { collectImportableDrills } from '@/lib/rep-drill-usage';

/**
 * "Add drills from a past season" — the owner's 2026-08-01 archive ruling, made concrete.
 *
 * ⚠ **THIS IS THE ONE PLACE IN THE WHOLE FEATURE THAT READS A PAST SEASON, and it is deliberate.**
 * The ruling: the drill library is not browsable in a finished season (it is a reusable INSTRUMENT,
 * so its door is hidden there), but a coach may pull what they already wrote forward into the live
 * library — the same idiom as importing from the club's shared set.
 *
 * Why this is defensible where a season-aware library would not be:
 *   · It READS the team's own historical records and WRITES nothing into the finished season. There
 *     is no edit path here at all — saving happens through the ordinary live-season POST.
 *   · It feeds a live-season instrument. The archive test asks "record or instrument?"; the records
 *     stay records, and only their words are copied forward.
 *   · It needs BOTH the library write (`canWritePracticePlans`, R7) and the look-back read
 *     (`canReadPastPracticePlans`) — a helper holds neither; a default assistant holds both.
 *
 * It therefore deliberately does NOT use `resolveCoachTeamRead`: that resolver answers with ONE
 * season — the team's working one — and this route deliberately reads across all of them, into the
 * LIVE library.
 *
 * ⚠ **THE CLAIM THAT THE GUARD LISTS THIS ROUTE WAS FALSE UNTIL 2026-08-16 (P3 C1)** — the same
 * stale sentence its plan-template sibling carried, for the same reason: the guard's cross-season
 * list is keyed on `resolveCoachTeamCapabilities`, which this route never calls. It is true now,
 * through a second detector (`CROSS_SEASON_PLAN_READERS`) keyed on the named reads that reach
 * outside the working season — `getPastSeasonPracticePlans` among them.
 *
 * ⚠ Known tail, deliberately NOT fixed here: this route still gates through
 * `getCoachingAssignmentsForUser` (the legacy assignment lookup) rather than team membership — the
 * second instance of COACH_MEMBERSHIP_HISTORY_IN_PLACE_PLAN.md §8.3's `tryout-report` tail. The
 * projection invariant makes the two agree today.
 *
 * ⚠ A team is PERMANENT — only its program year turns over — so a team's drill library already
 * survives a season rollover untouched. What genuinely needed rescuing was the PLANS, which live on
 * season-keyed events. That is exactly and only what this reads.
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;

  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.org.slug !== orgSlug) return forbidden();

  const assignments = await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId);

  // Both halves: the only thing this list can do is feed a library write, and what it reads is a
  // finished season's plans.
  const denied = denyUnless(
    canWritePracticePlans(assignment.capabilities) && canReadPastPracticePlans(assignment.capabilities),
    'Managing drills needs Schedule: View + edit. Ask your head coach.',
  );
  if (denied) return denied;

  const [pastPlans, drills] = await Promise.all([
    /**
     * ⚠ The LIVE season is excluded, and the rule now lives in the READ rather than here
     * (`/simplify` 2026-08-16). A station in this season's plan is already reachable through
     * "Save to my drills…" on the plan itself, and offering the same activity in two places would
     * let a coach save it twice under slightly different words. This route, its plan-template
     * sibling and P3's practice picker had three copies of that filter; they now share one, which
     * also stopped the live season's plans from eating the row cap ahead of genuinely old ones.
     */
    getPastSeasonPracticePlans(teamId).catch(() => []),
    getDrillsForTeam(ctx.org.id, teamId).catch(() => []),
  ]);

  const importable = collectImportableDrills(
    pastPlans.map(p => ({ plan: p.plan, startsAt: p.startsAt })),
    drills.map(d => d.name),
  );

  // `?any=1` — only whether there is anything left to bring, for the tab's create (Practice plans Stage 1, ruling 11).
  if (new URL(req.url).searchParams.get('any') === '1') {
    return NextResponse.json({ any: importable.some(row => !row.alreadyInLibrary) });
  }
  return NextResponse.json({ drills: importable });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/development/drills/past-seasons' });

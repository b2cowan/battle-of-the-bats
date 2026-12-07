import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepRosterPlayer,
  createRepPlayerDevelopmentGoal,
} from '@/lib/db';
import type { RepDevelopmentGoalStatus } from '@/lib/types';
import { withObservability } from '@/lib/observability';
import { denyUnless, canWriteDevelopmentGoals, DEVELOPMENT_GRANT_MESSAGE } from '@/lib/coach-capabilities';
import { readFocusArea, verifyFocusTag, verifyShownByType } from '@/lib/development-goal-input';
import { readGoalExtrasInput } from '@/lib/development-input';
import { pastSeasonRefusal } from '@/lib/development-season-guard';

const VALID_STATUSES: RepDevelopmentGoalStatus[] = ['working', 'achieved', 'parked'];

async function resolveContext(orgSlug: string, teamId: string, playerId: string) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  const [assignments, player] = await Promise.all([
    getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id),
    getRepRosterPlayer(playerId),
  ]);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return { error: await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId) };
  if (!player || player.teamId !== teamId || player.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Player not found' }, { status: 404 }) };
  }

  // Year-scope guard (Batch 3 rider): a goal attaches to a roster ROW, which is season-scoped —
  // only the ACTIVE season's rows may take new goals. ONE shared rule since F04 (2026-09-11), so
  // edit and delete refuse the same row the same way. The carry flow reads prior-season rows via
  // its own route.
  const past = pastSeasonRefusal(player, assignment);
  if (past) return { error: NextResponse.json({ error: past.error }, { status: past.status }) };

  return { ctx, player, assignment };
}

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; playerId: string }> },) => {
  const { orgSlug, teamId, playerId } = await params;
  const resolved = await resolveContext(orgSlug, teamId, playerId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, assignment } = resolved;
  const denied = denyUnless(canWriteDevelopmentGoals(assignment.capabilities), DEVELOPMENT_GRANT_MESSAGE);
  if (denied) return denied;

  let body: { focusArea?: unknown; note?: unknown; status?: unknown; tagId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // ⚠ The focus area and its optional grouping tag are validated by the SHARED helpers — the
  // tryout seeding route (Phase 2) writes goals too, and the 80-character rule and the
  // tag-ownership check must not exist as two copies (/simplify 2026-08-02). They are called
  // SEPARATELY, in the original order — focus → note → status → tag — because collapsing them
  // changed which error a doubly-invalid payload gets back (/review, 2026-08-02).
  const area = readFocusArea(body);
  if ('error' in area) return area.error;
  const { focusArea } = area;

  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length > 280) {
    return NextResponse.json({ error: 'Note is too long (max 280 characters).' }, { status: 400 });
  }
  const status = (typeof body.status === 'string' ? body.status : 'working') as RepDevelopmentGoalStatus;
  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const tag = await verifyFocusTag(body, { orgId: ctx.org.id, teamId });
  if ('error' in tag) return tag.error;
  const { tagId } = tag;
  // "More" — what success looks like and the review date (Phase 2, F08/F17). Both optional.
  const extras = readGoalExtrasInput(body);
  if ('error' in extras) return NextResponse.json({ error: extras.error }, { status: 400 });
  // "Shown by" (Coach Awards and Goals Stage 1): this team's own test or skill, not a retired one.
  const shownBy = await verifyShownByType(extras.fields.shownByTypeId ?? null, { teamId });
  if ('error' in shownBy) return shownBy.error;

  const goal = await createRepPlayerDevelopmentGoal({
    orgId: ctx.org.id,
    teamId,
    playerId,
    focusArea,
    note: note || null,
    status,
    tagId,
    success: extras.fields.success ?? null,
    reviewOn: extras.fields.reviewOn ?? null,
    shownByTypeId: extras.fields.shownByTypeId ?? null,
    // Set with the player — the profile form is the one door that means it (mig 295).
    origin: 'coach',
    createdBy: ctx.user.id,
  });
  return NextResponse.json({ goal }, { status: 201 });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/roster/[playerId]/development/goals' });

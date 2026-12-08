import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getRepTeam,
  getCoachingAssignmentsForUser,
  getRepTryoutSessionById,
  updateRepTryoutSession,
  deleteRepTryoutSession,
} from '@/lib/db';
import { denyUnless } from '@/lib/coach-capabilities';
import { withObservability } from '@/lib/observability';
import { wallClockStringToUtc } from '@/lib/timezone';
import { resolveRepEventWhere } from '@/lib/rep-event-where';
import { clashesForSavedTryoutSessions } from '@/lib/venue-clash-lookup';
import { coachClubTimeRefusal } from '@/lib/club-time-server';
import type { Organization, RepTryoutSession } from '@/lib/types';

type Owned = { ok: false; res: Response } | { ok: true; org: Organization; teamName: string; teamSport: string | null; userId: string; session: RepTryoutSession; assignment: Awaited<ReturnType<typeof getCoachingAssignmentsForUser>>[number] };

/** Authorize the assigned coach and confirm the session belongs to this org + the path team. */
async function resolveOwned(orgSlug: string, teamId: string, sessionId: string): Promise<Owned> {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { ok: false, res: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { ok: false, res: forbidden() };

  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return { ok: false, res: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  const assignments = await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return { ok: false, res: await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId) };

  const session = await getRepTryoutSessionById(sessionId);
  if (!session || session.orgId !== ctx.org.id || session.teamId !== teamId) {
    return { ok: false, res: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  return { ok: true, org: ctx.org, teamName: team.name, teamSport: team.sport ?? null, userId: ctx.user.id, session, assignment };
}

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; sessionId: string }> },) => {
  const { orgSlug, teamId, sessionId } = await params;
  const owned = await resolveOwned(orgSlug, teamId, sessionId);
  if (!owned.ok) return owned.res;
  const denied = denyUnless(owned.assignment.capabilities.tryouts, 'Only the head coach manages tryouts.');
  if (denied) return denied;

  const body = await req.json();
  const patch: Record<string, unknown> = {};
  if (body.startsAt !== undefined) {
    if (isNaN(new Date(body.startsAt).getTime())) {
      return NextResponse.json({ errors: { startsAt: 'A valid date and time is required' } }, { status: 400 });
    }
    // ⚠ Converted to a real instant in the CLUB's zone — see the create route for why this
    // stopped being a naive passthrough (owner ruling 2026-08-24). Both ends go through it, or a
    // partial patch would leave one half on the old convention and the other on the new.
    patch.startsAt = wallClockStringToUtc(body.startsAt) ?? body.startsAt;
  }
  if (body.endsAt !== undefined) {
    // Parseability first (/review): NaN <= x is false, so an unparseable endsAt would sail past
    // the order check below and 500 at the update instead of 400-ing here.
    if (body.endsAt && isNaN(new Date(body.endsAt).getTime())) {
      return NextResponse.json({ errors: { startsAt: 'A valid end time is required' } }, { status: 400 });
    }
    patch.endsAt = body.endsAt ? (wallClockStringToUtc(body.endsAt) ?? body.endsAt) : null;
  }
  // A session can't end before it starts — validate the EFFECTIVE pair, since a partial patch
  // may move either end of it against the stored other half.
  {
    const effStart = (patch.startsAt as string | undefined) ?? owned.session.startsAt;
    const effEnd = body.endsAt !== undefined ? (patch.endsAt as string | null) : owned.session.endsAt;
    if (effEnd && new Date(effEnd).getTime() <= new Date(effStart).getTime()) {
      return NextResponse.json({ errors: { startsAt: 'The end time must be after the start time' } }, { status: 400 });
    }
  }
  // Where — through the schedule's one rail (Club Tier Stage 6a): only what the body spoke about.
  const where = await resolveRepEventWhere({ org: owned.org, teamId, body, partial: true, withPlace: false, storedVenueId: owned.session.orgVenueId });
  if (!where.ok) return NextResponse.json({ error: where.error }, { status: 400 });
  Object.assign(patch, where.fields);
  if (body.label !== undefined) patch.label = body.label?.trim() || null;
  if (body.status === 'scheduled' || body.status === 'cancelled') patch.status = body.status;

  // ⚖ The club's time (Scheduling simplicity pass, Session A; rep ask 8): a move of the day's time or place is asked before
  // it is written; with the club's switch off, club time the club didn't give this team is refused. A day that moves
  // nothing, or a cancelled one, is never asked.
  const s0 = owned.session;
  const at = (v: unknown) => (typeof v === 'string' && v ? Date.parse(v) : null);
  const moves = (patch.startsAt !== undefined && at(patch.startsAt) !== at(s0.startsAt))
    || (patch.endsAt !== undefined && at(patch.endsAt) !== at(s0.endsAt))
    || (patch.orgVenueId !== undefined && (patch.orgVenueId ?? null) !== (s0.orgVenueId ?? null))
    || (patch.orgVenueFacilityId !== undefined && (patch.orgVenueFacilityId ?? null) !== (s0.orgVenueFacilityId ?? null));
  // A day coming back on from cancelled is asked as a new one is (/review 2026-12-07).
  const revives = s0.status === 'cancelled' && patch.status === 'scheduled';
  if ((moves || revives) && (patch.status ?? s0.status) !== 'cancelled') {
    const refused = await coachClubTimeRefusal({
      org: owned.org, userId: owned.userId, team: { id: teamId, name: owned.teamName, sport: owned.teamSport }, eventType: 'tryout',
      venueId: (patch.orgVenueId !== undefined ? patch.orgVenueId : s0.orgVenueId) as string | null,
      facilityId: (patch.orgVenueFacilityId !== undefined ? patch.orgVenueFacilityId : s0.orgVenueFacilityId) as string | null,
      occurrences: [{
        startsAt: (patch.startsAt as string | undefined) ?? s0.startsAt,
        endsAt: (patch.endsAt !== undefined ? patch.endsAt : s0.endsAt) as string | null,
      }],
      mode: 'save',
    });
    if (refused) return NextResponse.json({ error: refused, code: 'club_time' }, { status: 409 });
  }

  const session = await updateRepTryoutSession(sessionId, patch);
  // Edit, move or un-cancel: checked after the save, the same line the form showed. Warns only.
  const checks = await clashesForSavedTryoutSessions(owned.org.id, owned.teamName, [session]);
  return NextResponse.json({ session, clashes: checks.clashes[session.id] ?? [], permits: checks.permits });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/tryout-sessions/[sessionId]' });

export const DELETE = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; sessionId: string }> },) => {
  const { orgSlug, teamId, sessionId } = await params;
  const owned = await resolveOwned(orgSlug, teamId, sessionId);
  if (!owned.ok) return owned.res;
  const denied = denyUnless(owned.assignment.capabilities.tryouts, 'Only the head coach manages tryouts.');
  if (denied) return denied;

  await deleteRepTryoutSession(sessionId);
  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/tryout-sessions/[sessionId]' });

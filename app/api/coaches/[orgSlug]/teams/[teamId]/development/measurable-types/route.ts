import { NextResponse } from 'next/server';
import { getRepTeamMeasurableTypes, createRepTeamMeasurableType, getActiveRepProgramYear, getRepRosterPlayers, repTeamMeasurableTypeRecordFlags } from '@/lib/db';
import { audienceForSport, audienceOptions, playerAudienceCodes, typesForSport } from '@/lib/test-audience';
import { withObservability } from '@/lib/observability';
import { resolveCoachTeamAssignment } from '@/lib/coach-route-context';
import { denyUnless, canWriteDevelopment, DEVELOPMENT_GRANT_MESSAGE } from '@/lib/coach-capabilities';
import { readMeasurableTypeInput } from '@/lib/development-input';

// The definition routes share ONE auth chain — the repo's shared home for it — rather than three
// hand-rolled copies (the /simplify pass, 2026-09-12).
const resolveContext = resolveCoachTeamAssignment;

/** The whole library — every definition, retired ones with `?all=1`. The Metrics tab reads this. */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  // The library is read by the metric editor only — a room inside Skills & goals, which opens with
  // the Development grant and nothing else (re-evaluation stage 0, D5, 2026-09-14). The player's
  // tab and the session page only WRITE here (below), and those were always grant-gated.
  const denied = denyUnless(canWriteDevelopment(resolved.assignment.capabilities), DEVELOPMENT_GRANT_MESSAGE);
  if (denied) return denied;

  const search = new URL(req.url).searchParams;
  // `?audience=1` — what the definition sheet's "Who is it for?" needs: the sport's positions, and each
  // active player's name with the positions they count for.
  const readAudience = async () => {
    const sport = resolved.team.sport;
    const year = await getActiveRepProgramYear(teamId);
    const players = year ? (await getRepRosterPlayers(year.id)).filter(p => p.status === 'active') : [];
    return {
      positions: audienceOptions(sport),
      players: players.map(p => ({
        name: [p.playerFirstName, p.playerLastName].filter(Boolean).join(' '),
        positions: playerAudienceCodes(p, sport),
      })),
    };
  };
  if (search.get('audience') === '1') return NextResponse.json(await readAudience());
  // `?facts=1` — everything the definition sheet would otherwise ask for after it opens: the audience above, and per
  // definition whether a result / any record exists. The Metrics tab reads it in the background so the sheet opens complete.
  if (search.get('facts') === '1') {
    const [audience, flags] = await Promise.all([readAudience(), repTeamMeasurableTypeRecordFlags(teamId)]);
    return NextResponse.json({ audience, flags });
  }

  const includeRetired = search.get('all') === '1';
  const types = await getRepTeamMeasurableTypes(teamId, { includeRetired });
  return NextResponse.json({ types: typesForSport(types, resolved.team.sport) });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/development/measurable-types' });

/**
 * Define a metric (Phase 1, mockup screen 2): a measured test — name · unit · aim (with a range's
 * edges) · method · attempts per session · headline — or an observed skill with its descriptors.
 * A bare `{ name, unit }` still creates — the reader supplies the defaults (record only, one
 * attempt, no method) and nothing is guessed — but no screen sends one any more: since stage 1
 * (2026-09-14) the session grid's "+ New test…" and the profile's quick add open the whole
 * definition sheet. The method is optional (owner, 2026-09-14) and the row does not remark on it.
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, assignment } = resolved;
  const denied = denyUnless(canWriteDevelopment(assignment.capabilities), DEVELOPMENT_GRANT_MESSAGE);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const read = readMeasurableTypeInput(body, 'create');
  if ('error' in read) return NextResponse.json({ error: read.error }, { status: 400 });

  read.fields.forPositions = audienceForSport(read.fields.forPositions, team.sport);

  try {
    const type = await createRepTeamMeasurableType({
      ...read.fields, orgId: ctx.org.id, teamId, createdBy: ctx.user.id,
    });
    return NextResponse.json({ type }, { status: 201 });
  } catch (error: unknown) {
    // Partial unique index (active names, case-insensitive) → 409, matching the award-types UX.
    if (typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'A metric with that name already exists.' }, { status: 409 });
    }
    throw error;
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/development/measurable-types' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { answerTrophyQuestion } from '@/lib/club-trophy-reports';
import { TROPHY_REPORT_WORDS as W } from '@/lib/trophy-report-words';

/**
 * "How did you finish?" — the coach's answer about an outside tournament (Club Website Stage 8, Session 8B; T8; mig 612).
 *
 * POST { answer, finishText? }   champions / second / third / other (with the coach's words) / none ("Nothing to report").
 *
 * The team's current staff (an active seat on the team), on the LIVE season, on a club team only (a standalone team is never asked:
 * the lib refuses a team-workspace org). The answer goes to the club to add; nothing shows publicly until it does (/legal Redraw §1).
 * Changeable until the club closes it. Nothing is sent to anyone (amended MUST 18).
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, programYear } = resolved;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Bad request' }, { status: 400 });

  const result = await answerTrophyQuestion({ org: ctx.org, teamId, programYearId: programYear.id, eventId, userId: ctx.user.id, input: body });
  if (result.ok) return NextResponse.json(result);
  if (result.code === 'not_asked') return NextResponse.json({ error: 'Not found', code: result.code }, { status: 404 });
  if (result.code === 'closed') return NextResponse.json({ error: W.closedNow, code: result.code }, { status: 409 });
  const error = result.code === 'too_long' ? W.tooLong : result.field === 'finishText' ? W.sayIt : W.pickOne;
  return NextResponse.json({ error, code: result.code, field: result.field }, { status: 422 });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/finish' });

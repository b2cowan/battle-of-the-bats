import { NextResponse } from 'next/server';
import { getScore as getOfficialScore } from '@/app/api/official/[orgSlug]/score/get-score';
import { getAuthContextWithScope, unauthorized, requireWritableTournament } from '@/lib/api-auth';
import { canScore } from '@/lib/volunteer-jobs';
import { volunteerShut } from '@/lib/invite-only-event';
import { INVITE_REFUSALS } from '@/lib/invite-only-words';
import {
  loadTournamentScoreGame,
  submitTournamentScore,
  TournamentScoringError,
} from '@/lib/tournament-scoring-service';
import { readScoreNoticeGame, sendScoreNotice } from '@/lib/score-notice-server';
import { withObservability } from '@/lib/observability';
import { SCORE_SAVE_WORDS } from '@/lib/volunteer-words';
import type { SeenGame } from '@/lib/db';
import { isUuid } from '@/lib/uuid';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string }> };

/** What the sheet opened on (One app C7-A). Null for a page left open over the release, which sends none: its save is taken as
 *  it always was. ⚠ That allowance goes in C7-C. Something sent but unreadable is refused, never read as "none". */
function readSeen(value: unknown): SeenGame | null | 'unreadable' {
  if (value === undefined) return null;
  if (!value || typeof value !== 'object') return 'unreadable';
  const v = value as Record<string, unknown>;
  const score = (n: unknown) => n === null || (typeof n === 'number' && Number.isInteger(n) && n >= 0);
  const team = (id: unknown) => id === null || isUuid(id);
  // Only a game that can still be scored: a sheet never opens on a finished one.
  if (v.status !== 'scheduled' && v.status !== 'submitted') return 'unreadable';
  if (!score(v.homeScore) || !score(v.awayScore) || !team(v.homeTeamId) || !team(v.awayTeamId)) return 'unreadable';
  return {
    status: v.status, homeScore: v.homeScore as number | null, awayScore: v.awayScore as number | null,
    homeTeamId: v.homeTeamId as string | null, awayTeamId: v.awayTeamId as string | null,
  };
}

export const GET = withObservability(getOfficialScore, { route: '/api/scorekeeper/[orgSlug]/score' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug } = await params;
  const ctx = await getAuthContextWithScope({ orgSlug });
  if (!ctx) return unauthorized();

  if (ctx.org.slug !== orgSlug) {
    return NextResponse.json({ error: 'This scorekeeper link belongs to another organization.' }, { status: 403 });
  }
  if (!canScore(ctx.role, ctx.capabilities)) {
    return NextResponse.json({ error: 'You do not have scorekeeper access for this organization.' }, { status: 403 });
  }
  // No volunteer job on a plan without volunteers (the free tournament tier, R7, B2): the host and staff keep Field scores.
  if (volunteerShut(ctx.org.planId, ctx.role)) {
    return NextResponse.json({ error: INVITE_REFUSALS.hidden }, { status: 403 });
  }

  const body = await req.json().catch(() => ({})) as {
    id?: unknown;
    homeScore?: unknown;
    awayScore?: unknown;
    seen?: unknown;
  };

  if (typeof body.id !== 'string') {
    return NextResponse.json({ error: 'Game id required.' }, { status: 400 });
  }
  const seen = readSeen(body.seen);
  if (seen === 'unreadable') {
    return NextResponse.json({ error: 'That score could not be read. Close it and open the game again.' }, { status: 400 });
  }

  try {
    const gameRow = await loadTournamentScoreGame(body.id);
    // In this person's events, in this club, and not finished: Results refuses a score there, so Field scores does (C7-A).
    const refused = await requireWritableTournament(ctx, gameRow.tournamentId, {
      error: `${SCORE_SAVE_WORDS.finished.title} ${SCORE_SAVE_WORDS.finished.text}`, code: 'finished',
    });
    if (refused) return refused;

    const before = await readScoreNoticeGame(body.id);
    const result = await submitTournamentScore({
      gameId: body.id,
      game: gameRow,
      homeScore: body.homeScore,
      awayScore: body.awayScore,
      actor: {
        userId: ctx.user.id,
        email: ctx.user.email ?? null,
        role: ctx.role,
        orgRequireScoreFinalization: ctx.org.requireScoreFinalization,
      },
      source: 'scorekeeper',
      allowFinalizedEdit: false,
      field: { seen },
    });
    // The club already had this score: it is saved, and nobody is told twice.
    if (result.repeated) return NextResponse.json({ success: true, status: result.status });

    // Tell the people who can open Results (one wording, lib/score-notice.ts). AWAITED, Amplify has no waitUntil: never fails the save.
    await sendScoreNotice({
      org: ctx.org, actor: ctx.user, gameId: body.id, tournamentId: gameRow.tournamentId, before,
      result: { kind: 'score', homeScore: body.homeScore as number, awayScore: body.awayScore as number },
      held: result.status === 'submitted',
    }).catch(console.error);

    return NextResponse.json({ success: true, status: result.status });
  } catch (err) {
    if (err instanceof TournamentScoringError) {
      return NextResponse.json({ error: err.message, ...err.moved }, { status: err.status });
    }
    throw err;
  }
}, { route: '/api/scorekeeper/[orgSlug]/score' });

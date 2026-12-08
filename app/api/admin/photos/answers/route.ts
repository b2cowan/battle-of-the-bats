import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubPhotoTeams } from '@/lib/club-photos-club';
import {
  noAnswerCounts, photoPickIn, photoSeasonKey, playerPhotoAnswerHistory, recordClubPhotoAnswer, teamPhotoAnswers,
} from '@/lib/club-photo-answers';
import { photoWordsShown } from '@/lib/club-photo-words';

/**
 * The club's Answers (Session 3E; the 3E drawing's tabs 2–3, A1–A7). Rep teams only (R2), the roster only — a tryout applicant
 * is never listed, so a coach who also holds News and Photos never sees a tryout answer while the team is being picked (T1).
 *
 * GET  ?teamId           — one team's working season: each roster place's answer and how it came, every team's no-answer
 *                          count (the pill's menu), and the roster question "Copy the question" copies (A7).
 *      ?teamId&player=id — that player's answer and history. The guardian's name and email a written answer keeps go to owners
 *                          and admins only; the News and Photos holder never receives them (/legal: no family contact details).
 * POST                   — record a family's written answer or change (owners and admins only, /legal S2). A No takes the
 *                          player's photos off the site at once (mig 566). Nothing is emailed to anyone.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx, records } = door;
  const url = new URL(req.url);
  // A level lead reads every team (photos are the club's), never other levels' names (the server is the guard).
  const teams = await clubPhotoTeams(ctx.org, { levels: ctx.repGroupIds == null });
  const team = teams.find(t => t.id === url.searchParams.get('teamId')) ?? teams[0] ?? null;
  if (!team) return NextResponse.json({ teams: [], team: null, records });
  const player = url.searchParams.get('player');
  if (player) {
    const history = await playerPhotoAnswerHistory(ctx.org.id, team.id, team.programYearId, player, records);
    return history ? NextResponse.json({ team, records, ...history }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  // The picked team's list, and every team's "N with no answer" for the pill (A2), counted in one pass.
  const [answers, counts] = await Promise.all([
    teamPhotoAnswers(ctx.org.id, team.id, team.programYearId),
    noAnswerCounts(ctx.org.id, teams.map(t => ({ teamId: t.id, programYearId: t.programYearId }))),
  ]);
  const noAnswer = Object.fromEntries(teams.map(t => [t.id, counts.get(photoSeasonKey(t.id, t.programYearId)) ?? 0]));
  const question = photoWordsShown(ctx.org.name, { kind: 'roster', team: team.name, year: team.year });
  return NextResponse.json({ teams, team, answers, noAnswer, question, records, club: ctx.org.name });
}, { route: '/api/admin/photos/answers' });

export const POST = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req, { record: true });
  if (door.error) return door.error;
  const { ctx } = door;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const answer = photoPickIn(body?.answer);
  if (!body || !answer || body.tick !== true || typeof body.teamId !== 'string' || typeof body.player !== 'string') {
    return NextResponse.json({ error: 'Bad request', code: 'bad_request' }, { status: 400 });
  }
  const team = (await clubPhotoTeams(ctx.org, { order: false })).find(t => t.id === body.teamId);
  if (!team) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const result = await recordClubPhotoAnswer({
    orgId: ctx.org.id, club: ctx.org.name, teamId: team.id, programYearId: team.programYearId, team: team.name, year: team.year,
    rosterPlayerId: body.player, answer, userId: ctx.user.id,
    guardianName: typeof body.name === 'string' ? body.name : '',
    guardianEmail: typeof body.email === 'string' ? body.email : null,
    writtenOn: typeof body.on === 'string' ? body.on : '',
  });
  if (result.ok) return NextResponse.json({ ok: true, tookOff: result.tookOff });
  const status = result.reason === 'not_found' ? 404 : result.reason === 'failed' ? 500 : 400;
  return NextResponse.json({ error: result.reason, code: result.reason }, { status });
}, { route: '/api/admin/photos/answers' });

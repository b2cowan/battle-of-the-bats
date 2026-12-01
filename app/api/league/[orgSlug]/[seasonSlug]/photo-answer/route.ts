import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttlePublicForm } from '@/lib/public-form-throttle';
import { openFamilyForm } from '@/lib/club-form-family-route';
import { appendFamilyPhotoAnswers, photoPickIn } from '@/lib/club-photo-answers';
import { PHOTO_YOUR_SIGNUP as P } from '@/lib/club-photo-words';
import { tournamentToday } from '@/lib/timezone';

export const dynamic = 'force-dynamic';

/**
 * POST /api/league/[orgSlug]/[seasonSlug]/photo-answer { token, child, answer } — Your sign-up's photo answer (Club Website
 * Stage 3, Session 3C; drawing tab 4; P4, W5). A family answers or changes one child's photo answer (`child` = its
 * registration code; `answer` 'yes' | 'no').
 *
 * ⚠ Its OWN path, not the form-answers route: the sign-up's own answers lock when the teams are made, and this one must not
 *   (/db trap 4). It stays open for as long as Your sign-up works, for a child still on it.
 *   A No hides the child's photos at once, because every photo is checked on every request (Q2), never copied anywhere.
 *   A change is a new row (the table is append-only); a blank is never written. The club's side learns of a No on its
 *   Photos screen (3E) — nothing is emailed (W4).
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; seasonSlug: string }> },) => {
  const { orgSlug, seasonSlug } = await params;
  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;
  let body: { token?: unknown; child?: unknown; answer?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: P.failed }, { status: 400 }); }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: P.failed }, { status: 400 });
  const answer = photoPickIn(body.answer);
  if (!answer) return NextResponse.json({ error: P.pickOne }, { status: 400 });

  const door = await openFamilyForm(orgSlug, seasonSlug, body.token);
  if ('fail' in door) return door.fail;
  const child = door.childOf(body.child);
  if (!child) return NextResponse.json({ error: P.failed }, { status: 404 });
  // Open for as long as Your sign-up's link opens (P4, drawing c1; the link ends a while after the season does): the
  // season's photos stay up after it, and a family can change its answer at any time (Privacy 2026-12-01). The write asks
  // the same "is it asked here" as the form.
  const saved = await appendFamilyPhotoAnswers(door.org.id, door.org.name, [{
    subject: { leagueRegistrationId: child.id }, answer,
    door: { kind: 'season', child: child.player_first_name, season: door.season.name },
  }]);
  if (saved === 'closed') return NextResponse.json({ error: P.failed, code: 'closed' }, { status: 409 });
  if (saved === 'failed') return NextResponse.json({ error: P.failed }, { status: 500 });
  return NextResponse.json({ ok: true, answer, on: tournamentToday() });
}, { route: '/api/league/[orgSlug]/[seasonSlug]/photo-answer' });

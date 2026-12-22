import { NextResponse } from 'next/server';
import { resolvePublicClub } from '@/lib/public-club-page';
import { clubSiteIsOn, readNoticeBoxes } from '@/lib/club-frame-data';
import { withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

/**
 * THE NOTICE-BOXES CHECK (Club Website loose ends, Session B; owner 2026-12-21): `GET /api/public/club-notices/{club}`. What a
 * club page left open asks when its visitor COMES BACK to it after a minute or more away: the club's own notice and its
 * closed places, as the page would draw them now. A Reopen or an End now then reaches a page that was already open, instead
 * of waiting for the next reload. It is asked once per return, never on a timer (the cost rules in PAGE_LOAD_COST_PLAN.md).
 *
 *   · The same two reads as the page's frame (`readNoticeBoxes`), behind the same gate (the club's site open, its plan carrying
 *     the public site). The club is in the PATH and the address takes no query (one is refused, never held), exactly like the
 *     games check beside it, so an edge that keys on the path alone can never serve one club's boxes for another's.
 *   · No cookie is read or set, so the edge may hold one answer for every visitor: `s-maxage=5`, no stale-while-revalidate
 *     (serving stale would stretch how long a closure that was just reopened stays up).
 *   · ⚠ A FAILURE IS NEVER "NOTHING". The read is strict: a database blip answers 503 (never held), and the page keeps what
 *     it shows. An empty answer means the club really has no notice and no closure.
 */
const HELD_AT_THE_EDGE = 'public, max-age=0, s-maxage=5';
const NEVER_HELD = 'no-store';

export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ orgSlug: string }> }) => {
  const { orgSlug } = await params;
  if (new URL(req.url).search) {
    return NextResponse.json({ error: 'This address takes no query.' }, { status: 400, headers: { 'Cache-Control': NEVER_HELD } });
  }
  const org = await resolvePublicClub(orgSlug, 'home');
  if (!org || !clubSiteIsOn(org)) return NextResponse.json({ error: 'Not found.' }, { status: 404, headers: { 'Cache-Control': NEVER_HELD } });
  try {
    const boxes = await readNoticeBoxes(org.id, new Date().toISOString(), true);
    return NextResponse.json(boxes, { headers: { 'Cache-Control': HELD_AT_THE_EDGE } });
  } catch (error) {
    console.error('[club-notices] read failed', { orgSlug, error });
    return NextResponse.json({ error: 'The notices could not be read.' }, { status: 503, headers: { 'Cache-Control': NEVER_HELD } });
  }
}, { route: '/api/public/club-notices/[orgSlug]' });

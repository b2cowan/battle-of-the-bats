import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import {
  staffInstagramDoor, staffInstagramDoorProbe, switchInstagramOff, switchInstagramOn, tellClubInstagram, type StaffInstagramFacts,
} from '@/lib/club-news-instagram-server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';

/**
 * Our staff's door for an Instagram post a club shows on a news post (Club Website Stage 4 add-on; owner call 9, /legal MUST 14).
 * The photo take-down's shape (../photos/route.ts): tell the club, switch it off after 10 days, switch it back on.
 *
 * GET  -> { door, posts, requests } (or, with ?probe=1, just { door }): `door` is false for a club with no up news post showing an Instagram post and no open request.
 * POST { step: 'tell' | 'switch_off' | 'switch_on', ... }: each step needs its reason, written to the club's Story
 *      (`news_instagram_told`, `news_instagram_switched_off`, `news_instagram_switched_on`); the values carry the news post's id and
 *      the Instagram code, never a person. Nothing is sent to Meta; nothing comes off Instagram.
 *   tell        { postId, parentWroteOn, reason, urgent? } — a notice on the club's News tab; the 10 days count from now.
 *               `urgent` also switches it off at once (Terms §11, "needed to protect children").
 *   switch_off  { requestId, reason } — only after the 10th day. Sticky: only staff switch it back on.
 *   switch_on   { requestId, reason } — the family withdrew, or the post changed on Instagram.
 */
export const GET = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // ?probe=1: only the yes/no the Access tab needs to draw the link; the full read is for when the window opens.
  if (req.nextUrl.searchParams.get('probe') === '1') return NextResponse.json({ door: await staffInstagramDoorProbe(id) });
  const state = await staffInstagramDoor(id);
  return NextResponse.json({ door: state.posts.some(p => p.showsBox) || state.requests.length > 0, ...state });
}, { route: '/api/platform-admin/orgs/[id]/instagram' });

type Body = { step?: unknown; postId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown; requestId?: unknown };

const factsOf = (f: StaffInstagramFacts, extra?: Record<string, unknown>) => ({ postId: f.postId, code: f.code, ...extra });

export const POST = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = await req.json().catch(() => ({})) as Body;
  const actor = { email: auth.user.email ?? '' };
  if (!actor.email) return NextResponse.json({ error: 'Your staff account has no email, so this can’t be recorded.' }, { status: 400 });
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

  if (body.step === 'tell') {
    const told = await tellClubInstagram(id, actor, body);
    if (!told.ok) return NextResponse.json({ error: told.error }, { status: told.status });
    await writePlatformAuditLog(actor.email, id, 'news_instagram_told', 'news_post', null, factsOf(told.facts), { reason });
    if (told.switchedOff) {
      await writePlatformAuditLog(actor.email, id, 'news_instagram_switched_off', 'news_post', null, factsOf(told.facts, { urgent: true }), { reason });
    }
    return NextResponse.json({ ok: true, switchedOff: told.switchedOff, deadline: told.deadline });
  }

  if (body.step === 'switch_off') {
    const off = await switchInstagramOff(id, actor, body);
    if (!off.ok) return NextResponse.json({ error: off.error }, { status: off.status });
    await writePlatformAuditLog(actor.email, id, 'news_instagram_switched_off', 'news_post', null, factsOf(off.facts), { reason });
    return NextResponse.json({ ok: true });
  }

  if (body.step === 'switch_on') {
    const on = await switchInstagramOn(id, actor, body);
    if (!on.ok) return NextResponse.json({ error: on.error }, { status: on.status });
    await writePlatformAuditLog(actor.email, id, 'news_instagram_switched_on', 'news_post', null, factsOf(on.facts), { reason });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown step.' }, { status: 400 });
}, { route: '/api/platform-admin/orgs/[id]/instagram' });

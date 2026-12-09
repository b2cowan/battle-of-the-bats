import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { putSiteItemBack, staffSiteDoor, staffSiteDoorProbe, takeSiteItemOff, tellClubSiteItem, type StaffSiteFacts } from '@/lib/club-site-staff';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';

/**
 * Our staff's door for a News post or a trophy on a club's site (Club Website Stage 8 follow-ups, Phase D, Session 2; T17, D1,
 * D2; mig 623). The photo and Instagram doors' shape (../photos/route.ts, ../instagram/route.ts).
 *
 * GET  -> { door, items, requests } (or, with ?probe=1, just { door }): `door` is false for a club with no News post, no trophy and no open request.
 * POST { step: 'tell' | 'take_off' | 'put_back', ... }: each step needs its reason, written to the club's Story
 *      (`site_item_told`, `site_item_taken_off`, `site_item_put_back`, `site_item_released`); the values carry the kind and the
 *      item's id, never a person and never the words.
 *   tell      { kind, itemId, parentWroteOn, reason, urgent? } — the club is told in the product; the 10 days count from now.
 *             `urgent` also takes it off at once (Terms §11, "needed to protect children"). Our staff email the club's owner by
 *             hand (D2): the product sends nothing.
 *   take_off  { requestId, reason } — only after the 10th day.
 *   put_back  { requestId, reason } — staff only (D1): back where it was, or released when we never took it off (Q2).
 */
export const GET = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // ?probe=1: only the yes/no the Access tab needs to draw the link; the full read is for when the window opens.
  if (req.nextUrl.searchParams.get('probe') === '1') return NextResponse.json({ door: await staffSiteDoorProbe(id) });
  const state = await staffSiteDoor(id);
  return NextResponse.json({ door: state.items.length > 0 || state.requests.length > 0, ...state });
}, { route: '/api/platform-admin/orgs/[id]/site-items' });

type Body = { step?: unknown; kind?: unknown; itemId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown; requestId?: unknown };

const valuesOf = (f: StaffSiteFacts, extra?: Record<string, unknown>) => ({ kind: f.kind, itemId: f.itemId, ...extra });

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
    const told = await tellClubSiteItem(id, actor, body);
    if (!told.ok) return NextResponse.json({ error: told.error }, { status: told.status });
    await writePlatformAuditLog(actor.email, id, 'site_item_told', told.facts.kind, null, valuesOf(told.facts), { reason });
    if (told.takenOff) {
      await writePlatformAuditLog(actor.email, id, 'site_item_taken_off', told.facts.kind, null, valuesOf(told.facts, { urgent: true }), { reason });
    }
    return NextResponse.json({ ok: true, takenOff: told.takenOff, deadline: told.deadline });
  }

  if (body.step === 'take_off') {
    const off = await takeSiteItemOff(id, actor, body);
    if (!off.ok) return NextResponse.json({ error: off.error }, { status: off.status });
    await writePlatformAuditLog(actor.email, id, 'site_item_taken_off', off.facts.kind, null, valuesOf(off.facts), { reason });
    return NextResponse.json({ ok: true });
  }

  if (body.step === 'put_back') {
    const back = await putSiteItemBack(id, actor, body);
    if (!back.ok) return NextResponse.json({ error: back.error }, { status: back.status });
    await writePlatformAuditLog(actor.email, id, back.outcome === 'released' ? 'site_item_released' : 'site_item_put_back',
      back.facts.kind, null, valuesOf(back.facts, back.outcome === 'not_a_win' ? { stillDown: 'not_a_win' } : undefined), { reason });
    return NextResponse.json({ ok: true, outcome: back.outcome });
  }

  return NextResponse.json({ error: 'Unknown step.' }, { status: 400 });
}, { route: '/api/platform-admin/orgs/[id]/site-items' });

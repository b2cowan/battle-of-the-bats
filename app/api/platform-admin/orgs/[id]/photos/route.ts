import { NextRequest, NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { putBack, staffPhotoDoor, takeOff, tellClub, type StaffPhotoFacts } from '@/lib/club-photos-staff';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';

/**
 * Our staff's photo take-down door (Club Website Stage 3, Session 3E; owner rulings Q6a–Q6f).
 *
 * GET  -> { door, showing, requests } (or, with ?probe=1, just { door }): what the club's door shows. `door` is false while photos are off, and for a club with
 *         no photo on its site and no request to act on (the Access tab then draws no link).
 * POST { step: 'tell' | 'take_off' | 'put_back', ... }: each step needs its reason, written to the club's Story
 *         (`photo_takedown_told`, `photo_takedown_taken_off`, `photo_takedown_put_back`). The Story's old and new values carry only
 *         the photo's id, its place and its team's name, never a person: the parent's name and email are not kept anywhere.
 *   tell      { photoId, parentWroteOn, reason, urgent? } — a notice on the club's Photos screen; the 10 days count from now.
 *             `urgent` also takes the photo off at once (Terms §11, "needed to protect children").
 *   take_off  { requestId, reason } — only after the 10th day.
 *   put_back  { requestId, reason } — staff undo a take-off.
 */
export const GET = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const state = await staffPhotoDoor(id);
  const door = !!state && (state.showing.length > 0 || state.requests.length > 0);
  // ?probe=1: only the yes/no the Access tab needs to draw the link. Which photos truly show now (held pages, photos also in posts)
  // is the full read's own logic, so the yes/no comes from it: this saves the download, not the reads.
  if (req.nextUrl.searchParams.get('probe') === '1') return NextResponse.json({ door });
  if (!state) return NextResponse.json({ door: false, showing: [], requests: [] });
  return NextResponse.json({ door, ...state });
}, { route: '/api/platform-admin/orgs/[id]/photos' });

type Body = { step?: unknown; photoId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown; requestId?: unknown };

const factsOf = (f: StaffPhotoFacts, extra?: Record<string, unknown>) => ({ photoId: f.photoId, place: f.place, team: f.team, ...extra });

export const POST = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const auth = await requirePlatformPower('club_support');
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = await req.json().catch(() => ({})) as Body;
  const actor = { userId: auth.user.id, email: auth.user.email ?? '' };
  if (!actor.email) return NextResponse.json({ error: 'Your staff account has no email, so this can’t be recorded.' }, { status: 400 });
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

  if (body.step === 'tell') {
    const told = await tellClub(id, actor, body);
    if (!told.ok) return NextResponse.json({ error: told.error }, { status: told.status });
    await writePlatformAuditLog(actor.email, id, 'photo_takedown_told', 'photo', null, factsOf(told.facts), { reason });
    if (told.takenOff) {
      await writePlatformAuditLog(actor.email, id, 'photo_takedown_taken_off', 'photo', null, factsOf(told.facts, { urgent: true }), { reason });
    }
    return NextResponse.json({ ok: true, takenOff: told.takenOff, deadline: told.deadline });
  }

  if (body.step === 'take_off') {
    const off = await takeOff(id, actor, body);
    if (!off.ok) return NextResponse.json({ error: off.error }, { status: off.status });
    await writePlatformAuditLog(actor.email, id, 'photo_takedown_taken_off', 'photo', null, factsOf(off.facts), { reason });
    return NextResponse.json({ ok: true });
  }

  if (body.step === 'put_back') {
    const back = await putBack(id, actor, body);
    if (!back.ok) return NextResponse.json({ error: back.error }, { status: back.status });
    await writePlatformAuditLog(actor.email, id, 'photo_takedown_put_back', 'photo', null, factsOf(back.facts), { reason });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown step.' }, { status: 400 });
}, { route: '/api/platform-admin/orgs/[id]/photos' });

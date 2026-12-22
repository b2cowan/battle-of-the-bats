import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { getOrganizationBySlug } from '@/lib/db';
import { withObservability, captureAndJson } from '@/lib/observability';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { logGuardianPhone, openChildHealth, readInstructorHome, setChildHere } from '@/lib/club-camp-instructor-server';
import { STAFF_WORDS as S } from '@/lib/club-camp-staff-words';

/**
 * A CAMP INSTRUCTOR'S PHONE (Board Ready Stage 7 Session 5; ruling 15; drawing tab 8). Signed in; no club membership asked: the
 * person's own accepted instructor lines are the whole gate (`club-camp-instructor-server.ts`), read again on every call, so the
 * club's Remove shuts this at once. Never cached (no-store), nothing kept on the phone.
 * GET — their sessions, and the open ones' accepted children.
 * POST { act: 'health', sessionId, childId } — the opening is recorded first; unrecorded, nothing opens.
 * POST { act: 'here', sessionId, rowId, day, here } — a Here tick.
 * POST { act: 'phone', sessionId, childId } — the guardian's phone was opened (logged best-effort; always answers ok).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string }> };
const NO_STORE = { 'Cache-Control': 'no-store, private' };
const healthLimiter = new FixedWindowRateLimiter(60 * 60 * 1000, 120);

async function whoAndWhere(params: Params['params']): Promise<{ failure: Response } | { user: { id: string }; org: { id: string; name: string } }> {
  const user = await getAuthenticatedUser();
  if (!user) return { failure: NextResponse.json({ error: S.accept.signInFirst }, { status: 401, headers: NO_STORE }) };
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  if (!org) return { failure: NextResponse.json({ error: S.phone.none }, { status: 404, headers: NO_STORE }) };
  return { user, org };
}

export const GET = withObservability(async (_req: Request, { params }: Params) => {
  try {
    const at = await whoAndWhere(params);
    if ('failure' in at) return at.failure;
    const home = await readInstructorHome(at.user.id, at.org.id);
    if (!home) return NextResponse.json({ error: S.phone.none }, { status: 404, headers: NO_STORE });
    return NextResponse.json({ home, orgName: at.org.name }, { headers: NO_STORE });
  } catch (err) {
    return captureAndJson(err, { error: S.phone.readFailed, code: 'failed' }, 500);
  }
}, { route: '/api/instructor/[orgSlug]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await whoAndWhere(params);
    if ('failure' in at) return at.failure;
    const b = await req.json().catch(() => null) as { act?: unknown; sessionId?: unknown; childId?: unknown; rowId?: unknown; day?: unknown; here?: unknown } | null;
    const str = (v: unknown) => (typeof v === 'string' ? v : '');
    if (b?.act === 'health') {
      if (!healthLimiter.take(at.user.id)) return NextResponse.json({ kind: 'unrecorded' }, { status: 429, headers: NO_STORE });
      const r = await openChildHealth(at.user, at.org.id, str(b.sessionId), str(b.childId));
      return NextResponse.json(r, { status: r.kind === 'refused' ? 404 : r.kind === 'unrecorded' ? 503 : 200, headers: NO_STORE });
    }
    if (b?.act === 'here') {
      const r = await setChildHere(at.user, at.org.id, { sessionId: str(b.sessionId), rowId: str(b.rowId), day: str(b.day), here: b.here === true });
      return NextResponse.json(r, { status: r.ok ? 200 : r.status, headers: NO_STORE });
    }
    if (b?.act === 'phone') {
      await logGuardianPhone(at.user, at.org.id, str(b.sessionId), str(b.childId)).catch(() => undefined);
      return NextResponse.json({ ok: true }, { headers: NO_STORE });
    }
    return NextResponse.json({ error: S.say.failed }, { status: 400, headers: NO_STORE });
  } catch (err) {
    return captureAndJson(err, { error: S.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/instructor/[orgSlug]' });

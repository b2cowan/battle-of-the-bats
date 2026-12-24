import { NextResponse, type NextRequest } from 'next/server';
import { forbidden, getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { withObservability } from '@/lib/observability';
import { isAskableAccess } from '@/lib/access-asks';
import { answersAsks, askForAccess, leaveAsk, readMyAsk, readOpenAsks } from '@/lib/access-asks-server';
import { clearSettled } from '@/lib/needs-attention';

/**
 * ASK FOR ACCESS (⚖ Club seats Stage 4, rulings 1 to 4 — the rules are lib/access-asks.ts, the server half
 * lib/access-asks-server.ts). Every answer is decided here on the server; a hidden button is never the guard (legal MUST 3).
 *
 *   GET  ?orgSlug=&access=   the signed-in member's OWN button: { state, askedAt, waiting } (never anyone else's ask)
 *   GET  ?orgSlug=&view=open the open asks, for the owners and whoever manages members only (The board's Manage window)
 *   POST ?orgSlug=  {access}            ask; 403 not_askable · 409 held · 409 asked_recently {askedAt, waiting} · 429 too_many
 *   DELETE ?orgSlug= {memberId, access} Leave it (owners and member managers): the ask hides for everyone, nobody is told
 */

async function context(req: NextRequest) {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  return getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
}

const viewerOf = (ctx: NonNullable<Awaited<ReturnType<typeof getAuthContextWithRole>>>) => ({
  userId: ctx.user.id, role: ctx.role, capabilities: ctx.capabilities, limited: !!ctx.repGroupIds,
});

export const GET = withObservability(async (req: NextRequest) => {
  const ctx = await context(req);
  if (!ctx) return unauthorized();
  const url = new URL(req.url);
  if (url.searchParams.get('view') === 'open') {
    if (!answersAsks(viewerOf(ctx))) return forbidden();
    const asks = await readOpenAsks(ctx.org, viewerOf(ctx));
    return NextResponse.json({ asks: asks.map(a => ({ memberId: a.memberId, name: a.name, access: a.access, label: a.label, askedAt: a.askedAt })) });
  }
  const access = url.searchParams.get('access');
  if (!isAskableAccess(access)) return NextResponse.json({ state: 'closed', askedAt: null, waiting: false });
  return NextResponse.json(await readMyAsk(ctx.org, viewerOf(ctx), access));
}, { route: '/api/admin/access-asks' });

export const POST = withObservability(async (req: NextRequest) => {
  const ctx = await context(req);
  if (!ctx) return unauthorized();
  const body = await req.json().catch(() => null) as { access?: unknown } | null;
  if (!isAskableAccess(body?.access)) return NextResponse.json({ error: 'This page can’t be asked for.', code: 'not_askable' }, { status: 403 });
  const r = await askForAccess(ctx.org, viewerOf(ctx), body.access);
  if (!r.ok) return NextResponse.json({ error: 'The ask didn’t go.', code: r.code, askedAt: r.askedAt ?? null, waiting: r.waiting ?? false }, { status: r.status });
  return NextResponse.json({ askedAt: r.askedAt });
}, { route: '/api/admin/access-asks' });

export const DELETE = withObservability(async (req: NextRequest) => {
  const ctx = await context(req);
  if (!ctx) return unauthorized();
  if (!answersAsks(viewerOf(ctx))) return forbidden();
  const body = await req.json().catch(() => null) as { memberId?: unknown; access?: unknown } | null;
  // A member id is a uuid: anything else is a bad request here, never a database error (review 2026-12-23).
  if (typeof body?.memberId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.memberId) || !isAskableAccess(body.access)) {
    return NextResponse.json({ error: 'Nothing to leave.', code: 'bad_request' }, { status: 400 });
  }
  const left = await leaveAsk(ctx.org.id, body.memberId, body.access, ctx.user.id);
  await clearSettled({ orgIds: [ctx.org.id], kinds: ['access_asked'] });
  return NextResponse.json({ left });
}, { route: '/api/admin/access-asks' });

import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { actorOf, changeClubRole, endClubRole } from '@/lib/club-people-server';

/**
 * A ROLE THE CLUB ADDED (Board Ready Stage 3, Session 1; drawing tab 3, "Sam Liu's Bench helper"). PATCH changes its role
 * name or place from its own window (saves as it goes); POST { action: 'end' } is "End this role". A seat's role is never
 * changed here: it ends where the seat lives (Members, Rep teams, House league). Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ roleId: string }> };

export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Adding, changing or ending a role is club-wide: never a level head (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  const { roleId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : null);
  const out = await changeClubRole(await actorOf(gate.ctx), roleId, {
    ...(has('roleNameId') ? { roleNameId: str('roleNameId') } : {}),
    ...(has('newRoleName') ? { newRoleName: str('newRoleName') } : {}),
    ...(has('where') ? { where: str('where') } : {}),
    ...(has('endsWithSeason') ? { endsWithSeason: b.endsWithSeason !== false } : {}),
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/people/roles/[roleId]' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Adding, changing or ending a role is club-wide: never a level head (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  const { roleId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  if (b.action !== 'end') return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  const out = await endClubRole(await actorOf(gate.ctx), roleId);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/people/roles/[roleId]' });

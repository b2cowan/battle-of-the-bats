import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { actorOf } from '@/lib/club-people-server';
import { setDocumentTypeRetired, updateDocumentType } from '@/lib/club-document-types-server';

/**
 * ONE DOCUMENT TYPE (Board Ready Stage 3, Session 2; ruling 5). PATCH changes its name, Lasts or Needed by as they are edited
 * (saves as it goes); a Needed by change answers with what it did (who now needs it, who is Missing it) and the Needed by it
 * had, so the window can offer Undo. POST { action: 'retire' | 'use' } retires it or uses it again. Owner and admins only (Club seats Stage 3).
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ typeId: string }> };

export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Document types are a club-wide setting: the owner and admins only (`gate.editsTypes`; Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (!gate.editsTypes) return scopedRefusal();
  const { typeId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  const out = await updateDocumentType(gate.ctx.org, await actorOf(gate.ctx), typeId, {
    ...(has('name') ? { name: b.name } : {}),
    ...(has('lastsMonths') ? { lastsMonths: b.lastsMonths } : {}),
    ...(has('neededBy') ? { neededBy: b.neededBy } : {}),
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...out.value });
}, { route: '/api/admin/people/document-types/[typeId]' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Document types are a club-wide setting: the owner and admins only (`gate.editsTypes`; Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (!gate.editsTypes) return scopedRefusal();
  const { typeId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  if (b.action !== 'retire' && b.action !== 'use') return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  const out = await setDocumentTypeRetired(await actorOf(gate.ctx), typeId, b.action === 'retire');
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/people/document-types/[typeId]' });

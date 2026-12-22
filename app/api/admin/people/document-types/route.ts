import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { actorOf } from '@/lib/club-people-server';
import { createDocumentType, readDocumentTypes } from '@/lib/club-document-types-server';

/**
 * PEOPLE › DOCUMENT TYPES (Board Ready Stage 3, Session 2; rulings 4 and 5). GET lists the club's document types with how many
 * are on file and how many people need each; POST adds one (name, Lasts, Needed by). Anyone who opens People may read (ruling 2: a
 * type holds no one's file and no one's name); only the owner and admins add one (Club seats Stage 3).
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  return NextResponse.json(await readDocumentTypes(gate.ctx.org, gate.scope));
}, { route: '/api/admin/people/document-types' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Document types are a club-wide setting: the owner and admins only (`gate.editsTypes`; Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (!gate.editsTypes) return scopedRefusal();
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const out = await createDocumentType(await actorOf(gate.ctx), { name: b.name, lastsMonths: b.lastsMonths, neededBy: b.neededBy });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people/document-types' });

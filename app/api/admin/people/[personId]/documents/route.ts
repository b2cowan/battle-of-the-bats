import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { outOfScope, refuseCode, requirePeople } from '@/lib/club-people-auth';
import { inPeopleScope } from '@/lib/club-people-scope';
import { actorOf } from '@/lib/club-people-server';
import { addDocument, readPersonDocuments } from '@/lib/club-people-documents-server';
import { MAX_FILE_BYTES } from '@/lib/club-people-documents';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';

/**
 * A PERSON'S DOCUMENTS (Board Ready Stage 3, Session 2; rulings 5, 6, 17, 18). GET is their Documents card: each document a
 * type needs of them or that they hold, with its status from dates, and the earlier copies of renewed ones. POST records a
 * document (multipart: typeId, receivedOn, optional expiresOn = a day | 'never', optional file); adding a type they already hold
 * is a renewal. Anyone who opens People may read and record; only "Open saved files" opens a file (that route).
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ personId: string }> };

export const GET = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  // ⚖ A level head reads and records for THEIR LEVELS' coaches only (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  const read = await readPersonDocuments(gate.ctx.org, personId, gate.files);
  if (!read) return NextResponse.json({ error: W.person.notFound, code: 'gone' }, { status: 404 });
  return NextResponse.json(read);
}, { route: '/api/admin/people/[personId]/documents' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  // Refuse a body that is plainly too big before reading it (the permit files' check); the form adds a little to the file.
  const length = Number(req.headers.get('content-length') ?? '0');
  if (length > MAX_FILE_BYTES + 64 * 1024) return NextResponse.json({ error: W.docs.fileOver, code: 'file_big' }, { status: 413 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: W.docs.badReceived, code: 'bad_received' }, { status: 400 });
  const text = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : '');
  const f = form.get('file');
  const file = f instanceof File && f.size > 0 ? { bytes: new Uint8Array(await f.arrayBuffer()), name: f.name } : null;
  const expires = text('expiresOn');
  const out = await addDocument(gate.ctx.org, await actorOf(gate.ctx), personId, {
    typeId: text('typeId'), receivedOn: text('receivedOn'),
    ...(expires === '' ? {} : { expiresOn: expires === 'never' ? null : expires }),
    file,
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people/[personId]/documents' });

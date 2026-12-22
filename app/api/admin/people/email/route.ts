import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { peopleMailCount, peopleMailOptions, peopleMailPreview, sendPeopleEmail } from '@/lib/club-people-email';
import type { Out } from '@/lib/club-group-email';
import { SAY } from '@/lib/club-group-email-words';

/**
 * PEOPLE — "Email everyone who needs a document" (Board Ready Stage 3, Session 3, item 2). Anyone who opens People (owner
 * 2026-12-14). Drawn on the colleague window, recorded in the colleague record (kind 'people').
 *   GET  ?orgSlug → the Who rows with live counts, the pick list, the reply choice, Last sent.
 *   POST ?orgSlug { action: 'count' | 'preview' | 'send', group: 'attention' | 'overdue' | 'picked', keys?, … }.
 * Every rule is the server's (lib/club-people-email.ts); no response carries an address or a document.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const reply = (r: Out) => NextResponse.json(r.body, { status: r.ok ? 200 : r.status });

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  return reply(await peopleMailOptions(gate.ctx, gate.scope));
}, { route: '/api/admin/people/email' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body', code: 'body' }, { status: 400 });
  }
  if (body.action === 'count') return reply(await peopleMailCount(gate.ctx, gate.scope, body));
  if (body.action === 'preview') return reply(await peopleMailPreview(gate.ctx, gate.scope, body));
  if (body.action === 'send') return reply(await sendPeopleEmail(gate.ctx, gate.scope, body));
  return NextResponse.json({ error: SAY.failed, code: 'action' }, { status: 400 });
}, { route: '/api/admin/people/email' });

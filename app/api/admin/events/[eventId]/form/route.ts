import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { ensureEventForm, readForm } from '@/lib/club-form-server';
import { badRequest, questionsOnPlan, questionsPlanRefusal } from '@/lib/club-form-route';
import { reorderForm } from '@/lib/club-form-editor';
import { isCampKind } from '@/lib/club-event-camp';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * A CLUB EVENT'S SIGN-UP QUESTIONS (Board Ready Stage 5 Part 3 Session 3; ruling 5): the event page's "Edit questions", Stage 4's
 * editor with "For each person" / "Once per sign-up", Health allowed, no draft board, no file and no documents (a CAMP's form takes both: Stage 7 Session 3, second half). Anyone who opens
 * Events reads and changes it. The names, Adult or Child and the contact every sign-up asks are fixed in the product.
 *   GET   the form with COUNTS only, the event's name, and whether the plan carries the club's own questions.
 *   POST  { action: 'reorder', kind: 'questions' | 'documents', ids } (documents: a camp's form only; a banquet's holds none).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event) return NextResponse.json({ error: W.say.notFound }, { status: 404 });
  const formId = await ensureEventForm(gate.ctx.org.id, event.id);
  const form = await readForm(formId);
  return NextResponse.json({
    form, canEdit: true, questionsOnPlan: questionsOnPlan(gate.ctx), clubName: gate.ctx.org.name,
    event: { id: event.id, name: event.name, camp: isCampKind(event.kind) },
  });
}, { route: '/api/admin/events/[eventId]/form' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event) return NextResponse.json({ error: W.say.notFound }, { status: 404 });
  const formId = await ensureEventForm(gate.ctx.org.id, event.id);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return badRequest('Invalid request body');
  if (body.action === 'reorder' && body.kind === 'questions') return reorderForm(formId, body, () => questionsPlanRefusal(gate.ctx));
  // A camp's documents move like a season's; a banquet's form holds none.
  if (body.action === 'reorder' && body.kind === 'documents' && isCampKind(event.kind)) return reorderForm(formId, body, () => null);
  return badRequest('Unknown action');
}, { route: '/api/admin/events/[eventId]/form' });

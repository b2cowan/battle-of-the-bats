import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { ensureEventForm } from '@/lib/club-form-server';
import { questionsPlanRefusal } from '@/lib/club-form-route';
import { deleteQuestion, patchQuestion } from '@/lib/club-form-editor';
import { EVENT_FORM_SHAPE } from '@/lib/club-form';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/** ONE QUESTION of a club event's sign-up (Board Ready Stage 5 Part 3 ruling 5): PATCH the autosave or archive; DELETE while unanswered. */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; questionId: string }> };

async function eventForm(req: Request, eventId: string): Promise<{ failure: Response } | { formId: string }> {
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event) return { failure: NextResponse.json({ error: W.say.notFound }, { status: 404 }) };
  const plan = questionsPlanRefusal(gate.ctx);
  if (plan) return { failure: plan };
  return { formId: await ensureEventForm(gate.ctx.org.id, event.id) };
}

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, questionId } = await params;
  const at = await eventForm(req, eventId);
  if ('failure' in at) return at.failure;
  return patchQuestion(at.formId, questionId, req, EVENT_FORM_SHAPE);
}, { route: '/api/admin/events/[eventId]/form/questions/[questionId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, questionId } = await params;
  const at = await eventForm(req, eventId);
  if ('failure' in at) return at.failure;
  return deleteQuestion(at.formId, questionId);
}, { route: '/api/admin/events/[eventId]/form/questions/[questionId]' });

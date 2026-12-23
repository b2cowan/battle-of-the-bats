import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { ensureEventForm } from '@/lib/club-form-server';
import { questionsPlanRefusal } from '@/lib/club-form-route';
import { deleteQuestion, patchQuestion, type CampQuestionAudit } from '@/lib/club-form-editor';
import { eventFormShape, type FormShape } from '@/lib/club-form';
import { isCampKind } from '@/lib/club-event-camp';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/** ONE QUESTION of a club event's sign-up (Board Ready Stage 5 Part 3 ruling 5): PATCH the autosave or archive; DELETE while unanswered.
 *  A camp's form takes File questions (its shape is `CAMP_FORM_SHAPE`); a banquet's never does (mig 569, ES020). */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; questionId: string }> };

async function eventForm(req: Request, eventId: string): Promise<{ failure: Response } | { formId: string; shape: FormShape; audit: CampQuestionAudit }> {
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event) return { failure: NextResponse.json({ error: W.say.notFound }, { status: 404 }) };
  const plan = questionsPlanRefusal(gate.ctx);
  if (plan) return { failure: plan };
  return {
    formId: await ensureEventForm(gate.ctx.org.id, event.id), shape: eventFormShape(isCampKind(event.kind)),
    // A camp's switch change goes on the Audit log (patchQuestion writes it only for a form with the switch).
    audit: { orgId: gate.ctx.org.id, userId: gate.ctx.user.id, eventId: event.id },
  };
}

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, questionId } = await params;
  const at = await eventForm(req, eventId);
  if ('failure' in at) return at.failure;
  return patchQuestion(at.formId, questionId, req, at.shape, at.audit);
}, { route: '/api/admin/events/[eventId]/form/questions/[questionId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { eventId, questionId } = await params;
  const at = await eventForm(req, eventId);
  if ('failure' in at) return at.failure;
  return deleteQuestion(at.formId, questionId);
}, { route: '/api/admin/events/[eventId]/form/questions/[questionId]' });

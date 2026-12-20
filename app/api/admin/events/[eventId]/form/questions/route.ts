import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { ensureEventForm } from '@/lib/club-form-server';
import { questionsPlanRefusal } from '@/lib/club-form-route';
import { addQuestion } from '@/lib/club-form-editor';
import { eventFormShape } from '@/lib/club-form';
import { isCampKind } from '@/lib/club-event-camp';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/** ADD A QUESTION to a club event's sign-up (Board Ready Stage 5 Part 3 ruling 5): For each person or Once, Health allowed, no file (a camp's form takes File questions). */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event) return NextResponse.json({ error: W.say.notFound }, { status: 404 });
  const plan = questionsPlanRefusal(gate.ctx);
  if (plan) return plan;
  const formId = await ensureEventForm(gate.ctx.org.id, event.id);
  // A camp's form takes File questions; a banquet's never does (mig 569, ES020).
  return addQuestion(gate.ctx, formId, req, eventFormShape(isCampKind(event.kind)));
}, { route: '/api/admin/events/[eventId]/form/questions' });

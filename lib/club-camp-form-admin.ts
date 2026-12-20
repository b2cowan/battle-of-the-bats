import 'server-only';
/**
 * A CAMP'S SIGN-UP DOCUMENTS, THE CLUB'S SIDE (Board Ready Stage 7 Session 3, second half; mig 666). A camp or clinic's form takes
 * documents to read and File questions, which a banquet's never does (mig 569: ES020). The four document routes under
 * `app/api/admin/events/[eventId]/form/documents` are the season's four (Stage 4 Part 1) with the event's gate: whoever opens Events
 * (`requireEvents`), and a 404 for any event that is not a camp. Asks the camps hold first (tests/unit/camps-switch-guard.test.ts
 * names this file). No email and no audit line: the event routes' wall (tests/unit/board-ready-stage5-events.test.ts) holds.
 */
import { NextResponse } from 'next/server';
import { requireEvents } from './club-events-auth';
import { readClubEvent } from './club-events-server';
import { ensureEventForm } from './club-form-server';
import { isCampKind } from './club-event-camp';
import { campsOpen } from './camps-open';
import { EVENTS_WORDS as W } from './club-events-words';

type Gate = Exclude<Awaited<ReturnType<typeof requireEvents>>, { failure: Response }>;

/** The camp's form behind the Events gate, or the answer to give: 404 while the hold is shut or for an event that isn't a camp. */
export async function campFormAt(req: Request, eventId: string): Promise<{ failure: Response } | { ctx: Gate['ctx']; formId: string }> {
  if (!campsOpen()) return { failure: NextResponse.json({ error: W.say.notFound }, { status: 404 }) };
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event || !isCampKind(event.kind)) return { failure: NextResponse.json({ error: W.say.notFound }, { status: 404 }) };
  return { ctx: gate.ctx, formId: await ensureEventForm(gate.ctx.org.id, event.id) };
}

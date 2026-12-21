import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { withObservability } from '@/lib/observability';
import { throttlePublicForm, throttlePublicFormRecipient } from '@/lib/public-form-throttle';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { placeEventSignup } from '@/lib/club-event-signup-server';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';
import { isCampKind } from '@/lib/club-event-camp';
import { placeCampSignup } from '@/lib/club-camp-signup-place';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string }> };

/**
 * POST /api/public/events/{club}/{event}/sign-up — A FAMILY SIGNS UP for a club event (Board Ready Stage 5 Part 3 Session 3;
 * ruling 5). No account. Body: { people: [{ firstName, lastName, child }], contact: { name, email }, answers:
 * [{ questionId, person | null, text | choiceIds | bool | date }], stamp, website }.
 *   · Throttled per address first, then per recipient once the sign-up is proved (the shipped public-form limits). Session 3 call 1: the bot check is
 *     those limits plus the hidden `website` field — filled, the request answers 200 and nothing is kept (a bot learns
 *     nothing), the early-access form's rule. No outside service.
 *   · The event comes only through the one public door (the club's page rule, then an Everyone event): every other address
 *     is a 404, the same for each reason.
 *   · Closed and full are the database's answers inside the event's row lock (409 with the family's words).
 * Answers: 200 { ref, firstNames, email, token, emailSent }; 400 { errors }; 409 { error } (closed, full, form_changed); 404.
 *
 * A CAMP OR CLINIC (Board Ready Stage 7 Session 3; C5 to C7) signs up here too, by its own door (`placeCampSignup`, which asks
 * the camps hold): body { children: [{ firstName, lastName, birthYear, sessions }], contact: { name, email, phone }, guardian,
 * answers (a file question's answer is { questionId, person, fileId }, uploaded first at `./form/files`), documents: [{ id, versionId }]
 * (a PDF's tick only after `./form/documents/{id}/open`), photos: { [child position]: "yes" | "no" }, stamp, website }. Answers 200 { ref, email, token, emailSent, children }.
 */
export const POST = withObservability(async (req: Request, { params }: Params) => {
  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;
  const { orgSlug, eventSlug } = await params;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  if (typeof body.website === 'string' && body.website.trim()) return NextResponse.json({ ok: true });

  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (isCampKind(found.event.kind)) {
    // The hand-over receipts a PDF's open left on this browser (path `/api/public/events/{club}/{camp}`) ride this press.
    const jar = await cookies();
    const camp = await placeCampSignup(found.org, found.event, body, email => throttlePublicFormRecipient(email), name => jar.get(name)?.value);
    if (camp.ok === 'limited') return camp.response;
    if (!camp.ok) return NextResponse.json({ error: camp.error, errors: camp.errors, form: camp.form, policy: camp.policy }, { status: camp.status });
    return NextResponse.json({ ok: true, ref: camp.ref, email: camp.email, token: camp.token, emailSent: camp.emailSent, children: camp.children });
  }

  // Part 4 Session 3: Stripe sends the family back to the browser's own trusted origin (never the server's internal address).
  const placed = await placeEventSignup(found.org, found.event, eventSlug, body, email => throttlePublicFormRecipient(email),
    resolveTrustedAppOrigin(req));
  if (placed.ok === 'limited') return placed.response;
  // Part 4: a priced event's "Check your sign-up" press — proved and totalled, nothing placed.
  if (placed.ok === 'check') return NextResponse.json({ check: placed.check });
  // Part 4 Session 3: the spots are held and the payment page is open (a club that takes cards).
  if (placed.ok === 'pay') return NextResponse.json({ pay: placed.url, back: placed.back });
  if (!placed.ok) {
    return NextResponse.json({ error: placed.error, errors: placed.errors, spotsLeft: placed.spotsLeft, form: placed.form, check: placed.check, refundChanged: placed.refundChanged }, { status: placed.status });
  }
  return NextResponse.json({ ok: true, ref: placed.ref, firstNames: placed.firstNames, email: placed.email, token: placed.token, emailSent: placed.emailSent, held: placed.held });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/sign-up' });

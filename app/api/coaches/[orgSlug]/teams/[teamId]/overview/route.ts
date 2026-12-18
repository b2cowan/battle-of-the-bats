import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized } from '@/lib/api-auth';
import { runWithSharedReads } from '@/lib/batch-shared-reads';
import { captureError, withObservability } from '@/lib/observability';
import { OVERVIEW_PART_LIMIT, matchOverviewPart, type OverviewPart, type OverviewPartAnswer, type OverviewPartName } from '@/lib/coach-overview-parts';
import { GET as rosterGET } from '../roster/route';
import { GET as eventsGET } from '../events/route';
import { GET as moneySummaryGET } from '../money-summary/route';
import { GET as duesGET } from '../dues/route';
import { GET as eventLineupGET } from '../events/[eventId]/lineup/route';
import { GET as eventAttendanceGET } from '../events/[eventId]/attendance/route';
import { GET as lineupAnalyticsGET } from '../lineup-analytics/route';

/**
 * THE COACH OVERVIEW'S PANELS IN ONE CALL (Lighter page loads Stage 4b; docs/projects/active/PAGE_LOAD_COST_PLAN.md).
 *
 * `GET …/overview?part=roster&part=events&…` answers `{ parts: { [part]: { status, body } } }`, each as its route gave it.
 *
 * ⚠ EVERY PART IS ITS OWN ROUTE'S ANSWER. A part is answered by calling that panel's own route handler (imported below),
 * so its sign-in, its gate (`canViewMoney`, `hasRecordAccess`, `lineups`, `attendance`…), its redaction (`redactRoster`,
 * `redactRosterPlayer`, the club-money strip) and its refusal travel with it: nothing here decides what a person may see,
 * and nothing here can drift from the route (the staff-access rule: gate a READ → gate every door; this door has none of
 * its own). A refused part carries the route's status and body; a part that throws answers 500 and is reported, as the
 * route's own failure would be; one part failing never blanks the others.
 *
 * What the one call saves: the parts run inside `runWithSharedReads`, so they share ONE sign-in and one team, season and
 * seat lookup (`lib/batch-shared-reads.ts`) instead of each repeating them. Per call only; never across requests.
 *
 * ⚖ Owner ruling 2026-12-18 ("fold only where nothing waits"): our hosting delivers a reply whole, so a part lands when
 * the call's slowest part does. Only panels that are ALREADY shown together are asked for together — the setup strip's
 * four (roster, events, money summary, dues) and the next event's three (lineup, attendance, playing time). The client
 * (`lib/coach-overview-batch.ts`) folds what the page asks for in the same instant; every other panel keeps its own call.
 *
 * The working season only: no part reads a year (`tests/unit/coach-history-endpoint-guard.test.ts`).
 */
/** Every part route's GET accepts these params (each reads the ones it has; `eventId` is '' for a part without one). */
type PartHandler = (req: Request, ctx: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> }) => Promise<Response>;

const HANDLERS: Record<OverviewPartName, PartHandler> = {
  roster: rosterGET,
  events: eventsGET,
  'money-summary': moneySummaryGET,
  dues: duesGET,
  'event-lineup': eventLineupGET,
  'event-attendance': eventAttendanceGET,
  'lineup-analytics': lineupAnalyticsGET,
};

async function answerPart(req: Request, orgSlug: string, teamId: string, part: OverviewPart): Promise<OverviewPartAnswer> {
  // Escaped: a decoded `?` or `#` in a slug must not become the part's query. (The handler reads its ids from params,
  // never from this URL; the URL carries only the part's own query, which the allowlist pinned.)
  const path = `/api/coaches/${encodeURIComponent(orgSlug)}/teams/${encodeURIComponent(teamId)}/${part.path}`;
  // The part's own request: its path and query, the caller's headers (the session is read from the request's cookies).
  const partReq = new Request(new URL(path, req.url), { headers: req.headers });
  try {
    const res = await HANDLERS[part.name](partReq, { params: Promise.resolve({ orgSlug, teamId, eventId: part.eventId }) });
    return { status: res.status, body: await res.json().catch(() => null) };
  } catch (err) {
    // The route would have thrown to Next, which reports it (instrumentation.ts) and answers 500. Here the call carries
    // on for the other parts, so report it ourselves and answer the part 500.
    await captureError(err, { route: `/api/coaches/[orgSlug]/teams/[teamId]/${part.route}`, method: 'GET', statusCode: 500, source: 'server' });
    return { status: 500, body: null };
  }
}

export const GET = withObservability(async (
  req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },
) => {
  const { orgSlug, teamId } = await params;
  const asked = [...new Set(new URL(req.url).searchParams.getAll('part'))];
  if (asked.length === 0 || asked.length > OVERVIEW_PART_LIMIT) {
    return NextResponse.json({ error: `Ask for 1 to ${OVERVIEW_PART_LIMIT} parts.` }, { status: 400 });
  }
  const parts = asked.map(matchOverviewPart).filter((p): p is OverviewPart => p !== null);
  if (parts.length !== asked.length) return NextResponse.json({ error: 'Unknown part.' }, { status: 400 });

  return runWithSharedReads(async () => {
    // The one sign-in every part shares (each part's handler asks again and gets this same answer). Nobody signed in is
    // every part's first refusal, so it is the call's; the client then asks each part on its own, as before.
    const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
    if (!ctx) return unauthorized();

    const answers = await Promise.all(parts.map(async p => [p.path, await answerPart(req, orgSlug, teamId, p)] as const));
    return NextResponse.json({ parts: Object.fromEntries(answers) });
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/overview' });

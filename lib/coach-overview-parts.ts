import { isUuid } from './uuid';

/**
 * The coach overview's parts that may be asked for together (Lighter page loads Stage 4b). Read by both doors: the
 * overview call (`app/api/coaches/[orgSlug]/teams/[teamId]/overview/route.ts`) answers only these, and the page's
 * batcher (`lib/coach-overview-batch.ts`) folds only these. A part is named by the path the page already fetches,
 * relative to `/api/coaches/{org}/teams/{team}/`, query included, so the answer is that route's answer to that request.
 *
 * ⚖ Owner ruling 2026-12-18 ("fold only where nothing waits"): the setup strip's four, shown together, and the next
 * event's three, started together. Adding a part here makes it wait for whatever it is asked alongside: only add one
 * the page already shows with the others. No part may carry a year (`coach-history-endpoint-guard.test.ts`).
 */
export type OverviewPartName =
  | 'roster' | 'events' | 'money-summary' | 'dues'
  | 'event-lineup' | 'event-attendance' | 'lineup-analytics';

export interface OverviewPart {
  name: OverviewPartName;
  /** As asked: the route's path under the team, with its query (e.g. `lineup-analytics?armCareForEvent=<id>`). */
  path: string;
  /** The route's own pattern, for error reports. */
  route: string;
  /** The event in the path or query, or '' when the part names none. */
  eventId: string;
}

/** One part's answer, as its route gave it: the status and the whole JSON body (null when the body was not JSON). */
export interface OverviewPartAnswer {
  status: number;
  body: unknown;
}

export const OVERVIEW_PART_LIMIT = 8;

const SHAPES: ReadonlyArray<{ name: OverviewPartName; re: RegExp; route: string }> = [
  { name: 'roster', re: /^roster$/, route: 'roster' },
  { name: 'events', re: /^events$/, route: 'events' },
  { name: 'money-summary', re: /^money-summary$/, route: 'money-summary' },
  { name: 'dues', re: /^dues$/, route: 'dues' },
  { name: 'event-lineup', re: /^events\/([^/?#]+)\/lineup$/, route: 'events/[eventId]/lineup' },
  { name: 'event-attendance', re: /^events\/([^/?#]+)\/attendance$/, route: 'events/[eventId]/attendance' },
  { name: 'lineup-analytics', re: /^lineup-analytics(?:\?armCareForEvent=([^&#/]+))?$/, route: 'lineup-analytics' },
];

/** The part `path` names, or null when it is not one the overview answers. */
export function matchOverviewPart(path: string): OverviewPart | null {
  for (const s of SHAPES) {
    const m = s.re.exec(path);
    if (!m) continue;
    const eventId = m[1]; // the one capture: the event, in the path or the query
    if (eventId !== undefined && !isUuid(eventId)) return null;
    return { name: s.name, path, route: s.route, eventId: eventId ?? '' };
  }
  return null;
}

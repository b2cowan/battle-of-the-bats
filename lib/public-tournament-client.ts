import type {
  PublicTournamentPageData,
  PublicTournamentSection,
} from './public-tournament-data';

/**
 * The last answer this tab received for each address, with the route's fingerprint of it (Club Website Stage 6B). The
 * next check sends the fingerprint; when nothing changed the route answers 304 with no body and the held answer is handed
 * back — the SAME object, so every caller sees exactly what an unchanged check always gave it (the live callers still run on
 * every check: their clocks move with it). Shared by every reader in the tab: readers copy before they sort, never change
 * it in place (tests/unit/club-website-stage6b-check.test.ts sweeps them).
 */
const held = new Map<string, { tag: string; data: PublicTournamentPageData }>();
/**
 * A request already on its way for an address: a page's dock, schedule and ticker asking at once share it. Only while it is
 * young: a request that has stalled (a phone woken with a dead connection) is never joined past {@link SHARE_A_REQUEST_MS},
 * so the next check starts its own instead of waiting on it — as every check did before 6B.
 */
const SHARE_A_REQUEST_MS = 15_000;
const inFlight = new Map<string, { at: number; request: Promise<PublicTournamentAnswer> }>();

/**
 * One check's outcome (Club Website loose ends, 2026-12-21). `gone` is the route's 404: the club or the tournament is no
 * longer public (taken down, unpublished, the club cancelled), which a fresh visit would show as not found. `failed` is
 * everything else that brought no answer: offline, a timeout, a server error. They used to be one silent null, so a
 * take-down never reached an open page (`/legal`, Stage 7: "a take-down that does not take effect").
 */
export type PublicTournamentAnswer =
  | { kind: 'data'; data: PublicTournamentPageData }
  | { kind: 'gone' }
  | { kind: 'failed'; error?: unknown };

async function check(url: string): Promise<PublicTournamentAnswer> {
  const last = held.get(url);
  let res: Response;
  try {
    res = await fetch(url, last ? { headers: { 'If-None-Match': last.tag } } : undefined);
  } catch (error) {
    return { kind: 'failed', error };
  }
  if (res.status === 304 && last) return { kind: 'data', data: last.data };
  if (res.status === 404) {
    held.delete(url);
    return { kind: 'gone' };
  }
  if (!res.ok) return { kind: 'failed' };
  let data: PublicTournamentPageData;
  try {
    data = await res.json();
  } catch (error) {
    return { kind: 'failed', error };
  }
  // No tag (an edge stripped it): hold nothing, and every check stays a full answer, exactly as before 6B.
  const tag = res.headers.get('ETag');
  if (tag) held.set(url, { tag, data });
  else held.delete(url);
  return { kind: 'data', data };
}

/** The live check's read: the outcome, never a throw. Shares a young request for the same address. */
export function fetchPublicTournamentAnswer(
  orgSlug: string,
  tournamentSlug: string | null,
  section: PublicTournamentSection,
): Promise<PublicTournamentAnswer> {
  const params = new URLSearchParams({ orgSlug, section });
  if (tournamentSlug) params.set('tournamentSlug', tournamentSlug);
  const url = `/api/public/tournament-data?${params.toString()}`;

  const running = inFlight.get(url);
  if (running && Date.now() - running.at < SHARE_A_REQUEST_MS) return running.request;
  const entry = { at: Date.now(), request: check(url) };
  inFlight.set(url, entry);
  // Only this request's own entry is cleared: a stalled one finishing late must not drop a newer request's entry.
  void entry.request.finally(() => { if (inFlight.get(url) === entry) inFlight.delete(url); }).catch(() => {});
  return entry.request;
}

/** A page's first read, as it always read: the data, null when the route said no, a rejection when the network failed. */
export async function fetchPublicTournamentData(
  orgSlug: string,
  tournamentSlug: string | null,
  section: PublicTournamentSection,
): Promise<PublicTournamentPageData | null> {
  const answer = await fetchPublicTournamentAnswer(orgSlug, tournamentSlug, section);
  if (answer.kind === 'data') return answer.data;
  if (answer.kind === 'failed' && answer.error !== undefined) throw answer.error;
  return null;
}

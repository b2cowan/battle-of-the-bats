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
const inFlight = new Map<string, { at: number; request: Promise<PublicTournamentPageData | null> }>();

async function check(url: string): Promise<PublicTournamentPageData | null> {
  const last = held.get(url);
  const res = await fetch(url, last ? { headers: { 'If-None-Match': last.tag } } : undefined);
  if (res.status === 304 && last) return last.data;
  if (!res.ok) return null;
  const data: PublicTournamentPageData = await res.json();
  // No tag (an edge stripped it): hold nothing, and every check stays a full answer, exactly as before 6B.
  const tag = res.headers.get('ETag');
  if (tag) held.set(url, { tag, data });
  else held.delete(url);
  return data;
}

export function fetchPublicTournamentData(
  orgSlug: string,
  tournamentSlug: string | null,
  section: PublicTournamentSection,
): Promise<PublicTournamentPageData | null> {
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

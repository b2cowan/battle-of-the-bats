'use client';
/**
 * lib/hooks/usePublicTournamentLive.ts
 * Lightweight real-time refresh for public tournament pages: hands every fresh payload to `onData`, which each component
 * merges into its own state (by id) so React only re-renders changed rows — no skeleton flash, no layout jank.
 *
 * ONE CHECK PER TAB (Club Website Stage 6C, owner 2026-12-05): every reader of the same tournament section in a tab —
 * the schedule page, the installed app's dock and results strip, a game's own page, the team page, the rail card, the
 * Overview and Champions refreshers, the coaches portal's live schedule — subscribes to one shared check instead of
 * running its own timer, so a tab makes one request per interval however many parts show the scores. Every answer goes
 * to every subscriber, changed or not (the schedule, standings, playoffs and teams pages move their clock on each one;
 * tests/unit/club-website-stage6b-check.test.ts).
 *
 * How often: the one rule in lib/public-score-check.ts (`tournamentCheckMs`, from the last answer — no extra read):
 * every 15 seconds while today's games are on, every minute between them on an event day. Callers gate it: `enabled`
 * is typically isTournamentInProgress(tournament), so outside the event's dates nothing checks. A hidden tab makes no
 * request at all (the timer stops); coming back checks once at once, then the rhythm resumes. A failed check says
 * nothing on its own and the next one retries (G11). The next check is set before the request goes out, so a stalled
 * request never stops the rhythm (lib/public-tournament-client.ts never joins one older than 15 seconds).
 *
 * WHEN CHECKS FAIL OR THE TOURNAMENT GOES (Club Website loose ends, plan §9 3912, 2026-12-21):
 *   · Failures back off: the second failure in a row waits twice the pace, then four times, never past
 *     {@link BACKOFF_CAP_MS} (or the pace itself when that is longer). The first good answer brings the pace back.
 *   · The check keeps when it last had a good answer and how many failed since (`lastGoodAt`, `failures`) and tells
 *     them to a part that asks (`onStatus`) on every good or failed answer, and at once when it joins a check that has
 *     already heard one: the freshness line reads them (ask 7, ruled 2026-12-21, lib/public-freshness.ts), with no request
 *     of its own.
 *   · A "gone" answer (the route's 404: taken down, unpublished, the club cancelled) stops the check for good and tells
 *     every part; by default the page reloads once, so it shows what a fresh visit would (not found). A tab reloads for
 *     this at most once in {@link GONE_RELOAD_GUARD_MS} per address, so a page that still renders never loops.
 */
import { useEffect, useRef } from 'react';
import { fetchPublicTournamentAnswer } from '@/lib/public-tournament-client';
import { BACKOFF_CAP_MS, GONE_RELOAD_GUARD_MS, tournamentCheckMs } from '@/lib/public-score-check';
import { tournamentToday } from '@/lib/timezone';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import type {
  PublicTournamentPageData,
  PublicTournamentSection,
} from '@/lib/public-tournament-data';

type Listener = (data: PublicTournamentPageData) => void;
type GoneListener = () => void;
/** What the freshness line reads: when the last good answer arrived (ms; null before the first) and the failed checks in
 *  a row since. */
export interface CheckStatus { lastGoodAt: number | null; failures: number }
type StatusListener = (status: CheckStatus) => void;

// Both numbers are the one rhythm file's (lib/public-score-check.ts), re-exported for the tests.
export { BACKOFF_CAP_MS, GONE_RELOAD_GUARD_MS };

interface SharedCheck {
  orgSlug: string;
  tournamentSlug: string;
  section: PublicTournamentSection;
  listeners: Set<Listener>;
  goneListeners: Set<GoneListener>;
  statusListeners: Set<StatusListener>;
  timer: ReturnType<typeof setTimeout> | null;
  /** The pace the last good answer set (`tournamentCheckMs`); null once the event is over or the tournament is gone. */
  baseMs: number | null;
  /** The wait before the next check: the base pace, backed off while checks fail. */
  paceMs: number | null;
  /** Requests sent, and the newest one whose answer was handed out: an older answer arriving late is dropped. */
  sent: number;
  delivered: number;
  /** When the last good answer arrived (ms), or null before the first; failed checks in a row since. */
  lastGoodAt: number | null;
  failures: number;
  /** The club's zone: "today" and a game's start are the club's own clock (omitted = Toronto). */
  timeZone?: string;
  /** The route said the tournament is no longer public: no check runs again. */
  gone: boolean;
  onVisibility: () => void;
}

/** The wait after `failures` failed checks in a row: the pace for the first, then doubling, capped. */
export function backedOffMs(baseMs: number, failures: number): number {
  if (failures < 2) return baseMs;
  return Math.max(baseMs, Math.min(baseMs * 2 ** (failures - 1), BACKOFF_CAP_MS));
}

/** The tab's running checks, one per tournament section (exported for the tests only). */
export const sharedChecks = new Map<string, SharedCheck>();

/** Tell every part that asked when the last good answer came and how many failed since. */
function tellStatus(check: SharedCheck): void {
  const status: CheckStatus = { lastGoodAt: check.lastGoodAt, failures: check.failures };
  for (const told of [...check.statusListeners]) {
    try { told(status); } catch (error) { console.error('[public score check] a part failed on a status', error); }
  }
}

/** Set the next check (clearing any set one); false when none is due — nobody listening, a hidden tab, the event over. */
function schedule(check: SharedCheck): boolean {
  if (check.timer !== null) clearTimeout(check.timer);
  check.timer = null;
  if (check.listeners.size === 0 || check.paceMs === null || document.visibilityState === 'hidden') return false;
  check.timer = setTimeout(() => { void run(check); }, check.paceMs);
  return true;
}

async function run(check: SharedCheck): Promise<void> {
  // Set before the request goes out, so a stalled request never stops the rhythm…
  if (check.gone || !schedule(check)) return;
  const sent = ++check.sent;
  const answer = await fetchPublicTournamentAnswer(check.orgSlug, check.tournamentSlug, check.section);
  // A stalled request answering after a newer one never puts an older score back on the page (Stage 6C /review), and
  // never counts as a failure after a newer good answer.
  if (sent < check.delivered || check.gone) return;
  if (answer.kind === 'gone') {
    check.delivered = sent;
    check.gone = true;
    check.baseMs = null;
    check.paceMs = null;
    schedule(check); // clears the set check
    for (const gone of [...check.goneListeners]) {
      try { gone(); } catch (error) { console.error('[public score check] a part failed on a take-down', error); }
    }
    return;
  }
  if (answer.kind === 'failed') {
    // Says nothing to the parts (G11); waits longer each time it fails again, so a dead connection is not asked every 15 s.
    check.failures += 1;
    if (check.baseMs !== null) {
      check.paceMs = backedOffMs(check.baseMs, check.failures);
      schedule(check);
    }
    tellStatus(check); // the freshness line turns amber from the second failure in a row
    return;
  }
  const { data } = answer;
  check.delivered = sent;
  check.failures = 0;
  check.lastGoodAt = Date.now();
  // …and set again from the answer, which decides the pace (live, between games, before the event, over).
  check.baseMs = tournamentCheckMs(data, tournamentToday(undefined, check.timeZone), undefined, check.timeZone);
  check.paceMs = check.baseMs;
  schedule(check);
  // One part failing on an answer never starves the others of it (they used to own separate timers).
  for (const listener of [...check.listeners]) {
    try { listener(data); } catch (error) { console.error('[public score check] a part failed on an answer', error); }
  }
  tellStatus(check);
}

/** Join the tab's one check for a tournament section; returns the leave. */
export function subscribePublicTournamentCheck(
  orgSlug: string,
  tournamentSlug: string,
  section: PublicTournamentSection,
  listener: Listener,
  onGone?: GoneListener,
  onStatus?: StatusListener,
  timeZone?: string,
): () => void {
  const key = `${orgSlug}\n${tournamentSlug}\n${section}`;
  const firstMs = tournamentCheckMs(null, tournamentToday(undefined, timeZone), undefined, timeZone);
  const check: SharedCheck = sharedChecks.get(key) ?? {
    orgSlug, tournamentSlug, section, listeners: new Set(), goneListeners: new Set(), statusListeners: new Set(), timer: null,
    // No answer yet: the first check comes at the live pace, and its answer sets the pace from then on.
    baseMs: firstMs, paceMs: firstMs, sent: 0, delivered: 0, lastGoodAt: null, failures: 0, gone: false, timeZone,
    // Back in view: one catch-up check at once, then the rhythm. Hidden: the timer stops.
    onVisibility: () => { if (document.visibilityState === 'visible') void run(check); else schedule(check); },
  };
  if (!sharedChecks.has(key)) {
    sharedChecks.set(key, check);
    document.addEventListener('visibilitychange', check.onVisibility);
  }
  check.listeners.add(listener);
  if (onGone) check.goneListeners.add(onGone);
  if (onStatus) {
    check.statusListeners.add(onStatus);
    // A part joining a check that has already heard an answer hears where it stands at once (its line never starts behind).
    if (check.lastGoodAt !== null || check.failures > 0) onStatus({ lastGoodAt: check.lastGoodAt, failures: check.failures });
  }
  // A part joining a check that already heard "gone" hears it at once.
  if (check.gone) onGone?.();
  else if (check.timer === null) schedule(check);
  return () => {
    check.listeners.delete(listener);
    if (onGone) check.goneListeners.delete(onGone);
    if (onStatus) check.statusListeners.delete(onStatus);
    if (check.listeners.size > 0) return;
    schedule(check); // nobody listening: clears the timer
    document.removeEventListener('visibilitychange', check.onVisibility);
    if (sharedChecks.get(key) === check) sharedChecks.delete(key);
  };
}

interface Options {
  orgSlug: string;
  tournamentSlug: string;
  section: PublicTournamentSection;
  /** Gate the check — typically isTournamentInProgress(tournament). */
  enabled: boolean;
  onData: (data: PublicTournamentPageData) => void;
  /** The tournament is no longer public. Default: reload the page once ({@link reloadForTakeDown}), so it shows what a
   *  fresh visit would. */
  onGone?: () => void;
  /** When the check last had a good answer and how many failed since, on every good or failed answer (the freshness
   *  line, lib/public-freshness.ts). */
  onStatus?: StatusListener;
  /** The zone of the club that HOSTS the tournament. Omitted = the club whose pages these are (`useOrgTimeZone()`),
   *  which is the host on the public tournament pages; a coach's page can show another club's tournament, so it passes
   *  the host's zone here. */
  timeZone?: string;
}

/** Reload so the page shows what a fresh visit would — at most once per address in {@link GONE_RELOAD_GUARD_MS}, so a
 *  page that still renders after the reload stays put (its check has stopped) instead of reloading again and again. */
export function reloadForTakeDown(): void {
  const key = `fl:take-down-reload:${window.location.pathname}`;
  try {
    const last = Number(window.sessionStorage.getItem(key) ?? 0);
    if (Date.now() - last < GONE_RELOAD_GUARD_MS) return;
    window.sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return; // no session storage (a locked-down browser): no way to know it has not just reloaded, so stay put
  }
  window.location.reload();
}

export function usePublicTournamentLive({
  orgSlug,
  tournamentSlug,
  section,
  enabled,
  onData,
  onGone = reloadForTakeDown,
  onStatus,
  timeZone: hostTimeZone,
}: Options): void {
  const pageZone = useOrgTimeZone();
  const timeZone = hostTimeZone ?? pageZone;
  // Keep the latest callbacks in refs so joining the check doesn't reset on every render (onData is typically an inline
  // closure).
  const onDataRef = useRef(onData);
  const onGoneRef = useRef(onGone);
  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onDataRef.current = onData;
    onGoneRef.current = onGone;
    onStatusRef.current = onStatus;
  }, [onData, onGone, onStatus]);

  useEffect(() => {
    if (!enabled || !orgSlug || !tournamentSlug) return;
    return subscribePublicTournamentCheck(orgSlug, tournamentSlug, section, data => onDataRef.current(data),
      () => onGoneRef.current(), status => onStatusRef.current?.(status), timeZone);
  }, [orgSlug, tournamentSlug, section, enabled, timeZone]);
}

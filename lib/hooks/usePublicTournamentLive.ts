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
 * nothing and the next one retries (G11). The next check is set before the request goes out, so a stalled request never
 * stops the rhythm (lib/public-tournament-client.ts never joins one older than 15 seconds).
 */
import { useEffect, useRef } from 'react';
import { fetchPublicTournamentData } from '@/lib/public-tournament-client';
import { tournamentCheckMs } from '@/lib/public-score-check';
import { tournamentToday } from '@/lib/timezone';
import type {
  PublicTournamentPageData,
  PublicTournamentSection,
} from '@/lib/public-tournament-data';

type Listener = (data: PublicTournamentPageData) => void;

interface SharedCheck {
  orgSlug: string;
  tournamentSlug: string;
  section: PublicTournamentSection;
  listeners: Set<Listener>;
  timer: ReturnType<typeof setTimeout> | null;
  /** The wait before the next check, set by the last answer (`tournamentCheckMs`); null once the event is over. */
  paceMs: number | null;
  /** Requests sent, and the newest one whose answer was handed out: an older answer arriving late is dropped. */
  sent: number;
  delivered: number;
  onVisibility: () => void;
}

/** The tab's running checks, one per tournament section (exported for the tests only). */
export const sharedChecks = new Map<string, SharedCheck>();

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
  if (!schedule(check)) return;
  const sent = ++check.sent;
  let data: PublicTournamentPageData | null;
  try {
    data = await fetchPublicTournamentData(check.orgSlug, check.tournamentSlug, check.section);
  } catch {
    return; /* transient network failure — the next check retries (G11: a failed check says nothing) */
  }
  // A stalled request answering after a newer one never puts an older score back on the page (Stage 6C /review).
  if (!data || sent < check.delivered) return;
  check.delivered = sent;
  // …and set again from the answer, which decides the pace (live, between games, before the event, over).
  check.paceMs = tournamentCheckMs(data, tournamentToday());
  schedule(check);
  // One part failing on an answer never starves the others of it (they used to own separate timers).
  for (const listener of [...check.listeners]) {
    try { listener(data); } catch (error) { console.error('[public score check] a part failed on an answer', error); }
  }
}

/** Join the tab's one check for a tournament section; returns the leave. */
export function subscribePublicTournamentCheck(
  orgSlug: string,
  tournamentSlug: string,
  section: PublicTournamentSection,
  listener: Listener,
): () => void {
  const key = `${orgSlug}\n${tournamentSlug}\n${section}`;
  const check: SharedCheck = sharedChecks.get(key) ?? {
    orgSlug, tournamentSlug, section, listeners: new Set(), timer: null,
    // No answer yet: the first check comes at the live pace, and its answer sets the pace from then on.
    paceMs: tournamentCheckMs(null, tournamentToday()), sent: 0, delivered: 0,
    // Back in view: one catch-up check at once, then the rhythm. Hidden: the timer stops.
    onVisibility: () => { if (document.visibilityState === 'visible') void run(check); else schedule(check); },
  };
  if (!sharedChecks.has(key)) {
    sharedChecks.set(key, check);
    document.addEventListener('visibilitychange', check.onVisibility);
  }
  check.listeners.add(listener);
  if (check.timer === null) schedule(check);
  return () => {
    check.listeners.delete(listener);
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
}

export function usePublicTournamentLive({
  orgSlug,
  tournamentSlug,
  section,
  enabled,
  onData,
}: Options): void {
  // Keep the latest callback in a ref so joining the check doesn't reset on every render (onData is typically an inline
  // closure).
  const onDataRef = useRef(onData);
  useEffect(() => {
    onDataRef.current = onData;
  }, [onData]);

  useEffect(() => {
    if (!enabled || !orgSlug || !tournamentSlug) return;
    return subscribePublicTournamentCheck(orgSlug, tournamentSlug, section, data => onDataRef.current(data));
  }, [orgSlug, tournamentSlug, section, enabled]);
}

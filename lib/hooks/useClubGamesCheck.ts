'use client';
/**
 * lib/hooks/useClubGamesCheck.ts — THE CHECK on a club's game day (Club Website Stage 1, G6, owner 2026-11-25; every 15
 * seconds since Stage 6C, the one rhythm in lib/public-score-check.ts).
 * The club home's games part and the house league schedule, standings and season page call it; each decides what to do
 * with the answer (the home redraws its bands; a house league page asks the server for a fresh render only when its
 * season's games changed).
 *
 * The rhythm is the game-day screens' own (`useVisiblePoll`): every `LIVE_MS` while the tab is visible, at once when it
 * comes back, never while hidden. What this adds is WHEN: only from half an hour before the day's first game to the end
 * of the last game's window, held open while a game of the day still owes its result (S7; the window comes with each
 * answer) (`isGameDayCheckOn`), and past the close only until the page has seen an answer made after it,
 * so a game whose window just ended stops reading as live (even through an answer the edge held, or a tab hidden through
 * the close). A day with no window never checks, except once when the club day turns (`today`). A check gives up after
 * 30 seconds, so a hung one cannot stop the rest. A failed check is swallowed (G11: it says nothing and the page
 * keeps what it shows). It fetches the games-only check (`/api/public/club-games/{club}`), never the page.
 *
 * It answers how many checks in a row have failed (a null read), back to 0 on the first good one: the club home's
 * freshness line turns amber from the second (loose ends ask 7, ruled 2026-12-21, lib/public-freshness.ts).
 */
import { useEffect, useRef, useState } from 'react';
import type { ClubGamesRead } from '@/lib/club-games-read';
import { isGameDayCheckOn } from '@/lib/club-game-live';
import { useVisiblePoll } from '@/lib/hooks/useVisiblePoll';
import { addCalendarDays, zonedWallClockToUtc } from '@/lib/timezone';
import { LIVE_MS } from '@/lib/public-score-check';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';

/** How long one check waits for an answer before it gives up: two ticks of the one rhythm (30 seconds). */
export const CHECK_GIVES_UP_MS = 2 * LIVE_MS;

/** The instant the club day after `today` starts (club time: the club's own zone, Eastern until it names one). */
export function nextClubDayMs(today: string, timeZone?: string): number | null {
  const iso = zonedWallClockToUtc(addCalendarDays(today, 1), '00:00', timeZone);
  return iso ? Date.parse(iso) : null;
}

/** One check, or null when it failed (the caller says nothing about a failure, G11). The club is in the path and the
 *  address takes no query: the route refuses one. */
export async function fetchClubGames(orgSlug: string): Promise<ClubGamesRead | null> {
  try {
    // A check that never answers must not hold every later one: it gives up after 30 seconds (two skipped ticks at most:
    // the busy flag below never lets two overlap). It was 15, the tick itself, so a host slower than that never landed a
    // single answer (Club Website loose ends, plan §9 3912 part 3, 2026-12-21).
    const res = await fetch(`/api/public/club-games/${encodeURIComponent(orgSlug)}`, {
      headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(CHECK_GIVES_UP_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as ClubGamesRead;
  } catch {
    return null;
  }
}

export function useClubGamesCheck({ orgSlug, window: checkWindow, since, today, onRead }: {
  orgSlug: string;
  /** When to check today (instants), or null — never. */
  window: { from: string; to: string } | null;
  /** When what the page shows was read (an instant): the page's own render, or the read it was drawn from. */
  since: string;
  /** The club day the page shows (`ClubGamesRead.today`). Given, the page reads once when the next club day starts, so a
   *  tab left open past midnight stops calling yesterday "Today" (plan §9 3912 part 3 and 4010) — on a day with no games
   *  too, and on coming back to a tab hidden through midnight. */
  today?: string;
  onRead: (read: ClubGamesRead) => void;
}): { failures: number } {
  const busy = useRef(false);
  const [failures, setFailures] = useState(0);
  const mounted = useRef(true);
  const seenAsOf = useRef(Date.parse(since));
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const zone = useOrgTimeZone();
  const turnMs = today ? nextClubDayMs(today, zone) : null;
  useVisiblePoll(async () => {
    if (busy.current) return;
    const now = Date.now();
    // The club day turned since the page's read: one read for the new day (its answer brings the new day's window).
    const dayTurned = turnMs !== null && now >= turnMs && seenAsOf.current < turnMs;
    if (!checkWindow && !dayTurned) return;
    const toMs = checkWindow ? Date.parse(checkWindow.to) : 0;
    // Inside the window, every tick; past its close, until the page has seen an answer made AFTER the close — so the last
    // game's "live" turns over even when the closing check met an answer the edge held from before it, or the tab was
    // hidden through the close. Then never again today.
    const open = dayTurned || (!!checkWindow
      && (isGameDayCheckOn({ fromMs: Date.parse(checkWindow.from), toMs }, now) || (now >= toMs && seenAsOf.current < toMs)));
    if (!open) return;
    busy.current = true;
    const read = await fetchClubGames(orgSlug);
    busy.current = false;
    if (!mounted.current) return;
    if (!read) { setFailures(count => count + 1); return; }
    setFailures(0);
    seenAsOf.current = Math.max(seenAsOf.current, Date.parse(read.asOf));
    onRead(read);
  }, { enabled: !!checkWindow || turnMs !== null });
  return { failures };
}

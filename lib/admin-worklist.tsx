'use client';

/**
 * Admin nav worklist counts (B5).
 *
 * Fetches the lightweight "needs-you" counts for the current tournament and
 * shares them shell-wide so the sidebar + bottom-nav can badge their items
 * (Teams = pending registrations, Results = games to finalize). Refreshes on
 * tournament switch, on a timer, and on window focus. Counts are non-critical —
 * failures are swallowed so the nav never breaks.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useOrg } from '@/lib/org-context';
import { useTournament } from '@/lib/tournament-context';

/** Counts keyed by tournament nav-item key (e.g. 'registrations', 'results'). */
export type WorklistCounts = Record<string, number>;

const WorklistContext = createContext<WorklistCounts>({});

const REFRESH_MS = 90_000;
/** A window focus this soon after the last answer asks nothing (Lighter page loads 4a): switching tabs and back re-asked every
 *  time. The first read and the 90-second timer are unchanged. */
const FOCUS_QUIET_MS = 30_000;

export function AdminWorklistProvider({ children }: { children: ReactNode }) {
  const { currentOrg, canOpen } = useOrg();
  const { currentTournament } = useTournament();
  const [counts, setCounts] = useState<WorklistCounts>({});

  const tournamentId = currentTournament?.id;
  const orgSlug = currentOrg?.slug;
  // Ask only when the person can open tournaments. The route answers 403 to everyone else, and
  // this provider wraps the WHOLE admin shell on a 90-second timer, so a club treasurer fired a
  // refused request on every page load (Club Tier Stage 0 probe). Same gate the route applies.
  const canOpenTournaments = canOpen('module_tournaments');

  /** True when the server answered. */
  const fetchCounts = useCallback(async (): Promise<boolean> => {
    if (!tournamentId || !orgSlug || !canOpenTournaments) {
      setCounts({});
      return false;
    }
    try {
      const res = await fetch(
        `/api/admin/tournament-worklist?tournamentId=${encodeURIComponent(tournamentId)}&orgSlug=${encodeURIComponent(orgSlug)}`,
      );
      if (!res.ok) return false;
      const data = await res.json();
      setCounts({
        registrations: Number(data.registrations) || 0,
        results: Number(data.results) || 0,
      });
      return true;
    } catch {
      /* nav counts are non-critical — ignore */
      return false;
    }
  }, [tournamentId, orgSlug, canOpenTournaments]);

  useEffect(() => {
    let lastAnswer = 0;
    const ask = () => { void fetchCounts().then(ok => { if (ok) lastAnswer = Date.now(); }); };
    ask();
    const interval = window.setInterval(ask, REFRESH_MS);
    const onFocus = () => { if (Date.now() - lastAnswer >= FOCUS_QUIET_MS) ask(); };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchCounts]);

  return <WorklistContext.Provider value={counts}>{children}</WorklistContext.Provider>;
}

export function useAdminWorklist(): WorklistCounts {
  return useContext(WorklistContext);
}

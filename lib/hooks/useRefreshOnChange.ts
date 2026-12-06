'use client';
/**
 * lib/hooks/useRefreshOnChange.ts — keeps a page the server draws whole current (Club Website Stage 6C): it joins the
 * tab's one schedule check (`usePublicTournamentLive`, on the one rhythm in lib/public-score-check.ts) and asks the server
 * for a fresh render — `router.refresh()` — only when `sign` of the answer differs from what the page shows. The first
 * check is compared with the page itself (`initialSignature`, the server's signature of what it drew), so nothing that
 * landed in between is missed and an unchanged page is never re-read. The game page (GameDetailLiveRefresher) and the
 * Overview and Champions recap (TournamentScoresRefresher) use it; each says only what its page shows.
 */
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { usePublicTournamentLive } from '@/lib/hooks/usePublicTournamentLive';
import type { PublicTournamentPageData } from '@/lib/public-tournament-data';

export function useRefreshOnChange({ orgSlug, tournamentSlug, enabled, initialSignature, sign }: {
  orgSlug: string;
  tournamentSlug: string;
  /** Only while the event is on (isTournamentInProgress). */
  enabled: boolean;
  /** `sign` of what the server drew this page from. */
  initialSignature: string;
  sign: (data: PublicTournamentPageData) => string;
}): void {
  const router = useRouter();
  const signatureRef = useRef(initialSignature);
  useEffect(() => {
    signatureRef.current = initialSignature;
  }, [initialSignature]);

  usePublicTournamentLive({
    orgSlug,
    tournamentSlug,
    section: 'schedule-preview',
    enabled,
    onData: data => {
      const signature = sign(data);
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        router.refresh();
      }
    },
  });
}

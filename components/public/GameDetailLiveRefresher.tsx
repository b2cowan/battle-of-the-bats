'use client';
/**
 * components/public/GameDetailLiveRefresher.tsx
 * Keeps the server-rendered game-detail page live without duplicating its UI: re-renders it (`useRefreshOnChange`, the
 * tab's one schedule check — the same check the dock and the results strip share, Club Website Stage 6C) only when this
 * game's signature changes (score, state — incl. kickoff and the end of the live window — its day, time, place or teams,
 * the game its winner plays next, or the game being withheld/deleted). Renders nothing. (Stage 8 Part 3b deleted the old game page and, with it, the score-only mode.)
 */
import { useRefreshOnChange } from '@/lib/hooks/useRefreshOnChange';
import { publicGamePageSignature } from '@/lib/public-game-detail';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';

interface Props {
  orgSlug: string;
  tournamentSlug: string;
  gameId: string;
  /** `publicGamePageSignature` of the game, computed server-side at render time. */
  initialSignature: string;
  /** Gate — only check while the tournament is in progress. */
  enabled: boolean;
  /** The event's finalization rule — the signature's state depends on it. */
  requireFinalization: boolean;
}

export default function GameDetailLiveRefresher({ orgSlug, tournamentSlug, gameId, initialSignature, enabled, requireFinalization }: Props) {
  // The club's clock, as the server signed the page (the game's state turns at its own start, in the club's zone).
  const zone = useOrgTimeZone();
  useRefreshOnChange({
    orgSlug, tournamentSlug, enabled, initialSignature,
    sign: data => publicGamePageSignature(data.games, gameId, requireFinalization, undefined, zone),
  });
  return null;
}

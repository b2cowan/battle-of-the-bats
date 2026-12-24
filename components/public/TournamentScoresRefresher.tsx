'use client';
/**
 * components/public/TournamentScoresRefresher.tsx — THE REFRESH for a tournament page the server draws whole (Club Website
 * Stage 6C, S10, owner 2026-12-05): the Overview ("Live now / Latest results") and the Champions recap, which used to
 * show what was true when they were opened and never changed. It draws nothing.
 *
 * It re-renders the page only when the games it shows changed (`publicScoresSignature`: a score, a Final, a game turning
 * live, a slot filled, a reschedule) — the recap only on a playoff game — through the shared `useRefreshOnChange`, the
 * game page's refresher too. The server signs its own read the same way (`serverScoresSignature`).
 */
import { useRefreshOnChange } from '@/lib/hooks/useRefreshOnChange';
import { publicScoresSignature, type ScoresScope } from '@/lib/public-game-detail';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';

export default function TournamentScoresRefresher({ orgSlug, tournamentSlug, initialSignature, requireFinalization, scope = 'all' }: {
  orgSlug: string;
  tournamentSlug: string;
  /** `serverScoresSignature` of the games the server drew this page from. */
  initialSignature: string;
  requireFinalization: boolean;
  scope?: ScoresScope;
}) {
  // Mounted only while the event is on (the page asks isTournamentInProgress), so it is always enabled.
  // The club's clock, as the server signed the page.
  const zone = useOrgTimeZone();
  useRefreshOnChange({
    orgSlug, tournamentSlug, enabled: true, initialSignature,
    sign: data => publicScoresSignature(data.games ?? [], requireFinalization, scope, undefined, zone),
  });
  return null;
}

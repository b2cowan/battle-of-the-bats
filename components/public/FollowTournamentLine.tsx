'use client';
/**
 * "Follow this tournament" on the frame Overview (Public tournament pages Stage 2 Part 2). Owner, 2026-10-28: following
 * lives in the installed app only, never in a browser (phone or desk); the Overview carries the tournament's follow and
 * nothing else (no follow-a-team line, no star in the band — a team is followed on its own page). So this line is drawn
 * only in the app's display mode, decided as the page first draws (`.appOnly`, the band's own `browserOnly` rule turned
 * round), and is absent on a club's own address (no signed-in visitors there).
 *
 * The follow itself is today's strip's (lib/hooks/useTournamentFollowToggle.ts): instant, on the device, mirrored to the
 * account; one quiet note after the first follow for a signed-out visitor.
 */
import { useTournamentFollowToggle } from '@/lib/hooks/useTournamentFollowToggle';
import { useStandalonePWA } from '@/lib/device';
import FollowRow from './FollowRow';
import FollowSignInNote from './FollowSignInNote';
import { hideOnClubOwnHost } from './hideOnClubOwnHost';
import styles from './PublicParts.module.css';

function FollowTournamentLine({ orgSlug, tournamentSlug, tournamentName }: { orgSlug: string; tournamentSlug: string; tournamentName: string }) {
  const { following, saving, showNudge, toggle, dismissNudge } = useTournamentFollowToggle(orgSlug, tournamentSlug, tournamentName, useStandalonePWA());
  return (
    <div className={`${styles.appOnly} ${styles.followCard}`}>
      <FollowRow name={following ? 'Following this tournament' : 'Follow this tournament'} says="Its games show on your Home and Scores."
        followed={following} saving={saving} onToggle={toggle} />
      {showNudge && <FollowSignInNote onDismiss={dismissNudge} />}
    </div>
  );
}

export default hideOnClubOwnHost(FollowTournamentLine);

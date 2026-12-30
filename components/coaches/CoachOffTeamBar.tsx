'use client';

/**
 * THE PHONE'S TOP BAR ON THE PORTAL'S OFF-TEAM PAGES: Notifications, Plan & billing and Join a club (Staff on a phone P4, owner
 * 2026-12-24; Session S1-C). Until then a phone had no bar there, so each page headed itself. The shared recipe (`PageBar`) on
 * the team bar's own ground (`.teamHeader`: pinned, 53px, nothing above 900, where the strip names the page).
 *
 *   - THE NAME is the strip's answer (`useCoachDeskTitle`): this page's, or a tapped tab's while its screen is on its way.
 *   - NO SMALL LINE: the page is the workspace's, not a team's, as the strip draws no team facts here.
 *   - NO ARROW: nothing sits above these pages (owner 2026-09-25), except back to Today for someone who came from there.
 *   - THE "?" LAST: whatever the page published; Plan & billing's is not offered inside the store app (`hideInApp`).
 *
 * Mounted by `CoachesChrome` as the first child of `<main>` (the pin and the full-bleed margins are measured against it).
 */
import { usePathname } from 'next/navigation';
import PageBar from '@/components/shared/PageBar';
import { OFF_TEAM_HOLD_MS } from '@/lib/coach-off-team-pages';
import { TODAY_BACK, useArrowToToday } from '@/lib/from-today';
import { useCoachDeskTitle } from './CoachDeskTitle';
import { CoachPageHelpSlot } from './CoachPageHelpSlot';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

export default function CoachOffTeamBar({ name }: { name: string }) {
  const { title, offTeam } = useCoachDeskTitle();
  const toToday = useArrowToToday(usePathname() ?? '');
  return (
    <header data-tap-top="" role="banner" tabIndex={-1} className={`${styles.teamHeader} ${styles.offTeamBar}`}>
      <PageBar
        marker="data-coach-off-team-bar"
        name={title?.kind === 'name' ? title.name : offTeam ?? name}
        back={toToday ? TODAY_BACK : null}
        action={<CoachPageHelpSlot reserve holdMs={OFF_TEAM_HOLD_MS} />}
      />
    </header>
  );
}

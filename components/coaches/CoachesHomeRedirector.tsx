'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { Users } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useCoaches } from '@/lib/coaches-context';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { coachLandingPath, readStoredLastTeam, rememberLastTeam } from '@/lib/coach-last-team';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * The coaches home's BROWSER fallback (Lighter page loads 4a, Ask 5): the server page sends a coach on by itself once the
 * last-team cookie exists. Until then — every coach right after the release, and any browser that has cleared its cookies —
 * this is today's redirector: it reads the browser's own copy of the last team, writes the cookie from it (only when the team
 * is still theirs), and goes on by the same rule (`coachLandingPath`). Only a coach with no teams at all sees a page here (the
 * honest empty state below).
 */
export default function CoachesHomeRedirector({ orgSlug }: { orgSlug: string }) {
  const { currentOrg } = useOrg();
  const { assignments, closedAssignments, loading } = useCoaches();
  const searchParams = useSearchParams();
  const router = useRouter();
  const isTeamWorkspace = isTeamWorkspaceOrg(currentOrg);
  const checkoutSucceeded = searchParams.get('success') === '1';

  useEffect(() => {
    if (loading) return;
    const lastId = readStoredLastTeam(orgSlug);
    const target = coachLandingPath(orgSlug, lastId, assignments, closedAssignments, checkoutSucceeded);
    if (!target) return; // empty state renders
    if (lastId && [...assignments, ...closedAssignments].some(a => a.teamId === lastId)) rememberLastTeam(orgSlug, lastId);
    router.replace(target);
  }, [loading, assignments, closedAssignments, orgSlug, checkoutSucceeded, router]);

  if (loading) return <div className={styles.loadingState}>Loading teams…</div>;

  if (assignments.length === 0 && closedAssignments.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyState}>
          <Users size={32} style={{ opacity: 0.25, marginBottom: '0.75rem' }} />
          <p className={styles.emptyStateTitle}>No team assignments yet</p>
          <p className={styles.emptyStateSub}>
            {isTeamWorkspace
              ? 'Your Coaches Portal exists, but your coach assignment is not active yet.'
              : "You'll appear here once your org admin assigns you to a team."}
          </p>
        </div>
      </div>
    );
  }

  return <div className={styles.loadingState}>Loading your portal…</div>;
}

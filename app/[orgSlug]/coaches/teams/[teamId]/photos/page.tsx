'use client';
import { use } from 'react';
import { useCoaches, useCoachSeasonPage } from '@/lib/coaches-context';
import CoachTeamPhotos from '@/components/coaches/photos/CoachTeamPhotos';
import styles from '../../../coaches.module.css';

/**
 * The team's Photos page (Club Website Stage 3, Session 3D; drawing tab 5). Reached from the "Photos" row in "Your team at
 * a glance", not the nav. Live season only: a closed season never renders it (the team layout's season gate).
 */
export default function TeamPhotosPage({ params: paramsPromise }: { params: Promise<{ orgSlug: string; teamId: string }> }) {
  const params = use(paramsPromise);
  const { loading } = useCoaches();
  const page = useCoachSeasonPage(params.orgSlug, params.teamId);
  if (loading) return <div className={styles.loadingState}>Loading photos…</div>;
  if (!page.hasAccess) {
    return (
      <div className={styles.notAssigned}>
        <h2>Team not found</h2>
        <p>You are not assigned to this team.</p>
      </div>
    );
  }
  return <CoachTeamPhotos orgSlug={params.orgSlug} teamId={params.teamId} teamName={page.teamName} teamBase={page.teamBase} />;
}

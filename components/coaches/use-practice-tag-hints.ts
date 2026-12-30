'use client';
import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useCoachSeasonPage } from '@/lib/coaches-context';
import { practiceTagHints } from '@/lib/practice-tag-examples';

/**
 * The empty tag boxes' hints for the team on screen (Practice plans Stage 1, ruling 18). The team comes from the address,
 * so a box three components down does not need the sport threaded to it.
 */
export function usePracticeTagHints() {
  const { orgSlug = '', teamId = '' } = useParams<{ orgSlug?: string; teamId?: string }>() ?? {};
  const sport = useCoachSeasonPage(orgSlug, teamId).teamSport;
  return useMemo(() => practiceTagHints(sport), [sport]);
}

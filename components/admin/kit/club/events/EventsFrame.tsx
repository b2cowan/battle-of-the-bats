'use client';
/**
 * EVENTS IS A PLACE (Board Ready Stage 5, Part 1; round 1 ask 1): the pinned bar names it from the address first
 * (`useClubPlaceAt`), so the bar's first paint is this frame's. One page, so no tab row (N11; Sign-ups joins as a tab only once a
 * camp or clinic exists). One event is a RECORD page: the bar names it ("← Events │ name"), so this frame draws nothing over it
 * and the event titles the tab.
 */
import type { ReactNode } from 'react';
import { usePageTitle } from '@/lib/usePageTitle';
import { markTabs, useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { EVENTS_SEGMENT, EVENTS_SIGNUPS_SEGMENT } from '@/lib/admin-kit-nav';
import { CAMP_SIGNUP_WORDS } from '@/lib/club-camp-signup';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import PlaceFrame from '../PlaceFrame';
import { useClubBrief } from '../ClubBriefProvider';
import { WaitingCount } from '../money/MoneyKit';

export default function EventsFrame({ children }: { children: ReactNode }) {
  const place = useClubPlaceAt();
  const waiting = useClubBrief().brief?.counts.campSignups ?? 0;
  const list = place?.key === EVENTS_SEGMENT;
  usePageTitle(list ? W.place : null);
  if (!place || !list) return <>{children}</>;
  // The Sign-ups tab wears the camp sign-ups waiting for review, the sidebar's Events number (owner 2026-12-21).
  const tabs = markTabs(place.tabs, id => (id === EVENTS_SIGNUPS_SEGMENT && waiting > 0
    ? <WaitingCount n={waiting} label={CAMP_SIGNUP_WORDS.list.campToReview(waiting)} /> : null));
  return <PlaceFrame place={{ ...place, tabs }}>{children}</PlaceFrame>;
}

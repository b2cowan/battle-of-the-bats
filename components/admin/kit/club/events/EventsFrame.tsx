'use client';
/**
 * EVENTS IS A PLACE (Board Ready Stage 5, Part 1; round 1 ask 1): the pinned bar names it from the address first
 * (`useClubPlaceAt`), so the bar's first paint is this frame's. One page, so no tab row (N11; Sign-ups joins as a tab only once a
 * camp or clinic exists). One event is a RECORD page: the bar names it ("← Events │ name"), so this frame draws nothing over it
 * and the event titles the tab.
 */
import type { ReactNode } from 'react';
import { usePageTitle } from '@/lib/usePageTitle';
import { useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { EVENTS_SEGMENT } from '@/lib/admin-kit-nav';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import PlaceFrame from '../PlaceFrame';

export default function EventsFrame({ children }: { children: ReactNode }) {
  const place = useClubPlaceAt();
  const list = place?.key === EVENTS_SEGMENT;
  usePageTitle(list ? W.place : null);
  if (!place || !list) return <>{children}</>;
  return <PlaceFrame place={place}>{children}</PlaceFrame>;
}

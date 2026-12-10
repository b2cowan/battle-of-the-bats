'use client';
/**
 * PEOPLE IS A PLACE (Board Ready Stage 3, ruling 3): the pinned bar names it and draws its tabs (`peopleTabs`) from the address
 * first (`useClubPlaceAt`). Duplicates is shown only while a question is open, wearing its amber count (the club brief's one
 * number, the rail row's too), or while it is the page on screen. One person is a RECORD page: the bar names it ("← People │
 * name", no tab row), so this frame draws nothing over it.
 */
import type { ReactNode } from 'react';
import { usePageTitle } from '@/lib/usePageTitle';
import { markTabs, useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { PEOPLE_SEGMENT, type PeopleTabId } from '@/lib/admin-kit-nav';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { useClubBrief } from '../ClubBriefProvider';
import { WaitingCount } from '../money/MoneyKit';
import PlaceFrame from '../PlaceFrame';

export default function PeopleFrame({ children }: { children: ReactNode }) {
  const { brief } = useClubBrief();
  const waiting = brief?.counts.peopleDuplicates ?? 0;
  const place = useClubPlaceAt();
  const tab = place?.key === PEOPLE_SEGMENT ? (place.activeId as PeopleTabId) : null;
  // dot-join-ok: the browser tab's "tab · place" title, the house form (Sponsorships' frame).
  usePageTitle(!tab ? null : tab === 'people' ? W.place : `${W.tabs[tab]} · ${W.place}`);
  if (!place || !tab) return <>{children}</>;
  const shown = place.tabs.filter(t => t.id !== 'duplicates' || waiting > 0 || tab === 'duplicates');
  const tabs = markTabs(shown, id => (id === 'duplicates' && waiting > 0 ? <WaitingCount n={waiting} /> : null));
  return <PlaceFrame place={{ ...place, tabs }}>{children}</PlaceFrame>;
}

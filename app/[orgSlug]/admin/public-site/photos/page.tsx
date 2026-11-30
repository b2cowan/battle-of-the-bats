'use client';
/**
 * PUBLIC SITE › PHOTOS (Club Website Stage 3, Session 3E; the Stage 3 drawing's tab 6): the second tab of the Public site page,
 * beside Site editor, the way Families has Duplicates. Owners, admins and the News and Photos holder, behind the photo switch:
 * the club brief says so exactly where the routes open it, so anyone else is sent to
 * the Public site (the editor, or its own refusal) rather than draw a tab that would only fail to load.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import LoadingState from '@/components/shared/LoadingState';
import { markTabs, useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { useClubBrief, useSitePhotos } from '@/components/admin/kit/club/ClubBriefProvider';
import { WaitingCount } from '@/components/admin/kit/club/money/MoneyKit';
import PlaceFrame from '@/components/admin/kit/club/PlaceFrame';
import ClubPhotos from '@/components/admin/kit/club/photos/ClubPhotos';
import { LoadFailed } from '@/components/admin/kit/club/RepKit';
import { CLUB_PHOTO_WORDS as W } from '@/lib/club-photo-words';

export default function PublicSitePhotosPage() {
  const router = useRouter();
  const { currentOrg } = useOrg();
  const { brief, status, reload } = useClubBrief();
  const place = useClubPlaceAt();
  const opens = useSitePhotos();
  const count = brief?.counts.clubPhotos ?? 0;
  // dot-join-ok: the browser tab's title, tab then place, as Families names its own
  usePageTitle(opens ? `${W.photosTab} · Public site` : null);

  // Only an answered brief turns someone away: a failed one says so, with a retry.
  useEffect(() => {
    if (status === 'ready' && !opens && currentOrg) router.replace(`/${currentOrg.slug}/admin/public-site`);
  }, [status, opens, currentOrg, router]);

  if (status === 'error' && !opens) return <LoadFailed title={W.loadFailed} onRetry={reload} />;
  if (!currentOrg || !opens || !place || place.key !== 'public-site') return <LoadingState label={W.photosLoading} />;
  const tabs = markTabs(place.tabs, id => (id === 'photos' && count > 0 ? <WaitingCount n={count} /> : null));
  return (
    <PlaceFrame place={{ ...place, tabs }}>
      <ClubPhotos orgSlug={currentOrg.slug} />
    </PlaceFrame>
  );
}

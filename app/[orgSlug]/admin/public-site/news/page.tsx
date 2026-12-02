'use client';
/**
 * PUBLIC SITE › NEWS (Club Website Stage 4, Session 4B; the Stage 4 drawing's tabs 6–8): the middle tab of the Public site page,
 * between Site editor and Photos. Owners, admins and the News and Photos holder (N16) — exactly the Photos tab's people, behind
 * the same door, so the club brief's `sitePhotos` answers who sees it. Its tab count is the wins waiting in Ready to post.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import LoadingState from '@/components/shared/LoadingState';
import { markTabs, useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { useClubBrief, useSitePhotos } from '@/components/admin/kit/club/ClubBriefProvider';
import { siteTabMarks } from '@/components/admin/kit/club/site-tab-marks';
import PlaceFrame from '@/components/admin/kit/club/PlaceFrame';
import ClubNews from '@/components/admin/kit/club/news/ClubNews';
import { LoadFailed } from '@/components/admin/kit/club/RepKit';
import { NEWS_CLUB_WORDS as W } from '@/lib/club-news-words';

export default function PublicSiteNewsPage() {
  const router = useRouter();
  const { currentOrg } = useOrg();
  const { brief, status, reload } = useClubBrief();
  const place = useClubPlaceAt();
  const opens = useSitePhotos();
  // dot-join-ok: the browser tab's title, tab then place, as Photos names its own
  usePageTitle(opens ? 'News · Public site' : null);

  // Only an answered brief turns someone away: a failed one says so, with a retry.
  useEffect(() => {
    if (status === 'ready' && !opens && currentOrg) router.replace(`/${currentOrg.slug}/admin/public-site`);
  }, [status, opens, currentOrg, router]);

  if (status === 'error' && !opens) return <LoadFailed title={W.loadFailed} onRetry={reload} />;
  if (!currentOrg || !opens || !place || place.key !== 'public-site') return <LoadingState label={W.loading} />;
  const tabs = markTabs(place.tabs, siteTabMarks(brief));
  return (
    <PlaceFrame place={{ ...place, tabs }}>
      <ClubNews orgSlug={currentOrg.slug} club={currentOrg.name} onChanged={reload} />
    </PlaceFrame>
  );
}

'use client';
/**
 * PUBLIC SITE › TROPHY CASE (Club Website Stage 8, Session 8A; the Stage 8 drawing's tabs 7–8): the last tab of the Public site
 * page, after Photos. Owners and club admins who open the club's site (`mayKeepTrophyCase`, the route's own door). Nothing on
 * it is public yet: the public page and the About row are Session 8C.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import LoadingState from '@/components/shared/LoadingState';
import { markTabs, useClubPlaceAt } from '@/components/admin/AdminBarPlace';
import { useClubBrief } from '@/components/admin/kit/club/ClubBriefProvider';
import { siteTabMarks } from '@/components/admin/kit/club/site-tab-marks';
import PlaceFrame from '@/components/admin/kit/club/PlaceFrame';
import TrophyCase from '@/components/admin/kit/club/trophies/TrophyCase';
import { mayKeepTrophyCase } from '@/lib/club-trophies-rules';
import { TROPHY_WORDS as W } from '@/lib/club-trophies-words';

export default function PublicSiteTrophyCasePage() {
  const router = useRouter();
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups, canOpen, loading } = useOrg();
  const { brief } = useClubBrief();
  const place = useClubPlaceAt();
  const opens = mayKeepTrophyCase({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups, opensSite: canOpen('module_public_site') });
  // dot-join-ok: the browser tab's title, tab then place, as News and Photos name their own
  usePageTitle(opens ? 'Trophy case · Public site' : null);

  useEffect(() => {
    if (!loading && currentOrg && userRole && !opens) router.replace(`/${currentOrg.slug}/admin/public-site`);
  }, [loading, currentOrg, userRole, opens, router]);

  if (!currentOrg || !opens || !place || place.key !== 'public-site') return <LoadingState label={W.loading} />;
  const tabs = markTabs(place.tabs, siteTabMarks(brief));
  return (
    <PlaceFrame place={{ ...place, tabs }}>
      <TrophyCase orgSlug={currentOrg.slug} />
    </PlaceFrame>
  );
}

import type { Metadata } from 'next';
import { getDirectoryListings, DIRECTORY_PAGE_SIZE } from '@/lib/directory';
import { knownDiscoverView, readDiscoverView, sameDiscoverView, type DiscoverView } from '@/lib/discover-view';
import DiscoverClient from './DiscoverClient';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';

// Server-render the directory so search engines (and the first paint) get real
// listings, not a client-only shell. Always fresh so newly-listed tournaments
// appear without waiting on a cache.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Browse Tournaments',
  description:
    'Discover youth and community sports tournaments across the FieldLogicHQ community — live scores, schedules, and standings, free to follow.',
  alternates: { canonical: `${SITE_URL}/discover` },
  openGraph: {
    title: 'Browse Tournaments',
    description:
      'Discover tournaments across the FieldLogicHQ community — live scores, schedules, and standings.',
    url: `${SITE_URL}/discover`,
    type: 'website',
  },
};

const firstPage = (view: DiscoverView) => getDirectoryListings({
  timeframe: view.show,
  sport: view.sport || undefined,
  province: view.region || undefined,
  limit: DIRECTORY_PAGE_SIZE,
  offset: 0,
});

export default async function DiscoverPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The view the address asks for (One app C3-B): upcoming and live unless it says otherwise. Filtering and paging are
  // taken over client-side from here.
  const asked = await searchParams;
  const said = readDiscoverView({ get: key => [asked[key]].flat()[0] ?? null });
  let initial = await firstPage(said);
  const view = knownDiscoverView(said, initial.facets);
  if (!sameDiscoverView(view, said)) initial = await firstPage(view);

  return <DiscoverClient initial={initial} served={view} />;
}

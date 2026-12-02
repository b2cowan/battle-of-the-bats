import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { resolvePublicClub } from '@/lib/public-club-page';
import { clubNewsAddress } from '@/lib/public-club-access';
import { clubPageMetadata } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';

export const dynamic = 'force-dynamic';

// The club's name alone, never indexed: the address forwards, there is no page here to find.
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return { ...(await clubPageMetadata(orgSlug, () => null)), robots: { index: false, follow: false } };
}

/**
 * /{club}/events — answered by the club's News page (Club Website Stage 4, E2: every public event is in its Coming up). Before
 * 4C it was the club site's page-not-found (an event travelled by its own link). A club without News (no public site in its
 * plan) still gets its page-not-found, in the club's frame (the club's question first, so a closed site is its refusal).
 */
export default async function ClubEventsAddress({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = await resolvePublicClub(orgSlug, 'news');
  if (!org || clubNewsAddress(org) === 'shortcut') {
    await resolvePublicClub(orgSlug, 'home');
    notFound();
  }
  redirect((await orgLinks(orgSlug))('/news'));
}

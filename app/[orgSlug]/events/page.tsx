import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolvePublicClub } from '@/lib/public-club-page';
import { clubPageMetadata } from '@/lib/club-page-meta';

export const dynamic = 'force-dynamic';

// The club's name alone, never indexed: there is no page here to find.
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return { ...(await clubPageMetadata(orgSlug, () => null)), robots: { index: false, follow: false } };
}

/**
 * /{club}/events — no list of events yet (Board Ready Stage 5 Part 3; an event travels by its own link until Club website
 * Stage 4's News gives it a row). Like any address the club site doesn't have, it is the club site's page-not-found, in the
 * club's frame (the club's question first, so a closed site is its refusal).
 */
export default async function ClubEventsAddress({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  await resolvePublicClub(orgSlug, 'home');
  notFound();
}

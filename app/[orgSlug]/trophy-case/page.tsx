import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { publicClubRefusal } from '@/lib/public-club-access';
import { clubPageMetadata } from '@/lib/club-page-meta';
import { orgLinks } from '@/lib/org-links';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { readPublicTrophyCase } from '@/lib/club-trophies-public';
import { medalCount, sinceYear } from '@/lib/club-trophies-public-rules';
import { TROPHY_PUBLIC_WORDS as W, caseDescription, casePlacingsLine } from '@/lib/club-trophies-words';
import ClubTrophyCase from '@/components/public/ClubTrophyCase';
import PublicPage from '@/components/public/PublicPage';
import kit from '@/components/public/ClubKit.module.css';

// No cache (/legal MUST 14): a trophy the club hides or removes is gone on the next visit.
export const dynamic = 'force-dynamic';

/** "Trophy case · Milton Bats": fixed words and the club's own share card, never a row's text or a post's photo (MUST 10). */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return clubPageMetadata(orgSlug, club => ({ name: W.title, description: caseDescription(club.name) }), { path: '/trophy-case' });
}

/**
 * THE CLUB'S TROPHY CASE (Club Website Stage 8, Session 8C-1; plan §7 T1, T5–T7, T20; the drawing's tabs 2 and 3).
 *
 * Its door is one row on About (T1), so it keeps About's back link. From the top: the headline titles (champions at provincial
 * and up, newest six), the club's record (the medal count and the titles per season, club level only, T7), then every placing,
 * opening on this season, banded by the event's level (T6). The club footer is the page's route to the club (/legal MUST 17): the
 * contact address with Copy and, when About lists who to contact, "Contacts and documents". The page adds no contact line of its
 * own, which only repeated the footer's (owner 2026-12-08, walk §641 call 1).
 *
 * Only what the club has on its site (`readPublicTrophyCase`, the one public reader). A club with no trophies has no page
 * (the drawing's tab 3): "not found", as About is with nothing to say. The title and description never carry a row's text
 * (/legal MUST 10), "all time" is never said (the case's first year is), and nothing names who added a row (MUST 13).
 * 8C-2 (T10): a trophy whose News post is on the site now ends in "Story", its link to the post (a chevron on a phone).
 */
export default async function ClubTrophyCasePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  await forwardToOwnAddress(orgSlug, '/trophy-case');
  // The one rule (Club Tier Stage 4a): the switch on, the club not cancelled, the plan carrying the public site.
  const org = await requirePublicClubPage(orgSlug, 'trophies');
  const href = await orgLinks(orgSlug);
  // 8C-2 (T10): a "Story" link only where the club's News page opens, and only to a post on the site now (checked live).
  const trophies = await readPublicTrophyCase(org.id, publicClubRefusal(org, 'news') ? undefined : postId => href(`/news/${postId}`));
  if (trophies.length === 0) notFound();
  const since = sinceYear(trophies)!;

  return (
    <PublicPage frame="club">
      <div>
        <Link href={href('/about')} className={kit.back}>← {W.backToAbout}</Link>
        {/* A page about one thing keeps its name at 24 (club round C4), its line under it, 8 px down. */}
        <div className={kit.nameBlock}>
          <h1 className={kit.pageName}>{W.title}</h1>
          <p className={kit.sub}>{casePlacingsLine(trophies.length, medalCount(trophies).champions, since)}</p>
        </div>
      </div>
      <ClubTrophyCase trophies={trophies} thisYear={Number(tournamentToday(undefined, orgTimeZone(org)).slice(0, 4))} since={since} />
    </PublicPage>
  );
}

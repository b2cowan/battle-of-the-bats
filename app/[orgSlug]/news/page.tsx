import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import Link from 'next/link';
import { clubNewsAddress, isPublicClubSiteOpen } from '@/lib/public-club-access';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { forwardClubShortcut } from '@/lib/club-shortcut';
import { orgLinks } from '@/lib/org-links';
import { clubPageMetadata, getClubBySlug, getClubSiteContent } from '@/lib/club-page-meta';
import { readClubNews } from '@/lib/club-news-server';
import { readNewsTournamentDoor } from '@/lib/club-news-door';
import { comingUpShows, newsPageCut, NEWS_PAGE_SIZE } from '@/lib/club-news-rules';
import { NEWS_PUBLIC_WORDS as W, NEWS_TAKE_DOWN_SUBJECT } from '@/lib/club-news-words';
import { usableContactEmail } from '@/lib/email-club-identity';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import PublicPage from '@/components/public/PublicPage';
import PublicSectionHead from '@/components/public/PublicSectionHead';
import { NewsComingUp, NewsPostCard, NewsTakeDownLine, NewsTournamentDoor } from '@/components/public/ClubNewsParts';
import kit from '@/components/public/ClubKit.module.css';
import parts from '@/components/public/PublicParts.module.css';
import styles from '@/components/public/ClubNews.module.css';

export const dynamic = 'force-dynamic';

/** "News · Kestrel Bay" — the club's share card (never a photo). An org whose `/news` is still the shortcut forwards before
 *  anything renders, so its title is never seen. */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return clubPageMetadata(orgSlug, () => W.tab, { path: '/news' });
}

/**
 * THE CLUB'S NEWS PAGE (Club Website Stage 4, Session 4C; drawing tab 4; N4, N5, N19, E2). Until 4C this address forwarded
 * to the running tournament's news by the tournament's "running" mark, else "not found". Now it is the club's page, always
 * (N4), so an old printed link or QR code lands somewhere true:
 *
 *   the door to a tournament playing TODAY (by its dates) → Coming up (every public event, soonest first; a cancelled one
 *   reads "Cancelled" until its day) → Latest news (ten at a time, "Show older news") → the parent's line, once.
 *
 * With nothing at all it is a real page ("No news yet." with a way home), never "not found". At a desk the shared split:
 * Latest news down the main column, the door and Coming up beside it; on a phone the door and Coming up come first.
 * An org whose plan carries no public site keeps the old shortcut (`clubNewsAddress`), like `/teams`.
 */
export default async function ClubNewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ shown?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const shownParam = (await searchParams).shown;
  const shown = typeof shownParam === 'string' ? Number(shownParam) : NEWS_PAGE_SIZE;
  await forwardToOwnAddress(orgSlug, `/news${typeof shownParam === 'string' ? `?shown=${encodeURIComponent(shownParam)}` : ''}`);

  // Wherever there is no club News page, the address stays the old shortcut (printed tournament links carry it): an org
  // whose plan carries no public site, and a club whose site is off (tournament pages stay up when it is, 2026-07-22).
  const probe = await getClubBySlug(orgSlug);
  if (!probe || clubNewsAddress(probe) === 'shortcut' || !isPublicClubSiteOpen(probe)) return forwardClubShortcut(orgSlug, 'news');

  // The one rule (Club Tier Stage 4a): News rides the public site (N20).
  const org = await requirePublicClubPage(orgSlug, 'news');
  const href = await orgLinks(orgSlug);
  const today = tournamentToday(undefined, orgTimeZone(org));
  const [news, door, email] = await Promise.all([
    readClubNews(org, today, href),
    readNewsTournamentDoor(org, today),
    // The parent's line's address: the request-cached public-site row the club frame already read (no second read).
    getClubSiteContent(org.id).then(c => usableContactEmail(c?.contactEmail)),
  ]);
  const { rows, more } = newsPageCut(news.posts, shown);
  const comingUp = news.comingUp.filter(e => comingUpShows(e, today)).map(e => ({
    key: e.id, href: e.pagePath ? href(e.pagePath) : null, title: e.name, when: e.when, cancelled: e.cancelled,
  }));
  const anyPhoto = rows.some(p => p.photos.length > 0);
  const nothing = !door && comingUp.length === 0 && rows.length === 0;

  return (
    <PublicPage frame="club">
      {/* The lit News tab names the page (C3), so the heading is for a screen reader. */}
      <h1 className={kit.srOnly}>{W.tab}</h1>
      {nothing ? (
        <section className={kit.section} aria-labelledby="news-empty">
          <PublicSectionHead id="news-empty" title={W.tab} />
          <div className={kit.list}>
            <p className={kit.cardText}>{W.empty}</p>
            <Link href={href('/')} className={kit.row}>
              <span className={kit.rowMain}><span className={kit.rowName}>{W.goHome}</span></span>
            </Link>
          </div>
        </section>
      ) : (
        <div className={parts.cols}>
          <section className={kit.section} aria-labelledby="latest-news">
            <PublicSectionHead id="latest-news" title={W.latest} />
            {rows.length > 0 ? (
              <div className={styles.cards}>
                {rows.map(p => <NewsPostCard key={p.id} post={p} href={href(`/news/${p.id}`)} today={today} />)}
                {more && (
                  <Link href={href(`/news?shown=${rows.length + NEWS_PAGE_SIZE}`)} scroll={false}
                    className={`${kit.btn} ${kit.btnSecondary} ${styles.more}`}>
                    {W.older}
                  </Link>
                )}
                {/* The parent's line, once under the list, while a photo shows on it (D2: none without an email). */}
                {anyPhoto && <NewsTakeDownLine club={org.name} email={email} subject={NEWS_TAKE_DOWN_SUBJECT} />}
              </div>
            ) : (
              <div className={kit.list}><p className={kit.cardText}>{door ? W.noClubNews : W.empty}</p></div>
            )}
          </section>
          {(door || comingUp.length > 0) && (
            <div className={styles.side}>
              {door && <NewsTournamentDoor name={door.name} href={href(door.path)} />}
              {comingUp.length > 0 && <NewsComingUp rows={comingUp} headingId="coming-up" />}
            </div>
          )}
        </div>
      )}
    </PublicPage>
  );
}

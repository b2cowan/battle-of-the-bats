import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { publicClubRefusal } from '@/lib/public-club-access';
import { orgLinks } from '@/lib/org-links';
import { clubPageMetadata, getClubBySlug, getClubSiteContent } from '@/lib/club-page-meta';
import { readClubNewsPost } from '@/lib/club-news-server';
import { NEWS_PHOTO_ALT, NEWS_PUBLIC_WORDS as W, NEWS_TAKE_DOWN_SUBJECT, newsDay, newsShareDescription } from '@/lib/club-news-words';
import { usableContactEmail } from '@/lib/email-club-identity';
import { photoSrc } from '@/lib/club-photos';
import { tournamentToday } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import PublicPage from '@/components/public/PublicPage';
import { NewsTakeDownLine, newsParagraphs } from '@/components/public/ClubNewsParts';
import kit from '@/components/public/ClubKit.module.css';
import parts from '@/components/public/PublicParts.module.css';
import styles from '@/components/public/ClubNews.module.css';

export const dynamic = 'force-dynamic';

/** The post, once per request (the page and its title both ask), through the one checked read. Null: no such public post
 *  here (a club whose site or plan shows no News, a draft, an unknown address). */
const readPost = cache(async (orgSlug: string, postId: string) => {
  const club = await getClubBySlug(orgSlug);
  if (!club || publicClubRefusal(club, 'news') || !isUuid(postId)) return null;
  const href = await orgLinks(orgSlug);
  return readClubNewsPost(club, tournamentToday(), href, postId);
});

/**
 * The tab and a shared link name the post by its headline, on the CLUB's share card: never a photo, and a fixed description
 * (a club's own words may name a player since the 2026-12-02 ruling, so they never go in a preview's description; /legal).
 * Never indexed: a post page and its photos are `noindex` (/legal's 4C build rule). A post that is down names nothing.
 */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string; postId: string }> }): Promise<Metadata> {
  const { orgSlug, postId } = await params;
  const meta = await clubPageMetadata(orgSlug, async club => {
    const found = await readPost(orgSlug, postId);
    return found && 'post' in found ? { name: found.post.headline, description: newsShareDescription(club.name) } : null;
  }, { path: `/news/${postId}` });
  return { ...meta, robots: { index: false, follow: true } };
}

/**
 * A POST'S OWN PAGE (Club Website Stage 4, Session 4C; drawing tab 5, tab 9's down state). The date, the headline, every
 * photo that may show NOW stacked in the club's order (no swiping), the words, the link (an automatic post's door inside the
 * site, or a club's own Instagram or Facebook post: a plain link, nothing loaded from Meta), the teams it is filed under,
 * and the parent's line under a post with a showing photo. No "edited" mark (N10); no share, like or comment.
 * A post that came down keeps its address: "This post is no longer on the site." with a door to News, never "not found".
 */
export default async function ClubNewsPostPage({ params }: { params: Promise<{ orgSlug: string; postId: string }> }) {
  const { orgSlug, postId } = await params;
  await forwardToOwnAddress(orgSlug, `/news/${postId}`);
  // The one rule (Club Tier Stage 4a): News rides the public site (N20).
  const org = await requirePublicClubPage(orgSlug, 'news');
  const found = await readPost(orgSlug, postId);
  if (!found) notFound();
  const href = await orgLinks(orgSlug);

  if (!('post' in found)) return (
    <PublicPage frame="club">
      <div className={`${styles.post} ${parts.prose}`}>
        <Link href={href('/news')} className={styles.back}>‹ {W.back}</Link>
        <h1 className={kit.srOnly}>{W.tab}</h1>
        <div className={kit.list}>
          <p className={kit.cardText}>{W.gone}</p>
          <Link href={href('/news')} className={kit.row}>
            <span className={kit.rowMain}><span className={kit.rowName}>{W.seeLatest}</span></span>
          </Link>
        </div>
      </div>
    </PublicPage>
  );

  const { post, teams } = found;
  const today = tournamentToday();
  const email = post.photos.length > 0 ? usableContactEmail((await getClubSiteContent(org.id))?.contactEmail) : null;
  const paragraphs = newsParagraphs(post);

  return (
    <PublicPage frame="club">
      <article className={`${styles.post} ${parts.prose}`}>
        <Link href={href('/news')} className={styles.back}>‹ {W.back}</Link>
        <p className={styles.postDay}>{newsDay(post.day, today)}</p>
        <h1 className={styles.postTitle}>{post.headline}</h1>
        {post.photos.length > 0 && (
          <div className={styles.photos}>
            {post.photos.map(ph => (
              // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer (it would keep a copy)
              <img key={ph.photoId} src={photoSrc(ph.photoId)} alt={NEWS_PHOTO_ALT} className={styles.photo} decoding="async" />
            ))}
          </div>
        )}
        {paragraphs.map((t, i) => <p key={i} className={styles.words}>{t}</p>)}
        {post.door && (
          <Link href={post.door.href} className={`${kit.btn} ${kit.btnPrimary} ${kit.btnPhoneFull}`}>{post.door.text}</Link>
        )}
        {post.link && (
          // A plain link to the club's own post: nothing is fetched or embedded; the words are ours, never Meta's.
          <a href={post.link.url} className={styles.out} target="_blank" rel="noopener noreferrer">{post.link.text} ↗</a>
        )}
        {teams.length > 0 && (
          <p className={styles.filed}>
            {W.filedUnder}
            {teams.map(t => <span key={t} className={styles.team}>{t}</span>)}
          </p>
        )}
        {post.photos.length > 0 && (
          <NewsTakeDownLine club={org.name} email={email} subject={NEWS_TAKE_DOWN_SUBJECT} />
        )}
      </article>
    </PublicPage>
  );
}

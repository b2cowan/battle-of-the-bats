import Link from 'next/link';
import kit from './ClubKit.module.css';
import PublicSectionHead from './PublicSectionHead';
import styles from './ClubNews.module.css';
import { NEWS_COUNT_FROM, NEWS_PUBLIC_WORDS as W, newsDay, newsPhotoCount } from '@/lib/club-news-words';
import { PUBLIC_PHOTO_WORDS as PW } from '@/lib/club-photo-words';
import { photoSrc } from '@/lib/club-photos';

/**
 * THE CLUB'S NEWS, THE PUBLIC PARTS (Club Website Stage 4, Session 4C; drawing CLUB_WEBSITE_STAGE4_DRAWINGS.html tabs 3–5, 9,
 * 10). Drawn only: every page reads the one checked list (lib/club-news-server.ts `readClubNews` / `readClubNewsPost`) and
 * hands these parts what to show, already cut (lib/club-news-rules.ts).
 *
 * ⚠ A photo is drawn ONLY from the post's `photos`, which are the ones the one photo rule lets show NOW, through the checked
 *   address (`photoSrc`), with a plain <img> (never the image optimizer: it would keep a copy). A held photo is never drawn
 *   and never counted (/legal).
 * ⚠ No share, follow, like or comment control; nothing loads from Meta (a club's own Instagram or Facebook post is a plain
 *   link on the post's page, never on a card).
 */

/** One row of the home's News part or a team page's News card: the whole row the door, no picture (N24). */
export interface NewsRow { key: string; href: string; title: string; sub: string | null }

/** The rows of the home's part and a team's card: one frame, hairlined rows, the chevron last (the club kit's list). */
export function NewsRows({ rows, label }: { rows: readonly NewsRow[]; label: string }) {
  return (
    <div className={kit.list} role="list" aria-label={label}>
      {rows.map(r => (
        <Link key={r.key} href={r.href} className={kit.row} role="listitem">
          <span className={kit.rowMain}>
            <span className={kit.rowName}>{r.title}</span>
            {r.sub && <span className={kit.rowSub}>{r.sub}</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}

/** The parent's line (Stage 3's shipped words): under a post with a showing photo, once under the News page's list, under a
 *  team's card. The email opens with the club's name in its subject. Absent without a families' email (D2: then no photo
 *  shows anywhere, so there is nothing to ask about). */
export function NewsTakeDownLine({ club, email, subject }: { club: string; email: string | null; subject: string }) {
  if (!email) return null;
  return (
    <p className={styles.ask}>
      {PW.takeDownAsk(club)}{' '}
      <a href={`mailto:${email}?subject=${encodeURIComponent(subject)}`}><b>{email}</b></a>
    </p>
  );
}

/** The News page's door into a tournament playing today (N4, N5): the green live edge, one tap to its news. Only while today
 *  is inside its dates (the caller asks `tournamentHomeStatus(...) === 'live'`, never the "running" mark). */
export function NewsTournamentDoor({ name, href }: { name: string; href: string }) {
  return (
    <div className={`${kit.list} ${styles.liveEdge}`}>
      <Link href={href} className={kit.row}>
        <span className={kit.rowMain}>
          <span className={kit.rowName}>{name}</span>
          <span className={kit.rowSub}>{W.tournamentDoor}</span>
        </span>
      </Link>
    </div>
  );
}

/** A Coming up row: an Everyone event not over yet, soonest first; a cancelled one reads "Cancelled" until its day (N19). */
export interface ComingUpRow { key: string; href: string | null; title: string; when: string; cancelled: boolean }

export function NewsComingUp({ rows, headingId }: { rows: readonly ComingUpRow[]; headingId: string }) {
  return (
    <section className={kit.section} aria-labelledby={headingId}>
      <PublicSectionHead id={headingId} title={W.comingUp} />
      <div className={kit.list}>
        {rows.map(r => {
          // dot-join-ok: a cancelled row's quiet caption, two items ("Cancelled · Sun, Dec 13, 6:00 p.m., Harbourview Hall").
          const sub = r.cancelled ? `${W.cancelled} · ${r.when}` : r.when;
          const inner = (
            <span className={kit.rowMain}>
              <span className={`${kit.rowName}${r.cancelled ? ` ${styles.struck}` : ''}`}>{r.title}</span>
              <span className={kit.rowSub}>{sub}</span>
            </span>
          );
          return r.href
            ? <Link key={r.key} href={r.href} className={kit.row}>{inner}</Link>
            : <div key={r.key} className={`${kit.row} ${styles.still}`}>{inner}</div>;
        })}
      </div>
    </section>
  );
}

/** A post as a card on the News page and as its own page reads it (the server read's `NewsPost`, the fields drawn). */
export interface NewsCardPost {
  id: string; day: string; headline: string; line: string | null; details: string | null; ownLine: string | null;
  photos: readonly { photoId: string }[];
}

/** The words under a card's photo: the post's first few lines (the line, then the club's own line or its details). */
export const newsParagraphs = (p: Pick<NewsCardPost, 'line' | 'details' | 'ownLine'>): string[] =>
  [p.line, p.ownLine, p.details].filter((x): x is string => !!x?.trim());
export const newsCardWords = (p: Pick<NewsCardPost, 'line' | 'details' | 'ownLine'>): string | null =>
  newsParagraphs(p).join(' ') || null;

/** Latest news's card (tab 4): the date, the headline, the first photo that may show, "4 photos" when more show, the first
 *  lines. The whole card is one door to the post; no link sits on it (N4's n4). */
export function NewsPostCard({ post, href, today }: { post: NewsCardPost; href: string; today: string }) {
  const first = post.photos[0];
  const words = newsCardWords(post);
  return (
    <Link href={href} className={styles.card}>
      <span className={styles.cardDay}>{newsDay(post.day, today)}</span>
      <h3 className={styles.cardTitle}>{post.headline}</h3>
      {first && (
        // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer (it would keep a copy)
        <img src={photoSrc(first.photoId)} alt="" className={styles.cardPhoto} decoding="async" loading="lazy" />
      )}
      {post.photos.length >= NEWS_COUNT_FROM && <span className={styles.cardCount}>{newsPhotoCount(post.photos.length)}</span>}
      {words && <p className={styles.cardWords}>{words}</p>}
    </Link>
  );
}

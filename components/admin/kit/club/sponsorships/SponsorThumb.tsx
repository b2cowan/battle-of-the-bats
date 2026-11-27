/* eslint-disable @next/next/no-img-element */
/**
 * A sponsor's logo thumbnail, or "No logo" in a dashed box (Board Ready Stage 6, round 1 tab 8): the Sponsors tab's rows and
 * window, and a tournament's Sponsors section and window (Public tournament pages Part 2). `alt` is empty where the name
 * is the row's own title beside it.
 */
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import css from './Sponsorships.module.css';

export default function SponsorThumb({ logoUrl, alt = '' }: { logoUrl: string | null; alt?: string }) {
  return logoUrl
    ? <span className={css.thumb}><img src={logoUrl} alt={alt} /></span>
    : <span className={`${css.thumb} ${css.thumbNone}`}>{W.sponsors.noLogo}</span>;
}

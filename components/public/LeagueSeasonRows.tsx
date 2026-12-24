import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { earlyBirdLine, publicSeasonLinks, publicSeasonState } from '@/lib/house-league-season';
import type { EarlyBirdOffer } from '@/lib/league-price';
import type { LeagueSeasonStatus } from '@/lib/types';
import kit from './ClubKit.module.css';
import s from './LeagueSeasonRows.module.css';

/**
 * EVERY LIVE HOUSE-LEAGUE SEASON, ONE ROW EACH (Club Tier Stage 9a, Part 5; owner Q14; frame E; words
 * HOUSE_LEAGUE_STAGE9A_COPY.md §8). The league page and the club home (both the public-site home and the fallback home)
 * draw this one list, so a season is never named two ways: its name (the row's door to its page), what is happening
 * (Registration open · Registration closed · Starts {date} · Playing now · Ended {date}, 9f·3), and its own links at 44 px.
 * Before 9a every one of those surfaces showed only the newest live season (F04). One framed list of rows on hairlines
 * since the club round (standard R5, 2026-11-05; they were a card each).
 */
export type PublicLeagueSeason = {
  id: string;
  name: string;
  status: LeagueSeasonStatus;
  seasonStartDate: string | null;
  seasonEndDate: string | null;
  /** The form's dates (9b-1 Part 4): the chip and the Register link follow them, never the status alone. */
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  registrationClosedAt: string | null;
  /** The early bird while it runs (lib/league-early-bird.ts): the row carries one "Save $20 · early bird through Oct 31" line. */
  earlyBird?: EarlyBirdOffer | null;
  /** The season's public page, spelled for the address the visitor is on (`/league/{slug}`, or the club's own host's). */
  href: string;
};

export default function LeagueSeasonRows({ seasons, today, timeZone, label }: {
  seasons: readonly PublicLeagueSeason[];
  today: string;
  /** The club's zone (Club time zone 2C): its wall clock decides when a season's form opens and closes. */
  timeZone: string;
  label: string;
}) {
  return (
    <ul className={s.list} aria-label={label}>
      {seasons.map(season => {
        const href = season.href;
        const state = publicSeasonState(season, today, timeZone);
        return (
          <li key={season.id} className={s.row}>
            <div className={s.top}>
              <Link href={href} className={s.name}>{season.name}</Link>
              {state && <span className={`${kit.chip} ${state.tone === 'ok' ? kit.chipOk : kit.chipNeutral}`}>{state.label}</span>}
            </div>
            {season.earlyBird && <p className={s.early}>{earlyBirdLine(season.earlyBird, today)}</p>}
            <div className={s.links}>
              {publicSeasonLinks(season, href, today, timeZone).map(l => (
                <Link key={l.label} href={l.href} className={`${s.link}${l.primary ? ` ${s.linkPrimary}` : ''}`} aria-label={`${l.label}, ${season.name}`}>
                  {l.label}
                </Link>
              ))}
            </div>
            <ChevronRight size={18} className={s.chevron} aria-hidden />
          </li>
        );
      })}
    </ul>
  );
}

import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { siteEdit } from '@/lib/site-edit-marks';
import { PUBLIC_SITE_WORDS as W } from '@/lib/public-site-words';
import type { PublicSponsor } from '@/lib/club-sponsorships';
import type { SponsorCountPage } from '@/lib/club-sponsor-counting';
import SponsorCountSender from './SponsorCountSender';
import SponsorLogo from './SponsorLogo';
import kit from './ClubKit.module.css';
import styles from './ClubSponsors.module.css';
import PublicSectionHead from './PublicSectionHead';

/**
 * THE CLUB'S SPONSORS, as families see them (Club Tier Stage 4d; drawings https://claude.ai/artifact/CAKV9xcGQoW4zudF5TvGcE,
 * ruled 2026-10-19 Ask 17; words CLUB_TIER_STAGE4D_COPY.md §D). Two placements, one list:
 *
 *   ClubSponsorStrip  the last thing on the HOME page, above the footer — a tile each: the logo alone, or the name as text
 *                     when there is no logo. Also the last thing on a TOURNAMENT's Overview, with that tournament's
 *                     sponsors (Public tournament pages §7a: "the club strip itself"; `tournamentSponsorsFor`). Never the
 *                     shared frame, a team or tryout page, or a tournament's other pages.
 *   ClubSponsorList   the Sponsors section at the foot of the ABOUT page — the logo beside the name.
 *
 * Both are handed the sponsors a family may see NOW (`publicSponsorsFor`, lib/club-sponsorships-server.ts — an ended one
 * is filtered by the page's loader, never here), and both are absent when there are none: no heading, no placeholder. A sponsor with a
 * link is one link, opening in a new tab; without one it is plain text. No tiers: every tile is the same size and a
 * logo is scaled to fit, never cropped. This is the club's thank-you, nothing to do with the coach money book.
 * A logo's alt text is the sponsor's name where it stands alone (the strip) and empty where the name is written beside it
 * (the list), so a screen reader never reads the name twice.
 *
 * COUNTED (Club Website Stage 5, Session 5B): each takes the page it counts for (`count`) and mounts the one client leaf,
 * `SponsorCountSender`, inside its own area; without `count` nothing is sent (the organizer's preview, the admin's preview).
 * The link is unchanged — the same address, new tab, `rel` and screen-reader words; `data-sponsor` only names which sponsor a
 * press was for. No sender on a team page (S14). An event's page has the "Sponsored by" line (5D, S13).
 * A logo that fails to load becomes the sponsor's name as text (`SponsorLogo`, 5D), as a sponsor with no logo is.
 */

function Out({ sponsor, className, children }: { sponsor: PublicSponsor; className: string; children: ReactNode }) {
  return sponsor.link ? (
    <a href={sponsor.link} target="_blank" rel="noopener noreferrer sponsored" className={className} data-sponsor={sponsor.id}>
      {children}
      <span className={kit.srOnly}>, {W.opensNewTab}</span>
    </a>
  ) : (
    <div className={className}>{children}</div>
  );
}

export function ClubSponsorStrip({ sponsors, count }: { sponsors: readonly PublicSponsor[]; count?: SponsorCountPage }) {
  if (sponsors.length === 0) return null;
  // The last section in the home's page column (PublicPage), so it takes the column's width and its 24 px above.
  return (
    <section className={kit.section} aria-labelledby="sponsors" {...siteEdit('lists')}>
      <PublicSectionHead id="sponsors" title={W.sponsorsHeading} />
      <SponsorCountSender page={count} />
      <div className={kit.list}>
        <div className={styles.strip}>
          {sponsors.map(s => (
            <Out key={s.id} sponsor={s} className={styles.tile}>
              {s.logoUrl ? <SponsorLogo src={s.logoUrl} name={s.name} /> : <span>{s.name}</span>}
            </Out>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * "SPONSORED BY" under a division's name (Board Ready Stage 6, ask 1; round 1 tab 8's "A division → under the division's
 * name, on its schedule and standings pages"): one quiet line, the logo (or the name) of each sponsor whose place is that
 * division, showing today. Absent when there is none. A team's sponsor is NOT drawn here, nor on the rep team's public
 * page: that page can show the team photo, and every family's photo answer promises photos are never used on sponsor
 * places (lib/club-photo-words.ts), so a team place shows on the About page only (owner 2026-11-22; Stage 5 ruling S14).
 */
export function ClubSponsoredBy({ sponsors, label, count }: { sponsors: readonly PublicSponsor[]; label: string; count?: SponsorCountPage }) {
  if (sponsors.length === 0) return null;
  return (
    <div className={styles.by}>
      <span className={styles.byLabel}>{label}</span>
      <SponsorCountSender page={count} />
      {sponsors.map(s => (
        <Out key={s.id} sponsor={s} className={styles.byItem}>
          {s.logoUrl ? <SponsorLogo src={s.logoUrl} name={s.name} /> : <span>{s.name}</span>}
        </Out>
      ))}
    </div>
  );
}

export function ClubSponsorList({ sponsors, count }: { sponsors: readonly PublicSponsor[]; count?: SponsorCountPage }) {
  if (sponsors.length === 0) return null;
  return (
    <section className={kit.section} aria-labelledby="sponsors">
      <PublicSectionHead id="sponsors" title={W.sponsorsHeading} />
      <SponsorCountSender page={count} />
      <div className={kit.list}>
        {sponsors.map(s => (
          <Out key={s.id} sponsor={s} className={styles.row}>
            {s.logoUrl && <SponsorLogo src={s.logoUrl} name={s.name} boxClass={styles.logo} />}
            <span className={styles.name}>{s.name}</span>
            {s.link && <ExternalLink size={16} aria-hidden className={styles.ext} />}
          </Out>
        ))}
      </div>
    </section>
  );
}

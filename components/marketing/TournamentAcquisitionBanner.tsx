'use client';

import Link from 'next/link';
import { ClipboardList, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePublicPathname } from '@/lib/use-public-pathname';
import { readFollowedTeam } from '@/lib/follow';
import {
  ACQUISITION_BANNER_DISMISSED_EVENT,
  acquisitionBannerDismissKey,
  buildTeamWorkspaceAcquisitionHref,
  buildTournamentAcquisitionHref,
  isAcquisitionHiddenOnPath,
  trackTournamentAcquisition,
} from './tournament-acquisition';
import styles from './tournament-growth.module.css';

import { hideOnClubOwnHost } from '@/components/public/hideOnClubOwnHost';
import { isAppShell } from '@/lib/app-shell';
type TournamentAcquisitionBannerProps = {
  orgSlug: string;
  tournamentSlug: string;
  tournamentName: string;
};

type BannerVariant = 'coach' | 'organizer';

// C6a: one audience per impression. The old single banner spoke to coaches in the
// headline and organizers in the CTA at the same time. Variant pick (documented
// heuristic, client-only — the SW offline-caches this page's HTML as anonymous
// content, so identity can never be server-rendered here):
//   1. The device follows a team in THIS tournament → team-affiliated visitor
//      (parent/coach) → coach-framed.
//   2. Otherwise alternate per impression via a device-wide rotor key, so an
//      anonymous returning visitor sees both pitches over time.
const VARIANT_ROTOR_KEY = 'flhq-acq-banner-variant';

function TournamentAcquisitionBanner({
  orgSlug,
  tournamentSlug,
  tournamentName,
}: TournamentAcquisitionBannerProps) {
  const pathname = usePublicPathname();
  const bannerRef = useRef<HTMLElement>(null);
  const [dismissed, setDismissed] = useState(true);
  const [variant, setVariant] = useState<BannerVariant | null>(null);
  const dismissKey = acquisitionBannerDismissKey(orgSlug, tournamentSlug);
  const hiddenForFlow = isAcquisitionHiddenOnPath(pathname);
  const organizerHref = useMemo(() => buildTournamentAcquisitionHref({
    source: 'public_tournament_banner',
    orgSlug,
    tournamentSlug,
    surface: 'public_home',
  }), [orgSlug, tournamentSlug]);
  const teamHref = useMemo(() => buildTeamWorkspaceAcquisitionHref({
    source: 'public_tournament_banner',
    orgSlug,
    tournamentSlug,
    surface: 'public_home',
  }), [orgSlug, tournamentSlug]);

  useEffect(() => {
    // Deferred a tick so SSR/CSR never mismatch (both render the dismissed=true null).
    // Timer is cleared on dep change/unmount so a stale tournament's pick can't land
    // after an SPA navigation (and dev StrictMode doesn't double-advance the rotor).
    const timer = window.setTimeout(() => {
      // Never inside the store app (lib/app-shell.ts; plan §8.3): both pitches lead to our plans. It stays the
      // dismissed=true null, so the frame keeps no room for it and the badge waiting behind it never shows either.
      if (isAppShell()) return;
      const isDismissed = localStorage.getItem(dismissKey) === '1';
      setDismissed(isDismissed);
      if (isDismissed) return;
      let picked: BannerVariant = 'coach';
      try {
        if (readFollowedTeam(orgSlug, tournamentSlug)) {
          picked = 'coach';
        } else {
          picked = localStorage.getItem(VARIANT_ROTOR_KEY) === 'coach' ? 'organizer' : 'coach';
        }
        localStorage.setItem(VARIANT_ROTOR_KEY, picked);
      } catch { /* storage unavailable → coach default */ }
      setVariant(picked);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [dismissKey, orgSlug, tournamentSlug]);

  const activeHref = variant === 'organizer' ? organizerHref : teamHref;

  useEffect(() => {
    if (dismissed || hiddenForFlow || !variant) return;
    const key = `flhq-acq-view-public_tournament_banner-${orgSlug}-${tournamentSlug}`;
    if (sessionStorage.getItem(key) === '1') return;
    sessionStorage.setItem(key, '1');
    trackTournamentAcquisition({
      eventType: 'tournament_plus_acquisition_cta_viewed',
      acquisitionSource: 'public_tournament_banner',
      surface: 'public_home',
      orgSlug,
      tournamentSlug,
      currentPath: window.location.pathname,
      ctaHref: activeHref,
    });
  }, [dismissed, hiddenForFlow, variant, activeHref, orgSlug, tournamentSlug]);

  // Framed pages only: long tournament names can wrap this taller than a fixed allowance.
  // Publish the actual height so the framed page's footer can keep clear of it.
  useEffect(() => {
    const banner = bannerRef.current;
    if (!banner || !document.querySelector('[data-public-frame]')) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty('--public-growth-banner-h', `${banner.getBoundingClientRect().height}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(banner);
    return () => { observer.disconnect(); root.style.removeProperty('--public-growth-banner-h'); };
  }, [dismissed, hiddenForFlow, variant]);

  if (dismissed || hiddenForFlow || !variant) return null;

  const isCoach = variant === 'coach';

  return (
    <aside
      ref={bannerRef}
      className={isCoach ? styles.banner : `${styles.banner} ${styles.bannerOrganizer}`}
      aria-label={isCoach ? 'Set up your team on FieldLogicHQ' : 'Run your own event on FieldLogicHQ'}
      // The public tournament frame's footer makes room under itself while this floats over the page's foot
      // (TournamentFrame.module.css); dismissed, the room goes with it.
      data-growth-banner=""
    >
      <div className={isCoach ? styles.bannerIcon : `${styles.bannerIcon} ${styles.bannerIconBlue}`}>
        {isCoach ? <Trophy size={18} /> : <ClipboardList size={18} />}
      </div>
      <div className={styles.bannerBody}>
        {isCoach ? (
          <>
            <strong>Keep this team organized after {tournamentName}</strong>
            <span>Roster, schedule &amp; fees in a free team home.</span>
          </>
        ) : (
          <>
            <strong>Run your own event on FieldLogicHQ</strong>
            <span>Free to start · live scores &amp; brackets like this one.</span>
          </>
        )}
      </div>
      <Link
        href={activeHref}
        className={isCoach ? styles.bannerCta : styles.bannerCtaGhostBlue}
        onClick={() => trackTournamentAcquisition({
          eventType: 'tournament_plus_acquisition_cta_clicked',
          acquisitionSource: 'public_tournament_banner',
          surface: 'public_home',
          orgSlug,
          tournamentSlug,
          currentPath: window.location.pathname,
          ctaHref: activeHref,
        })}
      >
        {isCoach ? 'Set up your team — free' : 'Run an event — free'}
      </Link>
      <button
        type="button"
        className={styles.dismissBtn}
        onClick={() => {
          localStorage.setItem(dismissKey, '1');
          setDismissed(true);
          // The Powered-by badge takes the banner's place straight away.
          window.dispatchEvent(new Event(ACQUISITION_BANNER_DISMISSED_EVENT));
        }}
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </aside>
  );
}

// A club's own web address has no signed-in visitors (host-only cookies): this piece is absent there (Club Tier Stage 4e).
export default hideOnClubOwnHost(TournamentAcquisitionBanner);

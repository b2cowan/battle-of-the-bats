'use client';
/**
 * components/public/ClubFrame.tsx — the club's site around every club page (Club Tier Stage 4b-1; Asks 1, 7, 8, 13 of
 * the Stage 4 drawings, https://claude.ai/artifact/QhdgL1QnfRndu4ZAoTB67k, ruled 2026-10-19).
 *
 * A family who opens any of a club's own pages — home, a team, a tryout and its sign-up, the house league, past
 * tournaments, the in-club "not found" — sees the CLUB'S site: a light ground in the club's colours, the club's bar at
 * the top, the same footer at the bottom, the club's type. Club pages stay light whatever the visitor's theme (TH-1:
 * public pages never follow the account theme).
 *
 * WHY ONE WRAPPER HERE, mounted by the org layout, rather than a shared shell each page renders in: the org layout is
 * the one place that already holds the club (its colours, name, sections) and wraps every club page, so no page can
 * forget its frame. But that layout also wraps tournament pages, the admin and the coaches portal, and a server layout
 * has no pathname — so the decision of WHICH pages wear the frame is made here, in the browser-and-server component
 * that can read the address, by the same rule the club's "not found" faces use (`wearsClubFrame`, beside them in
 * lib/club-not-found-face.ts). usePathname renders on the server too, so the frame is in the first paint.
 *
 * Not on a club whose site is closed: every club page there is the 4a refusal, which wears no club bar (owner
 * 2026-10-20). Not on a tournament page ("the venue" keeps its own look and the platform's bars, Ask 8's carve-out).
 */
import { createContext, useContext } from 'react';
import { useClubNoticeBoxes } from '@/lib/hooks/useClubNoticeBoxes';
import { usePublicPathname } from '@/lib/use-public-pathname';
import { wearsClubFrame } from '@/lib/club-not-found-face';
import type { OrgSection } from '@/lib/org-public-sections';
import type { ClubSocialKind } from '@/lib/club-site';
import ConsumerNav from '@/components/consumer/ConsumerNav';
import ClubBar from './ClubBar';
import ClubFooter from './ClubFooter';
import InAppFootRows from './InAppFootRows';
import ClubNoticeBanner, { type ClubFrameNotice } from './ClubNoticeBanner';
import ClubClosureStrip from './ClubClosureStrip';
import type { ClosureStrip } from '@/lib/club-notice';
import { usePublicClub } from './PublicClubContext';
import styles from './ClubFrame.module.css';
import PreviewFootLine from './PreviewFootLine';

/** What the frame needs of the club — server data, no identity (safe in the anonymous page a service worker caches). */
export interface ClubFrameClub {
  slug: string;
  name: string;
  logoUrl: string | null;
  tagline: string | null;
  sections: OrgSection[];
  contactEmail: string | null;
  socials: { kind: ClubSocialKind; href: string }[];
  /** The quiet "Built on FieldLogicHQ" credit: paid plans only (BUSINESS_DECISIONS 2026-07-30). */
  showCredit: boolean;
  /** The club's chosen font, as the frame's faces: the warm pair by default, DM Serif with DM Sans, or Inter alone. */
  face: 'warm' | 'dm-serif' | 'inter';
  /** The club's live notice (Stage 4c-1), already said in the club's zone; null when none is showing. */
  notice: ClubFrameNotice | null;
  /** The closed places (Club Website Stage 2, K4), already said in the club's zone; null when none is closed. It sits above
   *  the notice in its own box: a closure never ends or replaces the club's notice. Never on a tournament's pages (K12):
   *  those wear no club frame. */
  closures: ClosureStrip | null;
  /** The About page, when it has contacts, documents or questions: the footer's "Contacts and documents" door. */
  aboutHref: string | null;
  /** A preview club's footer line (Track P): the band's words and the removal route. Null on every real club. A page that
   *  wears no club frame (a tournament page) still carries it, at its foot. */
  previewFoot?: string | null;
}

/** The closed places first, then the club's own notice (K4: each in its own box). */
type NoticeBoxesData = Pick<ClubFrameClub, 'slug' | 'closures' | 'notice'>;
/**
 * A page left open asks again when its visitor comes back after a minute or more away (`useClubNoticeBoxes`; loose ends
 * Session B), so a Reopen or an "End now" reaches it. Never in the editor's preview, which shows the site AS IF OPEN and is not
 * a page a family leaves open. The notice is keyed by its words and end, so a notice posted after one ended starts fresh.
 */
function NoticeBoxes({ club, preview }: { club: NoticeBoxesData; preview: boolean }) {
  const { notice, closures } = useClubNoticeBoxes(club.slug, { notice: club.notice, closures: club.closures }, !preview);
  return (
    <>
      {closures && <ClubClosureStrip strip={closures} />}
      {notice && <ClubNoticeBanner key={`${notice.endsAt}|${notice.notice}`} notice={notice} />}
    </>
  );
}

/**
 * ON THE HOME THE BOXES SIT UNDER THE BANNER (owner 2026-12-01, asks 1–4 as recommended; drawing
 * https://claude.ai/artifact/NMsDTbbaFV1ZaTx8MeMBsU). Every other club page draws them here, directly under the bar; the
 * home draws its banner photo first, so the frame hands the boxes to the home, which places them with `ClubHomeNotices`
 * between the banner and its first section. Only the home address (and the editor's preview, which is always the home)
 * hands them over. A notice or a closure exists only for a club with the public site (lib/club-frame-data.ts
 * `clubSiteOn`), and that club's home is always ClubSiteHome, so nothing handed over goes undrawn.
 */
const HomeClub = createContext<{ club: ClubFrameClub; preview: boolean } | null>(null);

export function ClubHomeNotices() {
  const home = useContext(HomeClub);
  return home ? <NoticeBoxes club={home.club} preview={home.preview} /> : null;
}

/**
 * INSIDE THE APP THE HOME ENDS WITH THE FOOTER'S DOORS (One app C1-B, owner 2026-12-19: "a club's contact details and
 * documents stay as the last rows of its Home"). The app draws no website footer, so the club's address, its social links
 * and "Contacts and documents" are the Home's last rows there (drawn only in the app; a browser keeps the footer). The
 * home passes the About page door it already draws (its About us row), so the same page is not offered twice.
 */
export function ClubHomeFootRows({ aboutShown }: { aboutShown: string | null }) {
  const club = useContext(HomeClub)?.club;
  if (!club) return null;
  return (
    <InAppFootRows
      label={`Contact ${club.name}`}
      email={club.contactEmail ? { whose: 'club', address: club.contactEmail } : null}
      doors={club.aboutHref && club.aboutHref !== aboutShown ? [{ href: club.aboutHref, label: 'Contacts and documents' }] : []}
      socials={club.socials}
      clubName={club.name}
    />
  );
}

/**
 * `preview` — the editor's preview (Public site builder, ruled 2026-10-21): the frame drawn at an admin address, for the
 * club's own owner and admins, whatever the switch says (A2). Its bar is the one a signed-out family sees.
 */
export default function ClubFrame({ club, preview = false, children }: { club: ClubFrameClub; preview?: boolean; children: React.ReactNode }) {
  const pathname = usePublicPathname() ?? '';
  // The club's slug and whether its site is open come from the one provider the "not found" faces read too.
  const wears = wearsClubFrame(pathname, usePublicClub());
  // The preview is deliberately OUTSIDE `wearsClubFrame`: it is the one place the frame is drawn at an admin address, and
  // for a club whose site is closed (the editor shows its owner and admins the site they are making).
  if (!preview && !wears) return <>{children}{club.previewFoot && <PreviewFootLine text={club.previewFoot} className={styles.previewFootAlone} linkClassName={styles.previewFootLink} />}</>;
  const onHome = preview || pathname.replace(/\/+$/, '') === `/${club.slug}`;

  return (
    <div className={styles.site} data-club-site="" data-club-face={club.face} data-club-preview={preview ? '' : undefined}>
      {/* The page's own "Skip to content" (WCAG 2.4.1): the root one lands at the top of <main>, which on a club page is
          the club's bar — so it steps aside (ClubFrame.module.css) and this one skips the bar. */}
      <a href="#club-content" className="skip-link">Skip to content</a>
      <ClubBar club={club} preview={preview} />
      <div id="club-content" tabIndex={-1} className={styles.page}>
        {!onHome && <NoticeBoxes club={club} preview={preview} />}
        <HomeClub.Provider value={onHome ? { club, preview } : null}>{children}</HomeClub.Provider>
      </div>
      <ClubFooter club={club} preview={preview} />
      {/* ⚖ THE APP'S BAR ON A CLUB'S PAGES, INSIDE THE APP ONLY (One app C1-B, owner ruling P4 2026-12-19, narrowing Ask 8 of
          2026-10-19): Home · Scores · Sign in for a visitor, Today · Schedule · Inbox · Account once signed in, so there is a
          way back to Today. In a browser, at any width, a club's pages still take no platform bar (ClubFrame.module.css hides
          it). Never in the editor's preview, which is the site a signed-out family sees in a browser. */}
      {!preview && <ConsumerNav variant="club" />}
    </div>
  );
}

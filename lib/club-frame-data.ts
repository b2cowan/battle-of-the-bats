/**
 * lib/club-frame-data.ts — WHAT THE CLUB'S FRAME SHOWS (its bar, tabs, notice and footer), read once for its two readers
 * (server only): the org layout, around every club page (Club Tier Stage 4b-1 / 4c-1), and the editor's preview
 * (Public site builder, A1/A2, ruled 2026-10-21). One function, so the preview's frame is the frame families see.
 *
 * Read only while the club's site is open and its plan carries the public site: a club on a plan without it shows its
 * name and logo only, and a closed site reads nothing. The preview hands in the club AS IF OPEN — that is its whole
 * point (A2: the owner and admins see their offline site) — and it alone may: it sits behind the editor's own rule.
 */
import { clubFace, clubSocials } from '@/lib/club-site';
import { orgHref } from '@/lib/club-base';
import { getClubSiteContent } from '@/lib/club-page-meta';
import { getLiveClubNotice } from '@/lib/db';
import { closureStrip, noticeSmallLine } from '@/lib/club-notice';
import { closuresShowing } from '@/lib/place-closures-server';
import { clubAboutPageShows } from '@/lib/club-about';
import { resolveOrgSections } from '@/lib/org-section-availability';
import { isFreePlan } from '@/lib/plan-config';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { isPublicClubSiteOpen } from '@/lib/public-club-access';
import type { ClubFrameClub } from '@/components/public/ClubFrame';
import type { Organization } from '@/lib/types';
import { previewFootText } from './preview-org';

/** Is the club's public site open and carried by its plan? The frame, its notice boxes and their re-check all ask this. */
export function clubSiteIsOn(org: Organization): boolean {
  return isPublicClubSiteOpen(org) && hasModuleEntitlement(org, 'module_public_site');
}

/** The two boxes above a club page: its own notice and the closed places. */
export type ClubNoticeBoxes = Pick<ClubFrameClub, 'notice' | 'closures'>;

/**
 * The notice and the closed places, read for one moment and said in the club's zone. ONE function for both readers: the page
 * (a failed read is no box, never a broken page) and the re-check route (`strict`: a failed read THROWS, because the page
 * that asked keeps what it shows, and "nothing" would tell it a closure was reopened on a database blip).
 */
export async function readNoticeBoxes(orgId: string, nowIso: string, strict = false): Promise<ClubNoticeBoxes> {
  const [liveNotice, closures] = await Promise.all([
    getLiveClubNotice(orgId, nowIso, strict),
    strict ? closuresShowing(orgId, new Date(nowIso)) : closuresShowing(orgId, new Date(nowIso)).catch(() => []),
  ]);
  return {
    notice: liveNotice ? {
      notice: liveNotice.notice,
      detail: liveNotice.detail,
      smallLine: noticeSmallLine(liveNotice, nowIso), // tz-default: the club's own notice window (ClubNotice) and the route that sets its end read Toronto's clock until Stage 4
      endsAt: liveNotice.endsAt,
    } : null,
    closures: closureStrip(closures, nowIso), // tz-default: the Close a place window's preview (Stage 4) and org_place_closure_press (Stage 3b) read Toronto's clock
  };
}

/** `base` (Stage 4e): `{ ownHost: true }` on a club's own web address, so the About link reads `/about`. Left out = our host. */
export async function loadClubFrame(org: Organization, orgSlug: string, base?: { ownHost: boolean }): Promise<ClubFrameClub> {
  const clubSiteOn = clubSiteIsOn(org);
  // The club's site content (tagline, contact, social links) feeds both the tabs and the bar and footer: one read.
  const siteContentRead = clubSiteOn ? getClubSiteContent(org.id) : Promise.resolve(null);
  // The club notice (Stage 4c-1, Ask 16) rides the same gate: a club page shows it under the bar until it ends. One small
  // indexed read; a failed read is no notice, never a broken page.
  const nowIso = new Date().toISOString();
  // The closed places (Club Website Stage 2, K4) ride the same gate and the same rule: the closures showing now, said in
  // the club's day; a failed read is no strip, never a broken page (the read throws: the page decides, and this is it).
  const [siteContent, sections, boxes] = await Promise.all([
    siteContentRead,
    resolveOrgSections(org, siteContentRead),
    clubSiteOn ? readNoticeBoxes(org.id, nowIso) : Promise.resolve<ClubNoticeBoxes>({ notice: null, closures: null }),
  ]);
  return {
    slug: orgSlug,
    name: org.name,
    logoUrl: org.logoUrl ?? null,
    tagline: siteContent?.tagline?.trim() || null,
    sections,
    contactEmail: siteContent?.contactEmail?.trim() || null,
    socials: clubSocials(siteContent),
    // A preview club (Track P) carries the credit though it is on the free start: the band and this credit are the only
    // FieldLogicHQ words on its pages (drawing tab 5), and the footer repeats the band with the removal route.
    showCredit: !isFreePlan(org.planId) || org.isPreview === true,
    previewFoot: org.isPreview ? previewFootText(org.name) : null,
    face: clubFace(org.themeFont),
    notice: boxes.notice,
    closures: boxes.closures,
    aboutHref: clubAboutPageShows(siteContent) ? orgHref({ slug: orgSlug, ownHost: !!base?.ownHost }, '/about') : null,
  };
}

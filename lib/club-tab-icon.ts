import type { Organization } from './types';
import { isPublicClubSiteOpen } from './public-club-access';
import { stripClubPrefix } from './club-base';

/**
 * THE TAB ICON ON A CLUB'S OWN WEB ADDRESS (loose ends Session C, ask 6, owner 2026-12-21; T1 A, T2 A, T3 A on 2026-12-23,
 * drawing https://claude.ai/artifact/XQuQqRbRk4uXHxSCdSXCY8).
 *
 * The browser tab on a club's own address (www.lakeshorelynx.ca) showed FieldLogicHQ's icon. It now shows the club's logo,
 * drawn on a small white rounded square (T2 A: a see-through or dark logo stays visible on a dark browser), when the club
 * has one that survives 16 pixels, else today's icon. Only the tab: the installed app's icon and "Add to Home Screen"
 * keep FieldLogicHQ's (T3 A). Pure on purpose: the page's metadata and the picture's own route ask the same function.
 *
 * ⚖ T1 A: a logo whose shape is close to square, 3 : 4 to 4 : 3. TIGHTER than the navigation's 1 : 2 to 2 : 1
 * (lib/logo-aspect.ts) on purpose: the navigation draws a logo at 24 and 40 pixels, the tab at 16, and in the drawing a 5 : 3
 * shield was a blur. An unknown shape (not measured yet) keeps today's icon, as the navigation shows initials for it.
 *
 * A club whose public site is off, and a preview club (Track P), never show the club's picture: a tab must not name them.
 */
export const TAB_ICON_ASPECT_MIN = 0.75;
export const TAB_ICON_ASPECT_MAX = 4 / 3;
/** The two cuts a browser asks for, as the brand icon's own two (public/icons/fl-tab-16.png and -32.png). */
export const TAB_ICON_SIZES = [16, 32] as const;
export type TabIconSize = (typeof TAB_ICON_SIZES)[number];

export function tabIconShapeFits(aspect: number | null | undefined): boolean {
  return typeof aspect === 'number' && Number.isFinite(aspect) && aspect >= TAB_ICON_ASPECT_MIN && aspect <= TAB_ICON_ASPECT_MAX;
}

/** Whether this club's own-address pages carry the club's logo as the tab icon. */
export function clubTabIconApplies(
  org: Pick<Organization, 'logoUrl' | 'logoAspect' | 'isPreview' | 'isPublic' | 'subscriptionStatus'>,
): boolean {
  if (org.isPreview) return false;
  if (!isPublicClubSiteOpen(org)) return false;
  if (!org.logoUrl) return false;
  return tabIconShapeFits(org.logoAspect);
}

/**
 * FieldLogicHQ's own icons, ONE declaration for the root layout and for a club layout that overrides the tab icon: Next merges
 * a segment's `icons` WHOLE, so a club's page that names its own tab icons must name the home-screen one again (T3 A: it stays
 * FieldLogicHQ's tile, owner ruling 2026-11-03, one branded ecosystem). Written as literal paths so the guard that checks every
 * icon file exists on disk (public-face-s4-identity.test.ts) reads them.
 */
export const BRAND_ICONS = {
  icon: [
    { url: '/icons/fl-tab-16.png', type: 'image/png', sizes: '16x16' },
    { url: '/icons/fl-tab-32.png', type: 'image/png', sizes: '32x32' },
  ],
  apple: '/icons/fl-apple-180.png',
};

/** FieldLogicHQ's own tab cut at a size: what every other case keeps showing, and where the picture's route falls back. */
export const BRAND_TAB_ICON_PATH: Record<TabIconSize, string> = {
  16: '/icons/fl-tab-16.png',
  32: '/icons/fl-tab-32.png',
};

/** The club's icons for its own-address pages: its two cuts at the paths the visitor's host serves, and FieldLogicHQ's home-screen tile. */
export function clubTabIcons(slug: string) {
  return {
    icon: TAB_ICON_SIZES.map((s) => ({ url: stripClubPrefix(clubTabIconPath(slug, s), slug), type: 'image/png', sizes: `${s}x${s}` })),
    apple: BRAND_ICONS.apple,
  };
}

/** The picture's address under the club (`/{club}/tab-icon/16`); on the club's own host the club's name is dropped by the caller. */
export function clubTabIconPath(slug: string, size: TabIconSize): string {
  return `/${slug}/tab-icon/${size}`;
}

/** A size from the address, or null when it is not one of the two cuts. */
export function parseTabIconSize(raw: string): TabIconSize | null {
  const n = Number(raw);
  return (TAB_ICON_SIZES as readonly number[]).includes(n) && String(n) === raw ? (n as TabIconSize) : null;
}

import { ImageResponse } from 'next/og';
import { getClubBySlug } from '@/lib/club-page-meta';
import { deriveLogoDataUrl } from '@/lib/export/resolve-pdf-settings';
import { BRAND_TAB_ICON_PATH, clubTabIconApplies, parseTabIconSize } from '@/lib/club-tab-icon';

/**
 * A CLUB'S BROWSER-TAB ICON (loose ends Session C, ask 6): its logo, contained on a small white rounded square (T2 A), at the
 * two cuts a browser asks for, 16 and 32. Linked ONLY from the club's own-address pages (app/[orgSlug]/layout.tsx).
 *
 * Whenever the club does not qualify (no logo, a shape that is a smear at 16 pixels, a closed site, a preview, a read that
 * failed), the answer is a short redirect to FieldLogicHQ's own cut, so a stale link never shows a broken picture and never
 * names a club that must not be named. The logo is read the way the exports and the preview card read it: only this
 * project's storage or a stock logo is fetched, under a pixel ceiling, and re-drawn as a PNG.
 */
export const dynamic = 'force-dynamic';

// Kept ten minutes, like the club's preview card, so a new logo reaches the tab soon; the fallback is never kept.
const KEPT = { 'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' };

export async function GET(_req: Request, { params }: { params: Promise<{ orgSlug: string; size: string }> }) {
  const { orgSlug, size: raw } = await params;
  const size = parseTabIconSize(raw);
  if (!size) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

  const org = await getClubBySlug(orgSlug).catch(() => null);
  const logo = org && clubTabIconApplies(org) && org.logoUrl ? await deriveLogoDataUrl(org.logoUrl).catch(() => null) : null;
  if (!logo) {
    return new Response(null, { status: 302, headers: { Location: BRAND_TAB_ICON_PATH[size], 'Cache-Control': 'no-store' } });
  }

  const inner = Math.round(size * 0.76); // 12% of white on every side
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#FFFFFF' /* token-exempt: a PNG drawn by the image renderer, where no stylesheet variable exists; the white tile is the ruling (T2 A) */, borderRadius: Math.round(size * 0.22),
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the image renderer draws a plain img, never next/image */}
        <img src={logo} width={inner} height={inner} alt="" style={{ objectFit: 'contain' }} />
      </div>
    ),
    { width: size, height: size, headers: KEPT },
  );
}

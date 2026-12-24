import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import GetAppQr from '@/components/shared/GetAppQr';
import { isAppShellUserAgent } from '@/lib/app-shell';
import styles from '../account.module.css';

// Static content, but explicitly dynamic like its siblings — defense-in-depth so a future
// config change (PPR/cacheComponents) can't quietly make an /account/* route cacheable.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Get the app',
  robots: { index: false, follow: false },
};

/**
 * Get the app section (Desktop Phase 2) — the rail home of the WI-11 QR card. No device
 * gate here, unlike the stacked page's AccountGetAppCard: this route IS the get-the-app
 * destination, so it always shows the code (the footer yields its own QR on this route,
 * same exact-match dedup rule as /account itself — see Footer.tsx).
 *
 * ⚖ Inside the store app a link here opens Account instead (One app C3, ruling 14, owner 2026-12-23): a page asking
 * someone to get the app they are already in is a dead end. A browser keeps the page. Decided here, on the one detector
 * (lib/app-shell.ts), and not in proxy.ts: STORE_HIDDEN_PATHS sends the app to `/`, and its matcher is listed by hand.
 */
export default async function AccountGetTheAppPage() {
  if (isAppShellUserAgent((await headers()).get('user-agent'))) redirect('/account');
  return (
    <div className={styles.sectionPane}>
      <h2 className={styles.paneHeading} data-bar-named="">Get the app</h2>
      <div className={styles.getAppCard}>
        <GetAppQr size={92} />
      </div>
    </div>
  );
}

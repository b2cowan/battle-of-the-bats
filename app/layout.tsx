import type { Metadata, Viewport } from 'next';
import { Inter, Barlow_Condensed, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import SiteChrome from '@/components/SiteChrome';
import Footer from '@/components/Footer';
import ConsumerNav from '@/components/consumer/ConsumerNav';
import { OrgNavProvider } from '@/components/OrgNavContext';
import { LegalLinksProvider } from '@/components/legal/LegalLinksProvider';
import CodeAgainProvider from '@/components/shared/CodeAgainProvider';
import NativeAlertsWindow from '@/components/shared/NativeAlertsWindow';
import { resolveLegalLinks } from '@/lib/legal-links';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import ViewportKeyboardVars from '@/components/ViewportKeyboardVars';
import RefTagCapture from '@/components/RefTagCapture';
import LegacyInstallBanner from '@/components/LegacyInstallBanner';
import { NO_FLASH_SCRIPT } from '@/lib/no-flash-script';
import NoFlashRestore from '@/components/NoFlashRestore';
import ThemeSessionWatch from '@/components/ThemeSessionWatch';
import { SITE_DESCRIPTION } from '@/lib/marketing-metadata';
import { DEFAULT_THEME_COLOR } from '@/lib/user-theme';

const inter = Inter({ 
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans'
});

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-display'
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  // ONE canonical address (owner ruling 2026-08-08): relative URL-based metadata fields resolve
  // against www site-wide. ⚠ Do NOT add a site-wide `alternates.canonical` here — a layout-level
  // relative canonical resolves to this FIXED base (i.e. the homepage), not to each page's own
  // path (per this Next version's generate-metadata docs), which would canonicalize every page
  // to '/'. Self-canonicals belong on the pages that declare them.
  metadataBase: new URL('https://www.fieldlogichq.ca'),
  title: {
    default: 'FieldLogicHQ',
    template: '%s | FieldLogicHQ',
  },
  // The site's one description (The public face, warm: S4, words doc item 1), shared with the app manifest.
  description: SITE_DESCRIPTION,
  // manifest and apple-mobile-web-app-* are intentionally NOT set here.
  // They are added only in the layouts/pages that mount InstallAppPrompt
  // (admin, scorekeeper, coaches, /home, auth) so that the browser's native
  // install prompt does NOT fire on the public marketing pages.
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Without this, Chrome/Android leaves the layout viewport (and any 100dvh /
  // position:fixed inset) unchanged when the on-screen keyboard opens — it only
  // pans the visual viewport, sliding fixed content off-screen with no way to
  // scroll back to it. This asks the browser to shrink the layout viewport
  // instead, the same way it already does for its own toolbar.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${barlow.variable} ${ibmPlexMono.variable}`} data-scroll-behavior="smooth">
      <head>
        {/* PWA theme colour — also controls browser address bar tint on Android. The paper (lib/user-theme.ts). */}
        <meta name="theme-color" content={DEFAULT_THEME_COLOR} />
        {/* The tab icon (S4 Part B): the 16 px cut at 16, the main cut at 32, under NEW names so every cache fetches
            them; app/favicon.ico carries 16/32/48 for anything that asks for the .ico. No SVG favicon: a browser
            would draw it at 16 from the main cut, which is mush there. */}
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/fl-tab-16.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/fl-tab-32.png" />
        {/* "Add to Home Screen" on an iPhone: a full square (iOS paints transparent corners black). */}
        <link rel="apple-touch-icon" href="/icons/fl-apple-180.png" />
        {/* No-flash attributes (density + user theme) — set on <html> before first paint.
            Lives in the ROOT layout only (never re-created on client nav) so React only ever
            hydrates it; a nested layout would make React re-create it client-side, which it
            can't execute (dev warning + FOUC). Consolidated in lib/no-flash-script.ts. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        {/* Capture the PWA install event as early as possible — before React
            hydrates InstallAppPrompt. Chromium fires `beforeinstallprompt` on
            load, often before the component's effect attaches; missing it means
            the manual "Get the app" trigger can't offer one-tap install (and
            Chrome shows its own native banner because we never suppressed it).
            Stash the event + notify the component. No manifest is set on
            marketing pages, so this only fires where the prompt is mounted. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__flhqInstallEvent=e;window.dispatchEvent(new Event('flhq:install-available'));});window.addEventListener('appinstalled',function(){window.__flhqInstallEvent=null;});})();",
          }}
        />
      </head>
      <body>
        {/* Puts the no-flash attributes back if a root hydration failure rebuilds <html> without them. */}
        <NoFlashRestore />
        {/* Signed out is warm: flips the theme when a session starts or ends without a page load. */}
        <ThemeSessionWatch />
        {/* The legal-pages switch for client components (GST/HST Stage 6.2): null while the pages are off, so no link renders. */}
        <LegalLinksProvider links={resolveLegalLinks()}>
        <OrgNavProvider>
          <a href="#main-content" className="skip-link">Skip to content</a>
          <SiteChrome />
          <main id="main-content">{children}</main>
          <Footer />
          {/* Persistent global bar on public tournament routes (Unified Home IA · Phase 5+3).
              Self-gating (like the other root-mounted chrome): renders the Home·Scores·Chat·
              Account bar (neutral, venue-following, client-resolved identity) ONLY on
              /{orgSlug}/{tournamentSlug}/* — the bottom bar ≤900px, a slim top strip >900px. */}
          <ConsumerNav variant="tournament" />
        </OrgNavProvider>
        </LegalLinksProvider>
        {/* Two-step sign-in, Part 2: the ONE "type your code again" window, for every portal. A press refused for a fresh
            code (or the 30-day re-ask on an open page) opens it in place, then the press is sent again once. */}
        <CodeAgainProvider />
        {/* The store app's own alert-permission screen, shown before Android's box (One App Android session 2); renders nothing
            until something in the app asks, and nothing at all in a browser. */}
        <NativeAlertsWindow />
        {/* Install prompts are mounted per-context, not globally: the fan prompt on
            tournament pages and the member prompt in authenticated shells. The
            marketing root no longer shows an install banner. */}
        {/* Soft "get the new app" nudge — self-gates to legacy per-tournament/
            scorekeeper PWA installs (unified-app Phase 0); renders nothing otherwise. */}
        <LegacyInstallBanner />
        {/* Service worker registration — browser-only, renders nothing */}
        <ServiceWorkerRegistration />
        {/* Keeps --vvh / --vv-offset-top in sync with the real visual viewport — browser-only, renders nothing */}
        <ViewportKeyboardVars />
        {/* Remembers a ?ref= tag on a link we hand out, in this tab only — browser-only, renders nothing */}
        <RefTagCapture />
      </body>
    </html>
  );
}

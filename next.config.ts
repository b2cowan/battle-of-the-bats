import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
import { OWN_HOST_PATTERN } from "./lib/own-hosts";
import { applyClientListFix } from "./lib/build/client-list-fix.js";
import { applyServerChunking } from "./lib/build/server-chunking.js";

// This PC's own LAN addresses (e.g. 192.168.2.200), read at startup so a new DHCP lease needs only
// a dev-server restart, never an edit here.
function ownLanAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((a) => !!a && a.family === "IPv4" && !a.internal)
    .map((a) => a!.address);
}

// `has` clause limiting a redirect to the hosts that are ours (see lib/own-hosts.ts).
const ownHost = [{ type: 'host' as const, value: OWN_HOST_PATTERN }];

const nextConfig: NextConfig = {
  // Phone testing against `npm run dev` (owner, 2026-10-09). Next 16 answers 403 to its dev-only
  // scripts and the hot-reload socket for any origin but localhost, so a page opened on a phone at
  // http://<this PC's LAN IP>:3000 rendered its first server frame and never came alive - the sign-in
  // screen sat on "CHECKING SESSION..." forever, and every button everywhere was dead. Dev-only:
  // production never reads this.
  allowedDevOrigins: ownLanAddresses(),
  // 16.3's `next dev` auto-appends a managed block to AGENTS.md when it detects an AI coding
  // agent. Ours is a governed, hand-authored convention document (its content already points
  // agents at node_modules/next/dist/docs/), so silent framework appends are drift by definition.
  agentRules: false,
  // Next's own build-time TypeScript check is a second, memory-heavy full-project typecheck on
  // top of webpack compilation - and it's redundant with the `npx tsc --noEmit` the /release
  // pre-flight already runs locally before every push. Skipping it here removes that duplicate
  // memory spike from the Amplify build; type safety is still gated, just before the push instead
  // of during it.
  typescript: {
    ignoreBuildErrors: true,
  },
  // ⚠ A FRAMEWORK DEFECT WORKAROUND, NOT A TUNING KNOB (owner, 2026-11-15). 16.3 turned on "optimistic routing": the
  // router predicts a link's route tree from a sibling it already knows instead of asking the server. Our coaches layout's
  // `@stripFacts` slot matches every team page with a catch-all (`teams/[teamId]/[...rest]`, the documented way to blank a
  // slot). For a link to such a page that carries a query (`accounting?section=…`, `schedule?event=…`) whose plain twin was
  // already prefetched, the prediction leaves the catch-all's param unresolved (`reifyRouteTree`'s "should never happen"
  // TODO, still there in 16.4.6), the slot's segment is never written where it is read, and the link re-prefetches about
  // every 300 ms for as long as the page is open (~100 coach links; the release sweep's coach screens never went idle).
  // Off = the pre-16.3 behaviour: the first prefetch of a route asks the server for its tree. Remove only after a probe
  // shows the loop gone on a newer Next (the probe: docs/projects/active/COACH_PREFETCH_LOOP_FIX_PROMPT.md; a local
  // production build, since `next dev` never prefetches on sight). Guarded by tests/unit/prefetch-loop-guard.test.ts.
  experimental: {
    optimisticRouting: false,
  },
  // The legal pages read their frozen text (lib/legal-documents/<doc>/<date>.md) with a path built at request time
  // (lib/legal-page-data.ts), which the build's file tracing cannot follow. Without these includes the deployed pages fail
  // with "no such file" (staging, 2026-11-22: /legal/terms and /legal/privacy answered 500) while every local run works,
  // because the whole repo is there. `/legal/*` is the five pages; `/legal/*/*` the dated "[version]" pages under them.
  // Guarded by tests/unit/legal-documents-trace-guard.test.ts.
  outputFileTracingIncludes: {
    '/legal/*': ['./lib/legal-documents/**/*.md'],
    '/legal/*/*': ['./lib/legal-documents/**/*.md'],
  },
  // The Pitch deck studio lists `public/` folders at request time to say whether each slide's picture file is on disk
  // (app/platform-admin/pitch-deck-studio/page.tsx, `pictureFilePresence`). The tracer cannot tell which folders, so its
  // list named all of `public/` and Amplify shipped a second copy of the site's images in the server folder (48 files,
  // 2.4 MB, the only list that named them). The studio is written for `public/` being absent: it says it cannot tell and
  // leaves that to the build check. Owner ask A15, yes 2026-12-21 (DEPLOY_SIZE_PLAN.md §7, Stage 8). An exclude only
  // removes what a list names; `public/` itself is still served to browsers from the static files.
  // ⚠ It matches only on Linux (Amplify). On Windows Next joins the glob with backslashes, which its matcher reads as
  // escapes, so a local Windows build still lists `public/` here: prove this cut on a stored package, not a local build.
  outputFileTracingExcludes: {
    '/platform-admin/pitch-deck-studio': ['./public/**/*'],
  },
  // The iPhone photo decoder (lib/org-image-resave.ts, Club Website Stage 3 3D) is a WebAssembly build of libheif with its
  // wasm inlined in a ~9 MB script. Left to the bundler it is re-parsed into every server chunk that reaches the re-save;
  // loaded from node_modules it is read once, when a HEIC actually arrives (sharp is on Next's own external list).
  serverExternalPackages: ['heic-decode'],
  // Amplify's build machine is a fixed 8GB, and this app's webpack production build was
  // OOM-killing the build worker even at a 7GB Node heap. Webpack's persistent filesystem
  // cache (serializing the whole compiled module graph to .next/cache after every build)
  // is the likely spike: it holds the old and new graphs in memory at once to write it.
  // Disabling it for production trades some build speed for actually finishing the build.
  //
  // ⚠ A FRAMEWORK DEFECT CORRECTION (owner ruling A1, 2026-12-02). Next 16.4.6's webpack production build copies EVERY
  // interactive component in the app into EVERY screen's client list (the `page_client-reference-manifest.js` beside each
  // screen): its shared start-up entries walk every screen as a "child", and every screen inherits what they collect. That
  // was 60.3 MB, a quarter of the deployed build, with Amplify's 220 MiB cap 2 MB away. We correct it because the cap is
  // a hard platform limit and the copies do nothing: each screen only ever needs its own components. The correction is
  // one rule applied only while Next writes the lists, and the build FAILS if it cannot apply or did not take, so a Next
  // upgrade that moves the internals stops loudly. Remove it (and lib/build/client-list-fix.js) when Next fixes the
  // defect upstream; `npm run check:client-lists` says whether a build still needs it.
  // Plan: docs/projects/active/DEPLOY_SIZE_PLAN.md §3.3 and Stage 1.
  //
  // ⚠ SHARED SERVER HELPERS (owner ruling A3, 2026-12-02). For the production Node server build only (not dev, the client or
  // the edge runtime), webpack is told to share SMALL helpers between route and screen bundles. Next 16.4.6 gives the server
  // only `chunks: 'all', minChunks: 2`, so webpack's defaults apply: a shared piece under 20 KB, or beyond 30 chunks per
  // entry, is copied into every bundle instead of shared. The error-reporting wrapper (1–2 KB) was copied into 349 bundles,
  // and every new API route copies it again. Lowering `minSize` and lifting both request caps emits each once: about 20 MB
  // less, at the price of more, smaller server files (a cold start reads more files; measured on staging before and after).
  // The build FAILS if Next stops giving the server a `splitChunks` object to adjust. Nothing a customer sees changes.
  // Plan: docs/projects/active/DEPLOY_SIZE_PLAN.md §4 row C2 and Stage 2; the change itself: lib/build/server-chunking.js.
  webpack(config, { dev, isServer, nextRuntime }) {
    if (!dev) config.cache = false;
    applyServerChunking(config, { dev, isServer, nextRuntime });
    return applyClientListFix(config, { dev, isServer });
  },
  // Security headers on every response (owner, 2026-10-19, found while answering "can a club mask our address?").
  // Production sent neither: any site could show our admin and coach screens inside its own frame and trick a signed-in
  // user into clicking them (clickjacking), and browsers were never told to stay on HTTPS. frame-ancestors 'self' is the
  // modern rule and X-Frame-Options the older browsers' copy; same-origin frames (the dev email preview) still work. A
  // club's own domain (Club Tier 4e) serves its pages as 'self' too. HSTS stays on THIS host only: includeSubDomains
  // would also force HTTPS on any subdomain we have not audited (an email link-tracking host, say), and preload is a
  // commitment that is hard to undo, so neither is set. Pinned by tests/unit/security-headers.test.ts.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          // REPORT-ONLY, enforces nothing (Club Website Stage 4 add-on, a club's own Instagram post behind a tap, 2026-12-04):
          // the frames our pages may load. Census 2026-12-04: every frame the product makes is same-origin ('self': the
          // public-site preview) or an about:srcdoc shell (the email and phone previews, which inherit this page's policy and
          // need no entry); no Stripe.js, map, video or PDF frame exists. Instagram's own post frame is the one outside one
          // (frame only, never Instagram's script: our page loads nothing from Instagram). A browser that sees a frame from
          // anywhere else writes a line in ITS OWN console. No report-uri/report-to on purpose: an endpoint would collect
          // visitors' page addresses (a /legal question). A new outside frame adds its origin here; enforcing is a later call.
          { key: 'Content-Security-Policy-Report-Only', value: "frame-src 'self' https://www.instagram.com" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Redirect .com to .ca (canonical domain)
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'fieldlogichq.com' }],
        destination: 'https://www.fieldlogichq.ca/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.fieldlogichq.com' }],
        destination: 'https://www.fieldlogichq.ca/:path*',
        permanent: true,
      },
      // One canonical host (owner ruling 2026-08-08, finalized the same day after the live matrix
      // passed): the .ca apex forwards PERMANENTLY to www so sessions, cookies-set-with-redirects
      // and search all live on ONE address. Stripe's LIVE webhook was repointed to www BEFORE this
      // shipped (webhook deliveries do not follow redirects).
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'fieldlogichq.ca' }],
        destination: 'https://www.fieldlogichq.ca/:path*',
        permanent: true,
      },
      // A bare club page address (/news, /results, ...) on OUR hosts names no club, so it lands on the FieldLogicHQ home
      // (loose ends Session C, ask 5, owner 2026-12-21). These were pre-multi-tenancy forwards to ONE club, Milton Bats
      // (Phase 3, 2026-05-02) - a leftover, not a demo shortcut - so a visitor to fieldlogichq's own /news opened one real
      // club's tournament. NOT permanent: no browser should learn this one, in case a bare address is ever given a job.
      // ⚠ A browser that followed the OLD permanent redirect may remember it until its cache clears; nothing here can undo that.
      // Our own hosts ONLY (Club Tier 4e): a club's own web address (www.lakeshorelynx.ca) is not ours, and there /teams is
      // THAT club's Teams page. A host that is not listed is by definition a club's, so the list is the safe side to keep.
      // `/schedule` is NOT here since One app R1 Session 3 (owner 2026-12-18, A: retire it): it is the signed-in app's
      // Schedule tab. Production's access logs showed no visit to it in the two weeks before (2026-12-04 to 12-18).
      { source: '/results',      has: ownHost, destination: '/', permanent: false },
      { source: '/register',     has: ownHost, destination: '/', permanent: false },
      { source: '/rules',        has: ownHost, destination: '/', permanent: false },
      { source: '/news',         has: ownHost, destination: '/', permanent: false },
      { source: '/teams',        has: ownHost, destination: '/', permanent: false },
      { source: '/teams/:id',    has: ownHost, destination: '/', permanent: false },
      { source: '/admin/:path*', has: ownHost, destination: '/', permanent: false },
      // Run a tournament's step 1 moved to /start/tournament when its intro page folded into it (The first look, Ask 6,
      // 2026-10-19). An old /auth/signup link forwards there before any render, its query (the pricing page's plan and
      // billing) passed through; `?account=1` is the account-only sign-up and stays. Not permanent: the address still
      // serves account-only, so no browser should learn to skip it.
      { source: '/auth/signup', missing: [{ type: 'query', key: 'account', value: '1' }], destination: '/start/tournament', permanent: false },
      // The four pre-rename product pages (/platform/accounting, /house-league, /rep-teams, /tournaments) were retired in
      // The public face, warm: S4 (owner, 2026-10-23): nothing linked to them, they were out of the sitemap, and the warm
      // marketing set would have left them dark under a warm bar. An old bookmark or search result lands on the home page.
      { source: '/platform/:page(accounting|house-league|rep-teams|tournaments)', destination: '/', permanent: true },
      // Families › Emails became Communications (Club Communications Stage 1, ask 7): a bookmark or an old notification's
      // link still lands. It forwards HERE, before any page renders, because the Families layout refuses an admin without
      // the Families book before a page under it could forward (T23); the destination applies Communications' own gate.
      // Not permanent: no browser should learn it, in case the address is ever used again.
      { source: '/:orgSlug/admin/families/emails', has: ownHost, destination: '/:orgSlug/admin/club-emails', permanent: false },
      // The two public demos are RETIRED (owner 2026-11-25). Their old addresses — the chooser, both doors and both switch
      // screens — sit in shared links and QR codes, so they land on pricing (Ask A1 ruled A) with a permanent redirect and
      // never touch a session. `:path*` also matches the bare `/see-it-live`. Plan: RETIRE_PUBLIC_DEMOS_PLAN.md, D2.
      { source: '/demos', has: ownHost, destination: '/pricing', permanent: true },
      { source: '/see-it-live/:path*', has: ownHost, destination: '/pricing', permanent: true },
    ];
  },
};

export default nextConfig;

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { STORE_HIDDEN_PATHS, isStoreHiddenPath } from '../../lib/app-shell.ts';
import { filesUnder, readCodeOnly as readCode, readSource, sourceExists } from './_source-code';

/**
 * ⚖ OUR PLANS ARE NOT SOLD IN THE STORE APP (plan docs/projects/active/ONE_APP_PLAN.md §8.3 and Ask 11, ruled
 * 2026-12-11; built in One app, Android session 1, 2026-12-12). Apple and Google both refuse an app that shows a price,
 * an upgrade button or a link to buy our plans outside their own purchase system, and a routine WEB release reaches the
 * app with no store review. So the build holds it, the way chat-pause-guard holds the paused chat.
 *
 * Every line of app/ and components/ that shows a price, names a plan, offers an upgrade, or links to the pricing page,
 * the plan chooser, a persona page or the Premium sign-up must be ONE of:
 *   1. on a route the app never reaches (lib/app-shell.ts STORE_HIDDEN_PATHS; proxy.ts sends the app to its front door);
 *   2. beside the app marker: `data-store-hidden` (hidden before first paint, app/globals.css), `isAppShell()`, or the
 *      Footer's `hiddenInStoreApp` within a few lines;
 *   3. in ALLOWLIST below, with the reason; a file kept as `ok` also carries a regex its code must match, proving the gate.
 * A line in none of them fails the build. A new door to our plans is a decision: gate it, or name it here and say why.
 *
 * ⚠ The A2 entries are NOT gated. They are the admin and coach portals' billing pages, plan panels, lock lines, upgrade
 * dialogs, the free coach portal's Premium teasers and explore catalogue, and onboarding's plan step, which Stage A2
 * gives a store-app reading (owner 2026-12-12: left for A2). **The app is not fit for Google's closed test, or any store
 * submission, until the A2 list below is empty.** Never move an entry to another kind to make the list shorter.
 *
 * Out of the scan, with the reason: lib/ (copy and link suppliers — they show nothing; the screens that import them are
 * scanned, and the link builders are patterns of their own), app/api/ (server answers; the screens that show them are
 * scanned), tests.
 */


const PATTERNS: [kind: string, re: RegExp][] = [
  ['pricing-link', /['"`]\/pricing(?:[?#/'"`])/],
  ['plan-chooser', /['"`]\/start(?:[?#/'"`])|['"`]\/coaches\/start\b|\bCOACHES_START_PATH\b|\bSTART_DOOR_PATH\b/],
  ['persona-page', /['"`]\/for-(?:clubs|leagues|tournament-organizers|coaches)\b/],
  ['price', /\.(?:monthlyPrice|annualPrice)\b|\b(?:formatPlanPeriodPrice|formatPriceAmount|formatAnnualSavings|planTrialLine|clubTrialLine)\(/],
  ['acquisition-link', /\b(?:buildTournamentAcquisitionHref|buildTeamWorkspaceAcquisitionHref)\(/],
  ['plan-surface', /<(?:PricingSection|BillingBody|PlanArticlePanel|PlanPanelDrawer|PlanMoveDialog|PlanCycleDialog|PlanLockLine|PlanLockedTool|UpgradeGate|TeamCapDialog|CoachExploreCatalog|ScopeShelf|ScopeCeilingInterest)\b/],
  ['upgrade-words', /\bUpgrade to\b/],
  ['plan-name', /\b(?:Tournament Plus|League Plus|Club · Association|Premium Coaches Portal)\b/],
];

/** The app marker beside a hit (the line itself, the 6 code lines above or the 4 below — a JSX element's attributes). */
const MARKER = /data-store-hidden|data-store-only|\bisAppShell\(|\bhiddenInStoreApp\(/;

type Entry = {
  /** A repo-relative file, or a folder ending in `/` (everything under it). */
  path: string;
  /** A2: not gated yet, by ruling. hidden-route-only: mounted only behind hidden routes (checked below). ok: gated, staff
   *  only, or not a door a person taps. */
  kind: 'A2' | 'hidden-route-only' | 'ok';
  why: string;
  /** For a FILE kept as `ok`: what gates it, as its code must read it. */
  proof?: RegExp;
};

const ALLOWLIST: Entry[] = [
  // ── A2: the store-app reading is Stage A2's. NOT gated today; the app is not store-ready until this group is empty ──
  { path: 'app/[orgSlug]/admin/', kind: 'A2', why: 'the admin portal: Plan & billing, onboarding\'s plan step, Tournament Plus lock lines, upgrade copy' },
  { path: 'components/admin/', kind: 'A2', why: 'the admin portal\'s kit: lock lines, the team-cap and plan dialogs, Plan & billing in the bars, seat limits' },
  { path: 'components/billing/', kind: 'A2', why: 'Plan & billing itself: plan panel, move and cycle dialogs, the billing body, the ended wall' },
  { path: 'app/[orgSlug]/coaches/', kind: 'A2', why: 'the Premium Coaches Portal: its Plan & billing page and plan wall' },
  { path: 'app/coaches/', kind: 'A2', why: 'the free coach portal: the team home, explore and the post-checkout page (its /coaches/start is a hidden route)' },
  { path: 'components/coaches/CoachExploreCatalog.tsx', kind: 'A2', why: 'the free coach portal\'s explore catalogue: Premium price, "Upgrade to Premium"' },
  { path: 'components/coaches/ScopeShelf.tsx', kind: 'A2', why: 'the free coach portal\'s Premium teaser' },
  { path: 'components/coaches/ScopeCeilingInterest.tsx', kind: 'A2', why: 'the free coach portal\'s "Upgrade to Premium" at the scope ceiling' },
  { path: 'components/coaches/CoachTournamentRecord.tsx', kind: 'A2', why: 'a coach\'s tournament record: the afterglow link to pricing' },
  { path: 'components/help/ExportAvailabilityTable.tsx', kind: 'A2', why: 'admin help: which exports need which plan' },

  // ── ok · staff only: no customer reaches these, in the app or anywhere ──
  { path: 'app/platform-admin/', kind: 'ok', why: 'platform admin (our staff)' },
  { path: 'components/platform-admin/', kind: 'ok', why: 'platform admin (our staff)' },
  { path: 'app/dev/', kind: 'ok', why: 'dev-only previews' },

  // ── ok · gated: reads the marker, proved by the regex ──
  { path: 'app/page.tsx', kind: 'ok', why: 'the marketing home renders only after the app has been sent to its front door (lib/app-front-door.ts, pinned below), and a workspace destination that is itself a plan page goes to the directory',
    proof: /const inStoreApp = isAppShellUserAgent\(\(await headers\(\)\)\.get\('user-agent'\)\);\s*if \(source === 'pwa' \|\| source === 'app' \|\| inStoreApp\) \{\s*redirect\(await appFrontDoorDestination\(\{ inStoreApp \}\)\);\s*\}/ },
  { path: 'app/(consumer)/auth/login/page.tsx', kind: 'ok', why: '"Get started" is swapped for "Create an account" in the app',
    proof: /New here\?\{' '\}\s*<Link href=\{getStartedHref\}[^>]*data-store-hidden="">Get started<\/Link>\s*<Link href=\{accountSignupHref\}[^>]*data-store-only="">Create an account<\/Link>/ },
  { path: 'components/Footer.tsx', kind: 'ok', why: 'its link arrays render through hiddenInStoreApp',
    proof: /const hidden = links\.map\(hiddenInStoreApp\);[\s\S]*?<li key=\{href\} data-store-hidden=\{hidden\[i\] \? '' : undefined\}>/ },
  { path: 'components/Navbar.tsx', kind: 'ok', why: 'the plan and persona links, both of their containers, and the CTA are hidden in the app',
    proof: /className=\{styles\.marketingLinks\} data-store-hidden=""[\s\S]*className=\{styles\.marketingCta\} data-store-hidden=""[\s\S]*aria-label="Main navigation" data-store-hidden=""/ },
  { path: 'components/consumer/StartMenu.tsx', kind: 'ok', why: 'the whole menu is hidden in the app',
    proof: /className=\{styles\.startWrap\} ref=\{wrapRef\} data-store-hidden=""/ },
  { path: 'components/marketing/PoweredByBadge.tsx', kind: 'ok', why: 'the badge is hidden in the app',
    proof: /aria-label="Tournament platform attribution"\s*data-store-hidden=""/ },
  { path: 'components/marketing/TournamentAcquisitionBanner.tsx', kind: 'ok', why: 'the banner never leaves its hidden state in the app',
    proof: /window\.setTimeout\(\(\) => \{\s*if \(isAppShell\(\)\) return;/ },
  { path: 'app/changelog/page.tsx', kind: 'ok', why: 'the closing call to action is hidden in the app',
    proof: /<section className=\{cn\(kit\.section, kit\.band, kit\.center\)\} data-store-hidden="">/ },
  { path: 'app/(consumer)/chat/ChatPreview.tsx', kind: 'ok', why: 'both doors are hidden in the app',
    proof: /className=\{styles\.doors\} data-store-hidden=""/ },

  // ── mounted only on routes the app never reaches (each importer is checked below) ──
  { path: 'components/PricingSection.tsx', kind: 'hidden-route-only', why: 'the plan cards: the pricing page, the marketing home, admin onboarding' },
  { path: 'components/EarlyAccessModalTrigger.tsx', kind: 'hidden-route-only', why: 'the early-access window of the marketing pages' },
  { path: 'components/EarlyAccessForm.tsx', kind: 'hidden-route-only', why: 'the early-access window of the marketing pages' },
  { path: 'components/marketing/ProspectDeckPage.tsx', kind: 'hidden-route-only', why: 'the prospect decks (/pitch)' },
  { path: 'app/team/TeamSignupClient.tsx', kind: 'hidden-route-only', why: 'the Premium sign-up (/coaches/start)' },
  { path: 'components/coaches/CoachStartInterest.tsx', kind: 'hidden-route-only', why: 'the Premium interest page (/coaches/start)' },

  // ── ok · not a door a person taps ──
  { path: 'app/sitemap.ts', kind: 'ok', why: 'the crawlers\' sitemap', proof: /MetadataRoute\.Sitemap/ },
  { path: 'app/team/page.tsx', kind: 'ok', why: 'a server redirect to /coaches/start; the proxy sends the app on to its front door',
    proof: /redirect\(pathWithSearchParams\(COACHES_START_PATH/ },
  { path: 'app/(consumer)/auth/suspended/page.tsx', kind: 'ok', why: 'a server redirect to /start; the proxy sends the app on to its front door',
    proof: /if \(!suspended\) redirect\('\/start'\);/ },
  { path: 'components/InstallAppPrompt.tsx', kind: 'ok', why: 'a list of paths where the install banner does not mount',
    proof: /const SIGN_UP_STEP_PREFIXES = \['\/start'/ },
  { path: 'components/marketing/tournament-acquisition.ts', kind: 'ok', why: 'the acquisition link builders; their callers match `acquisition-link`',
    proof: /export function buildTournamentAcquisitionHref/ },
];

const covers = (e: Entry, file: string) => (e.path.endsWith('/') ? file.startsWith(e.path) : file === e.path);
const entryFor = (file: string) => ALLOWLIST.find((e) => covers(e, file));

/** The route an app/ file serves: route groups and parallel-route slots dropped, the file name dropped. */
function routeOf(file: string): string | null {
  if (!file.startsWith('app/')) return null;
  const dirs = file.split('/').slice(1, -1).filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith('@'));
  return '/' + dirs.join('/');
}
const onHiddenRoute = (file: string) => {
  const route = routeOf(file);
  return route !== null && isStoreHiddenPath(route);
};

const FILES = ['app', 'components']
  .flatMap((dir) => [...filesUnder(dir, '.tsx'), ...filesUnder(dir, '.ts')])
  .filter((f) => !f.startsWith('app/api/') && !/\.test\.tsx?$/.test(f));
/** Each file's code, read once: the scan, the proofs and the import map below all read from here. */
const CODE = new Map(FILES.map((f) => [f, readCode(f)]));

/** Who imports whom, resolved (`@/` and relative specifiers; extension or index), so two files of one name never collide. */
const IMPORTERS = new Map<string, string[]>();
const resolveSpec = (from: string, spec: string) => {
  const rel = spec.startsWith('@/') ? spec.slice(2)
    : spec.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(from), spec)) : null;
  return rel === null ? undefined : [`${rel}.tsx`, `${rel}.ts`, `${rel}/index.tsx`, `${rel}/index.ts`, rel].find((c) => CODE.has(c));
};
for (const [file, code] of CODE) {
  for (const [, spec] of code.matchAll(/(?:from\s+|import\s*\(\s*)['"]([^'"]+)['"]/g)) {
    const target = resolveSpec(file, spec);
    if (target && target !== file) IMPORTERS.set(target, [...(IMPORTERS.get(target) ?? []), file]);
  }
}

type Hit = { file: string; line: number; kind: string; text: string };
const HITS: Hit[] = [];
const MARKED = new Set<Hit>();
for (const [file, code] of CODE) {
  const lines = code.split('\n');
  lines.forEach((text, i) => {
    if (/^\s*import\s/.test(text)) return;
    for (const [kind, re] of PATTERNS) {
      if (!re.test(text)) continue;
      const hit = { file, line: i + 1, kind, text: text.trim() };
      HITS.push(hit);
      if (lines.slice(Math.max(0, i - 6), i + 5).some((l) => MARKER.test(l))) MARKED.add(hit);
    }
  });
}

describe('our plans are not sold in the store app: every door to them is gated or named', () => {
  it('the scan finds the surfaces it is meant to find (a broken pattern would pass everything)', () => {
    for (const [file, kind] of [
      ['app/pricing/page.tsx', 'price'],
      ['components/PricingSection.tsx', 'plan-chooser'],
      ['components/Navbar.tsx', 'pricing-link'],
      ['components/billing/BillingBody.tsx', 'price'],
    ] as const) {
      assert.ok(HITS.some((h) => h.file === file && h.kind === kind), `expected a ${kind} hit in ${file}`);
    }
  });

  it('every hit is on a hidden route, beside the app marker, or in the allowlist', () => {
    const loose = HITS.filter((h) => !onHiddenRoute(h.file) && !MARKED.has(h) && !entryFor(h.file));
    assert.deepEqual(
      loose.map((h) => `${h.file}:${h.line} [${h.kind}] ${h.text.slice(0, 120)}`),
      [],
      'A door to our plans that the store app can reach. Hide it in the app (data-store-hidden, see app/globals.css) or, '
        + 'if it is an admin or coach billing surface, add it to the A2 list with its reason.',
    );
  });

  it('every allowlist entry is real, still needed, and proves its gate', () => {
    for (const e of ALLOWLIST) {
      assert.ok(sourceExists(e.path), `allowlist names a path that is gone: ${e.path}`);
      if (!e.path.endsWith('/')) {
        assert.ok(HITS.some((h) => h.file === e.path), `allowlist entry no longer has a hit; remove it: ${e.path}`);
      }
      if (e.kind === 'A2') {
        assert.equal(e.proof, undefined, `an A2 entry is NOT gated; it has no proof: ${e.path}`);
        continue;
      }
      if (e.kind === 'ok' && !e.path.endsWith('/')) {
        assert.ok(e.proof, `a file kept as ok proves its gate: ${e.path}`);
        assert.match(CODE.get(e.path) ?? readCode(e.path), e.proof!, `${e.path}: ${e.why}`);
      }
    }
  });

  const importersOf = (file: string) => IMPORTERS.get(file) ?? [];
  /** Only ever on screens the app cannot reach, or on A2 screens: a hidden route, the marketing branch of the home page
   *  (below the app's redirect, proved above), an A2 surface, or a module every importer of which is one of those.
   *  One answer per file, kept (an import cycle reads as "behind" while it is being decided, as a seen-set would). */
  const behind = new Map<string, boolean>();
  const onlyBehindHiddenOrA2 = (file: string): boolean => {
    if (onHiddenRoute(file) || file === 'app/page.tsx' || entryFor(file)?.kind === 'A2') return true;
    const known = behind.get(file);
    if (known !== undefined) return known;
    behind.set(file, true);
    const importers = importersOf(file);
    const answer = importers.length > 0 && importers.every(onlyBehindHiddenOrA2);
    behind.set(file, answer);
    return answer;
  };

  it('a component kept only for hidden routes is mounted only behind them (or on A2 screens)', () => {
    for (const e of ALLOWLIST.filter((x) => x.kind === 'hidden-route-only')) {
      const importers = importersOf(e.path);
      assert.ok(importers.length > 0, `${e.path} has no importer; remove it and its entry`);
      for (const imp of importers) {
        assert.ok(onlyBehindHiddenOrA2(imp), `${e.path} is mounted by ${imp}, which the store app can reach`);
      }
    }
  });
});

describe('the hidden routes are held by the proxy and the page swap by one pair of global rules', () => {
  const proxy = readCode('proxy.ts');
  const matcher = proxy.slice(proxy.indexOf('export const config'));

  it('the proxy\'s matcher lists every hidden path, for the app\'s requests only (a matcher cannot read the array)', () => {
    // The marker as a literal: lib/app-shell.ts APP_SHELL_UA_TOKEN. Browsers skip the proxy on these pages.
    const forApp = (source: string) =>
      matcher.includes(`{ source: '${source}', has: [{ type: 'header', key: 'user-agent', value: '.*FieldLogicHQApp/.*' }] }`);
    for (const p of STORE_HIDDEN_PATHS) {
      if (p === '/coaches/start') {
        assert.match(matcher, /'\/coaches\/:path\*'/);
        continue;
      }
      assert.ok(forApp(p) && forApp(`${p}/:path*`), `proxy matcher is missing ${p}, for the app`);
    }
  });

  it('the app is sent to its front door, privately', () => {
    assert.match(proxy, /if \(isStoreHiddenPath\(pathname\) && isAppShellUserAgent\(request\.headers\.get\('user-agent'\)\)\) \{/);
    assert.match(proxy, /url\.pathname = '\/';\s*url\.search = '\?source=app';/);
    assert.match(proxy, /appRes\.headers\.set\('Cache-Control', 'private, no-store'\);\s*appRes\.headers\.set\('Vary', 'User-Agent'\);/);
  });

  it('the app\'s front door is a forward, never a page: `/` goes to the front-door route, which sends plan pages to the directory', () => {
    // Left to app/page.tsx, an in-app tap drew the front door's empty frame before moving on (Pixel 9, 2026-12-13).
    assert.ok(matcher.includes(`{ source: '/', has: [{ type: 'header', key: 'user-agent', value: '.*FieldLogicHQApp/.*' }] }`),
      'proxy matcher must admit `/` for the app');
    assert.match(proxy, /if \(pathname === '\/' && isAppShellUserAgent\(request\.headers\.get\('user-agent'\)\)\) \{\s*const doorRes = NextResponse\.rewrite\(new URL\('\/api\/app\/front-door', request\.url\)\);/);
    assert.match(readCode('app/api/app/front-door/route.ts'), /appFrontDoorDestination\(\{ inStoreApp: true \}\)[\s\S]*'Cache-Control', 'private, no-store'/);
    const rule = readCode('lib/app-front-door.ts');
    assert.match(rule, /if \(!user\?\.email\) return '\/discover';/);
    assert.match(rule, /return inStoreApp && isStoreHiddenPath\(destination\.split\(\/\[\?#\]\/\)\[0\]\) \? '\/discover' : destination;/);
  });

  it('data-store-hidden and data-store-only are decided by the no-flash attribute', () => {
    const css = readSource('app/globals.css');
    assert.match(css, /html\[data-app-shell\] \[data-store-hidden\] \{ display: none !important; \}/);
    assert.match(css, /html:not\(\[data-app-shell\]\) \[data-store-only\] \{ display: none !important; \}/);
  });
});

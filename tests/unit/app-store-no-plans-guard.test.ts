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
 *   2. beside the app marker: `data-store-hidden` / `data-store-only` (decided before first paint, app/globals.css),
 *      `isAppShell()`, the Footer's `hiddenInStoreApp`, or `inApp` (a file that uses it reads it from useInStoreApp,
 *      checked below) within a few lines;
 *   3. a mount of a component that gates ITSELF (GATED_COMPONENTS: the lock line, Plan & billing, the team-cap window,
 *      the free coach portal's Premium teasers), whose own file proves the gate;
 *   4. a FACT: the plan a club or coach HAS, named as a fact (owner ruling 2026-12-14, "plan as a fact, no link"), listed
 *      line by line in FACTS;
 *   5. in ALLOWLIST below, with the reason; a file kept as `ok` also carries a regex its code must match, proving the gate.
 * A line in none of them fails the build. A new door to our plans is a decision: gate it, or name it here and say why.
 *
 * ⚖ Stage A2 (built 2026-12-14, on the owner's ruling "plan as a fact, no link"): the admin and coach portals' billing
 * pages, plan panels, lock lines, upgrade dialogs, the free coach portal's Premium teasers and onboarding's plan step all
 * have their store-app reading, and the "not gated yet" list is gone. Under the check sits a stylesheet safety net
 * (app/globals.css, pinned below): in the app no link asks for a plan's panel or leads to a page the app never shows.
 * Help articles (lib/help-content) are held by their own check, app-store-help-hidden.test.ts (built 2026-12-14, owner:
 * "hide the buying instructions, keep the plan facts"): a buying instruction there is hidden in the app or named with its
 * reason. Still not seen by either scan, and owed (plan ONE_APP_PLAN.md §9): plan words in server error messages
 * (app/api) that a screen shows as they come.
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
const MARKER = /data-store-hidden|data-store-only|\bisAppShell\(|\bhiddenInStoreApp\(|\binApp\b/;
/** The hook every `inApp` must come from (lib/hooks/useInStoreApp.ts), or a parameter its caller fills with isAppShell(). */
const IN_APP_SOURCE = /const inApp = useInStoreApp\(\);|\binApp: boolean\b/;

type Entry = {
  /** A repo-relative file, or a folder ending in `/` (everything under it). */
  path: string;
  /** hidden-route-only: mounted only behind hidden routes or a GATE (checked below). behind-gate: the same, for a piece of
   *  a gated screen. ok: gated, staff only, or not a door a person taps. */
  kind: 'hidden-route-only' | 'behind-gate' | 'ok';
  why: string;
  /** For a FILE kept as `ok`: what gates it, as its code must read it. */
  proof?: RegExp;
  /** This file decides, for everything it mounts, that none of it shows in the app (proof required). */
  gate?: true;
};

/** Components that gate themselves: a mount of one is covered by the proof in its own file (an `ok` entry with `gate`). */
const GATED_COMPONENTS: Record<string, string> = {
  PlanLockLine: 'components/admin/tournament/PlanLockLine.tsx',
  PlanLockedTool: 'components/admin/tournament/PlanLockLine.tsx',
  BillingBody: 'components/billing/BillingBody.tsx',
  TeamCapDialog: 'components/admin/kit/club/TeamCapDialog.tsx',
  ScopeShelf: 'components/coaches/ScopeShelf.tsx',
  ScopeCeilingInterest: 'components/coaches/ScopeCeilingInterest.tsx',
  CoachExploreCatalog: 'components/coaches/CoachExploreCatalog.tsx',
};

/** The plan a club or coach HAS, said as a fact (owner ruling 2026-12-14): one line each, never a whole file. */
const FACTS: { path: string; text: RegExp; why: string }[] = [
  { path: 'app/[orgSlug]/coaches/teams/[teamId]/page.tsx', text: /^helpLabel="Premium Coaches Portal"$/, why: 'the Premium team overview\'s help button names the portal the coach is in' },
  { path: 'app/coaches/checkout/complete/page.tsx', text: /^title: 'Premium Coaches Portal',$/, why: 'the tab title after a purchase made on the web' },
];

/** Files that mount a plan screen only behind a gate of their own; no hit of their own is required. */
const GATE_FILES: { path: string; why: string; proof: RegExp }[] = [
  { path: 'app/[orgSlug]/admin/org/billing/mock-portal/page.tsx', why: 'the billing mock is off unless switched on for a test (never on production)',
    proof: /if \(!isBillingMockEnabled\(\)\) notFound\(\);/ },
];

const ALLOWLIST: Entry[] = [
  // ── ok · gated, Stage A2 (ruled 2026-12-14: plan as a fact, no link) ──
  { path: 'components/billing/BillingBody.tsx', kind: 'ok', gate: true, why: 'Plan & billing: in the app, the plan as a fact (name, status, paid-through date) and "managed on the web"; the billing body never mounts there',
    proof: /const inApp = useInStoreApp\(\);[\s\S]*if \(inApp\) return <StorePlanFact org=\{currentOrg\} \/>;[\s\S]*<StorePlanFact org=\{org\} \/>\s*<div data-store-hidden=""><BillingBodyView snapshot=/ },
  { path: 'components/admin/tournament/PlanLockLine.tsx', kind: 'ok', gate: true, why: 'the lock line and the locked menu row: in the app no plan named and nothing opened',
    proof: /<span data-store-hidden=""><RepChip>\{plan\}<\/RepChip><\/span><span data-store-only=""[\s\S]*return inApp\s*\? <CoachToolbarMenuItem icon=\{icon\} label=\{label\} onSelect=\{\(\) => \{\}\} disabled \/>[\s\S]*<Link href=\{href\} className=\{styles\.line\}[^>]*data-store-hidden="">[\s\S]*<span className=\{styles\.line\} data-store-only="">/ },
  { path: 'components/billing/PlanPanelHost.tsx', kind: 'ok', gate: true, why: 'the plan panel never opens in the app',
    proof: /const inApp = useInStoreApp\(\);\s*return plan && !inApp \? <PlanPanelDrawer/ },
  { path: 'components/admin/kit/club/TeamCapDialog.tsx', kind: 'ok', gate: true, why: 'the team cap in the app: the limit as a fact and Archive, no move and no "Contact us"',
    proof: /const inApp = useInStoreApp\(\);[\s\S]*if \(inApp\) \{\s*return \([\s\S]*?<\/KitDialog>\s*\);\s*\}\s*if \(moving && refusal\.moveUp\)/ },
  { path: 'app/[orgSlug]/admin/onboarding/page.tsx', kind: 'ok', gate: true, why: 'onboarding: the plan step and the plan chooser are one plain line in the app',
    proof: /if \(planChoiceRequired && inApp\) \{\s*return <CoachWelcomeCard[\s\S]*\{planChooserOpen && !inApp && [\s\S]*\{planChooserOpen && !inApp && / },
  { path: 'components/coaches/ScopeShelf.tsx', kind: 'ok', gate: true, why: 'the free coach portal\'s Premium teaser is hidden in the app',
    proof: /<footer className=\{styles\.footer\} data-store-hidden="">/ },
  { path: 'components/coaches/ScopeCeilingInterest.tsx', kind: 'ok', gate: true, why: 'both forms of the scope-ceiling panel are hidden in the app',
    proof: /<div className=\{styles\.panel\} data-store-hidden="">[\s\S]*<div className=\{styles\.panel\} data-store-hidden="">/ },
  { path: 'components/coaches/CoachExploreCatalog.tsx', kind: 'ok', gate: true, why: 'Explore keeps its free tools in the app; the Premium block and the organization nudge are hidden',
    proof: /className=\{styles\.premiumBlock\}[^>]*data-store-hidden="">[\s\S]*className=\{styles\.orgNudge\}\s*data-store-hidden=""/ },
  { path: 'components/coaches/CoachTournamentRecord.tsx', kind: 'ok', why: 'the afterglow card (Premium and the organizer pitch) is hidden in the app',
    proof: /<div className=\{`card \$\{styles\.afterglow\}`\} data-store-hidden="">/ },
  { path: 'app/coaches/page.tsx', kind: 'ok', why: 'the free coach home\'s two pitch banners and its start link are hidden in the app (they lead to pages the app never shows)',
    proof: /<div className=\{styles\.pitchBanner\} data-store-hidden="">[\s\S]*<div className=\{styles\.pitchBanner\} data-store-hidden="">/ },
  { path: 'components/help/ExportAvailabilityTable.tsx', kind: 'ok', why: 'the "Plan required" column is hidden in the app',
    proof: /<th data-store-hidden="">Plan required<\/th>[\s\S]*<td data-store-hidden="">\{e\.minPlan \? PLAN_LABEL/ },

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

  // ── pieces of a gated screen: every importer is a gate (checked below) ──
  { path: 'components/billing/PlanArticlePanel.tsx', kind: 'behind-gate', why: 'the plan panel: mounted by Plan & billing\'s body and the panel drawer' },
  { path: 'components/billing/PlanCycleDialog.tsx', kind: 'behind-gate', why: 'the monthly or yearly choice before a checkout' },
  { path: 'components/billing/PlanMoveDialog.tsx', kind: 'behind-gate', why: 'the move window: Plan & billing and the team cap' },
  { path: 'components/billing/PlanPanelDrawer.tsx', kind: 'behind-gate', why: 'the panel drawer the host opens' },
  { path: 'app/[orgSlug]/admin/onboarding/PlanStep.tsx', kind: 'behind-gate', why: 'onboarding\'s plan step' },
  { path: 'app/[orgSlug]/admin/onboarding/PaidPlanStep.tsx', kind: 'behind-gate', why: 'onboarding\'s paid plan step' },
  { path: 'app/[orgSlug]/admin/onboarding/AddressStep.tsx', kind: 'behind-gate', why: 'the billing address before a paid plan' },
  { path: 'app/[orgSlug]/admin/onboarding/PlanStepParts.tsx', kind: 'behind-gate', why: 'the plan steps\' shared parts' },
  { path: 'app/[orgSlug]/admin/org/billing/mock-portal/MockPortalClient.tsx', kind: 'behind-gate', why: 'the billing mock (a test tool)' },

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

/** A mount of a self-gating component: the hit's tag is in GATED_COMPONENTS. */
const gatedMount = (h: { kind: string; text: string }) =>
  h.kind === 'plan-surface' && Object.keys(GATED_COMPONENTS).some((name) => new RegExp(`<${name}\\b`).test(h.text));
const factFor = (h: { file: string; kind: string; text: string }) =>
  FACTS.find((x) => x.path === h.file && h.kind === 'plan-name' && x.text.test(h.text));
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
    const loose = HITS.filter((h) => !onHiddenRoute(h.file) && !MARKED.has(h) && !entryFor(h.file) && !gatedMount(h) && !factFor(h));
    assert.deepEqual(
      loose.map((h) => `${h.file}:${h.line} [${h.kind}] ${h.text.slice(0, 120)}`),
      [],
      'A door to our plans that the store app can reach. Hide it in the app (data-store-hidden, see app/globals.css, or '
        + 'useInStoreApp for words chosen at a tap), or, if it is the plan the club or coach HAS, add it to FACTS with its reason.',
    );
  });

  it('every allowlist entry is real, still needed, and proves its gate', () => {
    for (const e of ALLOWLIST) {
      assert.ok(sourceExists(e.path), `allowlist names a path that is gone: ${e.path}`);
      if (!e.path.endsWith('/')) {
        assert.ok(HITS.some((h) => h.file === e.path), `allowlist entry no longer has a hit; remove it: ${e.path}`);
      }
      if (e.gate) assert.ok(e.kind === 'ok' && e.proof, `a gate proves its gate: ${e.path}`);
      if (e.kind === 'ok' && !e.path.endsWith('/')) {
        assert.ok(e.proof, `a file kept as ok proves its gate: ${e.path}`);
        assert.match(CODE.get(e.path) ?? readCode(e.path), e.proof!, `${e.path}: ${e.why}`);
      }
    }
  });

  it('every self-gating component, fact and gate file is real and proves itself', () => {
    for (const [name, file] of Object.entries(GATED_COMPONENTS)) {
      const e = entryFor(file);
      assert.ok(e?.gate && e.proof, `${name} is counted as gating itself, so ${file} is an ok entry with gate and proof`);
      assert.match(CODE.get(file) ?? '', new RegExp(`export (?:default )?(?:async )?function ${name}\\b`), `${file} defines ${name}`);
    }
    for (const x of FACTS) {
      assert.ok(HITS.some((h) => h.file === x.path && h.kind === 'plan-name' && x.text.test(h.text)), `a FACTS line no longer matches; remove it: ${x.path}`);
    }
    for (const g of GATE_FILES) assert.match(readCode(g.path), g.proof, `${g.path}: ${g.why}`);
  });

  it('a hit marked only by `inApp` reads it from useInStoreApp (or from a caller that passes isAppShell())', () => {
    const marker = /data-store-hidden|data-store-only|\bisAppShell\(|\bhiddenInStoreApp\(/;
    for (const h of MARKED) {
      const lines = (CODE.get(h.file) ?? '').split('\n');
      const window = lines.slice(Math.max(0, h.line - 7), h.line + 4);
      if (window.some((l) => marker.test(l))) continue;
      assert.match(CODE.get(h.file) ?? '', IN_APP_SOURCE, `${h.file}:${h.line} is marked by inApp, which must be useInStoreApp's`);
    }
  });

  // The scan reads plan names written in a file; the shared "…included with Tournament Plus, League Plus, and Club"
  // sentence comes from requiresPlanCopy() and names them out of sight. A screen that shows it goes through
  // planGateCopy(inApp, feature) (lib/store-app-words.ts), which gives the app the plain words (the Export menu and the
  // tryout report's PDF row did not, until 2026-12-14).
  const CODE_LINE = (l: string) => !/^\s*(import|\*|\/\/)/.test(l);
  it('a screen that shows the plans-that-include-it sentence swaps it for the plain words in the app', () => {
    const callers = [...CODE].filter(([, code]) => code.split('\n').some((l) => /\bplanGateCopy\(/.test(l) && CODE_LINE(l)));
    assert.ok(callers.length >= 2, 'the scan finds the screens that show the sentence (a broken pattern would pass everything)');
    for (const [file, code] of callers) {
      assert.match(code, IN_APP_SOURCE, `${file} shows planGateCopy() and must read useInStoreApp`);
      for (const line of code.split('\n').filter((l) => /\bplanGateCopy\(/.test(l) && CODE_LINE(l))) {
        assert.match(line, /planGateCopy\(inApp, /, `${file}: "${line.trim()}" passes the app flag (useInStoreApp's inApp)`);
      }
    }
  });
  it('no screen calls requiresPlanCopy() itself — it would show the plan names in the app', () => {
    for (const [file, code] of CODE) {
      for (const line of code.split('\n').filter((l) => /\brequiresPlanCopy\(/.test(l) && CODE_LINE(l))) {
        assert.fail(`${file}: "${line.trim()}" calls requiresPlanCopy() directly; use planGateCopy(inApp, feature)`);
      }
    }
  });

  const importersOf = (file: string) => IMPORTERS.get(file) ?? [];
  /** Only ever on screens the app cannot reach, or behind a gate: a hidden route, the marketing branch of the home page
   *  (below the app's redirect, proved above), a GATE (an ok entry with `gate`, or a GATE_FILES file), or a module every
   *  importer of which is one of those.
   *  One answer per file, kept (an import cycle reads as "behind" while it is being decided, as a seen-set would). */
  const behind = new Map<string, boolean>();
  const isGate = (file: string) => entryFor(file)?.gate === true || GATE_FILES.some((g) => g.path === file);
  const onlyBehindHiddenOrA2 = (file: string): boolean => {
    if (onHiddenRoute(file) || file === 'app/page.tsx' || isGate(file)) return true;
    const known = behind.get(file);
    if (known !== undefined) return known;
    behind.set(file, true);
    const importers = importersOf(file);
    const answer = importers.length > 0 && importers.every(onlyBehindHiddenOrA2);
    behind.set(file, answer);
    return answer;
  };

  it('a component kept only for hidden routes or a gate is mounted only behind them', () => {
    for (const e of ALLOWLIST.filter((x) => x.kind === 'hidden-route-only' || x.kind === 'behind-gate')) {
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

  it('the safety net: in the app no link asks for a plan\'s panel or leads to a hidden page (every hidden path listed)', () => {
    const css = readSource('app/globals.css');
    const net = css.slice(css.indexOf('html[data-app-shell] a[href'), css.indexOf('{ display: none !important; }', css.indexOf('html[data-app-shell] a[href')));
    assert.ok(net.includes('html[data-app-shell] a[href*="/billing"][href*="plan="]'), 'Plan & billing with a plan asked for');
    assert.ok(net.includes('html[data-app-shell] a[href*="/settings/subscription"][href*="plan="]'), 'the tournament tier\'s billing page with a plan asked for');
    for (const p of STORE_HIDDEN_PATHS) {
      // The path itself or a segment under it, never a bare prefix: `/startown-hockey/admin` is a club's address.
      const forms = [`[href="${p}"]`, `[href^="${p}/"]`, `[href^="${p}?"]`, `[href^="${p}#"]`];
      assert.ok(net.includes(`html[data-app-shell] a:is(${forms.join(', ')})`), `the safety net is missing links to ${p} (path, /…, ?…, #…)`);
    }
    assert.ok(!/a\[href\^="\/(?:pricing|start|coaches\/start|for-|pitch)"\]/.test(net), 'no bare-prefix selector: it would hide a club whose slug starts with the same letters');
  });
});

describe('Plans you pay for, inside the app: the plan is a fact with no door (ruled 2026-12-14; pinned by One app C3-A)', () => {
  // The page shows the plan's NAME from data (card.planLabel). The 2026-12-14 ruling allows that as a fact; this holds it to a
  // fact, so a later change cannot turn it into a link or put a price beside it. The no-plans scan above matches literal
  // plan names only, which a data-driven label never is.
  const client = readCode('app/(consumer)/account/plans/PlansClient.tsx');

  it('the label is a definition in the facts list, never inside a link or a button', () => {
    assert.match(client, /\{card\.planLabel && <><dt>\{W\.facts\.plan\}<\/dt><dd>\{card\.planLabel\}<\/dd><\/>\}/);
    assert.equal((client.match(/card\.planLabel/g) ?? []).length, 2, 'read in one place only');
    assert.doesNotMatch(client, /<(?:Link|a)\b/, 'no link anywhere on the page\'s cards');
  });

  it('the doors (Stripe\'s billing page, stop paying) are hidden in the app, which reads that they are managed on the web', () => {
    assert.match(client, /<p className=\{security\.fine\} data-store-only="">\{STORE_APP_WORDS\.managedOnWeb\}<\/p>/);
    assert.match(client, /<div className=\{security\.acts\} data-store-hidden="">/);
  });

  it('the label is the plan\'s name from the plan list, never a price', () => {
    const server = readCode('lib/team-payer-server.ts');
    assert.match(server, /const plan = x\.org\.plan_id && x\.org\.plan_id in PLAN_CONFIG \? PLAN_CONFIG\[x\.org\.plan_id as OrgPlan\]\.label : null;/);
    assert.match(server, /planLabel: x\.live \? plan : null,/);
  });
});

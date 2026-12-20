/**
 * THE EVENTS HOLD (owner ruling 2026-11-27, Board Ready Stage 5 Part 1 ask 7A — lib/events-open.ts): Parts 1 and 2 are built
 * behind one release hold, CLOSED ON PRODUCTION and OPEN ON DEV, and Events opens with Part 3. One switch closes every door by
 * closing the one plan question (`planCarriesModule`) every entry point already asks. This test holds:
 *   1. the rule for "dev": only `next dev` on a database that is not production — every production build is closed, staging too;
 *   2. the BEHAVIOUR while held — it deliberately does not import `_events-open-for-test.ts` (the unit runner is neither dev nor
 *      production, so it sees the held product);
 *   3. the SOURCE: each entry point still asks the question, so a new door that bypasses it fails the build.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EVENTS_OPEN, EVENTS_POLICY_VERSION, eventsOpen, eventsOpenOnThisServer, eventsPolicyDayPassed } from '../../lib/events-open.ts';
import { PHOTO_POLICY_VERSION } from '../../lib/club-photos-switch.ts';
import { PLAN_CONFIG } from '../../lib/plan-config.ts';
import { hasModuleEntitlement, planCarriesModule, type EntitlementOrg } from '../../lib/module-entitlements.ts';
import { opensEvents } from '../../lib/club-events-place.ts';
import { MEMBER_PROGRAMS, roleOpensSentence, whatTheyCanOpen } from '../../lib/member-access.ts';
import { organizationShutdownAreas, shortOrganizationShutdownAreas } from '../../lib/billing-cancellation-policy.ts';
import { heldHelpSectionIds } from '../../lib/help-content/held.ts';
import type { OrgPlan } from '../../lib/types.ts';
import { clubNavFor, RUNS_BOTH } from './_club-people.ts';
import { publicClubRefusal, type PublicClubAccessOrg } from '../../lib/public-club-access.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});

const CLUB_PLANS: OrgPlan[] = ['league', 'club', 'club_large'];
const orgOn = (planId: OrgPlan): EntitlementOrg => ({ planId, subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg);
const DEV_DB = 'https://npgnrxaitgbtbtvvykto.supabase.co';
const PROD_DB = 'https://qcttcboqysynwcdyghil.supabase.co';

describe('the Events hold is one constant, off until Part 3, and "dev" means next dev on the dev database', () => {
  it('is exported as a boolean, off, and read through eventsOpen()', () => {
    assert.equal(EVENTS_OPEN, false, 'Events opens with Part 3 (ask 7A): flip it in that part, never before');
    assert.match(read('lib/events-open.ts'), /export const EVENTS_OPEN: boolean = false;/);
    assert.match(read('lib/events-open.ts'), /2026-11-27/, 'the comment names the ruling');
  });
  it('opens on next dev against the dev database, and nowhere else', () => {
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: DEV_DB }), true);
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: PROD_DB }), false, 'a local server on production');
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: DEV_DB }), false, 'staging: a production build on the dev database');
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: PROD_DB }), false, 'production');
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: '' }), false, 'no database named');
    assert.equal(eventsOpenOnThisServer({ NODE_ENV: 'test', NEXT_PUBLIC_SUPABASE_URL: DEV_DB }), false);
  });
  it('the test seam is a global, never an environment variable a deployment could set, and no app code sets it', () => {
    assert.doesNotMatch(code('lib/events-open.ts'), /process\.env\.(EVENTS|NEXT_PUBLIC_EVENTS)/);
    const hits = ['app', 'components', 'lib'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'lib/events-open.ts' && /__EVENTS_OPEN_FOR_TESTS__/.test(read(f)));
    assert.deepEqual(hits, []);
  });
});

describe('Events opens by itself on the day the policy version that describes it takes effect (zero days, owner 2026-11-30)', () => {
  it('names the same version as the photo switch (one release, one version), so the release moves both in one commit', () => {
    assert.ok(EVENTS_POLICY_VERSION, 'a date, never null once Part 3 ships');
    assert.equal(EVENTS_POLICY_VERSION, PHOTO_POLICY_VERSION, 'the photo guard proves that date is a registered version of all three');
  });
  it('closed before the effective day, open on it', () => {
    assert.equal(eventsPolicyDayPassed('2027-01-10', '2027-01-11'), false);
    assert.equal(eventsPolicyDayPassed('2027-01-11', '2027-01-11'), true, 'the notice says "Clubs can use both from {date}"');
    assert.equal(eventsPolicyDayPassed('2027-01-12', '2027-01-11'), true);
    assert.equal(eventsPolicyDayPassed('2099-01-01', null), false, 'null keeps it closed');
  });
  it('the one question asks the date, on the club’s Toronto day', () => {
    assert.match(code('lib/events-open.ts'), /\|\| eventsPolicyDayPassed\(\)/);
    assert.match(code('lib/events-open.ts'), /today: string = tournamentToday\(\)/);
  });
  it('the file’s one import is the import-free timezone module (client components load it)', () => {
    assert.deepEqual(code('lib/events-open.ts').match(/^\s*import\s.*$/gm)?.map(l => l.trim()), ["import { tournamentToday } from './timezone.ts';"]);
    assert.doesNotMatch(code('lib/timezone.ts'), /^\s*import\s/m);
  });
});

describe('while held, no customer can reach Events', { skip: EVENTS_OPEN || eventsOpen() || undefined }, () => {
  it('no plan carries module_events, though the plans list it (no new price, band or key)', () => {
    assert.ok(CLUB_PLANS.every(p => PLAN_CONFIG[p].moduleEntitlements.includes('module_events')), 'League Plus and both Club bands list it');
    for (const p of ['tournament', 'tournament_plus'] as OrgPlan[]) {
      assert.ok(!PLAN_CONFIG[p].moduleEntitlements.includes('module_events'), `${p} never carries it (no row, no upsell)`);
    }
    for (const p of CLUB_PLANS) {
      assert.equal(planCarriesModule(orgOn(p), 'module_events'), false, p);
      assert.equal(hasModuleEntitlement(orgOn(p), 'module_events'), false, p);
    }
  });
  it("Part 3: an event's public page is the club site's page-not-found on every club plan", () => {
    for (const p of CLUB_PLANS) {
      const club = { ...orgOn(p), isPublic: true, accountKind: 'organization' } as unknown as PublicClubAccessOrg;
      assert.equal(publicClubRefusal(club, 'events'), 'not-in-plan', p);
      assert.equal(publicClubRefusal(club, 'home'), null, `${p}: the rest of the site stays up`);
    }
  });
  it('nobody opens the place, so the routes, the layout and the nav refuse it', () => {
    for (const role of ['owner', 'admin', 'league_admin', 'league_registrar'] as const) {
      assert.equal(opensEvents({ role, capabilities: null }, orgOn('club')), false, role);
      const nav = clubNavFor(role, RUNS_BOTH);
      assert.equal(nav.events, null, `${role}: no sidebar / More row`);
      assert.ok(!nav.sidebarRows.includes('events'), role);
    }
  });
  it('Members offers no Events row, the cancellation lists do not name it, and the guide holds its article', () => {
    assert.ok(MEMBER_PROGRAMS.some(m => m.module === 'module_events'), 'the catalog keeps the program');
    for (const p of CLUB_PLANS) {
      assert.ok(!whatTheyCanOpen({ role: 'owner', capabilities: null }, orgOn(p)).some(r => r.module === 'module_events'), p);
      assert.ok(!organizationShutdownAreas(PLAN_CONFIG[p]).some(a => /^Events/.test(a)), p);
      assert.ok(!shortOrganizationShutdownAreas(PLAN_CONFIG[p]).includes('Events'), p);
    }
    for (const role of ['league_admin', 'league_registrar']) {
      assert.doesNotMatch(roleOpensSentence(role), /event/i, `${role}: the invite sentence names Events only once it is open`);
    }
    assert.ok(heldHelpSectionIds().includes('club-events'));
    assert.match(read('lib/help-content/org.tsx'), /id: 'club-events',/, 'the held id is the real id of the article');
  });
});

describe('every entry point asks the one question (source holds, in either state)', () => {
  it('planCarriesModule answers false for Events through eventsOpen()', () => {
    assert.match(code('lib/module-entitlements.ts'), /cap === 'module_events' && !eventsOpen\(\)\) return false;/);
  });
  it('opensEvents rides canOpenModule; the nav hook, the bar and the layout ask it', () => {
    assert.match(code('lib/club-events-place.ts'), /canOpenModule\(member, org, 'module_events'\)/);
    assert.match(code('components/admin/kit/useAdminKitNav.ts'), /opensEvents\(/);
    assert.match(code('components/admin/AdminBarPlace.tsx'), /opensEvents: !!eventsLink/);
    const layout = code('app/[orgSlug]/admin/events/layout.tsx');
    assert.match(layout, /hasModuleEntitlement\(ctx\.org, 'module_events'\)/);
    assert.match(layout, /opensEvents\(/);
  });
  it('every Events admin route asks requireEvents, which asks opensEvents', () => {
    assert.match(code('lib/club-events-auth.ts'), /opensEvents\(\{ role: ctx\.role, capabilities: ctx\.capabilities \}, ctx\.org\)/);
    const routes = walk('app/api/admin/events').filter(f => f.endsWith('route.ts'));
    assert.ok(routes.length >= 3, `${routes.length} routes`);
    // A camp's four document routes (Stage 7 Session 3, second half) ask it through the one camp gate, which asks it first after the hold.
    for (const r of routes) assert.match(code(r), /requireEvents\(req\)|campFormAt\(req, eventId\)/, r);
    assert.match(code('lib/club-camp-form-admin.ts'), /await requireEvents\(req\)/);
  });
  it('Part 3: every public read of an event asks the plan (the page rule, then the events lib), so a held Events is page-not-found', () => {
    assert.match(code('lib/public-club-access.ts'), /events: 'module_events',/, 'the event page needs the plan\'s Events');
    const door = code('lib/club-event-public-server.ts');
    assert.match(door, /if \(!org \|\| publicClubRefusal\(org, 'events'\)\) return null;/);
    assert.match(door, /if \(publicClubRefusal\(org, 'events'\)\) return \[\];/);
    const lib = code('lib/club-events-server.ts');
    const pub = lib.slice(lib.indexOf('export async function readPublicEvent'), lib.indexOf('export async function readSearchableEventAddresses'));
    assert.match(pub, /if \(publicClubRefusal\(org, 'events'\) \|\| !isEventSlug\(slug\)\) return null;/, 'the events lib asks the page rule itself');
    assert.match(code('lib/directory.ts'), /publicClubRefusal\(a, 'events'\) === null/, 'the sitemap asks the event page\'s own rule');
    assert.match(code('app/[orgSlug]/events/[eventSlug]/page.tsx'), /await requirePublicClubPage\(orgSlug, 'events'\);/);
  });
  it('the help hub link, the role guide and the cancellation lists ask the switch', () => {
    assert.match(code('app/[orgSlug]/admin/help/page.tsx'), /hasModuleEntitlement\(currentOrg, 'module_events'\)/);
    assert.match(code('components/admin/kit/club/RoleGuide.tsx'), /carries\('module_events'\)/);
    assert.match(code('lib/billing-cancellation-policy.ts'), /cap !== 'module_events' \|\| eventsOpen\(\)/);
    assert.match(code('lib/help-content/held.ts'), /eventsOpen\(\) \? \[\] : \['club-events'\]/);
  });
});

/**
 * Sponsorship deals on several places (plan docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md; rulings 1–2 and asks
 * P1–P6 ruled 2026-12-04, all A). Session A: the storage (mig 599), the ledger's words, the public-site sync, the package.
 * A ONE-place package and deal must read exactly as before; every case here pins that beside its several-place case.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PACKAGE_PLACES_MAX, packageLogoCaption, packageLogoHint, packageLogoRead, packagePlacesHint, packagePlacesSaid, parsePackagePlaces,
  SPONSOR_PLACE_KINDS, targetKey,
} from '../../lib/club-sponsorships.ts';
import { SPONSORSHIPS_WORDS as W } from '../../lib/club-sponsorships-words.ts';
import { dealPlacesToSync, type DealPlace } from '../../lib/club-sponsorship-deals.ts';
import { readSource, stripComments } from './_source-code.ts';

describe('a package names its places (P1 A)', () => {
  it('1 to 10 of the five kinds; the same kind may repeat; the club once', () => {
    assert.deepEqual(parsePackagePlaces(['division']), { ok: true, value: ['division'] });
    assert.deepEqual(parsePackagePlaces(['club', 'division', 'division', 'tournament']), { ok: true, value: ['club', 'division', 'division', 'tournament'] });
    assert.equal(PACKAGE_PLACES_MAX, 10);
    assert.ok(parsePackagePlaces(Array(10).fill('team')).ok);
    assert.deepEqual(parsePackagePlaces(Array(11).fill('team')), { ok: false, error: 'A package shows on 10 places at most.' });
    assert.deepEqual(parsePackagePlaces(['club', 'division', 'club']), { ok: false, error: 'The club can be on a package once.' });
    // Never sent by the window (the last field has no ✕): a plain failure, as an unknown kind.
    assert.equal(parsePackagePlaces([]).ok, false);
    assert.equal(parsePackagePlaces(['park']).ok, false);
    assert.equal(parsePackagePlaces('division').ok, false);
  });
});

describe('a one-place package reads exactly as before', () => {
  for (const k of SPONSOR_PLACE_KINDS) {
    it(`${k}: the hint, the logo hint, the read line, the row caption and the cell`, () => {
      assert.equal(packagePlacesHint([k]), W.pkg.forHint[k]);
      assert.equal(packageLogoHint([k]), W.pkg.logoHint[k]);
      assert.equal(packageLogoRead([k]), W.pkg.logoRead[k]);
      assert.equal(packageLogoCaption([k]), W.pkg.logoCaption[k]);
      assert.equal(packagePlacesSaid([k]), W.pkg.kindLabel[k]);
    });
  }
  it('the shipped words themselves are unchanged', () => {
    assert.equal(packagePlacesHint(['division']), 'Each deal picks which division.');
    assert.equal(packageLogoHint(['tournament']), 'At the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packagePlacesSaid(['division']), 'A house-league division');
  });
});

describe('a several-place package, as drawn (tab 2)', () => {
  const gold = ['club', 'division', 'tournament'] as const;
  it('the hint names what each deal picks, then that a change is for new offers', () => {
    assert.equal(packagePlacesHint([...gold]), 'Each deal picks which division and which tournament. A change here applies to new offers only.');
    assert.equal(packagePlacesHint(['division', 'division']), 'Each deal picks which divisions. A change here applies to new offers only.');
  });
  it('the logo hint joins every place, the tournament’s “at the foot” last', () => {
    assert.equal(packageLogoHint([...gold]),
      'On your home page, the division’s pages and at the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packageLogoHint(['tournament', 'club']),
      'On your home page and at the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packageLogoHint(['tournament', 'tournament']),
      'At the foot of the tournaments’ Overviews, from the day the deal is paid until its last day.');
  });
  it('the read line, the row caption and the cell (P6: two by name, three counted)', () => {
    assert.equal(packageLogoRead([...gold]), 'Your logo on our website (the home page, the division’s pages and the tournament’s page)');
    assert.equal(packageLogoCaption([...gold]), 'Logo on 3 places');
    assert.equal(packageLogoCaption(['club', 'tournament']), 'Logo on the home page and the tournament’s page');
    assert.equal(packagePlacesSaid([...gold]), '3 places');
    assert.equal(packagePlacesSaid(['club', 'tournament']), 'The club and a tournament');
    assert.equal(packagePlacesSaid(['division', 'division']), '2 places');
  });
});

describe('the public-site sync is a set difference by place (mig 599)', () => {
  const club: DealPlace = { kind: 'club', targetId: null, targetName: null };
  const u11: DealPlace = { kind: 'division', targetId: 'div-u11', targetName: 'U11' };
  const spring: DealPlace = { kind: 'tournament', targetId: 'tour-spring', targetName: 'Spring Classic' };
  const all = new Set([targetKey('division', 'div-u11'), targetKey('tournament', 'tour-spring')]);
  const row = (id: string, p: DealPlace) => ({ id, kind: p.kind, target_id: p.targetId });

  it('one place: up puts it up once, then keeps it; down takes it down (as before)', () => {
    assert.deepEqual(dealPlacesToSync([u11], true, all, []), { remove: [], keep: [], add: [u11] });
    assert.deepEqual(dealPlacesToSync([u11], true, all, [row('r1', u11)]), { remove: [], keep: ['r1'], add: [] });
    assert.deepEqual(dealPlacesToSync([u11], false, all, [row('r1', u11)]), { remove: ['r1'], keep: [], add: [] });
    assert.deepEqual(dealPlacesToSync([club], true, new Set(), []), { remove: [], keep: [], add: [club] }, 'the club needs no target');
  });
  it('three places go up together', () => {
    assert.deepEqual(dealPlacesToSync([club, u11, spring], true, all, []), { remove: [], keep: [], add: [club, u11, spring] });
  });
  it('a place taken off the deal comes down; the rest are kept', () => {
    assert.deepEqual(dealPlacesToSync([club, u11], true, all, [row('r1', club), row('r2', u11), row('r3', spring)]),
      { remove: ['r3'], keep: ['r1', 'r2'], add: [] });
  });
  it('a deleted target is never put back (its trigger took the row; a later sync used to re-insert it)', () => {
    const noSpring = new Set([targetKey('division', 'div-u11')]);
    assert.deepEqual(dealPlacesToSync([club, u11, spring], true, noSpring, [row('r1', club), row('r2', u11)]),
      { remove: [], keep: ['r1', 'r2'], add: [] });
    assert.deepEqual(dealPlacesToSync([spring], true, new Set(), []), { remove: [], keep: [], add: [] });
  });
  it('syncDealPlace reads every row, asks the club-scoped targets, and publishes the logo once', () => {
    const src = stripComments(readSource('lib/club-sponsorship-deals-server.ts'));
    const sync = src.slice(src.indexOf('export async function syncDealPlace'), src.indexOf('async function publishDealLogo'));
    assert.doesNotMatch(sync, /maybeSingle\(\)/, 'a deal may hold several places: never a single-row read');
    assert.match(sync, /targetsFound\(orgId, deal\.places\)/);
    assert.match(sync, /dealPlacesToSync\(deal\.places, up, found, rows\)/);
    assert.equal(sync.match(/publishDealLogo\(/g)?.length, 1);
  });
});

describe('a deal on one line says its places short (P6), and the package says so', () => {
  it('Taken by reads "{band} · {places}" from dealPlacesSaid, which is placesSaid over the shipped labels', () => {
    const route = readSource('app/api/admin/sponsorships/route.ts');
    assert.match(route, /caption: \[DEAL_WORDS\.list\.band\[d\.state\], dealPlacesSaid\(d\)\]\.join\(' · '\)/);
    const actions = readSource('lib/club-sponsorship-deal-actions.ts');
    assert.match(actions, /placesSaid\(d\.places\.map\(p => dealPlaceLabel\(\{ placeKind: p\.kind, targetName: p\.targetName \}\) \?\? DEAL_WORDS\.list\.theClub\)\)/);
  });
  it('the Packages heading is "Shows on" on the table and every data-label', () => {
    assert.equal(W.packages.colShowsOn, 'Shows on');
    const screen = readSource('components/admin/kit/club/sponsorships/PackagesScreen.tsx');
    assert.doesNotMatch(screen, /colFor\b/);
    assert.match(screen, /data-label=\{W\.packages\.colShowsOn\}>\{packagePlacesSaid\(p\.places\)\}/);
  });
});

describe('the package window uses the shared field rows (the permit pattern)', () => {
  const win = readSource('components/admin/kit/club/sponsorships/PackageWindow.tsx');
  it('one field per place, the last with no ✕, the club once, up to 10', () => {
    assert.match(win, /import \{ AddDoor, FieldRow, FieldRows \} from '\.\.\/FieldRows';/);
    assert.match(win, /remove=\{draft\.places\.length > 1 \?/);
    assert.match(win, /disabled=\{o === 'club' && k !== 'club' && draft\.places\.includes\('club'\)\}/);
    assert.match(win, /draft\.places\.length < PACKAGE_PLACES_MAX && \(/);
    assert.doesNotMatch(win, /W\.pkg\.for\b/);
  });
});

describe('mig 599', () => {
  const sql = readSource('supabase/migrations/599_a_sponsorship_deal_shows_on_several_places.sql');
  it('backfills every package and every deal, and keeps the one-place words', () => {
    assert.match(sql, /UPDATE public\.club_sponsorship_packages SET places = jsonb_build_array\(place_kind\) WHERE places IS NULL;/);
    assert.match(sql, /INSERT INTO public\.club_sponsor_deal_places \(deal_id, org_id, position, place_kind, target_id, target_name\)\nSELECT d\.id, d\.org_id, 0, d\.place_kind, d\.target_id, d\.target_name/);
    assert.match(sql, /IF v_n = 1 THEN RETURN \(SELECT nullif\(target_name, ''\) FROM club_sponsor_deal_places WHERE deal_id = p_deal\); END IF;/);
  });
  it('changes only the ledger description in the two money functions', () => {
    const said = /coalesce\(', ' \|\| nullif\(public\.club_sponsor_deal_places_said\(d\.id, d\.target_name\), ''\), ''\)/g;
    assert.equal(sql.match(said)?.length, 2);
    assert.doesNotMatch(sql, /nullif\(d\.target_name, ''\)/, 'no old description left');
  });
  it('the new table is the service role\'s only, and the old one-per-deal index is gone', () => {
    assert.match(sql, /ALTER TABLE public\.club_sponsor_deal_places ENABLE ROW LEVEL SECURITY;/);
    assert.match(sql, /REVOKE ALL ON public\.club_sponsor_deal_places FROM anon, authenticated;/);
    assert.match(sql, /DROP INDEX IF EXISTS public\.club_sponsor_places_one_per_deal;/);
    assert.match(sql, /club_sponsor_places_deal_once\s+ON public\.club_sponsor_places \(deal_id, kind, target_id\) NULLS NOT DISTINCT WHERE deal_id IS NOT NULL/);
  });
});

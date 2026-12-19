import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  sponsorsWithoutLinks, tournamentSponsorsShow, tournamentStrip, HOME_STRIP_MAX, TOURNAMENT_STRIP_MAX,
  type ClubSponsor, type SponsorPlace,
} from '../../lib/club-sponsorships.ts';
import { between, functionBody, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PUBLIC TOURNAMENT PAGES · SPONSORS, PART 1 — THE STRIP ON THE OVERVIEW (owner rulings 2026-11-27, plan
 * PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md §7a; build prompt PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md).
 * The rule (this tournament's places, showing today, in the list's order, at most 20; a finished tournament keeps its
 * strip; only behind the branding gate) and the wiring (every moment, full width after the columns, links off in the
 * admin preview).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const T = 'tour-spring';
const OTHER = 'tour-fall';
let n = 0;
const place = (kind: SponsorPlace['kind'], targetId: string | null, endsOn: string | null = null, source: SponsorPlace['source'] = 'typed'): SponsorPlace =>
  ({ id: `p${n++}`, kind, targetId, endsOn, source, dealId: source === 'deal' ? 'd1' : null });
const sp = (id: string, position: number, places: SponsorPlace[]): ClubSponsor => ({ id, name: id, logoUrl: null, link: null, position, places });
const TODAY = '2027-06-10';

describe('a tournament\'s sponsors now (§7a)', () => {
  it('none at all unless the organization\'s plan carries the branding gate (Tournament Plus and up)', () => {
    assert.equal(tournamentSponsorsShow('tournament'), false, 'the free tournament plan shows none');
    assert.equal(tournamentSponsorsShow(null), false);
    assert.equal(tournamentSponsorsShow(undefined), false);
    assert.equal(tournamentSponsorsShow('tournament_plus'), true);
    assert.equal(tournamentSponsorsShow('club'), true);
    assert.equal(tournamentSponsorsShow('club_large'), true);
  });

  it('the gate is asked before anything is read, and is the one the About list asks (never restated)', () => {
    const server = readCode('lib/club-sponsorships-server.ts');
    const body = functionBody(server, 'tournamentSponsorsFor');
    assert.ok(body.includes('tournamentSponsorsShow(planId)'), 'the gate is asked');
    assert.ok(body.indexOf('tournamentSponsorsShow(planId)') < body.indexOf('supabaseAdmin'), 'nothing is read on the free plan');
    assert.match(functionBody(server, 'publicSponsorsFor'), /tournamentSponsorsShow\(planId\)/);
    assert.doesNotMatch(server, /advanced_tournament_branding/, 'the readers never restate the gate');
    assert.match(readCode('lib/club-sponsorships.ts'), /canUseAdvancedTournamentBranding\(/, 'the branding gate\'s own helper, as the look asks it');
  });

  it('a place that ended yesterday is gone; its last day still shows (inclusive)', () => {
    const list = [sp('ended', 1, [place('tournament', T, '2027-06-09')]), sp('last-day', 2, [place('tournament', T, TODAY)]), sp('open', 3, [place('tournament', T)])];
    assert.deepEqual(tournamentStrip(list, T, TODAY).map(s => s.id), ['last-day', 'open']);
  });

  it('a 21st place leaves 20, the first 20 in the list\'s order', () => {
    const list = Array.from({ length: 21 }, (_, i) => sp(`s${i}`, 21 - i, [place('tournament', T)]));
    const strip = tournamentStrip(list, T, TODAY);
    assert.equal(TOURNAMENT_STRIP_MAX, 20);
    assert.equal(TOURNAMENT_STRIP_MAX, HOME_STRIP_MAX, 'the home\'s own limit (ruling 6)');
    assert.equal(strip.length, 20);
    assert.equal(strip[0].id, 's20', 'by position');
    assert.ok(!strip.some(s => s.id === 's0'), 'the last in the list is the one left off');
  });

  it('a place on another tournament, or on the club, never leaks onto this one', () => {
    const list = [
      sp('fall-only', 1, [place('tournament', OTHER)]),
      sp('home-only', 2, [place('club', null)]),
      sp('division', 3, [place('division', T)]),
      sp('both', 4, [place('tournament', OTHER), place('tournament', T, null, 'deal')]),
    ];
    assert.deepEqual(tournamentStrip(list, T, TODAY).map(s => s.id), ['both'], 'a deal\'s place shows like a typed one');
    assert.deepEqual(tournamentStrip(list, OTHER, TODAY).map(s => s.id), ['fall-only', 'both']);
  });

  it('a finished tournament keeps its strip: the tournament\'s state is never asked (ruling 7)', () => {
    const body = functionBody(readCode('lib/club-sponsorships-server.ts'), 'tournamentSponsorsFor');
    assert.doesNotMatch(body, /status|from\('tournaments'\)|FINISHED/);
    assert.match(body, /\.eq\('kind', 'tournament'\)\.eq\('target_id', tournamentId\)/, 'this tournament\'s places only');
    assert.match(body, /tournamentStrip\([^;]*\)\.map\(publicOf\)/, 'the strip\'s rule, and name, logo and link only leave the server');
  });
});

describe('the strip on the Overview', () => {
  it('the admin preview draws the tiles with the links off', () => {
    const off = sponsorsWithoutLinks([{ id: 'a', name: 'Miller Foods', logoUrl: 'https://x/l.png', link: 'https://miller.example' }, { id: 'b', name: 'Bo', link: 'https://bo.example' }]);
    assert.deepEqual(off, [{ id: 'a', name: 'Miller Foods', logoUrl: 'https://x/l.png' }, { id: 'b', name: 'Bo' }]);
    const loader = readCode('components/public/TournamentHomeContent.tsx');
    assert.match(loader, /isPreview \? sponsorsWithoutLinks\(sponsorsNow\)/);
    assert.match(loader, /sponsors=\{sponsors\}/);
  });

  it('the loader reads it for every moment, and a failed read costs only the strip', () => {
    const loader = readCode('components/public/TournamentHomeContent.tsx');
    const reads = between(loader, 'await Promise.all([', ']);');
    assert.match(reads, /tournamentSponsorsFor\([^)]*\)\.catch\(/);
    assert.doesNotMatch(loader, /moment\.moment === '\w+'\s*\?\s*(await )?tournamentSponsorsFor/, 'not one moment\'s read');
  });

  it('it is the club home\'s own strip, once, after both columns and last in the page column', () => {
    const page = readCode('components/public/TournamentOverview.tsx');
    assert.equal((page.match(/<ClubSponsorStrip /g) ?? []).length, 1);
    const column = between(page, '<PublicPage>', '</PublicPage>');
    assert.ok(column.lastIndexOf('styles.colSide') < column.indexOf('<ClubSponsorStrip'), 'after both columns');
    // Followed only by the footer's doors, which draw inside the app alone, where no footer is (One app C1-B, 2026-12-19).
    assert.match(column, /<ClubSponsorStrip[^>]*\/>\s*(\{\s*\}\s*)?\{inAppFoot && \(\s*<InAppFootRows[^>]*\/>\s*\)\}\s*$/, 'the last thing in the page column, full width');
  });

  it('the tiles stay neutral whatever the band: the card and hairline are the fixed token block\'s', () => {
    const css = readCode('components/public/ClubSponsors.module.css');
    assert.match(css, /\.tile \{[^}]*border: 1px solid var\(--club-line\)[^}]*background: var\(--club-card\)/);
    const roles = readCode('lib/public-frame.ts');
    assert.doesNotMatch(roles, /--club-card|--club-line/, 'a tournament\'s own colours never reach the tile');
  });
});

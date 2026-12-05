import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  placeName, placesNamed, placesSaid, tournamentCardOwnsDetails, tournamentPlacesShowing, TOURNAMENT_STRIP_MAX,
  type ClubSponsor, type PlaceTargets, type SponsorPlace,
} from '../../lib/club-sponsorships.ts';
import { alsoOnOf, pickerCaption, rowCaption, sponsorDay } from '../../lib/tournament-sponsors.ts';
import { placeOptions } from '../../components/admin/kit/club/sponsorships/places.ts';
import { SPONSORSHIPS_WORDS } from '../../lib/club-sponsorships-words.ts';
import { DEAL_WORDS, logoWhereAll } from '../../lib/club-sponsorship-deal-words.ts';
import { logoBullets } from '../../lib/club-sponsorship-deals.ts';
import { SPONSOR_LINK_WORDS } from '../../lib/sponsor-link-words.ts';
import { functionBody, readCode, readSource } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PUBLIC TOURNAMENT PAGES · SPONSORS, PART 2 — THE TOURNAMENT'S SPONSORS SECTION (owner rulings 2026-11-27, plan
 * PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md §7a; build prompt PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md Part 2).
 * Who changes a tournament's sponsors (the branding control, for the tournaments a person opens, on the plan's gate —
 * never Sponsorships), what the card may change (ruling 3), the 20 at both doors (ruling 6), a finished tournament
 * (ruling 7), the words of the picker's grey line (rulings 7 and 8), and the control's new name (ruling 1).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const T = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const OLD = '33333333-3333-4333-8333-333333333333';
let n = 0;
const place = (kind: SponsorPlace['kind'], targetId: string | null, endsOn: string | null = null, source: SponsorPlace['source'] = 'typed'): SponsorPlace =>
  ({ id: `p${n++}`, kind, targetId, endsOn, source, dealId: source === 'deal' ? 'd1' : null });
const sp = (id: string, places: SponsorPlace[]): ClubSponsor => ({ id, name: id, logoUrl: null, link: null, position: 1, places });
const TODAY = '2026-06-10';
const TARGETS: PlaceTargets = {
  divisions: [],
  teams: [],
  tournaments: [
    { id: T, name: 'Spring Classic 2026', live: true, startDate: '2026-06-12', endDate: '2026-06-14' },
    { id: OTHER, name: 'Fall Frenzy 2026', live: true, startDate: '2026-10-02', endDate: '2026-10-04' },
    { id: OLD, name: 'Spring Classic 2025', live: false, startDate: '2025-06-13', endDate: '2025-06-15' },
  ],
  events: [],
};

describe('what the tournament\'s card may change (§7a ruling 3)', () => {
  it('a business whose ONE place is this tournament, typed, with no deal, is the card\'s', () => {
    assert.equal(tournamentCardOwnsDetails(sp('a', [place('tournament', T)]), T, false), true);
  });
  it('anything else is Sponsorships\': another place, a deal\'s place, any deal at all, another tournament', () => {
    assert.equal(tournamentCardOwnsDetails(sp('b', [place('tournament', T), place('club', null)]), T, false), false, 'also on the home page');
    assert.equal(tournamentCardOwnsDetails(sp('c', [place('tournament', T, null, 'deal')]), T, false), false, 'a deal\'s place');
    assert.equal(tournamentCardOwnsDetails(sp('d', [place('tournament', T)]), T, true), false, 'a deal holds it, a withdrawn one too');
    assert.equal(tournamentCardOwnsDetails(sp('e', [place('tournament', OTHER)]), T, false), false, 'another tournament\'s');
  });
});

describe('a tournament\'s 20 (§7a ruling 6)', () => {
  it('counts each sponsor showing on THIS tournament once, a typed place or a deal\'s, and never an ended one', () => {
    const list = [
      sp('typed', [place('tournament', T)]),
      sp('deal', [place('tournament', T, null, 'deal')]),
      sp('both', [place('tournament', T), place('tournament', T, null, 'deal')]),
      sp('ended', [place('tournament', T, '2026-06-09')]),
      sp('other', [place('tournament', OTHER)]),
    ];
    assert.equal(tournamentPlacesShowing(list, T, TODAY), 3);
  });

  it('both doors refuse a 21st typed place with the home\'s words; the tournament door counts before it writes', () => {
    assert.equal(TOURNAMENT_STRIP_MAX, 20);
    const words = readCode('lib/club-sponsorships-words.ts');
    assert.match(words, /errTournamentFull: 'This tournament shows 20 sponsors at most\. Remove one, or give one a last day, first\.'/);
    for (const r of ['app/api/admin/sponsorships/sponsors/route.ts', 'app/api/admin/sponsorships/sponsors/[sponsorId]/route.ts']) {
      const code = readCode(r);
      assert.match(code, /if \(await tournamentFullFor\(org\.id, (null|current), v\.places, today(, list)?\)\) return refused\(W\.sponsor\.errTournamentFull, 409, 'tournament_full'\)/, r);
      assert.ok(code.indexOf('tournamentFullFor(') < code.search(/await (createSponsor|updateSponsor)\(/), `${r}: asked before the save`);
    }
    const add = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/route.ts');
    assert.match(add, /const full = \(\) => refused\(SW\.sponsor\.errTournamentFull, 409, 'tournament_full'\);/);
    assert.match(add, /if \(await tournamentFullFor\(orgId, sponsor, here, today\)\) return full\(\);/, 'an existing business: the Sponsors tab\'s own rule');
    assert.match(add, /if \(await tournamentFullFor\(orgId, null, v\.places, today\)\) return full\(\);/, 'a new one');
    const one = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]/route.ts');
    assert.match(one, /tournamentFullFor\(orgId, current, \[\{ kind: 'tournament', targetId: tid, endsOn \}\]/, 'an ended place given a later day');
  });

  it('a sponsor already showing on a tournament (a deal\'s place too) never counts against itself', () => {
    const body = functionBody(readCode('lib/club-sponsorships-server.ts'), 'tournamentFullFor');
    assert.match(body, /!before\.places\.some\(p => p\.kind === 'tournament' && p\.targetId === id && placeShowing\(p, today\)\)/);
    assert.match(body, />= TOURNAMENT_STRIP_MAX/);
  });

  it('past 20 by a paid deal\'s place, the section warns and never blocks (the strip slices)', () => {
    const section = readCode('components/admin/tournament/sponsors/TournamentSponsorsSection.tsx');
    assert.match(section, /data\.showingCount > TOURNAMENT_STRIP_MAX && <p className=\{css\.sectionNote\}>\{W\.overFull\(data\.showingCount\)\}/);
  });
});

describe('who puts sponsors on a tournament (§7a ruling 1)', () => {
  const gate = readCode('lib/tournament-sponsors-auth.ts');
  it('the branding control, the tournaments area, the person\'s tournament ticks, this organization\'s tournament, the plan\'s gate', () => {
    assert.match(gate, /canOpenModule\(ctx, ctx\.org, 'module_tournaments'\) \|\| !hasCapability\(ctx\.role, ctx\.capabilities, 'manage_branding'\)/);
    assert.match(gate, /if \(scopeGuard\(ctx, tournamentId\)\)/);
    assert.match(gate, /from\('tournaments'\)\.select\('id, name, status'\)\.eq\('id', tournamentId\)\.eq\('org_id', ctx\.org\.id\)/);
    assert.match(gate, /if \(!tournamentSponsorsShow\(ctx\.org\.planId\)\)/, 'Part 1\'s one gate, never restated');
    assert.match(gate, /requireOrgSlug: true/);
  });
  it('never Sponsorships\' access (ruling 1)', () => {
    assert.doesNotMatch(gate, /module_sponsorships|opensSponsorships|requireSponsorships/);
  });
  it('every verb of every tournament sponsors route asks it', () => {
    for (const r of ['app/api/admin/tournaments/[tournamentId]/sponsors/route.ts', 'app/api/admin/tournaments/[tournamentId]/sponsors/logo/route.ts']) {
      const code = readCode(r);
      assert.equal((code.match(/await requireTournamentSponsors\(req, /g) ?? []).length, 2, r);
      assert.equal((code.match(/export const (GET|POST|PATCH|DELETE) = withObservability/g) ?? []).length, 2, r);
    }
    // One sponsor: both verbs go through the one loader, which asks the gate first.
    const one = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]/route.ts');
    assert.match(functionBody(one, 'typedPlaceHere'), /const gate = await requireTournamentSponsors\(req, tournamentId\);\s*if \('failure' in gate\) return gate;/);
    assert.equal((one.match(/export const (PATCH|DELETE) = withObservability\(async \(req: Request, ctx: Params\) => \{\s*const found = await typedPlaceHere\(req, ctx\);\s*if \('failure' in found\) return found\.failure;/g) ?? []).length, 2);
  });
  it('the control reads "Manage tournament branding and sponsors" (one spelling; the key is unchanged)', () => {
    assert.match(readCode('components/admin/kit/club/ManageMemberDialog.tsx'), /\{ cap: 'manage_branding', label: 'Manage tournament branding and sponsors' \}/);
    assert.doesNotMatch(readSource('components/admin/kit/club/ManageMemberDialog.tsx'), /'Manage tournament branding'/);
    assert.doesNotMatch(readSource('lib/help-content/tournaments.tsx'), /manage[ -]branding permission/);
  });
});

describe('the writes keep the one list (§7a ruling 3)', () => {
  const one = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]/route.ts');
  const server = readCode('lib/tournament-sponsors-server.ts');
  it('"Take it off this tournament" removes this tournament\'s typed place, never the business', () => {
    assert.doesNotMatch(one, /deleteSponsor\(/);
    assert.match(functionBody(server, 'removeTournamentPlace'), /from\('club_sponsor_places'\)\.delete\(\)[\s\S]*\.eq\('id', placeId\)\.eq\('source', 'typed'\)/);
    assert.match(one, /removeTournamentPlace\(found\.orgId, found\.current\.id, found\.typed\.id\)/, 'this tournament\'s typed place, by its id');
  });
  it('a deal\'s place is never changed here: no typed place, no change', () => {
    assert.match(functionBody(one, 'typedPlaceHere'), /refused\(W\.errDeal, 409, 'deal'\)/, 'one loader for PATCH and DELETE');
    assert.equal((one.match(/await typedPlaceHere\(req, ctx\)/g) ?? []).length, 2);
    assert.match(functionBody(server, 'setTournamentLastDay'), /\.eq\('source', 'typed'\)/);
  });
  it('a name, link or logo change is refused unless the card owns the business', () => {
    assert.match(one, /if \(!tournamentCardOwnsDetails\(current, tid, await sponsorHasAnyDeal\(orgId, current\.id\)\)\) return refused\(W\.errDetails, 403, 'details'\)/);
    assert.ok(one.indexOf('tournamentCardOwnsDetails(') < one.indexOf('await updateSponsor('));
    assert.match(one, /updateSponsor\(orgId, current\.id, \{ name: v\.name, link: v\.link, logoUrl: v\.logoUrl \}, \{ keepLogo \}\)/, 'no places sent: every place stays');
  });
  it('a logo is only one this organization uploaded, and a replaced file is checked first', () => {
    assert.match(one, /!isOwnSponsorLogo\(v\.logoUrl, orgId\)\) return refused\(/);
    assert.match(one, /!\(await logoFileExists\(orgId, v\.logoUrl\)\)\) return refused\(SW\.say\.logoGone/);
    assert.match(readCode('app/api/admin/tournaments/[tournamentId]/sponsors/route.ts'), /if \(v\.logoUrl && !isOwnSponsorLogo\(v\.logoUrl, orgId\)\) return refused\(/);
  });
  it('a new business joins the one list with this tournament as its only place, under the list\'s 100', () => {
    const add = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/route.ts');
    assert.match(add, /const here = \[\{ kind: 'tournament' as const, targetId: tournament\.id, endsOn \}\]/);
    assert.match(add, /parseSponsorInput\(\{ name: body\.name, link: body\.link, logoUrl: body\.logoUrl, places: here \}\)/);
    assert.match(add, /if \(e instanceof SponsorCapReached\) return refused\(SW\.sponsor\.errCap, 409, 'cap'\)/, 'the list\'s own trigger refuses a 101st');
    assert.match(add, /await createSponsor\(orgId, ctx\.user\.id, v\)/);
  });
  it('both doors refuse a NEW place on a finished tournament, never one already there (ruling 7)', () => {
    const body = functionBody(readCode('lib/club-sponsorships-server.ts'), 'arrivesOnFinishedTournament');
    assert.match(body, /\.filter\(id => !before\?\.places\.some\(p => p\.kind === 'tournament' && p\.targetId === id\)\)/, 'only an arriving tournament');
    assert.match(body, /isFinished\(/);
    for (const [r, before] of [['app/api/admin/sponsorships/sponsors/route.ts', 'null'], ['app/api/admin/sponsorships/sponsors/[sponsorId]/route.ts', 'current']] as const) {
      assert.ok(readCode(r).includes(`if (await arrivesOnFinishedTournament(org.id, ${before}, v.places)) return refused(W.sponsor.errFinished, 409, 'finished');`), r);
    }
  });
  it('a last day is a calendar day, empty, or refused — never quietly cleared — and checked before anything is written', () => {
    const one = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]/route.ts');
    assert.ok(one.indexOf('parseLastDay(body.endsOn)') < one.indexOf('await updateSponsor('), 'a refused day leaves the name unsaved');
    assert.ok(one.indexOf('tournamentFullFor(') < one.indexOf('await updateSponsor('));
    const parse = functionBody(server, 'parseLastDay');
    assert.match(parse, /if \(typeof raw !== 'string'\) return false;/);
  });
  it('two adds of one business at once: the second is "already", not a server failure', () => {
    assert.match(functionBody(server, 'addTournamentPlace'), /code === '23505'\) return false;/);
    assert.match(readCode('app/api/admin/tournaments/[tournamentId]/sponsors/route.ts'), /if \(!\(await addTournamentPlace\(orgId, sponsor\.id, tournament\.id, endsOn\)\)\) return refused\(W\.errAlready, 409, 'already'\)/);
  });
  it('a finished tournament takes no new place (ruling 7), and keeps the ones it has', () => {
    const add = readCode('app/api/admin/tournaments/[tournamentId]/sponsors/route.ts');
    assert.match(functionBody(add.replace('export const POST = withObservability(', 'function POST('), 'POST'), /if \(tournament\.finished\) return refused\(W\.errFinished, 409, 'finished'\)/);
    assert.doesNotMatch(one, /finished/, 'a last day and Take it off still work on a finished tournament');
    assert.doesNotMatch(readCode('lib/tournament-sponsors-auth.ts'), /requireWritableTournament/, 'the completed lock is not this gate');
  });
  it('the read sends a director names, logos, links and where each shows — never a contact or a deal\'s money', () => {
    const read = functionBody(server, 'readTournamentSponsors');
    assert.doesNotMatch(read, /contact|email|amount|price|invoice/i);
    assert.match(read, /readPlaceNames\(orgId, /, 'only the places the list names, never every season, division and team');
    assert.match(server, /from\('club_sponsor_deals'\)\.select\('id, sponsor_id, package_name'\)/);
  });
});

describe('the words the section and the picker say', () => {
  it('one or two places by name, three or more as a count (ruling 8)', () => {
    assert.equal(placesSaid(['The club']), 'The club');
    assert.equal(placesSaid(['The club', 'Spring Classic 2026']), 'The club and Spring Classic 2026');
    assert.equal(placesSaid(['a', 'b', 'c', 'd']), '4 places');
    assert.equal(placesSaid(['U9 division', 'U9 division']), '2 places', 'two places that read alike are counted, not written twice');
    assert.equal(pickerCaption(sp('k', [place('tournament', OTHER), place('tournament', OTHER, null, 'deal')]), TARGETS, TODAY), 'Fall Frenzy 2026', 'a typed and a deal place on one tournament are one place');
  });
  it('the picker\'s grey line: where it shows now, a finished tournament said plainly, or nowhere yet (ruling 7)', () => {
    assert.equal(pickerCaption(sp('k', [place('tournament', OLD)]), TARGETS, TODAY), 'Spring Classic 2025, finished');
    assert.equal(pickerCaption(sp('k', []), TARGETS, TODAY), 'Not showing anywhere yet');
    assert.equal(pickerCaption(sp('k', [place('club', null), place('tournament', OTHER)]), TARGETS, TODAY), 'The club and Fall Frenzy 2026');
    assert.equal(pickerCaption(sp('k', [place('tournament', OTHER, '2026-05-01')]), TARGETS, TODAY), 'Last day was May 1, 2026');
  });
  it('"Also on …" names its other places, the home page as a sentence says it, never this tournament', () => {
    assert.equal(alsoOnOf(sp('n', [place('tournament', T), place('club', null)]), TARGETS, TODAY, T), 'your home page');
    assert.equal(alsoOnOf(sp('n', [place('tournament', T)]), TARGETS, TODAY, T), null);
  });
  it('a row says its last day weekday first, "No last day", or the day it ended', () => {
    assert.equal(sponsorDay('2026-06-14'), 'Sun, Jun 14, 2026');
    assert.equal(rowCaption({ typed: { placeId: 'x', endsOn: '2026-06-14' }, deal: null, showing: true }), 'Until Sun, Jun 14, 2026');
    assert.equal(rowCaption({ typed: { placeId: 'x', endsOn: null }, deal: null, showing: true }), 'No last day');
    assert.equal(rowCaption({ typed: { placeId: 'x', endsOn: '2026-06-09' }, deal: null, showing: false }), 'Last day was Jun 9, 2026');
  });
});

describe('the section on the Public site page (drawing tab 3)', () => {
  const page = readCode('app/[orgSlug]/admin/tournaments/branding/page.tsx');
  const section = readCode('components/admin/tournament/sponsors/TournamentSponsorsSection.tsx');
  it('is the page\'s last section, on every plan (a free event holds the lock line, ruling 4)', () => {
    assert.ok(page.indexOf('<TournamentSponsorsSection') > page.indexOf('<LookCard'), 'after the Look and Logo');
    assert.ok(page.indexOf('<TournamentSponsorsSection') > page.indexOf('<PlanLockLine'), 'under the look\'s lock line');
    assert.match(section, /if \(!advanced\) \{[\s\S]*?<PlanLockLine href=\{lockHref\}>\{W\.lock\}<\/PlanLockLine>/);
    assert.match(readCode('lib/tournament-sponsors-words.ts'), /lock: 'Your sponsors’ logos at the foot of the Overview'/);
  });
  it('a fresh section per tournament, so a late read of the last event never lands on this one', () => {
    assert.match(page, /<TournamentSponsorsSection key=\{tournamentId\}/);
  });
  it('the window saves one at a time, from the latest draft, and Done waits for its save', () => {
    const win = readCode('components/admin/tournament/sponsors/TournamentSponsorWindow.tsx');
    assert.match(win, /chain\.current = chain\.current\.then\(run, run\);/);
    assert.match(win, /const next = draftRef\.current;\s*const was = savedRef\.current;/);
    assert.match(win, /void persist\(\)\.then\(ok => \{ if \(ok\) setEditing\(false\); \}\)/);
  });
  it('Sponsorships ›, only for someone who opens Sponsorships; no door to a page that isn\'t built', () => {
    assert.match(section, /const sponsorshipsHref = !tournamentOnly && sponsorships \? sponsorships\.href : null;/);
    assert.match(section, /useSponsorshipsLink\(\)/, 'the one answer the rail asks (opensSponsorships)');
  });
});

/**
 * PART 4, STEPS 1–3 — the club's list at a dozen tournaments (ruling 8), "{name}, finished" (ruling 7) and one page (ruling
 * 9), on the Sponsors tab, its window and its "Shows on" picker (a tournament-only organization's page renders the same).
 */
describe('the Sponsors tab at a dozen tournaments (Part 4, rulings 7–9)', () => {
  it('a place’s name: a finished tournament says so; anything else by its own name', () => {
    assert.equal(placeName(place('tournament', OLD), TARGETS), 'Spring Classic 2025, finished');
    assert.equal(placeName(place('tournament', T), TARGETS), 'Spring Classic 2026');
    assert.equal(placeName(place('club', null), TARGETS), 'The club');
  });
  it('the tab’s caption: one or two places by name, three or more counted, then the last day — two items, one dot', () => {
    assert.equal(placesNamed([place('club', null), place('tournament', T)], TARGETS), 'The club and Spring Classic 2026');
    assert.equal(placesNamed([place('club', null), place('tournament', T), place('tournament', OTHER), place('tournament', OLD)], TARGETS), '4 places');
    assert.equal(placesNamed([place('tournament', OLD), place('tournament', OLD, null, 'deal')], TARGETS), 'Spring Classic 2025, finished', 'a typed and a deal place on one tournament are one');
    assert.equal(placesNamed([place('tournament', OLD), place('club', null)], TARGETS), 'The club and Spring Classic 2025, finished',
      'a finished tournament goes second, so its comma never reads as a third place');
    const body = functionBody(readCode('components/admin/kit/club/sponsorships/SponsorsScreen.tsx'), 'caption');
    assert.match(body, /placesNamed\(live, t\)/);
    assert.equal((body.match(/ · /g) ?? []).length, 1, 'one dot: the places, then the last day (the 2026-11-26 list standard)');
  });
  it('the window’s rows: the place’s name as the title, its last day on the quiet line beneath, never dotted on', () => {
    const win = readCode('components/admin/kit/club/sponsorships/SponsorWindow.tsx');
    assert.doesNotMatch(win, /title=\{`[^`]* · /, 'no dot on a row title (the 2026-11-26 list standard)');
    assert.match(win, /\{dealPlaces\.map\(placeRow\)\}/);
    assert.match(win, /\{sponsor\.places\.map\(placeRow\)\}/, 'one row recipe for the deal places and the read');
  });
  it('"Shows on": each tournament’s dates on its grey line; a finished one, kept only where a row has it, says finished', () => {
    const opts = placeOptions(TARGETS, [`tournament:${OLD}`]).tournaments;
    assert.deepEqual(opts.map(o => [o.name, o.sub]), [
      ['Spring Classic 2026', 'Jun 12–14, 2026'],
      ['Fall Frenzy 2026', 'Oct 2–4, 2026'],
      ['Spring Classic 2025, finished', 'Jun 13–15, 2025'],
    ]);
    assert.ok(!placeOptions(TARGETS).tournaments.some(o => o.key === `tournament:${OLD}`), 'a finished one is never offered for a new place');
    assert.equal(placeOptions({ ...TARGETS, tournaments: [{ id: T, name: 'No dates yet', live: true, startDate: null, endDate: null }] }).tournaments[0].sub, '');
    assert.match(readCode('lib/club-sponsorships-server.ts'), /startDate: x\.start_date, endDate: x\.end_date/);
  });
  it('one page: every tournament place says "the tournament’s page", the Overview it shows on (ruling 9)', () => {
    assert.equal(SPONSORSHIPS_WORDS.pkg.logoRead.tournament, 'Your logo on our website (the tournament’s page)');
    assert.equal(SPONSORSHIPS_WORDS.pkg.logoHint.tournament, 'At the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(DEAL_WORDS.deal.showsOnSub.tournament('2026-06-14'), 'The tournament’s page, until Jun 14, 2026');
    assert.equal(DEAL_WORDS.deal.logoWhere.tournament, 'the tournament’s page');
    assert.equal(SPONSOR_LINK_WORDS.logoBullet('tournament', 'Spring Classic 2026'), 'Your logo on Spring Classic 2026’s page on our website');
    assert.equal(SPONSOR_LINK_WORDS.logoBullet('tournament', null), 'Your logo on the tournament’s page on our website');
  });
  it('a deal on three places: a bullet each, the tournament’s the same words; the hint joins the kinds (P5 A)', () => {
    const places = [
      { kind: 'club' as const, targetId: null, targetName: null },
      { kind: 'division' as const, targetId: 'd1', targetName: 'U11' },
      { kind: 'tournament' as const, targetId: T, targetName: 'Spring Classic 2026' },
    ];
    assert.deepEqual(logoBullets({ places }), [
      'Your logo on our website’s home page',
      'Your logo on the U11 division’s pages on our website',
      'Your logo on Spring Classic 2026’s page on our website',
    ]);
    assert.equal(logoWhereAll(places.map(p => p.kind)), 'your home page, the division’s pages and the tournament’s page');
    assert.equal(logoWhereAll(['tournament']), DEAL_WORDS.deal.logoWhere.tournament, 'one place as shipped');
  });
});

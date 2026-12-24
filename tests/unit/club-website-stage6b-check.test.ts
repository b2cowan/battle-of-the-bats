/**
 * CLUB WEBSITE STAGE 6B — A CHEAPER CHECK (owner rulings S3/S11 2026-12-05; mechanism approved 2026-12-05 "go ahead").
 *
 * A tournament page's live check now (1) remembers the club, its tournament list and the public contact for at most
 * PUBLIC_CHECK_REMEMBER_MS (5 s), and nothing else; (2) gets a fingerprint of the exact public answer, and when it already
 * holds that answer the route says "unchanged" (304, no body). These tests run the REAL route and the REAL feed against a fake
 * database that counts its reads, and prove: the fingerprint ignores everything held back and moves for every visible change
 * `/db` listed; the memory keeps nothing it must not; a failed contact lookup shows no contact; an unchanged check costs no
 * body; the tab's readers never change the shared answer in place.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { filesUnder, readCode, readSource } from './_source-code.ts';

// ── A fake database that counts its reads ───────────────────────────────────────────────────────────────────────────
type Row = Record<string, unknown>;
function world() {
  const tournament: Row = {
    id: 't1', organizationId: 'org', year: 2026, name: 'The Classic', slug: 'cup', sport: 'baseball', status: 'active', isActive: true,
    startDate: '2026-11-07', endDate: '2026-11-08', publicHiddenPages: [], coachNamesShowOnPublic: false, championsCrownedAt: null,
    requireScoreFinalization: true, settings: { format: 'round_robin_playoffs', game_duration_minutes: 75, tie_breakers: ['head_to_head'] },
  };
  return {
    org: { id: 'org', name: 'Club', slug: 'club', planId: 'tournament_plus', subscriptionStatus: 'active', contactEmail: 'club@public.test', requireScoreFinalization: true } as Row | null,
    tournaments: [tournament],
    tournament,
    contact: { showToCoaches: true, showOnPublic: true, memberEmail: null, typedEmail: 'event@public.test' } as Row | null,
    contactFails: false,
    listFails: false,
    memberFails: false,
    divisions: [
      { id: 'dA', tournamentId: 't1', name: 'U11 Open', order: 1, scheduleVisibility: 'published', pools: [] },
      { id: 'dB', tournamentId: 't1', name: 'HELD_DIVISION', order: 2, scheduleVisibility: 'unpublished', pools: [] },
    ] as Row[],
    teams: [
      { id: 'tA', tournamentId: 't1', divisionId: 'dA', name: 'Open Team', status: 'accepted', coach: 'Coach A' },
      { id: 'tA2', tournamentId: 't1', divisionId: 'dA', name: 'Second Team', status: 'accepted', coach: 'Coach A2' },
      { id: 'tB', tournamentId: 't1', divisionId: 'dB', name: 'HELD_TEAM', status: 'accepted', coach: 'Coach B' },
    ] as Row[],
    games: [
      { id: 'g1', tournamentId: 't1', divisionId: 'dA', homeTeamId: 'tA', awayTeamId: 'tA2', date: '2026-11-07', time: '10:00', status: 'completed', homeScore: 3, awayScore: 1, location: 'Park', isPlayoff: false },
      // a crossover against a held-back team: its held side is blanked, so changing that team moves nothing
      { id: 'gX', tournamentId: 't1', divisionId: 'dA', homeTeamId: 'tA', awayTeamId: 'tB', date: '2026-11-07', time: '11:00', status: 'scheduled', location: 'Park', isPlayoff: false },
      { id: 'g2', tournamentId: 't1', divisionId: 'dB', homeTeamId: 'tB', awayTeamId: 'tB', date: '2026-11-07', time: '12:00', status: 'scheduled', location: 'Park', isPlayoff: false },
      { id: 'gF', tournamentId: 't1', divisionId: 'dA', homeTeamId: null, awayTeamId: null, homePlaceholder: 'Winner SF1', awayPlaceholder: 'Winner SF2', bracketCode: 'FIN', date: '2026-11-08', time: '15:00', status: 'scheduled', location: 'Park', isPlayoff: true },
    ] as Row[],
    venues: [
      { id: 'v1', tournamentId: 't1', name: 'Lions Park', address: '1 Park Rd', facilities: [{ id: 'f1', venueId: 'v1', tournamentId: 't1', name: 'Diamond 1', facilityType: 'diamond', displayOrder: 0 }] },
    ] as Row[],
    announcements: [
      { id: 'n1', tournamentId: 't1', title: 'Rain delay', body: 'For everyone', date: '2026-11-07', pinned: true, divisionIds: null },
      { id: 'n2', tournamentId: 't1', title: 'Held', body: 'HELD_NOTICE', date: '2026-11-07', pinned: true, divisionIds: ['dB'] },
    ] as Row[],
  };
}
type World = ReturnType<typeof world>;

const CONTEXT_READS = ['getOrganizationBySlug', 'getTournamentsByOrg', 'readTournamentContactChain'];

function fakeDb(w: World, calls: string[]) {
  const read = <T,>(name: string, value: () => T) => async () => { calls.push(name); return structuredClone(value()); };
  return {
    getOrganizationBySlug: read('getOrganizationBySlug', () => w.org),
    // A failed read throws, as the strict helpers do (the live check reads the list and the contact strictly).
    getTournamentsByOrg: read('getTournamentsByOrg', () => { if (w.listFails) throw new Error('read failed'); return w.tournaments; }),
    // contactFails: the switch itself cannot be read (both reads fail). memberFails: only a later link fails (the member's
    // login is gone) — the strict read throws, the plain read returns the switch with no member email, as lib/db.ts does.
    readTournamentContactChain: async (_id: string, opts: { strict?: boolean } = {}) => {
      calls.push('readTournamentContactChain');
      if (w.contactFails) { if (opts.strict) throw new Error('read failed'); return null; }
      if (w.memberFails) { if (opts.strict) throw new Error('member read failed'); return { ...structuredClone(w.contact)!, memberEmail: null }; }
      return structuredClone(w.contact);
    },
    // The old fail-open lookup must not be what the public read uses any more.
    resolveTournamentContactEmail: async () => { throw new Error('the public read must not use the fail-open contact lookup'); },
    getDivisions: read('getDivisions', () => w.divisions),
    getTeams: read('getTeams', () => w.teams),
    getGames: read('getGames', () => w.games),
    getVenues: read('getVenues', () => w.venues),
    getAnnouncements: read('getAnnouncements', () => w.announcements),
    getRules: read('getRules', () => []),
    getResources: read('getResources', () => []),
    getTournamentRegistrationFields: read('getTournamentRegistrationFields', () => []),
    getStandings: read('getStandings', () => []),
  };
}

type Feed = { getPublicTournamentPageData: (o: string, t: string | null, s?: string, load?: Row) => Promise<Row | null>; PUBLIC_CHECK_REMEMBER_MS: number };
type Route = { GET: (req: Request) => Promise<Response> };

/** One server instance: the real route over the real feed, with its own memory. */
function server(w: World) {
  const calls: string[] = [];
  const load = componentLoader({
    './db': fakeDb(w, calls),
    './supabase-admin': { supabaseAdmin: {} },
    '@/lib/observability': { withObservability: (fn: unknown) => fn },
    'next/server': { NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) } },
  });
  const route = load('app/api/public/tournament-data/route.ts') as Route;
  const feed = load('lib/public-tournament-data.ts') as Feed;
  const check = (section = 'schedule-preview', ifNoneMatch?: string, slug = 'cup') =>
    route.GET(new Request(`http://localhost/api/public/tournament-data?orgSlug=club&tournamentSlug=${slug}&section=${section}`,
      ifNoneMatch ? { headers: { 'If-None-Match': ifNoneMatch } } : undefined));
  return { calls, check, feed, route };
}

/** The fingerprint a fresh server gives this world's section. */
async function tagOf(w: World, section = 'schedule-preview') {
  const res = await server(w).check(section);
  assert.equal(res.status, 200, `${section} answered`);
  return res.headers.get('ETag')!;
}

const SECTIONS = ['schedule-preview', 'standings-preview', 'playoffs', 'teams-preview'];
const game = (w: World, id: string) => w.games.find(g => g.id === id)!;
const team = (w: World, id: string) => w.teams.find(t => t.id === id)!;
const division = (w: World, id: string) => w.divisions.find(d => d.id === id)!;

// ── 1. The fingerprint is over what the public sees ──────────────────────────────────────────────────────────────
describe('the fingerprint ignores everything held back', () => {
  const HELD_CHANGES: Record<string, (w: World) => void> = {
    'a held-back game is scored': w => Object.assign(game(w, 'g2'), { status: 'completed', homeScore: 9, awayScore: 2 }),
    'a held-back game is rescheduled': w => Object.assign(game(w, 'g2'), { date: '2026-11-08', time: '09:00' }),
    'a held-back game is cancelled': w => Object.assign(game(w, 'g2'), { status: 'cancelled' }),
    'a held-back game is deleted': w => { w.games = w.games.filter(g => g.id !== 'g2'); },
    'a held-back team is renamed (it is also a published game’s opponent)': w => Object.assign(team(w, 'tB'), { name: 'RENAMED_HELD' }),
    'a held-back team withdraws': w => Object.assign(team(w, 'tB'), { status: 'withdrawn' }),
    'a held-back division is renamed': w => Object.assign(division(w, 'dB'), { name: 'RENAMED_HELD_DIVISION' }),
    'a notice aimed at a held-back division is posted': w => { w.announcements.push({ id: 'n9', tournamentId: 't1', title: 'Held 2', body: 'x', date: '2026-11-07', pinned: true, divisionIds: ['dB'] }); },
  };
  for (const section of SECTIONS) {
    for (const [what, change] of Object.entries(HELD_CHANGES)) {
      it(`${section}: ${what} — the fingerprint does not move`, async () => {
        const w = world();
        const before = await tagOf(w, section);
        change(w);
        assert.equal(await tagOf(w, section), before);
      });
    }
  }
  it('the same world gives the same fingerprint (nothing in the answer changes by itself)', async () => {
    for (const section of SECTIONS) assert.equal(await tagOf(world(), section), await tagOf(world(), section), section);
  });
});

describe('the fingerprint moves for every visible change /db listed', () => {
  const VISIBLE: Record<string, [sections: string[], change: (w: World) => void]> = {
    'a staff correction (a final score changes)': [SECTIONS, w => Object.assign(game(w, 'g1'), { homeScore: 2, awayScore: 1 })],
    'a reschedule': [['schedule-preview', 'teams-preview'], w => Object.assign(game(w, 'gX'), { time: '13:00' })],
    'a cancel': [['schedule-preview', 'teams-preview'], w => Object.assign(game(w, 'gX'), { status: 'cancelled' })],
    'a deleted game': [['schedule-preview', 'teams-preview'], w => { w.games = w.games.filter(g => g.id !== 'gX'); }],
    'a bracket slot filled by advancement': [SECTIONS, w => Object.assign(game(w, 'gF'), { homeTeamId: 'tA' })],
    'a division published': [SECTIONS, w => Object.assign(division(w, 'dB'), { scheduleVisibility: 'published' })],
    'a division unpublished': [SECTIONS, w => Object.assign(division(w, 'dA'), { scheduleVisibility: 'unpublished' })],
    'a team renamed': [SECTIONS, w => Object.assign(team(w, 'tA'), { name: 'Renamed Team' })],
    'a team withdrawn': [['schedule-preview', 'teams-preview', 'standings-preview'], w => Object.assign(team(w, 'tA2'), { status: 'withdrawn' })],
    'news posted for everyone': [['schedule-preview'], w => { w.announcements.push({ id: 'n8', tournamentId: 't1', title: 'Gates open', body: 'x', date: '2026-11-07', pinned: true, divisionIds: null }); }],
    'a venue renamed': [['schedule-preview', 'standings-preview', 'playoffs'], w => Object.assign(w.venues[0], { name: 'Kinsmen Park' })],
    'a field renamed': [['schedule-preview', 'standings-preview', 'playoffs'], w => Object.assign((w.venues[0].facilities as Row[])[0], { name: 'Diamond 9' })],
    'the event renamed': [SECTIONS, w => Object.assign(w.tournament, { name: 'The Fall Classic' })],
  };
  for (const [what, [sections, change]] of Object.entries(VISIBLE)) {
    for (const section of sections) {
      it(`${section}: ${what}`, async () => {
        const w = world();
        const before = await tagOf(w, section);
        change(w);
        assert.notEqual(await tagOf(w, section), before);
      });
    }
  }
});

// ── 2. The route answers "unchanged" with no body, and never lets anything hold an answer ──────────────────────────────
describe('the route: one request, unchanged = 304 with no body', () => {
  it('a full answer carries its fingerprint and is never held', async () => {
    const res = await server(world()).check();
    assert.equal(res.status, 200);
    assert.match(res.headers.get('ETag')!, /^"[A-Za-z0-9_-]{27}"$/);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.equal(res.headers.get('Content-Type'), 'application/json');
  });
  it('the page holding the answer gets 304, no body, the same fingerprint, never held', async () => {
    const s = server(world());
    const tag = (await s.check()).headers.get('ETag')!;
    const res = await s.check('schedule-preview', tag);
    assert.equal(res.status, 304);
    assert.equal(await res.text(), '');
    assert.equal(res.headers.get('ETag'), tag);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
  });
  it('a weakened tag (an edge may add W/) and a list holding the tag both count; a stale tag, junk and * do not', async () => {
    const s = server(world());
    const tag = (await s.check()).headers.get('ETag')!;
    assert.equal((await s.check('schedule-preview', `W/${tag}`)).status, 304);
    assert.equal((await s.check('schedule-preview', `"old", ${tag}`)).status, 304);
    for (const other of ['"old"', '*', 'junk', tag.slice(0, -2) + '"']) assert.equal((await s.check('schedule-preview', other)).status, 200, other);
  });
  it('a changed answer comes back whole in the same request (exactly one full answer per change)', async () => {
    const w = world();
    const s = server(w);
    const first = await s.check();
    const tag = first.headers.get('ETag')!;
    Object.assign(game(w, 'g1'), { homeScore: 7 });
    const res = await s.check('schedule-preview', tag);
    assert.equal(res.status, 200);
    assert.notEqual(res.headers.get('ETag'), tag);
    assert.equal(((await res.json()) as { games: Row[] }).games.find(g => g.id === 'g1')!.homeScore, 7);
  });
  it('a missing event is a 404 even to a page holding a tag, and every refusal is never held', async () => {
    const s = server(world());
    const tag = (await s.check()).headers.get('ETag')!;
    const missing = await s.check('schedule-preview', tag, 'no-such-event');
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get('Cache-Control'), 'no-store');
    for (const url of ['http://localhost/api/public/tournament-data?section=context', 'http://localhost/api/public/tournament-data?orgSlug=club&section=schedule']) {
      const res = await server(world()).route.GET(new Request(url));
      assert.equal(res.status, 400, url);
      assert.equal(res.headers.get('Cache-Control'), 'no-store', url);
    }
  });
  it('a failed read is a 500 that is never held and carries no fingerprint', async () => {
    const w = world();
    const s = server(w);
    w.games = null as unknown as Row[]; // the feed throws reading it
    const res = await s.check();
    assert.equal(res.status, 500);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.equal(res.headers.get('ETag'), null);
  });
  it('no hold of any length on this route (a held answer is a delayed answer)', () => {
    const route = readCode('app/api/public/tournament-data/route.ts');
    assert.doesNotMatch(route, /s-maxage|max-age=[1-9]|stale-while-revalidate|revalidate\s*=|unstable_cache/);
    assert.match(route, /export const dynamic = 'force-dynamic'/);
  });
});

// ── 3. The five-second memory ─────────────────────────────────────────────────────────────────────────────────────
const realNow = Date.now;
afterEach(() => { Date.now = realNow; });
function clockAt(ms: number) { Date.now = () => ms; }

describe('the memory: the club, its tournament list and the contact, at most 5 seconds, for the live check only', () => {
  it('the limit is five seconds (owner ruling 2026-12-05)', () => {
    assert.equal(server(world()).feed.PUBLIC_CHECK_REMEMBER_MS, 5_000);
  });
  it('database reads per check: cold, then warm within 5 s (the before/after the plan records)', async () => {
    clockAt(1_000_000);
    const report: string[] = [];
    for (const section of SECTIONS) {
      const s = server(world());
      await s.check(section);
      const cold = s.calls.length;
      s.calls.length = 0;
      clockAt(1_000_000 + 4_999);
      await s.check(section);
      const warm = [...s.calls];
      assert.deepEqual(warm.filter(c => CONTEXT_READS.includes(c)), [], `${section}: a warm check re-read ${warm.join(',')}`);
      assert.ok(warm.includes('getGames') && warm.includes('getDivisions') && warm.includes('getTeams'), `${section}: games, divisions and teams are read fresh`);
      report.push(`${section}: ${cold} cold → ${warm.length} warm (${warm.join(', ')})`);
      clockAt(1_000_000);
    }
    // Shown with `node --test --test-reporter=spec`; the numbers are function calls (the contact chain is 1–3 round trips).
    console.log(`[6B] reads per check — ${report.join(' | ')}`);
  });
  it('after 5 s everything is read again', async () => {
    clockAt(2_000_000);
    const s = server(world());
    await s.check();
    s.calls.length = 0;
    clockAt(2_000_000 + 5_000);
    await s.check();
    for (const read of CONTEXT_READS) assert.ok(s.calls.includes(read), `${read} re-read after the limit`);
  });
  it('a page the server builds reads fresh every time (no memory without the live check’s flag)', async () => {
    clockAt(3_000_000);
    const s = server(world());
    await s.feed.getPublicTournamentPageData('club', 'cup', 'schedule-preview');
    s.calls.length = 0;
    await s.feed.getPublicTournamentPageData('club', 'cup', 'schedule-preview');
    for (const read of CONTEXT_READS) assert.ok(s.calls.includes(read), read);
  });
  it('a tournament switched to draft is gone within the limit plus one check', async () => {
    clockAt(4_000_000);
    const w = world();
    const s = server(w);
    assert.equal((await s.check()).status, 200);
    w.tournament.status = 'draft';
    clockAt(4_000_000 + 4_000);
    assert.equal((await s.check()).status, 200, 'still shown inside the ruled 5 s');
    clockAt(4_000_000 + 5_000);
    assert.equal((await s.check()).status, 404, 'gone at 5 s');
  });
  it('which divisions are published is NEVER remembered: an unpublish shows on the very next check', async () => {
    clockAt(5_000_000);
    const w = world();
    const s = server(w);
    const first = (await (await s.check()).json()) as { games: Row[] };
    assert.ok(first.games.some(g => g.divisionId === 'dA'));
    division(w, 'dA').scheduleVisibility = 'unpublished';
    clockAt(5_000_000 + 1);
    const next = (await (await s.check()).json()) as { games: Row[] };
    assert.ok(!next.games.some(g => g.divisionId === 'dA'));
  });
  it('a missing club and a failed tournament-list read are never remembered (neither can become a remembered refusal)', async () => {
    clockAt(6_000_000);
    const w = world();
    const org = w.org;
    w.org = null;
    const s = server(w);
    assert.equal((await s.check()).status, 404);
    w.org = org;
    assert.equal((await s.check()).status, 200, 'the club is read again at once');
    const w2 = world();
    w2.listFails = true;
    const s2 = server(w2);
    assert.equal((await s2.check()).status, 500, 'a failed list read is a failure, not a missing event');
    w2.listFails = false;
    assert.equal((await s2.check()).status, 200, 'the list is read again at once');
  });
});

// ── 4. The contact fails closed ───────────────────────────────────────────────────────────────────────────────────
describe('the public contact fails closed', () => {
  const contactOf = (data: Row) => ({ event: (data.tournament as Row).contactEmail, club: (data.organization as Row).contactEmail });
  it('a failed lookup shows NO contact (not the club address), on the live check and on a server-built page', async () => {
    clockAt(7_000_000);
    const w = world();
    w.contact = { showToCoaches: true, showOnPublic: false, memberEmail: null, typedEmail: 'hidden@private.test' };
    w.contactFails = true;
    const s = server(w);
    const live = (await (await s.check('context')).json()) as Row;
    assert.deepEqual(contactOf(live), { event: undefined, club: null });
    const page = (await s.feed.getPublicTournamentPageData('club', 'cup', 'context'))!;
    assert.deepEqual(contactOf(page), { event: undefined, club: null });
  });
  it('a failed lookup is not remembered: the next check reads it again', async () => {
    clockAt(8_000_000);
    const w = world();
    w.contactFails = true;
    const s = server(w);
    await s.check('context');
    w.contactFails = false;
    const data = (await (await s.check('context')).json()) as Row;
    assert.equal(contactOf(data).event, 'event@public.test');
  });
  it('when only a later link fails (the member’s login is gone) and the contact is shown, the allowed fallback shows, as before', async () => {
    clockAt(8_500_000);
    const w = world();
    w.contact = { showToCoaches: true, showOnPublic: true, memberEmail: 'gone@private.test', typedEmail: 'typed@public.test' };
    w.memberFails = true;
    const s = server(w);
    assert.equal(contactOf((await (await s.check('context')).json()) as Row).event, 'typed@public.test');
    assert.equal(contactOf((await s.feed.getPublicTournamentPageData('club', 'cup', 'context'))!).event, 'typed@public.test');
    const hidden = world();
    hidden.contact = { showToCoaches: true, showOnPublic: false, memberEmail: 'gone@private.test', typedEmail: 'typed@private.test' };
    hidden.memberFails = true;
    assert.deepEqual(contactOf((await (await server(hidden).check('context')).json()) as Row), { event: undefined, club: null });
  });
  it('a hidden contact stays hidden, and a shown one falls back to the club address as before', async () => {
    const w = world();
    w.contact = { showToCoaches: true, showOnPublic: false, memberEmail: 'm@private.test', typedEmail: 't@private.test' };
    assert.deepEqual(contactOf((await (await server(w).check('context')).json()) as Row), { event: undefined, club: null });
    const w2 = world();
    w2.contact = { showToCoaches: true, showOnPublic: true, memberEmail: null, typedEmail: null };
    assert.deepEqual(contactOf((await (await server(w2).check('context')).json()) as Row), { event: 'club@public.test', club: 'club@public.test' });
  });
  it('every public contact reader goes through the one fail-closed rule; the fail-open lookup is left to the coach audience', () => {
    assert.doesNotMatch(readCode('lib/public-tournament-data.ts'), /resolveTournamentContactEmail/);
    assert.doesNotMatch(readCode('lib/public-frame-server.ts'), /resolveTournamentContactEmail/);
    assert.match(readCode('lib/public-contact-email.ts'), /readTournamentContactChain\(tournamentId, \{ strict: true \}\)/);
    const publicAudience = filesUnder('lib', '.ts').concat(filesUnder('app', '.ts'), filesUnder('app', '.tsx'), filesUnder('components', '.tsx'))
      .filter(f => /resolveTournamentContactEmail\([^)]*'public'\)/.test(readCode(f)));
    assert.deepEqual(publicAudience, [], 'a public reader uses the fail-open lookup');
  });
});

// ── 5. The tab holds the last answer and sends its fingerprint ───────────────────────────────────────────────────────
describe('the tab: one held answer per address, the same object back when unchanged', () => {
  type Client = { fetchPublicTournamentData: (o: string, t: string | null, s: string) => Promise<Row | null> };
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  function tab(answers: Array<() => Response>) {
    const sent: Array<string | null> = [];
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      sent.push(new Headers(init?.headers).get('If-None-Match'));
      return answers.shift()!();
    }) as typeof fetch;
    const client = componentLoader({})('lib/public-tournament-client.ts') as Client;
    return { sent, get: () => client.fetchPublicTournamentData('club', 'cup', 'schedule-preview') };
  }
  const full = (body: Row, tag: string | null) => () => new Response(JSON.stringify(body), { status: 200, headers: tag ? { ETag: tag } : {} });
  const same = () => new Response(null, { status: 304 });
  it('first check asks plainly; the next sends the fingerprint; 304 hands back the SAME object', async () => {
    const t = tab([full({ v: 1 }, '"a"'), same]);
    const first = await t.get();
    const second = await t.get();
    assert.deepEqual(t.sent, [null, '"a"']);
    assert.equal(second, first);
  });
  it('a changed answer replaces the held one; a failure answers null and keeps the held one', async () => {
    const t = tab([full({ v: 1 }, '"a"'), full({ v: 2 }, '"b"'), () => new Response('x', { status: 500 }), same]);
    await t.get();
    assert.deepEqual(await t.get(), { v: 2 });
    assert.equal(await t.get(), null);
    assert.deepEqual(await t.get(), { v: 2 });
    assert.deepEqual(t.sent, [null, '"a"', '"b"', '"b"']);
  });
  it('a stalled request is never joined past 15 s: the next check starts its own (a phone woken with a dead connection)', async () => {
    clockAt(9_000_000);
    const sent: string[] = [];
    globalThis.fetch = ((url: string) => {
      sent.push(url);
      return sent.length === 1 ? new Promise<Response>(() => {}) : Promise.resolve(full({ v: 2 }, '"b"')());
    }) as typeof fetch;
    const client = componentLoader({})('lib/public-tournament-client.ts') as Client;
    void client.fetchPublicTournamentData('club', 'cup', 'schedule-preview'); // stalls for ever
    clockAt(9_000_000 + 14_999);
    void client.fetchPublicTournamentData('club', 'cup', 'schedule-preview');
    assert.equal(sent.length, 1, 'joined while young');
    clockAt(9_000_000 + 15_000);
    assert.deepEqual(await client.fetchPublicTournamentData('club', 'cup', 'schedule-preview'), { v: 2 });
    assert.equal(sent.length, 2, 'a fresh request once the stalled one is 15 s old');
  });
  it('readers asking at the same moment share one request', async () => {
    const t = tab([full({ v: 1 }, '"a"')]);
    const [a, b, c] = await Promise.all([t.get(), t.get(), t.get()]);
    assert.equal(t.sent.length, 1);
    assert.ok(a === b && b === c);
  });
  it('no fingerprint (an edge stripped it): nothing is held and every check is a full answer, as before 6B', async () => {
    const t = tab([full({ v: 1 }, null), full({ v: 1 }, null)]);
    await t.get();
    await t.get();
    assert.deepEqual(t.sent, [null, null]);
  });
  it('the live hook hands EVERY answer to its page, changed or not, on the one rhythm (Stage 6C)', () => {
    // The schedule, standings, playoffs and teams pages move their clock on every check (upcoming → live, the up-next
    // marker): skipping an unchanged answer would freeze them until a score changed (found at /simplify, 2026-12-05).
    // Since Stage 6C the hook is one shared check per tab: every answer goes to every subscriber (behaviour proven in
    // tests/unit/club-website-stage6c-check.test.ts), and the pace is lib/public-score-check.ts's, never a local number.
    const hook = readCode('lib/hooks/usePublicTournamentLive.ts');
    // Since the loose ends (2026-12-21) the answer is an outcome: a failure backs off and a take-down stops the check
    // (pinned in club-website-stage6c-check.test.ts); a good answer still goes to every part, changed or not.
    assert.match(hook, /if \(sent < check\.delivered \|\| check\.gone\) return;/);
    assert.match(hook, /const \{ data \} = answer;\s+check\.delivered = sent;\s+check\.failures = 0;\s+check\.lastGoodAt = Date\.now\(\);\s+check\.baseMs = tournamentCheckMs\(data, tournamentToday\(undefined, check\.timeZone\), undefined, check\.timeZone\);\s+check\.paceMs = check\.baseMs;\s+schedule\(check\);\s+for \(const listener of \[\.\.\.check\.listeners\]\) \{\s+try \{ listener\(data\); \}/);
    assert.match(hook, /subscribePublicTournamentCheck\(orgSlug, tournamentSlug, section, data => onDataRef\.current\(data\),\s+\(\) => onGoneRef\.current\(\), status => onStatusRef\.current\?\.\(status\), timeZone\)/);
    assert.doesNotMatch(hook, /lastDelivered|!== last/);
    for (const page of ['PublicSchedule', 'PublicStandings', 'PublicPlayoffs', 'PublicTeams']) {
      // Stage 6D: the Schedule reads the clock once into `now` (the same instant the ended-game check and the clock use).
      assert.match(readCode(`components/public/${page}.tsx`), /setClock\((new Date\(\)|now)\)/, page);
    }
    assert.match(hook, /check\.timer = setTimeout\(\(\) => \{ void run\(check\); \}, check\.paceMs\);/);
    assert.doesNotMatch(hook, /intervalMs|_000/);
  });
  it('no reader of the shared answer changes it in place (they copy before they sort)', () => {
    const readers = [...filesUnder('components', '.tsx'), ...filesUnder('lib', '.ts')]
      .filter(f => /fetchPublicTournamentData\(|usePublicTournamentLive\(/.test(readCode(f)));
    assert.ok(readers.length >= 10, `the sweep finds the readers (found ${readers.length})`);
    const MUTATES = /\b(?:data|next|d|payload|fetched|feed|initialData)\??\.(?:games|teams|divisions|venues|announcements|standingsByDivision|registrationFields)\??\.(?:sort|reverse|splice|push|pop|shift|unshift|fill|copyWithin)\(|\b(?:data|next|d|payload|fetched)\.(?:games|teams|divisions|venues|tournament|organization)\s*=[^=]/;
    const offenders = readers.filter(f => MUTATES.test(readCode(f)));
    assert.deepEqual(offenders, []);
    assert.ok(readSource('lib/public-tournament-client.ts').includes('readers copy before they sort'));
  });
});

/**
 * THE COACH OVERVIEW'S PANELS, FOLDED WHERE NOTHING WAITS (Lighter page loads Stage 4b, 2026-12-18;
 * docs/projects/active/PAGE_LOAD_COST_PLAN.md). The setup strip's four calls and the next event's three now go as one call
 * each (`…/overview?part=…`), which runs each part's OWN route handler and shares one sign-in and one team lookup across
 * them. ⚠ The whole risk is a new door to gated reads: this guard pins that the door has no gate or redaction of its own
 * (every part is its route's answer, refusals included), that the sharing lives for one call only, and that the page
 * still behaves as before when the one call is refused or fails.
 * ⚖ Owner ruling 2026-12-18: only panels already shown together are folded (our hosting delivers a reply whole).
 */
import { describe, it, afterEach } from 'node:test';
import { AsyncLocalStorage } from 'node:async_hooks';
import assert from 'node:assert/strict';
import { readCode, readSource as read } from './_source-code.ts';
import { matchOverviewPart, OVERVIEW_PART_LIMIT, type OverviewPartName } from '../../lib/coach-overview-parts.ts';
import { runWithSharedReads, sharedRead } from '../../lib/batch-shared-reads.ts';
import { overviewFetch } from '../../lib/coach-overview-batch.ts';

// What Next's server does at start (next/dist/server/node-environment-baseline.js); the share reads it from here.
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;

const ROUTE = 'app/api/coaches/[orgSlug]/teams/[teamId]/overview/route.ts';
const PAGE = 'app/[orgSlug]/coaches/teams/[teamId]/page.tsx';
const EVENT = '0c656d0b-3f8d-494c-8b12-f1b0b9d670fe';

/** Each folded part and the route module that answers it. */
const PART_ROUTES: Record<OverviewPartName, string> = {
  roster: '../roster/route',
  events: '../events/route',
  'money-summary': '../money-summary/route',
  dues: '../dues/route',
  'event-lineup': '../events/[eventId]/lineup/route',
  'event-attendance': '../events/[eventId]/attendance/route',
  'lineup-analytics': '../lineup-analytics/route',
};

describe('Stage 4b — every part is its own route’s answer', () => {
  it('the overview call answers each part by calling that route’s own GET', () => {
    const route = readCode(ROUTE);
    for (const [name, mod] of Object.entries(PART_ROUTES)) {
      const imp = new RegExp(`import \\{ GET as (\\w+) \\} from '${mod.replace(/[[\]/.]/g, '\\$&')}';`).exec(route);
      assert.ok(imp, `${name}: the overview imports ${mod}'s GET`);
      assert.match(route, new RegExp(`'?${name}'?: ${imp![1]} as unknown as PartHandler,`), `${name} is answered by ${mod}`);
    }
  });

  it('the door has no gate or redaction of its own (the parts’ routes carry theirs)', () => {
    const route = readCode(ROUTE);
    assert.doesNotMatch(route, /denyUnless|canViewMoney|hasRecordAccess|redactRoster|redactRosterPlayer|capabilities|isHeadCoach|withoutClubMoney/,
      'a gate re-implemented here would drift from the route; gate a READ → gate every door, and the door is the route');
    // Its one sign-in is the same first step every part takes, through the same path (fails closed, org required).
    assert.match(route, /const ctx = await getAuthContext\(\{ orgSlug, requireOrgSlug: true \}\);\s*if \(!ctx\) return unauthorized\(\);/);
    assert.match(route, /return runWithSharedReads\(async \(\) => \{/, 'the parts run inside one call’s shared reads');
  });

  it('a refused or failed part keeps its status and body, and never blanks the others', () => {
    const route = readCode(ROUTE);
    assert.match(route, /return res\.ok \? \{ status: res\.status, data: body \} : \{ status: res\.status, error: body \};/);
    assert.match(route, /await captureError\(err,[\s\S]{0,200}return \{ status: 500, error: null \};/, 'a throw is reported and answers that part only');
    assert.match(route, /await Promise\.all\(\(parts as OverviewPart\[\]\)\.map\(/);
  });

  it('the gated routes still gate and redact (what the parts inherit)', () => {
    const base = 'app/api/coaches/[orgSlug]/teams/[teamId]/';
    assert.match(read(`${base}money-summary/route.ts`), /denyUnless\(canViewMoney\(capabilities\)/);
    const dues = read(`${base}dues/route.ts`);
    assert.match(dues, /denyUnless\(canViewMoney\(capabilities\)/);
    assert.match(dues, /redactRosterPlayer\(/);
    const roster = read(`${base}roster/route.ts`);
    assert.match(roster, /denyUnless\(hasRecordAccess\(capabilities\)/);
    assert.match(roster, /redactRoster\(/);
    assert.match(read(`${base}events/[eventId]/attendance/route.ts`), /denyUnless\(assignment\.capabilities\.attendance/);
    assert.match(read(`${base}lineup-analytics/route.ts`), /denyUnless\(assignment\.capabilities\.lineups/);
    assert.match(read(`${base}events/[eventId]/lineup/route.ts`), /denyUnless\(capabilities\.lineups/);
  });
});

describe('Stage 4b — the parts that may be asked for', () => {
  it('only the seven, exactly as the page asks for them', () => {
    for (const p of ['roster', 'events', 'money-summary', 'dues', `events/${EVENT}/lineup`, `events/${EVENT}/attendance`,
      'lineup-analytics', `lineup-analytics?armCareForEvent=${EVENT}`]) {
      assert.ok(matchOverviewPart(p), p);
    }
    assert.deepEqual(matchOverviewPart(`events/${EVENT}/lineup`)?.params, { eventId: EVENT });
  });

  it('nothing else: no year, no other query, no other route, nothing outside the team', () => {
    for (const p of ['roster?year=2025', 'events?from=2026-01-01', 'events?year=x', 'lineup-analytics?recency=1',
      `lineup-analytics?armCareForEvent=${EVENT}&year=2025`, 'milestones', 'photos', '', '../roster', 'roster/',
      'events/not-an-id/lineup', `events/${EVENT}/lineup?year=1`, `events/${EVENT}/../../dues`, 'overview']) {
      assert.equal(matchOverviewPart(p), null, p);
    }
    assert.ok(OVERVIEW_PART_LIMIT >= 4 && OVERVIEW_PART_LIMIT <= 8);
  });
});

describe('Stage 4b — the shared reads last one call', () => {
  it('inside one call a read happens once; a second call reads again; outside a call every read reads', async () => {
    let reads = 0;
    const read = () => sharedRead('k', async () => ++reads);
    const first = await runWithSharedReads(async () => [await read(), await read()]);
    assert.deepEqual(first, [1, 1]);
    const second = await runWithSharedReads(async () => [await read(), await read()]);
    assert.deepEqual(second, [2, 2], 'a new call reads fresh');
    assert.equal(await read(), 3);
    assert.equal(await read(), 4, 'outside a call nothing is shared');
  });

  it('a refusal or throw is shared like an answer (fails closed for every part)', async () => {
    let reads = 0;
    const failing = () => sharedRead('boom', async () => { reads += 1; throw new Error('suspended'); });
    await runWithSharedReads(async () => {
      await assert.rejects(failing(), /suspended/);
      await assert.rejects(failing(), /suspended/);
    });
    assert.equal(reads, 1);
  });

  it('the store is made per call and nothing else is kept', () => {
    const code = readCode('lib/batch-shared-reads.ts');
    assert.match(code, /return storage \? storage\.run\(new Map\(\), fn\) : fn\(\);/);
    assert.doesNotMatch(code, /from '(?:node:)?async_hooks'/, 'no Node built-in: lib/db.ts is reachable from browser code, where it breaks every bundle');
    assert.doesNotMatch(code, /^(?:const|let) \w+ = new (?:Map|WeakMap)\b/m, 'no module-level store');
    assert.doesNotMatch(code, /unstable_cache|'use cache'/);
  });

  it('the sign-in and the team, season and seat lookups go through it (the share the one call saves)', () => {
    assert.match(readCode('lib/api-auth.ts'), /export async function getAuthContext\(options: AuthContextOptions = \{\}\): Promise<AuthContext \| null> \{\s*const key = `getAuthContext:\$\{options\.orgSlug \?\? ''\}:\$\{options\.requireOrgSlug === true\}:\$\{options\.allowSuspendedOrg === true\}`;\s*return sharedRead\(key, async \(\) => \{/);
    const db = readCode('lib/db.ts');
    assert.match(db, /return sharedRead\(`getRepTeam:\$\{teamId\}`, \(\) => readRepTeam\(teamId\)\);/);
    assert.match(db, /return sharedRead\(`getActiveRepProgramYear:\$\{teamId\}`, \(\) => readActiveRepProgramYear\(teamId\)\);/);
    assert.match(db, /const key = `getCoachingAssignmentsForUser:\$\{orgId\}:\$\{userId\}:\$\{String\(opts\?\.isTeamWorkspace\)\}`;/);
    assert.match(readCode('lib/coach-membership.ts'), /const key = `getEntitledTeamMembership:\$\{org\.id\}:\$\{org\.planId\}:\$\{org\.accountKind\}:\$\{teamId\}:\$\{userId\}`;/);
  });
});

describe('Stage 4b — the page asks through the batcher', () => {
  it('the seven panel calls go through overviewFetch, never a plain fetch', () => {
    const page = readCode(PAGE);
    for (const tail of ['roster`', 'events`', 'money-summary`', 'dues`', 'events/${nextEvent.id}/lineup`',
      'events/${nextEvent.id}/attendance`', 'lineup-analytics${armCareParam}`']) {
      const url = '`/api/coaches/${orgSlug}/teams/${teamId}/' + tail;
      assert.ok(page.includes(`overviewFetch(${url})`), `${tail} goes through the batcher`);
      assert.ok(!page.includes(` fetch(${url})`) && !page.includes(`?fetch(${url})`), `${tail} is not fetched directly`);
    }
  });
});

describe('Stage 4b — the batcher', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  const T = '/api/coaches/club/teams/team';

  function stub(answer: (url: string) => Response | Promise<Response>): string[] {
    const asked: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => { const u = String(input); asked.push(u); return answer(u); }) as typeof fetch;
    return asked;
  }

  it('parts asked in the same instant go as one call, and each gets its route’s status and body back', async () => {
    const asked = stub(() => Response.json({ parts: {
      roster: { status: 200, data: { players: [1] } },
      'money-summary': { status: 403, error: { error: 'You do not have access to team finances. Ask the head coach to grant it.' } },
    } }));
    const [roster, money] = await Promise.all([overviewFetch(`${T}/roster`), overviewFetch(`${T}/money-summary`)]);
    assert.deepEqual(asked, [`${T}/overview?part=roster&part=money-summary`]);
    assert.equal(roster.status, 200);
    assert.deepEqual(await roster.json(), { players: [1] });
    assert.equal(money.ok, false, 'a refused part is refused, never an empty success');
    assert.equal(money.status, 403);
    assert.deepEqual(await money.json(), { error: 'You do not have access to team finances. Ask the head coach to grant it.' });
  });

  it('when the one call fails, each part asks its own route, as before', async () => {
    const asked = stub(u => (u.includes('/overview?') ? new Response('{}', { status: 401 }) : Response.json({ own: u })));
    const [a, b] = await Promise.all([overviewFetch(`${T}/roster`), overviewFetch(`${T}/dues`)]);
    assert.deepEqual(asked.slice(1).sort(), [`${T}/dues`, `${T}/roster`]);
    assert.deepEqual(await a.json(), { own: `${T}/roster` });
    assert.deepEqual(await b.json(), { own: `${T}/dues` });
  });

  it('a part missing from the answer asks its own route', async () => {
    const asked = stub(u => (u.includes('/overview?') ? Response.json({ parts: { roster: { status: 200, data: 1 } } }) : Response.json('own')));
    const [, dues] = await Promise.all([overviewFetch(`${T}/roster`), overviewFetch(`${T}/dues`)]);
    assert.deepEqual(await dues.json(), 'own');
    assert.equal(asked.at(-1), `${T}/dues`);
  });

  it('a lone call, a refresh, another route or a write goes straight to its route', async () => {
    const asked = stub(() => Response.json({}));
    await overviewFetch(`${T}/roster`);
    await overviewFetch(`${T}/milestones`);
    await Promise.all([overviewFetch(`${T}/roster`, { method: 'POST', body: '{}' }), overviewFetch(`${T}/dues`, { method: 'POST', body: '{}' })]);
    await Promise.all([overviewFetch(`${T}/roster?year=2025`), overviewFetch(`${T}/dues`)]);
    assert.deepEqual(asked, [`${T}/roster`, `${T}/milestones`, `${T}/roster`, `${T}/dues`, `${T}/roster?year=2025`, `${T}/dues`]);
  });

  it('nothing is kept between calls: the same parts asked again are asked again', async () => {
    const asked = stub(() => Response.json({ parts: { roster: { status: 200, data: 1 }, dues: { status: 200, data: 2 } } }));
    await Promise.all([overviewFetch(`${T}/roster`), overviewFetch(`${T}/dues`)]);
    await Promise.all([overviewFetch(`${T}/roster`), overviewFetch(`${T}/dues`)]);
    assert.equal(asked.length, 2);
  });
});

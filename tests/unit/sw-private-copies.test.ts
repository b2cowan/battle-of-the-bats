/**
 * THE INSTALLED APP KEEPS NO COPY OF A PRIVATE PAGE OR FILE
 * (plan docs/projects/archive/INSTALLED_APP_PRIVATE_COPIES_PLAN.md).
 *
 * Three private pages were found stored after the fact (a team's pay page, a sponsorship, a house league family's sign-up
 * on a club's own web address), and every /api/public/ answer — club photos among them — was stored whatever it said. So
 * this holds the two rules themselves, running the real public/sw.js: what its fetch handler WRITES, and that every
 * private page is out of the page cache on every address it is served at, including one added tomorrow.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { routeClubHostPath } from '../../lib/club-host';

const ROOT = path.join(import.meta.dirname, '..', '..');
const SW = readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
const ORIGIN = 'https://x.test';

type FetchEvent = { request: { method: string; url: string; mode: string }; respondWith: (r: Promise<unknown>) => void };

/** The real worker with a stand-in network and cache: `visit` returns the paths it wrote to a cache. */
function loadWorker() {
  const handlers: Record<string, (e: FetchEvent) => void> = {};
  const written: string[] = [];
  const cache = {
    match: async () => undefined,
    put: async (request: { url: string }) => { written.push(new URL(request.url).pathname); },
    keys: async () => [],
    delete: async () => true,
  };
  const answer = (type: string) => ({ ok: true, redirected: false, headers: { get: () => type }, clone() { return this; } });
  const sandbox: Record<string, unknown> = {
    URL,
    self: { location: { origin: ORIGIN }, addEventListener: (name: string, fn: (e: FetchEvent) => void) => { handlers[name] = fn; } },
    caches: { open: async () => cache, match: async () => undefined },
    fetch: async (request: { mode: string }) => answer(request.mode === 'navigate' ? 'text/html; charset=utf-8' : 'application/json'),
  };
  vm.createContext(sandbox);
  vm.runInContext(SW, sandbox);
  return {
    isNeverCache: sandbox.isNeverCache as (p: string) => boolean,
    async visit(pathAndQuery: string, mode: 'navigate' | 'cors' | 'no-cors'): Promise<string[]> {
      written.length = 0;
      let responded: Promise<unknown> | undefined;
      handlers.fetch({ request: { method: 'GET', url: ORIGIN + pathAndQuery, mode }, respondWith: r => { responded = r; } });
      await responded;
      await new Promise(done => setImmediate(done)); // the cache write is not awaited by the handler
      return [...written];
    },
  };
}

describe('what the installed app writes to the phone', () => {
  const sw = loadWorker();

  it('keeps nothing for a family’s sign-up page, on either address, Stripe’s returns included', async () => {
    for (const p of ['/riverdale/league/spring-2027/status/abc.def', '/league/spring-2027/status/abc.def',
      '/league/spring-2027/status/abc.def?paid=cs_1', '/league/spring-2027/status/abc.def?left=1', '/league/spring-2027/status']) {
      assert.deepEqual(await sw.visit(p, 'navigate'), [], p);
    }
  });

  it('keeps nothing for a house league coach’s signed-in team page, on either address', async () => {
    for (const p of ['/riverdale/league/spring-2027/team/t1', '/league/spring-2027/team/t1']) {
      assert.deepEqual(await sw.visit(p, 'navigate'), [], p);
    }
  });

  it('keeps nothing for the evaluator’s link or the email "stop" pages', async () => {
    for (const p of ['/tryout-score/abc.def', '/unsubscribe?token=a', '/unsubscribe/confirmed', '/second-parent-stop?token=a',
      '/invitation-stop?token=a']) {
      assert.deepEqual(await sw.visit(p, 'navigate'), [], p);
    }
  });

  it('keeps no club photo, sponsor file, payment check or other public answer, loaded or opened', async () => {
    for (const p of ['/api/public/club-photos/9f1', '/api/public/sponsorship/abc.def/invoice',
      '/api/public/sponsorship/abc.def/credit-note/1', '/api/public/sponsorship/abc.def/pay?session=cs_1',
      '/api/public/tournament-viewer?orgSlug=o', '/api/public/search?q=a', '/api/public/club-games/o', '/api/public/club-notices/o',
      '/api/public/tournament-data-export']) {
      for (const mode of ['cors', 'no-cors', 'navigate'] as const) {
        assert.deepEqual(await sw.visit(p, mode), [], `${mode} ${p}`);
      }
    }
  });

  it('still keeps tournament pages, the named public feeds and a club’s public pages for offline use', async () => {
    for (const p of ['/riverdale/spring-classic/schedule', '/riverdale/events/banquet-2027', '/league/spring-2027',
      '/league/spring-2027/register']) {
      assert.deepEqual(await sw.visit(p, 'navigate'), [p.split('?')[0]], p);
    }
    for (const p of ['/api/public/tournament-data?orgSlug=o', '/api/public/team-profile?orgSlug=o',
      '/api/public/stats?tournament_id=t', '/api/public/tournaments?offset=0', '/api/public/club-origin?orgSlug=o']) {
      assert.deepEqual(await sw.visit(p, 'cors'), [p.split('?')[0]], p);
    }
  });

  it('the cache version moved past v15, so copies stored before these rules are dropped', () => {
    const v = Number(/CACHE_VERSION = 'v(\d+)'/.exec(SW)?.[1]);
    assert.ok(v >= 16, 'bump CACHE_VERSION when something leaves the cache');
  });
});

/** Every page under app/, as its route folders (route groups dropped). */
function pages(dir: string, route: string[] = []): { file: string; route: string[] }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return pages(full, /^\(.*\)$/.test(e.name) ? route : [...route, e.name]);
    return e.name === 'page.tsx' ? [{ file: full, route }] : [];
  });
}

/**
 * A page is private when its address carries a `…token]` folder, its page file reads a `…token` from the query, or (under a
 * club) it sends a signed-out visitor to sign in. A page that reads its key or checks sign-in in another file, or names the
 * key something else, is not caught: add it to the rule by hand.
 */
function isPrivatePage(p: { file: string; route: string[] }): boolean {
  if (p.route.some(s => /token\]/i.test(s))) return true;
  const source = readFileSync(p.file, 'utf8');
  if (/\b(useSearchParams|searchParams)\b/.test(source) && /token\b/i.test(source)) return true;
  return p.route[0] === '[orgSlug]' && /redirect\([^;]*\/auth\/login/.test(source);
}

describe('every private page is out of the page cache', () => {
  const sw = loadWorker();
  const SLUG = 'riverdale';
  const sample = (s: string) => (s === '[orgSlug]' ? SLUG : /token\]/i.test(s) ? 'abc.def' : s.startsWith('[') ? 'sample' : s);
  const found = pages(path.join(ROOT, 'app')).filter(isPrivatePage);

  it('finds the private pages (the census is not empty or looking in the wrong place)', () => {
    const routes = found.map(p => p.route.join('/'));
    for (const known of ['[orgSlug]/league/[seasonSlug]/status/[token]', '[orgSlug]/sponsorship/[token]',
      '[orgSlug]/[tournamentSlug]/pay/[token]', '[orgSlug]/league/[seasonSlug]/team/[teamId]', 'tryout-score/[token]',
      'unsubscribe']) {
      assert.ok(routes.includes(known), `${known} was not found`);
    }
  });

  it('is never kept, on our address or on a club’s own', () => {
    const kept: string[] = [];
    for (const p of found) {
      const parts = p.route.map(sample);
      const main = `/${parts.join('/')}`;
      if (!sw.isNeverCache(main)) kept.push(main);
      // On a club's own address the browser's path has no club segment; ask the real router whether the page is served there.
      const own = p.route[0] === '[orgSlug]' ? `/${parts.slice(1).join('/')}` : main;
      if (routeClubHostPath(SLUG, own).kind === 'rewrite' && !sw.isNeverCache(own)) kept.push(`${own} (club's own address)`);
    }
    assert.deepEqual(kept, [], 'add these to the never-cache rule in public/sw.js and raise CACHE_VERSION');
  });
});

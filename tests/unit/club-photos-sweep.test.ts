import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB PHOTO CLEAR-OUT (Club Website Stage 3, Session 3F; build prompt item 4; the upcoming Privacy Policy §9).
 *   1. a photo past its clock is deleted unless a page shows it, whole shelves read past the 1,000-row cut-off;
 *   2. a "shelf was full" refusal is deleted at 90 days, not before;
 *   3. the file queue empties, and a failed removal leaves every line queued;
 *   4. a bucket file with no row goes only after a day, and never one that has a row or a queue line;
 *   5. the route: a scheduled call or `run_jobs`, parts independent, counts only in the result and the audit entry.
 * The real lib and route run here over an in-memory database and bucket.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

const ORG = '11111111-1111-4111-8111-111111111111';
const ORG2 = '22222222-2222-4222-8222-222222222222';
const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOW = new Date(); // the route reads the real clock, so every date here is worked out from it
const daysAgo = (d: number): string => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const hoursAgo = (h: number): string => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const PAST = daysAgo(1);
const FUTURE = new Date(NOW.getTime() + 30 * 86_400_000).toISOString();

/** The smallest PostgREST there is: the filters the sweep uses, a 1,000-row cut-off, and the delete that returns what it removed. */
function fakeDb(tables: Tables, bucket: { files: Map<string, string>; removeFails: boolean; removed: string[][]; rpcs?: unknown[][] }) {
  const query = (table: string) => {
    const filters: Array<(r: Row) => boolean> = [];
    let op: 'select' | 'delete' = 'select';
    let wantsCount = false;
    let order: string | null = null;
    let cap = 1000;
    const api: Record<string, unknown> = {};
    const run = () => {
      const rows = tables[table] ?? (tables[table] = []);
      let hit = rows.filter(r => filters.every(f => f(r)));
      if (op === 'delete') {
        tables[table] = rows.filter(r => !hit.includes(r));
        return { data: hit, error: null, count: wantsCount ? hit.length : null };
      }
      if (order) hit = [...hit].sort((a, b) => String(a[order!]).localeCompare(String(b[order!])));
      return { data: hit.slice(0, cap), error: null, count: null };
    };
    Object.assign(api, {
      select: () => api,
      delete: (o?: { count?: string }) => { op = 'delete'; wantsCount = o?.count === 'exact'; return api; },
      lt: (c: string, v: string) => { filters.push(r => String(r[c]) < v); return api; },
      gt: (c: string, v: string) => { filters.push(r => String(r[c]) > v); return api; },
      in: (c: string, v: string[]) => { filters.push(r => v.includes(r[c] as string)); return api; },
      is: (c: string, v: null) => { filters.push(r => (r[c] ?? null) === v); return api; },
      order: (c: string) => { order = c; return api; },
      limit: (n: number) => { cap = Math.min(n, 1000); return api; },
      then: (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
    });
    return api;
  };
  const storage = {
    from: () => ({
      list: async (folder: string, o: { limit: number; offset: number }) => {
        const entries = [...bucket.files.entries()];
        if (folder === '') {
          const names = [...new Set(entries.map(([p]) => p.split('/')[0]))].sort();
          return { data: names.slice(o.offset, o.offset + o.limit).map(name => ({ id: null, name })), error: null };
        }
        const files = entries.filter(([p]) => p.startsWith(folder + '/'))
          .map(([p, created_at]) => ({ id: 'obj-' + p, name: p.slice(folder.length + 1), created_at }))
          .sort((a, b) => a.created_at.localeCompare(b.created_at));
        return { data: files.slice(o.offset, o.offset + o.limit), error: null };
      },
      remove: async (paths: string[]) => {
        if (bucket.removeFails) return { data: null, error: { message: 'storage down' } };
        bucket.removed.push(paths);
        for (const p of paths) bucket.files.delete(p);
        return { data: [], error: null };
      },
    }),
  };
  // Part 5 (4h, N4) is one database function: the fake records the call and answers how many went.
  const rpc = async (name: string, args: unknown) => { (bucket.rpcs ??= []).push([name, args]); return { data: 2, error: null }; };
  return { from: (t: string) => query(t), storage, rpc };
}

function world(tables: Tables = {}, files: Record<string, string> = {}) {
  const bucket = { files: new Map(Object.entries(files)), removeFails: false, removed: [] as string[][], rpcs: [] as unknown[][] };
  const db = fakeDb(tables, bucket);
  const load = billingTestLoader({
    './supabase-admin': { supabaseAdmin: db },
    './club-photos': { CLUB_PHOTO_BUCKET: 'club-photos' },
  });
  type Sweep = typeof import('../../lib/club-photos-sweep.ts');
  return { tables, bucket, sweep: load('lib/club-photos-sweep.ts') as Sweep, load };
}

const photo = (n: number, clearAfter: string, extra: Row = {}): Row => ({ id: uid(n), clear_after: clearAfter, state: 'kept', storage_path: `${ORG}/${uid(n)}.jpg`, ...extra });
const live = (n: number): Row => ({ photo_id: uid(n), taken_down_at: null, taken_off_at: null });
const ids = (rows: Row[] | undefined): string[] => (rows ?? []).map(r => r.id as string).sort();

describe('1. a photo past its clock', () => {
  it('is deleted, unless a page shows it: a photo on a page never clears', async () => {
    const { tables, sweep } = world({
      photos: [
        photo(1, PAST),                                  // past, on no page: goes
        photo(2, PAST),                                  // past, but a team page shows it: stays, however old
        photo(3, PAST),                                  // past, its placement was taken down: goes
        photo(4, FUTURE),                                // not yet: stays
        photo(5, PAST, { state: 'removed' }),            // removed by the club (file already queued), past: the row goes
        photo(6, PAST),                                  // past, its placement was taken off by a coach: goes
      ],
      photo_placements: [
        live(2),
        { photo_id: uid(3), taken_down_at: PAST, taken_off_at: null },
        { photo_id: uid(6), taken_down_at: null, taken_off_at: PAST },
      ],
    });
    const r = await sweep.clearPhotosPastTheirClock(NOW);
    assert.deepEqual(r, { cleared: 4, onAPage: 1 });
    assert.deepEqual(ids(tables.photos), [uid(2), uid(4)]);
  });
  it('a News post keeps its photo only while the post is on the site: a draft is not a page (owner 2026-12-01)', async () => {
    const { tables, sweep } = world({
      photos: [photo(1, PAST), photo(2, PAST)],
      photo_placements: [
        { ...live(1), place: 'news', news_posts: { state: 'on_site' } },   // in a post that is up: stays
        { ...live(2), place: 'news', news_posts: { state: 'draft' } },     // only in a draft: goes on its clock
      ],
    });
    const r = await sweep.clearPhotosPastTheirClock(NOW);
    assert.deepEqual(r, { cleared: 1, onAPage: 1 });
    assert.deepEqual(ids(tables.photos), [uid(1)]);
  });
  it('a photo whose clock moved after it was read is not deleted (the delete asks the clock again)', async () => {
    const w = world({ photos: [photo(1, PAST)] });
    const real = w.tables.photos;
    // The clock moves between the read and the delete: simulate by moving it as the placements read happens.
    w.tables.photo_placements = [];
    Object.defineProperty(w.tables, 'photo_placements', { get: () => { real[0].clear_after = FUTURE; return []; }, configurable: true });
    const r = await w.sweep.clearPhotosPastTheirClock(NOW);
    assert.equal(r.cleared, 0);
    assert.equal(w.tables.photos.length, 1);
  });
  it('reads a whole backlog past the 1,000-row cut-off, in pages', async () => {
    const many = Array.from({ length: 1300 }, (_, i) => photo(100 + i, PAST));
    const { tables, sweep } = world({ photos: [...many, photo(1, FUTURE), photo(2, PAST)], photo_placements: [live(2)] });
    const r = await sweep.clearPhotosPastTheirClock(NOW);
    assert.equal(r.cleared, 1300);
    assert.equal(r.onAPage, 1);
    assert.deepEqual(ids(tables.photos), [uid(1), uid(2)]);
  });
});

describe('2. a "shelf was full" refusal', () => {
  it('is deleted 90 days after it was made, never before', async () => {
    const { tables, sweep } = world({
      photo_send_refusals: [
        { id: 'old', created_at: daysAgo(91) }, { id: 'edge', created_at: daysAgo(89) }, { id: 'new', created_at: daysAgo(1) },
        { id: 'seen-old', created_at: daysAgo(200), seen_at: daysAgo(150) },
      ],
    });
    assert.equal(await sweep.pruneSendRefusals(NOW), 2);
    assert.deepEqual(ids(tables.photo_send_refusals), ['edge', 'new']);
  });
});

describe('3. the file queue', () => {
  const queue = [1, 2, 3].map(n => ({ path: `${ORG}/${uid(n)}.jpg`, org_id: ORG, created_at: hoursAgo(n) }));
  const files = Object.fromEntries(queue.map(q => [q.path, daysAgo(40)]));
  it('removes each queued file from the bucket, then its line', async () => {
    const w = world({ photo_storage_removals: [...queue] }, files);
    assert.equal(await w.sweep.drainPhotoRemovals(), 3);
    assert.equal(w.bucket.files.size, 0);
    assert.equal(w.tables.photo_storage_removals.length, 0);
  });
  it('a failed removal leaves every line queued for the next run', async () => {
    const w = world({ photo_storage_removals: [...queue] }, files);
    w.bucket.removeFails = true;
    await assert.rejects(() => w.sweep.drainPhotoRemovals());
    assert.equal(w.tables.photo_storage_removals.length, 3);
    assert.equal(w.bucket.files.size, 3);
  });
});

describe('4. a bucket file with no photo', () => {
  const at = (org: string, n: number) => `${org}/${uid(n)}.jpg`;
  it('is removed after a day, never sooner, and never one with a row or a queue line', async () => {
    const w = world({
      photos: [photo(1, FUTURE), photo(5, PAST, { state: 'removed' })],
      photo_storage_removals: [{ path: at(ORG, 4), org_id: ORG, created_at: hoursAgo(2) }],
    }, {
      [at(ORG, 1)]: daysAgo(30),   // has a row
      [at(ORG, 2)]: daysAgo(3),    // no row, no line, old: the stray
      [at(ORG, 3)]: hoursAgo(2),   // no row, but written two hours ago: its row may still be coming
      [at(ORG, 4)]: daysAgo(30),   // queued already
      [at(ORG, 5)]: daysAgo(30),   // its row is removed (its file is queued by the database)
      [at(ORG2, 6)]: daysAgo(10),  // another club's stray
    });
    const r = await w.sweep.removeStrayPhotoFiles(NOW);
    assert.deepEqual(r, { scanned: 6, removed: 2, failed: 0 });
    assert.deepEqual([...w.bucket.files.keys()].sort(), [at(ORG, 1), at(ORG, 3), at(ORG, 4), at(ORG, 5)].sort());
  });
  it('treats a file with no readable date as new', async () => {
    const w = world({}, { [at(ORG, 2)]: 'not a date' });
    assert.equal((await w.sweep.removeStrayPhotoFiles(NOW)).removed, 0);
  });
  it('a removal that fails is counted, and the next club still runs', async () => {
    const w = world({}, { [at(ORG, 2)]: daysAgo(3), [at(ORG2, 6)]: daysAgo(3) });
    w.bucket.removeFails = true;
    const r = await w.sweep.removeStrayPhotoFiles(NOW);
    assert.deepEqual([r.removed, r.failed], [0, 2]);
  });
});

describe('5. the route', () => {
  type Scenario = { machine?: boolean; refused?: Response | null; powerDenied?: Response | null };
  function route(s: Scenario, tables: Tables, files: Record<string, string> = {}, mutate?: (w: ReturnType<typeof world>) => void) {
    const w = world(tables, files);
    mutate?.(w);
    const calls = { power: [] as string[], audit: [] as unknown[][] };
    const load = billingTestLoader({
      './supabase-admin': { supabaseAdmin: fakeDb(w.tables, w.bucket) },
      './club-photos': { CLUB_PHOTO_BUCKET: 'club-photos' },
      'next/server': { NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) } },
      '@/lib/observability': { withObservability: <T>(fn: T) => fn },
      '@/lib/cron-auth': { scheduledCall: async () => ({ machine: !!s.machine, refused: s.refused ?? null }) },
      '@/lib/platform-auth': {
        requirePlatformPower: async (power: string) => {
          calls.power.push(power);
          return s.powerDenied ? { response: s.powerDenied } : { response: null, user: { email: 'owner@example.test' } };
        },
      },
      '@/lib/platform-audit': { writePlatformAuditLog: async (...args: unknown[]) => { calls.audit.push(args); } },
    });
    const { POST } = load('app/api/platform-admin/club-photos-sweep/route.ts') as { POST: (req: Request) => Promise<Response> };
    return { w, calls, run: () => POST(new Request('http://localhost/api/platform-admin/club-photos-sweep', { method: 'POST' })) };
  }
  const shelf = (): Tables => ({
    photos: [photo(1, PAST), photo(2, PAST)],
    photo_placements: [live(2)],
    photo_send_refusals: [{ id: 'r1', created_at: daysAgo(120) }],
    photo_storage_removals: [{ path: `${ORG}/${uid(9)}.jpg`, org_id: ORG, created_at: hoursAgo(1) }],
  });

  it('refuses a call that is neither scheduled nor run_jobs, and clears nothing', async () => {
    const denied = Response.json({ error: 'forbidden' }, { status: 403 });
    const { w, run, calls } = route({ powerDenied: denied }, shelf());
    const res = await run();
    assert.equal(res.status, 403);
    assert.deepEqual(calls.power, ['run_jobs']);
    assert.equal(w.tables.photos.length, 2);
    assert.equal(calls.audit.length, 0);
  });
  it('a scheduled call the receipt check refused answers as it said and clears nothing', async () => {
    const refused = Response.json({ ok: true, ran: false });
    const { w, run, calls } = route({ refused }, shelf());
    assert.equal(await run(), refused);
    assert.equal(w.tables.photos.length, 2);
    assert.equal(calls.audit.length, 0);
  });
  it('a scheduled call runs without asking for a person', async () => {
    const { calls, run } = route({ machine: true }, shelf());
    assert.equal((await run()).status, 200);
    assert.deepEqual(calls.power, []);
    assert.equal(calls.audit[0][0], 'cron-scheduler');
  });
  it('a run_jobs person runs it, and the result and the audit entry carry counts only', async () => {
    const { w, run, calls } = route({}, shelf(), { [`${ORG}/${uid(9)}.jpg`]: daysAgo(30), [`${ORG}/${uid(8)}.jpg`]: daysAgo(30) });
    const res = await run();
    assert.equal(res.status, 200);
    const body = await res.json() as Record<string, unknown>;
    assert.deepEqual(body, { ok: true, cleared: 1, onAPage: 1, refusals: 1, drained: 1, scanned: 1, strays: 1, failed: 0, childNos: 2, error: null });
    // Part 5 runs for every club, once.
    assert.deepEqual(w.bucket.rpcs, [['photo_child_nos_tidy', { p_org_id: null }]]);
    assert.deepEqual(calls.power, ['run_jobs']);
    assert.equal(calls.audit.length, 1);
    assert.deepEqual([calls.audit[0][0], calls.audit[0][2]], ['owner@example.test', 'club_photos_sweep']);
    // Counts only: no id, path, name or club anywhere in what is returned or logged.
    for (const v of Object.values(body)) assert.ok(v === null || typeof v === 'number' || typeof v === 'boolean', `a non-count value: ${String(v)}`);
    const everything = JSON.stringify([body, calls.audit]);
    assert.doesNotMatch(everything, /[0-9a-f]{8}-[0-9a-f]{4}-|\.jpg/);
    assert.equal(w.tables.photos.length, 1);
  });
  it('each part runs on its own: a failing part is told, and the others still run', async () => {
    const { w, run, calls } = route({}, shelf(), {}, ww => {
      // The file queue fails to read; the photo clock, the refusals and the stray scan still run.
      Object.defineProperty(ww.tables, 'photo_storage_removals', { get: () => { throw Object.assign(new Error('x'), { code: 'XX000' }); }, configurable: true });
    });
    const res = await run();
    assert.equal(res.status, 207);
    const body = await res.json() as Record<string, unknown>;
    assert.equal(body.cleared, 1);
    assert.equal(body.refusals, 1);
    assert.equal(body.ok, false);
    assert.equal(body.error, 'stored files were not removed');
    assert.equal(w.tables.photo_send_refusals.length, 0);
    assert.equal(calls.audit.length, 1);
  });
});

describe('6. what the module may do', () => {
  const lib = readCode('lib/club-photos-sweep.ts');
  const route = readCode('app/api/platform-admin/club-photos-sweep/route.ts');
  it('only lists and removes bucket files: never reads one, uploads one or signs a link to one', () => {
    assert.doesNotMatch(lib, /\.download\(|\.upload\(|createSignedUrl|getPublicUrl|\.copy\(|\.move\(/);
    assert.match(lib, /\.remove\(/);
  });
  it('runs whether or not the photo switch is on: retention is about what is stored', () => {
    assert.doesNotMatch(lib + route, /clubPhotosOn|club-photos-switch/);
  });
  it('opens with a scheduled call or run_jobs, and logs through the audit writer', () => {
    assert.match(route, /scheduledCall\(req\)/);
    assert.match(route, /requirePlatformPower\('run_jobs'\)/);
    assert.match(route, /writePlatformAuditLog\(actor, null, 'club_photos_sweep'/);
  });
  it('the clock deletes; it never marks a photo removed (a removed row would read "Removed by the club")', () => {
    assert.match(lib, /from\('photos'\)\.delete\(\)/);
    assert.doesNotMatch(lib, /state: 'removed'/);
  });
});

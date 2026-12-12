import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { isOnClubSite, onClubSiteOnly } from '../../lib/sealed-record-public.ts';
import { clubTournamentParts } from '../../lib/club-site-home.ts';
import { SEALED_SITE_WORDS, statusConfirm } from '../../lib/tournament-status-words.ts';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';

/**
 * Club Website Stage 8 follow-ups, Phase E (owner rulings E1-E4, 2026-12-09): a club takes a sealed record off its public
 * site and puts it back. Off = the record's page is "not found", it leaves Past tournaments (its finished tournament comes
 * back there as an ordinary row, E1), and it no longer counts toward the Tournaments tab. One rule, three public gates;
 * org-scoped; idempotent; sends nothing; a hide, never an erase.
 */

type Row = Record<string, unknown>;

/** An in-memory stand-in for the Supabase client: filters, counts and updates apply to the rows given. */
function memorySupabase(db: Record<string, Row[]>) {
  return {
    from(table: string) {
      const filters: Array<(r: Row) => boolean> = [];
      let set: Row | null = null;
      let head = false;
      let one: 'single' | 'maybe' | null = null;
      const q: Record<string, unknown> = {
        select: (_c?: string, opts?: { head?: boolean }) => { head = Boolean(opts?.head); return q; },
        eq: (c: string, v: unknown) => { filters.push(r => r[c] === v); return q; },
        is: (c: string, v: null) => { filters.push(r => (r[c] ?? null) === v); return q; },
        not: (c: string, _op: 'is', v: null) => { filters.push(r => (r[c] ?? null) !== v); return q; },
        in: (c: string, vs: unknown[]) => { filters.push(r => vs.includes(r[c])); return q; },
        order: () => q,
        range: () => q,
        update: (s: Row) => { set = s; return q; },
        single: () => { one = 'single'; return q; },
        maybeSingle: () => { one = 'maybe'; return q; },
        then: (ok: (v: unknown) => void) => {
          const hit = (db[table] ?? []).filter(r => filters.every(f => f(r)));
          if (set) hit.forEach(r => Object.assign(r, set));
          if (head) return ok({ count: hit.length, error: null });
          if (one) return ok({ data: hit[0] ?? null, error: one === 'single' && !hit[0] ? new Error('none') : null });
          return ok({ data: hit.map(r => ({ ...r })), error: null });
        },
      };
      return q;
    },
  };
}

const record = (over: Row): Row => ({
  org_id: 'o', tournament_name: 'Cup', season: '2026', division: 'U13', winner_team_name: null, champions: [],
  total_teams: 4, total_games: 6, public_division_ids_at_delete: null, sealed_divisions: [{ id: 'd', name: 'U13' }],
  sealed_at: '2026-12-01T12:00:00Z', taken_off_site_at: null, taken_off_by: null, ...over,
});

function world() {
  const db: Record<string, Row[]> = {
    tournament_archives: [
      record({ id: 'a1', tournament_id: 't1', tournament_name: 'Cup' }),
      record({ id: 'a2', tournament_id: null, tournament_name: 'Old Classic' }), // its tournament was deleted
      record({ id: 'x1', org_id: 'other', tournament_id: 'tx', tournament_name: 'Not ours' }),
    ],
    tournaments: [{ id: 't1', public_hidden_pages: [] }, { id: 'tx', public_hidden_pages: [] }],
    divisions: [{ id: 'd', tournament_id: 't1', schedule_visibility: 'published' }],
  };
  const load = billingTestLoader({ '@/lib/supabase-admin': { supabaseAdmin: memorySupabase(db) } });
  return {
    db,
    archives: load('lib/club-archives.ts') as typeof import('../../lib/club-archives.ts'),
    sections: load('lib/org-section-availability.ts') as typeof import('../../lib/org-section-availability.ts'),
    site: load('lib/sealed-record-site.ts') as typeof import('../../lib/sealed-record-site.ts'),
  };
}

describe('the one rule (lib/sealed-record-public.ts)', () => {
  it('a record is on the site until it is taken off', () => {
    assert.equal(isOnClubSite({ takenOffSiteAt: null }), true);
    assert.equal(isOnClubSite({ takenOffSiteAt: '2026-12-12T12:00:00Z' }), false);
  });
  it('as a filter, it asks the database for the records still on the site', () => {
    const calls: unknown[][] = [];
    const q = { is(c: string, v: null) { calls.push([c, v]); return q; } };
    onClubSiteOnly(q);
    assert.deepEqual(calls, [['taken_off_site_at', null]]);
  });
});

describe('the Past list and the Tournaments tab count hide a taken-off record and show it again', () => {
  it('off: absent from the list and the count; back: in both again; the two always agree', async () => {
    const { archives, sections, site } = world();
    const listed = async () => (await archives.listClubArchives('o', { strict: true })).map(r => r.id).sort();
    assert.deepEqual(await listed(), ['a1', 'a2']);
    assert.equal(await sections.countArchives('o'), 2);

    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'a1' }, false, 'u1'), ['a1']);
    assert.deepEqual(await listed(), ['a2']);
    assert.equal(await sections.countArchives('o'), 1);

    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'a1' }, true, 'u1'), ['a1']);
    assert.deepEqual(await listed(), ['a1', 'a2']);
    assert.equal(await sections.countArchives('o'), 2);
  });

  it('a deleted tournament\'s taken-off record stays off (the band is its only door)', async () => {
    const { archives, sections, site } = world();
    await site.switchSealedRecord('o', { archiveId: 'a2' }, false, 'u1');
    assert.deepEqual((await archives.listClubArchives('o')).map(r => r.id), ['a1']);
    assert.equal(await sections.countArchives('o'), 1);
  });

  it('E1: a Completed tournament whose record is off comes back as an ordinary past row, opening its own site', async () => {
    const { archives, site } = world();
    const cup = { id: 't1', name: 'Cup', slug: 'cup', status: 'completed', startDate: '2026-06-01', endDate: '2026-06-03', year: 2026 };
    const parts = () => archives.listClubArchives('o').then(rows => clubTournamentParts([cup] as never, rows, '2026-12-12'));
    assert.deepEqual((await parts()).finished.map(t => t.id), [], 'sealed: its record row stands for it');
    await site.switchSealedRecord('o', { archiveId: 'a1' }, false, 'u1');
    const off = await parts();
    assert.deepEqual(off.finished.map(t => t.id), ['t1']);
    assert.deepEqual(off.archives.map(a => a.id), ['a2']);
  });
});

describe('the switch (lib/sealed-record-site.ts)', () => {
  it('is idempotent: a repeat changes nothing, and the first "when" and "who" stand', async () => {
    const { db, site } = world();
    await site.switchSealedRecord('o', { archiveId: 'a1' }, false, 'u1');
    const first = { ...db.tournament_archives[0] };
    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'a1' }, false, 'u2'), []);
    assert.equal(db.tournament_archives[0].taken_off_site_at, first.taken_off_site_at);
    assert.equal(db.tournament_archives[0].taken_off_by, 'u1');
    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'a1' }, true, 'u1'), ['a1']);
    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'a1' }, true, 'u1'), []);
    assert.equal(db.tournament_archives[0].taken_off_by, null, 'put back clears who and when');
  });

  it('touches this club\'s records only, by id or by tournament', async () => {
    const { db, site } = world();
    assert.deepEqual(await site.switchSealedRecord('o', { archiveId: 'x1' }, false, 'u1'), []);
    assert.deepEqual(await site.switchSealedRecord('o', { tournamentId: 'tx' }, false, 'u1'), []);
    assert.equal(db.tournament_archives[2].taken_off_site_at, null);
    assert.deepEqual(await site.switchSealedRecord('o', { tournamentId: 't1' }, false, 'u1'), ['a1']);
  });

  it('moves only the two site columns: never the sealed content (a hide, not an erase)', () => {
    const code = readCode('lib/sealed-record-site.ts');
    assert.match(code, /taken_off_site_at: null, taken_off_by: null/);
    assert.doesNotMatch(code, /champions|final_snapshot|integrity_hash|\.delete\(/);
  });
});

describe('the gates and the route', () => {
  it('the archive page answers "not found" for a taken-off record, after its org check, and its title says nothing', () => {
    const page = readCode('app/[orgSlug]/archives/[archiveId]/page.tsx');
    const org = page.indexOf('if (archive.orgId !== org.id) notFound();');
    const off = page.indexOf('if (!isOnClubSite(archive)) notFound();');
    assert.ok(org > 0 && off > org, 'the site check sits beside the org check');
    assert.ok(off < page.indexOf('archivePublicDivisionIds(archive.id)'), 'before anything of the record is read');
    assert.match(page, /archive\.orgId === club\.id && isOnClubSite\(archive\) \? archive\.tournamentName : null/);
    assert.match(readCode('lib/db.ts'), /takenOffSiteAt:\s+r\.taken_off_site_at \?\? null/);
  });

  it('the list and the count read through the one filter', () => {
    assert.match(readCode('lib/club-archives.ts'), /onClubSiteOnly\(supabaseAdmin\s*\.from\('tournament_archives'\)/);
    assert.match(readCode('lib/org-section-availability.ts'), /onClubSiteOnly\(supabaseAdmin\s*\.from\('tournament_archives'\)/);
  });

  it('nothing else decides it: the column is named only by the rule, the writer, the admin list and the mapper', () => {
    const root = resolve(import.meta.dirname, '../..');
    const allowed = new Set(['lib/sealed-record-public.ts', 'lib/sealed-record-site.ts', 'app/api/admin/tournament-archives/route.ts', 'lib/db.ts']);
    const named: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) { if (name !== 'node_modules') walk(path); continue; }
        if (!/\.tsx?$/.test(name)) continue;
        const rel = relative(root, path).split('\\').join('/');
        if (readCode(rel).includes('taken_off_site_at') && !allowed.has(rel)) named.push(rel);
      }
    };
    for (const top of ['app', 'lib', 'components']) walk(join(root, top));
    assert.deepEqual(named, []);
  });

  it('the switch route: the seal capability, no plan gate, org-scoped, the scope guard, no 409, sends nothing', () => {
    const route = readCode('app/api/admin/sealed-record-site/route.ts');
    assert.match(route, /hasCapability\(ctx\.role, ctx\.capabilities, 'seal_tournaments'\)/);
    assert.doesNotMatch(route, /hasPlanFeature|sealed_archives/);
    assert.match(route, /\.eq\('id', archiveId\)\s*\.eq\('org_id', ctx\.org\.id\)/);
    assert.match(route, /scopeGuard\(ctx, record\.tournament_id\)/);
    assert.match(route, /if \(!record\.tournament_id\) return forbidden\(\);/);
    assert.doesNotMatch(route, /status: 409/);
    for (const code of [route, readCode('lib/sealed-record-site.ts')]) {
      assert.doesNotMatch(code, /email|notif|bell|sendTransactional|writePlatformEvent/i);
    }
  });

  it('the delete takes the record off first, by the seal capability, and puts back what it took when refused', () => {
    const route = readCode('app/api/admin/tournaments/route.ts');
    const del = route.slice(route.indexOf("action === 'delete' && id"));
    assert.match(del, /takeOffSite === true && !hasCapability\(ctx\.role, ctx\.capabilities, 'seal_tournaments'\)\) return forbidden\(\);/);
    const off = del.indexOf('switchSealedRecord(ctx.org.id, { tournamentId: id }, false, ctx.user.id)');
    assert.ok(off > del.indexOf('teamsWithMoney'), 'after the money refusal, so a refused delete took nothing off');
    assert.ok(off < del.indexOf(".from('tournaments')\n        .delete()"), 'before the delete, while the record names the tournament');
    assert.match(del, /takenOff\.map\(archiveId => switchSealedRecord\(ctx\.org\.id, \{ archiveId \}, true, null\)\)/);
  });

  it('the admin list keeps every record, the taken-off ones included, and says which', () => {
    const route = readCode('app/api/admin/tournament-archives/route.ts');
    assert.doesNotMatch(route, /onClubSiteOnly|\.is\('taken_off_site_at'/);
    assert.match(route, /takenOffSiteAt: r\.taken_off_site_at \?\? null/);
  });
});

describe('the words (/legal 2026-12-09)', () => {
  const every = [
    SEALED_SITE_WORDS.takeOff, SEALED_SITE_WORDS.putBack, SEALED_SITE_WORDS.offSite, SEALED_SITE_WORDS.alsoTakeOff,
    SEALED_SITE_WORDS.takeOffQuestion('Cup'), SEALED_SITE_WORDS.putBackQuestion('Cup'), SEALED_SITE_WORDS.putBackBody,
    SEALED_SITE_WORDS.takeOffBody(true), SEALED_SITE_WORDS.takeOffBody(false),
  ].join(' ');
  it('never say removed, deleted or erased, and never promise a search engine or a shared link stops showing it', () => {
    // The record is never said to be removed, deleted or erased (E1's sentence may name deleting the TOURNAMENT).
    assert.doesNotMatch(every, /\b(removed?|removal|deleted|erased?|erasure)\b/i);
    assert.doesNotMatch(every.replace('until you archive or delete it', ''), /\bdelet/i);
    assert.doesNotMatch(every, /search engines? (won’t|will not|can’t|stops?)|no longer (shows?|appears?) (anywhere|online)/i);
  });
  it('the take-off question says the copy stays with us and can be put back, and names what E1 leaves listed', () => {
    assert.match(SEALED_SITE_WORDS.takeOffBody(false), /We keep the sealed copy/);
    assert.match(SEALED_SITE_WORDS.takeOffBody(false), /put it back/);
    assert.match(SEALED_SITE_WORDS.takeOffBody(true), /stays in Past tournaments/);
    assert.doesNotMatch(SEALED_SITE_WORDS.takeOffBody(false), /stays in Past tournaments/);
    assert.doesNotMatch(SEALED_SITE_WORDS.takeOffBody(false), /for a while|eventually|stops? showing/, 'no hint that a shared link stops');
  });
  it('the delete question says which way the record goes (E2: on the site unless ticked)', () => {
    const base = { name: 'Cup', startDate: null, today: '2026-12-12', finiteSlots: false, sealed: true };
    assert.match(statusConfirm('delete', base).body, /Its sealed public record stays on your site\./);
    assert.match(statusConfirm('delete', { ...base, recordOffSite: true }).body, /Its sealed record stays with us, off your site\./);
    assert.doesNotMatch(statusConfirm('delete', { ...base, sealed: false, recordOffSite: true }).body, /off your site/);
  });
});

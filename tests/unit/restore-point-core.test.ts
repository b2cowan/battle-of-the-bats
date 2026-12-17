import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { classifyMigration, evaluateRestorePoint, pickRestorePoint } from '../../scripts/lib/restore-point-core.mjs';

/**
 * A WAY BACK BEFORE ANY PRODUCTION DATABASE CHANGE (Release process hardening, Stage 3, owner yes 2026-12-16). The net
 * leans on the host's daily backups (ruled A4); the record names the newest finished one and what each change in the
 * release means for putting the old code back.
 */
const NOW = Date.parse('2026-12-16T23:00:00Z');

describe('the restore point: the newest FINISHED backup, recent enough', () => {
  it('picks the newest completed backup in any order', () => {
    const r = pickRestorePoint([
      { status: 'COMPLETED', inserted_at: '2026-12-15T10:11:55Z' },
      { status: 'COMPLETED', inserted_at: '2026-12-16T10:11:54Z' },
      { status: 'FAILED', inserted_at: '2026-12-16T20:00:00Z' },
    ], NOW);
    assert.equal(r.ok, true);
    assert.equal(r.backup?.inserted_at, '2026-12-16T10:11:54Z');
    assert.equal(r.kept, 2);
  });
  it('a late nightly backup is not a restore point', () => {
    const r = pickRestorePoint([{ status: 'COMPLETED', inserted_at: '2026-12-14T10:00:00Z' }], NOW);
    assert.equal(r.ok, false);
    assert.match(r.detail, /late/);
  });
  it('no finished backup at all fails', () => {
    assert.equal(pickRestorePoint([], NOW).ok, false);
  });
});

describe('what a change means for the way back', () => {
  it('a change that only adds: the old code keeps running', () => {
    const c = classifyMigration('create table public.x (id uuid primary key); alter table public.y add column z text;');
    assert.equal(c.codeUndoSafe, true);
    assert.deepEqual(c.kinds, ['adds']);
  });
  it('a dropped column cannot be undone by old code', () => {
    assert.equal(classifyMigration('alter table public.y drop column z;').codeUndoSafe, false);
  });
  it('a column made required cannot either (migration 599, release 2026-12-10)', () => {
    assert.equal(classifyMigration('ALTER TABLE public.club_sponsorship_packages ALTER COLUMN places SET NOT NULL;').codeUndoSafe, false);
  });
  it('a write INSIDE a function body is what the function does later, not what the migration does now', () => {
    const c = classifyMigration(`create or replace function f() returns void language plpgsql as $$
      begin delete from public.t where true; insert into public.u values (1); end $$;`);
    assert.deepEqual(c.kinds, ['changes a function']);
  });
  it('a top-level data write is a data change', () => {
    assert.ok(classifyMigration("update public.t set a = 1 where b = 2;").kinds.includes('changes data'));
  });
  it('comments never count', () => {
    assert.deepEqual(classifyMigration('-- drop column z\n/* delete from t */ select 1;').kinds, ['other']);
  });

  // Review 2026-12-17: each of these read "Adds only" or "other", the opposite of what the note is for.
  it('a DO block RUNS in the migration: a drop inside it is a drop', () => {
    const c = classifyMigration(`do $$ begin
      if exists (select 1 from information_schema.columns where column_name = 'z') then
        alter table public.y drop column z;
      end if; end $$;`);
    assert.equal(c.codeUndoSafe, false);
    assert.ok(c.kinds.includes('drops a column or table'));
  });
  it('a data write inside a DO block is a data change, and a function inside one is still only a function', () => {
    assert.ok(classifyMigration('DO LANGUAGE plpgsql $do$ BEGIN UPDATE public.t SET a = 1; END $do$;').kinds.includes('changes data'));
    assert.deepEqual(classifyMigration('create function f() returns int language sql as $f$ delete from t; select 1 $f$;').kinds, ['changes a function']);
  });
  it('every form of a data write counts', () => {
    for (const sql of ['update only public.t set a = 1;', 'update public.t as x set a = 1;', 'update public.t x set a = 1;',
      'truncate public.t;', 'truncate table only public.t;', 'merge into public.t using s on true when matched then delete;']) {
      assert.ok(classifyMigration(sql).kinds.includes('changes data'), sql);
    }
  });
  it('a foreign key or a trigger on update is not a data write', () => {
    assert.ok(!classifyMigration('alter table t add constraint f foreign key (a) references u (id) on update set null on delete set null;').kinds.includes('changes data'));
    assert.ok(!classifyMigration('create trigger g before update on t for each row execute function h();').kinds.includes('changes data'));
  });
  it('a new rule on what a column may hold, or a new required column with no default, tightens', () => {
    for (const sql of ['alter table t add constraint c check (a > 0);', 'alter table t add constraint u unique (a);',
      'alter table t add column b text not null;', 'alter table t add column a int, add column b text not null;']) {
      assert.equal(classifyMigration(sql).codeUndoSafe, false, sql);
    }
  });
  it('a required column WITH a default, or a check on a new nullable column, still only adds', () => {
    assert.equal(classifyMigration("alter table t add column b text not null default 'x';").codeUndoSafe, true);
    assert.equal(classifyMigration('alter table t add column b int generated always as identity not null;').codeUndoSafe, true);
    assert.equal(classifyMigration('alter table t add column b text, add constraint f foreign key (b) references u (id);').codeUndoSafe, true);
    assert.equal(classifyMigration('alter table t add column b text; alter table t add constraint c check (b is null or b <> \'\');').codeUndoSafe, true);
  });
  it('a rule put back under the name it was dropped by, or on a table this change makes, does not tighten', () => {
    assert.equal(classifyMigration("alter table public.t drop constraint t_kind_check, add constraint t_kind_check check (kind in ('a','b','c'));").codeUndoSafe, true);
    assert.equal(classifyMigration('create table public.n (a int); alter table public.n add constraint c check (a > 0), alter column a set not null;').codeUndoSafe, true);
  });
  it('a dropped view or type cannot be undone by old code either', () => {
    assert.equal(classifyMigration('drop view public.v;').codeUndoSafe, false);
    assert.equal(classifyMigration('drop type public.e;').codeUndoSafe, false);
  });
});

describe('the release gate reads the record', () => {
  const record = {
    generated: '2026-12-16T18:00:00Z',
    restorePoint: { ok: true, backup: { inserted_at: '2026-12-16T10:11:54Z' } },
    migrations: [{ file: '700_a.sql', codeUndoSafe: true }, { file: '701_b.sql', codeUndoSafe: false }],
  };
  it('no database change in the release: no record needed', () => {
    assert.equal(evaluateRestorePoint({ record: null, migrations: [], nowMs: NOW }).ok, true);
  });
  it('a database change with no record fails', () => {
    assert.equal(evaluateRestorePoint({ record: null, migrations: ['700_a.sql'], nowMs: NOW }).ok, false);
  });
  it('a record that covers every change passes, and counts the ones a code undo cannot reverse', () => {
    const v = evaluateRestorePoint({ record, migrations: ['700_a.sql', '701_b.sql'], nowMs: NOW });
    assert.equal(v.ok, true);
    assert.match(v.detail, /1 that a code undo cannot reverse/);
  });
  it('a change added after the record was written is not covered', () => {
    const v = evaluateRestorePoint({ record, migrations: ['700_a.sql', '701_b.sql', '702_c.sql'], nowMs: NOW });
    assert.equal(v.ok, false);
    assert.match(v.detail, /702_c\.sql/);
  });
  it('an unconfirmed restore point fails', () => {
    const v = evaluateRestorePoint({ record: { ...record, restorePoint: { ok: false, detail: 'late' } }, migrations: ['700_a.sql'], nowMs: NOW });
    assert.equal(v.ok, false);
  });
  it('a stale record fails', () => {
    assert.equal(evaluateRestorePoint({ record: { ...record, generated: '2026-12-10T00:00:00Z' }, migrations: ['700_a.sql'], nowMs: NOW }).ok, false);
  });
});

describe('wired where the stage says', () => {
  it('the gate has a restore-point step reading the record', () => {
    const src = readFileSync('scripts/release-gate.mjs', 'utf8');
    assert.match(src, /id: 'restore-point'[\s\S]{0,2600}evaluateRestorePoint/);
    // The record must be this release's (review 2026-12-17), and a renumbered migration still counts as added.
    assert.match(src, /record\.range\?\.from !== prodNow/);
    assert.match(src, /git diff --no-renames --diff-filter=A/);
  });
  it('both release scripts have a run command and are on the watch-list', () => {
    const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
    assert.equal(scripts['release:restore-point'], 'node scripts/release-restore-point.mjs');
    assert.equal(scripts['check:live-site'], 'node scripts/check-live-site.mjs');
    const watch = readFileSync('scripts/check-agent-automation.mjs', 'utf8');
    for (const f of ['scripts/release-restore-point.mjs', 'scripts/lib/restore-point-core.mjs', 'scripts/check-live-site.mjs']) {
      assert.ok(watch.includes(`'${f}'`), f);
    }
  });
  it('the live check signs out only its own session', () => {
    assert.match(readFileSync('scripts/check-live-site.mjs', 'utf8'), /logout\?scope=local/);
  });
  it('the live check keeps its secrets from child programs and gives a slow page a second look (review 2026-12-17)', () => {
    const src = readFileSync('scripts/check-live-site.mjs', 'utf8');
    assert.equal((src.match(/env: childEnv\(\)/g) ?? []).length, 2);
    assert.match(src, /second look/);
  });
  it('the restore-point script counts a renumbered migration, and loads only its one setting', () => {
    const src = readFileSync('scripts/release-restore-point.mjs', 'utf8');
    assert.match(src, /'--no-renames', '--diff-filter=A'/);
    assert.match(src, /k === 'SUPABASE_ACCESS_TOKEN'/);
  });
});

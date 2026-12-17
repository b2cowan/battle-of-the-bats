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
    assert.equal(r.backup.inserted_at, '2026-12-16T10:11:54Z');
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
    assert.match(readFileSync('scripts/release-gate.mjs', 'utf8'), /id: 'restore-point'[\s\S]{0,1400}evaluateRestorePoint/);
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
});

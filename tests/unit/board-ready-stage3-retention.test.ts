import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { fileRemovalDeadline, fileRemovalDue, lastRoleEnd, WHEN_STOPPED_DAYS } from '../../lib/club-people-retention.ts';

/**
 * Board Ready Stage 3, Session 4: THE RETENTION SWEEP'S RULE (/legal B2; walk §675 call 3). The rule is pure, so each promise the
 * add-file notice and Settings make is held without a database.
 */
const at = (iso: string) => new Date(iso);
const gone = (ended: string) => ({ live: false, lastEndedAt: ended });
const file = (addedAt = '2026-01-01T12:00:00Z', removeAfter: string | null = null) => ({ addedAt, removeAfter });

describe('"30 days after they stop helping"', () => {
  it('the wait is 30 days from the last role ending', () => {
    assert.equal(WHEN_STOPPED_DAYS, 30);
    const p = gone('2026-06-01T12:00:00Z');
    assert.equal(fileRemovalDue('when_stopped', p, file(), at('2026-06-30T12:00:00Z')), false, 'the 29th day');
    assert.equal(fileRemovalDue('when_stopped', p, file(), at('2026-07-01T12:00:00Z')), true, 'the 30th day');
  });
  it('a person with a live role is never deleted by the clock, however old the file', () => {
    assert.equal(fileRemovalDue('when_stopped', { live: true, lastEndedAt: null }, file('2020-01-01T00:00:00Z'), at('2030-01-01T00:00:00Z')), false);
    assert.equal(fileRemovalDue('12_months', { live: true, lastEndedAt: '2021-01-01T00:00:00Z' }, file('2020-01-01T00:00:00Z'), at('2030-01-01T00:00:00Z')), false, 'a returning coach keeps their files');
  });
  it('the clock starts at the end of the last role or the day the file was added, whichever is later', () => {
    // Stopped long ago, but the file was added last week: 30 days from the file, not from the old end.
    const p = gone('2025-01-01T00:00:00Z');
    assert.equal(fileRemovalDue('when_stopped', p, file('2026-06-20T00:00:00Z'), at('2026-06-27T00:00:00Z')), false);
    assert.equal(fileRemovalDue('when_stopped', p, file('2026-06-20T00:00:00Z'), at('2026-07-20T00:00:00Z')), true);
  });
  it('a person with no role on record falls back to the day the file was added', () => {
    assert.equal(fileRemovalDue('when_stopped', { live: false, lastEndedAt: null }, file('2026-01-01T00:00:00Z'), at('2026-01-31T00:00:00Z')), true);
  });
});

describe('the longer choices, and keeping files', () => {
  it('12 and 36 months count calendar months after the last role ended', () => {
    const p = gone('2026-01-31T00:00:00Z');
    assert.equal(fileRemovalDeadline('12_months', p, file())!.toISOString(), '2027-01-31T00:00:00.000Z');
    assert.equal(fileRemovalDeadline('36_months', p, file())!.toISOString(), '2029-01-31T00:00:00.000Z');
    assert.equal(fileRemovalDeadline('12_months', gone('2024-02-29T00:00:00Z'), file('2020-01-01T00:00:00Z'))!.toISOString(), '2025-02-28T00:00:00.000Z', 'a leap day lands on the last day of February');
    assert.equal(fileRemovalDue('12_months', p, file(), at('2027-01-30T00:00:00Z')), false);
    assert.equal(fileRemovalDue('12_months', p, file(), at('2027-01-31T00:00:00Z')), true);
  });
  it('"Until I delete the files" never deletes by the clock', () => {
    assert.equal(fileRemovalDeadline('until_deleted', gone('2020-01-01T00:00:00Z'), file()), null);
    assert.equal(fileRemovalDue('until_deleted', gone('2020-01-01T00:00:00Z'), file(), at('2040-01-01T00:00:00Z')), false);
  });
});

describe('the earlier copy of a renewal', () => {
  it('goes on its own day, whatever the clock or the person says', () => {
    const renewed = file('2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z');
    assert.equal(fileRemovalDue('until_deleted', { live: true, lastEndedAt: null }, renewed, at('2026-02-28T00:00:00Z')), false);
    assert.equal(fileRemovalDue('until_deleted', { live: true, lastEndedAt: null }, renewed, at('2026-03-01T00:00:00Z')), true);
  });
  it('the earlier of the two dates wins when both apply', () => {
    const p = gone('2026-01-10T00:00:00Z');
    assert.equal(fileRemovalDeadline('when_stopped', p, file('2026-01-01T00:00:00Z', '2026-01-20T00:00:00Z'))!.toISOString(), '2026-01-20T00:00:00.000Z');
    assert.equal(fileRemovalDeadline('when_stopped', p, file('2026-01-01T00:00:00Z', '2026-06-20T00:00:00Z'))!.toISOString(), '2026-02-09T00:00:00.000Z');
  });
});

describe('lastRoleEnd', () => {
  it('the latest end when every role has ended; null while any is live or none exists', () => {
    assert.equal(lastRoleEnd([{ endedAt: '2026-01-01T00:00:00Z' }, { endedAt: '2026-05-01T00:00:00Z' }]), '2026-05-01T00:00:00Z');
    assert.equal(lastRoleEnd([{ endedAt: '2026-01-01T00:00:00Z' }, { endedAt: null }]), null);
    assert.equal(lastRoleEnd([]), null);
  });
});

describe('the sweep and its wiring', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  it('writes the Audit line first, by the clock, and clears only a file that is still there', () => {
    const src = read('lib/club-people-retention-server.ts');
    const line = src.indexOf("writeOrgAuditFirst(orgId, null, f.helper_id, 'people_file_deleted', { documentId: f.id, by: 'clock' })");
    assert.ok(line > 0, 'the clock’s own line');
    assert.ok(line < src.indexOf(".update({ file_path: null"), 'no line, no deletion');
    assert.match(src, /\.not\('file_path', 'is', null\)\.select\('id'\)/, 'a file already gone is not counted twice');
  });
  it('drains the removal queue for every club it reads, and reads clubs that hold only a queued removal', () => {
    const src = read('lib/club-people-retention-server.ts');
    assert.match(src, /club_helper_file_removals'\)\.select\('org_id'\)/);
    assert.match(src, /removalsFailed \+= \(await drainFileRemovals\(orgId\)\)\.failed/);
  });
  it('a club is judged by its own clock; the deletion does not wait on the plan', () => {
    const src = read('lib/club-people-retention-server.ts');
    assert.match(src, /readPeopleSettings\(orgId\)/);
    assert.ok(!/remindersOn/.test(src), 'the reminders switch has nothing to do with deleting a file');
  });
  it('the route takes the scheduler or the run-jobs power, and the job is registered', () => {
    const route = read('app/api/platform-admin/people-retention/route.ts');
    assert.match(route, /scheduledCall\(req\)/);
    assert.match(route, /requirePlatformPower\('run_jobs'\)/);
    assert.match(read('lib/platform-audit-reason.ts'), /'people_retention_sweep'/);
    const mig = read('supabase/migrations/651_people_saved_files_are_deleted_by_the_clock.sql');
    assert.match(mig, /'people-retention-daily'/);
    assert.match(mig, /app_cron_http_tick\('people_retention', '\/api\/platform-admin\/people-retention'\)/);
    assert.match(read('supabase/migrations/MANUAL_PROD_STEPS.json'), /651_people_saved_files_are_deleted_by_the_clock\.sql/);
  });
});

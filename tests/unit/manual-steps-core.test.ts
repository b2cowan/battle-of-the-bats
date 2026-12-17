import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { afterDeployRefusal, judgeAfterDeploy, VALID_STATUSES } from '../../scripts/lib/manual-steps-core.mjs';

/**
 * "Apply after the deploy" (Release process hardening, Stage 3, owner yes 2026-12-16). A schedule change that must
 * follow its code used to be recorded as `held` (hiding that it was owed) or `pending` (blocking the very promote that
 * ships its code). The status passes the promote that ships it and blocks once that promote is past.
 */
describe('after-deploy: passes its own release, blocks once overdue', () => {
  const rows = [{ file: '700_new.sql' }, { file: '650_shipped.sql' }, { file: '701_unknown.sql' }];
  const onProduction = (f: string) => (f === '650_shipped.sql' ? true : f === '701_unknown.sql' ? null : false);

  it('a migration not yet on production\'s branch is this release\'s, and does not block', () => {
    const r = judgeAfterDeploy(rows, onProduction);
    assert.deepEqual(r.thisRelease.map((x) => (x as { file: string }).file), ['700_new.sql']);
  });

  it('one whose file already shipped is overdue', () => {
    assert.deepEqual(judgeAfterDeploy(rows, onProduction).overdue.map((x) => (x as { file: string }).file), ['650_shipped.sql']);
  });

  it('"cannot tell" is its own bucket, never a pass', () => {
    assert.deepEqual(judgeAfterDeploy(rows, onProduction).unknown.map((x) => (x as { file: string }).file), ['701_unknown.sql']);
  });

  it('the status is a known one, and the check blocks a promote on overdue or unknown', () => {
    assert.ok(VALID_STATUSES.includes('after-deploy'));
    const src = readFileSync('scripts/check-manual-prod-migrations.mjs', 'utf8');
    assert.match(src, /promoteMode && \(outstanding\.length > 0 \|\| afterDeploy\.overdue\.length > 0 \|\| afterDeploy\.unknown\.length > 0\)/);
  });

  // Review 2026-12-17: origin/master moves at the push, before the build; a failed build then read "overdue: apply now".
  it('"shipped" is the newest release tag, never origin/master', () => {
    const src = readFileSync('scripts/check-manual-prod-migrations.mjs', 'utf8');
    assert.match(src, /refs\/tags\/release\//);
    assert.match(src, /`\$\{releaseTag\}:supabase\/migrations\/\$\{file\}`/);
    assert.doesNotMatch(src, /`origin\/master:supabase\/migrations/);
  });
});

describe('an access-rule change can never wait until after the deploy', () => {
  it('is refused, because the gate reads production\'s rules before the deploy', () => {
    assert.match(afterDeployRefusal(['cron', 'policy']) ?? '', /access rule/);
  });
  it('a schedule or data change may wait', () => {
    assert.equal(afterDeployRefusal(['cron']), null);
    assert.equal(afterDeployRefusal(['data', 'function']), null);
  });
  it('the check refuses it in every mode, not only at the promote', () => {
    const src = readFileSync('scripts/check-manual-prod-migrations.mjs', 'utf8');
    assert.match(src, /afterDeployRefusal\(ops\)/);
    assert.match(src, /badStatus\.push\(\{ file, status, why: refusal \}\)/);
  });
});

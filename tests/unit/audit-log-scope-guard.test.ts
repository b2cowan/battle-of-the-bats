import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { AUDIT_LOG_ACTIONS } from '../../lib/member-audit.ts';
import { AUDIT_SCOPE_GROUPS } from '../../lib/audit-log-scope.ts';

/**
 * The Audit log's "What's listed here" window (owner 2026-12-23). The scope note used to be one paragraph above the
 * table and had drifted behind the log; it is now a button + a short grouped list, and this keeps the list whole.
 */
describe('Audit log scope window', () => {
  const covered = AUDIT_SCOPE_GROUPS.flatMap(g => g.lines.flatMap(l => [...l.actions]));

  it('names every kind of line the log can show, so a new kind must say what the owner will find', () => {
    const missing = AUDIT_LOG_ACTIONS.filter(a => !covered.includes(a));
    assert.deepEqual(missing, [], `Add a line in lib/audit-log-scope.ts for: ${missing.join(', ')}`);
  });

  it('lists nothing the log does not show, and no kind twice', () => {
    const known = new Set<string>(AUDIT_LOG_ACTIONS);
    assert.deepEqual(covered.filter(a => !known.has(a)), []);
    assert.deepEqual(covered.filter((a, i) => covered.indexOf(a) !== i), []);
  });

  it('the page opens it from a button and no longer prints a paragraph above the table', () => {
    const src = readCode('components/admin/kit/club/AuditLogKit.tsx');
    assert.match(src, /AUDIT_SCOPE_WORDS\.button/);
    assert.doesNotMatch(src, /Lists changes to who has access/);
    assert.doesNotMatch(src, /styles\.scope\b/);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { publicDivisionsNow, sealedView } from '../../lib/sealed-record-public.ts';
import { sealHeldBack } from '../../lib/tournament-seal-preview.ts';
import { SEAL_PREVIEW_WORDS as W } from '../../lib/tournament-status-words.ts';
import { readCode } from './_source-code.ts';

/**
 * Walk §645 call 1 (owner 2026-12-08): a sealed record keeps every division and shows only what the tournament's public
 * settings show when it is read; a deleted tournament's record shows what was public at the moment of deletion.
 */

const sealed = [{ id: 'a', name: 'U11' }, { id: 'b', name: 'U13' }];
const published = new Set(['a']);

describe('which divisions a tournament shows now', () => {
  it('shows the published ones while Standings is on', () => {
    assert.deepEqual([...publicDivisionsNow([], published)], ['a']);
    assert.deepEqual([...publicDivisionsNow(['teams', 'rules'], published)], ['a']);
  });

  it('shows none while the club has Standings off', () => {
    assert.equal(publicDivisionsNow(['standings'], published).size, 0);
  });

  it('reads the club’s own switch, so a playoffs-only format is not blanked', () => {
    const code = readCode('lib/sealed-record-public.ts');
    assert.doesNotMatch(code, /isPublicPageEnabled|hasRoundRobin/);
  });
});

describe('a record as the public sees it', () => {
  it('holds back a division that is not public, in the record’s own order', () => {
    assert.deepEqual(sealedView(sealed, new Set(['a'])), { divisions: [sealed[0]], whole: false });
    assert.deepEqual(sealedView(sealed, new Set(['b', 'a'])), { divisions: sealed, whole: true });
    assert.deepEqual(sealedView(sealed, new Set()), { divisions: [], whole: false });
  });

  it('shows a record whole when nothing was saved at a delete before mig 621', () => {
    assert.deepEqual(sealedView(sealed, null), { divisions: sealed, whole: true });
  });
});

describe('the seal window says what will be held back', () => {
  it('names the unpublished divisions, and Standings when it is off', () => {
    assert.deepEqual(sealHeldBack({ status: 'completed', hiddenPages: [] }, sealed, published),
      { divisions: ['U13'], standingsOff: false, archived: false });
    assert.deepEqual(sealHeldBack({ status: 'archived', hiddenPages: ['standings'] }, sealed, new Set(['a', 'b'])),
      { divisions: [], standingsOff: true, archived: true });
  });

  it('sends an archived tournament through Bring back first', () => {
    assert.match(W.unpublished('U13', true, true), /bring the tournament back, reopen it and publish it/);
    assert.match(W.unpublished('U13', true, false), /reopen the tournament and publish it/);
    assert.match(W.standingsOff(true), /bring the tournament back first/);
    assert.match(W.standingsOff(false), /turn it on after sealing/);
  });

  it('comes from the preview the window reads', () => {
    assert.match(readCode('app/api/admin/seal-tournament/route.ts'), /heldBack: sealHeldBack\(/);
    assert.match(readCode('components/admin/tournament/SealPreview.tsx'), /W\.unpublished\(/);
  });

  it('keeps Seal waiting until the list has loaded', () => {
    const record = readCode('components/admin/tournament/TournamentRecord.tsx');
    assert.match(record, /disabled=\{busy \|\| \(ask === 'seal' && !sealListed\)\}/);
    assert.match(record, /onReady=\{setSealListed\}/);
    assert.match(readCode('components/admin/tournament/SealPreview.tsx'), /onReady\?\.\(preview !== null\)/);
  });
});

describe('both public readers apply it', () => {
  it('the list hands back rows already held back', () => {
    const code = readCode('lib/club-archives.ts');
    assert.match(code, /sealedView\(/);
    assert.match(code, /winnerTeamName: view\.whole/);
    assert.match(code, /totalTeams: view\.whole/);
  });

  it('the record page drops held-back games before anything reads them', () => {
    const code = readCode('app/[orgSlug]/archives/[archiveId]/page.tsx');
    assert.match(code, /view\.whole \? snap\.games : snap\.games\.filter\(g => shown\.has\(g\.divisionId\)\)/);
    assert.doesNotMatch(code, /championCards\(archive\.champions/);
    assert.match(code, /view\.whole && \(archive\.winnerTeamName/);
  });

  it('the database spells the same rule at a delete', () => {
    const sql = readCode('supabase/migrations/621_a_sealed_record_remembers_what_was_public.sql');
    assert.match(sql, /public_hidden_pages \? 'standings'/);
    assert.match(sql, /schedule_visibility = 'published'/);
  });
});

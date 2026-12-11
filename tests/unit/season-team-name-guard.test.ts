/**
 * A PAST SEASON KEEPS THE TEAM NAME IT WAS PLAYED UNDER (Club Website Stage 8 follow-ups, Session 5; migration 630).
 *
 * The rule has one door: a rep team is renamed ONLY through `rename_rep_team`, which stamps the seasons that must not move.
 * A second writer of `rep_teams.name` would silently re-label every past season, so the build fails when one appears.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playedAsName, renamePreview, seasonTeamName } from '../../lib/season-team-name.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(rel, out); }
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(rel);
  }
  return out;
}

describe('what a season reads', () => {
  const team = { name: 'U13 White' };
  it('no stamp reads today’s name; a stamp reads itself', () => {
    assert.equal(seasonTeamName({ teamName: null }, team), 'U13 White');
    assert.equal(seasonTeamName({ teamName: '  ' }, team), 'U13 White');
    assert.equal(seasonTeamName({ teamName: 'U11 Purple' }, team), 'U11 Purple');
  });
  it('“Played as” appears only when the season’s name is not today’s', () => {
    assert.equal(playedAsName({ teamName: null }, team), null);
    assert.equal(playedAsName({ teamName: 'U13 White' }, team), null);
    assert.equal(playedAsName({ teamName: 'U11 Purple' }, team), 'U11 Purple');
  });
  it('the rename window reads the running season, what closed seasons keep, and what the box can reach', () => {
    const p = renamePreview({ name: 'U11 Purple' }, [
      { name: '2026 Season', year: 2026, status: 'active', teamName: null },
      { name: '2025 Season', year: 2025, status: 'completed', teamName: 'U9 Purple' },
      { name: '2024 Season', year: 2024, status: 'archived', teamName: null },
    ]);
    assert.deepEqual(p.running, { name: '2026 Season', reads: 'U11 Purple' });
    assert.deepEqual(p.closed, [{ name: '2025 Season', reads: 'U9 Purple' }, { name: '2024 Season', reads: 'U11 Purple' }]);
    assert.equal(p.fixable, 1, 'only the season that reads the name being replaced');
  });
  it('two live seasons are both named, and the old-name choice names what they read now', () => {
    const p = renamePreview({ name: 'B' }, [
      { name: '2027 Season', year: 2027, status: 'draft', teamName: null },
      { name: '2026 Season', year: 2026, status: 'active', teamName: 'A' },
    ]);
    assert.deepEqual(p.running, { name: '2027 Season and the 2026 Season', reads: 'B and A' });
  });
  it('between seasons there is no running choice to ask', () => {
    assert.equal(renamePreview({ name: 'A' }, [{ name: '2025 Season', year: 2025, status: 'completed', teamName: null }]).running, null);
  });
});

describe('the one door (migration 630)', () => {
  const sql = read('supabase/migrations/630_a_season_keeps_the_team_name_it_was_played_under.sql');
  it('closed seasons that read the old name are stamped; the running season takes the choice; the box clears exact matches only', () => {
    assert.match(sql, /SET team_name = v_old[\s\S]{0,120}status IN \('completed', 'archived'\) AND team_name IS NULL/);
    assert.match(sql, /SET team_name = NULL[\s\S]{0,120}status IN \('completed', 'archived'\) AND team_name = v_old/);
    assert.match(sql, /IF p_running_keeps_old THEN/);
    assert.match(sql, /IF v_name = v_old THEN\s+RETURN v_old;/, 'the same name changes nothing');
    assert.doesNotMatch(sql, /slug\s*=/, 'the web address never moves');
  });
  it('the function is the server’s alone', () => {
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.rename_rep_team\(uuid, text, boolean, boolean\) FROM PUBLIC, anon, authenticated/);
    assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.rename_rep_team\(uuid, text, boolean, boolean\) TO service_role/);
  });
  it('nothing but the rename routines writes rep_teams.name', () => {
    const offenders: string[] = [];
    for (const f of [...walk('app'), ...walk('lib'), ...walk('components')]) {
      const src = read(f);
      // A `.from('rep_teams').update({ … name … })` or an updateRepTeam call that carries a name.
      const updates = src.match(/from\('rep_teams'\)\s*\.update\(\s*\{[^}]*\}/g) ?? [];
      for (const u of updates) if (/\bname\s*[:,}]/.test(u)) offenders.push(`${f}: ${u.slice(0, 80)}`);
      if (/updateRepTeam\([^)]*\{[^}]*\bname\s*[:,}]/.test(src)) offenders.push(`${f}: updateRepTeam with a name`);
    }
    assert.deepEqual(offenders, [], 'rename through renameRepTeam (rename_rep_team), never a direct write');
    assert.doesNotMatch(read('lib/db.ts'), /patch\.name = fields\.name;\n\s*if \(fields\.arrival/, 'updateRepTeam no longer takes a name');
  });
  it('both rename paths use the one routine', () => {
    assert.match(read('app/api/admin/rep-teams/teams/[teamId]/route.ts'), /renameRepTeam\(teamId, rename\.name, rename\)/);
    assert.match(read('app/api/coaches/[orgSlug]/teams/[teamId]/route.ts'), /rpc\('rename_team_workspace'/);
  });
});

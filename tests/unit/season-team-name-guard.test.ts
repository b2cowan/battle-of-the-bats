/**
 * A PAST SEASON KEEPS THE TEAM NAME IT WAS PLAYED UNDER (Club Website Stage 8 follow-ups, Sessions 5 and 6; migration 630).
 *
 * The rule has one door: a rep team is renamed ONLY through `rename_rep_team`, which stamps the seasons that must not move.
 * A second writer of `rep_teams.name` would silently re-label every past season, so the build fails when one appears.
 * ⚖ Owner 2026-12-11: a rename names THIS year's team only. The routine's two options (the running season keeping the old
 * name, the spelling box reaching past seasons) are never turned on, and Start next season names next year's team itself.
 * Session 6: every reader that shows a season reads it through `lib/season-team-name.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playedAsName, rowTeamName, seasonTeamName, stampedTeamName } from '../../lib/season-team-name.ts';
import { withTeamLine } from '../../lib/child-page-words.ts';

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
  it('a joined row reads its season’s stamp, else the team’s name today', () => {
    assert.equal(stampedTeamName('U13 Senior', 'U15 Junior'), 'U13 Senior');
    assert.equal(stampedTeamName(null, 'U15 Junior'), 'U15 Junior');
    assert.equal(stampedTeamName(null, null), 'Rep team');
    assert.equal(rowTeamName({ rep_teams: { name: 'U15 Junior' }, rep_program_years: { team_name: 'U13 Senior' } }), 'U13 Senior');
    assert.equal(rowTeamName({ rep_teams: { name: 'U15 Junior' }, rep_program_years: null }), 'U15 Junior');
  });
  it('the coach’s player line names each year by the name it was played under', () => {
    assert.equal(withTeamLine('U15 Junior', [{ year: 2025, name: 'U13 Senior' }, { year: 2026, name: null }]),
      'With the U13 Senior 2025, U15 Junior 2026');
    assert.equal(withTeamLine('U15 Junior', [{ year: 2025, name: null }, { year: 2026, name: null }]), 'With the U15 Junior 2025 · 2026');
    assert.equal(withTeamLine('U15 Junior', [{ year: 2026, name: null }]), null, 'one season says nothing');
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
  it('every rename path uses the one routine (the team page, the coach’s settings, and Start next season inside the roll)', () => {
    assert.match(read('app/api/admin/rep-teams/teams/[teamId]/route.ts'), /renameRepTeam\(teamId, rename\.name\)/);
    assert.match(read('app/api/coaches/[orgSlug]/teams/[teamId]/route.ts'), /renameTeamWorkspace\(teamId, cleaned\.name\)/);
    const roll = read('lib/rep-season-rollover.ts');
    assert.match(roll, /renameRepTeam\(teamId, params\.newTeamName\)/);
    assert.match(roll, /renameTeamWorkspace\(teamId, params\.newTeamName\)/);
    for (const f of ['app/api/admin/rep-teams/teams/[teamId]/seasons/route.ts', 'app/api/coaches/[orgSlug]/teams/[teamId]/seasons/route.ts']) {
      assert.match(read(f), /\n\s+newTeamName,\n\s+\}\);/, `${f} hands next year's name to the roll`);
      assert.doesNotMatch(read(f), /renameRepTeam\(|rename_team_workspace/, `${f} never renames by itself`);
    }
  });
  it('a rename names this year’s team only: the two options are never turned on (owner 2026-12-11)', () => {
    const offenders: string[] = [];
    for (const f of [...walk('app'), ...walk('lib'), ...walk('components')]) {
      for (const m of read(f).matchAll(/p_(?:running_keeps_old|fix_past):\s*([^,}\n]+)/g)) {
        if (m[1].trim() !== 'false') offenders.push(`${f}: ${m[0]}`);
      }
    }
    assert.deepEqual(offenders, []);
    assert.doesNotMatch(read('components/admin/kit/club/RenameTeamWindow.tsx'), /runningKeepsOld|fixPast|type="radio"/);
  });
  it('Start next season renames only after the old season has closed, so it keeps its name', () => {
    const roll = read('lib/rep-season-rollover.ts');
    const fn = roll.slice(roll.indexOf('export async function startNextRepSeason('));
    const renamed = fn.indexOf('if (params.newTeamName)');
    assert.ok(renamed > 0 && renamed > fn.indexOf('summary.ok ='), 'the rename is the roll’s last step');
    const closes = fn.indexOf("updateRepProgramYear(currentSeason.id, { status: 'completed' })");
    assert.ok(closes > 0 && renamed > closes, 'after the old season is completed');
  });
  it('a reopened season takes today’s name, and a reopen that backs out puts the stamp back (owner 2026-12-12, walk §661 call 1)', () => {
    const roll = read('lib/rep-season-rollover.ts');
    const fn = roll.slice(roll.indexOf('export async function reopenLatestClosedSeason('));
    assert.match(fn, /\.update\(\{ status: 'active', team_name: null,/, 'a running season is never stamped');
    assert.match(fn, /\.update\(\{ status: 'completed', team_name: closed\.teamName \?\? null,/, 'the race back-out restores the stamp');
    assert.match(read('app/api/admin/rep-teams/teams/[teamId]/seasons/route.ts'), /forgetClubNews\(ctx\.org\.id\); \/\/ the reopened season/,
      'public News names its wins by this name');
  });
});

describe('every reader of a season reads the name it was played under (Session 6)', () => {
  const READERS: [file: string, uses: RegExp, gone?: RegExp][] = [
    ['lib/child-page.ts', /stampedTeamName\(yearOf\(r\)\?\.team_name/, /teamNameOf = \(r: RepRow\) => one\(r\.rep_teams\)\?\.name/],
    ['lib/families-read.ts', /where: rowTeamName\(r\)/, /where: r\.rep_teams\?\.name/],
    ['lib/families-export.ts', /where: rowTeamName\(t\)/, /where: [rt]\.rep_teams\?\.name/],
    ['lib/rep-player-season-recap.ts', /teamName: seasonTeamName\(programYear, team\)/, /teamName: team\.name,/],
    ['lib/rep-season-wrapped.ts', /teamName: seasonTeamName\(programYear, team\)/, /teamName: team\.name,/],
    ['lib/club-news-server.ts', /winTeamName\(g, teams\)/, /teamName\.get\(g\.team_id\) \?\? 'Our team'/],
    ['lib/db.ts', /seasonTeamName: stampedTeamName\(r\.rep_program_years\?\.team_name/],
    ['lib/coach-season-view.ts', /closedSeason\?\.seasonTeamName/],
    ['lib/child-documents.ts', /rep_program_years\(year, team_name\)/],
    ['app/api/coaches/[orgSlug]/teams/[teamId]/season-awards/route.ts', /teamName: seasonTeamName\(programYear, team\)/],
    ['app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/practice-plan/read/route.ts', /teamName: seasonTeamName\(programYear, team\)/],
    ['app/api/admin/rep-teams/teams/[teamId]/route.ts', /playedAs: playedAsName\(py, team\)/],
    ['app/[orgSlug]/admin/rep-teams/teams/[teamId]/roster/page.tsx', /seasonTeamName\(season, team\)/],
    // Found by the review (2026-12-11): the award picture, the duplicate-children review, "played for … in the … Season",
    // the past practice sheet's printed top line.
    ['app/api/coaches/[orgSlug]/teams/[teamId]/awards/route.ts', /teamName: seasonTeamName\(programYear, resolved\.team\)/, /teamName: resolved\.team\.name,/],
    ['lib/children-duplicates-read.ts', /stampedTeamName\(y\?\.team_name, one\(r\.rep_teams\)\?\.name\)/, /one\(r\.rep_teams\)\?\.name \?\? 'Rep team'/],
    ['lib/past-player-words.ts', /stampedTeamName\(p\.season\.teamName, team\)/],
    ['lib/past-player-rules.ts', /teamName: s\.teamName \?\? null/],
    ['app/[orgSlug]/coaches/teams/[teamId]/history/development/practices/[eventId]/page.tsx', /headerLine1: data\.season\.teamName/],
  ];
  for (const [file, uses, gone] of READERS) {
    it(file, () => {
      const src = read(file);
      assert.match(src, uses);
      if (gone) assert.doesNotMatch(src, gone, 'today’s name read straight off the team');
    });
  }
  it('the selects behind them carry the season’s name', () => {
    assert.match(read('lib/families-read.ts'), /rep_program_years\(year, status, name, credit_application, team_name\)/);
    assert.match(read('lib/child-page.ts'), /rep_program_years\(id, name, year, status, credit_application, team_name\)/);
    assert.match(read('lib/club-news-server.ts'), /GAME_COLUMNS = '[^']*rep_program_years\(team_name\)'/);
    assert.match(read('lib/children-duplicates-read.ts'), /rep_program_years\(name, year, team_name\)/);
  });
  it('a rename that could not close last season first is not made (review 2026-12-11)', () => {
    const roll = read('lib/rep-season-rollover.ts');
    assert.match(roll, /if \(params\.newTeamName && leftOpen\)/);
    assert.equal((roll.match(/leftOpen = true;/g) ?? []).length, 2, 'both closes (a stray open season, last season) set it');
  });
});

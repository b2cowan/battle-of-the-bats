import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bracketVerdicts, deriveTierChampions, type ChampionGameInput } from '../../lib/champions.ts';
import { championCards } from '../../lib/public-host-card.ts';
import { championCells } from '../../lib/past-tournament-champions.ts';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode, readSource } from './_source-code.ts';

/**
 * Club Website Stage 8 follow-ups A (rulings A1, A2): one rule for who won, before and after sealing. Every division and
 * tier, a grand final counts, a tie crowns nobody, a forfeit counts; sealing writes what the seal window lists, keeps no
 * coach contact, and refuses on a failed read.
 */

const teams = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2'].map(id => ({ id, name: `Team ${id}` }));
const divisions = [{ id: 'a', name: 'U13' }, { id: 'b', name: 'U15' }];
const fin = (over: Partial<ChampionGameInput>): ChampionGameInput => ({
  isPlayoff: true, divisionId: 'a', bracketId: 'a-t1', bracketLabel: 'Tier 1', bracketCode: 'FIN', status: 'completed',
  homeTeamId: 'a1', awayTeamId: 'a2', homeScore: 7, awayScore: 4, ...over,
});
const twoTiers = [
  fin({}),
  fin({ bracketId: 'a-t2', bracketLabel: 'Tier 2', homeTeamId: 'a3', awayTeamId: 'a4', homeScore: 2, awayScore: 5 }),
];

describe('the one rule for who won (lib/champions.ts)', () => {
  it('two tiers give two champions, top tier first', () => {
    const champs = deriveTierChampions(twoTiers, teams, divisions);
    assert.deepEqual(champs.map(c => [c.division, c.tierLabel, c.champion, c.isTopTier]),
      [['U13', 'Tier 1', 'Team a1', true], ['U13', 'Tier 2', 'Team a4', false]]);
  });

  it('a tied final crowns nobody, home team included', () => {
    const v = bracketVerdicts([fin({ bracketId: null, bracketLabel: null, homeScore: 3, awayScore: 3 })], teams, divisions);
    assert.equal(v[0].champion, null);
    assert.equal(v[0].gap, 'tied');
  });

  it('a grand final reset (GF2) beats the grand final (GF)', () => {
    const v = deriveTierChampions([
      fin({ bracketId: null, bracketLabel: null, bracketCode: 'GF', homeScore: 2, awayScore: 6 }),
      fin({ bracketId: null, bracketLabel: null, bracketCode: 'GF2', homeScore: 9, awayScore: 1 }),
    ], teams, divisions);
    assert.deepEqual(v.map(c => c.champion), ['Team a1']);
  });

  it('a grand final reset still to play, or unapproved, crowns nobody: the first grand final never decides past it', () => {
    const gf = fin({ bracketId: null, bracketLabel: null, bracketCode: 'GF', homeScore: 2, awayScore: 6 });
    for (const [status, gap] of [['scheduled', 'unplayed'], ['submitted', 'unapproved']] as const) {
      const gf2 = fin({ bracketId: null, bracketLabel: null, bracketCode: 'GF2', status, homeScore: status === 'scheduled' ? null : 5, awayScore: status === 'scheduled' ? null : 3 });
      const [v] = bracketVerdicts([gf, gf2], teams, divisions.slice(0, 1), { approvedOnly: true });
      assert.equal(v.champion, null, status);
      assert.equal(v.gap, gap);
    }
    // A reset cancelled because it wasn't needed: the grand final decides.
    const cancelled = fin({ bracketId: null, bracketLabel: null, bracketCode: 'GF2', status: 'cancelled', homeScore: null, awayScore: null });
    assert.equal(deriveTierChampions([gf, cancelled], teams, divisions)[0].champion, 'Team a2');
  });

  it('a bracket group with no final (a placement round) is no gap to name', () => {
    const placement = fin({ bracketId: 'a-p', bracketLabel: 'Placement', bracketCode: 'P1' });
    const v = bracketVerdicts([fin({ bracketId: 'a-t1', bracketLabel: 'Tier 1' }), placement], teams, divisions.slice(0, 1), { approvedOnly: true });
    assert.deepEqual(v.map(x => x.champion?.champion ?? x.gap), ['Team a1']);
  });

  it('a forfeit final counts, and its card says "by forfeit", never the forfeit score', () => {
    const [c] = deriveTierChampions([fin({ bracketId: null, bracketLabel: null, status: 'forfeit', homeScore: 0, awayScore: 7 })], teams, divisions);
    assert.equal(c.champion, 'Team a2');
    assert.equal(c.byForfeit, true);
    assert.equal(championCards([c], false)[0].beat, 'Beat Team a1 by forfeit in the championship');
  });

  it('an unapproved score counts for nobody when sealing, and the window says why', () => {
    const games = [fin({ bracketId: null, bracketLabel: null, status: 'submitted' })];
    assert.equal(deriveTierChampions(games, teams, divisions).length, 1, 'the live rule is unchanged (its gate waits instead)');
    const v = bracketVerdicts(games, teams, divisions, { approvedOnly: true });
    assert.equal(v[0].champion, null);
    assert.equal(v[0].gap, 'unapproved');
  });

  it('a division with no playoffs is named as a gap', () => {
    const v = bracketVerdicts(twoTiers, teams, divisions, { approvedOnly: true });
    assert.deepEqual(v.map(x => [x.division, x.tierLabel, x.champion?.champion ?? null, x.gap]), [
      ['U13', 'Tier 1', 'Team a1', null], ['U13', 'Tier 2', 'Team a4', null], ['U15', null, null, 'no_playoffs'],
    ]);
  });
});

describe('the Past tournaments row (ruling A1)', () => {
  const c = (division: string, tierLabel: string | null, champion: string) => ({ division, tierLabel, champion });
  it('one to three champions are named beside their divisions', () => {
    assert.deepEqual(championCells([c('U13', 'Tier 1', 'X'), c('U13', 'Tier 2', 'Y')]), {
      kind: 'named', lines: [{ label: 'U13 Tier 1', champion: 'X' }, { label: 'U13 Tier 2', champion: 'Y' }],
    });
  });
  it('four or more are counted', () => {
    const cells = championCells([c('U11', null, 'A'), c('U13', 'Tier 1', 'B'), c('U13', 'Tier 2', 'C'), c('U15', null, 'D')]);
    assert.deepEqual(cells, { kind: 'counted', count: 4, divisions: '3 divisions', champions: '4 champions' });
  });
  it('none reads as none (the row keeps its dash)', () => {
    assert.deepEqual(championCells([]), { kind: 'none' });
  });
});

/** A Supabase stand-in: every chain resolves to the table's answer. */
function fakeSupabase(answers: Record<string, { data: unknown; error: unknown }>) {
  const chain = (table: string): unknown => new Proxy(() => {}, {
    get: (_t, prop) => prop === 'then'
      ? (ok: (v: unknown) => void) => ok(answers[table])
      : () => chain(table),
    apply: () => chain(table),
  });
  return { from: (table: string) => chain(table) };
}

const seal = (answers: Record<string, { data: unknown; error: unknown }>) => billingTestLoader({
  '@/lib/supabase-admin': { supabaseAdmin: fakeSupabase(answers) },
})('lib/tournament-seal.ts') as typeof import('../../lib/tournament-seal.ts');

const tournamentRow = { id: 't', org_id: 'o', year: 2026, name: 'Cup', status: 'completed' };
const gameRow = (over: Record<string, unknown>) => ({
  id: 'g', tournament_id: 't', division_id: 'a', is_playoff: true, bracket_code: 'FIN', bracket_id: 'a-t1', bracket_label: 'Tier 1',
  status: 'completed', home_team_id: 'a1', away_team_id: 'a2', home_score: 7, away_score: 4, ...over,
});
const ok = (data: unknown) => ({ data, error: null });

describe('sealing (lib/tournament-seal.ts)', () => {
  const answers = {
    tournaments: ok(tournamentRow),
    divisions: ok([{ id: 'a', name: 'U13', pools: [] }]),
    teams: ok(teams.slice(0, 4).map(t => ({ ...t, tournament_id: 't', division_id: 'a', status: 'accepted' }))),
    games: ok([gameRow({}), gameRow({ id: 'g2', bracket_id: 'a-t2', bracket_label: 'Tier 2', home_team_id: 'a3', away_team_id: 'a4', home_score: 2, away_score: 5 })]),
  };

  it('records both tiers, keeps bracket id and label, and leaves the one-winner columns empty', async () => {
    const lib = seal(answers);
    const picture = await lib.readSealPicture('o', 't');
    const record = lib.sealRecord(picture!);
    assert.deepEqual(record.champions.map(c => [c.tierLabel, c.champion, c.bracketId]), [['Tier 1', 'Team a1', 'a-t1'], ['Tier 2', 'Team a4', 'a-t2']]);
    assert.equal(record.winner_team_name, null);
    assert.equal(record.winner_team_id, null);
    assert.equal(record.runner_up_name, null);
    assert.equal(record.final_snapshot.games[0].bracketLabel, 'Tier 1');
  });

  it('the snapshot holds no coach name or email', async () => {
    const lib = seal({ ...answers, teams: ok([{ ...(answers.teams.data as Array<Record<string, unknown>>)[0], coach: 'Pat Coach', email: 'coach@example.com' }]) });
    const record = lib.sealRecord((await lib.readSealPicture('o', 't'))!);
    assert.doesNotMatch(JSON.stringify(record), /Pat Coach|coach@example\.com/);
  });

  for (const table of ['tournaments', 'divisions', 'teams', 'games']) {
    it(`a failed ${table} read seals nothing (it throws)`, async () => {
      const lib = seal({ ...answers, [table]: { data: null, error: new Error('read failed') } });
      await assert.rejects(() => lib.readSealPicture('o', 't'));
    });
  }
});

describe('one source for who won, on every past-tournament surface', () => {
  it('the seal route reads only through lib/tournament-seal.ts (no second rule)', () => {
    const route = readCode('app/api/admin/seal-tournament/route.ts');
    assert.match(route, /readSealPicture/);
    // Another club's tournament id learns nothing, not even that it is sealed (/review 2026-12-08).
    assert.match(route, /from\('tournament_archives'\)\.select\('id'\)\.eq\('tournament_id', tournamentId\)\.eq\('org_id', ctx\.org\.id\)/);
    // The admin list never sends a snapshot (an old record's still holds coach contacts); Phase E added the site flag.
    assert.match(readCode('app/api/admin/tournament-archives/route.ts'), /\.select\('id, tournament_id, tournament_name, sealed_at, taken_off_site_at'\)/);
    assert.doesNotMatch(route, /'FIN'|home_score|winner_team/);
    assert.doesNotMatch(readCode('lib/tournament-seal.ts'), /'FIN'|\bcoach\b|\.email\b/);
  });
  it('the unsealed row uses the Champions page\'s own gate, never the crown stamp', () => {
    const lib = readCode('lib/club-past-tournaments.ts');
    assert.match(lib, /isCrowned\(/);
    assert.match(lib, /\.eq\('is_playoff', true\)/, 'the gate and the rule read playoff games only');
    assert.match(lib, /isPublicPageEnabled\(t, 'standings'\)/);
    assert.match(lib, /deriveTierChampions\(/);
    assert.doesNotMatch(lib + readCode('app/[orgSlug]/tournaments/page.tsx'), /champions_crowned_at|championsCrownedAt/);
  });
  it('the sealed record lists a forfeit final and counts forfeits in standings', () => {
    const page = readCode('app/[orgSlug]/archives/[archiveId]/page.tsx');
    assert.match(page, /g\.isPlayoff && \(g\.status === 'completed' \|\| g\.status === 'forfeit'\)/);
    // Standings and pool results count every game with a result, forfeits included (the shared helper's reading).
    assert.equal((page.match(/isPlayedStatus\(g\.status\)/g) ?? []).length, 2);
    assert.match(readCode('lib/playoff-feeds.ts'), /isPlayedStatus = \(s: string \| null \| undefined\) => s === 'submitted' \|\| s === 'completed' \|\| s === 'forfeit'/);
    // The cards are the record's champions, less any division the public doesn't see (walk §645 call 1).
    assert.match(page, /const champions = archive\.champions && /);
    assert.match(page, /championCards\(champions, /);
  });
  it('the record cannot be rewritten after the seal (mig 618)', () => {
    const sql = readSource('supabase/migrations/618_a_sealed_record_keeps_every_champion.sql');
    assert.match(sql, /before update of champions, final_snapshot, integrity_hash/);
    assert.match(sql, /check \(champions is null or jsonb_typeof\(champions\) = 'array'\)/);
  });
});

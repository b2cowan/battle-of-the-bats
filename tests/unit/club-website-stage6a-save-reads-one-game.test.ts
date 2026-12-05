/**
 * Club Website Stage 6, Session 6A (S11): a score save reads the ONE game it wrote, never every game on the platform.
 *
 * The database answers an unfiltered read with at most 1,000 rows, oldest first. `updateGame` used to find the game it
 * had just saved inside `getGames(undefined)`, so once the platform passed 1,000 games the newest dropped out of that
 * read, the lookup found nothing and the bracket advance was skipped with no error. The fake database below behaves
 * exactly like that cap: the game being scored is the newest of 1,200 and is NOT in the unfiltered read.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';

type Row = Record<string, unknown>;
type Read = { table: string; filters: Array<[string, unknown]>; single: boolean };

const TOURN = 't-new';
const DIV = 'd-new';
const SF1 = 'g-sf1';
const FINAL = 'g-final';

function platform(): Row[] {
  const old: Row[] = Array.from({ length: 1198 }, (_, i) => ({
    id: `g-old-${i}`, tournament_id: 't-old', division_id: 'd-old', game_date: '2025-06-01', game_time: '09:00',
    status: 'completed', is_playoff: false, home_score: 1, away_score: 0,
  }));
  return [
    ...old,
    { id: SF1, tournament_id: TOURN, division_id: DIV, game_date: '2026-12-05', game_time: '09:00', is_playoff: true,
      bracket_code: 'SF1', home_team_id: 'team-a', away_team_id: 'team-b', status: 'scheduled', home_score: null, away_score: null },
    { id: FINAL, tournament_id: TOURN, division_id: DIV, game_date: '2026-12-05', game_time: '13:00', is_playoff: true,
      bracket_code: 'F', home_placeholder: 'Winner SF1', away_placeholder: 'Winner SF2', home_team_id: null, away_team_id: null,
      status: 'scheduled', home_score: null, away_score: null },
  ];
}

function fakeDatabase(rows: Row[]) {
  const reads: Read[] = [];
  const writes: Array<{ id: unknown; updates: Row }> = [];
  const from = (table: string) => {
    const filters: Array<[string, unknown]> = [];
    let updates: Row | null = null;
    const run = (single: boolean) => {
      if (updates) {
        const id = filters.find(([c]) => c === 'id')?.[1];
        writes.push({ id, updates });
        const row = rows.find(r => r.id === id);
        if (row) Object.assign(row, updates);
        return { data: row ? [{ id }] : [], error: null };
      }
      reads.push({ table, filters: [...filters], single });
      if (table !== 'games') return { data: single ? null : [], error: null };
      let found = rows.filter(r => filters.every(([c, v]) => r[c] === v));
      if (filters.length === 0) found = found.slice(0, 1000); // the database's cap on an unpaged read
      return { data: single ? (found[0] ?? null) : found, error: null };
    };
    const chain: Record<string, unknown> = {
      select: () => chain,
      order: () => chain,
      update: (u: Row) => { updates = u; return chain; },
      eq: (c: string, v: unknown) => { filters.push([c, v]); return chain; },
      maybeSingle: async () => run(true),
      then: (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(run(false)).then(ok, bad),
    };
    return chain;
  };
  return { client: { from }, reads, writes };
}

function loadDb(rows: Row[]) {
  const db = fakeDatabase(rows);
  const supabaseMod = { supabase: db.client };
  const adminMod = { supabaseAdmin: db.client };
  const browserMod = { createClient: () => db.client };
  const load = billingTestLoader({
    './supabase': supabaseMod, '@/lib/supabase': supabaseMod,
    './supabase-admin': adminMod, '@/lib/supabase-admin': adminMod,
    './supabase-browser': browserMod, '@/lib/supabase-browser': browserMod,
  });
  const mod = load('lib/db.ts') as { updateGame: (id: string, g: Row, o?: Row) => Promise<void> };
  return { ...db, updateGame: mod.updateGame };
}

describe('Stage 6A · the save reads one game, not the platform', () => {
  it('a final on a platform past 1,000 games still sends the winner on', async () => {
    const rows = platform();
    const api = loadDb(rows);
    // The fake behaves like the real cap: the scored game is not in an unfiltered read.
    assert.ok(rows.findIndex(r => r.id === SF1) >= 1000, 'the scored game sits past the first 1,000 rows');

    await api.updateGame(SF1, { homeScore: 5, awayScore: 2, status: 'completed' }, { admin: true });

    const finalWrite = api.writes.find(w => w.id === FINAL);
    assert.ok(finalWrite, 'the bracket advance ran and wrote the next game');
    assert.equal(finalWrite!.updates.home_team_id, 'team-a', 'the winner fills the Final’s "Winner SF1" side');
  });

  it('reads the saved game by its id, and never reads every game on the platform', async () => {
    const api = loadDb(platform());
    await api.updateGame(SF1, { homeScore: 5, awayScore: 2, status: 'completed' }, { admin: true });
    const gameReads = api.reads.filter(r => r.table === 'games');
    assert.ok(gameReads.some(r => r.single && r.filters.length === 1 && r.filters[0][0] === 'id' && r.filters[0][1] === SF1),
      'one read of the saved game by id');
    assert.deepEqual(gameReads.filter(r => r.filters.length === 0), [], 'no unfiltered read of games');
  });

  it('a live score (not final) still reads only the one game and advances nothing', async () => {
    const api = loadDb(platform());
    await api.updateGame(SF1, { homeScore: 3, awayScore: 1, status: 'submitted' }, { admin: true });
    const gameReads = api.reads.filter(r => r.table === 'games');
    assert.equal(gameReads.length, 1, 'just the by-id read');
    assert.deepEqual(api.writes.map(w => w.id), [SF1], 'only the saved game is written');
  });

  it('no code reads every game on the platform (getGames always carries a tournament)', () => {
    const DB = readCode('lib/db.ts');
    assert.doesNotMatch(DB, /getGames\(\s*undefined/, 'getGames(undefined, …) is the whole-platform read S11 removed');
  });
});

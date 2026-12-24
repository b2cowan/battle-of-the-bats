/**
 * ════════════════════════════════════════════════════════════════════
 * TOURNAMENT GAMES LEAVE THE PUBLIC KEY (migration 673; owner 2026-12-23; plan TOURNAMENT_GAMES_PRIVATE_READ_PLAN.md).
 *
 * Before 673, anyone holding the public key — and any signed-in account of any club — could read every tournament game,
 * unpublished divisions included. Now the public key reads nothing, and a signed-in session reads a game only through
 * `can_access_tournament(tournament_id)`. Public pages go through the server (lib/public-games.ts drops unpublished
 * divisions), so no public screen depends on the old read.
 *
 * This file fails the build when the door is opened again:
 *   1. The dev rule snapshot holds exactly one read rule on `games`: members only, never the public.
 *   2. The accepted rule list says the same, and no "anyone can read" rule is back on the six neighbouring tournament tables.
 *   3. No later migration grants the public key (or `public`) anything on `games` or its six neighbours.
 *   4. Migration 673 itself does the three things (revoke, member rule, neighbours).
 *
 * The grants themselves are not in the committed snapshots; the live proof is the dev probe in the ledger (counts per login).
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readSource } from './_source-code.ts';

const REPO = path.resolve(import.meta.dirname, '..', '..');
const NEIGHBOURS = ['tournaments', 'divisions', 'pools', 'announcements', 'diamonds', 'tournament_archives'] as const;

interface PolicyRow { table_name: string; policy_name: string; cmd: string; permissive: string; roles: string; using_expr: string | null }
const devPolicies = JSON.parse(
  readFileSync(path.join(REPO, 'docs/agents/db/schema-snapshots/schema-dump-policies-dev.json'), 'utf8'),
) as PolicyRow[];
const readsOpenToThePublic = (table: string) => devPolicies.filter(p =>
  p.table_name === table
  && (p.cmd === 'SELECT' || p.cmd === 'ALL')
  && p.permissive === 'PERMISSIVE'
  && /\b(public|anon)\b/.test(p.roles));


/** What a migration's statements hand the public key (or the `public` pseudo-role) on games and its six neighbours. */
function publicDoorsOpenedBy(sourceSql: string): string[] {
  const watched = new Set<string>(['games', ...NEIGHBOURS]);
  const sql = sourceSql.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map(l => l.replace(/--.*$/, '')).join('\n');
  const found: string[] = [];
  for (const raw of sql.split(';')) {
    const st = raw.replace(/"/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!st) continue;
    const publicRole = (list: string) => /(^|[\s,])(anon|public)([\s,]|$)/.test(list);
    const mentionsWatched = [...watched].some(t => new RegExp(`(^|[^a-z_])(public\\.)?${t}([^a-z_]|$)`).test(st));
    if (/^do\b/.test(st) || /\bexecute\b/.test(st)) {
      if (mentionsWatched && /\b(anon|public)\b/.test(st) && /\b(grant|policy)\b/.test(st)) found.push(`a dynamic statement grants or opens a tournament table to the public key: ${st.slice(0, 80)}`);
      continue;
    }
    const grant = st.match(/^grant (.+?) on (.+?) to (.+)$/);
    if (grant && publicRole(grant[3])) {
      if (/\ball tables in schema\b/.test(grant[2])) found.push(`grants every table to the public key: ${st.slice(0, 80)}`);
      else if ([...watched].some(t => new RegExp(`(^|[\\s,])(table )?(public\\.)?${t}([\\s,]|$)`).test(grant[2]))) found.push(`grants the public key a tournament table: ${st.slice(0, 80)}`);
    }
    if (/^alter default privileges\b/.test(st) && /\bgrant\b/.test(st) && / to (.+)$/.test(st) && publicRole(st.split(' to ').slice(1).join(' to '))) found.push(`default grants to the public key: ${st.slice(0, 80)}`);
    const policy = st.match(/^create policy .+? on (?:public\.)?(\w+)\b(.*)$/);
    if (policy && watched.has(policy[1])) {
      const rest = policy[2];
      const forCmd = rest.match(/\bfor (select|all|insert|update|delete)\b/)?.[1] ?? 'all';
      const to = rest.match(/\bto (.+?)(?: using| with check|$)/)?.[1];
      if ((forCmd === 'select' || forCmd === 'all') && (to === undefined || publicRole(to))) found.push(`opens a read policy on ${policy[1]} to the public: ${st.slice(0, 80)}`);
    }
  }
  return found;
}

describe('tournament games are not readable with the public key', () => {
  it('games has one read rule: signed-in members of the tournament', () => {
    const reads = devPolicies.filter(p => p.table_name === 'games' && p.permissive === 'PERMISSIVE' && (p.cmd === 'SELECT' || p.cmd === 'ALL'));
    assert.equal(reads.length, 1, `games must hold exactly one permissive read rule, found: ${reads.map(r => r.policy_name).join(', ')}`);
    assert.equal(reads[0].policy_name, 'games_member_read');
    assert.equal(reads[0].roles, '{authenticated}');
    assert.equal((reads[0].using_expr ?? '').replace(/\s+/g, ''), 'can_access_tournament(tournament_id)', 'the rule must be exactly the membership check, nothing OR-ed onto it');
    assert.deepEqual(readsOpenToThePublic('games'), []);
  });

  it('the two-step rule still sits on top of games', () => {
    const rule = devPolicies.find(p => p.table_name === 'games' && p.policy_name === 'two_step_passed');
    assert.ok(rule, 'games lost its two_step_passed restrictive rule');
    assert.equal(rule.permissive, 'RESTRICTIVE');
  });

  it('no "anyone can read" rule is back on the six neighbouring tournament tables', () => {
    for (const table of NEIGHBOURS) {
      assert.deepEqual(readsOpenToThePublic(table).map(p => p.policy_name), [], `${table} has a public read rule again`);
    }
  });

  it('the accepted rule list agrees', () => {
    const accepted = JSON.parse(readSource('scripts/.access-rules-accepted.json')).rules as Record<string, { cmd: string; roles: string }>;
    assert.ok(accepted['games.games_member_read'], 'games.games_member_read missing from the accepted list');
    assert.equal(accepted['games.games_anon_read'], undefined);
    for (const [key, rule] of Object.entries(accepted)) {
      const table = key.split('.')[0];
      if (table === 'games' || (NEIGHBOURS as readonly string[]).includes(table)) {
        assert.ok(!(rule.cmd === 'SELECT' && /\b(public|anon)\b/.test(rule.roles)), `${key} reads open to the public`);
      }
    }
  });

  it('no migration from 673 on hands the public key anything on games or its neighbours', () => {
    const dir = path.join(REPO, 'supabase/migrations');
    const files = readdirSync(dir).filter(f => /^\d+_.*\.sql$/.test(f) && Number.parseInt(f, 10) >= 673);
    for (const f of files) {
      for (const problem of publicDoorsOpenedBy(readFileSync(path.join(dir, f), 'utf8'))) {
        assert.fail(`${f}: ${problem}`);
      }
    }
  });

  it('the door finder sees every way of opening one (so the guard above cannot go quietly green)', () => {
    const opens = [
      'grant select (id) on public.games to anon;',
      'GRANT ALL ON TABLE public.games TO anon, authenticated;',
      'grant select on public.teams, public.games to anon;',
      'grant select on "games" to anon;',
      'grant select on public."games" to "anon";',
      'grant select on public.pools to public;',
      'grant select on all tables in schema public to anon;',
      'alter default privileges in schema public grant select on tables to anon;',
      'create policy "x y" on public.games for select using (true);',
      'create policy x on games as permissive for select to authenticated, anon using (true);',
      'create policy x on public.games for all to anon using (true);',
      'create policy x on public.pools using (true);',
      "do $$ begin execute format('grant select on %I to anon', 'games'); end $$;",
    ];
    for (const sql of opens) assert.notEqual(publicDoorsOpenedBy(sql).length, 0, `not caught: ${sql}`);
    const fine = [
      '-- grant select on public.games to anon;',
      '/* grant select on public.games to anon; */ select 1;',
      'grant select on public.rules to anon;',
      'grant select on public.games to authenticated;',
      'create policy x on public.games for select to authenticated using (true);',
      'create policy x on public.rules for select to anon using (true);',
      'revoke all on public.games from anon;',
    ];
    for (const sql of fine) assert.deepEqual(publicDoorsOpenedBy(sql), [], `wrongly flagged: ${sql}`);
  });

  it('migration 673 revokes the public key, adds the member rule and removes the six neighbours', () => {
    const sql = readSource('supabase/migrations/673_tournament_games_leave_the_public_key.sql');
    assert.match(sql, /REVOKE ALL ON public\.games FROM anon/);
    assert.match(sql, /CREATE POLICY "games_member_read" ON public\.games\s+FOR SELECT TO authenticated\s+USING \(public\.can_access_tournament\(tournament_id\)\)/);
    assert.match(sql, /DROP POLICY IF EXISTS "games_anon_read" ON public\.games/);
    for (const name of ['tournaments_anon_read', 'age_groups_anon_read', 'pools_anon_read', 'announcements_anon_read', 'diamonds_anon_read', 'archives_anon_read', 'anon_read_archives']) {
      assert.match(sql, new RegExp(`DROP POLICY IF EXISTS "${name}"`), `${name} not dropped`);
    }
  });
});

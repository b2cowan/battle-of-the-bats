// Club Website Stage 8, Session 8A: the trophy case's guards (build prompt Session 8A "Guards"). The database half is proved on
// dev by tests/sql/club-trophies-checks-fixture.sql (rolled back); this file holds the source to what was proved, and the pure
// rules, so a later edit can't quietly undo them.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import {
  cleanText, compareTrophies, filterTrophies, mayKeepTrophyCase, readEventPart, readFinishPart, readTypedTeam, trophySeasons,
  TROPHY_FINISHES, TROPHY_FIRST_YEAR, TROPHY_LEVELS, trophyDayBounds, type TrophyListRow,
} from '../../lib/club-trophies-rules.ts';
import { finishShown, teamCopyHint, TROPHY_LEVEL_WORDS } from '../../lib/club-trophies-words.ts';

/** One function's body, to the next top-level declaration, exported or not (the shared `functionBody` stops only at an
 *  unexported one, and the desk exports its functions). */
function functionBody(code: string, name: string): string {
  const start = code.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} is gone — the guard reads it`);
  const rest = code.slice(start);
  const end = rest.slice(1).search(/\n(?:export |async function |function |const |type )/);
  return end > 0 ? rest.slice(0, end + 1) : rest;
}

const MIG = readSource('supabase/migrations/609_a_club_keeps_a_trophy_case.sql');
const MIG_DAY = readSource('supabase/migrations/611_a_trophy_can_say_the_day_it_was_won.sql');
const DESK = readCode('lib/club-trophies-desk.ts');
const ROUTE = readCode('app/api/admin/trophy-case/route.ts');
const TROPHY_FILES = [
  'lib/club-trophies-rules.ts', 'lib/club-trophies-words.ts', 'lib/club-trophies-desk.ts', 'app/api/admin/trophy-case/route.ts',
  'components/admin/kit/club/trophies/TrophyCase.tsx', 'components/admin/kit/club/trophies/TrophyWindows.tsx',
  'app/[orgSlug]/admin/public-site/trophy-case/page.tsx',
  // 8C-1: the public page, its read and its rules.
  'lib/club-trophies-public.ts', 'lib/club-trophies-public-rules.ts', 'app/[orgSlug]/trophy-case/page.tsx', 'components/public/ClubTrophyCase.tsx',
];

/** The columns of club_trophies as the migration creates them. */
const tableBody = MIG.slice(MIG.indexOf('CREATE TABLE IF NOT EXISTS public.club_trophies'), MIG.indexOf(');', MIG.indexOf('CREATE TABLE IF NOT EXISTS public.club_trophies')));
const migColumns = [...tableBody.matchAll(/^\s{2}([a-z_]+)\s+(?:uuid|integer|text|jsonb|timestamptz)\b/gm)].map(m => m[1]);

describe('no player, MVP, captain or roster field anywhere (/legal MUST 2)', () => {
  const BANNED = /player|mvp|captain|roster/i;
  it('the table holds no such column (the names-confirmed pair records a confirm, never a name)', () => {
    assert.ok(migColumns.length >= 30, `read the table's columns (${migColumns.length})`);
    for (const c of migColumns) {
      if (c.startsWith('names_player_confirmed_')) continue;
      assert.doesNotMatch(c, BANNED, `column ${c}`);
    }
  });
  it('the dev snapshot agrees', () => {
    const snap = path.join(process.cwd(), 'docs/agents/db/schema-snapshots/schema-dump-columns-dev.json');
    if (!existsSync(snap)) return;
    const j = JSON.parse(readFileSync(snap, 'utf8')) as unknown;
    const rows = (Array.isArray(j) ? j : Object.values(j as Record<string, unknown>)[0]) as Array<Record<string, string>>;
    const cols = rows.filter(r => (r.table_name ?? r.table) === 'club_trophies').map(r => r.column_name ?? r.column);
    assert.ok(cols.length > 0, 'club_trophies is in the dev snapshot');
    for (const c of cols) if (!c.startsWith('names_player_confirmed_')) assert.doesNotMatch(c, BANNED, `column ${c}`);
  });
  it('no input the route or the desk reads is named that way', () => {
    for (const f of [DESK, ROUTE, readCode('lib/club-trophies-rules.ts')]) {
      const fields = [...f.matchAll(/\b(?:input|raw|body|t)\.([a-zA-Z_]+)/g)].map(m => m[1]);
      for (const k of fields) assert.doesNotMatch(k, BANNED, `field ${k}`);
    }
  });
});

describe('the player-name check: asked once, never refused (T16, /legal MUST 1)', () => {
  it('asks the one engine News asks, not a second one', () => {
    assert.match(DESK, /import \{ nameChecks \} from '\.\/club-name-check'/);
    assert.match(readCode('lib/club-news-desk.ts'), /from '\.\/club-name-check'/);
    assert.doesNotMatch(DESK, /findRosteredName|newsRosterNames/);
  });
  for (const fn of ['saveTrophy', 'saveSeveral', 'putTrophyBack']) {
    it(`${fn} asks only until the club says "Save anyway", then saves and records who confirmed`, () => {
      const body = functionBody(DESK, fn);
      assert.match(body, /if \(hits\.length > 0 && input\.allowName !== true\) return \{ ok: false, code: 'name_ask', hits \};/);
      assert.match(body, /confirmRecord\(/);
      // The only name refusal is the question itself: no code that refuses a save outright for a name.
      assert.doesNotMatch(body, /code: '(?:name|named|player)[a-z_]*'(?!.*hits)/);
    });
  }
  it('hiding a trophy never asks', () => {
    assert.doesNotMatch(functionBody(DESK, 'hideTrophy'), /nameHits|nameCheck/);
  });
  it('a confirm records a person and a time, never the player’s name', () => {
    assert.match(DESK, /names_player_confirmed_by: userId, names_player_confirmed_at: now/);
    assert.doesNotMatch(DESK, /names_player_confirmed_by: (?!userId\b|null\b|string\b)/);
  });
});

describe('a trophy is a saved copy (finding 1)', () => {
  it('the list reads only the trophy’s own text, never a team’s current name', () => {
    const rows = functionBody(DESK, 'trophyRows');
    assert.match(rows, /from\('club_trophies'\)/);
    assert.doesNotMatch(rows, /rep_teams|league_teams/);
    assert.doesNotMatch(functionBody(DESK, 'readTrophyDesk'), /rep_teams\(|name:\s*t\.name/);
  });
  it('a picked team’s copy is read from the team at save, never taken from the window', () => {
    const save = functionBody(DESK, 'saveTrophy');
    assert.match(save, /await teamCopy\(org, input\.repTeamId\)/);
  });
  it('the team reference outlives a deleted team, and nothing in the table follows a rename', () => {
    assert.match(MIG, /rep_team_id\s+uuid REFERENCES public\.rep_teams\(id\) ON DELETE SET NULL/);
    assert.match(MIG, /league_team_id\s+uuid REFERENCES public\.league_teams\(id\) ON DELETE SET NULL/);
    assert.doesNotMatch(MIG, /CREATE TRIGGER[^;]*ON public\.rep_teams/);
  });
});

describe('the table’s rules (mig 609; proved on dev by the checks fixture)', () => {
  it('another finish needs its words, and only it has them', () => {
    assert.match(MIG, /CONSTRAINT club_trophies_finish_text_only_for_other CHECK \(\(finish = 'other'\) = \(finish_text IS NOT NULL\)\)/);
  });
  it('the event level is one of the six, in T3’s order, and matches the app’s list', () => {
    assert.match(MIG, /event_level\s+text NOT NULL CHECK \(event_level IN \('national', 'regional', 'provincial', 'league', 'tournament', 'house_league'\)\)/);
    assert.deepEqual([...TROPHY_LEVELS], ['national', 'regional', 'provincial', 'league', 'tournament', 'house_league']);
    assert.deepEqual(Object.values(TROPHY_LEVEL_WORDS), ['National', 'Regional', 'Provincial', 'League', 'Tournament', 'House league']);
    assert.match(MIG, /finish\s+text NOT NULL CHECK \(finish IN \('champions', 'second', 'third', 'other'\)\)/);
    assert.deepEqual([...TROPHY_FINISHES], ['champions', 'second', 'third', 'other']);
  });
  it('service role only: RLS on, nothing to anon or authenticated', () => {
    assert.match(MIG, /ALTER TABLE public\.club_trophies ENABLE ROW LEVEL SECURITY;/);
    assert.match(MIG, /REVOKE ALL ON public\.club_trophies FROM anon, authenticated;/);
    assert.match(MIG, /GRANT SELECT, INSERT, UPDATE, DELETE ON public\.club_trophies TO service_role;/);
    assert.doesNotMatch(MIG, /CREATE POLICY/);
  });
});

describe('only an owner or a club admin keeps the trophy case', () => {
  it('the one rule', () => {
    assert.equal(mayKeepTrophyCase({ role: 'owner', opensSite: true }), true);
    assert.equal(mayKeepTrophyCase({ role: 'admin', opensSite: true }), true);
    for (const role of ['manager', 'coach', 'member', 'viewer', 'treasurer', null, undefined]) {
      assert.equal(mayKeepTrophyCase({ role, opensSite: true }), false, String(role));
    }
    assert.equal(mayKeepTrophyCase({ role: 'owner', opensSite: false }), false, 'not without the site on the plan');
  });
  it('is the site writer’s rule, the same one the site editor’s door uses', () => {
    assert.match(readCode('lib/club-trophies-rules.ts'), /opensSite && mayWriteSite\(role \?\? ''\)/);
  });
  it('both of the route’s handlers go through the site editor’s WRITE door first, reading as well as writing', () => {
    const handlers = ROUTE.split(/export const (?:GET|POST) = /).slice(1);
    assert.equal(handlers.length, 2);
    for (const h of handlers) assert.match(h.slice(0, 200), /const door = await publicSiteEditor\(req, \{ write: true \}\);\s*if \(door\.error\) return door\.error;/);
  });
});

describe('who reads the trophy case (8C-1 named the one public reader; finding 7)', () => {
  it('only the desk, the coach card’s read and the public read touch the table, and only the admin route and its screens use the desk', () => {
    const touching = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')]
      .filter(f => readCode(f).includes("'club_trophies'"));
    assert.deepEqual(touching.map(f => f.replace(/\\/g, '/')).sort(),
      ['lib/club-trophies-desk.ts', 'lib/club-trophies-public.ts', 'lib/club-trophy-placings.ts']);
    // The coach card's read (mig 614): the club's own rows, the finish and nothing else, never a write.
    const placings = readCode('lib/club-trophy-placings.ts');
    assert.match(placings, /\.select\('source_event_id, finish, finish_text'\)/);
    assert.match(placings, /\.eq\('org_id', orgId\)/);
    assert.doesNotMatch(placings, /\.(insert|update|upsert|delete)\(/);
    // It returns hidden trophies too, so only the coach's question may use it.
    const readers = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')]
      .filter(f => /from '(?:@\/lib\/|\.\/)club-trophy-placings'/.test(readCode(f))).map(f => f.replace(/\\/g, '/'));
    assert.deepEqual(readers, ['lib/club-trophy-reports.ts']);
    const users = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('components', '.tsx')]
      .filter(f => /from '@\/lib\/club-trophies-desk'/.test(readCode(f)));
    for (const f of users) {
      const rel = f.replace(/\\/g, '/');
      if (rel === 'app/api/admin/trophy-case/route.ts') continue;
      assert.match(readCode(f), /import type \{[^}]*\} from '@\/lib\/club-trophies-desk'/, `${rel} imports only types`);
    }
  });
  it('the public read selects only what a visitor may see, only what is on the site, with no cache (MUSTs 2, 12, 13, 14)', () => {
    const pub = readCode('lib/club-trophies-public.ts');
    assert.match(pub, /PUBLIC_TROPHY_COLS =\s*'id, year, won_on, team_name, age_group, team_level, event_name, event_level, where_text, finish, finish_text, source';/);
    for (const banned of ['hidden_reason', 'hidden_by', 'created_by', 'confirmed_by', 'edited_by', 'names_player_confirmed', 'source_event_id',
      'source_tournament_id', 'source_division_id', 'source_league_division_id', 'fact_seen', 'rep_team_id', 'league_team_id', 'news_post_id']) {
      assert.doesNotMatch(pub, new RegExp(banned), banned);
    }
    // Every read of the table in it is the club's, and only what is on the site.
    const reads = pub.split(".from('club_trophies')").slice(1);
    assert.equal(reads.length, 4, 'the case read, the door’s two counts and the home’s one-row check');
    for (const r of reads) assert.match(r.slice(0, 260), /\.eq\('org_id', orgId\)\.eq\('state', 'on_site'\)/);
    assert.doesNotMatch(pub, /\.(insert|update|upsert|delete)\(|unstable_cache|'use cache'|revalidate/);
    // The case reads in pages: one read returns at most a thousand rows.
    assert.match(pub, /\.range\(from, from \+ PAGE - 1\)/);
  });
  it('only the trophy case page, About and the home read it, and both pages are uncached', () => {
    const readers = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')]
      .filter(f => /from '(?:@\/lib\/|\.\/)club-trophies-public'/.test(readCode(f))).map(f => f.replace(/\\/g, '/')).sort();
    assert.deepEqual(readers, ['app/[orgSlug]/about/page.tsx', 'app/[orgSlug]/trophy-case/page.tsx', 'lib/club-home-data.ts']);
    assert.match(readCode('app/[orgSlug]/trophy-case/page.tsx'), /export const dynamic = 'force-dynamic';/);
    assert.match(readCode('app/[orgSlug]/about/page.tsx'), /export const dynamic = 'force-dynamic';/);
  });
  it('no other public page names the trophy case route (its one door is About’s row)', () => {
    for (const f of [...filesUnder('app', '.tsx'), ...filesUnder('app', '.ts')]) {
      const rel = f.replace(/\\/g, '/');
      if (rel.includes('/admin/') || rel.startsWith('app/api/admin/')) continue;
      if (rel === 'app/[orgSlug]/about/page.tsx' || rel.startsWith('app/[orgSlug]/trophy-case/')) continue;
      assert.doesNotMatch(readCode(f), /club-trophies|trophy-case/, rel);
    }
  });
});

describe('the words (T20: "Trophy case", never "Championships" or "automatic")', () => {
  it('no trophy file says either', () => {
    for (const f of TROPHY_FILES) {
      const code = readCode(f);
      assert.doesNotMatch(code, /Championships/, f);
      assert.doesNotMatch(code, /['"`][^'"`]*\bautomatic(ally)?\b[^'"`]*['"`]/i, f);
    }
  });
  it('another finish shows the club’s words', () => {
    assert.equal(finishShown('other', 'Semi-finalist'), 'Semi-finalist');
    assert.equal(finishShown('champions', null), 'Champions');
  });
  it('the picked team’s copy says what is saved, and never more than it knows', () => {
    assert.equal(teamCopyHint('U13', 'AA'), 'Saved with its age group (U13) and level (AA) as they are today. A later rename won’t change this trophy.');
    assert.equal(teamCopyHint(null, 'AA'), 'Saved with its level (AA) as they are today. A later rename won’t change this trophy.');
    assert.equal(teamCopyHint(null, null), 'Saved with its name as it is today. A later rename won’t change this trophy.');
  });
});

describe('reading what the window sent', () => {
  const ev = (o: Record<string, unknown>) => readEventPart({ year: 2026, event: 'Halton Fall Classic', eventLevel: 'tournament', ...o }, '2026-12-07');
  it('the event: a year, words, one of the six levels; where is optional', () => {
    assert.deepEqual(ev({}), { ok: true, value: { year: 2026, wonOn: null, event: 'Halton Fall Classic', eventLevel: 'tournament', where: null } });
    assert.deepEqual(ev({ year: 1899 }), { ok: false, code: 'bad', field: 'year' });
    assert.deepEqual(ev({ year: 2028 }), { ok: false, code: 'bad', field: 'year' });
    assert.deepEqual(ev({ event: '   ' }), { ok: false, code: 'missing', field: 'event' });
    assert.deepEqual(ev({ eventLevel: 'state' }), { ok: false, code: 'bad', field: 'eventLevel' });
    assert.deepEqual(ev({ where: 'x'.repeat(121) }), { ok: false, code: 'too_long', field: 'where' });
    assert.equal((ev({ event: '  Halton   Fall  Classic ' }) as { value: { event: string } }).value.event, 'Halton Fall Classic');
  });
  it('a typed year arrives as text; an empty one is missing', () => {
    assert.equal((ev({ year: '2019' }) as { value: { year: number } }).value.year, 2019);
    assert.equal((ev({ year: '2027' }) as { ok: boolean }).ok, true, 'next year: a season named for the year it ends');
    assert.deepEqual(ev({ year: '' }), { ok: false, code: 'missing', field: 'year' });
    assert.deepEqual(ev({ year: '26' }), { ok: false, code: 'bad', field: 'year' });
  });
  it('the day it was won is optional, real, not ahead of today, and near its year', () => {
    const day = (wonOn: unknown, year = 2026) => ev({ year, wonOn });
    assert.equal((day('') as { value: { wonOn: null } }).value.wonOn, null);
    assert.equal((day('2025-12-20') as { value: { wonOn: string } }).value.wonOn, '2025-12-20');
    assert.equal((day('2026-12-07') as { ok: boolean }).ok, true, 'today');
    assert.deepEqual(day('2026-02-30'), { ok: false, code: 'bad', field: 'wonOn' });
    assert.deepEqual(day(20260801), { ok: false, code: 'bad', field: 'wonOn' });
    assert.deepEqual(day('2026-12-08'), { ok: false, code: 'future', field: 'wonOn' });
    assert.deepEqual(day('2024-08-01'), { ok: false, code: 'off_year', field: 'wonOn' });
    assert.equal((day('2025-12-31', 2024) as { ok: boolean }).ok, true, 'the year after');
    assert.deepEqual(day('2026-01-01', 2024), { ok: false, code: 'off_year', field: 'wonOn' }, 'two years after');
  });
  it('the date field offers the same days the save takes, and the database holds the year rule', () => {
    assert.deepEqual(trophyDayBounds('2019', '2026-12-07'), { min: '2018-01-01', max: '2020-12-31' });
    assert.deepEqual(trophyDayBounds('2026', '2026-12-07'), { min: '2025-01-01', max: '2026-12-07' });
    assert.deepEqual(trophyDayBounds('20', '2026-12-07'), { max: '2026-12-07' });
    assert.match(MIG_DAY, /ADD COLUMN IF NOT EXISTS won_on date;/);
    assert.match(MIG_DAY, /CHECK \(won_on IS NULL OR EXTRACT\(YEAR FROM won_on\) BETWEEN year - 1 AND year \+ 1\)/);
  });
  it('a date the box could not read stops the save, in both windows (they are not forms)', () => {
    const windows = readCode('components/admin/kit/club/trophies/TrophyWindows.tsx');
    assert.equal([...windows.matchAll(/const unread = unreadDate\(dayBox\);\s*if \(unread\) \{ setError\(unread\); return; \}/g)].length, 2);
    assert.match(windows, /assumeYear=\{season \?\? undefined\}/);
  });
  it('the finish: another finish needs words, and the rest drop any', () => {
    assert.deepEqual(readFinishPart({ finish: 'second', finishText: 'ignored' }), { ok: true, value: { finish: 'second', finishText: null } });
    assert.deepEqual(readFinishPart({ finish: 'other' }), { ok: false, code: 'missing', field: 'finishText' });
    assert.deepEqual(readFinishPart({ finish: 'other', finishText: 'Semi-finalist' }), { ok: true, value: { finish: 'other', finishText: 'Semi-finalist' } });
    assert.deepEqual(readFinishPart({}), { ok: false, code: 'missing', field: 'finish' });
  });
  it('a typed team needs a name; age group and level are optional', () => {
    assert.deepEqual(readTypedTeam({ teamName: 'Milton Bats', ageGroup: '', teamLevel: 'AA' }), { ok: true, value: { teamName: 'Milton Bats', ageGroup: null, teamLevel: 'AA' } });
    assert.deepEqual(readTypedTeam({}), { ok: false, code: 'missing', field: 'team' });
  });
  it('the window’s first year is the database’s own floor, so the two never disagree', () => {
    const dbFloor = Number(/year\s+integer NOT NULL CHECK \(year BETWEEN (\d{4}) AND/.exec(MIG)?.[1]);
    assert.equal(TROPHY_FIRST_YEAR, dbFloor);
  });
  it('a stray control character from a paste reads as a space (the database refuses a NUL outright)', () => {
    assert.equal(cleanText(`Halton${String.fromCharCode(0)}Fall${String.fromCharCode(7)} Classic`, 120), 'Halton Fall Classic');
  });
});

describe('every word a trophy holds is asked about (/review, 2026-12-06)', () => {
  it('a typed team’s age group and level are name-checked, and a picked team’s copy once it is changed', () => {
    const words = functionBody(DESK, 'teamWords');
    for (const field of ['team', 'age', 'teamLevel']) assert.match(words, new RegExp(`\\{ ${field}: t\\.`), field);
    assert.match(words, /!was\?\.rep_team_id \|\| now !== before/);
    assert.match(functionBody(DESK, 'saveTrophy'), /teamFields = teamWords\(typed\.value, existing\)/);
    assert.match(functionBody(DESK, 'saveSeveral'), /\.\.\.\(r\.typed \? teamWords\(r\) : \{\}\)/);
  });
  it('Put back asks about every word, a picked team’s saved copy too', () => {
    assert.match(functionBody(DESK, 'putTrophyBack'), /fields: \{ team: row\.team_name, age: row\.age_group, teamLevel: row\.team_level, event: row\.event_name,/);
  });
  it('Add several refuses more teams than one save takes, never cutting the list short, and says which row a refusal means', () => {
    const several = functionBody(DESK, 'saveSeveral');
    assert.doesNotMatch(several, /\.slice\(/);
    assert.match(several, /if \(given\.length > SEVERAL_MAX\) return \{ ok: false, code: 'bad', field: 'teams' \};/);
    assert.match(several, /return \{ \.\.\.typed, row \};/);
    assert.match(several, /return \{ \.\.\.fin, row \};/);
  });
});

describe('the list’s one order and its filters (T3, T4, T6; no team ranked against another, T7)', () => {
  const row = (o: Partial<TrophyListRow>): TrophyListRow => ({
    id: Math.random().toString(36), year: 2026, wonOn: null, teamName: 'Bats', ageGroup: 'U13', teamLevel: 'AA', event: 'Classic',
    eventLevel: 'tournament', finish: 'champions', finishText: null, where: null, ...o,
  });
  it('newest season, then level in T3’s order, then finish, then age group with its numbers in order', () => {
    const rows = [
      row({ id: 'a', year: 2025, eventLevel: 'national' }),
      row({ id: 'b', eventLevel: 'tournament', finish: 'second' }),
      row({ id: 'c', eventLevel: 'provincial' }),
      row({ id: 'd', eventLevel: 'tournament', finish: 'champions', ageGroup: 'U13' }),
      row({ id: 'e', eventLevel: 'tournament', finish: 'champions', ageGroup: 'U9' }),
      row({ id: 'f', eventLevel: 'house_league', finish: 'other', finishText: 'Fourth' }),
    ];
    assert.deepEqual([...rows].sort(compareTrophies).map(r => r.id), ['c', 'e', 'd', 'b', 'f', 'a']);
  });
  it('filters by season, level, finish and words', () => {
    const rows = [row({ id: 'a', year: 2025 }), row({ id: 'b', finish: 'third' }), row({ id: 'c', eventLevel: 'league', event: 'Halton League' })];
    const all = { season: 'all' as const, level: 'all' as const, finish: 'all' as const, q: '' };
    assert.deepEqual(filterTrophies(rows, { ...all, season: 2026 }).map(r => r.id).sort(), ['b', 'c']);
    assert.deepEqual(filterTrophies(rows, { ...all, level: 'league' }).map(r => r.id), ['c']);
    assert.deepEqual(filterTrophies(rows, { ...all, finish: 'third' }).map(r => r.id), ['b']);
    assert.deepEqual(filterTrophies(rows, { ...all, q: 'halton lea' }).map(r => r.id), ['c']);
  });
  it('the season picker holds this year and every year in the case, newest first', () => {
    assert.deepEqual(trophySeasons([{ year: 2019 }, { year: 2024 }, { year: 2019 }], 2026), [2026, 2024, 2019]);
  });
  it('a thousand rows filter without trouble', () => {
    const many = Array.from({ length: 1000 }, (_, i) => row({ id: String(i), year: 2017 + (i % 10), teamName: `Team ${i}` }));
    const t0 = Date.now();
    const out = filterTrophies(many, { season: 2026, level: 'all', finish: 'all', q: 'team 9' });
    assert.ok(out.length > 0);
    assert.ok(Date.now() - t0 < 500);
  });
});

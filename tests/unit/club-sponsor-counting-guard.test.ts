import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import {
  isRobotAgent, oncePerPage, parseSponsorNote, sponsorNoteBody, sponsorPageKey, SPONSOR_COUNT_KINDS, SPONSOR_NOTE_MAX_CHARS,
  type SponsorNote,
} from '../../lib/club-sponsor-counting.ts';
import { readCode, readSource, valueReachableFrom } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SPONSOR COUNTING, THE DATABASE AND ROUTE HALF (Club Website Enhancements Stage 5, Session 5A; plan §7 "Stage 5 asks
 * S1–S18, RULED 2026-12-03"; build prompt CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md; /legal SPONSOR_VISIT_COUNTING.md).
 *
 * ⚖ NOTHING ABOUT A VISITOR IS STORED, LOGGED OR SENT ONWARD. The privacy sentence (5B) promises it, so the build holds:
 *   · the tally has exactly its seven columns and no visitor column of any kind;
 *   · the counting route, and everything it loads, reads no cookie, no session and no address header;
 *   · it never uses the no-login link limiter (it keys on a hash of the visitor's address);
 *   · it writes no log line, and always answers 204;
 *   · three kinds, never a fourth (S2); the day is the database's Toronto day; the write is awaited (after() drops on
 *     Amplify).
 * What the function credits (fan-out, one click, ended/unknown/other club = nothing, the Toronto day, cascade on delete)
 * was proven by /db's rolled-back dry run on dev before 591 was applied; the SQL's own rules are pinned below so a later
 * edit cannot quietly drop one.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const MIGRATION = readdirSync(path.join(import.meta.dirname, '..', '..', 'supabase', 'migrations')).find(f => f.startsWith('591_'))!;
const SQL = readSource(`supabase/migrations/${MIGRATION}`).toLowerCase();
const ROUTE = 'app/api/public/sponsor-count/route.ts';
const NOTE = 'lib/club-sponsor-counting.ts';

const tableBody = (name: string): string => {
  const at = SQL.indexOf(`create table if not exists public.${name} (`);
  assert.ok(at >= 0, `591 creates ${name}`);
  return SQL.slice(at, SQL.indexOf(');', at));
};
const columnsOf = (body: string): string[] =>
  body.split('\n').slice(1).map(l => l.trim()).filter(l => l && !l.startsWith('constraint') && !l.startsWith('--'))
    .map(l => l.split(/\s+/)[0]);

describe('the tally keeps nothing about a visitor', () => {
  it('club_sponsor_counts has exactly its seven columns', () => {
    assert.deepEqual(columnsOf(tableBody('club_sponsor_counts')).sort(),
      ['day', 'kind', 'n', 'org_id', 'sponsor_id', 'surface', 'target_id']);
  });
  it('club_sponsor_counting has exactly the club and the day', () => {
    assert.deepEqual(columnsOf(tableBody('club_sponsor_counting')).sort(), ['began_on', 'org_id']);
  });
  it('no column anywhere in 591 names a visitor', () => {
    for (const body of [tableBody('club_sponsor_counts'), tableBody('club_sponsor_counting')]) {
      assert.doesNotMatch(body, /\b(ip|address|cookie|user_agent|agent|device|browser|referr?er|session|user_id|visitor|account|hash|fingerprint|time|at)\b\s+(text|uuid|inet|timestamptz|timestamp|bigint|integer)/);
    }
  });
  it('three kinds, never a fourth (S2), and only the four surfaces of Pass 1 (no event until 5D)', () => {
    assert.match(SQL, /kind\s+text\s+not null check \(kind in \('open', 'seen', 'click'\)\)/);
    assert.deepEqual([...SPONSOR_COUNT_KINDS], ['open', 'seen', 'click']);
    assert.match(SQL, /surface in \('home', 'about', 'division', 'tournament'\)\)/);
    assert.doesNotMatch(SQL, /'event'/);
  });
  it('one row per sponsor, page, day and kind, a null target not duplicating', () => {
    assert.match(SQL, /unique nulls not distinct \(sponsor_id, surface, target_id, day, kind\)/);
    assert.match(SQL, /on conflict \(sponsor_id, surface, target_id, day, kind\) do update set n = club_sponsor_counts\.n \+ 1/);
  });
  it('deleted with the sponsor and with the organization', () => {
    const t = tableBody('club_sponsor_counts');
    assert.match(t, /sponsor_id\s+uuid\s+not null references public\.club_sponsors\(id\) on delete cascade/);
    assert.match(t, /org_id\s+uuid\s+not null references public\.organizations\(id\) on delete cascade/);
    assert.match(tableBody('club_sponsor_counting'), /references public\.organizations\(id\) on delete cascade/);
  });
  it('the server reads it; only the function writes it; the browser never reaches it', () => {
    for (const t of ['club_sponsor_counts', 'club_sponsor_counting']) {
      assert.match(SQL, new RegExp(`alter table public\\.${t} enable row level security`));
      assert.match(SQL, new RegExp(`revoke all on public\\.${t} from public, anon, authenticated, service_role`));
      assert.match(SQL, new RegExp(`grant select on public\\.${t} to service_role`));
      assert.doesNotMatch(SQL, new RegExp(`grant (insert|update|delete|all)[^;]*on public\\.${t}`));
    }
    assert.match(SQL, /language plpgsql security definer set search_path = public, pg_temp/);
    assert.match(SQL, /revoke all on function public\.club_sponsor_count\([^)]*\) from public, anon, authenticated/);
    assert.match(SQL, /grant execute on function public\.club_sponsor_count\([^)]*\) to service_role/);
  });
  it('the day is stamped by the database, in Toronto', () => {
    assert.match(SQL, /v_today date := \(now\(\) at time zone 'america\/toronto'\)::date/);
  });
  it('a place shows through its last day (placeShowing), and the strips hold their 20', () => {
    assert.equal((SQL.match(/\(p\.ends_on is null or v_today <= p\.ends_on\)/g) ?? []).length, 4, 'home, about, division, tournament');
    assert.equal((SQL.match(/limit 20\) x/g) ?? []).length, 2, 'home and tournament strips');
    assert.match(SQL, /p\.kind <> 'tournament' or coalesce\(p_tournaments_show, false\)/);
  });
  it('a click credits only the sponsor pressed, and only while it shows there', () => {
    assert.match(SQL, /if v_ids is null or not \(p_sponsor = any\(v_ids\)\) then return 0; end if;\s+v_ids := array\[p_sponsor\];/);
  });
  it('counting began = the first note that credited anyone, never a guess', () => {
    const tail = SQL.slice(SQL.indexOf('if v_ids is null or cardinality(v_ids) = 0 then return 0;'));
    assert.match(tail, /insert into club_sponsor_counting \(org_id, began_on\) values \(p_org, v_today\) on conflict \(org_id\) do nothing/);
  });
  it('no ceiling (owner 2026-12-03)', () => {
    assert.doesNotMatch(SQL, /least\(|n < \d+|where club_sponsor_counts\.n/);
  });
});

describe('the counting route reads nothing about the visitor', () => {
  const route = readCode(ROUTE);
  const loaded = [...valueReachableFrom(ROUTE)];

  it('reads no cookie, session or address header — at any depth', () => {
    // The one exception, by name: lib/db.ts loads the BROWSER client for its client-side reads, and on the server its
    // `readClient` always answers the service-role client (pinned here), so the route never runs it.
    assert.match(readCode('lib/db.ts'), /return options\.admin \|\| typeof window === 'undefined' \? supabaseAdmin : supabase;/);
    for (const f of loaded.filter(x => x !== 'lib/supabase-browser.ts')) {
      const code = readCode(f);
      assert.doesNotMatch(code, /from ['"]next\/headers['"]|\bcookies\(\)|@supabase\/ssr|supabase-server|getUser\(|getSession\(/, `${f}, loaded by the counting route`);
    }
    assert.doesNotMatch(route, /x-forwarded-for|x-real-ip|cf-connecting-ip|true-client-ip|['"]forwarded['"]|['"]cookie['"]|referer|\.ip\b|\bip:/i);
  });
  it('the only headers it reads are the browser type (the robot test) and the body\'s size (refused unread when too big)', () => {
    assert.deepEqual([...route.matchAll(/headers\.get\(\s*['"]([^'"]+)['"]/g)].map(m => m[1]), ['user-agent', 'content-length']);
    assert.ok(route.indexOf("'content-length'") < route.indexOf('req.text()'), 'the size is asked before the body is read');
  });
  it('never uses the no-login link limiter (it keys on the visitor\'s address)', () => {
    assert.ok(!loaded.some(f => /no-login-token/.test(f)), 'lib/no-login-token.ts is not loaded');
    assert.doesNotMatch(route, /no-login-token|rateLimit|limiter/i);
  });
  it('writes no log line, and the error report carries the route alone', () => {
    assert.doesNotMatch(route, /console\./);
    const report = route.slice(route.indexOf('captureError(err'), route.indexOf(');', route.indexOf('captureError(err')));
    assert.doesNotMatch(report, /\b(ip|userAgent|org|user|ctx|requestContext)\s*:/);
  });
  it('always answers 204; every other method 405 with no body', () => {
    assert.match(route, /const DONE = \(\) => new Response\(null, \{ status: 204 \}\)/);
    assert.doesNotMatch(route, /status: (?!204|405)\d{3}|NextResponse\.json/);
    assert.deepEqual([...route.matchAll(/export const (\w+)/g)].map(m => m[1]).sort(), ['OPTIONS', 'POST']);
    assert.match(route, /export const OPTIONS = \(\) => new Response\(null, \{ status: 405 \}\)/);
  });
  it('awaits the write before answering (after() drops on Amplify)', () => {
    assert.match(route, /await supabaseAdmin\.rpc\('club_sponsor_count'/);
    assert.doesNotMatch(route, /\bafter\(|waitUntil/);
  });
  it('the note is the one shape the helpers define', () => {
    assert.match(route, /parseSponsorNote\(await req\.text\(\)\)/);
    assert.match(route, /isRobotAgent\(req\.headers\.get\('user-agent'\)\)/);
  });
});

describe('the note', () => {
  const ORG = 'lakeshore-lynx';
  const T = '0b1c2d3e-4f50-4617-8899-aabbccddeeff';
  const S = '11111111-2222-4333-8444-555555555555';
  const round = (n: SponsorNote) => parseSponsorNote(sponsorNoteBody(n));

  it('round-trips every surface and kind', () => {
    for (const n of [
      { org: ORG, surface: 'home', target: null, kind: 'open', sponsor: null },
      { org: ORG, surface: 'about', target: null, kind: 'seen', sponsor: null },
      { org: ORG, surface: 'division', target: T, kind: 'open', sponsor: null },
      { org: ORG, surface: 'tournament', target: T, kind: 'click', sponsor: S },
      { org: ORG, surface: 'event', target: T, kind: 'seen', sponsor: null },
    ] as SponsorNote[]) assert.deepEqual(round(n), n);
  });
  it('carries only the club, the page, the kind and a click\'s sponsor', () => {
    assert.deepEqual(Object.keys(JSON.parse(sponsorNoteBody({ org: ORG, surface: 'division', target: T, kind: 'click', sponsor: S }))).sort(),
      ['kind', 'org', 'sponsor', 'surface', 'target']);
    assert.deepEqual(Object.keys(JSON.parse(sponsorNoteBody({ org: ORG, surface: 'home', target: null, kind: 'open', sponsor: S }))).sort(),
      ['kind', 'org', 'surface'], 'an open never names a sponsor');
  });
  it('refuses anything malformed', () => {
    const bad = [
      '', 'nope', '[]', 'null', '{}',
      JSON.stringify({ org: ORG, surface: 'home', kind: 'view' }),
      JSON.stringify({ org: ORG, surface: 'team', kind: 'open', target: T }),
      JSON.stringify({ org: ORG, surface: 'event', kind: 'open' }),
      JSON.stringify({ org: ORG, surface: 'event', kind: 'open', target: 'not-a-uuid' }),
      JSON.stringify({ org: ORG, surface: 'home', kind: 'open', target: T }),
      JSON.stringify({ org: ORG, surface: 'division', kind: 'open' }),
      JSON.stringify({ org: ORG, surface: 'division', kind: 'open', target: 'not-a-uuid' }),
      JSON.stringify({ org: ORG, surface: 'home', kind: 'click' }),
      JSON.stringify({ org: ORG, surface: 'home', kind: 'click', sponsor: 'x' }),
      JSON.stringify({ org: ORG, surface: 'home', kind: 'open', sponsor: S }),
      JSON.stringify({ org: 'Not A Slug!', surface: 'home', kind: 'open' }),
      JSON.stringify({ org: ORG, surface: 'home', kind: 'open', pad: 'x'.repeat(SPONSOR_NOTE_MAX_CHARS) }),
    ];
    for (const b of bad) assert.equal(parseSponsorNote(b), null, b.slice(0, 80));
  });
  it('takes every address a club can save, even one ending in a hyphen (/review 5B)', () => {
    for (const org of ['club-', '-club', 'a', 'x'.repeat(100)]) {
      assert.equal(parseSponsorNote(JSON.stringify({ org, surface: 'home', kind: 'open' }))?.org, org, org);
    }
    assert.equal(parseSponsorNote(JSON.stringify({ org: 'x'.repeat(101), surface: 'home', kind: 'open' })), null);
  });
  it('ignores a field it does not know, and keeps none of it', () => {
    assert.deepEqual(parseSponsorNote(JSON.stringify({ org: ORG, surface: 'home', kind: 'open', ip: '1.2.3.4' })),
      { org: ORG, surface: 'home', target: null, kind: 'open', sponsor: null });
  });
});

describe('an open and "seen" once per page load', () => {
  const home = sponsorPageKey({ org: 'lakeshore-lynx', surface: 'home', target: null });
  const divA = sponsorPageKey({ org: 'lakeshore-lynx', surface: 'division', target: '0b1c2d3e-4f50-4617-8899-aabbccddeeff' });
  const divB = sponsorPageKey({ org: 'lakeshore-lynx', surface: 'division', target: '11111111-2222-4333-8444-555555555555' });
  it('opens once for a page, however often the effect runs (strict mode runs it twice)', () => {
    const gate = oncePerPage();
    assert.deepEqual([gate(home), gate(home), gate(home)], [true, false, false]);
  });
  it('a client navigation to another division is another page load', () => {
    const gate = oncePerPage();
    assert.deepEqual([gate(divA), gate(divA), gate(divB), gate(divA)], [true, false, true, true]);
  });
  it('a new mount is a new page load', () => {
    const a = oncePerPage(); a(home);
    assert.equal(oncePerPage()(home), true);
  });
});

describe('the robot test', () => {
  const browsers = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:133.0) Gecko/20100101 Firefox/133.0',
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]',
    'Mozilla/5.0 (Linux; Android 13; CUBOT X50 Build/TP1A.220624.014) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  ];
  const robots = [
    null, '', 'curl/8.4.0', 'python-requests/2.31',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'WhatsApp/2.23.20.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; LinkedInBot/1.0)',
  ];
  it('lets a family\'s browser through', () => { for (const ua of browsers) assert.equal(isRobotAgent(ua), false, ua); });
  it('drops robots, link previews and scripts', () => { for (const ua of robots) assert.equal(isRobotAgent(ua), true, String(ua)); });
});

describe('the helpers stay client-safe and React-free', () => {
  it('imports nothing', () => {
    assert.doesNotMatch(readCode(NOTE), /^\s*import\s/m);
  });
});

// Club Website Stage 4, Session 4C: the public places (Pass 2). The rules proved alone, then the guard tests, the public half
// (build prompt Session 4C step 8): what a visitor's page may and may not do, held to the source so a later edit can't
// quietly undo it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { newsDoorOf } from '../../lib/club-news-rules.ts';
import { NEWS_COUNT_FROM, newsDay, newsRowCaption, newsShareDescription } from '../../lib/club-news-words.ts';
import { shortcutEnded } from '../../lib/club-site-home.ts';
import { comingUpWhen } from '../../lib/club-events.ts';
import { openNowTryoutSeasonIds } from '../../lib/club-open-now.ts';
import { orgSectionsFor } from '../../lib/org-public-sections.ts';
import { clubHomeSectionsFor } from '../../lib/club-site-sections.ts';
import { teamPageParts } from '../../lib/club-team-page.ts';
import { readCode } from './_source-code.ts';

const ORG = 'app/[orgSlug]';
const PUBLIC_NEWS = [
  `${ORG}/news/page.tsx`, `${ORG}/news/[postId]/page.tsx`, 'components/public/ClubNewsParts.tsx', 'lib/club-news-door.ts',
];

// ── The rules ────────────────────────────────────────────────────────────────────────────────────────────────────────

const tourney = (over: Partial<Parameters<typeof newsDoorOf>[0][number]> = {}) => ({
  name: 'Spring Classic', slug: 'spring-classic', status: 'active', startDate: '2026-12-05', endDate: '2026-12-06',
  championsCrownedAt: null, playLeftAfterCrown: false, publicHiddenPages: [], settings: {},
  ...over,
}) as Parameters<typeof newsDoorOf>[0][number];

describe('the tournament door reads the dates, never the running mark (N4)', () => {
  it('shows only while today is inside its dates, opening its News page', () => {
    assert.equal(newsDoorOf([tourney()], '2026-12-04'), null, 'the day before: no door');
    assert.deepEqual(newsDoorOf([tourney()], '2026-12-05'), { name: 'Spring Classic', path: '/spring-classic/news' });
    assert.deepEqual(newsDoorOf([tourney()], '2026-12-06')?.path, '/spring-classic/news');
    assert.equal(newsDoorOf([tourney()], '2026-12-07'), null, 'the day after: gone, though it is still marked running');
  });
  it('a draft, a completed or a crowned one has no door; a hidden News page opens the Overview', () => {
    assert.equal(newsDoorOf([tourney({ status: 'draft' })], '2026-12-05'), null);
    assert.equal(newsDoorOf([tourney({ status: 'completed' })], '2026-12-05'), null);
    assert.equal(newsDoorOf([tourney({ championsCrownedAt: '2026-12-05T20:00:00Z' })], '2026-12-05'), null);
    assert.equal(newsDoorOf([tourney({ publicHiddenPages: ['news'] })], '2026-12-05')?.path, '/spring-classic');
  });
});

describe('the short addresses stop after the last day (owner 2026-12-02)', () => {
  it('forward before and during, not after', () => {
    assert.equal(shortcutEnded({ startDate: '2026-12-05', endDate: '2026-12-06' }, '2026-11-20'), false, 'a QR code works before day one');
    assert.equal(shortcutEnded({ startDate: '2026-12-05', endDate: '2026-12-06' }, '2026-12-06'), false);
    assert.equal(shortcutEnded({ startDate: '2026-12-05', endDate: '2026-12-06' }, '2026-12-07'), true);
    assert.equal(shortcutEnded({ startDate: '2026-12-05', endDate: null }, '2026-12-06'), true, 'a one-day event ends with its day');
    assert.equal(shortcutEnded({ startDate: null, endDate: null }, '2026-12-06'), false, 'no dates: the mark decides, as before');
  });
});

describe('the words a visitor reads', () => {
  it('a post is dated "Sat, Nov 28"; another year says its year', () => {
    assert.equal(newsDay('2026-11-28', '2026-12-02'), 'Sat, Nov 28');
    assert.equal(newsDay('2025-11-28', '2026-01-10'), 'Fri, Nov 28, 2025');
  });
  it('"4 photos" only when two or more show (a held photo never reaches the count: the caller passes the showing ones)', () => {
    assert.equal(NEWS_COUNT_FROM, 2);
    assert.equal(newsRowCaption('2026-11-28', '2026-12-02', 0), 'Sat, Nov 28');
    assert.equal(newsRowCaption('2026-11-28', '2026-12-02', 1), 'Sat, Nov 28');
    assert.equal(newsRowCaption('2026-11-28', '2026-12-02', 4), 'Sat, Nov 28 · 4 photos');
  });
  it('a link preview’s description is fixed words, never the post’s own', () => {
    assert.equal(newsShareDescription('Kestrel Bay'), 'News from Kestrel Bay.');
  });
  it('a Coming up row reads its day, time and place', () => {
    const e = { startsOn: '2026-12-13', endsOn: '2026-12-13', allDay: false, startTime: '18:00', location: 'Harbourview Hall' };
    assert.equal(comingUpWhen(e), 'Sun, Dec 13, 6:00 p.m., Harbourview Hall');
    assert.equal(comingUpWhen({ ...e, allDay: true, startTime: null }), 'Sun, Dec 13, Harbourview Hall');
    assert.equal(comingUpWhen({ ...e, endsOn: '2026-12-14', location: ' ' }), 'Dec 13–14, 6:00 p.m.');
  });
});

describe('where News stands', () => {
  it('the News tab is second, after Home, whatever the club’s order; absent when there is nothing (N3)', () => {
    const keys = (news: boolean) => orgSectionsFor({ league: true, tournaments: true, teams: true, news }, ['tournaments', 'league', 'teams']).map(s => s.key);
    assert.deepEqual(keys(true), ['', 'news', 'tournaments', 'league', 'teams']);
    assert.deepEqual(keys(false), ['', 'tournaments', 'league', 'teams']);
  });
  it('the home’s News part is third, under Open now and the games part, fixed (A1, A2)', () => {
    const order = clubHomeSectionsFor({ openNow: 1, games: true, news: true, teams: 2, league: true, tournaments: 1, about: true }, { order: null, hidden: null },
      { teams: true, league: true, tournaments: true, archives: true, about: true } as Parameters<typeof clubHomeSectionsFor>[2]);
    assert.deepEqual(order.slice(0, 3), ['openNow', 'games', 'news']);
    assert.ok(!clubHomeSectionsFor({ openNow: 0, news: false, teams: 0, league: false, tournaments: 0, about: false }, { order: null, hidden: null },
      { teams: true, league: true, tournaments: true, archives: true, about: true } as Parameters<typeof clubHomeSectionsFor>[2]).includes('news'));
  });
  it('a team’s News card comes after its schedule (tab 10), absent with no post', () => {
    assert.deepEqual(teamPageParts({ archived: false, tryoutOpen: true, schedule: true, about: true, news: true }),
      ['tryoutDoor', 'schedule', 'news', 'about']);
    assert.ok(!teamPageParts({ archived: false, tryoutOpen: true, schedule: true, about: true }).includes('news'));
  });
  it('never both: the tryout seasons Open now shows are the ones News leaves out (N2)', () => {
    const team = (id: string, state: string) => ({ season: { id }, standing: { state } }) as unknown as Parameters<typeof openNowTryoutSeasonIds>[0][number];
    assert.deepEqual([...openNowTryoutSeasonIds([team('s1', 'open')])], ['s1']);
    assert.deepEqual([...openNowTryoutSeasonIds([team('s1', 'open'), team('s2', 'notOpenYet')])].sort(), ['s1', 's2']);
    assert.deepEqual([...openNowTryoutSeasonIds([team('s1', 'closed')])], []);
  });
});

// ── The guard tests, the public half ─────────────────────────────────────────────────────────────────────────────────

describe('every public place reads posts only through the one checked read', () => {
  it('no public News file touches the tables, storage or a signed link', () => {
    for (const f of [...PUBLIC_NEWS, 'lib/club-home-data.ts', `${ORG}/teams/[teamSlug]/page.tsx`]) {
      assert.doesNotMatch(readCode(f), /from\(['"]news_posts|from\(['"]photo_placements|supabaseAdmin|storage\.from|createSignedUrl|getPublicUrl/, f);
    }
  });
  it('the home, the News page and a team page read readClubNews; a post page reads readClubNewsPost', () => {
    assert.match(readCode('lib/club-home-data.ts'), /readClubNews\(org, today, href\)/);
    assert.match(readCode(`${ORG}/news/page.tsx`), /readClubNews\(org, today, href\)/);
    assert.match(readCode(`${ORG}/teams/[teamSlug]/page.tsx`), /readClubNews\(org, today, href\)/);
    assert.match(readCode(`${ORG}/news/[postId]/page.tsx`), /readClubNewsPost\(/);
  });
  it('a post page’s read is the cached core and the fresh photo rule, like readClubNews', () => {
    const src = readCode('lib/club-news-server.ts');
    const body = src.slice(src.indexOf('export async function readClubNewsPost'), src.indexOf('export async function newsPostTitles'));
    assert.match(body, /cachedNewsCore\(org, today\)/);
    assert.match(body, /postPhotosShowing\(org\.id, \[up\.id\]\)/);
    assert.match(body, /r\.posted_at !== null/, 'only a post that went up reads "no longer on the site"');
  });
  it('a post page asks the database about a post the cached copy lacks, so "View it" right after "Posted" is never "not found"', () => {
    const src = readCode('lib/club-news-server.ts');
    const body = src.slice(src.indexOf('export async function readClubNewsPost'), src.indexOf('export async function newsPostTitles'));
    assert.match(body, /\.from\('news_posts'\)\.select\('id'\)[\s\S]*\.eq\('state', 'on_site'\)/, 'one small check of this post, on this club, on the site');
    assert.match(body, /core = await readNewsCore\(org, today\)/, 'a post that is on the site reads the News fresh, once');
  });
  it('the home leaves out what Open now shows (N2)', () => {
    const src = readCode('lib/club-home-data.ts');
    assert.match(src, /openNowTryoutSeasonIds: openNowTryoutSeasonIds\(clubTryouts\.teams\)/);
    assert.match(src, /openNowEventIds: new Set\(openEvents\.map\(e => e\.id\)\)/);
  });
});

describe('no post photo outside the checked address', () => {
  it('a post photo is drawn only through photoSrc with a plain <img>, never the image optimizer', () => {
    for (const f of PUBLIC_NEWS) assert.doesNotMatch(readCode(f), /next\/image/, f);
    assert.match(readCode('components/public/ClubNewsParts.tsx'), /src=\{photoSrc\(first\.photoId\)\}/);
    assert.match(readCode(`${ORG}/news/[postId]/page.tsx`), /src=\{photoSrc\(ph\.photoId\)\}/);
  });
  it('a post page’s link preview is the club’s card with fixed words: no photo, never indexed', () => {
    const src = readCode(`${ORG}/news/[postId]/page.tsx`);
    const meta = src.slice(src.indexOf('export async function generateMetadata'), src.indexOf('export default'));
    assert.doesNotMatch(meta, /photo|card:/i, 'no photo and no card of its own: the club’s share card');
    assert.match(meta, /description: newsShareDescription\(club\.name\)/);
    assert.match(meta, /robots: \{ index: false/);
  });
  it('no News page has its own share image, feed or sitemap entry', () => {
    for (const f of ['opengraph-image.tsx', 'twitter-image.tsx', 'feed.xml/route.ts', 'rss.xml/route.ts']) {
      for (const dir of [`${ORG}/news`, `${ORG}/news/[postId]`]) {
        assert.throws(() => readCode(`${dir}/${f}`), Error, `${dir}/${f} must not exist`);
      }
    }
    assert.doesNotMatch(readCode('app/sitemap.ts'), /news_posts|readClubNews|\/news\//);
  });
});

describe('nothing from Meta; nothing to share, like or follow', () => {
  it('the club’s own Instagram or Facebook post is a plain link with fixed words', () => {
    const src = readCode(`${ORG}/news/[postId]/page.tsx`);
    assert.match(src, /<a href=\{post\.link\.url\}[^>]*rel="noopener noreferrer">\{post\.link\.text\}/);
    for (const f of PUBLIC_NEWS) {
      assert.doesNotMatch(readCode(f), /<iframe|<script[^>]*src=|instagram\.com\/embed|connect\.facebook|fbq\(|navigator\.share/i, f);
    }
  });
  it('a card is one door: no link inside it', () => {
    const src = readCode('components/public/ClubNewsParts.tsx');
    const card = src.slice(src.indexOf('export function NewsPostCard'));
    assert.equal((card.match(/<(Link|a)\b/g) ?? []).length, 1);
  });
});

describe('a down club post reopens as a draft (owner 2026-12-02, Q-C; mig 587)', () => {
  const MIG = readCode('supabase/migrations/587_a_down_club_post_reopens_as_a_draft.sql');
  it('the table lets only a club post the club took down back to a draft', () => {
    assert.match(MIG, /NOT \(OLD\.kind = 'club' AND OLD\.state = 'taken_down' AND OLD\.taken_down_reason = 'club'\)/);
    assert.match(MIG, /who put a post up, and the day, never move/, 'the first day stays a rule');
  });
  it('reopen brings back only the photos that left with the post (put back’s own test)', () => {
    assert.match(MIG, /ph\.taken_down_source = 'post'\s+AND NOT EXISTS/);
    assert.match(MIG, /REVOKE ALL ON FUNCTION public\.news_post_reopen\(uuid, uuid\) FROM PUBLIC, anon, authenticated/);
  });
  it('the desk offers Edit it only there, and posting the draft again keeps its first day', () => {
    const desk = readCode('lib/club-news-desk.ts');
    assert.match(desk, /canReopen: row\.kind === 'club' && row\.state === 'taken_down' && row\.taken_down_reason === 'club'/);
    assert.match(desk, /existing\?\.posted_at \? \{ state: 'on_site' \}/);
    assert.match(readCode('app/api/admin/news/route.ts'), /case 'reopen': result = await reopenDeskPost\(ctx\.org, userId, body\.postId\)/);
  });
});

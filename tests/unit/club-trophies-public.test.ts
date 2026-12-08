// Club Website Stage 8, Session 8C-1: the public trophy case page and About's row (build prompt Session 8C "Guards"). The pure
// rules the page shares with the server, and the source to what the guards hold, so a later edit can't quietly undo them.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import {
  ageGroupsIn, byTeam, filterPublic, headlineTitles, isHeadline, medalCount, openingSeason, seasonBars, sinceYear, trophyBand,
  trophyDoorShows, type PublicTrophy,
} from '../../lib/club-trophies-public-rules.ts';
import {
  caseDescription, casePlacingsLine, doorLine, headlineTitle, medalCountLine, storyBackLine, storyLabel, TROPHY_NEWS_WORDS, TROPHY_PUBLIC_WORDS,
} from '../../lib/club-trophies-words.ts';
import { isClubSectionWord } from '../../lib/consumer-routes.ts';

let n = 0;
const t = (o: Partial<PublicTrophy>): PublicTrophy => ({
  id: `t${++n}`, year: 2026, wonOn: null, teamName: 'Kestrels U13 AA', ageGroup: 'U13', teamLevel: 'AA', event: 'Halton Fall Classic',
  eventLevel: 'tournament', where: null, finish: 'champions', finishText: null, fromResults: false, story: null, ...o,
});

const PAGE = readCode('app/[orgSlug]/trophy-case/page.tsx');
const BODY = readCode('components/public/ClubTrophyCase.tsx');
const RULES = readCode('lib/club-trophies-public-rules.ts');
const READ = readCode('lib/club-trophies-public.ts');
const ABOUT = readCode('app/[orgSlug]/about/page.tsx');

describe('the headline band (T5): champions at provincial and up', () => {
  it('only a champion at provincial, regional or national is a headline title', () => {
    for (const level of ['national', 'regional', 'provincial'] as const) assert.equal(isHeadline(t({ eventLevel: level })), true, level);
    for (const level of ['league', 'tournament', 'house_league'] as const) assert.equal(isHeadline(t({ eventLevel: level })), false, level);
    assert.equal(isHeadline(t({ eventLevel: 'national', finish: 'second' })), false, 'a national silver is in the top band, not a headline');
  });
  it('newest first, then the level (national before provincial)', () => {
    const rows = [t({ year: 2024, eventLevel: 'provincial' }), t({ year: 2026, eventLevel: 'provincial' }), t({ year: 2026, eventLevel: 'national' })];
    assert.deepEqual(headlineTitles(rows).map(r => `${r.year} ${r.eventLevel}`), ['2026 national', '2026 provincial', '2024 provincial']);
  });
  it('a tile’s title is fixed words: the saved age group and the level, nothing typed', () => {
    assert.equal(headlineTitle('U13', 'provincial'), 'U13 Provincial champions');
    assert.equal(headlineTitle(null, 'national'), 'National champions');
  });
  it('the band’s level groups: national, regional and provincial share the top band', () => {
    assert.equal(trophyBand('regional'), 'top');
    assert.equal(trophyBand('league'), 'league');
    assert.equal(trophyBand('house_league'), 'house_league');
  });
});

describe('the list (T6)', () => {
  it('opens on this season, else the newest season the case holds, never on an empty list', () => {
    assert.equal(openingSeason([{ year: 2026 }, { year: 2019 }], 2026), 2026);
    assert.equal(openingSeason([{ year: 2025 }, { year: 2019 }], 2027), 2025, 'January: last season, not an empty one');
    assert.equal(openingSeason([], 2026), 'all');
  });
  it('the season, the event band, the age group and the search narrow it', () => {
    const rows = [
      t({ year: 2026, eventLevel: 'provincial', ageGroup: 'U13' }),
      t({ year: 2026, eventLevel: 'tournament', ageGroup: 'U15', teamName: 'Kestrels U15 A' }),
      t({ year: 2025, eventLevel: 'league', ageGroup: 'U13', event: 'Inter-County League' }),
    ];
    assert.equal(filterPublic(rows, { season: 2026, band: 'all', age: 'all', q: '' }).length, 2);
    assert.equal(filterPublic(rows, { season: 'all', band: 'top', age: 'all', q: '' }).length, 1);
    assert.equal(filterPublic(rows, { season: 'all', band: 'all', age: 'U13', q: '' }).length, 2);
    assert.equal(filterPublic(rows, { season: 'all', band: 'all', age: 'all', q: 'inter halton' }).length, 0, 'every word must match');
    assert.equal(filterPublic(rows, { season: 'all', band: 'all', age: 'all', q: 'inter-county' }).length, 1);
  });
  it('filters a thousand rows in one pass', () => {
    const many = Array.from({ length: 1000 }, (_, i) => t({ year: 2017 + (i % 10), ageGroup: `U${9 + (i % 7) * 2}` }));
    const started = performance.now();
    const shown = filterPublic(many, { season: 2026, band: 'tournament', age: 'U13', q: 'kestrels' });
    assert.ok(shown.length > 0);
    assert.ok(performance.now() - started < 200, 'well under a frame budget on a test machine');
  });
  it('the age chips are the age groups the case holds, in the club’s order', () => {
    assert.deepEqual(ageGroupsIn([t({ ageGroup: 'U13' }), t({ ageGroup: 'U9' }), t({ ageGroup: null }), t({ ageGroup: 'U13' })]), ['U9', 'U13']);
  });
});

describe('the club’s record (T7): club level, and never "all time"', () => {
  it('counts every finish', () => {
    assert.deepEqual(medalCount([t({}), t({ finish: 'second' }), t({ finish: 'other', finishText: 'Fourth' })]), { champions: 1, second: 1, third: 0, other: 1 });
  });
  it('"all time" is never said: every season is said with its first year', () => {
    assert.equal(medalCountLine('all', 2017, 3), 'Every season since 2017, every team, and 3 other finishes');
    assert.equal(medalCountLine(2026, 2017, 0), '2026 season, every team');
    for (const line of [medalCountLine('all', 2017, 0), casePlacingsLine(1024, 214, 2017), doorLine({ placings: 9, titles: 2, since: 2017 })]) {
      assert.doesNotMatch(line, /all[ -]time/i);
      assert.match(line, /since 2017/);
    }
    assert.doesNotMatch(JSON.stringify(TROPHY_PUBLIC_WORDS), /all[ -]time/i);
    assert.equal(sinceYear([{ year: 2019 }, { year: 2017 }, { year: 2026 }]), 2017);
  });
  it('the strip is every season from the first, empty ones too, and counts titles only', () => {
    const bars = seasonBars([t({ year: 2024, eventLevel: 'provincial' }), t({ year: 2026 }), t({ year: 2026, finish: 'second' })]);
    assert.deepEqual(bars, [
      { year: 2024, headline: 1, other: 0, placings: 1 }, { year: 2025, headline: 0, other: 0, placings: 0 },
      { year: 2026, headline: 0, other: 1, placings: 2 },
    ]);
  });
  it('a year the case skips is drawn but cannot be picked (the season picker has no such season)', () => {
    assert.match(BODY, /disabled=\{b\.placings === 0\}/);
    assert.match(BODY, /if \(!seasons\.includes\(year\)\) return;/);
  });
  it('"By team" opens on every season, so a team\'s years read together (review 2026-12-07)', () => {
    assert.match(BODY, /setView\('team'\); if \(view !== 'team'\) pickSeason\('all'\);/);
  });
  it('the page line: placings since the first year, and how many are titles', () => {
    assert.equal(casePlacingsLine(1024, 214, 2017), '1,024 placings since 2017, 214 of them titles');
    assert.equal(casePlacingsLine(3, 0, 2025), '3 placings since 2025');
  });
});

describe('By team (owner 2026-12-07): one saved name in its saved age group, never ranked', () => {
  const rows = [
    t({ teamName: 'Zephyrs U13 AAA', year: 2026 }), t({ teamName: 'Zephyrs U13 AAA', year: 2025 }), t({ teamName: 'Zephyrs U13 AAA', year: 2024 }),
    t({ teamName: 'Aces U13 A', year: 2026, finish: 'third' }),
    // A rep team renamed in 2026: its 2025 trophy keeps the name it was saved with, so it stands apart.
    t({ teamName: 'Kestrels U13 Gold', year: 2026 }), t({ teamName: 'Kestrels U13 Purple', year: 2025 }),
    t({ teamName: 'Kestrels U15 Gold', ageGroup: 'U15', year: 2026 }),
    t({ teamName: 'Typed team', ageGroup: null }),
  ];
  const groups = byTeam(rows);
  it('age groups in the club’s order, a team with none last', () => {
    assert.deepEqual(groups.map(g => g.ageGroup), ['U13', 'U15', null]);
  });
  it('teams by their saved name, never by a count: the team with the most medals is not first', () => {
    assert.deepEqual(groups[0].teams.map(x => x.teamName), ['Aces U13 A', 'Kestrels U13 Gold', 'Kestrels U13 Purple', 'Zephyrs U13 AAA']);
  });
  it('a team’s own count is inside its row, and a renamed team’s years stay under the names they were saved with', () => {
    const z = groups[0].teams.find(x => x.teamName === 'Zephyrs U13 AAA')!;
    assert.equal(z.count.champions, 3);
    assert.equal(groups[0].teams.filter(x => x.teamName.startsWith('Kestrels U13')).length, 2);
  });
  it('each season in the order it happened, the dated before the undated inside a year', () => {
    const one = byTeam([
      t({ year: 2026, wonOn: null, event: 'B' }), t({ year: 2024, event: 'C' }), t({ year: 2026, wonOn: '2026-07-04', event: 'A' }),
      t({ year: 2026, wonOn: '2026-05-30', event: 'D' }),
    ])[0].teams[0];
    assert.deepEqual(one.rows.map(r => r.event), ['C', 'D', 'A', 'B']);
  });
  it('the page orders no team by a count anywhere (T7)', () => {
    for (const [name, code] of [['rules', RULES], ['body', BODY]] as const) {
      // An arrow comparator that reaches for a count, a row total or a medal tally. It reads past the comparator's own
      // "(a, b)" to the end of its line, so the arrow's parentheses do not end the search early.
      assert.doesNotMatch(code, /\.sort\(\s*\([^)]*\)\s*=>[^\n]*(?:count|\.length|medalCount)/, name);
      assert.doesNotMatch(code, /\.count\.(?:champions|second|third)\s*[-<>]/, name);
    }
  });
});

describe('About’s row (T1, T20): an empty case shows nothing', () => {
  it('the door shows only for a case with something on the site', () => {
    assert.equal(trophyDoorShows(null), false);
    assert.equal(trophyDoorShows({ placings: 0, titles: 0, since: 2026 }), false);
    assert.equal(trophyDoorShows({ placings: 4, titles: 0, since: 2026 }), true);
  });
  it('counts titles, or placings before the first title (never "0 titles")', () => {
    assert.equal(doorLine({ placings: 1024, titles: 214, since: 2017 }), '214 titles since 2017');
    assert.equal(doorLine({ placings: 12, titles: 0, since: 2019 }), '12 placings since 2019');
    assert.equal(doorLine({ placings: 1, titles: 1, since: 2026 }), '1 title since 2026');
  });
  it('About draws the row only behind the rule, links the page, and a case alone keeps About up', () => {
    assert.match(ABOUT, /const showsTrophies = trophyDoorShows\(trophyDoor\);/);
    assert.match(ABOUT, /\{showsTrophies && \(/);
    assert.match(ABOUT, /href\('\/trophy-case'\)/);
    assert.match(ABOUT, /!contactEmail && !clubAboutPageOpens\(content, showsTrophies\)\) notFound\(\);/);
    assert.match(readCode('lib/club-home-data.ts'), /clubAboutPageOpens\(siteContent, await hasTrophies\)/);
    // The footer's "Contacts and documents" still names the lists only: trophies alone never light it.
    assert.match(readCode('lib/club-frame-data.ts'), /aboutHref: clubAboutPageShows\(siteContent\)/);
  });
});

describe('the page: behind the club page check, fixed words, no photo', () => {
  it('asks the one public-club rule after the own-address forward, and a club with no trophies has no page', () => {
    const forward = PAGE.indexOf("forwardToOwnAddress(orgSlug, '/trophy-case')");
    const gate = PAGE.indexOf("requirePublicClubPage(orgSlug, 'trophies')");
    assert.ok(forward > 0 && gate > forward);
    assert.match(PAGE, /if \(trophies\.length === 0\) notFound\(\);/);
    assert.match(readCode('lib/public-club-access.ts'), /trophies: 'module_public_site'/);
  });
  it('is a club section word, on our address and a club’s own', () => {
    assert.equal(isClubSectionWord('trophy-case'), true, 'no tournament can take the name');
    assert.match(readCode('lib/club-host.ts'), /'trophy-case'/);
  });
  it('the title and description are fixed words, with no row’s text (MUST 10), and the share card is the club’s', () => {
    const meta = PAGE.slice(PAGE.indexOf('export async function generateMetadata'), PAGE.indexOf('export default'));
    assert.match(meta, /clubPageMetadata\(orgSlug, club => \(\{ name: W\.title, description: caseDescription\(club\.name\) \}\), \{ path: '\/trophy-case' \}\)/);
    assert.doesNotMatch(meta, /trophies|readPublicTrophyCase|card:/);
    assert.equal(caseDescription('Kestrel Bay'), 'The titles and placings Kestrel Bay’s teams have won, season by season.');
  });
  it('no photo from a post, in the page, its read or its share image (T11)', () => {
    for (const [name, code] of [['page', PAGE], ['body', BODY]] as const) {
      assert.doesNotMatch(code, /photo|news_post|<img|\bImage\b|opengraph/i, name);
    }
    // 8C-2 (T10): the read asks News ONE thing, live: which linked posts are on the site now, through News's own reading of "up"
    // (postsUp, the one import from News). That reads the post's id and nothing else (no headline, details or photo), and never
    // through News's cached copy.
    const imports = READ.match(/from '\.\/club-photos-news'/g) ?? [];
    assert.equal(imports.length, 1);
    assert.match(READ, /import \{ postsUp \} from '\.\/club-photos-news';/);
    assert.doesNotMatch(READ.replace("import { postsUp } from './club-photos-news';", ''),
      /photo|<img|\bImage\b|opengraph|headline|details|club-news|unstable_cache|from\('news_posts'\)/i);
    const up = readCode('lib/club-photos-news.ts');
    const upBody = up.slice(up.indexOf('export async function postsUp'), up.indexOf('export async function postPhotos'));
    assert.match(upBody, /supabaseAdmin\.from\('news_posts'\)\.select\('id'\)\s*\.eq\('org_id', orgId\)\.in\('id', ids\)\.eq\('state', 'on_site'\)/);
  });
  it('the product writes no player’s name: the fixed sentences take only a team, an age, a level, a count and a year', () => {
    assert.equal(headlineTitle.length, 2);
    assert.doesNotMatch(RULES + BODY, /player|mvp|captain|roster/i);
  });
  it('Story (8C-2, T10) is fixed words, only where News opens, only for a post on the site now', () => {
    assert.equal(TROPHY_NEWS_WORDS.story, 'Story', 'ruled 2026-12-07, never "Read the story"');
    assert.equal(storyLabel('Ontario Provincials', 2026), 'Story: Ontario Provincials, 2026');
    assert.match(PAGE, /readPublicTrophyCase\(org\.id, publicClubRefusal\(org, 'news'\) \? undefined : postId => href\(`\/news\/\$\{postId\}`\)\)/);
    // A row carries the link only when the live check found its post up; every other row carries null.
    assert.match(READ, /if \(!storyHref\) return rows\.map\(r => toPublic\(r, null\)\);/);
    assert.match(READ, /r\.news_post_id && up\.has\(r\.news_post_id\) \? storyHref\(r\.news_post_id\) : null/);
    // The body draws the fixed word and the trophy's own event, never anything of the post.
    const link = BODY.slice(BODY.indexOf('function StoryLink'), BODY.indexOf('/** One placing.'));
    assert.match(link, /\{NW\.story\}/);
    assert.match(link, /aria-label=\{storyLabel\(t\.event, t\.year\)\}/);
    assert.match(BODY, /<StoryLink t=\{t\} \/>[\s\S]*<StoryLink t=\{t\} \/>/, 'in the season list and in By team');
    assert.match(BODY, /\{t\.story && <a href=\{t\.story\} className=\{css\.tileStory\} aria-label=\{storyLabel\(t\.event, t\.year\)\}>\{NW\.story\}<\/a>\}/, 'and on a headline tile (owner 2026-12-08)');
    // Season, Event and Age are the house pick-one pill, never a browser dropdown or a chip row (owner 2026-12-08).
    assert.equal(BODY.match(/<SingleSelectDropdown\b/g)?.length, 3);
    assert.doesNotMatch(BODY, /<select\b|sched\.days/);
  });
  it('the post’s page links back only while a trophy on the site links to it (8C-2, T10)', () => {
    const POST = readCode('app/[orgSlug]/news/[postId]/page.tsx');
    assert.match(POST, /const trophyRead = post\.kind === 'club' && !publicClubRefusal\(org, 'trophies'\)\s*\? readTrophyForStory\(org\.id, post\.id\)\.catch\(/);
    assert.match(POST, /const trophy = await trophyRead;/);
    assert.match(POST, /\{trophy && \(\s*<PublicLinkList>\s*<PublicDoorRow href=\{href\('\/trophy-case'\)\} label=\{TROPHY_NEWS_WORDS\.inTheCase\} sub=\{storyBackLine\(trophy\.year, trophy\.event\)\} \/>/);
    const read = READ.slice(READ.indexOf('export async function readTrophyForStory'));
    assert.match(read, /\.select\('year, event_name'\)\s*\.eq\('org_id', orgId\)\.eq\('state', 'on_site'\)\.eq\('news_post_id', postId\)/);
    assert.equal(storyBackLine(2026, 'Ontario Provincials'), '2026, Ontario Provincials');
  });
  it('the club footer is the route to the club, and the page repeats none of it (MUST 17; walk §641 call 1)', () => {
    assert.doesNotMatch(PAGE, /ClubContactLine|contactEmail/);
    // The footer: the address with Copy, and "Contacts and documents" (About's lists) when none is saved (/legal 2026-12-07).
    const footer = readCode('components/public/ClubFooter.tsx');
    assert.match(footer, /mailto:\$\{club\.contactEmail\}/);
    assert.match(footer, /Contacts and documents/);
    assert.match(PAGE, /<PublicPage frame="club">/);
  });
});

// Club Website Stage 4, Session 4A: the News rules and words, each proved alone (lib/club-news-rules.ts, lib/club-news-words.ts).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NEWS_HOME_ROWS, cleanNewsLink, comingUpShows, instagramFrameSrc, instagramPostOf, findRosteredName, homeNewsCut, inReadyWindow, nameWords, newsPageCut, newsWinFails,
  spotsFact, teamNewsCut, winPostsItself, type NewsCut, type NewsGameFacts,
} from '../../lib/club-news-rules.ts';
import {
  clubPhotoCount, newsFiledUnder, newsPhotoCount, photosWaitLine, spotsFullHeadline, spotsLeftHeadline, spotsLine, takenDownWhy, tryoutsDaysLine, tryoutsHeadline,
  winHeadline, winPlaceLine,
} from '../../lib/club-news-words.ts';

describe('the link (N14; /legal: https, exact hosts, one post, tracking stripped, nothing fetched)', () => {
  it('keeps one Instagram post or reel, without its tracking part, tidied to www and a closing slash', () => {
    assert.deepEqual(cleanNewsLink('https://www.instagram.com/p/C9xYz_12/?igsh=abc123'), { ok: true, url: 'https://www.instagram.com/p/C9xYz_12/', network: 'instagram' });
    assert.deepEqual(cleanNewsLink(' https://instagram.com/reel/AbC-1 '), { ok: true, url: 'https://www.instagram.com/reel/AbC-1/', network: 'instagram' });
  });
  it('accepts the account form Instagram’s pages now use and tidies it to /p|reel/{code}/ (owner 2026-12-04; the spike: untidied it builds an empty box)', () => {
    assert.deepEqual(cleanNewsLink('https://www.instagram.com/kestrel.bay_softball/p/DCx4kQ2vL9a/'), { ok: true, url: 'https://www.instagram.com/p/DCx4kQ2vL9a/', network: 'instagram' });
    assert.deepEqual(cleanNewsLink('https://instagram.com/kestrelbay/reel/C1a-B2_c3?igsh=MXd4&utm_source=ig_web_copy_link'), { ok: true, url: 'https://www.instagram.com/reel/C1a-B2_c3/', network: 'instagram' });
    assert.deepEqual(instagramPostOf('https://www.instagram.com/kestrelbay/p/DCx4kQ2vL9a/?igsh=x'), { kind: 'p', code: 'DCx4kQ2vL9a' });
    assert.equal(instagramPostOf('https://www.facebook.com/reel/987'), null);
    assert.equal(instagramPostOf(null), null);
    assert.equal(instagramFrameSrc({ kind: 'reel', code: 'C1a-B2_c3' }), 'https://www.instagram.com/reel/C1a-B2_c3/embed/');
  });
  it('still refuses Instagram pages that are not one post', () => {
    for (const u of [
      'https://www.instagram.com/kestrelbay/', 'https://www.instagram.com/stories/kestrelbay/3012/', 'https://www.instagram.com/explore/tags/softball/',
      'https://www.instagram.com/a/b/p/abc/', 'https://www.instagram.com/kestrelbay/tv/abc/', 'https://www.instagram.com/p/abc/embed/',
      'https://www.instagram.com/p/a.b/',
    ]) assert.deepEqual(cleanNewsLink(u), { ok: false }, u);
  });
  it('keeps one Facebook post or video', () => {
    for (const u of ['https://www.facebook.com/KestrelBay/posts/pfbid0abc', 'https://facebook.com/KestrelBay/videos/123', 'https://www.facebook.com/share/p/1AbC/', 'https://www.facebook.com/reel/987']) {
      const r = cleanNewsLink(`${u}#comments`);
      assert.ok(r.ok, u);
      assert.equal(r.ok && r.network, 'facebook');
      assert.equal(r.ok && r.url, u);
    }
  });
  it('refuses a whole page, another host, http, a look-alike, a port or a login', () => {
    for (const u of [
      'https://www.instagram.com/kestrelbay/', 'https://www.facebook.com/KestrelBay', 'https://www.facebook.com/groups/x/posts/1',
      'http://instagram.com/p/abc', 'https://instagram.com.evil.example/p/abc', 'https://l.instagram.com/p/abc', 'https://instagr.am/p/abc',
      'https://m.facebook.com/x/posts/1', 'https://instagram.com:8443/p/abc', 'https://u:p@instagram.com/p/abc', 'javascript:alert(1)', '', 'not a link',
    ]) assert.deepEqual(cleanNewsLink(u), { ok: false }, u);
  });
});

describe('the name check (N13; /legal MUST)', () => {
  const roster = [
    { first: 'Maya', last: 'Patel', team: 'U13 Ospreys' },
    { first: 'Zoë', last: "O'Brien-Lee", team: '2026 House League' },
    { first: 'Sam', last: null, team: 'U11' },
  ];
  it('finds a first and last name, case- and accent-insensitive, anywhere in the texts', () => {
    assert.equal(findRosteredName(['Big win!', 'MAYA PATEL scored twice'], roster)?.first, 'Maya');
    assert.equal(findRosteredName(['zoe obrien lee was great'], roster)?.first, 'Zoë');
    assert.equal(findRosteredName(["Zoë O'Brien-Lee"], roster)?.first, 'Zoë');
  });
  it('finds a first name and last initial, with or without its period', () => {
    assert.equal(findRosteredName(['Well done Maya P.'], roster)?.first, 'Maya');
    assert.equal(findRosteredName(['maya p with the catch'], roster)?.first, 'Maya');
  });
  it('folds the letters Unicode leaves whole, and reads an apostrophe name typed either way (/legal, Session 4B close)', () => {
    const nordic = [{ first: 'Søren', last: 'Holm', team: 'U15' }, { first: 'Ines', last: 'Weiß', team: 'U15' }, { first: 'Sean', last: "O'Brien", team: 'U13' }];
    assert.equal(findRosteredName(['Soren Holm scored'], nordic)?.first, 'Søren');
    assert.equal(findRosteredName(['Søren Holm scored'], [{ first: 'Soren', last: 'Holm', team: 'U15' }])?.first, 'Soren');
    assert.equal(findRosteredName(['Ines Weiss in goal'], nordic)?.first, 'Ines');
    assert.equal(findRosteredName(['Sean O Brien'], nordic)?.first, 'Sean');
    assert.equal(findRosteredName(["Sean O'Brien"], nordic)?.first, 'Sean');
    assert.equal(findRosteredName(['Sean O. Brien'], nordic)?.first, 'Sean');
  });
  it('reads a house league sign-up as well as a rep roster', () => {
    assert.equal(findRosteredName(['Zoe O.'], roster)?.team, '2026 House League');
  });
  it('a first name alone, a possessive, a nickname or a player with no last name on file is not caught (the hint says so)', () => {
    assert.equal(findRosteredName(['Maya was great'], roster), null);
    assert.equal(findRosteredName(["Maya's goal"], roster), null);
    assert.equal(findRosteredName(['Sam scored'], roster), null);
    assert.equal(findRosteredName(['Mayapatel'], roster), null);
  });
  it('a full name written as a possessive is still the full name (/review 4A: "Maya Patel\'s goal" read as "patels")', () => {
    assert.equal(findRosteredName(["Maya Patel's hat trick"], roster)?.first, 'Maya');
    assert.equal(findRosteredName(['Maya Patel’s goal'], roster)?.first, 'Maya');
    assert.equal(findRosteredName(["Zoë O'Brien-Lee's save"], roster)?.first, 'Zoë');
    assert.deepEqual(nameWords("Maya Patel's"), ['maya', 'patel']);
    assert.deepEqual(nameWords("O'Brien"), ['obrien']);
  });
  it('an invisible character, "Last, First" and one word of a long last name do not hide a name', () => {
    assert.equal(findRosteredName(['Ma​ya Patel'], roster)?.first, 'Maya');
    assert.equal(findRosteredName(['Patel, Maya'], roster)?.first, 'Maya');
    const long = [{ first: 'Ana', last: 'van der Berg', team: 'U13' }, { first: 'Li', last: 'Patel-Smith', team: 'U11' }];
    assert.equal(findRosteredName(['Ana Berg scored'], long)?.first, 'Ana');
    assert.equal(findRosteredName(['Li Patel scored'], long)?.first, 'Li');
    assert.equal(findRosteredName(['Ana scored'], long), null);
  });
  it('nothing to read finds nothing', () => {
    assert.equal(findRosteredName([null, '', undefined], roster), null);
    assert.deepEqual(nameWords('  '), []);
  });
});

describe('a rep win (N7)', () => {
  const win: NewsGameFacts = { eventType: 'league_game', result: 'win', status: 'scheduled', isScrimmage: false, sourceTournamentGameId: null, teamScore: 6, opponentScore: 2 };
  it('a decided win on a public schedule is a win', () => {
    assert.equal(newsWinFails(win, true), null);
    assert.equal(newsWinFails({ ...win, eventType: 'tournament_game' }, true), null);
    assert.equal(newsWinFails({ ...win, teamScore: null, opponentScore: null }, true), null);
  });
  it('never a scrimmage, a tournament copy, a cancelled game, a loss, a tie, a practice, or a score that says otherwise', () => {
    for (const g of [
      { ...win, isScrimmage: true }, { ...win, sourceTournamentGameId: 'x' }, { ...win, status: 'cancelled' }, { ...win, result: 'loss' },
      { ...win, result: 'tie' }, { ...win, result: null }, { ...win, eventType: 'practice' }, { ...win, teamScore: 4, opponentScore: 7 },
      { ...win, teamScore: 3, opponentScore: 3 },
    ]) assert.equal(newsWinFails(g, true), 'not_a_win', JSON.stringify(g));
  });
  it('a schedule that is not public is not a win the site says', () => {
    assert.equal(newsWinFails(win, false), 'not_public');
  });
  it('waits in Ready to post for 14 days; posts itself only from the day the switch went on', () => {
    assert.equal(inReadyWindow('2026-12-01', '2026-12-01'), true);
    assert.equal(inReadyWindow('2026-11-18', '2026-12-01'), true);
    assert.equal(inReadyWindow('2026-11-17', '2026-12-01'), false);
    assert.equal(inReadyWindow('2026-12-02', '2026-12-01'), false);
    assert.equal(winPostsItself('2026-11-30', '2026-12-01'), false);
    assert.equal(winPostsItself('2026-12-01', '2026-12-01'), true);
    assert.equal(winPostsItself('2026-12-01', null), false);
  });
});

describe('Spots left (N8)', () => {
  it('says the real number at 5 or fewer, full at the limit, nothing otherwise', () => {
    assert.deepEqual(spotsFact({ capacity: 12, held: 7, signupsOpen: true }), { kind: 'left', left: 5 });
    assert.deepEqual(spotsFact({ capacity: 12, held: 11, signupsOpen: true }), { kind: 'left', left: 1 });
    assert.deepEqual(spotsFact({ capacity: 12, held: 12, signupsOpen: true }), { kind: 'full' });
    assert.deepEqual(spotsFact({ capacity: 12, held: 14, signupsOpen: true }), { kind: 'full' });
    assert.equal(spotsFact({ capacity: 12, held: 6, signupsOpen: true }), null);
    assert.equal(spotsFact({ capacity: null, held: 40, signupsOpen: true }), null);
    assert.equal(spotsFact({ capacity: 12, held: 11, signupsOpen: false }), null);
  });
});

describe('the cuts (N1, N2, N18, N23)', () => {
  const post = (key: string, day: string, extra: Partial<NewsCut> = {}): NewsCut => ({ key, kind: 'club', day, teamIds: [], ...extra });
  it('the home: the soonest coming event first, then the newest posts from the last 60 days, three rows at most', () => {
    const ev = (id: string, startsOn: string, cancelled = false) => ({ id, startsOn, cancelled });
    const rows = homeNewsCut({
      posts: [post('a', '2026-11-30'), post('b', '2026-12-01'), post('c', '2026-11-29'), post('old', '2026-10-01')],
      comingUp: [ev('e2', '2026-12-20'), ev('e1', '2026-12-05')], today: '2026-12-01',
      openNowTryoutSeasonIds: new Set(), openNowEventIds: new Set(),
    });
    assert.equal(rows.length, NEWS_HOME_ROWS);
    assert.deepEqual(rows.map(r => (r.kind === 'event' ? r.event.id : r.post.key)), ['e1', 'b', 'a']);
  });
  it('never a post or event Open now already shows; Spots left stays', () => {
    const rows = homeNewsCut({
      posts: [post('t', '2026-12-01', { kind: 'tryouts', tryoutSeasonId: 'season1' }), post('s', '2026-11-30', { kind: 'spots' })],
      comingUp: [{ id: 'e1', startsOn: '2026-12-05', cancelled: false }], today: '2026-12-01',
      openNowTryoutSeasonIds: new Set(['season1']), openNowEventIds: new Set(['e1']),
    });
    assert.deepEqual(rows.map(r => (r.kind === 'event' ? r.event.id : r.post.key)), ['s']);
  });
  it('the soonest event is never a cancelled one or one already under way (Session 4B carry-in 7)', () => {
    const rows = homeNewsCut({
      posts: [] as NewsCut[],
      comingUp: [
        { id: 'begun', startsOn: '2026-11-29', cancelled: false }, { id: 'off', startsOn: '2026-12-02', cancelled: true },
        { id: 'today', startsOn: '2026-12-01', cancelled: false }, { id: 'later', startsOn: '2026-12-09', cancelled: false },
      ],
      today: '2026-12-01', openNowTryoutSeasonIds: new Set(), openNowEventIds: new Set(),
    });
    assert.deepEqual(rows.map(r => (r.kind === 'event' ? r.event.id : r.post.key)), ['today']);
  });
  it('nothing to say: the home has no News part', () => {
    assert.deepEqual(homeNewsCut({ posts: [], comingUp: [], today: '2026-12-01', openNowTryoutSeasonIds: new Set(), openNowEventIds: new Set() }), []);
  });
  it('the News page: ten at a time, newest first', () => {
    const many = Array.from({ length: 23 }, (_, i) => post(`p${i}`, `2026-11-${String(i + 1).padStart(2, '0')}`));
    const first = newsPageCut(many);
    assert.equal(first.rows.length, 10);
    assert.equal(first.rows[0].key, 'p22');
    assert.equal(first.more, true);
    assert.equal(newsPageCut(many, 30).more, false);
    // A hand-typed ?shown=abc is the first page, not an empty one.
    assert.equal(newsPageCut(many, Number('abc')).rows.length, 10);
  });
  it('a team page: its own newest three', () => {
    const rows = teamNewsCut([post('a', '2026-11-01', { teamIds: ['t1'] }), post('b', '2026-11-03', { teamIds: ['t1', 't2'] }), post('c', '2026-11-05')], 't1');
    assert.deepEqual(rows.map(r => r.key), ['b', 'a']);
  });
  it('N19: a cancelled event stays until its day has passed', () => {
    assert.equal(comingUpShows({ endsOn: '2026-12-01' }, '2026-12-01'), true);
    assert.equal(comingUpShows({ endsOn: '2026-11-30' }, '2026-12-01'), false);
  });
});

describe('the fixed sentences', () => {
  it('a win: "beat" only, the score when both are typed, the place on its own line', () => {
    assert.equal(winHeadline({ team: 'Kestrel Bay U13 Ospreys', opponent: 'Port Ellery', teamScore: 6, opponentScore: 2 }), 'Kestrel Bay U13 Ospreys beat Port Ellery 6–2');
    assert.equal(winHeadline({ team: 'U13', opponent: 'Port Ellery', teamScore: 6, opponentScore: null }), 'U13 beat Port Ellery');
    assert.equal(winPlaceLine('Lakeshore Park'), 'At Lakeshore Park.');
  });
  it('tryouts: up to three days, then how many more', () => {
    assert.equal(tryoutsHeadline('Kestrel Bay U13 Ospreys'), 'Tryouts are open for the Kestrel Bay U13 Ospreys');
    const d = { day: 'Sat, Dec 5', time: '9:00 a.m.', place: 'Field 2' };
    assert.equal(tryoutsDaysLine([d]), 'Tryout days: Sat, Dec 5, 9:00 a.m., Field 2.');
    assert.equal(tryoutsDaysLine([d, d, d, d, d]), 'Tryout days: Sat, Dec 5, 9:00 a.m., Field 2; Sat, Dec 5, 9:00 a.m., Field 2; Sat, Dec 5, 9:00 a.m., Field 2, and 2 more days.');
    assert.equal(tryoutsDaysLine([]), null);
  });
  it('spots: the real number, full with the waitlist, the close date only when set', () => {
    assert.equal(spotsLeftHeadline(3, 'U11'), '3 spots left in U11');
    assert.equal(spotsLeftHeadline(1, 'U11'), '1 spot left in U11');
    assert.equal(spotsFullHeadline('U11'), 'U11 is full. The waitlist is open.');
    assert.equal(spotsLine('2026 House League', 'Jan 1, 2027'), '2026 House League. Sign up by Jan 1, 2027.');
    assert.equal(spotsLine('2026 House League', null), '2026 House League.');
  });
  it('counts: "4 photos" publicly; the club also sees what is held back', () => {
    assert.equal(newsPhotoCount(1), '1 photo');
    assert.equal(clubPhotoCount(3, 1), '3 photos, 1 held back');
    assert.equal(clubPhotoCount(3, 3), '3 photos, all held back');
    assert.equal(clubPhotoCount(3, 0), '3 photos');
  });
  it('why a win came down by itself', () => {
    const base = { reason: 'not_a_win' as const, cancelled: false, scrimmage: false, copied: false, teamScore: 4, opponentScore: 7 };
    assert.equal(takenDownWhy(base), 'Taken down automatically: the score was changed to 4–7, so it’s no longer a win.');
    assert.match(takenDownWhy({ ...base, reason: 'not_public' }), /no longer public/);
    // The result went to a loss while the old winning score is still typed: not a false "score was changed".
    assert.equal(takenDownWhy({ ...base, teamScore: 6, opponentScore: 2 }), 'Taken down automatically: the game is no longer recorded as a win.');
  });
  it('plain plurals and lists (/review 4A)', () => {
    assert.equal(photosWaitLine(1, 1), '1 of 1 photo can’t show yet.');
    assert.equal(photosWaitLine(1, 3), '1 of 3 photos can’t show yet.');
    assert.equal(newsFiledUnder(['A']), 'Filed under A');
    assert.equal(newsFiledUnder(['A', 'B']), 'Filed under A and B');
    assert.equal(newsFiledUnder(['A', 'B', 'C']), 'Filed under A, B and C');
  });
});

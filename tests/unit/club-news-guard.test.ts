// Club Website Stage 4, Session 4A: the guard tests, the database half (build prompt Session 4A step 5). The behaviour itself is
// proved on dev by tests/sql/club-news-fixture.sql (15 checks, rolled back); this file holds the source to what was proved, so
// a later edit can't quietly undo it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { functionBody, readCode, readSource } from './_source-code.ts';

const MIG = readSource('supabase/migrations/585_a_club_posts_its_news.sql');
const sqlFn = (name: string): string => {
  const at = MIG.indexOf(`FUNCTION public.${name}(`);
  assert.ok(at >= 0, `585 defines ${name}`);
  return MIG.slice(at, MIG.indexOf('$$;', MIG.indexOf('$$', at) + 2));
};
const NEWS_LIBS = ['lib/club-news-rules.ts', 'lib/club-news-words.ts', 'lib/club-news-server.ts', 'lib/club-photos-news.ts'];

describe('a post photo goes through Stage 3’s one rule', () => {
  it('a draft’s (or a taken-down post’s) photo is never served: a news place counts only while its post is on the site', () => {
    assert.match(sqlFn('photo_may_show'), /pl\.place <> 'news'\s+OR EXISTS \(SELECT 1 FROM news_posts np WHERE np\.id = pl\.post_id AND np\.state = 'on_site'\)/);
  });
  it('the serving path tries a post when the photo’s own place does not show it, with the same club half', () => {
    const serve = functionBody(readCode('lib/club-photos.ts'), 'photoToServe');
    assert.match(serve, /photoMayShowData\(photoId, 'news'\)/);
    assert.match(readCode('lib/club-photos.ts'), /export type PhotoPlace = 'team_page' \| 'banner' \| 'news';/);
  });
  it('the news modules read a post’s photos only through the rule (no photo_may_show, no storage, no signed link of their own)', () => {
    for (const f of NEWS_LIBS) {
      const src = readCode(f);
      assert.doesNotMatch(src, /photo_may_show|storage\.from|createSignedUrl|getPublicUrl/, f);
    }
    assert.match(readCode('lib/club-photos-news.ts'), /photosShowingNow\(/);
  });
});

describe('the four traps (/db, fixed in 585)', () => {
  it('1. choosing a team photo or banner settles only its team page and banner places, never its places in posts', () => {
    assert.match(sqlFn('photo_place'), /WHERE pl\.org_id = p_org_id AND pl\.taken_down_at IS NULL AND pl\.place IN \('team_page', 'banner'\)/);
  });
  it('2. a re-file or a move out of kept still takes every place down (fails closed): 585 leaves photos_leave_their_places alone', () => {
    assert.doesNotMatch(MIG, /FUNCTION public\.photos_leave_their_places/);
  });
  it('3. our staff’s take-off takes the photo out of every place at once', () => {
    assert.match(sqlFn('photo_staff_take_off'), /UPDATE photo_placements SET taken_down_at = now\(\), taken_down_source = 'platform', taken_down_by = p_user_id\s+WHERE photo_id = r\.photo_id AND/);
  });
  it('4. the club’s one-place readers read team page and banner places only; the staff door lists a photo once; a coach’s take-off reaches posts', () => {
    assert.match(readCode('lib/club-photos-club.ts'), /async function placementsOf[^]*?\.in\('place', \['team_page', 'banner'\]\)/);
    const staff = readCode('lib/club-photos-staff.ts');
    assert.doesNotMatch(staff, /\.is\('taken_off_at', null\)\.maybeSingle\(\)/, 'no read assumes one live place per photo');
    assert.match(staff, /find\(p => p\.place !== 'news'\)/, 'a request is pinned to the page place when there is one');
    assert.match(functionBody(readCode('lib/club-photos-coach.ts'), 'takeTeamPhotoOff'), /\.in\('place', \['team_page', 'news'\]\)/);
  });
});

describe('a win follows its game, in the database', () => {
  it('a change to the result, scores, scrimmage or copy marks, cancel or type settles the game’s win post', () => {
    assert.match(MIG, /CREATE TRIGGER news_wins_follow_the_game\s+AFTER UPDATE OF result, team_score, opponent_score, is_scrimmage, source_tournament_game_id, status, event_type/);
    assert.match(MIG, /CREATE TRIGGER news_wins_follow_the_team AFTER UPDATE OF schedule_visibility, is_archived ON public\.rep_teams/);
  });
  it('the database’s win rule and the app’s are the same test', () => {
    const sql = sqlFn('news_win_fails');
    for (const piece of [/e\.result IS DISTINCT FROM 'win'/, /e\.status = 'cancelled'/, /e\.is_scrimmage IS TRUE/, /e\.source_tournament_game_id IS NOT NULL/,
      /e\.event_type NOT IN \('league_game', 'tournament_game'\)/, /e\.team_score <= e\.opponent_score/, /schedule_visibility IS DISTINCT FROM 'public_link'/]) {
      assert.match(sql, piece);
    }
    const ts = functionBody(readCode('lib/club-news-rules.ts'), 'newsWinFails');
    for (const piece of [/g\.result !== 'win'/, /g\.status === 'cancelled'/, /g\.isScrimmage === true/, /g\.sourceTournamentGameId/,
      /g\.eventType !== 'league_game' && g\.eventType !== 'tournament_game'/, /g\.teamScore <= g\.opponentScore/]) {
      assert.match(ts, piece);
    }
  });
  it('a win goes up only while it is one, and a post that goes takes its photos down first (their 12 months)', () => {
    assert.match(sqlFn('news_posts_hold_together'), /IF NEW\.state = 'on_site' THEN[^]*?news_win_fails\(NEW\.source_event_id\) IS NOT NULL/);
    assert.match(MIG, /CREATE TRIGGER news_posts_leave_their_photos BEFORE DELETE ON public\.news_posts/);
  });
});

describe('nothing a person types becomes an automatic post', () => {
  it('there is no stored sentence, "is a win" or "showable"', () => {
    const table = MIG.slice(MIG.indexOf('CREATE TABLE IF NOT EXISTS public.news_posts'), MIG.indexOf('-- One fact, one post.'));
    assert.doesNotMatch(table, /\b(sentence|is_win|showable|may_show|body_text)\b/);
    assert.match(table, /kind IN \('tryouts', 'spots'\) AND headline IS NULL AND details IS NULL AND own_line IS NULL AND link_url IS NULL/);
    assert.match(table, /kind = 'win' AND headline IS NULL AND details IS NULL AND link_url IS NULL/);
  });
  it('the automatic sentences take no field a person’s name can reach (team, opponent, place, division, season, days only)', () => {
    const words = readCode('lib/club-news-words.ts');
    for (const fn of ['winHeadline', 'winPlaceLine', 'tryoutsHeadline', 'tryoutsDaysLine', 'spotsLeftHeadline', 'spotsFullHeadline', 'spotsLine', 'spotsLink']) {
      const at = words.search(new RegExp(`export (const|function) ${fn}\\b`));
      assert.ok(at >= 0, fn);
      // The whole parameter list, up to its closing "): " (a function-form builder's list opens with a "{" of its own, so
      // slicing to the first brace read none of it: /review 4A).
      const end = words.indexOf('): ', at);
      assert.ok(end > at, `${fn}: its parameter list ends in "): "`);
      const sig = words.slice(at, end);
      assert.doesNotMatch(sig, /\b(first|last|player|child|guardian|parent|coach|member|email)\w*/i, `${fn}: ${sig}`);
    }
  });
  it('a win whose coach-typed opponent or place names a rostered player is never shown or offered', () => {
    assert.match(readCode('lib/club-news-server.ts'), /findRosteredName\(\[g\.opponent, g\.location\], roster\)/);
  });
  it('the name check reads rep AND house league rosters', () => {
    const src = readCode('lib/club-news-server.ts');
    assert.match(src, /from\('rep_roster_players'\)/);
    assert.match(src, /from\('league_registrations'\)\.select\('player_first_name, player_last_name/);
  });
  it('nothing in News calls Meta, an AI service, or anything outside our own database', () => {
    for (const f of NEWS_LIBS) {
      const src = readCode(f);
      assert.doesNotMatch(src, /\bfetch\(|graph\.facebook|oembed|api\.instagram|anthropic|openai|@ai-sdk/i, f);
    }
  });
});

describe('the house posture', () => {
  it('RLS on, nothing to anon or authenticated, every function revoked from PUBLIC and granted to the service role only', () => {
    assert.match(MIG, /ALTER TABLE public\.news_settings ENABLE ROW LEVEL SECURITY;/);
    assert.match(MIG, /ALTER TABLE public\.news_posts ENABLE ROW LEVEL SECURITY;/);
    assert.match(MIG, /REVOKE ALL ON public\.news_settings, public\.news_posts FROM anon, authenticated;/);
    for (const m of MIG.matchAll(/CREATE OR REPLACE FUNCTION public\.(\w+)\(/g)) {
      assert.match(MIG, new RegExp(`REVOKE ALL ON FUNCTION public\\.${m[1]}\\([^)]*\\) FROM PUBLIC, anon, authenticated;`), m[1]);
    }
    for (const m of MIG.matchAll(/LANGUAGE (?:plpgsql|sql)[^$]*?\$\$/g)) assert.match(m[0], /SECURITY DEFINER SET search_path = public, pg_temp/);
  });
  it('the dev fixture proves each rule (and ends by raising, so it writes nothing)', () => {
    const fx = readSource('tests/sql/club-news-fixture.sql');
    assert.match(fx, /raise exception 'CLUB NEWS FIXTURE OK: %\/15', v_ok;/);
  });
});

// Club Website Stage 4, Session 4A: the guard tests, the database half (build prompt Session 4A step 5). The behaviour itself is
// proved on dev by tests/sql/club-news-fixture.sql (15 checks, rolled back); this file holds the source to what was proved, so
// a later edit can't quietly undo it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, functionBody, readCode, readSource } from './_source-code.ts';

const MIG = readSource('supabase/migrations/585_a_club_posts_its_news.sql');
const sqlFn = (name: string): string => {
  const at = MIG.indexOf(`FUNCTION public.${name}(`);
  assert.ok(at >= 0, `585 defines ${name}`);
  return MIG.slice(at, MIG.indexOf('$$;', MIG.indexOf('$$', at) + 2));
};
const NEWS_LIBS = ['lib/club-news-rules.ts', 'lib/club-news-words.ts', 'lib/club-news-server.ts', 'lib/club-photos-news.ts', 'lib/club-news-desk.ts'];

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
  it('4. one place per photo has ONE home; the club’s window speaks of a post place when that is the photo’s only one (4B carry-ins 1, 9)', () => {
    const club = readCode('lib/club-photos-club.ts');
    // The row's place: a live page place first, then a News place in a post that is up, then the latest way it came off.
    const rows = functionBody(club, 'rowPlaces');
    assert.ok(rows.indexOf('page && isLive(page)') < rows.indexOf('isLive(p) && p.postUp'), 'a live page place speaks first');
    assert.match(rows, /taken_down_source === 'answer' \|\| p\.taken_down_source === 'platform'/, 'a No or our take-off from a post speaks');
    // Choose it again and Put it on the team page act on the PAGE place only.
    assert.match(club, /const pagePlaces = \(rows: readonly PlaceRow\[\]\)[^\n]*p\.place !== 'news'/);
    assert.match(functionBody(club, 'placeIfOpen'), /pagePlaces\(placements\)/);
    // The one helper, used by every reader that names a photo once.
    assert.match(readCode('lib/club-photos.ts'), /export function onePlacePerPhoto/);
    const staff = readCode('lib/club-photos-staff.ts');
    assert.doesNotMatch(staff, /\.is\('taken_off_at', null\)\.maybeSingle\(\)/, 'no read assumes one live place per photo');
    assert.doesNotMatch(staff + club, /had\.place === 'news' && p\.place !== 'news'/, 'the preference is copied nowhere');
    for (const fn of ['staffPhotoDoor', 'tellClub']) assert.match(functionBody(staff, fn), /onePlacePerPhoto\(/, fn);
    assert.match(functionBody(club, 'openDecisions'), /onePlacePerPhoto\(/);
    assert.match(functionBody(readCode('lib/club-photos-coach.ts'), 'takeTeamPhotoOff'), /\.in\('place', \['team_page', 'news'\]\)/);
  });
  it('a staff request lasts while ANY place of its photo is live, not only the place it is pinned to (4B carry-in 2)', () => {
    const door = functionBody(readCode('lib/club-photos-staff.ts'), 'staffPhotoDoor');
    assert.match(door, /const upNow = photo\.state === 'removed' \? undefined : liveOfPhoto\.get\(r\.photo_id\)/);
    assert.match(door, /if \(upNow\) \{/);
    assert.match(functionBody(readCode('lib/club-photos-club.ts'), 'openDecisions'), /\.in\('photo_id', ids\)\.is\('taken_down_at', null\)\.is\('taken_off_at', null\)/);
  });
  it('a coach sees a photo that is only in a post that is up (4B carry-in 3)', () => {
    const coach = readCode('lib/club-photos-coach.ts');
    assert.match(functionBody(coach, 'teamPhotoList'), /teamPhotosInPostsUp\(/);
    assert.match(functionBody(coach, 'teamPhotosOnSite'), /teamPhotosInPostsUp\(/);
    assert.match(functionBody(coach, 'teamPhotosInPostsUp'), /postsUp\(orgId, postIds\)/);
    assert.match(functionBody(readCode('lib/club-photos-news.ts'), 'postsUp'), /\.eq\('state', 'on_site'\)/, 'a draft’s place is never read as on the site');
  });
  it('a no-team photo in a post always carries its "no one recognizable" tick: the table refuses one without (4B carry-in 5)', () => {
    // So news_photo_place needs no check of its own: no such photo can exist to take a slot.
    const MIG559 = readCode('supabase/migrations/559_a_club_keeps_its_photos_privately.sql');
    assert.match(MIG559, /CONSTRAINT photos_no_team_is_unrecognizable CHECK \(\s*team_id IS NOT NULL OR \(no_one_recognizable_at IS NOT NULL AND no_one_recognizable_version IS NOT NULL\)\)/);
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

// ── Session 4B: the club's side ──────────────────────────────────────────────────────────────────────────────────────
describe('the club’s side of News (Session 4B)', () => {
  const desk = readCode('lib/club-news-desk.ts');
  it('the name check runs at every save over every typed field, and asks once, never refuses, photos or not (owner 2026-12-02)', () => {
    // One gate for all three saves: every typed field; the photo count only chooses the question's words.
    assert.match(functionBody(desk, 'saveClubPost'), /nameGate\(org\.id, \{ headline, details \}, photoIds\.length, input\.allowName, seesLeague\)/);
    assert.match(functionBody(desk, 'postWin'), /nameGate\(org\.id, \{ own_line: ownLine \}, photoIds\.length, input\.allowName, seesLeague\)/);
    assert.match(functionBody(desk, 'saveWin'), /nameGate\(org\.id, \{ own_line: ownLine \}, photoIds\.length, input\.allowName, seesLeague\)/);
    const gate = functionBody(desk, 'nameGate');
    assert.match(gate, /nameCheck\(orgId, fields, seesLeague\)/);
    assert.match(gate, /return \{ ok: false, code: 'name_ask', hit, photos: photoCount \}/);
    // Put it back asks the same question (the 2026-12-02 policies: "asked to confirm before the post goes up"; /review).
    assert.match(functionBody(desk, 'putDeskPostBack'), /nameGate\(org\.id, \{ headline: row\.headline, details: row\.details, own_line: row\.own_line \},\s*await postPhotosToReturn\(org\.id, postId\), allowName, seesLeague\)/);
    assert.match(readCode('app/api/admin/news/route.ts'), /putDeskPostBack\(ctx\.org, today, userId, body\.postId, body\.allowName, seesLeague\)/);
    // ⚖ The refusal is retired everywhere: a club's own words are the club's.
    for (const f of ['lib/club-news-desk.ts', 'lib/club-news-server.ts', 'components/admin/kit/club/news/NewsWindows.tsx']) {
      assert.doesNotMatch(readCode(f), /name_refused/, f);
    }
  });
  it('a club’s confirmed words are never hidden or taken down later for a name (owner 2026-12-02, retiring the re-check)', () => {
    // The club's side never takes a post down when it reads; the public read checks only the site's own words (a win's opponent).
    assert.doesNotMatch(desk, /recheckUpPosts|nameRefusal|postHasPhotosToReturn|takePostDown\([^)]*null\)/);
    assert.doesNotMatch(functionBody(desk, 'putDeskPostBack'), /takePostDown/);
    assert.match(functionBody(desk, 'readNewsDesk'), /const core = await readNewsCore\(org, today\);\n  const up = /);
    // What OUR code writes beside a photo stays name-free: the alt text is fixed, never the club's headline (/review 2026-12-02).
    assert.match(readCode('app/[orgSlug]/news/[postId]/page.tsx'), /alt=\{NEWS_PHOTO_ALT\}/);
    assert.doesNotMatch(readCode('app/[orgSlug]/news/[postId]/page.tsx'), /alt=\{[^}]*headline/);
    const core = functionBody(readCode('lib/club-news-server.ts'), 'readNewsCore');
    assert.doesNotMatch(core, /findRosteredName\(\[r\./);
    assert.match(core, /!findRosteredName\(\[g\.opponent, g\.location\], roster\)/);
  });
  it('the name question is never a roster look-up: a house league player is named only to a seat that opens house league (/legal)', () => {
    // The one name check News shares with the trophy case (lib/club-name-check.ts, Stage 8 /simplify), and News asks it.
    assert.match(desk, /import \{ nameCheck, type NameHitOf \} from '\.\/club-name-check';/);
    assert.match(readCode('lib/club-name-check.ts'), /if \(\(hit\.source === 'league' && !seesLeague\) \|\| hit\.readable === false\) return \{ name: null, team: null \}/);
    // A released or past rep place still counts as a name, but the question does not name it (Photos' pick shows active and call-up only).
    assert.match(readCode('lib/club-news-server.ts'), /readable: p\.status === 'active' \|\| p\.status === 'callup'/);
    assert.match(readCode('app/api/admin/news/route.ts'), /const seesLeague = houseLeagueAccess\(ctx, ctx\.org, null\)\.read;/);
    assert.match(readCode('lib/club-news-server.ts'), /source: 'league' as const/);
  });
  it('the public read is cached per club (tagged), its photos never are, and every club write forgets it (carry-in 8)', () => {
    const server = readCode('lib/club-news-server.ts');
    assert.match(functionBody(server, 'cachedNewsCore'), /unstable_cache\([^]*tags: \[clubNewsTag\(org\.id\)\]/);
    assert.match(functionBody(server, 'readClubNews'), /cachedNewsCore\(org, today\)[^]*postPhotosShowing\(/);
    assert.match(functionBody(server, 'forgetClubNews'), /revalidateTag\(clubNewsTag\(orgId\), \{ expire: 0 \}\)/);
    for (const fn of ['saveClubPost', 'postWin', 'saveWin', 'skipWin', 'takeDeskPostDown', 'putDeskPostBack', 'deleteDeskPost', 'saveDeskSettings']) {
      assert.match(functionBody(desk, fn), /forgetClubNews\(org\.id\)/, fn);
    }
    // The club's own screens read uncached: a write shows at once.
    assert.doesNotMatch(desk, /cachedNewsCore|readClubNews\(/);
  });
  it('only an owner or admin saves the switches (N16)', () => {
    assert.match(readCode('app/api/admin/news/route.ts'), /case 'settings':\s*if \(!records\) return NextResponse\.json\(\{ error: 'Not found' \}, \{ status: 404 \}\);/);
  });
});

// ── Session 4C close: who confirmed a player's name (owner 2026-12-02; /legal's SHOULD; mig 588) ─────────────────────────────
describe('a post remembers who confirmed that it names a player', () => {
  const desk = readCode('lib/club-news-desk.ts');
  const MIG588 = readSource('supabase/migrations/588_a_post_remembers_who_confirmed_a_players_name.sql');
  it('a confirm is real only when the roster really names someone AND the club said "Post it anyway" — never on the word alone', () => {
    const gate = functionBody(desk, 'nameGate');
    // The roster is read even when allowName is true; a confirm needs a hit.
    assert.match(gate, /const hit = await nameCheck\(orgId, fields, seesLeague\);\n\s*if \(!hit\) return \{ ok: true, confirm: false \};\n\s*if \(allowName === true\) return \{ ok: true, confirm: true \};/);
    assert.doesNotMatch(gate, /if \(allowName === true\) return \{ ok: true, confirm: true \};[^]*nameCheck/);
  });
  it('the record holds a person and a day, never the player’s name, and replaces the earlier one', () => {
    const rec = between(desk, 'const confirmRecord', 'export type DeskRefusal');
    assert.match(rec, /names_player_confirmed_by: userId, names_player_confirmed_at: now/);
    assert.match(rec, /names_player_confirmed_by: null, names_player_confirmed_at: null/);
    assert.doesNotMatch(rec.replace(/names_player_confirmed_\w+/g, ''), /hit|\bname\b|first|last/);
    assert.doesNotMatch(MIG588, /player_name|first_name|last_name/i);
  });
  it('every save that puts words up writes it (a draft save never does); put it back writes it after the post is up', () => {
    const save = between(desk, 'export async function saveClubPost', 'export async function postWin');
    // The record is built only inside the goingUp branch; a draft save adds nothing to the row's confirm columns.
    assert.match(save, /let confirmed = \{\};\n\s*if \(goingUp\) \{[^]*confirmed = confirmRecord\(gate\.confirm, userId, now\);\n\s*\}/);
    assert.match(save, /\.\.\.confirmed,/);
    assert.doesNotMatch(save, /\.\.\.confirmRecord/);
    assert.match(between(desk, 'export async function postWin', 'export async function saveWin'), /\.\.\.confirmRecord\(gate\.confirm, userId, now\)/);
    assert.match(between(desk, 'export async function saveWin', 'export async function skipWin'), /\.\.\.confirmRecord\(gate\.confirm, userId, now\)/);
    const back = between(desk, 'export async function putDeskPostBack', 'export async function reopenDeskPost');
    assert.match(back, /confirm = gate\.confirm;/);
    assert.match(back, /if \(confirm !== null\) \{/);
    // The record is written while the post is still down, so a failed write never leaves a post that is up with no record.
    assert.ok(back.indexOf('if (confirm !== null) {') < back.indexOf('await putPostBack('), 'the record goes in before the post goes up');
    assert.match(back, /\.eq\('state', 'taken_down'\);/);
    // A draft shows no "Names a player" line: its words may have changed since.
    assert.match(between(desk, 'export async function readDeskPost', 'export async function readReadyWin'), /namesConfirmed: confirmedAt && row\.state !== 'draft'/);
  });
  it('only the club’s window reads it: the public core and every public page never select it', () => {
    assert.doesNotMatch(readCode('lib/club-news-server.ts'), /names_player_confirmed/);
    for (const f of ['app/[orgSlug]/news/[postId]/page.tsx', 'app/[orgSlug]/news/page.tsx', 'lib/club-home-data.ts', 'components/public/ClubNewsParts.tsx']) {
      assert.doesNotMatch(readCode(f), /names_player_confirmed|namesConfirmed/, f);
    }
    assert.match(between(desk, 'export async function readDeskPost', 'export async function readReadyWin'), /names_player_confirmed_by, names_player_confirmed_at/);
  });
  it('the database lets both columns change after the row exists, and keeps a person from standing without a day', () => {
    assert.match(MIG588, /'created_by', 'names_player_confirmed_by', 'names_player_confirmed_at'\]/);
    assert.match(MIG588, /CHECK \(names_player_confirmed_by IS NULL OR names_player_confirmed_at IS NOT NULL\)/);
    assert.match(MIG588, /REFERENCES auth\.users\(id\) ON DELETE SET NULL/);
    assert.match(MIG588, /CREATE INDEX IF NOT EXISTS news_posts_names_player_confirmed_by_idx/);
  });
});

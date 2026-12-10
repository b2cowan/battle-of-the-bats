import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource } from './_source-code.ts';

/**
 * WHAT THE CLUB READS WHEN OUR STAFF TAKE A NEWS POST OR A TROPHY OFF ITS SITE (Club Website Stage 8 follow-ups, Phase D,
 * Session 3; D1, D2; the drawing's tab 5). Session 2's database is the hold; these pin the club's screens to it:
 *   1. the club's read of a request carries the dates and never the reason, who asked or who at FieldLogicHQ acted;
 *   2. a post or trophy our staff hold offers the club no Post and no Put it back, whatever the window shows;
 *   3. the words the club reads never say "automatic" and never carry a reason;
 *   4. the two ways the club could still change a held item (a stale save, a clear-the-line) cannot put anything back up.
 */

const HOLDS = readCode('lib/club-site-holds.ts');
const NEWS_DESK = readCode('lib/club-news-desk.ts');
const NEWS_WINDOWS = readCode('components/admin/kit/club/news/NewsWindows.tsx');
const TROPHY_WINDOWS = readCode('components/admin/kit/club/trophies/TrophyWindows.tsx');
const NEWS_WORDS = readSource('lib/club-news-words.ts');
const TROPHY_WORDS = readSource('lib/club-trophies-words.ts');

describe('the club reads a request without its reason or its people', () => {
  it('reads the two dates and the item ids, never the staff reasons or addresses', () => {
    assert.match(HOLDS, /\.select\('told_at, taken_off_at, news_post_id, trophy_id,/);
    for (const col of ['told_reason', 'taken_off_reason', 'put_back_reason', 'told_by_email', 'taken_off_by_email', 'put_back_by_email']) {
      assert.doesNotMatch(HOLDS, new RegExp(col), `the club's read never selects ${col}`);
    }
  });

  it('told means taken-off-not-yet: a taken-off request is no longer a ten-day notice', () => {
    assert.match(HOLDS, /r\.news_post_id && !r\.taken_off_at/);
    assert.match(HOLDS, /r\.trophy_id && !r\.taken_off_at/);
  });
});

describe('a held item offers no way back up', () => {
  /** The footer branch our staff's take-down gets, between its own test and the next one. */
  const staffFooter = NEWS_WINDOWS.slice(NEWS_WINDOWS.indexOf('staffDown ? ('), NEWS_WINDOWS.indexOf('isDown && post?.canPutBack ? ('));

  it('the News window\'s staff-down footer has Save changes only; Delete is the quiet door under the fields', () => {
    assert.ok(staffFooter.length > 40, 'the staff-down footer branch exists');
    assert.doesNotMatch(staffFooter, /put_back|W\.putBack|send\('post'\)|W\.post\b|reopen|W\.editIt/);
    assert.doesNotMatch(staffFooter, /W\.delete/);
    assert.match(staffFooter, /send\('save'\)/);
    assert.match(NEWS_WINDOWS, /isDown && post\.canDelete && \(\s*<div className=\{css\.rareDoor\}>/);
  });

  it('a held post is never offered Put it back by the read either', () => {
    assert.match(NEWS_DESK, /canPutBack: !held && /);
  });

  it('the trophy window\'s Put it back is gone while our staff hold the trophy', () => {
    assert.match(TROPHY_WINDOWS, /\{!row\?\.held && <button[\s\S]*?\{W\.putBack\}<\/button>\}/);
  });

  it('a win our staff hold gets only a clear-the-line button, never Post or Put it back', () => {
    const at = NEWS_WINDOWS.indexOf("post.staff?.state === 'down' && post.ownLine ?");
    assert.ok(at > 0, 'the win window has the held branch');
    const branch = NEWS_WINDOWS.slice(at, NEWS_WINDOWS.indexOf('post.canPutBack ?', at));
    assert.match(branch, /clearLine\(\)/);
    assert.doesNotMatch(branch, /put_back|post_win/);
  });
});

describe('the two writes the club still has on a held item cannot put it back up', () => {
  it('saving a post our staff took down changes its words and nothing else', () => {
    const at = NEWS_DESK.indexOf('if (staffDown) {');
    assert.ok(at > 0, 'saveClubPost has the staff-down branch');
    const branch = NEWS_DESK.slice(at, NEWS_DESK.indexOf("if (input.action === 'save' && existing.state !== 'on_site')", at));
    assert.match(branch, /if \(input\.action !== 'save'\) return \{ ok: false, code: 'held' \}/);
    assert.match(branch, /\.update\(\{ headline, details, edited_by: userId, edited_at: savedAt, \.\.\.downRecord/);
    assert.doesNotMatch(branch, /state: 'on_site'|syncPhotos/);
    assert.match(branch, /nameGate\(/, 'words saved while down are name-checked: staff may put the post back with no check of their own');
    assert.match(branch, /\.eq\('state', 'taken_down'\)\.eq\('taken_down_reason', 'staff'\)\.select\('id'\)/);
    assert.match(branch, /if \(!written\?\.length\) return \{ ok: false, code: 'gone' \}/);
  });

  it('a win our staff took down only has its own line cleared, never reworded', () => {
    const at = NEWS_DESK.indexOf("was?.state === 'taken_down' && was.taken_down_reason === 'staff'");
    assert.ok(at > 0, 'saveWin has the held branch');
    const branch = NEWS_DESK.slice(at, NEWS_DESK.indexOf('const gate = await nameGate', at));
    assert.match(branch, /if \(ownLine\) return \{ ok: false, code: 'held' \}/);
    assert.match(branch, /own_line: null/);
    assert.doesNotMatch(branch, /state: 'on_site'/);
  });
});

describe('the words the club reads', () => {
  const lines = (src: string, names: string[]) => names.map(n => {
    const m = src.match(new RegExp(`${n}[^\\n]*\\n?[^\\n]*`));
    assert.ok(m, `${n} is in the words`);
    return m[0];
  });

  it('never say automatic, and never carry a reason', () => {
    const news = lines(NEWS_WORDS, ['takenDownNotice', 'heldWinNotice', 'staffToldLead', 'staffToldBody', 'nameToTakeOutBy']);
    const trophy = lines(TROPHY_WORDS, ['takenOffChip', 'staffToldTrophyLead', 'staffToldTrophyBody', 'takenOffTrophyNotice']);
    for (const line of [...news, ...trophy]) {
      assert.doesNotMatch(line, /automatic/i, line);
      assert.doesNotMatch(line, /reason/i, line);
    }
  });

  it('the notice says the ten days end with FieldLogicHQ taking the whole item off, and where to go if it is a mistake', () => {
    assert.match(NEWS_WORDS, /FieldLogicHQ will take the whole post off/);
    assert.match(TROPHY_WORDS, /FieldLogicHQ will take the whole trophy off/);
    assert.match(NEWS_WINDOWS, /PW\.staffNoticeMistake/);
  });
});

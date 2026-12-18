/**
 * Club Website Stage 9, Session 9C — the poster and the picture (owner rulings q1, q2, q5 = B 2026-12-18, q6, q8; drawing
 * CLUB_WEBSITE_STAGE9_DRAWINGS.html tabs 2 and 3; build prompt CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md "Session 9C").
 *
 *  1. The words: the four headlines, the page's own facts, and the "not open yet" scan line promising one email ONLY where
 *     the page offers "Email me".
 *  2. Sponsors (q5 = B): the season's own, first three; never on a tryout poster; never on the picture.
 *  3. The poster is one US-letter page that prints its words, the credit and the address, and survives a long headline.
 *  4. The four square pictures are unchanged: `paintGround` without a height draws the square it always drew, and the two
 *     square callers still call it that way (the score card and Season Wrapped never call it).
 *  5. The doors: each route sits behind the right that already changes that season or those tryouts.
 *  6. Never a photo, a scan count, a tracking tag, a link in the credit, or an upgrade prompt.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SHARE_KIT_CREDIT, SHARE_KIT_REASONS, SHARE_KIT_WORDS, kitRefusal, posterDayRange, seasonKitWords, tryoutKitWords,
  type ShareKitWords,
} from '../../lib/share-kit.ts';
import { buildSharePosterDoc, POSTER_SIZE } from '../../lib/share-kit-poster.ts';
import { paintGround, pictureLook } from '../../lib/share-picture-look.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

const look = { colour: '#1f5f6b', accent: '#c9a227', logoUrl: null };
const where = { pageUrl: 'https://www.fieldlogichq.ca/kestrel-bay/league/2027-house-league', address: 'www.fieldlogichq.ca/kestrel-bay' };
const season = { name: '2027 House League', registrationOpenAt: '2027-03-01T08:00:00Z', registrationCloseAt: '2027-04-15T23:59:00Z' };
const sponsors = ['Main Street Physio', 'Harbour Credit Union', 'Alder Fields Pizza', 'Fourth One'].map(name => ({ name, logoUrl: null }));

function seasonWords(over: Partial<Parameters<typeof seasonKitWords>[0]> = {}): ShareKitWords {
  return seasonKitWords({ ...look, ...where, clubName: 'Kestrel Bay Softball Association', state: 'open', season, earlyBird: null,
    emailOffered: false, sponsors: [], ...over });
}
function tryoutWords(over: Partial<Parameters<typeof tryoutKitWords>[0]> = {}): ShareKitWords {
  return tryoutKitWords({ ...look, ...where, clubName: 'Kestrel Bay Softball Association', state: 'open', teamName: 'U13 Ospreys',
    season: { year: 2027, name: '2027 Season' }, firstDay: '2027-09-11', lastDay: '2027-09-13', place: 'Lakeshore Dome',
    emailOffered: false, ...over });
}

describe('1. the words', () => {
  it('a season reads "Registration is open" with its close day, and "Registration opens {day}" before', () => {
    const open = seasonWords({ earlyBird: 'Save $20 through Sun, Mar 21' });
    assert.equal(open.headline, 'Registration is open');
    assert.deepEqual(open.facts, [
      { label: 'Sign up by', value: 'Thu, Apr 15' },
      { label: 'Early bird', value: 'Save $20 through Sun, Mar 21' },
    ]);
    assert.equal(open.scanLine, 'Scan to sign up');
    assert.equal(open.pictureLine, 'Sign up by Thu, Apr 15');
    const soon = seasonWords({ state: 'soon' });
    assert.equal(soon.headline, 'Registration opens Mon, Mar 1');
    assert.deepEqual(soon.facts, [{ label: 'Sign up', value: 'Mon, Mar 1 to Thu, Apr 15' }]);
    assert.equal(soon.pictureLine, 'Sign up Mar 1 to Apr 15');
  });

  it('a tryout reads "Tryouts are open" / "Tryouts are coming", its days and its one shared place', () => {
    const open = tryoutWords();
    assert.equal(open.headline, 'Tryouts are open');
    assert.equal(open.kicker, 'U13 Ospreys · for the 2027 season');
    assert.deepEqual(open.facts, [
      { label: 'Tryout days', value: 'Sat, Sep 11 to Mon, Sep 13' },
      { label: 'Where', value: 'Lakeshore Dome' },
    ]);
    assert.equal(open.scanLine, 'Scan to sign up for tryouts');
    assert.equal(open.pictureLine, 'Sat, Sep 11 to Mon, Sep 13 · Lakeshore Dome');
    const soon = tryoutWords({ state: 'soon', place: null });
    assert.equal(soon.headline, 'Tryouts are coming');
    assert.deepEqual(soon.facts.map(f => f.label), ['Tryout days'], 'days split across places name no place');
    assert.equal(soon.pictureLine, 'Sat, Sep 11 to Mon, Sep 13 · sign-ups open soon');
    assert.equal(posterDayRange('2027-09-11', '2027-09-11'), 'Sat, Sep 11');
  });

  it('"not open yet" promises one email only where the page offers "Email me"', () => {
    assert.equal(seasonWords({ state: 'soon', emailOffered: true }).scanLine, 'Scan to get one email when it opens');
    assert.equal(seasonWords({ state: 'soon', emailOffered: false }).scanLine, 'Scan for the details');
    assert.equal(tryoutWords({ state: 'soon', emailOffered: true }).scanLine, 'Scan to get one email when sign-ups open');
    assert.equal(tryoutWords({ state: 'soon', emailOffered: false }).scanLine, 'Scan for the tryout days');
    // Open says "sign up" whatever the email answer: there is nothing to wait for.
    assert.equal(seasonWords({ state: 'open', emailOffered: true }).scanLine, 'Scan to sign up');
  });

  it('the server asks the page\'s own "Email me" reader, never its own copy of the rule', () => {
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /seasonOpeningPage\(org\.slug, season\.slug\)/);
    assert.match(src, /tryoutOpeningPage\(org\.slug, team\.slug\)/);
    assert.doesNotMatch(src, /openingEmailOn\(|openingEmailOffered\(/);
  });
});

describe('2. sponsors (q5 = B)', () => {
  it('a season poster carries its first three; a tryout poster none', () => {
    assert.deepEqual(seasonWords({ sponsors }).sponsors.map(s => s.name), ['Main Street Physio', 'Harbour Credit Union', 'Alder Fields Pizza']);
    assert.deepEqual(tryoutWords().sponsors, []);
  });
  it('are the season\'s age groups\' own places, the read the schedule and standings pages use', () => {
    assert.match(read('lib/share-kit-server.ts'), /divisionSponsorsFor\(orgId, divisionIds\)/);
  });
  it('never reach the picture', () => {
    assert.doesNotMatch(read('lib/share-kit-picture.ts'), /\.sponsors\b/);
  });
});

describe('3. the poster file', () => {
  it('is one US-letter page with its words, the address and the plain credit', async () => {
    const { jsPDF } = await import('jspdf');
    const doc = buildSharePosterDoc(jsPDF, seasonWords({ sponsors, earlyBird: 'Save $20 through Sun, Mar 21' }),
      { logoDataUrl: null, qrDataUrl: null, sponsorLogos: [null, null, null] });
    assert.equal(doc.getNumberOfPages(), 1);
    const size = doc.internal.pageSize;
    assert.ok(Math.abs(size.getWidth() - POSTER_SIZE.width) < 0.01 && Math.abs(size.getHeight() - POSTER_SIZE.height) < 0.01);
    const out = doc.output() as string;
    // The headline may wrap (it is set large), so its words are checked, not its one line.
    for (const text of ['Registration', 'open', 'Sign up by', 'Thu, Apr 15', 'Scan to sign up', SHARE_KIT_CREDIT,
      'Thank you to our sponsors', 'Main Street Physio', 'Alder Fields Pizza']) {
      assert.ok(out.includes(text), `prints "${text}"`);
    }
    assert.ok(!out.includes('Fourth One'), 'a fourth sponsor is never printed');
  });

  it('a very long headline and club name still make one page (the body shrinks, never spills)', async () => {
    const { jsPDF } = await import('jspdf');
    const words = { ...tryoutWords({ teamName: 'U13 Kestrel Bay Ospreys Competitive Select Program Team' }),
      clubName: 'The Kestrel Bay and District Minor Softball and Baseball Association of the Northern Shore' };
    const doc = buildSharePosterDoc(jsPDF, words, { logoDataUrl: null, qrDataUrl: null, sponsorLogos: [] });
    assert.equal(doc.getNumberOfPages(), 1);
  });
});

describe('4. the four square pictures are unchanged', () => {
  it('paintGround with no height paints the square it always painted', () => {
    const calls: unknown[][] = [];
    const ctx = {
      createLinearGradient: (...a: unknown[]) => { calls.push(['gradient', ...a]); return { addColorStop: () => {} }; },
      fillRect: (...a: unknown[]) => { calls.push(['fill', ...a]); },
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;
    paintGround(ctx, 1080, pictureLook('#1f5f6b'));
    assert.deepEqual(calls, [['gradient', 0, 0, 432, 1080], ['fill', 0, 0, 1080, 1080]]);
    calls.length = 0;
    paintGround(ctx, 1080, pictureLook('#1f5f6b'), 1350);
    assert.deepEqual(calls, [['gradient', 0, 0, 432, 1350], ['fill', 0, 0, 1080, 1350]]);
  });
  it('the square callers still call it without a height, and the score card and Season Wrapped not at all', () => {
    assert.match(read('lib/award-share-picture.ts'), /paintGround\(ctx, SIZE, look\);/);
    assert.match(read('lib/keepsake-card.ts'), /paintGround\(ctx, SIZE, look\);/);
    assert.doesNotMatch(read('lib/share-card.ts'), /paintGround/);
    assert.doesNotMatch(read('lib/wrapped-share-card.ts'), /paintGround/);
    assert.match(read('lib/share-picture-look.ts'), /ctx\.fillText\('Made with FieldLogicHQ', size \/ 2, ruleY \+ 56\)/);
  });
});

describe('5. the doors', () => {
  it('the house league route needs the season\'s run right', () => {
    const src = read('app/api/admin/house-league/seasons/[seasonId]/share-kit/route.ts');
    assert.match(src, /houseLeagueRefusal\(ctx, 'run', season\)/);
  });
  it('the club admin\'s route needs the team\'s change right, inside the caller\'s level', () => {
    const src = read('app/api/admin/rep-teams/teams/[teamId]/share-kit/route.ts');
    assert.match(src, /repGroupScopeGuard\(ctx, team\.groupId\)/);
    assert.match(src, /refuseUnlessMayChangeTeam\(ctx, team\)/);
    assert.match(src, /hasModuleEntitlement\(ctx\.org, 'module_rep_teams'\)/);
  });
  it('the coach\'s route needs the tryouts capability (head coach, or an assistant given it)', () => {
    const src = read('app/api/coaches/[orgSlug]/teams/[teamId]/share-kit/route.ts');
    assert.match(src, /denyUnless\(assignment\.capabilities\.tryouts/);
  });
  it('the kit refuses a preview club and asks the public page\'s own rule', () => {
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /if \(org\.isPreview\) return 'preview'/);
    assert.match(src, /publicClubRefusal\(org, page\)/);
  });
  it('the code and the address use the club\'s own web address only while it is connected, and print a home only when there is one', () => {
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /host\.status === 'connected' \? `https:\/\/\$\{host\.host\}` : null/);
    assert.match(src, /const hasHome = isPublicClubSiteOpen\(org\) && hasModuleEntitlement\(org, 'module_public_site'\)/);
    assert.match(src, /address: \(hasHome \? home : pageUrl\)/);
  });
  it('the season door is exactly View season page\'s button, absent on a draft, for whoever can run the season', () => {
    const src = read('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx');
    assert.match(src, /season\.status !== 'draft' && orgSlug \? \(\s*<span className=\{s\.subActions\}>/);
    assert.match(src, /access\?\.run \? \(\s*<button[\s\S]{0,120}className=\{`btn btn-outline \$\{ck\.iconOnlyPhone\}`\}/);
  });
});

describe('6. never', () => {
  it('a photo, a player, a scan count or a tag on the code', () => {
    for (const f of ['lib/share-kit.ts', 'lib/share-kit-server.ts', 'lib/share-kit-poster.ts', 'lib/share-kit-picture.ts', 'components/shared/ShareKitWindow.tsx']) {
      const src = read(f);
      assert.doesNotMatch(src, /photo_?url|photoUrl|\bphotos\b|player_?name|playerName|utm_|\bscans?\s*:/i, f);
    }
    // The code is the page's own address: built from pageUrl alone, nothing appended.
    assert.match(read('lib/share-kit-server.ts'), /rulesQrDataUrl\(words\.pageUrl\)/);
    assert.ok(!where.pageUrl.includes('?'));
  });
  it('a link or a web address in the credit, or an upgrade prompt in a reason', () => {
    assert.equal(SHARE_KIT_CREDIT, 'Made with FieldLogicHQ');
    for (const reason of Object.values(SHARE_KIT_REASONS)) assert.doesNotMatch(reason, /upgrade|plan\b|buy|price/i);
    const refused = kitRefusal('noDays', 'U13 Ospreys tryouts');
    assert.equal(refused.ok, false);
    assert.equal(SHARE_KIT_WORDS.download, 'Download poster');
  });
});

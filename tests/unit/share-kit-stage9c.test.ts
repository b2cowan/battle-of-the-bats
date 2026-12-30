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
  SHARE_KIT_CREDIT, SHARE_KIT_REASONS, SHARE_KIT_WORDS, kitRefusal, posterDayRange, posterTryoutDays, seasonKitWords, tryoutKitWords,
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
    season: { year: 2027, name: '2027 Season' }, days: ['2027-09-11', '2027-09-12', '2027-09-13'], place: 'Lakeshore Dome',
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

  it('tryout days never imply a day with no tryout: a range only when the days run one after another', () => {
    assert.equal(posterTryoutDays(['2027-09-11']), 'Sat, Sep 11');
    assert.equal(posterTryoutDays(['2027-09-11', '2027-09-12', '2027-09-13']), 'Sat, Sep 11 to Mon, Sep 13');
    // The 11th and the 13th only: the page says "Two days from …", so the poster does too (not a range over the 12th).
    assert.equal(posterTryoutDays(['2027-09-11', '2027-09-13']), 'Two days from Sat, Sep 11');
    assert.equal(posterTryoutDays(['2027-09-11', '2027-09-18', '2027-09-25']), 'Three days from Sat, Sep 11');
    // Two sessions on one day are one day; month ends and year ends still run on.
    assert.equal(posterTryoutDays(['2027-09-11', '2027-09-11', '2027-09-12']), 'Sat, Sep 11 to Sun, Sep 12');
    assert.equal(posterTryoutDays(['2027-12-31', '2028-01-01']), 'Fri, Dec 31 to Sat, Jan 1');
    // Ten or more is said in digits, as the page says it.
    assert.equal(posterTryoutDays(['2027-09-01', '2027-09-03', '2027-09-04', '2027-09-05', '2027-09-06', '2027-09-07', '2027-09-08', '2027-09-09', '2027-09-10', '2027-09-11']),
      '10 days from Wed, Sep 1');
    const gap = tryoutWords({ days: ['2027-09-11', '2027-09-13'] });
    assert.deepEqual(gap.facts[0], { label: 'Tryout days', value: 'Two days from Sat, Sep 11' });
    assert.equal(gap.pictureLine, 'Two days from Sat, Sep 11 · Lakeshore Dome');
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

describe('3b. the poster never prints off the page or over the code', () => {
  // Every text the poster draws, with where it starts and how wide it is (jsPDF puts `text` on the instance, so wrap it there).
  async function drawn(words: ShareKitWords, assets = { logoDataUrl: null, qrDataUrl: null, sponsorLogos: [] as (string | null)[] }) {
    const { jsPDF } = await import('jspdf');
    const seen: { text: string; x: number; y: number; right: number }[] = [];
    class Spy extends jsPDF {
      constructor(o: ConstructorParameters<typeof jsPDF>[0]) {
        super(o);
        const real = this.text.bind(this) as (...a: unknown[]) => unknown;
        (this as unknown as { text: unknown }).text = (t: string | string[], x: number, y: number, ...rest: unknown[]) => {
          for (const line of Array.isArray(t) ? t : [t]) {
            const w = this.getTextWidth(line);
            const align = (rest[0] as { align?: string } | undefined)?.align;
            seen.push({ text: line, x, y, right: align === 'center' ? x + w / 2 : x + w });
          }
          return real(t, x, y, ...rest);
        };
      }
    }
    const doc = buildSharePosterDoc(Spy, words, assets);
    return { doc, seen };
  }
  const RIGHT_MARGIN = POSTER_SIZE.width - 0.52;

  it('a long unbroken web address is broken by letters, never run off the page', async () => {
    const { doc, seen } = await drawn({ ...seasonWords(), address: `www.${'a'.repeat(60)}.com` });
    assert.equal(doc.getNumberOfPages(), 1);
    for (const t of seen) assert.ok(t.right <= RIGHT_MARGIN + 0.01, `"${t.text.slice(0, 20)}" stays inside the margin (${t.right.toFixed(2)}in)`);
  });

  it('long facts at the smallest size keep one line each and stay above the code', async () => {
    const long = 'a very long place name that goes on and on '.repeat(5).trim();
    const words = { ...seasonWords({ sponsors }), facts: [{ label: 'Sign up by', value: long }, { label: 'Where', value: long }] };
    const { doc, seen } = await drawn(words);
    assert.equal(doc.getNumberOfPages(), 1);
    const codeTop = POSTER_SIZE.height - 1.85 - 0.3 - 3; // the code's top edge with sponsors at the foot
    const factLines = seen.filter(t => t.y > 1.7 && /place name|\.\.\./.test(t.text));
    assert.ok(factLines.length > 0 && factLines.every(t => t.y < codeTop - 0.05), 'no fact text lands on the code');
  });

  it('only three sponsor tiles are drawn, even if handed more', async () => {
    const { seen } = await drawn({ ...seasonWords(), sponsors }, { logoDataUrl: null, qrDataUrl: null, sponsorLogos: [null, null, null, null] });
    assert.ok(!seen.some(t => t.text.includes('Fourth One')));
  });

  it('a missing colour never throws', async () => {
    const { doc } = await drawn({ ...seasonWords(), colour: undefined as unknown as string, accent: undefined as unknown as string });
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
    // The club's one team gate (lib/club-team-route.ts) holds the module, the level scope and the change right.
    assert.match(read('app/api/admin/rep-teams/teams/[teamId]/share-kit/route.ts'), /resolveClubTeam\(req, teamId, \{ write: true \}\)/);
    const gate = read('lib/club-team-route.ts');
    assert.match(gate, /hasModuleEntitlement\(ctx\.org, 'module_rep_teams'\)/);
    assert.match(gate, /repGroupScopeGuard\(ctx, team\.groupId\)/);
    assert.match(gate, /refuseUnlessMayChangeTeam\(ctx, t\.team\)/);
  });
  it('the coach\'s route needs the tryouts capability (head coach, or an assistant given it)', () => {
    const src = read('app/api/coaches/[orgSlug]/teams/[teamId]/share-kit/route.ts');
    assert.match(src, /resolveCoachTeamAssignment\(orgSlug, teamId\)/); // sign-in, this club, this team, a live seat
    assert.match(src, /denyUnless\(gate\.assignment\.capabilities\.tryouts/);
  });
  it('the kit refuses a preview club and asks the public page\'s own rule', () => {
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /if \(org\.isPreview\) return 'preview'/);
    assert.match(src, /publicClubRefusal\(org, page\)/);
  });
  it('the code and the address use the club\'s own web address only while it is connected, and print a home only when there is one', () => {
    assert.match(read('lib/club-host.ts'), /host\.status === 'connected'\s*\? `https:\/\/\$\{host\.host\}`/);
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /clubHomeOrigin\(org\.slug, canonicalAppOrigin\(\)\)/);
    assert.match(src, /const hasHome = isPublicClubSiteOpen\(org\) && hasModuleEntitlement\(org, 'module_public_site'\)/);
    assert.match(src, /address: \(hasHome \? home : pageUrl\)/);
  });
  it('the season door is exactly View season page\'s button, absent on a draft, for whoever can run the season', () => {
    const src = read('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx');
    assert.match(src, /season\.status !== 'draft' && orgSlug && !tell \? \(\s*<span className=\{s\.subActions\}>/);
    assert.match(src, /access\?\.run \? \(\s*<button[\s\S]{0,120}className=\{`btn btn-outline \$\{ck\.iconOnlyPhone\}`\}/);
  });
  it('while "Tell families it’s open" shows, the card carries the same two doors by the same gate (Club seats Session 4C)', () => {
    assert.match(read('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx'), /<TellFamiliesCard[\s\S]{0,400}canPoster=\{canRun\} onPoster=/);
    const card = read('components/admin/kit/club/league/TellFamiliesCard.tsx');
    assert.match(card, /tell\.siteOn && <a href=\{pageHref\}/);
    assert.match(card, /canPoster && <button[^>]*onClick=\{onPoster\}/);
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

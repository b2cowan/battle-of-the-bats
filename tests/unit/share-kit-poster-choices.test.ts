/**
 * The season poster makes room for the club's choices in the ruled order (Club Website poster choices, session 9E; owner
 * ruling 2026-12-18, ask 2 = variant A; drawing CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html tab 2):
 *
 *   1 the code steps down, 3 in to 2½ in   2 the gaps tighten   3 the words shrink, never below headline 54 pt, facts 22 pt,
 *   description 18 pt   4 the divisions fold to one summary line   5 the description is cut to one line
 *   6 only then does anything print below a floor, and the window warns
 *
 * Each step happens only when needed. A poster that fits as it is (Sign up by alone) is the shipped poster, mark for mark
 * (the fixture is the plan the shipped layout made, captured before this session changed it). The tryout poster keeps the
 * shipped rules entirely (its choices are not decided).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seasonKitWords, tryoutKitWords, type ShareKitWords } from '../../lib/share-kit.ts';
import { planSharePoster, type PosterLogos, type PosterText, type SharePosterPlan } from '../../lib/share-kit-poster.ts';
import { POSTER_CHOICE_DEFAULTS, posterGaveSentence, type PosterChoices, type SeasonPosterFacts } from '../../lib/share-kit-choices.ts';

const { jsPDF } = await import('jspdf');
const fixture = JSON.parse(readFileSync(new URL('./share-kit-poster-shipped.fixture.json', import.meta.url), 'utf8')) as
  Record<string, { words: ShareKitWords; logos: PosterLogos; plan: SharePosterPlan }>;

const FOUR = [
  { name: 'U9 Rookies', born: 'Born 2017–2018' }, { name: 'U11', born: 'Born 2015–2016' },
  { name: 'U13', born: 'Born 2013–2014' }, { name: 'U15', born: 'Born 2011–2012' },
];
const DESCRIPTION = 'Indoor house league for every skill level. Every player gets a jersey, and every team plays every week from January to March.';
const OWN_90 = 'New players welcome! Every team plays every Saturday at Kestrel Bay Park, May to July 2027';
const NOTHING: Partial<PosterChoices> = { price: false, dates: false, divisions: false, earlyBird: false };

function season(choices: Partial<PosterChoices>, earlyBird: string | null = null, facts: Partial<SeasonPosterFacts> = {}): ShareKitWords {
  return seasonKitWords({
    colour: '#4a1569', accent: '#d4e157', logoUrl: null,
    pageUrl: 'https://www.fieldlogichq.ca/uat-rep-club/league/2026-fall', address: 'www.fieldlogichq.ca/uat-rep-club',
    clubName: 'UAT Rep Club', state: 'open',
    season: { name: '2026 Fall House League', registrationOpenAt: '2026-09-01T08:00:00', registrationCloseAt: '2026-12-31T23:59:00' },
    earlyBird, emailOffered: false,
    sponsors: [{ name: 'Walk Dental', logoUrl: null }, { name: 'Walk Gold Dental', logoUrl: null }],
    poster: {
      facts: { price: '$165 – $175', dates: 'Sat, Jan 9 to Sat, Mar 27', divisions: FOUR, divisionsSummary: 'Four divisions, born 2011–2018', description: DESCRIPTION, ...facts },
      choices: { ...POSTER_CHOICE_DEFAULTS, ...choices },
    },
  });
}
const plan = (w: ShareKitWords) => planSharePoster(jsPDF, w, { logoDataUrl: null, sponsorLogos: w.sponsors.map(() => null) });
const texts = (p: SharePosterPlan) => p.marks.filter((m): m is PosterText => m.kind === 'text');
const lines = (t: PosterText) => ([] as string[]).concat(t.text);

/** The sizes a reader judges from across the sidewalk: the headline, the facts (labels, values, divisions) and the
 *  description. */
function sizes(w: ShareKitWords, p: SharePosterPlan) {
  const rule = p.marks.find(m => m.kind === 'line');
  // The body: under the band, above the rule over the code.
  const body = texts(p).filter(t => t.y > 1.6 && rule?.kind === 'line' && t.y < rule.y1);
  const isHead = (t: PosterText) => lines(t).every(l => w.headline.includes(l)) && t.size > 18;
  const isDesc = (t: PosterText) => lines(t).some(l => DESCRIPTION.includes(l.replace(/\.\.\.$/, '')));
  const isOwn = (t: PosterText) => lines(t).every(l => OWN_90.includes(l));
  const facts = body.filter(t => t.text !== w.kicker && !isHead(t) && !isDesc(t) && !isOwn(t));
  return {
    head: Math.min(...body.filter(isHead).map(t => t.size)),
    facts: Math.min(...facts.map(t => t.size)),
    desc: body.filter(isDesc).map(t => t.size),
  };
}

const LADDER: [string, Partial<PosterChoices>, string | null][] = [
  ['Sign up by alone', NOTHING, null],
  ['price', { ...NOTHING, price: true }, null],
  ['price and season dates', { ...NOTHING, price: true, dates: true }, null],
  ['price and four divisions', { ...NOTHING, price: true, divisions: true }, null],
  ['ticked at first', {}, null],
  ['ticked at first, an early bird running', {}, 'Save $20 through Sun, Nov 30'],
  ['ticked at first, sponsors unticked', { sponsors: false }, null],
  ['ticked at first and a line of the club’s own', { ownLine: OWN_90 }, null],
  ['everything ticked', { description: true, ownLine: OWN_90 }, 'Save $20 through Sun, Nov 30'],
];

describe('the ladder says only what happened (/review 2026-12-18)', () => {
  it('long division names never cut a birth year short: the words shrink or the divisions fold first', () => {
    const long = [{ name: 'Under 13 Girls Gold', born: 'Born 2013–2014' }, { name: 'Under 15 Boys Silver', born: 'Born 2011–2012' }];
    const p = plan(season({ ...NOTHING, divisions: true }, null, { divisions: long, divisionsSummary: 'Two divisions, born 2011–2014' }));
    const cutYears = texts(p).filter(t => lines(t).some(l => /^Born .*\.\.\.$/.test(l)));
    assert.deepEqual(cutYears.map(t => t.text), []);
  });
  it('a description that already fits on one line is not reported as cut', () => {
    const p = plan(season({ description: true, ownLine: OWN_90 }, 'Save $20 through Sun, Nov 30', { description: 'Fun for all.' }));
    assert.equal(p.gave!.descOneLine, false);
  });
});

describe('the shipped posters are unchanged', () => {
  for (const key of ['seasonOneFact', 'seasonOneFactLogo', 'seasonSoonNoSponsors', 'tryoutOpen']) {
    it(`${key}: the same marks, mark for mark`, () => {
      const { words, logos, plan: shipped } = fixture[key];
      const now = planSharePoster(jsPDF, words, logos);
      assert.deepEqual(now.marks, shipped.marks);
      if (words.kind === 'season') {
        assert.deepEqual(now.gave, { code: 3, tight: false, shrank: false, folded: false, descOneLine: false, belowFloor: false });
      } else {
        assert.equal(now.gave, undefined, 'a tryout poster has nothing to say about choices');
      }
    });
  }
  // The one shipped poster that DOES change, by ruling (ask 2, variant A): Sign up by and Early bird used to shrink the
  // words with the code at 3 in; now the code steps down first and the words stay at full size.
  it('seasonEarlyBird: the code gives way first now (2½ in), and the words print at full size', () => {
    const { words, logos, plan: shipped } = fixture.seasonEarlyBird;
    const now = planSharePoster(jsPDF, words, logos);
    assert.notDeepEqual(now.marks, shipped.marks);
    assert.equal(now.gave?.code, 2.5);
    assert.equal(now.gave?.shrank, false);
    assert.equal(now.gave?.belowFloor, false);
    const sizes = now.marks.filter(m => m.kind === 'text').map(m => (m as { size: number }).size);
    assert.ok(sizes.includes(68) && sizes.includes(25), `headline 68 pt and facts 25 pt, got ${[...new Set(sizes)].join(', ')}`);
  });
  it('a one-fact poster with the choices on (nothing else offered) is the shipped poster', () => {
    const shipped = fixture.seasonOneFact;
    assert.deepEqual(plan(season(NOTHING)).marks, shipped.plan.marks);
  });
  it('the tryout poster keeps the shipped rules, even when it runs out of room', () => {
    const long = tryoutKitWords({
      colour: '#4a1569', accent: '#d4e157', logoUrl: null, pageUrl: 'https://x/t', address: 'www.fieldlogichq.ca/uat-rep-club',
      clubName: 'UAT Rep Club', state: 'open', teamName: 'U13 Ospreys', season: { year: 2027, name: '2027' },
      days: ['2027-01-09', '2027-01-16'], emailOffered: false,
      place: 'Kestrel Bay Community Centre and Arena, Rink 2, 4400 Kestrel Bay Road North, enter from the east lot by the doors',
    });
    const p = plan(long);
    assert.equal(p.gave, undefined);
    const qr = p.marks.find(m => m.kind === 'image' && m.role === 'qr');
    assert.equal(qr && 'w' in qr ? qr.w : null, 3, 'the code stays 3 in on a tryout poster');
  });
});

describe('each step happens in the ruled order, and only when needed', () => {
  for (const [name, c, eb] of LADDER) {
    it(name, () => {
      const g = plan(season(c, eb)).gave!;
      assert.ok(g, 'a season poster reports what gave way');
      if (g.tight) assert.equal(g.code, 2.5, 'the gaps tighten only once the code is at 2½ in');
      if (g.shrank) assert.ok(g.tight, 'the words shrink only once the gaps are tight');
      if (g.folded) assert.ok(g.shrank && g.code === 2.5, 'the divisions fold only once the words are at their floor');
      if (g.descOneLine) assert.ok(g.folded, 'the description is cut only once the divisions are folded');
      if (g.belowFloor) assert.ok(g.folded && (g.descOneLine || !c.description), 'below a floor only after every other step');
    });
  }
  it('one more fact steps the code down and keeps the words at full size', () => {
    const p = plan(season({ ...NOTHING, price: true }));
    assert.deepEqual(p.gave, { code: 2.5, tight: false, shrank: false, folded: false, descOneLine: false, belowFloor: false });
    const w = season({ ...NOTHING, price: true });
    assert.equal(sizes(w, p).head, 68);
    assert.equal(sizes(w, p).facts, 25);
  });
  it('four divisions list one a line beside price; with price and dates too, they share one summary line', () => {
    const one = season({ ...NOTHING, price: true, divisions: true });
    const pOne = plan(one);
    assert.equal(pOne.gave!.folded, false);
    for (const d of FOUR) assert.ok(texts(pOne).some(t => t.text === d.name), `${d.name} has its own line`);
    for (const d of FOUR) assert.ok(texts(pOne).some(t => t.text === d.born), `${d.born} is in its column`);
    const both = plan(season({}));
    assert.equal(both.gave!.folded, true);
    assert.ok(texts(both).some(t => t.text === 'Four divisions, born 2011–2018'));
    assert.ok(!texts(both).some(t => t.text === 'U9 Rookies'));
  });
  it('unticking the sponsors gives the divisions their lines back', () => {
    const g = plan(season({ sponsors: false })).gave!;
    assert.equal(g.folded, false);
  });
});

describe('no size goes below its floor until step 6, and step 6 warns', () => {
  for (const [name, c, eb] of LADDER) {
    it(name, () => {
      const w = season(c, eb);
      const p = plan(w);
      const s = sizes(w, p);
      const under = s.head < 54 || s.facts < 22 || s.desc.some(d => d < 18);
      assert.equal(under, p.gave!.belowFloor, `headline ${s.head} pt, facts ${s.facts} pt, description ${s.desc.join(', ')} pt`);
      // The window says so: the sentence names the floor exactly when something went below it.
      assert.equal(/too small to read well/.test(posterGaveSentence(p.gave, 'x') ?? ''), p.gave!.belowFloor);
    });
  }
  it('nothing ever prints over the code', () => {
    for (const [, c, eb] of LADDER) {
      const p = plan(season(c, eb));
      const rule = p.marks.find(m => m.kind === 'line')!;
      assert.ok(rule.kind === 'line');
      // Every line at the left margin (the body) sits above the rule; the code's own words sit beside the code.
      const margin = texts(p).filter(t => t.x === 0.52 && t.y > 1.6);
      for (const t of margin) assert.ok(rule.kind === 'line' && t.y + t.size / 72 * 0.25 * lines(t).length < rule.y1, `${lines(t)[0]} over the code`);
    }
  });
});

describe('the club’s own line and the description', () => {
  it('the own line prints whole, as typed, in the club’s colour', () => {
    const p = plan(season({ ownLine: OWN_90 }));
    const own = texts(p).filter(t => t.color.join() === '74,21,105' && t.x === 0.52 && t.size >= 14 && t.size < 32 && t.text !== '2026 Fall House League');
    assert.equal(own.map(t => t.text).join(' '), OWN_90);
  });
  it('the description is unticked at first, and prints when ticked', () => {
    assert.ok(!texts(plan(season({}))).some(t => String(t.text).startsWith('Indoor')));
    assert.ok(texts(plan(season({ ...NOTHING, description: true }))).some(t => String(t.text).startsWith('Indoor')));
  });
  it('a fact the page does not show never prints, whatever is ticked', () => {
    const w = seasonKitWords({
      ...fixture.seasonOneFact.words, season: { name: '2026 Fall House League', registrationOpenAt: '2026-09-01T08:00:00', registrationCloseAt: '2026-12-31T23:59:00' },
      state: 'open', earlyBird: null, emailOffered: false, sponsors: [],
      poster: { facts: { price: null, dates: null, divisions: [], divisionsSummary: '', description: null }, choices: { ...POSTER_CHOICE_DEFAULTS, description: true } },
    });
    assert.deepEqual(w.facts.map(f => f.label), ['Sign up by']);
    assert.equal(w.divisions, undefined);
    assert.equal(w.description, undefined);
  });
  it('the early bird prints while ticked, and the sponsors leave the foot when unticked', () => {
    const eb = 'Save $20 through Sun, Nov 30';
    assert.ok(season({}, eb).facts.some(f => f.label === 'Early bird'));
    assert.ok(!season({ earlyBird: false }, eb).facts.some(f => f.label === 'Early bird'));
    assert.equal(season({ sponsors: false }).sponsors.length, 0);
    assert.ok(!texts(plan(season({ sponsors: false }))).some(t => t.text === 'Thank you to our sponsors'));
  });
});

describe('the tryout windows are unchanged (build finding 6)', () => {
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
  const tryoutKit = (() => {
    const src = read('lib/share-kit-server.ts');
    const from = src.indexOf('export async function tryoutShareKit');
    return src.slice(from, src.indexOf('\n}\n', from));
  })();
  it('a tryout answer carries no choices and no offer, so its window takes the shipped branch', () => {
    assert.ok(tryoutKit.length > 100, 'found tryoutShareKit');
    assert.doesNotMatch(tryoutKit, /\bchoices\b|\boffer:/);
  });
  it('the two tryout routes read no choices and save none', () => {
    for (const f of ['app/api/admin/rep-teams/teams/[teamId]/share-kit/route.ts', 'app/api/coaches/[orgSlug]/teams/[teamId]/share-kit/route.ts']) {
      const src = read(f);
      assert.doesNotMatch(src, /posterChoices|export const PUT/, `${f} stays as shipped`);
    }
  });
  it('the tryout words have no divisions, line of the club’s own or description', () => {
    const w = fixture.tryoutOpen.words;
    assert.equal(w.divisions, undefined);
    assert.equal(w.ownLine, undefined);
    assert.equal(w.description, undefined);
  });
  it('the window opens the choices only for an answer that carries them; otherwise the shipped two panes and notes', () => {
    const src = read('components/shared/ShareKitWindow.tsx');
    assert.match(src, /\) : words && offer && choices \? \(/);
    // The shipped branch: both panes side by side with their captions, then the sponsors note and "download again".
    assert.match(src, /<div className=\{own\.panes\}>[\s\S]*?\{W\.posterHead\}[\s\S]*?\{W\.pictureHead\}[\s\S]*?W\.sponsorsTryout\}[\s\S]*?\{W\.again\}/);
  });
});

/**
 * The poster window's preview draws the printed file's own layout (owner ruling 2026-12-18, poster choices ask 1 = A;
 * drawing CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html tab 1).
 *
 * The window used to draw its own sketch of the poster with its own type sizes: a 44 pt headline on one line and a
 * two-inch hole above the code, where the printed file has a 68 pt headline on two lines and half an inch. Now ONE layout
 * (lib/share-kit-poster.ts) feeds both: the PDF draws it, the server sends it with the words, the window draws it.
 *
 *  1. The plan is exactly what the PDF draws: every text call, in order, at the same place and size.
 *  2. The plan carries the printed sizes (the case in the owner's screenshot: 68 pt headline, two lines).
 *  3. The window draws the plan, never a layout of its own; the server sends the plan with the words.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seasonKitWords, type ShareKitWords } from '../../lib/share-kit.ts';
import { buildSharePosterDoc, planSharePoster, type PosterLogos, type PosterText } from '../../lib/share-kit-poster.ts';
import { JSPDF_MIDDLE_DROP } from '../../lib/share-kit-plan.ts';
import { POSTER_CHOICE_DEFAULTS, type PosterChoices } from '../../lib/share-kit-choices.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

function words(over: Partial<Parameters<typeof seasonKitWords>[0]> = {}): ShareKitWords {
  return seasonKitWords({
    colour: '#4a1569', accent: '#d4e157', logoUrl: null,
    pageUrl: 'https://www.fieldlogichq.ca/uat-rep-club/league/2026-fall', address: 'www.fieldlogichq.ca/uat-rep-club',
    clubName: 'UAT Rep Club', state: 'open',
    season: { name: '2026 Fall House League', registrationOpenAt: '2026-09-01T08:00:00', registrationCloseAt: '2026-12-31T23:59:00' },
    earlyBird: null, emailOffered: false,
    sponsors: [{ name: 'Walk Dental', logoUrl: null }, { name: 'Walk Gold Dental', logoUrl: null }],
    ...over,
  });
}

/** Every text call the PDF makes: its text, place and size. */
async function printed(w: ShareKitWords, logos: PosterLogos = noLogos(w)) {
  const { jsPDF } = await import('jspdf');
  const seen: { text: string; x: number; y: number; size: number }[] = [];
  class Spy extends jsPDF {
    constructor(o: ConstructorParameters<typeof jsPDF>[0]) {
      super(o);
      const real = this.text.bind(this) as (...a: unknown[]) => unknown;
      (this as unknown as { text: unknown }).text = (t: string | string[], x: number, y: number, ...rest: unknown[]) => {
        seen.push({ text: ([] as string[]).concat(t).join(' / '), x, y, size: this.getFontSize() });
        return real(t, x, y, ...rest);
      };
    }
  }
  buildSharePosterDoc(Spy, w, { ...logos, qrDataUrl: null });
  return seen;
}

const noLogos = (w: ShareKitWords): PosterLogos => ({ logoDataUrl: null, sponsorLogos: w.sponsors.map(() => null) });
/** A real 1 × 1 PNG: a logo that draws. */
const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** The plan's text calls, in order (a sponsor whose logo won't draw prints its fallback name, as the PDF does). */
async function planned(w: ShareKitWords, logos: PosterLogos = noLogos(w)) {
  const { jsPDF } = await import('jspdf');
  const plan = planSharePoster(jsPDF, w, logos);
  const texts: PosterText[] = [];
  for (const m of plan.marks) {
    if (m.kind === 'text') texts.push(m);
    else if (m.kind === 'image' && m.role === 'sponsor' && !m.logo) texts.push(m.fallback);
  }
  return { plan, texts: texts.map(t => ({ text: ([] as string[]).concat(t.text).join(' / '), x: t.x, y: t.y, size: t.size })) };
}

/** A season with every fact the page can show (poster choices, session 9E), ticked as `choices` says. */
const FOUR = [
  { name: 'U9 Rookies', born: 'Born 2017–2018' }, { name: 'U11', born: 'Born 2015–2016' },
  { name: 'U13', born: 'Born 2013–2014' }, { name: 'U15', born: 'Born 2011–2012' },
];
const OWN_90 = 'New players welcome! Every team plays every Saturday at Kestrel Bay Park, May to July 2027'; // 90 characters
function chosen(choices: Partial<PosterChoices> = {}, over: Partial<Parameters<typeof seasonKitWords>[0]> = {}): ShareKitWords {
  return words({
    earlyBird: 'Save $20 through Sun, Nov 30',
    poster: {
      facts: {
        price: '$165 – $175', dates: 'Sat, Jan 9 to Sat, Mar 27', divisions: FOUR, divisionsSummary: 'Four divisions, born 2011–2018',
        description: 'Indoor house league for every skill level. Every player gets a jersey, and every team plays every week from January to March.',
      },
      choices: { ...POSTER_CHOICE_DEFAULTS, ...choices },
    },
    ...over,
  });
}

describe('1. the plan is exactly what the PDF draws', () => {
  for (const [name, w] of [
    ['open, one fact (the owner’s screenshot)', words()],
    ['with an early bird', words({ earlyBird: 'Save $20 through Sun, Nov 30' })],
    ['no sponsors, a long club name', words({ sponsors: [], clubName: 'The Kestrel Bay and District Minor Softball and Baseball Association' })],
    ['the choices as ticked at first, four divisions', chosen()],
    ['everything ticked, four divisions and a 90-character line of the club’s own', chosen({ description: true, ownLine: OWN_90 })],
    ['everything ticked, sponsors unticked', chosen({ description: true, ownLine: OWN_90, sponsors: false })],
    ['price and four divisions only (they list one a line)', chosen({ dates: false, earlyBird: false, sponsors: false })],
  ] as const) {
    it(name, async () => {
      assert.deepEqual((await planned(w)).texts, await printed(w));
    });
  }
});

describe('2. the plan carries the printed sizes', () => {
  it('the headline prints at 68 pt on two lines, Sign up by at 25 pt', async () => {
    const { texts } = await planned(words());
    const head = texts.filter(t => t.size === 68).map(t => t.text);
    assert.deepEqual(head, ['Registration is', 'open']);
    assert.ok(texts.some(t => t.text === 'Sign up by' && t.size === 25));
  });
});

describe('2b. logos: the plan shows a logo only where the PDF draws one', () => {
  it('a sponsor whose logo won’t draw is its name in both; one that draws is a logo in both', async () => {
    const w = words();
    const logos: PosterLogos = { logoDataUrl: DOT, sponsorLogos: [DOT, null] };
    const { plan, texts } = await planned(w, logos);
    const tiles = plan.marks.filter(m => m.kind === 'image' && m.role === 'sponsor');
    assert.deepEqual(tiles.map(m => m.kind === 'image' && m.role === 'sponsor' && m.logo), [true, false]);
    assert.deepEqual(texts, await printed(w, logos));
    assert.ok(texts.some(t => t.text === 'Walk Gold Dental') && !texts.some(t => t.text === 'Walk Dental'));
  });
  it('the club’s tile is there only when its logo will draw', async () => {
    const w = words({ logoUrl: 'https://example.supabase.co/x.png' });
    const tile = (p: { marks: { kind: string; role?: string }[] }) => p.marks.some(m => m.kind === 'image' && m.role === 'logo');
    assert.equal(tile((await planned(w, { ...noLogos(w), logoDataUrl: DOT })).plan), true);
    assert.equal(tile((await planned(w)).plan), false); // an address whose logo would not draw: no tile, as printed
  });
  it('a centred line sits where jsPDF puts it: 0.35 of its size below the point given', () => {
    assert.ok(Math.abs(JSPDF_MIDDLE_DROP - 0.35) < 1e-9);
    assert.match(read('components/shared/ShareKitWindow.tsx'), /y=\{t\.middle \? t\.y \+ size \* JSPDF_MIDDLE_DROP : t\.y\}/);
    assert.doesNotMatch(read('components/shared/ShareKitWindow.tsx'), /dominantBaseline/);
  });
});

describe('3. the window draws the plan, never a layout of its own', () => {
  it('the server sends the plan with the words', () => {
    assert.match(read('lib/share-kit-server.ts'), /\.then\(\(\[\{ default: jsPDF \}, logos\]\) => planSharePoster\(/);
  });
  it('the window reads the plan’s shape from its own small file, never the PDF code (which would load on three pages)', () => {
    const src = read('components/shared/ShareKitWindow.tsx');
    assert.match(src, /from '@\/lib\/share-kit-plan'/);
    assert.doesNotMatch(src, /share-kit-poster'/);
    assert.doesNotMatch(read('lib/share-kit-plan.ts'), /^import /m);
  });
  it('the preview and the file fetch their logos the one way, and a preview that fails costs only its frame', () => {
    const src = read('lib/share-kit-server.ts');
    assert.match(src, /planSharePoster\(jsPDF, answer\.words, logos\)/);
    assert.match(src, /posterLogos\(answer\.words\)/);
    assert.match(src, /Promise\.all\(\[posterLogos\(words\), rulesQrDataUrl/);
    assert.match(src, /\.catch\(\(\) => null\);\s*const body: ShareKitReply = \{ \.\.\.answer, poster \}/);
  });
  it('the window’s preview is the plan, and its styles hold no poster type sizes', () => {
    const src = read('components/shared/ShareKitWindow.tsx');
    assert.match(src, /<PosterPreview words=\{words\} plan=\{poster\} \/>/);
    assert.match(src, /plan\.marks\.map/);
    const css = read('components/shared/ShareKitWindow.module.css');
    for (const old of ['.headline', '.kicker', '.fact ', '.scan ', '.bandName']) assert.ok(!css.includes(old), `no ${old} sketch style`);
  });
});

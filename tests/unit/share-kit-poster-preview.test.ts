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
import { buildSharePosterDoc, planSharePoster, type PosterText } from '../../lib/share-kit-poster.ts';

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
async function printed(w: ShareKitWords) {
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
  buildSharePosterDoc(Spy, w, { logoDataUrl: null, qrDataUrl: null, sponsorLogos: w.sponsors.map(() => null) });
  return seen;
}

/** The plan's text calls, in order (a sponsor with no logo draws its fallback name, as the PDF does). */
async function planned(w: ShareKitWords) {
  const { jsPDF } = await import('jspdf');
  const plan = planSharePoster(jsPDF, w, false);
  const texts: PosterText[] = [];
  for (const m of plan.marks) {
    if (m.kind === 'text') texts.push(m);
    else if (m.kind === 'image' && m.role === 'sponsor' && m.fallback) texts.push(m.fallback);
  }
  return { plan, texts: texts.map(t => ({ text: ([] as string[]).concat(t.text).join(' / '), x: t.x, y: t.y, size: t.size })) };
}

describe('1. the plan is exactly what the PDF draws', () => {
  for (const [name, w] of [
    ['open, one fact (the owner’s screenshot)', words()],
    ['with an early bird', words({ earlyBird: 'Save $20 through Sun, Nov 30' })],
    ['no sponsors, a long club name', words({ sponsors: [], clubName: 'The Kestrel Bay and District Minor Softball and Baseball Association' })],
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

describe('3. the window draws the plan, never a layout of its own', () => {
  it('the server sends the plan with the words', () => {
    assert.match(read('lib/share-kit-server.ts'), /poster: planSharePoster\(/);
  });
  it('the window’s preview is the plan, and its styles hold no poster type sizes', () => {
    const src = read('components/shared/ShareKitWindow.tsx');
    assert.match(src, /<PosterPreview words=\{words\} plan=\{poster\} \/>/);
    assert.match(src, /plan\.marks\.map/);
    const css = read('components/shared/ShareKitWindow.module.css');
    for (const old of ['.headline', '.kicker', '.fact ', '.scan ', '.bandName']) assert.ok(!css.includes(old), `no ${old} sketch style`);
  });
});

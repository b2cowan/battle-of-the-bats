import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A SECONDARY ACTION IS ITS SYMBOL ALONE ON A PHONE (owner ruling 2026-10-20). At phone width (≤640) a secondary action
 * with a familiar symbol has no border, no fill and no visible word, but keeps a 44px tap target and its name in an
 * aria-label; at a desk it keeps its label. The page's primary action keeps its words. An exception is named, never
 * assumed. These pin the first two buttons built to the rule — a new one joins this list; the rule's wording lives in
 * memory/design_decisions.md.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SUBSCRIBE_TSX = 'components/public/TeamSubscribeButton.tsx';
const SUBSCRIBE_CSS = 'components/public/TeamSubscribeButton.module.css';
const SCHEDULE_TSX = 'components/public/RepTeamPublicSchedule.tsx';
const SCHEDULE_CSS = 'components/public/RepTeamPublicSchedule.module.css';

/** The body of the file's `@media (max-width: 640px)` block that mentions `needle`. */
function phoneBlock(css: string, needle: string): string {
  const blocks = css.split('@media (max-width: 640px)').slice(1);
  const hit = blocks.find(b => b.includes(needle));
  assert.ok(hit, `a phone block for ${needle}`);
  return hit;
}

describe('the public team page — Subscribe and Directions are symbols on a phone', () => {
  it('Subscribe: borderless, fill-free, label hidden, a 44px box, named by aria-label', () => {
    const block = phoneBlock(readCode(SUBSCRIBE_CSS), '.button');
    assert.match(block, /width: 44px/);
    assert.match(block, /border-color: transparent/);
    assert.match(block, /background: none/);
    assert.match(block, /\.label \{ display: none; \}/);
    assert.match(readCode(SUBSCRIBE_TSX), /aria-label=\{W\.publicButton\}/);
  });
  it('Directions: borderless, fill-free, label hidden, a 44px box, named by aria-label', () => {
    const block = phoneBlock(readCode(SCHEDULE_CSS), '.directions');
    assert.match(block, /width: 44px/);
    assert.match(block, /border-color: transparent/);
    assert.match(block, /background: none/);
    assert.match(block, /\.directionsLabel \{ display: none; \}/);
    assert.match(readCode(SCHEDULE_TSX), /aria-label="Directions"/);
  });
});

describe('a tournament game’s own page keeps its words on a phone — the named exception (One app C4 ask 3, owner 2026-12-30)', () => {
  // Directions, Add to calendar, Follow and Share are what the visitor came to do there, and a star alone does not say who it
  // follows. ONE page: a second one asking for `worded` fails here, and is an owner ruling first.
  const DIRECTIONS_CSS = 'components/public/DirectionsLink.module.css';
  it('the shared Directions is its symbol on a phone unless a page asks for its word, and one page asks', () => {
    const block = phoneBlock(readCode(DIRECTIONS_CSS), '.directions');
    assert.match(block, /\.directions:not\(\.worded\) \{[^}]*width: 44px[^}]*border-color: transparent[^}]*background: none/);
    assert.match(block, /\.directions:not\(\.worded\) \.directionsLabel \{ display: none; \}/);
    assert.match(readCode('components/public/DirectionsLink.tsx'), /worded = false/);
    const users = readdirSync(join(process.cwd(), 'components/public')).filter(f => f.endsWith('.tsx'))
      .filter(f => /<DirectionsLink\b[^>]*\bworded\b/.test(readCode(`components/public/${f}`)));
    assert.deepEqual(users, ['PublicGamePhone.tsx']);
  });
  it('its three actions carry a symbol and a word, in tiles taller than a 44px target', () => {
    const actions = readCode('components/public/GameActions.tsx');
    assert.match(actions, /<CalendarPlus size=\{20\} aria-hidden \/>Add to calendar/);
    assert.match(actions, /\{following \? 'Following' : 'Follow'\}/);
    assert.match(readCode('components/public/PublicGamePhone.module.css'), /\.tile \{[^}]*min-height: 64px/);
  });
});

describe('a tryout status card — Copy is built like Directions above it (owner 2026-10-21)', () => {
  const CARD_TSX = 'components/public/ClubContactCard.tsx';
  const CARD_CSS = 'components/public/TryoutPage.module.css';
  it('a desk: the kit small button, labelled, at the card edge in line with Directions; never wrapped under the address', () => {
    const tsx = readCode(CARD_TSX);
    assert.match(tsx, /kit\.btn\} \$\{kit\.btnSecondary\} \$\{kit\.btnSm\} \$\{styles\.copy\}/);
    // Named for whose address it is (Club Tier 4c-2 Part B, I7): two identical names on one page can't be told apart.
    assert.match(tsx, /aria-label=\{copyLabel\}/);
    assert.match(tsx, /COPY_CLUB_EMAIL = 'Copy the club’s email address'/);
    const css = readCode(CARD_CSS);
    assert.match(css, /\.mailRow \.copy \{[^}]*margin-left: auto/);
    assert.doesNotMatch(css.slice(css.indexOf('.mailRow {'), css.indexOf('}', css.indexOf('.mailRow {'))), /flex-wrap: wrap/);
  });
  it('the open tryout page\'s questions line uses the same Copy (Club Tier 4c-2 Part B, Ask 13 D3)', () => {
    const line = readCode('components/public/TryoutQuestionsLine.tsx');
    assert.match(line, /<ContactCopyRow email=\{email\} copyLabel=\{copyLabel\} \/>/);
    assert.match(readCode('components/rep-teams/TryoutLandingView.tsx'), /<TryoutQuestionsLine /);
  });
  it('a phone: borderless, fill-free, label hidden, a 44px box', () => {
    const block = phoneBlock(readCode(CARD_CSS), '.copyLabel');
    assert.match(block, /width: 44px/);
    assert.match(block, /border-color: transparent/);
    assert.match(block, /background: none/);
    assert.match(block, /\.copyLabel \{ display: none; \}/);
  });
});

describe('the public tournament Rules page — Download is its symbol under the frame’s desk width (Stage 10 A10, owner 2026-11-18)', () => {
  const RULES_TSX = 'components/public/PublicRules.tsx';
  const RULES_CSS = 'components/public/PublicRules.module.css';
  // The frame's desk breakpoint is 1024 (its sidebar layout), so the symbol holds through a tablet, as the Schedule's
  // Calendar does — wider than the ≤640 rule above, never narrower.
  const block = () => {
    const hit = readCode(RULES_CSS).split('@media (max-width: 1023px)').slice(1).find(b => b.includes('.download'));
    assert.ok(hit, 'a phone block for .download');
    return hit;
  };
  it('a desk: the kit small button, labelled "Download rules" with a dim PDF', () => {
    const tsx = readCode(RULES_TSX);
    assert.match(tsx, /kit\.btn\} \$\{kit\.btnSecondary\} \$\{kit\.btnSm\} \$\{styles\.download\}/);
    assert.match(tsx, /'Download rules'\} <small>PDF<\/small>/);
  });
  it('a phone: borderless, fill-free, label hidden, a 44px box, named by its spoken line', () => {
    const css = block();
    assert.match(css, /width: 44px/);
    assert.match(css, /height: 44px/);
    assert.match(css, /border-color: transparent/);
    assert.match(css, /background: none/);
    assert.match(css, /\.downloadLabel \{ display: none; \}/);
    // The phone's name is a spoken-only line rather than an aria-label: an aria-label would also replace the desk's
    // visible words, and a voice-control user must be able to say what they see ("Download rules").
    assert.match(css, /\.downloadName \{ display: inline; \}/);
    assert.match(readCode(RULES_TSX), /'Download the rules as a PDF'/);
  });
});

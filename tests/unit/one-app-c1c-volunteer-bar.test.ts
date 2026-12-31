/**
 * ONE APP C1-C — THE VOLUNTEER SHELLS WEAR THE ONE BAR (owner ruling A3, 2026-12-19: "Scorekeeper and gate: the same top bar
 * recipe (the page name, the event under it) and the same bar style. Score, Gate and Account stay.").
 *
 * What must stay true, and why each is a source check:
 *   1. BOTH layouts draw the shared bar (`DayOfPageBar` → `components/shared/PageBar`), never a hand copy; the page's name is
 *      the page's own word (`SCOREKEEPER_WORDS.title` / `GATE_WORDS.title`), so there is one spelling.
 *   2. MOVED by owner rulings 2026-12-22 (a staff tool has the coach and admin navigation) and 2026-12-24 (Staff on a phone P1, P2):
 *      the bar carries the arrow back to Today when the person came from Today, and the Account sheet has a Today row. Still no lead
 *      mark, and the inert lockup stays in every layout for a computer, never a link.
 *   3. The bar's measures: the 53px floor through `--dayof-bar-h` at ≤900 (the token the header reads), the tab bar's 72px through
 *      `--dayof-tabbar-h` (so `--bottom-nav-height` and `--dayof-bottom-h` compose from it), the common active look — the icon's
 *      46 × 30 pill with a dot — and Score · Gate · Account unchanged.
 *   4. The pages' own titles are hidden wherever the bar is drawn (one <h1> at a time) and publish the event's name to the bar.
 *   5. The bar is not drawn above 900px, and the header's phone padding lives inside the ≤900 query. MOVED by owner ruling
 *      2026-12-24 (Staff on a phone P3, "one width where the phone's frame starts, for the whole product: 900"): every 640 this file
 *      pinned for the FRAME is 900. The page's own layout (the pinned buckets) stays at 640: staff-phone-s1b.test.ts holds the split.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, readSource, cssRule } from './_source-code.ts';

const SCORE_LAYOUT = 'app/[orgSlug]/scorekeeper/layout.tsx';
const GATE_LAYOUT = 'app/[orgSlug]/check-in/layout.tsx';
const CAMP_LAYOUT = 'app/[orgSlug]/instructor/layout.tsx';
const SCORE_PAGE = 'app/[orgSlug]/scorekeeper/page.tsx';
const GATE_PAGE = 'app/[orgSlug]/check-in/page.tsx';
const BAR = 'components/volunteer/DayOfPageBar.tsx';
const TABS = 'components/volunteer/DayOfBottomBars.tsx';
const CSS = 'components/volunteer/DayOfShell.module.css';

/** The rules inside the (max-width: 900px) blocks of a stylesheet, joined: the phone's frame (P3, 2026-12-24; 640 before). */
function phoneCss(css: string): string {
  const out: string[] = [];
  const re = /@media \(max-width: 900px\) \{/g;
  while (re.exec(css)) {
    let depth = 1;
    let i = re.lastIndex;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    out.push(css.slice(re.lastIndex, i - 1));
  }
  return out.join('\n');
}

describe('One app C1-C (ruling A3, 2026-12-19) — both volunteer layouts draw the one bar', () => {
  it('each layout mounts DayOfPageBar with the page\'s own word', () => {
    assert.match(readCode(SCORE_LAYOUT), /<DayOfPageBar name=\{SCOREKEEPER_WORDS\.title\} orgName=\{authCtx\.org\.name\} \/>/);
    assert.match(readCode(GATE_LAYOUT), /<DayOfPageBar name=\{GATE_WORDS\.title\} orgName=\{authCtx\.org\.name\} \/>/);
  });

  it('DayOfPageBar draws the shared PageBar (no copy of its CSS) with the event, else the organization, as the small line', () => {
    const code = readCode(BAR);
    assert.match(code, /import PageBar from '@\/components\/shared\/PageBar'/);
    // Moved for One app C2-A (owner ruling 1, 2026-12-21): Score or Gate just tapped names the bar while its screen is on its way.
    // Moved again for Staff on a phone S1-A (owner 2026-12-24): the instructor's bar is a span, and the arrow.
    assert.match(code, /<PageBar name=\{tapped \?\? name\} nameAs=\{nameAs\} line=\{eventName \?\? orgName\}/);
  });

  it('the page words are the one spelling: the pages and the bar read the same word files', () => {
    const words = readCode('lib/volunteer-words.ts');
    assert.match(words, /SCOREKEEPER_WORDS = \{\s*title: 'Field scores'/);
    assert.match(words, /GATE_WORDS = \{\s*title: 'Check-in'/);
    assert.match(readCode(SCORE_PAGE), /SCOREKEEPER_WORDS\.title/);
    assert.match(readCode(GATE_PAGE), /GATE_WORDS\.title/);
  });

  // Until 2026-12-24 this pinned "no arrow, no door to Today" (the top-nav audit's exception). Owner rulings 2026-12-22 and
  // 2026-12-24 (Staff on a phone P1) replaced it: the arrow, only when the person came from Today, from the one mechanism.
  it('the bar carries the arrow back to Today when the person came from Today, and no lead mark (P1, 2026-12-24)', () => {
    const bar = readCode(BAR);
    assert.match(bar, /const toToday = useArrowToToday\(usePublicPathname\(\)\);/);
    assert.match(bar, /back=\{toToday \? TODAY_BACK : null\}/);
    for (const f of [SCORE_LAYOUT, GATE_LAYOUT, CAMP_LAYOUT, BAR]) {
      const code = readCode(f);
      assert.doesNotMatch(code, /\blead=/, `${f}: no lead mark at phone width`);
      assert.doesNotMatch(code, /ArrowLeft|\/today|BrandLockup[^>]*\bbare\b/, `${f}: no arrow or door of its own`);
    }
  });

  it('the inert lockup stays in both layouts for a computer, never a link', () => {
    for (const f of [SCORE_LAYOUT, GATE_LAYOUT, CAMP_LAYOUT]) {
      assert.match(readCode(f), /<BrandLockup href=\{null\}/, `${f} keeps its header above 900px`);
    }
  });

  it('the scorekeeper\'s flip pill stays in the header\'s doors, at every width', () => {
    const code = readCode(SCORE_LAYOUT);
    assert.match(code, /<ScorekeeperFlipPill orgSlug=\{orgSlug\} className=\{shell\.flip\} \/>/);
  });
});

describe('One app C1-C — the measures', () => {
  const css = readSource(CSS);
  const phone = phoneCss(css);

  it('the header is 53px at ≤900 through the token it reads, and 52px above (globals)', () => {
    assert.match(phone, /--dayof-bar-h: 53px;/);
    assert.match(cssRule(css, '.header'), /min-height: var\(--dayof-bar-h\);/);
    assert.match(readSource('app/globals.css'), /--dayof-bar-h:\s+52px;/);
    // One declaration for every bar since Staff on a phone S1-E (2026-12-30): 0.45rem × 1rem with the safe areas in it.
    assert.match(phone, /\.header \{[^}]*padding: var\(--page-bar-pad\);/);
  });

  it('the bar stands down above 900px; the stacked lockup stands down at or below it', () => {
    assert.match(css, /@media \(min-width: 901px\) \{\s*\.phoneBar\[data-shared-page-bar\] \{ display: none; \}/);
    assert.match(phone, /\.identity \{ display: none; \}/);
  });

  it('the tab bar is the common 72px, composed into the shell\'s bottom budget', () => {
    assert.match(phone, /--dayof-tabbar-h: 72px;/);
    assert.doesNotMatch(css, /--dayof-tabbar-h: 62px/);
    assert.match(cssRule(phone, '.tabBar'), /min-height: calc\(var\(--dayof-tabbar-h\) \+ env\(safe-area-inset-bottom, 0px\)\);/);
    const shell = cssRule(css, '.shell');
    assert.match(shell, /--bottom-nav-height: calc\(var\(--dayof-tabbar-h\) \+ var\(--dayof-filterbar-h\)\);/);
    assert.match(shell, /--dayof-bottom-h: calc\(\s*var\(--dayof-tabbar-h\) \+ var\(--dayof-filterbar-h\)/);
  });

  it('the active tab is the common look: the icon\'s 46 × 30 pill (olive-soft) with a dot, the name in olive', () => {
    const pill = cssRule(css, '.iconWrap');
    assert.match(pill, /width: 46px;/);
    assert.match(pill, /height: 30px;/);
    assert.match(pill, /border-radius: 999px;/);
    assert.match(css, /\.tab\[aria-current='page'\] \.iconWrap,\s*\.tab\[aria-expanded='true'\] \.iconWrap \{\s*background: var\(--home-olive-soft\);/);
    assert.match(cssRule(css, '.activeDot'), /background: var\(--home-olive\);/);
    assert.doesNotMatch(cssRule(css, '.tab'), /border-top: 2px/, 'the old whole-cell highlight is gone');
  });

  it('Score, Gate and Account stay, each in the pill', () => {
    const code = readCode(TABS);
    // The page tabs are one table since the camp instructor's joined them (Staff on a phone S1-A, 2026-12-24).
    assert.match(code, /score: \{ page: 'scorekeeper', label: 'Score', Icon: ClipboardList/);
    assert.match(code, /gate: \{ page: 'check-in', label: 'Gate', Icon: UserCheck/);
    assert.match(code, /<span>Account<\/span>/);
    assert.equal((code.match(/className=\{styles\.iconWrap\}/g) ?? []).length, 2, 'the page tabs, and Account');
    assert.equal((code.match(/styles\.activeDot/g) ?? []).length, 1, 'a page tab carries the dot; Account opens a sheet');
  });
});

describe('One app C1-C — the pages hand their title to the bar', () => {
  it('each page hides its own title at ≤900 (data-dayof-named, scoped to the shell) and keeps it above', () => {
    assert.match(readCode(SCORE_PAGE), /<h1 className=\{styles\.title\} data-dayof-named="">\{SCOREKEEPER_WORDS\.title\}<\/h1>/);
    assert.match(readCode(GATE_PAGE), /<div className=\{styles\.head\} data-dayof-named="">\s*<h1 className=\{styles\.title\}>\{GATE_WORDS\.title\}<\/h1>/);
    assert.match(phoneCss(readSource(CSS)), /\.shell \[data-dayof-named\] \{ display: none; \}/);
    assert.doesNotMatch(readSource(CSS), /data-bar-named/, 'the consumer app\'s own hook is not borrowed');
  });

  it('the gate keeps its event picker; both pages publish the sole event\'s name', () => {
    assert.match(readCode(GATE_PAGE), /tournaments\.length > 1 && \([\s\S]{0,60}<SublinedChoice id="check-in-event"/);
    assert.match(readCode(GATE_PAGE), /usePublishDayOfEvent\(tournaments\.length === 1 && selected \? selected\.name : null\)/);
    assert.match(readCode(SCORE_PAGE), /usePublishDayOfEvent\(soleEventName\)/);
    assert.match(readCode(SCORE_PAGE), /tournamentIds\.length === 1/);
  });
});

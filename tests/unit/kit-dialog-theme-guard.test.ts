import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { readCode } from './_source-code.ts';

/**
 * A WINDOW NEVER DRAWS IN THE OLD DARK COLOURS BECAUSE SOMEONE FORGOT A WRAPPER (owner, 2026-12-16: Close my account's
 * password window, the fifth screen patched one at a time).
 *
 * The base `:root` colours are the old dark set; the Warm / Dark look hangs off a marker the portal shells carry. So the
 * shared window marks ITSELF when nothing above it has set its colours — no caller has to remember anything.
 */
const dialog = readCode('components/shared/KitDialog.tsx');

describe('the shared window themes itself on a bare page', () => {
  it('leaves a portal or a self-coloured page alone, else wears the marker', () => {
    assert.match(dialog, /overlay\.closest\('\[data-coach-warm-enabled\], \[data-guest-kit\]'\)\) return;/,
      'inside a portal shell (admin and coaches carry the marker; volunteer screens the guest one) nothing changes');
    assert.match(dialog, /if \(here !== base\) return;[\s\S]*?overlay\.setAttribute\('data-coach-warm-enabled', ''\);/,
      'only when the card colour is still the base one: a club site or a warm public page has remapped it');
  });

  it('reads the card colour, and leaves a page that says it colours its own windows', () => {
    assert.match(dialog, /getPropertyValue\('--kit-window-own'\)\) return;/);
    assert.match(dialog, /const here = inherited\.getPropertyValue\('--card-bg'\);/);
    assert.match(readFileSync('components/consumer/warmTheme.module.css', 'utf8'), /\.kitWindow \{[^}]*--kit-window-own:\s*1;/,
      'in Dark its card colour equals the base one, so it has to say so');
  });

  it('takes the theme without a fade, and without repainting the page behind it', () => {
    assert.match(readFileSync('components/shared/KitDialog.module.css', 'utf8'), /\.overlay\[data-theming\] \* \{ transition: none !important; \}/);
    const globals = readFileSync('app/globals.css', 'utf8');
    assert.doesNotMatch(globals, /:has\(\[data-coach-warm-enabled\]\)/,
      'a page rule keyed on the marker must skip a window that marked itself');
  });

  it('does it on its own overlay, before the first paint', () => {
    assert.match(dialog, /useLayoutEffect\(\(\) => \{ if \(overlayRef\.current\) themeIfBare\(overlayRef\.current\); \}, \[\]\);/);
    assert.match(dialog, /<div\s+ref=\{overlayRef\}/, 'the overlay itself, so no wrapper comes between a page and its window');
  });
});

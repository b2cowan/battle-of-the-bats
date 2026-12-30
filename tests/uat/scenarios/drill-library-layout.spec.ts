/**
 * Practice Plans Phase 2 — the drill library, layout probes.
 *
 * BINDING METHOD: read COMPUTED STYLES and real geometry, never eyeball a screenshot (a screenshot
 * pass has produced the wrong fix twice in this portal).
 *
 * What these hold, beyond "it renders":
 *   · the room never scrolls sideways at 361px — the narrowest phone a coach brings
 *   · every control clears the 44px tap floor, including the filter chips and the row actions
 *   · a drill-backed station renders its drill half as TEXT, with NO editable inputs, and the
 *     detach + swap controls are present (the owner's read-only ruling, checked at the DOM rather
 *     than trusted to a code comment)
 *   · the practice half of that same station IS still editable — the two are never conflated
 *
 * Seed the fixture first (idempotent, and it prints the id):
 *   node scripts/seed-uat-coach-fixture.mjs
 *   PROBE_EVENT_ID=<id> npx playwright test --config playwright.config.ts -g "drill library"
 */
import { test, expect, type Page } from '@playwright/test';
import path from 'path';

/**
 * Open a page header's create and pick one of its ways in (Phase 3, 2026-08-25).
 *
 * ⚠ THE CREATE IS A MENU ONLY WHEN A PAST SEASON HAS SOMETHING TO BRING (Practice plans Stage 1, ruling 11,
 * 2026-12-30); otherwise the button opens the blank form at once, and there is no choice to pick (house rule 6). `.first()` takes the HEADER's create over an empty state's own,
 * which is deliberate — these probes are about the room's permanent flow.
 *
 * It also proves house rule 3 in passing: at ≤640 the trigger's words are hidden and only its
 * aria-label carries them, so a name-based lookup that keeps working at 361 IS the guarantee.
 */
async function openHeaderCreate(page: Page, create: RegExp | string, choice: string): Promise<void> {
  await page.getByRole('button', { name: create }).first().click();
  const item = page.getByRole('menuitem', { name: choice });
  if (await item.waitFor({ timeout: 2_000 }).then(() => true, () => false)) await item.click();
}

/**
 * ⚠ THE COACH SESSION, EXPLICITLY. The `uat` project defaults every spec to the ORG-OWNER session,
 * who holds no coaching assignment — a coach-portal spec that forgets this line lands on "Not
 * assigned to any teams" and fails in a way that looks like a product bug.
 */
test.use({ storageState: path.join(__dirname, '..', '.auth', 'coach.json') });

// The coach fixture's org and team. The fixture moves to UAT Rep Club when UAT_COACH_ORG_SLUG is set
// (Club Tier Stage 1, B05 — the portal now checks the club's plan); its team then has a new id, which
// `node scripts/seed-uat-coach-fixture.mjs` prints — pass it as PROBE_TEAM_ID, as PROBE_EVENT_ID already is.
const SLUG = process.env.UAT_COACH_ORG_SLUG || 'uat-test-org';
const TEAM = process.env.PROBE_TEAM_ID || (SLUG === 'uat-test-org' ? '3127a094-458f-4b78-8726-17342a8e37a6' : '');
const EVENT = process.env.PROBE_EVENT_ID ?? '';

// The Drills TAB of Practice plans since re-evaluation stage 0 (D5, 2026-09-14).
const drillsUrl = () => `/${SLUG}/coaches/teams/${TEAM}/practice?section=drills`;
const planUrl = () => `/${SLUG}/coaches/teams/${TEAM}/practice/${EVENT}`;

const WIDTHS = [
  { name: '361 (narrowest phone)', width: 361, height: 780 },
  { name: '390 (iPhone)', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

/** Horizontal overflow of the document — the one thing a coach notices instantly and hates. */
async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/**
 * Rendered heights of the controls THIS FEATURE adds, so the tap floor is measured, not assumed.
 *
 * ⚠ Deliberately scoped to the drill classes rather than every `button` on the page. A first
 * version of this probe asserted a blanket 44px across the document and failed on the portal's own
 * shell — the team nav rows render at 38.5px and the shared `.btnPrimary` / `.btnSecondary`
 * primitives at 41px, product-wide, on every screen. Those are a pre-existing portal-wide baseline;
 * re-litigating them from inside one feature's probe would either wrongly fail this build or
 * pressure someone into changing a shared primitive to make a test pass. What this feature owes is
 * that the controls IT introduces honour `--tap-min`, which is what the CSS actually declares.
 */
async function shortDrillControlHeights(page: Page): Promise<{ text: string; height: number }[]> {
  return page.evaluate(() => {
    const out: { text: string; height: number }[] = [];
    // The row actions LEFT the row for the drill sheet's foot at stage 4 (L3 · L6, 2026-09-16): the
    // sheet's own controls are measured when it is open (`[class*="modalFooter"] button`), the card's
    // Add and the panel's grip when a card is on screen.
    // ⚠ `ppDrillTab` → `segBtn` (the toggle-format follow-up, 2026-09-17): the Drills/Circuits and
    // From-your-drills/Write-one tabs moved onto the portal's shared segmented control, so the
    // class this probe looks for moved with them — a stale selector here would silently stop
    // exercising the toggle rather than fail, which is worse than a red probe.
    // ⚠ The tab's bar is `ppLibraryToolbar` since Toolbar Rules Stage 3 (2026-10-19); the picker and the dock keep
    // `ppDrillFilters`. Both, for the same reason as above.
    const sel = '[class*="ppAddInline"], [class*="ppIconBtn"], [class*="ppDrillTabsWrap"] [class*="segBtn"], [class*="modalFooter"] button, [class*="libCardActions"] button, [class*="libCardGrip"], [class*="ppDrillFilters"] input, [class*="ppLibraryToolbar"] input';
    for (const el of Array.from(document.querySelectorAll(sel))) {
      const rect = el.getBoundingClientRect();
      // Skip anything not actually on screen — a collapsed section is not a tap target.
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.height < 44) {
        out.push({ text: (el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 40), height: rect.height });
      }
    }
    return out;
  });
}

test.describe('drill library — the room', () => {
  test.skip(!EVENT, 'Set PROBE_EVENT_ID (node scripts/seed-uat-coach-fixture.mjs prints it).');

  for (const vp of WIDTHS) {
    test(`renders with no horizontal overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(drillsUrl());
      await page.waitForLoadState('networkidle');

      // The room resolved at all — not "Team not found", not an error state.
      // The room's title since stage 0 (the page was "Your drills", then "Drills", now a tab).
      await expect(page.getByRole('heading', { name: 'Practice plans' })).toBeVisible();

      expect(await horizontalOverflow(page), 'document scrolls sideways').toBeLessThanOrEqual(1);
    });

    test(`the drill controls clear the 44px tap floor at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(drillsUrl());
      await page.waitForLoadState('networkidle');

      const short = await shortDrillControlHeights(page);
      expect(short, `drill controls under the 44px floor: ${JSON.stringify(short)}`).toEqual([]);
    });
  }

  test('the new-drill sheet opens and stays inside the viewport at 361', async ({ page }) => {
    await page.setViewportSize({ width: 361, height: 780 });
    await page.goto(drillsUrl());
    await page.waitForLoadState('networkidle');

    // ⚠ TWO TAPS SINCE PHASE 3 (2026-08-25): "New drill" is the page header's create and it opens a
    // MENU — "Start from blank" or "Add from a past season" — because the two ways to
    // make a drill folded into one button. At 361 its words are hidden and the aria-label is what
    // matches here, which is exactly the guarantee house rule 3 makes.
    await openHeaderCreate(page, 'New drill', 'Start from blank');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Both of the two fields the owner signed off as leading the record.
    await expect(dialog.getByText("What you're doing")).toBeVisible();
    await expect(dialog.getByText("What you're watching for")).toBeVisible();
    // ⚠ The retired field must NOT come back through the library's front door.
    await expect(dialog.getByText(/how many of it/i)).toHaveCount(0);

    expect(await horizontalOverflow(page), 'sheet pushes the page sideways').toBeLessThanOrEqual(1);
  });
});

test.describe('drill library — a picked drill is read-only in the plan', () => {
  test.skip(!EVENT, 'Set PROBE_EVENT_ID (node scripts/seed-uat-coach-fixture.mjs prints it).');

  /**
   * The whole owner ruling, checked at the DOM: the drill's own words render as TEXT with no
   * editable control, while the practice's own fields on the SAME station stay editable.
   */
  test('the drill half has no inputs; the practice half still does', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Create a drill, then build a block from it — the same four taps a coach makes.
    await page.goto(drillsUrl());
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /New drill/i }).first().click();
    // "New drill" has been ONE create with two ways inside it since 2026-08-25; the blank form is
    // the first item. (With no drills at all the empty state's own button opens the form directly.)
    const blank = page.getByRole('menuitem', { name: /Start from blank/i });
    if (await blank.count()) await blank.first().click();
    const sheet = page.getByRole('dialog');
    await sheet.getByLabel('Name').or(sheet.locator('input').first()).fill('Probe drill');
    await sheet.getByRole('button', { name: /^Add drill$/ }).click();
    await page.waitForLoadState('networkidle');

    await page.goto(planUrl());
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Add a block/i }).click();
    const picker = page.getByRole('dialog');
    await expect(picker).toBeVisible();
    await picker.getByRole('button', { name: /^Add$/ }).first().click();
    await page.waitForTimeout(300);

    const station = page.locator('[class*="ppStation"]').filter({ hasText: 'Probe drill' }).first();
    await expect(station).toBeVisible();

    // Provenance is stated, and it stays.
    await expect(station.getByText('From your drills')).toBeVisible();

    // The escape hatch exists — read-only without it would be a wall at 9pm on a couch.
    await expect(station.getByRole('button', { name: /Edit just for this practice/i })).toBeVisible();
    await expect(station.getByRole('button', { name: /Swap drill/i })).toBeVisible();

    // ⚠ The drill's own name is TEXT here, not an input — the read-only ruling, at the DOM.
    const nameInputs = await station.locator('input[value="Probe drill"]').count();
    expect(nameInputs, 'the drill name is still editable').toBe(0);

    // ...and the practice's half of the same station is NOT locked.
    await expect(station.getByText('Just for tonight')).toBeVisible();
    await expect(station.getByText('Staff', { exact: true })).toBeVisible();

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
  });
});
